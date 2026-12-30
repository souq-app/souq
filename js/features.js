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
    `${i ? `<span class="sep">${icon('chevL', 'xs')}</span>` : ''}<button class="d-tag" data-action="tax-go" data-cat="${p.cat}" data-brand="${p.brand || ''}" data-model="${p.model || ''}" data-year="${p.year || ''}">${esc(label)}</button>`).join('')}</nav>`;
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

const KM_STEPS = [0, 50, 100, 150, 200]; // thousand km
const carKm = l => { if (l.cat !== 'cars') return null; const k = String(l.title + '|' + l.desc); if (l._kmK !== k) { Object.defineProperty(l, '_kmK', { value: k, writable: true, configurable: true }); const v = carSays(l.title + ' . ' + l.desc).km; Object.defineProperty(l, '_km', { value: v ? +String(v).replace(/[^\d]/g, '') || null : null, writable: true, configurable: true }); } return l._km; };
function taxoFilterHTML(f) {
  const tx = taxoOf(f.cat); if (!tx) return '';
  const chip = (k, v, label, on) => `<button type="button" class="chip sm ${on ? 'on' : ''}" data-fk="${k}" data-fv="${v}" data-raw>${esc(label)}</button>`;
  let h = `<div class="f-grp tx-grp"><h4>${T(tx.level1)}</h4><div class="wrap-opts">${chip('brand', '', T('الكل'), !f.brand)}${tx.brands.map(b => chip('brand', b.id, tn(b.n), f.brand === b.id)).join('')}</div></div>`;
  if (f.brand) h += `<div class="f-grp tx-grp"><h4>${T(tx.level2)} · ${esc(brandName(f.cat, f.brand))}</h4><div class="wrap-opts">${chip('model', '', T('الكل'), !f.model)}${taxoBrand(f.cat, f.brand).models.map(m => chip('model', m[0], IS_EN ? m[2] : m[1], f.model === m[0])).join('')}</div></div>`;
  if (tx.years) {
    const opt = (sel, ph) => `<option value="">${T(ph)}</option>${YEARS.map(y => `<option ${sel === y ? 'selected' : ''}>${y}</option>`).join('')}`;
    if (f.cat === 'cars') h += `<div class="f-grp tx-grp"><h4>${T('الممشى')}</h4><div class="wrap-opts">${KM_STEPS.map(k => chip('kmMax', k || '', k ? (IS_EN ? `Under ${k}k km` : `أقل من ${k} ألف`) : T('الكل'), +f.kmMax === k || (!f.kmMax && !k))).join('')}</div></div>`;
    h += `<div class="f-grp tx-grp"><h4>${T('سنة الصنع')}</h4><div class="f-price"><select class="input num" name="yearMin">${opt(f.yearMin, 'من')}</select><span>—</span><select class="input num" name="yearMax">${opt(f.yearMax, 'إلى')}</select></div></div>`;
  }
  return h;
}
function taxoChips(f) {
  const c = [];
  if (f.brand) c.push(['brand', esc(brandName(f.cat, f.brand))]);
  if (f.model) c.push(['model', esc(modelName(f.cat, f.brand, f.model))]);
  if (f.yearMin || f.yearMax) c.push(['year', `<span class="num">${f.yearMin === f.yearMax ? f.yearMin : `${f.yearMin || '…'}–${f.yearMax || '…'}`}</span>`]);
  if (f.kmMax) c.push(['km', IS_EN ? `Under ${f.kmMax}k km` : `ممشى أقل من ${f.kmMax} ألف`]);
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
/* what the seller says about a car in his own words: only what is clearly said counts, anything unclear shows nothing.
   km: «ممشى 95 ألف»، «قاطع 95,000»، «ممشاها ٩٥٠٠٠ كم». A dent or an accident is read with the words before it, so «بدون صدمة» is never taken for a dent */
function carSays(raw) {
  const t = String(raw).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\u064B-\u0652ـ]/g, '').replace(/(\d)[,٬،](?=\d{3}(?!\d))/g, '$1').replace(/٫/g, '.').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  const out = {};
  for (const m of t.matchAll(/(\S+\s+)?(?<![ء-ي])(?:و?(?:ال)?ممشي|و?ممشاها?|و?ماشي(?:ه)?|و?قاطع(?:ه)?|و?(?:ال)?عداد(?:ها)?|mileage|odometer)\s*[:=]?\s*(?:(?:كم|كيلو|حوالي|تقريبا|بس|فقط|قرابه|السياره|is)\s*[:=]?\s*){0,2}(\d+(?:\.\d+)?)(?![\d.]*\s*[-–/]\s*\d)(?!\d)\s*(الف|الاف|k(?![a-z])|كم|كيلو|km)?/g)) {
    if (/كفر|جنوط|زيت|بطاري|سير/.test(m[1] || '')) continue; // the tyres' or the oil's own distance
    const n = Math.round(+m[2] * (/^(الف|الاف|k)$/.test(m[3] || '') ? 1000 : 1));
    if ((!m[3] && (n < 1000 || (n > 1979 && n < 2031))) || n < 1 || n > 1500000) continue; // «ممشى 95» alone could mean anything, and 2020 is a year
    out.km = n % 1000 ? `${n.toLocaleString('en-US')} كم` : `${n / 1000} ألف كم`; break;
  }
  const NO = /^و?(بدون|بلا|بغير|غير|لا|ولا|ما|مو|مب|ماهي|ليست|خالي|خاليه|مافي|مافيها?|مافيه|ماعليها|ماعليه|no|without)$/, HAS = /^و?(فيها?|فيه|عليها|عليه|بها)$/;
  let dentNo = false, accNo = false, dent = false, any = false, light = false;
  t.replace(/ما شاء الله/g, ' ').replace(/(سليم|نظيف)ه? من(?![ء-ي])/g, 'خاليه من').replace(/(ما ?عدا|(?<![ء-ي])الا(?![ء-ي])|سوي|باستثناء|(?<![ء-ي])(?:ما ?في\S*|ما ?علي\S*)\s+غير(?![ء-ي]))/g, '. ').split(/[.،,؛;!؟?\n()—]|(?<![ء-ي])(?:بس|لكن|ولكن)(?![ء-ي])/).forEach(part => {
    const w = part.trim().split(/\s+/);
    w.forEach((x, i) => {
      const isDent = /^[ولب]*(ال)?(صدم(ه|ات|تين)|مصدوم(ه)?)$/.test(x), isAcc = /^[ولب]*(ال)?(حوادث|حادث|accidents?)$/.test(x);
      if ((!isDent && !isAcc) || /ممتص|فحص|تامين|ضد/.test(w[i - 1] || '')) return;
      let no = false;
      for (let j = i - 1; j >= Math.max(0, i - 5); j--) { if (NO.test(w[j])) { no = true; break; } if (HAS.test(w[j]) && !NO.test(w[j - 1] || '')) break; }
      if (no) { if (isDent) dentNo = true; else accNo = true; return; }
      any = true; if (isDent) { dent = true; const near = w.slice(i + 1).join(' '); light = /بسيط|خفيف/.test(near) && /مصلح|تصلح|صلحت/.test(near) && !/(غير|مو|ما|لم) (?:ت)?(?:م)?صلح/.test(near); }
    });
  });
  if (dent) out.acc = light ? 'صدمة بسيطة مصلحة' : 'فيها صدمة';
  else if (!any && accNo) out.acc = 'بدون حوادث';
  else if (!any && dentNo) out.acc = 'بدون صدمات';
  return out;
}
function extraSpecs(l) {
  const out = [];
  const text = l.title + ' ' + l.desc;
  const tx = taxoOf(l.cat);
  if (tx && l.brand) out.push([tx.level1, brandName(l.cat, l.brand)]);
  if (tx && l.model) out.push([tx.level2, modelName(l.cat, l.brand, l.model)]);
  if (l.cat === 'cars' && l.year) out.push(['سنة الصنع', String(l.year)]);
  if (l.cat === 'watches') { const y = text.match(/(?:^|\D)(20[0-2]\d)(?!\d)/); if (y) out.push(['سنة الشراء', y[1]]); }
  if (l.cat === 'cars') {
    const says = carSays(l.title + ' . ' + l.desc);
    if (says.km) out.push(['الممشى', says.km]);
    if (says.acc) out.push(['الحوادث', says.acc]);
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

  return `<div class="spec"><span>اشتراها البائع بـ</span><b><span class="num">${fmt(l.origPrice)}</span> ر.س</b></div>`;
}

/* ── البائع ── */
const SELLER_REVIEWS = [
  [5, 'بائع محترم والسلعة مثل الوصف بالضبط 👌'], [5, 'تعامل راقي وسريع بالرد، أنصح فيه'], [4, 'السلعة ممتازة، بس تأخر شوي بالموعد'],
  [5, 'صادق وأمين، الله يوفقه'], [5, 'المعاينة كانت سهلة والسعر مناسب'], [4, 'كل شي تمام، والتغليف ممتاز'],
];
const REVIEWERS = ['أبو فيصل', 'نواف', 'شهد', 'عمر', 'منيرة', 'راكان'];
function sellerInfo(name) {
  const h = hashStr(name);
  const all = S.listings.filter(x => !x.mine && x.seller?.name === name);
  // batch 1: a real account (from the server) shows only real numbers — no made-up reviews, followers or «since»
  const real = !all.length || all.some(x => x.cloud);
  // the seller's sold archive: hidden from visitors when they chose «أنا فقط»
  const listings = all.filter(x => x.status !== 'sold' || x.archive !== 'private');
  const rating = listings[0]?.seller.r0 ?? listings[0]?.seller.rating ?? 4.8;
  const seeded = real ? [] : sellerReviews(name, rating);
  const mine = userReviewsFor(name);
  const following = S.following.includes(name);
  const reviews = [...mine, ...seeded];
  return {
    name, real, rating: reviews.length ? Math.round(ratingAvg(reviews) * 10) / 10 : real ? 0 : rating, listings, reviews,
    since: real ? null : 2019 + (h % 5), sold: real ? listings.filter(x => x.status === 'sold').length : 4 + (h % 37), ratingCount: reviews.length,
    followers: real ? null : 20 + (h % 480) + (following ? 1 : 0), following,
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
          <h1>${esc(s.name)}${s.real ? '' : ` <span class="verified-i" title="بائع موثق">${icon('badge', 'xs')}</span>`}</h1>
          ${s.ratingCount ? `<p class="sp-rate">${starsHTML(s.rating)} <b class="num">${s.rating}</b> <button class="link rv-jump num" data-action="rev-jump">(${revN(s.ratingCount)})</button></p>` : '<p class="sp-rate">ما عنده تقييمات للحين</p>'}
          ${s.since ? `<p class="sp-meta">عضو منذ ${s.since}</p>` : ''}
          <div class="stats">
            <div class="stat"><b>${s.listings.filter(x => x.status === 'active').length}</b><span>إعلانات نشطة</span></div>
            <div class="stat"><b>${s.sold}</b><span>تم البيع</span></div>
            ${s.followers == null ? '' : `<div class="stat"><b id="spFollowers">${s.followers}</b><span>متابعين</span></div>`}
          </div>
          ${followBtnHTML(s.name, true)}
        </div>
        <div class="d-body" style="padding-top:0">
          <div class="d-sec">
            <h3>إعلانات البائع <span class="c num">${s.listings.filter(x => x.status !== 'sold').length}</span></h3>
          </div>
          <div class="${h2Phone() ? 'c-home' : 'grid'}" style="margin:0 -18px">${(s.listings.some(x => x.status !== 'sold') && adsHTML(s.listings.filter(x => x.status !== 'sold'))) || '<p class="hint">ما عنده إعلانات حالياً</p>'}</div>
          ${s.listings.some(x => x.status === 'sold') ? `<div class="d-sec"><h3>الأرشيف (تم البيع) <span class="c num">${s.listings.filter(x => x.status === 'sold').length}</span></h3></div>
          <div class="${h2Phone() ? 'c-home' : 'grid'}" style="margin:0 -18px">${adsHTML(s.listings.filter(x => x.status === 'sold'))}</div>` : ''}
          ${reviewsSecHTML(o, s)}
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
  if (name === USER.name) return toast('ما تقدر تقيّم نفسك 🙂');
  if (requireLogin('عشان تقيّم البائعين')) return;
  if ((S.reviews?.[name] || []).some(r => r.by === USER.name)) return toast('قيّمت هذا البائع من قبل — تقييم واحد لكل شخص');
  const verified = S.convos.some(c => c.with === name), asBuyer = ui.rateAs === 'buyer';
  openSheet(`<h3>قيّم ${esc(name)}</h3><p class="sub">${asBuyer ? 'تقييمك يساعد البائعين يعرفون المشتري الجاد' : 'تقييمك يساعد المشترين يتعاملون بثقة'}</p>
    <p class="rv-note ${verified ? 'ok' : ''}">${verified ? `${icon('check', 'xs')} ${asBuyer ? 'تقييمك بيظهر «صفقة موثّقة» لأنك تواصلت مع المشتري داخل التطبيق' : 'تقييمك بيظهر «صفقة موثّقة» لأنك تواصلت مع البائع داخل التطبيق'}`
      : `${icon('info', 'xs')} ما لقينا تواصل بينك وبين البائع — تقييمك بيظهر «بدون صفقة موثّقة» وما يُحسب بالمعدّل`}</p>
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
  ['abuse', '🤬', 'محتوى مسيء أو غير لائق', 'ألفاظ أو صور مسيئة أو مخلّة'],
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
      <li>عاين السلعة وتأكد من حالتها قبل ما تتفق</li>
      <li>تأكد من الطرف الثاني ومن تفاصيل الاتفاق قبل أي تعامل مالي</li>
      <li>لا تشارك رمز التحقق أو بياناتك البنكية مع أحد</li>
    </ul>
    ${l.mine ? '' : `<button class="link report-l" data-action="report" data-id="${l.id}">${icon('flag', 'xs')} ${S.reports.some(r => r.id === l.id) ? 'تم الإبلاغ عن الإعلان' : 'الإبلاغ عن الإعلان'}</button>`}
  </div>`;

/* ── تحديث الإعلان (رفع لأول القائمة) ── */
const bumpFrom = l => Math.max(l.bumpedAt || 0, l.createdAt || 0, l.relistedAt || 0);
function bumpHTML(l) {
  if (l.status !== 'active') return '';
  // المهلة تبدأ من آخر تحديث، أو من وقت النشر لو ما حدّثه — إعلان توه منشور ما يحتاج تحديث
  const left = bumpFrom(l) + BUMP_MS - Date.now();
  if (left > 0) { const h = Math.ceil(left / 3600e3); return `<button class="btn bump" disabled>${icon('clock', 'xs')} ${h === 1 ? 'تقدر تحدّثه بعد ساعة' : `تقدر تحدّثه بعد ${h} ساعة`} — إعلانك لسّا فوق</button>`; }
  return `<button class="btn bump" data-action="bump" data-id="${l.id}">${icon('up', 'xs')} تحديث الإعلان — يرجع لأول القائمة</button>`;
}

/* ── الرئيسية: طلبات المشترين → شوف قسم «مطلوب» (v2.9.1) آخر الملف ── */

/* ── تبويب «أتابعهم» في حسابي ── */
function followingHTML() {
  if (!S.following.length) return '<div class="empty"><div class="e">👥</div>ما تتابع أحد للحين.<br>اضغط «متابعة» في صفحة أي بائع.</div>';
  return `<div class="rows">${S.following.map(n => {
    const s = sellerInfo(n);
    return `<div class="fl-row" data-action="seller" data-name="${esc(n)}" role="button">${avaHTML(n, '', true)}
      <div class="row-b"><b>${esc(n)}</b><span>${s.ratingCount ? `⭐ ${s.rating} · ` : ''}${s.listings.filter(x => x.status === 'active').length} إعلان نشط</span></div>
      ${followBtnHTML(n)}</div>`;
  }).join('')}</div>`;
}

/* ── الإجراءات ── */
const EXTRA_ACTIONS = {
  'sub-brand': d => { ui.brand = d.v || null; ui.model = null; ui.year = null; haptic(5); refreshHomeList(); },
  'sub-model': d => { ui.model = d.v || null; ui.year = null; haptic(5); refreshHomeList(); },
  'sub-year': d => { ui.year = +d.v || null; haptic(5); refreshHomeList(); },
  'tax-go': d => { const y = +d.year || null; push('results', { f: { ...emptyFilters(), cat: d.cat, brand: d.brand || null, model: d.model || null, yearMin: y, yearMax: y } }); },
  seller: d => { closeSheet(true); if (d.name === SUPPORT_NAME) return openSupportInfo(); if (d.name === USER.name) return push('myreviews'); push('seller', { name: d.name }); },
  follow: (d, el, e) => { e?.stopPropagation(); toggleFollow(d.name); },
  'rate-seller': d => openRateSheet(d.name),
  'rate-pick': (d, el) => {
    const f = el.closest('form'); f.stars.value = d.v; haptic(6);
    $$('.rs', f).forEach((b, i) => b.classList.toggle('on', i < +d.v));
  },
  report: d => openReportSheet({ id: d.id, seller: d.seller }),
  bump: d => {
    const l = findL(d.id); if (!l) return; if (bumpFrom(l) + BUMP_MS > Date.now()) { refreshVisible(); const h = Math.ceil((bumpFrom(l) + BUMP_MS - Date.now()) / 3600e3); return toast(`إعلانك لسّا جديد بأول القائمة — تقدر تحدّثه بعد ${h} ساعة`); }
    l.postedAt = Date.now(); l.bumpedAt = Date.now(); l.confirmed = todayStr(); save(); haptic(14);
    refreshVisible(); toast('⬆️ إعلانك صار أول القائمة — وتأكّد توفره اليوم ✓');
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
    toast('🛡️ شكراً، استلمنا بلاغك وبنراجعه');
    refreshVisible();
  },
  rate: f => {
    const stars = +f.stars.value;
    if (!stars) return toast('اختر عدد النجوم');
    const name = f.dataset.name;
    (S.reviews[name] = S.reviews[name] || []).unshift({ id: 'ru' + Date.now(), verified: S.convos.some(c => c.with === name), by: USER.name, stars, text: f.text.value.trim(), t: Date.now() });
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
const cmtSorted = l => { const a = l.comments.slice().sort((x, y) => x.t - y.t); return threadCmts([...a.filter(c => c.pinned), ...a.filter(c => !c.pinned)]); };
// phone look: a reply sits right under the comment it answers
function threadCmts(a) {
  if (typeof calmOn !== 'function' || !calmOn()) return a;
  const at = new Map(a.map(c => [c.id, c])), kids = new Map(), top = [];
  a.forEach(c => { const p = c.replyTo && at.get(c.replyTo.id); if (p && p !== c && p.t <= c.t) kids.set(p.id, [...(kids.get(p.id) || []), c]); else top.push(c); });
  const out = [], put = c => { if (out.includes(c)) return; out.push(c); (kids.get(c.id) || []).forEach(put); };
  top.forEach(put); a.forEach(put); return out;
}
// a comment keeps the number it was given: a reply or a removed comment never renumbers the others
const cmtNum = (l, id) => { let top = Math.max(0, ...l.comments.map(c => c.no || 0)); l.comments.slice().sort((a, b) => a.t - b.t).forEach(c => { c.no ??= ++top; }); return l.comments.find(c => c.id === id)?.no || 0; };
const cmtForeign = t => /[\u0600-\u06FF]/.test(t) ? IS_EN : !IS_EN && /[a-z]{3}/i.test(t); // «ترجمة» only where the words are not in the page's language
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
      <div class="cmt-h"><b>${esc(c.by)}</b>${isSeller ? '<span class="s-tag">البائع</span>' : ''}${isMe && !isSeller ? '<span class="s-tag me">أنت</span>' : ''}<span class="cn num">#${cmtNum(l, c.id) || n}</span><span class="ct">${timeAgo(c.t)}</span></div>
      ${c.replyTo ? `<button class="reply-ref" data-action="cmt-jump" data-c="${c.replyTo.id}">↩ رد على <b>@${esc(c.replyTo.by)}</b> <span class="num">#${cmtNum(l, c.replyTo.id) || '–'}</span></button>` : ''}
      ${c.audio ? voiceHTML(c) : `<p dir="auto" ${IS_EN ? 'data-raw' : ''}>${mentionize(c.text, l)}</p>`}
      ${!c.audio && TR_STATE[c.id] ? `<div class="tr-box ${TR_STATE[c.id] === '…' ? 'loading' : ''}" data-raw dir="auto">${TR_STATE[c.id] === '…' ? `<span class="typing"><i></i><i></i><i></i></span>` : `<span class="tr-lbl">${icon('globe', 'xs')} ${T('مترجم')}</span><span class="tr-txt" dir="auto">${esc(TR_STATE[c.id])}</span>`}</div>` : ''}
      <div class="cmt-acts">
        <button class="cmt-like ${c.liked ? 'on' : ''}" data-action="cmt-like" data-l="${l.id}" data-c="${c.id}" aria-label="إعجاب">${icon('heart', 'xs')} <span class="num">${c.likes || ''}</span></button>
        <button class="cmt-rep" data-action="cmt-reply" data-c="${c.id}">${icon('reply', 'xs flip')} رد</button>
        ${c.audio || !c.text || !cmtForeign(c.text) ? '' : `<button class="cmt-tr" data-action="cmt-tr" data-c="${c.id}">${icon('globe', 'xs')} ${TR_STATE[c.id] && TR_STATE[c.id] !== '…' ? 'عرض الأصل' : 'ترجمة'}</button>`}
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
    ${shown.length < all.length ? `<button class="link more-c" data-action="all-comments">عرض كل التعليقات (${all.length}) ${icon('chevL', 'xs')}</button>` : ''}
    <div class="cmt-compose">
      <div class="reply-bar ${r ? 'on' : ''}">${r ? `↩ رد على <b>@${esc(r.by)}</b> <span class="num">#${cmtNum(l, r.id)}</span>` : ''}<button type="button" data-action="cmt-reply-x" aria-label="إلغاء">✕</button></div>
      <div class="mention-pop" id="mPop"></div>
      <form class="cmt-form" data-form="comment" data-id="${l.id}">
        <div class="rec-ui"><span class="rec-dot"></span><span class="rec-t num">0:00</span><small class="rec-m num">/ 1:00</small><span class="rec-wave">${'<i></i>'.repeat(16)}</span><button type="button" class="rec-x" data-action="cmt-rec-x" aria-label="إلغاء">${icon('trash', 'sm')}</button></div>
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
  if (scrollToId) setTimeout(() => { // the page stays; it moves only when the new comment is out of sight
    const el = $('#cm-' + scrollToId, o.el), sc = $('#dScroll', o.el); if (!el || !sc) return;
    const a = sc.getBoundingClientRect(), b = el.getBoundingClientRect(); if (b.top < a.top + 70 || b.bottom > a.bottom - 110) sc.scrollTo({ top: sc.scrollTop + b.top - a.top - a.height / 2, behavior: 'smooth' });
  }, 460);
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
async function startRec(form, onDone) {
  if (rec.mr) return stopRec(true);
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('جهازك ما يدعم التسجيل الصوتي');
  try { rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return toast('الميكروفون غير مسموح — فعّل الإذن من إعدادات المتصفح'); }
  rec.chunks = []; rec.form = form; rec.onDone = onDone || ((url, dur) => addComment(+form.dataset.id, { audio: url, dur }));
  rec.mr = new MediaRecorder(rec.stream);
  rec.mr.ondataavailable = e => { if (e.data.size) rec.chunks.push(e.data); };
  rec.mr.start(); rec.t0 = Date.now(); haptic(12);
  form.classList.add('recording');
  const t = $('.rec-t', form);
  rec.timer = setInterval(() => { const s = (Date.now() - rec.t0) / 1000; t.textContent = fmtDur(s); if (s >= 60) { stopRec(true); toast('وصلت دقيقة، وهي أطول مدة. اسمعه وأرسله إذا ناسبك'); } }, 200);
}
function stopRec(send) {
  if (!rec.mr) return;
  const dur = (Date.now() - rec.t0) / 1000, mr = rec.mr, done = rec.onDone;
  clearInterval(rec.timer);
  rec.form?.classList.remove('recording');
  mr.onstop = async () => {
    rec.stream?.getTracks().forEach(t => t.stop());
    if (send && dur >= 0.8 && rec.chunks.length) {
      const url = await blobToDataURL(new Blob(rec.chunks, { type: mr.mimeType || 'audio/webm' }));
      done(url, Math.round(dur * 10) / 10);
    } else if (send) toast('التسجيل قصير جداً');
    rec.chunks = [];
  };
  rec.mr = null;
  mr.stop();
}

