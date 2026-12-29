/* =========================================================
   v7 — الرئيسية الجديدة (حسب تصميم «سوق - الشاشة الرئيسية المعدلة»)
   - كل شي هنا جديد ومحصور في الرئيسية: البطاقات القديمة (cardHTML / rowHTML) ما انلمست
     لأنها مستخدمة في النتائج والمفضلة وصفحة البائع.
   - ما انحذفت ميزة: المايك داخل شاشة البحث، الخريطة أيقونة في أزرار العرض،
     الترتيب و«موجود للحين» و«صور كبيرة» في نافذة الفلتر، تغيير الحي في نافذة المنطقة وحسابي.
   ========================================================= */

/* ── المناطق الإدارية الـ13 ومدنها (المدن غير المذكورة تنربط بأقرب مدينة معروفة) ── */
const REGIONS = [
  ['الرياض', ['الرياض', 'الخرج', 'الدرعية', 'الدوادمي', 'المجمعة', 'شقراء', 'عفيف', 'وادي الدواسر', 'القويعية', 'حوطة بني تميم', 'ليلى', 'الأفلاج', 'حريملاء', 'الزلفي', 'الغاط', 'ضرما', 'المزاحمية', 'الحريق', 'السليل', 'الحائر', 'رماح', 'ثادق']],
  ['مكة المكرمة', ['جدة', 'مكة', 'الطائف', 'رابغ', 'الليث', 'القنفذة', 'الشرائع', 'الجموم', 'خليص', 'الكامل', 'تربة', 'رنية', 'الخرمة', 'أضم', 'العرضيات', 'ميسان', 'المويه', 'بحرة']],
  ['المدينة المنورة', ['المدينة', 'ينبع', 'العلا', 'بدر', 'المهد', 'الحناكية', 'خيبر', 'العيص', 'وادي الفرع']],
  ['القصيم', ['بريدة', 'عنيزة', 'الرس', 'المذنب', 'البكيرية', 'البدائع', 'الأسياح', 'النبهانية', 'الشماسية', 'عيون الجواء', 'رياض الخبراء', 'عقلة الصقور', 'ضرية', 'خصيبة']],
  ['المنطقة الشرقية', ['الدمام', 'الخبر', 'الظهران', 'الأحساء', 'الجبيل', 'القطيف', 'حفر الباطن', 'الخفجي', 'رأس تنورة', 'بقيق', 'النعيرية', 'قرية العليا', 'العديد', 'صفوى', 'سيهات', 'عنك', 'العيون']],
  ['عسير', ['أبها', 'خميس مشيط', 'بيشة', 'النماص', 'محايل عسير', 'سبت العلاية', 'أحد رفيدة', 'سراة عبيدة', 'رجال ألمع', 'ظهران الجنوب', 'تثليث', 'بلقرن', 'المجاردة', 'تنومة']],
  ['تبوك', ['تبوك', 'ضبا', 'الوجه', 'أملج', 'تيماء', 'حقل', 'نيوم', 'البدع']],
  ['حائل', ['حائل', 'بقعاء', 'الغزالة', 'الشنان', 'موقق', 'الحائط', 'السليمي', 'الشملي']],
  ['الحدود الشمالية', ['عرعر', 'رفحاء', 'طريف', 'العويقيلة']],
  ['جازان', ['جازان', 'صبيا', 'أبو عريش', 'صامطة', 'بيش', 'أحد المسارحة', 'الدرب', 'فرسان', 'العارضة', 'ضمد', 'الريث', 'العيدابي', 'الطوال']],
  ['نجران', ['نجران', 'شرورة', 'حبونا', 'بدر الجنوب', 'يدمة', 'ثار', 'خباش']],
  ['الباحة', ['الباحة', 'بلجرشي', 'المندق', 'المخواة', 'قلوة', 'العقيق', 'القرى']],
  ['الجوف', ['الجوف', 'سكاكا', 'القريات', 'دومة الجندل', 'طبرجل']],
];
const REGION_OF = {};
REGIONS.forEach(([r, cs]) => cs.forEach(c => { REGION_OF[c] = r; }));
const cityCenter = (() => {
  const memo = {};
  let sums = null; // one pass over all hoods: per-city lat/lng sums
  return c => {
    if (memo[c]) return memo[c];
    const core = CITIES.find(x => x.id === c); if (core) return (memo[c] = { lat: core.lat, lng: core.lng });
    if (!sums) { sums = {}; for (const k in HOODS) { const h = HOODS[k], s = sums[h.city] ||= [0, 0, 0]; s[0] += h.lat; s[1] += h.lng; s[2]++; } }
    const s = sums[c]; if (!s) return null;
    return (memo[c] = { lat: s[0] / s[2], lng: s[1] / s[2] });
  };
})();
// كل المدن اللي عندنا (من الأحياء) لازم يكون لها منطقة: المذكورة فوق، وإلا أقرب مدينة لها منطقة
function regionOfCity(c) {
  if (REGION_OF[c]) return REGION_OF[c];
  const p = cityCenter(c); if (!p) return null;
  let best = null, bd = 1e9;
  for (const k of Object.keys(REGION_OF)) { const q = cityCenter(k); if (!q) continue; const d = haversine(p, q); if (d < bd) { bd = d; best = k; } }
  return (REGION_OF[c] = best ? REGION_OF[best] : null);
}
const allCities = () => [...new Set(Object.values(HOODS).map(h => h.city))];
// hood counts per city, computed once (hoodsOf scans every hood — far too slow inside a sort)
let _hoodN = null;
const hoodN = c => { if (!_hoodN) { _hoodN = {}; for (const h in HOODS) { const k = HOODS[h].city; _hoodN[k] = (_hoodN[k] || 0) + 1; } } return _hoodN[c] || 0; };
const _regCache = {};
const citiesOfRegion = r => (_regCache[r] ||= (() => { const known = new Set(CITIES.map(x => x.id)); return allCities().filter(c => regionOfCity(c) === r).sort((a, b) => known.has(b) - known.has(a) || hoodN(b) - hoodN(a)); })()).slice();
const lCity = l => cityOf(l.hood);

