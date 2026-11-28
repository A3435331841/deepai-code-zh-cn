// 由 dict*.tsv 生成 preload 注入脚本 zh-cn.js
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
const out = process.argv[3];

const files = fs.readdirSync(dir).filter((f) => /^dict.*\.tsv$/.test(f)).sort();
const map = {};
let dup = 0;
for (const f of files) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/);
  for (const line of lines) {
    if (!line || !line.includes('\t')) continue;
    const i = line.indexOf('\t');
    const en = line.slice(0, i);
    const zh = line.slice(i + 1);
    if (!en || !zh) continue;
    if (map[en] && map[en] !== zh) { dup++; }
    map[en] = zh;
  }
}
console.error('dictionary entries:', Object.keys(map).length, 'conflicts:', dup);

const rulesSrc = String.raw`
const RULES = [
  [/^(\d+)\s+files?$/i, '$1 个文件'],
  [/^(\d+)\s+models?$/i, '$1 个模型'],
  [/^(\d+)\s*models?$/i, '$1 个模型'],
  [/^(\d+)\s+clients?$/i, '$1 个客户端'],
  [/^(\d+(?:\.\d+)?)\s+Theos\s*\/\s*request$/i, '$1 Theos/请求'],
  [/^Checked\s+(.+)$/i, '检查于 $1'],
  [/^Daily allowance:\s*(.+)$/i, '每日额度：$1'],
  [/^(\d+)%\s*left$/i, '剩余 $1%'],
  [/^Thread: Jump: (\d+)$/i, '对话：跳转到 $1'],
  [/^Model Picker: Jump: (\d+)$/i, '模型选择器：跳转到 $1'],
  [/^(\d+)\s+models?$/i, '$1 个模型'],
  [/^Saved to your DeepAI account\s*·\s*(.+)$/i, '保存在你的 DeepAI 账号 · $1'],
  [/^(\d+)\s+days?$/i, '$1 天'],
  [/^(\d+)\s+hours?$/i, '$1 小时'],
  [/^Authenticated\s*·\s*(.+)$/i, '已认证 · $1'],
  [/^Not authenticated$/i, '未认证'],
  [/^Sign in$/i, '登录'],
  [/^Not available on this server:\s*(.+)$/i, '此服务器不可用：$1'],
  [/^(.+):\s*Open\s+(.+)$/i, '$1：打开$2'],
  [/^(\d+)\s+changes?$/i, '$1 处变更'],
  [/^(\d+)\s+comments?$/i, '$1 条评论'],
  [/^(\d+)\s+checks?$/i, '$1 项检查'],
  [/^(\d+)\s+projects?$/i, '$1 个项目'],
  [/^(\d+)\s+threads?$/i, '$1 个会话'],
  [/^(\d+)\s+tasks?$/i, '$1 个任务'],
  [/^(\d+)\s+lines?$/i, '$1 行'],
  [/^(\d+)\s+of\s+(\d+)$/i, '$1 / $2'],
  [/^(\d+)\s+seconds?\s+ago$/i, '$1 秒前'],
  [/^(\d+)\s+minutes?\s+ago$/i, '$1 分钟前'],
  [/^(\d+)\s+hours?\s+ago$/i, '$1 小时前'],
  [/^(\d+)\s+days?\s+ago$/i, '$1 天前'],
  [/^just now$/i, '刚刚'],
  [/^in\s+(\d+)\s+seconds?$/i, '$1 秒后'],
  [/^in\s+(\d+)\s+minutes?$/i, '$1 分钟后'],
  [/^in\s+(\d+)\s+hours?$/i, '$1 小时后'],
  [/^(\d+)\s+min$/i, '$1 分钟'],
  [/^(\d+)\s+h$/i, '$1 小时'],
  [/^(\d+)\s+Theos\s+left$/i, '剩余 $1 Theos'],
  [/^(\d+)\s+credits?\s+left$/i, '剩余 $1 额度'],
  [/^(\d+)\s+days?\s+left$/i, '剩余 $1 天'],
  [/^(\d+)\s+hours?\s+left$/i, '剩余 $1 小时'],
  [/^(\d+)\s+minutes?\s+left$/i, '剩余 $1 分钟'],
  [/^(\d+)\s+seconds?\s+left$/i, '剩余 $1 秒'],
  [/^(\d+)d\s*(\d+)h$/i, '$1 天 $2 小时'],
  [/^(\d+)h\s*(\d+)m$/i, '$1 小时 $2 分'],
  [/^(\d+)m\s*(\d+)s$/i, '$1 分 $2 秒'],
  [/^(\d+)d$/i, '$1 天'],
  [/^(\d+)h$/i, '$1 小时'],
  [/^(\d+)m$/i, '$1 分钟'],
  [/^(\d+)\s+reset credits?\s+banked$/i, '已存 $1 次重置额度'],
];
`;

