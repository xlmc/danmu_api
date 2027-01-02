import { globals } from '../configs/globals.js';
import { log } from './log-util.js';

const entries = new Map(), pending = new Map();
const DAY = 86400000, RETRY = 300000, LIMIT = 400;
let initialized = null, disk = null, writes = Promise.resolve();

async function initialize() {
  if (initialized) return initialized;
  initialized = (async () => {
    if (globals.deployPlatform !== 'node') return;
    try {
      const fs = await import('node:fs/promises'), path = await import('node:path');
      const file = path.resolve(process.cwd(), '.cache', 'person-sources-v1.json');
      disk = { fs, path, file };
      const data = JSON.parse(await fs.readFile(file, 'utf8'));
      if (data.version === 1 && Array.isArray(data.entries)) {
        for (const [key, entry] of data.entries.slice(-LIMIT)) {
          if (typeof key === 'string' && entry && Number.isFinite(entry.expiresAt)
            && Number.isFinite(entry.retryAt)) {
            if (entry.value && Array.isArray(entry.value.actorNames) && Array.isArray(entry.value.characterNames)
              && entry.value.actorNames.length + entry.value.characterNames.length === 0) {
              continue;
            }
            // 旧版落盘条目没有 complete 字段：partial=false 视为曾取得完整结果，partial=true 不可补标。
            entries.set(key, { ...entry, complete: typeof entry.complete === 'boolean' ? entry.complete : !entry.partial });
          }
        }
      }
    } catch (error) {
      if (error.code !== 'ENOENT') log('warn', `[system] [person-metadata] 人物缓存读取失败，重新获取: ${error.message}`);
    }
  })();
  return initialized;
}

export async function clearPersonSourceCache() {
  entries.clear();
  pending.clear();
  if (disk) {
    try {
      await disk.fs.unlink(disk.file);
    } catch (_) {}
  }
}

async function persist() {
  if (!disk) return;
  const snapshot = JSON.stringify({ version: 1, entries: [...entries] });
  writes = writes.catch(() => {}).then(async () => {
    const { fs, path, file } = disk;
    const tmp = `${file}.tmp`;
    try {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(tmp, snapshot, 'utf8');
      await fs.rename(tmp, file);
    } catch (error) {
      await fs.unlink(tmp).catch(() => {});
      log('warn', `[system] [person-metadata] 人物缓存保存失败，继续使用内存名单: ${error.message}`);
    }
  });
  await writes;
}

/** Read existing provider values without starting a refresh or extending their lifetime. */
export async function readCachedPersonSources(prefix) {
  await initialize();
  return new Map([...entries].filter(([key, entry]) => key.startsWith(prefix) && entry.value != null)
    .map(([key, entry]) => [key.slice(prefix.length), {
      value: structuredClone(entry.value),
      stale: Boolean(entry.partial) || Date.now() >= entry.expiresAt,
      complete: entryComplete(entry)
    }]));
}

// complete 表示「曾取得过完整结果」：partial 刷新失败或过期后仍可用于严格兜底，
// 而只有 partial 的条目永远不可标完整。旧条目的 partial=false 视为旧完整结果。
const entryComplete = entry => typeof entry.complete === 'boolean' ? entry.complete : !entry.partial;

/** Cache providers independently. Valid stale data returns immediately while one refresh runs. */
export async function cachedPersonSource(key, loader, usable, complete = () => true, { force = false } = {}) {
  await initialize();
  let entry = entries.get(key);
  if (entry && entry.value != null && !usable(entry.value)) {
    entries.delete(key);
    entry = null;
  }
  const good = Boolean(entry && usable(entry.value));
  const previousComplete = good ? entryComplete(entry) : false;
  const now = Date.now();
  const copy = value => value == null ? value : structuredClone(value);
  if (entry && now < Math.max(entry.expiresAt, entry.retryAt) && !force) {
    if (good) return { value: copy(entry.value), stale: Boolean(entry.partial) || now >= entry.expiresAt, complete: previousComplete };
    return { value: null, stale: true, complete: false };
  }
  let task = pending.get(key);
  if (!task) {
    task = (async () => {
      try {
        let value = await loader();
        if (!usable(value)) throw new Error('资料为空或不完整');
        entries.delete(key);
        const partial = !complete(value);
        // 同一来源的刷新不完整时，保留此前已确认的人名。
        if (partial && good) {
          value = { ...value };
          for (const field of ['actorNames', 'characterNames', 'names']) {
            if (Array.isArray(entry.value[field]) && Array.isArray(value[field])) {
              value[field] = [...new Set([...entry.value[field], ...value[field]])];
            }
          }
        }
        // 合并后的值包含旧完整快照的全部人名，只是本次刷新不完整（stale=true 并 5 分钟重试），
        // 因此「曾完整」仍为 true；没有旧完整值、只有 partial 的新值绝不标完整。
        const mergedComplete = Boolean(!partial || (partial && good && previousComplete));
        entries.set(key, { value: copy(value), expiresAt: Date.now() + (partial ? RETRY : DAY), retryAt: 0, partial, complete: mergedComplete });
        return { value, stale: partial, complete: mergedComplete };
      } catch (error) {
        // 刷新失败不抹掉旧完整标记；旧值本身仍是 partial 时保持不完整。
        entries.set(key, { value: good ? copy(entry.value) : null, expiresAt: good ? entry.expiresAt : 0, partial: true,
          complete: good ? previousComplete : false, retryAt: Date.now() + RETRY });
        log('warn', `[system] [person-metadata] 来源 ${key.split(':').at(-1)} 刷新失败${good ? '，继续使用有效旧名单' : ''}: ${error.message}`);
        return { value: good ? copy(entry.value) : null, stale: true, complete: good ? previousComplete : false };
      } finally {
        while (entries.size > LIMIT) entries.delete(entries.keys().next().value);
        await persist();
      }
    })();
    pending.set(key, task);
    task.finally(() => pending.delete(key)).catch(() => {});
  }
  if (good && !force) return { value: copy(entry.value), stale: true, complete: previousComplete };
  const result = await task;
  return { ...result, value: copy(result.value) };
}

/** Hash configuration credentials before using them in persisted cache keys. */
export async function personCacheIdentity(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
