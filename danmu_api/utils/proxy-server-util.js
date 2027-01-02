import http from 'http';
import https from 'https';
import { HttpsProxyAgent } from 'https-proxy-agent';

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

// 上游 3xx 的 Location 必须改写成经由本地 5321 中转的绝对地址：
// fetch 跟随重定向时按「当前请求 URL」解析相对 Location，而当前 URL 是
// http://127.0.0.1:5321/proxy?url=<目标>，相对 Location 会被解析成
// http://127.0.0.1:5321/item/...（丢掉 url 参数，中转直接回 400）。
export function rewriteProxyRedirectLocation(location, targetUrl, host) {
  if (!location || !targetUrl) return location;
  let absoluteLocation;
  try {
    absoluteLocation = new URL(location, targetUrl).toString();
  } catch {
    return location;
  }
  return `http://${host || '127.0.0.1:5321'}/proxy?url=${encodeURIComponent(absoluteLocation)}`;
}

/**
 * 创建代理服务器 (端口 5321)
 * 处理通用代理请求，支持配置正向代理和请求熔断
 */
export function createProxyServer({ upstreamTimeoutMs = 30000 } = {}) {
  const timeoutMs = Number.isFinite(upstreamTimeoutMs) && upstreamTimeoutMs > 0 ? upstreamTimeoutMs : 30000;
  return http.createServer((req, res) => {
    // 使用 new URL 解析参数，逻辑与 url.parse 保持一致
    const reqUrlObj = new URL(req.url, `http://${req.headers.host}`);
    const queryObject = Object.fromEntries(reqUrlObj.searchParams);

    if (queryObject.url) {
      // 解析 PROXY_URL 配置（统一处理代理和反向代理）
      const proxyConfig = process.env.PROXY_URL || '';
      let forwardProxy = null;      // 正向代理（传统代理）

      if (proxyConfig) {
        // 支持多个配置，用逗号分隔
        const proxyConfigs = proxyConfig.split(',').map(s => s.trim()).filter(s => s);

        for (const config of proxyConfigs) {
          // 通用忽略逻辑：忽略所有专用反代和万能反代规则
          if (/^@/.test(config) || /^[\w-]+@http/i.test(config)) {
            continue;
          }
          // 正向代理：http://proxy.com:port 或 socks5://proxy.com:port
          forwardProxy = config.trim();
          console.log('[Proxy Server] Forward proxy detected:', forwardProxy);
          // 找到第一个有效代理就停止，避免逻辑混乱
          break;
        }
      }
      const targetUrl = queryObject.url;
      console.log('[Proxy Server] Target URL:', targetUrl);

      const originalUrlObj = new URL(targetUrl);
      let options = {
        hostname: originalUrlObj.hostname,
        port: originalUrlObj.port || (originalUrlObj.protocol === 'https:' ? 443 : 80),
        path: originalUrlObj.pathname + originalUrlObj.search,
        method: 'GET',
        headers: { ...req.headers } // 传递原始请求头
      };

      // Host 头必须被移除，以便 protocol.request 根据 options.hostname 设置正确的值
      delete options.headers.host;

      let protocol = originalUrlObj.protocol === 'https:' ? https : http;

      // 处理正向代理逻辑
      if (forwardProxy) {
        // 正向代理模式：使用 HttpsProxyAgent
        console.log('[Proxy Server] Using forward proxy agent:', forwardProxy);
        options.agent = new HttpsProxyAgent(forwardProxy);
      } else {
        // 直连模式
        console.log('[Proxy Server] No proxy configured, direct connection');
      }

      let settled = false;
      let proxyReq = null;
      let proxyRes = null;
      let timer = null;
      const clearTimer = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      };
      const abortUpstream = () => {
        if (proxyReq && !proxyReq.destroyed) proxyReq.destroy();
        if (proxyRes && !proxyRes.destroyed) proxyRes.destroy();
      };
      // settled 保证一次请求只会结束一次：客户端中断、超时、网络错误、正常完成互斥。
      const endWithError = (statusCode, message, err) => {
        if (settled) return;
        settled = true;
        clearTimer();
        if (err) console.error('Proxy request error:', err);
        abortUpstream();
        if (!res.headersSent) {
          res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end(message);
        } else if (!res.writableEnded) {
          res.destroy();
        }
      };

      proxyReq = protocol.request(options, (upstreamRes) => {
        proxyRes = upstreamRes;
        if (settled) {
          upstreamRes.destroy();
          return;
        }
        const headers = { ...upstreamRes.headers };
        if (REDIRECT_STATUS_CODES.has(upstreamRes.statusCode) && headers.location) {
          headers.location = rewriteProxyRedirectLocation(headers.location, targetUrl, req.headers.host);
        }
        // 响应头已发出后上游再出错，只能安全终止下游，不能再写状态码/包体。
        upstreamRes.on('error', (err) => {
          if (settled) return;
          settled = true;
          clearTimer();
          console.error('Proxy response error:', err);
          if (!upstreamRes.destroyed) upstreamRes.destroy();
          if (!res.writableEnded) res.destroy();
        });
        res.writeHead(upstreamRes.statusCode, headers);
        upstreamRes.pipe(res, { end: true });
      });

      // 只监听下游响应的真实中断：请求体读完（req 'close'）并不代表客户端不再需要响应。
      res.on('finish', () => {
        settled = true;
        clearTimer();
      });
      res.on('close', () => {
        clearTimer();
        if (res.writableEnded || settled) return;
        settled = true;
        console.log('[Proxy Server] Client disconnected prematurely. Destroying upstream request.');
        abortUpstream();
      });

      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        clearTimer();
        console.error(`[Proxy Server] Upstream timeout after ${timeoutMs}ms: ${targetUrl}`);
        abortUpstream();
        if (res.destroyed || res.writableEnded) return;
        if (!res.headersSent) {
          res.writeHead(504, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Proxy Error: upstream timeout');
        } else {
          res.destroy();
        }
      }, timeoutMs);

      proxyReq.on('error', (err) => {
        // 客户端已中断时 res 'close' 已经处理（settled = true），这里的错误直接忽略。
        if (settled) return;
        if (res.destroyed || res.writableEnded) {
          settled = true;
          clearTimer();
          return;
        }
        endWithError(500, 'Proxy Error: ' + err.message, err);
      });

      proxyReq.end();
    } else {
      res.statusCode = 400;
      res.end('Bad Request: Missing URL parameter');
    }
  });
}
