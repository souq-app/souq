/* =========================================================
   سوق — مزايا مستوحاة من حراج ومستعمل
   - صفحة البائع + متابعة + تقييمات
   - الإبلاغ عن إعلان + نصائح الأمان
   - وسوم الإعلان (القسم ← الماركة ← الموديل) + مواصفات السيارات
   - سعر الشراء الأصلي ونسبة التوفير
   - تحديث الإعلان (يرجع لأول القائمة مرة كل 24 ساعة)
   - عدد الإعلانات لكل قسم + قسم «مطلوب» لطلبات المشترين
   يُحمّل قبل app.js — الدوال تُستدعى وقت التشغيل فقط
   ========================================================= */

/* ── أدوات ── */
const hashStr = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const BUMP_MS = 24 * 3600e3;

/* ── شجرة الأقسام: الوسوم، الرئيسية، الفلاتر ── */
function tagsHTML(l) {
  const parts = [[T(catById(l.cat).name), { cat: l.cat }]];
  if (l.brand) parts.push([brandName(l.cat, l.brand), { cat: l.cat, brand: l.brand }]);
  if (l.model) parts.push([modelName(l.cat, l.brand, l.model), { cat: l.cat, brand: l.brand, model: l.model }]);
  if (l.year) parts.push([String(l.year), { cat: l.cat, brand: l.brand, model: l.model, year: l.year }]);
  return `<nav class="d-tags" aria-label="${T('التصنيف')}" data-raw>${parts.map(([label, p], i) =>
    `${i ? `<span class="sep">${icon(IS_EN ? 'chev' : 'chevL', 'xs')}</span>` : ''}<button class="d-tag" data-action="tax-go" data-cat="${p.cat}" data-brand="${p.brand || ''}" data-model="${p.model || ''}" data-year="${p.year || ''}">${esc(label)}</button>`).join('')}</nav>`;
}
function homeSubHTML() {
  const tx = taxoOf(ui.cat); if (!tx) return '';
  const pool = active().filter(l => l.cat === ui.cat);
  const chip = (act, v, label, n, on) => `<button class="chip sm ${on ? 'on' : ''} ${n === 0 ? 'dim' : ''}" data-action="${act}" data-v="${v}">${esc(label)}${n ? ` <span class="cnt num">${n}</span>` : ''}</button>`;
  const brands = tx.brands.map(b => [b, pool.filter(l => l.brand === b.id).length]).sort((a, b) => b[1] - a[1]);
  let h = `<div class="sub-lvl" data-raw><span class="sub-h">${T(tx.level1)}</span><div class="chips sub">${chip('sub-brand', '', T('الكل'), pool.length, !ui.brand)}${brands.map(([b, n]) => chip('sub-brand', b.id, tn(b.n), n, ui.brand === b.id)).join('')}</div></div>`;
  if (ui.brand) {
    const b = taxoBrand(ui.cat, ui.brand), bp = pool.filter(l => l.brand === ui.brand);
    h += `<div class="sub-lvl lvl2" data-raw><span class="sub-h">${T(tx.level2)}</span><div class="chips sub">${chip('sub-model', '', T('الكل'), bp.length, !ui.model)}${b.models.map(m => chip('sub-model', m[0], IS_EN ? m[2] : m[1], bp.filter(l => l.model === m[0]).length, ui.model === m[0])).join('')}</div></div>`;
  }
  if (tx.years) {
    const yp = pool.filter(l => (!ui.brand || l.brand === ui.brand) && (!ui.model || l.model === ui.model));
    const ys = [...new Set(yp.map(l => l.year).filter(Boolean))].sort((a, b) => b - a);
    if (ys.length) h += `<div class="sub-lvl lvl3" data-raw><span class="sub-h">${T('السنة')}</span><div class="chips sub">${chip('sub-year', '', T('الكل'), 0, !ui.year)}${ys.map(y => chip('sub-year', y, String(y), yp.filter(l => l.year === y).length, ui.year === y)).join('')}</div></div>`;
  }
  return h;
}
const homeSubFilter = l => (!ui.brand || l.brand === ui.brand) && (!ui.model || l.model === ui.model) && (!ui.year || l.year === ui.year);
const homePathTitle = () => [T(catById(ui.cat).name), ui.brand && brandName(ui.cat, ui.brand), ui.model && modelName(ui.cat, ui.brand, ui.model), ui.year].filter(Boolean).join(' · ');

