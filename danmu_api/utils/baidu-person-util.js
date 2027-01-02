import { parse } from 'parse5';
import { globals } from '../configs/globals.js';
import { httpGet } from './http-util.js';
import { log } from './log-util.js';
import { simplized } from './zh-util.js';
import { cachedPersonSource, personCacheIdentity } from './person-source-cache.js';

const BASE = 'https://bkso.baidu.com';
const normalized = value => simplized(String(value || '').normalize('NFKC')).replace(/[\s\p{P}\p{S}]/gu, '');
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value || '';
function text(node) {
  if (['script', 'style', 'sup'].includes(node.tagName)) return '';
  return node.value || (node.childNodes || []).map(text).join('');
}
function descendants(node, tag) {
  return (node.childNodes || []).flatMap(child => [
    ...(child.tagName === tag ? [child] : []), ...descendants(child, tag),
  ]);
}
function page(html) {
  if (typeof html !== 'string') throw new Error('百度百科未返回网页');
  const root = parse(html);
  const heading = text(descendants(root, 'title')[0] || {});
  if (/安全验证|访问验证|验证码/.test(heading)) throw new Error('百度百科要求验证');
  return { root, heading };
}
function basicInfo(root) {
  const info = new Map();
  for (const div of descendants(root, 'div')) {
    const dt = div.childNodes?.find(node => node.tagName === 'dt' && /basicInfoItem/.test(attr(node, 'class')));
    const dd = div.childNodes?.find(node => node.tagName === 'dd');
    if (dt && dd) info.set(normalized(text(dt)), text(dd).trim());
  }
  return info;
}
function chineseNames(value) {
  return simplized(value.normalize('NFKC')).replace(/\([^)]*\)|（[^）]*）/g, '')
    .split(/[/、,，;；\n\s]+/).map(name => name.trim().replace(/\s+/g, ''))
    .filter(name => /^[\p{Script=Han}·・]{2,24}$/u.test(name)
      && !/^(?:本人|自己|未知|待定|不详|未公布|演员|角色|主持|主持人|司仪|主评委|见证人|嘉宾|常驻嘉宾|队长|成员|选手|哥哥|弟弟|.*(?:成员|選手|选手|阶段|公演|对决|战队|阵营|部落|诞生|名单|淘汰|退赛|晋级|成团|危险).*|第[0-9一二三四五六七八九十百]+.*)$/u.test(name));
}
// 省级行政区也是国产标识：综艺/真人秀条目的「地点」常直接写「福建平潭、吉林长白山」，不含“中国”。
const DOMESTIC_REGION = /中国|大陆|内地|香港|台湾|澳门|北京|天津|上海|重庆|河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|内蒙古|广西|西藏|宁夏|新疆/;

function isWorkDescription(description, mediaType) {
  if (/小说|游戏|歌曲|舞台剧|话剧/.test(description)) return false;
  const variety = /综艺|真人秀|竞演|晚会|脱口秀|音乐节目|选秀|演艺节目/.test(description);
  const movie = /电影|影片|(?:科幻|动作|剧情|喜剧|爱情|恐怖|纪录|惊悚|战争|悬疑|犯罪|灾难|奇幻|武侠|冒险)片/.test(description);
  if (mediaType === 'movie') return movie;
  if (mediaType === 'tv') return (/剧|动画|动漫/.test(description) || variety) && !movie;
  return movie || /剧|动画|动漫/.test(description) || variety;
}

