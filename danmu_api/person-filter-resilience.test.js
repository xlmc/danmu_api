import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync } from "node:fs";
import { Globals } from "./configs/globals.js";
import { createProxyServer } from "./utils/proxy-server-util.js";
import { extractBaiduPersonMetadata, getBaiduPersonMetadata } from "./utils/baidu-person-util.js";
import { cachedPersonSource, clearPersonSourceCache, personCacheIdentity, readCachedPersonSources } from "./utils/person-source-cache.js";
import { getComment, getCommentByUrl, getSegmentComment, resolveSegmentCacheKey } from "./apis/comment-api.js";
import { getDomesticPersonMetadataForTitle } from "./utils/tmdb-util.js";
import { setCommentCache } from "./utils/cache-util.js";
import { filterDanmusByBlockedNames } from "./utils/danmu-util.js";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const listen = server => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const closeServer = async server => {
  server.closeAllConnections?.();
  await new Promise(resolve => server.close(resolve));
};
const withTimeout = async (promise, ms, label) => {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("等待超时：" + label)), ms); })
    ]);
  } finally {
    clearTimeout(timer);
  }
};
const withProxyEnv = async fn => {
  const previous = process.env.PROXY_URL;
  process.env.PROXY_URL = "";
  try { return await fn(); } finally {
    if (previous === undefined) delete process.env.PROXY_URL; else process.env.PROXY_URL = previous;
  }
};

// ===================== a. 中转：慢上游、挂起、半截响应、客户端中断 =====================

test("中转：慢上游延迟后仍完整返回 200（旧 req.close 提前取消会失败）", async () => {
  await withProxyEnv(async () => {
    const body = "百度百科正文-" + "x".repeat(4096);
    const upstream = http.createServer((req, res) => {
      setTimeout(() => {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": Buffer.byteLength(body) });
        res.end(body);
      }, 250);
    });
    const proxy = createProxyServer();
    try {
      const upstreamPort = await listen(upstream);
      const proxyPort = await listen(proxy);
      const target = "http://127.0.0.1:" + upstreamPort + "/item/delayed";
      const response = await withTimeout(fetch("http://127.0.0.1:" + proxyPort + "/proxy?url=" + encodeURIComponent(target)), 5000, "慢上游响应");
      assert.equal(response.status, 200);
      assert.equal(await response.text(), body);
    } finally {
      await closeServer(proxy);
      await closeServer(upstream);
    }
  });
});

test("中转：上游挂起时按 upstreamTimeoutMs 返回 504 且代理仍可继续服务", async () => {
  await withProxyEnv(async () => {
    const upstream = http.createServer((req, res) => {
      if (req.url === "/ok") { res.writeHead(200, { "Content-Type": "text/plain" }); res.end("ok"); }
    });
    const proxy = createProxyServer({ upstreamTimeoutMs: 150 });
    try {
      const upstreamPort = await listen(upstream);
      const proxyPort = await listen(proxy);
      const base = "http://127.0.0.1:" + proxyPort + "/proxy?url=";
      const started = Date.now();
      const response = await withTimeout(fetch(base + encodeURIComponent("http://127.0.0.1:" + upstreamPort + "/hang")), 3000, "上游挂起超时响应");
      const elapsed = Date.now() - started;
      assert.equal(response.status, 504);
      assert.match(await response.text(), /upstream timeout/i);
      assert.ok(elapsed >= 120, "应在 upstreamTimeoutMs 附近超时，实际 " + elapsed + "ms");
      assert.ok(elapsed < 2500, "不应挂死，实际 " + elapsed + "ms");
      const ok = await withTimeout(fetch(base + encodeURIComponent("http://127.0.0.1:" + upstreamPort + "/ok")), 2000, "超时后的正常请求");
      assert.equal(ok.status, 200);
      assert.equal(await ok.text(), "ok");
    } finally {
      await closeServer(proxy);
      await closeServer(upstream);
    }
  });
});