/* ── إعدادات الموقع في الرئيسية: «القريب» أو منطقة/مدينة (واحد بس في كل لحظة) ── */
const NEAR_KM = 30;
// t = 'h2' للرئيسية ، 'w2' لـ«مطلوب» — كل شاشة لها اختيارها
const locOf = t => {
  if (t === 'rs') return ui.rsLoc;
  const st = S.settings;
  if (!st[t + 'loc']) st[t + 'loc'] = { mode: 'region', region: null, city: null }; // batch 1: a new account starts on «كل المناطق», not «القريب»
  return st[t + 'loc'];
};
const h2Loc = () => locOf('h2');
// the results page keeps its own area inside its filters; these two translate between them and the area sheet
const resLoc = f => { const city = f.city || (f.hood ? cityOf(f.hood) : null); return { mode: f.radius ? 'near' : 'region', region: city ? regionOfCity(city) : f.region || null, city, hood: f.hood || null }; };
const resArea = (f, L) => { Object.assign(f, { radius: 0, region: L.city ? null : L.region || null, city: L.city || null, hood: L.city ? L.hood || null : null }); if (f.sort === 'near') f.sort = 'auto'; return f; };
// a search on the phone starts in the area picked on the home page, unless the words name a place themselves
function homeArea(f) {
  if (!h2Phone() || !f || f.city || f.hood || f.region || f.radius) return f;
  const L = h2Loc();
  if (L.mode === 'near') { f.radius = NEAR_KM; if (f.sort === 'auto') f.sort = 'near'; return f; }
  return L.region || L.city ? resArea(f, { ...L, hood: window.__souqHoodOk?.(L) ? L.hood : null }) : f;
}
const locRepaint = t => (t === 'rs' ? resLocApply() : t === 'w2' ? w2Repaint() : refreshHomeList());
function resLocApply() {
  delete S.settings.rslast; delete S.settings.rslasthood; // the area sheet notes a «last pick» for pages that keep one
  const o = curOv('results'); if (!o) return;
  resArea(o.data.f, ui.rsLoc); o.data.saved = false; OVR.results.refresh(o, true);
}
const h2SortKey = () => { const st = S.settings, L = h2Loc(); return SORTS[st.homeSort] ? st.homeSort : (L.mode === 'near' ? 'near' : 'new'); };
// the computer keeps its own choice (dkView) and starts on the grid; the phone's choice stays as it was
const setH2View = v => { S.settings[window.isDesk?.() ? 'dkView' : 'homeView'] = v; };
const h2View = () => window.isDesk?.() ? S.settings.dkView || 'grid' : (['list', 'grid', 'big'].includes(S.settings.homeView) ? S.settings.homeView : 'list');

function h2List() {
  const st = S.settings, L = h2Loc();
  let base = active().filter(l => ui.cat === 'all' || (l.cat === ui.cat && homeSubFilter(l))).filter(l => !st.homeConfirmed || isConfirmed(l));
  if (L.mode === 'near') { const n = base.filter(l => dist(l) <= NEAR_KM); if (n.length) base = n; }
  else if (L.city) base = base.filter(l => lCity(l) === L.city);
  else if (L.region) base = base.filter(l => regionOfCity(lCity(l)) === L.region);
  return base.sort(SORTS[h2SortKey()][1]);
}

/* ── بطاقة الإعلان الجديدة (صف أفقي + شبكة) ── */
const h2Hot = l => { if (l.status === 'sold') return '<span class="sold-tag">تم البيع</span>'; const b = priceBadge(l); return b.cls === 'hot' ? '<span class="h2-hot h2-inl" title="سعر أقل من السوق">🔥 لقطة</span>' : ''; };
let h2Km = null; // true / false while another page draws these cards (kilometres or the city); null = as the home page is set
const h2Loc$ = l => (h2Km ?? h2Loc().mode === 'near') ? `<span class="num">${kmTxt(l)} كم</span>` : esc(lCity(l));
const h2Seller = l => { const n = (l.seller && l.seller.name) || ''; return n ? `<div class="h2-seller"><span class="h2-ava">${esc(n.trim().charAt(0))}</span><span>${esc(n)}</span></div>` : ''; };
// one line under the price in fixed columns: account (flexible, … when long) · time · place — so every row lines up
const h2OneLine = (where, t, who) => `<div class="h2-meta h2-one"><span class="h2-who">${who || ''}</span><span class="h2-when">${icon('clock', 'xs')} ${timeAgo(t)}</span><span class="h2-where">${icon('pin', 'xs')} ${where}</span></div>`;
// confirmed today: the two round arrows on the photo, no words (tapping them inside the ad explains)
const h2Ok = l => (isConfirmed(l) ? `<span class="check" role="img" aria-label="موجود للحين">${icon('sync')}</span>` : '');
function h2RowHTML(l, i = 0) {
  return `<article class="h2-row" data-action="open" data-id="${l.id}" style="--i:${i}">
    <div class="h2-ph">${mediaHTML(l, h2Ok(l))}</div>${favBtn(l)}
    <div class="h2-b">
      <h3>${esc(l.title)}</h3>
      <div class="h2-pr h2-pr2"><div class="h2-price num">${fmt(l.price)} ${SAR}${dropHTML(l)}</div>${h2Hot(l)}</div>
      ${h2OneLine(h2Loc$(l), l.postedAt || l.createdAt, h2Seller(l))}
    </div>
  </article>`;
}
function h2CardHTML(l, i = 0) {
  return `<article class="h2-card" data-action="open" data-id="${l.id}" style="--i:${i}">
    ${mediaMultiHTML(l, h2Ok(l) + favBtn(l), i > 5)}
    <div class="h2-b">
      <h3>${esc(l.title)}</h3>
      <div class="h2-pr"><div class="h2-price num">${fmt(l.price)} ${SAR}${dropHTML(l)}</div>${h2Hot(l)}</div>
      <div class="h2-meta h2-gt"><span class="h2-when">${icon('clock', 'xs')} ${timeAgo(l.postedAt || l.createdAt)}</span><span class="h2-where">${icon('pin', 'xs')} ${h2Loc$(l)}</span></div>
      <div class="h2-meta">${h2Seller(l)}</div>
    </div>
  </article>`;
}
const h2ItemsHTML = list => {
  const v = h2View();
  if (!list.length) return '<div class="empty">ما فيه إعلانات هنا حالياً</div>';
  if (v === 'list') return `<div class="h2-rows">${list.map(h2RowHTML).join('')}</div>`;
  return `<div class="h2-grid ${v === 'big' ? 'big' : ''}">${list.map(h2CardHTML).join('')}</div>`;
};