/* ── تشغيل التعليق الصوتي ── */
let vAudio = null, vCur = null;
function findAudio(id) {
  const o = stack.at(-1); if (!o) return null;
  if (o.type === 'details') return findL(o.data.id)?.comments.find(x => x.id === id);
  if (o.type === 'chat') return S.convos.find(x => x.id === o.data.id)?.messages.find(m => m.id === id);
  return null;
}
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
  const c = findAudio(cid); if (!c) return;
  const box = $(`.vplay[data-c="${cid}"]`, stack.at(-1).el); if (!box) return;
  if (vCur === cid && vAudio && !vAudio.paused) { vAudio.pause(); return; }
  // like WhatsApp: a paused note resumes where it stopped
  if (vCur === cid && vAudio && vAudio.paused && vAudio.currentTime > 0 && !vAudio.ended) { vAudio.play().catch(() => toast('تعذّر تشغيل المقطع')); return; }
  if (vAudio) { vAudio.pause(); $$('.vplay.playing, .vplay.paused').forEach(b => { b.classList.remove('playing', 'paused'); b.style.removeProperty('--p'); $$('.vwave i', b).forEach(i => i.classList.remove('on')); $('.vbtn', b).innerHTML = icon('play', 'sm'); }); }
  const a = vAudio = new Audio(c.audio === 'synth' ? synthVoice(c.dur || 3) : c.audio); vCur = cid;
  const bars = $$('.vwave i', box), t = $('.vt', box);
  const dur = () => (isFinite(a.duration) && a.duration > 0 ? a.duration : c.dur || 1);
  // the bar moves smoothly (every frame while playing, not 4 times a second) and a dot shows where it is
  const paint = () => { const p = Math.min(1, a.currentTime / dur()); box.style.setProperty('--p', p.toFixed(4)); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length <= p)); t.textContent = fmtDur(a.currentTime); };
  const tick = () => { if (vAudio !== a || a.paused) return; paint(); requestAnimationFrame(tick); };
  a.ontimeupdate = paint; box._paint = paint; // seeking repaints with the current note
  a.onplay = () => { box.classList.add('playing'); box.classList.remove('paused'); $('.vbtn', box).innerHTML = icon('pause', 'sm'); requestAnimationFrame(tick); };
  a.onpause = () => { if (a.ended) return; box.classList.remove('playing'); box.classList.add('paused'); $('.vbtn', box).innerHTML = icon('play', 'sm'); paint(); };
  a.onended = () => { box.classList.remove('playing', 'paused'); box.style.removeProperty('--p'); $('.vbtn', box).innerHTML = icon('play', 'sm'); bars.forEach(b => b.classList.remove('on')); t.textContent = fmtDur(c.dur || 1); };
  // tap or drag on the bar to jump (the bar runs with the reading direction)
  const wave = $('.vwave', box);
  if (wave && !wave._seek) {
    wave._seek = true;
    const seek = e => {
      if (vCur !== cid || !vAudio) return;
      const r = wave.getBoundingClientRect(), rtl = getComputedStyle(wave).direction === 'rtl';
      const p = Math.max(0, Math.min(1, (rtl ? r.right - e.clientX : e.clientX - r.left) / r.width));
      vAudio.currentTime = p * (isFinite(vAudio.duration) && vAudio.duration > 0 ? vAudio.duration : c.dur || 1); box._paint?.();
    };
    wave.addEventListener('pointerdown', e => { if (vCur !== cid) return; e.stopPropagation(); seek(e); wave.setPointerCapture?.(e.pointerId); });
    wave.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') { if (wave.hasPointerCapture?.(e.pointerId)) seek(e); } });
  }
  a.play().catch(() => toast('تعذّر تشغيل المقطع'));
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

/* =========================================================
   v2.6 — ترجمة التعليقات
   ========================================================= */