test("中转：上游先发响应头与部分响应体后断开或挂起，不会二次写头且代理仍可用", async () => {
  await withProxyEnv(async () => {
    const upstream = http.createServer((req, res) => {
      if (req.url === "/ok") { res.writeHead(200, { "Content-Type": "text/plain" }); res.end("ok"); return; }
      res.writeHead(200, { "Content-Type": "text/plain", "Content-Length": "100" });
      res.write("partial-body");
      if (req.url === "/partial-destroy") setTimeout(() => res.destroy(), 30);
    });
    const proxy = createProxyServer({ upstreamTimeoutMs: 150 });
    try {
      const upstreamPort = await listen(upstream);
      const proxyPort = await listen(proxy);
      const base = "http://127.0.0.1:" + proxyPort + "/proxy?url=";
      for (const path of ["/partial-destroy", "/partial-hang"]) {
        const response = await withTimeout(fetch(base + encodeURIComponent("http://127.0.0.1:" + upstreamPort + path)), 3000, "已发头后中断 " + path);
        assert.equal(response.status, 200, "上游已发出的响应头应原样转发");
        await assert.rejects(response.text(), "响应体未完整时应报错而不是返回损坏内容");
        const ok = await withTimeout(fetch(base + encodeURIComponent("http://127.0.0.1:" + upstreamPort + "/ok")), 2000, "中断后的正常请求 " + path);
        assert.equal(ok.status, 200);
        assert.equal(await ok.text(), "ok");
      }
    } finally {
      await closeServer(proxy);
      await closeServer(upstream);
    }
  });
});

test("中转：客户端中断时取消上游请求", async () => {
  await withProxyEnv(async () => {
    let markReceived;
    const received = new Promise(resolve => { markReceived = resolve; });
    let markUpstreamClosed;
    const upstreamClosed = new Promise(resolve => { markUpstreamClosed = resolve; });
    const upstream = http.createServer((req, res) => {
      markReceived();
      res.on("close", () => { if (!res.writableEnded) markUpstreamClosed(); });
    });
    const proxy = createProxyServer({ upstreamTimeoutMs: 5000 });
    try {
      const upstreamPort = await listen(upstream);
      const proxyPort = await listen(proxy);
      const controller = new AbortController();
      const target = "http://127.0.0.1:" + proxyPort + "/proxy?url=" + encodeURIComponent("http://127.0.0.1:" + upstreamPort + "/client-abort");
      const pending = fetch(target, { signal: controller.signal }).then(() => "resolved", error => error);
      await withTimeout(received, 2000, "上游收到请求");
      controller.abort();
      const fetchResult = await withTimeout(pending, 2000, "客户端中断返回");
      assert.notEqual(fetchResult, "resolved", "客户端请求应被中断");
      await withTimeout(upstreamClosed, 2000, "上游连接被取消");
    } finally {
      await closeServer(proxy);
      await closeServer(upstream);
    }
  });
});

// ===================== b. 百度百科重试与退避 =====================

const castRow = (actor, role) => "<div class=\"actorItem_example\"><dl><dt><a>" + actor + "</a>&nbsp;饰&nbsp;<span>" + role + "</span></dt></dl></div>";

const baiduHtml = (title, rows = castRow("方逸伦", "宁长樾"), options = {}) => {
  const year = options.year || "2026";
  const region = options.region || "中国大陆";
  const type = options.type || "电视剧";
  return "<title>" + title + "（" + year + "年导演执导的" + type + "）_百度百科</title>"
    + "<div><dt class=\"basicInfoItem_test\">制片地区</dt><dd>" + region + "</dd></div>"
    + "<div><dt class=\"basicInfoItem_test\">首播时间</dt><dd>" + year + "年9月24日<sup>[1]</sup></dd></div>"
    + "<p>剧情提到无关人物，导演也不能当作演员。</p>"
    + rows;
};

