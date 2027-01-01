import { canonicalPlatformName, canonicalPlatformGroup } from './platform-util.js';

// 纯函数模块：不依赖 globals / node:fs，供 envs、player-api 与单元测试共同使用。

export function parsePlatformGroups(raw, allowed = []) {
  if (!raw || typeof raw !== 'string') return [];
  const allowedSet = allowed.length ? new Set(allowed) : null;
  const seen = new Set();
  const result = [];
  for (const part of raw.split(',')) {
    const group = canonicalPlatformGroup(part);
    if (!group) continue;
    const members = [...new Set(group.split('&').map(canonicalPlatformName).filter(m => m && (!allowedSet || allowedSet.has(m))))];
    if (!members.length) continue;
    const canonical = members.join('&');
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    result.push(canonical);
  }
  return result;
}

export function parsePlatformList(raw, allowed = []) {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : String(raw).split(',');
  const allowedSet = allowed.length ? new Set(allowed) : null;
  return [...new Set(items.map(canonicalPlatformName).filter(m => m && (!allowedSet || allowedSet.has(m))))];
}

// PLATFORM_ORDER=auto：按合并组顺序排前序平台组，剩余启用源按 SOURCE_ORDER 顺序单独成组。
export function deriveAutoPlatformGroups({ sourceOrder = [], mergeSourcePairs = [], allowed = [] } = {}) {
  const allowedSet = new Set(allowed);
  const enabled = [...new Set(sourceOrder)].filter(s => !allowedSet.size || allowedSet.has(s));
  const enabledSet = new Set(enabled);
  const covered = new Set();
  const groups = [];
  for (const pair of mergeSourcePairs || []) {
    const members = [pair?.primary, ...(Array.isArray(pair?.secondaries) ? pair.secondaries : [])]
      .map(canonicalPlatformName)
      .filter(m => m && enabledSet.has(m));
    const unique = [...new Set(members)];
    if (!unique.length) continue;
    const label = unique.join('&');
    if (!groups.includes(label)) groups.push(label);
    unique.forEach(m => covered.add(m));
  }
  // 未配置合并组时，跟随全部启用源作为同一个并发组，避免退化成逐源串行。
  if (!groups.length) return enabled.length ? [enabled.join('&')] : [];
  const remaining = enabled.filter(s => !covered.has(s));
  for (const s of remaining) groups.push(s);
  return groups;
}

export function isAnimeWorkType(type) {
  return /动漫|番剧|动画|anime/i.test(String(type || ''));
}

export function isNonAnimeWorkType(type) {
  const text = String(type || '').trim();
  if (!text || isAnimeWorkType(text)) return false;
  return /电视剧|剧集|连续剧|网剧|短剧|电影|综艺|纪录片|drama|movie|documentary|variety/i.test(text);
}

export function classifyByTitleMarkers(title) {
  const text = String(title || '');
  const tags = [...text.matchAll(/[【\[]([^】\]]+)[】\]]/g)].map(m => m[1]);
  if (!tags.length) return 'unknown';
  if (tags.some(t => /动漫|番剧|动画|OVA|OAD/i.test(t))) return 'anime';
  if (tags.some(t => /电视剧|短剧|综艺|纪录片/.test(t))) return 'non-anime';
  return 'unknown';
}

export function stripDubSuffixText(value) {
  return String(value || '').replace(/\s*(粤配|粤语|国语|普通话|国配|中配|台配|日配)(版|配音)?$/i, '').trim();
}

export function normalizeWorkKey(title) {
  return stripDubSuffixText(String(title || '')
    .replace(/\s*from\s+[a-z&]+.*$/i, '')
    .replace(/[【\[][^】\]]*[】\]]/g, '')
    .replace(/\s*[(（]\d{4}[)）]\s*/g, '')
    .replace(/\s+[sS]\d+[eE]\d+.*$/, '')
    .replace(/\s+第\d+[话集].*$/, ''))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

export function classifyFromSavedAnimes(title, savedAnimes = []) {
  const key = normalizeWorkKey(title);
  if (!key || !Array.isArray(savedAnimes)) return 'unknown';
  const types = savedAnimes.filter(a => a && normalizeWorkKey(a.animeTitle || a.title) === key).map(a => a.type || a.typeDescription);
  if (types.some(isAnimeWorkType)) return 'anime';
  if (types.some(isNonAnimeWorkType)) return 'non-anime';
  return 'unknown';
}

