import { SUPPORTED_SOURCES, isSupportedSource, sourceForUrl } from '../sources/policy.js';
import { canonicalPlatformName } from './platform-util.js';
import { extractEpisodeTitle } from './common-util.js';

const SUPPORTED_SOURCE_SET = new Set(SUPPORTED_SOURCES);

/**
 * 解析分集级弹幕来源（只含分集 URL 与分集标题，不含作品级回退）。
 * 合并 URL 分段先认合法 source: 前缀，再看 http(s) 域名，避免 dongmanguo/jcy 被域名表覆盖丢失。
 */
export function resolveEpisodeSources(ep) {
  const sources = [];
  const add = name => {
    const canonical = canonicalPlatformName(name);
    if (canonical && SUPPORTED_SOURCE_SET.has(canonical) && !sources.includes(canonical)) sources.push(canonical);
  };
  for (const raw of String(ep?.url || '').split('$$$')) {
    const segment = raw.trim();
    if (!segment) continue;
    const prefix = segment.match(/^([a-z][a-z0-9]*):/i)?.[1];
    if (prefix && isSupportedSource(prefix)) {
      add(prefix);
      continue;
    }
    if (/^https?:\/\//i.test(segment)) {
      const source = sourceForUrl(segment);
      if (source) add(source);
    }
  }
  const titleSources = String(extractEpisodeTitle(ep?.episodeTitle || ep?.title || '') || '')
    .split(/[&＆]/)
    .map(part => part.trim())
    .filter(Boolean);
  for (const name of titleSources) add(name);
  return sources;
}