test("百度百科：503 瞬时失败后退避重试成功，主条目只重试一次", async () => {
  Globals.init({ LOG_LEVEL: "error" });
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async url => {
    requests.push(String(url));
    if (requests.length === 1) return new Response("busy", { status: 503 });
    return new Response(baiduHtml("重试成功"), { status: 200 });
  };
  try {
    const started = Date.now();
    const result = await getBaiduPersonMetadata("重试成功", "2026", "tv");
    const elapsed = Date.now() - started;
    assert.deepEqual(result.actorNames, ["方逸伦"]);
    assert.deepEqual(result.characterNames, ["宁长樾"]);
    assert.equal(requests.length, 2, "503 后应重试且仅重试一次");
    assert.ok(requests.every(url => url.startsWith("https://bkso.baidu.com/item/")));
    assert.ok(elapsed >= 180, "应等待 200ms 退避，实际 " + elapsed + "ms");
    assert.ok(elapsed < 2500, "重试不应拖到超时，实际 " + elapsed + "ms");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
  }
});

test("百度百科：403 与页面内容不匹配均不重试", async () => {
  Globals.init({ LOG_LEVEL: "error" });
  const originalFetch = globalThis.fetch;
  try {
    const forbiddenRequests = [];
    globalThis.fetch = async url => { forbiddenRequests.push(String(url)); return new Response("Forbidden", { status: 403 }); };
    await assert.rejects(getBaiduPersonMetadata("禁止重试", "2026", "tv"), /403/);
    assert.equal(forbiddenRequests.length, 1, "403 不应重试");

    const mismatchRequests = [];
    globalThis.fetch = async url => { mismatchRequests.push(String(url)); return new Response(baiduHtml("另一部剧"), { status: 200 }); };
    await assert.rejects(getBaiduPersonMetadata("页面不匹配", "2026", "tv"), /不一致/);
    assert.equal(mismatchRequests.length, 1, "页面内容不匹配不应重试");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
  }
});

test("百度百科：持续 5xx 最多尝试 3 次后失败，不会无限重试", async () => {
  Globals.init({ LOG_LEVEL: "error" });
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async url => { requests.push(String(url)); return new Response("busy", { status: 503 }); };
  try {
    const started = Date.now();
    await assert.rejects(getBaiduPersonMetadata("持续失败", "2026", "tv"), /503/);
    const elapsed = Date.now() - started;
    assert.equal(requests.length, 3, "最多 3 次尝试");
    assert.ok(elapsed >= 600, "应有 200ms+500ms 退避，实际 " + elapsed + "ms");
    assert.ok(elapsed < 3000, "退避总时长应有界，实际 " + elapsed + "ms");
    await sleep(120);
    assert.equal(requests.length, 3, "失败结束后不应继续重试");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
  }
});

test("百度百科：网络错误按瞬时失败重试后成功", async () => {
  Globals.init({ LOG_LEVEL: "error" });
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) {
      const error = new Error("fetch failed");
      error.cause = { code: "ECONNRESET" };
      throw error;
    }
    return new Response(baiduHtml("网络恢复"), { status: 200 });
  };
  try {
    const result = await getBaiduPersonMetadata("网络恢复", "2026", "tv");
    assert.equal(calls, 2, "网络错误后应重试一次");
    assert.deepEqual(result.actorNames, ["方逸伦"]);
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
  }
});

test("百度百科：总预算耗尽后不再退避重试", async t => {
  Globals.init({ LOG_LEVEL: "error" });
  const originalFetch = globalThis.fetch;
  const realNow = Date.now.bind(Date);
  let offset = 0;
  t.mock.method(Date, "now", () => realNow() + offset);
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    offset = 9000;
    return new Response("busy", { status: 503 });
  };
  try {
    const started = realNow();
    await assert.rejects(getBaiduPersonMetadata("预算耗尽", "2026", "tv"), /503/);
    assert.equal(calls, 1, "剩余预算不足以下一次退避时不应重试");
    assert.ok(realNow() - started < 1000, "预算耗尽路径不应等待真实超时");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
  }
});

