import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Globals, globals } from './configs/globals.js';
import { Envs } from './configs/envs.js';
import { handleRequest } from './worker.js';
import { handleConfig } from './apis/system-api.js';
import { addAnime } from './utils/cache-util.js';
import { getSourceByKey } from './sources/registry.js';
import {
  deriveAutoPlatformGroups, parsePlatformGroups, parsePlatformList,
  classifyByTitleMarkers, classifyFromSavedAnimes, classifyByTmdbSearch,
  buildTypePlatformPlan, buildTypePlatformStages, stripDubSuffixText
} from './utils/platform-policy-util.js';
import { stripDubSuffix, personLookupVariants, selectTmdbActorCandidate } from './utils/tmdb-util.js';
import { filterDanmusByBlockedWords } from './utils/danmu-util.js';
import {
  resetStatsForTest, recordApiRequest, observeLogForStats, recordDanmuReturned,
  trackSourcePromise, getStatsSnapshot
} from './utils/stats-util.js';

function reset(env = {}) {
  Globals.init({
    TOKEN: '87654321', SOURCE_ORDER: 'tencent,bilibili', PLATFORM_ORDER: 'tencent,bilibili',
    TITLE_MAPPING_TABLE: '', MERGE_SOURCE_PAIRS: '', MATCH_SEARCH_BUDGET_MS: '30',
    USE_BANGUMI_DATA: 'false', RATE_LIMIT_MAX_REQUESTS: '0', LOCAL_CACHE_ENABLED: 'false', LOCAL_REDIS_URL: '',
    BILIBILI_UGC_ENABLED: 'false', BLOCK_DOMESTIC_CELEBRITIES: 'false', BLOCKED_WORDS: '', LOG_LEVEL: 'error',
    TMDB_API_KEY: '', PROXY_URL: '', REMEMBER_LAST_SELECT: 'false',
    ANIME_PLATFORM_ORDER: '', NON_ANIME_EXCLUDED_PLATFORMS: '', TYPE_PLATFORM_UNKNOWN_MODE: 'all',
    ...env
  });
  Globals.animes = [];
  Globals.episodeIds = [];
  Globals.episodeNum = 10001;
  Globals.searchCache = new Map();
  Globals.commentCache = new Map();
  Globals.favoriteCache = new Map();
  Globals.lastSelectMap = new Map();
  Globals.requestHistory = new Map();
  Globals.localCacheValid = false;
  Globals.localRedisValid = false;
  Globals.redisValid = false;
  Globals.aiValid = false;
  resetStatsForTest();
}

function installSource(source, data, onSearch = () => {}) {
  const instance = getSourceByKey(source);
  const originalSearch = instance.search;
  const originalHandle = instance.handleAnimes;
  instance.search = async (...args) => {
    onSearch(source, args);
    return []; // 由 handleAnimes 产出候选，这里只返回空原始结果
  };
  instance.handleAnimes = async (_raw, _title, results, details) => {
    if (!data) return;
    addAnime(data, details);
    const { links, ...dto } = data;
    results.push(dto);
  };
  return () => { instance.search = originalSearch; instance.handleAnimes = originalHandle; };
}

function makeAnime(source, title, type, idOffset, tag) {
  const baseId = 5000 + idOffset * 10;
  return { animeId: baseId, bangumiId: `${source}-${idOffset}`, animeTitle: `${title}${type === '动漫' ? '(2020)【动漫】' : '(2019)【电视剧】'}from ${source}`, source, type,
    episodeCount: 3, links: [1, 2, 3].map(n => ({ url: source === 'bilibili' ? String(70000000 + idOffset * 10 + n) : `https://v.qq.com/x/cover/${source}${idOffset}/ep${n}.html`, title: `${tag || '第'}${n}${type === '动漫' ? '话' : '集'}` })) };
}

async function postMatch(fileName) {
  const req = new Request('http://localhost/87654321/api/v2/match', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fileName }) });
  const res = await handleRequest(req, Globals.env);
  assert.equal(res.status, 200);
  return res.json();
}