const TR_STATE = {}, TR_CACHE = new Map();
async function translateText(text) {
  const src = text.trim(), to = /[\u0600-\u06FF]/.test(src) ? 'en' : 'ar', key = to + '|' + src;
  if (TR_CACHE.has(key)) return TR_CACHE.get(key);
  let out = null;
  if (to === 'en') out = EN_DICT.get(src) || null;
  else for (const [k, v] of EN_DICT) if (typeof v === 'string' && v.toLowerCase() === src.toLowerCase()) { out = k; break; }
  if (!out) {
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${to}&dt=t`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: 'q=' + encodeURIComponent(src),
      });
      const j = await r.json();
      out = (j?.[0] || []).map(x => x?.[0] || '').join('').trim() || null;
    } catch { out = null; }
  }
  if (out) TR_CACHE.set(key, out);
  return out;
}
function rerenderKeep(o) {
  const sc = $('.scroll', o.el), y = sc?.scrollTop || 0;
  OVR[o.type].render(o);
  const sc2 = $('.scroll', o.el); if (sc2) sc2.scrollTop = y;
}

/* =========================================================
   v2.6 — المحادثة: فويس، رد، تعديل، حذف، اتصال، قائمة
   ========================================================= */
const convoOf = o => S.convos.find(x => x.id === o.data.id);
const fmtMobile = p => String(p).replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
function personPhone(name, l) {
  if (l && !l.mine && l.seller?.name === name) return { phone: NO_PHONE, hidden: l.showPhone === false };
  return { phone: NO_PHONE, hidden: false };
}
// batch 1: accepting an offer (no payment): the seller accepts one offer at a time, and others can still make offers
const offerOf = m => { const x = !m.deleted && typeof m.text === 'string' && m.text.match(/^أسوم بـ ([\d,]+) ريال$/); return x ? +x[1].replace(/,/g, '') : 0; };
const offerIsMine = (l, c) => { const a = l?.acceptedOffer; return !!a && (a.convo === c.id || (!!c.peer && a.peer === c.peer)); };
function offerBarHTML(c, m) {
  const v = offerOf(m), l = v && findL(c.listingId); if (!l) return '';
  const a = l.acceptedOffer, here = offerIsMine(l, c) && +a.v === v;
  if (m.from === 'me') return here && !l.mine ? `<span class="m-offer ok">✅ البائع قبل سومك</span>` : '';
  if (!l.mine || l.status !== 'active') return '';
  if (here) return `<span class="m-offer ok">✅ قبلت هالسوم · <button class="link" data-action="offer-unaccept" data-id="${l.id}">إلغاء القبول</button></span>`;
  if (a) return `<span class="m-offer">عندك سوم مقبول ثاني — ألغه أول عشان تقبل هذا</span>`;
  return `<button class="btn sm lime m-offer-btn" data-action="offer-accept" data-id="${l.id}" data-c="${c.id}" data-v="${v}">🤝 اقبل السوم</button>`;
}
function msgHTML(c, m) {
  const me = m.from === 'me';
  const q = m.replyTo ? `<button class="m-quote" data-action="msg-jump" data-m="${m.replyTo.id}"><b>${m.replyTo.from === 'me' ? 'أنت' : esc(c.with)}</b><span>${esc(String(m.replyTo.text).slice(0, 80))}</span></button>` : '';
  const body = (m.req && !m.deleted ? reqMsgCardHTML(m) : '') + (m.deleted ? `<i class="m-del">🚫 ${me ? 'حذفت هذه الرسالة' : 'تم حذف هذه الرسالة'}</i>` : m.audio ? voiceHTML(m) : m.img ? `<img class="m-img" src="${m.img}" alt="" data-action="m-img" data-m="${m.id}">` : `<span class="m-txt">${esc(m.text)}</span>`);
  const chips = m.chips && !m.deleted && c.messages.at(-1) === m ? `<div class="m-chips">${m.chips.map(x => `<button class="chip sm" data-action="sup-pick" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
  return `<div class="msg ${me ? 'me' : 'them'} ${m.audio ? 'voice' : ''}" id="msg-${m.id}" data-action="msg-act" data-m="${m.id}">${q}${body}${offerBarHTML(c, m)}${window.meetBar ? meetBar(c, m) : ''}<span class="t">${m.edited && !m.deleted ? 'معدّلة · ' : ''}${clock(m.t)}${me && S.settings.readReceipts !== false ? ((m.seen || (!c.peer && c.messages.some(x => x.from === 'them' && x.t > m.t))) ? ' <i class="tk seen" aria-label="انقرت">✓✓</i>' : ' <i class="tk" aria-label="انرسلت">✓</i>') : ''}</span></div>${chips}`;
}
// ready questions about what the ad itself does not say
const quickAsk = l => {
  const has = k => l && extraSpecs(l).some(x => x[0] === k), out = ['متوفر؟'];
  if (l?.priceType === 'negotiable') out.push('آخر سعر؟');
  if (l?.cat === 'cars') { if (!has('الحوادث')) out.push('فيها صدمة أو صبغ؟'); if (!has('الممشى')) out.push('كم ممشاها؟'); out.push('الفحص ساري؟'); }
  else if (l?.cat === 'phones' && !has('البطارية')) out.push('كم صحة البطارية؟');
  else if (['electronics', 'appliances'].includes(l?.cat)) out.push('فيه ضمان؟');
  return [...out, 'وين الموقع؟', 'أبي صور زيادة'];
};
function chatFootHTML(c, l) {
  if (c.blocked) return `<div class="blocked-bar">${icon('shield', 'sm')}<span>حظرت ${esc(c.with)} — ما يقدر يراسلك</span><button class="link" data-action="chat-op" data-op="block">إلغاء الحظر</button></div>`;
  const rq = c.reqId && reqById(c.reqId); // a chat about a request has its own ready words
  return `${c.support || (c.reqId && !rq) ? '' : `<div class="chips">${(rq ? (reqMine(rq) ? ['متوفر؟', 'آخر سعر؟', 'وين الموقع؟', 'أبي صور زيادة'] : ['متوفر عندي', 'أرسل لك صور؟', 'وين حيّك؟']) : l?.mine ? ['متوفر ✓', 'تقدر تمر اليوم', 'السعر نهائي'] : quickAsk(l)).map((q, i) => `<button class="chip sm" data-action="quick-msg" data-text="${q}">${q}</button>${i ? '' : `<button class="chip sm" data-action="meet-open">${icon('clock', 'xs')} موعد معاينة</button>`}`).join('')}</div>`}
    <div class="reply-bar" id="chBar"></div>
    <form class="composer" data-form="chat" data-id="${c.id}">
      <div class="rec-ui"><span class="rec-dot"></span><span class="rec-t num">0:00</span><small class="rec-m num">/ 1:00</small><span class="rec-wave">${'<i></i>'.repeat(16)}</span><button type="button" class="rec-x" data-action="chat-rec-x" aria-label="إلغاء">${icon('trash', 'sm')}</button></div>
      <input name="msg" placeholder="اكتب رسالة…" autocomplete="off" enterkeyhint="send">
      <button type="button" class="att-c" data-action="chat-attach" aria-label="إرفاق صورة">${icon('image', 'sm')}</button>
      <button type="button" class="mic-c" data-action="chat-rec" aria-label="رسالة صوتية">${icon('mic', 'sm')}</button>
      <button class="send" aria-label="إرسال">${icon('send', 'sm flip')}</button>
    </form>`;
}
function chatBar(o) {
  const bar = $('#chBar', o.el); if (!bar) return;
  const c = convoOf(o);
  const r = o.replyTo && c.messages.find(m => m.id === o.replyTo), e = o.editing && c.messages.find(m => m.id === o.editing);
  bar.classList.toggle('on', !!(r || e));
  bar.innerHTML = e ? `✏️ <span>تعديل الرسالة</span><button type="button" data-action="chat-bar-x" aria-label="إلغاء">✕</button>`
    : r ? `↩ <span>رد على <b>${r.from === 'me' ? 'رسالتك' : esc(c.with)}</b>: ${esc(r.audio ? '🎙️ رسالة صوتية' : String(r.text).slice(0, 50))}</span><button type="button" data-action="chat-bar-x" aria-label="إلغاء">✕</button>` : '';
}
function focusComposer(o, val) {
  const inp = $('.composer input[name=msg]', o.el); if (!inp) return;
  if (val != null) inp.value = val;
  $('.composer', o.el).classList.toggle('typing', !!inp.value.trim());
  $('.send', o.el)?.classList.toggle('ready', !!inp.value.trim());
  setTimeout(() => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }, 60);
}
function openCallSheet(name, l, convoId) {
  const { phone, hidden } = personPhone(name, l);
  openSheet(`<div class="call-sh">
    ${avaHTML(name, 'xl', true)}
    <h3>${esc(name)}</h3>
    ${phone === NO_PHONE && !hidden ? `<p class="sub">الاتصال بالرقم يشتغل قريباً. راسله بالمحادثة الحين، ويوصلك رده هنا.</p>
      <button class="btn lime block" data-action="close-sheet">تمام</button>`
    : hidden ? `<p class="sub">${icon('eyeOff', 'xs')} يفضّل التواصل بالمحادثة — رقمه مخفي</p>
      <button class="btn lime block" data-action="call-ask" data-id="${convoId || ''}" data-lid="${l?.id || ''}">${icon('chat', 'sm')} اطلب رقمه بالمحادثة</button>`
    : `<p class="call-num num" dir="ltr">${fmtMobile(phone)}</p>
      <a class="btn lime block" href="tel:${phone}" data-action="call-dial">${icon('phone', 'sm')} اتصال</a>
      <div class="call-row">
        <button class="btn" data-action="call-copy" data-v="${phone}">${icon('copy', 'sm')} نسخ الرقم</button>
        <a class="btn wa-btn" href="https://wa.me/${NO_WA}" target="_blank" rel="noopener">${icon('wa', 'sm')} واتساب</a>
      </div>`}
    <p class="hint call-safe">${icon('shield', 'xs')} لا تحوّل أي مبلغ قبل ما تعاين السلعة</p>
  </div>`);
}
function msgActSheet(o, m) {
  const c = convoOf(o), me = m.from === 'me';
  const ops = [
    !m.deleted && ['reply', 'reply', 'رد'],
    !m.deleted && m.text && ['copy', 'copy', 'نسخ النص'],
    me && !m.deleted && m.text && ['edit', 'type', 'تعديل'],
    ['del', 'trash', me && !m.deleted ? 'حذف للجميع' : 'حذف من عندي'],
  ].filter(Boolean);
  const prev = m.deleted ? '🚫' : m.img ? `<img class="m-prev-img" src="${m.img}" alt="">` : m.audio ? `🎙️ رسالة صوتية · <span class="num">${fmtDur(m.dur || 1)}</span>` : esc(m.text);
  openSheet(`<div class="m-prev ${me ? 'me' : ''}"><b>${me ? 'أنت' : esc(c.with)}</b><p>${prev}</p></div>
    <div class="act-list">${ops.map(([k, ic, t]) => `<button class="act ${k === 'del' ? 'danger' : ''}" data-action="msg-do" data-op="${k}" data-m="${m.id}">${icon(ic, k === 'reply' ? 'sm flip' : 'sm')}<span>${t}</span></button>`).join('')}</div>`);
}
function chatMenu(o) {
  const c = convoOf(o), l = findL(c.listingId);
  const row = (op, ic, t, extra = '') => `<button class="act ${op === 'del' || op === 'block' ? 'danger' : ''}" data-action="chat-op" data-op="${op}">${ic}<span>${t}</span>${extra}</button>`;
  if (c.support) return openSheet(`<h3>${esc(c.with)} <span class="off-tag">رسمي</span></h3>
    <div class="act-list">
      <button class="act" data-action="sup-info">${icon('info', 'sm')}<span>عن فريق الدعم</span></button>
      ${row('clear', '🧹', 'مسح الرسائل')}
      ${row('del', icon('trash', 'sm'), 'حذف المحادثة')}
    </div>`);
  openSheet(`<h3>${esc(c.with)}</h3>
    <div class="act-list">
      ${l ? `<button class="act" data-action="open" data-id="${l.id}">${icon('image', 'sm')}<span>عرض الإعلان</span></button>` : ''}
      <button class="act" data-action="seller" data-name="${esc(c.with)}">${icon('user', 'sm')}<span>عرض الملف</span></button>
      ${row('pin', '📌', c.pinned ? 'إلغاء التثبيت' : 'تثبيت المحادثة فوق')}
      ${row('mute', c.muted ? '🔔' : '🔕', c.muted ? 'تشغيل الإشعارات' : 'كتم الإشعارات')}
      ${row('clear', '🧹', 'مسح الرسائل')}
      ${row('report', icon('flag', 'sm'), 'إبلاغ')}
      ${row('block', icon('shield', 'sm'), c.blocked ? 'إلغاء الحظر' : 'حظر')}
      ${row('del', icon('trash', 'sm'), 'حذف المحادثة')}
    </div>`);
}

Object.assign(EXTRA_ACTIONS, {
  'cmt-tr': async d => {
    const o = curOv('details'); if (!o) return;
    const c = findL(o.data.id)?.comments.find(x => x.id === d.c); if (!c?.text) return;
    if (TR_STATE[c.id] && TR_STATE[c.id] !== '…') { delete TR_STATE[c.id]; return rerenderKeep(o); }
    if (TR_STATE[c.id] === '…') return;
    TR_STATE[c.id] = '…'; rerenderKeep(o); haptic(5);
    const out = await translateText(c.text);
    if (out) TR_STATE[c.id] = out; else { delete TR_STATE[c.id]; toast('تعذّرت الترجمة — تأكد من اتصالك بالإنترنت'); }
    const o2 = curOv('details'); if (o2) rerenderKeep(o2);
  },
  call: d => {
    if (d.id) { const c = S.convos.find(x => x.id === d.id); return openCallSheet(c.with, findL(c.listingId), c.id); }
    const l = findL(d.lid); if (l) openCallSheet(l.seller.name, l, '');
  },
  'call-dial': () => { toast('📞 جاري الاتصال…'); haptic(10); },
  'call-copy': d => { closeSheet(); navigator.clipboard?.writeText(d.v).then(() => toast('تم نسخ الرقم ✓'), () => toast('تعذّر النسخ — الرقم: ' + d.v)); },
  'call-ask': d => {
    closeSheet(true);
    let o = curOv('chat');
    if (!o) { startChat(+d.lid); o = curOv('chat'); }
    if (o) setTimeout(() => OVR.chat.send(o, 'ممكن رقمك للتواصل؟'), o.data.id === d.id ? 0 : 450);
  },
  'chat-rec': (d, el) => {
    const o = curOv('chat'); if (!o) return;
    const f = el.closest('form'); startRec(f, (url, dur) => window.voicePrev(f, url, dur)); // listen first, then send
  },
  'chat-rec-x': () => { stopRec(false); toast('تم إلغاء التسجيل'); },
  'msg-act': (d, el, e) => {
    const o = curOv('chat'); if (!o || rec.mr || (o.swiped && Date.now() - o.swiped < 450)) return;
    const m = convoOf(o).messages.find(x => x.id === d.m); if (m) { haptic(8); msgActSheet(o, m); }
  },
  'msg-jump': (d, el, e) => {
    e?.stopPropagation?.();
    const o = curOv('chat'), t = o && $('#msg-' + d.m, o.el); if (!t) return toast('الرسالة الأصلية محذوفة');
    t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.remove('hl'); t.offsetWidth; t.classList.add('hl');
  },
  'msg-do': d => {
    const o = curOv('chat'); if (!o) return;
    const c = convoOf(o), m = c.messages.find(x => x.id === d.m); closeSheet(); if (!m) return;
    if (d.op === 'reply') { o.replyTo = m.id; o.editing = null; chatBar(o); focusComposer(o); }
    else if (d.op === 'copy') navigator.clipboard?.writeText(m.text).then(() => toast('تم نسخ النص ✓'), () => toast('تعذّر النسخ'));
    else if (d.op === 'edit') { o.editing = m.id; o.replyTo = null; chatBar(o); focusComposer(o, m.text); }
    else if (d.op === 'del') {
      if (m.from === 'me' && !m.deleted) { m.deleted = true; delete m.text; delete m.audio; }
      else c.messages.splice(c.messages.indexOf(m), 1);
      save(); haptic(10); OVR.chat.renderMsgs(o, false); toast('تم حذف الرسالة');
    }
  },
  'chat-bar-x': () => { const o = curOv('chat'); if (!o) return; const wasEdit = !!o.editing; o.replyTo = o.editing = null; chatBar(o); if (wasEdit) focusComposer(o, ''); },
  'chat-menu': () => { const o = curOv('chat'); if (o) chatMenu(o); },
  'chat-op': d => {
    const o = curOv('chat'); if (!o) return;
    const c = convoOf(o);
    switch (d.op) {
      case 'pin': c.pinned = !c.pinned; save(); closeSheet(); toast(c.pinned ? '📌 ثبّتنا المحادثة أعلى القائمة' : 'ألغينا التثبيت'); break;
      case 'mute': c.muted = !c.muted; save(); closeSheet(); toast(c.muted ? '🔕 كتمنا إشعارات هذي المحادثة' : '🔔 رجعنا الإشعارات'); break;
      case 'report': closeSheet(true); openReportSheet({ seller: c.with }); break;
      case 'block': c.blocked = !c.blocked; save(); closeSheet(); OVR.chat.render(o); toast(c.blocked ? `حظرت ${c.with}` : 'ألغيت الحظر'); break;
      case 'clear': confirmSheet('مسح كل الرسائل؟', 'بتنمسح الرسائل من عندك فقط، والمحادثة تبقى.', 'مسح', () => ACTIONS['chat-op']({ op: 'clear-yes' })); break;
      case 'clear-yes': c.messages = []; save(); closeSheet(); OVR.chat.renderMsgs(o, false); toast('تم مسح الرسائل'); break;
      case 'del': confirmSheet('حذف المحادثة؟', 'بتنحذف المحادثة وكل رسائلها من عندك، وما تقدر ترجعها.', 'حذف', () => ACTIONS['chat-op']({ op: 'del-yes' })); break;
      case 'del-yes': S.convos.splice(S.convos.indexOf(c), 1); save(); closeSheet(); pop(); setTimeout(renderTab, 50); toast('تم حذف المحادثة'); break;
    }
  },
});

/* =========================================================
   v2.6 — تقييمات المعلن (كلها، مع توزيع النجوم)
   ========================================================= */
const REV5 = SELLER_REVIEWS.filter(r => r[0] === 5).map(r => r[1]).concat([
  'وصلت السلعة بحالة ممتازة، شكراً لك', 'سعره معقول ومتعاون بالسوم', 'ثاني مرة أشتري منه وما قصّر', 'رد سريع ومواعيده مضبوطة',
  'السلعة نظيفة مثل الصور بالضبط', 'رجّال كفو والله يبارك له',
]);
const REV4 = SELLER_REVIEWS.filter(r => r[0] === 4).map(r => r[1]).concat([
  'كويس بس الرد كان متأخر شوي', 'السلعة زينة وفيها خدش بسيط ذكره بالإعلان', 'التعامل ممتاز، الموقع كان بعيد شوي علي',
]);
const REVIEWERS_X = REVIEWERS.concat(['سلطان', 'ريم', 'بندر', 'لمى', 'فهد', 'هيا', 'ماجد', 'جود', 'تركي', 'العنود', 'سعود', 'دانة']);
function sellerReviews(name, rating) {
  const h = hashStr(name), n = 6 + (h % 19);
  const n5 = Math.round(n * Math.min(1, Math.max(0, rating - 4)));
  const order = [...Array(n).keys()].sort((a, b) => hashStr(name + a) - hashStr(name + b));
  const five = new Set(order.slice(0, n5));
  return Array.from({ length: n }, (_, k) => {
    const pool = five.has(k) ? REV5 : REV4;
    const id = 'r' + h + '_' + k;
    const who = REVIEWERS_X.filter(x => x !== name && !name.includes(x)); // nobody reviews themselves
    return { id, by: who[(h + k * 5) % who.length], stars: five.has(k) ? 5 : 4, text: pool[(h + k * 7) % pool.length], t: Date.now() - (k + 1) * (1 + ((h + k) % 5)) * 86400e3,
      verified: hashStr(id + 'v') % 5 !== 0, helpful: hashStr(id + 'h') % 9 };
  }).sort((a, b) => b.t - a.t);
}
/* المعدّل من التقييمات الموثّقة فقط (إذا وُجدت) — عشان ما أحد ينظلم بتقييم من شخص ما تعامل معه */
const revN = n => IS_EN ? `${n} review${n === 1 ? '' : 's'}` : n === 1 ? 'تقييم واحد' : n === 2 ? 'تقييمين' : `${n} ${n <= 10 ? 'تقييمات' : 'تقييم'}`;
function ratingAvg(all) {
  const base = all.filter(r => r.verified && !revMeta(r).hidden);
  const use = base.length ? base : all;
  return use.length ? use.reduce((a, r) => a + r.stars, 0) / use.length : 0;
}
const revMeta = r => (S.revMeta = S.revMeta || {})[r.id] || {};
const setRevMeta = (id, patch) => { S.revMeta = S.revMeta || {}; S.revMeta[id] = { ...(S.revMeta[id] || {}), ...patch }; save(); };
function allReviewsOf(name) {
  if (name === USER.name) return myReviews();
  return sellerInfo(name).reviews;
}
function reviewCardHTML(r, aboutMe) {
  const m = revMeta(r), mineReview = r.by === USER.name;
  const tr = TR_STATE[r.id];
  return `<div class="review" id="rv-${r.id}">
    ${mineReview ? avaHTML(r.by, 'xs') : `<button class="rv-ava" data-action="seller" data-name="${esc(r.by)}" aria-label="ملف المقيّم">${avaHTML(r.by, 'xs')}</button>`}
    <div class="rv-b">
      <div class="rv-h">${mineReview ? `<b>${esc(r.by)}</b><span class="s-tag me">تقييمك</span>` : `<button class="rv-name" data-action="seller" data-name="${esc(r.by)}">${esc(r.by)}</button>`}${r.role === 'buyer' ? '<span class="s-tag">كمشتري</span>' : ''}${starsHTML(r.stars)}</div>
      <div class="rv-meta">${r.verified ? `<span class="rv-ver">${icon('check', 'xs')} صفقة موثّقة</span>` : '<span class="rv-unver">بدون صفقة موثّقة</span>'}<span>${timeAgo(r.t)}</span></div>
      <p ${IS_EN ? 'data-raw dir="auto"' : ''}>${esc(r.text)}</p>
      ${tr ? `<div class="tr-box ${tr === '…' ? 'loading' : ''}" data-raw dir="auto">${tr === '…' ? '<span class="typing"><i></i><i></i><i></i></span>' : `<span class="tr-lbl">${icon('globe', 'xs')} ${T('مترجم')}</span><span class="tr-txt" dir="auto">${esc(tr)}</span>`}</div>` : ''}
      ${m.reply ? `<div class="rv-reply"><b>${icon('reply', 'xs flip')} ${aboutMe ? 'ردّك' : 'رد البائع'}</b><p>${esc(m.reply)}</p></div>` : ''}
      ${m.reported ? `<div class="rv-flag">🚩 بلّغت عن هذا التقييم — قيد المراجعة</div>` : ''}
      <div class="cmt-acts">
        <button class="cmt-like ${m.helpful ? 'on' : ''}" data-action="rv-help" data-id="${r.id}">👍 مفيد <span class="num">${(r.helpful || 0) + (m.helpful ? 1 : 0) || ''}</span></button>
        <button data-action="rv-tr" data-id="${r.id}">${icon('globe', 'xs')} ${tr && tr !== '…' ? 'عرض الأصل' : 'ترجمة'}</button>
        ${aboutMe && !mineReview ? `<button data-action="rv-reply" data-id="${r.id}">${icon('reply', 'xs flip')} ${m.reply ? 'تعديل الرد' : 'رد'}</button>` : ''}
        ${!mineReview && !m.reported ? `<button data-action="rv-report" data-id="${r.id}">${icon('flag', 'xs')} إبلاغ</button>` : ''}
      </div>
    </div>
  </div>`;
}
function reviewsSecHTML(o, s, opts = {}) {
  const all = s.reviews, n = all.length, aboutMe = s.name === USER.name;
  const avg = ratingAvg(all), nv = all.filter(r => r.verified).length;
  const cnt = st => all.filter(r => r.stars === st).length;
  const list = o.revF === 'v' ? all.filter(r => r.verified) : o.revF ? all.filter(r => r.stars === o.revF) : all;
  const shown = o.allRev || opts.all ? list : list.slice(0, 4);
  return `<div class="d-sec" id="revSec">
    ${opts.noTitle ? '' : `<h3>التقييمات <span class="c num">${n}</span></h3>`}
    <div class="rv-sum">
      <div class="rv-big"><b class="num">${avg.toFixed(1)}</b>${starsHTML(avg)}<span class="num">${revN(n)}</span></div>
      <div class="rv-bars">${[5, 4, 3, 2, 1].map(st => `<button class="rv-bar ${o.revF === st ? 'on' : ''}" data-action="rev-f" data-s="${st}" ${cnt(st) ? '' : 'disabled'}><span class="num">${st} ★</span><i><b style="width:${n ? cnt(st) / n * 100 : 0}%"></b></i><span class="num">${cnt(st)}</span></button>`).join('')}</div>
    </div>
    <button class="rv-trust ${o.revF === 'v' ? 'on' : ''}" data-action="rev-f" data-s="v">${icon('shield', 'xs')} <span class="num">${nv && nv < n ? (IS_EN ? `The average counts ${revN(nv)} after a verified deal. The other ${n - nv} show but don’t count.` : `المعدّل من ${revN(nv)} بعد صفقة موثّقة، و${n - nv === 1 ? 'واحد' : n - nv} بدون صفقة يظهر وما ينحسب`) : (IS_EN ? 'Verified deals only' : 'التقييمات بعد صفقة موثّقة')}</span><em>${o.revF === 'v' ? '✕' : 'عرضها'}</em></button>
    ${o.revF && o.revF !== 'v' ? `<div class="rv-fl"><span class="num">يعرض تقييمات ${o.revF} نجوم فقط (${list.length})</span><button class="link" data-action="rev-f" data-s="0">✕ عرض الكل</button></div>` : ''}
    <div class="reviews">${shown.map(r => reviewCardHTML(r, aboutMe)).join('')}</div>
    ${shown.length < list.length ? `<button class="btn block outline rv-more" data-action="rev-all"><span class="num">عرض كل التقييمات (${list.length})</span> ${icon('chev', 'xs')}</button>` : ''}
    ${aboutMe ? `<p class="rv-policy">${icon('info', 'xs')} ما تقدر تحذف أو تعدّل تقييم وصلك — تقدر ترد عليه مرة وحدة، أو تبلّغ عنه إذا فيه إساءة أو المقيّم ما تعامل معك، ونراجعه.</p>`
      : `<button class="btn block outline" style="margin-top:12px" data-action="rate-seller" data-name="${esc(s.name)}">⭐ قيّم البائع</button>`}
  </div>`;
}
const revOv = () => { const o = stack.at(-1); return o && (o.type === 'seller' || o.type === 'myreviews') ? o : null; };
const revOwner = o => o.type === 'myreviews' ? USER.name : o.data.name;
const findReview = (o, id) => allReviewsOf(revOwner(o)).find(r => r.id === id);
const OVR_MYREVIEWS = {
  refresh(o) { this.render(o); },
  render(o) {
    const y = $('.scroll', o.el)?.scrollTop || 0;
    o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>التقييمات اللي وصلتني</h2></div>
      <div class="scroll"><div class="d-body" style="padding-top:4px">${reviewsSecHTML(o, { name: USER.name, reviews: myReviews() }, { all: true, noTitle: true })}<div style="height:40px"></div></div></div>`;
    $('.scroll', o.el).scrollTop = y;
  },
};
const REV_REPORT = [
  ['abuse', 'ألفاظ مسيئة أو تهديد'], ['nodeal', 'المقيّم ما تعامل معي أصلاً'], ['fake', 'تقييم مزيّف أو من منافس'],
  ['private', 'فيه معلومات شخصية'], ['wrong', 'معلومات غير صحيحة عن الصفقة'], ['other', 'أخرى'],
];
Object.assign(EXTRA_ACTIONS, {
  'rev-f': d => { const o = revOv(); if (!o) return; const s = d.s === 'v' ? 'v' : +d.s; o.revF = o.revF === s || !s ? 0 : s; o.allRev = false; haptic(5); rerenderKeep(o); },
  'rev-jump': () => { const o = curOv('seller'); const t = o && $('#revSec', o.el); t?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'rev-all': () => { const o = revOv(); if (!o) return; o.allRev = true; haptic(5); rerenderKeep(o); },
  'rv-help': d => { const o = revOv(); if (!o) return; const r = findReview(o, d.id); if (!r) return; setRevMeta(r.id, { helpful: !revMeta(r).helpful }); haptic(6); rerenderKeep(o); },
  'rv-tr': async d => {
    const o = revOv(); if (!o) return; const r = findReview(o, d.id); if (!r) return;
    if (TR_STATE[r.id] && TR_STATE[r.id] !== '…') { delete TR_STATE[r.id]; return rerenderKeep(o); }
    if (TR_STATE[r.id] === '…') return;
    TR_STATE[r.id] = '…'; rerenderKeep(o);
    const out = await translateText(r.text);
    if (out) TR_STATE[r.id] = out; else { delete TR_STATE[r.id]; toast('تعذّرت الترجمة — تأكد من اتصالك بالإنترنت'); }
    const o2 = revOv(); if (o2) rerenderKeep(o2);
  },
  'rv-reply': d => {
    const o = revOv(); if (!o) return; const r = findReview(o, d.id); if (!r) return;
    openSheet(`<h3>الرد على تقييم ${esc(r.by)}</h3><p class="sub">ردّك يظهر للكل تحت التقييم. خلّه هادي ومختصر — الرد المحترم يكسب ثقة المشترين.</p>
      <form data-form="rv-reply" data-id="${r.id}"><textarea class="input" name="t" rows="3" maxlength="1000" placeholder="مثال: شكراً لك، والخدش كان مذكور بالإعلان 🙏">${esc(revMeta(r).reply || '')}</textarea>
      <button class="btn lime block" style="margin-top:12px">نشر الرد</button></form>`, { onMount: sh => setTimeout(() => $('textarea', sh)?.focus(), 350) });
  },
  'rv-report': d => {
    const o = revOv(); if (!o) return; const r = findReview(o, d.id); if (!r) return;
    openSheet(`<h3>الإبلاغ عن تقييم</h3><p class="sub">التقييم يبقى ظاهر لين يراجعه فريقنا، وإذا خالف القواعد ينحذف وما يُحسب بالمعدّل.</p>
      <form data-form="rv-report" data-id="${r.id}">${REV_REPORT.map(([k, t], i) => `<label class="opt radio"><input type="radio" name="reason" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}
      <textarea class="input" name="note" rows="3" maxlength="400" placeholder="اكتب السبب…" hidden style="margin-top:8px"></textarea>
      <button class="btn danger block" style="margin-top:12px">إرسال البلاغ</button></form>`, {
      onMount: sh => $$('input[name=reason]', sh).forEach(x => x.addEventListener('change', () => {
        const t = $('textarea[name=note]', sh), on = $('input[name=reason]:checked', sh)?.value === 'other';
        t.hidden = !on; if (on) t.focus();
      })),
    });
  },
});
Object.assign(EXTRA_FORMS, {
  'rv-reply': f => { const t = f.t.value.trim(); setRevMeta(f.dataset.id, { reply: t || undefined }); closeSheet(); haptic(10); toast(t ? '✅ تم نشر ردك' : 'تم حذف ردك'); const o = revOv(); if (o) rerenderKeep(o); },
  'rv-report': f => {
    const why = f.reason.value, note = String(f.note?.value || '').trim();
    if (why === 'other' && note.length < 3) { f.note.hidden = false; f.note.focus(); return toast('اكتب سبب البلاغ'); }
    // batch 1: the report reaches the moderators (it used to stay on this phone only)
    if (typeof CLOUD !== 'undefined' && CLOUD.user && /^sr\d+$/.test(f.dataset.id)) {
      const label = (REV_REPORT.find(x => x[0] === why) || [why, why])[1];
      CLOUD.sb.from('reports').insert({ target: 'review', target_id: f.dataset.id.slice(2), reason: label.slice(0, 80), note: note.slice(0, 500) || null }).then(() => { }, () => { });
    }
    setRevMeta(f.dataset.id, { reported: why, note: note || undefined }); closeSheet(); haptic(10); toast('🚩 وصلنا بلاغك — بنراجعه'); const o = revOv(); if (o) rerenderKeep(o); },
});

/* =========================================================
   v2.6 — البحث بالصورة (مقارنة الألوان والشكل مع صور الإعلانات)
   ========================================================= */
const FEAT_CACHE = new Map();
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
function imgFeat(im) {
  const N = 24, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d', { willReadFrequently: true });
  const w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h);
  x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data, hist = new Float32Array(64), gray = new Float32Array(64);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    hist[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)]++;
    const px = p % N, py = (p / N) | 0;
    gray[((py / 3) | 0) * 8 + ((px / 3) | 0)] += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  for (let i = 0; i < 64; i++) hist[i] /= N * N;
  const mean = gray.reduce((a, v) => a + v, 0) / 64; let nrm = 0;
  for (let i = 0; i < 64; i++) { gray[i] -= mean; nrm += gray[i] ** 2; }
  nrm = Math.sqrt(nrm) || 1; for (let i = 0; i < 64; i++) gray[i] /= nrm;
  return { hist, gray };
}
function featSim(a, b) {
  let h = 0, c = 0;
  for (let i = 0; i < 64; i++) { h += Math.min(a.hist[i], b.hist[i]); c += a.gray[i] * b.gray[i]; }
  return 0.65 * h + 0.35 * (c + 1) / 2;
}
async function listingFeat(l) {
  const src = l.photos?.[0]; if (!src) return null;
  if (FEAT_CACHE.has(src)) return FEAT_CACHE.get(src);
  try { const f = imgFeat(await loadImg(src)); FEAT_CACHE.set(src, f); return f; } catch { return null; }
}
async function runImgSearch(o) {
  const run = o.run = (o.run || 0) + 1;
  let q;
  try { q = imgFeat(await loadImg(o.data.src)); } catch { o.res = []; o.err = true; return OVR.imgsearch.render(o); }
  const pool = active().filter(l => !l.mine && l.photos?.[0]);
  const scored = (await Promise.all(pool.map(async l => { const f = await listingFeat(l); return f ? { l, s: featSim(q, f) } : null; }))).filter(Boolean);
  if (run !== o.run || !stack.includes(o)) return;
  scored.sort((a, b) => b.s - a.s);
  o.res = scored;
  o.cats = CATS.filter(c => scored.some(r => r.l.cat === c.id)).map(c => c.id);
  OVR.imgsearch.render(o);
}
const OVR_IMGSEARCH = {
  render(o) {
    // colours and shape alone cannot tell a watch from a phone: the person says what is in the photo, then the closest looks come first
    const res = o.res, list = res ? (o.cat ? res.filter(r => r.l.cat === o.cat).slice(0, 12) : []) : null, ask = res && !o.err && !o.cat && res.length;
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>البحث بالصورة</h2>
      </div>
      <div class="scroll">
        <div class="is-top">
          <div class="is-photo ${res ? '' : 'scanning'}"><img src="${o.data.src}" alt=""><i class="scanline"></i></div>
          <div class="is-info">
            ${!res ? `<b>نحلل الصورة…</b><span>نقارنها بصور الإعلانات المتوفرة</span>`
            : o.err ? `<b>ما قدرنا نقرأ الصورة</b><span>جرّب صورة ثانية بصيغة JPG أو PNG</span>`
            : ask ? `<b>وش اللي في الصورة؟</b><span>اختر القسم، ونطلع لك أقرب الإعلانات شكلاً ولوناً</span>`
            : `<b class="num">${o.cat ? catById(o.cat).name : ''}</b><span>الأقرب لصورتك باللون والشكل أول</span>`}
            <button class="link is-again" data-action="img-search">${icon('camera', 'xs')} صورة ثانية</button>
          </div>
        </div>
        ${res && !o.err && res.length ? `<div class="chips is-cats">${o.cats.map(c => `<button class="chip ${o.cat === c ? 'on' : ''}" data-action="is-cat" data-cat="${c}" aria-pressed="${o.cat === c}">${icon(CAT_ICON[c] || 'all', 'xs')} ${catById(c).name}</button>`).join('')}</div>` : ''}
        ${ask ? '' : !res ? `<div class="grid">${'<div class="card sk"><div class="media shimmer"></div></div>'.repeat(4)}</div>`
        : list.length ? `<div class="${h2Phone() ? 'c-home' : 'grid is-grid'}">${adsHTML(list.map(r => r.l), { item: x => `<div class="is-card">${x}</div>` })}</div>`
        : `<div class="empty"><div class="e">🖼️</div>ما لقينا إعلانات مشابهة.</div>`}
        <p class="hint is-note">${icon('info', 'xs')} الصورة تبقى على جهازك — المقارنة تتم داخل التطبيق.</p>
        <div style="height:40px"></div>
      </div>`;
  },
};
Object.assign(EXTRA_ACTIONS, {
  'img-search': () => pickImage(startImgSearch),
  'is-cat': d => { const o = curOv('imgsearch'); if (!o) return; o.cat = o.cat === d.cat ? null : d.cat; haptic(5); rerenderKeep(o); },
});
function startImgSearch(src) {
  let o = curOv('imgsearch');
  if (o) { o.data.src = src; o.res = null; o.err = false; o.cat = null; OVR.imgsearch.render(o); }
  else { push('imgsearch', { src }); o = curOv('imgsearch'); }
  if (o) setTimeout(() => runImgSearch(o), 350);
}

/* =========================================================
   v2.7 — السحب للرد داخل المحادثة (زي واتساب)
   ========================================================= */
function bindSwipeReply(o) {
  const th = $('.thread', o.el); if (!th) return;
  const TH = 56, dir = IS_EN ? 1 : -1;
  let st = null;
  const reset = m => { m.style.transition = ''; m.style.transform = ''; m.style.removeProperty('--sw'); m.classList.remove('sw-ready'); };
  th.addEventListener('pointerdown', e => {
    const m = e.target.closest('.msg[data-m]');
    if (!m || e.target.closest('.vbtn, .m-quote') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.clientX < 24 || e.clientX > innerWidth - 24) return; // the screen edges belong to Safari's back swipe
    st = { m, x: e.clientX, y: e.clientY, dx: 0, lock: null };
  });
  th.addEventListener('pointermove', e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (st.lock == null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      st.lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      if (st.lock === 'x') { try { th.setPointerCapture(e.pointerId); } catch { } }
    }
    if (st.lock !== 'x') { st = null; return; }
    e.preventDefault();
    st.dx = Math.min(Math.max(0, dx * dir), 96);
    st.m.style.transition = 'none';
    st.m.style.transform = `translateX(${dir * st.dx * 0.8}px)`;
    st.m.style.setProperty('--sw', Math.min(1, st.dx / TH).toFixed(2));
    const ready = st.dx >= TH;
    if (ready && !st.m.classList.contains('sw-ready')) haptic(10);
    st.m.classList.toggle('sw-ready', ready);
  });
  const end = e => {
    if (!st) return;
    const { m, dx, lock } = st; st = null;
    reset(m);
    if (lock !== 'x' || e?.type === 'pointercancel') return; // a cancelled swipe never starts a reply
    o.swiped = Date.now();
    if (dx >= TH) { o.replyTo = m.dataset.m; o.editing = null; chatBar(o); focusComposer(o); }
  };
  th.addEventListener('pointerup', end);
  th.addEventListener('pointercancel', end);
}

/* =========================================================
   v2.7 — تحرير قائمة الرسائل (تحديد متعدد)
   ========================================================= */
function cvBarUpdate(list) {
  let bar = $('#cvBar');
  if (!bar) { const host = $('.tabbar')?.parentElement; if (!host) return; bar = document.createElement('div'); bar.id = 'cvBar'; bar.className = 'cv-bar'; host.appendChild(bar); }
  if (!ui.msgEdit) { bar.innerHTML = ''; bar.classList.remove('on'); return; }
  const sel = (ui.msgSel || []).filter(id => S.convos.some(c => c.id === id));
  ui.msgSel = sel;
  const picked = S.convos.filter(c => sel.includes(c.id)), n = sel.length;
  const allPinned = n && picked.every(c => c.pinned), allMuted = n && picked.every(c => c.muted);
  const allSel = list.length && list.every(c => sel.includes(c.id));
  bar.classList.add('on');
  bar.innerHTML = `<div class="cv-bar-in">
    <div class="cv-bar-top"><b class="num">${n ? `تم تحديد ${n}` : 'اختر محادثات'}</b><button class="link" data-action="cv-all">${allSel ? 'إلغاء التحديد' : 'تحديد الكل'}</button></div>
    <div class="cv-acts">
      <button data-action="cv-do" data-op="read" ${n ? '' : 'disabled'}>${icon('check', 'sm')}<span>مقروءة</span></button>
      <button data-action="cv-do" data-op="pin" ${n ? '' : 'disabled'}><i>📌</i><span>${allPinned ? 'إلغاء التثبيت' : 'تثبيت'}</span></button>
      <button data-action="cv-do" data-op="mute" ${n ? '' : 'disabled'}><i>${allMuted ? '🔔' : '🔕'}</i><span>${allMuted ? 'إلغاء الكتم' : 'كتم'}</span></button>
      <button class="danger" data-action="cv-do" data-op="del" ${n ? '' : 'disabled'}>${icon('trash', 'sm')}<span>حذف</span></button>
    </div></div>`;
}
function setMsgEdit(on) {
  ui.msgEdit = on; ui.msgSel = []; ui.barHidden = on;
  updateChrome(); renderMessages(); haptic(6);
}
Object.assign(EXTRA_ACTIONS, {
  'msg-edit': () => setMsgEdit(!ui.msgEdit),
  'cv-sel': d => {
    ui.msgSel = ui.msgSel || [];
    const i = ui.msgSel.indexOf(d.id);
    if (i >= 0) ui.msgSel.splice(i, 1); else ui.msgSel.push(d.id);
    haptic(5); renderConvoList();
  },
  'cv-all': () => {
    const vis = $$('#cvList .convo').map(b => b.dataset.id);
    const all = vis.length && vis.every(id => ui.msgSel.includes(id));
    ui.msgSel = all ? [] : vis; haptic(5); renderConvoList();
  },
  'cv-do': d => {
    const picked = S.convos.filter(c => ui.msgSel.includes(c.id)); if (!picked.length) return;
    const n = picked.length;
    if (d.op === 'del') {
      return openSheet(`<h3>حذف ${n === 1 ? 'المحادثة' : `${n} محادثات`}؟</h3><p class="sub">بتنحذف مع كل رسائلها من عندك، وما تقدر ترجعها.</p>
        <div class="f-actions"><button class="btn" data-action="close-sheet">إلغاء</button><button class="btn danger grow" data-action="cv-do" data-op="del-yes">حذف</button></div>`);
    }
    if (d.op === 'del-yes') { S.convos = S.convos.filter(c => !ui.msgSel.includes(c.id)); closeSheet(); toast(n === 1 ? 'تم حذف المحادثة' : `تم حذف ${n} محادثات`); }
    else if (d.op === 'read') { picked.forEach(c => { c.unread = 0; }); toast('تم التعليم كمقروءة ✓'); }
    else if (d.op === 'pin') { const on = !picked.every(c => c.pinned); picked.forEach(c => { c.pinned = on; }); toast(on ? '📌 تم التثبيت' : 'ألغينا التثبيت'); }
    else if (d.op === 'mute') { const on = !picked.every(c => c.muted); picked.forEach(c => { c.muted = on; }); toast(on ? '🔕 تم الكتم' : '🔔 رجعنا الإشعارات'); }
    save(); setMsgEdit(false);
  },
});

/* =========================================================
   v2.7 — الصورة الشخصية + اكتمال الملف + قائمة الحساب
   ========================================================= */
// the one photo picker of the app (cam = open the camera). The input stays in the page until the photo arrives:
// Safari on iPhone can drop the photo of an input that was never added to the page.
function pickImage(cb, cam) {
  $('#pickInp')?.remove();
  const inp = document.createElement('input');
  inp.id = 'pickInp'; inp.type = 'file'; inp.accept = 'image/*'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  inp.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
  if (cam) inp.setAttribute('capture', 'environment');
  let done = false;
  const take = async () => {
    const file = inp.files?.[0]; if (!file || done) return;
    done = true; document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back);
    if (file.type && !file.type.startsWith('image/')) { inp.remove(); return toast('اختر صورة'); }
    toast('نجهّز الصورة…');
    const url = URL.createObjectURL(file);
    let src = null;
    try { src = await shrinkDataUrl(url, 1600); } catch { }
    URL.revokeObjectURL(url); inp.remove();
    if (!src) return toast('ما قدرنا نقرأ الصورة — جرّب صورة ثانية');
    $('#toast')?.classList.remove('show');
    cb(src);
  };
  const back = () => { if (!document.hidden) setTimeout(take, 900); }; // back from the camera without a «change» event
  inp.onchange = take;
  document.addEventListener('visibilitychange', back); window.addEventListener('focus', back);
  document.body.append(inp);
  inp.click();
}
async function squareThumb(src, size = 320) {
  const im = await loadImg(src);
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const s = Math.min(im.naturalWidth, im.naturalHeight);
  cv.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, size, size);
  return cv.toDataURL('image/jpeg', 0.85);
}
async function setMyPhoto(src) {
  try { S.account.photo = await squareThumb(src); }
  catch { return toast('ما قدرنا نقرأ الصورة'); }
  if (!save()) { /* save يعرض رسالته لو امتلأت المساحة */ }
  closeSheet(); refreshAll(); toast('✅ تم تحديث صورتك الشخصية');
}
function refreshAll() {
  refreshVisible();
  layoutSegs(baseEl());
  stack.forEach(o => layoutSegs(o.el));
}
function openPhotoSheet() {
  const has = !!S.account.photo;
  openSheet(`<div class="call-sh">
    ${avaHTML(USER.name, 'xl')}
    <h3>الصورة الشخصية</h3>
    <p class="sub">تظهر للمشترين في إعلاناتك ومحادثاتك</p>
    <button class="btn lime block" data-action="photo-pick">${icon('image', 'sm')} ${has ? 'اختيار صورة ثانية' : 'اختيار صورة'}</button>
    ${has ? `<button class="btn block danger-t" style="margin-top:8px" data-action="photo-del">${icon('trash', 'sm')} حذف الصورة</button>` : ''}
  </div>`);
}
const userReviewsFor = name => (S.reviews?.[name] || []).map(r => ({ id: 'ru' + r.t, verified: S.convos.some(c => c.with === r.by || (r.by === USER.name && c.with === name)), helpful: 0, ...r }));
const myReviews = () => S.newUser ? userReviewsFor(USER.name) : [...userReviewsFor(USER.name), ...sellerReviews(USER.name, USER.rating)];
const myRating = () => { const r = myReviews(); return r.length ? Math.round(ratingAvg(r) * 10) / 10 : (S.newUser ? 0 : USER.rating); };
function profileCompleteHTML() {
  const a = S.account;
  const items = [
    ['photo', !!a.photo, 'صورة شخصية', 'photo-sheet'],
    ['bio', !!a.bio, 'نبذة عنك', 'edit-profile'],
    ...(window.SOUQ_PHONE_CODE || myPhone() ? [['phone', !!myPhone(), 'ربط الجوال', 'link-phone']] : []),
    ['email', !!a.email, 'ربط الإيميل', 'link-email'],
    ['bday', !!a.bday, 'تاريخ ميلادك', 'edit-profile'],
  ];
  const done = items.filter(x => x[1]).length;
  if (done === items.length) return '';
  const pct = Math.round(done / items.length * 100);
  return `<div class="p-complete">
    <div class="pc-h"><b>اكتمال ملفك</b><span class="num">${pct}%</span></div>
    <i class="pc-bar"><b style="width:${pct}%"></b></i>
    <p>الملف المكتمل يزيد ثقة المشترين فيك ويشجعهم يتواصلون معك</p>
    <div class="pc-items">${items.filter(x => !x[1]).map(x => `<button class="chip sm" data-action="${x[3]}">${icon('plus', 'xs')} ${x[2]}</button>`).join('')}</div>
  </div>`;
}
function profileMenuHTML() {
  const row = (act, ic, t, sub = '', cls = '') => `<button class="set-row ${cls}" data-action="${act}"><span class="si ${cls ? '' : 'g'}">${ic.startsWith('<') ? ic : icon(ic, 'sm')}</span><span class="sb"><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="chev">${icon('chevL', 'xs')}</span></button>`;
  const blocked = S.convos.filter(c => c.blocked).length;
  return `<div class="set-group" style="margin-top:22px"><h4>حسابي</h4><div class="set-card">
      ${row('my-reviews', 'star', 'التقييمات اللي وصلتني', `${myRating()} من 5 · ${myReviews().length} تقييم`)}
      ${row('go-settings', 'gear', 'الإعدادات', `الحساب، المظهر، الإشعارات، الخصوصية${blocked ? ` · ${blocked} محظور` : ''}`)}
    </div></div>
    <div class="set-group"><h4>الدعم</h4><div class="set-card">
      ${row('help', 'info', 'المساعدة والأسئلة الشائعة')}
      ${row('support-chat', 'chat', 'تواصل مع الدعم', 'محادثة مع فريق الدعم — تقدر ترفق صور')}
      ${row('safety-tips', 'shield', 'نصائح الأمان للبيع والشراء')}
      ${row('terms', 'text', 'الشروط وسياسة الخصوصية')}
      ${row('invite', 'share', 'شارك التطبيق مع أصحابك')}
    </div></div>
    <div class="set-group"><div class="set-card">
      ${row('logout', icon('back', 'sm flip'), 'تسجيل الخروج', '', 'danger')}
    </div></div>
    <p class="set-foot center">${IS_EN ? 'Souq' : 'سوق'} · الإصدار ${APP_VER}</p>`;
}

/* ── صفحة الإعدادات (صفحة مستقلة) ── */
const OVR_SETTINGS = {
  refresh(o) { this.render(o); },
  render(o) {
    const st = S.settings, y = $('.scroll', o.el)?.scrollTop || 0;
    const sw = (k, label, sub, ic, def = true) => { const on = st[k] ?? def; return `<div class="set-row"><span class="si g">${icon(ic, 'sm')}</span><span class="sb"><b>${label}</b><span>${sub}</span></span>
      <button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${label}" data-action="set-toggle2" data-k="${k}" data-def="${def ? 1 : 0}"></button></div>`; };
    const blocked = S.convos.filter(c => c.blocked);
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>الإعدادات</h2>
      </div>
      <div class="scroll">
        <div class="set-group acct"><h4>الحساب وتسجيل الدخول ${S.account.phone || S.account.email ? '' : '<span class="need">مطلوب</span>'}</h4><div class="set-card">
          <button class="set-row" data-action="edit-profile"><span class="si">${icon('user', 'sm')}</span><span class="sb"><b>الملف الشخصي</b><span>${esc(USER.name)} · حي ${S.hood}</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>
          ${accountRow('phone')}
          ${accountRow('email')}
        </div></div>
        ${settingsHTML().replace('<div id="settings">', '<div>').replace(/<p class="set-foot">[\s\S]*?<\/p>/, '')}
        <div class="set-group"><h4>الخصوصية</h4><div class="set-card">
          ${sw('readReceipts', 'علامات القراءة ✓✓', 'إظهار علامات الإرسال تحت رسائلك', 'chat')}
          <button class="set-row" data-action="blocked-list"><span class="si g">${icon('shield', 'sm')}</span><span class="sb"><b>المحظورين</b><span>${blocked.length ? `${blocked.length} محظور` : 'ما حظرت أحد'}</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>
        </div></div>
        <div class="set-group"><h4>البيانات</h4><div class="set-card">
          ${/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? `<button class="set-row" data-action="reset"><span class="si g">${icon('refresh', 'sm')}</span><span class="sb"><b>إعادة ضبط البيانات التجريبية</b><span>يرجّع الإعلانات والمحادثات لحالتها الأولى</span></span></button>` : ''}
          <button class="set-row danger" data-action="del-account"><span class="si">${icon('trash', 'sm')}</span><span class="sb"><b>حذف الحساب</b><span>يحذف حسابك وإعلاناتك ومحادثاتك</span></span></button>
        </div></div>
        <p class="set-foot center">${IS_EN ? 'Souq' : 'سوق'} · الإصدار ${APP_VER}</p>
        <div style="height:40px"></div>
      </div>`;
    $('.scroll', o.el).scrollTop = y;
    layoutSegs(o.el);
  },
};

const FAQ = [
  ['كيف أعرف إن البائع مو نصّاب؟', 'عاين السلعة بنفسك في مكان عام قبل ما تدفع. انتبه إذا طلب عربون أو تحويل قبل المعاينة، أو رمز وصلك على جوالك، أو سعره أقل بكثير من المعتاد بدون سبب، أو رفض تشوف السلعة. شوف تقييماته ومتى سجّل، ولو شكيت اضغط علامة البلاغ في صفحة الإعلان.'],
  ['وش يعني بائع موثق و«صفقة موثّقة»؟', 'البائع الموثق أكّد حسابه برمز وصله، وما يعني إننا فحصنا السلعة أو ضمنّا الصفقة. و«صفقة موثّقة» على التقييم يعني إن اللي كتبه تراسل مع البائع داخل سوق.'],
  ['هل الدفع يتم داخل سوق؟', 'لا. سوق يوصلك بالبائع بس، والدفع والاستلام بينكم وجهاً لوجه بعد المعاينة. أي أحد يطلب منك تدفع باسم سوق بلّغ عنه.'],
  ['من وين يجي «السعر المعتاد»؟', 'من إعلانات نفس السلعة عند بائعين ثانين في سوق. وإذا ما فيه إعلانات كافية ما نعرض أي رقم. و«لقطة» يعني أرخص من المعتاد بـ 15% أو أكثر.'],
  ['كيف أنشر إعلان؟', 'من تبويب «أضف إعلان» اضغط المايك وقل وش تبيع، أو اكتب جملة وحدة، والمساعد يعبّي الإعلان لك. راجع الحقول واضغط «نشر».'],
  ['وش يعني «لسّا موجود؟ أكّد»؟', 'يطلع على إعلانك علامة «موجود للحين» عشان المشتري يعرف إن السلعة لسا موجودة. التأكيد ينتهي آخر اليوم، فأكّده كل يوم — والإعلان المؤكد يطلع قبل غيره في ترتيب «الأنسب»، ويظهر للي يفلترون على «متوفر اليوم».'],
  ['وش هو «نبّهني إذا نزل»؟', 'تحفظ طلبك (مثلاً: آيفون 15 بأقل من 3500)، وأول ما ينزل إعلان يطابقه نبلغك.'],
  ['كيف أخفي رقمي؟', 'رقمك ما يظهر إلا إذا اخترت «محادثة + اتصال» في الإعلان، وتقدر تخفيه من صفحة إعلانك.'],
  ['كيف أبلّغ عن إعلان أو شخص؟', 'من صفحة الإعلان أو ملف المعلن اضغط علامة البلاغ 🏳️، أو من قائمة ⋮ داخل المحادثة.'],
];
Object.assign(EXTRA_ACTIONS, {
  'photo-sheet': () => openPhotoSheet(),
  'photo-pick': () => pickImage(setMyPhoto),
  // No confirm dialog: delete at once and offer «تراجع» for a few seconds (faster, and still reversible)
  'photo-del': () => { const was = S.account.photo; delete S.account.photo; save(); closeSheet(); refreshAll(); toastUndo('حذفنا صورتك الشخصية', () => { S.account.photo = was; save(); refreshAll(); toast('رجّعنا صورتك'); }); },
  'set-toggle2': (d, el) => { const def = d.def === '1'; S.settings[d.k] = !(S.settings[d.k] ?? def); save(); el.classList.toggle('on', S.settings[d.k]); el.setAttribute('aria-checked', S.settings[d.k]); haptic(8); },
  'my-reviews': () => push('myreviews'),
  help: () => openSheet(`<h3>المساعدة والأسئلة الشائعة</h3>
    <div class="faq">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
    <button class="btn lime block" style="margin-top:14px" data-action="support-chat">${icon('chat', 'sm')} ما لقيت جوابك؟ كلّم الدعم</button>`),
  'support-chat': () => {
    closeSheet(true);
    let c = S.convos.find(x => x.support);
    if (!c) { c = { id: 'c' + uid(), listingId: 0, with: SUPPORT_NAME, support: true, flow: 'topic', unread: 0, messages: [{ id: 'm' + uid(), from: 'them', text: 'هلا فيك 👋 معك فريق دعم سوق. وش نوع المشكلة أو الطلب؟', chips: SUP_TOPICS.map(x => x[0]), t: Date.now() }] }; S.convos.unshift(c); save(); }
    push('chat', { id: c.id });
  },
  'safety-tips': () => openSheet(`<h3>${icon('shield', 'sm')} نصائح الأمان</h3><ul class="tips">
    <li>عاين السلعة وتأكد من حالتها قبل ما تتفق</li><li>تأكد من الطرف الثاني ومن تفاصيل الاتفاق قبل أي تعامل مالي</li>
    <li>لا تشارك رمز التحقق أو بياناتك البنكية مع أحد</li><li>تأكد من رقم الجهاز التسلسلي والفاتورة للأجهزة الغالية</li>
    <li>استخدم المحادثة داخل التطبيق عشان يبقى عندك سجل</li><li>أي شي مريب؟ بلّغ عنه فوراً</li></ul>`),
  terms: () => openSheet(`<h3>الشروط وسياسة الخصوصية</h3><ul class="tips">
    <li>يمنع نشر السلع المخالفة للأنظمة أو المقلدة</li><li>المعلن مسؤول عن صحة وصف السلعة وسعرها</li>
    <li>بياناتك محفوظة بأمان، وما نبيعها أو نشاركها مع أحد</li><li>رقمك ما يظهر إلا إذا فعّلت إظهاره بالإعلان</li>
    <li>تقدر تحذف حسابك وبياناتك أي وقت من الإعدادات</li></ul>`),
  invite: () => openInviteSheet(),
  logout: () => openSheet(`<h3>تسجيل الخروج؟</h3><p class="sub">بتطلع من حسابك على هذا الجهاز. إعلاناتك ومحادثاتك تبقى محفوظة، وترجع تدخل برمز يوصلك على إيميلك.</p>
    <div class="f-actions"><button class="btn" data-action="close-sheet">إلغاء</button><button class="btn danger grow" data-action="logout-yes">تسجيل الخروج</button></div>`),
  'logout-yes': () => { S.account.loggedOut = true; save(); closeSheet(true); clearStack(); ui.msgEdit = false; ui.tab = ''; setTab('profile'); toast('سجّلت خروجك 👋'); },
  'del-account': () => openSheet(`<h3>حذف الحساب نهائياً؟</h3><p class="sub">بينحذف حسابك وملفك وإعلاناتك وطلباتك وتعليقاتك ومحادثاتك من سيرفرات سوق نهائياً، وما تقدر ترجعها. نحتفظ بس بنسخة من الرسائل 90 يوم عشان نراجع البلاغات.</p>
    <div class="field"><input class="input" id="delConfirm" placeholder="اكتب «حذف» للتأكيد" autocomplete="off"></div>
    <div class="f-actions"><button class="btn" data-action="close-sheet">إلغاء</button><button class="btn danger grow" data-action="del-account-yes">حذف الحساب</button></div>`),
  'del-account-yes': () => {
    const v = ($('#delConfirm')?.value || '').trim().toLowerCase();
    if (v !== 'حذف' && v !== 'delete') return toast('اكتب «حذف» للتأكيد');
    closeSheet(true); clearStack();
    localStorage.removeItem(STORE_KEY); S = seedState(); migrateV4(S); migrateV5(S); migrateV6(S); migrateV7(S); migrateV8(S); migrateV9(S); migrateV10(S); fixV10Photos(S); migrateV11(S);
    S.account = { phone: null, email: null };
    USER.name = 'مستخدم سوق'; ui.assistant = []; ui.draft = null; save(); ui.tab = ''; setTab('home'); toast('تم حذف حسابك');
  },
  'blocked-list': () => {
    const bl = S.convos.filter(c => c.blocked);
    openSheet(`<h3>المحظورين</h3>${bl.length ? `<div class="act-list">${bl.map(c => `<div class="act">${avaHTML(c.with, 'sm')}<span style="flex:1">${esc(c.with)}</span><button class="btn sm" data-action="unblock" data-id="${c.id}">إلغاء الحظر</button></div>`).join('')}</div>`
      : '<div class="empty"><div class="e">🛡️</div>ما حظرت أحد.<br>تقدر تحظر من قائمة ⋮ داخل أي محادثة.</div>'}`);
  },
  unblock: d => { const c = S.convos.find(x => x.id === d.id); if (c) c.blocked = false; save(); closeSheet(); refreshAll(); toast('ألغيت الحظر'); },
});

/* =========================================================
   v2.8 — الدعم الرسمي (محادثة تفاعلية بتذكرة)
   ========================================================= */
const SUPPORT_NAME = 'دعم سوق';
const SUP_TOPICS = [
  ['🚫 مشكلة في إعلاني', 'وش المشكلة بالضبط في إعلانك؟ اكتب التفاصيل، وإذا عندك لقطة شاشة أرفقها 📎'],
  ['⚠️ بلاغ عن احتيال', 'نعتذر لك 🙏 اكتب رقم الإعلان (تلقاه في صفحة الإعلان تحت السعر) أو الصق رابطه، واسم الحساب، ووش صار بالتفصيل. أرفق صور المحادثة أو التحويل إذا عندك.'],
  ['👤 مشكلة في حسابي', 'وش المشكلة في حسابك؟ (تسجيل الدخول، الرقم، التقييمات…) اكتب التفاصيل.'],
  ['⭐ اعتراض على تقييم', 'اكتب اسم المقيّم ونص التقييم، ووش سبب اعتراضك. بنراجعه بحسب قواعد التقييم.'],
  ['💡 اقتراح أو ملاحظة', 'يسعدنا 💚 اكتب اقتراحك، وكل اقتراح يوصل لفريق التطوير.'],
  ['❓ شي ثاني', 'تفضّل، اكتب طلبك بالتفصيل.'],
];
const SUP_HUMAN = 'أبي أكلم موظف', SUP_AGAIN = 'عندي طلب ثاني';
function supportReply(c, m) {
  const t = (m.text || '').trim();
  const topic = SUP_TOPICS.find(x => x[0] === t);
  if (t === SUP_AGAIN) { c.flow = 'topic'; return { text: 'أكيد، وش نوع الطلب؟', chips: SUP_TOPICS.map(x => x[0]) }; }
  if (t === SUP_HUMAN) { c.flow = 'human'; return { text: `حوّلنا تذكرتك #${c.ticket || '—'} لموظف الدعم 👨‍💼 بيرد عليك هنا في نفس المحادثة. أي تفاصيل أو صور تضيفها الحين تنضاف للتذكرة.` }; }
  if (topic || c.flow === 'topic' || !c.flow) { c.flow = 'details'; c.topic = topic ? topic[0] : t; return { text: topic ? topic[1] : 'وصلت 👍 زودنا بتفاصيل أكثر، وتقدر ترفق صور 📎' }; }
  if (c.flow === 'details') {
    c.flow = 'ticket'; c.ticket = c.ticket || (40000 + hashStr(c.id + Date.now()) % 59999);
    return { text: `تم فتح تذكرة رقم #${c.ticket} ✅\nالموضوع: ${c.topic}\nبنراجع طلبك ونرد عليك هنا، ويوصلك إشعار.`, chips: [SUP_HUMAN, SUP_AGAIN] };
  }
  return { text: `أضفنا ${m.img ? 'الصورة' : m.audio ? 'المقطع الصوتي' : 'رسالتك'} لتذكرة #${c.ticket} ✓` };
}
function openSupportInfo() {
  openSheet(`<div class="call-sh">
    ${avaHTML(SUPPORT_NAME, 'xl')}
    <h3>فريق دعم سوق <span class="off-tag">رسمي</span></h3>
    <p class="sub">هذا الحساب الرسمي الوحيد للدعم داخل التطبيق.</p>
    <ul class="tips" style="text-align:start;align-self:stretch">
      <li>ما نطلب منك أبداً كلمة مرور أو رمز تحقق</li>
      <li>ما نطلب تحويل أي مبلغ</li>
      <li>أي حساب ثاني يدّعي إنه الدعم بلّغ عنه</li>
    </ul>
    <button class="btn lime block" style="margin-top:12px" data-action="support-chat">${icon('chat', 'sm')} فتح محادثة الدعم</button>
  </div>`);
}

/* ── إرفاق صور في المحادثات ── */
async function shrinkDataUrl(src, max = 900) {
  const im = await loadImg(src);
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.78);
}
Object.assign(EXTRA_ACTIONS, {
  'sup-pick': d => { const o = curOv('chat'); if (o) OVR.chat.send(o, d.v); },
  'sup-info': () => openSupportInfo(),
  'chat-attach': () => {
    const o = curOv('chat'); if (!o) return;
    pickImage(async src => {
      let url; try { url = await shrinkDataUrl(src); } catch { return toast('ما قدرنا نقرأ الصورة'); }
      const o2 = curOv('chat'); if (o2) OVR.chat.send(o2, '', { img: url });
    });
  },
  'm-img': d => {
    const o = curOv('chat'); if (!o) return;
    const m = convoOf(o).messages.find(x => x.id === d.m); if (!m?.img) return;
    openSheet(`<img class="img-full" src="${m.img}" alt="">
      <div class="f-actions"><button class="btn" data-action="msg-do" data-op="reply" data-m="${m.id}">${icon('reply', 'sm flip')} رد</button>
      <button class="btn danger" data-action="msg-do" data-op="del" data-m="${m.id}">${icon('trash', 'sm')} ${m.from === 'me' ? 'حذف للجميع' : 'حذف من عندي'}</button></div>`);
  },
});

/* =========================================================
   v2.8 — مشاركة التطبيق
   ========================================================= */
function openInviteSheet() {
  const url = location.origin + '/', text = T('جرّب تطبيق سوق — بيع واشترِ بالصوت قريب منك'), full = `${text} ${url}`;
  const e = encodeURIComponent;
  const opt = (href, cls, ic, t) => `<a class="sh-opt" href="${href}" target="_blank" rel="noopener"><span class="sh-ic ${cls}">${ic}</span><span>${t}</span></a>`;
  openSheet(`<h3>شارك التطبيق</h3><p class="sub">ادعُ أصحابك يبيعون ويشترون معك</p>
    <div class="sh-link"><span dir="ltr" class="num">${esc(url)}</span><button class="btn sm lime" data-action="share-copy" data-v="${esc(full)}">${icon('copy', 'xs')} نسخ</button></div>
    <div class="sh-grid">
      ${opt(`https://wa.me/?text=${e(full)}`, 'wa', icon('wa', 'sm'), 'واتساب')}
      ${opt(`https://t.me/share/url?url=${e(url)}&text=${e(text)}`, 'tg', '✈️', 'تيليجرام')}
      ${opt(`https://twitter.com/intent/tweet?text=${e(full)}`, 'x', '𝕏', 'إكس')}
      ${opt(`sms:?&body=${e(full)}`, 'sms', icon('chat', 'sm'), 'رسالة SMS')}
      ${opt(`mailto:?subject=${e('Souq')}&body=${e(full)}`, 'mail', icon('mail', 'sm'), 'البريد')}
      ${navigator.share ? `<button class="sh-opt" data-action="share-native"><span class="sh-ic more">${icon('share', 'sm')}</span><span>المزيد…</span></button>` : ''}
    </div>`);
}
Object.assign(EXTRA_ACTIONS, {
  'share-copy': d => navigator.clipboard?.writeText(d.v).then(() => { closeSheet(); toast('تم نسخ رابط الدعوة ✓'); }, () => toast('تعذّر النسخ')),
  'share-native': async () => { try { await navigator.share({ title: 'Souq', text: T('جرّب تطبيق سوق — بيع واشترِ بالصوت قريب منك'), url: location.origin + '/' }); closeSheet(); } catch { } },
});

/* =========================================================
   v2.8 — تسجيل الخروج الفعلي + شاشة الدخول
   ========================================================= */
const isLoggedOut = () => !!S.account?.loggedOut;
function loginPromptHTML(title, sub) {
  return `<div class="login-card">
    <div class="lg-logo" data-raw>${souqLogo()}</div>
    <h2>${title}</h2>
    <p>${sub}</p>
    <button class="btn lime block" data-action="login" data-k="phone">${icon('phone', 'sm')} الدخول برقم الجوال</button>
    <button class="btn block" style="margin-top:8px" data-action="login" data-k="email">${icon('mail', 'sm')} الدخول بالإيميل</button>
    <p class="hint">تقدر تتصفح الإعلانات بدون حساب، لكن النشر والمحادثة والتقييم والمفضلة تحتاج تسجيل دخول.</p>
  </div>`;
}
function renderLoggedOut() {
  baseEl().innerHTML = `${appbarHTML('حسابي')}
    <div class="big-title"><h1>حسابي</h1></div>
    ${loginPromptHTML('سجّل دخولك', 'ادخل بإيميلك برمز تحقق — بدون كلمة مرور')}
    <div class="set-group" style="margin-top:18px"><div class="set-card">
      <button class="set-row" data-action="go-settings"><span class="si g">${icon('gear', 'sm')}</span><span class="sb"><b>الإعدادات</b><span>المظهر، اللغة، الإشعارات</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>
      <button class="set-row" data-action="help"><span class="si g">${icon('info', 'sm')}</span><span class="sb"><b>المساعدة والأسئلة الشائعة</b></span><span class="chev">${icon('chevL', 'xs')}</span></button>
    </div></div>`;
}
function requireLogin(why) {
  if (!isLoggedOut()) return false;
  openSheet(`<div class="call-sh">${loginPromptHTML('سجّل دخولك أول', why ? `تحتاج تسجيل دخول ${why}` : 'هذي الخاصية تحتاج تسجيل دخول')}</div>`);
  return true;
}
Object.assign(EXTRA_ACTIONS, {
  login: d => { closeSheet(true); openLinkSheet(d.k === 'email' ? 'email' : 'phone'); },
});
window.addEventListener('DOMContentLoaded', () => {
  const GATED = {
    'chat-start': 'عشان تراسل البائع', offer: 'عشان تقدّم سومك', fav: 'عشان تحفظ بالمفضلة', follow: 'عشان تتابع البائعين',
    publish: 'عشان تنشر إعلانك', 'radar-open': 'عشان تفعّل تنبيه', 'have-it': 'عشان ترد على الطلب', 'rv-reply': '', 'rv-report': '', 'cmt-rec': 'عشان تعلّق',
    'support-chat': 'عشان تكلّم الدعم',
  };
  for (const [k, why] of Object.entries(GATED)) {
    const fn = ACTIONS[k]; if (!fn) continue;
    ACTIONS[k] = (...a) => { if (!requireLogin(why)) return fn(...a); ui.afterLink = whenFree(() => ACTIONS[k](...a)); };
  }
});

/* =========================================================
   v2.8 — شريط علوي مختصر للرئيسية يظهر لما تنزل تحت
   ========================================================= */
function homeDockHTML() {
  const cats = [{ id: 'all', name: 'الكل' }, ...CATS];
  return `<div class="home-dock">
    <div class="hd-row">
      <button class="hd-search" data-action="open-search">${icon('search', 'xs')}<span>ابحث أو اسأل المساعد</span></button>
      <button class="ibtn sm" data-action="filters" aria-label="فلترة">${icon('sliders', 'xs')}</button>
      <button class="ibtn sm lime" data-action="voice" data-mode="search" aria-label="بحث بالصوت">${icon('mic', 'xs')}</button>
      <button class="ibtn sm" data-action="go-top" aria-label="للأعلى">${icon('chev', 'xs up')}</button>
    </div>
    <div class="hd-chips">${cats.map(c => `<button class="chip sm ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${c.id === 'all' ? icon('all', 'xs') : icon(CAT_ICON[c.id], 'xs')} ${c.name}</button>`).join('')}</div>
    <div class="hd-view">${homeViewBarInner()}</div>
  </div>`;
}
Object.assign(EXTRA_ACTIONS, {
  'go-top': () => { baseEl().scrollTo({ top: 0, behavior: 'smooth' }); haptic(5); },
});

/* =========================================================
   v2.9 — تجربة أول مرة + سهولة الاستخدام
   ========================================================= */
const APP_VER = '2.9';

/* ── مستخدم جديد: بدون بيانات تجريبية شخصية ── */
function freshUser(S) {
  S.onboarded = false; S.newUser = true;
  S.listings.forEach(l => { if (l.mine) { l.mine = false; l.seller = { name: 'سلطان', phone: '0551234567', rating: 4.7 }; } });
  S.favorites = []; S.recent = []; S.myRadars = []; S.convos = []; S.following = []; S.reviews = {};
  S.notifications = [{ id: 'n0', icon: '👋', text: 'هلا فيك في سوق! جرّب تعلن بصوتك من «أضف إعلان»، أو اسأل المساعد عن أي شي تدوّر عليه.', t: Date.now(), read: false }];
  S.settings = { ...(S.settings || {}), theme: 'auto', fontScale: 1 }; delete S.settings.h2loc; delete S.settings.w2loc; delete S.settings.homeSort;
  S.account = { phone: null, email: null, since: String(new Date().getFullYear()) };
}

/* ── حجم الخط ── */
function applyFontScale() {
  const k = +(S.settings.fontScale || 1);
  document.documentElement.dataset.fs = k >= 1.3 ? 'xl' : k >= 1.15 ? 'lg' : '';
}
Object.assign(EXTRA_ACTIONS, {
  'font-size': (d, el) => {
    S.settings.fontScale = +d.v; save(); applyFontScale(); haptic(6);
    $$(`.seg[data-seg="fs"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === d.v));
    $$('.ob-fs').forEach(b => b.classList.toggle('on', b.dataset.v === d.v));
    requestAnimationFrame(() => { layoutSegs(document); });
  },
});