// ===================== c. 缓存完整性（complete / stale / 合并 / 失败保留） =====================

const usableCast = value => Boolean(value);
const castComplete = value => !value.incomplete;

test("缓存完整性：完整加载标 complete=true，partial 加载标 complete=false", async () => {
  Globals.init({ LOG_LEVEL: "error" });
  await clearPersonSourceCache();
  try {
    const completeValue = { actorNames: ["旧演员"], characterNames: ["旧角色"], incomplete: false };
    const loaded = await cachedPersonSource("resilience-complete:cast", async () => completeValue, usableCast, castComplete);
    assert.equal(loaded.complete, true);
    assert.equal(loaded.stale, false);
    assert.deepEqual(loaded.value, completeValue);
    const completeEntry = (await readCachedPersonSources("resilience-complete:")).get("cast");
    assert.equal(completeEntry.complete, true);
    assert.equal(completeEntry.stale, false);

    const partialValue = { actorNames: ["新演员"], characterNames: [], incomplete: true };
    const partial = await cachedPersonSource("resilience-partial:cast", async () => partialValue, usableCast, castComplete);
    assert.equal(partial.complete, false);
    assert.equal(partial.stale, true);
    const partialEntry = (await readCachedPersonSources("resilience-partial:")).get("cast");
    assert.equal(partialEntry.complete, false);
    assert.equal(partialEntry.stale, true);
  } finally {
    await clearPersonSourceCache();
    Globals.init({});
  }
});

test("缓存完整性：旧完整过期后 partial 刷新保留旧名字并维持 complete=true，短 TTL 后完整刷新恢复", async t => {
  Globals.init({ LOG_LEVEL: "error" });
  await clearPersonSourceCache();
  let now = 1700000000000;
  t.mock.method(Date, "now", () => now);
  const key = "resilience-merge:cast";
  try {
    await cachedPersonSource(key, async () => ({ actorNames: ["旧演员"], characterNames: ["旧角色"], names: ["旧演员", "旧角色"], incomplete: false }), usableCast, castComplete);
    now += 86400001;
    let loaderCalls = 0;
    const stale = await cachedPersonSource(key, async () => { loaderCalls++; return { actorNames: ["新演员"], characterNames: [], names: ["新演员"], incomplete: true }; }, usableCast, castComplete);
    assert.equal(loaderCalls, 1, "过期后应触发后台刷新");
    assert.deepEqual(stale.value.actorNames, ["旧演员"]);
    assert.equal(stale.stale, true);
    assert.equal(stale.complete, true);
    await new Promise(resolve => setImmediate(resolve));
    const merged = (await readCachedPersonSources("resilience-merge:")).get("cast");
    assert.deepEqual(merged.value.actorNames, ["旧演员", "新演员"]);
    assert.deepEqual(merged.value.characterNames, ["旧角色"]);
    assert.deepEqual(merged.value.names, ["旧演员", "旧角色", "新演员"]);
    assert.equal(merged.complete, true, "旧完整 + 新 partial 合并后仍应视为完整");
    assert.equal(merged.stale, true, "partial 刷新结果应标 stale");

    now += 300001;
    const beforeFullRefresh = await cachedPersonSource(key, async () => { loaderCalls++; return { actorNames: ["旧演员", "新演员"], characterNames: ["新角色"], incomplete: false }; }, usableCast, castComplete);
    assert.equal(loaderCalls, 2, "partial 短 TTL 到期后应再次刷新");
    assert.equal(beforeFullRefresh.stale, true, "刷新进行中先返回旧快照");
    assert.equal(beforeFullRefresh.complete, true);
    await new Promise(resolve => setImmediate(resolve));
    const refreshed = (await readCachedPersonSources("resilience-merge:")).get("cast");
    assert.deepEqual(refreshed.value.characterNames, ["新角色"]);
    assert.equal(refreshed.complete, true);
    assert.equal(refreshed.stale, false, "完整刷新成功后不再标 stale");
  } finally {
    await clearPersonSourceCache();
    Globals.init({});
  }
});

