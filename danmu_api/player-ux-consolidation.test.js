import test from 'node:test';
import assert from 'node:assert/strict';
import { Globals } from './configs/globals.js';
import { handleRequest } from './worker.js';
import { extractTitleSeasonEpisode, isMovieFeatureFilmEpisode } from './apis/player-api.js';
import { isPromoBlurbTitle } from './utils/common-util.js';
import { resolveEpisodeSources } from './utils/episode-source-util.js';
import { combineMergedUrls, consolidateSearchEpisodeResults, consolidateManualAnimeGroups } from './utils/search-consolidation-util.js';
import { buildTypePlatformPlan, buildTypePlatformStages } from './utils/platform-policy-util.js';
import { resolveSourceLocation } from './sources/location.js';
import { getSourceByKey } from './sources/registry.js';
import { addAnime, findUrlById } from './utils/cache-util.js';

function reset(overrides = {}) {
  Globals.init({
    RATE_LIMIT_MAX_REQUESTS: '0', TOKEN: '87654321',
    SOURCE_ORDER: 'tencent,dongmanguo,bilibili', PLATFORM_ORDER: 'tencent', MERGE_SOURCE_PAIRS: '',
    NON_ANIME_EXCLUDED_PLATFORMS: '',
    LOCAL_CACHE_ENABLED: 'false', LOCAL_REDIS_URL: '', USE_BANGUMI_DATA: 'false',
    TITLE_MAPPING_TABLE: '', TITLE_MAPPING_TABLE_URL: '',
    AUTO_MATCH_MAPPING_TABLE: '', AUTO_MATCH_MAPPING_TABLE_URL: '',
    BILIBILI_UGC_ENABLED: 'false', TMDB_API_KEY: 'test-key', PROXY_URL: '',
    MATCH_SEARCH_BUDGET_MS: '0', LOG_LEVEL: 'error', ...overrides
  });
  Globals.animes = []; Globals.episodeIds = []; Globals.episodeNum = 10001;
  Globals.searchCache = new Map(); Globals.lastSelectMap = new Map(); Globals.queryCacheInitialized = false;
}

function mockSources(t, fixturesBySource, { searchLog = [] } = {}) {
  const calls = {};
  for (const [sourceKey, fixtures] of Object.entries(fixturesBySource)) {
    const source = getSourceByKey(sourceKey);
    if (!source) throw new Error('unknown source ' + sourceKey);
    calls[sourceKey] = [];
    t.mock.method(source, 'search', async keyword => {
      calls[sourceKey].push(keyword);
      searchLog.push({ source: sourceKey, keyword });
      return fixtures.length ? [{ title: keyword }] : [];
    });
    t.mock.method(source, 'handleAnimes', async (_raw, _title, results, details) => {
      for (const item of fixtures) {
        const anime = structuredClone(item);
        addAnime(anime, details);
        const { links, ...dto } = anime;
        if (!results.some(entry => entry.animeId === dto.animeId)) results.push(dto);
      }
    });
    t.mock.method(source, 'getEpisodeDanmu', async () => [
      { p: '0,1,16777215,1', m: sourceKey + '弹幕甲' },
      { p: '1,1,16777215,1', m: sourceKey + '弹幕乙' },
    ]);
    t.mock.method(source, 'formatComments', raw => raw);
  }
  return calls;
}

function movieRecord(source, animeTitle, type, links, id, extra = {}) {
  return {
    animeId: id, bangumiId: String(id),
    animeTitle: `${animeTitle}from ${source}`,
    source, type, typeDescription: type,
    startDate: '2026-12-18',
    aliases: ['复仇者联盟5'],
    episodeCount: links.length,
    links: links.map(link => ({ episodeNumber: undefined, ...link })),
    ...extra
  };
}