// the home cards on any other page of the phone (results, seller, favourites, image search); the desktop keeps its own cards
const h2Wrap = (html, v) => (v === 'list' ? `<div class="h2-rows">${html}</div>` : `<div class="h2-grid ${v === 'big' ? 'big' : ''}">${html}</div>`);
function adsHTML(list, { view = 'grid', km = false, item = x => x } = {}) {
  if (!h2Phone()) return list.map((l, i) => item(view === 'list' ? rowHTML(l, i) : cardHTML(l, i), i)).join('');
  h2Km = km;
  try { return h2Wrap(list.map((l, i) => item(view === 'list' ? h2RowHTML(l, i) : h2CardHTML(l, i), i)).join(''), view); } finally { h2Km = null; }
}
// the view buttons: one set for the home page and the results
const h2ViewsHTML = (v, act, mapAct) => `<div class="h2-views" role="group" aria-label="طريقة العرض">
      ${[['list', 'قائمة', 'list'], ['grid', 'شبكة', 'grid'], ['big', 'صور كبيرة', 'image']].map(([k, n, ic]) => `<button class="${v === k ? 'on' : ''}" data-action="${act}" data-v="${k}" aria-label="${n}">${icon(ic, 'sm')}</button>`).join('')}
      <button data-action="${mapAct}" data-v="map" aria-label="خريطة">${icon('map', 'sm')}</button>
    </div>`;