test('平台策略纯函数：auto 派生、类型标签、缓存类型、TMDb 年份消歧与配音后缀', () => {
  assert.deepEqual(deriveAutoPlatformGroups({ sourceOrder: ['hongguo', 'bilibili', 'tencent', 'youku'], mergeSourcePairs: [{ primary: 'bilibili', secondaries: ['tencent'] }, { primary: 'hongguo', secondaries: [] }], allowed: ['hongguo', 'bilibili', 'tencent', 'youku'] }), ['bilibili&tencent', 'hongguo', 'youku']);
  assert.deepEqual(parsePlatformGroups('bilibili&bahamut,dandan&jcy,jcy', ['bilibili', 'bahamut', 'jcy']), ['bilibili&bahamut', 'jcy']);
  assert.deepEqual(parsePlatformList('bilibili,bahamut,dongmanguo,jcy,bilibili', ['bilibili', 'jcy']), ['bilibili', 'jcy']);

  assert.equal(classifyByTitleMarkers('凡人修仙传(2020)【动漫】from bilibili'), 'anime');
  assert.equal(classifyByTitleMarkers('庆余年(2019)【电视剧】from tencent'), 'non-anime');
  assert.equal(classifyByTitleMarkers('庆余年 S01E01'), 'unknown');
  assert.equal(classifyFromSavedAnimes('鬼灭之刃 粤配版 S01E01', [{ animeTitle: '鬼灭之刃(2019)【动漫】from bilibili', type: '动漫' }]), 'anime');

  const results = [
    { id: 1, name: '凡人修仙传', media_type: 'tv', genre_ids: [18], first_air_date: '2025-01-01' },
    { id: 2, name: '凡人修仙传', media_type: 'tv', genre_ids: [16], first_air_date: '2020-07-25' }
  ];
  assert.equal(classifyByTmdbSearch(results, '凡人修仙传', 'tv', 2020), true);
  assert.equal(classifyByTmdbSearch(results, '凡人修仙传', 'tv', 2025), false);
  assert.equal(classifyByTmdbSearch(results, '凡人修仙传', 'tv', null), null);

  assert.equal(stripDubSuffix('鬼灭之刃 粤配版'), '鬼灭之刃');
  assert.equal(stripDubSuffix('鬼灭之刃 普通话版'), '鬼灭之刃');
  assert.equal(stripDubSuffix('鬼灭之刃 剧场版'), '鬼灭之刃 剧场版');
  assert.equal(stripDubSuffixText('鬼灭之刃 粤配版(2022)'), '鬼灭之刃 粤配版(2022)');
  const variants = personLookupVariants('鬼灭之刃 粤配版(2022)【TV动画】from bilibili');
  assert.ok(variants.indexOf('鬼灭之刃') > 0 && variants.indexOf('鬼灭之刃') < 5, JSON.stringify(variants));
  const tradVariants = personLookupVariants('滄元圖 第一部(2023)', ['Cang Yuan Tu']); assert.ok(tradVariants.includes('Cang Yuan Tu') && tradVariants[0] === '沧元图 第一部', JSON.stringify(tradVariants));

  const cand = [{ id: 100, name: '鬼灭之刃', media_type: 'tv', first_air_date: '2019-04-06', genre_ids: [16] }];
  assert.equal(selectTmdbActorCandidate(cand, '鬼灭之刃 粤配版(2022)', { query: '鬼灭之刃' }), null);
  assert.equal(selectTmdbActorCandidate(cand, '鬼灭之刃 粤配版(2022)', { query: '鬼灭之刃', allowYearGap: true })?.id, 100);
});

