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

/* ==================== 平台策略改版：彩色卡片层次、简化流程与首页配色 ==================== */
#platform-section .ps-simple-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
#platform-section .ps-simple-title { display: flex; align-items: center; gap: 10px; font-size: 21px; font-weight: 800; color: var(--theme-text); margin: 0; }
#platform-section .ps-simple-sub { color: var(--theme-muted); font-size: 13px; margin: 6px 0 0; }
#platform-section .ps-theme-card { border-radius: 20px; padding: 24px 26px; margin-bottom: 20px; border: 1px solid transparent; background: var(--theme-container-bg); box-shadow: var(--app-shadow-sm); position: relative; overflow: hidden; }
#platform-section .ps-theme-card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 6px; }
#platform-section .ps-card-blue { border-color: rgba(59,130,246,0.24); background: linear-gradient(180deg, rgba(59,130,246,0.065) 0%, var(--theme-container-bg) 140px); }
#platform-section .ps-card-blue::before { background: #3b82f6; }
#platform-section .ps-card-pink { border-color: rgba(236,72,153,0.24); background: linear-gradient(180deg, rgba(236,72,153,0.065) 0%, var(--theme-container-bg) 140px); }
#platform-section .ps-card-pink::before { background: #ec4899; }
#platform-section .ps-card-green { border-color: rgba(16,185,129,0.26); background: linear-gradient(180deg, rgba(16,185,129,0.065) 0%, var(--theme-container-bg) 140px); }
#platform-section .ps-card-green::before { background: #10b981; }
#platform-section .ps-step-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
#platform-section .ps-step-title-wrap { display: flex; align-items: center; gap: 12px; }
#platform-section .ps-step-num { width: 34px; height: 34px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 800; color: #fff; flex-shrink: 0; }
#platform-section .ps-step-blue .ps-step-num, #platform-section .ps-badge-blue { background: #3b82f6; }
#platform-section .ps-step-pink .ps-step-num, #platform-section .ps-badge-pink { background: #ec4899; }
#platform-section .ps-step-green .ps-step-num, #platform-section .ps-badge-green { background: #10b981; }
#platform-section .ps-step-title { font-size: 18px; font-weight: 800; margin: 0; color: var(--theme-text); }
#platform-section .ps-step-desc { margin: 4px 0 0; font-size: 13px; color: var(--theme-muted); line-height: 1.55; }
#platform-section .ps-flow-box { border-radius: 14px; padding: 14px 16px; margin-bottom: 16px; background: rgba(59,130,246,0.07); border: 1px dashed rgba(59,130,246,0.32); }
#platform-section .ps-flow-label { font-size: 12px; font-weight: 700; color: #2563eb; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
body[data-color-scheme='dark'] #platform-section .ps-flow-label { color: #93c5fd; }
#platform-section .ps-chain { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
#platform-section .ps-chain-step { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 11px; font-size: 13px; font-weight: 700; border: 1px solid transparent; }
#platform-section .ps-chain-step.is-concurrent { background: rgba(59,130,246,0.13); color: #1d4ed8; border-color: rgba(59,130,246,0.28); }
#platform-section .ps-chain-step.is-single { background: rgba(100,116,139,0.11); color: var(--theme-text); border-color: rgba(100,116,139,0.22); }
#platform-section .ps-chain-idx { width: 20px; height: 20px; border-radius: 50%; background: rgba(255,255,255,0.85); color: #1e293b; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; }
#platform-section .ps-chain-arrow { color: var(--theme-muted); font-weight: 800; font-size: 14px; }
body[data-color-scheme='dark'] #platform-section .ps-chain-step.is-concurrent { background: rgba(59,130,246,0.24); color: #bfdbfe; }
body[data-color-scheme='dark'] #platform-section .ps-chain-idx { background: rgba(15,23,42,0.6); color: #e2e8f0; }
#platform-section .ps-mode-hint-line { font-size: 12.5px; color: var(--theme-muted); margin-top: 10px; }
#platform-section .ps-mode-hint-line.is-warn { color: #d97706; font-weight: 600; }
body[data-color-scheme='dark'] #platform-section .ps-mode-hint-line.is-warn { color: #fbbf24; }
#platform-section .ps-group-card { border-radius: 15px; padding: 14px 16px; margin-bottom: 12px; border: 1px solid var(--theme-border); background: var(--theme-content-bg); transition: box-shadow .2s ease, border-color .2s ease; }
#platform-section .ps-group-card.is-merged { border-left: 5px solid #10b981; background: linear-gradient(90deg, rgba(16,185,129,0.06), transparent 45%), var(--theme-content-bg); }
#platform-section .ps-group-card.is-independent { border-left: 5px solid #64748b; }
#platform-section .ps-group-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
#platform-section .ps-group-title { display: flex; align-items: center; gap: 10px; }
#platform-section .ps-group-num-badge { background: var(--theme-panel-strong); color: var(--theme-text); border-radius: 8px; padding: 2px 9px; font-weight: 800; font-size: 13px; }
#platform-section .ps-group-desc-text { font-size: 13.5px; font-weight: 700; color: var(--theme-text); }
#platform-section .ps-group-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
#platform-section .ps-tool-btn { background: var(--theme-panel-strong); color: var(--theme-text); border: 1px solid transparent; border-radius: 9px; padding: 5px 10px; font-size: 12px; font-weight: 600; cursor: pointer; transition: background .15s; }
#platform-section .ps-tool-btn:hover:not(:disabled) { background: rgba(var(--app-primary-rgb),0.16); }
#platform-section .ps-tool-btn:disabled { opacity: .38; cursor: not-allowed; }
#platform-section .ps-tool-btn.ps-tool-danger { color: #dc2626; background: rgba(239,68,68,0.09); }
body[data-color-scheme='dark'] #platform-section .ps-tool-btn.ps-tool-danger { color: #fca5a5; }
#platform-section .ps-merge-switch { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; cursor: pointer; background: rgba(100,116,139,0.12); color: var(--theme-muted); user-select: none; }
#platform-section .ps-merge-switch.is-checked { background: rgba(16,185,129,0.16); color: #047857; }
body[data-color-scheme='dark'] #platform-section .ps-merge-switch.is-checked { color: #6ee7b7; }
#platform-section .ps-merge-switch input { margin: 0; accent-color: #10b981; }
#platform-section .ps-group-members { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; min-height: 36px; }
#platform-section .ps-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 9px 6px 12px; border-radius: 12px; background: rgba(59,130,246,0.10); border: 1.5px solid rgba(59,130,246,0.25); color: var(--theme-text); }
#platform-section .ps-pill.is-primary { border-color: rgba(16,185,129,0.55); background: rgba(16,185,129,0.12); }
#platform-section .ps-primary-badge { background: #10b981; color: #fff; font-size: 10px; font-weight: 800; border-radius: 6px; padding: 1px 6px; }
#platform-section .ps-pill-name { font-weight: 700; font-size: 13.5px; }
#platform-section .ps-pill-key { font-size: 11px; color: var(--theme-muted); }
#platform-section .ps-pill-btns { display: inline-flex; gap: 2px; margin-left: 2px; }
#platform-section .ps-pill-btn { width: 24px; height: 24px; border: none; border-radius: 7px; background: rgba(255,255,255,0.75); color: var(--theme-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
#platform-section .ps-pill-btn svg { width: 14px; height: 14px; }
#platform-section .ps-pill-btn:disabled { opacity: .35; cursor: default; }
#platform-section .ps-pill-btn.ps-pill-remove:hover { background: rgba(239,68,68,0.16); color: #dc2626; }
body[data-color-scheme='dark'] #platform-section .ps-pill-btn { background: rgba(15,23,42,0.45); color: #e2e8f0; }
#platform-section .ps-pill-select, #platform-section .ps-mini-select { font-size: 12px; border-radius: 9px; border: 1px solid var(--theme-border); background: var(--theme-input-bg); color: var(--theme-text); padding: 4px 8px; }
#platform-section .ps-group-add-row { margin-top: 10px; }
#platform-section .ps-pool-section { margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--theme-border); }
#platform-section .ps-pool-chip-btn { display: inline-flex; align-items: center; margin: 0 8px 8px 0; padding: 6px 12px; border-radius: 999px; border: 1px dashed rgba(59,130,246,0.45); background: rgba(59,130,246,0.06); color: var(--theme-text); font-size: 12.5px; font-weight: 600; cursor: pointer; }
#platform-section .ps-pool-chip-btn:hover { background: rgba(59,130,246,0.14); }
#platform-section .ps-choice-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin-bottom: 14px; }
#platform-section .ps-choice-card { border-radius: 15px; border: 2px solid var(--theme-border); background: var(--theme-content-bg); padding: 14px 16px; text-align: left; cursor: pointer; transition: all .2s; color: var(--theme-text); }
#platform-section .ps-choice-card:hover { transform: translateY(-1px); box-shadow: var(--app-shadow-sm); }
#platform-section .ps-choice-pink.is-active { border-color: #ec4899; background: linear-gradient(135deg, rgba(236,72,153,0.12), rgba(236,72,153,0.03)); box-shadow: 0 4px 14px rgba(236,72,153,0.12); }
#platform-section .ps-choice-card-title { font-size: 14.5px; font-weight: 800; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
#platform-section .ps-choice-card-desc { font-size: 12.5px; color: var(--theme-muted); line-height: 1.5; }
#platform-section .ps-inherit-box { background: rgba(236,72,153,0.06); border: 1px dashed rgba(236,72,153,0.32); border-radius: 13px; padding: 12px 14px; }
#platform-section .ps-inherit-title { font-size: 12.5px; font-weight: 700; color: #db2777; margin-bottom: 9px; }
body[data-color-scheme='dark'] #platform-section .ps-inherit-title { color: #f9a8d4; }
#platform-section .ps-preset-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; align-items: center; }
#platform-section .ps-preset-chip { border-radius: 999px; border: 1px solid var(--theme-border); background: var(--theme-panel-strong); color: var(--theme-text); padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
#platform-section .ps-preset-chip:hover { border-color: #ec4899; color: #db2777; }
#platform-section .ps-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(142px, 1fr)); gap: 10px; margin-bottom: 16px; }
#platform-section .ps-filter-chip { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 6px; padding: 11px 13px; border-radius: 14px; cursor: pointer; text-align: left; transition: transform .15s ease, box-shadow .15s ease; }
#platform-section .ps-filter-chip:hover { transform: translateY(-2px); box-shadow: var(--app-shadow-sm); }
#platform-section .ps-filter-chip .ps-chip-top { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 13.5px; }
#platform-section .ps-filter-chip .ps-chip-top svg { width: 16px; height: 16px; flex-shrink: 0; }
#platform-section .ps-filter-chip .ps-chip-state { font-size: 12px; font-weight: 800; border-radius: 6px; padding: 2px 8px; }
#platform-section .ps-filter-chip.is-included { background: rgba(16,185,129,0.10); border: 1.5px solid rgba(16,185,129,0.36); color: #065f46; }
#platform-section .ps-filter-chip.is-included .ps-chip-state { background: rgba(16,185,129,0.18); color: #047857; }
#platform-section .ps-filter-chip.is-excluded { background: rgba(239,68,68,0.10); border: 1.5px solid rgba(239,68,68,0.38); color: #991b1b; }
#platform-section .ps-filter-chip.is-excluded .ps-chip-state { background: rgba(239,68,68,0.18); color: #b91c1c; }
body[data-color-scheme='dark'] #platform-section .ps-filter-chip.is-included { color: #d1fae5; background: rgba(16,185,129,0.16); }
body[data-color-scheme='dark'] #platform-section .ps-filter-chip.is-included .ps-chip-state { color: #6ee7b7; background: rgba(16,185,129,0.22); }
body[data-color-scheme='dark'] #platform-section .ps-filter-chip.is-excluded { color: #fee2e2; background: rgba(239,68,68,0.18); }
body[data-color-scheme='dark'] #platform-section .ps-filter-chip.is-excluded .ps-chip-state { color: #fca5a5; background: rgba(239,68,68,0.24); }
#platform-section .ps-radio-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin-top: 14px; }
#platform-section .ps-radio-card { display: flex; gap: 10px; align-items: flex-start; padding: 14px 15px; border-radius: 14px; border: 1.5px solid var(--theme-border); background: var(--theme-content-bg); cursor: pointer; color: var(--theme-text); }
#platform-section .ps-radio-card input { margin-top: 3px; accent-color: #10b981; }
#platform-section .ps-radio-card.is-active { border-color: #10b981; background: rgba(16,185,129,0.08); }
#platform-section .ps-radio-title { font-weight: 700; font-size: 13.5px; display: block; margin-bottom: 4px; }
#platform-section .ps-radio-desc { font-size: 12px; color: var(--theme-muted); line-height: 1.5; }
#platform-section .ps-advanced-details { border-radius: 18px; border: 1px solid var(--theme-border); background: var(--theme-container-bg); margin-bottom: 20px; padding: 0; }
#platform-section .ps-advanced-details > summary { cursor: pointer; padding: 16px 22px; font-weight: 700; font-size: 14px; color: var(--theme-muted); list-style: none; display: flex; align-items: center; justify-content: space-between; }
#platform-section .ps-advanced-body { padding: 0 22px 22px; border-top: 1px dashed var(--theme-border); padding-top: 18px; }
#platform-section .ps-advanced-block { padding: 14px 0; border-bottom: 1px dashed var(--theme-border); }
#platform-section .ps-code-list { font-size: 12px; color: var(--theme-muted); display: grid; gap: 6px; margin-top: 10px; }
#platform-section .ps-code-list code { background: var(--theme-code-bg); color: var(--theme-code-text); border-radius: 6px; padding: 2px 7px; margin-left: 6px; word-break: break-all; }
#platform-section .ps-dirty-banner { background: rgba(245,158,11,0.14); color: #92400e; border: 1px solid rgba(245,158,11,0.35); padding: 10px 14px; border-radius: 12px; font-weight: 600; font-size: 13px; margin-bottom: 14px; }
body[data-color-scheme='dark'] #platform-section .ps-dirty-banner { color: #fcd34d; }
#platform-section .ps-save-bar-spacer { height: 28px; }
#platform-section .ps-sticky-save-bar { position: sticky; bottom: 14px; z-index: 30; background: rgba(255,255,255,0.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1.5px solid rgba(59,130,246,0.25); box-shadow: 0 12px 32px rgba(15,23,42,0.14); border-radius: 20px; padding: 16px 20px; }
body[data-color-scheme='dark'] #platform-section .ps-sticky-save-bar { background: rgba(30,32,44,0.92); }
#platform-section .ps-save-bar-main { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
#platform-section .ps-save-bar-title { font-weight: 800; font-size: 15px; color: var(--theme-text); }
#platform-section .ps-save-bar-sub { font-size: 12px; color: var(--theme-muted); margin-top: 3px; }
#platform-section #ps-save-all-btn { border-radius: 12px; padding: 12px 26px; font-size: 15px; font-weight: 800; min-width: 210px; box-shadow: 0 6px 16px rgba(16,185,129,0.25); }
#platform-section .ps-save-item { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 7px 10px; border-radius: 9px; background: var(--theme-panel-bg); margin-top: 6px; font-size: 12.5px; }
#platform-section .ps-save-item .ps-save-status { font-weight: 700; min-width: 46px; color: var(--theme-muted); }
#platform-section .ps-save-item.is-ok .ps-save-status { color: #059669; }
#platform-section .ps-save-item.is-fail .ps-save-status { color: #dc2626; }
#platform-section .ps-save-item.is-running .ps-save-status { color: #2563eb; }
#platform-section .ps-save-item-label { font-weight: 700; color: var(--theme-text); }
#platform-section .ps-save-item-val { color: var(--theme-muted); font-family: ui-monospace, monospace; font-size: 11.5px; word-break: break-all; }
#platform-section .ps-save-item-err { color: #dc2626; width: 100%; }
body[data-color-scheme='dark'] #platform-section .ps-btn-ghost, #platform-section .ps-btn-ghost { background: var(--theme-panel-strong); color: var(--theme-text); border: 1px solid var(--theme-border); border-radius: 10px; padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; }