/* ── شرح المصطلحات ── */
const EXPLAIN = {
  sureReq: ['وش تأكدنا منه؟', '✓ حساب صاحب الطلب: دخله برمز وصله.<br>✕ هويته: ما نتحقق منها للحين.<br><br><b>كيف تحمي نفسك</b><br>قابله في مكان عام، ولا تسلّم السلعة إلا بعد ما يوصلك المبلغ. ولا تعطي أحد رمز التحقق. وإذا شكّيت، بلّغ من صفحة الطلب.'],
  sure: ['وش تأكدنا منه؟', '✓ حساب البائع: دخله برمز وصله.<br>✕ هويته: ما نتحقق منها للحين.<br>✕ السلعة: ما نفحصها.<br><br>التقييم من ناس تعاملوا معه، وتشوفه في صفحته.<br><br><b>كيف تحمي نفسك</b><br>عاين بنفسك في مكان عام، وادفع بعد المعاينة. لا تحوّل عربون، ولا تعطي أحد رمز التحقق. وإذا شكّيت، بلّغ من صفحة الإعلان.'],

  nego: ['🤝 قابل للسوم', 'البائع يقبل تعرض عليه سعر أقل. اضغط «قدّم سومك» واكتب المبلغ اللي يناسبك، والبائع يقبل أو يرفض أو يرد بسعر ثاني.'],
  confirmed: ['● موجود للحين', 'البائع أكّد اليوم إن السلعة لسا موجودة وما انباعت — يعني احتمال كبير تلقاها إذا تواصلت معه الحين.'],
  loc: ['📍 الموقع', 'نعرض الحي والمسافة التقريبية من حيّك عشان خصوصية البائع، إلا إذا اختار البائع يعرض موقعه الدقيق.'],
  locx: ['🏪 موقع دقيق', 'البائع اختار يظهر موقعه الفعلي (معرض أو محل)، فالمسافة محسوبة من موقعه بالضبط.'],
};
Object.assign(EXTRA_ACTIONS, {
  explain: d => { const e = EXPLAIN[d.k]; if (!e) return; openSheet(`<h3>${e[0]}</h3><p class="explain-t">${e[1]}</p><button class="btn lime block" data-action="close-sheet" style="margin-top:14px">فهمت</button>`); },
});