test('类型平台计划与阶段构建：动漫专用顺序、非动漫剔除、未知两阶段', () => {
  const baseOpts = { sourceOrder: ['tencent', 'bilibili', 'bahamut', 'jcy', 'hongguo'], platformOrderArr: ['tencent&bilibili', 'bahamut&jcy', null], nonAnimeExcludedRaw: 'bilibili,bahamut,jcy' };
  const animePlan = buildTypePlatformPlan({ ...baseOpts, typeKind: 'anime', animePlatformOrderRaw: 'bilibili&bahamut,jcy' });
  assert.equal(animePlan.applied, true);
  assert.deepEqual(animePlan.platformOrder, ['bilibili&bahamut', 'jcy', null]);
  const animeStages = buildTypePlatformStages(animePlan, ['x']);
  assert.ok(animeStages[0].excludedSources instanceof Set && animeStages[0].excludedSources.size === 0);

  const nonAnimePlan = buildTypePlatformPlan({ ...baseOpts, typeKind: 'non-anime' });
  assert.equal(nonAnimePlan.applied, true);
  const nonStages = buildTypePlatformStages(nonAnimePlan, ['default']);
  assert.ok(nonStages[0].excludedSources.has('bahamut') && nonStages[0].excludedSources.has('jcy'));

  const unknownTwo = buildTypePlatformPlan({ ...baseOpts, typeKind: 'unknown', unknownMode: 'two-stage' });
  assert.equal(unknownTwo.applied, true);
  assert.equal(unknownTwo.fallbackStages.length, 1);
  const unknownAll = buildTypePlatformPlan({ ...baseOpts, typeKind: 'unknown', unknownMode: 'all' });
  assert.equal(unknownAll.applied, false);
  assert.ok(buildTypePlatformStages(unknownAll, ['default'])[0].excludedSources instanceof Set);
});


test('动漫平台顺序默认继承 MERGE_SOURCE_PAIRS 合并组与 SOURCE_ORDER（auto 或空）', () => {
  const sourceOrder = ['tencent', 'bilibili', 'hongguo', 'youku'];
  const mergeSourcePairs = [{ primary: 'bilibili', secondaries: ['tencent'] }];
  const platformOrderArr = ['bilibili', 'tencent', null];
  for (const animeRaw of ['auto', '']) {
    const plan = buildTypePlatformPlan({
      typeKind: 'anime', typeSource: 'tmdb-genre', sourceOrder, platformOrderArr,
      animePlatformOrderRaw: animeRaw, nonAnimeExcludedRaw: 'bahamut,jcy',
      unknownMode: 'all', mergeSourcePairs
    });
    assert.equal(plan.applied, true);
    assert.deepEqual(plan.platformOrder, ['bilibili&tencent', 'hongguo', 'youku', null]);
  }
  const custom = buildTypePlatformPlan({
    typeKind: 'anime', typeSource: 'tmdb-genre', sourceOrder, platformOrderArr,
    animePlatformOrderRaw: 'youku&tencent,hongguo', nonAnimeExcludedRaw: 'bahamut,jcy',
    unknownMode: 'all', mergeSourcePairs
  });
  assert.deepEqual(custom.platformOrder, ['youku&tencent', 'hongguo', null]);
});

