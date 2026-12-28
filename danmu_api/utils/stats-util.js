// 纯内存运行统计：不依赖 node:fs / globals，兼容 Node Docker 与 Cloudflare Worker。
// today 按北京时间（UTC+8）日期滚动清零；sinceStart 自进程启动累计。

const startedAtMs = Date.now();
const startedAt = new Date(startedAtMs).toISOString();

function emptyCounters() {
  return {
    requests: 0,
    matches: 0,
    matchesHit: 0,
    commentRequests: 0,
    danmuReturned: 0,
    commentCacheHits: 0,
    commentCacheMisses: 0
  };
}

function shanghaiParts(nowMs = Date.now()) {
  const d = new Date(nowMs + 8 * 60 * 60 * 1000);
  const date = d.toISOString().slice(0, 10);
  return { date, hour: d.getUTCHours() };
}

let currentDay = shanghaiParts().date;
let today = emptyCounters();
const sinceStart = emptyCounters();
let hourly = Array.from({ length: 24 }, (_, h) => ({ hour: String(h).padStart(2, '0'), requests: 0, danmuReturned: 0 }));
const sourceStats = new Map();

function rollDayIfNeeded() {
  const { date, hour } = shanghaiParts();
  if (date !== currentDay) {
    currentDay = date;
    today = emptyCounters();
    hourly = Array.from({ length: 24 }, (_, h) => ({ hour: String(h).padStart(2, '0'), requests: 0, danmuReturned: 0 }));
  }
  return hour;
}

function bump(field, delta = 1, touchHourlyField = null) {
  if (!Object.prototype.hasOwnProperty.call(today, field)) return;
  today[field] += delta;
  sinceStart[field] += delta;
  if (touchHourlyField) {
    const hour = rollDayIfNeeded();
    hourly[hour][touchHourlyField] += delta;
  }
}

export function recordApiRequest(path) {
  const p = String(path || '');
  // 仅统计搜索、匹配、弹幕、分集等业务请求；排除首页轮询、配置读写与映射管理接口，避免开着首页或改配置时数字空涨。
  const businessPrefix = /^\/api\/(v2\/)?(search|match|comment|bangumi|favorite|segment|anime|episodes)(\/|$|\?)/;
  if (!businessPrefix.test(p)) return;
  bump('requests', 1, 'requests');
}

export function observeLogForStats(event, data = {}) {
  if (!event) return;
  try {
    rollDayIfNeeded();
    if (event === 'match.result') {
      bump('matches');
      if (data?.isMatched) bump('matchesHit');
    } else if (event === 'comment.start') {
      if (!data || !data.segment) bump('commentRequests');
    } else if (event === 'comment.base') {
      bump(data?.cacheHit ? 'commentCacheHits' : 'commentCacheMisses');
    }
  } catch {
    // 统计绝不抛错影响业务
  }
}

export function recordDanmuReturned(count) {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return;
  bump('danmuReturned', Math.floor(n), 'danmuReturned');
}

export function recordSourceCall(source, ok, durationMs, errorMessage = null) {
  const key = String(source || '').trim();
  if (!key) return;
  let item = sourceStats.get(key);
  if (!item) {
    item = { source: key, calls: 0, errors: 0, totalMs: 0, lastError: '', lastErrorAt: null };
    sourceStats.set(key, item);
  }
  item.calls += 1;
  item.totalMs += Math.max(0, Number(durationMs) || 0);
  if (!ok) {
    item.errors += 1;
    item.lastError = String(errorMessage || '未知错误').slice(0, 160);
    item.lastErrorAt = new Date().toISOString();
  }
}

export function trackSourcePromise(source, factory) {
  const started = Date.now();
  let promise;
  try {
    promise = Promise.resolve(factory());
  } catch (error) {
    recordSourceCall(source, false, Date.now() - started, error?.message || String(error));
    throw error;
  }
  return promise.then(value => {
    recordSourceCall(source, true, Date.now() - started);
    return value;
  }, error => {
    recordSourceCall(source, false, Date.now() - started, error?.message || String(error));
    throw error;
  });
}

export function getStatsSnapshot({ version = '', settingsSummary = {} } = {}) {
  rollDayIfNeeded();
  const rssBytes = typeof process !== 'undefined' && typeof process.memoryUsage === 'function'
    ? process.memoryUsage().rss : 0;
  const sources = [...sourceStats.values()]
    .map(item => ({
      source: item.source,
      calls: item.calls,
      errors: item.errors,
      avgMs: item.calls > 0 ? Math.round(item.totalMs / item.calls) : 0,
      lastError: item.lastError,
      lastErrorAt: item.lastErrorAt
    }))
    .sort((a, b) => b.calls - a.calls);
  return {
    success: true,
    version: String(version || ''),
    startedAt,
    uptimeSec: Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)),
    memoryRssMb: rssBytes ? Math.round(rssBytes / (1024 * 1024) * 10) / 10 : null,
    todayDate: currentDay,
    today: { ...today },
    sinceStart: { ...sinceStart },
    hourly: hourly.map(h => ({ ...h })),
    sources,
    settingsSummary: { ...settingsSummary }
  };
}

export function resetStatsForTest() {
  currentDay = shanghaiParts().date;
  today = emptyCounters();
  for (const k of Object.keys(sinceStart)) sinceStart[k] = 0;
  hourly = Array.from({ length: 24 }, (_, h) => ({ hour: String(h).padStart(2, '0'), requests: 0, danmuReturned: 0 }));
  sourceStats.clear();
}
