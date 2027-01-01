import { isSupportedSource, sourceForUrl } from '../sources/policy.js';
import { canonicalPlatformName } from './platform-util.js';
import { normalizeWorkKey } from './platform-policy-util.js';
import { extractEpisodeNumberFromTitle, extractYear, convertChineseNumber, isPromoBlurbTitle } from './common-util.js';
import { resolveEpisodeSources } from './episode-source-util.js';
import { normalizeMergedSourceUrl, MERGE_DELIMITER } from './merge-util.js';

const EDITORIAL_TITLE_RE = /预告|预览|先导|片花|前瞻|宣传|花絮|彩蛋|幕后|专访|采访|解说|深度解读|影评|解析|盘点|混剪|回顾|速看|reaction|trailer|making of|behind the scenes/i;
const DUB_MARKER_RE = /粤配|国配|粤语|普通话配音|国语配音|日配|中配/g;

function sourceForSegment(segment) {
  const prefix = segment.match(/^([a-z][a-z0-9]*):/i)?.[1];
  if (prefix && isSupportedSource(prefix)) return canonicalPlatformName(prefix);
  if (/^https?:\/\//i.test(segment)) return sourceForUrl(segment);
  return null;
}

export function combineMergedUrls(urlA, urlB, fallbackSourceA = '', fallbackSourceB = '') {
  const segments = [];
  const seen = new Set();
  const append = (url, fallbackSource) => {
    const fb = fallbackSource ? canonicalPlatformName(String(fallbackSource).trim()) : '';
    for (const raw of String(url || '').split(MERGE_DELIMITER)) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const prefix = trimmed.match(/^([a-z][a-z0-9]*):/i)?.[1];
      const segSource = sourceForSegment(trimmed) || fb;
      let normalized;
      if (prefix && isSupportedSource(prefix)) normalized = trimmed;
      else if (segSource) normalized = `${segSource}:${trimmed}`;
      else normalized = normalizeMergedSourceUrl(trimmed, fb).trim();
      if (!normalized) continue;
      const key = sourceForSegment(normalized) || normalized;
      if (seen.has(key)) continue;
      seen.add(key);
      segments.push(normalized);
    }
  };
  append(urlA, fallbackSourceA);
  append(urlB, fallbackSourceB);
  return segments.join(MERGE_DELIMITER);
}

function identityPlatforms(animeTitle, source) {
  const names = new Set();
  const add = value => {
    const canonical = canonicalPlatformName(String(value || '').trim());
    if (canonical) names.add(canonical);
  };
  const from = String(animeTitle || '').match(/from\s+([a-zA-Z0-9&＆]+)/i)?.[1];
  if (from) String(from).split(/[&＆]/).forEach(add);
  else add(source);
  return names;
}

function candidatePlatforms(candidate) {
  const names = identityPlatforms(candidate?.animeItem?.animeTitle, candidate?.animeItem?.source);
  for (const ep of candidate?.episodes || []) for (const source of resolveEpisodeSources(ep)) names.add(source);
  return [...names];
}

function memberPlatforms(full) {
  const names = identityPlatforms(full?.animeTitle, full?.source);
  for (const link of full?.links || []) for (const source of resolveEpisodeSources(link)) names.add(source);
  return [...names];
}

function platformRank(platforms, platformGroups = []) {
  let fallback = Infinity;
  for (let i = 0; i < platformGroups.length; i++) {
    const group = platformGroups[i];
    if (group === null || group === undefined || group === '') { fallback = Math.min(fallback, i); continue; }
    const members = new Set(String(group).split(/[&＆]/).map(part => canonicalPlatformName(part.trim())).filter(Boolean));
    if (platforms.some(platform => members.has(platform))) return i;
  }
  return fallback;
}

function orderSources(sources, platformGroups = [], sourceOrder = []) {
  const present = new Set((sources || []).map(source => canonicalPlatformName(source)).filter(Boolean));
  const ordered = [];
  const push = value => {
    const canonical = canonicalPlatformName(String(value || '').trim());
    if (canonical && present.has(canonical) && !ordered.includes(canonical)) ordered.push(canonical);
  };
  for (const group of platformGroups) if (group) String(group).split(/[&＆]/).forEach(push);
  for (const source of sourceOrder) push(source);
  for (const source of [...present].sort()) push(source);
  return ordered;
}