test('Globals 解析 PLATFORM_ORDER=auto 与新增 env 配置项，且进入 /api/config 分类', async () => {
  reset({
    SOURCE_ORDER: 'hongguo,bilibili,tencent,youku',
    MERGE_SOURCE_PAIRS: 'bilibili&tencent',
    PLATFORM_ORDER: 'auto',
    ANIME_PLATFORM_ORDER: 'bilibili&bahamut,jcy',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bahamut,jcy',
    TYPE_PLATFORM_UNKNOWN_MODE: 'two-stage',
    ANIME_PERSON_FILTER_BUDGET_MS: '3500',
    HONGGUO_COMMENT_CONCURRENCY: '8'
  });
  assert.deepEqual(globals.platformOrderArr, ['bilibili&tencent', 'hongguo', 'youku', null]);
  assert.equal(Envs.accessedEnvVars.get('PLATFORM_ORDER'), 'auto');
  assert.equal(globals.animePlatformOrder, 'bilibili&bahamut,jcy');
  assert.equal(globals.nonAnimeExcludedPlatforms, 'bahamut,jcy');
  assert.equal(globals.typePlatformUnknownMode, 'two-stage');
  assert.equal(globals.animePersonFilterBudgetMs, 3500);
  assert.equal(globals.hongguoCommentConcurrency, 8);

  const rawCfg = await handleConfig(); const cfg = typeof rawCfg.json === 'function' ? await rawCfg.json() : rawCfg;
  assert.equal(cfg.envs.PLATFORM_ORDER, 'auto', '/api/config 预览值也应保持 auto 字符串');
  assert.equal(cfg.originalEnvVars.PLATFORM_ORDER, 'auto');
  for (const key of ['ANIME_PLATFORM_ORDER', 'NON_ANIME_EXCLUDED_PLATFORMS', 'TYPE_PLATFORM_UNKNOWN_MODE', 'ANIME_PERSON_FILTER_BUDGET_MS', 'HONGGUO_COMMENT_CONCURRENCY']) {
    assert.ok(Object.hasOwn(cfg.envVarConfig, key), `envVarConfig 缺少 ${key}`);
  }
  // PLATFORM_ORDER='' 保持原有 [null] 语义不破坏
  reset({ PLATFORM_ORDER: '' });
  assert.deepEqual(globals.platformOrderArr, [null]);
});

test('自动匹配：普通国产剧排除 bilibili/bahamut/jcy 后只搜国产源，bilibili 组整体跳过', async t => {
  reset({
    TMDB_API_KEY: 'test-key',
    SOURCE_ORDER: 'tencent,bilibili,bahamut,jcy',
    PLATFORM_ORDER: 'bilibili&bahamut,tencent,jcy',
    ANIME_PLATFORM_ORDER: 'bilibili&bahamut,jcy',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bilibili,bahamut,jcy'
  });
  t.mock.method(globalThis, 'fetch', async input => {
    if (String(input).includes('/search/')) return Response.json({ results: [{ id: 201, name: '庆余年', media_type: 'tv', genre_ids: [18], first_air_date: '2019-11-26' }] });
    return new Response('', { status: 404 });
  });
  const calls = [];
  const restores = [
    installSource('tencent', makeAnime('tencent', '庆余年', '电视剧', 1), s => calls.push(s)),
    installSource('bilibili', null, s => calls.push(s)),
    installSource('bahamut', null, s => calls.push(s)),
    installSource('jcy', null, s => calls.push(s))
  ];
  try {
    const result = await postMatch('庆余年 S01E01');
    assert.equal(result.isMatched, true, JSON.stringify(result));
    assert.ok(result.matches[0].animeTitle.includes('from tencent'), JSON.stringify(result.matches));
    assert.deepEqual(calls, ['tencent'], `被排除的动漫平台不应发起搜索: ${calls}`);
  } finally { restores.forEach(fn => fn()); }
});

test('自动匹配：动漫剧按 ANIME_PLATFORM_ORDER 优先搜 bili+baha 组，未搜到的后续组不再启动', async t => {
  reset({
    TMDB_API_KEY: 'test-key',
    SOURCE_ORDER: 'tencent,bilibili,bahamut,jcy',
    PLATFORM_ORDER: 'tencent,jcy',
    ANIME_PLATFORM_ORDER: 'bilibili&bahamut,jcy',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bilibili,bahamut,jcy'
  });
  t.mock.method(globalThis, 'fetch', async input => {
    if (String(input).includes('/search/')) return Response.json({ results: [{ id: 202, name: '凡人修仙传', media_type: 'tv', genre_ids: [16], first_air_date: '2020-07-25' }] });
    return new Response('', { status: 404 });
  });
  const calls = [];
  const restores = [
    installSource('bilibili', makeAnime('bilibili', '凡人修仙传', '动漫', 2), s => calls.push(s)),
    installSource('bahamut', null, s => calls.push(s)),
    installSource('tencent', makeAnime('tencent', '凡人修仙传', '动漫', 3), s => calls.push(s)),
    installSource('jcy', makeAnime('jcy', '凡人修仙传', '动漫', 4), s => calls.push(s))
  ];
  try {
    const result = await postMatch('凡人修仙传 S01E01');
    assert.equal(result.isMatched, true, JSON.stringify(result));
    assert.ok(result.matches[0].animeTitle.includes('from bilibili'), JSON.stringify(result.matches));
    assert.ok(calls.includes('bilibili') && calls.includes('bahamut'), `动漫组应并发启动 bili+baha: ${calls}`);
    assert.ok(!calls.includes('tencent') && !calls.includes('jcy'), `首组命中后不应再搜后续国产/jcy组: ${calls}`);
  } finally { restores.forEach(fn => fn()); }
});