test("缓存完整性：刷新抛错保留旧完整名单且 complete=true、stale=true", async t => {
  Globals.init({ LOG_LEVEL: "error" });
  await clearPersonSourceCache();
  let now = 1700000000000;
  t.mock.method(Date, "now", () => now);
  const key = "resilience-fail:cast";
  try {
    const oldValue = { actorNames: ["旧演员"], characterNames: ["旧角色"], incomplete: false };
    await cachedPersonSource(key, async () => oldValue, usableCast, castComplete);
    now += 86400001;
    const result = await cachedPersonSource(key, async () => { throw new Error("刷新失败"); }, usableCast, castComplete);
    assert.deepEqual(result.value.actorNames, ["旧演员"]);
    assert.equal(result.complete, true);
    assert.equal(result.stale, true);
    await new Promise(resolve => setImmediate(resolve));
    const kept = (await readCachedPersonSources("resilience-fail:")).get("cast");
    assert.deepEqual(kept.value, oldValue);
    assert.equal(kept.complete, true);
    assert.equal(kept.stale, true);

    now += 300001;
    let calls = 0;
    await cachedPersonSource(key, async () => { calls++; return { actorNames: ["新演员"], characterNames: ["新角色"], incomplete: false }; }, usableCast, castComplete);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls, 1, "失败 5 分钟后应允许再次刷新");
    const refreshed = (await readCachedPersonSources("resilience-fail:")).get("cast");
    assert.deepEqual(refreshed.value.actorNames, ["新演员"]);
    assert.equal(refreshed.complete, true);
    assert.equal(refreshed.stale, false);
  } finally {
    await clearPersonSourceCache();
    Globals.init({});
  }
});

test("缓存完整性：只有 partial 旧值时过期刷新失败也不冒充完整", async t => {
  Globals.init({ LOG_LEVEL: "error" });
  await clearPersonSourceCache();
  let now = 1700000000000;
  t.mock.method(Date, "now", () => now);
  const key = "resilience-partial-only:cast";
  try {
    const first = await cachedPersonSource(key, async () => ({ actorNames: ["部分演员"], characterNames: [], incomplete: true }), usableCast, castComplete);
    assert.equal(first.complete, false);
    now += 300001;
    const result = await cachedPersonSource(key, async () => { throw new Error("刷新失败"); }, usableCast, castComplete);
    assert.equal(result.complete, false);
    assert.equal(result.stale, true);
    assert.deepEqual(result.value.actorNames, ["部分演员"]);
    await new Promise(resolve => setImmediate(resolve));
    const entry = (await readCachedPersonSources("resilience-partial-only:")).get("cast");
    assert.equal(entry.complete, false);
    assert.equal(entry.stale, true);
    assert.deepEqual(entry.value.actorNames, ["部分演员"]);
  } finally {
    await clearPersonSourceCache();
    Globals.init({});
  }
});

// ===================== d. 严格模式 fail closed =====================

const STRICT_CONFIG = {
  BLOCK_DOMESTIC_CELEBRITIES: "true",
  PERSON_FILTER_REQUIRE_COMPLETE: "true",
  USE_BANGUMI_DATA: "false",
  BILIBILI_UGC_ENABLED: "false",
  BLOCKED_WORDS: "",
  GROUP_MINUTE: "0",
  COMMENT_CACHE_MIN_COUNT: "0",
  LOCAL_CACHE_ENABLED: "false",
  LOG_LEVEL: "error"
};