function taxoFilterHTML(f) {
  const tx = taxoOf(f.cat); if (!tx) return '';
  const chip = (k, v, label, on) => `<button type="button" class="chip sm ${on ? 'on' : ''}" data-fk="${k}" data-fv="${v}" data-raw>${esc(label)}</button>`;
  let h = `<div class="f-grp tx-grp"><h4>${T(tx.level1)}</h4><div class="wrap-opts">${chip('brand', '', T('الكل'), !f.brand)}${tx.brands.map(b => chip('brand', b.id, tn(b.n), f.brand === b.id)).join('')}</div></div>`;
  if (f.brand) h += `<div class="f-grp tx-grp"><h4>${T(tx.level2)} · ${esc(brandName(f.cat, f.brand))}</h4><div class="wrap-opts">${chip('model', '', T('الكل'), !f.model)}${taxoBrand(f.cat, f.brand).models.map(m => chip('model', m[0], IS_EN ? m[2] : m[1], f.model === m[0])).join('')}</div></div>`;
  if (tx.years) {
    const opt = (sel, ph) => `<option value="">${T(ph)}</option>${YEARS.map(y => `<option ${sel === y ? 'selected' : ''}>${y}</option>`).join('')}`;
    h += `<div class="f-grp tx-grp"><h4>${T('سنة الصنع')}</h4><div class="f-price"><select class="input num" name="yearMin">${opt(f.yearMin, 'من')}</select><span>—</span><select class="input num" name="yearMax">${opt(f.yearMax, 'إلى')}</select></div></div>`;
  }
  return h;
}
function taxoChips(f) {
  const c = [];
  if (f.brand) c.push(['brand', esc(brandName(f.cat, f.brand))]);
  if (f.model) c.push(['model', esc(modelName(f.cat, f.brand, f.model))]);
  if (f.yearMin || f.yearMax) c.push(['year', `<span class="num">${f.yearMin === f.yearMax ? f.yearMin : `${f.yearMin || '…'}–${f.yearMax || '…'}`}</span>`]);
  return c;
}
/* يضيف الشركة/الموديل/السنة لفلتر مستخرج من جملة بحث */
function taxoFromQuery(base, q) {
  if (!base.cat) return base;
  const x = detectTaxo(base.cat, q + ' ' + enQueryToAr(q));
  const names = [];
  if (x.brand) { const b = taxoBrand(base.cat, x.brand); names.push(...b.n, ...(b.alias || [])); }
  if (x.model) { const m = taxoModel(base.cat, x.brand, x.model); names.push(m[1], m[2], ...m.slice(3)); }
  const toks = new Set(names.flatMap(n => norm(n).toLowerCase().split(/\s+/)));
  return { ...base, brand: x.brand || null, model: x.model || null, yearMin: x.year || null, yearMax: x.year || null, kws: base.kws.filter(k => !toks.has(k) && !(x.year && k === String(x.year))) };
}

/* ── مواصفات مستخرجة من النص (للسيارات والساعات) ── */
function extraSpecs(l) {
  const out = [];
  const text = l.title + ' ' + l.desc;
  const tx = taxoOf(l.cat);
  if (tx && l.brand) out.push([tx.level1, brandName(l.cat, l.brand)]);
  if (tx && l.model) out.push([tx.level2, modelName(l.cat, l.brand, l.model)]);
  if (l.cat === 'cars' && l.year) out.push(['سنة الصنع', String(l.year)]);
  if (l.cat === 'watches') { const y = text.match(/(?:^|\D)(20[0-2]\d)(?!\d)/); if (y) out.push(['سنة الشراء', y[1]]); }
  if (l.cat === 'cars') {
    const km = text.match(/(?:ممشى|ماشي)\s*(\d+)\s*ألف/);
    if (km) out.push(['الممشى', `${km[1]} ألف كم`]);
    if (/بدون حوادث/.test(text)) out.push(['الحوادث', 'بدون حوادث']);
    else if (/صدمة|صدمه/.test(text)) out.push(['الحوادث', 'صدمة بسيطة مصلحة']);
  }
  if (l.cat === 'phones') {
    const gb = l.title.match(/(\d+)\s*جيجا/);
    if (gb) out.push(['السعة', `${gb[1]} جيجا`]);
    const bat = text.match(/بطارية\s*(\d+)%|البطارية\s*(\d+)%/);
    if (bat) out.push(['البطارية', `${bat[1] || bat[2]}%`]);
  }
  return out;
}
function origPriceSpec(l) {
  if (!l.origPrice || l.origPrice <= l.price) return '';
  const pct = Math.round((1 - l.price / l.origPrice) * 100);
  return `<div class="spec"><span>سعر الشراء</span><b><s class="num">${fmt(l.origPrice)}</s> ر.س <em class="save">وفّر ${pct}%</em></b></div>`;
}

