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

/* ── وسوم الإعلان ── */
const TAG_RULES = [
  [/آيفون|ايفون/, 'آيفون', 'iPhone'], [/سامسونج/, 'سامسونج', 'Samsung'], [/بكسل/, 'جوجل بكسل', 'Google Pixel'],
  [/تويوتا|كامري|لاندكروزر/, 'تويوتا', 'Toyota'], [/هيونداي/, 'هيونداي', 'Hyundai'], [/لكزس/, 'لكزس', 'Lexus'], [/كيا/, 'كيا', 'Kia'],
  [/رولكس/, 'رولكس', 'Rolex'], [/أوميغا|اوميغا/, 'أوميغا', 'Omega'], [/أبل واتش|ابل واتش/, 'أبل واتش', 'Apple Watch'], [/كاسيو/, 'كاسيو', 'Casio'], [/سيكو/, 'سيكو', 'Seiko'],
  [/كنب/, 'كنب', 'Sofas'], [/طاولة|طاوله/, 'طاولات', 'Tables'], [/غرفة نوم|سرير/, 'غرف نوم', 'Bedrooms'], [/مكتب/, 'مكاتب', 'Desks'], [/جلسة|جلسه/, 'جلسات', 'Seating'],
];
const MODEL_RULES = [
  [/(?:آيفون|ايفون) (\d+)( برو)?( ماكس)?/, m => [`آيفون ${m[1]}${m[2] || ''}${m[3] || ''}`, `iPhone ${m[1]}${m[2] ? ' Pro' : ''}${m[3] ? ' Max' : ''}`]],
  [/جالكسي (S\d+)/, m => [`جالكسي ${m[1]}`, `Galaxy ${m[1]}`]], [/بكسل (\d+)/, m => [`بكسل ${m[1]}`, `Pixel ${m[1]}`]],
  [/كامري/, () => ['كامري', 'Camry']], [/لاندكروزر/, () => ['لاندكروزر', 'Land Cruiser']], [/إلنترا|النترا/, () => ['إلنترا', 'Elantra']],
  [/لكزس (ES|LS|LX|IS)/, m => [`لكزس ${m[1]}`, `Lexus ${m[1]}`]], [/كيا (K\d)/, m => [`كيا ${m[1]}`, `Kia ${m[1]}`]],
  [/صبمارينر/, () => ['صبمارينر', 'Submariner']], [/سيماستر/, () => ['سيماستر', 'Seamaster']], [/ألترا|الترا/, () => ['ألترا', 'Ultra']],
  [/جي شوك/, () => ['جي شوك', 'G-Shock']], [/بريساج/, () => ['بريساج', 'Presage']],
];
function listingTags(l) {
  const c = catById(l.cat), tags = [[c.name, T(c.name)]];
  const brand = TAG_RULES.find(([re]) => re.test(l.title));
  if (brand) tags.push([brand[1], brand[2]]);
  const model = MODEL_RULES.find(([re]) => re.test(l.title));
  if (model) { const [ar, en] = model[1](l.title.match(model[0])); if (!brand || ar !== brand[1]) tags.push([ar, en]); }
  return tags;
}
function tagsHTML(l) {
  const tags = listingTags(l);
  return `<nav class="d-tags" aria-label="${T('التصنيف')}">${tags.map(([ar, en], i) =>
    `${i ? `<span class="sep">${icon(IS_EN ? 'chev' : 'chevL', 'xs')}</span>` : ''}<button class="d-tag" data-action="results" data-q="${esc(IS_EN ? en : ar)}" data-raw>${esc(IS_EN ? en : ar)}</button>`).join('')}</nav>`;
}

/* ── مواصفات مستخرجة من النص (للسيارات والساعات) ── */
function extraSpecs(l) {
  const out = [];
  const text = l.title + ' ' + l.desc;
  if (l.cat === 'cars' || l.cat === 'watches') {
    const y = l.title.match(/\b(19[89]\d|20[0-2]\d)\b/) || (l.cat === 'cars' ? null : text.match(/\b(20[0-2]\d)\b/));
    if (y) out.push([l.cat === 'cars' ? 'سنة الصنع' : 'سنة الشراء', y[1]]);
  }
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
