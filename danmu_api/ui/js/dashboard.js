// language=JavaScript
// 运行概览：由 /api/stats 与 /api/cookie/status 驱动，仅数据加载/异常显示 —，绝不展示写死假数据。
export const dashboardJsContent = String.raw`// 首页运行概览：所有指标来自真实接口 /api/stats 与 /api/cookie/status，无假数据兜底。
const DASH_PLATFORM_NAMES = {
    bilibili: 'B站',
    tencent: '腾讯视频',
    iqiyi: '爱奇艺',
    youku: '优酷',
    imgo: '芒果TV',
    hongguo: '红果短剧',
    bahamut: '巴哈姆特',
    dongmanguo: '动漫共和国',
    jcy: '囧次元',
    hanjutv: '韩剧TV',
    renren: '人人视频',
    sohu: '搜狐',
    les: '乐视',
    leshi: '乐视',
    migu: '咪咕'
};

const DASH_PLATFORM_ORDER = [
    'bilibili', 'tencent', 'iqiyi', 'youku', 'imgo', 'hongguo', 'bahamut',
    'dongmanguo', 'jcy', 'hanjutv', 'renren', 'sohu', 'leshi', 'migu'
];

const DASH_POLL_INTERVAL_MS = 12000;

let dashLastStats = null;
let dashStatsLoading = false;
let dashStatsTimer = null;
let dashChartBound = false;
let dashLastCookieAt = 0;
let dashLastConfigProbeAt = 0;
let dashHomeInited = false;

function dashEsc(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function dashIcon(name) {
    return typeof uiIcon === 'function' ? uiIcon(name) : '';
}

function dashToast(msg, type) {
    if (typeof psToast === 'function') { psToast(msg, type); return; }
    if (typeof customAlert === 'function') { customAlert(msg); }
}

function dashSetText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function dashFormatInt(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return Math.round(n).toLocaleString('zh-CN');
}

function dashFormatDuration(sec) {
    const n = Number(sec);
    if (!isFinite(n) || n < 0) return '—';
    const s = Math.floor(n);
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (days > 0) return days + '天 ' + hours + '小时';
    if (hours > 0) return hours + '小时 ' + mins + '分';
    if (mins > 0) return mins + '分 ' + secs + '秒';
    return secs + '秒';
}

function dashIsOverviewActive() {
    if (typeof document === 'undefined') return false;
    const sec = document.getElementById('dashboard-section');
    return document.visibilityState === 'visible' && !!sec && sec.classList.contains('active');
}

function dashUpdateHeaderOnline(ok, text) {
    const dot = document.getElementById('header-status-dot');
    const label = document.getElementById('header-status-text');
    const pill = document.getElementById('header-online-pill');
    if (dot) dot.className = 'dash-status-dot ' + (ok ? 'normal' : 'abnormal');
    if (label) label.textContent = text || (ok ? '在线' : '连接异常');
    if (pill) pill.title = ok ? '后端服务接口可正常访问' : '后端服务连接异常，请检查容器或地址';
}

function dashUpdateServiceStatus(state, text) {
    const dot = document.getElementById('dash-service-dot');
    if (dot) dot.className = 'dash-status-dot ' + (state === 'ok' ? 'normal' : (state === 'warn' ? 'warn' : (state === 'error' ? 'abnormal' : 'idle')));
    dashSetText('dash-service-text', text);
}

function dashSetStatsBanner(kind, messageHtml) {
    const banner = document.getElementById('dash-stats-banner');
    if (!banner) return;
    banner.className = 'hm-notice ' + (kind === 'error' ? 'hm-notice-error' : (kind === 'ok' ? 'hm-notice-ok' : 'hm-notice-info'));
    banner.innerHTML = messageHtml;
}

function dashResetStatsToPlaceholder() {
    const ids = [
        'stat-today-requests', 'stat-match-rate', 'stat-danmu-today', 'stat-cache-rate',
        'dash-uptime-val', 'dash-mem-val', 'dash-stats-version', 'dash-cache-min-val',
        'dash-hg-conc-val', 'dash-budget-val'
    ];
    ids.forEach(function (id) { dashSetText(id, '—'); });
    dashSetText('stat-danmu-unit', '条');
    dashSetText('stat-today-requests-sub', '弹幕请求 — · 累计请求 —');
    dashSetText('stat-match-sub', '今日匹配 — 次 · 命中 — 次');
    dashSetText('stat-danmu-sub', '累计返回弹幕 —');
    dashSetText('stat-cache-sub', '命中 — · 未命中 —');
    const box = document.getElementById('dash-hourly-chart');
    if (box && !dashLastStats) {
        box.innerHTML = '<div class="hm-note" style="padding:36px 12px;text-align:center;">正在等待统计接口返回分时数据…</div>';
    }
    dashSetText('dash-chart-info', '暂无分时统计数据');
}

function dashGetConfigFallback(key) {
    if (typeof psState !== 'undefined' && psState) {
        if (key === 'HONGGUO_COMMENT_CONCURRENCY' && psState.hgConcurrency) return psState.hgConcurrency;
        if (key === 'COMMENT_CACHE_MINUTES' && psState.cacheMinutes) return psState.cacheMinutes;
    }
    return undefined;
}

function dashRenderSummaryCards(stats) {
    const t = stats.today || {};
    const s = stats.sinceStart || {};
    const sum = stats.settingsSummary || {};

    dashSetText('stat-today-requests', dashFormatInt(t.requests));
    dashSetText('stat-today-requests-sub', '弹幕请求 ' + dashFormatInt(t.commentRequests) + ' 次 · 累计请求 ' + dashFormatInt(s.requests) + ' 次');

    const matches = typeof t.matches === 'number' ? t.matches : 0;
    const hitMatches = typeof t.matchesHit === 'number' ? t.matchesHit : 0;
    const rateText = matches > 0 ? ((hitMatches / matches) * 100).toFixed(1) + '%' : '—';
    dashSetText('stat-match-rate', rateText);
    dashSetText('stat-match-sub', '今日匹配 ' + dashFormatInt(t.matches) + ' 次 · 命中 ' + dashFormatInt(t.matchesHit) + ' 次（累计 ' + dashFormatInt(s.matchesHit) + '/' + dashFormatInt(s.matches) + '）');

    const danmuNum = dashSetDanmuValue(t.danmuReturned);
    void danmuNum;
    dashSetText('stat-danmu-sub', '累计返回弹幕 ' + (typeof s.danmuReturned === 'number' ? dashFormatInt(s.danmuReturned) + ' 条' : '—') + (stats.todayDate ? ' · 统计日期 ' + stats.todayDate : ''));

    const ch = typeof t.commentCacheHits === 'number' ? t.commentCacheHits : null;
    const cm = typeof t.commentCacheMisses === 'number' ? t.commentCacheMisses : null;
    if (ch !== null && cm !== null && ch + cm > 0) {
        dashSetText('stat-cache-rate', ((ch / (ch + cm)) * 100).toFixed(1) + '%');
    } else {
        dashSetText('stat-cache-rate', '—');
    }
    dashSetText('stat-cache-sub', '今日缓存命中 ' + dashFormatInt(ch) + ' 次 · 未命中 ' + dashFormatInt(cm) + ' 次');

    // 运行摘要区
    let uptimeSec = typeof stats.uptimeSec === 'number' ? stats.uptimeSec : null;
    if (uptimeSec === null && typeof stats.startedAt === 'number' && stats.startedAt > 0) {
        uptimeSec = Math.max(0, Math.floor((Date.now() - stats.startedAt) / 1000));
    }
    dashSetText('dash-uptime-val', uptimeSec !== null ? dashFormatDuration(uptimeSec) : '—');
    dashSetText('dash-mem-val', typeof stats.memoryRssMb === 'number' ? (Math.round(stats.memoryRssMb * 10) / 10) + ' MB' : '—');
    dashSetText('dash-stats-version', stats.version || '—');

    const cacheMin = typeof sum.commentCacheMinutes !== 'undefined' ? sum.commentCacheMinutes : dashGetConfigFallback('COMMENT_CACHE_MINUTES');
    dashSetText('dash-cache-min-val', cacheMin !== undefined && cacheMin !== null && cacheMin !== '' ? cacheMin + ' 分钟' : '—');
    const hgConc = typeof sum.hongguoCommentConcurrency !== 'undefined' ? sum.hongguoCommentConcurrency
        : (typeof sum.HONGGUO_COMMENT_CONCURRENCY !== 'undefined' ? sum.HONGGUO_COMMENT_CONCURRENCY : dashGetConfigFallback('HONGGUO_COMMENT_CONCURRENCY'));
    dashSetText('dash-hg-conc-val', hgConc !== undefined && hgConc !== null && hgConc !== '' ? hgConc + ' 并发' : '—');
    const budgetText = typeof sum.matchSearchBudgetMs === 'number' ? sum.matchSearchBudgetMs + ' ms' : '—';
    const rlText = typeof sum.rateLimitMaxRequests === 'number' ? sum.rateLimitMaxRequests : null;
    dashSetText('dash-budget-val', budgetText);
    const rlEl = document.getElementById('dash-rate-limit-hint');
    if (rlEl) rlEl.textContent = rlText !== null ? ('限流上限 ' + rlText + ' 次') : '匹配预算时长';
}

function dashSetDanmuValue(raw) {
    const el = document.getElementById('stat-danmu-today');
    if (typeof raw !== 'number' || !isFinite(raw)) {
        dashSetText('stat-danmu-today', '—');
        dashSetText('stat-danmu-unit', '条');
        if (el) el.title = '原始弹幕条数：暂无';
        return null;
    }
    const isWan = Math.abs(raw) >= 10000;
    const mainText = isWan ? (raw / 10000).toFixed(1) : String(Math.round(raw));
    dashSetText('stat-danmu-today', mainText);
    dashSetText('stat-danmu-unit', isWan ? '万条' : '条');
    const rawLabel = '原始弹幕条数：' + Math.round(raw).toLocaleString('zh-CN') + ' 条';
    if (el) {
        el.title = rawLabel;
        if (el.closest) {
            const card = el.closest('.dash-card');
            if (card) card.title = rawLabel + '（悬停查看原始精确值）';
        }
    }
    return mainText;
}

function dashRenderHourlyChart(hourly) {
    const box = document.getElementById('dash-hourly-chart');
    if (!box) return;
    const list = Array.isArray(hourly) ? hourly.slice() : [];
    dashBindChartEvents();

    if (!list.length) {
        box.innerHTML = '<div class="hm-note" style="padding:36px 12px;text-align:center;">接口暂未返回分时桶（hourly）数据</div>';
        dashSetText('dash-chart-info', '暂无分时统计数据');
        return;
    }

    const data = list.map(function (it) {
        const hrRaw = it && it.hour !== undefined ? String(it.hour) : '';
        const hrLabel = hrRaw.padStart(2, '0');
        const req = Math.max(0, Number(it && it.requests) || 0);
        const danmu = Math.max(0, Number(it && it.danmuReturned) || 0);
        return { hour: hrLabel, requests: req, danmuReturned: danmu };
    });

    const W = 960, H = 250, padL = 48, padR = 16, padT = 20, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxReq = Math.max.apply(null, data.map(function (d) { return d.requests; }).concat([1]));
    const niceMax = maxReq <= 5 ? 5 : Math.ceil(maxReq / 5) * 5;
    const slot = plotW / data.length;
    const barW = Math.max(6, Math.min(26, slot * 0.66));

    let svg = '<svg class="hm-hourly-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="今日各小时请求数柱状图">';
    // 网格与 Y 轴刻度（0、一半、最大值）
    [0, 0.5, 1].forEach(function (ratio) {
        const y = padT + plotH - plotH * ratio;
        const val = Math.round(niceMax * ratio);
        svg += '<line class="hm-grid-line" x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '"></line>';
        svg += '<text class="hm-axis-text" x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + val + '</text>';
    });

    data.forEach(function (d, i) {
        const cx = padL + slot * i + slot / 2;
        const bh = d.requests > 0 ? Math.max(2, (d.requests / niceMax) * plotH) : 0;
        const by = padT + plotH - bh;
        const labelStep = data.length > 12 ? 3 : 1;
        const showLabel = i % labelStep === 0 || i === data.length - 1;
        svg += '<g><title>' + dashEsc(d.hour + ' 时：请求 ' + d.requests + ' 次，弹幕 ' + d.danmuReturned + ' 条') + '</title>' +
            '<rect x="' + (cx - slot / 2) + '" y="' + padT + '" width="' + slot + '" height="' + plotH + '" fill="transparent"></rect>' +
            '<rect class="hm-bar" data-hour="' + dashEsc(d.hour) + '" data-req="' + d.requests + '" data-danmu="' + d.danmuReturned + '" ' +
            'x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3"></rect>' +
            (showLabel ? '<text class="hm-axis-text" x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle">' + dashEsc(d.hour) + ':00</text>' : '') +
            '</g>';
    });
    svg += '</svg>';
    box.innerHTML = svg;

    let totalReq = 0, totalDanmu = 0, activeHours = 0;
    data.forEach(function (d) { totalReq += d.requests; totalDanmu += d.danmuReturned; if (d.requests > 0) activeHours += 1; });
    box.dataset.summaryText = '今日累计请求 ' + dashFormatInt(totalReq) + ' 次 · 返回弹幕 ' + dashFormatInt(totalDanmu) + ' 条 · ' + activeHours + ' 个时段有请求（悬停柱条查看单小时数值）';
    dashSetText('dash-chart-info', box.dataset.summaryText);
}

function dashBindChartEvents() {
    if (dashChartBound) return;
    const box = document.getElementById('dash-hourly-chart');
    if (!box || !box.addEventListener) return;
    dashChartBound = true;
    box.addEventListener('mouseover', function (ev) {
        const t = ev.target && ev.target.closest ? ev.target.closest('.hm-bar') : null;
        if (!t) return;
        dashSetText('dash-chart-info', t.getAttribute('data-hour') + ':00 – ' + t.getAttribute('data-hour') + ':59 时段：API 请求 ' + dashFormatInt(Number(t.getAttribute('data-req'))) + ' 次 · 返回弹幕 ' + dashFormatInt(Number(t.getAttribute('data-danmu'))) + ' 条');
    });
    box.addEventListener('mouseleave', function () {
        dashSetText('dash-chart-info', box.dataset.summaryText || '今日分时统计');
    });
}

function renderDashboardTrend() {
    if (dashLastStats) dashRenderHourlyChart(dashLastStats.hourly);
}

function dashRenderSourcesSkeleton() {
    const box = document.getElementById('dash-sources-grid');
    if (!box) return;
    let html = '';
    DASH_PLATFORM_ORDER.forEach(function (k) {
        html += '<div class="hm-source-card"><div class="hm-source-head">' +
            '<div class="hm-source-name"><span>' + dashEsc(DASH_PLATFORM_NAMES[k] || k) + '</span></div>' +
            '<span class="hm-src-badge hm-badge-muted">加载中</span></div>' +
            '<div class="hm-source-metrics"><span>调用 —</span><span>均耗时 —</span><span>错误 —</span></div></div>';
    });
    box.innerHTML = html;
}

function dashRenderSources(stats) {
    const box = document.getElementById('dash-sources-grid');
    if (!box) return;
    const rawList = Array.isArray(stats.sources) ? stats.sources : [];
    const byKey = {};
    const orderKeys = [];
    rawList.forEach(function (s) {
        if (!s || !s.source) return;
        const k = String(s.source);
        if (!byKey[k]) { byKey[k] = s; orderKeys.push(k); }
    });
    // 若后端只返回有调用的源，补齐其余内置源展示「暂无调用」；若返回了全部则顺序与内容均以后端为准
    const appendMissingBuiltins = rawList.length < DASH_PLATFORM_ORDER.length;
    if (appendMissingBuiltins) {
        DASH_PLATFORM_ORDER.forEach(function (k) {
            if (!byKey[k]) { byKey[k] = { source: k, calls: 0, errors: 0 }; orderKeys.push(k); }
        });
    }

    if (!orderKeys.length) {
        box.innerHTML = '<div class="hm-note" style="padding:12px;">接口暂未返回数据源统计（sources 为空）</div>';
        return;
    }

    let html = '';
    orderKeys.forEach(function (k) {
        const s = byKey[k] || {};
        const calls = typeof s.calls === 'number' ? s.calls : (Number(s.calls) || 0);
        const errors = typeof s.errors === 'number' ? s.errors : (Number(s.errors) || 0);
        const avg = typeof s.avgMs === 'number' ? Math.round(s.avgMs * 10) / 10 : null;
        let badgeHtml = '';
        if (calls <= 0) {
            badgeHtml = '<span class="hm-src-badge hm-badge-muted">暂无调用</span>';
        } else if (errors > 0) {
            badgeHtml = '<span class="hm-src-badge hm-badge-warn">有错误 ' + errors + '</span>';
        } else {
            badgeHtml = '<span class="hm-src-badge hm-badge-ok">正常</span>';
        }
        const name = DASH_PLATFORM_NAMES[k] || k;
        const cardStateClass = calls <= 0 ? 'is-muted' : (errors > 0 ? 'is-warn' : 'is-ok');
        html += '<div class="hm-source-card ' + cardStateClass + '">' +
            '<div class="hm-source-head">' +
            '<div class="hm-source-name"><span>' + dashEsc(name) + '</span><span class="hm-source-key">' + dashEsc(k) + '</span></div>' +
            badgeHtml + '</div>' +
            '<div class="hm-source-metrics">' +
            '<span>调用 <strong>' + dashFormatInt(calls) + '</strong> 次</span>' +
            '<span>均耗时 <strong>' + (avg !== null ? avg + ' ms' : '—') + '</strong></span>' +
            '<span>错误 <strong>' + dashFormatInt(errors) + '</strong> 次</span>' +
            '</div>' +
            (s.lastError ? '<div class="hm-source-err" title="' + dashEsc(s.lastError) + '">最近错误：' + dashEsc(s.lastError) + '</div>' : '') +
            '</div>';
    });
    box.innerHTML = html;
}

async function dashProbeConfigForHeader() {
    const now = Date.now();
    if (now - dashLastConfigProbeAt < 20000) return;
    dashLastConfigProbeAt = now;
    try {
        const res = await fetch(buildApiUrl('/api/config', true), { cache: 'no-store' });
        if (res.ok) {
            dashUpdateHeaderOnline(true, '在线');
        } else {
            dashUpdateHeaderOnline(false, '接口异常 HTTP ' + res.status);
        }
    } catch (e) {
        dashUpdateHeaderOnline(false, '连接失败');
    }
}

async function refreshDashboardStats(isBackgroundPoll) {
    if (dashStatsLoading) return;
    dashStatsLoading = true;
    const manual = !isBackgroundPoll;
    if (!dashLastStats && !isBackgroundPoll) {
        dashUpdateServiceStatus('idle', '正在加载真实统计数据…');
    }
    try {
        const res = await fetch(buildApiUrl('/api/stats', true), { cache: 'no-store' });
        const text = await res.text();
        let data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        if (!res.ok || !data || data.success === false) {
            const detail = (data && (data.message || data.error)) || ('HTTP ' + res.status + (res.status === 404 ? '（/api/stats 可能尚未挂载或未加入路径排除列表）' : ''));
            throw new Error(detail);
        }
        dashLastStats = data;
        dashRenderSummaryCards(data);
        dashRenderHourlyChart(data.hourly);
        dashRenderSources(data);
        dashUpdateServiceStatus('ok', '运行正常');
        dashUpdateHeaderOnline(true, '在线');
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        dashSetStatsBanner('ok', '<span>实时统计更新于 ' + hh + ':' + mm + ':' + ss + ' · 每 12 秒自动刷新（仅本页可见时）</span>' +
            '<span class="hm-note">命中率在无请求时显示 —</span>');
    } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        dashUpdateServiceStatus('warn', '统计接口暂不可用');
        dashResetStatsToPlaceholder();
        if (!dashLastStats) dashRenderSourcesSkeleton();
        dashSetStatsBanner('error', '<span>无法加载 /api/stats：' + dashEsc(msg) + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm hm-btn-sm" onclick="refreshDashboardStats(false)">重试</button>');
        dashProbeConfigForHeader();
    } finally {
        dashStatsLoading = false;
    }
    if (manual) {
        refreshDashboardCookieStatus(true);
    }
}

async function refreshDashboardCookieStatus(silent) {
    dashLastCookieAt = Date.now();
    const badge = document.getElementById('dash-cookie-badge');
    try {
        const res = await fetch(buildApiUrl('/api/cookie/status', true), { cache: 'no-store' });
        const text = await res.text();
        let data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        if (!res.ok || !data || data.success === false) {
            throw new Error((data && data.message) || ('HTTP ' + res.status));
        }
        const info = data.data && typeof data.data === 'object' ? data.data : data;
        const isValid = info.isValid === true;
        const uname = info.uname || '';
        if (badge) {
            badge.className = 'hm-src-badge ' + (isValid ? 'hm-badge-ok' : 'hm-badge-err');
            badge.textContent = isValid ? 'Cookie 有效' : 'Cookie 失效/未配置';
        }
        dashSetText('dash-cookie-uname', uname || '未登录 / 无用户名');
        const detailEl = document.getElementById('dash-cookie-detail');
        if (detailEl) {
            const err = info.error || '';
            const exp = info.expiresAt ? ('过期时间：' + new Date(Number(info.expiresAt)).toLocaleString()) : '';
            detailEl.textContent = [err, exp].filter(Boolean).join(' · ') || (isValid ? 'SESSDATA 等凭据已保存且可用' : '可通过扫码登录或手动填写 Cookie');
        }
    } catch (e) {
        if (badge) {
            badge.className = 'hm-src-badge hm-badge-muted';
            badge.textContent = '状态未知';
        }
        dashSetText('dash-cookie-uname', '—');
        if (!silent) dashSetText('dash-cookie-detail', '查询 Cookie 状态失败：' + (e && e.message ? e.message : String(e)));
    }
}

function copyDashboardEndpoint() {
    if (typeof copyApiEndpoint === 'function') {
        copyApiEndpoint();
        dashToast('已复制 API 端点', 'success');
    } else {
        dashToast('复制功能未就绪', 'warn');
    }
}

function dashRefreshStatsButtonClick(btn) {
    refreshDashboardStats(false);
}

function dashQuickClearCache() {
    if (typeof showClearCacheModal === 'function') {
        showClearCacheModal();
    } else {
        dashToast('清理缓存组件未加载', 'error');
    }
}

async function dashRefreshMapping(kind, btn) {
    const endpoint = kind === 'auto-match' ? '/api/auto-match-mapping/refresh' : '/api/title-mapping/refresh';
    const label = kind === 'auto-match' ? '自动匹配映射' : '远程标题映射';
    let origHtml = '';
    if (btn) {
        origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = dashIcon('refresh-cw') + '<span class="hm-quick-title">正在刷新' + label + '…</span>';
    }
    const statusEl = document.getElementById('dash-quick-status');
    if (statusEl) statusEl.textContent = '正在请求 ' + endpoint + ' …';
    try {
        const res = await fetch(buildApiUrl(endpoint, true), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
            cache: 'no-store'
        });
        const text = await res.text();
        let data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        const ok = res.ok && data && data.success !== false;
        const msg = (data && (data.message || data.msg)) || (ok ? (label + '刷新成功') : ('HTTP ' + res.status + ' 请求失败'));
        if (statusEl) statusEl.textContent = msg + '（' + new Date().toLocaleTimeString() + '）';
        dashToast(label + '：' + msg, ok ? 'success' : 'error');
    } catch (e) {
        const msg = label + '刷新异常：' + (e && e.message ? e.message : String(e));
        if (statusEl) statusEl.textContent = msg;
        dashToast(msg, 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    }
}

function dashOpenBiliCookieEditor() {
    if (typeof switchSection === 'function') switchSection('env');
    if (typeof switchEnvSubTab === 'function') switchEnvSubTab('edit');
    setTimeout(function () {
        try {
            if (typeof envVariables === 'undefined' || !envVariables) return;
            const cats = Object.keys(envVariables);
            let foundCat = null, foundIdx = -1;
            cats.forEach(function (c) {
                const arr = envVariables[c] || [];
                arr.forEach(function (it, i) {
                    if (it && it.key === 'BILIBILI_COOKIE' && foundIdx === -1) { foundCat = c; foundIdx = i; }
                });
            });
            if (foundCat && foundIdx !== -1) {
                if (typeof currentCategory !== 'undefined' && currentCategory !== foundCat && typeof switchCategory === 'function') {
                    switchCategory(foundCat);
                }
                if (typeof editEnv === 'function') editEnv(foundCat, foundIdx, { innerHTML: '', disabled: false });
            } else {
                dashToast('请在系统配置中搜索 BILIBILI_COOKIE 进行填写', 'info');
            }
        } catch (e) {
            dashToast('打开 Cookie 编辑器失败：' + e.message, 'error');
        }
    }, 120);
}

function dashOnDashboardActivated() {
    refreshDashboardStats(true);
    if (Date.now() - dashLastCookieAt > 20000) refreshDashboardCookieStatus(true);
}

function dashPollTick() {
    if (!dashIsOverviewActive()) return;
    refreshDashboardStats(true);
    if (Date.now() - dashLastCookieAt > 60000) {
        refreshDashboardCookieStatus(true);
    }
}

function initDashboardHome() {
    if (dashHomeInited) return;
    dashHomeInited = true;
    dashBindChartEvents();
    if (!dashLastStats) {
        dashSetText('dash-chart-info', '正在加载今日分时请求趋势…');
        dashRenderSourcesSkeleton();
    }
    refreshDashboardStats(true);
    refreshDashboardCookieStatus(true);
    if (!dashStatsTimer) {
        dashStatsTimer = setInterval(dashPollTick, DASH_POLL_INTERVAL_MS);
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', function () {
            if (dashIsOverviewActive()) {
                refreshDashboardStats(true);
                if (Date.now() - dashLastCookieAt > 20000) refreshDashboardCookieStatus(true);
            }
        });
    }
}`;