// 泛化角色描述（性别、年龄、职业、亲属称谓、路人昵称）直接并入屏蔽名单会误拦普通弹幕，只从角色名中剔除。
// 明确集合 + 少量保守正则；不做「包含某字」的宽泛匹配。
const GENERIC_CHARACTER_NAMES = new Set(`
  男人 女人 男子 女子 男孩 女孩 男生 女生 男童 女童 少年 少女 小孩 孩子 儿童 婴儿
  老人 老头 老太太 老太 大爷 大妈 大叔 阿姨 叔叔 伯伯 婶婶 小伙子 小伙 姑娘 家长 大人
  父亲 母亲 爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 儿子 女儿 爷爷 奶奶 外公 外婆 姥爷 姥姥
  丈夫 妻子 老公 老婆 男朋友 女朋友 男友 女友 前夫 前妻 前男友 前女友 公公 婆婆 岳父 岳母
  舅舅 舅妈 姑姑 姑父 姨妈 姨父 兄弟 姐妹 爹 娘 父母 阿爸 阿妈 阿公 阿婆 阿哥 阿姐 阿弟 阿妹
  路人 群众 保安 保镖 警察 医生 护士 司机 服务员 店员 老板 记者 助理 秘书 邻居 同事 同学 朋友
  陌生人 手下 随从 村民 导演 编剧 主持 主持人 嘉宾 选手 人质 病人 患者 学生 老师 教练 裁判
  摄像 场务 工头 保姆 管家 大姐头 大姐 大哥
  瘦子 胖子 高个子 矮个子 小个子 大个子 秃子 瞎子 瘸子 傻子 疯子 呆子 哑巴 结巴 麻子 光头 胖墩 瘦猴 瘦高个 大块头 小不点
`.split(/\s+/).filter(Boolean));
// 林父/陈母/老父亲 这类亲属泛称；只匹配整个角色名。
const KINSHIP_CHARACTER_PATTERN = /^[\p{Script=Han}]{1,2}(?:父|母|父亲|母亲|爸爸|妈妈)$/u;
// 兔女孩 这类描述性称谓；同样要求整名匹配，保留 小橙/小姜/老宋 等有辨识度的称呼。
const DESCRIPTIVE_CHARACTER_PATTERN = /^[\p{Script=Han}]{1,2}(?:男孩|女孩|男子|女子|男人|女人|少年|少女|小孩|男童|女童)$/u;

export function isGenericCharacterName(name) {
  return typeof name === 'string'
    && (GENERIC_CHARACTER_NAMES.has(name) || KINSHIP_CHARACTER_PATTERN.test(name) || DESCRIPTIVE_CHARACTER_PATTERN.test(name));
}

/**
 * 过滤百度页面中的泛化角色描述（只用于 characterNames）。
 * 另外剔除「小/老 + 正名后缀」的派生物：同份结果里已有另一角色或演员名等于该后缀，
 * 或比后缀更长且以其结尾（如 朱美→小朱美、林三酒→小三酒、保安→老保安）。
 * 演员名不参与过滤，仅作为正名参照。
 */
export function filterGenericCharacterNames(characterNames, actorNames = []) {
  const characters = Array.isArray(characterNames) ? characterNames.filter(name => typeof name === 'string') : [];
  const canonicalNames = new Set([...characters, ...(Array.isArray(actorNames) ? actorNames.filter(name => typeof name === 'string') : [])]);
  const isDerivativeNickname = name => {
    if (!/^[小老]/.test(name)) return false;
    const rest = name.slice(1);
    if (rest.length < 2) return false;
    for (const canonical of canonicalNames) {
      if (canonical === name) continue;
      if (canonical === rest || (canonical.length > rest.length && canonical.endsWith(rest))) return true;
    }
    return false;
  };
  return characters.filter(name => !isGenericCharacterName(name) && !isDerivativeNickname(name));
}


