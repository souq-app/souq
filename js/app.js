/* =========================================================
   Souq — منطق التطبيق، التنقل، الحركات والشاشات
   ========================================================= */

/* ───────── Helpers ───────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');
const catById = id => CATS.find(c => c.id === id);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const avg = arr => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
const uid = () => Math.random().toString(36).slice(2, 9);
const haptic = (ms = 8) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { } };
const raf2 = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
const SAR = '<small>ر.س</small>';

function haversine(a, b) {
  const R = 6371, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const here = () => HOODS[S.hood];
const dist = l => haversine(here(), l);
const kmTxt = l => { const d = dist(l); return d < 10 ? d.toFixed(1) : Math.round(d); };

function timeAgo(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return m <= 1 ? 'الآن' : `منذ ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : h <= 10 ? `منذ ${h} ساعات` : `منذ ${h} ساعة`;
  const d = Math.round(h / 24);
  return d === 1 ? 'منذ يوم' : d === 2 ? 'منذ يومين' : `منذ ${d} أيام`;
}
const clock = ts => new Date(ts).toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' });

const AVA_COLORS = ['#d4f53c', '#7dd3fc', '#fda4af', '#c4b5fd', '#fdba74', '#86efac', '#e5e7eb'];
const avaColor = name => AVA_COLORS[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVA_COLORS.length];
const avaHTML = (name, cls = '', online = false) => `<span class="ava ${cls}" style="background:${avaColor(name)}">${esc([...String(name).replace(/^(أبو|أم|ابو|ام)\s+/, '')][0] || '؟')}${online ? '<i class="on"></i>' : ''}</span>`;

/* ───────── Icons ───────── */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  plusc: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  chevL: '<path d="M15 6l-6 6 6 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  send: '<path d="M21 3 3 10.5l7 3 3 7z"/><path d="m10 13.5 4-4"/>',
  wa: '<path d="M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.2-4.2A8.5 8.5 0 1 1 20.5 12z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  wand: '<path d="m4 20 11-11M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.6 1.4L21 13l-1.4.6L19 15l-.6-1.4L17 13l1.4-.6z"/>',
  car: '<path d="M4 15l1.5-5A2 2 0 0 1 7.4 8.6h9.2a2 2 0 0 1 1.9 1.4L20 15"/><rect x="3" y="15" width="18" height="4" rx="1.5"/><path d="M7 19v1.5M17 19v1.5"/>',
  mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  sofa: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M12 10v2l1.5 1M9 7.5 9.5 3h5l.5 4.5M9 16.5 9.5 21h5l.5-4.5"/>',
  all: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  type: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7S5 17.5 4 15l-1.2-3a1.5 1.5 0 0 1 2.6-1.4L8 13"/>',
  badge: '<path d="M12 3l2.4 1.8 3-.2.8 2.9 2.5 1.6-1.1 2.9 1.1 2.9-2.5 1.6-.8 2.9-3-.2L12 21l-2.4-1.8-3 .2-.8-2.9-2.5-1.6 1.1-2.9-1.1-2.9 2.5-1.6.8-2.9 3 .2z"/><path d="m9 12 2 2 4-4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const CAT_ICON = { phones: 'mobile', cars: 'car', furniture: 'sofa', watches: 'watch' };

/* ───────── State ───────── */
const STORE_KEY = 'souq_state_v2';

function seedState() {
  const now = Date.now(), H = 3600e3;
  const listings = SEED_LISTINGS.map(l => {
    const c = HOODS[l.hood];
    const comments = Array.from({ length: 2 + (l.id % 5) }, (_, i) => {
      const p = COMMENT_POOL[(l.id + i) % COMMENT_POOL.length];
      return { by: p.by, text: p.text, t: now - (l.id * 2 + i * 5 + 1) * H };
    });
    return {
      ...l, lat: c.lat + l.dlat * 2.6, lng: c.lng + l.dlng * 2.6,
      seller: l.mine ? { name: USER.name, phone: USER.phone, rating: USER.rating } : l.seller,
      mine: !!l.mine, status: 'active',
      photos: (LISTING_PHOTOS[l.id] || []).map(p => PHOTO(p)),
      confirmed: l.confirmedToday ? todayStr() : null,
      postedAt: now - l.hoursAgo * H, comments,
    };
  });
  return {
    listings, hood: 'العقيق', favorites: [4, 11, 17],
    recent: ['آيفون 15 برو', 'ساعة رولكس', 'كامري 2020'],
    myRadars: [
      { id: 'r1', item: 'آيفون جديد', cat: 'phones', keywords: ['ايفون'], maxPrice: 4200, hood: 'أي حي', createdAt: now - 30 * H },
      { id: 'r2', item: 'سيارات مستعملة', cat: 'cars', keywords: [], maxPrice: 90000, hood: 'أي حي', createdAt: now - 50 * H },
      { id: 'r3', item: 'أثاث منزلي', cat: 'furniture', keywords: [], maxPrice: 3000, hood: 'أي حي', createdAt: now - 70 * H },
    ],
    buyerRadars: BUYER_RADARS,
    convos: [
      { id: 'c1', listingId: 1, with: 'أبو خالد', unread: 1, messages: [
        { from: 'me', text: 'السلام عليكم، الجوال متوفر؟', t: now - 3 * H },
        { from: 'them', text: 'وعليكم السلام، إي متوفر ومؤكد اليوم 👍', t: now - 2.9 * H },
        { from: 'them', text: 'تقدر تمر تشوفه بالعقيق بعد العصر', t: now - 2.8 * H },
      ] },
      { id: 'c2', listingId: 7, with: 'تركي', unread: 0, messages: [
        { from: 'me', text: 'هلا، السيارة فيها حوادث؟', t: now - 20 * H },
        { from: 'them', text: 'لا والله نظيفة، بس صدمة خفيفة بالباب مصلحة، والفحص الدوري جديد', t: now - 19.5 * H },
        { from: 'me', text: 'تمام، أبي أشوفها بكرة إن شاء الله', t: now - 19 * H },
      ] },
      { id: 'c3', listingId: 11, with: 'أم عبدالله', unread: 2, messages: [
        { from: 'me', text: 'السلام عليكم، الكنب كم مقاس الكبيرة؟', t: now - 50 * H },
        { from: 'them', text: 'وعليكم السلام، الكبيرة 3 متر تقريباً', t: now - 1.2 * H },
        { from: 'them', text: 'وإذا تبيه أنزل لك 100 ريال 🌹', t: now - 1.1 * H },
      ] },
    ],
    notifications: [
      { id: 'n1', icon: '🎯', text: 'رادارك «آيفون جديد» لقى إعلان في العقيق بـ 3,900 ر.س', t: now - 2 * H, read: false, listingId: 1 },
      { id: 'n2', icon: '✅', text: 'أكّد توفر «طاولة طعام رخام» اليوم ليظهر بشارة «متوفر ومؤكد اليوم»', t: now - 5 * H, read: false, listingId: 12 },
      { id: 'n3', icon: '🔥', text: 'سعر لقطة قريب منك: كنب مودرن 7 مقاعد بـ 1,800 ر.س في الياسمين', t: now - 9 * H, read: true, listingId: 11 },
    ],
    nextId: 100,
  };
}

let S;
try { S = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { S = null; }
if (!S || !S.listings) S = seedState();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch { toast('تعذّر الحفظ: مساحة التخزين ممتلئة (قلّل الصور)'); }
}

const ui = { tab: 'home', cat: 'all', profileTab: 'listings', assistant: [], draft: null, scroll: {}, seg: {}, animate: true };

const active = () => S.listings.filter(l => l.status === 'active');
const findL = id => S.listings.find(l => l.id === +id);
const isConfirmed = l => l.status === 'active' && l.confirmed === todayStr();

function priceBadge(l) {
  const r = l.price / l.market;
  if (r <= 0.86) return { cls: 'hot', text: 'سعر لقطة', ico: '🔥' };
  if (r <= 1.05) return { cls: 'fair', text: 'سعر عادل', ico: '✓' };
  return { cls: 'high', text: 'أعلى من السوق', ico: '' };
}
const fairRange = m => [Math.round(m * 0.9 / 50) * 50, Math.round(m * 1.08 / 50) * 50];
const shortPrice = p => p >= 1000 ? (p >= 100000 ? Math.round(p / 1000) : +(p / 1000).toFixed(1)) + 'K' : String(p);

/* ───────── Media (with shimmer + graceful fallback) ───────── */
const LOADED = new Set();
window.imgOk = img => { LOADED.add(img.getAttribute("src")); img.classList.add("ok"); img.parentNode?.classList.add("loaded"); };
const FAILED = new Set();
window.imgFail = img => {
  FAILED.add(img.getAttribute("src"));
  const m = img.parentNode; if (!m) return;
  m.classList.add('loaded');
  img.replaceWith(Object.assign(document.createElement('span'), { className: 'emo', textContent: m.dataset.emo || '🛍️' }));
};
function mediaHTML(l, extra = '', idx = 0) {
  let src = l.photos?.[idx];
  if (FAILED.has(src)) src = l.photos.find(p => !FAILED.has(p));
  const emo = l.emoji || catById(l.cat)?.emoji || '🛍️';
  const done = !src || LOADED.has(src);
  return `<div class="media ${done ? "loaded" : "shimmer"}" data-emo="${emo}">${src
    ? `<img src="${esc(src)}" class="${LOADED.has(src) ? "ok" : ""}" alt="" loading="lazy" decoding="async" onload="imgOk(this)" onerror="imgFail(this)">`
    : `<span class="emo">${emo}</span>`}${extra}</div>`;
}
const favBtn = l => `<button class="fav ${S.favorites.includes(l.id) ? 'on' : ''}" data-action="fav" data-id="${l.id}" aria-label="المفضلة">${icon('heart')}</button>`;
const tagHTML = l => { const b = priceBadge(l); return b.cls === 'high' ? '' : `<span class="tag ${b.cls}">${b.cls === 'fair' ? icon('check') : '🔥'} ${b.text}</span>`; };

function cardHTML(l, i = 0) {
  return `<article class="card" data-action="open" data-id="${l.id}" style="--i:${i}">
    ${mediaHTML(l, `${isConfirmed(l) ? `<span class="check" title="متوفر ومؤكد اليوم">${icon('check')}</span>` : ''}${favBtn(l)}${tagHTML(l)}`)}
    <div class="card-b">
      <h3>${esc(l.title)}</h3>
      <div class="price num">${fmt(l.price)} ${SAR}</div>
      <div class="meta">${icon('pin', 'xs')} ${l.hood} · <span class="km num">${kmTxt(l)} كم</span></div>
    </div></article>`;
}
function rowHTML(l, i = 0) {
  const b = priceBadge(l);
  return `<button class="row" data-action="open" data-id="${l.id}" style="--i:${i}">
    ${mediaHTML(l)}
    <div class="row-b">
      <h3>${esc(l.title)}</h3>
      <div class="price num">${fmt(l.price)} ${SAR}</div>
      <div class="pills"><span class="pill ${b.cls}">${b.ico} ${b.text}</span>${isConfirmed(l) ? '<span class="pill ok">متوفر ومؤكد اليوم ✓</span>' : ''}</div>
      <div class="meta">${icon('pin', 'xs')} <span class="km num">${kmTxt(l)} كم</span> · ${l.hood} · ${timeAgo(l.postedAt)}</div>
    </div></button>`;
}
function miniHTML(l) {
  return `<button class="card mini" data-action="open" data-id="${l.id}">
    ${mediaHTML(l, tagHTML(l))}
    <div class="card-b"><h3>${esc(l.title)}</h3><div class="price num">${fmt(l.price)} ${SAR}</div><div class="meta">${l.hood} · <span class="km num">${kmTxt(l)} كم</span></div></div></button>`;
}

/* ───────── Segmented control with animated ink ───────── */
function segHTML(key, opts, value, action) {
  return `<div class="seg" data-seg="${key}"><span class="ink"></span>${opts.map(([v, t]) => `<button data-action="${action}" data-v="${v}" class="${v === value ? 'on' : ''}">${t}</button>`).join('')}</div>`;
}
function layoutSegs(root = document) {
  $$('.seg[data-seg]', root).forEach(seg => {
    const ink = $('.ink', seg); const on = $('button.on', seg);
    if (!ink || !on) return;
    const key = seg.dataset.seg;
    const target = () => ({ right: seg.clientWidth - (on.offsetLeft + on.offsetWidth), width: on.offsetWidth });
    const prev = ui.seg[key];
    const t = target();
    if (prev && (prev.right !== t.right)) {
      ink.style.transition = 'none';
      ink.style.right = prev.right + 'px'; ink.style.width = prev.width + 'px';
      ink.offsetWidth; // reflow
      ink.style.transition = '';
    }
    ink.style.right = t.right + 'px'; ink.style.width = t.width + 'px';
    ui.seg[key] = t;
  });
}

/* ───────── Toast ───────── */
let toastTimer;
function toast(text, kind = '') {
  const el = $('#toast');
  el.textContent = text;
  el.className = kind;
  raf2(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), kind === 'radar' ? 4200 : 2400);
}