/* ── طريقة التواصل في الإعلان ── */
var myPhone = () => null; // the verified number of this account (filled in fixes.js, 4)
function contactModeHTML(d) {
  const phoneOn = d.showPhone !== false;
  return `<div class="cm-box"><div class="cm-h">${icon('chat', 'sm')}<b>كيف يتواصل معك المشتري؟</b></div>
    <div class="cm-opts">
      <button type="button" class="cm-opt ${phoneOn ? '' : 'on'}" data-action="contact-mode" data-v="chat"><b>💬 محادثة بس</b><span>رقمك مخفي تماماً</span></button>
      <button type="button" class="cm-opt ${phoneOn ? 'on' : ''}" data-action="contact-mode" data-v="all"><b>📞 محادثة + اتصال</b><span>${S.account.phone ? `يظهر رقمك <span dir="ltr" class="num">${esc(USER.phone)}</span>` : 'بنطلب رقمك بضغطة'}</span></button>
    </div></div>`;
}
// batch 1: وش يشوف الناس من موقعك — الحي بس (افتراضي) أو الموقع الدقيق للمعارض والمحلات
function locModeHTML(d) {
  const ex = !!d.exactLoc;
  return `<div class="cm-box" id="locMode"><div class="cm-h">${icon('pin', 'sm')}<b>وش يشوف الناس من موقعك؟</b></div>
    <div class="cm-opts">
      <button type="button" class="cm-opt ${ex ? '' : 'on'}" data-action="loc-mode" data-v="hood"><b>🏘️ الحي بس</b><span>موقع تقريبي، الأنسب لأغلب الناس</span></button>
      <button type="button" class="cm-opt ${ex ? 'on' : ''}" data-action="loc-mode" data-v="exact"><b>🏪 الموقع الدقيق</b><span>للمعارض والمحلات</span></button>
    </div>
    <p class="f-note">${ex ? `⚠️ بيشوف الزوار موقعك الفعلي على الخريطة` : `${icon('shield', 'xs')} يظهر للناس اسم الحي وموقع تقريبي بس، مو موقعك بالضبط`}</p></div>`;
}
// نقطة تقريبية على مستوى الحي: نقرّب لشبكة ~1 كم ثم نحرّك عشوائياً — حتى لو الحي انعرف من GPS بيتك ما ينكشف
const approxLL = h => {
  const c = HOODS[h] || here(), r = v => Math.round(v * 100) / 100;
  return { lat: r(c.lat) + (Math.random() - 0.5) * 0.012, lng: r(c.lng) + (Math.random() - 0.5) * 0.012 };
};
const listingLL = d => (d.exactLoc && d.exactPt && Number.isFinite(d.exactPt.lat) ? { lat: d.exactPt.lat, lng: d.exactPt.lng } : approxLL(d.hood));
Object.assign(EXTRA_ACTIONS, {
  'loc-mode': async (d, el) => {
    const dr = ui.draft; if (!dr) return;
    const paint = () => { const b = $('#locMode'); if (b) b.outerHTML = locModeHTML(dr); };
    if (d.v !== 'exact') { dr.exactLoc = false; delete dr.exactPt; haptic(5); return paint(); }
    if (dr.exactLoc && dr.exactPt) return;
    toast('📍 نحدد موقعك الدقيق…');
    try {
      const p = await souqFix();
      dr.exactLoc = true; dr.exactPt = { lat: p.lat, lng: p.lng }; haptic(8); paint();
      toast('🏪 بيظهر موقعك الفعلي للزوار — تقدر ترجعه للحي بس متى ما تبي');
    } catch { toast('ما قدرنا نحدد موقعك — تأكد إن خدمة الموقع شغالة'); }
  },
  'contact-mode': (d, el) => { ui.draft.showPhone = d.v === 'all'; haptic(5); $$('.cm-opt', el.parentElement).forEach(b => b.classList.toggle('on', b === el)); },
});

