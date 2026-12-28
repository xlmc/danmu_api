/* language=css */
/* 首页管理改版：运行概览真实统计、平台策略编辑器、页头主题控制 */
export const platformCssContent = `
/* ---------- 页头品牌、状态、端点与主题控制 ---------- */
.hm-header {
    display: block !important;
    padding: 20px 28px 0 !important;
}

.hm-header > * {
    position: relative;
    z-index: 2;
}

.hm-header-main {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    flex-wrap: wrap;
}

.hm-brand-text h1 {
    margin: 0;
    line-height: 1.15;
}

.hm-brand-sub {
    margin-top: 4px;
    font-size: 12px;
    color: var(--theme-muted);
    letter-spacing: 0.4px;
}

.hm-header-meta {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: wrap;
}

.hm-online-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 32px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    color: var(--theme-text);
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
}

.dash-status-dot.warn {
    background: #f59e0b;
    box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.16);
}

.dash-status-dot.idle {
    background: var(--theme-muted);
    box-shadow: none;
}

.hm-endpoint-wrap {
    display: inline-flex;
    align-items: center;
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-btn);
    overflow: hidden;
    max-width: 100%;
}

.hm-endpoint-wrap .api-endpoint-badge {
    margin: 0 !important;
    border: none !important;
    background: transparent !important;
    border-radius: 0 !important;
    min-height: 36px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px !important;
    min-width: 0;
    overflow: hidden;
}

.hm-endpoint-label {
    font-size: 11px;
    color: var(--theme-muted);
    font-weight: 600;
    white-space: nowrap;
}

#api-endpoint {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 320px;
}

.hm-endpoint-copy-btn {
    border: none;
    border-left: 1px solid var(--theme-border);
    background: var(--theme-accent-soft);
    color: var(--theme-text);
    min-height: 36px;
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    transition: background 0.2s, color 0.2s;
}

.hm-endpoint-copy-btn:hover {
    background: var(--theme-accent);
    color: #ffffff;
}

.hm-endpoint-copy-btn .ui-icon {
    width: 14px;
    height: 14px;
}

.hm-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 20px;
    margin-top: 16px;
    padding-top: 14px;
    padding-bottom: 14px;
}

.hm-theme-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 10px;
}

.hm-theme-bar-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--theme-text);
    margin-right: 2px;
}

.hm-theme-bar-label .ui-icon {
    width: 16px;
    height: 16px;
    color: var(--theme-accent);
}

.hm-theme-select {
    height: 36px;
    padding: 0 28px 0 12px;
    border-radius: var(--app-radius-btn);
    border: 1px solid var(--theme-border);
    background: var(--theme-input-bg);
    color: var(--theme-text);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
}

.hm-theme-swatch {
    width: 22px;
    height: 22px;
    min-width: 22px;
    border-radius: 50%;
    border: 2px solid var(--theme-border);
    cursor: pointer;
    padding: 0;
    transition: transform 0.18s ease, box-shadow 0.18s ease;
    position: relative;
}

.hm-theme-swatch:hover {
    transform: scale(1.12);
}

.hm-theme-swatch.active {
    box-shadow: 0 0 0 2px var(--theme-panel-bg), 0 0 0 4px var(--theme-accent);
    border-color: transparent;
}

.hm-scheme-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border-radius: var(--app-radius-btn);
    border: 1px solid var(--theme-border);
    background: var(--theme-panel-bg);
    color: var(--theme-text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    margin-left: 6px;
    transition: border-color 0.2s, background 0.2s;
}

.hm-scheme-btn:hover {
    border-color: var(--theme-accent);
    background: var(--theme-accent-soft);
}

.hm-scheme-btn .ui-icon {
    width: 16px;
    height: 16px;
    color: var(--theme-accent);
}

.hm-header .nav-buttons {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.hm-header .nav-btn {
    min-height: 40px;
    padding: 9px 22px;
    font-size: 14px;
}

/* ---------- 通用面板与提示 ---------- */
.hm-panel {
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-card);
    padding: 22px;
    box-shadow: var(--app-shadow-sm);
    margin-bottom: 20px;
}

.hm-panel-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 10px 16px;
    margin-bottom: 16px;
}

.hm-panel-head h2,
.hm-panel-head h3 {
    margin: 0;
    font-size: 17px;
    color: var(--theme-text);
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.hm-panel-sub {
    margin: 5px 0 0;
    font-size: 12px;
    color: var(--theme-muted);
    line-height: 1.6;
}

.hm-note {
    font-size: 12px;
    color: var(--theme-muted);
    line-height: 1.6;
}

.hm-code-chip {
    display: inline-block;
    padding: 3px 9px;
    border-radius: 8px;
    background: var(--theme-code-bg);
    color: var(--theme-code-text);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    word-break: break-all;
}

.hm-notice {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 11px 15px;
    border-radius: var(--app-radius-card-sm);
    font-size: 13px;
    line-height: 1.55;
    margin-bottom: 16px;
    border: 1px solid var(--theme-border);
    background: var(--theme-panel-bg);
    color: var(--theme-text);
}

.hm-notice-info {
    border-color: rgba(var(--app-primary-rgb), 0.28);
    background: var(--theme-accent-soft);
}

.hm-notice-error {
    border-color: rgba(239, 68, 68, 0.4);
    background: rgba(239, 68, 68, 0.09);
    color: var(--theme-text);
}

.hm-notice-ok {
    border-color: rgba(16, 185, 129, 0.4);
    background: rgba(16, 185, 129, 0.09);
}

.hm-btn-sm {
    min-height: 36px;
    padding: 7px 13px !important;
    font-size: 12px !important;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.hm-btn-sm .ui-icon {
    width: 14px;
    height: 14px;
}

.hm-env-subtabs {
    display: flex;
    gap: 8px;
    margin: 14px 0 18px;
    flex-wrap: wrap;
}

.hm-env-subtabs .filter-btn {
    min-height: 38px;
    padding: 8px 20px;
}

/* ---------- 运行概览真实数据卡片 ---------- */
.hm-stats-status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 16px;
    padding: 12px 16px;
    border-radius: var(--app-radius-card-sm);
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    margin-bottom: 16px;
}

.hm-stats-status-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 13px;
    font-weight: 600;
}

.hm-stats-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.hm-meta-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(155px, 1fr));
    gap: 12px;
    margin-bottom: 18px;
}

.hm-meta-item {
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-card-sm);
    padding: 12px 14px;
    min-width: 0;
}

.hm-meta-label {
    font-size: 12px;
    color: var(--theme-muted);
    margin-bottom: 6px;
}

.hm-meta-value {
    font-size: 15px;
    font-weight: 700;
    color: var(--theme-text);
    word-break: break-word;
}

.hm-dash-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 20px;
}

.hm-dash-grid .dash-card {
    margin: 0 !important;
    min-width: 0;
    position: relative;
    overflow: hidden;
    height: auto !important;
}

.hm-big-unit {
    font-size: 15px;
    font-weight: 600;
    color: var(--theme-muted);
    margin-left: 4px;
}

.hm-dash-card.clickable {
    cursor: pointer;
}

.hm-dash-card.clickable:hover {
    border-color: var(--theme-accent);
}

.hm-skeleton {
    display: inline-block;
    position: relative;
    overflow: hidden;
    background: var(--theme-accent-soft);
    border-radius: 6px;
    color: var(--theme-muted);
    opacity: 0.75;
}

.hm-skeleton-block {
    display: block;
    height: 32px;
    width: 68%;
    margin-bottom: 10px;
}

.hm-skeleton-block.short {
    height: 13px;
    width: 82%;
}

/* 分时趋势 SVG 图 */
.hm-chart-box {
    width: 100%;
    overflow-x: auto;
    padding-top: 4px;
}

.hm-hourly-svg {
    width: 100%;
    min-width: 680px;
    height: auto;
    display: block;
}

.hm-hourly-svg .hm-bar {
    fill: var(--theme-accent);
    transition: opacity 0.15s ease, filter 0.15s ease;
    cursor: pointer;
}

.hm-hourly-svg .hm-bar:hover {
    filter: brightness(1.12);
}

.hm-hourly-svg .hm-axis-text {
    fill: var(--theme-muted);
    font-size: 11px;
}

.hm-hourly-svg .hm-grid-line {
    stroke: var(--theme-border);
    stroke-dasharray: 4 4;
    stroke-width: 1;
}

/* 平台源状态卡片 */
.hm-sources-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
}

.hm-source-card {
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-card-sm);
    padding: 14px 15px;
    min-width: 0;
    transition: border-color 0.2s;
}

.hm-source-card:hover {
    border-color: var(--theme-accent);
}

.hm-source-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.hm-source-name {
    font-weight: 700;
    font-size: 14px;
    color: var(--theme-text);
    display: flex;
    align-items: baseline;
    gap: 6px;
    flex-wrap: wrap;
}

.hm-source-key {
    font-size: 11px;
    font-weight: 400;
    color: var(--theme-muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.hm-src-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
}

.hm-badge-ok {
    background: rgba(16, 185, 129, 0.14);
    color: #0d9463;
}

.hm-badge-warn {
    background: rgba(245, 158, 11, 0.16);
    color: #b45309;
}

.hm-badge-err {
    background: rgba(239, 68, 68, 0.14);
    color: #dc2626;
}

.hm-badge-muted {
    background: var(--theme-accent-soft);
    color: var(--theme-muted);
}

body[data-color-scheme="dark"] .hm-badge-ok { color: #34d399; }
body[data-color-scheme="dark"] .hm-badge-warn { color: #fbbf24; }
body[data-color-scheme="dark"] .hm-badge-err { color: #f87171; }

.hm-source-metrics {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    font-size: 12px;
    color: var(--theme-muted);
}

.hm-source-metrics strong {
    color: var(--theme-text);
    font-weight: 600;
}

.hm-source-err {
    margin-top: 8px;
    font-size: 11px;
    color: #dc2626;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

body[data-color-scheme="dark"] .hm-source-err { color: #f87171; }

.hm-bottom-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: 20px;
    margin-top: 20px;
}

.hm-bottom-grid .hm-panel {
    margin-bottom: 0;
}

.hm-cookie-body {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 6px 0 16px;
    flex-wrap: wrap;
}

.hm-cookie-avatar {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--theme-accent-soft);
    color: var(--theme-accent);
    font-weight: 800;
    font-size: 19px;
    flex-shrink: 0;
}

.hm-cookie-uname {
    font-size: 16px;
    font-weight: 700;
    color: var(--theme-text);
}

.hm-quick-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.hm-quick-btn {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    text-align: left;
    padding: 14px;
    border-radius: var(--app-radius-card-sm);
    border: 1px solid var(--theme-border);
    background: var(--theme-panel-bg);
    color: var(--theme-text);
    cursor: pointer;
    min-height: 68px;
    transition: border-color 0.2s, transform 0.15s, background 0.2s;
    font-family: inherit;
}

.hm-quick-btn:hover:not(:disabled) {
    border-color: var(--theme-accent);
    background: var(--theme-accent-soft);
}

.hm-quick-btn:active:not(:disabled) {
    transform: scale(0.99);
}

.hm-quick-btn:disabled {
    opacity: 0.6;
    cursor: wait;
}

.hm-quick-btn .ui-icon {
    width: 20px;
    height: 20px;
    color: var(--theme-accent);
    flex-shrink: 0;
    margin-top: 2px;
}

.hm-quick-title {
    display: block;
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 3px;
}

.hm-quick-desc {
    display: block;
    font-size: 12px;
    color: var(--theme-muted);
    line-height: 1.45;
}

/* ---------- 平台策略编辑器 ---------- */
.ps-intro-card {
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-left: 4px solid var(--theme-accent);
    border-radius: var(--app-radius-card);
    padding: 18px 22px;
    margin-bottom: 20px;
}

.ps-intro-title {
    font-size: 16px;
    font-weight: 700;
    color: var(--theme-text);
    margin-bottom: 8px;
}

.ps-intro-text {
    font-size: 13px;
    color: var(--theme-text);
    line-height: 1.75;
    margin: 0;
}

.ps-intro-sub {
    margin-top: 8px;
    font-size: 12px;
    color: var(--theme-muted);
    line-height: 1.6;
}

.ps-segmented {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: var(--app-radius-btn);
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
}

.ps-seg-btn {
    border: none;
    background: transparent;
    color: var(--theme-text);
    font-size: 13px;
    font-weight: 600;
    min-height: 36px;
    padding: 7px 14px;
    border-radius: calc(var(--app-radius-btn) - 4px);
    cursor: pointer;
    transition: background 0.2s, color 0.2s;
}

.ps-seg-btn.active {
    background: linear-gradient(135deg, var(--theme-accent), var(--theme-accent-hover));
    color: #ffffff;
    box-shadow: 0 2px 6px rgba(var(--app-primary-rgb), 0.22);
}

.ps-preview-box {
    background: var(--theme-panel-bg);
    border: 1px dashed var(--theme-border);
    border-radius: var(--app-radius-card-sm);
    padding: 13px 15px;
    margin: 14px 0 18px;
}

.ps-preview-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 7px;
    font-size: 12px;
    line-height: 1.6;
}

.ps-preview-label {
    color: var(--theme-muted);
    flex-shrink: 0;
    min-width: 132px;
}

.ps-preview-chain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
}

.ps-chain-step {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    color: var(--theme-text);
}

.ps-chain-step.is-concurrent {
    border-color: rgba(var(--app-primary-rgb), 0.4);
    background: var(--theme-accent-soft);
}

.ps-chain-arrow {
    color: var(--theme-muted);
    font-size: 12px;
}

.ps-groups-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.ps-group-card {
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-card-sm);
    padding: 14px 16px;
    transition: border-color 0.2s, box-shadow 0.2s;
}

.ps-group-card.is-dragover {
    border-color: var(--theme-accent);
    box-shadow: 0 0 0 3px rgba(var(--app-primary-rgb), 0.15);
}

.ps-group-card.is-compact {
    padding: 11px 13px;
}

.ps-group-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-bottom: 12px;
}

.ps-group-title {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 13px;
    font-weight: 700;
    color: var(--theme-text);
}

.ps-group-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    height: 26px;
    padding: 0 7px;
    border-radius: 8px;
    background: var(--theme-accent-soft);
    color: var(--theme-accent);
    font-weight: 800;
    font-size: 12px;
}

.ps-group-tools {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.ps-icon-btn {
    width: 36px;
    height: 36px;
    min-width: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    border: 1px solid var(--theme-border);
    background: var(--theme-content-bg);
    color: var(--theme-text);
    cursor: pointer;
    padding: 0;
    transition: background 0.18s, border-color 0.18s;
}

.ps-icon-btn:hover:not(:disabled) {
    border-color: var(--theme-accent);
    background: var(--theme-accent-soft);
}

.ps-icon-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
}

.ps-icon-btn .ui-icon {
    width: 16px;
    height: 16px;
}

.ps-icon-btn.danger:hover:not(:disabled) {
    border-color: rgba(239, 68, 68, 0.5);
    background: rgba(239, 68, 68, 0.1);
    color: #ef4444;
}

.ps-merge-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--theme-text);
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-radius: 10px;
    height: 36px;
    padding: 0 10px;
    cursor: pointer;
    user-select: none;
}

.ps-merge-label input[type="checkbox"] {
    width: 15px;
    height: 15px;
    margin: 0;
    accent-color: var(--theme-accent);
    cursor: pointer;
}

.ps-group-members {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 44px;
}

.ps-group-empty-tip {
    font-size: 12px;
    color: var(--theme-muted);
    font-style: italic;
}

.ps-pill {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-radius: 12px;
    padding: 4px 6px 4px 11px;
    flex-wrap: nowrap;
    cursor: grab;
}

.ps-pill:active {
    cursor: grabbing;
}

.ps-pill.dragging {
    opacity: 0.45;
}

.ps-pill-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--theme-text);
    margin-right: 5px;
    white-space: nowrap;
}

.ps-pill-key {
    font-size: 10px;
    color: var(--theme-muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    margin-right: 6px;
}

.ps-primary-badge {
    display: inline-block;
    font-size: 10px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: linear-gradient(135deg, var(--theme-accent), var(--theme-accent-hover));
    color: #ffffff;
    margin-right: 6px;
    vertical-align: middle;
}

.ps-pill-btn {
    width: 30px;
    height: 34px;
    border: none;
    background: transparent;
    color: var(--theme-muted);
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
}

.ps-pill-btn:hover:not(:disabled) {
    background: var(--theme-accent-soft);
    color: var(--theme-text);
}

.ps-pill-btn:disabled {
    opacity: 0.28;
    cursor: not-allowed;
}

.ps-pill-btn .ui-icon {
    width: 14px;
    height: 14px;
}

.ps-pill-select {
    height: 34px;
    max-width: 112px;
    border: 1px solid var(--theme-border);
    border-radius: 8px;
    background: var(--theme-input-bg);
    color: var(--theme-text);
    font-size: 12px;
    padding: 0 4px;
    margin-left: 4px;
    cursor: pointer;
}

.ps-group-add-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
}

.ps-mini-select {
    height: 36px;
    padding: 0 28px 0 10px;
    border-radius: 10px;
    border: 1px solid var(--theme-border);
    background: var(--theme-input-bg);
    color: var(--theme-text);
    font-size: 12px;
    cursor: pointer;
}

.ps-btn-compact {
    min-height: 36px;
    padding: 6px 12px;
    font-size: 12px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
}

.ps-btn-compact .ui-icon {
    width: 14px;
    height: 14px;
}

.ps-pool-box {
    margin-top: 16px;
    padding: 14px 16px;
    background: var(--theme-panel-bg);
    border: 1px dashed var(--theme-border);
    border-radius: var(--app-radius-card-sm);
}

.ps-pool-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-bottom: 10px;
}

.ps-pool-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--theme-text);
}

.ps-pool-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 12px;
    color: var(--theme-muted);
}

.ps-pool-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.ps-pool-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px 6px 12px;
    border-radius: 10px;
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    font-size: 12px;
    color: var(--theme-text);
}

.ps-add-chip-btn {
    min-height: 30px;
    padding: 3px 9px;
    font-size: 12px;
    font-weight: 600;
    border-radius: 8px;
    border: 1px solid var(--theme-border);
    background: var(--theme-accent-soft);
    color: var(--theme-text);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 3px;
}

.ps-add-chip-btn:hover {
    background: var(--theme-accent);
    color: #ffffff;
}

.ps-add-chip-btn .ui-icon {
    width: 12px;
    height: 12px;
}

.ps-save-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 16px;
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid var(--theme-border);
}

.ps-save-btn {
    min-height: 44px !important;
    padding: 10px 28px !important;
    font-size: 14px !important;
    font-weight: 700 !important;
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.ps-save-btn .ui-icon {
    width: 17px;
    height: 17px;
}

.ps-save-progress {
    width: 100%;
    margin-top: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.ps-save-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 10px;
    font-size: 12px;
    background: var(--theme-panel-bg);
    border: 1px solid var(--theme-border);
    line-height: 1.5;
    flex-wrap: wrap;
}

.ps-save-item.is-ok { border-color: rgba(16, 185, 129, 0.45); }
.ps-save-item.is-fail { border-color: rgba(239, 68, 68, 0.5); }
.ps-save-item.is-running { border-color: var(--theme-accent); }

.ps-save-status {
    font-weight: 700;
    white-space: nowrap;
}

.ps-save-item.is-ok .ps-save-status { color: #0d9463; }
.ps-save-item.is-fail .ps-save-status { color: #dc2626; }

.ps-dirty-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 999px;
    background: rgba(245, 158, 11, 0.16);
    color: #b45309;
}

body[data-color-scheme="dark"] .ps-dirty-badge { color: #fbbf24; }

.ps-subcard {
    border: 1px solid var(--theme-border);
    background: var(--theme-panel-bg);
    border-radius: var(--app-radius-card-sm);
    padding: 18px;
    margin-bottom: 16px;
}

.ps-subcard:last-of-type {
    margin-bottom: 0;
}

.ps-subcard-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 12px;
    margin-bottom: 10px;
}

.ps-subcard-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--theme-text);
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.ps-follow-tag {
    font-size: 11px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--theme-accent-soft);
    color: var(--theme-accent);
}

.ps-preset-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
}

.ps-filter-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 10px 0 4px;
}

.ps-filter-chip {
    min-height: 38px;
    padding: 7px 13px;
    border-radius: 10px;
    border: 1px solid rgba(16, 185, 129, 0.35);
    background: rgba(16, 185, 129, 0.11);
    color: var(--theme-text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: all 0.16s ease;
}

.ps-filter-chip .ui-icon {
    width: 14px;
    height: 14px;
}

.ps-filter-chip.is-excluded {
    background: var(--theme-panel-bg);
    border-color: var(--theme-border);
    color: var(--theme-muted);
}

.ps-filter-chip.is-excluded .ps-chip-label {
    text-decoration: line-through;
    opacity: 0.82;
}

.ps-radio-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 10px;
}

.ps-radio-card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px;
    border-radius: var(--app-radius-card-sm);
    border: 1px solid var(--theme-border);
    background: var(--theme-content-bg);
    cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
}

.ps-radio-card.is-active {
    border-color: var(--theme-accent);
    background: var(--theme-accent-soft);
}

.ps-radio-card input[type="radio"] {
    margin: 3px 0 0;
    width: 16px;
    height: 16px;
    accent-color: var(--theme-accent);
    flex-shrink: 0;
}

.ps-radio-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--theme-text);
    margin-bottom: 4px;
}

.ps-radio-desc {
    font-size: 12px;
    color: var(--theme-muted);
    line-height: 1.55;
}

.ps-number-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-top: 10px;
}

.ps-number-field {
    background: var(--theme-content-bg);
    border: 1px solid var(--theme-border);
    border-radius: var(--app-radius-card-sm);
    padding: 14px;
}

.ps-number-label {
    display: block;
    font-size: 13px;
    font-weight: 700;
    color: var(--theme-text);
    margin-bottom: 8px;
}

.ps-number-input {
    width: 100%;
    max-width: 200px;
    height: 40px;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid var(--theme-border);
    background: var(--theme-input-bg);
    color: var(--theme-text);
    font-size: 15px;
    font-weight: 600;
    box-sizing: border-box;
}

.ps-number-input:focus {
    outline: none;
    border-color: var(--theme-accent);
}

/* ---------- 全局轻提示 Toast ---------- */
#hm-toast-container {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 3000;
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: min(380px, calc(100vw - 32px));
    pointer-events: none;
}

.hm-toast {
    pointer-events: auto;
    padding: 12px 16px;
    border-radius: 12px;
    background: var(--theme-panel-strong, var(--theme-content-bg));
    color: var(--theme-text);
    border: 1px solid var(--theme-border);
    border-left: 4px solid var(--theme-accent);
    box-shadow: var(--app-shadow-lg, 0 10px 30px rgba(0,0,0,0.18));
    font-size: 13px;
    line-height: 1.55;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    animation: hmToastIn 0.2s ease-out;
    word-break: break-word;
}

.hm-toast.success { border-left-color: #10b981; }
.hm-toast.error { border-left-color: #ef4444; }
.hm-toast.warn { border-left-color: #f59e0b; }

@keyframes hmToastIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

/* ---------- 响应式 ---------- */
@media (max-width: 1180px) {
    .hm-meta-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .hm-dash-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hm-sources-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .hm-bottom-grid { grid-template-columns: 1fr; }
}

@media (max-width: 820px) {
    .hm-header { padding: 16px 16px 0 !important; }
    .hm-header-main { flex-direction: column; align-items: stretch; }
    .hm-header-meta { justify-content: flex-start; }
    .hm-toolbar { flex-direction: column; align-items: stretch; }
    .hm-header .nav-buttons {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        width: 100%;
        gap: 6px;
    }
    .hm-header .nav-btn {
        padding: 8px 6px;
        font-size: 13px;
        text-align: center;
        min-height: 40px;
    }
    .hm-sources-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hm-panel { padding: 16px; }
    .ps-subcard { padding: 14px; }
    .ps-preview-label { min-width: 0; width: 100%; }
}

@media (max-width: 560px) {
    .hm-meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .hm-dash-grid { grid-template-columns: 1fr; gap: 12px; }
    .hm-sources-grid { grid-template-columns: 1fr; }
    .hm-quick-grid { grid-template-columns: 1fr; }
    .ps-radio-grid { grid-template-columns: 1fr; }
    .ps-number-grid { grid-template-columns: 1fr; }
    .ps-pill { flex-wrap: wrap; padding: 6px 8px; }
    .ps-pill-btn { width: 34px; height: 36px; }
    .ps-theme-swatch-hide-sm { display: none; }
    #api-endpoint { max-width: 180px; }
    #hm-toast-container { right: 16px; left: 16px; bottom: 16px; max-width: none; }
}

#ps-permission-banner[hidden] { display: none !important; }
#platform-section .hm-btn-sm { white-space: nowrap; }
`;