/* ───────── Bottom sheet (drag to dismiss) ───────── */
let sheetCleanup = null;
function openSheet(html, { onMount } = {}) {
  closeSheet(true);
  const root = $('#sheet-root');
  root.innerHTML = `<div class="sheet-bd" data-action="close-sheet"></div><div class="sheet" role="dialog"><div class="sheet-grip"></div><div class="sheet-body">${html}</div></div>`;
  root.classList.add('open');
  raf2(() => root.classList.add('in'));
  const sheet = $('.sheet', root);
  enableSheetDrag(sheet);
  onMount?.(sheet);
  layoutSegs(sheet);
}
function closeSheet(immediate) {
  const root = $('#sheet-root');
  if (sheetCleanup) { const f = sheetCleanup; sheetCleanup = null; f(); }
  if (immediate === true) { root.innerHTML = ''; root.className = ''; return; }
  root.classList.remove('in');
  setTimeout(() => { if (!root.classList.contains('in')) { root.innerHTML = ''; root.className = ''; } }, 420);
}
function enableSheetDrag(sheet) {
  const body = $('.sheet-body', sheet);
  let y0 = null, dy = 0, t0 = 0, fromBody = false;
  const start = (e, isBody) => {
    if (isBody && body.scrollTop > 0) return;
    y0 = e.clientY; dy = 0; t0 = performance.now(); fromBody = isBody;
  };
  const move = e => {
    if (y0 == null) return;
    dy = e.clientY - y0;
    if (fromBody && dy < 6) return;
    if (dy < 0) dy = dy / 6; // rubber band upward
    sheet.classList.add('dragging');
    sheet.style.setProperty('--drag', dy + 'px');
    $('.sheet-bd').style.opacity = clamp(1 - dy / 400, 0.2, 1);
  };
  const end = () => {
    if (y0 == null) return;
    const v = dy / (performance.now() - t0);
    sheet.classList.remove('dragging');
    $('.sheet-bd') && ($('.sheet-bd').style.opacity = '');
    if (dy > 120 || (v > 0.6 && dy > 30)) { closeSheet(); }
    else sheet.style.setProperty('--drag', '0px');
    y0 = null;
  };
  const grip = $('.sheet-grip', sheet);
  grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); start(e, false); });
  grip.addEventListener('pointermove', move);
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  body.addEventListener('touchstart', e => start(e.touches[0], true), { passive: true });
  body.addEventListener('touchmove', e => { if (y0 != null) move(e.touches[0]); }, { passive: true });
  body.addEventListener('touchend', end);
}

/* =========================================================
   Navigation stack — push/pop with parallax + swipe-back
   ========================================================= */
const stack = [];
const OVR = {};
const baseEl = () => $('#screen');
const topEl = () => stack.length ? stack.at(-1).el : baseEl();

function push(type, data = {}) {
  const el = document.createElement('section');
  el.className = 'layer overlay ov-' + type;
  $('#stack').appendChild(el);
  const o = { type, data, el };
  const prev = topEl();
  stack.push(o);
  OVR[type].render(o);
  raf2(() => { el.classList.add('in'); prev.classList.add('behind'); });
  enableSwipeBack(o);
  updateChrome();
  haptic(6);
  return o;
}
function pop() {
  const o = stack.pop();
  if (!o) return;
  const prev = topEl();
  o.el.style.transform = ''; prev.style.transform = ''; prev.style.filter = '';
  o.el.classList.remove('in', 'dragging');
  prev.classList.remove('behind', 'dragging');
  setTimeout(() => { o.destroy?.(); o.el.remove(); }, 520);
  updateChrome();
  refreshVisible();
}
function clearStack() { while (stack.length) { const o = stack.pop(); o.destroy?.(); o.el.remove(); } baseEl().classList.remove('behind'); updateChrome(); }
function refreshVisible() {
  renderTab(false);
  stack.forEach(o => OVR[o.type].refresh?.(o));
}
function updateChrome() {
  $('.tabbar').classList.toggle('hide', stack.length > 0 || ui.barHidden);
}

