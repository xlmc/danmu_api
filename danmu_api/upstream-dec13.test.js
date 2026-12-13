// 选择性吸收上游至 90af597（xdanmu-v0.134）的回归用例：
// 红果设备身份轮换与 App 优先、B 站预告集过滤、TMDB 跨季边界去重、
// 特别篇归入第 0 季、配音版本标注原位替换、映射表旧写法配音词归一、集号弱前缀策略。

import test from 'node:test';
import assert from 'node:assert/strict';

import { Envs } from './configs/envs.js';
import { Globals } from './configs/globals.js';
import BilibiliSource from './sources/bilibili.js';
import HongguoSource from './sources/hongguo.js';
import { buildTmdbSeasonBoundaries } from './utils/tmdb-util.js';
import {
  extractSeasonNumberFromAnimeTitle,
  formatDubVersionTitle,
  getExplicitSeasonNumber,
  strictTitleMatch,
  titleMatches
} from './utils/common-util.js';
import { applyMergeLogic, findSecondaryMatches } from './utils/merge-util.js';

function mockResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    url: '',
    headers: new Headers({ 'content-type': 'application/json' }),
    text: async () => (typeof data === 'string' ? data : JSON.stringify(data))
  };
}

// ---------- 红果：设备身份轮换（上游 #591） ----------

for (const [label, firstResponse] of [
  ['接口返回空响应', mockResponse('')],
  ['平台返回 code=53', mockResponse({ code: 53, message: 'device_id invalid' })]
]) {
  test(`红果设备身份被拒绝（${label}）时轮换到下一个身份并记住可用身份`, async t => {
    Globals.init({ LOG_LEVEL: 'error' });
    const source = new HongguoSource();
    t.mock.method(source, 'throttle', async () => {});
    const deviceIds = [];
    t.mock.method(globalThis, 'fetch', async input => {
      deviceIds.push(new URL(input).searchParams.get('device_id'));
      return deviceIds.length === 1 ? firstResponse : mockResponse({ code: 0, data: { search_tabs: [] } });
    });

    const payload = await source.request('GET', '/reading/bookapi/search/tab/v');
    assert.equal(payload.code, 0);
    assert.equal(deviceIds.length, 2, '首个设备身份被拒绝后立即换身份，不重复打同一身份');
    assert.notEqual(deviceIds[0], deviceIds[1]);
    assert.equal(source.preferredDeviceId, deviceIds[1], '成功的设备身份被记住');
  });
}

test('红果全部设备身份都不可用时报告身份与线路数量', async t => {
  Globals.init({ LOG_LEVEL: 'error' });
  const source = new HongguoSource();
  t.mock.method(source, 'throttle', async () => {});
  const deviceIds = new Set();
  t.mock.method(globalThis, 'fetch', async input => {
    deviceIds.add(new URL(input).searchParams.get('device_id'));
    return mockResponse('');
  });
  await assert.rejects(source.request('GET', '/reading/bookapi/search/tab/v'), /红果请求失败/);
  assert.ok(deviceIds.size > 1, '轮换覆盖多个设备身份');
});

// ---------- B 站：预告集与正片共用集号（上游 #589） ----------

const pgcEpisode = (id, title, extra = {}) => ({ id, aid: id * 10, cid: id * 100, title, ...extra });

test('B站番剧预告集按 badge 与 section_type 过滤，正片标题含「预告」不误删', async t => {
  Globals.init({ LOG_LEVEL: 'error' });
  t.mock.method(globalThis, 'fetch', async () => mockResponse({
    code: 0,
    result: {
      episodes: [
        pgcEpisode(1, '1'),
        pgcEpisode(2, '2', { badge: '预告' }),
        pgcEpisode(3, '第3集预告', { section_type: 1 }),
        pgcEpisode(4, '来自杀手的预告')
      ]
    }
  }));
  const episodes = await new BilibiliSource()._getPgcEpisodes('123');
  assert.deepEqual(episodes.map(ep => ep.id), [1, 4]);
});

test('B站番剧全部集都被判为预告时保留原列表', async t => {
  Globals.init({ LOG_LEVEL: 'error' });
  t.mock.method(globalThis, 'fetch', async () => mockResponse({
    code: 0,
    result: { episodes: [pgcEpisode(7, '预告', { badge: '预告' })] }
  }));
  const episodes = await new BilibiliSource()._getPgcEpisodes('456');
  assert.deepEqual(episodes.map(ep => ep.id), [7]);
});

// ---------- TMDB：跨季边界重复起点去重（上游 #585） ----------

test('TMDB 跨季边界对同一 tv id 的重复起点只保留一条', () => {
  const boundaries = buildTmdbSeasonBoundaries([
    { matchedSiteKey: 'tmdb', siteId: 'tv/100', title: '第一季' },
    { matchedSiteKey: 'tmdb', siteId: 'tv/100/season/1/episode/1', title: '第一季' },
    { matchedSiteKey: 'tmdb', siteId: 'tv/100/season/1/episode/13', title: '第二季' }
  ]);
  assert.deepEqual(boundaries.map(item => [item.order, item.startEpisode]), [[1, 1], [2, 13]]);
  // 去重后只剩一个起点，无法推导边界
  assert.equal(buildTmdbSeasonBoundaries([
    { matchedSiteKey: 'tmdb', siteId: 'tv/200' },
    { matchedSiteKey: 'tmdb', siteId: 'tv/200/season/1/episode/1' }
  ]), null);
});

// ---------- 特别篇归入第 0 季（上游 #581） ----------