/* ── البائع ── */
const SELLER_REVIEWS = [
  [5, 'بائع محترم والسلعة مثل الوصف بالضبط 👌'], [5, 'تعامل راقي وسريع بالرد، أنصح فيه'], [4, 'السلعة ممتازة، بس تأخر شوي بالموعد'],
  [5, 'صادق وأمين، الله يوفقه'], [5, 'المعاينة كانت سهلة والسعر مناسب'], [4, 'كل شي تمام، والتغليف ممتاز'],
];
const REVIEWERS = ['أبو فيصل', 'نواف', 'شهد', 'عمر', 'منيرة', 'راكان'];
function sellerInfo(name) {
  const h = hashStr(name);
  const listings = S.listings.filter(x => !x.mine && x.seller?.name === name);
  const rating = listings[0]?.seller.rating ?? 4.8;
  const seeded = [0, 1, 2].map(k => { const r = SELLER_REVIEWS[(h + k * 2) % SELLER_REVIEWS.length]; return { by: REVIEWERS[(h + k) % REVIEWERS.length], stars: r[0], text: r[1], t: Date.now() - (k + 1) * (3 + (h % 5)) * 86400e3 }; });
  const mine = (S.reviews?.[name] || []);
  const following = S.following.includes(name);
  return {
    name, rating, listings, reviews: [...mine, ...seeded],
    since: 2019 + (h % 5), sold: 4 + (h % 37), ratingCount: 12 + (h % 140) + mine.length,
    followers: 20 + (h % 480) + (following ? 1 : 0), following,
  };
}
const starsHTML = n => `<span class="stars" aria-label="${n}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.round(n) ? 'on' : ''}">★</i>`).join('')}</span>`;
const followBtnHTML = (name, big = false) => {
  const on = S.following.includes(name);
  return `<button class="follow ${on ? 'on' : ''} ${big ? 'big' : ''}" data-action="follow" data-name="${esc(name)}" data-raw-label>${on ? `${icon('check', 'xs')} ${T('تتابعه')}` : `${icon('plus', 'xs')} ${T('متابعة')}`}</button>`;
};

const OVR_SELLER = {
  refresh(o) { this.render(o); },
  render(o) {
    const s = sellerInfo(o.data.name);
    const st = $('.scroll', o.el)?.scrollTop || 0;
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>${esc(s.name)}</h2>
        <button class="ibtn" data-action="report" data-seller="${esc(s.name)}" aria-label="بلاغ">${icon('flag', 'sm')}</button>
      </div>
      <div class="scroll">
        <div class="sp-card">
          ${avaHTML(s.name, 'xl', true)}
          <h1>${esc(s.name)} <span class="verified-i" title="بائع موثق">${icon('badge', 'xs')}</span></h1>
          <p class="sp-rate">${starsHTML(s.rating)} <b class="num">${s.rating}</b> <span>(${s.ratingCount} تقييم)</span></p>
          <p class="sp-meta">عضو منذ ${s.since} · يرد عادة خلال ساعة</p>
          <div class="stats">
            <div class="stat"><b>${s.listings.filter(x => x.status === 'active').length}</b><span>إعلانات نشطة</span></div>
            <div class="stat"><b>${s.sold}</b><span>تم البيع</span></div>
            <div class="stat"><b id="spFollowers">${s.followers}</b><span>متابعين</span></div>
          </div>
          ${followBtnHTML(s.name, true)}
        </div>
        <div class="d-body" style="padding-top:0">
          <div class="d-sec">
            <h3>إعلانات البائع <span class="c num">${s.listings.length}</span></h3>
          </div>
          <div class="grid" style="margin:0 -18px">${s.listings.map((l, i) => cardHTML(l, i)).join('') || '<p class="hint">ما عنده إعلانات حالياً</p>'}</div>
          <div class="d-sec">
            <h3>التقييمات <span class="c num">${s.ratingCount}</span></h3>
            <div class="reviews">${s.reviews.map(r => `<div class="review">${avaHTML(r.by, 'xs')}<div class="rv-b"><div class="rv-h"><b>${esc(r.by)}</b>${starsHTML(r.stars)}</div><p>${esc(r.text)}</p><span>${timeAgo(r.t)}</span></div></div>`).join('')}</div>
            <button class="btn block outline" style="margin-top:12px" data-action="rate-seller" data-name="${esc(s.name)}">⭐ قيّم البائع</button>
          </div>
          <div style="height:40px"></div>
        </div>
      </div>`;
    $('.scroll', o.el).scrollTop = st;
  },
};

function toggleFollow(name) {
  const i = S.following.indexOf(name);
  if (i >= 0) S.following.splice(i, 1); else S.following.push(name);
  save(); haptic(10);
  const on = i < 0;
  $$(`.follow[data-name="${CSS.escape(name)}"]`).forEach(b => {
    b.classList.toggle('on', on);
    b.innerHTML = on ? `${icon('check', 'xs')} ${T('تتابعه')}` : `${icon('plus', 'xs')} ${T('متابعة')}`;
    b.classList.remove('pop'); b.offsetWidth; b.classList.add('pop');
  });
  const f = $('#spFollowers'); if (f) f.textContent = +f.textContent + (on ? 1 : -1);
  toast(on ? `🔔 تتابع ${name} — بنبلغك أول ما ينزل إعلان جديد` : `ألغيت متابعة ${name}`);
  if (ui.tab === 'profile' && ui.profileTab === 'following') setTimeout(() => renderTab(), 250);
}