function enableSwipeBack(o) {
  const el = o.el;
  let x0 = null, y0 = 0, dx = 0, t0 = 0, locked = false, prev = null;
  el.addEventListener('pointerdown', e => {
    const r = $('#app').getBoundingClientRect();
    if (e.clientX < r.right - 26 || e.button > 0) return; // من الحافة اليمنى فقط
    x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = performance.now(); locked = false;
    prev = stack.length > 1 ? stack.at(-2).el : baseEl();
  });
  el.addEventListener('pointermove', e => {
    if (x0 == null) return;
    const mx = x0 - e.clientX, my = Math.abs(e.clientY - y0);
    if (!locked) { if (mx > 8 && mx > my) { locked = true; el.setPointerCapture(e.pointerId); } else if (my > 10) { x0 = null; return; } else return; }
    const w = el.clientWidth;
    dx = clamp(mx, 0, w);
    const p = dx / w;
    el.classList.add('dragging'); prev.classList.add('dragging');
    el.style.transform = `translateX(${-dx}px)`;
    prev.style.transform = `translateX(${26 * (1 - p)}%)`;
    prev.style.filter = `brightness(${0.45 + 0.55 * p})`;
  });
  const end = () => {
    if (x0 == null) return;
    x0 = null;
    if (!locked) return;
    const v = dx / (performance.now() - t0);
    el.classList.remove('dragging'); prev.classList.remove('dragging');
    if (dx > el.clientWidth * 0.32 || v > 0.55) {
      el.style.transform = 'translateX(-100%)';
      prev.style.transform = ''; prev.style.filter = '';
      if (stack.at(-1) === o) { stack.pop(); prev.classList.remove('behind'); setTimeout(() => { o.destroy?.(); el.remove(); }, 520); updateChrome(); refreshVisible(); }
    } else {
      el.style.transform = ''; prev.style.transform = ''; prev.style.filter = '';
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/* ───────── Tabs ───────── */
const TABS = ['home', 'assistant', 'add', 'messages', 'profile'];
function setTab(tab) {
  if (ui.tab === tab && !stack.length) { baseEl().scrollTo({ top: 0, behavior: 'smooth' }); return; }
  ui.scroll[ui.tab] = baseEl().scrollTop;
  ui.tab = tab;
  clearStack();
  closeSheet(true);
  ui.barHidden = false;
  updateChrome();
  const idx = TABS.indexOf(tab);
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $('.tab-ink').style.transform = `translateX(${-idx * 100}%)`;
  renderTab(true);
  baseEl().scrollTop = ui.scroll[tab] || 0;
  onBaseScroll();
  haptic(5);
}
function renderTab(enter = false) {
  const scr = baseEl();
  const top = scr.scrollTop;
  ui.animate = enter;
  ({ home: renderHome, assistant: renderAssistant, add: renderAdd, messages: renderMessages, profile: renderProfile })[ui.tab]();
  scr.classList.toggle('screen-enter', enter);
  if (!enter && ui.tab !== 'assistant') scr.scrollTop = top;
  layoutSegs(scr);
  const unread = S.convos.reduce((a, c) => a + (c.unread || 0), 0);
  $('.tab-dot').hidden = !unread;
  ui.animate = false;
}

/* large-title collapse + hide tabbar on scroll down */
let lastY = 0;
function onBaseScroll() {
  const scr = baseEl(), y = scr.scrollTop;
  scr.classList.toggle('scrolled', y > 40);
  if (!stack.length && ui.tab !== 'assistant') {
    const d = y - lastY;
    if (y > 120 && d > 6 && !ui.barHidden) { ui.barHidden = true; updateChrome(); }
    else if ((d < -6 || y < 60) && ui.barHidden) { ui.barHidden = false; updateChrome(); }
  }
  lastY = y;
}

/* pull-to-refresh (touch) */
function enablePullToRefresh() {
  const scr = baseEl();
  let y0 = null, dy = 0;
  scr.addEventListener('touchstart', e => { if (ui.tab === 'home' && scr.scrollTop <= 0 && !stack.length) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
  scr.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    const p = $('#ptr'); if (!p) return;
    const d = Math.min(dy * 0.5, 90);
    p.style.transition = 'none';
    p.style.opacity = clamp(d / 60, 0, 1);
    p.style.transform = `translateY(${d - 40}px) rotate(${d * 4}deg)`;
  }, { passive: true });
  scr.addEventListener('touchend', () => {
    if (y0 == null) return;
    y0 = null;
    const p = $('#ptr'); if (!p) return;
    p.style.transition = 'transform .4s var(--ease), opacity .3s';
    if (dy * 0.5 > 60) {
      p.style.transform = 'translateY(30px)'; p.classList.add('spin'); haptic(12);
      setTimeout(() => { p.classList.remove('spin'); p.style.transform = ''; p.style.opacity = 0; renderTab(true); toast('تم تحديث الإعلانات ✨'); }, 900);
    } else { p.style.transform = ''; p.style.opacity = 0; }
  });
}

/* =========================================================
   1) الرئيسية
   ========================================================= */
function appbarHTML(title) {
  const unread = S.notifications.filter(n => !n.read).length;
  return `<header class="appbar">
    <div class="acts"><button class="ibtn" data-action="notifs" aria-label="الإشعارات">${icon('bell', 'sm')}${unread ? '<i class="dot"></i>' : ''}</button></div>
    <span class="mini-title">${title}</span>
    <span class="logo">Souq</span>
  </header>`;
}

function renderHome() {
  const list = active().filter(l => ui.cat === 'all' || l.cat === ui.cat).sort((a, b) => b.postedAt - a.postedAt);
  const near5 = active().filter(l => dist(l) <= 5).length;
  baseEl().innerHTML = `
    <div class="ptr" id="ptr">${icon('refresh', 'sm')}</div>
    ${appbarHTML('الرئيسية')}
    <div class="big-title">
      <h1>الرئيسية</h1>
      <button class="loc-btn" data-action="pick-hood">${icon("pin", "xs")} <span><b>حي ${S.hood}</b>، الرياض</span> ${icon("chev", "xs")}</button>
    </div>
    <div class="search fake" data-action="open-search" role="button" tabindex="0">
      ${icon('search', 'sm')}<span class="sph">ابحث أو اسأل المساعد</span>
      <button class="mic" data-action="voice" data-mode="search" aria-label="بحث بالصوت">${icon('mic', 'sm')}</button>
    </div>
    <div class="chips">
      <button class="chip ${ui.cat === 'all' ? 'on' : ''}" data-action="cat" data-cat="all">${icon('all')} الكل</button>
      ${CATS.map(c => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${icon(CAT_ICON[c.id])} ${c.name}</button>`).join('')}
    </div>
    <button class="near" data-action="nearby">
      <span class="near-ico">${icon('map', 'sm')}</span>
      <span><b>الخريطة الحية</b><span>${near5} إعلان خلال 5 كم من حي ${S.hood}</span></span>
      <span class="go">${icon('chevL', 'sm')}</span>
    </button>
    <div class="sec"><h2>${ui.cat === 'all' ? 'أحدث الإعلانات' : catById(ui.cat).name}</h2><span class="c">${list.length} إعلان</span></div>
    <div class="grid ${ui.animate ? 'stagger' : ''}" id="homeGrid">${list.map((l, i) => cardHTML(l, i)).join('') || '<div class="empty">ما فيه إعلانات هنا حالياً</div>'}</div>`;
}

/* =========================================================
   2) المساعد الذكي + الرادار
   ========================================================= */
const AS_SUGGEST = ['أبي جوال سامسونج بحدود 2000', 'كنب نظيف تحت 2500 في العقيق', 'كامري ميزانيتي 90 ألف', 'ساعة أبل واتش بـ 2500'];
const countWord = n => n === 1 ? 'خيار واحد' : n === 2 ? 'خيارين' : n <= 10 ? `${n} خيارات` : `${n} خيار`;

function renderAssistant() {
  if (!ui.assistant.length) ui.assistant.push({ from: 'bot', type: 'text', text: 'هلا والله! 👋 قل لي وش تدور عليه وكم ميزانيتك، وأطلع لك أفضل الإعلانات مع مقارنة الأسعار بالسوق.\nوإذا ما لقيت طلبك، فعّل «رادار الطلب» 🎯 وأبلغك أول ما ينزل.', t: Date.now() });
  baseEl().innerHTML = `
    ${appbarHTML('المساعد الذكي')}
    <div class="big-title"><h1>المساعد الذكي</h1><p>ابحث عن أي منتج أو أعلن عنه بالصوت أو النص</p></div>
    <div class="chat" id="asChat"></div>
    <div class="composer-wrap">
      <div class="chips">${AS_SUGGEST.map(s => `<button class="chip sm" data-action="as-chip" data-text="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <form class="composer" data-form="assistant">
        <button type="button" class="cam" data-action="radar-open" aria-label="رادار جديد">${icon('target', 'sm')}</button>
        <input id="asInput" name="q" placeholder="اسأل عن أي منتج..." autocomplete="off" enterkeyhint="send">
        <button type="button" class="mic" data-action="voice" data-mode="assistant" aria-label="تكلّم">${icon('mic', 'sm')}</button>
      </form>
    </div>`;
  renderAssistantMsgs(false);
  setTimeout(() => baseEl().scrollTo({ top: baseEl().scrollHeight }), 0);
}

function sparkSVG(values) {
  const w = 120, h = 52, min = Math.min(...values), max = Math.max(...values);
  const pts = values.map((v, i) => [i / (values.length - 1) * w, h - 6 - ((v - min) / ((max - min) || 1)) * (h - 14)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d4f53c" stop-opacity=".35"/><stop offset="1" stop-color="#d4f53c" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${w} ${h} L0 ${h} Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#d4f53c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${pts.at(-1)[0] - 2}" cy="${pts.at(-1)[1]}" r="3" fill="#d4f53c"/></svg>`;
}

function renderAssistantMsgs(scroll = true) {
  const box = $('#asChat');
  if (!box) return;
  box.innerHTML = ui.assistant.map(m => {
    if (m.type === 'typing') return `<div class="bub bot"><span class="typing"><i></i><i></i><i></i></span></div>`;
    if (m.from === 'me') return `<div class="bub me"><span class="mi">${icon('mic', 'xs')}</span><span>${esc(m.text)}</span></div>`;
    if (m.type === 'results') return resultsMsgHTML(m);
    return `<div class="bub bot"><span class="si">${icon('spark', 'sm')}</span><span class="pre">${esc(m.text)}</span></div>`;
  }).join('');
  if (scroll) { const go = () => baseEl().scrollTo({ top: baseEl().scrollHeight, behavior: "smooth" }); requestAnimationFrame(go); setTimeout(go, 450); }
}

function resultsMsgHTML(m) {
  const items = m.ids.map(findL).filter(Boolean);
  const { lo, hi, avgP, budget, series } = m.stats;
  const pos = v => clamp(((v - lo) / ((hi - lo) || 1)) * 100, 3, 97).toFixed(1);
  const catName = m.radar.cat ? catById(m.radar.cat).name : '';
  return `<div class="bub bot"><span class="si">${icon('spark', 'sm')}</span><span class="pre">${esc(m.text)}</span></div>
  <div class="bub wide">
    ${items.length ? `<div class="hs" style="margin:0 -18px">${items.map(miniHTML).join('')}</div>` : ''}
    <div class="insight">
      <div class="insight-top">
        <div><h4>نظرة على الأسعار</h4><p>متوسط سعر ${esc(m.radar.item)} المطابقة لطلبك في الرياض حوالي <b class="num">${fmt(avgP)} ر.س</b></p></div>
        ${sparkSVG(series)}
      </div>
      <div class="range-bar"><i class="avg" style="right:${pos(avgP)}%" data-l="المتوسط"></i>${budget ? `<i class="bud" style="right:${pos(clamp(budget, lo, hi))}%" data-l="ميزانيتك"></i>` : ''}</div>
      <div class="legend"><span class="num">أقل ${fmt(lo)}</span><span class="num">أعلى ${fmt(hi)}</span></div>
      ${m.tip ? `<p class="tip">${esc(m.tip)}</p>` : ''}
    </div>
    <div class="as-actions">
      <button class="chip sm" data-action="nearby" data-q="${esc(m.q)}">${icon('map')} اعرض على الخريطة</button>
      <button class="chip sm" data-action="as-edit" data-text="${esc(m.q)}">${icon('sliders')} عدّل البحث</button>
      ${catName ? `<button class="chip sm" data-action="results" data-q="${esc(catName)}">${icon(CAT_ICON[m.radar.cat])} أظهر ${catName} فقط</button>` : ''}
      <button class="chip sm outline-lime" data-action="radar-open" data-item="${esc(m.radar.item)}" data-cat="${m.radar.cat || ''}" data-max="${m.radar.maxPrice}" data-hood="${esc(m.radar.hood)}">${icon('target')} تفعيل رادار الطلب</button>
    </div>
  </div>`;
}

function itemLabel(kws, cat) {
  let t = kws.join(' ');
  TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); });
  return t.trim() || catById(cat)?.name || 'سلعة';
}

function assistantAnswer(text) {
  const cat = detectCat(text);
  const budget = extractPrice(text)?.value || null;
  const hood = detectHood(text);
  const kws = keywords(text, budget);
  if (!cat && !kws.length) return { from: 'bot', type: 'text', text: 'ما فهمت عليك زين 😅\nوش السلعة اللي تدور عليها؟ مثلاً: «أبي آيفون 14 بحدود 2500» أو «كنب تحت 2000 في الياسمين».' };
  let pool = active().filter(l => !cat || l.cat === cat);
  let exact = true;
  if (kws.length) {
    const rel = pool.filter(l => kwScore(l.title, kws) >= 0.5);
    if (rel.length) pool = rel; else if (cat) exact = false; else pool = [];
  }
  if (!pool.length) return { from: 'bot', type: 'text', text: `للأسف ما لقيت إعلانات عن «${itemLabel(kws, cat)}» حالياً 😕\nاضغط زر الرادار 🎯 وفعّل طلبك، وأول ما ينزل إعلان أبلغك.` };
  const prices = pool.map(l => l.price);
  const avgP = Math.round(avg(prices) / 10) * 10;
  let lo = Math.min(...prices), hi = Math.max(...prices);
  if (budget) { lo = Math.min(lo, budget); hi = Math.max(hi, budget); }
  if (lo === hi) { lo *= 0.8; hi *= 1.2; }
  const series = Array.from({ length: 9 }, (_, i) => avgP * (1.08 - i * 0.012 + Math.sin(i * 1.7 + prices.length) * 0.025));
  const score = l => (l.price / l.market) + dist(l) / 40 + (hood && l.hood !== hood ? 0.3 : 0) - (isConfirmed(l) ? 0.05 : 0);
  let within = budget ? pool.filter(l => l.price <= budget * 1.03) : pool.slice();
  within.sort((a, b) => score(a) - score(b));
  const label = itemLabel(kws, cat);
  let txt, tip = '';
  if (within.length) {
    txt = `${exact ? 'حصلت لك' : 'ما لقيت نفس الطلب بالضبط، بس حصلت لك'} ${countWord(within.length)} من ${label}${budget ? ` بحدود ${fmt(budget)} ر.س` : ''}${hood ? ` قريبة من ${hood}` : ' في الرياض'} 👇`;
  } else {
    txt = `ما فيه شي حالياً بميزانيتك ${fmt(budget)} ر.س 😕 أرخص خيار موجود بـ ${fmt(Math.min(...prices))} ر.س. فعّل رادار الطلب وأبلغك أول ما ينزل إعلان بسعرك 🎯`;
    within = pool.slice().sort((a, b) => a.price - b.price).slice(0, 3);
  }
  if (budget) {
    if (budget < avgP * 0.85) tip = '💡 ميزانيتك أقل من متوسط السوق — ركّز على الإعلانات «على السوم».';
    else if (budget >= avgP * 1.1) tip = '👌 ميزانيتك فوق المتوسط، تقدر تختار براحتك وتفاوض على الأفضل.';
    else tip = '✅ ميزانيتك قريبة من المتوسط — إعلانات «سعر لقطة 🔥» هي فرصتك.';
  }
  return { from: 'bot', type: 'results', text: txt, q: text, ids: within.slice(0, 6).map(l => l.id), tip,
    stats: { lo, hi, avgP, budget, series }, radar: { item: label, cat, maxPrice: budget || avgP, hood: hood || 'أي حي' } };
}

function assistantSend(text) {
  text = text.trim();
  if (!text) return;
  ui.assistant.push({ from: 'me', text, t: Date.now() });
  ui.assistant.push({ type: 'typing' });
  renderAssistantMsgs();
  haptic(6);
  setTimeout(() => {
    ui.assistant = ui.assistant.filter(m => m.type !== 'typing');
    ui.assistant.push(assistantAnswer(text));
    if (ui.tab === 'assistant') renderAssistantMsgs();
  }, 800);
}

/* ───── الرادار ───── */
function radarMatch(r, l) {
  if (r.cat && r.cat !== l.cat) return false;
  if (l.price > r.maxPrice) return false;
  if (r.hood && r.hood !== 'أي حي' && r.hood !== l.hood) return false;
  if (r.keywords?.length) return kwScore(l.title, r.keywords) >= 0.5;
  return true;
}
function openRadarSheet(pref = {}) {
  openSheet(`<h3>🎯 تفعيل رادار الطلب</h3>
    <p class="sub">احفظ طلبك، وأول ما يُنشر إعلان يطابقه نبلغك فوراً — ونبلغ البائع إن فيه مشتري جاهز.</p>
    <form data-form="radar">
      <div class="field"><label>وش تدور عليه؟</label><input class="input" name="item" required value="${esc(pref.item || '')}" placeholder="مثلاً: آيفون 14 برو"></div>
      <div class="field"><label>القسم</label><select class="input" name="cat"><option value="">أي قسم</option>${CATS.map(c => `<option value="${c.id}" ${pref.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>أقصى سعر</label><div class="money"><input class="input" name="max" type="number" inputmode="numeric" min="1" required value="${pref.max || ''}" placeholder="3000"><span>ر.س</span></div></div>
      <div class="field"><label>الحي</label><select class="input" name="hood">${['أي حي', ...Object.keys(HOODS)].map(h => `<option ${pref.hood === h ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
      <button class="btn lime block">تفعيل الرادار</button>
    </form>`);
}
function saveRadar(fd) {
  const item = fd.get('item').trim(), maxPrice = +fd.get('max');
  if (!item || !maxPrice) return toast('عبّ السلعة وأقصى سعر');
  const cat = fd.get('cat') || detectCat(item) || '';
  const r = { id: 'r' + uid(), item, cat, keywords: keywords(item), maxPrice, hood: fd.get('hood'), createdAt: Date.now() };
  S.myRadars.unshift(r);
  const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
  save(); closeSheet(); haptic(14);
  toast(`🎯 تم تفعيل الرادار${n ? ` — ${n} إعلان يطابق طلبك الحين` : ''}`, 'radar');
  if (ui.tab === 'assistant' && !stack.length) {
    ui.assistant.push({ from: 'bot', type: 'text', text: `تم ✅ الرادار شغّال على «${item}» بحد أقصى ${fmt(maxPrice)} ر.س${r.hood !== 'أي حي' ? ` في ${r.hood}` : ''}. تلقاه في «حسابي ← الرادار».` });
    renderAssistantMsgs();
  } else refreshVisible();
}

/* =========================================================
   3) أعلن بالصوت
   ========================================================= */
const PUBLISH_EXAMPLES = [
  'أبي أبيع ايفون 14 برو 256 نظيف بـ 2900 في النرجس على السوم',
  'كامري موديل 2020 ممشى 88 الف بدون حوادث بـ 62 الف في الياسمين',
  'كنب 7 مقاعد شبه جديد بـ 2000 في العقيق سعر نهائي',
];
const newDraft = () => ({ title: '', cat: null, price: '', hood: S.hood, condition: null, priceType: 'fixed', minOffer: '', desc: '', photos: [], auto: false, raw: '' });

function renderAdd() {
  if (!ui.draft) ui.draft = newDraft();
  const d = ui.draft;
  const row = (f, ic, label, val, cls = '') => `<button class="frow" data-action="edit-field" data-f="${f}" id="fr-${f}">
      <span class="fi">${icon(ic, 'sm')}</span><span class="fb"><span>${label}</span><b class="${val ? cls : 'empty'}">${val || 'اضغط للتعبئة'}</b></span><span class="chev">${icon('chevL', 'sm')}</span></button>`;
  baseEl().innerHTML = `
    ${appbarHTML('أعلن بالصوت')}
    <div class="big-title"><h1>أعلن بالصوت</h1><p>تحدث عن ما تريد بيعه، وسيقوم المساعد الذكي بإعداد الإعلان لك</p></div>
    <div class="voice-hero">
      <button class="orb" data-action="voice" data-mode="publish" aria-label="اضغط للتحدث"><span class="core">${icon('mic')}</span></button>
      <span class="talk-pill">اضغط للتحدث · نشر في 10 ثوانٍ ⚡</span>
    </div>
    <form class="composer quick-in" data-form="quick">
      <input name="t" id="quickText" value="${esc(d.raw)}" placeholder="أو اكتب جملة: كنب 7 مقاعد بـ 2000 في العقيق" autocomplete="off">
      <button class="send ${d.raw ? 'ready' : ''}" aria-label="استخراج">${icon('wand', 'sm')}</button>
    </form>
    ${d.auto ? '' : `<div class="examples">${PUBLISH_EXAMPLES.slice(0, 2).map(e => `<button class="example" data-action="example" data-text="${esc(e)}">💬 ${esc(e)}</button>`).join('')}</div>`}
    <div class="panel" id="draftPanel">
      <div class="panel-h"><h3>${icon('spark', 'sm')} مسودة الإعلان</h3>${d.auto ? `<span class="ai-tag">${icon('check', 'xs')} تم الإنشاء بالمساعد</span>` : ''}</div>
      <div class="photos">
        <label class="ph-add" aria-label="إضافة صور">${icon('plus')}<input type="file" id="photoInput" accept="image/*" multiple hidden></label>
        ${d.photos.map((p, i) => `<div class="ph"><img src="${p}" alt=""><button data-action="photo-rm" data-i="${i}" aria-label="حذف">×</button></div>`).join('')}
      </div>
      ${row('title', 'type', 'عنوان الإعلان', esc(d.title))}
      ${row('desc', 'text', 'الوصف', esc(d.desc))}
      ${row('cat', 'tag', 'الفئة', d.cat ? catById(d.cat).name : '')}
      ${row('price', 'money', 'السعر المقترح', d.price ? `${fmt(d.price)} ر.س` : '', 'price-v num')}
      <div id="fairBox"></div>
      ${row('ptype', 'hand', 'طريقة التسعير', d.priceType === 'negotiable' ? `على السوم${d.minOffer ? ` · أقل سوم ${fmt(d.minOffer)} ر.س` : ''}` : 'سعر نهائي')}
      ${row('hood', 'pin', 'الحي', `حي ${d.hood}، الرياض`)}
      ${row('cond', 'badge', 'حالة السلعة', d.condition || '')}
    </div>
    <div style="padding:0 18px"><button class="btn lime block" data-action="publish" style="height:54px;font-size:16px">نشر الإعلان</button></div>`;
  $('#photoInput').addEventListener('change', e => addPhotos(e.target.files));
  const qt = $('#quickText');
  qt.addEventListener('input', () => { d.raw = qt.value; $('.quick-in .send').classList.toggle('ready', !!qt.value.trim()); });
  updateFairBox();
}

function fairHTML(market, price) {
  if (!market) return '';
  const [a, b] = fairRange(market);
  const lo = market * 0.6, hi = market * 1.35;
  const pos = v => clamp(((v - lo) / (hi - lo)) * 100, 2, 98).toFixed(1);
  let msg = '', cls = '';
  if (price) {
    cls = priceBadge({ price: +price, market }).cls;
    msg = cls === 'hot' ? '🔥 سعرك لقطة! بيظهر بشارة «سعر لقطة» ويتباع بسرعة' : cls === 'fair' ? '✓ سعرك ضمن النطاق العادل — بشارة «سعر عادل»' : `⚠️ أعلى من السوق بـ ${Math.round((price / market - 1) * 100)}% — ننصح بـ ${fmt(b)} أو أقل`;
  }
  return `<div class="fair">
    <div class="fair-top"><span>📊 نطاق السعر العادل المقترح</span><b class="num">${fmt(a)} – ${fmt(b)}</b></div>
    <div class="fair-bar"><span class="zone" style="right:${pos(a)}%;left:${100 - pos(b)}%"></span>${price ? `<i style="right:${pos(+price)}%"></i>` : ''}</div>
    <div class="legend"><span>أرخص</span><span class="num">متوسط السوق ${fmt(market)}</span><span>أغلى</span></div>
    ${msg ? `<p class="fair-msg ${cls}">${msg}</p>` : ''}</div>`;
}
function updateFairBox(box = $('#fairBox')) {
  if (!box) return;
  const d = ui.draft;
  const market = d.cat ? estimateMarket(d.title, d.cat, d.condition) : null;
  box.innerHTML = fairHTML(market, d.price);
}

/* محرر الحقول (bottom sheet) */
function openFieldEditor(f) {
  const d = ui.draft;
  const opts = (items, cur, act) => items.map(([v, t, sub]) => `<button class="opt ${cur === v ? 'on' : ''}" data-action="${act}" data-v="${esc(v)}"><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span>${cur === v ? `<span class="chk">${icon('check')}</span>` : ''}</button>`).join('');
  const titles = { title: 'عنوان الإعلان', desc: 'الوصف', cat: 'الفئة', price: 'السعر', ptype: 'طريقة التسعير', hood: 'الحي', cond: 'حالة السلعة' };
  let body = '';
  if (f === 'title') body = `<form data-form="field" data-f="title"><input class="input" name="v" value="${esc(d.title)}" placeholder="عنوان احترافي واضح" autofocus><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  if (f === 'desc') body = `<form data-form="field" data-f="desc"><textarea class="input" name="v" rows="4" placeholder="تفاصيل تهم المشتري…">${esc(d.desc)}</textarea><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  if (f === 'price') body = `<form data-form="field" data-f="price"><div class="money"><input class="input" name="v" type="number" inputmode="numeric" value="${d.price}" placeholder="0" id="fPrice"><span>ر.س</span></div><div id="fFair" style="margin-top:10px"></div><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  if (f === 'cat') body = opts(CATS.map(c => [c.id, `${c.emoji} ${c.name}`]), d.cat, 'set-field');
  if (f === 'hood') body = opts(Object.keys(HOODS).map(h => [h, `حي ${h}`, 'الرياض']), d.hood, 'set-field');
  if (f === 'cond') body = opts(CONDITIONS.map(c => [c, c]), d.condition, 'set-field');
  if (f === 'ptype') body = `<form data-form="field" data-f="ptype">
      ${segHTML('ptype', [['fixed', '🔒 سعر نهائي'], ['negotiable', '🤝 على السوم']], d.priceType, 'ptype')}
      <div id="minBox" style="margin-top:12px;${d.priceType === 'negotiable' ? '' : 'display:none'}">
        <label class="hint" style="display:block;margin:0 0 6px">أقل سوم مقبول</label>
        <div class="money"><input class="input" name="min" type="number" inputmode="numeric" value="${d.minOffer || (d.price ? Math.round(d.price * 0.92 / 50) * 50 : '')}"><span>ر.س</span></div>
        <p class="hint">🔐 لا يظهر للمشترين — أي سوم أقل منه يُرفض تلقائياً بلطف.</p></div>
      <input type="hidden" name="v" value="${d.priceType}">
      <button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  openSheet(`<h3>${titles[f]}</h3><p class="sub">${d.auto ? '✨ تم الاقتراح بواسطة المساعد — عدّل براحتك' : 'عدّل القيمة ثم احفظ'}</p>${body}`, {
    onMount(sh) {
      sh.dataset.field = f;
      const inp = $('input[name=v], textarea[name=v]', sh);
      if (inp && inp.type !== 'hidden') setTimeout(() => inp.focus({ preventScroll: true }), 380);
      const fp = $('#fPrice', sh);
      if (fp) {
        const up = () => { $('#fFair', sh).innerHTML = d.cat ? fairHTML(estimateMarket(d.title, d.cat, d.condition), +fp.value || '') : '<p class="hint">حدّد الفئة لنقترح نطاق السعر العادل</p>'; };
        fp.addEventListener('input', up); up();
      }
    },
  });
}
function applyField(f, v, extra = {}) {
  const d = ui.draft;
  if (f === 'price') d.price = v === '' ? '' : +v;
  else if (f === 'cond') d.condition = v;
  else if (f === 'ptype') { d.priceType = v; if (v === 'negotiable') d.minOffer = +extra.min || Math.round((d.price || 0) * 0.92 / 50) * 50; }
  else d[f] = v;
  closeSheet();
  renderAdd();
  const r = $('#fr-' + f); r?.classList.add('flash');
}

async function addPhotos(files) {
  const d = ui.draft;
  for (const f of [...files].slice(0, 6 - d.photos.length)) { try { d.photos.push(await shrinkImage(f, 720)); } catch { } }
  renderAdd();
}
function shrinkImage(file, max) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = rej; img.src = url;
  });
}

function runExtraction(text) {
  text = (text || '').trim();
  if (!text) return toast('اكتب أو قل جملة قصيرة عن سلعتك');
  const send = $('.quick-in .send');
  if (send) send.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  setTimeout(() => {
    const p = parseListing(text);
    const d = ui.draft;
    Object.assign(d, {
      raw: text, auto: true, title: p.title || d.title, cat: p.cat || d.cat, price: p.price ?? d.price,
      hood: p.hood || d.hood, condition: p.condition || d.condition || 'مستعمل - ممتاز',
      priceType: p.priceType || d.priceType, minOffer: p.minOffer ?? d.minOffer,
    });
    if (!d.desc) d.desc = `${d.title.replace(/ — .*/, '')}، ${d.condition}. متوفر في حي ${d.hood} بالرياض.`;
    renderAdd();
    $$('.frow').forEach((r, i) => setTimeout(() => r.classList.add('flash'), i * 70));
    $('#draftPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    haptic(14);
    const missing = [!p.cat && 'الفئة', !p.price && 'السعر'].filter(Boolean);
    toast(missing.length ? `✨ تم الاستخراج — كمّل: ${missing.join(' و ')}` : '✨ تم تعبئة المسودة تلقائياً');
  }, 700);
}

function publish() {
  const d = ui.draft;
  if (!d.title?.trim()) return openFieldEditor('title');
  if (!d.cat) return openFieldEditor('cat');
  if (!d.price || d.price <= 0) return openFieldEditor('price');
  if (!d.condition) d.condition = 'مستعمل - ممتاز';
  let minOffer = null;
  if (d.priceType === 'negotiable') {
    minOffer = d.minOffer ? +d.minOffer : Math.round(d.price * 0.9);
    if (minOffer > d.price) return toast('أقل سوم لازم يكون أقل من السعر');
  }
  const c = HOODS[d.hood];
  const market = estimateMarket(d.title, d.cat, d.condition) || d.price;
  const emoji = d.cat === 'furniture' ? (/سرير|نوم/.test(d.title) ? '🛏️' : /طاول|كرسي|مكتب/.test(d.title) ? '🪑' : '🛋️') : catById(d.cat).emoji;
  const l = {
    id: S.nextId++, cat: d.cat, title: d.title.trim(), price: +d.price, market, priceType: d.priceType, minOffer, hood: d.hood,
    lat: c.lat + (Math.random() - 0.5) * 0.02, lng: c.lng + (Math.random() - 0.5) * 0.02,
    condition: d.condition, emoji, seller: { name: USER.name, phone: USER.phone, rating: USER.rating },
    mine: true, status: 'active', photos: d.photos.slice(), confirmed: todayStr(), postedAt: Date.now(), views: 0,
    desc: d.desc?.trim() || d.title, comments: [],
  };
  S.listings.unshift(l);
  const matches = S.buyerRadars.filter(r => radarMatch(r, l));
  if (matches.length) S.notifications.unshift({ id: 'n' + uid(), icon: '🎯', text: `يوجد ${matches.length > 1 ? matches.length + ' مشترين جاهزين' : 'مشترٍ جاهز'} لإعلانك «${l.title}»`, t: Date.now(), read: false, listingId: l.id });
  save();
  ui.draft = null;
  haptic(20);
  setTab('home');
  setTimeout(() => {
    push('details', { id: l.id });
    if (matches.length) { toast('🎯 يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!', 'radar'); setTimeout(() => showRadarHit(l, matches), 650); }
    else toast('تم نشر إعلانك بنجاح 🚀');
  }, 120);
}
function showRadarHit(l, matches) {
  openSheet(`<div class="radar-hit">
    <div class="radar-anim">🎯</div>
    <h3>يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!</h3>
    <p class="sub" style="margin:6px 0 0">إعلانك «${esc(l.title)}» طابق ${matches.length > 1 ? `${matches.length} طلبات رادار` : 'طلب رادار'}</p>
    <ul>${matches.map(r => `<li>🛒 ${esc(r.buyer)} يبحث عن «${esc(r.item)}» بحد أقصى <b class="num">${fmt(r.maxPrice)} ر.س</b>${r.hood !== 'أي حي' ? ` في ${r.hood}` : ''}</li>`).join('')}</ul>
    <div class="btn-col">
      <button class="btn lime block" data-action="radar-contact" data-id="${l.id}" data-buyer="${esc(matches[0].buyer)}">${icon('chat', 'sm')} راسل المشتري الآن</button>
      <button class="btn block" data-action="close-sheet">عرض إعلاني</button>
    </div></div>`);
}

/* ───── الصوت (Web Speech API + محاكاة احتياطية) ───── */
function openVoice(mode) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let vmode = mode;
  const examples = () => vmode === 'publish' ? PUBLISH_EXAMPLES : vmode === 'assistant' ? AS_SUGGEST.slice(0, 3) : ['آيفون 15 برو قريب مني', 'كنب رمادي في الياسمين', 'ساعة رولكس'];
  const title = () => vmode === 'publish' ? 'أعلن بالصوت' : vmode === 'assistant' ? 'كلّم المساعد' : 'ابحث بالصوت';
  let transcript = '', rec = null, done = false;
  const finish = text => {
    if (done) return; done = true;
    closeSheet();
    if (!text.trim()) return;
    if (vmode === 'publish') { if (ui.tab !== 'add') { ui.draft = ui.draft || newDraft(); setTab('add'); } ui.draft.raw = text; renderAdd(); runExtraction(text); }
    else if (vmode === 'assistant') { if (ui.tab !== 'assistant') setTab('assistant'); assistantSend(text); }
    else { addRecent(text); push('results', { f: filtersFromQuery(text) }); }
  };
  openSheet(`<div class="voice">
      <h3 id="vTitle">${title()}</h3>
      ${mode === 'search' ? `<div class="vmode">${segHTML('vmode', [['search', '🔎 بحث'], ['publish', '📢 نشر إعلان']], 'search', 'vmode')}</div>` : ''}
      <button class="orb idle" id="vMic"><span class="core">${icon('mic')}</span></button>
      <div class="wave idle" id="vWave">${Array.from({ length: 16 }, (_, i) => `<i style="animation-delay:${(i % 8) * 0.09}s"></i>`).join('')}</div>
      <div class="transcript ph" id="vText">تكلّم الحين… أنا أسمعك</div>
      <p class="vstatus" id="vStatus"></p>
      <button class="btn lime block" id="vDone">تم</button>
      <p class="hint" style="margin-top:14px;text-align:start">أو جرّب مثال:</p>
      <div class="examples" id="vEx"></div>
    </div>`, {
    onMount(sheet) {
      const vText = $('#vText', sheet), vStatus = $('#vStatus', sheet), vWave = $('#vWave', sheet), vMic = $('#vMic', sheet);
      const setIdle = idle => { vWave.classList.toggle('idle', idle); vMic.classList.toggle('idle', idle); vMic.classList.toggle('live', !idle); };
      const renderEx = () => { $('#vEx', sheet).innerHTML = examples().map(e => `<button class="example" data-ex="${esc(e)}">💬 ${esc(e)}</button>`).join(''); };
      renderEx();
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-action="vmode"]');
        if (!b) return;
        e.stopPropagation();
        vmode = b.dataset.v;
        $$('[data-action="vmode"]', sheet).forEach(x => x.classList.toggle('on', x === b));
        layoutSegs(sheet);
        $('#vTitle', sheet).textContent = title();
        renderEx();
      }, true);
      const simulate = text => {
        try { rec?.abort(); } catch { }
        setIdle(false); vText.classList.remove('ph');
        const words = text.split(' '); let i = 0;
        const iv = setInterval(() => {
          vText.textContent = words.slice(0, ++i).join(' ');
          if (i >= words.length) { clearInterval(iv); setIdle(true); setTimeout(() => finish(text), 420); }
        }, 130);
      };
      $('#vEx', sheet).addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) simulate(b.dataset.ex); });
      $('#vDone', sheet).addEventListener('click', () => { try { rec?.stop(); } catch { } finish(transcript); });
      const start = () => {
        if (!SR) { setIdle(true); vText.textContent = 'التعرّف الصوتي غير مدعوم في هذا المتصفح'; vStatus.textContent = 'اضغط أي مثال تحت لمحاكاة التسجيل 👇 (الصوت الحقيقي يعمل في Chrome و Edge)'; return; }
        rec = new SR();
        rec.lang = 'ar-SA'; rec.interimResults = true; rec.continuous = false;
        rec.onresult = e => { transcript = [...e.results].map(r => r[0].transcript).join(' '); vText.classList.remove('ph'); vText.textContent = transcript; };
        rec.onerror = e => {
          setIdle(true);
          vStatus.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'الميكروفون غير مسموح — فعّل الإذن أو اختر مثالاً 👇'
            : e.error === 'no-speech' ? 'ما سمعت شي — اضغط المايك وجرّب مرة ثانية' : 'تعذّر التعرّف الصوتي — اختر مثالاً 👇';
        };
        rec.onend = () => { setIdle(true); if (transcript && !done) setTimeout(() => finish(transcript), 450); };
        try { rec.start(); setIdle(false); vStatus.textContent = '🎙️ يستمع… (عربي - السعودية)'; haptic(10); } catch { setIdle(true); }
      };
      vMic.addEventListener('click', () => { if (!done) { transcript = ''; start(); } });
      start();
      sheetCleanup = () => { done = true; try { rec?.abort(); } catch { } };
    },
  });
}