const TC_TENCENT = { title: '【tencent】 TC', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/tc_feature.html' };
const PROMOS_TENCENT = [
  { title: '《复联5》：三个时空即将相撞，X教授和万磁王试图阻止！', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/w32913o0om8.html' },
  { title: '【tencent】 《复联5》将归来，英雄集结！', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/p2.html' },
  { title: '【tencent】 毁灭博士和征服者·康到底谁厉害？', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/p3.html' },
  { title: '【tencent】 复仇者联盟5定档12月16日，终极集结！', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/p4.html' },
  { title: '【tencent】 深度解析复联5所有彩蛋与伏笔', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/p5.html' },
  { title: '【tencent】 正片预告：史无前例的终极威胁', url: 'https://v.qq.com/x/cover/mzc00200ty0frxh/p6.html' }
];
const TC_DONGMANGUO = { title: '【dongmanguo】 TC', url: 'dongmanguo:391618878825787392:en:1' };

function assertMergedUrlSegmentsResolvable(url, expectedSources = []) {
  const segments = String(url).split('$$$').map(s => s.trim()).filter(Boolean);
  for (const segment of segments) {
    const loc = resolveSourceLocation(segment);
    assert.ok(loc && loc.source, `分集 URL 段必须可解析出弹幕源: ${segment}`);
  }
  for (const source of expectedSources) assert.ok(segments.some(seg => seg.startsWith(source + ':')), `合并 URL 应包含 ${source}: 段，实际 ${url}`);
}

test('文件名括号与全角括号年份被剥离且不污染搜索关键词', async () => {
  const half = await extractTitleSeasonEpisode('复仇者联盟5(2026)');
  assert.equal(half.title, '复仇者联盟5');
  assert.equal(String(half.year), '2026');
  const full = await extractTitleSeasonEpisode('复仇者联盟5（2026）');
  assert.equal(full.title, '复仇者联盟5');
  assert.equal(String(full.year), '2026');
  const dot = await extractTitleSeasonEpisode('复仇者联盟5.2026.1080p.WEB-DL');
  assert.equal(dot.title, '复仇者联盟5');
});

test('电影正片判定区分 TC/HD 版本标签与宣传长句、解析视频', () => {
  const anime = { animeTitle: '复仇者联盟5：毁灭之日(2026)【电影】', type: '电影' };
  assert.equal(isMovieFeatureFilmEpisode({ episodeTitle: '【dongmanguo】 TC' }, anime), true);
  assert.equal(isMovieFeatureFilmEpisode({ episodeTitle: '【tencent】 HD' }, anime), true);
  assert.equal(isMovieFeatureFilmEpisode({ episodeTitle: '【tencent】 国语' }, anime), true);
  assert.equal(isMovieFeatureFilmEpisode({ episodeTitle: '复仇者联盟5：毁灭之日' }, anime), true);
  for (const promo of PROMOS_TENCENT) {
    assert.equal(isMovieFeatureFilmEpisode(promo, anime), false, `应判非正片: ${promo.title}`);
  }
  assert.equal(isPromoBlurbTitle('复仇者联盟5：毁灭之日(2026)'), false);
  assert.equal(isMovieFeatureFilmEpisode({ episodeTitle: '【dongmanguo】 TC' }, null), true);
});

test('分集源识别以分集 URL 与 source: 前缀为准', () => {
  assert.deepEqual(resolveEpisodeSources({ episodeTitle: '第1集', url: 'https://v.qq.com/x/cover/a/b.html' }), ['tencent']);
  assert.deepEqual(resolveEpisodeSources({ episodeTitle: 'TC', url: 'dongmanguo:391618878825787392:en:1' }), ['dongmanguo']);
  assert.deepEqual(
    resolveEpisodeSources({ episodeTitle: '【jcy】 第1集', url: 'tencent:https://v.qq.com/x/a$$$jcy:12345:en:1' }),
    ['tencent', 'jcy']
  );
});

test('非动漫类型首阶段排除平台后具备补搜 fallbackStages 且只搜排除源', () => {
  const plan = buildTypePlatformPlan({
    typeKind: 'non-anime', typeSource: 'tmdb-identity',
    sourceOrder: ['tencent', 'iqiyi', 'dongmanguo', 'jcy', 'bilibili'],
    platformOrderArr: ['tencent', 'tencent&dongmanguo', null],
    nonAnimeExcludedRaw: 'dongmanguo,jcy'
  });
  assert.equal(plan.applied, true);
  assert.deepEqual(plan.excludedSources.sort(), ['dongmanguo', 'jcy']);
  assert.ok(!plan.platformOrder.includes('tencent&dongmanguo'), '首阶段组内也不应保留被排除源');
  const stages = buildTypePlatformStages(plan, ['tencent']);
  assert.equal(stages.length, 2);
  assert.deepEqual([...stages[1].excludedSources], []);
  assert.deepEqual([...stages[1].onlySources].sort(), ['dongmanguo', 'jcy']);
});

test('combineMergedUrls 每段补全合法 source 前缀并按源去重', () => {
  const url = combineMergedUrls('dongmanguo:123:en:1', 'https://v.qq.com/x/a$$$dongmanguo:123:en:1', 'dongmanguo', 'tencent');
  assert.equal(url, 'dongmanguo:123:en:1$$$tencent:https://v.qq.com/x/a');
  assertMergedUrlSegmentsResolvable(url, ['dongmanguo', 'tencent']);
});

test('consolidateSearchEpisodeResults 合并电影多候选且优先正片', () => {
  const a = { animeItem: { animeTitle: '复仇者联盟5：毁灭之日(2026)【电影】from tencent', source: 'tencent' }, episodes: [{ episodeTitle: '预告片', url: 'tencent:https://v.qq.com/p' }, { episodeTitle: 'TC', url: 'tencent:https://v.qq.com/tc' }] };
  const b = { animeItem: { animeTitle: '复仇者联盟5(2026)【动漫】from dongmanguo', source: 'dongmanguo' }, episodes: [{ episodeTitle: '【dongmanguo】 TC', url: 'dongmanguo:391:en:1' }] };
  const out = consolidateSearchEpisodeResults([a, b], { featureRequest: true, platformGroups: ['tencent&dongmanguo'], isFeatureEpisode: ep => isMovieFeatureFilmEpisode(ep, a.animeItem) });
  assert.equal(out.length, 1);
  assert.equal(out[0].episodes.length, 1);
  assertMergedUrlSegmentsResolvable(out[0].episodes[0].url, ['tencent', 'dongmanguo']);
});

test('consolidateManualAnimeGroups 跨电影/动漫分类合并并剔除宣传链接', () => {
  const t = movieRecord('tencent', '复仇者联盟5：毁灭之日(2026)【电影】', '电影', [TC_TENCENT, ...PROMOS_TENCENT.slice(0, 2)], 7001);
  const d = movieRecord('dongmanguo', '复仇者联盟5(2026)【动漫】', '动漫', [TC_DONGMANGUO], 7002);
  const groups = consolidateManualAnimeGroups([t, d], { platformGroups: ['tencent&dongmanguo'], sourceOrder: ['tencent', 'dongmanguo'], isMovie: a => a.type === '电影' || a.type === '动漫' });
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].combinedSources, ['tencent', 'dongmanguo']);
  assert.equal(groups[0].mergedLinks.length, 1);
  assertMergedUrlSegmentsResolvable(groups[0].mergedLinks[0].url, ['tencent', 'dongmanguo']);
});

test('端到端 /search/episodes 收敛后 /bangumi 与 /comment 同步可用且无宣传链接', async t => {
  reset({ MERGE_SOURCE_PAIRS: '', PLATFORM_ORDER: 'tencent&dongmanguo' });
  const tFixture = movieRecord('tencent', '复仇者联盟5：毁灭之日(2026)【电影】', '电影', [TC_TENCENT, ...PROMOS_TENCENT], 8101);
  const dFixture = movieRecord('dongmanguo', '复仇者联盟5(2026)【动漫】', '动漫', [TC_DONGMANGUO], 8102);
  mockSources(t, { tencent: [tFixture], dongmanguo: [dFixture] });
  const savedFetch = globalThis.fetch;
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    if (url.pathname === '/3/movie/1003596') {
      return Response.json({ id: 1003596, title: '复仇者联盟5：毁灭之日', original_title: 'Avengers: Doomsday', release_date: '2026-12-18', genres: [{ id: 28 }] });
    }
    return new Response('{}', { status: 404 });
  };
  try {
    const base = 'http://localhost/87654321';
    const headers = { 'user-agent': 'Infuse/8.5.5793' };
    const epRes = await handleRequest(new Request(`${base}/api/v2/search/episodes?tmdbId=1003596&tmdbIdType=1`, { headers }), Globals.env, 'node', '10.0.0.11');
    assert.equal(epRes.status, 200);
    const epData = await epRes.json();
    assert.equal(epData.success, true);
    assert.equal(epData.animes.length, 1, `期望 1 个候选，实际 ${epData.animes.length}: ${JSON.stringify(epData.animes.map(a => a.animeTitle))}`);
    const item = epData.animes[0];
    assert.equal(item.episodes.length, 1, `期望只返回 1 条正片分集: ${JSON.stringify(item.episodes)}`);
    assertMergedUrlSegmentsResolvable(item.episodes[0].url, ['tencent', 'dongmanguo']);

    const bangumiRes = await handleRequest(new Request(`${base}/api/v2/bangumi/${item.animeId}`, { headers }), Globals.env, 'node', '10.0.0.11');
    const bangumiData = await bangumiRes.json();
    assert.equal(bangumiData.success, true, JSON.stringify(bangumiData));
    const bangumiEps = bangumiData.bangumi.episodes;
    assert.equal(bangumiEps.length, 1, 'bangumi 不应再返回缓存里的 7 条宣传原始分集');
    assert.equal(bangumiEps[0].episodeId, item.episodes[0].episodeId);
    assert.equal(bangumiEps[0].url, item.episodes[0].url);
    assert.equal(findUrlById(item.episodes[0].episodeId), item.episodes[0].url);

    const commentRes = await handleRequest(new Request(`${base}/api/v2/comment/${item.episodes[0].episodeId}?format=json`, { headers }), Globals.env, 'node', '10.0.0.11');
    const commentData = await commentRes.json();
    assert.equal(commentRes.status, 200);
    assert.ok(Array.isArray(commentData.comments) && commentData.comments.length > 0, `合并分集应拉到弹幕: ${JSON.stringify(commentData).slice(0, 200)}`);
  } finally {
    globalThis.fetch = savedFetch;
  }
});

test('端到端手动 /search/anime 返回合并组合平台而非零散单源', async t => {
  reset({ PLATFORM_ORDER: 'tencent&dongmanguo', SOURCE_ORDER: 'tencent,dongmanguo' });
  const tFixture = movieRecord('tencent', '复仇者联盟5：毁灭之日(2026)【电影】', '电影', [TC_TENCENT, ...PROMOS_TENCENT.slice(0, 3)], 8201);
  const dFixture = movieRecord('dongmanguo', '复仇者联盟5(2026)【动漫】', '动漫', [TC_DONGMANGUO], 8202);
  mockSources(t, { tencent: [tFixture], dongmanguo: [dFixture] });
  const base = 'http://localhost/87654321';
  const headers = { 'user-agent': 'Infuse/8.5.5793' };
  const res = await handleRequest(new Request(`${base}/api/v2/search/anime?keyword=${encodeURIComponent('复仇者联盟5')}`, { headers }), Globals.env, 'node', '10.0.0.12');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.animes.length, 1, `手动搜索应合并为 1 个组合平台条目: ${JSON.stringify(data.animes.map(a => a.animeTitle))}`);
  assert.match(data.animes[0].animeTitle, /from [a-z0-9&]*tencent[a-z0-9&]*dongmanguo|from [a-z0-9&]*dongmanguo[a-z0-9&]*tencent/i);
  const bangumiData = await (await handleRequest(new Request(`${base}/api/v2/bangumi/${data.animes[0].animeId}`, { headers }), Globals.env, 'node', '10.0.0.12')).json();
  assert.equal(bangumiData.success, true);
  assert.equal(bangumiData.bangumi.episodes.length, 1, `手动搜索合并后的分集不应残留宣传短片: ${JSON.stringify(bangumiData.bangumi.episodes)}`);
  assertMergedUrlSegmentsResolvable(bangumiData.bangumi.episodes[0].url, ['tencent', 'dongmanguo']);
});

test('端到端 /match 非动漫排除源未命中后补搜命中正片且文件名不带(2026)污染', async t => {
  reset({ NON_ANIME_EXCLUDED_PLATFORMS: 'dongmanguo', SOURCE_ORDER: 'tencent,dongmanguo,bilibili', PLATFORM_ORDER: 'tencent' });
  const tFixture = movieRecord('tencent', '复仇者联盟5(2026)【电影】', '电影', [...PROMOS_TENCENT], 8301);
  const dFixture = movieRecord('dongmanguo', '复仇者联盟5(2026)【动漫】', '动漫', [TC_DONGMANGUO], 8302);
  const calls = mockSources(t, { tencent: [tFixture], dongmanguo: [dFixture], bilibili: [] });
  const savedFetch = globalThis.fetch;
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/search/movie')) {
      return Response.json({ results: [{ id: 1003596, title: '复仇者联盟5', original_title: 'Avengers 5', release_date: '2026-12-18', genre_ids: [28] }] });
    }
    if (url.pathname === '/3/movie/1003596') {
      return Response.json({ id: 1003596, title: '复仇者联盟5', original_title: 'Avengers 5', release_date: '2026-12-18', genres: [{ id: 28, name: '动作' }] });
    }
    if (url.hostname.includes('themoviedb')) return new Response('{}', { status: 404 });
    return new Response('{}', { status: 200 });
  };
  try {
    const res = await handleRequest(new Request('http://localhost/87654321/api/v2/match', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': 'SenPlayer/5.0' },
      body: JSON.stringify({ fileName: '复仇者联盟5(2026)' })
    }), Globals.env, 'node', '10.0.0.13');
    const data = await res.json();
    assert.equal(data.isMatched, true, `非动漫排除源补搜后应命中 dongmanguo TC: ${JSON.stringify(data).slice(0, 400)}`);
    assert.ok(calls.dongmanguo.length > 0, 'fallback stage 应搜索被排除的 dongmanguo');
    assert.ok(calls.tencent.length > 0, '首阶段应搜索 tencent');
    assert.ok(calls.tencent.every(kw => !kw.includes('(2026)')), `搜索关键词不应带(2026): ${JSON.stringify(calls.tencent)}`);
    assert.ok(!data.matches[0].episodeTitle.includes('三个时空') && !data.matches[0].episodeTitle.includes('预告'), `不应选中宣传分集: ${data.matches[0].episodeTitle}`);
    const commentRes = await handleRequest(new Request(`http://localhost/87654321/api/v2/comment/${data.matches[0].episodeId}?format=json`), Globals.env, 'node', '10.0.0.13');
    const commentData = await commentRes.json();
    assert.ok(commentData.comments?.length > 0, `匹配后应能拉到弹幕: ${JSON.stringify(commentData).slice(0, 200)}`);
  } finally {
    globalThis.fetch = savedFetch;
  }
});