function openRateSheet(name) {
  openSheet(`<h3>قيّم ${esc(name)}</h3><p class="sub">تقييمك يساعد المشترين يتعاملون بثقة</p>
    <form data-form="rate" data-name="${esc(name)}">
      <div class="rate-stars" role="radiogroup">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="rs" data-action="rate-pick" data-v="${i}" aria-label="${i}">★</button>`).join('')}</div>
      <input type="hidden" name="stars" value="0">
      <textarea class="input" name="text" rows="3" placeholder="كيف كان التعامل؟ (اختياري)"></textarea>
      <button class="btn lime block" style="margin-top:12px">إرسال التقييم</button>
    </form>`);
}

/* ── الإبلاغ ── */
const REPORT_REASONS = [
  ['scam', '🚫', 'احتيال أو نصب', 'طلب تحويل مقدم، رابط مشبوه، أو بيانات مزيفة'],
  ['banned', '⛔', 'سلعة ممنوعة', 'سلعة مخالفة للأنظمة أو سياسة السوق'],
  ['wrong', '✏️', 'معلومات غير صحيحة', 'السعر أو الصور أو الوصف ما يطابق السلعة'],
  ['dup', '📑', 'إعلان مكرر', 'نفس الإعلان منشور أكثر من مرة'],
  ['sold', '✅', 'السلعة مباعة', 'البائع ما زال يعرضها وهي مباعة'],
  ['other', '💬', 'سبب آخر', ''],
];
function openReportSheet({ id, seller }) {
  const done = id ? S.reports.some(r => r.id === +id) : S.reports.some(r => r.seller === seller);
  if (done) return toast('استلمنا بلاغك مسبقاً — فريقنا يراجعه 🙏');
  openSheet(`<h3>${seller ? 'الإبلاغ عن البائع' : 'الإبلاغ عن الإعلان'}</h3><p class="sub">بلاغك سري، والبائع ما يعرف مين بلّغ</p>
    <form data-form="report" data-id="${id || ''}" data-seller="${esc(seller || '')}">
      <div class="opts">${REPORT_REASONS.map(([k, e, t, s]) => `<label class="opt radio"><input type="radio" name="r" value="${k}" required><span class="e">${e}</span><span><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span><span class="dot-r"></span></label>`).join('')}</div>
      <textarea class="input" name="note" rows="2" placeholder="تفاصيل إضافية (اختياري)" style="margin-top:10px"></textarea>
      <button class="btn danger block" style="margin-top:12px">${icon('flag', 'sm')} إرسال البلاغ</button>
    </form>`);
}

const safetyHTML = l => `<div class="safety">
    <div class="sf-h">${icon('shield', 'sm')} <b>نصائح للأمان</b></div>
    <ul>
      <li>عاين السلعة وقابل البائع في مكان عام</li>
      <li>لا تحوّل عربون أو أي مبلغ قبل المعاينة</li>
      <li>لا تشارك رمز التحقق أو بياناتك البنكية مع أحد</li>
    </ul>
    ${l.mine ? '' : `<button class="link report-l" data-action="report" data-id="${l.id}">${icon('flag', 'xs')} ${S.reports.some(r => r.id === l.id) ? 'تم الإبلاغ عن الإعلان' : 'الإبلاغ عن الإعلان'}</button>`}
  </div>`;

/* ── تحديث الإعلان (رفع لأول القائمة) ── */
function bumpHTML(l) {
  if (l.status !== 'active') return '';
  const left = (l.bumpedAt || 0) + BUMP_MS - Date.now();
  if (left > 0) { const h = Math.ceil(left / 3600e3); return `<button class="btn bump" disabled>${icon('clock', 'xs')} ${h === 1 ? 'التحديث القادم بعد ساعة' : `التحديث القادم بعد ${h} ساعة`}</button>`; }
  return `<button class="btn bump" data-action="bump" data-id="${l.id}">${icon('up', 'xs')} تحديث الإعلان — يرجع لأول القائمة</button>`;
}

/* ── الرئيسية: طلبات المشترين ── */
function wantedHTML() {
  const list = (S.buyerRadars || []).filter(r => !r.done);
  if (!list.length) return '';
  return `<div class="sec"><h2>مطلوب <span class="sec-sub">طلبات المشترين</span></h2><button class="c link" data-action="radar-open">+ أضف طلبك</button></div>
    <div class="hs wanted-row">${list.map(r => `<div class="wanted">
      <div class="w-top"><span class="w-ico">${icon(CAT_ICON[r.cat] || 'tag', 'sm')}</span><span class="w-tag">مطلوب</span></div>
      <b class="w-item">${esc(r.item)}</b>
      <span class="w-max num">حتى ${fmt(r.maxPrice)} ر.س</span>
      <span class="w-by">${esc(r.buyer)}</span>
      <button class="btn lime sm" data-action="have-it" data-id="${r.id}">عندي واحد ${icon(IS_EN ? 'chev' : 'chevL', 'xs')}</button>
    </div>`).join('')}</div>`;
}

/* ── تبويب «أتابعهم» في حسابي ── */
function followingHTML() {
  if (!S.following.length) return '<div class="empty"><div class="e">👥</div>ما تتابع أحد للحين.<br>اضغط «متابعة» في صفحة أي بائع.</div>';
  return `<div class="rows">${S.following.map(n => {
    const s = sellerInfo(n);
    return `<div class="fl-row" data-action="seller" data-name="${esc(n)}" role="button">${avaHTML(n, '', true)}
      <div class="row-b"><b>${esc(n)}</b><span>⭐ ${s.rating} · ${s.listings.filter(x => x.status === 'active').length} إعلان نشط</span></div>
      ${followBtnHTML(n)}</div>`;
  }).join('')}</div>`;
}

/* ── الإجراءات ── */
const EXTRA_ACTIONS = {
  'sub-brand': d => { ui.brand = d.v || null; ui.model = null; ui.year = null; haptic(5); refreshHomeList(); },
  'sub-model': d => { ui.model = d.v || null; ui.year = null; haptic(5); refreshHomeList(); },
  'sub-year': d => { ui.year = +d.v || null; haptic(5); refreshHomeList(); },
  'tax-go': d => { const y = +d.year || null; push('results', { f: { ...emptyFilters(), cat: d.cat, brand: d.brand || null, model: d.model || null, yearMin: y, yearMax: y } }); },
  seller: d => { closeSheet(true); push('seller', { name: d.name }); },
  follow: (d, el, e) => { e?.stopPropagation(); toggleFollow(d.name); },
  'rate-seller': d => openRateSheet(d.name),
  'rate-pick': (d, el) => {
    const f = el.closest('form'); f.stars.value = d.v; haptic(6);
    $$('.rs', f).forEach((b, i) => b.classList.toggle('on', i < +d.v));
  },
  report: d => openReportSheet({ id: d.id, seller: d.seller }),
  bump: d => {
    const l = findL(d.id); if (!l) return;
    l.postedAt = Date.now(); l.bumpedAt = Date.now(); save(); haptic(14);
    refreshVisible(); toast('⬆️ تم تحديث إعلانك — صار في أول القائمة');
  },
  'have-it': d => {
    const r = S.buyerRadars.find(x => x.id === d.id); if (!r) return;
    ui.draft = { ...newDraft(), title: IS_EN ? T(r.item) : r.item, cat: r.cat, auto: false };
    setTab('add');
    setTimeout(() => toast(`📝 جهّزنا مسودة «${r.item}» — كمّل السعر والصور وانشر`), 250);
  },
};
const EXTRA_FORMS = {
  report: f => {
    const r = new FormData(f).get('r');
    if (!r) return toast('اختر سبب البلاغ');
    S.reports.push({ id: f.dataset.id ? +f.dataset.id : null, seller: f.dataset.seller || null, reason: r, note: f.note.value.trim(), t: Date.now() });
    save(); closeSheet(); haptic(12);
    toast('🛡️ شكراً، استلمنا بلاغك وبنراجعه خلال 24 ساعة');
    refreshVisible();
  },
  rate: f => {
    const stars = +f.stars.value;
    if (!stars) return toast('اختر عدد النجوم');
    const name = f.dataset.name;
    (S.reviews[name] = S.reviews[name] || []).unshift({ by: USER.name, stars, text: f.text.value.trim() || ['', 'سيء', 'مقبول', 'جيد', 'ممتاز', 'ممتاز جداً 👌'][stars], t: Date.now() });
    save(); closeSheet(); haptic(12);
    toast('⭐ شكراً، تم نشر تقييمك');
    refreshVisible();
  },
};

/* ── ترحيل البيانات ── */
function migrateV4(S) {
  if (S.v4) return;
  const orig = { 1: 5200, 4: 4600, 6: 98000, 11: 4200, 13: 7800, 16: 61000, 17: 3500, 18: 21500 };
  S.listings.forEach(l => { if (orig[l.id] && !l.origPrice) l.origPrice = orig[l.id]; });
  S.following = S.following || ['أبو خالد', 'ناصر'];
  S.reports = S.reports || [];
  S.reviews = S.reviews || {};
  S.v4 = true;
}
function migrateV5(S) {
  if (S.v5) return;
  S.listings.forEach(l => { if (l.brand === undefined) Object.assign(l, detectTaxo(l.cat, l.title + ' ' + (l.cat === 'cars' ? l.desc : ''))); });
  S.v5 = true;
}

/* =========================================================
   التعليقات: ترقيم، إعجاب، منشن ورد، وتعليق صوتي
   ========================================================= */
const cmtSorted = l => l.comments.slice().sort((a, b) => a.t - b.t);
const cmtNum = (l, id) => cmtSorted(l).findIndex(c => c.id === id) + 1;
function cmtPeople(l) {
  const names = [l.seller?.name, ...l.comments.map(c => c.by)].filter(n => n && n !== USER.name);
  return [...new Set(names)];
}
function mentionize(text, l) {
  let h = esc(text);
  const names = [...cmtPeople(l), USER.name].sort((a, b) => b.length - a.length);
  names.forEach(n => { const e = esc(n); h = h.split('@' + e).join(`<b class="mention">@${e}</b>`); });
  return h;
}
const fmtDur = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function voiceHTML(c) {
  const h = hashStr(c.id);
  const bars = Array.from({ length: 28 }, (_, i) => 4 + ((h >> (i % 24)) & 7) * 2 + (i % 3) * 2);
  return `<div class="vplay" data-c="${c.id}">
    <button class="vbtn" data-action="cmt-play" data-c="${c.id}" aria-label="تشغيل">${icon('play', 'sm')}</button>
    <span class="vwave">${bars.map(b => `<i style="height:${b}px"></i>`).join('')}</span>
    <span class="vt num">${fmtDur(c.dur || 1)}</span>
  </div>`;
}
function commentHTML(l, c, n) {
  const isSeller = c.by === l.seller?.name, isMe = c.by === USER.name;
  return `<div class="cmt2 ${c.fresh ? 'fresh' : ''}" id="cm-${c.id}">
    ${avaHTML(c.by, 'xs')}
    <div class="cmt-b">
      <div class="cmt-h"><b>${esc(c.by)}</b>${isSeller ? '<span class="s-tag">البائع</span>' : ''}${isMe && !isSeller ? '<span class="s-tag me">أنت</span>' : ''}<span class="cn num">#${n}</span><span class="ct">${timeAgo(c.t)}</span></div>
      ${c.replyTo ? `<button class="reply-ref" data-action="cmt-jump" data-c="${c.replyTo.id}">↩ رد على <b>@${esc(c.replyTo.by)}</b> <span class="num">#${cmtNum(l, c.replyTo.id) || '–'}</span></button>` : ''}
      ${c.audio ? voiceHTML(c) : `<p>${mentionize(c.text, l)}</p>`}
      <div class="cmt-acts">
        <button class="cmt-like ${c.liked ? 'on' : ''}" data-action="cmt-like" data-l="${l.id}" data-c="${c.id}" aria-label="إعجاب">${icon('heart', 'xs')} <span class="num">${c.likes || ''}</span></button>
        <button class="cmt-rep" data-action="cmt-reply" data-c="${c.id}">${icon('reply', 'xs flip')} رد</button>
      </div>
    </div>
  </div>`;
}
function commentsHTML(o, l) {
  const all = cmtSorted(l);
  const LIMIT = 3;
  const shown = o.allComments || all.length <= LIMIT ? all : all.slice(0, LIMIT);
  const r = o.replyTo;
  return `<div class="d-sec" id="cmtSec">
    <h3>التعليقات <span class="c num">${all.length}</span></h3>
    <div id="cmts">${shown.map(c => commentHTML(l, c, all.indexOf(c) + 1)).join('') || '<p class="hint">ما فيه تعليقات — اسأل البائع 👋</p>'}</div>
    ${shown.length < all.length ? `<button class="link more-c" data-action="all-comments">عرض كل التعليقات (${all.length}) ${icon(IS_EN ? 'chev' : 'chevL', 'xs')}</button>` : ''}
    <div class="cmt-compose">
      <div class="reply-bar ${r ? 'on' : ''}">${r ? `↩ رد على <b>@${esc(r.by)}</b> <span class="num">#${cmtNum(l, r.id)}</span>` : ''}<button type="button" data-action="cmt-reply-x" aria-label="إلغاء">✕</button></div>
      <div class="mention-pop" id="mPop"></div>
      <form class="cmt-form" data-form="comment" data-id="${l.id}">
        <div class="rec-ui"><span class="rec-dot"></span><span class="rec-t num">0:00</span><span class="rec-wave">${'<i></i>'.repeat(16)}</span><button type="button" class="rec-x" data-action="cmt-rec-x" aria-label="إلغاء">${icon('trash', 'sm')}</button></div>
        <input name="c" placeholder="اكتب تعليق… استخدم @ للمنشن" autocomplete="off" value="${r ? esc('@' + r.by + ' ') : ''}">
        <button type="button" class="mic-c" data-action="cmt-rec" aria-label="تعليق صوتي">${icon('mic', 'sm')}</button>
        <button class="send" aria-label="نشر">${icon('send', 'sm flip')}</button>
      </form>
    </div>
  </div>`;
}
function bindComments(o) {
  const l = findL(o.data.id), inp = $('#cmtSec input[name=c]', o.el), pop = $('#mPop', o.el);
  if (!inp) return;
  const people = cmtPeople(l);
  const upd = () => {
    const m = inp.value.slice(0, inp.selectionStart ?? inp.value.length).match(/@([^@]*)$/);
    const q = m ? norm(m[1]) : null;
    const list = q == null || q.length > 14 ? [] : people.filter(p => norm(p).startsWith(q) || norm(T(p)).toLowerCase().startsWith(q.toLowerCase())).slice(0, 5);
    pop.innerHTML = list.map(p => `<button type="button" data-action="cmt-mention" data-name="${esc(p)}">${avaHTML(p, 'xs')}<span>${esc(p)}</span>${p === l.seller?.name ? '<em>البائع</em>' : ''}</button>`).join('');
    pop.classList.toggle('on', list.length > 0);
  };
  inp.addEventListener('input', upd);
  inp.addEventListener('blur', () => setTimeout(() => pop.classList.remove('on'), 180));
  if (o.replyTo && o.focusCmt) { o.focusCmt = false; setTimeout(() => { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }, 60); }
}
function rerenderDetails(o, scrollToId) {
  OVR.details.render(o);
  if (scrollToId) { const el = $('#cm-' + scrollToId, o.el), sc = $('#dScroll', o.el); if (el && sc) sc.scrollTo({ top: el.offsetTop - 140, behavior: 'smooth' }); }
}
function addComment(lid, data) {
  const l = findL(lid), o = curOv('details');
  const c = { id: 'c' + uid(), by: USER.name, t: Date.now(), likes: 0, ...data };
  if (o?.replyTo) c.replyTo = { ...o.replyTo };
  l.comments.push(c);
  save(); haptic(8);
  if (o) { o.replyTo = null; o.allComments = true; c.fresh = true; rerenderDetails(o, c.id); delete c.fresh; }
  toast(data.audio ? '🎙️ تم نشر تعليقك الصوتي' : 'تم نشر تعليقك 💬');
}

/* ── التسجيل الصوتي ── */
const rec = { mr: null, chunks: [], t0: 0, timer: null, stream: null, lid: null };
const blobToDataURL = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
async function startRec(form) {
  if (rec.mr) return stopRec(true);
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('جهازك ما يدعم التسجيل الصوتي');
  try { rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return toast('الميكروفون غير مسموح — فعّل الإذن من إعدادات المتصفح'); }
  rec.chunks = []; rec.lid = +form.dataset.id; rec.form = form;
  rec.mr = new MediaRecorder(rec.stream);
  rec.mr.ondataavailable = e => { if (e.data.size) rec.chunks.push(e.data); };
  rec.mr.start(); rec.t0 = Date.now(); haptic(12);
  form.classList.add('recording');
  const t = $('.rec-t', form);
  rec.timer = setInterval(() => { const s = (Date.now() - rec.t0) / 1000; t.textContent = fmtDur(s); if (s >= 60) stopRec(true); }, 200);
}
function stopRec(send) {
  if (!rec.mr) return;
  const dur = (Date.now() - rec.t0) / 1000, mr = rec.mr, lid = rec.lid;
  clearInterval(rec.timer);
  rec.form?.classList.remove('recording');
  mr.onstop = async () => {
    rec.stream?.getTracks().forEach(t => t.stop());
    if (send && dur >= 0.8 && rec.chunks.length) {
      const url = await blobToDataURL(new Blob(rec.chunks, { type: mr.mimeType || 'audio/webm' }));
      addComment(lid, { audio: url, dur: Math.round(dur * 10) / 10 });
    } else if (send) toast('التسجيل قصير جداً');
    rec.chunks = [];
  };
  rec.mr = null;
  mr.stop();
}

/* ── تشغيل التعليق الصوتي ── */
let vAudio = null, vCur = null;
function synthVoice(sec) { // صوت تجريبي للتعليقات المزروعة
  const sr = 8000, n = Math.floor(sr * sec), buf = new Uint8Array(44 + n), dv = new DataView(buf.buffer);
  const w = (o, s) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); w(36, 'data'); dv.setUint32(40, n, true);
  for (let i = 0; i < n; i++) {
    const t = i / sr, syl = Math.max(0, Math.sin(Math.PI * ((t * 3.2) % 1))) ** 1.5, f = 150 + 40 * Math.sin(t * 2.1);
    const v = syl * (0.55 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t)) * Math.min(1, t * 8, (sec - t) * 8);
    buf[44 + i] = 128 + Math.round(v * 90);
  }
  let s = ''; buf.forEach(b => { s += String.fromCharCode(b); });
  return 'data:audio/wav;base64,' + btoa(s);
}
function playVoice(cid) {
  const o = curOv('details'), l = o && findL(o.data.id), c = l?.comments.find(x => x.id === cid);
  if (!c) return;
  const box = $(`.vplay[data-c="${cid}"]`, o.el);
  if (vCur === cid && vAudio && !vAudio.paused) { vAudio.pause(); return; }
  if (vAudio) { vAudio.pause(); $$('.vplay.playing').forEach(b => { b.classList.remove('playing'); $('.vbtn', b).innerHTML = icon('play', 'sm'); }); }
  vAudio = new Audio(c.audio === 'synth' ? synthVoice(c.dur || 3) : c.audio); vCur = cid;
  const bars = $$('.vwave i', box), t = $('.vt', box);
  vAudio.ontimeupdate = () => { const d = isFinite(vAudio.duration) ? vAudio.duration : c.dur, p = vAudio.currentTime / d; bars.forEach((b, i) => b.classList.toggle('on', i / bars.length <= p)); t.textContent = fmtDur(vAudio.currentTime); };
  const end = () => { box.classList.remove('playing'); $('.vbtn', box).innerHTML = icon('play', 'sm'); bars.forEach(b => b.classList.remove('on')); t.textContent = fmtDur(c.dur || 1); };
  vAudio.onpause = end; vAudio.onended = end;
  vAudio.play().then(() => { box.classList.add('playing'); $('.vbtn', box).innerHTML = icon('pause', 'sm'); }).catch(() => toast('تعذّر تشغيل المقطع'));
}

Object.assign(EXTRA_ACTIONS, {
  'cmt-like': d => {
    const l = findL(d.l), c = l.comments.find(x => x.id === d.c); if (!c) return;
    c.liked = !c.liked; c.likes = Math.max(0, (c.likes || 0) + (c.liked ? 1 : -1)); save(); haptic(8);
    const b = $(`.cmt-like[data-c="${d.c}"]`);
    if (b) { b.classList.toggle('on', c.liked); $('.num', b).textContent = c.likes || ''; b.classList.remove('pop'); b.offsetWidth; b.classList.add('pop'); }
  },
  'cmt-reply': d => {
    const o = curOv('details'), l = findL(o.data.id), c = l.comments.find(x => x.id === d.c); if (!c) return;
    o.replyTo = { id: c.id, by: c.by }; o.focusCmt = true; haptic(6);
    const y = $('#dScroll', o.el).scrollTop; OVR.details.render(o); $('#dScroll', o.el).scrollTop = y;
    $('.cmt-compose', o.el)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  'cmt-reply-x': () => { const o = curOv('details'); o.replyTo = null; const y = $('#dScroll', o.el).scrollTop; OVR.details.render(o); $('#dScroll', o.el).scrollTop = y; },
  'cmt-jump': d => {
    const o = curOv('details'); if (!o) return;
    if (!$('#cm-' + d.c, o.el)) { o.allComments = true; OVR.details.render(o); }
    const el = $('#cm-' + d.c, o.el); if (!el) return;
    $('#dScroll', o.el).scrollTo({ top: el.offsetTop - 140, behavior: 'smooth' });
    el.classList.remove('hl'); el.offsetWidth; el.classList.add('hl');
  },
  'cmt-mention': d => {
    const inp = $('.overlay.in #cmtSec input[name=c]') || $('#cmtSec input[name=c]'); if (!inp) return;
    const pos = inp.selectionStart ?? inp.value.length, before = inp.value.slice(0, pos).replace(/@([^@]*)$/, '@' + d.name + ' ');
    inp.value = before + inp.value.slice(pos); inp.focus(); inp.setSelectionRange(before.length, before.length);
    $('#mPop')?.classList.remove('on'); haptic(5);
  },
  'cmt-rec': (d, el) => startRec(el.closest('form')),
  'cmt-rec-x': () => { stopRec(false); toast('تم إلغاء التسجيل'); },
  'cmt-play': d => playVoice(d.c),
});
EXTRA_FORMS.comment = f => {
  if (rec.mr) return stopRec(true);
  const txt = f.c.value.trim();
  const o = curOv('details');
  if (!txt || (o?.replyTo && txt === '@' + o.replyTo.by)) return toast('اكتب تعليقك أول');
  addComment(+f.dataset.id, { text: txt });
};

function migrateV6(S) {
  if (S.v6) return;
  S.listings.forEach(l => {
    (l.comments || []).forEach((c, i) => { c.id = c.id || 'c' + l.id + '_' + i; if (c.likes == null) c.likes = hashStr(c.text + c.by) % 7; });
  });
  const l1 = S.listings.find(l => l.id === 1);
  if (l1?.seller && l1.comments.length) {
    const first = l1.comments.slice().sort((a, b) => a.t - b.t)[0];
    l1.comments.push({ id: 'c1_r1', by: l1.seller.name, text: 'أهلاً، السلعة متوفرة وتقدر تعاين بأي وقت 👍', t: first.t + 40 * 60e3, likes: 3, replyTo: { id: first.id, by: first.by } });
    l1.comments.push({ id: 'c1_v1', by: l1.seller.name, audio: 'synth', dur: 4.2, t: first.t + 45 * 60e3, likes: 1, replyTo: { id: first.id, by: first.by } });
  }
  S.v6 = true;
}