/* =========================================================
   4) الرسائل
   ========================================================= */
function renderMessages() {
  const list = S.convos.slice().sort((a, b) => (b.messages.at(-1)?.t || 0) - (a.messages.at(-1)?.t || 0));
  baseEl().innerHTML = `
    ${appbarHTML('الرسائل')}
    <div class="big-title" style="margin-bottom:8px"><h1>الرسائل</h1><p>محادثاتك مع البائعين والمشترين</p></div>
    <div class="${ui.animate ? 'stagger' : ''}">
    ${list.length ? list.map((c, i) => {
      const l = findL(c.listingId), last = c.messages.at(-1);
      return `<button class="convo" data-action="open-chat" data-id="${c.id}" style="--i:${i}">
        ${avaHTML(c.with, '', i === 0)}
        <div class="convo-b">
          <div class="convo-top"><b>${esc(c.with)}</b><span>${last ? timeAgo(last.t) : ''}</span></div>
          <div class="convo-item">${l ? esc(l.title) : ''}</div>
          <div class="convo-last">${last ? (last.from === 'me' ? 'أنت: ' : '') + esc(last.text) : 'ابدأ المحادثة'}</div>
        </div>${c.unread ? `<span class="unread">${c.unread}</span>` : ''}</button>`;
    }).join('') : '<div class="empty"><div class="e">💬</div>ما عندك محادثات للحين.<br>افتح أي إعلان واضغط «محادثة».</div>'}
    </div>`;
}
function startChat(listingId, withName) {
  const l = findL(listingId);
  const name = withName || l?.seller?.name || 'البائع';
  let c = S.convos.find(c => c.listingId === +listingId && c.with === name);
  if (!c) { c = { id: 'c' + uid(), listingId: +listingId, with: name, unread: 0, messages: [] }; S.convos.unshift(c); save(); }
  push('chat', { id: c.id });
  return c;
}
function sellerReply(c, text) {
  const l = findL(c.listingId), t = norm(text);
  if (l?.mine) {
    if (/سوم|اسوم|بكم|اخر/.test(t)) return 'تمام، أفكر فيها وأرد عليك 👍';
    return ['ممتاز، متى أقدر أشوفها؟', 'تمام، أرسل لي الموقع لو سمحت', 'أبشر، إن شاء الله نتفق 🤝'][Math.floor(Math.random() * 3)];
  }
  if (/سوم|اسوم/.test(t)) {
    const m = t.match(/(\d[\d,]*)/); const v = m ? +m[1].replace(/,/g, '') : 0;
    if (l?.priceType !== 'negotiable') return 'السعر نهائي يا غالي، والسلعة تستاهل 🙏';
    return v && v >= l.minOffer ? `أبشر، موافق على ${fmt(v)} 🤝 متى تبي تمر؟` : 'السوم قليل شوي 😅 قرّب للسعر ونتفق إن شاء الله';
  }
  if (/اخر|كم تبي|ينقص|تنزل|خصم/.test(t)) return l?.priceType === 'negotiable' ? `آخر شي ${fmt(Math.round(l.price * 0.97 / 50) * 50)} ولا تكسر خاطري 😄` : 'السعر نهائي يا غالي والسلعة نظيفة 👌';
  if (/متوفر|موجود|باقي|للحين/.test(t)) return l && isConfirmed(l) ? 'إي متوفر ومؤكد اليوم ✓' : 'إي متوفر للحين 👍';
  if (/وين|موقع|لوكيشن|مكان/.test(t)) return `في حي ${l?.hood || ''} بالرياض، أرسل لك اللوكيشن على الواتساب 📍`;
  if (/صور|صوره/.test(t)) return 'أبشر، أرسل لك صور زيادة الحين 📸';
  if (/السلام/.test(t)) return 'وعليكم السلام ورحمة الله، حياك الله 🌹';
  return ['تمام، حياك الله 🌹', 'أبشر بسعدك', 'وصلت، أكلمك بعد شوي', 'إن شاء الله، تامر أمر'][Math.floor(Math.random() * 4)];
}