test('特别篇/OVA/番外归入第 0 季并只匹配第 0 季', () => {
  for (const title of ['某番 特别篇', '某番 特別篇', '灵笼 OVA', '某番 SP2', '某番 番外篇']) {
    assert.equal(getExplicitSeasonNumber(title), 0, title);
    assert.equal(extractSeasonNumberFromAnimeTitle(title).season, 0, title);
  }
  assert.equal(getExplicitSeasonNumber('某番 第二季'), 2);
  assert.equal(getExplicitSeasonNumber('某番'), null);

  assert.equal(strictTitleMatch('某番 特别篇', '某番', 0), true);
  assert.equal(strictTitleMatch('某番 第二季', '某番', 0), false);
  assert.equal(titleMatches('某番 特别篇', '某番 特别篇', 0), true);
  assert.equal(titleMatches('某番 第二季', '某番 特别篇', 0), false);
});

// ---------- 配音版本标注原位替换（上游 #589） ----------

test('配音版本标注在括号原位替换为（国语版），不破坏 from 后缀', () => {
  assert.equal(
    formatDubVersionTitle('沧元图[国语版](2023)【动漫】from tencent'),
    '沧元图（国语版）(2023)【动漫】from tencent'
  );
  assert.equal(
    formatDubVersionTitle('沧元图（国语版）(2023)【动漫】from tencent'),
    '沧元图（国语版）(2023)【动漫】from tencent',
    '幂等'
  );
  assert.equal(formatDubVersionTitle('沧元图(2023)【动漫】from tencent'), '沧元图(2023)【动漫】from tencent');
});

test('默认剧名噪声词表覆盖配音版本标注', () => {
  const savedEnv = Envs.env;
  const savedProcess = process.env.TITLE_NOISE_FILTER;
  try {
    Envs.env = {};
    delete process.env.TITLE_NOISE_FILTER;
    for (const title of ['某番（普通话版）', '某番（港配）', '某番（粤语版）', '某番（原版）', '某番（日语）']) {
      assert.equal(Envs.resolveTitleNoiseFilter().test(title), true, title);
    }
    assert.equal(Envs.resolveTitleNoiseFilter().test('某番'), false);
  } finally {
    Envs.env = savedEnv;
    if (savedProcess !== undefined) process.env.TITLE_NOISE_FILTER = savedProcess;
  }
});

// ---------- 映射表特权规则：旧写法配音词仍能命中 ----------

const buildAnime = (animeId, animeTitle, source, titles) => ({
  animeId,
  bangumiId: String(animeId),
  animeTitle,
  aliases: [],
  source,
  typeDescription: '电视剧',
  startDate: /\(\d{4}\)/.exec(animeTitle)[1] + '-01-01T00:00:00.000Z',
  links: titles.map(title => ({ title })),
  episodeCount: titles.length
});

const matchCustomRule = (rule, primaryTitle) => {
  Globals.init({ LOG_LEVEL: 'error' });
  const savedRules = Globals.envs.customMergeRules;
  const savedEnvRules = process.env.CUSTOM_MERGE_RULES;
  try {
    process.env.CUSTOM_MERGE_RULES = rule;
    Globals.envs.customMergeRules = Envs.resolveCustomMergeRules();
    return findSecondaryMatches(
      buildAnime(1, primaryTitle, 'tencent', Array.from({ length: 42 }, () => '天涯思君不可忘')),
      [buildAnime(2, '倚天屠龙记(2003)【电视剧】from renren', 'renren', Array.from({ length: 40 }, () => '少年张无忌'))],
      new Set(),
      []
    ).length;
  } finally {
    process.env.CUSTOM_MERGE_RULES = savedEnvRules;
    Globals.envs.customMergeRules = savedRules;
  }
};

test('入池标题统一为（国语版）后，映射表里的旧写法仍能命中', () => {
  const rule = '倚天屠龙记(2003)【电视剧】@renren -> 倚天屠龙记[普通话版](2001)【电视剧】@tencent';
  assert.equal(matchCustomRule(rule, '倚天屠龙记[普通话版](2001)【电视剧】from tencent'), 1);
  assert.equal(matchCustomRule(rule, '倚天屠龙记（国语版）(2001)【电视剧】from tencent'), 1, '旧规则写法普通话版与新标题国语版等价');
  assert.equal(matchCustomRule(rule, '倚天屠龙记（粤语版）(2001)【电视剧】from tencent'), 0, '不同配音版本不因归一被误并');
});

// ---------- 集号弱前缀策略（上游 #590） ----------

test('副源集标题用「》NN开始」时仍按集号对齐', async () => {
  Globals.init({ LOG_LEVEL: 'error', MERGE_SOURCE_PAIRS: 'tencent&youku', LOCAL_CACHE_ENABLED: 'false', LOCAL_REDIS_URL: '' });
  const build = (animeId, source, titles) => ({
    animeId,
    bangumiId: String(animeId),
    animeTitle: '策略C番剧(2026)【TV动画】from ' + source,
    aliases: [],
    source,
    type: 'TV动画',
    typeDescription: 'TV动画',
    startDate: '2026-04-05',
    episodeCount: titles.length,
    links: titles.map((title, index) => ({ title, url: source + ':' + (index + 1) }))
  });
  const primary = build(1, 'tencent', [1, 2, 3].map(num => '第' + num + '集'));
  const secondary = build(2, 'youku', [1, 2, 3].map(num => '策略C番剧》0' + num + '开始'));
  Globals.animes = [primary, secondary];
  await applyMergeLogic([primary, secondary]);
  const merged = Globals.animes.find(item => item.animeTitle.includes('from tencent&youku'));
  assert.ok(merged, '产生合并条目');
  assert.deepEqual(
    merged.links.map(link => String(link.url)).filter(url => url.includes('$$$')),
    ['tencent:1$$$youku:1', 'tencent:2$$$youku:2', 'tencent:3$$$youku:3']
  );
});