/** Accept only this work's cast list; ignore synopsis, crew and actor biographies. */
export function extractBaiduPersonMetadata(html, { title, year = '', mediaType = '', sourceUrl = '', trustTmdbRegion = false }) {
  const { root, heading } = page(html);
  const info = basicInfo(root);
  const match = /^(.*?)（(.*?)）_百度百科$/.exec(heading) || /^(.*?)\((.*?)\)_百度百科$/.exec(heading);
  const headingTitle = (match ? match[1] : heading.replace(/_百度百科$/, '')).trim();
  // 综艺/真人秀条目不用影视字段名：时间=首播、地点=拍摄地、活动类型=类型。
  const headingDesc = match ? match[2] : (info.get(normalized('类型')) || info.get(normalized('类别'))
    || info.get(normalized('活动类型')) || info.get(normalized('节目类型')) || '');
  const aliases = (info.get(normalized('别名')) || '').split(/[\s、,，;；/]+/);
  const cnName = info.get(normalized('中文名')) || '';
  const titles = [headingTitle, cnName, ...aliases].map(normalized).filter(Boolean);

  if (!titles.includes(normalized(title)) || (headingDesc && !isWorkDescription(headingDesc, mediaType))) {
    throw new Error('百度百科作品名称或类型不一致');
  }
  const release = info.get(normalized('首播时间')) || info.get(normalized('首播日期')) || info.get(normalized('开播时间'))
    || info.get(normalized('播出日期')) || info.get(normalized('上线时间')) || info.get(normalized('上映时间'))
    || info.get(normalized('上映日期')) || info.get(normalized('时间')) || match?.[2] || '';
  const releaseYear = release.match(/(?:19|20)\d{2}/)?.[0];
  // 页面没有日期时不判年份：同名作品的消歧由 disambiguation 链接处理，不能凭缺字段否掉整条。
  if (year && releaseYear && releaseYear !== String(year)) {
    throw new Error(`百度百科作品年份不一致（页面 ${releaseYear}，作品 ${year}）`);
  }
  const region = normalized(info.get(normalized('制片地区')) || info.get(normalized('出品地区'))
    || info.get(normalized('制作国家地区')) || info.get(normalized('国家地区')) || info.get(normalized('制作地区'))
    || info.get(normalized('地区')) || info.get(normalized('拍摄地点')) || info.get(normalized('地点')) || '');
  // TMDB 已确认国产时，百度条目缺地区字段不再一票否决；明确写了海外地区仍拒绝。
  if (!DOMESTIC_REGION.test(region) && !(trustTmdbRegion && !region)) {
    throw new Error(`百度百科未确认国产或港台作品（地区：${region || '未标注'}）`);
  }
  const actorNames = new Set(), characterNames = new Set();
  const items = descendants(root, 'div').filter(node => attr(node, 'class').split(/\s+/).some(name => name.startsWith('actorItem_')));
  for (const item of items) {
    for (const dt of descendants(item, 'dt')) {
      const parts = text(dt).normalize('NFKC').split(/\s+饰\s+/);
      if (parts.length === 2) {
        chineseNames(parts[0]).forEach(name => actorNames.add(name));
        chineseNames(parts[1]).forEach(name => characterNames.add(name));
      } else if (parts.length === 1) {
        chineseNames(parts[0]).forEach(name => actorNames.add(name));
      }
    }
  }
  for (const key of ['主持人', '主持', '主要嘉宾', '嘉宾', '参演嘉宾', '滚烫家族', '常驻嘉宾', '主演', '领衔主演', '部分成员']) {
    const val = info.get(normalized(key));
    if (val) {
      chineseNames(val).forEach(name => actorNames.add(name));
    }
  }
  const tables = descendants(root, 'table');
  for (const table of tables) {
    const trs = descendants(table, 'tr');
    let actorCol = -1, roleCol = -1;
    for (const tr of trs) {
      const cells = tr.childNodes.filter(n => ['td', 'th'].includes(n.tagName));
      const labels = cells.map(c => normalized(text(c)));
      if (actorCol < 0) {
        const found = labels.findIndex(l => /^(?:演员|饰演者|配音|姓名|成员|嘉宾|选手)$/.test(l));
        const foundRole = labels.findIndex(l => /^(?:角色|人物|角色名)$/.test(l));
        if (found >= 0) {
          actorCol = found;
          roleCol = foundRole;
          continue;
        }
      }
      if (actorCol >= 0 && cells[actorCol]) {
        chineseNames(text(cells[actorCol])).forEach(name => actorNames.add(name));
        if (roleCol >= 0 && cells[roleCol]) {
          chineseNames(text(cells[roleCol])).forEach(name => characterNames.add(name));
        }
      }
      for (const cell of cells) {
        const cellText = text(cell);
        const m = cellText.match(/^(?:主持人|主持|见证人|滚烫见证人|常驻嘉宾)[·:：\s]+([\p{Script=Han}·・]{2,20})/u);
        if (m) {
          chineseNames(m[1]).forEach(name => actorNames.add(name));
        }
      }
    }
    // 综艺的「参演嘉宾」常是一张没有表头的纯名单表（如《短剧X家族》）。
    // 整表 ≥80% 是 2~4 字中文名时按演员收录；播出信息表（日期 + 长标题）不满足该形状，不会被误收。
    if (actorCol < 0) {
      const cells = descendants(table, 'td').map(cell => text(cell).trim()).filter(Boolean);
      const names = cells.filter(cell => /^[\p{Script=Han}·・]{2,4}$/u.test(cell));
      if (cells.length >= 4 && names.length >= cells.length * 0.8) {
        names.forEach(name => chineseNames(name).forEach(value => actorNames.add(value)));
      }
    }
  }
  if (actorNames.size + characterNames.size === 0) throw new Error('百度百科没有可解析的中文演员角色表');
  return { actorNames: [...actorNames], characterNames: filterGenericCharacterNames([...characterNames], [...actorNames]), sourceUrl };
}