OVR.chat = {
  render(o) {
    const c = S.convos.find(x => x.id === o.data.id);
    const l = findL(c.listingId);
    c.unread = 0; save();
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        ${avaHTML(c.with, 'sm', true)}
        <h2 style="font-size:16px">${esc(c.with)}<br><span style="font-size:11.5px;color:var(--lime);font-weight:500">متصل الآن</span></h2>
        ${l && !l.mine ? `<a class="ibtn" href="tel:${l.seller.phone}" aria-label="اتصال">${icon('phone', 'sm')}</a>` : ''}
      </div>
      ${l ? `<button class="thread-item" data-action="open" data-id="${l.id}">${mediaHTML(l)}<div style="min-width:0;flex:1"><b>${esc(l.title)}</b><span class="num">${fmt(l.price)} ر.س · ${l.priceType === 'negotiable' ? 'على السوم' : 'سعر نهائي'}</span></div>${icon('chevL', 'sm')}</button>` : ''}
      <div class="scroll" id="th-${c.id}"><div class="thread"></div></div>
      <div class="thread-foot">
        <div class="chips">${(l?.mine ? ['متوفر ✓', 'تقدر تمر اليوم', 'السعر نهائي'] : ['متوفر؟', 'آخر سعر؟', 'وين الموقع؟', 'أبي صور زيادة']).map(q => `<button class="chip sm" data-action="quick-msg" data-text="${q}">${q}</button>`).join('')}</div>
        <form class="composer" data-form="chat" data-id="${c.id}">
          <input name="msg" placeholder="اكتب رسالة…" autocomplete="off" enterkeyhint="send">
          <button class="send" aria-label="إرسال">${icon('send', 'sm flip')}</button>
        </form>
      </div>`;
    const inp = $('input[name=msg]', o.el), snd = $('.send', o.el);
    inp.addEventListener('input', () => snd.classList.toggle('ready', !!inp.value.trim()));
    inp.addEventListener('focus', () => setTimeout(() => this.scrollEnd(o), 250));
    this.renderMsgs(o, false);
  },
  scrollEnd(o, smooth = true) { const sc = $('.scroll', o.el); sc?.scrollTo({ top: sc.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); },
  renderMsgs(o, smooth = true) {
    const c = S.convos.find(x => x.id === o.data.id);
    const box = $('.thread', o.el);
    if (!box) return;
    box.innerHTML = (c.messages.length ? '<span class="day">اليوم</span>' : '<div class="empty"><div class="e">👋</div>ابدأ المحادثة — البائع يرد عادة خلال دقائق</div>') +
      c.messages.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'them'}">${esc(m.text)}<span class="t">${clock(m.t)}${m.from === 'me' ? ' ✓✓' : ''}</span></div>`).join('') +
      (o.typing ? '<div class="msg them"><span class="typing"><i></i><i></i><i></i></span></div>' : '');
    requestAnimationFrame(() => this.scrollEnd(o, smooth));
  },
  send(o, text) {
    text = text.trim(); if (!text) return;
    const c = S.convos.find(x => x.id === o.data.id);
    c.messages.push({ from: 'me', text, t: Date.now() }); save();
    haptic(6);
    this.renderMsgs(o);
    setTimeout(() => { o.typing = true; this.renderMsgs(o); }, 500);
    setTimeout(() => {
      o.typing = false;
      c.messages.push({ from: 'them', text: sellerReply(c, text), t: Date.now() }); save();
      if (stack.includes(o)) this.renderMsgs(o); else { c.unread = (c.unread || 0) + 1; save(); renderTab(); }
    }, 1700);
  },
};

/* =========================================================
   5) حسابي
   ========================================================= */