/* ── أجزاء الشاشة ── */
// what people look for most in Saudi classifieds comes first; the rest keep their order
const h2CatsOrder = () => { const top = ['cars', 'phones', 'electronics', 'furniture', 'appliances'], at = c => { const i = top.indexOf(c.id); return i < 0 ? top.length : i; }; return CATS.slice().sort((a, b) => at(a) - at(b)); };
function h2LocLabel(L = h2Loc()) {
  if (L.mode === 'region' && L.city) return [L.city, true];
  if (L.mode === 'region' && L.region) return [L.region, true];
  return ['المنطقة', false];
}
// phone: the bell lives in the bottom bar only
const h2Phone = () => typeof calmOn === 'function' && calmOn();
// «المنطقة» and «القريب»: one pair for the home page and the results
function h2PillsHTML(L, nearAct) {
  const [lbl, on] = h2LocLabel(L), allIco = L.mode === 'region' && !L.region && !L.city;
  return `<button class="h2-pill ${on ? 'on' : ''}" data-action="h2-region">${icon(allIco ? 'globe' : 'pin', 'xs')} <b>${esc(lbl)}</b> ${icon('chev', 'xs')}</button>
    <button class="h2-pill ${L.mode === 'near' ? 'on' : ''}" data-action="${nearAct}">${icon('target', 'xs')} <b>القريب</b></button>`;
}
function h2LocRowHTML() {
  return `<div class="h2-locrow">
    ${h2PillsHTML(h2Loc(), 'h2-near')}${h2Phone() && typeof homeRadarHTML === 'function' ? homeRadarHTML() : ''}
    ${h2ViewsHTML(h2View(), 'home-view', 'nearby')}
  </div>`;
}
function h2DockHTML() {
  return `<div class="home-dock">
    <div class="hd-row">
      <button class="hd-search" data-action="open-search">${icon('search', 'xs')}<span>ابحث في سوق</span></button>
      <button class="ibtn sm" data-action="home-filter" aria-label="فلترة">${icon('sliders', 'xs')}</button>
      <button class="ibtn sm h2-dark" data-action="open-assistant" aria-label="المساعد الذكي">${icon('spark', 'xs')}</button>
      <button class="ibtn sm" data-action="go-top" aria-label="للأعلى">${icon('chev', 'xs up')}</button>
    </div>
    <div class="hd-chips">${[{ id: 'all', name: 'الكل' }, ...h2CatsOrder()].map(c => `<button class="chip sm ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${c.name}</button>`).join('')}</div>
    <div class="hd-view">${h2LocRowHTML()}</div>
  </div>`;
}
function h2TopHTML() {
  const unread = S.notifications.filter(n => !n.read).length;
  return `<header class="appbar h2-top">
    <span class="logo" data-raw>${souqLogo()}</span>
    <span class="mini-title">الرئيسية</span>
    <div class="acts">
      ${h2Phone() ? '' : `<button class="ibtn" data-action="notifs" aria-label="الإشعارات">${icon('bell', 'sm')}${unread ? '<i class="dot"></i>' : ''}</button>`}
      <button class="ibtn" data-action="open-favs" aria-label="المفضلة">${icon('heart', 'sm')}</button>
    </div>
    ${h2DockHTML()}
  </header>`;
}

// phone: the section rows stay exactly where the finger left them; a chip that is partly hidden slides in just enough
const h2RowsSel = '.sub-lvl .chips, .h2-cats';
const h2RowKey = r => r.matches('.h2-cats') ? 'cats' : ui.cat + (r.closest('.lvl3') ? 3 : r.closest('.lvl2') ? 2 : 1);
let h2RowX = {};
function h2Slide(row, by, now) {
  if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) { row.scrollLeft += by; return; }
  const a = row.scrollLeft, t0 = performance.now(); let on = true;
  row.addEventListener('pointerdown', () => { on = false; }, { once: true }); // the finger always wins
  const step = t => { if (!on || !row.isConnected) return; const k = clamp((t - t0) / 300, 0, 1); row.scrollLeft = a + by * (1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function h2KeepRows() {
  $$(h2RowsSel, baseEl()).forEach(row => {
    const old = h2RowX[h2RowKey(row)], on = $('.chip.on', row);
    if (old != null) row.scrollLeft = old;
    if (!on || row.scrollWidth <= row.clientWidth) return;
    const r = row.getBoundingClientRect(), c = on.getBoundingClientRect(), pad = 26, over = c.right > r.right - pad ? c.right - r.right + pad : c.left < r.left + pad ? c.left - r.left - pad : 0;
    if (Math.abs(over) > 12) h2Slide(row, over, old == null);
  });
}
function renderHomeV2() {
  const list = h2List();
  if (h2Phone()) $$(h2RowsSel, baseEl()).forEach(r => { if (r.dataset.k) h2RowX[r.dataset.k] = r.scrollLeft; });
  baseEl().innerHTML = `
    <div class="ptr" id="ptr">${icon('refresh', 'sm')}</div>
    ${h2TopHTML()}
    <div class="h2-search">
      <div class="search fake" data-action="open-search" role="button" tabindex="0">
        ${icon('search', 'sm')}<span class="sph">ابحث في سوق</span>
        <button class="h2-as" data-action="open-assistant" aria-label="المساعد الذكي">${icon('spark', 'sm')}</button>
      </div>
      <button class="h2-filter" data-action="home-filter" aria-label="الترتيب والفلترة">${icon('sliders', 'sm')}</button>
    </div>
    <div class="chips home-chips h2-cats">
      <button class="chip ${ui.cat === 'all' ? 'on' : ''}" data-action="cat" data-cat="all">الكل</button>
      ${h2CatsOrder().map(c => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${c.name}</button>`).join('')}
    </div>
    ${homeSubHTML()}
    ${h2LocRowHTML()}
    ${!h2Phone() && typeof homeRadarHTML === 'function' ? homeRadarHTML() : ''}
    <div id="homeGrid" class="${ui.animate ? 'stagger' : ''}">${h2ItemsHTML(list)}</div>
    <div style="height:24px"></div>`;
  if (h2Phone()) { $$(h2RowsSel, baseEl()).forEach(r => { r.dataset.k = h2RowKey(r); }); return queueMicrotask(h2KeepRows); } // after the section icons are in place, still before the paint
  requestAnimationFrame(() => $$('.sub-lvl .chips, .h2-cats', baseEl()).forEach(row => {
    const on = $('.chip.on', row); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }));
}

/* ── نافذة «المنطقة والمدينة»: عمودين، بحث في كل عمود ── */
function h2RegionSheet() {
  const ro = curOv('results'); if (ro) ui.rsLoc = resLoc(ro.data.f);
  const t = ro ? 'rs' : ui.tab === 'wanted' && !stack.length ? 'w2' : 'h2', L = locOf(t), last = S.settings[t + 'last'];
  ui.rg = { t, region: L.mode === 'region' ? L.region : (last?.region ?? cityRegionOfMe()), city: L.mode === 'region' ? L.city : (last?.city ?? null), rq: '', cq: '' };
  openSheet(`<div class="rg-head"><h3>المنطقة والمدينة</h3><button class="link" data-action="rg-clear">مسح</button></div>
    <div class="rg-cols">
      <div class="rg-col"><label class="rg-q">${icon('search', 'xs')}<input id="rgRq" type="search" placeholder="ابحث عن منطقة" autocomplete="off"></label><div id="rgR"></div></div>
      <div class="rg-col"><label class="rg-q">${icon('search', 'xs')}<input id="rgCq" type="search" placeholder="ابحث عن مدينة" autocomplete="off"></label><div id="rgC"></div></div>
    </div>
    <button class="rg-me" data-action="rg-gps">${icon('target', 'xs')} <span>«القريب» يحسب من موقعك: <b>${esc(hoodLabel(S.hood))}</b></span> <u>حدّث موقعي</u></button>
    <button class="btn block big h2-primary" data-action="rg-apply">عرض الإعلانات</button>`, {
    onMount(sh) {
      $('#rgRq', sh).addEventListener('input', e => { ui.rg.rq = e.target.value; rgPaint(); });
      $('#rgCq', sh).addEventListener('input', e => { ui.rg.cq = e.target.value; rgPaint(); });
      rgPaint();
    },
  });
}
const cityRegionOfMe = () => regionOfCity(cityOf(S.hood));
function rgPaint() {
  const g = ui.rg, sh = $('.sheet'); if (!sh || !g) return;
  const nq = s => norm(s).replace(/^ال/, '');
  const rq = nq(g.rq || ''), cq = nq(g.cq || '');
  const regs = REGIONS.map(r => r[0]).filter(r => !rq || nq(r).includes(rq));
  $('#rgR', sh).innerHTML = (!rq ? `<button class="rg-it ${!g.region ? 'on' : ''}" data-action="rg-r" data-v="">كل المناطق</button>` : '')
    + regs.map(r => `<button class="rg-it ${g.region === r ? 'on' : ''}" data-action="rg-r" data-v="${esc(r)}"><span>${esc(r)}</span>${g.region === r ? icon('chevL', 'xs') : ''}</button>`).join('')
    || '<p class="rg-none">ما فيه منطقة بهالاسم</p>';
  let cs = g.region ? citiesOfRegion(g.region) : allCities().sort((a, b) => hoodN(b) - hoodN(a));
  if (cq) cs = allCities().filter(c => nq(c).includes(cq)); // البحث يشمل كل المدن
  else cs = cs.slice(0, 80);
  const radio = on => `<span class="rg-radio ${on ? 'on' : ''}"></span>`;
  $('#rgC', sh).innerHTML = (g.region && !cq ? `<button class="rg-it city ${!g.city ? 'on' : ''}" data-action="rg-c" data-v="">${radio(!g.city)}<span>كل مدن ${esc(g.region.replace(/^المنطقة /, ''))}</span></button>` : '')
    + cs.map(c => `<button class="rg-it city ${g.city === c ? 'on' : ''}" data-action="rg-c" data-v="${esc(c)}">${radio(g.city === c)}<span>${esc(c)}</span></button>`).join('')
    || '<p class="rg-none">ما فيه مدينة بهالاسم</p>';
  $('.rg-it.on', $('#rgC', sh))?.scrollIntoView({ block: 'nearest' });
}

/* ── نافذة الفلتر في الرئيسية: الترتيب + موجود للحين + طريقة العرض + فلترة متقدمة ── */
function h2FilterSheet() {
  const st = S.settings, cur = h2SortKey(), v = h2View();
  const ico = { auto: '✨', deal: '🔥', near: '📍', cheap: '💰', new: '🆕', fresh: '✅' };
  openSheet(`<h3>الترتيب والفلترة</h3>
    <div class="f-grp"><h4>الترتيب</h4><div class="wrap-opts">${Object.entries(SORTS).map(([k, [n]]) => `<button class="chip sm ${cur === k ? 'on' : ''}" data-action="h2-sort" data-v="${k}">${ico[k] || ''} ${n}</button>`).join('')}</div></div>
    <div class="f-grp"><h4>الإعلانات</h4><div class="wrap-opts"><button class="chip sm ${st.homeConfirmed ? 'on' : ''}" data-action="h2-confirmed">${icon('check', 'xs')} موجود للحين بس</button></div></div>
    <div class="f-grp"><h4>طريقة العرض</h4><div class="wrap-opts">${[['list', 'قائمة'], ['grid', 'شبكة'], ['big', 'صور كبيرة']].map(([k, n]) => `<button class="chip sm ${v === k ? 'on' : ''}" data-action="h2-view" data-v="${k}">${n}</button>`).join('')}</div></div>
    <button class="opt" data-action="h2-adv"><span class="e">${icon('sliders', 'sm')}</span><span><b>فلترة متقدمة</b><span>السعر، الحالة، الشركة والموديل…</span></span></button>
    <button class="btn block big h2-primary" data-action="close-sheet">تم</button>`);
}
const h2RepaintSheet = () => { const y = $('.sheet .sheet-body')?.scrollTop || 0; h2FilterSheet(); const b = $('.sheet .sheet-body'); if (b) b.scrollTop = y; };

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  renderHome = renderHomeV2;
  Object.assign(ACTIONS, {
    'open-favs': () => { ui.profileTab = 'favs'; setTab('profile'); },
    'home-filter': () => h2FilterSheet(),
    'h2-sort': d => { S.settings.homeSort = d.v; save(); haptic(5); refreshHomeList(); h2RepaintSheet(); },
    'h2-confirmed': () => { S.settings.homeConfirmed = !S.settings.homeConfirmed; save(); haptic(5); refreshHomeList(); h2RepaintSheet(); },
    'h2-view': d => { S.settings.homeView = d.v; save(); haptic(5); refreshHomeList(); h2RepaintSheet(); },
    'h2-adv': () => { closeSheet(true); openFilterSheet(ui.cat !== 'all' ? { cat: ui.cat, brand: ui.brand, model: ui.model } : null); },
    'h2-region': () => h2RegionSheet(),
    // «القريب»: تشغيله يرجّع القريب، وإطفاؤه يرجّع آخر منطقة اخترتها
    'h2-near': d => {
      const t = d?.t || 'h2', L = locOf(t);
      // batch 1: «القريب» يرتّب من الأقرب للأبعد (9 كم قبل 21 كم)، وإطفاؤه يرجّع «الأحدث»
      const sk = t === 'w2' ? 'wSort' : 'homeSort';
      if (L.mode === 'near') {
        const last = S.settings[t + 'last'] || {}; Object.assign(L, { mode: 'region', region: last.region || null, city: last.city || null });
        if (S.settings[sk] === 'near') S.settings[sk] = 'new';
      } else { L.mode = 'near'; S.settings[sk] = 'near'; }
      save(); haptic(5); locRepaint(t);
    },
    'rg-r': d => { ui.rg.region = d.v || null; ui.rg.city = null; haptic(4); rgPaint(); },
    'rg-c': d => { ui.rg.city = d.v || null; if (d.v && !ui.rg.region) ui.rg.region = regionOfCity(d.v); haptic(4); rgPaint(); },
    'rg-clear': () => { ui.rg.region = null; ui.rg.city = null; ui.rg.rq = ui.rg.cq = ''; $('#rgRq').value = ''; $('#rgCq').value = ''; rgPaint(); },
    'rg-apply': () => {
      const g = ui.rg, L = locOf(g.t || 'h2');
      Object.assign(L, { mode: 'region', region: g.region, city: g.city });
      S.settings[(g.t || 'h2') + 'last'] = { region: g.region, city: g.city };
      save(); closeSheet(); haptic(6); locRepaint(g.t || 'h2');
    },
  });
  // «صور كبيرة» تنعرض كشبكة كبيرة، والخريطة تفتح صفحة الخريطة (ما تغيّر العرض)
  // الصفحة الرئيسية تتلون بالقواعد الجديدة بس هي و«مطلوب»
  const _rt = renderTab;
  renderTab = function () { const r = _rt.apply(this, arguments); baseEl().classList.toggle('v2', ui.tab === 'home' || ui.tab === 'wanted'); return r; };
  if (ui.tab === 'home' && !stack.length) { baseEl().classList.add('v2'); renderHome(); }
}, 0));