/* ── تنبيه الإعلان بدون صور ── */
function askNoPhoto() {
  openSheet(`<h3>📷 إعلانك بدون صور</h3><p class="sub">الإعلانات اللي فيها صور تنشاف أكثر وتنباع أسرع بكثير. صوّر السلعة من أكثر من زاوية وبإضاءة واضحة.</p>
    <button class="btn lime block" data-action="np-add">${icon('image', 'sm')} أضف صور</button>
    <button class="btn block" style="margin-top:8px" data-action="np-skip">انشر بدون صور</button>`);
}
Object.assign(EXTRA_ACTIONS, {
  'np-add': () => { closeSheet(true); $('#photoInput')?.click(); },
  'np-skip': () => { closeSheet(true); ui.draft.noPhotoOk = true; publish(); },
});

/* ── مقارنة الإعلانات ── */
const cmpList = () => (S.compare || []).map(findL).filter(l => l && l.status !== 'deleted');
function cmpUpdate() {
  let bar = $('#cmpBar');
  const list = cmpList();
  if (!list.length) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('button'); bar.id = 'cmpBar'; bar.className = 'cmp-bar'; bar.dataset.action = 'cmp-open'; $('#app').appendChild(bar); }
  bar.innerHTML = `${icon('compare', 'sm')}<span>${list.length < 2 ? 'اختر إعلان ثاني للمقارنة' : `قارن ${list.length} إعلانات`}</span><span class="cmp-x" data-action="cmp-clear" role="button" aria-label="إلغاء">×</span>`;
  bar.classList.toggle('ready', list.length >= 2);
}
function compareHTML() {
  const L = cmpList();
  const rows = [
    ['السعر', l => `<b class="num">${fmt(l.price)}</b> ر.س`],
    ['تقييم السعر', l => { const b = priceBadge(l); return `<span class="pill ${b.cls}">${b.ico} ${b.text}</span>`; }],
    ['السعر المعتاد', l => { const u = usualPrice(l); return u ? `<span class="num">${fmt(u.lo)} – ${fmt(u.hi)}</span>` : '—'; }],
    ['الحالة', l => esc(l.condition || '—')],
    ['الشركة', l => l.brand ? esc(brandName(l.cat, l.brand)) : '—'],
    ['الموديل', l => l.model ? esc(modelName(l.cat, l.brand, l.model)) : '—'],
    ['السنة', l => l.year ? `<span class="num">${l.year}</span>` : '—'],
    ['المسافة', l => `<span class="num">${kmTxt(l)}</span> كم · ${esc(l.hood)}`],
    ['البائع', l => `${esc(l.seller.name)}<br><small>⭐ ${+l.seller.rating || '—'}</small>`],
    ['السوم', l => l.priceType === 'negotiable' ? 'قابل للسوم' : 'سعر نهائي'],
    ['موجود للحين', l => isConfirmed(l) ? '✓' : '—'],
    ['نُشر', l => timeAgo(l.postedAt)],
  ];
  const cheapest = Math.min(...L.map(l => l.price));
  return `<h3>${icon('compare', 'sm')} مقارنة الإعلانات</h3>
    <div class="cmp-wrap"><table class="cmp-t" style="--n:${L.length}">
      <tr><th></th>${L.map(l => `<td><button class="cmp-ph" data-action="open" data-id="${l.id}">${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="">` : `<span>${l.emoji || '📦'}</span>`}</button><b class="cmp-ti">${esc(l.title)}</b>${l.price === cheapest && L.length > 1 ? '<span class="cmp-best">الأرخص</span>' : ''}<button class="link sm" data-action="cmp-rm" data-id="${l.id}">إزالة</button></td>`).join('')}</tr>
      ${rows.map(([k, fn]) => `<tr><th>${k}</th>${L.map(l => `<td>${fn(l)}</td>`).join('')}</tr>`).join('')}
    </table></div>`;
}
Object.assign(EXTRA_ACTIONS, {
  'cmp-add': (d, el) => {
    const id = +d.id; S.compare = S.compare || [];
    const i = S.compare.indexOf(id);
    if (i >= 0) { S.compare.splice(i, 1); toast('انشال من المقارنة'); }
    else {
      if (S.compare.length >= 3) return toast('تقدر تقارن 3 إعلانات بالكثير');
      S.compare.push(id); toast(S.compare.length < 2 ? 'أُضيف للمقارنة — افتح إعلان ثاني واضغط زر المقارنة' : 'أُضيف للمقارنة ✓');
    }
    el?.classList.toggle('on', i < 0); save(); haptic(8); cmpUpdate();
  },
  'cmp-open': (d, el, e) => { if (e?.target?.closest('.cmp-x')) return; if (cmpList().length < 2) return toast('اختر إعلان ثاني للمقارنة'); openSheet(compareHTML()); },
  'cmp-clear': (d, el, e) => { e?.stopPropagation(); S.compare = []; save(); cmpUpdate(); $$('[data-action="cmp-add"].on').forEach(b => b.classList.remove('on')); },
  'cmp-rm': d => { S.compare = (S.compare || []).filter(x => x !== +d.id); save(); cmpUpdate(); $$(`[data-action="cmp-add"][data-id="${d.id}"]`).forEach(b => b.classList.remove('on')); if (cmpList().length < 2) closeSheet(); else openSheet(compareHTML()); },
});

/* ── تنبيه نزول السعر للمفضلة ── */
function dropHTML(l) {
  const was = S.favPrice?.[l.id];
  return was && l.price < was ? ` <span class="drop num">🔻 كان ${fmt(was)}</span>` : '';
}
function simulateDrop(id) {
  // نسخة تجريبية: بعض البائعين ينزّلون السعر بعد ما تحفظ الإعلان، عشان تشوف التنبيه
  setTimeout(() => {
    const l = findL(id);
    if (!l || l.mine || !S.favorites.includes(id) || S.settings.dropAlerts === false || l.dropped) return;
    const old = l.price, nu = Math.max(1, Math.round(old * 0.93 / 50) * 50);
    if (nu >= old) return;
    l.price = nu; l.dropped = true;
    S.notifications.unshift({ id: 'n' + uid(), icon: '🔻', text: `نزل سعر «${l.title}» من ${fmt(old)} إلى ${fmt(nu)} ر.س`, t: Date.now(), read: false, listingId: l.id });
    save(); toast(`🔻 نزل سعر «${l.title}» إلى ${fmt(nu)} ر.س`); refreshVisible();
  }, 12000);
}

/* ── تقييم المشتري بعد البيع ── */
function openRateBuyer(l) {
  const buyers = [...new Set(S.convos.filter(c => c.listingId === l.id && !c.support).map(c => c.with))];
  openSheet(`<h3>🎉 مبروك البيع!</h3><p class="sub">لمين بعت «${esc(l.title)}»؟ قيّمه عشان يعرف الباقين كيف كان التعامل معه.</p>
    <div class="act-list">${buyers.map(b => `<button class="act" data-action="rate-buyer" data-name="${esc(b)}">${avaHTML(b, 'xs')}<span>${esc(b)}</span>${icon('chevL', 'xs')}</button>`).join('')}
      <button class="act" data-action="close-sheet">${icon('user', 'sm')}<span>${buyers.length ? 'شخص ثاني من خارج التطبيق' : 'بعته لشخص من خارج التطبيق'}</span></button></div>`);
}
Object.assign(EXTRA_ACTIONS, {
  'rate-buyer': d => { closeSheet(true); ui.rateAs = 'buyer'; openRateSheet(d.name); },
});

/* ── تجربة أول مرة: ترحيب + حجم الخط + الحي + التسجيل ── */
const OB_SLIDES = [
  ['🛍️', 'بيع واشترِ قريب منك', 'إعلانات من حيّك والأحياء اللي حولك، مع المسافة وسعر السوق لكل سلعة.'],
  ['🎙️', 'أعلن بصوتك في ثواني', 'قل وش تبي تبيع وبكم، والتطبيق يكتب الإعلان عنك. وتقدر تدوّر بالصوت أو بالصورة بعد.'],
  ['🛡️', 'تعامل بثقة', 'تقييمات من صفقات موثّقة، ومؤشر «السعر العادل»، ونصائح أمان — وتقدر تخفي رقمك وتتواصل بالمحادثة بس.'],
];
const ob = { step: 0, phone: '' };
function obHTML() {
  const s = ob.step, dots = n => `<div class="ob-dots">${[0, 1, 2].map(i => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;
  if (s < 3) {
    const [e, t, p] = OB_SLIDES[s];
    return `<div class="ob-top"><span class="logo" data-raw>${souqLogo()}</span><button class="link" data-action="ob-go" data-s="3">تخطي</button></div>
      <div class="ob-mid"><div class="ob-art">${e}</div><h1>${t}</h1><p>${p}</p></div>
      <div class="ob-bot">${dots(s)}<button class="btn lime block big" data-action="ob-go" data-s="${s + 1}">${s < 2 ? 'التالي' : 'يلا نبدأ'}</button></div>`;
  }
  if (s === 3) {
    const cur = String(S.settings.fontScale || 1);
    return `<div class="ob-top"><span class="ob-n num" dir="ltr">1 / 3</span></div>
      <div class="ob-mid left"><h1>اختر حجم الخط المريح لك</h1><p>تقدر تغيّره بعدين من الإعدادات.</p>
        <div class="ob-fs-list">${[['1', 'عادي'], ['1.15', 'كبير'], ['1.3', 'كبير جداً']].map(([v, t]) => `<button class="ob-fs ${cur === v ? 'on' : ''}" data-action="font-size" data-v="${v}" style="font-size:${15 * +v}px"><b>${t}</b><span>بيع واشترِ قريب منك</span></button>`).join('')}</div>
        <div class="ob-sub">المظهر</div>
        <div class="set-row theme ob-theme">${segHTML('theme', [['light', '☀️ نهاري'], ['dark', '🌙 ليلي'], ['auto', '⚙️ تلقائي']], S.settings.theme, 'theme')}</div>
      </div>
      <div class="ob-bot"><button class="btn lime block big" data-action="ob-go" data-s="4">التالي</button></div>`;
  }
  if (s === 4) {
    return `<div class="ob-top"><button class="ibtn" data-action="ob-go" data-s="3" aria-label="رجوع">${icon('back', 'sm')}</button><span class="ob-n num" dir="ltr">2 / 3</span></div>
      <div class="ob-mid left"><h1>وين ساكن؟</h1><p>عشان نوريك الإعلانات القريبة منك أول. ما نعرض موقعك لأحد.</p>
        <button class="btn block big outline" data-action="ob-gps">${icon('pin', 'sm')} <b>حدّد موقعي تلقائياً</b></button>
        <div class="ob-sub">أو اختر مدينتك وحيّك</div>
        <div class="chips ob-cities">${CITIES.map(c => `<button class="chip sm ${(ui.obCity || cityOf(S.hood)) === c.id ? 'on' : ''}" data-action="ob-city" data-c="${c.id}">${c.id}</button>`).join('')}</div>
        <div class="ob-hoods">${hoodsOf(ui.obCity || cityOf(S.hood)).map(h => `<button class="chip ${S.hood === h ? 'on' : ''}" data-action="ob-hood" data-v="${esc(h)}">${esc(h)}</button>`).join('')}</div>
      </div>
      <div class="ob-bot"><button class="btn lime block big" data-action="ob-go" data-s="5">التالي — حي ${esc(S.hood)}</button></div>`;
  }
  if (s === 5) {
    return `<div class="ob-top"><button class="ibtn" data-action="ob-go" data-s="4" aria-label="رجوع">${icon('back', 'sm')}</button><span class="ob-n num" dir="ltr">3 / 3</span></div>
      <div class="ob-mid left"><h1>سجّل برقم جوالك</h1><p>بدون كلمة مرور — نرسل لك رمز تحقق. التسجيل يحمي المشترين والبائعين من الحسابات الوهمية.</p>
        <form data-form="ob-phone"><div class="phone-in field"><span class="cc">+966</span><input class="input big" name="v" type="tel" inputmode="numeric" placeholder="5X XXX XXXX" maxlength="11" required autocomplete="tel"></div>
        <button class="btn lime block big">إرسال رمز التحقق</button></form>
      </div>
      <div class="ob-bot"><button class="btn block" data-action="ob-guest">أتصفح بدون حساب</button><p class="hint">التصفح متاح للكل، لكن النشر والمحادثة تحتاج تسجيل.</p></div>`;
  }
  if (s === 6) {
    return `<div class="ob-top"><button class="ibtn" data-action="ob-go" data-s="5" aria-label="رجوع">${icon('back', 'sm')}</button></div>
      <div class="ob-mid left"><h1>اكتب الرمز</h1><p>أرسلنا رمز من 4 أرقام إلى <b dir="ltr" class="num">${esc(ob.phone.replace(/^\+966(\d{2})(\d{3})(\d{4})$/, '+966 $1 $2 $3'))}</b><br><small>(نسخة تجريبية: اكتب أي 4 أرقام)</small></p>
        <form data-form="ob-otp"><div class="otp big">${[0, 1, 2, 3].map(i => `<input inputmode="numeric" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="الرقم ${i + 1}">`).join('')}</div>
        <button class="btn lime block big">تأكيد</button></form>
      </div>`;
  }
  return `<div class="ob-top"></div>
    <div class="ob-mid left"><h1>وش نسميك؟</h1><p>هذا الاسم اللي يشوفه الناس في إعلاناتك ومحادثاتك. تقدر تكتب اسمك أو اسم مستعار، وتغيّره بعدين.</p>
      <form data-form="ob-name"><input class="input big" name="n" maxlength="24" required placeholder="مثال: أبو محمد" autocomplete="nickname">
      <button class="btn lime block big" style="margin-top:12px">ابدأ</button></form>
    </div>`;
}
function obRender() {
  let el = $('#onboard');
  if (!el) { el = document.createElement('div'); el.id = 'onboard'; $('#app').appendChild(el); }
  el.innerHTML = obHTML();
  layoutSegs(el);
  const ins = $$('.otp input', el);
  ins.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      const v = inp.value.replace(/\D/g, '');
      if (v.length > 1) [...v].slice(0, ins.length - i).forEach((ch, k) => { ins[i + k].value = ch; }); else inp.value = v;
      const next = ins.find(x => !x.value); if (next) { if (inp.value) next.focus(); } else inp.form.requestSubmit();
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
  });
  if (ob.step !== 4 || !calmOn()) setTimeout(() => $('input', el)?.focus(), 300); // picking a place starts from the boxes, the keyboard waits for a tap
}
function obFinish(msg) {
  S.onboarded = true; save();
  const el = $('#onboard'); el?.classList.add('out'); setTimeout(() => el?.remove(), 350);
  ui.tab = ''; setTab('home'); refreshAll();
  toast(msg);
}
Object.assign(EXTRA_ACTIONS, {
  'ob-go': d => { ob.step = +d.s; haptic(5); obRender(); },
  'ob-hood': d => { S.hood = d.v; S.hoodPicked = true; save(); haptic(5); obRender(); },
  'ob-city': d => { ui.obCity = d.c; const x = $('.ob-cities')?.scrollLeft || 0; haptic(4); obRender(); const c = $('.ob-cities'); if (c) c.scrollLeft = x; },
  'ob-gps': () => {
    if (!navigator.geolocation) return toast('جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً');
    toast('جاري تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(pos => {
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const [best, dk] = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], p)]).sort((a, b) => a[1] - b[1])[0];
      if (dk > 40) return toast('ما لقينا حي مسجّل قريب منك — اختر حيّك يدوياً 🙏');
      S.hood = best; S.hoodPicked = true; save(); obRender(); toast(`📍 حي ${best}`);
    }, () => toast('ما قدرنا نحدد موقعك — اختر حيّك من القائمة'), { timeout: 8000 });
  },
  'ob-guest': () => { S.account.loggedOut = true; obFinish('تقدر تتصفح براحتك — سجّل وقت ما تبي 👋'); },
});
Object.assign(EXTRA_FORMS, {
  'ob-phone': f => {
    const v = f.v.value.replace(/[^\d]/g, '').replace(/^(966|0)/, '');
    if (!/^5\d{8}$/.test(v)) return toast('رقم الجوال لازم يبدأ بـ 5 ويتكون من 9 أرقام');
    ob.phone = '+966' + v; ob.step = 6; obRender();
  },
  'ob-otp': f => {
    if ($$('.otp input', f).map(i => i.value).join('').length !== 4) return toast('اكتب الرمز كامل');
    S.account.phone = ob.phone; S.account.loggedOut = false; USER.phone = '0' + ob.phone.slice(4); save(); haptic(16);
    ob.step = 7; obRender();
  },
  'ob-name': f => {
    const n = f.n.value.trim().slice(0, 24); if (!n) return;
    S.account.name = n; USER.name = n; save();
    obFinish(`أهلاً ${n} 👋 حسابك جاهز`);
  },
});