function renderProfile() {
  const mine = S.listings.filter(l => l.mine);
  const act = mine.filter(l => l.status === 'active'), sold = mine.filter(l => l.status === 'sold');
  const favs = S.favorites.map(findL).filter(l => l && l.status === 'active');
  const t = ui.profileTab;
  let body = '';
  if (t === 'listings') {
    body = act.length ? act.map(mineHTML).join('') : '<div class="empty"><div class="e">📦</div>ما عندك إعلانات نشطة.<br><button class="link" data-action="tab" data-tab="add">أضف إعلانك الأول</button></div>';
    if (sold.length) body += `<div class="sec" style="margin-top:8px"><h2 style="font-size:15px">المؤرشفة (تم البيع)</h2><span class="c">${sold.length}</span></div>` + sold.map(mineHTML).join('');
  } else if (t === 'radar') {
    body = `<div style="padding:0 18px 12px"><button class="btn block outline" data-action="radar-open">${icon('plus', 'sm')} رادار طلب جديد</button></div>` +
      (S.myRadars.length ? S.myRadars.map(r => {
        const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
        return `<div class="radar-item"><span class="radar-ico">${icon('target')}</span>
          <div class="radar-b" data-action="radar-view" data-id="${r.id}"><b>${esc(r.item)}</b><span class="num">حتى ${fmt(r.maxPrice)} ر.س · ${r.hood}</span><span class="match">${n ? `${n} إعلان مطابق الحين ←` : 'يراقب الإعلانات الجديدة…'}</span></div>
          <button class="del" data-action="radar-del" data-id="${r.id}" aria-label="حذف">${icon('trash', 'sm')}</button></div>`;
      }).join('') : '<div class="empty"><div class="e">🎯</div>ما عندك طلبات رادار.</div>');
  } else {
    body = favs.length ? `<div class="grid">${favs.map((l, i) => cardHTML(l, i)).join('')}</div>` : '<div class="empty"><div class="e">🤍</div>ما عندك مفضلة للحين.<br>اضغط القلب على أي إعلان.</div>';
  }
  baseEl().innerHTML = `
    ${appbarHTML('حسابي')}
    <div class="big-title"><h1>حسابي</h1></div>
    <div class="pcard">
      <div class="p-top">${avaHTML(USER.name)}<div><h2>${USER.name}</h2><p>⭐ ${USER.rating} · عضو منذ ${USER.since} · حي ${S.hood}</p></div></div>
      <div class="stats">
        <div class="stat"><b>${act.length}</b><span>إعلانات نشطة</span></div>
        <div class="stat"><b>${sold.length}</b><span>تم البيع</span></div>
        <div class="stat"><b>${S.myRadars.length}</b><span>رادارات</span></div>
      </div>
    </div>
    <div class="ptabs">${segHTML('ptab', [['listings', 'إعلاناتي'], ['radar', 'الرادار'], ['favs', 'المفضلة']], t, 'ptab')}</div>
    <div class="screen-enter" id="pBody">${body}</div>
    <button class="reset" data-action="reset">إعادة ضبط البيانات التجريبية</button>`;
}
function mineHTML(l) {
  const conf = isConfirmed(l);
  return `<div class="mine">
    <div class="mine-top" data-action="open" data-id="${l.id}">${mediaHTML(l)}
      <div class="row-b"><h3 style="font-size:14px">${esc(l.title)}</h3>
        <div class="price num">${fmt(l.price)} ${SAR} <small style="color:var(--muted)">· ${l.priceType === 'negotiable' ? 'على السوم' : 'نهائي'}</small></div>
        <div class="meta">${icon('eye', 'xs')} ${l.views} مشاهدة · ${timeAgo(l.postedAt)} ${l.status === 'sold' ? '<span class="sold-tag">تم البيع</span>' : ''}</div></div>
    </div>
    ${l.status === 'active' ? `<div class="mine-actions">
      <button class="btn ok ${conf ? 'done' : ''}" data-action="confirm" data-id="${l.id}">${conf ? 'مؤكد اليوم ✓' : 'تأكيد التوفر اليوم ✓'}</button>
      <button class="btn" data-action="sold" data-id="${l.id}">تم البيع — أرشفة</button></div>`
      : `<div class="mine-actions" style="grid-template-columns:1fr"><button class="btn" data-action="relist" data-id="${l.id}">↺ إعادة نشر</button></div>`}
  </div>`;
}

/* =========================================================
   تفاصيل الإعلان
   ========================================================= */
OVR.details = {
  render(o) {
    const l = findL(o.data.id);
    if (!l) return;
    if (!o.viewed) { o.viewed = true; if (!l.mine) { l.views++; save(); } }
    const c = catById(l.cat), b = priceBadge(l);
    const similar = active().filter(x => x.cat === l.cat && x.id !== l.id).sort((a, b2) => dist(a) - dist(b2)).slice(0, 6);
    const st = $('.scroll', o.el)?.scrollTop || 0;
    const slideIdx = o.slide || 0;
    const waNum = '966' + l.seller.phone.replace(/^0/, '');
    const waText = encodeURIComponent(`السلام عليكم، بخصوص إعلانك في تطبيق سوق: ${l.title} (${fmt(l.price)} ر.س)`);
    const photos = l.photos?.length ? l.photos : [null];
    const shown = o.allComments ? l.comments : l.comments.slice(0, 2);
    const isFav = S.favorites.includes(l.id);
    const [fa, fb] = fairRange(l.market);
    const contactBtns = l.mine ? (l.status === 'active' ? `<div class="mine-actions">
          <button class="btn ok ${isConfirmed(l) ? 'done' : ''}" data-action="confirm" data-id="${l.id}">${isConfirmed(l) ? 'مؤكد اليوم ✓' : 'تأكيد التوفر اليوم ✓'}</button>
          <button class="btn" data-action="sold" data-id="${l.id}">تم البيع — أرشفة</button></div>`
        : `<button class="btn block" style="margin-top:12px" data-action="relist" data-id="${l.id}">↺ إعادة نشر الإعلان</button>`)
      : `<div class="contact">
          <button class="btn dark" data-action="chat-start" data-id="${l.id}">${icon('chat', 'sm')} محادثة</button>
          <a class="btn wa" href="https://wa.me/${waNum}?text=${waText}" target="_blank" rel="noopener">${icon('wa', 'sm')} واتساب</a>
          <a class="btn dark" href="tel:${l.seller.phone}">${icon('phone', 'sm')} اتصال</a>
        </div>
        ${l.priceType === 'negotiable' ? `<div class="offer"><span>🤝 السعر قابل للسوم</span><button class="btn sm lime" data-action="offer" data-id="${l.id}">قدّم سومك</button></div>` : ''}`;
    o.el.innerHTML = `
      <div class="ohead float" id="dHead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>الإعلان</h2>
        <button class="ibtn" data-action="share" data-id="${l.id}" aria-label="مشاركة">${icon('share', 'sm')}</button>
        <button class="ibtn fav ${isFav ? 'on' : ''}" style="position:static;backdrop-filter:none" data-action="fav" data-id="${l.id}" aria-label="المفضلة">${icon('heart', 'sm')}</button>
      </div>
      <div class="scroll" id="dScroll">
        <div class="gallery" id="dGal">
          <div class="track">${photos.map((p, i) => `<div class="slide">${mediaHTML({ ...l, photos: p ? [p] : [] })}</div>`).join('')}</div>
          ${photos.length > 1 ? `<div class="dots">${photos.map((_, i) => `<i class="${i === slideIdx ? 'on' : ''}"></i>`).join('')}</div><span class="count-badge num">${slideIdx + 1}/${photos.length}</span>` : ''}
        </div>
        <div class="d-body">
          <h1 class="d-title">${esc(l.title)}</h1>
          <div class="d-price num">${fmt(l.price)} <small>ر.س</small></div>
          <div class="d-tags">
            <span class="pill ${b.cls}">${b.ico} ${b.text}</span>
            ${isConfirmed(l) ? '<span class="pill ok">متوفر ومؤكد اليوم ✓</span>' : ''}
            ${l.status === 'sold' ? '<span class="pill">تم البيع</span>' : ''}
            <span class="pill">${l.priceType === 'negotiable' ? '🤝 على السوم' : '🔒 سعر نهائي'}</span>
            <span class="pill">${l.condition}</span>
          </div>
          <div class="d-meta">
            <span>${icon('pin', 'xs')} حي ${l.hood} · <b class="num">${kmTxt(l)} كم</b></span>
            <span>${icon('clock', 'xs')} ${timeAgo(l.postedAt)}</span>
            <span>${icon('eye', 'xs')} ${l.views}</span>
          </div>
          <div class="seller">${avaHTML(l.seller.name, '', true)}
            <div class="seller-b"><b>${esc(l.seller.name)}${l.mine ? ' (أنت)' : ''}</b><span>⭐ ${l.seller.rating} · يرد عادة خلال ساعة</span></div>
            <span class="verified">${icon('badge', 'xs')} بائع موثق</span>
          </div>
          <div id="dContact">${contactBtns}</div>

          <div class="box">
            <div class="box-h"><h4>📊 مؤشر السعر العادل</h4><span class="pill ${b.cls}">${b.text}</span></div>
            ${fairHTML(l.market, l.price).replace('نطاق السعر العادل المقترح', 'النطاق العادل لهذه السلعة')}
          </div>

          <div class="box">
            <div class="box-h"><h4>التفاصيل</h4></div>
            <div class="info">
              <div><span>الفئة</span><b>${c.name}</b></div>
              <div><span>الحالة</span><b>${l.condition}</b></div>
              <div><span>الحي</span><b>${l.hood}، الرياض</b></div>
              <div><span>المسافة</span><b class="num">${kmTxt(l)} كم</b></div>
            </div>
            <p class="desc">${esc(l.desc)}</p>
            <button class="btn block outline" style="margin-top:12px;height:44px" data-action="nearby" data-focus="${l.id}">${icon('map', 'sm')} عرض على الخريطة</button>
          </div>

          <div class="box">
            <div class="box-h"><h4>التعليقات (${l.comments.length})</h4></div>
            <div id="cmts">${shown.map(cm => `<div class="cmt">${avaHTML(cm.by, 'xs')}<div class="cmt-b"><b>${esc(cm.by)}</b><span>${timeAgo(cm.t)}</span><p>${esc(cm.text)}</p></div></div>`).join('') || '<p class="hint">كن أول من يعلّق 👋</p>'}</div>
            ${l.comments.length > 2 && !o.allComments ? `<button class="link" style="margin-top:6px;display:flex;align-items:center;gap:4px" data-action="all-comments">عرض جميع التعليقات ${icon('chevL', 'xs')}</button>` : ''}
            <form class="cmt-form" data-form="comment" data-id="${l.id}"><input name="c" placeholder="اكتب تعليقاً…" autocomplete="off"><button class="send" aria-label="نشر">${icon('send', 'sm flip')}</button></form>
          </div>

          ${similar.length ? `<div class="sec" style="padding:20px 0 10px"><h2>إعلانات مشابهة قريبة</h2></div><div class="hs" style="margin:0 -18px">${similar.map(miniHTML).join('')}</div>` : ''}
          <div style="height:80px"></div>
        </div>
      </div>
      ${l.mine ? '' : `<div class="sticky-cta" id="dCta"><div class="inner">
        <div class="p"><b class="num">${fmt(l.price)} ر.س</b><span>${esc(l.title)}</span></div>
        <a class="btn sm wa" href="https://wa.me/${waNum}?text=${waText}" target="_blank" rel="noopener">${icon('wa', 'sm')}</a>
        <button class="btn sm lime" data-action="chat-start" data-id="${l.id}">${icon('chat', 'sm')} محادثة</button>
      </div></div>`}`;
    this.bind(o, st);
  },
  bind(o, st) {
    const sc = $('#dScroll', o.el), head = $('#dHead', o.el), gal = $('#dGal', o.el), cta = $('#dCta', o.el), contact = $('#dContact', o.el);
    sc.scrollTop = st;
    const onScroll = () => {
      const y = sc.scrollTop;
      head.classList.toggle('solid', y > gal.offsetHeight - 40);
      // parallax للصورة
      gal.style.transform = `translateY(${y * 0.35}px) scale(${1 - Math.min(y, 400) / 2400})`;
      gal.style.opacity = clamp(1 - y / 520, 0.2, 1);
      if (cta) cta.classList.toggle('show', contact.getBoundingClientRect().bottom < 70);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    // مزامنة نقاط معرض الصور
    const track = $('.track', gal);
    track.scrollLeft = -(o.slide || 0) * track.clientWidth;
    let tmr;
    track.addEventListener('scroll', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        if (i === o.slide) return;
        o.slide = i;
        $$('.dots i', gal).forEach((d, k) => d.classList.toggle('on', k === i));
        const cb = $('.count-badge', gal); if (cb) cb.textContent = `${i + 1}/${$$('.slide', gal).length}`;
      }, 60);
    }, { passive: true });
  },
  refresh(o) { this.render(o); },
};

function openOfferSheet(id) {
  const l = findL(id);
  const opts = [0.9, 0.93, 0.96].map(p => Math.round(l.price * p / 50) * 50);
  openSheet(`<h3>🤝 قدّم سومك</h3>
    <p class="sub">السعر المطلوب <span class="num">${fmt(l.price)}</span> ر.س — البائع حدّد أقل سوم يقبله (سري).</p>
    <form data-form="offer" data-id="${l.id}">
      <div class="field"><div class="money"><input class="input" name="v" type="number" inputmode="numeric" required value="${opts[1]}"><span>ر.س</span></div></div>
      <div class="wrap-opts" style="margin-bottom:14px">${opts.map(v => `<button type="button" class="chip sm" data-set="${v}"><span class="num">${fmt(v)}</span></button>`).join('')}</div>
      <button class="btn lime block">إرسال السوم للبائع</button>
    </form>`, {
    onMount(sh) { $$('[data-set]', sh).forEach(b => b.addEventListener('click', () => { $('input[name=v]', sh).value = b.dataset.set; $$('[data-set]', sh).forEach(x => x.classList.toggle('on', x === b)); haptic(5); })); },
  });
}
function submitOffer(id, v) {
  const l = findL(id);
  if (!v) return;
  closeSheet();
  if (v < l.minOffer) return toast('سومك أقل من الحد المقبول عند البائع — جرّب سوم أعلى 🙏');
  toast('✅ سومك ضمن المقبول — أرسلناه للبائع');
  startChat(id);
  setTimeout(() => { const o = stack.at(-1); if (o?.type === 'chat') OVR.chat.send(o, `أسوم بـ ${fmt(v)} ريال`); }, 500);
}

/* =========================================================
   البحث + النتائج
   ========================================================= */
function addRecent(q) { S.recent = [q, ...S.recent.filter(x => x !== q)].slice(0, 6); save(); }