// 只取已确认演员的身份字段，不把人物简介中的亲属、合作演员等姓名混入当前作品。
export function extractBaiduActorAliases(html, actorName) {
  const { root, heading } = page(html);
  const info = basicInfo(root);
  const names = new Set();
  const headingName = heading.replace(/（.*?）|\(.*?\)|_百度百科/g, '').trim();
  for (const value of [headingName, ...['中文名', '本名', '原名', '曾用名', '艺名', '别名'].map(key => info.get(normalized(key)) || '')]) {
    chineseNames(value).forEach(name => names.add(name));
  }
  if (![...names].some(name => normalized(name) === normalized(actorName))) throw new Error('百度百科演员身份不一致');
  return [...names];
}

const BAIDU_ATTEMPT_TIMEOUT_MS = 5000;
const BAIDU_TOTAL_BUDGET_MS = 8000;
const BAIDU_MAX_ATTEMPTS = 3;
const BAIDU_RETRY_DELAYS_MS = [200, 500];
const TRANSIENT_ERROR_CODES = new Set(['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'ECONNABORTED', 'EPIPE', 'EAI_AGAIN',
  'ENOTFOUND', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET', 'UND_ERR_ABORTED', 'UND_ERR_CLOSED']);

function errorHttpStatus(error) {
  if (Number.isFinite(error?.status)) return error.status;
  const match = /(?:HTTP error! status: |百度百科请求失败 \()(\d{3})\)?/.exec(String(error?.message || ''));
  return match ? Number(match[1]) : 0;
}

// 只有网络异常/超时/中断、HTTP 429 与 5xx 值得重试；4xx 与语义错误由调用方直接失败。
function isTransientBaiduError(error) {
  if (!error) return false;
  const status = errorHttpStatus(error);
  if (status) return status === 429 || status >= 500;
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return true;
  if (TRANSIENT_ERROR_CODES.has(error.code) || TRANSIENT_ERROR_CODES.has(error.cause?.code)) return true;
  return /fetch failed|socket hang up|network|timed? ?out|aborted|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND/i.test(String(error.message || ''));
}

function waitForRetry(delayMs, signal) {
  return new Promise(resolve => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, delayMs);
    signal.addEventListener('abort', done, { once: true });
  });
}