window.addEventListener('DOMContentLoaded', () => {
  applyFontScale();
  cmpUpdate();
  if (S.onboarded === false) { ob.step = 0; obRender(); }
  const fav = ACTIONS.fav;
  ACTIONS.fav = (d, el) => {
    const id = +d.id, adding = !S.favorites.includes(id);
    fav(d, el);
    if (adding && !requireLoginSilent()) {
      const l = findL(id); S.favPrice = S.favPrice || {}; if (l) S.favPrice[id] = l.price; save();
      if (S.settings.dropAlerts !== false) setTimeout(() => toast('أُضيف للمفضلة 🤍 — بنبلغك إذا نزل سعره'), 50);
      simulateDrop(id);
    }
  };
  const sold = ACTIONS.sold;
  ACTIONS.sold = d => { sold(d); const l = findL(+d.id); if (l) setTimeout(() => openRateBuyer(l), 450); };
  const rate = EXTRA_FORMS.rate;
  EXTRA_FORMS.rate = f => {
    const as = ui.rateAs; ui.rateAs = null; const before = (S.reviews[f.dataset.name] || []).length;
    rate(f);
    const arr = S.reviews[f.dataset.name] || [];
    if (as === 'buyer' && arr.length > before) { arr[0].role = 'buyer'; arr[0].verified = true; save(); }
  };
});
const requireLoginSilent = () => isLoggedOut();