test('自动匹配：显式 @bilibili 指定平台优先于类型策略；类型未知两阶段先主源后补动漫源', async () => {
  // 显式指定平台优先
  reset({
    SOURCE_ORDER: 'tencent,bilibili',
    PLATFORM_ORDER: 'tencent,bilibili',
    ANIME_PLATFORM_ORDER: 'bilibili',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bilibili'
  });
  const explicitCalls = [];
  let restores = [
    installSource('tencent', makeAnime('tencent', '庆余年', '电视剧', 5), s => explicitCalls.push(s)),
    installSource('bilibili', makeAnime('bilibili', '庆余年', '电视剧', 6), s => explicitCalls.push(s))
  ];
  try {
    const result = await postMatch('庆余年@bilibili S01E01');
    assert.equal(result.isMatched, true, JSON.stringify(result));
    assert.ok(result.matches[0].animeTitle.includes('from bilibili'), JSON.stringify(result.matches));
  } finally { restores.forEach(fn => fn()); }

  // 类型未知 two-stage：先国产组，未命中再补动漫源
  reset({
    SOURCE_ORDER: 'tencent,bahamut',
    PLATFORM_ORDER: 'tencent,bahamut',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bahamut',
    TYPE_PLATFORM_UNKNOWN_MODE: 'two-stage'
  });
  const twoCalls = [];
  restores = [
    installSource('tencent', null, s => twoCalls.push(s)),
    installSource('bahamut', makeAnime('bahamut', '冷门某番', '动漫', 7), s => twoCalls.push(s))
  ];
  try {
    const result = await postMatch('冷门某番 S01E01');
    assert.equal(result.isMatched, true, JSON.stringify(result));
    assert.ok(result.matches[0].animeTitle.includes('from bahamut'), JSON.stringify(result.matches));
    assert.ok(twoCalls.indexOf('tencent') >= 0 && twoCalls.indexOf('tencent') < twoCalls.indexOf('bahamut'), `阶段顺序应为 tencent 先于 bahamut: ${twoCalls}`);
    assert.equal(twoCalls.filter(s => s === 'tencent').length, 1, `第二阶段不应重搜已搜过的 tencent: ${twoCalls}`);
  } finally { restores.forEach(fn => fn()); }
});

test('自动匹配：TMDB genre 识别类型带缓存，连续两集只查一次 TMDB 类型', async t => {
  reset({
    TMDB_API_KEY: 'test-key',
    SOURCE_ORDER: 'tencent,bilibili,bahamut',
    PLATFORM_ORDER: 'tencent,bahamut',
    ANIME_PLATFORM_ORDER: 'bilibili',
    NON_ANIME_EXCLUDED_PLATFORMS: 'bahamut'
  });
  let tmdbSearches = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = String(input);
    if (url.includes('/search/')) {
      tmdbSearches++;
      return Response.json({ results: [{ id: 209, name: '搜索缓存测试番', media_type: 'tv', genre_ids: [16], first_air_date: '2020-01-01' }] });
    }
    return new Response('', { status: 404 });
  });
  const calls = [];
  const restores = [
    installSource('bilibili', makeAnime('bilibili', '搜索缓存测试番', '动漫', 8), s => calls.push(s)),
    installSource('tencent', null, s => calls.push(s)),
    installSource('bahamut', null, s => calls.push(s))
  ];
  try {
    const r1 = await postMatch('搜索缓存测试番 S01E01');
    const r2 = await postMatch('搜索缓存测试番 S01E02');
    assert.equal(r1.isMatched, true, JSON.stringify(r1));
    assert.equal(r2.isMatched, true, JSON.stringify(r2));
    assert.equal(tmdbSearches, 1, `同一部作品第二集应命中 TMDB 类型缓存，实际请求 ${tmdbSearches} 次`);
  } finally { restores.forEach(fn => fn()); }
});