const script = String.raw`// DeepAI Code 简体中文界面注入层（由汉化包生成，勿手改）
;(function () {
  if (window.__deepaiZhInstalled) return;
  window.__deepaiZhInstalled = true;
  var MAP = ${JSON.stringify(map)};
${rulesSrc}
  var REV = {};
  Object.keys(MAP).forEach(function (k) { var v = MAP[k]; if (v && !REV[v]) REV[v] = k; });
  function unzh(s) { return (REV[s] || s); }
  var SKIP_SELECTOR = 'pre,code,textarea,input,script,style,noscript,.xterm,.monaco-editor,[contenteditable=true],[data-zh-skip]';
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

  function translate(raw) {
    if (!raw) return null;
    var hit = MAP[raw];
    if (hit) return hit;
    var norm = raw.replace(/[\u2018\u2019]/g, "'");
    if (norm !== raw && MAP[norm]) return MAP[norm];
    if (/[\u4e00-\u9fa5]s$/.test(raw)) return raw.slice(0, -1);
    if (/^[A-Za-z][A-Za-z0-9 \-&/'.]*[a-z]s$/.test(raw)) {
      var sing = MAP[raw.slice(0, -1)];
      if (sing) return sing;
      var singCap = MAP[raw.slice(0, -2)];
      if (singCap) return singCap;
    }
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(raw)) return raw.replace(RULES[i][0], RULES[i][1]);
      if (norm !== raw && RULES[i][0].test(norm)) return norm.replace(RULES[i][0], RULES[i][1]);
    }
    var ci = raw.lastIndexOf(': ');
    if (ci > 0) {
      var subZh = translate(raw.slice(0, ci));
      var rest = raw.slice(ci + 2);
      if (subZh) {
        var restZh = translate(rest);
        return subZh + '：' + (restZh || rest);
      }
    }
    return null;
  }

  function shouldSkip(node) {
    var el = node.parentElement;
    if (!el) return false;
    try { if (el.closest(SKIP_SELECTOR)) return true; } catch (e) {}
    return false;
  }

  function doTextNode(node) {
    var t = node.nodeValue;
    if (!t) return;
    var raw = t.trim();
    if (!raw || !/[A-Za-z\u4e00-\u9fa5]/.test(raw)) return;
    var par = node.parentElement;
    if (par && par.children.length === 0 && par.childNodes.length > 1) {
      if (combine(par, par.childNodes)) return;
    }
    if (/^(s|S)$/.test(raw)) {
      var prev = node.previousSibling;
      if (prev && prev.nodeType === 3 && /[\u4e00-\u9fa5]$/.test((prev.nodeValue || '').trim())) {
        node.nodeValue = '';
        return;
      }
    }
    if (/^[A-Za-z]$/.test(raw)) return;
    if (isBrandFragment(node)) return;
    if (shouldSkip(node)) return;
    var zh = translate(raw);
    if (zh === null || zh === raw) return;
    var lead = (t.match(/^\s*/) || [''])[0];
    var trail = (t.match(/\s*$/) || [''])[0];
    node.nodeValue = lead + zh + trail;
  }

  function doAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.parentElement && el.parentElement.closest && el.parentElement.closest(SKIP_SELECTOR)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (!v) continue;
      var raw = v.trim();
      if (!/[A-Za-z]/.test(raw)) continue;
      var zh = translate(raw);
      if (zh && zh !== raw) el.setAttribute(ATTRS[i], zh);
    }
  }

  function isBrandFragment(node) {
    var v = (node.nodeValue || '').trim();
    if (v !== 'Code' && v !== '代码' && v !== 'DeepAI') return false;
    var el = node.parentElement;
    for (var i = 0; i < 4 && el; i++, el = el.parentElement) {
      var t = (el.textContent || '').replace(/\s+/g, '');
      if (t.indexOf('DeepAI') !== -1 && t.length <= 16) return true;
    }
    return false;
  }

  function combine(el, kids) {
    var parts = [];
    for (var i = 0; i < kids.length; i++) {
      var t = (kids[i].nodeValue || '').trim();
      if (!t) continue;
      parts.push(unzh(t));
    }
    if (parts.length < 2) return false;
    var orig = parts.join(' ');
    var zh = translate(orig);
    if (!zh) { orig = parts.join(''); zh = translate(orig); }
    if (!zh || zh === orig) return false;
    el.textContent = zh;
    return true;
  }

  function walkEl(el) {
    if (!el || el.nodeType !== 1) return;
    doAttrs(el);
    var skipSelf = false;
    try { skipSelf = el.matches(SKIP_SELECTOR); } catch (e) {}
    if (skipSelf) return;
    if (el.closest && el.closest(SKIP_SELECTOR)) return;
    var kids = el.childNodes;
    if (el.children.length === 0) {
      if (kids.length > 1 && combine(el, kids)) return;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].nodeType === 3) doTextNode(kids[i]);
      }
      return;
    }
    if (kids.length > 1) {
      var textCount = 0;
      for (var q = 0; q < kids.length; q++) if (kids[q].nodeType === 3 && kids[q].nodeValue.trim()) textCount++;
      if (textCount > 1) combine(el, kids);
    }
    for (var j = 0; j < kids.length; j++) {
      var c = kids[j];
      if (c.nodeType === 3) doTextNode(c);
      else if (c.nodeType === 1) walkEl(c);
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doTextNode(root); return; }
    if (root.nodeType === 9) { walkEl(document.documentElement); return; }
    if (root.nodeType === 1) { walkEl(root); return; }
    if (root.nodeType === 11) {
      for (var i = 0; i < root.childNodes.length; i++) walk(root.childNodes[i]);
    }
  }

  var queued = new Set();
  var roots = new Set();
  var scheduled = false;
  function flush() {
    scheduled = false;
    var rootList = Array.from(roots);
    roots.clear();
    for (var k = 0; k < rootList.length; k++) {
      var rn = rootList[k];
      if (rn && rn.isConnected) walk(rn);
    }
    var items = Array.from(queued);
    queued.clear();
    for (var i = 0; i < items.length; i++) {
      var n = items[i];
      if (!n || !n.isConnected) continue;
      if (n.nodeType === 3) doTextNode(n); else if (n.nodeType === 1) doAttrs(n);
    }
  }
  function schedule(n, isRoot) {
    if (isRoot && n) roots.add(n); else if (n) queued.add(n);
    if (scheduled) return;
    scheduled = true;
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(flush);
    else setTimeout(flush, 16);
  }

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === 'childList') {
        for (var j = 0; j < r.addedNodes.length; j++) schedule(r.addedNodes[j], true);
      } else if (r.type === 'characterData') {
        schedule(r.target, false);
      } else if (r.type === 'attributes') {
        schedule(r.target, false);
      }
    }
  });

  function boot() {
    try {
      walk(document.body || document.documentElement);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS
      });
      if (document.title) {
        var tz = translate(document.title.trim());
        if (tz) document.title = tz;
      }
      document.documentElement.setAttribute('data-zh-ready', '1');
    } catch (e) {
      try {
        document.documentElement.setAttribute('data-zh-err', String((e && e.message) || e));
      } catch (e2) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
    setTimeout(function () { if (document.body) { try { observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); document.documentElement.setAttribute('data-zh-ready', '2'); } catch (e) {} } }, 1200);
  } else {
    boot();
  }
})();
`;

fs.writeFileSync(out, script, 'utf8');
console.error('written:', out, (script.length / 1024).toFixed(1) + 'KB');
