import test from 'node:test';
import assert from 'node:assert/strict';

import { Globals } from './configs/globals.js';
import { buildSearchAnimeUrl } from './apis/player-api.js';
import {
  candidateMatchesMappingTitle,
  candidateMatchesMappingQualifiers,
  mergeAutoMatchMappingRules,
  parseAutoMatchMappingRules,
  resolveAutoMatchMapping,
} from './utils/auto-match-mapping-util.js';
import { extractEpisodeNumberFromTitle, strictTitleMatch } from './utils/common-util.js';
import { resolveLocalTitleMapping, applyTitleMappingWithLog, applyRemoteTitleMappingText, resolveCachedRemoteTitleMapping } from './utils/title-mapping-url-util.js';
import { parseVerifiedRemoteRules } from './utils/auto-match-mapping-url-util.js';

test('标题映射兼容加号、逗号和空格', () => {
  Globals.init({TITLE_MAPPING_TABLE: '标题+年份，第一季->目标作品' });
  const result = resolveLocalTitleMapping('标题 年份 第一季');
  assert.equal(result.matched, true);
  assert.equal(result.title, '目标作品');
});

test('紧凑季号映射优先于裸标题，且不泄漏到其他季度', () => {
  Globals.init({TITLE_MAPPING_TABLE: '诛仙->默认标题;诛仙S04->诛仙 最终季;诛仙2026S03->第三季标题' });
  assert.equal(resolveLocalTitleMapping('诛仙', 4).title, '诛仙 最终季');
  assert.equal(applyTitleMappingWithLog('诛仙', 'test', 4), '诛仙 最终季');
  assert.equal(resolveLocalTitleMapping('诛仙', 3, 2026).title, '第三季标题');
  assert.equal(resolveLocalTitleMapping('诛仙', 2).title, '默认标题');
  Globals.init({TITLE_MAPPING_TABLE: '诛仙S04->诛仙 最终季', TITLE_MAPPING_TABLE_URL: 'https://example.test/mapping.txt' });
  assert.equal(resolveLocalTitleMapping('诛仙', 3).matched, false);
  applyRemoteTitleMappingText('https://example.test/mapping.txt', '诛仙S04->远程最终季');
  assert.equal(resolveCachedRemoteTitleMapping('诛仙', 4).title, '远程最终季');
  assert.equal(applyTitleMappingWithLog('诛仙', 'test', 4), '诛仙 最终季');
});

test('有季号也有年份时，纯季号键优先于年份键和年份季号组合键', () => {
  Globals.init({TITLE_MAPPING_TABLE: '诛仙S04->诛仙 最终季;诛仙2022S04->组合键标题;诛仙2022->年份键标题'});
  assert.equal(resolveLocalTitleMapping('诛仙', 4, 2022).title, '诛仙 最终季');
  assert.equal(resolveLocalTitleMapping('诛仙', 3, 2022).title, '年份键标题');
});

test('剧集标题下划线编号按标题集数解析', () => {
  assert.equal(extractEpisodeNumberFromTitle('【qq】 花开锦绣_31'), 31);
  assert.equal(extractEpisodeNumberFromTitle('【qq】 花开锦绣_32'), 32);
});

// 认不出明确编号就不返回数字：日期里的日、标题中间的数字都不是集号。
// 线上事故：《快乐老家》S01E01 因「2026-08-01 第6期」被读出 1 而选中第6期。
test('日期与标题中间的数字不作为集号', () => {
  assert.equal(extractEpisodeNumberFromTitle('【imgo】 2026-08-01 第6期：一起许下心愿放水灯吧'), null);
  assert.equal(extractEpisodeNumberFromTitle('【imgo】 2026-06-28 第1期：中古艺人旧事秘闻起底'), null);
  assert.equal(extractEpisodeNumberFromTitle('【imgo】 2026-09-05 番外篇：快乐老家“开放日”'), null);
  assert.equal(extractEpisodeNumberFromTitle('剧名.2026.08.01'), null);
  assert.equal(extractEpisodeNumberFromTitle('剧名 2026年8月1日'), null);
  assert.equal(extractEpisodeNumberFromTitle('【qq】 某剧 01 开场白'), null, '标题中间的数字不认');
  // 明确编号不受影响
  assert.equal(extractEpisodeNumberFromTitle('【qq】 某剧 01'), 1);
  assert.equal(extractEpisodeNumberFromTitle('【qq】 某剧第1集'), 1);
  assert.equal(extractEpisodeNumberFromTitle('【qq】 某剧.EP07'), 7);
  assert.equal(extractEpisodeNumberFromTitle('【qq】 某剧_32'), 32);
});

