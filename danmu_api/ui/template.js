import { globals } from "../configs/globals.js";
import { baseCssContent } from "./css/base.css.js";
import { componentsCssContent } from "./css/components.css.js";
import { formsCssContent } from "./css/forms.css.js";
import { responsiveCssContent } from "./css/responsive.css.js";
import { themesCssContent } from "./css/themes.css.js";
import { dashboardCssContent } from "./css/dashboard.css.js";
import { platformCssContent } from "./css/platform.css.js";
import { iconJsContent, iconsSpriteContent, renderIcon } from "./js/icons.js";
import { mainJsContent } from "./js/main.js";
import { previewJsContent } from "./js/preview.js";
import { logviewJsContent } from "./js/logview.js";
import { systemSettingsJsContent } from "./js/systemsettings.js";
import { platformJsContent } from "./js/platform.js";
import { dashboardJsContent } from "./js/dashboard.js";

// language=HTML
export const HTML_TEMPLATE = /* html */ `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="darkreader-lock">
    <meta name="color-scheme" content="light dark">
    <title>Xdanmu</title>
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%20fill='none'%3E%3Crect%20width='64'%20height='64'%20rx='16'%20fill='%23667eea'/%3E%3Crect%20x='28'%20y='10'%20width='22'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.85'/%3E%3Crect%20x='14'%20y='10'%20width='9'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.45'/%3E%3Ccircle%20cx='54'%20cy='12.25'%20r='2.25'%20fill='white'/%3E%3Ccircle%20cx='10'%20cy='51.75'%20r='2.25'%20fill='white'/%3E%3Crect%20x='15'%20y='49.5'%20width='22'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.85'/%3E%3Crect%20x='41'%20y='49.5'%20width='9'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.45'/%3E%3Cpath%20d='M17%2018L47%2046'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3Cpath%20d='M47%2018L35.5%2028.5'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3Cpath%20d='M28.5%2035.5L17%2046'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3C/svg%3E">
    <link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%20fill='none'%3E%3Crect%20width='64'%20height='64'%20rx='16'%20fill='%23667eea'/%3E%3Crect%20x='28'%20y='10'%20width='22'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.85'/%3E%3Crect%20x='14'%20y='10'%20width='9'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.45'/%3E%3Ccircle%20cx='54'%20cy='12.25'%20r='2.25'%20fill='white'/%3E%3Ccircle%20cx='10'%20cy='51.75'%20r='2.25'%20fill='white'/%3E%3Crect%20x='15'%20y='49.5'%20width='22'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.85'/%3E%3Crect%20x='41'%20y='49.5'%20width='9'%20height='4.5'%20rx='2.25'%20fill='white'%20fill-opacity='0.45'/%3E%3Cpath%20d='M17%2018L47%2046'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3Cpath%20d='M47%2018L35.5%2028.5'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3Cpath%20d='M28.5%2035.5L17%2046'%20stroke='white'%20stroke-width='7'%20stroke-linecap='round'/%3E%3C/svg%3E">
    <style>${baseCssContent}</style>
    <style>${componentsCssContent}</style>
    <style>${formsCssContent}</style>
    <style>${responsiveCssContent}</style>
    <style>${themesCssContent}</style>
    <style>${dashboardCssContent}</style>
    <style>${platformCssContent}</style>
</head>
<body data-theme="globals.uiTheme">
    ${iconsSpriteContent}
    <script>
        try {
            var storedTheme = localStorage.getItem('logvar_ui_theme');
            var validThemes = ['lavender','shinyo','sakura','tianyi','hatsune','sakuragi','violet','amber'];
            if (validThemes.indexOf(storedTheme) !== -1) { document.body.dataset.theme = storedTheme; }
            var storedScheme = localStorage.getItem('logvar_ui_color_scheme');
            if (storedScheme === 'dark' || storedScheme === 'light') {
                document.body.dataset.colorScheme = storedScheme;
            }
        } catch (error) {
            // localStorage may be unavailable in restricted browser contexts.
        }
    </script>
    <div class="container">
        <!-- 进度条 -->
        <div class="progress-container" id="progress-container">
            <div class="progress-bar" id="progress-bar"></div>
        </div>

        <div class="header hm-header">
            <div class="hm-header-main">
                <div class="header-left">
                    <div class="logo-title-container">
                        <div class="logo" aria-hidden="true" title="Xdanmu"><svg class="logo-mark" viewBox="0 0 64 64" fill="none"><rect x="28" y="10" width="22" height="4.5" rx="2.25" fill="currentColor" fill-opacity="0.85"/><rect x="14" y="10" width="9" height="4.5" rx="2.25" fill="currentColor" fill-opacity="0.45"/><circle cx="54" cy="12.25" r="2.25" fill="currentColor" fill-opacity="0.9"/><circle cx="10" cy="51.75" r="2.25" fill="currentColor" fill-opacity="0.9"/><rect x="15" y="49.5" width="22" height="4.5" rx="2.25" fill="currentColor" fill-opacity="0.85"/><rect x="41" y="49.5" width="9" height="4.5" rx="2.25" fill="currentColor" fill-opacity="0.45"/><path d="M17 18L47 46" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M47 18L35.5 28.5" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M28.5 35.5L17 46" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg></div>
                        <div class="hm-brand-text">
                            <h1>Xdanmu</h1>
                            <div class="hm-brand-sub">弹幕 API 运行概览 · 平台策略控制台</div>
                        </div>
                    </div>
                    <div class="version-info">
                        <span class="version-badge">${renderIcon('tag')} 当前版本: <span id="current-version">globals.currentVersion</span></span>
                        <a class="update-badge" id="update-badge" href="https://github.com/xlmc/danmu_api/releases" target="_blank" rel="noopener" title="有新版本可用" style="display: none;">
                            ${renderIcon('sparkles')} 最新版本: <span id="latest-version"></span>
                        </a>
                    </div>
                </div>

                <div class="hm-header-meta">
                    <span class="hm-online-pill" id="header-online-pill" title="服务连接状态"><span class="dash-status-dot idle" id="header-status-dot"></span><span id="header-status-text">检测中…</span></span>
                    <div class="hm-endpoint-wrap" title="API 访问端点（点击左侧或复制按钮复制）">
                        <span class="api-endpoint-badge" onclick="copyApiEndpoint()" style="cursor: pointer;">${renderIcon('link')} <span class="hm-endpoint-label">API 端点</span> <span id="api-endpoint">加载中…</span></span>
                        <button type="button" class="hm-endpoint-copy-btn" onclick="copyApiEndpoint()" title="一键复制 API 端点">${renderIcon('copy')}<span>复制</span></button>
                    </div>
                </div>
            </div>

            <div class="hm-toolbar">
                <div class="hm-theme-bar" aria-label="主题与外观设置">
                    <span class="hm-theme-bar-label">${renderIcon('sparkles')} 主题风格</span>
                    <select class="hm-theme-select" id="header-theme-select" onchange="handleHeaderThemeChange(this.value)" aria-label="切换主题风格">
                        <option value="lavender">经典默认</option>
                        <option value="shinyo">新叶绿</option>
                        <option value="sakura">哔哩粉</option>
                        <option value="tianyi">天依蓝</option>
                        <option value="hatsune">初音青</option>
                        <option value="sakuragi">樱木红</option>
                        <option value="violet">罗兰紫</option>
                        <option value="amber">LCL橘</option>
                    </select>
                    <div class="ps-theme-swatch-hide-sm" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;" role="group" aria-label="主题快速色板">
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="lavender" style="background:#667eea" onclick="handleHeaderThemeChange('lavender')" title="经典默认" aria-label="经典默认主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="shinyo" style="background:#8cb48c" onclick="handleHeaderThemeChange('shinyo')" title="新叶绿" aria-label="新叶绿主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="sakura" style="background:#f09199" onclick="handleHeaderThemeChange('sakura')" title="哔哩粉" aria-label="哔哩粉主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="tianyi" style="background:#00a2ff" onclick="handleHeaderThemeChange('tianyi')" title="天依蓝" aria-label="天依蓝主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="hatsune" style="background:#39c5bb" onclick="handleHeaderThemeChange('hatsune')" title="初音青" aria-label="初音青主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="sakuragi" style="background:#e9485e" onclick="handleHeaderThemeChange('sakuragi')" title="樱木红" aria-label="樱木红主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="violet" style="background:#a682e6" onclick="handleHeaderThemeChange('violet')" title="罗兰紫" aria-label="罗兰紫主题"></button>
                        <button type="button" class="hm-theme-swatch" data-theme-swatch="amber" style="background:#f78c50" onclick="handleHeaderThemeChange('amber')" title="LCL橘" aria-label="LCL橘主题"></button>
                    </div>
                    <button type="button" class="hm-scheme-btn" id="color-scheme-toggle" onclick="toggleColorScheme()" title="切换明暗模式" aria-label="切换明暗模式">${renderIcon('moon')}<span>深色模式</span></button>
                </div>

                <div class="nav-buttons" role="tablist" aria-label="主导航">
                    <button type="button" class="nav-btn active" data-section="dashboard" role="tab" aria-selected="true" onclick="switchSection('dashboard', event)">运行概览</button>
                    <button type="button" class="nav-btn" data-section="platform" role="tab" aria-selected="false" onclick="switchSection('platform', event)">平台策略</button>
                    <button type="button" class="nav-btn" data-section="logs" role="tab" aria-selected="false" onclick="switchSection('logs', event)">日志查看</button>
                    <button type="button" class="nav-btn" data-section="env" id="env-nav-btn" role="tab" aria-selected="false" onclick="switchSection('env', event)">系统配置</button>
                </div>
            </div>
        </div>

        <div class="content">
            <!-- 运行概览：全部由 /api/stats 与 cookie/status 真实数据驱动，不显示任何演示数据 -->
            <div class="section active" id="dashboard-section">
                <div class="hm-stats-status-bar">
                    <div class="hm-stats-status-left">
                        <span class="dash-status-dot idle" id="dash-service-dot"></span>
                        <span id="dash-service-text">正在加载运行统计…</span>
                        <span class="hm-note" id="dash-rate-limit-hint"></span>
                    </div>
                    <div class="hm-stats-actions">
                        <button type="button" class="btn btn-secondary hm-btn-sm" onclick="refreshDashboardStats()">${renderIcon('refresh-cw')} 刷新数据</button>
                        <button type="button" class="btn btn-secondary hm-btn-sm" onclick="refreshDashboardCookieStatus()">${renderIcon('refresh-cw')} 刷新 Cookie</button>
                    </div>
                </div>
                <div class="hm-notice hm-notice-info" id="dash-stats-banner">正在从 /api/stats 获取真实运行数据，请稍候…</div>

                <!-- 4 大核心指标卡片 -->
                <div class="dash-grid-4 hm-dash-grid">
                    <div class="dash-card">
                        <div class="dash-card-header"><span>今日 API 请求数</span></div>
                        <div class="dash-big-num" id="stat-today-requests">—</div>
                        <div class="dash-sub-line" id="stat-today-requests-sub">弹幕请求 — · 累计请求 —</div>
                        <div class="dash-card-footer">今日 00:00 起累计请求次数</div>
                    </div>
                    <div class="dash-card">
                        <div class="dash-card-header"><span>自动匹配命中率</span></div>
                        <div class="dash-big-num" id="stat-match-rate">—</div>
                        <div class="dash-sub-line" id="stat-match-sub">今日匹配 — · 命中 —</div>
                        <div class="dash-card-footer">matchesHit / matches（无匹配显示 —）</div>
                    </div>
                    <div class="dash-card">
                        <div class="dash-card-header"><span>今日返回弹幕条数</span></div>
                        <div class="dash-big-num"><span id="stat-danmu-today">—</span><span class="hm-big-unit" id="stat-danmu-unit">条</span></div>
                        <div class="dash-sub-line" id="stat-danmu-sub">累计返回弹幕 —</div>
                        <div class="dash-card-footer">超过 1 万条以万为单位显示，悬停数字查看精确值</div>
                    </div>
                    <div class="dash-card">
                        <div class="dash-card-header"><span>弹幕缓存命中率</span></div>
                        <div class="dash-big-num" id="stat-cache-rate">—</div>
                        <div class="dash-sub-line" id="stat-cache-sub">命中 — · 未命中 —</div>
                        <div class="dash-card-footer">commentCacheHits / (hits + misses)</div>
                    </div>
                </div>

                <!-- 运行与配置摘要 -->
                <div class="hm-meta-grid">
                    <div class="hm-meta-item"><div class="hm-meta-label">运行时长</div><div class="hm-meta-value" id="dash-uptime-val">—</div></div>
                    <div class="hm-meta-item"><div class="hm-meta-label">内存占用 (RSS)</div><div class="hm-meta-value" id="dash-mem-val">—</div></div>
                    <div class="hm-meta-item"><div class="hm-meta-label">运行版本</div><div class="hm-meta-value" id="dash-stats-version">—</div></div>
                    <div class="hm-meta-item"><div class="hm-meta-label">弹幕缓存时间</div><div class="hm-meta-value" id="dash-cache-min-val">—</div></div>
                    <div class="hm-meta-item"><div class="hm-meta-label">红果弹幕并发</div><div class="hm-meta-value" id="dash-hg-conc-val">—</div></div>
                    <div class="hm-meta-item"><div class="hm-meta-label">匹配时间预算</div><div class="hm-meta-value" id="dash-budget-val">—</div></div>
                </div>

                <!-- 今日分时请求趋势 -->
                <div class="hm-panel">
                    <div class="hm-panel-head">
                        <div>
                            <h3>${renderIcon('bar-chart')} 今日各小时请求趋势</h3>
                            <p class="hm-panel-sub">横轴为今日 00–23 时，柱高为每小时 API 请求次数，鼠标悬停可查看请求数与返回弹幕数</p>
                        </div>
                    </div>
                    <div class="dash-chart-tooltip-bar" id="dash-chart-info" style="margin-bottom:10px;">统计数据加载后显示各小时真实请求详情</div>
                    <div class="hm-chart-box" id="dash-hourly-chart"><div class="hm-note" style="padding:30px 0;text-align:center;">正在加载分时统计数据…</div></div>
                </div>

                <!-- 平台源运行状态 -->
                <div class="hm-panel">
                    <div class="hm-panel-head">
                        <div>
                            <h3>${renderIcon('layers')} 平台源运行状态</h3>
                            <p class="hm-panel-sub">调用次数、平均耗时、错误次数与最近一次错误信息</p>
                        </div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                            <span class="hm-src-badge hm-badge-ok">正常</span>
                            <span class="hm-src-badge hm-badge-warn">部分异常</span>
                            <span class="hm-src-badge hm-badge-err">持续异常</span>
                            <span class="hm-src-badge hm-badge-muted">暂无调用</span>
                        </div>
                    </div>
                    <div class="hm-sources-grid" id="dash-sources-grid">
                        <div class="hm-source-card"><div class="hm-skeleton hm-skeleton-block"></div><div class="hm-skeleton hm-skeleton-block short"></div></div>
                        <div class="hm-source-card"><div class="hm-skeleton hm-skeleton-block"></div><div class="hm-skeleton hm-skeleton-block short"></div></div>
                        <div class="hm-source-card"><div class="hm-skeleton hm-skeleton-block"></div><div class="hm-skeleton hm-skeleton-block short"></div></div>
                        <div class="hm-source-card"><div class="hm-skeleton hm-skeleton-block"></div><div class="hm-skeleton hm-skeleton-block short"></div></div>
                    </div>
                </div>

                <!-- B站 Cookie 与常用操作 -->
                <div class="hm-bottom-grid">
                    <div class="hm-panel">
                        <div class="hm-panel-head">
                            <h3>${renderIcon('check-circle')} B站 Cookie 状态</h3>
                            <span class="hm-src-badge hm-badge-muted" id="dash-cookie-badge">检测中</span>
                        </div>
                        <div class="hm-cookie-body">
                            <div class="hm-cookie-avatar" aria-hidden="true">B</div>
                            <div>
                                <div class="hm-cookie-uname" id="dash-cookie-uname">—</div>
                                <div class="hm-note" id="dash-cookie-detail">正在查询 Cookie 状态…</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-primary hm-btn-sm" onclick="startBilibiliQRLogin()">${renderIcon('qr-code')} 扫码登录</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" onclick="dashOpenBiliCookieEditor()">${renderIcon('settings')} 编辑 Cookie</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" onclick="refreshDashboardCookieStatus()">${renderIcon('refresh-cw')} 重新检测</button>
                        </div>
                    </div>
                    <div class="hm-panel">
                        <div class="hm-panel-head">
                            <h3>${renderIcon('flask')} 常用操作</h3>
                            <span class="hm-note">点击后立即执行</span>
                        </div>
                        <div class="hm-quick-grid">
                            <button type="button" class="hm-quick-btn" onclick="dashQuickClearCache()">${renderIcon('trash-2')}<span><span class="hm-quick-title">清理缓存</span><span class="hm-quick-desc">选择并清理搜索、弹幕、映射等缓存数据</span></span></button>
                            <button type="button" class="hm-quick-btn" onclick="dashRefreshMapping('title', this)">${renderIcon('cloud-up')}<span><span class="hm-quick-title">刷新远程标题映射</span><span class="hm-quick-desc">从远程源拉取最新标题映射表</span></span></button>
                            <button type="button" class="hm-quick-btn" onclick="dashRefreshMapping('auto-match', this)">${renderIcon('refresh-cw')}<span><span class="hm-quick-title">刷新自动匹配映射</span><span class="hm-quick-desc">更新自动匹配别名与季集映射规则</span></span></button>
                            <button type="button" class="hm-quick-btn" onclick="switchSection('platform')">${renderIcon('layout-grid')}<span><span class="hm-quick-title">调整平台策略</span><span class="hm-quick-desc">配置平台启用顺序、合并组与动漫/普通剧选源</span></span></button>
                        </div>
                        <p class="hm-note" id="dash-quick-status" style="margin:10px 0 0;" aria-live="polite"></p>
                    </div>
                </div>
            </div>

            <!-- 平台策略 -->
            <div class="section" id="platform-section">
                <div class="ps-intro-card">
                    <div class="ps-intro-title">平台选源与分组策略</div>
                    <p class="ps-intro-text">下面这一份分组同时决定<strong>启用哪些平台</strong>（SOURCE_ORDER）、<strong>各平台先后顺序</strong>，以及<strong>组内弹幕合并关系</strong>（MERGE_SOURCE_PAIRS，第 1 个为主源）。普通电视剧与动漫番剧的差异化选源在下方「按剧集类型平台策略」单独调整即可，不需要重复配置多份列表。</p>
                    <div class="ps-intro-sub">组内开启「合并」的平台并发请求并合并弹幕；未开启合并的平台按组顺序与组内位置依次参与自动匹配。所有修改在点击「保存」后写入后端配置，不会自动提交。</div>
                </div>
                <div class="hm-notice hm-notice-error" id="ps-permission-banner" hidden></div>

                <!-- A. 基础平台分组编辑器 -->
                <div class="hm-panel">
                    <div class="hm-panel-head">
                        <div>
                            <h3>A. 基础平台分组 <span class="ps-dirty-badge" id="ps-base-dirty-badge" hidden>未保存更改</span></h3>
                            <p class="hm-panel-sub">统一维护启用列表、组内顺序、合并关系与自动匹配分组顺序</p>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="reload-config">${renderIcon('refresh-cw')} 重新读取配置</button>
                            <button type="button" class="btn btn-primary hm-btn-sm" data-ps-act="add-group">${renderIcon('plus')} 新建分组</button>
                        </div>
                    </div>

                    <div class="hm-note" style="margin-bottom:8px;font-weight:600;color:var(--theme-text);">自动匹配分组顺序（PLATFORM_ORDER）模式</div>
                    <div class="ps-segmented" role="group" aria-label="PLATFORM_ORDER 模式">
                        <button type="button" class="ps-seg-btn active" id="ps-mode-auto-btn" data-ps-act="mode-auto">跟随合并组（auto）</button>
                        <button type="button" class="ps-seg-btn" id="ps-mode-custom-btn" data-ps-act="mode-custom">自定义自动匹配分组顺序</button>
                    </div>
                    <p class="hm-note" id="ps-mode-desc" style="margin:10px 0 0;">auto 模式：PLATFORM_ORDER 保存为 auto，按 MERGE_SOURCE_PAIRS 合并组 + 其余启用源顺序自动排组。</p>

                    <div class="ps-preview-box">
                        <div class="hm-note" style="font-weight:700;color:var(--theme-text);">执行顺序预览（未命中时从左到右依次尝试）</div>
                        <div class="ps-preview-row" style="margin-top:10px;"><div class="ps-preview-chain" id="ps-order-preview"></div></div>
                        <div class="ps-preview-row"><span class="ps-preview-label">PLATFORM_ORDER：</span><code class="hm-code-chip" id="ps-platform-order-code">auto</code></div>
                        <div class="ps-preview-row"><span class="ps-preview-label">SOURCE_ORDER：</span><code class="hm-code-chip" id="ps-source-order-code">—</code></div>
                        <div class="ps-preview-row"><span class="ps-preview-label">MERGE_SOURCE_PAIRS：</span><code class="hm-code-chip" id="ps-merge-pairs-code">—</code></div>
                    </div>

                    <div class="ps-groups-list" id="ps-groups-list"></div>

                    <div class="ps-pool-box">
                        <div class="ps-pool-head">
                            <span class="ps-pool-title">未启用平台池（<span id="ps-pool-count">0</span>）· 不会写入 SOURCE_ORDER</span>
                            <div class="ps-pool-controls">
                                <span>一键加回目标：</span>
                                <select class="ps-mini-select" id="ps-pool-target-group" aria-label="未启用平台加回目标分组"></select>
                                <button type="button" class="ps-btn-compact btn btn-secondary" data-ps-act="enable-all">全部启用</button>
                            </div>
                        </div>
                        <div class="ps-pool-chips" id="ps-disabled-pool"></div>
                    </div>

                    <!-- 自定义自动匹配分组顺序 -->
                    <div id="ps-custom-order-section" hidden style="margin-top:20px;">
                        <div class="ps-subcard">
                            <div class="ps-subcard-head">
                                <span class="ps-subcard-title">自动匹配分组顺序（PLATFORM_ORDER 自定义值）</span>
                                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                                    <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="sync-custom">${renderIcon('refresh-cw')} 从当前基础分组同步</button>
                                    <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="order-add-group" data-ps-kind="custom">${renderIcon('plus')} 新建匹配组</button>
                                </div>
                            </div>
                            <p class="hm-note" style="margin:0 0 10px;">组内平台以 <code>&amp;</code> 连接并发请求，组与组之间按上下顺序依次执行。此列表决定 PLATFORM_ORDER，不影响上方 SOURCE_ORDER 启用列表。</p>
                            <div class="ps-groups-list" id="ps-custom-order-list"></div>
                        </div>
                    </div>

                    <div class="ps-save-bar">
                        <button type="button" class="btn btn-success ps-save-btn" id="ps-save-platform-btn" data-ps-act="save-base">${renderIcon('save')} 保存平台设置</button>
                        <span class="hm-note">将依次串行保存 SOURCE_ORDER、MERGE_SOURCE_PAIRS、PLATFORM_ORDER</span>
                        <div class="ps-save-progress" id="ps-save-progress" hidden></div>
                        <div class="hm-notice" id="ps-save-result" hidden style="width:100%;"></div>
                    </div>
                </div>

                <!-- B. 按剧集类型平台策略 -->
                <div class="hm-panel">
                    <div class="hm-panel-head">
                        <div>
                            <h3>B. 按剧集类型平台策略 <span class="ps-dirty-badge" id="ps-type-dirty-badge" hidden>未保存更改</span></h3>
                            <p class="hm-panel-sub">在上方基础分组之上，针对动漫番剧、普通非动漫剧集与类型未知场景做差异化选源与提速</p>
                        </div>
                    </div>

                    <!-- B1 动漫 / 番剧 -->
                    <div class="ps-subcard">
                        <div class="ps-subcard-head">
                            <span class="ps-subcard-title">动漫 / 番剧类分组顺序</span>
                            <span class="ps-follow-tag" id="ps-anime-status-tag">当前跟随默认自动匹配分组</span>
                        </div>
                        <p class="hm-note" style="margin:0;">操作对象 <code>ANIME_PLATFORM_ORDER</code>：仅作用于识别为动漫/番剧的作品。留空时不做任何覆盖，自动跟随普通自动匹配分组顺序。组内第一个为优先主源，可用 &amp; 表示并发补刀。</p>
                        <div class="hm-notice hm-notice-info" id="ps-anime-default-note" style="margin-top:12px;">
                            <span>当前未设置动漫专用顺序，动漫剧跟随上方默认自动匹配分组。</span>
                            <button type="button" class="btn btn-primary hm-btn-sm" data-ps-act="fill-anime">一键填入当前分组作为起点</button>
                        </div>
                        <div class="ps-groups-list" id="ps-anime-groups" style="margin-top:12px;"></div>
                        <div class="ps-preset-row">
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="order-add-group" data-ps-kind="anime">${renderIcon('plus')} 新建动漫分组</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="fill-anime">填入当前默认分组</button>
                            <button type="button" class="btn btn-primary hm-btn-sm" data-ps-act="anime-preset" data-ps-preset="bili-baha">预设：bili+baha 优先，动漫共和国/囧次元补刀</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="anime-preset" data-ps-preset="reset">重置为跟随默认</button>
                        </div>
                        <div class="ps-preview-row" style="margin-top:10px;"><span class="ps-preview-label">ANIME_PLATFORM_ORDER：</span><code class="hm-code-chip" id="ps-anime-code">（留空：跟随默认）</code></div>
                    </div>

                    <!-- B2 普通剧集排除平台 -->
                    <div class="ps-subcard">
                        <div class="ps-subcard-head">
                            <span class="ps-subcard-title">普通剧集（非动漫）排除平台</span>
                            <span class="hm-note">绿色 = 该剧会搜 · 灰色删除线 = 普通剧排除</span>
                        </div>
                        <div class="ps-filter-chips" id="ps-non-anime-chips"></div>
                        <div class="ps-preset-row">
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="non-anime-preset" data-ps-preset="baha">仅排除 baha/动漫共和国/囧次元</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="non-anime-preset" data-ps-preset="baha-bili">额外连 B站也排除（即 bilibili,bahamut,dongmanguo,jcy）</button>
                            <button type="button" class="btn btn-secondary hm-btn-sm" data-ps-act="non-anime-preset" data-ps-preset="none">不排除任何平台（清空）</button>
                        </div>
                        <p class="hm-note" style="margin:10px 0 0;">提示：bilibili 也有一部分国产剧，按需勾选排除；手动指定平台 / 映射规则指定的平台不受此排除影响。</p>
                        <div class="ps-preview-row" style="margin-top:6px;"><span class="ps-preview-label">NON_ANIME_EXCLUDED_PLATFORMS：</span><code class="hm-code-chip" id="ps-non-anime-code">（空：不排除）</code></div>
                    </div>

                    <!-- B3 类型未知策略 -->
                    <div class="ps-subcard">
                        <div class="ps-subcard-head">
                            <span class="ps-subcard-title">类型无法识别时（TYPE_PLATFORM_UNKNOWN_MODE）</span>
                        </div>
                        <div class="ps-radio-grid">
                            <label class="ps-radio-card is-active" id="ps-unknown-card-all">
                                <input type="radio" name="ps-unknown-mode" value="all" id="ps-unknown-all-radio" data-ps-change="unknown-mode" checked>
                                <span><span class="ps-radio-title">保守全搜（不漏弹幕）</span><span class="ps-radio-desc">模式 all（默认）：不根据类型剔除平台，所有启用平台均参与搜索，命中率优先。</span></span>
                            </label>
                            <label class="ps-radio-card" id="ps-unknown-card-two-stage">
                                <input type="radio" name="ps-unknown-mode" value="two-stage" id="ps-unknown-two-stage-radio" data-ps-change="unknown-mode">
                                <span><span class="ps-radio-title">先国产主源再补搜动漫源（两阶段）</span><span class="ps-radio-desc">模式 two-stage：先排除动漫专属平台搜一轮，未命中再补搜被排除的平台，兼顾速度。</span></span>
                            </label>
                        </div>
                    </div>

                    <!-- B4 提速与缓存参数 -->
                    <div class="ps-subcard">
                        <div class="ps-subcard-head">
                            <span class="ps-subcard-title">常用提速与缓存参数</span>
                        </div>
                        <div class="ps-number-grid">
                            <div class="ps-number-field">
                                <label class="ps-number-label" for="ps-cache-minutes">弹幕缓存时间 COMMENT_CACHE_MINUTES（分钟）</label>
                                <input type="number" class="ps-number-input" id="ps-cache-minutes" min="1" max="120" step="1" value="10">
                                <p class="hm-note" id="ps-cache-minutes-hint" style="margin:8px 0 0;">建议 10~30 分钟；若当前为 1~2 分钟缓存偏短，弹幕回源请求会显著增多。</p>
                            </div>
                            <div class="ps-number-field">
                                <label class="ps-number-label" for="ps-hg-concurrency">红果全集弹幕并发数 HONGGUO_COMMENT_CONCURRENCY</label>
                                <input type="number" class="ps-number-input" id="ps-hg-concurrency" min="1" max="16" step="1" value="6">
                                <p class="hm-note" style="margin:8px 0 0;">允许范围 1–16，默认 6；数值越大拉取全集弹幕越快，但过高可能触发源站限流。</p>
                            </div>
                        </div>
                    </div>

                    <div class="ps-save-bar">
                        <button type="button" class="btn btn-success ps-save-btn" id="ps-save-type-btn" data-ps-act="save-type">${renderIcon('save')} 保存类型与提速设置</button>
                        <span class="hm-note">配置已保存，若当前部署方式下未立即生效可重启容器。</span>
                        <div class="ps-save-progress" id="ps-type-save-progress" hidden></div>
                        <div class="hm-notice" id="ps-type-save-result" hidden style="width:100%;"></div>
                    </div>
                </div>
            </div>

            <!-- 日志查看 -->
            <div class="section" id="logs-section">
                <h2>日志查看</h2>
                <div class="log-controls">
                    <div>
                        <button class="btn btn-primary" onclick="refreshLogs()">${renderIcon('refresh-cw')} 刷新日志</button>
                        <button class="btn btn-danger" onclick="clearLogs()">${renderIcon('trash-2')} 清空日志</button>
                    </div>
                    <span class="lv-note" id="log-update-state" aria-live="polite">尚未获取日志</span>
                </div>
                <div class="lv-tabs" role="tablist" aria-label="日志视图">
                    <button type="button" class="filter-btn active" data-log-view="all" role="tab" aria-selected="true" aria-controls="log-container">全部日志</button>
                    <button type="button" class="filter-btn" data-log-view="match" role="tab" aria-selected="false" aria-controls="log-container">匹配追踪</button>
                </div>
                <div id="log-categories" class="log-filters-container" aria-label="日志分类"></div>
                <div class="lv-toolbar">
                    <input id="log-query" type="search" aria-label="搜索日志" placeholder="搜索作品、错误信息或请求编号…">
                    <select id="log-level" aria-label="日志级别"><option value="all">全部级别</option><option value="warn">警告及错误</option><option value="error">仅错误</option><option value="info">仅信息</option><option value="debug">仅调试</option></select>
                    <details class="lv-source-picker"><summary id="log-source-label">全部来源</summary><div id="log-sources"></div></details>
                    <select id="log-sort" aria-label="匹配排序" hidden><option value="new">最新匹配优先</option><option value="slow">耗时最长优先</option></select>
                    <button type="button" class="btn btn-small" id="log-reset">重置筛选</button>
                </div>
                <div class="lv-reading"><label><input id="log-auto" type="checkbox"> 自动更新（3秒）</label><label><input id="log-follow" type="checkbox" checked> 跟随最新</label><button type="button" class="btn btn-small" id="log-latest">跳到最新</button><button type="button" class="btn btn-small" id="log-export">导出筛选结果</button></div>
                <p id="log-context" class="lv-note" hidden>当前只看请求 #<span id="log-context-id"></span> · 点击“重置筛选”恢复全部记录</p>
                <p id="log-count" class="lv-note" aria-live="polite"></p>
                <div id="log-column-head" class="lv-column-head" aria-hidden="true"><span>时间</span><span>级别</span><span>分类</span><span>来源</span><span>内容 · 点击展开</span></div>
                <div class="log-container" id="log-container"></div>
            </div>

            <!-- 系统配置（配置编辑 + 配置预览合并入口） -->
            <div class="section" id="env-section">
                <div class="env-section-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
                    <div>
                        <h2 style="margin: 0;">系统配置</h2>
                        <p style="margin: 5px 0 0 0; color: var(--theme-muted); font-size: 0.9em;">NAS 配置文件支持热更新；修改 Compose 环境变量后需重建容器。平台选源与合并也可前往「平台策略」图形化配置。</p>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                        <button type="button" class="btn btn-secondary hm-btn-sm" onclick="switchSection('platform')">${renderIcon('layout-grid')} 平台策略</button>
                    </div>
                </div>

                <div class="lv-tabs hm-env-subtabs" role="tablist" aria-label="系统配置子标签">
                    <button type="button" class="filter-btn active" id="env-subtab-edit" role="tab" aria-selected="true" onclick="switchEnvSubTab('edit')">配置编辑</button>
                    <button type="button" class="filter-btn" id="env-subtab-preview" role="tab" aria-selected="false" onclick="switchEnvSubTab('preview')">配置预览</button>
                </div>

                <!-- 配置编辑面板 -->
                <div id="env-edit-pane">
                    <div class="env-toolbar-actions" style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px;">
                        <button class="btn btn-primary config-transfer-btn" onclick="exportSystemConfig()" title="下载当前环境变量配置文件">
                            ${renderIcon('upload')} 导出配置
                        </button>
                        <button class="btn btn-primary config-transfer-btn" onclick="triggerConfigImport()" title="上传 JSON 文件并导入环境变量配置">
                            ${renderIcon('download')} 导入配置
                        </button>
                        <input type="file" id="config-import-file" accept=".json,application/json" style="display: none;" onchange="importSystemConfigFile(this.files[0])">
                        <button class="btn btn-danger" onclick="showClearCacheModal()" title="清理系统缓存">
                            ${renderIcon('trash-2')} 清理缓存
                        </button>
                    </div>

                    <div class="preview-toolbar env-config-toolbar">
                        <nav class="preview-categories" id="env-categories" aria-label="系统配置分类"></nav>
                        <div class="preview-search">
                            <input type="text" id="env-search-input" placeholder="搜索键名、值或说明" aria-label="搜索系统配置" autocomplete="off" oninput="handleEnvSearch(event)">
                            <button type="button" class="preview-search-clear" id="env-search-clear" onclick="clearEnvSearch()" title="清除搜索" aria-label="清除搜索" hidden>&times;</button>
                        </div>
                    </div>
                    <div class="preview-status" id="env-search-status" aria-live="polite"></div>

                    <div class="theme-settings" id="theme-settings" hidden>
                    <div class="theme-settings-copy">
                        <h3>界面主题</h3>
                        <span class="theme-current-label" id="theme-current-label">UI_THEME · 经典默认</span>
                    </div>
                    <div class="theme-options" role="radiogroup" aria-label="界面主题选择">
                        <button type="button" role="radio" class="theme-option" data-theme-option="lavender" aria-checked="false" onclick="selectTheme('lavender')" title="经典默认">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#667eea"></i><i style="background:#5a6fd6"></i><i style="background:#eef0f8"></i></span><span class="theme-option-label">经典默认</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="shinyo" aria-checked="false" onclick="selectTheme('shinyo')" title="新叶绿">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#8cb48c"></i><i style="background:#7aa37a"></i><i style="background:#e8efe8"></i></span><span class="theme-option-label">新叶绿</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="sakura" aria-checked="false" onclick="selectTheme('sakura')" title="哔哩粉">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#f09199"></i><i style="background:#e08189"></i><i style="background:#ece6ef"></i></span><span class="theme-option-label">哔哩粉</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="tianyi" aria-checked="false" onclick="selectTheme('tianyi')" title="天依蓝">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#00a2ff"></i><i style="background:#0090e8"></i><i style="background:#e7edf5"></i></span><span class="theme-option-label">天依蓝</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="hatsune" aria-checked="false" onclick="selectTheme('hatsune')" title="初音青">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#39c5bb"></i><i style="background:#2eb3a9"></i><i style="background:#e6f2f0"></i></span><span class="theme-option-label">初音青</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="sakuragi" aria-checked="false" onclick="selectTheme('sakuragi')" title="樱木红">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#e9485e"></i><i style="background:#d63d52"></i><i style="background:#f0e7e9"></i></span><span class="theme-option-label">樱木红</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="violet" aria-checked="false" onclick="selectTheme('violet')" title="罗兰紫">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#a682e6"></i><i style="background:#9570d8"></i><i style="background:#ede8f5"></i></span><span class="theme-option-label">罗兰紫</span>
                        </button>
                        <button type="button" role="radio" class="theme-option" data-theme-option="amber" aria-checked="false" onclick="selectTheme('amber')" title="LCL橘">
                            <span class="theme-swatches" aria-hidden="true"><i style="background:#f78c50"></i><i style="background:#e67a40"></i><i style="background:#f0ebe6"></i></span><span class="theme-option-label">LCL橘</span>
                        </button>
                    </div>
                </div>

                    <div class="env-list" id="env-list"></div>
                </div>

                <!-- 配置预览面板（内嵌原 preview-section 结构与 ID，供 preview.js 正常挂载） -->
                <div id="env-preview-pane" hidden>
                    <div id="preview-section">
                        <h2 style="margin-top:0;">配置预览</h2>
                        <div id="proxy-config-container" class="error-config-banner" style="display: none;">
                            <h3 class="error-config-title ui-icon-label">${renderIcon('alert-triangle')} 获取配置失败</h3>
                            <p class="error-config-text">检测到无法获取配置。如果您使用了复杂的反向代理：例如将 <code>http://{ip}:9321/</code> 代理到了 <code>http://{ip}:9321/danmu_api/</code>，请在此处手动输入完整的反代后链接（不包含TOKEN的）</p>
                            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                <input type="text" id="custom-base-url" placeholder="例如: http://192.168.8.1:2333/danmu_api/ (留空保存即恢复默认)" style="flex: 1; min-width: 200px;">
                                <button class="btn btn-primary" onclick="saveBaseUrl()">保存并刷新</button>
                            </div>
                            <p style="color: var(--theme-muted); font-size: 12px; margin-top: 5px;">* 设置将保存在浏览器本地存储中，输入框留空并保存可恢复默认</p>
                        </div>
                        <p class="preview-description">当前生效的环境变量配置</p>
                        <div class="preview-toolbar">
                            <nav class="preview-categories" id="preview-categories" aria-label="配置分类"></nav>
                            <div class="preview-search">
                                <input type="text" id="preview-search-input" placeholder="搜索键名、值或说明" aria-label="搜索配置" autocomplete="off" oninput="handlePreviewSearch(event)">
                                <button type="button" class="preview-search-clear" id="preview-search-clear" onclick="clearPreviewSearch()" title="清除搜索" aria-label="清除搜索" hidden>&times;</button>
                            </div>
                        </div>
                        <div class="preview-status" id="preview-status" aria-live="polite"></div>
                        <div class="preview-area" id="preview-area" aria-live="polite">
                            <p class="text-gray">正在加载配置...</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 清理缓存确认模态框（置于 container 外，任意页面均可弹出） -->
    <!-- 清理缓存确认模态框 -->
                <div class="modal" id="clear-cache-modal">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h3>选择要清理的缓存</h3>
                            <button class="close-btn" onclick="hideClearCacheModal()">&times;</button>
                        </div>
                        <div class="modal-body">
                            <p class="cache-clear-hint">请勾选需要清理的缓存项：</p>
                            <div class="cache-clear-toolbar">
                                <span class="cache-clear-count" id="cache-clear-count"></span>
                                <div class="cache-clear-actions">
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="selectAllCacheItems(true)">全选</button>
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="selectAllCacheItems(false)">全不选</button>
                                </div>
                            </div>
                            <div class="cache-clear-options">
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="searchCache" checked onchange="updateCacheClearCount()"> 搜索结果缓存</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="commentCache" checked onchange="updateCacheClearCount()"> 弹幕内容缓存</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="requestHistory" checked onchange="updateCacheClearCount()"> 限流状态</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="animes" checked onchange="updateCacheClearCount()"> 动漫搜索缓存 (animes)</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="bangumiData" checked onchange="updateCacheClearCount()"> 动画元数据缓存 (bangumiData)</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="episodeIds" checked onchange="updateCacheClearCount()"> 剧集ID缓存 (episodeIds)</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="episodeNum" checked onchange="updateCacheClearCount()"> 剧集编号缓存 (episodeNum)</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="lastSelectMap" checked onchange="updateCacheClearCount()"> 最后选择映射缓存 (lastSelectMap)</label>
                                <label class="cache-clear-item"><input type="checkbox" class="app-checkbox" name="cacheItem" value="personSources" checked onchange="updateCacheClearCount()"> 人物名单缓存 (personSources)</label>
                            </div>
                            <p class="cache-clear-note">清理后可能需要重新登录</p>
                        </div>
                        <div class="modal-footer">
                            <button class="btn btn-success" onclick="confirmClearCache()">确认清理</button>
                            <button class="btn btn-danger" onclick="hideClearCacheModal()">取消</button>
                        </div>
                    </div>
                </div>

    <!-- 加载遮罩层 -->
    <div class="loading-overlay" id="loading-overlay">
        <div class="loading-content">
            <div class="loading-spinner"></div>
            <div class="loading-text" id="loading-text">正在处理...</div>
            <div class="loading-detail" id="loading-detail">请稍候</div>
        </div>
    </div>

    <!-- 编辑模态框 -->
    <div class="modal" id="env-modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="modal-title">编辑配置项</h3>
                <button class="close-btn" onclick="closeModal()">&times;</button>
            </div>
            <form id="env-form">
                <div class="form-group">
                    <label>变量类别</label>
                    <div class="readonly-field" id="env-category-display"></div>
                </div>
                <div class="form-group">
                    <label>变量名</label>
                    <div class="readonly-field" id="env-key-display"></div>
                </div>
                <div class="form-group">
                    <label>值类型</label>
                    <div class="readonly-field" id="value-type-display"></div>
                </div>
                <div class="form-group" id="value-input-container">
                    <!-- 动态渲染的值输入控件 -->
                </div>
                <div class="form-group">
                    <label>描述</label>
                    <div class="readonly-field" id="env-description-display"></div>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button type="submit" class="btn btn-success" style="flex: 1;">保存</button>
                    <button type="button" class="btn btn-danger" onclick="closeModal()" style="flex: 1;">取消</button>
                </div>
            </form>
        </div>
    </div>

    <!-- 项目声明 -->
    <footer class="footer">
        <p class="footer-text">
            基于上游 danmu_api 的个人自用弹幕 API，保留自用映射、过滤与日志功能，兼容弹弹play接口；仅维护 NAS Docker Compose 部署，镜像由本仓库 GitHub Actions 发布到 GHCR。
        </p>
        <p class="footer-text">本项目仅为个人学习爱好开发，代码开源。如有任何侵权行为，请联系本人删除。</p>
        <p class="footer-text">本项目完全免费，不收取任何费用，请勿上当受骗。</p>
    </footer>


    <script>
        ${iconJsContent}
        ${mainJsContent}
        ${previewJsContent}
        ${logviewJsContent}
        ${systemSettingsJsContent}
        ${platformJsContent}
        ${dashboardJsContent}
    </script>
</body>
</html>
`;