async function seedPersonSources(title, { credits, wiki = { actorNames: [], characterNames: [] }, baidu } = {}) {
  const key = await personCacheIdentity([title, "2026", "", "", false]);
  await cachedPersonSource(key + ":identity", async () => ({
    id: 990871, media_type: "tv", name: title, first_air_date: "2026-01-01", genre_ids: []
  }), () => true);
  if (credits !== undefined) {
    await cachedPersonSource(key + ":tv/990871:credits-v2", async () => credits,
      value => Array.isArray(value?.actorNames) && Array.isArray(value?.characterNames) && value.actorNames.length + value.characterNames.length > 0,
      value => !value.aliasesIncomplete);
  }
  if (wiki !== undefined) {
    await cachedPersonSource(key + ":wiki", async () => wiki,
      value => Array.isArray(value?.actorNames) && Array.isArray(value?.characterNames));
  }
  if (baidu !== undefined) {
    await cachedPersonSource(key + ":baidu-v2", async () => baidu,
      value => Array.isArray(value?.actorNames) && Array.isArray(value?.characterNames) && value.actorNames.length + value.characterNames.length > 0,
      value => !value.aliasesIncomplete && (value.actorNames.length > 0 || value.characterNames.length > 0));
  }
  return key;
}

const makeComments = messages => messages.map((m, index) => ({ p: (index + 1) + ",1,16777215,[test]", m }));

test("严格模式：名单不完整时普通、URL、分段入口均返回 503 且不返回未过滤弹幕", async () => {
  Globals.init(STRICT_CONFIG);
  Globals.commentCache = new Map();
  await clearPersonSourceCache();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => { fetchCalls++; throw new Error("测试资料已预置，不应联网"); };
  const title = "严格名单不完整回归";
  const animeTitle = title + "(2026)【电视剧】from tencent";
  const url = "https://v.qq.com/x/cover/strict-incomplete/episode.html";
  const commentId = 990871;
  const comments = makeComments(["张演员来了", "角色甲来了", "剧情很好看"]);
  try {
    await seedPersonSources(title, {
      credits: { actorNames: ["张演员"], characterNames: [], aliasesIncomplete: true },
      wiki: { actorNames: [], characterNames: [] },
      baidu: { actorNames: ["张演员"], characterNames: ["角色甲"], aliasesIncomplete: true }
    });
    const snapshot = await getDomesticPersonMetadataForTitle(animeTitle, { cachedOnly: true });
    assert.equal(snapshot.complete, false, "仅有 partial 来源时完整标记必须为 false");
    assert.deepEqual(snapshot.actorNames, ["张演员"]);
    assert.ok(snapshot.characterNames.includes("角色甲"));

    Globals.animes = [{ animeTitle, links: [{ id: commentId, url, title: "第1集" }] }];
    setCommentCache(url, comments);
    const segment = { type: "tencent", url: "strict-incomplete-segment", animeTitle, sourceUrl: url };
    setCommentCache(resolveSegmentCacheKey(segment), comments);

    const started = Date.now();
    const responses = [
      await getComment("/api/v2/comment/" + commentId, "json", false),
      await getCommentByUrl(url, "json", false),
      await getSegmentComment(segment, "json")
    ];
    const elapsed = Date.now() - started;
    for (const response of responses) {
      assert.equal(response.status, 503);
      const body = await response.json();
      assert.equal(body.code, "PERSON_FILTER_INCOMPLETE");
      assert.equal(body.success, false);
      assert.equal(body.errorCode, 503);
      assert.equal(body.count, 0);
      assert.deepEqual(body.comments, []);
      assert.match(body.errorMessage, /人物屏蔽名单不完整/);
    }
    assert.equal(fetchCalls, 0, "全部来源已预置时不应等待网络");
    assert.ok(elapsed < 2000, "严格失败应立即返回，实际等待 " + elapsed + "ms");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
    Globals.animes = [];
    Globals.commentCache = new Map();
    await clearPersonSourceCache();
  }
});

