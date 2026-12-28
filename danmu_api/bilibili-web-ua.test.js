import test from 'node:test';
import assert from 'node:assert/strict';
import { Globals } from './configs/globals.js';
import BilibiliSource from './sources/bilibili.js';

Globals.init({ LOG_LEVEL: 'error', PROXY_URL: '', LOCAL_CACHE_ENABLED: 'false' });

const jsonResponse = data => new Response(JSON.stringify(data), {
  status: 200,
  headers: { 'content-type': 'application/json' },
});

async function withFetch(mock, fn) {
  const saved = globalThis.fetch;
  globalThis.fetch = mock;
  try {
    return await fn();
  } finally {
    globalThis.fetch = saved;
  }
}

test('B站分段弹幕请求使用现代浏览器 UA 且携带 Referer', async () => {
  const source = new BilibiliSource();
  let capturedHeaders;
  const comments = await withFetch(async (url, options = {}) => {
    assert.ok(String(url).includes('/seg.so'));
    capturedHeaders = options.headers;
    return new Response(new Uint8Array(), { status: 200 });
  }, () => source.getEpisodeSegmentDanmu({
    url: 'https://api.bilibili.com/x/v2/dm/web/seg.so?type=1&oid=1222&segment_index=1',
  }));

  assert.deepEqual(comments, []);
  assert.ok(capturedHeaders);
  assert.match(capturedHeaders['User-Agent'], /Chrome\/131\./);
  assert.doesNotMatch(capturedHeaders['User-Agent'], /Chrome\/(?:91|120)\./);
  assert.equal(capturedHeaders.Referer, 'https://www.bilibili.com/');
});

test('B站未登录 nav(code=-101) 仍使用 wbi_img 真实密钥而非旧 fallback', async () => {
  BilibiliSource.WBI_MIXIN_KEY_CACHE = { key: null, timestamp: 0 };
  const source = new BilibiliSource();
  const imgKey = '7cd084941338484aae1ad9425b84077c';
  const subKey = '4932caff0ff746eab6f01bf08b70ac45';
  const expected = BilibiliSource.WBI_MIXIN_KEY_TABLE
    .map(i => (imgKey + subKey)[i]).join('').substring(0, 32);

  try {
    const mixinKey = await withFetch(async (url, options = {}) => {
      assert.ok(String(url).includes('/x/web-interface/nav'));
      assert.match(options.headers['User-Agent'], /Chrome\/131\./);
      assert.equal(options.headers.Referer, 'https://www.bilibili.com/');
      return jsonResponse({
        code: -101,
        message: '账号未登录',
        data: {
          isLogin: false,
          wbi_img: {
            img_url: `https://i0.hdslb.com/bfs/wbi/${imgKey}.png`,
            sub_url: `https://i0.hdslb.com/bfs/wbi/${subKey}.png`,
          },
        },
      });
    }, () => source._getWbiMixinKey());

    assert.equal(mixinKey, expected);
    assert.notEqual(mixinKey, 'dba4a5925b345b4598b7452c75070bca');
    assert.equal(BilibiliSource.WBI_MIXIN_KEY_CACHE.key, expected);
  } finally {
    BilibiliSource.WBI_MIXIN_KEY_CACHE = { key: null, timestamp: 0 };
  }
});

test('B站 nav 未下发有效 wbi_img 时回退 fallback 且不写缓存', async () => {
  BilibiliSource.WBI_MIXIN_KEY_CACHE = { key: null, timestamp: 0 };
  const source = new BilibiliSource();
  try {
    const mixinKey = await withFetch(async () => jsonResponse({
      code: -101,
      message: '账号未登录',
      data: { isLogin: false },
    }), () => source._getWbiMixinKey());

    assert.equal(mixinKey, 'dba4a5925b345b4598b7452c75070bca');
    assert.equal(BilibiliSource.WBI_MIXIN_KEY_CACHE.key, null);
  } finally {
    BilibiliSource.WBI_MIXIN_KEY_CACHE = { key: null, timestamp: 0 };
  }
});