test('远程季集规则只能在明确范围内换算', () => {
  const { rules, warnings } = parseAutoMatchMappingRules(
    '# 注释;不得拆成规则\n吞噬星空 S04E01~E34 -> 吞噬星空{[tmdbid=123;type=tv]} S01E86~E119'
  );
  assert.deepEqual(warnings, []);
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞 噬+星空', season: 4, episode: 1 }).targetEpisode, 86);
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞噬星空', season: 4, episode: 34 }).targetEpisode, 119);
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞噬星空', season: 4, episode: 35 }), null);
});

test('TMDB 只作内部冲突校验，type=tv 不误排动画', () => {
  const { rules } = parseAutoMatchMappingRules(
    '测试 S01E01~E02 -> 目标{[tmdbid=123;type=tv]} S01E01~E02'
  );
  assert.equal(rules[0].targetType, '');
  assert.equal(candidateMatchesMappingQualifiers({ animeTitle: '目标', type: '动漫', tmdbId: 123 }, rules[0]), true);
  assert.equal(candidateMatchesMappingQualifiers({ animeTitle: '目标', type: '动漫', tmdbId: 999 }, rules[0]), false);
});

test('内部 match 搜索可禁止二次标题映射', () => {
  const url = buildSearchAnimeUrl('http://localhost/api/v2/match', '目标作品', 1, 2, true);
  assert.equal(url.searchParams.get('_skipTitleMapping'), '1');
});

test('严格模式允许完整季名对应条目内部第一季', () => {
  Globals.init({STRICT_TITLE_MATCH: 'true' });
  assert.equal(strictTitleMatch('一念永恒 第3季', '一念永恒 第3季', 1), true);
  assert.equal(strictTitleMatch('一念永恒 第2季', '一念永恒', 3), false);
});

test('季集范围外和错误季号不会过度转换', () => {
  const { rules } = parseAutoMatchMappingRules(
    '吞噬星空 S04E01~E34 -> 吞噬星空 S01E86~E119'
  );
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞噬星空', season: 3, episode: 1 }), null);
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞噬星空', season: 4, episode: 0 }), null);
  assert.equal(resolveAutoMatchMapping(rules, { title: '吞噬星空', season: 4, episode: 35 }), null);
});

test('标题只允许精确目标或明确季名后缀，拒绝近似作品', () => {
  const mapping = { targetTitle: '吞噬星空' };
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '吞噬星空(2020)【3D动漫】from tencent' }, mapping), true);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '吞噬星空 第4季' }, mapping), true);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '吞噬星空剧场版' }, mapping), false);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '吞噬星空外传' }, mapping), false);
});

test('标题后缀接受「第N部/期」季标识，与 matchSeason 一致', () => {
  const mapping = { targetTitle: '仙剑奇侠传' };
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '仙剑奇侠传 第一部(2005)【电视剧】from youku' }, mapping), true);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '仙剑奇侠传 第2部' }, mapping), true);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '仙剑奇侠传 第三期' }, mapping), true);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '仙剑奇侠传外传' }, mapping), false);
  assert.equal(candidateMatchesMappingTitle({ animeTitle: '仙剑奇侠传幻璃镜' }, mapping), false);
});

