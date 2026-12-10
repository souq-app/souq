/* =========================================================
   سوق — طبقة الترجمة (i18n)
   الواجهة مكتوبة بالعربي، وهذه الطبقة تترجم ما يُعرض على الشاشة للإنجليزية
   (نصوص + placeholder + aria-label + title) وتقلب الاتجاه إلى LTR.
   - EN_DICT: ترجمة حرفية للنص الكامل
   - EN_RULES: أنماط للنصوص المتغيرة (أرقام، أحياء، أسماء)
   - المحتوى اللي يكتبه المستخدم ما ينترجم (يبقى زي ما كتبه)
   ========================================================= */
const LANG = (() => {
  try { return JSON.parse(localStorage.getItem('souq_state_v2'))?.settings?.lang || 'ar'; } catch { return 'ar'; }
})();
const IS_EN = LANG === 'en';
document.documentElement.lang = IS_EN ? 'en' : 'ar';
document.documentElement.dir = IS_EN ? 'ltr' : 'rtl';

const EN_DICT = new Map();
const EN_RULES = [];
const I18N_MISSING = new Set();
const AR_RE = /[؀-ۿ]/;

/* أسماء علم مشتركة (أحياء، أقسام، حالات، أشخاص) — تُستخدم داخل الأنماط */
const EN_NOUNS = new Map();
const noun = s => EN_NOUNS.get(s) ?? EN_DICT.get(s) ?? s;
const nounsIn = s => {
  let out = s;
  [...EN_NOUNS.keys()].sort((a, b) => b.length - a.length).forEach(k => { if (out.includes(k)) out = out.split(k).join(EN_NOUNS.get(k)); });
  return out;
};

function i18nLookup(core) {
  if (EN_DICT.has(core)) return EN_DICT.get(core);
  if (EN_NOUNS.has(core)) return EN_NOUNS.get(core);
  for (const [re, fn] of EN_RULES) {
    const m = core.match(re);
    if (m) { const r = fn(m); if (r != null) return r; }
  }
  return null;
}
/* بحث أعمق: يشيل الرموز من الأطراف، ويقسم على « · » و«، » و« — » */
function lookupDeep(core, depth = 0) {
  if (!AR_RE.test(core)) return core;
  let r = i18nLookup(core);
  if (r != null) return r;
  const m = core.match(/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u);
  if (m && m[2] && m[2] !== core) { const x = i18nLookup(m[2]); if (x != null) return m[1] + x + m[3]; }
  if (depth > 2) return null;
  for (const sep of [' · ', '، ', ' — ', ': ']) {
    if (!core.includes(sep)) continue;
    const parts = core.split(sep).map(x => (x.trim() ? lookupDeep(x.trim(), depth + 1) : x));
    if (parts.every(x => x != null)) return parts.join(sep === '، ' ? ', ' : sep);
  }
  return null;
}
/* يترجم نص؛ يحافظ على المسافات والرموز/الإيموجي في الأطراف */
function T(s) {
  if (!IS_EN || s == null) return s;
  s = String(s);
  if (!AR_RE.test(s)) return s;
  const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
  const core = s.trim().replace(/\s+/g, ' ');
  const r = lookupDeep(core);
  if (r == null) { I18N_MISSING.add(core); return s; }
  return lead + r.replace(/،/g, ',') + trail;
}
window.T = T;

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SVG', 'svg', 'path']);
function trNode(node) {
  if (node.nodeType === 3) {
    const p = node.parentNode;
    if (!p || SKIP_TAGS.has(p.nodeName) || p.closest?.('[data-raw]')) return;
    const v = node.nodeValue;
    if (AR_RE.test(v)) { const t = T(v); if (t !== v) node.nodeValue = t; }
    return;
  }
  if (node.nodeType !== 1 || SKIP_TAGS.has(node.nodeName)) return;
  if (node.closest?.('[data-raw]')) return;
  for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
    const v = node.getAttribute(a);
    if (v && AR_RE.test(v)) node.setAttribute(a, T(v));
  }
  if (node.tagName === 'INPUT' && /^(button|submit)$/.test(node.type) && AR_RE.test(node.value)) node.value = T(node.value);
  const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) trNode(n);
    else if (n.attributes.length) for (const a of ['placeholder', 'aria-label', 'title', 'alt']) {
      const v = n.getAttribute(a);
      if (v && AR_RE.test(v) && !n.closest('[data-raw]')) n.setAttribute(a, T(v));
    }
  }
}
if (IS_EN) {
  new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') trNode(m.target);
      else if (m.type === 'attributes') {
        const el = m.target, v = el.getAttribute(m.attributeName);
        if (v && AR_RE.test(v) && !el.closest('[data-raw]')) { const t = T(v); if (t !== v) el.setAttribute(m.attributeName, t); }
      }
      else m.addedNodes.forEach(trNode);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
  document.addEventListener('DOMContentLoaded', () => { document.title = T(document.title); trNode(document.body); });
}

/* ── فهم البحث بالإنجليزي: نحوّل الكلمات الإنجليزية لمقابلها العربي قبل محرك الفهم ── */
const EN_QUERY = [];
function enQueryToAr(text) {
  if (!IS_EN || !/[a-z]/i.test(text)) return text;
  let t = ' ' + String(text).toLowerCase().replace(/[’']/g, '') + ' ';
  for (const [re, ar] of EN_QUERY) t = t.replace(re, ar);
  return t.replace(/\s+/g, ' ').trim();
}
window.enQueryToAr = enQueryToAr;