test('人物名单不可用负缓存 5 分钟内不重复请求外部源，且缓存 workTitles', async t => {
  reset({ TMDB_API_KEY: 'test-key', BLOCK_DOMESTIC_CELEBRITIES: 'true' });
  const { getDomesticPersonMetadataForTitle } = await import('./utils/tmdb-util.js');
  let externalFetches = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = String(input);
    externalFetches++;
    if (url.includes('/3/search/')) return Response.json({ results: [] });
    if (url.includes('/3/find/')) return Response.json({ tv_results: [], movie_results: [] });
    return new Response('not found', { status: 404 });
  });
  const title = '负缓存测试冷门配音片XYZ9911(2026)【电视剧】from bilibili';
  const first = await getDomesticPersonMetadataForTitle(title, { budgetMs: 5000 });
  assert.equal(first.status, 'unavailable');
  const afterFirst = externalFetches;
  assert.ok(afterFirst > 0);
  const start = Date.now();
  const second = await getDomesticPersonMetadataForTitle(title, { budgetMs: 5000 });
  assert.ok(Date.now() - start < 100, '负缓存命中应立即返回');
  assert.equal(externalFetches, afterFirst, `第二次查询不应再发外部请求，新增 ${externalFetches - afterFirst} 次`);
  assert.ok(Array.isArray(second.workTitles) && second.workTitles.length > 0, '负缓存仍需保留作品名用于作品名弹幕过滤');
});

test('屏蔽词正则编译缓存：同配置多次调用结果一致，改配置后即时刷新', () => {
  const danmus = [{ m: '前排打卡', p: '1,1' }, { m: '剧情真精彩', p: '2,1' }, { m: '老婆好美', p: '3,1' }];
  const first = filterDanmusByBlockedWords(danmus, '打卡,签到,老婆');
  const second = filterDanmusByBlockedWords(danmus, '打卡,签到,老婆');
  assert.deepEqual(first.map(d => d.m), ['剧情真精彩']);
  assert.deepEqual(second.map(d => d.m), ['剧情真精彩']);
  const third = filterDanmusByBlockedWords(danmus, '剧情');
  assert.deepEqual(third.map(d => d.m), ['前排打卡', '老婆好美']);
});

test('内存运行统计与 /api/stats 端点契约：排除自轮询与配置读取，统计匹配/弹幕/源耗时', async () => {
  reset();
  recordApiRequest('/api/v2/search/anime');
  recordApiRequest('/api/config');
  recordApiRequest('/api/stats');
  recordApiRequest('/api/env/set');
  recordApiRequest('/api/mapping/refresh');
  observeLogForStats('match.result', { isMatched: true, matches: [{ animeId: 1 }] });
  observeLogForStats('match.result', { isMatched: false, matches: [] });
  observeLogForStats('comment.base', { cacheHit: true });
  observeLogForStats('comment.base', { cacheHit: false });
  recordDanmuReturned(1234);
  const ok = await trackSourcePromise('tencent', async () => 'pong');
  assert.equal(ok, 'pong');
  await assert.rejects(() => trackSourcePromise('jcy', async () => { throw new Error('源超时测试'); }));

  const req = new Request('http://localhost/87654321/api/stats');
  const res = await handleRequest(req, Globals.env);
  assert.equal(res.status, 200);
  const snap = await res.json();
  assert.equal(snap.success, true);
  assert.equal(typeof snap.uptimeSec, 'number');
  assert.equal(typeof snap.today.requests, 'number');
  assert.equal(snap.today.requests, 1, `内部轮询路径不应计入业务请求: ${JSON.stringify(snap.today)}`);
  assert.equal(snap.today.matches, 2);
  assert.equal(snap.today.matchesHit, 1);
  assert.equal(snap.today.commentCacheHits, 1);
  assert.equal(snap.today.commentCacheMisses, 1);
  assert.equal(snap.today.danmuReturned, 1234);
  assert.equal(snap.hourly.length, 24);
  const tx = snap.sources.find(s => s.source === 'tencent');
  const jcy = snap.sources.find(s => s.source === 'jcy');
  assert.ok(tx && tx.calls === 1 && tx.errors === 0 && tx.avgMs >= 0);
  assert.ok(jcy && jcy.calls === 1 && jcy.errors === 1 && jcy.lastError.includes('源超时测试'));
});