test('本机季集规则优先于相同键的远程缓存规则', () => {
  const local = parseAutoMatchMappingRules('作品 S01E01~E03 -> 本机目标 S01E11~E13').rules;
  const remote = parseAutoMatchMappingRules('作品 S01E01~E03 -> 远程目标 S01E21~E23').rules;
  const result = resolveAutoMatchMapping(mergeAutoMatchMappingRules(local, remote), {
    title: '作品', season: 1, episode: 2
  });
  assert.equal(result.origin, 'local');
  assert.equal(result.targetTitle, '本机目标');
  assert.equal(result.targetEpisode, 12);
});

test('开放规则可供本机手工设置，有限规则在重叠处更具体', () => {
  const { rules, warnings } = parseAutoMatchMappingRules([
    '作品 S01E01 -> 连载目标 S01E51',
    '作品 S01E01~E03 -> 已确认目标 S01E11~E13',
  ].join('\n'));
  assert.deepEqual(warnings, []);
  assert.equal(resolveAutoMatchMapping(rules, { title: '作品', season: 1, episode: 2 }).targetTitle, '已确认目标');
  assert.equal(resolveAutoMatchMapping(rules, { title: '作品', season: 1, episode: 4 }).targetEpisode, 54);
});

test('季集起始点规则命中后按集数差值自动递增', () => {
  const { rules, warnings } = parseAutoMatchMappingRules('永生 S05E02 -> 永生 S01E58');
  assert.deepEqual(warnings, []);
  assert.equal(resolveAutoMatchMapping(rules, { title: '永生', season: 5, episode: 1 }), null);
  assert.equal(resolveAutoMatchMapping(rules, { title: '永生', season: 5, episode: 2 }).targetEpisode, 58);
  assert.equal(resolveAutoMatchMapping(rules, { title: '永生', season: 5, episode: 3 }).targetEpisode, 59);
  assert.equal(resolveAutoMatchMapping(rules, { title: '永生', season: 5, episode: 10 }).targetEpisode, 66);
});

test('远程季集表保留单点起始规则', () => {
  const rules = parseVerifiedRemoteRules('永生 S05E02 -> 永生 S01E58');
  assert.equal(rules.length, 1);
  assert.equal(rules[0].bounded, false);
});

test('显式双向季集规则分别递增，不自动反转单向规则', () => {
  const oneWay = parseAutoMatchMappingRules('永生 S05E02 -> 永生 S01E58').rules;
  assert.equal(resolveAutoMatchMapping(oneWay, { title: '永生', season: 1, episode: 58 }), null);
  const { rules, warnings } = parseAutoMatchMappingRules([
    '永生 S05E02 -> 永生 S01E58',
    '永生 S01E58 -> 永生 S05E02',
  ].join('\n'));
  assert.deepEqual(warnings, []);
  const forward = resolveAutoMatchMapping(rules, { title: '永生', season: 5, episode: 3 });
  const reverse = resolveAutoMatchMapping(rules, { title: '永生', season: 1, episode: 59 });
  assert.equal(forward.targetSeason, 1);
  assert.equal(forward.targetEpisode, 59);
  assert.equal(reverse.targetSeason, 5);
  assert.equal(reverse.targetEpisode, 3);
});

test('无效和不等长范围不会进入规则表', () => {
  const { rules, warnings } = parseAutoMatchMappingRules([
    '作品 S01E01~E03 -> 目标 S01E11~E12',
    '作品 S01E01~E03 -> 目标 S01E11',
  ].join('\n'));
  assert.equal(rules.length, 0);
  assert.equal(warnings.length, 2);
});

test('TMDB 标记从检索标题剥离且不作为播放器标题输出', () => {
  const { rules } = parseAutoMatchMappingRules(
    '作品 S01E01~E02 -> 目标作品{[tmdbid=12345;type=tv]} S01E11~E12'
  );
  assert.equal(rules[0].targetTitle, '目标作品');
  assert.equal(rules[0].targetDisplayTitle, '目标作品');
  assert.equal(rules[0].targetTmdbId, 12345);
  assert.equal(JSON.stringify({ animeTitle: rules[0].targetDisplayTitle }).includes('tmdb'), false);
});