/* 首页 4 张核心指标卡：各自独立色系 */
.dash-card.kpi-blue { border-color: rgba(59,130,246,0.28); background: linear-gradient(160deg, rgba(59,130,246,0.13) 0%, var(--theme-container-bg) 70%); }
.dash-card.kpi-green { border-color: rgba(16,185,129,0.30); background: linear-gradient(160deg, rgba(16,185,129,0.13) 0%, var(--theme-container-bg) 70%); }
.dash-card.kpi-pink { border-color: rgba(236,72,153,0.28); background: linear-gradient(160deg, rgba(236,72,153,0.12) 0%, var(--theme-container-bg) 70%); }
.dash-card.kpi-amber { border-color: rgba(245,158,11,0.32); background: linear-gradient(160deg, rgba(245,158,11,0.13) 0%, var(--theme-container-bg) 70%); }
.dash-card.kpi-blue::before, .dash-card.kpi-green::before, .dash-card.kpi-pink::before, .dash-card.kpi-amber::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 4px; }
.dash-card.kpi-blue::before { background: #3b82f6; }
.dash-card.kpi-green::before { background: #10b981; }
.dash-card.kpi-pink::before { background: #ec4899; }
.dash-card.kpi-amber::before { background: #f59e0b; }
.dash-card .dash-card-header > span { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; color: var(--theme-text); }
.dash-card .dash-card-header svg { width: 18px; height: 18px; }
.dash-card.kpi-blue .dash-card-header svg { color: #3b82f6; }
.dash-card.kpi-green .dash-card-header svg { color: #10b981; }
.dash-card.kpi-pink .dash-card-header svg { color: #ec4899; }
.dash-card.kpi-amber .dash-card-header svg { color: #f59e0b; }
.dash-card.kpi-blue .dash-big-num { color: #1d4ed8; }
.dash-card.kpi-green .dash-big-num { color: #047857; }
.dash-card.kpi-pink .dash-big-num { color: #be185d; }
.dash-card.kpi-amber .dash-big-num { color: #b45309; }
body[data-color-scheme='dark'] .dash-card.kpi-blue .dash-big-num { color: #93c5fd; }
body[data-color-scheme='dark'] .dash-card.kpi-green .dash-big-num { color: #6ee7b7; }
body[data-color-scheme='dark'] .dash-card.kpi-pink .dash-big-num { color: #f9a8d4; }
body[data-color-scheme='dark'] .dash-card.kpi-amber .dash-big-num { color: #fcd34d; }

/* 平台源状态卡：按健康状态给左侧色条与微底色 */
.hm-source-card.is-ok { border-left: 4px solid #10b981 !important; background: linear-gradient(90deg, rgba(16,185,129,0.06), transparent 40%), var(--theme-content-bg, var(--theme-container-bg)); }
.hm-source-card.is-warn { border-left: 4px solid #ef4444 !important; background: linear-gradient(90deg, rgba(239,68,68,0.08), transparent 40%), var(--theme-content-bg, var(--theme-container-bg)); }
.hm-source-card.is-muted { border-left: 4px solid rgba(148,163,184,0.55) !important; }

/* 系统配置中 auto 与平台组的可读化展示 */
.selected-tag-auto { background: linear-gradient(135deg, rgba(59,130,246,0.16), rgba(16,185,129,0.14)) !important; border: 1.5px solid rgba(59,130,246,0.45) !important; color: #1d4ed8 !important; font-weight: 700; }
.selected-tag-auto .tag-text { font-weight: 700 !important; }
body[data-color-scheme='dark'] .selected-tag-auto { color: #93c5fd !important; }
.btn-auto-follow { margin-bottom: 8px; border-color: rgba(59,130,246,0.45) !important; color: #1d4ed8 !important; background: rgba(59,130,246,0.08) !important; font-weight: 700; }
body[data-color-scheme='dark'] .btn-auto-follow { color: #93c5fd !important; }
.env-auto-value { margin: 6px 0 4px; }
.env-auto-pill { display: inline-block; background: linear-gradient(135deg, #3b82f6, #10b981); color: #fff !important; font-size: 12px; font-weight: 800; padding: 3px 11px; border-radius: 999px; letter-spacing: .02em; }
.env-auto-preview { margin-top: 8px; font-size: 12px; color: var(--theme-muted); display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.env-flow-chips { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 5px; margin: 6px 0; }
.env-flow-chip { display: inline-block; background: rgba(59,130,246,0.11); color: #1d4ed8; border: 1px solid rgba(59,130,246,0.24); border-radius: 8px; padding: 3px 9px; font-size: 12px; font-weight: 700; }
.env-flow-arrow { color: var(--theme-muted); font-weight: 700; font-size: 12px; }
body[data-color-scheme='dark'] .env-flow-chip { background: rgba(59,130,246,0.22); color: #bfdbfe; }
#auto-order-preview-box { margin: 8px 0 12px; padding: 10px 12px; border-radius: 10px; background: rgba(59,130,246,0.07); border: 1px dashed rgba(59,130,246,0.3); font-size: 12px; color: var(--theme-text); line-height: 1.6; }

/* 精修：与 template.js 类名精确对齐 + hidden 强制隐藏 */
[hidden] { display: none !important; }
#platform-section .ps-simple-head h2 { margin: 0; font-size: 22px; font-weight: 800; }
#platform-section .ps-simple-head p { margin: 6px 0 0; color: var(--theme-muted); font-size: 13.5px; line-height: 1.55; max-width: 980px; }
#platform-section .ps-card-banner-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 18px; font-weight: 800; color: var(--theme-text); }
#platform-section .ps-step-badge { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 9px; color: #fff !important; font-size: 15px; font-weight: 800; flex-shrink: 0; }
#platform-section .ps-step-badge.ps-step-blue { background: #3b82f6; }
#platform-section .ps-step-badge.ps-step-pink { background: #ec4899; }
#platform-section .ps-step-badge.ps-step-green { background: #10b981; }
#platform-section .ps-dirty-badge { background: rgba(245,158,11,0.16); color: #b45309 !important; font-size: 11.5px; font-weight: 700; border-radius: 999px; padding: 2px 9px; }
#platform-section .ps-card-banner-desc { margin-top: 6px; font-size: 13px; color: var(--theme-muted); line-height: 1.55; }
#platform-section .ps-card-body { margin-top: 14px; }
#platform-section .ps-flow-title { font-size: 13px; font-weight: 700; color: #2563eb; margin-bottom: 8px; display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
body[data-color-scheme='dark'] #platform-section .ps-flow-title { color: #93c5fd; }
#platform-section .ps-flow-hint { font-weight: 500; color: var(--theme-muted); font-size: 12px; }
#platform-section .ps-preview-chain { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; line-height: 1.5; }
#platform-section .ps-mode-inline-hint { margin-top: 8px; font-size: 12.5px; color: var(--theme-muted); }
#platform-section .ps-dashed-add { width: 100%; margin-top: 4px; padding: 10px 14px; border-radius: 12px; border: 1.5px dashed rgba(59,130,246,0.4); background: rgba(59,130,246,0.04); color: #2563eb; font-size: 13px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
#platform-section .ps-dashed-add:hover { background: rgba(59,130,246,0.10); }
#platform-section .ps-dashed-add svg { width: 15px; height: 15px; }
body[data-color-scheme='dark'] #platform-section .ps-dashed-add { color: #93c5fd; }
#platform-section .ps-pool-simple { margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--theme-border); }
#platform-section .ps-pool-simple-head { font-size: 12.5px; font-weight: 600; color: var(--theme-muted); margin-bottom: 8px; }
#platform-section .ps-pool-chips { display: flex; flex-wrap: wrap; gap: 8px; }
#platform-section .ps-pool-chip-btn { margin: 0; }
#platform-section .ps-ps-tip { margin-top: 8px; font-size: 12px; }
#platform-section .ps-choice-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 12px; }
#platform-section .ps-choice-title { font-size: 14.5px; font-weight: 800; color: var(--theme-text); }
#platform-section .ps-choice-sub { margin-top: 5px; font-size: 12.5px; color: var(--theme-muted); line-height: 1.45; }
#platform-section .ps-choice-card.is-active .ps-choice-title { color: #db2777; }
body[data-color-scheme='dark'] #platform-section .ps-choice-card.is-active .ps-choice-title { color: #f9a8d4; }
#platform-section .ps-inherit-preview { background: rgba(236,72,153,0.06); border: 1px dashed rgba(236,72,153,0.32); border-radius: 14px; padding: 12px 14px; }
#platform-section .ps-inherit-label { font-size: 12.5px; font-weight: 700; color: #db2777; margin-bottom: 8px; }
body[data-color-scheme='dark'] #platform-section .ps-inherit-label { color: #f9a8d4; }
#platform-section .ps-preset-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
#platform-section .ps-filter-chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 10px; }
#platform-section .ps-unknown-simple { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--theme-border); }
#platform-section .ps-unknown-title { font-size: 14px; font-weight: 800; color: var(--theme-text); margin-bottom: 10px; }
#platform-section .ps-radio-title, #platform-section .ps-radio-desc { display: block; }
#platform-section .ps-subcard { border-radius: 12px; border: 1px solid var(--theme-border); padding: 14px 16px; margin-bottom: 12px; background: var(--theme-content-bg); }
#platform-section .ps-subcard-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
#platform-section .ps-subcard-title { font-weight: 700; font-size: 14px; color: var(--theme-text); }
#platform-section .ps-number-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
#platform-section .ps-number-label { display: block; font-size: 12.5px; font-weight: 600; margin-bottom: 6px; color: var(--theme-text); }
#platform-section .ps-number-input { width: 100%; max-width: 220px; padding: 8px 11px; border-radius: 9px; border: 1px solid var(--theme-border); background: var(--theme-input-bg); color: var(--theme-text); }
#platform-section .ps-raw-kv { display: flex; align-items: baseline; gap: 10px; padding: 5px 0; font-size: 12px; flex-wrap: wrap; }
#platform-section .ps-raw-kv > span { font-weight: 700; min-width: 210px; color: var(--theme-muted); }
#platform-section .ps-raw-kv code { background: var(--theme-code-bg); color: var(--theme-code-text); border-radius: 6px; padding: 3px 8px; word-break: break-all; }
#platform-section .ps-sticky-save-top { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
#platform-section .ps-save-all-tip { font-size: 13px; color: var(--theme-muted); }
@media (max-width: 640px) {
  #platform-section .ps-theme-card { padding: 16px 14px !important; border-radius: 16px; }
  #platform-section .ps-card-banner-title { font-size: 16px; }
  #platform-section .ps-filter-chips { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
  #platform-section .ps-filter-chip { padding: 9px 10px; }
  #platform-section .ps-filter-chip .ps-chip-top { font-size: 12.5px; }
  #platform-section .ps-pill { padding: 5px 7px 5px 10px; }
  #platform-section .ps-raw-kv > span { min-width: 0; }
}`;