// 从 TMDB 单页搜索结果按剧名精确匹配判断 genre 16（动画）。无法唯一确认时返回 null，绝不猜测。
export function classifyByTmdbSearch(results, title, mediaType = null, expectedYear = null) {
  if (!Array.isArray(results)) return null;
  const key = normalizeWorkKey(title);
  if (!key) return null;
  const targetYear = Number(expectedYear) || 0;
  const allowedMedia = mediaType === 'tv' || mediaType === 'movie' ? [mediaType] : ['tv', 'movie'];
  const scored = [];
  for (const item of results) {
    if (!item || (item.media_type && !allowedMedia.includes(item.media_type)) || item.media_type === 'person') continue;
    const nameKey = normalizeWorkKey(item.name || item.title);
    const origKey = normalizeWorkKey(item.original_name || item.original_title);
    let titleScore = 0;
    if (nameKey && nameKey === key) titleScore = 100;
    else if (origKey && origKey === key) titleScore = 100;
    else if (nameKey && key.length >= 4 && (nameKey.includes(key) || key.includes(nameKey))) titleScore = 60;
    if (!titleScore) continue;
    const genres = Array.isArray(item.genre_ids) ? item.genre_ids : null;
    if (!genres || genres.length === 0) continue;
    const domestic = Array.isArray(item.origin_country) && (item.origin_country.includes('CN') || item.origin_country.includes('TW'));
    const itemYear = Number(String(item.first_air_date || item.release_date || '').slice(0, 4)) || 0;
    let yearScore = 0;
    if (targetYear && itemYear) {
      const diff = Math.abs(targetYear - itemYear);
      yearScore = diff === 0 ? 15 : diff === 1 ? 5 : -20 * Math.min(diff, 5);
    }
    scored.push({ score: titleScore + (domestic ? 5 : 0) + yearScore, isAnimation: genres.includes(16), id: item.id });
  }
  scored.sort((a, b) => b.score - a.score);
  if (!scored.length || scored[0].score < 95) return null;
  if (scored.length > 1 && scored[0].score - scored[1].score < 10 && scored[0].isAnimation !== scored[1].isAnimation) return null;
  return scored[0].isAnimation;
}

function filterOrderExcluding(platformOrder, excludedSet) {
  const groups = [];
  for (const item of platformOrder || [null]) {
    if (item === null || item === undefined) continue;
    const members = String(item).split(/[&＆]/).map(canonicalPlatformName).filter(m => m && !excludedSet.has(m));
    const unique = [...new Set(members)];
    if (unique.length) groups.push(unique.join('&'));
  }
  groups.push(null);
  return groups;
}

export function buildTypePlatformPlan({
  typeKind = 'unknown',
  typeSource = 'none',
  sourceOrder = [],
  mergeSourcePairs = [],
  platformOrderArr = [null],
  animePlatformOrderRaw = '',
  nonAnimeExcludedRaw = '',
  unknownMode = 'all'
} = {}) {
  const baseOrder = Array.isArray(platformOrderArr) && platformOrderArr.length ? platformOrderArr : [null];
  const allowed = sourceOrder.length ? sourceOrder : [];
  const excluded = parsePlatformList(nonAnimeExcludedRaw, allowed);
  const base = { typeKind, typeSource, platformOrder: baseOrder, excludedSources: [], fallbackStages: [], applied: false };

  if (typeKind === 'anime') {
    const animeRaw = String(animePlatformOrderRaw || '').trim();
    if (animeRaw.toLowerCase() === 'auto' || !animeRaw) {
      // 默认 / auto：直接继承 MERGE_SOURCE_PAIRS 合并组顺序 + SOURCE_ORDER 未入组合源，不拆开合并组。
      const derived = deriveAutoPlatformGroups({
        sourceOrder: sourceOrder || [],
        mergeSourcePairs: mergeSourcePairs || [],
        allowed: sourceOrder || []
      });
      const inheritedOrder = derived.length ? [...derived, null] : baseOrder;
      return {
        ...base,
        applied: true,
        platformOrder: inheritedOrder,
        reason: animeRaw.toLowerCase() === 'auto' ? '动漫剧跟随合并组顺序（ANIME_PLATFORM_ORDER=auto）' : '动漫剧未单独设置顺序，继承合并组顺序'
      };
    }
    const animeGroups = parsePlatformGroups(animeRaw, allowed);
    if (animeGroups.length) {
      return { ...base, applied: true, platformOrder: [...animeGroups, null], reason: '动漫剧使用 ANIME_PLATFORM_ORDER 自定义平台组' };
    }
    return { ...base, reason: '动漫剧跟随默认平台组' };
  }

  if (typeKind === 'non-anime') {
    if (excluded.length) {
      const excludedSet = new Set(excluded);
      return {
        ...base,
        applied: true,
        platformOrder: filterOrderExcluding(baseOrder, excludedSet),
        excludedSources: excluded,
        fallbackStages: [{ platformOrder: [excluded.join('&'), null], excludedSources: [], onlySources: excluded }],
        reason: `非动漫剧集首阶段排除 ${excluded.join(',')}，未命中再补搜`
      };
    }
    return { ...base, reason: '非动漫剧集未配置排除平台' };
  }

  if (unknownMode === 'two-stage' && excluded.length) {
    const excludedSet = new Set(excluded);
    return {
      ...base,
      applied: true,
      platformOrder: filterOrderExcluding(baseOrder, excludedSet),
      excludedSources: excluded,
      fallbackStages: [{ platformOrder: [excluded.join('&'), null], excludedSources: [], onlySources: excluded }],
      reason: `类型未知两阶段：先排除 ${excluded.join(',')} 搜主源，未命中再补搜`
    };
  }
  return { ...base, reason: '类型未知：保持默认全量平台策略' };
}

export function buildTypePlatformStages(plan, defaultPlatformOrder) {
  if (!plan?.applied) return [{ platformOrder: defaultPlatformOrder, excludedSources: new Set(), onlySources: null }];
  const stages = [{
    platformOrder: plan.platformOrder,
    excludedSources: new Set(plan.excludedSources || []),
    onlySources: null
  }];
  for (const extra of plan.fallbackStages || []) {
    stages.push({
      platformOrder: extra.platformOrder,
      excludedSources: new Set(extra.excludedSources || []),
      onlySources: extra.onlySources ? new Set(extra.onlySources) : null
    });
  }
  return stages;
}
