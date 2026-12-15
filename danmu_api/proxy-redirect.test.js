import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createProxyServer, rewriteProxyRedirectLocation } from './utils/proxy-server-util.js';

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const close = async server => {
  server.closeAllConnections?.();
  await new Promise(resolve => server.close(resolve));
};

const targetOf = rewritten => new URL(rewritten).searchParams.get('url');

test('代理把上游相对 Location 改写成经本地中转的绝对地址', () => {
  const relative = rewriteProxyRedirectLocation('/item/甄嬛传/4701562', 'https://bkso.baidu.com/item/甄嬛传', '127.0.0.1:5321');
  assert.equal(new URL(relative).origin + new URL(relative).pathname, 'http://127.0.0.1:5321/proxy');
  assert.equal(targetOf(relative), new URL('/item/甄嬛传/4701562', 'https://bkso.baidu.com/item/甄嬛传').href);
  const absolute = rewriteProxyRedirectLocation('https://other.example/x', 'https://bkso.baidu.com/item/a', '127.0.0.1:5321');
  assert.equal(targetOf(absolute), 'https://other.example/x');
  assert.equal(rewriteProxyRedirectLocation('', 'https://bkso.baidu.com/item/a', '127.0.0.1:5321'), '');
});

test('上游 302 经代理跟随重定向仍带 url 参数，不再落到 400', async () => {
  const previousProxy = process.env.PROXY_URL;
  process.env.PROXY_URL = '';
  const upstream = http.createServer((req, res) => {
    if (req.url === '/start') {
      res.writeHead(302, { Location: '/final' });
      res.end();
      return;
    }
    if (req.url === '/final') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('ok');
      return;
    }
    res.writeHead(404);
    res.end();
  });
  const proxy = createProxyServer();
  try {
    const upstreamPort = await listen(upstream);
    const proxyPort = await listen(proxy);
    const target = `http://127.0.0.1:${upstreamPort}/start`;
    const response = await fetch(`http://127.0.0.1:${proxyPort}/proxy?url=${encodeURIComponent(target)}`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'ok');
  } finally {
    await close(proxy);
    await close(upstream);
    if (previousProxy === undefined) delete process.env.PROXY_URL;
    else process.env.PROXY_URL = previousProxy;
  }
});