test("严格模式：完整名单缓存存在时快速复用并屏蔽命中名字（上游不可用也不受影响）", async () => {
  Globals.init(STRICT_CONFIG);
  Globals.commentCache = new Map();
  await clearPersonSourceCache();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => { fetchCalls++; throw new Error("上游不可用"); };
  const title = "严格完整缓存兜底回归";
  const animeTitle = title + "(2026)【电视剧】from tencent";
  const url = "https://v.qq.com/x/cover/strict-complete/episode.html";
  const commentId = 990872;
  const comments = makeComments(["张演员来了", "李演员来了", "角色甲来了", "路人乙来了", "剧情很好看"]);
  try {
    await seedPersonSources(title, {
      credits: { actorNames: ["张演员"], characterNames: ["角色甲"], aliasesIncomplete: false },
      wiki: { actorNames: [], characterNames: [] },
      baidu: { actorNames: ["张演员", "李演员"], characterNames: ["角色甲", "角色乙"], aliasesIncomplete: false }
    });
    const snapshot = await getDomesticPersonMetadataForTitle(animeTitle, { cachedOnly: true });
    assert.equal(snapshot.complete, true, "预填的完整来源应聚合为 complete=true");
    assert.ok(snapshot.actorNames.includes("李演员"));
    assert.ok(snapshot.characterNames.includes("角色乙"));

    Globals.animes = [{ animeTitle, links: [{ id: commentId, url, title: "第1集" }] }];
    setCommentCache(url, comments);
    const started = Date.now();
    const response = await getComment("/api/v2/comment/" + commentId, "json", false);
    const elapsed = Date.now() - started;
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.errorCode, undefined, "正常弹幕响应不应带错误码");
    assert.equal(body.count, 2);
    assert.deepEqual(body.comments.map(comment => comment.m), ["路人乙来了", "剧情很好看"]);
    assert.equal(fetchCalls, 0, "完整缓存命中时不应访问上游");
    assert.ok(elapsed < 2000, "严格模式完整缓存应快速返回，实际 " + elapsed + "ms");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
    Globals.animes = [];
    Globals.commentCache = new Map();
    await clearPersonSourceCache();
  }
});

test("严格模式关闭时：partial 名单仍按现有行为返回部分过滤结果", async () => {
  Globals.init({ ...STRICT_CONFIG, PERSON_FILTER_REQUIRE_COMPLETE: "false" });
  Globals.commentCache = new Map();
  await clearPersonSourceCache();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => { fetchCalls++; throw new Error("测试资料已预置，不应联网"); };
  const title = "非严格模式部分名单回归";
  const animeTitle = title + "(2026)【电视剧】from tencent";
  const url = "https://v.qq.com/x/cover/legacy-partial/episode.html";
  const commentId = 990873;
  const comments = makeComments(["张演员来了", "角色甲来了", "路人乙来了", "剧情很好看"]);
  try {
    await seedPersonSources(title, {
      credits: { actorNames: ["张演员"], characterNames: [], aliasesIncomplete: true },
      wiki: { actorNames: [], characterNames: [] },
      baidu: { actorNames: ["张演员"], characterNames: ["角色甲"], aliasesIncomplete: true }
    });
    Globals.animes = [{ animeTitle, links: [{ id: commentId, url, title: "第1集" }] }];
    setCommentCache(url, comments);
    const response = await getComment("/api/v2/comment/" + commentId, "json", false);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.errorCode, undefined, "legacy 模式正常响应不应带错误码");
    assert.equal(body.count, 2);
    assert.deepEqual(body.comments.map(comment => comment.m), ["路人乙来了", "剧情很好看"]);
    assert.equal(fetchCalls, 0, "全部来源已预置时不应联网");
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
    Globals.animes = [];
    Globals.commentCache = new Map();
    await clearPersonSourceCache();
  }
});