/* ── شاشة البحث: «إلغاء» + المايك داخل الحقل + بطاقة المساعد + حذف بحث سابق واحد ──
   (البحث بالصورة والبحوث المحفوظة والأكثر بحثاً باقية زي ما هي) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const SR = OVR.search, _render = SR.render, _body = SR.body;
  SR.render = function (o) {
    _render.call(this, o);
    o.el.classList.add('h2-srch');
    const head = $('.ohead', o.el), form = $('form.search', o.el);
    if (head && form) {
      head.remove();
      const row = document.createElement('div'); row.className = 'h2-srow';
      form.before(row); row.append(form);
      row.insertAdjacentHTML('afterbegin', `<button type="button" class="h2-cancel" data-action="back">إلغاء</button>`);
      const inp = $('#sInput', o.el); if (inp) inp.placeholder = 'ابحث في سوق';
      form.insertAdjacentHTML('afterbegin', `<span class="h2-sico">${icon('search', 'sm')}</span>`);
    }
  };
  SR.body = function (o, q) {
    _body.call(this, o, q);
    if (q.trim()) return;
    const box = $('#sBody', o.el); if (!box) return;
    box.insertAdjacentHTML('afterbegin', `<button class="h2-ascard" data-action="open-assistant">
      <span class="h2-asic">${icon('spark', 'sm')}</span>
      <span class="h2-astx"><b>اسأل المساعد</b><span>اوصف اللي تبغاه بكلامك وأنا أبحث لك، مثل «كنبة خضراء تحت 1500 قريبة مني».</span></span>
      ${icon('chevL', 'sm')}</button>`);
    $$('.s-list', box)[0] && S.recent.length && $$('.s-list', box)[0].querySelectorAll('.s-item[data-action="results"]').forEach(b => {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'h2-rx'; x.dataset.action = 'recent-x'; x.dataset.q = b.dataset.q; x.setAttribute('aria-label', 'احذف من السابقة'); x.innerHTML = icon('x', 'sm');
      const chev = $('.chev', b); if (chev) chev.remove();
      const w = document.createElement('div'); w.className = 'h2-ritem'; b.before(w); w.append(b, x);
    });
    const h = $('.sec h2', box); if (h && /الأخيرة/.test(h.textContent)) h.textContent = 'عمليات البحث السابقة';
  };
  ACTIONS['recent-x'] = d => { S.recent = S.recent.filter(x => x !== d.q); save(); haptic(4); const o = curOv('search'); if (o) SR.body(o, $('#sInput', o.el)?.value || ''); };
  // من شاشة البحث: المساعد يفتح فوقها مباشرة
  const _oa = ACTIONS['open-assistant'];
  ACTIONS['open-assistant'] = d => { if (curOv('search')) clearStack(); _oa(d); };
}, 0));

/* =========================================================
   v7 — «مطلوب» بنفس أفكار الرئيسية
   - طريقة عمل الطلبات ما تغيّرت: نفس الإنشاء (req-new) والفتح (req-open) والرد.
   - الطلب: صورته إن وجدت وإلا أيقونة قسمه، «الميزانية» بدل السعر، و«⚡ يبيه اليوم» مكان «لقطة»، بدون توثيق.
   - صفحة «كل الطلبات» (OVR_WANTEDLIST) وبطاقات الطلبات المشتركة ما انلمست.
   ========================================================= */