test('NodeHandler 无 config/.env 时首次页面保存自动初始化并持久化（测试后清理）', async () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const envFile = path.join(repoRoot, 'config', '.env');
  const hadEnv = fs.existsSync(envFile);
  const prevEnv = hadEnv ? fs.readFileSync(envFile, 'utf8') : null;
  const fsMod = fs;
  try {
    fsMod.rmSync(envFile, { force: true });
    const { NodeHandler } = await import('./configs/handlers/node-handler.js');
    const handler = new NodeHandler();
    const ok = await handler.setEnv('TYPE_PLATFORM_UNKNOWN_MODE', 'two-stage');
    assert.equal(ok, true);
    assert.ok(fsMod.existsSync(envFile));
    assert.match(fsMod.readFileSync(envFile, 'utf8'), /^TYPE_PLATFORM_UNKNOWN_MODE=two-stage$/m);
    const okDel = await handler.delEnv('TYPE_PLATFORM_UNKNOWN_MODE');
    assert.equal(okDel, true);
    assert.ok(!/^TYPE_PLATFORM_UNKNOWN_MODE=/m.test(fsMod.readFileSync(envFile, 'utf8')));
  } finally {
    if (hadEnv) fs.writeFileSync(envFile, prevEnv, 'utf8');
    else fs.rmSync(envFile, { force: true });
  }
});

test('UI 平台设置过滤 .env 中遗留的非平台 key（如 tmdb/xigua），不会回写成脏标签', async () => {
  const { systemSettingsJsContent } = await import('./ui/js/systemsettings.js');
  const { platformJsContent } = await import('./ui/js/platform.js');
  const assertFnOk = (src, label) => { assert.doesNotThrow(() => new Function(src), label + ' syntax'); };
  assertFnOk(systemSettingsJsContent, 'systemSettings');
  assertFnOk(platformJsContent, 'platform');
  const start = systemSettingsJsContent.indexOf('function normalizeSelectedGroupValues(');
  assert.ok(start > 0);
  let depth = 0, end = -1;
  const open = systemSettingsJsContent.indexOf('{', start);
  for (let i = open; i < systemSettingsJsContent.length; i++) {
    if (systemSettingsJsContent[i] === '{') depth++;
    else if (systemSettingsJsContent[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  const fnCode = systemSettingsJsContent.slice(start, end);
  const norm = new Function('platformNameAliases', 'return (' + fnCode + ');')({});
  const opts = ['bilibili', 'bahamut', 'tencent', 'youku'];
  assert.deepEqual(Array.from(norm('tmdb,bilibili,tmdb,xigua,bahamut', 'SOURCE_ORDER', opts)), ['bilibili', 'bahamut']);
  assert.deepEqual(Array.from(norm('tmdb&bilibili,xigua,youku&bilibili,bahamut,auto', 'PLATFORM_ORDER', opts)), ['bilibili', 'youku&bilibili', 'bahamut', 'auto']);
  assert.deepEqual(Array.from(norm('tmdb,bahamut,xigua', 'ANIME_PLATFORM_ORDER', opts)), ['bahamut']);
});