OVR.search = {
  render(o) {
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>البحث</h2>
      </div>
      <form class="search" data-form="search" style="margin-top:4px">
        <span class="cam">${icon('camera', 'sm')}</span>
        <input name="q" id="sInput" placeholder="ابحث عن أي شيء في Souq" autocomplete="off" enterkeyhint="search">
        <button type="button" class="mic" data-action="voice" data-mode="search" aria-label="بحث بالصوت">${icon('mic', 'sm')}</button>
      </form>
      <div class="scroll" id="sBody"></div>`;
    const inp = $('#sInput', o.el);
    inp.addEventListener('input', () => this.body(o, inp.value));
    setTimeout(() => inp.focus({ preventScroll: true }), 420);
    this.body(o, '');
  },
  body(o, q) {
    const box = $('#sBody', o.el);
    if (q.trim()) {
      const f = filtersFromQuery(q);
      const res = applyFilters(f).slice(0, 6);
      box.innerHTML = `<div class="sec"><h2 style="font-size:15px">اقتراحات</h2><span class="c">${applyFilters(f).length} نتيجة</span></div>
        <div class="s-list">${res.map(l => `<button class="s-item" data-action="open" data-id="${l.id}">${icon('search', 'sm')}<span class="sb">${esc(l.title)}<small class="num">${fmt(l.price)} ر.س · ${l.hood}</small></span><span class="chev">${icon('chevL', 'sm')}</span></button>`).join('') || `<div class="empty" style="padding:20px">ما فيه نتائج مطابقة</div>`}
        <button class="s-item" data-action="results" data-q="${esc(q)}"><span class="lime">${icon('search', 'sm')}</span><span class="sb" style="color:var(--lime);font-weight:600">عرض كل النتائج لـ «${esc(q)}»</span></button></div>`;
      return;
    }
    box.innerHTML = `
      ${S.recent.length ? `<div class="sec"><h2 style="font-size:15px">عمليات البحث الأخيرة</h2><button class="more" data-action="clear-recent">مسح الكل</button></div>
      <div class="s-list">${S.recent.map(r => `<button class="s-item" data-action="results" data-q="${esc(r)}">${icon('clock', 'sm')}<span class="sb">${esc(r)}</span><span class="chev">${icon('chevL', 'sm')}</span></button>`).join('')}</div>` : ''}
      <div class="sec"><h2 style="font-size:15px">عمليات البحث المحفوظة</h2><button class="more" data-action="radar-open">+ جديد</button></div>
      <div class="s-list">${S.myRadars.map(r => `<button class="s-item" data-action="radar-view" data-id="${r.id}"><span class="lime">${icon('bell', 'sm')}</span><span class="sb">${esc(r.item)}<small class="num">حتى ${fmt(r.maxPrice)} ر.س · تنبيه فوري</small></span><span class="chev">${icon('chevL', 'sm')}</span></button>`).join('') || '<div class="empty" style="padding:18px">احفظ بحثك ليصلك تنبيه أول ما ينزل إعلان مطابق</div>'}</div>
      <div class="sec"><h2 style="font-size:15px">الأكثر بحثاً الآن</h2></div>
      <div class="chips" style="flex-wrap:wrap;-webkit-mask-image:none;mask-image:none">${TRENDING.map((t, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-action="results" data-q="${esc(t)}">${icon('trend')} ${esc(t)}</button>`).join('')}</div>`;
  },
};

const SORTS = { deal: ['أفضل صفقة', (a, b) => (a.price / a.market) - (b.price / b.market)], near: ['الأقرب', (a, b) => dist(a) - dist(b)], cheap: ['الأرخص', (a, b) => a.price - b.price], new: ['الأحدث', (a, b) => b.postedAt - a.postedAt] };
function filtersFromQuery(q) {
  const p = extractPrice(q)?.value || null;
  return { q, cat: detectCat(q), hood: detectHood(q), maxPrice: p, kws: keywords(q, p), radius: /قريب|جنبي|مني/.test(norm(q)) ? 5 : 0, sort: /قريب|جنبي|مني/.test(norm(q)) ? 'near' : 'deal' };
}
function applyFilters(f) {
  return active().filter(l => {
    if (f.cat && l.cat !== f.cat) return false;
    if (f.hood && l.hood !== f.hood) return false;
    if (f.maxPrice && l.price > f.maxPrice * 1.03) return false;
    if (f.radius && dist(l) > f.radius) return false;
    if (f.kws.length) {
      const hay = norm(l.title + ' ' + l.desc + ' ' + catById(l.cat).name);
      const words = norm(l.title).split(/[\s—-]+/);
      if (f.kws.some(k => /^\d+$/.test(k) && !words.includes(k))) return false;
      if (f.kws.filter(k => hay.includes(k)).length / f.kws.length < 0.5) return false;
    }
    return true;
  }).sort(SORTS[f.sort][1]);
}
const kwLabel = k => { let t = k; TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); }); return t; };

OVR.results = {
  render(o) {
    o.data.view = o.data.view || 'grid';
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>النتائج</h2>
        <button class="ibtn" data-action="open-search" aria-label="بحث">${icon('search', 'sm')}</button>
      </div>
      <div class="chips" id="rChips"></div>
      <div class="res-bar">
        <span class="cnt num" id="rCount"></span>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="save-s" id="rSave" data-action="save-search">${icon('bell', 'xs')} حفظ البحث</button>
          <div class="views">
            <button data-action="r-view" data-v="grid" aria-label="شبكة">${icon('grid', 'xs')}</button>
            <button data-action="r-view" data-v="list" aria-label="قائمة">${icon('list', 'xs')}</button>
            <button data-action="r-view" data-v="map" aria-label="خريطة">${icon('map', 'xs')}</button>
          </div>
        </div>
      </div>
      <div class="scroll"><div id="rList" style="padding-bottom:30px"></div></div>`;
    this.refresh(o, true);
  },
  refresh(o, animate = false) {
    const f = o.data.f;
    const res = applyFilters(f);
    const chips = [];
    if (f.cat) chips.push(['cat', `${icon(CAT_ICON[f.cat])} ${catById(f.cat).name}`]);
    f.kws.forEach((k, i) => chips.push(['kw:' + i, esc(kwLabel(k))]));
    if (f.maxPrice) chips.push(['max', `<span class="num">≤ ${fmt(f.maxPrice)}</span>`]);
    if (f.hood) chips.push(['hood', `حي ${f.hood}`]);
    $('#rChips', o.el).innerHTML =
      chips.map(([k, t]) => `<button class="chip sm on" data-action="r-rm" data-k="${k}">${t}<span class="x">✕</span></button>`).join('') +
      [0, 2, 5, 10].map(r => `<button class="chip sm ${f.radius === r ? 'outline-lime' : ''}" data-action="r-radius" data-v="${r}">${icon('pin')} ${r ? `${r} كم` : 'كل المسافات'}</button>`).join('') +
      `<button class="chip sm" data-action="r-sort">${icon('sliders')} ${SORTS[f.sort][0]}</button>`;
    $('#rCount', o.el).innerHTML = `${res.length} <span>نتيجة</span>`;
    $$('.views button', o.el).forEach(b => b.classList.toggle('on', b.dataset.v === o.data.view));
    $('#rSave', o.el).classList.toggle('on', !!o.data.saved);
    $('#rSave', o.el).innerHTML = `${icon('bell', 'xs')} ${o.data.saved ? 'محفوظ' : 'حفظ البحث'}`;
    const list = $('#rList', o.el);
    list.className = (animate ? 'stagger ' : '') + (o.data.view === 'list' ? 'rows' : 'grid');
    list.innerHTML = res.map((l, i) => o.data.view === 'list' ? rowHTML(l, i) : cardHTML(l, i)).join('')
      || `<div class="empty" style="grid-column:1/-1"><div class="e">🔍</div>ما لقينا نتائج.<br><button class="link" data-action="save-search">احفظ البحث وفعّل التنبيه 🎯</button></div>`;
  },
};

/* =========================================================
   الخريطة الحية
   ========================================================= */
const RMIN = 1, RMAX = 15;
OVR.map = {
  render(o) {
    const d = o.data;
    d.radius = d.radius || 10;
    o.el.innerHTML = `
      <div class="map-screen">
        <div class="map-el" id="map-${d.uid = d.uid || uid()}" dir="ltr"></div>
        <div class="ohead float solid" style="z-index:550"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2 style="opacity:1">الخريطة</h2></div>
        <div class="map-top">
          <div class="row1"><span>نطاق البحث${d.f?.q ? ` · «${esc(d.f.q)}»` : ''}</span><b class="num" id="mVal"></b></div>
          <input class="slider" id="mRange" type="range" min="${RMIN}" max="${RMAX}" step="0.5" value="${d.radius}" aria-label="نطاق البحث بالكيلومتر">
          <div class="ticks">${[2, 5, 10].map(r => `<button data-action="map-snap" data-v="${r}"><span data-r="${r}">${r} كم</span></button>`).join('')}<span id="mCount"></span></div>
        </div>
        <div class="near-sheet" id="mSheet">
          <div class="grip" data-action="map-sheet"></div>
          <div class="sec"><h2>عروض قريبة</h2><button class="more" data-action="map-all">عرض الكل</button></div>
          <div class="hs" id="mCar"></div>
        </div>
        <button class="locate" data-action="map-locate" aria-label="موقعي" style="bottom:calc(250px + var(--safe-b))">${icon('locate', 'sm')}</button>
      </div>`;
    const range = $('#mRange', o.el);
    range.addEventListener('input', () => { d.radius = +range.value; this.update(o, false); });
    range.addEventListener('change', () => { this.fit(o); haptic(6); });
    $('#mCar', o.el).addEventListener('scroll', () => {
      clearTimeout(o.carT);
      o.carT = setTimeout(() => {
        const car = $('#mCar', o.el), mid = car.getBoundingClientRect().left + car.clientWidth / 2;
        let best = null, bd = 1e9;
        $$('.mini', car).forEach(c => { const r = c.getBoundingClientRect(); const dd = Math.abs(r.left + r.width / 2 - mid); if (dd < bd) { bd = dd; best = c; } });
        if (best) this.select(o, +best.dataset.id, false);
      }, 140);
    }, { passive: true });
    this.initMap(o);
    this.update(o, true);
  },
  initMap(o) {
    const el = $('.map-el', o.el), c = here();
    if (!window.L) { o.map = null; return; }
    try {
      const map = L.map(el, { zoomControl: false, attributionControl: true }).setView([c.lat, c.lng], 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      o.me = L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: null }), interactive: false }).addTo(map);
      o.circle = L.circle([c.lat, c.lng], { radius: 1000, color: '#d4f53c', weight: 1.5, fillColor: '#d4f53c', fillOpacity: .1 }).addTo(map);
      o.layer = L.layerGroup().addTo(map);
      o.map = map;
      o.destroy = () => { try { map.remove(); } catch { } o.map = null; };
      setTimeout(() => { if (o.map) { map.invalidateSize(); this.fit(o, false); } }, 520);
    } catch { o.map = null; }
  },
  fit(o, anim = true) { if (o.map) o.map.flyToBounds(o.circle.getBounds(), { paddingTopLeft: [20, 180], paddingBottomRight: [20, 240], duration: anim ? 0.6 : 0.01 }); },
  filtered(o) { return (o.data.f ? applyFilters({ ...o.data.f, radius: 0 }) : active()).filter(l => dist(l) <= o.data.radius).sort((a, b) => dist(a) - dist(b)); },
  update(o, refit) {
    const d = o.data, res = this.filtered(o);
    const range = $('#mRange', o.el);
    range.style.setProperty('--p', ((d.radius - RMIN) / (RMAX - RMIN) * 100) + '%');
    $('#mVal', o.el).textContent = `${d.radius} كم`;
    $('#mCount', o.el).innerHTML = `<span style="color:var(--lime)">${res.length}</span> إعلان`;
    $$('.ticks [data-r]', o.el).forEach(s => s.classList.toggle('on', +s.dataset.r === d.radius));
    const key = res.map(l => l.id).join(',');
    if (key !== o.lastKey) {
      o.lastKey = key;
      $('#mCar', o.el).innerHTML = res.map(miniHTML).join('') || `<div class="empty" style="padding:10px 18px;width:100%">ما فيه إعلانات خلال ${d.radius} كم — وسّع النطاق</div>`;
      if (o.map) {
        o.layer.clearLayers();
        res.forEach((l, i) => {
          const b = priceBadge(l);
          const m = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin ${b.cls}" data-id="${l.id}" style="animation-delay:${i * 25}ms">${shortPrice(l.price)}</div>`, iconSize: null }) });
          m.on('click', () => { this.select(o, l.id, true); haptic(5); });
          m.addTo(o.layer);
        });
      } else this.fake(o, res);
    }
    if (o.map) { o.circle.setRadius(d.radius * 1000); if (refit) this.fit(o, false); }
    else this.fake(o, res);
    if (d.focus) { const id = d.focus; d.focus = null; setTimeout(() => this.select(o, id, true), 700); }
  },
  fake(o, res) {
    const el = $('.map-el', o.el), c = here(), R = o.data.radius;
    const W = el.clientWidth || 360, H = el.clientHeight || 600, rad = Math.min(W, H) * 0.36;
    el.innerHTML = `<div class="fake-map"><div class="fake-ring" style="left:50%;top:42%;width:${rad * 2}px;height:${rad * 2}px"></div>
      <div class="fake-pin me-pin" style="left:50%;top:42%"><span></span></div>
      ${res.map(l => `<div class="fake-pin" style="left:${W / 2 + (l.lng - c.lng) * 101.2 / R * rad}px;top:${H * 0.42 - (l.lat - c.lat) * 111.2 / R * rad}px"><div class="mpin ${priceBadge(l).cls}" data-id="${l.id}" data-action="pin">${shortPrice(l.price)}</div></div>`).join('')}</div>`;
  },
  select(o, id, scroll) {
    $$('.mpin', o.el).forEach(p => p.classList.toggle('sel', +p.dataset.id === +id));
    $$('#mCar .mini', o.el).forEach(c => c.classList.toggle('sel', +c.dataset.id === +id));
    const card = $(`#mCar .mini[data-id="${id}"]`, o.el);
    if (scroll && card) card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    $('#mSheet', o.el).classList.remove('collapsed');
    const l = findL(id);
    if (o.map && l) o.map.panTo([l.lat, l.lng], { animate: true, duration: 0.5 });
  },
  refresh(o) { o.lastKey = null; this.update(o, false); },
};