const w2Loc = () => locOf('w2');
const reqCity = r => HOODS[r.hoodName] ? cityOf(r.hoodName) : cityOf(Object.keys(HOODS).reduce((b, h) => (haversine(HOODS[h], reqSpot(r)) < haversine(HOODS[b], reqSpot(r)) ? h : b), S.hood));
const w2View = () => (S.settings.wView === 'grid' ? 'grid' : 'list');
function w2List() {
  const s = wSet(), f = ui.wTab?.data.f || 'all', L = w2Loc();
  const q = norm(ui.wq || '').trim();
  let list = (S.buyerRadars || []).filter(r => !r.done).filter(r => reqPass(r, f)).filter(r => !ui.wToday || reqToday(r));
  if (q) list = list.filter(r => norm(`${r.item} ${r.note || ''} ${reqCatName(r)}`).includes(q));
  if (L.mode === 'near') { const n = list.filter(r => reqDist(r) <= NEAR_KM); if (n.length) list = n; }
  else if (L.city) list = list.filter(r => reqCity(r) === L.city);
  else if (L.region) list = list.filter(r => regionOfCity(reqCity(r)) === L.region);
  return list.sort(W_SORTS[s.wSort][3]);
}
const w2Where = r => w2Loc().mode === 'near' ? `<span class="num">${kmOf(reqDist(r))} كم</span>` : esc(reqCity(r));
function w2RowHTML(r, i = 0) {
  const ph = r.photo ? `<div class="media loaded"><img src="${esc(r.photo)}" class="ok" alt="" loading="lazy"></div>` : `<div class="w2-ico">${reqIco(r)}</div>`;
  const tag = reqToday(r) ? '<span class="h2-hot h2-inl">⚡ يبيه اليوم</span>' : '';
  const mine = reqMine(r) ? `<span class="w2-mine">طلبك · ${r.responses.length} عروض</span>` : '';
  return `<article class="h2-row w2-row" data-action="req-open" data-id="${r.id}" style="--i:${i}">
    <div class="h2-ph">${ph}</div>
    <div class="h2-b">
      <h3>${esc(r.item)}</h3>
      <div class="h2-pr h2-pr2"><div class="h2-price w2-budget">${r.maxPrice ? `<b class="num">${fmt(r.maxPrice)} ${SAR}</b> <small>ميزانية</small>` : '<small>الميزانية حسب العرض</small>'}</div>${tag}</div>
      ${h2OneLine(w2Where(r), r.createdAt, mine || (r.name ? `<div class="h2-seller"><span class="h2-ava">${esc(String(r.name).trim().charAt(0))}</span><span>${esc(r.name)}</span></div>` : ''))}
    </div>
  </article>`;
}
function w2CardHTML(r, i = 0) {
  const ph = r.photo ? `<div class="media loaded"><img src="${esc(r.photo)}" class="ok" alt="" loading="lazy"></div>` : `<div class="w2-gico">${reqIco(r)}</div>`;
  const tag = reqToday(r) ? '<span class="h2-hot h2-inl">⚡ اليوم</span>' : '';
  const mine = reqMine(r) ? `<span class="w2-mine">طلبك · ${r.responses.length} عروض</span>` : '';
  return `<article class="h2-card w2-card" data-action="req-open" data-id="${r.id}" style="--i:${i}">
    ${ph}
    <div class="h2-b">
      <h3>${esc(r.item)}</h3>
      <div class="h2-pr"><div class="h2-price w2-budget">${r.maxPrice ? `<b class="num">${fmt(r.maxPrice)} ${SAR}</b>` : 'حسب العرض'}</div>${tag}</div>
      ${mine}
      <div class="h2-meta h2-gt"><span class="h2-when">${icon('clock', 'xs')} ${timeAgo(r.createdAt)}</span><span class="h2-where">${icon('pin', 'xs')} ${w2Where(r)}</span></div>
      <div class="h2-meta">${r.name ? `<div class="h2-seller"><span class="h2-ava">${esc(String(r.name).trim().charAt(0))}</span><span>${esc(r.name)}</span></div>` : ''}</div>
    </div>
  </article>`;
}
function w2BodyHTML() {
  const f = ui.wTab?.data.f || 'all', all = (S.buyerRadars || []).filter(r => !r.done), list = w2List(), v = w2View(), L = w2Loc();
  const [lbl, on] = L.mode === 'region' && (L.city || L.region) ? [L.city || L.region, true] : ['المنطقة', false];
  const allIco = L.mode === 'region' && !L.region && !L.city;
  const chips = [['all', 'الكل'], ['item', 'أغراض'], ['service', 'خدمات'], ...CATS.map(c => [c.id, c.name]), ...SVC_CATS.map(x => [x[0], x[1]])];
  return `
    <div class="chips w-cats h2-cats">${chips.map(([id, n]) => (all.some(r => reqPass(r, id)) || id === f) ? `<button class="chip ${f === id ? 'on' : ''}" data-action="wanted-cat" data-v="${id}">${esc(n)}</button>` : '').join('')}</div>
    <div class="h2-locrow">
      <button class="h2-pill ${on ? 'on' : ''}" data-action="h2-region">${icon(allIco ? 'globe' : 'pin', 'xs')} <b>${esc(lbl)}</b> ${icon('chev', 'xs')}</button>
      <button class="h2-pill ${L.mode === 'near' ? 'on' : ''}" data-action="h2-near" data-t="w2">${icon('target', 'xs')} <b>القريب</b></button>
      <div class="h2-views" role="group" aria-label="طريقة العرض">
        <button class="${v === 'list' ? 'on' : ''}" data-action="w2-view" data-v="list" aria-label="قائمة">${icon('list', 'sm')}</button>
        <button class="${v === 'grid' ? 'on' : ''}" data-action="w2-view" data-v="grid" aria-label="شبكة">${icon('grid', 'sm')}</button>
        <button data-action="wmap" aria-label="خريطة الطلبات">${icon('map', 'sm')}</button>
      </div>
    </div>
    <div class="w-count">${list.length < all.length ? `يظهر ${list.length} من ${all.length} طلب <button class="link" data-action="w2-reset">اعرض الكل</button>` : `${list.length} طلب`}</div>
    ${!list.length ? `<div class="empty">ما فيه طلبات بهذا الفلتر<br><button class="link" data-action="w2-reset">اعرض كل الطلبات</button></div>`
      : v === 'list' ? `<div class="h2-rows">${list.map(w2RowHTML).join('')}</div>` : `<div class="h2-grid w2-grid">${list.map(w2CardHTML).join('')}</div>`}
    <div style="height:30px"></div>`;
}
function renderWantedV2() {
  const unread = S.notifications.filter(n => !n.read).length;
  baseEl().innerHTML = `
    <header class="appbar h2-top">
      <span class="logo" data-raw>${souqLogo()}</span>
      <span class="mini-title">مطلوب</span>
      <div class="acts">
        <button class="ibtn" data-action="notifs" aria-label="الإشعارات">${icon('bell', 'sm')}${unread ? '<i class="dot"></i>' : ''}</button>
        <button class="ibtn" data-action="open-favs" aria-label="المفضلة">${icon('heart', 'sm')}</button>
      </div>
    </header>
    <div class="h2-search">
      <label class="search w2-q">${icon('search', 'sm')}<input id="w2Q" type="search" placeholder="ابحث في الطلبات" value="${esc(ui.wq || '')}" autocomplete="off" enterkeyhint="search"></label>
      <button class="h2-filter" data-action="w2-filter" aria-label="الترتيب والفلترة">${icon('sliders', 'sm')}</button>
    </div>
    <button class="w2-new h2-primary" data-action="req-new">${icon('plus', 'sm')} <span><b>اطلب شي تبيه</b><small>اكتب وش تدور عليه، والبائعين يجونك بعروضهم</small></span></button>
    <div id="w2Body">${w2BodyHTML()}</div>`;
  const i = $('#w2Q', baseEl());
  i?.addEventListener('input', () => { ui.wq = i.value; const b = $('#w2Body', baseEl()); if (b) b.innerHTML = w2BodyHTML(); });
}
function w2Repaint() {
  if (ui.tab !== 'wanted' || stack.length) return;
  const b = $('#w2Body', baseEl()); if (!b) return renderTab();
  const cx = $('.w-cats', b)?.scrollLeft || 0;
  b.innerHTML = w2BodyHTML();
  const c = $('.w-cats', b); if (c) c.scrollLeft = cx;
}
function w2FilterSheet() {
  const s = wSet();
  openSheet(`<h3>الترتيب والفلترة</h3>
    <div class="f-grp"><h4>الترتيب</h4><div class="wrap-opts">${Object.entries(W_SORTS).map(([k, [n, e]]) => `<button class="chip sm ${s.wSort === k ? 'on' : ''}" data-action="w2-sort" data-v="${k}">${e} ${n}</button>`).join('')}</div></div>
    <div class="f-grp"><h4>الطلبات</h4><div class="wrap-opts"><button class="chip sm ${ui.wToday ? 'on' : ''}" data-action="w2-today">⚡ يبيه اليوم بس</button></div></div>
    <div class="f-grp"><h4>طريقة العرض</h4><div class="wrap-opts">${[['list', 'قائمة'], ['grid', 'شبكة']].map(([k, n]) => `<button class="chip sm ${w2View() === k ? 'on' : ''}" data-action="w2-view" data-v="${k}">${n}</button>`).join('')}</div></div>
    <button class="btn block big h2-primary" data-action="close-sheet">تم</button>`);
}
const w2Sheet = () => { if ($('.sheet [data-action="w2-sort"]')) { const y = $('.sheet .sheet-body')?.scrollTop || 0; w2FilterSheet(); const b = $('.sheet .sheet-body'); if (b) b.scrollTop = y; } };

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const inTab = () => ui.tab === 'wanted' && !stack.length && !wlO();
  Object.assign(ACTIONS, {
    'w2-filter': () => w2FilterSheet(),
    'w2-sort': d => { S.settings.wSort = d.v; save(); haptic(5); w2Repaint(); w2Sheet(); },
    'w2-today': () => { ui.wToday = !ui.wToday; haptic(5); w2Repaint(); w2Sheet(); },
    'w2-view': d => { S.settings.wView = d.v; save(); haptic(5); w2Repaint(); w2Sheet(); },
    'w2-reset': () => { ui.wToday = false; ui.wq = ''; ui.wTab.data.f = 'all'; Object.assign(w2Loc(), { mode: 'region', region: null, city: null }); save(); renderTab(); },
  });
  // تغيير القسم والفلاتر القديمة لما تكون في التبويب: نرسم القائمة الجديدة
  ['wanted-cat', 'w-sort-set', 'w-today', 'w-view', 'w-reset'].forEach(k => {
    const f = ACTIONS[k]; if (!f) return;
    ACTIONS[k] = (d, el) => { const tab = inTab(); if (tab && k === 'wanted-cat') { ui.wTab.data.f = d.v; haptic(5); return w2Repaint(); } const r = f(d, el); if (tab) w2Repaint(); return r; };
  });
  const _rt = renderTab;
  renderTab = function (enter = false) {
    if (ui.tab !== 'wanted') return _rt.apply(this, arguments);
    const scr = baseEl(), top = scr.scrollTop;
    ui.animate = enter; renderWantedV2();
    scr.classList.add('v2');
    scr.classList.toggle('screen-enter', enter);
    if (!enter) scr.scrollTop = top;
    $('.tab-dot').hidden = !S.convos.reduce((a, c) => a + (c.unread || 0), 0);
    ui.animate = false;
  };
  if (ui.tab === 'wanted' && !stack.length) renderTab();
}, 0));