/* =========================================================
   v2.9.1 — قسم «مطلوب» (طلبات المشترين) بشكل أوضح وأغنى
   ========================================================= */
const MORE_WANTED = [
  { id: 'b6', buyer: 'مشترٍ في حي حطين', item: 'سامسونج جالكسي زد فولد', cat: 'phones', keywords: ['فولد', 'سامسونج'], maxPrice: 3800, hood: 'أي حي', note: 'الشاشة الداخلية سليمة بدون خطوط' },
  { id: 'b7', buyer: 'مشترية في حي الياسمين', item: 'غرفة نوم أطفال', cat: 'furniture', keywords: ['غرفة', 'اطفال'], maxPrice: 3000, hood: 'أي حي', note: 'نظيفة، وأقدر أستلم بنفسي' },
  { id: 'b8', buyer: 'مشترٍ في حي الملقا', item: 'هيونداي أكسنت', cat: 'cars', keywords: ['اكسنت', 'هيونداي'], maxPrice: 38000, hood: 'أي حي', note: 'موديل 2018 وفوق، ممشى أقل من 150 ألف' },
  { id: 'b9', buyer: 'مشترٍ في حي العقيق', item: 'ساعة كاسيو جي شوك', cat: 'watches', keywords: ['كاسيو', 'شوك'], maxPrice: 600, hood: 'أي حي' },
];
const WANTED_NOTES = { phones: 'نظيف وبطارية فوق 85٪', cars: 'بدون حوادث، والفحص ساري', furniture: 'نظيف وبحالة ممتازة', watches: 'أصلية مع العلبة إذا أمكن' };
function migrateV7(S) {
  S.buyerRadars?.forEach(r => { if (r.id === 'b6' && r.item === 'بلايستيشن 5') Object.assign(r, MORE_WANTED[0]); });
  if (S.v7) return;
  S.buyerRadars = S.buyerRadars || [];
  MORE_WANTED.forEach(w => { if (!S.buyerRadars.some(r => r.id === w.id)) S.buyerRadars.push({ ...w }); });
  S.buyerRadars.forEach(r => {
    const h = hashStr(r.id);
    r.createdAt = r.createdAt || Date.now() - (2 + h % 70) * 3600e3;
    r.offers = r.offers ?? h % 4;
    r.note = r.note || WANTED_NOTES[r.cat] || '';
  });
  S.v7 = true;
}
const wantedHood = r => (r.buyer.match(/حي (.+)$/) || [])[1] || '';
const wantedMine = r => S.listings.find(l => l.mine && l.status === 'active' && radarMatch(r, l));
window.addEventListener('DOMContentLoaded', () => {
  const have = ACTIONS['have-it'];
  ACTIONS['have-it'] = (d, el) => {
    const r = S.buyerRadars.find(x => x.id === d.id); if (!r) return;
    const m = wantedMine(r);
    if (!m) { closeSheet(true); return have(d, el); }
    r.sentBy = [...(r.sentBy || []), USER.name]; r.offers = (r.offers || 0) + 1; save(); haptic(14);
    toast(`📨 أرسلنا إعلانك «${m.title}» للمشتري — بيتواصل معك إذا ناسبه`);
    const b = $('.sheet .sheet-body'); if (b && $('.w-list', b)) b.innerHTML = wantedAllHTML($('.w-cats .on', b)?.dataset.v || 'all');
    refreshVisible();
  };
});

/* v3.4 — أدوات «أحدث الإعلانات» تثبت فوق وأنت تنزل */
function homeViewBarInner() {
  const st = S.settings, sortKey = SORTS[st.homeSort] ? st.homeSort : 'new';
  return `<button class="chip sm" data-action="home-sort">${icon('sliders', 'xs')} ${SORTS[sortKey][0]} ${icon('chev', 'xs')}</button>
    <button class="chip sm ${st.homeConfirmed ? 'on' : ''}" data-action="home-confirmed">${icon('check', 'xs')} موجود للحين</button>
    <div class="views">${[['grid', 'grid', 'شبكة'], ['list', 'list', 'قائمة'], ['big', 'photo', 'صور كبيرة']].map(([v, ic, lb]) => `<button class="${(st.homeView || 'grid') === v ? 'on' : ''}" data-action="home-view" data-v="${v}" aria-label="${lb}">${icon(ic, 'sm')}</button>`).join('')}</div>`;
}

/* =========================================================
   v3.5 — المساعد: أرفق صورة وقل «دوّر لي زي هذا»
   ========================================================= */
function asAttHTML() {
  return ui.asAtt ? `<div class="as-att-prev"><img src="${ui.asAtt}" alt=""><span>اكتب وش تبي أو أرسلها كذا — أدوّر لك على شي يشبهها</span>
    <button type="button" class="ibtn" data-action="as-att-x" aria-label="شيل الصورة">${icon('x', 'sm')}</button></div>` : '';
}
function paintAsAtt() {
  const b = $('#asAtt'); if (b) b.innerHTML = asAttHTML();
  const i = $('#asInput'); if (i) i.placeholder = ui.asAtt ? 'مثلاً: دوّر لي زي هذا (اختياري)' : 'اسأل عن أي منتج...';
}
async function assistantPhotoSend(src, text = '', forceCat = null) {
  text = text.trim(); ui.asAtt = null; paintAsAtt();
  ui.assistant.push({ from: 'me', img: src, text, t: Date.now() });
  ui.assistant.push({ type: 'typing' });
  renderAssistantMsgs(); haptic(6);
  const q0 = enQueryToAr(text), cat = forceCat || (text ? detectCat(q0) : null), kws = text && !forceCat ? keywords(q0, null) : [];
  let reply;
  try {
    const q = imgFeat(await loadImg(src));
    const pool = active().filter(l => !l.mine && l.photos?.[0] && (!cat || l.cat === cat));
    const scored = (await Promise.all(pool.map(async l => {
      const f = await listingFeat(l); if (!f) return null;
      return { l, s: Math.min(0.99, featSim(q, f) + (kws.length ? kwScore(l.title, kws) * 0.15 : 0)) };
    }))).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 6);
    const votes = {}; scored.slice(0, 3).forEach((r, i) => { votes[r.l.cat] = (votes[r.l.cat] || 0) + (3 - i) * r.s; });
    const guess = cat || Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    reply = scored.length
      ? { from: 'bot', type: 'photores', src, ids: scored.map(r => r.l.id), pct: scored.map(r => Math.round(r.s * 100)), cat: guess, asked: !!cat,
          text: `هذي أقرب ${countWord(scored.length)} تشبه صورتك 👇${guess && !cat ? `\nيبان لي إنها من قسم «${catById(guess).name}».` : ''}\nأقارن بالألوان والشكل، فلو كتبت اسم الغرض مع الصورة تطلع النتائج أدق.` }
      : { from: 'bot', type: 'text', text: 'ما لقيت إعلانات تشبه صورتك حالياً 😕\nاضغط 🎯 «نبّهني إذا نزل» وأبلغك أول ما ينزل شي قريب.' };
  } catch { reply = { from: 'bot', type: 'text', text: 'ما قدرت أقرأ الصورة 😅 جرّب صورة ثانية بصيغة JPG أو PNG.' }; }
  setTimeout(() => {
    ui.assistant = ui.assistant.filter(m => m.type !== 'typing');
    ui.assistant.push(reply);
    if (ui.tab === 'assistant') renderAssistantMsgs();
  }, 500);
}
function photoResHTML(m) {
  const items = m.ids.map(findL).filter(Boolean), item = m.cat ? catById(m.cat).name : 'غرض';
  return `<div class="bub bot"><span class="si">${icon('spark', 'sm')}</span><span class="pre">${esc(m.text)}</span></div>
  <div class="bub wide">
    <div class="hs" style="margin:0 -18px">${items.map((l, i) => `<div class="is-card"><span class="is-pct num">${m.pct[i]}%</span>${miniHTML(l)}</div>`).join('')}</div>
    <div class="as-actions">
      ${m.asked ? '' : `<div class="as-refine"><span>وش هو بالضبط؟</span>${CATS.map(c => `<button class="chip sm" data-action="as-img-cat" data-i="${ui.assistant.indexOf(m)}" data-cat="${c.id}">${icon(CAT_ICON[c.id] || 'all', 'xs')} ${c.name}</button>`).join('')}</div>`}
      <button class="chip sm" data-action="as-img-all" data-i="${ui.assistant.indexOf(m)}">${icon('image')} كل الإعلانات المشابهة</button>
      <button class="chip sm outline-lime" data-action="radar-open" data-item="${esc(item)}" data-cat="${m.cat || ''}">${icon('target')} نبّهني إذا نزل</button>
    </div>
  </div>`;
}
Object.assign(EXTRA_ACTIONS, {
  'as-photo': () => pickImage(async src => { try { ui.asAtt = await shrinkDataUrl(src, 700); } catch { ui.asAtt = src; } paintAsAtt(); haptic(5); $('#asInput')?.focus(); }),
  'as-att-x': () => { ui.asAtt = null; paintAsAtt(); },
  'as-img-all': d => { const m = ui.assistant[+d.i]; if (m?.src) startImgSearch(m.src); },
  'as-img-cat': d => { const m = ui.assistant[+d.i]; if (!m?.src) return; m.asked = true; assistantPhotoSend(m.src, catById(d.cat).name, d.cat); },
});

/* =========================================================
   v3.6 — «الصق إعلانك»: انسخ إعلانك من أي مكان والتطبيق يعبّيه لحاله
   ========================================================= */
const PASTE_PHONE = /(?:\+?966|0)?5[\d\s-]{7,}\d|[٠-٩]{9,}/g;
const CONTACT_TAIL = /[\s\-—:：،,]*(?:(?:لل|ال)?تواصل|واتس(?:اب)?|جوال|(?:لل)?اتصال|رقمي)(?:\s*(?:او|أو|و|\/)?\s*(?:واتس(?:اب)?|جوال|اتصال))*[\s:：\-—]*$/;
// نص للاستخراج بس: نشيل السوم الحالي (عشان ما يحسبه السعر) وكلمة «للبيع»
const extractText = t => t.replace(/(?:السوم|سوم)\s*(?:وصل|واصل|الحالي)?\s*(?:على|الى|إلى)?\s*\d[\d,]*\s*(?:الف|ألف|ريال)?/g, ' ').replace(/(^|\s)للبيع(?=\s)/g, ' ').replace(/(?:والحد|الحد|المطلوب|السعر)\s*[:：]?\s*(?=\d)/g, 'بـ ');
function cleanPasted(t) {
  return String(t).replace(PASTE_PHONE, ' ').split('\n').map(s => s.replace(CONTACT_TAIL, '')).join('\n')
    .split('\n').map(s => s.trim())
    .filter(s => s && !/^(?:(?:لل|ال)?تواصل|واتس(?:اب)?|جوال|(?:لل)?اتصال|رقمي|على|ع|او|أو|[\s:：\-\/])+$/.test(s) && !/https?:\/\//.test(s))
    .join('\n').replace(/[ \t]{2,}/g, ' ').trim();
}
function pastedTitle(t) {
  const first = t.split('\n').map(s => s.replace(/[*#_~|•▪✅🔥⭐💥📍📞☎️]+/gu, '').replace(/^\s*(?:للبيع|للبيع\s*[:：\-])\s*/, '').trim()).find(s => s.length >= 4);
  const ttl = first && first.replace(/\s+(مستخدم|مستعمل|نظيف|للبيع)$/, '').trim();
  return ttl && ttl.length >= 4 && ttl.length <= 70 ? ttl : null;
}
window.addEventListener('DOMContentLoaded', () => {
  const _renderAdd = renderAdd;
  renderAdd = () => {
    _renderAdd();
    $('.quick-in')?.insertAdjacentHTML('afterend', `<button class="paste-cta" data-action="paste-ad">
      <span class="pc-i">📋</span><span class="pc-b"><b>عندك إعلان جاهز في مكان ثاني؟</b><span>الصقه هنا مع صوره، ونعبّي لك كل شي بثواني</span></span>${icon('chevL', 'sm')}</button>`);
  };
});
Object.assign(EXTRA_ACTIONS, {
  'paste-ad': () => {
    ui.pastePh = [];
    openSheet(`<h3>الصق إعلانك</h3><p class="sub">انسخ نص إعلانك من أي تطبيق أو موقع والصقه هنا — نطلع منه العنوان والقسم والسعر والحي والحالة.</p>
      <form data-form="paste-ad">
        <textarea class="input" name="t" rows="7" placeholder="مثلاً:&#10;آيفون 14 برو 256 بنفسجي&#10;نظيف جداً بطارية 90%&#10;السعر 2900 في النرجس قابل للتفاوض"></textarea>
        <div class="pa-row">
          <button type="button" class="chip sm" data-action="paste-clip">📋 الصق من الحافظة</button>
          <label class="chip sm">${icon('image', 'xs')} أضف الصور<input type="file" id="paPh" accept="image/*" multiple hidden></label>
        </div>
        <div class="pa-ph" id="paPhs"></div>
        <p class="hint">${icon('shield', 'xs')} لو فيه رقم جوال بالنص نشيله، وتختار أنت طريقة التواصل.</p>
        <button class="btn lime block" style="margin-top:10px">✨ عبّي الإعلان</button>
      </form>`, {
      onMount(sh) {
        $('#paPh', sh).addEventListener('change', async e => {
          for (const f of [...e.target.files].slice(0, 20 - ui.pastePh.length)) { try { ui.pastePh.push(await shrinkImage(f, 720)); } catch { } }
          $('#paPhs', sh).innerHTML = ui.pastePh.map(p => `<img src="${p}" alt="">`).join('');
        });
      },
    });
  },
  'paste-clip': async () => {
    try { const t = await navigator.clipboard.readText(); const ta = $('.sheet textarea[name=t]'); if (t && ta) { ta.value = t; ta.focus(); } else toast('الحافظة فاضية — انسخ إعلانك أول'); }
    catch { toast('اضغط مطوّل داخل المربع واختر «لصق»'); }
  },
});
EXTRA_FORMS['paste-ad'] = f => {
  const raw = f.t.value.trim();
  if (raw.length < 6) return toast('الصق نص الإعلان أول');
  const clean = cleanPasted(raw), title = pastedTitle(clean);
  closeSheet();
  const d = ui.draft = { ...(ui.draft || newDraft()), desc: clean.slice(0, 800), photos: [...(ui.draft?.photos || []), ...(ui.pastePh || [])].slice(0, 6) };
  ui.pastePh = [];
  runExtraction(extractText(clean.replace(/\n/g, ' ')));
  setTimeout(() => {
    if (title) d.title = title;
    d.raw = ''; renderAdd();
    $$('.frow').forEach((r, i) => setTimeout(() => r.classList.add('flash'), i * 60));
  }, 760);
};