function replaceFromSuffix(title, sources, append = false) {
  const text = String(title || '');
  if (!sources.length) return text;
  const suffix = 'from ' + sources.join('&');
  if (/from\s+[a-z0-9&＆]+\s*$/i.test(text)) return text.replace(/\s*from\s+[a-z0-9&＆]+\s*$/i, ' ' + suffix);
  return append ? (text ? text + ' ' + suffix : suffix) : text;
}

function episodeNumber(ep) {
  const fromTitle = extractEpisodeNumberFromTitle(ep?.episodeTitle || ep?.title);
  if (fromTitle !== null && fromTitle !== undefined) return fromTitle;
  const value = Number(ep?.episodeNumber);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function normalizedTitleKey(value) {
  return String(value || '').replace(/[【】\[\]\s]/g, '').toLowerCase();
}

function linkSource(link, fallbackSource = '') {
  for (const segment of String(link?.url || '').split(MERGE_DELIMITER)) {
    const source = sourceForSegment(segment.trim());
    if (source) return source;
  }
  const tag = String(link?.title || '').match(/^【([^】]+)】/)?.[1];
  if (tag && isSupportedSource(tag)) return canonicalPlatformName(tag);
  return fallbackSource;
}

function isPromoLinkTitle(title) {
  const text = String(title || '');
  return EDITORIAL_TITLE_RE.test(text) || isPromoBlurbTitle(text);
}

export function consolidateSearchEpisodeResults(results, {
  featureRequest = false,
  targetEpisode = null,
  platformGroups = [],
  preferFeature = null,
  isFeatureEpisode = null,
  sourceOrder = []
} = {}) {
  if (!Array.isArray(results) || !results.length) return [];
  const nonEmpty = results.filter(result => Array.isArray(result?.episodes) && result.episodes.length > 0);
  if (!nonEmpty.length) return [];
  const ranked = nonEmpty.map((result, index) => {
    const episodes = Array.isArray(result?.episodes) ? result.episodes : [];
    return {
      result,
      index,
      rank: platformRank(candidatePlatforms(result), platformGroups),
      mergedCount: episodes.filter(ep => String(ep?.url || '').includes(MERGE_DELIMITER)).length,
      episodeCount: episodes.length
    };
  });
  ranked.sort((a, b) => a.rank - b.rank || b.mergedCount - a.mergedCount || b.episodeCount - a.episodeCount || a.index - b.index);
  const backbone = ranked[0].result;
  const backboneAnime = backbone.animeItem || {};
  const backboneSource = backboneAnime.source || '';
  const isFeature = ep => (typeof isFeatureEpisode === 'function' ? Boolean(isFeatureEpisode(ep)) : null);

  let mergedEpisodes = [];
  if (Number.isInteger(targetEpisode) && targetEpisode > 0) {
    const firstEntry = ranked.find(entry => (entry.result.episodes || []).length);
    if (firstEntry) {
      const baseEp = firstEntry.result === backbone ? backbone.episodes[0] : firstEntry.result.episodes[0];
      const baseFeature = isFeature(baseEp);
      let url = baseEp?.url || '';
      let fallback = linkSource(baseEp, firstEntry.result.animeItem?.source || backboneSource);
      for (const entry of ranked) {
        if (entry.result === firstEntry.result) continue;
        for (const ep of entry.result.episodes || []) {
          if (isFeatureEpisode && baseFeature === true && isFeature(ep) === false) continue;
          const epSource = linkSource(ep, entry.result.animeItem?.source || fallback);
          url = combineMergedUrls(url, ep?.url || '', fallback, epSource);
          fallback = fallback || epSource;
        }
      }
      mergedEpisodes = [{ ...baseEp, url }];
    }
  } else {
    const slots = new Map();
    const orderedKeys = [];
    for (const entry of ranked) {
      const entrySource = entry.result.animeItem?.source || '';
      for (const ep of entry.result.episodes || []) {
        const n = episodeNumber(ep);
        let key;
        if (featureRequest) key = 'feature';
        else if (n !== null) key = 'ep:' + n;
        else key = normalizedTitleKey(ep.episodeTitle || ep.title) || 'url:' + (ep.url || '');
        const existing = slots.get(key);
        if (!existing) {
          slots.set(key, { episode: { ...ep, url: ep?.url || '' }, number: n, key });
          orderedKeys.push(key);
          continue;
        }
        if (isFeatureEpisode) {
          const slotFeature = Boolean(isFeatureEpisode(existing.episode));
          const epFeature = Boolean(isFeatureEpisode(ep));
          if (slotFeature !== epFeature) {
            if (!slotFeature && epFeature) existing.episode = { ...ep, url: ep?.url || '' };
            continue;
          }
        }
        const slotSource = linkSource(existing.episode, entrySource);
        const epSource = linkSource(ep, entrySource);
        existing.episode = { ...existing.episode, url: combineMergedUrls(existing.episode.url, ep?.url || '', slotSource, epSource) };
        if (existing.number === null && n !== null) existing.number = n;
      }
    }
    const entries = orderedKeys.map((key, index) => ({ ...slots.get(key), index }));
    entries.sort((a, b) => {
      if (a.number === null && b.number === null) return a.index - b.index;
      if (a.number === null) return 1;
      if (b.number === null) return -1;
      return a.number - b.number || a.index - b.index;
    });
    mergedEpisodes = entries.map(entry => entry.episode);
  }

  const sources = [];
  for (const ep of mergedEpisodes) for (const source of resolveEpisodeSources(ep)) if (!sources.includes(source)) sources.push(source);
  const orderedSources = orderSources(sources, platformGroups, sourceOrder);
  const animeTitle = replaceFromSuffix(backboneAnime.animeTitle, orderedSources, false);
  return [{
    ...backbone,
    animeItem: { ...backboneAnime, animeTitle },
    episodes: mergedEpisodes
  }];
}

function extractTitleYear(anime) {
  const year = extractYear(anime?.animeTitle || '');
  if (year) return year;
  const match = String(anime?.startDate || '').match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : null;
}

function explicitSeason(title) {
  const text = String(title || '');
  const match = text.match(/第\s*([0-9一二三四五六七八九十]+)\s*季/) || text.match(/(?:^|[^A-Za-z0-9])S(\d{1,2})(?![0-9])/i);
  if (!match) return null;
  const raw = match[1];
  const value = /^\d+$/.test(raw) ? Number(raw) : convertChineseNumber(raw);
  return Number.isFinite(value) ? value : null;
}

function dubMarker(title) {
  const matches = String(title || '').match(DUB_MARKER_RE) || [];
  return [...new Set(matches)].sort().join('&');
}

function workKeys(anime) {
  const keys = [normalizeWorkKey(anime?.animeTitle || '')];
  for (const alias of Array.isArray(anime?.aliases) ? anime.aliases : []) keys.push(normalizeWorkKey(alias));
  return keys.filter(key => key.length >= 2);
}

function worksCompatible(a, b) {
  const aMain = normalizeWorkKey(a?.animeTitle || '');
  const bMain = normalizeWorkKey(b?.animeTitle || '');
  const aKeys = workKeys(a);
  const bKeys = workKeys(b);
  if (aMain.length >= 2 && bKeys.includes(aMain)) return true;
  if (bMain.length >= 2 && aKeys.includes(bMain)) return true;
  return false;
}

function animeCompatible(a, b) {
  if (!worksCompatible(a, b)) return false;
  const yearA = extractTitleYear(a);
  const yearB = extractTitleYear(b);
  if (yearA && yearB && yearA !== yearB) return false;
  const seasonA = explicitSeason(a?.animeTitle);
  const seasonB = explicitSeason(b?.animeTitle);
  if (seasonA !== null && seasonB !== null && seasonA !== seasonB) return false;
  if (dubMarker(a?.animeTitle) !== dubMarker(b?.animeTitle)) return false;
  return true;
}

export function consolidateManualAnimeGroups(fullAnimes, { platformGroups = [], sourceOrder = [], isMovie = null } = {}) {
  const items = (Array.isArray(fullAnimes) ? fullAnimes : []).filter(anime => anime && anime.type !== 'B站投稿');
  if (!items.length) return [];
  const parent = items.map((_, index) => index);
  const find = index => { while (parent[index] !== index) { parent[index] = parent[parent[index]]; index = parent[index]; } return index; };
  const union = (i, j) => { const a = find(i); const b = find(j); if (a !== b) parent[b] = a; };
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (animeCompatible(items[i], items[j])) union(i, j);
    }
  }
  const groups = new Map();
  items.forEach((anime, index) => {
    const root = find(index);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push({ anime, index });
  });
  const groupsOut = [];
  for (const members of groups.values()) {
    const ranked = members.map(({ anime, index }) => {
      const links = Array.isArray(anime.links) ? anime.links : [];
      return {
        anime, index,
        rank: platformRank(memberPlatforms(anime), platformGroups),
        linkCount: links.length,
        mergedCount: links.filter(link => String(link?.url || '').includes(MERGE_DELIMITER)).length
      };
    });
    ranked.sort((a, b) => a.rank - b.rank || b.linkCount - a.linkCount || b.mergedCount - a.mergedCount || a.index - b.index);
    const baseFull = ranked[0].anime;
    const movieMode = ranked.some(({ anime }) => typeof isMovie === 'function' ? Boolean(isMovie(anime)) : /电影/.test(anime?.type || ''));
    const slots = new Map();
    const orderedKeys = [];
    const appendLink = link => {
      const n = episodeNumber(link);
      let key;
      if (movieMode) key = 'movie-feature';
      else if (n !== null) key = 'ep:' + n;
      else key = normalizedTitleKey(link?.title) || 'url:' + (link?.url || '');
      const source = linkSource(link, baseFull?.source || '');
      const normalizedUrl = combineMergedUrls(link?.url || '', '', source, source);
      const existing = slots.get(key);
      if (!existing) {
        slots.set(key, { url: normalizedUrl, title: link?.title || '', episodeNumber: link?.episodeNumber, number: n, source });
        orderedKeys.push(key);
        return;
      }
      const existingPromo = isPromoLinkTitle(existing.title);
      const linkPromo = isPromoLinkTitle(link?.title);
      if (existingPromo && !linkPromo) {
        existing.url = normalizedUrl;
        existing.title = link?.title || existing.title;
        existing.source = source || existing.source;
        if (link?.episodeNumber != null) existing.episodeNumber = link.episodeNumber;
      } else if (!existingPromo && linkPromo) {
        // 非宣传链接优先，不合并宣传 URL
      } else {
        const combined = combineMergedUrls(existing.url, normalizedUrl, existing.source, source);
        if (combined && combined !== existing.url) existing.url = combined;
      }
      if (existing.number === null && n !== null) existing.number = n;
    };
    for (const { anime } of ranked) {
      const links = Array.isArray(anime.links) ? anime.links : [];
      // 电影模式优先只保留正片/版本标签链接，避免预告与宣传短片混入手动搜索结果
      const nonPromo = movieMode ? links.filter(link => !isPromoLinkTitle(link.title)) : links;
      for (const link of (nonPromo.length ? nonPromo : links)) appendLink(link);
    }
    const entries = orderedKeys.map((key, index) => ({ ...slots.get(key), index }));
    entries.sort((a, b) => {
      if (a.number === null && b.number === null) return a.index - b.index;
      if (a.number === null) return 1;
      if (b.number === null) return -1;
      return a.number - b.number || a.index - b.index;
    });
    const mergedLinks = entries.map(entry => ({
      url: entry.url,
      title: entry.title,
      ...(entry.episodeNumber != null ? { episodeNumber: entry.episodeNumber } : {})
    }));
    const sources = [];
    for (const link of mergedLinks) for (const source of resolveEpisodeSources(link)) if (!sources.includes(source)) sources.push(source);
    const combinedSources = orderSources(sources, platformGroups, sourceOrder);
    const memberIds = [...new Set(members.map(({ anime }) => anime.animeId + ':' + (anime.source || '')))];
    groupsOut.push({ baseFull, mergedLinks, combinedSources, memberIds });
  }
  return groupsOut;
}