/* ───────── Sheets: الحي + الإشعارات ───────── */
function openHoodPicker() {
  openSheet(`<h3>📍 غيّر موقعك</h3><p class="sub">المسافات والنتائج القريبة تتحدث حسب الحي المختار</p>
    ${Object.keys(HOODS).map(h => {
      const n = active().filter(l => haversine(HOODS[h], l) <= 5).length;
      return `<button class="opt ${S.hood === h ? 'on' : ''}" data-action="set-hood" data-v="${h}"><span class="e">🏘️</span><span><b>حي ${h}، الرياض</b><span>${n} إعلان خلال 5 كم</span></span>${S.hood === h ? `<span class="chk">${icon('check')}</span>` : ''}</button>`;
    }).join('')}`);
}
function openNotifs() {
  openSheet(`<h3>الإشعارات</h3><p class="sub">تنبيهات الرادار والأسعار والرسائل</p>
    ${S.notifications.map(n => `<button class="notif ${n.read ? '' : 'unread'}" data-action="notif" data-id="${n.listingId || ''}"><span class="e">${n.icon}</span><span><p>${esc(n.text)}</p><span>${timeAgo(n.t)}</span></span></button>`).join('') || '<div class="empty">ما فيه إشعارات</div>'}`);
  S.notifications.forEach(n => { n.read = true; });
  save();
  setTimeout(() => renderTab(), 400);
}

/* =========================================================
   الأحداث
   ========================================================= */
const curOv = type => { const o = stack.at(-1); return o?.type === type ? o : null; };
const ACTIONS = {
  tab: d => setTab(d.tab),
  open: d => { closeSheet(true); push('details', { id: +d.id }); },
  back: () => pop(),
  'close-sheet': () => closeSheet(),
  fav: (d, el) => {
    const id = +d.id, i = S.favorites.indexOf(id);
    if (i >= 0) S.favorites.splice(i, 1); else S.favorites.push(id);
    save(); haptic(10);
    $$(`.fav[data-id="${id}"]`).forEach(b => { b.classList.toggle('on', i < 0); b.classList.remove('pop'); b.offsetWidth; b.classList.add('pop'); });
    toast(i >= 0 ? 'أُزيل من المفضلة' : 'أُضيف للمفضلة 🤍');
    if (ui.tab === 'profile') setTimeout(() => renderTab(), 300);
  },
  cat: d => {
    if (ui.cat === d.cat) return;
    ui.cat = d.cat; haptic(5);
    const grid = $('#homeGrid');
    if (grid) { grid.style.transition = 'opacity .15s'; grid.style.opacity = 0; }
    setTimeout(() => { ui.animate = true; renderHome(); ui.animate = false; const ch = $(`.chip[data-cat="${d.cat}"]`); ch?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }, 140);
  },
  'pick-hood': () => openHoodPicker(),
  'set-hood': d => { S.hood = d.v; save(); closeSheet(); refreshVisible(); toast(`📍 موقعك الحين: حي ${d.v}، الرياض`); },
  notifs: () => openNotifs(),
  notif: d => { closeSheet(true); if (d.id) push('details', { id: +d.id }); },
  voice: d => openVoice(d.mode),
  'open-search': () => push('search'),
  results: d => { addRecent(d.q); push('results', { f: filtersFromQuery(d.q) }); },
  'clear-recent': () => { S.recent = []; save(); const o = curOv('search'); o && OVR.search.body(o, ''); },
  nearby: d => {
    const focus = d.focus ? +d.focus : null;
    const r = focus ? ([2, 5, 10, 15].find(x => x >= dist(findL(focus))) || 15) : 10;
    push('map', { f: d.q ? filtersFromQuery(d.q) : null, focus, radius: r });
  },
  'map-snap': d => { const o = curOv('map'); if (!o) return; o.data.radius = +d.v; $('#mRange', o.el).value = d.v; OVR.map.update(o, false); OVR.map.fit(o); haptic(6); },
  'map-sheet': () => { const o = curOv('map'); $('#mSheet', o.el).classList.toggle('collapsed'); const c = $('#mSheet', o.el).classList.contains('collapsed'); $('.locate', o.el).style.bottom = c ? 'calc(80px + var(--safe-b))' : 'calc(250px + var(--safe-b))'; },
  'map-locate': () => { const o = curOv('map'); OVR.map.fit(o); haptic(6); },
  'map-all': () => { const o = curOv('map'); const f = o.data.f ? { ...o.data.f } : filtersFromQuery(''); f.radius = [2, 5, 10].find(x => x >= o.data.radius) || 0; f.sort = 'near'; push('results', { f, view: 'list' }); },
  pin: d => { const o = curOv('map'); if (o) OVR.map.select(o, +d.id, true); },
  'r-view': d => {
    const o = curOv('results'); if (!o) return;
    if (d.v === 'map') return push('map', { f: o.data.f, radius: o.data.f.radius || 10 });
    o.data.view = d.v; OVR.results.refresh(o, true); haptic(5);
  },
  'r-rm': d => {
    const o = curOv('results'), f = o.data.f;
    if (d.k === 'cat') f.cat = null; else if (d.k === 'max') f.maxPrice = null; else if (d.k === 'hood') f.hood = null;
    else if (d.k.startsWith('kw:')) f.kws.splice(+d.k.slice(3), 1);
    o.data.saved = false; OVR.results.refresh(o, true); haptic(5);
  },
  'r-radius': d => { const o = curOv('results'); o.data.f.radius = +d.v; OVR.results.refresh(o, true); },
  'r-sort': () => { const o = curOv('results'), ks = Object.keys(SORTS); o.data.f.sort = ks[(ks.indexOf(o.data.f.sort) + 1) % ks.length]; OVR.results.refresh(o, true); },
  'save-search': () => {
    const o = curOv('results'); if (!o || o.data.saved) return;
    const f = o.data.f, res = applyFilters(f);
    const item = itemLabel(f.kws, f.cat) || f.q || 'بحث محفوظ';
    S.myRadars.unshift({ id: 'r' + uid(), item, cat: f.cat || '', keywords: f.kws.slice(), maxPrice: f.maxPrice || Math.max(...res.map(l => l.price), 1000), hood: f.hood || 'أي حي', createdAt: Date.now() });
    save(); o.data.saved = true; OVR.results.refresh(o); haptic(14);
    toast('🔔 تم حفظ البحث — بنبلغك أول ما ينزل إعلان مطابق', 'radar');
  },
  'chat-start': d => startChat(+d.id),
  'open-chat': d => push('chat', { id: d.id }),
  'quick-msg': d => { const o = curOv('chat'); if (o) OVR.chat.send(o, d.text); },
  offer: d => openOfferSheet(+d.id),
  'all-comments': () => { const o = curOv('details'); o.allComments = true; OVR.details.render(o); },
  share: d => {
    const l = findL(d.id), text = `${l.title} — ${fmt(l.price)} ر.س على تطبيق سوق`;
    if (navigator.share) navigator.share({ title: 'Souq', text }).catch(() => { });
    else navigator.clipboard?.writeText(text).then(() => toast('تم نسخ تفاصيل الإعلان 📋'), () => toast(text));
  },
  confirm: d => { const l = findL(d.id); l.confirmed = todayStr(); save(); haptic(12); refreshVisible(); toast('✓ تم تأكيد التوفر اليوم'); },
  sold: d => { const l = findL(d.id); l.status = 'sold'; save(); haptic(16); refreshVisible(); toast('🎉 مبروك البيع! تمت أرشفة الإعلان'); },
  relist: d => { const l = findL(d.id); l.status = 'active'; l.postedAt = Date.now(); l.confirmed = todayStr(); save(); refreshVisible(); toast('↺ تمت إعادة نشر الإعلان'); },
  ptab: d => {
    if (ui.profileTab === d.v) return;
    ui.profileTab = d.v; haptic(5);
    const y = baseEl().scrollTop; renderProfile(); layoutSegs(baseEl()); baseEl().scrollTop = y;
  },
  ptype: (d, el) => {
    const sh = el.closest('.sheet');
    $$('[data-action="ptype"]', sh).forEach(b => b.classList.toggle('on', b === el));
    layoutSegs(sh);
    $('input[name=v]', sh).value = d.v;
    $('#minBox', sh).style.display = d.v === 'negotiable' ? '' : 'none';
  },
  'radar-open': d => openRadarSheet({ item: d.item, cat: d.cat, max: d.max, hood: d.hood }),
  'radar-del': d => { S.myRadars = S.myRadars.filter(r => r.id !== d.id); save(); renderProfile(); layoutSegs(baseEl()); toast('تم حذف الرادار'); },
  'radar-view': d => {
    const r = S.myRadars.find(x => x.id === d.id);
    push('results', { f: { q: r.item, cat: r.cat || null, hood: r.hood !== 'أي حي' ? r.hood : null, maxPrice: r.maxPrice, kws: (r.keywords || []).slice(), radius: 0, sort: 'deal' }, saved: true });
  },
  'radar-contact': d => {
    closeSheet(true);
    const c = startChat(+d.id, d.buyer);
    if (!c.messages.length) {
      c.messages.push({ from: 'them', text: `هلا والله، شفت إعلانك «${findL(d.id).title}» وأنا أدور عليه بالضبط! متوفر؟ 🙌`, t: Date.now() });
      save(); const o = curOv('chat'); o && OVR.chat.renderMsgs(o);
    }
  },
  'as-chip': d => assistantSend(d.text),
  'as-edit': d => { const i = $('#asInput'); if (i) { i.value = d.text; i.focus(); } },
  example: d => { ui.draft.raw = d.text; const t = $('#quickText'); if (t) t.value = d.text; runExtraction(d.text); },
  'edit-field': d => openFieldEditor(d.f),
  'set-field': (d, el) => applyField(el.closest('.sheet').dataset.field, d.v),
  'photo-rm': d => { ui.draft.photos.splice(+d.i, 1); renderAdd(); },
  publish: () => publish(),
  reset: () => {
    if (!confirm('إعادة ضبط كل البيانات التجريبية؟')) return;
    localStorage.removeItem(STORE_KEY); S = seedState(); ui.assistant = []; ui.draft = null; save(); ui.tab = ''; setTab('home'); toast('تمت إعادة الضبط');
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]');
  if (!t || t.tagName === 'A') return;
  const fn = ACTIONS[t.dataset.action];
  if (fn) { e.preventDefault(); e.stopPropagation(); fn(t.dataset, t, e); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#sheet-root').classList.contains('open')) closeSheet(); else if (stack.length) pop(); }
  if (e.key === 'Enter' && e.target.matches?.('[role=button][data-action]')) e.target.click();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  switch (f.dataset.form) {
    case 'search': { const q = fd.get('q').trim(); if (q) { addRecent(q); push('results', { f: filtersFromQuery(q) }); } break; }
    case 'assistant': { const inp = f.querySelector('input'); assistantSend(inp.value); inp.value = ''; break; }
    case 'quick': runExtraction(fd.get('t')); break;
    case 'chat': { const o = curOv('chat'); const inp = f.querySelector('input'); OVR.chat.send(o, inp.value); inp.value = ''; f.querySelector('.send').classList.remove('ready'); break; }
    case 'radar': saveRadar(fd); break;
    case 'offer': submitOffer(+f.dataset.id, +fd.get('v')); break;
    case 'field': applyField(f.dataset.f, fd.get('v'), { min: fd.get('min') }); break;
    case 'comment': {
      const txt = fd.get('c').trim(); if (!txt) break;
      const l = findL(f.dataset.id); l.comments.unshift({ by: USER.name, text: txt, t: Date.now() }); save(); haptic(8);
      const o = curOv('details'); if (o) { OVR.details.render(o); }
      toast('تم نشر تعليقك 💬');
      break;
    }
  }
});

/* ───────── Boot ───────── */
$$('.tabbar .ti').forEach(s => { s.innerHTML = icon(s.dataset.icon); });
baseEl().addEventListener('scroll', onBaseScroll, { passive: true });
enablePullToRefresh();
window.addEventListener('resize', () => layoutSegs());
renderTab(true);