test("严格模式：完整名单过期且上游失败时仍返回旧完整快照", async t => {
  Globals.init({ LOG_LEVEL: "error" });
  await clearPersonSourceCache();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => { fetchCalls++; throw new Error("上游不可用"); };
  const realNow = Date.now.bind(Date);
  let now = 1700000000000;
  t.mock.method(Date, "now", () => now);
  const title = "严格过期完整快照兜底回归";
  const animeTitle = title + "(2026)【电视剧】from tencent";
  try {
    await seedPersonSources(title, {
      credits: { actorNames: ["张演员"], characterNames: ["角色甲"], aliasesIncomplete: false },
      wiki: { actorNames: [], characterNames: [] },
      baidu: { actorNames: ["张演员", "李演员"], characterNames: ["角色甲", "角色乙"], aliasesIncomplete: false }
    });
    now += 86400001;
    const started = realNow();
    const metadata = await getDomesticPersonMetadataForTitle(animeTitle, { budgetMs: 3000, requireComplete: true });
    const elapsed = realNow() - started;
    assert.equal(metadata.complete, true, "过期但完整的旧快照应作为严格兜底");
    assert.ok(metadata.actorNames.includes("李演员"));
    assert.ok(metadata.characterNames.includes("角色乙"));
    assert.ok(elapsed < 1000, "不应等待真实上游超时，实际 " + elapsed + "ms");
    assert.ok(fetchCalls > 0, "过期后应尝试后台刷新");
    // 等后台刷新全部失败收尾后再恢复 fetch mock，避免残留任务打到真实网络
    let stableSince = realNow();
    let lastCount = -1;
    while (realNow() - stableSince < 120) {
      if (fetchCalls !== lastCount) { lastCount = fetchCalls; stableSince = realNow(); }
      await sleep(10);
    }
    await sleep(20);
  } finally {
    globalThis.fetch = originalFetch;
    Globals.init({});
    await clearPersonSourceCache();
  }
});

// ===================== e. 真实《明日乐园》夹具 =====================

test("真实《明日乐园》夹具：演员角色名单完整、泛化描述被过滤、样例弹幕按名单拦截", () => {
  const html = readFileSync(new URL("./fixtures/baidu-mingrileyuan-actor-table.html", import.meta.url), "utf8");
  const result = extractBaiduPersonMetadata(html, { title: "明日乐园", year: "2026", mediaType: "tv" });
  assert.ok(result.actorNames.length >= 60, "演员数应 >=60，实际 " + result.actorNames.length);
  assert.equal(result.actorNames.length, 65, "真实演员应完整保留 65 人");
  for (const actor of ["钟楚曦", "沈月", "程潇", "敖子逸", "张雅钦", "尹昉"]) {
    assert.ok(result.actorNames.includes(actor), "演员名单应含 " + actor);
  }
  for (const role of ["林三酒", "朱美", "陈小圆", "裴俊", "马瑟", "人偶师"]) {
    assert.ok(result.characterNames.includes(role), "角色名单应含 " + role);
  }
  for (const generic of ["男人", "女人", "保安", "大姐头", "小三酒", "小朱美", "小卢泽", "小顾迁", "老保安"]) {
    assert.ok(!result.characterNames.includes(generic), "泛化或派生描述不应进入角色名单：" + generic);
    assert.ok(!result.actorNames.includes(generic), "泛化或派生描述不应进入演员名单：" + generic);
  }
  const names = [...new Set([...result.actorNames, ...result.characterNames])];
  const options = { actorNames: result.actorNames, characterNames: result.characterNames, surnameNames: result.actorNames, surnameMatcherOptions: { bareSurname: false } };
  for (const sample of ["支持林三酒", "程潇朱美", "来看沈月啦"]) {
    const filtered = filterDanmusByBlockedNames([{ m: sample }], names, options);
    assert.deepEqual(filtered.danmus, [], "应拦截：" + sample);
    assert.equal(filtered.removedCount, 1);
  }
  const unrelated = ["今天天气不错", "剧情很精彩", "这集节奏很好", "大家晚上好"];
  const kept = filterDanmusByBlockedNames(unrelated.map(m => ({ m })), names, options);
  assert.deepEqual(kept.danmus.map(item => item.m), unrelated, "普通无关句子不应被误拦");
  assert.equal(kept.removedCount, 0);
});
