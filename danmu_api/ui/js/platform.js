// language=JavaScript
// 平台策略编辑器：统一编辑 SOURCE_ORDER、MERGE_SOURCE_PAIRS、PLATFORM_ORDER 以及按剧集类型选源策略。
// 使用事件委托绑定交互，所有动态文本经 psEsc 转义；字符串以 String.raw 导出保证内联正则与换行转义原样保留。
export const platformJsContent = String.raw`// ==================== 常量与状态 ====================
const PS_ALL_PLATFORMS = [
    { key: 'bilibili', name: 'B站' },
    { key: 'tencent', name: '腾讯视频' },
    { key: 'iqiyi', name: '爱奇艺' },
    { key: 'youku', name: '优酷' },
    { key: 'imgo', name: '芒果TV' },
    { key: 'hongguo', name: '红果短剧' },
    { key: 'bahamut', name: '巴哈姆特' },
    { key: 'dongmanguo', name: '动漫共和国' },
    { key: 'jcy', name: '囧次元' },
    { key: 'hanjutv', name: '韩剧TV' },
    { key: 'renren', name: '人人视频' },
    { key: 'sohu', name: '搜狐' },
    { key: 'leshi', name: '乐视' },
    { key: 'migu', name: '咪咕' }
];

const PS_PLATFORM_NAME_MAP = (function () {
    const map = {};
    PS_ALL_PLATFORMS.forEach(function (p) { map[p.key] = p.name; });
    return map;
})();

const PS_SAVE_RESTART_NOTE = '配置已保存，若当前部署方式下未立即生效可重启容器。';

let psState = {
    loaded: false,
    loading: false,
    savingBase: false,
    savingType: false,
    dirtyBase: false,
    dirtyType: false,
    autoMode: true,
    groups: [],
    customOrderGroups: [],
    animeGroups: [],
    nonAnimeExcluded: [],
    unknownMode: 'all',
    cacheMinutes: '10',
    hgConcurrency: '6'
};

let psDragData = null;
let psDelegatedBound = false;

// ==================== 通用工具 ====================
function psEsc(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function psPlatformLabel(key) {
    return PS_PLATFORM_NAME_MAP[key] || key;
}

function psIsValidKey(key) {
    return typeof key === 'string' && /^[A-Za-z0-9_]+$/.test(key);
}

function psToast(message, type) {
    if (typeof document === 'undefined' || !document.createElement) return;
    let container = document.getElementById('hm-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'hm-toast-container';
        document.body.appendChild(container);
    }
    const item = document.createElement('div');
    const kind = type === 'error' ? 'error' : (type === 'warn' ? 'warn' : (type === 'success' ? 'success' : 'info'));
    item.className = 'hm-toast ' + kind;
    const iconName = kind === 'error' ? 'x-circle' : (kind === 'success' ? 'check-circle' : (kind === 'warn' ? 'alert-triangle' : 'clock'));
    item.innerHTML = (typeof uiIcon === 'function' ? uiIcon(iconName) : '') + '<span class="hm-toast-text"></span>';
    const textEl = item.querySelector('.hm-toast-text');
    if (textEl) textEl.textContent = String(message || '');
    container.appendChild(item);
    while (container.children.length > 4) {
        container.removeChild(container.firstChild);
    }
    setTimeout(function () {
        if (item.parentNode) item.parentNode.removeChild(item);
    }, kind === 'error' ? 6500 : 3800);
}

function psIcon(name) {
    return typeof uiIcon === 'function' ? uiIcon(name) : '';
}

// ==================== 解析与序列化（纯函数） ====================
function psParseListInput(input) {
    const out = [];
    function visit(v) {
        if (v == null) return;
        if (Array.isArray(v)) {
            v.forEach(visit);
            return;
        }
        if (typeof v === 'object') {
            if (v.value !== undefined) visit(v.value);
            else if (v.sources !== undefined) visit(v.sources);
            else if (v.key !== undefined) visit(v.key);
            return;
        }
        String(v).split(/[^A-Za-z0-9_]+/).forEach(function (part) {
            const k = String(part || '').trim();
            if (psIsValidKey(k) && out.indexOf(k) === -1) out.push(k);
        });
    }
    visit(input);
    return out;
}

function psParseGroupsInput(input) {
    const groups = [];
    function visit(v) {
        if (v == null) return;
        if (Array.isArray(v)) {
            v.forEach(visit);
            return;
        }
        if (typeof v === 'object') {
            if (v.value !== undefined) visit(v.value);
            else if (v.sources !== undefined) visit(v.sources);
            else if (v.group !== undefined) visit(v.group);
            return;
        }
        String(v).split(/[,，;；]+/).forEach(function (seg) {
            const segTrim = seg.trim();
            if (!segTrim || segTrim.toLowerCase() === 'auto') return;
            const g = [];
            segTrim.split('&').forEach(function (part) {
                const k = part.trim();
                if (psIsValidKey(k) && g.indexOf(k) === -1) g.push(k);
            });
            if (g.length) groups.push(g);
        });
    }
    visit(input);
    return groups;
}

function psExtractConfigValue(config, key) {
    if (!config) return undefined;
    const orig = config.originalEnvVars || {};
    if (Object.prototype.hasOwnProperty.call(orig, key) && orig[key] !== undefined && orig[key] !== null) {
        const ov = orig[key];
        if (!(typeof ov === 'string' && ov.length > 0 && ov.split('*').join('') === '')) return ov;
    }
    const envs = config.envs || {};
    if (envs[key] !== undefined && envs[key] !== null) return envs[key];
    const cats = config.categorizedEnvVars || {};
    const catKeys = Object.keys(cats);
    for (let i = 0; i < catKeys.length; i++) {
        const arr = cats[catKeys[i]];
        if (!Array.isArray(arr)) continue;
        for (let j = 0; j < arr.length; j++) {
            if (arr[j] && arr[j].key === key) return arr[j].value;
        }
    }
    return undefined;
}

function psExtractSourceOrderArray(config) {
    if (!config) return [];
    const candidates = [
        config.sourceOrderArr,
        config.envs && config.envs.sourceOrderArr,
        config.originalEnvVars && config.originalEnvVars.SOURCE_ORDER,
        config.envs && config.envs.SOURCE_ORDER
    ];
    for (let i = 0; i < candidates.length; i++) {
        if (candidates[i] === undefined || candidates[i] === null || candidates[i] === '') continue;
        const arr = psParseListInput(candidates[i]);
        if (arr.length) return arr;
    }
    return [];
}

function psCleanBaseGroups(groups) {
    const seen = {};
    const clean = [];
    (groups || []).forEach(function (g) {
        const arr = (g.platforms || []).filter(function (k) {
            if (!psIsValidKey(k) || seen[k]) return false;
            seen[k] = true;
            return true;
        });
        if (arr.length) {
            clean.push({ platforms: arr, merge: !!g.merge && arr.length > 1 });
        }
    });
    return clean;
}

function psCleanGroupList(list, enabledFilterSet) {
    const out = [];
    (list || []).forEach(function (g) {
        const arr = [];
        (g || []).forEach(function (k) {
            if (!psIsValidKey(k) || arr.indexOf(k) !== -1) return;
            if (enabledFilterSet && !enabledFilterSet[k]) return;
            arr.push(k);
        });
        if (arr.length) out.push(arr);
    });
    return out;
}

function psBuildModelFromConfig(config) {
    let enabled = psExtractSourceOrderArray(config);
    if (!enabled.length) {
        enabled = psParseListInput(psExtractConfigValue(config, 'SOURCE_ORDER'));
    }
    const enabledSet = {};
    enabled.forEach(function (k) { enabledSet[k] = true; });
    if (!enabled.length) {
        PS_ALL_PLATFORMS.forEach(function (p) { enabled.push(p.key); enabledSet[p.key] = true; });
    }

    const mergeGroupsRaw = psParseGroupsInput(psExtractConfigValue(config, 'MERGE_SOURCE_PAIRS'));
    const mergeUsed = {};
    const mergeGroups = [];
    mergeGroupsRaw.forEach(function (g) {
        const members = g.filter(function (k) { return enabledSet[k] && !mergeUsed[k]; });
        members.forEach(function (k) { mergeUsed[k] = true; });
        if (members.length) mergeGroups.push(members);
    });

    const platOrderRawVal = psExtractConfigValue(config, 'PLATFORM_ORDER');
    let platOrderStr = '';
    if (Array.isArray(platOrderRawVal)) platOrderStr = platOrderRawVal.join(',');
    else if (platOrderRawVal && typeof platOrderRawVal === 'object' && platOrderRawVal.value !== undefined) platOrderStr = String(platOrderRawVal.value);
    else platOrderStr = platOrderRawVal == null ? '' : String(platOrderRawVal);
    platOrderStr = platOrderStr.trim();
    const isAuto = !platOrderStr || platOrderStr.toLowerCase() === 'auto';
    const customOrderGroups = isAuto ? [] : psParseGroupsInput(platOrderRawVal);

    const groups = [];
    if (!isAuto && customOrderGroups.length) {
        const placed = {};
        const customFlatOrder = [];
        customOrderGroups.forEach(function (g) {
            g.forEach(function (k) {
                if (customFlatOrder.indexOf(k) === -1) customFlatOrder.push(k);
            });
        });
        const orderIndexOf = function (k) {
            const idx = customFlatOrder.indexOf(k);
            return idx === -1 ? 9999 : idx;
        };
        const sortedMerge = mergeGroups.slice().sort(function (a, b) {
            return orderIndexOf(a[0]) - orderIndexOf(b[0]);
        });
        sortedMerge.forEach(function (g) {
            g.forEach(function (k) { placed[k] = true; });
            groups.push({ platforms: g.slice(), merge: g.length > 1 });
        });
        customOrderGroups.forEach(function (g) {
            const members = g.filter(function (k) { return enabledSet[k] && !placed[k]; });
            members.forEach(function (k) { placed[k] = true; });
            if (members.length) groups.push({ platforms: members, merge: false });
        });
        enabled.forEach(function (k) {
            if (!placed[k]) groups.push({ platforms: [k], merge: false });
        });
    } else {
        mergeGroups.forEach(function (g) {
            groups.push({ platforms: g.slice(), merge: g.length > 1 });
        });
        enabled.forEach(function (k) {
            if (!mergeUsed[k]) groups.push({ platforms: [k], merge: false });
        });
    }

    const animeGroups = psParseGroupsInput(psExtractConfigValue(config, 'ANIME_PLATFORM_ORDER'));
    const nonAnimeExcluded = psParseListInput(psExtractConfigValue(config, 'NON_ANIME_EXCLUDED_PLATFORMS'));
    const unknownRaw = psExtractConfigValue(config, 'TYPE_PLATFORM_UNKNOWN_MODE');
    const unknownMode = String(unknownRaw || 'all').trim().toLowerCase() === 'two-stage' ? 'two-stage' : 'all';

    let cacheMinutes = psExtractConfigValue(config, 'COMMENT_CACHE_MINUTES');
    if (cacheMinutes && typeof cacheMinutes === 'object' && cacheMinutes.value !== undefined) cacheMinutes = cacheMinutes.value;
    cacheMinutes = cacheMinutes === undefined || cacheMinutes === null || cacheMinutes === '' ? '3' : String(cacheMinutes);

    let hgConc = psExtractConfigValue(config, 'HONGGUO_COMMENT_CONCURRENCY');
    if (hgConc && typeof hgConc === 'object' && hgConc.value !== undefined) hgConc = hgConc.value;
    hgConc = hgConc === undefined || hgConc === null || hgConc === '' ? '6' : String(hgConc);

    return {
        autoMode: isAuto,
        groups: groups,
        customOrderGroups: customOrderGroups,
        animeGroups: animeGroups,
        nonAnimeExcluded: nonAnimeExcluded,
        unknownMode: unknownMode,
        cacheMinutes: cacheMinutes,
        hgConcurrency: hgConc
    };
}

function psApplyConfigScope(config, scope) {
    if (!config) return;
    const m = psBuildModelFromConfig(config);
    if (scope === 'all' || scope === 'base') {
        psState.autoMode = m.autoMode;
        psState.groups = m.groups;
        psState.customOrderGroups = m.customOrderGroups;
        if (scope === 'all') psState.dirtyBase = false;
    }
    if (scope === 'all' || scope === 'type') {
        psState.animeGroups = m.animeGroups;
        psState.nonAnimeExcluded = m.nonAnimeExcluded;
        psState.unknownMode = m.unknownMode;
        psState.cacheMinutes = m.cacheMinutes;
        psState.hgConcurrency = m.hgConcurrency;
        if (scope === 'all') psState.dirtyType = false;
    }
    psState.loaded = true;
    psRenderAll();
}

function psSerializeBase() {
    const clean = psCleanBaseGroups(psState.groups);
    const sourceOrderList = [];
    clean.forEach(function (g) { g.platforms.forEach(function (k) { sourceOrderList.push(k); }); });
    const mergeGroups = clean.filter(function (g) { return g.merge && g.platforms.length > 1; });
    const mergePairs = mergeGroups.map(function (g) { return g.platforms.join('&'); }).join(',');

    const mergeMemberSet = {};
    mergeGroups.forEach(function (g) { g.platforms.forEach(function (k) { mergeMemberSet[k] = true; }); });
    const autoGroups = mergeGroups.map(function (g) { return g.platforms.slice(); });
    sourceOrderList.forEach(function (k) {
        if (!mergeMemberSet[k]) autoGroups.push([k]);
    });

    const enabledSet = {};
    sourceOrderList.forEach(function (k) { enabledSet[k] = true; });
    let platformOrder = 'auto';
    let customClean = [];
    if (!psState.autoMode) {
        customClean = psCleanGroupList(psState.customOrderGroups, enabledSet);
        platformOrder = customClean.map(function (g) { return g.join('&'); }).join(',');
        if (!platformOrder) platformOrder = autoGroups.map(function (g) { return g.join('&'); }).join(',') || 'auto';
    }

    return {
        cleanGroups: clean,
        sourceOrder: sourceOrderList.join(','),
        sourceOrderList: sourceOrderList,
        mergePairs: mergePairs,
        platformOrder: platformOrder,
        autoGroups: autoGroups,
        customClean: customClean
    };
}

function psSerializeAnimeGroups() {
    return psCleanGroupList(psState.animeGroups, null).map(function (g) { return g.join('&'); }).join(',');
}

function psSerializeNonAnime() {
    const set = {};
    (psState.nonAnimeExcluded || []).forEach(function (k) { set[k] = true; });
    const ordered = [];
    PS_ALL_PLATFORMS.forEach(function (p) {
        if (set[p.key]) { ordered.push(p.key); delete set[p.key]; }
    });
    Object.keys(set).sort().forEach(function (k) { ordered.push(k); });
    return ordered.join(',');
}

// ==================== 数据加载与保存 ====================
async function psFetchConfigJson() {
    const res = await fetch(buildApiUrl('/api/config', true), { cache: 'no-store' });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    if (!res.ok || !data) {
        throw new Error((data && (data.message || data.error)) || ('HTTP ' + res.status));
    }
    return data;
}

function psInitFromConfig(config) {
    try {
        psApplyConfigScope(config, 'all');
        psState.loading = false;
    } catch (e) {
        console.error('平台策略解析配置失败:', e);
    }
}

async function psReloadConfig(silent) {
    if (psState.loading) return;
    const needConfirm = (psState.dirtyBase || psState.dirtyType) && !silent;
    if (needConfirm && typeof customConfirm === 'function') {
        const ok = await customConfirm('重新读取配置将覆盖当前未保存的平台与类型修改，确定继续吗？', '重新读取配置');
        if (!ok) return;
    }
    psState.loading = true;
    const banner = document.getElementById('ps-permission-banner');
    try {
        const config = await psFetchConfigJson();
        psState.dirtyBase = false;
        psState.dirtyType = false;
        psApplyConfigScope(config, 'all');
        psRenderPermissionBanner();
        if (!silent) psToast('已重新读取最新配置并同步分组模型', 'success');
    } catch (e) {
        if (banner) {
            banner.hidden = false;
            banner.textContent = '读取配置失败：' + (e && e.message ? e.message : String(e));
        }
        if (!silent) psToast('读取配置失败：' + (e && e.message ? e.message : String(e)), 'error');
    } finally {
        psState.loading = false;
    }
}

function ensurePlatformStrategyLoaded() {
    psRenderPermissionBanner();
    if (!psState.loaded && !psState.loading) {
        psReloadConfig(true);
    } else {
        psRenderAll();
    }
}

function psRenderPermissionBanner() {
    const banner = document.getElementById('ps-permission-banner');
    if (!banner) return;
    let allowed = true;
    if (typeof checkAccessToken === 'function') {
        try { allowed = checkAccessToken(); } catch (e) { allowed = true; }
    }
    if (!allowed) {
        banner.hidden = false;
        banner.textContent = '当前页面地址未通过 TOKEN 鉴权：可以预览和调整分组，但保存接口会被拒绝。请使用带 TOKEN 的地址访问后再保存。';
    } else {
        banner.hidden = true;
    }
}

async function psPostJsonOnce(path, bodyObj) {
    try {
        const res = await fetch(buildApiUrl(path, true), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyObj),
            cache: 'no-store'
        });
        const text = await res.text();
        let data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        const ok = !!(data && data.success === true);
        const msg = (data && (data.message || data.error)) || (data == null ? ('响应非 JSON（HTTP ' + res.status + '）') : ('HTTP ' + res.status));
        return { ok: ok, message: String(msg) };
    } catch (e) {
        return { ok: false, message: (e && e.message) ? e.message : String(e) };
    }
}

async function psSaveOneEnvKey(key, value) {
    const strVal = value == null ? '' : String(value);
    if (strVal === '') {
        const delRes = await psPostJsonOnce('/api/env/del', { key: key });
        if (delRes.ok) return { ok: true, message: '已清空自定义配置（' + delRes.message + '）' };
        const setRes = await psPostJsonOnce('/api/env/set', { key: key, value: '' });
        if (setRes.ok) return { ok: true, message: setRes.message };
        return { ok: false, message: 'del: ' + delRes.message + '；set: ' + setRes.message };
    }
    const setRes = await psPostJsonOnce('/api/env/set', { key: key, value: strVal });
    if (setRes.ok) return { ok: true, message: setRes.message };
    const addRes = await psPostJsonOnce('/api/env/add', { key: key, value: strVal });
    if (addRes.ok) return { ok: true, message: addRes.message };
    return { ok: false, message: 'set: ' + setRes.message + '；add: ' + addRes.message };
}

function psRenderSaveProgress(containerId, items) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.hidden = false;
    let html = '';
    items.forEach(function (it) {
        const cls = it.status === 'ok' ? 'is-ok' : (it.status === 'fail' ? 'is-fail' : (it.status === 'running' ? 'is-running' : ''));
        const statusText = it.status === 'ok' ? '✔ 成功' : (it.status === 'fail' ? '✖ 失败' : (it.status === 'running' ? '保存中…' : '等待中'));
        html += '<div class="ps-save-item ' + cls + '">' +
            '<span class="ps-save-status">' + statusText + '</span>' +
            '<code>' + psEsc(it.key) + '</code>' +
            '<span>值：' + psEsc(it.displayValue != null ? it.displayValue : it.value) + '</span>' +
            (it.message ? '<span style="flex-basis:100%;color:var(--theme-muted);">返回：' + psEsc(it.message) + '</span>' : '') +
            '</div>';
    });
    el.innerHTML = html;
}

function psSetBtnLoading(btnId, loading, loadingText, normalText) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = !!loading;
    btn.textContent = loading ? loadingText : normalText;
}

function psShowSaveResult(boxId, allOk, successKeys, failedKeys) {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.hidden = false;
    box.className = 'hm-notice ' + (allOk ? 'hm-notice-ok' : 'hm-notice-error');
    box.style.marginTop = '12px';
    box.style.marginBottom = '0';
    let text = '';
    if (allOk) {
        text = '保存成功（' + successKeys.join('、') + '）。' + PS_SAVE_RESTART_NOTE;
    } else {
        text = '部分配置保存失败。成功：' + (successKeys.length ? successKeys.join('、') : '无') + '；失败：' + failedKeys.join('、') + '。请查看上方各 key 的接口返回信息。';
    }
    box.textContent = text;
}

async function psAfterSaveSync(scope, allOk) {
    try {
        const config = await psFetchConfigJson();
        if (allOk) {
            psApplyConfigScope(config, scope);
            if (scope === 'base') psState.dirtyBase = false;
            if (scope === 'type') psState.dirtyType = false;
        }
        psRenderDirtyBadges();
        if (typeof loadEnvVariables === 'function') {
            try { Promise.resolve(loadEnvVariables()).catch(function () {}); } catch (e) {}
        }
        if (typeof renderPreview === 'function') {
            try { Promise.resolve(renderPreview()).catch(function () {}); } catch (e) {}
        }
    } catch (e) {
        psRenderAll();
    }
}

async function psSavePlatformSettings() {
    if (psState.savingBase) return;
    const s = psSerializeBase();
    if (!s.sourceOrderList.length) {
        psToast('保存失败：SOURCE_ORDER 不能为空，请至少启用一个平台！', 'error');
        if (typeof customAlert === 'function') customAlert('请至少启用一个平台后再保存（SOURCE_ORDER 不能为空）。', '无法保存平台设置');
        return;
    }
    psState.savingBase = true;
    psSetBtnLoading('ps-save-platform-btn', true, '正在逐项保存平台设置…', '保存平台设置');
    const items = [
        { key: 'SOURCE_ORDER', value: s.sourceOrder, displayValue: s.sourceOrder, status: 'pending', message: '' },
        { key: 'MERGE_SOURCE_PAIRS', value: s.mergePairs, displayValue: s.mergePairs || '（空）', status: 'pending', message: '' },
        { key: 'PLATFORM_ORDER', value: s.platformOrder, displayValue: s.platformOrder, status: 'pending', message: '' }
    ];
    psRenderSaveProgress('ps-save-progress', items);
    const resBox = document.getElementById('ps-save-result');
    if (resBox) resBox.hidden = true;

    for (let i = 0; i < items.length; i++) {
        items[i].status = 'running';
        psRenderSaveProgress('ps-save-progress', items);
        const r = await psSaveOneEnvKey(items[i].key, items[i].value);
        items[i].status = r.ok ? 'ok' : 'fail';
        items[i].message = r.message;
        psRenderSaveProgress('ps-save-progress', items);
    }

    const okItems = items.filter(function (i) { return i.status === 'ok'; });
    const failItems = items.filter(function (i) { return i.status === 'fail'; });
    const allOk = failItems.length === 0;
    psShowSaveResult('ps-save-result', allOk, okItems.map(function (i) { return i.key; }), failItems.map(function (i) { return i.key; }));

    await psAfterSaveSync('base', allOk);
    psState.savingBase = false;
    psSetBtnLoading('ps-save-platform-btn', false, '', '保存平台设置');

    psToast(allOk ? '平台基础设置保存成功（3/3）' : ('部分保存失败：' + failItems.map(function (i) { return i.key; }).join('、')), allOk ? 'success' : 'error');
    if (typeof customAlert === 'function') {
        customAlert((allOk ? '平台基础设置保存成功！' : '部分平台配置保存失败，请查看页面保存明细。') + ' ' + PS_SAVE_RESTART_NOTE, allOk ? '平台设置保存完成' : '保存结果提醒');
    }
}

async function psSaveTypeSettings() {
    if (psState.savingType) return;
    const cacheNum = Number(String(psState.cacheMinutes).trim());
    if (!isFinite(cacheNum) || cacheNum < 1 || cacheNum > 120 || Math.floor(cacheNum) !== cacheNum) {
        psToast('弹幕缓存分钟数需为 1~120 的整数', 'error');
        if (typeof customAlert === 'function') customAlert('COMMENT_CACHE_MINUTES（弹幕缓存分钟数）需为 1~120 的整数，建议 10~30。', '参数不合法');
        return;
    }
    const hgNum = Number(String(psState.hgConcurrency).trim());
    if (!isFinite(hgNum) || hgNum < 1 || hgNum > 16 || Math.floor(hgNum) !== hgNum) {
        psToast('红果弹幕并发数需为 1~16 的整数', 'error');
        if (typeof customAlert === 'function') customAlert('HONGGUO_COMMENT_CONCURRENCY（红果全集弹幕并发数）需为 1~16 的整数。', '参数不合法');
        return;
    }
    if (cacheNum < 3) {
        psToast('提示：弹幕缓存仅 ' + cacheNum + ' 分钟偏短，建议设置为 10~30 分钟以减少回源', 'warn');
    }

    psState.savingType = true;
    psSetBtnLoading('ps-save-type-btn', true, '正在逐项保存类型与提速设置…', '保存类型与提速设置');
    const animeVal = psSerializeAnimeGroups();
    const nonAnimeVal = psSerializeNonAnime();
    const items = [
        { key: 'ANIME_PLATFORM_ORDER', value: animeVal, displayValue: animeVal || '（空：跟随默认）', status: 'pending', message: '' },
        { key: 'NON_ANIME_EXCLUDED_PLATFORMS', value: nonAnimeVal, displayValue: nonAnimeVal || '（空：不排除）', status: 'pending', message: '' },
        { key: 'TYPE_PLATFORM_UNKNOWN_MODE', value: psState.unknownMode, displayValue: psState.unknownMode, status: 'pending', message: '' },
        { key: 'COMMENT_CACHE_MINUTES', value: String(cacheNum), displayValue: String(cacheNum), status: 'pending', message: '' },
        { key: 'HONGGUO_COMMENT_CONCURRENCY', value: String(hgNum), displayValue: String(hgNum), status: 'pending', message: '' }
    ];
    psRenderSaveProgress('ps-type-save-progress', items);
    const resBox = document.getElementById('ps-type-save-result');
    if (resBox) resBox.hidden = true;

    for (let i = 0; i < items.length; i++) {
        items[i].status = 'running';
        psRenderSaveProgress('ps-type-save-progress', items);
        const r = await psSaveOneEnvKey(items[i].key, items[i].value);
        items[i].status = r.ok ? 'ok' : 'fail';
        items[i].message = r.message;
        psRenderSaveProgress('ps-type-save-progress', items);
    }

    const okItems = items.filter(function (i) { return i.status === 'ok'; });
    const failItems = items.filter(function (i) { return i.status === 'fail'; });
    const allOk = failItems.length === 0;
    psShowSaveResult('ps-type-save-result', allOk, okItems.map(function (i) { return i.key; }), failItems.map(function (i) { return i.key; }));

    await psAfterSaveSync('type', allOk);
    psState.savingType = false;
    psSetBtnLoading('ps-save-type-btn', false, '', '保存类型与提速设置');

    psToast(allOk ? '类型与提速设置保存成功（5/5）' : ('部分保存失败：' + failItems.map(function (i) { return i.key; }).join('、')), allOk ? 'success' : 'error');
    if (typeof customAlert === 'function') {
        customAlert((allOk ? '类型与提速设置保存成功！' : '部分配置保存失败，请查看页面明细。') + ' ' + PS_SAVE_RESTART_NOTE, allOk ? '保存完成' : '保存结果提醒');
    }
}

// ==================== 分组与类型操作 ====================
function psMarkBaseDirty() { psState.dirtyBase = true; psRenderDirtyBadges(); }
function psMarkTypeDirty() { psState.dirtyType = true; psRenderDirtyBadges(); }

function psRenderDirtyBadges() {
    const b = document.getElementById('ps-base-dirty-badge');
    if (b) b.hidden = !psState.dirtyBase;
    const t = document.getElementById('ps-type-dirty-badge');
    if (t) t.hidden = !psState.dirtyType;
}

function psCleanEmptyGroups() {
    psState.groups = psState.groups.filter(function (g) { return g.platforms && g.platforms.length > 0; });
}

function psSetAutoMode(isAuto) {
    const auto = isAuto === true || isAuto === 'true' || isAuto === 'auto';
    psState.autoMode = auto;
    if (!auto && (!psState.customOrderGroups || !psState.customOrderGroups.length)) {
        const s = psSerializeBase();
        psState.customOrderGroups = s.autoGroups.map(function (g) { return g.slice(); });
    }
    psMarkBaseDirty();
    psRenderAll();
}

function psAddGroup() {
    psState.groups.push({ platforms: [], merge: false });
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psRemoveGroup(gi) {
    if (gi < 0 || gi >= psState.groups.length) return;
    const removed = psState.groups.splice(gi, 1)[0];
    psToast('已删除第 ' + (gi + 1) + ' 组，组内 ' + removed.platforms.length + ' 个平台移至未启用池', 'info');
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psMoveGroup(gi, dir) {
    const target = gi + dir;
    if (target < 0 || target >= psState.groups.length) return;
    const tmp = psState.groups[gi];
    psState.groups[gi] = psState.groups[target];
    psState.groups[target] = tmp;
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psToggleGroupMerge(gi, checked) {
    const g = psState.groups[gi];
    if (!g) return;
    if (checked && g.platforms.length < 2) {
        psToast('组内至少 2 个平台才可开启合并（单平台直接作为独立组执行）', 'warn');
    }
    g.merge = !!checked;
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psMovePlatformInGroup(gi, key, dir) {
    const g = psState.groups[gi];
    if (!g) return;
    const idx = g.platforms.indexOf(key);
    const ni = idx + dir;
    if (idx === -1 || ni < 0 || ni >= g.platforms.length) return;
    const tmp = g.platforms[idx];
    g.platforms[idx] = g.platforms[ni];
    g.platforms[ni] = tmp;
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psAddPlatformToGroup(gi, key) {
    if (!key || gi < 0 || gi >= psState.groups.length) return;
    psState.groups.forEach(function (g, idx) {
        if (idx !== gi) g.platforms = g.platforms.filter(function (k) { return k !== key; });
    });
    if (psState.groups[gi].platforms.indexOf(key) === -1) {
        psState.groups[gi].platforms.push(key);
    }
    psCleanEmptyGroups();
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psMovePlatformToGroup(gi, key, targetVal) {
    if (!targetVal) return;
    if (targetVal === 'pool') {
        psState.groups.forEach(function (g) {
            g.platforms = g.platforms.filter(function (k) { return k !== key; });
        });
        psCleanEmptyGroups();
    } else {
        const tgi = parseInt(targetVal, 10);
        if (isNaN(tgi) || tgi < 0 || tgi >= psState.groups.length || tgi === gi) return;
        if (psState.groups[tgi].platforms.indexOf(key) === -1) {
            psState.groups[tgi].platforms.push(key);
        }
        psState.groups.forEach(function (g, idx) {
            if (idx !== tgi) g.platforms = g.platforms.filter(function (k) { return k !== key; });
        });
        psCleanEmptyGroups();
    }
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psEnableFromPool(key) {
    let targetVal = 'new';
    const sel = document.getElementById('ps-pool-target-group');
    if (sel && sel.value) targetVal = sel.value;
    if (targetVal === 'new') {
        psState.groups.push({ platforms: [key], merge: false });
        psToast('已将「' + psPlatformLabel(key) + '」作为新分组启用', 'success');
    } else {
        const gi = parseInt(targetVal, 10);
        if (!isNaN(gi) && gi >= 0 && gi < psState.groups.length) {
            psAddPlatformToGroup(gi, key);
            psToast('已将「' + psPlatformLabel(key) + '」加入第 ' + (gi + 1) + ' 组', 'success');
            return;
        }
        psState.groups.push({ platforms: [key], merge: false });
    }
    psMarkBaseDirty();
    psRenderGroupsOnly();
}

function psEnableAllPlatforms() {
    const enabledSet = {};
    psState.groups.forEach(function (g) { g.platforms.forEach(function (k) { enabledSet[k] = true; }); });
    PS_ALL_PLATFORMS.forEach(function (p) {
        if (!enabledSet[p.key]) {
            psState.groups.push({ platforms: [p.key], merge: false });
            enabledSet[p.key] = true;
        }
    });
    psMarkBaseDirty();
    psRenderGroupsOnly();
    psToast('已将全部内置平台加入分组末尾（保存后生效）', 'success');
}

// ==================== 类型分组列表通用操作（custom / anime） ====================
function psGetOrderList(kind) {
    return kind === 'anime' ? psState.animeGroups : psState.customOrderGroups;
}

function psMarkOrderKindDirty(kind) {
    if (kind === 'anime') psMarkTypeDirty();
    else psMarkBaseDirty();
}

function psOrderRenderKind(kind) {
    if (kind === 'anime') psRenderAnime(); else psRenderCustomOrder();
}

function psOrderAddGroup(kind) {
    psGetOrderList(kind).push([]);
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderRemoveGroup(kind, gi) {
    const list = psGetOrderList(kind);
    if (gi < 0 || gi >= list.length) return;
    list.splice(gi, 1);
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderMoveGroup(kind, gi, dir) {
    const list = psGetOrderList(kind);
    const ni = gi + dir;
    if (ni < 0 || ni >= list.length) return;
    const tmp = list[gi];
    list[gi] = list[ni];
    list[ni] = tmp;
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderMoveMember(kind, gi, key, dir) {
    const list = psGetOrderList(kind);
    if (!list[gi]) return;
    const arr = list[gi];
    const idx = arr.indexOf(key);
    const ni = idx + dir;
    if (idx === -1 || ni < 0 || ni >= arr.length) return;
    const tmp = arr[idx];
    arr[idx] = arr[ni];
    arr[ni] = tmp;
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderMoveMemberTo(kind, gi, key, targetVal) {
    if (!targetVal) return;
    const list = psGetOrderList(kind);
    const tgi = parseInt(targetVal, 10);
    if (isNaN(tgi) || tgi === gi || tgi < 0 || tgi >= list.length) return;
    if (list[tgi].indexOf(key) === -1) list[tgi].push(key);
    list.forEach(function (arr, idx) {
        if (idx !== tgi) list[idx] = arr.filter(function (k) { return k !== key; });
    });
    psState[kind === 'anime' ? 'animeGroups' : 'customOrderGroups'] = list.filter(function (arr) { return arr.length > 0; });
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderRemoveMember(kind, gi, key) {
    const list = psGetOrderList(kind);
    if (!list[gi]) return;
    list[gi] = list[gi].filter(function (k) { return k !== key; });
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psOrderAddMember(kind, gi, key) {
    const list = psGetOrderList(kind);
    if (!list[gi] || !key) return;
    list.forEach(function (arr, idx) {
        if (idx !== gi) list[idx] = arr.filter(function (k) { return k !== key; });
    });
    if (list[gi].indexOf(key) === -1) list[gi].push(key);
    psState[kind === 'anime' ? 'animeGroups' : 'customOrderGroups'] = list.filter(function (arr) { return arr.length > 0; });
    psMarkOrderKindDirty(kind);
    psOrderRenderKind(kind);
}

function psSyncCustomFromBase() {
    const s = psSerializeBase();
    psState.customOrderGroups = s.autoGroups.map(function (g) { return g.slice(); });
    psMarkBaseDirty();
    psRenderAll();
    psToast('已从当前基础分组的执行顺序生成自定义分组，可继续微调', 'success');
}

function psFillAnimeFromDefault() {
    const s = psSerializeBase();
    psState.animeGroups = s.autoGroups.map(function (g) { return g.slice(); });
    psMarkTypeDirty();
    psRenderAnime();
    psToast('已填入当前自动匹配分组作为起点，可继续调整后保存', 'success');
}

function psApplyAnimePreset(preset) {
    if (preset === 'reset') {
        psState.animeGroups = [];
        psToast('已设为「跟随默认」（ANIME_PLATFORM_ORDER 将清空）', 'success');
    } else if (preset === 'bili-baha') {
        psState.animeGroups = [['bilibili', 'bahamut'], ['dongmanguo'], ['jcy']];
        psToast('已填入「bili+baha 优先，动漫共和国/囧次元补刀」预设', 'success');
    }
    psMarkTypeDirty();
    psRenderAnime();
}

function psToggleNonAnime(key) {
    const list = (psState.nonAnimeExcluded || []).slice();
    const idx = list.indexOf(key);
    if (idx === -1) list.push(key);
    else list.splice(idx, 1);
    psState.nonAnimeExcluded = list;
    psMarkTypeDirty();
    psRenderNonAnime();
}

function psApplyNonAnimePreset(preset) {
    if (preset === 'baha') {
        psState.nonAnimeExcluded = ['bahamut', 'dongmanguo', 'jcy'];
        psToast('已选择：仅排除巴哈姆特/动漫共和国/囧次元', 'success');
    } else if (preset === 'baha-bili') {
        psState.nonAnimeExcluded = ['bilibili', 'bahamut', 'dongmanguo', 'jcy'];
        psToast('已选择：额外连 B站也排除', 'success');
    } else if (preset === 'none') {
        psState.nonAnimeExcluded = [];
        psToast('已清空排除列表：普通剧不排除任何平台', 'success');
    }
    psMarkTypeDirty();
    psRenderNonAnime();
}

function psSetUnknownMode(mode) {
    psState.unknownMode = mode === 'two-stage' ? 'two-stage' : 'all';
    psMarkTypeDirty();
    psRenderUnknownMode();
}

function psOnTypeParamInput() {
    const c = document.getElementById('ps-cache-minutes');
    const h = document.getElementById('ps-hg-concurrency');
    if (c) psState.cacheMinutes = c.value;
    if (h) psState.hgConcurrency = h.value;
    psUpdateCacheHint();
    psMarkTypeDirty();
}

function psUpdateCacheHint() {
    const hint = document.getElementById('ps-cache-minutes-hint');
    if (!hint) return;
    const n = Number(psState.cacheMinutes);
    if (!isFinite(n) || psState.cacheMinutes === '') {
        hint.textContent = '请输入 1~120 之间的整数分钟数，推荐 10~30 分钟。';
        return;
    }
    if (n <= 2) {
        hint.textContent = '当前 ' + n + ' 分钟偏短：弹幕缓存很快过期会导致频繁回源。建议调整为 10~30 分钟。';
    } else if (n < 10 || n > 30) {
        hint.textContent = '当前 ' + n + ' 分钟：可用；若想进一步减少源站请求，推荐使用 10~30 分钟。';
    } else {
        hint.textContent = '当前 ' + n + ' 分钟，处于推荐的 10~30 分钟区间，缓存利用较合理。';
    }
}

// ==================== 事件委托 ====================
function psDelegateClosest(ev, selector) {
    const t = ev.target;
    if (!t || typeof t.closest !== 'function') return null;
    return t.closest(selector);
}

function psHandleDelegatedClick(ev) {
    const sec = psDelegateClosest(ev, '#platform-section');
    if (!sec) return;
    const el = psDelegateClosest(ev, '[data-ps-act]');
    if (!el) return;
    const act = el.getAttribute('data-ps-act');
    const gi = parseInt(el.getAttribute('data-ps-gi') || '0', 10);
    const dir = parseInt(el.getAttribute('data-ps-dir') || '0', 10);
    void dir;
    const key = el.getAttribute('data-ps-key') || '';
    const kind = el.getAttribute('data-ps-kind') || 'custom';
    const preset = el.getAttribute('data-ps-preset') || '';

    if (act === 'mode-auto') psSetAutoMode(true);
    else if (act === 'mode-custom') psSetAutoMode(false);
    else if (act === 'add-group') psAddGroup();
    else if (act === 'remove-group') psRemoveGroup(gi);
    else if (act === 'move-group-up') psMoveGroup(gi, -1);
    else if (act === 'move-group-down') psMoveGroup(gi, 1);
    else if (act === 'move-platform-left') psMovePlatformInGroup(gi, key, -1);
    else if (act === 'move-platform-right') psMovePlatformInGroup(gi, key, 1);
    else if (act === 'remove-platform') psMovePlatformToGroup(gi, key, 'pool');
    else if (act === 'enable-pool') psEnableFromPool(key);
    else if (act === 'enable-all') psEnableAllPlatforms();
    else if (act === 'reload-config') psReloadConfig(false);
    else if (act === 'sync-custom') psSyncCustomFromBase();
    else if (act === 'order-add-group') psOrderAddGroup(kind);
    else if (act === 'order-remove-group') psOrderRemoveGroup(kind, gi);
    else if (act === 'order-move-group-up') psOrderMoveGroup(kind, gi, -1);
    else if (act === 'order-move-group-down') psOrderMoveGroup(kind, gi, 1);
    else if (act === 'order-member-left') psOrderMoveMember(kind, gi, key, -1);
    else if (act === 'order-member-right') psOrderMoveMember(kind, gi, key, 1);
    else if (act === 'order-remove-member') psOrderRemoveMember(kind, gi, key);
    else if (act === 'fill-anime') psFillAnimeFromDefault();
    else if (act === 'anime-preset') psApplyAnimePreset(preset);
    else if (act === 'toggle-non-anime') psToggleNonAnime(key);
    else if (act === 'non-anime-preset') psApplyNonAnimePreset(preset);
    else if (act === 'save-base') psSavePlatformSettings();
    else if (act === 'save-type') psSaveTypeSettings();
}

function psHandleDelegatedChange(ev) {
    const el = psDelegateClosest(ev, '#platform-section [data-ps-change]');
    if (!el) return;
    const changeKind = el.getAttribute('data-ps-change');
    const gi = parseInt(el.getAttribute('data-ps-gi') || '0', 10);
    const key = el.getAttribute('data-ps-key') || '';
    const listKind = el.getAttribute('data-ps-kind') || 'custom';

    if (changeKind === 'merge') {
        psToggleGroupMerge(gi, el.checked);
    } else if (changeKind === 'pill-move') {
        const v = el.value;
        el.value = '';
        if (v) psMovePlatformToGroup(gi, key, v);
    } else if (changeKind === 'pill-add') {
        const v = el.value;
        el.value = '';
        if (v) psAddPlatformToGroup(gi, v);
    } else if (changeKind === 'order-move') {
        const v = el.value;
        el.value = '';
        if (v) psOrderMoveMemberTo(listKind, gi, key, v);
    } else if (changeKind === 'order-add') {
        const v = el.value;
        el.value = '';
        if (v) psOrderAddMember(listKind, gi, v);
    } else if (changeKind === 'unknown-mode') {
        if (el.checked !== false) psSetUnknownMode(el.value);
    }
}

function psBindDelegatedEvents() {
    if (psDelegatedBound || typeof document === 'undefined' || !document.addEventListener) return;
    psDelegatedBound = true;
    document.addEventListener('click', psHandleDelegatedClick);
    document.addEventListener('change', psHandleDelegatedChange);
    document.addEventListener('input', function (ev) {
        const t = ev.target;
        if (t && (t.id === 'ps-cache-minutes' || t.id === 'ps-hg-concurrency')) psOnTypeParamInput();
    });
    document.addEventListener('dragstart', function (ev) {
        const pill = psDelegateClosest(ev, '.ps-pill[draggable="true"]');
        if (!pill) return;
        psDragData = { gi: parseInt(pill.getAttribute('data-ps-gi') || '0', 10), key: pill.getAttribute('data-ps-key') || '' };
        if (ev.dataTransfer) {
            ev.dataTransfer.effectAllowed = 'move';
            try { ev.dataTransfer.setData('text/plain', psDragData.key); } catch (e) {}
        }
        pill.classList.add('dragging');
    });
    document.addEventListener('dragend', function () {
        psDragData = null;
        if (document.querySelectorAll) {
            document.querySelectorAll('.ps-pill.dragging, .ps-group-card.is-dragover').forEach(function (el) {
                el.classList.remove('dragging', 'is-dragover');
            });
        }
    });
    document.addEventListener('dragover', function (ev) {
        if (!psDragData) return;
        const card = psDelegateClosest(ev, '[data-ps-drop-gi]');
        if (card) ev.preventDefault();
    });
    document.addEventListener('drop', function (ev) {
        if (!psDragData) return;
        const card = psDelegateClosest(ev, '[data-ps-drop-gi]');
        if (!card) return;
        ev.preventDefault();
        const targetGi = parseInt(card.getAttribute('data-ps-drop-gi') || '-1', 10);
        if (targetGi < 0 || !psState.groups[targetGi]) { psDragData = null; return; }
        const targetPill = psDelegateClosest(ev, '.ps-pill[data-ps-key]');
        const targetKey = targetPill ? targetPill.getAttribute('data-ps-key') : '';
        const srcKey = psDragData.key;
        psDragData = null;
        if (!targetKey || targetKey === srcKey) {
            psAddPlatformToGroup(targetGi, srcKey);
            return;
        }
        psState.groups.forEach(function (g, idx) {
            if (idx !== targetGi) g.platforms = g.platforms.filter(function (k) { return k !== srcKey; });
        });
        const list = psState.groups[targetGi].platforms.filter(function (k) { return k !== srcKey; });
        let idx = list.indexOf(targetKey);
        if (idx === -1) idx = list.length;
        list.splice(idx, 0, srcKey);
        psState.groups[targetGi].platforms = list;
        psCleanEmptyGroups();
        psMarkBaseDirty();
        psRenderGroupsOnly();
    });
}

psBindDelegatedEvents();

// ==================== 渲染 ====================
function psRenderModeControls() {
    const autoBtn = document.getElementById('ps-mode-auto-btn');
    const customBtn = document.getElementById('ps-mode-custom-btn');
    if (autoBtn) autoBtn.classList.toggle('active', !!psState.autoMode);
    if (customBtn) customBtn.classList.toggle('active', !psState.autoMode);
    const desc = document.getElementById('ps-mode-desc');
    if (desc) {
        desc.textContent = psState.autoMode
            ? 'auto 模式：PLATFORM_ORDER 固定保存为 auto。合并组按 MERGE_SOURCE_PAIRS 顺序先并发执行，未入合并组的启用平台再按 SOURCE_ORDER 顺序依次接在后面执行。'
            : '自定义模式：下方独立的「自动匹配分组顺序」决定 PLATFORM_ORDER（组内 & 并发，组间顺序执行），SOURCE_ORDER 仍由基础分组的启用平台与顺序决定。';
    }
    const customSection = document.getElementById('ps-custom-order-section');
    if (customSection) customSection.hidden = !!psState.autoMode;
}

function psRenderGroupsOnly() {
    psRenderGroupsList();
    psRenderPool();
    psRenderOrderPreview();
    psRenderDirtyBadges();
}

function psRenderGroupPill(key, memberIdx, groupLen, gi) {
    const label = psPlatformLabel(key);
    const isPrimary = memberIdx === 0;
    return '<div class="ps-pill" draggable="true" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '">' +
        (isPrimary && groupLen > 1 ? '<span class="ps-primary-badge">主源</span>' : '') +
        '<span class="ps-pill-name">' + psEsc(label) + '</span>' +
        '<span class="ps-pill-key">' + psEsc(key) + '</span>' +
        '<button type="button" class="ps-pill-btn" title="组内左移" data-ps-act="move-platform-left" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '"' + (memberIdx === 0 ? ' disabled' : '') + '>' + psIcon('chevron-left') + '</button>' +
        '<button type="button" class="ps-pill-btn" title="组内右移" data-ps-act="move-platform-right" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '"' + (memberIdx === groupLen - 1 ? ' disabled' : '') + '>' + psIcon('chevron-right') + '</button>' +
        '<select class="ps-pill-select" title="移动到其他组或移出" aria-label="移动平台分组" data-ps-change="pill-move" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '">' +
        '<option value="">移至…</option>' +
        (gi > 0 ? '<option value="' + (gi - 1) + '">上一组（第' + gi + '组）</option>' : '') +
        (gi < psState.groups.length - 1 ? '<option value="' + (gi + 1) + '">下一组（第' + (gi + 2) + '组）</option>' : '') +
        '<option value="pool">移出分组（停用）</option>' +
        '</select>' +
        '<button type="button" class="ps-pill-btn" title="移出分组（停用）" data-ps-act="remove-platform" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '">' + psIcon('x') + '</button>' +
        '</div>';
}

function psRenderGroupsList() {
    const box = document.getElementById('ps-groups-list');
    if (!box) return;
    if (!psState.groups.length) {
        box.innerHTML = '<div class="hm-note" style="padding:14px;border:1px dashed var(--theme-border);border-radius:12px;">暂无启用的基础分组，请点击下方「新建分组」或从「未启用平台」池加回平台。</div>';
        return;
    }
    let html = '';
    psState.groups.forEach(function (g, gi) {
        const len = g.platforms.length;
        const mergeChecked = g.merge && len > 1 ? ' checked' : '';
        const stateDesc = g.merge && len > 1 ? '组内并发合并' : (len > 1 ? '不合并（按组内顺序逐个执行）' : '独立平台组');
        html += '<div class="ps-group-card" data-ps-drop-gi="' + gi + '">' +
            '<div class="ps-group-head">' +
            '<div class="ps-group-title">' +
            '<span class="ps-group-num">第 ' + (gi + 1) + ' 组</span>' +
            '<span class="hm-note">' + stateDesc + '</span>' +
            '</div>' +
            '<div class="ps-group-tools">' +
            '<label class="ps-merge-label" title="开启后该组写入 MERGE_SOURCE_PAIRS（组内平台并发请求并合并弹幕）；关闭则保留平台位置但不写合并组">' +
            '<input type="checkbox" data-ps-change="merge" data-ps-gi="' + gi + '"' + mergeChecked + (len < 2 ? ' disabled' : '') + '> 合并' +
            '</label>' +
            '<button type="button" class="ps-icon-btn" title="整组上移" data-ps-act="move-group-up" data-ps-gi="' + gi + '"' + (gi === 0 ? ' disabled' : '') + '>' + psIcon('chevron-up') + '</button>' +
            '<button type="button" class="ps-icon-btn" title="整组下移" data-ps-act="move-group-down" data-ps-gi="' + gi + '"' + (gi === psState.groups.length - 1 ? ' disabled' : '') + '>' + psIcon('chevron-down') + '</button>' +
            '<button type="button" class="ps-icon-btn danger" title="删除该组（组内平台移至未启用池）" data-ps-act="remove-group" data-ps-gi="' + gi + '">' + psIcon('trash-2') + '</button>' +
            '</div></div>' +
            '<div class="ps-group-members">';
        if (!len) {
            html += '<span class="ps-group-empty-tip">空分组：请从下方添加平台，保存时将自动清理</span>';
        } else {
            g.platforms.forEach(function (key, mi) {
                html += psRenderGroupPill(key, mi, len, gi);
            });
        }
        html += '</div><div class="ps-group-add-row">' +
            '<span class="hm-note">添加/移入平台：</span>' +
            '<select class="ps-mini-select" data-ps-change="pill-add" data-ps-gi="' + gi + '">' +
            '<option value="">选择平台加入本组…</option>';
        PS_ALL_PLATFORMS.forEach(function (p) {
            html += '<option value="' + psEsc(p.key) + '">' + psEsc(p.name) + ' (' + psEsc(p.key) + ')</option>';
        });
        html += '</select></div></div>';
    });
    box.innerHTML = html;
}

function psRenderPool() {
    const box = document.getElementById('ps-disabled-pool');
    const sel = document.getElementById('ps-pool-target-group');
    const countEl = document.getElementById('ps-pool-count');
    const enabledSet = {};
    psState.groups.forEach(function (g) { g.platforms.forEach(function (k) { enabledSet[k] = true; }); });
    const pool = PS_ALL_PLATFORMS.filter(function (p) { return !enabledSet[p.key]; });
    if (countEl) countEl.textContent = String(pool.length);

    if (sel) {
        const cur = sel.value || 'new';
        let opts = '<option value="new">作为独立新分组加到最后</option>';
        psState.groups.forEach(function (g, gi) {
            opts += '<option value="' + gi + '">加入第 ' + (gi + 1) + ' 组</option>';
        });
        sel.innerHTML = opts;
        sel.value = (cur === 'new' || (parseInt(cur, 10) >= 0 && parseInt(cur, 10) < psState.groups.length)) ? cur : 'new';
    }

    if (!box) return;
    if (!pool.length) {
        box.innerHTML = '<span class="hm-note">全部 14 个内置平台均已启用。从上方组内点 × 或「移出分组」后可在此一键加回。</span>';
        return;
    }
    let html = '';
    pool.forEach(function (p) {
        html += '<span class="ps-pool-chip">' +
            '<span>' + psEsc(p.name) + '</span><span class="hm-note">' + psEsc(p.key) + '</span>' +
            '<button type="button" class="ps-add-chip-btn" data-ps-act="enable-pool" data-ps-key="' + psEsc(p.key) + '">' + psIcon('plus') + ' 启用</button>' +
            '</span>';
    });
    box.innerHTML = html;
}

function psRenderOrderPreview() {
    const s = psSerializeBase();
    const chainEl = document.getElementById('ps-order-preview');
    const groupsToShow = psState.autoMode ? s.autoGroups : s.customClean;
    if (chainEl) {
        if (!groupsToShow.length) {
            chainEl.innerHTML = '<span class="hm-note">暂无可执行分组（请先启用平台）</span>';
        } else {
            let html = '';
            groupsToShow.forEach(function (g, idx) {
                if (idx > 0) html += '<span class="ps-chain-arrow" title="上一组未命中后按顺序继续">→</span>';
                html += '<span class="ps-chain-step ' + (g.length > 1 ? 'is-concurrent' : '') + '" title="' + (g.length > 1 ? '组内并发请求' : '单源请求') + '">' +
                    psEsc(g.map(function (k) { return psPlatformLabel(k); }).join(' + ')) +
                    '</span>';
            });
            chainEl.innerHTML = html;
        }
    }
    const poEl = document.getElementById('ps-platform-order-code');
    if (poEl) poEl.textContent = s.platformOrder;
    const soEl = document.getElementById('ps-source-order-code');
    if (soEl) soEl.textContent = s.sourceOrder || '（空）';
    const mpEl = document.getElementById('ps-merge-pairs-code');
    if (mpEl) mpEl.textContent = s.mergePairs || '（空：不合并任何组）';
}

function psRenderOrderGroupCard(kind, g, gi, total) {
    const len = g.length;
    let html = '<div class="ps-group-card is-compact"><div class="ps-group-head">' +
        '<div class="ps-group-title"><span class="ps-group-num">' + (gi + 1) + '</span><span class="hm-note">' +
        (len > 1 ? '组内 & 并发' : '单源顺序执行') + '</span></div>' +
        '<div class="ps-group-tools">' +
        '<button type="button" class="ps-icon-btn" title="上移本组" data-ps-act="order-move-group-up" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '"' + (gi === 0 ? ' disabled' : '') + '>' + psIcon('chevron-up') + '</button>' +
        '<button type="button" class="ps-icon-btn" title="下移本组" data-ps-act="order-move-group-down" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '"' + (gi === total - 1 ? ' disabled' : '') + '>' + psIcon('chevron-down') + '</button>' +
        '<button type="button" class="ps-icon-btn danger" title="删除此分组（不影响平台是否启用）" data-ps-act="order-remove-group" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '">' + psIcon('trash-2') + '</button>' +
        '</div></div><div class="ps-group-members">';
    if (!len) {
        html += '<span class="ps-group-empty-tip">空组将在保存时自动清理</span>';
    } else {
        g.forEach(function (key, mi) {
            const isMain = kind === 'anime' && mi === 0 && len > 1;
            html += '<div class="ps-pill">' +
                (isMain ? '<span class="ps-primary-badge">优先</span>' : '') +
                '<span class="ps-pill-name">' + psEsc(psPlatformLabel(key)) + '</span>' +
                '<span class="ps-pill-key">' + psEsc(key) + '</span>' +
                '<button type="button" class="ps-pill-btn" title="左移" data-ps-act="order-member-left" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '"' + (mi === 0 ? ' disabled' : '') + '>' + psIcon('chevron-left') + '</button>' +
                '<button type="button" class="ps-pill-btn" title="右移" data-ps-act="order-member-right" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '"' + (mi === len - 1 ? ' disabled' : '') + '>' + psIcon('chevron-right') + '</button>' +
                '<select class="ps-pill-select" title="移到其它组" data-ps-change="order-move" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '">' +
                '<option value="">移至…</option>' +
                (gi > 0 ? '<option value="' + (gi - 1) + '">上一组</option>' : '') +
                (gi < total - 1 ? '<option value="' + (gi + 1) + '">下一组</option>' : '') +
                '</select>' +
                '<button type="button" class="ps-pill-btn" title="从本顺序组移除" data-ps-act="order-remove-member" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '" data-ps-key="' + psEsc(key) + '">' + psIcon('x') + '</button>' +
                '</div>';
        });
    }
    html += '</div><div class="ps-group-add-row">' +
        '<span class="hm-note">加入平台：</span>' +
        '<select class="ps-mini-select" data-ps-change="order-add" data-ps-kind="' + kind + '" data-ps-gi="' + gi + '">' +
        '<option value="">选择平台加入本组…</option>';
    PS_ALL_PLATFORMS.forEach(function (p) {
        html += '<option value="' + psEsc(p.key) + '">' + psEsc(p.name) + ' (' + psEsc(p.key) + ')</option>';
    });
    html += '</select></div></div>';
    return html;
}

function psRenderCustomOrder() {
    const box = document.getElementById('ps-custom-order-list');
    if (!box) return;
    if (!psState.customOrderGroups.length) {
        box.innerHTML = '<div class="hm-note" style="padding:10px;">暂无自定义顺序组，点击下方「新建匹配组」或「从当前基础分组同步」。</div>';
        return;
    }
    let html = '';
    psState.customOrderGroups.forEach(function (g, gi) {
        html += psRenderOrderGroupCard('custom', g, gi, psState.customOrderGroups.length);
    });
    box.innerHTML = html;
}

function psRenderAnime() {
    const tag = document.getElementById('ps-anime-status-tag');
    const note = document.getElementById('ps-anime-default-note');
    const box = document.getElementById('ps-anime-groups');
    const code = document.getElementById('ps-anime-code');
    const clean = psCleanGroupList(psState.animeGroups, null);
    const isEmpty = clean.length === 0;
    if (tag) tag.textContent = isEmpty ? '当前跟随默认自动匹配分组' : '自定义动漫分组顺序';
    if (note) note.hidden = !isEmpty;
    if (code) code.textContent = psSerializeAnimeGroups() || '（留空：跟随默认）';
    if (!box) return;
    if (isEmpty) {
        box.hidden = true;
        box.innerHTML = '';
        return;
    }
    box.hidden = false;
    let html = '';
    clean.forEach(function (g, gi) {
        html += psRenderOrderGroupCard('anime', g, gi, clean.length);
    });
    box.innerHTML = html;
}

function psRenderNonAnime() {
    const box = document.getElementById('ps-non-anime-chips');
    const code = document.getElementById('ps-non-anime-code');
    if (code) code.textContent = psSerializeNonAnime() || '（空：不排除任何平台）';
    if (!box) return;
    const excludedSet = {};
    (psState.nonAnimeExcluded || []).forEach(function (k) { excludedSet[k] = true; });
    let html = '';
    PS_ALL_PLATFORMS.forEach(function (p) {
        const excluded = !!excludedSet[p.key];
        html += '<button type="button" class="ps-filter-chip ' + (excluded ? 'is-excluded' : 'is-included') + '" aria-pressed="' + (excluded ? 'false' : 'true') + '" ' +
            'title="' + (excluded ? '普通剧已排除（点击取消排除）' : '普通剧正常搜索（点击排除）') + '" ' +
            'data-ps-act="toggle-non-anime" data-ps-key="' + psEsc(p.key) + '">' +
            psIcon(excluded ? 'x-circle' : 'check-circle') +
            '<span class="ps-chip-label">' + psEsc(p.name) + '</span>' +
            '<span style="font-size:11px;opacity:0.78;">' + (excluded ? '排除' : '搜索') + '</span>' +
            '</button>';
    });
    box.innerHTML = html;
}

function psRenderUnknownMode() {
    const isTwo = psState.unknownMode === 'two-stage';
    const allRadio = document.getElementById('ps-unknown-all-radio');
    const twoRadio = document.getElementById('ps-unknown-two-stage-radio');
    if (allRadio) allRadio.checked = !isTwo;
    if (twoRadio) twoRadio.checked = isTwo;
    const allCard = document.getElementById('ps-unknown-card-all');
    const twoCard = document.getElementById('ps-unknown-card-two-stage');
    if (allCard) allCard.classList.toggle('is-active', !isTwo);
    if (twoCard) twoCard.classList.toggle('is-active', isTwo);
}

function psRenderTypeParams() {
    const c = document.getElementById('ps-cache-minutes');
    const h = document.getElementById('ps-hg-concurrency');
    if (c && document.activeElement !== c) c.value = psState.cacheMinutes;
    if (h && document.activeElement !== h) h.value = psState.hgConcurrency;
    psUpdateCacheHint();
}

function psRenderAll() {
    try {
        psRenderDirtyBadges();
        psRenderModeControls();
        psRenderGroupsList();
        psRenderPool();
        psRenderOrderPreview();
        psRenderCustomOrder();
        psRenderAnime();
        psRenderNonAnime();
        psRenderUnknownMode();
        psRenderTypeParams();
        psRenderPermissionBanner();
    } catch (e) {
        console.error('平台策略界面渲染失败:', e);
    }
}`;