export async function getBaiduPersonMetadata(title, year = '', mediaType = '', { trustTmdbRegion = false } = {}) {
  const controller = new AbortController();
  const deadline = Date.now() + BAIDU_TOTAL_BUDGET_MS;
  const timer = setTimeout(() => controller.abort(), BAIDU_TOTAL_BUDGET_MS);
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 'Accept-Language': 'zh-CN,zh;q=0.9' };
  // 单次尝试：独立尝试 controller + 硬超时；总预算到期或总 abort 时立即取消并拒绝，
  // 即使底层 fetch 不响应 abort 也不会挂住整个流程。
  const attemptOnce = (url, timeoutMs) => new Promise((resolve, reject) => {
    let finished = false;
    let attemptTimer = null;
    const attempt = new AbortController();
    const cleanup = () => {
      if (attemptTimer) clearTimeout(attemptTimer);
      controller.signal.removeEventListener('abort', onTotalAbort);
    };
    const finish = (settle, value) => {
      if (finished) return;
      finished = true;
      cleanup();
      settle(value);
    };
    const onTotalAbort = () => {
      attempt.abort();
      const error = new Error('百度百科请求总预算已耗尽');
      error.name = 'AbortError';
      finish(reject, error);
    };
    if (controller.signal.aborted) {
      onTotalAbort();
      return;
    }
    controller.signal.addEventListener('abort', onTotalAbort, { once: true });
    attemptTimer = setTimeout(() => {
      const error = new Error(`百度百科单次请求超时 (${timeoutMs}ms)`);
      error.name = 'TimeoutError';
      attempt.abort();
      finish(reject, error);
    }, Math.max(1, timeoutMs));
    httpGet(globals.makeProxyUrl(url), { timeout: Math.max(1, timeoutMs), signal: attempt.signal, headers })
      .then(response => {
        if (response.status !== 200) {
          const error = new Error(`百度百科请求失败 (${response.status})`);
          error.status = response.status;
          finish(reject, error);
          return;
        }
        finish(resolve, response.data);
      })
      .catch(error => finish(reject, error));
  });
  // 每次上游读取（主条目、消歧条目、演员详情）各自有限重试：最多 3 次尝试、退避 200ms/500ms，
  // 且所有尝试共享整个 getBaiduPersonMetadata 的 8 秒总预算；总预算耗尽后不再重试。
  const read = async url => {
    let lastError = null;
    for (let attempt = 1; attempt <= BAIDU_MAX_ATTEMPTS; attempt++) {
      if (controller.signal.aborted) throw lastError || Object.assign(new Error('百度百科请求总预算已耗尽'), { name: 'AbortError' });
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw lastError || new Error('百度百科请求总预算已耗尽');
      try {
        return await attemptOnce(url, Math.min(BAIDU_ATTEMPT_TIMEOUT_MS, remaining));
      } catch (error) {
        lastError = error;
        const delay = BAIDU_RETRY_DELAYS_MS[Math.min(attempt - 1, BAIDU_RETRY_DELAYS_MS.length - 1)];
        const canRetry = attempt < BAIDU_MAX_ATTEMPTS && isTransientBaiduError(error)
          && !controller.signal.aborted && Date.now() + delay < deadline;
        if (!canRetry) throw error;
        log('warn', `[system] [person-metadata] 百度百科请求失败（第 ${attempt} 次：${error.message || error.name}），${delay}ms 后重试`);
        await waitForRetry(delay, controller.signal);
        if (controller.signal.aborted) throw error;
      }
    }
    throw lastError;
  };
  try {
    let url = `${BASE}/item/${encodeURIComponent(title)}`;
    let html = await read(url);
    let { root } = page(html);
    const links = descendants(root, 'a').filter(node => attr(node, 'href').includes('fromModule=disambiguation'));
    if (links.length) {
      const choices = new Set(links.filter(node => isWorkDescription(text(node), mediaType)
        && (!year || text(node).match(/(?:19|20)\d{2}/)?.[0] === String(year)))
        .map(node => new URL(attr(node, 'href'), BASE).href)
        .filter(href => { const target = new URL(href); return target.origin === BASE && /^\/item\/[^/]+\/\d+$/.test(target.pathname); }));
      if (choices.size !== 1) throw new Error('百度百科同名作品无法唯一匹配');
      url = [...choices][0];
      html = await read(url);
      root = page(html).root;
    }
    const result = extractBaiduPersonMetadata(html, { title, year, mediaType, sourceUrl: url, trustTmdbRegion });
    const actors = new Map();
    for (const link of descendants(root, 'a')) {
      const name = text(link).trim();
      if (!result.actorNames.includes(name) || !attr(link, 'href')) continue;
      const target = new URL(attr(link, 'href'), BASE);
      if (!['bkso.baidu.com', 'baike.baidu.com'].includes(target.hostname) || !/^\/item\/[^/]+\/\d+$/.test(target.pathname)) continue;
      actors.set(name, `${BASE}${target.pathname}`);
    }
    const actorLinks = [...actors];
    for (let i = 0; i < actorLinks.length; i += 5) {
      const aliases = await Promise.all(actorLinks.slice(i, i + 5).map(async ([name, actorUrl]) => {
        const key = await personCacheIdentity(['baidu-actor-alias-v1', name, actorUrl, globals.proxyUrl || '']);
        return cachedPersonSource(`${key}:actor-aliases`, async () => extractBaiduActorAliases(await read(actorUrl), name), Array.isArray);
      }));
      for (const alias of aliases) {
        result.actorNames = [...new Set([...result.actorNames, ...(alias.value || [])])];
        if (alias.stale) result.aliasesIncomplete = true;
      }
    }
    return result;
  } finally { clearTimeout(timer); }
}
