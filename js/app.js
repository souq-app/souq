/* =========================================================
   سوق — منطق التطبيق والشاشات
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

const AVA_COLORS = ['#12a150', '#3b6cf6', '#e0803a', '#a64bd8', '#d94b6a', '#1f9aa8', '#5b6472'];
const avaColor = name => AVA_COLORS[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVA_COLORS.length];
const avaHTML = (name, cls = '') => `<span class="ava ${cls}" style="background:${avaColor(name)}">${esc([...String(name).replace(/^(أبو|أم|ابو|ام)\s+/, '')][0] || '؟')}</span>`;

/* ───────── Icons ───────── */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  send: '<path d="M21 3 3 10.5l7 3 3 7z"/><path d="m10 13.5 4-4"/>',
  wa: '<path d="M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.2-4.2A8.5 8.5 0 1 1 20.5 12z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  wand: '<path d="m4 20 11-11M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.6 1.4L21 13l-1.4.6L19 15l-.6-1.4L17 13l1.4-.6z"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ───────── State ───────── */
const STORE_KEY = 'souq_state_v1';

function seedState() {
  const now = Date.now();
  const listings = SEED_LISTINGS.map(l => {
    const c = HOODS[l.hood];
    return {
      ...l, lat: c.lat + l.dlat * 2.6, lng: c.lng + l.dlng * 2.6,
      seller: l.mine ? { name: USER.name, phone: USER.phone, rating: USER.rating } : l.seller,
      mine: !!l.mine, status: 'active', photos: [],
      confirmed: l.confirmedToday ? todayStr() : null,
      postedAt: now - l.hoursAgo * 3600e3,
    };
  });
  const H = 3600e3;
  return {
    listings,
    hood: 'العقيق',
    favorites: [4, 11, 17],
    myRadars: [
      { id: 'r1', item: 'آيفون 15 برو', cat: 'phones', keywords: ['ايفون', '15', 'برو'], maxPrice: 4200, hood: 'أي حي', createdAt: now - 30 * H },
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
      { id: 'n1', icon: '🎯', text: 'رادارك «آيفون 15 برو» لقى إعلان جديد في العقيق بـ 3,900 ريال', t: now - 2 * H, read: false, listingId: 1 },
      { id: 'n2', icon: '✅', text: 'ذكّر المشترين: أكّد توفر «طاولة طعام رخام» اليوم ليظهر بشارة «متوفر ومؤكد اليوم»', t: now - 5 * H, read: false, listingId: 12 },
      { id: 'n3', icon: '🔥', text: 'سعر لقطة قريب منك: كنب مودرن 7 مقاعد بـ 1,800 ريال في الياسمين', t: now - 9 * H, read: true, listingId: 11 },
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

const ui = {
  tab: 'home',
  cat: 'all',
  profileTab: 'listings',
  assistant: [],
  draft: null,
  radius: 5,
};

const active = () => S.listings.filter(l => l.status === 'active');
const findL = id => S.listings.find(l => l.id === +id);
const isConfirmed = l => l.status === 'active' && l.confirmed === todayStr();

function priceBadge(l) {
  const r = l.price / l.market;
  if (r <= 0.86) return { cls: 'hot', text: 'سعر لقطة 🔥' };
  if (r <= 1.05) return { cls: 'fair', text: 'سعر عادل ✓' };
  return { cls: 'high', text: 'أعلى من السوق' };
}
const fairRange = market => [Math.round(market * 0.9 / 50) * 50, Math.round(market * 1.08 / 50) * 50];
const shortPrice = p => p >= 1000 ? (p >= 100000 ? Math.round(p / 1000) : +(p / 1000).toFixed(1)) + 'K' : String(p);

/* ───────── Shared HTML ───────── */
function thumbHTML(l) {
  const c = catById(l.cat);
  return `<div class="thumb" style="background:${c?.grad || '#eee'}">${l.photos?.length ? `<img src="${l.photos[0]}" alt="">` : `<span class="thumb-emoji">${l.emoji || c?.emoji}</span>`}`;
}
function favBtn(l) {
  const on = S.favorites.includes(l.id);
  return `<button class="fav ${on ? 'on' : ''}" data-action="fav" data-id="${l.id}" aria-label="أضف للمفضلة">${icon('heart')}</button>`;
}
function cardHTML(l) {
  const b = priceBadge(l);
  return `<article class="card" data-action="open" data-id="${l.id}">
    ${thumbHTML(l)}${favBtn(l)}<span class="badge ${b.cls}">${b.text}</span></div>
    <div class="card-body">
      <div class="price">${fmt(l.price)} <small>ريال</small></div>
      <h3>${esc(l.title)}</h3>
      <div class="meta">${icon('pin', 'xs')} ${l.hood} · <b>${kmTxt(l)} كم</b></div>
      ${isConfirmed(l) ? '<span class="ok-badge">متوفر ومؤكد اليوم ✓</span>' : ''}
    </div></article>`;
}
function rowHTML(l, extraCls = '') {
  const b = priceBadge(l);
  return `<button class="row ${extraCls}" data-action="open" data-id="${l.id}">
    ${thumbHTML(l)}</div>
    <div class="row-body">
      <h3>${esc(l.title)}</h3>
      <div class="price">${fmt(l.price)} <small>ريال</small></div>
      <div class="row-tags"><span class="pill ${b.cls}">${b.text}</span>${isConfirmed(l) ? '<span class="pill ok">مؤكد اليوم ✓</span>' : ''}</div>
      <div class="meta"><span class="km">${icon('pin', 'xs')} ${kmTxt(l)} كم</span> · ${l.hood} · ${timeAgo(l.postedAt)}</div>
    </div></button>`;
}
function miniHTML(l) {
  const b = priceBadge(l);
  return `<button class="mini" data-action="open" data-id="${l.id}">${thumbHTML(l)}<span class="badge ${b.cls}">${b.text}</span></div>
    <div class="card-body"><div class="price">${fmt(l.price)} <small>ريال</small></div><h3>${esc(l.title)}</h3><div class="meta">${l.hood} · <b>${kmTxt(l)} كم</b></div></div></button>`;
}

/* ───────── Toast / Sheet ───────── */
let toastTimer;
function toast(text, kind = '') {
  const el = $('#toast');
  el.textContent = text;
  el.className = kind;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), kind === 'radar' ? 4200 : 2600);
}

let sheetCleanup = null;
function openSheet(html, { onMount, cls = '' } = {}) {
  closeSheet(true);
  const root = $('#sheet-root');
  root.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet ${cls}"><div class="sheet-grip"></div>${html}</div>`;
  root.classList.add('open');
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in')));
  onMount?.(root.querySelector('.sheet'));
}
function closeSheet(immediate) {
  const root = $('#sheet-root');
  if (sheetCleanup) { const f = sheetCleanup; sheetCleanup = null; f(); }
  if (immediate === true) { root.innerHTML = ''; root.className = ''; return; }
  root.classList.remove('in');
  setTimeout(() => { if (!root.classList.contains('in')) { root.innerHTML = ''; root.className = ''; } }, 280);
}

/* ───────── Overlays (stacked screens) ───────── */
const overlays = [];
const OVR = {};
function openOverlay(type, data = {}) {
  const el = document.createElement('section');
  el.className = 'overlay ov-' + type;
  $('#overlays').appendChild(el);
  const o = { type, data, el };
  overlays.push(o);
  OVR[type].render(o);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  return o;
}
function closeOverlay() {
  const o = overlays.pop();
  if (!o) return;
  o.el.classList.remove('in');
  o.destroy?.();
  setTimeout(() => o.el.remove(), 320);
  refreshAll();
}
function closeAllOverlays() { while (overlays.length) { const o = overlays.pop(); o.destroy?.(); o.el.remove(); } }
function refreshAll() {
  renderTab();
  overlays.forEach(o => OVR[o.type].refresh?.(o));
}

/* ───────── Tabs ───────── */
function setTab(tab) {
  ui.tab = tab;
  closeAllOverlays();
  closeSheet(true);
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $('#screen').scrollTop = 0;
  renderTab();
}
function renderTab() {
  const scr = $('#screen');
  const top = scr.scrollTop;
  ({ home: renderHome, assistant: renderAssistant, add: renderAdd, messages: renderMessages, profile: renderProfile })[ui.tab]();
  if (ui.tab !== 'assistant') scr.scrollTop = top;
  const unreadMsgs = S.convos.reduce((a, c) => a + (c.unread || 0), 0);
  $('.tab-dot').hidden = !unreadMsgs;
}

/* =========================================================
   1) الرئيسية
   ========================================================= */
function renderHome() {
  const unread = S.notifications.filter(n => !n.read).length;
  const list = active().filter(l => ui.cat === 'all' || l.cat === ui.cat).sort((a, b) => b.postedAt - a.postedAt);
  const near5 = active().filter(l => dist(l) <= 5).length;
  const catTitle = ui.cat === 'all' ? 'أحدث الإعلانات' : catById(ui.cat).name;
  $('#screen').innerHTML = `
    <header class="home-head">
      <button class="loc" data-action="pick-hood">
        <span class="loc-label">موقعك الحالي</span>
        <span class="loc-val">${icon('pin', 'sm')} حي ${S.hood}، الرياض ${icon('chev', 'sm')}</span>
      </button>
      <button class="icon-btn" data-action="notifs" aria-label="الإشعارات">${icon('bell')}${unread ? `<i class="dot">${unread}</i>` : ''}</button>
    </header>
    <form class="search" data-form="home-search" role="search">
      ${icon('search')}
      <input id="homeQ" name="q" placeholder="ابحث: آيفون، كامري، كنب، رولكس…" enterkeyhint="search" autocomplete="off">
      <button type="button" class="mic" data-action="voice" data-mode="search" aria-label="بحث أو نشر بالصوت">${icon('mic')}</button>
    </form>
    <div class="cats">
      <button class="chip ${ui.cat === 'all' ? 'on' : ''}" data-action="cat" data-cat="all">🛍️ الكل <span class="n">${active().length}</span></button>
      ${CATS.map(c => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${c.emoji} ${c.name} <span class="n">${active().filter(l => l.cat === c.id).length}</span></button>`).join('')}
    </div>
    <button class="near-card" data-action="nearby">
      <span class="near-ico">🗺️</span>
      <span><b>قريب منك على الخريطة</b><span>${near5} إعلان خلال 5 كم من حي ${S.hood}</span></span>
      <span class="go">${icon('back', 'flip')}</span>
    </button>
    <div class="sec-head"><h2>${catTitle}</h2><span>${list.length} إعلان</span></div>
    <div class="grid">${list.map(cardHTML).join('') || '<div class="empty">ما فيه إعلانات هنا حالياً</div>'}</div>
  `;
}

/* =========================================================
   2) المساعد الذكي + الرادار
   ========================================================= */
const AS_SUGGEST = ['أبي آيفون بحدود 3000', 'كنب نظيف تحت 2500 في العقيق', 'سيارة كامري ميزانيتي 90 ألف', 'ساعة أبل واتش بـ 2500', 'رولكس أصلية'];

function assistantInit() {
  if (ui.assistant.length) return;
  ui.assistant.push({ from: 'bot', type: 'text', text: 'هلا والله وغلا! 👋\nأنا مساعد «سوق» الذكي. قل لي وش تدور عليه وكم ميزانيتك تقريباً، وأطلع لك أفضل الإعلانات وأقارن لك الأسعار بالسوق.\n\nوإذا ما لقيت طلبك، فعّل «رادار الطلب» 🎯 وأول ما ينزل إعلان يناسبك أبلغك فوراً.' });
}

function renderAssistant() {
  assistantInit();
  $('#screen').innerHTML = `
    <div class="assistant">
      <div class="as-head">
        <span class="bot-ava">✨</span>
        <div><h1>المساعد الذكي</h1><p>متصل · يفهم اللهجة السعودية</p></div>
        <button class="icon-btn" data-action="radar-open" aria-label="رادار جديد" title="رادار جديد">${icon('target')}</button>
      </div>
      <div class="chat-scroll" id="asScroll"></div>
      <div class="composer-wrap">
        <div class="sugg">${AS_SUGGEST.map(s => `<button class="chip sm" data-action="as-chip" data-text="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <form class="composer" data-form="assistant">
          <input id="asInput" name="q" placeholder="مثلاً: أبي جوال بحدود 2000…" autocomplete="off">
          <button type="button" class="mic" data-action="voice" data-mode="assistant" aria-label="تكلم">${icon('mic')}</button>
          <button class="send" aria-label="إرسال">${icon('send', 'flip')}</button>
        </form>
      </div>
    </div>`;
  renderAssistantMsgs();
}

function renderAssistantMsgs() {
  const box = $('#asScroll');
  if (!box) return;
  box.innerHTML = ui.assistant.map(m => {
    if (m.type === 'typing') return `<div class="msg bot"><span class="typing"><i></i><i></i><i></i></span></div>`;
    if (m.from === 'me') return `<div class="msg me">${esc(m.text)}</div>`;
    if (m.type === 'results') return assistantResultsHTML(m);
    return `<div class="msg bot">${esc(m.text)}</div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function assistantResultsHTML(m) {
  const items = m.ids.map(findL).filter(Boolean);
  const { lo, hi, avgP, budget } = m.stats;
  const pos = v => clamp(((v - lo) / ((hi - lo) || 1)) * 100, 3, 97).toFixed(1);
  return `<div class="msg bot wide"><p class="pre">${esc(m.text)}</p>
    <div class="mkt">
      <div class="mkt-row"><span>📊 متوسط السعر بالسوق</span><b>${fmt(avgP)} ريال</b></div>
      <div class="mkt-bar">
        <i class="avg" style="right:${pos(avgP)}%" data-l="المتوسط"></i>
        ${budget ? `<i class="bud" style="right:${pos(clamp(budget, lo, hi))}%" data-l="ميزانيتك"></i>` : ''}
      </div>
      <div class="mkt-legend"><span>أقل سعر: ${fmt(lo)}</span><span>أعلى سعر: ${fmt(hi)}</span></div>
      ${m.tip ? `<p class="tip">${esc(m.tip)}</p>` : ''}
    </div>
    ${items.length ? `<div class="hscroll">${items.map(miniHTML).join('')}</div>` : ''}
    <button class="btn radar" data-action="radar-open" data-item="${esc(m.radar.item)}" data-cat="${m.radar.cat || ''}" data-max="${m.radar.maxPrice}" data-hood="${esc(m.radar.hood)}">🎯 تفعيل رادار الطلب</button>
  </div>`;
}

const countWord = n => n === 1 ? "خيار واحد" : n === 2 ? "خيارين" : n <= 10 ? `${n} خيارات` : `${n} خيار`;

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

  if (!cat && !kws.length) {
    return { from: 'bot', type: 'text', text: 'ما فهمت عليك زين 😅\nوش السلعة اللي تدور عليها؟ مثلاً: «أبي آيفون 14 بحدود 2500» أو «كنب تحت 2000 في الياسمين».' };
  }
  let pool = active().filter(l => !cat || l.cat === cat);
  let exact = true;
  if (kws.length) {
    const rel = pool.filter(l => kwScore(l.title, kws) >= 0.5);
    if (rel.length) pool = rel; else if (cat) exact = false; else pool = [];
  }
  if (!pool.length) {
    return { from: 'bot', type: 'text', text: `للأسف ما لقيت إعلانات عن «${itemLabel(kws, cat)}» حالياً 😕\nاضغط زر الرادار 🎯 فوق وفعّل طلبك، وأول ما ينزل إعلان أبلغك.` };
  }
  const prices = pool.map(l => l.price);
  const avgP = Math.round(avg(prices) / 50) * 50;
  let lo = Math.min(...prices), hi = Math.max(...prices);
  if (budget) { lo = Math.min(lo, budget); hi = Math.max(hi, budget); }
  if (lo === hi) { lo = lo * 0.8; hi = hi * 1.2; }

  const score = l => (l.price / l.market) + dist(l) / 40 + (hood && l.hood !== hood ? 0.3 : 0) - (isConfirmed(l) ? 0.05 : 0);
  let within = budget ? pool.filter(l => l.price <= budget * 1.03) : pool.slice();
  within.sort((a, b) => score(a) - score(b));

  const label = itemLabel(kws, cat);
  let txt, tip = '';
  if (within.length) {
    txt = `أبشر! 🔍 ${exact ? '' : 'ما لقيت نفس الطلب بالضبط، بس '}لقيت لك ${countWord(within.length)} ${budget ? `ضمن ميزانيتك (${fmt(budget)} ريال)` : ''}${hood ? ` وقريبة من ${hood}` : ''}، ورتبتها لك من الأفضل صفقة 👇`;
  } else {
    txt = `ما فيه شي حالياً بميزانيتك ${fmt(budget)} ريال 😕\nأرخص خيار موجود بـ ${fmt(Math.min(...prices))} ريال. فعّل رادار الطلب وأول ما ينزل إعلان بسعرك أبلغك فوراً 🎯`;
    within = pool.slice().sort((a, b) => a.price - b.price).slice(0, 3);
  }
  if (budget) {
    if (budget < avgP * 0.85) tip = '💡 ميزانيتك أقل من متوسط السوق — ركّز على الإعلانات «على السوم» وقدّم سومك بثقة.';
    else if (budget >= avgP * 1.1) tip = '👌 ميزانيتك ممتازة وفوق المتوسط، تقدر تختار براحتك وتفاوض على الأفضل.';
    else tip = '✅ ميزانيتك قريبة من متوسط السوق — الإعلانات بشارة «سعر لقطة 🔥» هي أفضل فرصة لك.';
  }
  return {
    from: 'bot', type: 'results', text: txt, ids: within.slice(0, 6).map(l => l.id), tip,
    stats: { lo, hi, avgP, budget },
    radar: { item: label, cat, maxPrice: budget || avgP, hood: hood || 'أي حي' },
  };
}

function assistantSend(text) {
  text = text.trim();
  if (!text) return;
  ui.assistant.push({ from: 'me', text });
  ui.assistant.push({ type: 'typing' });
  renderAssistantMsgs();
  setTimeout(() => {
    ui.assistant = ui.assistant.filter(m => m.type !== 'typing');
    ui.assistant.push(assistantAnswer(text));
    if (ui.tab === 'assistant') renderAssistantMsgs();
  }, 750);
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
  const hoodOpts = ['أي حي', ...Object.keys(HOODS)];
  openSheet(`
    <h3>🎯 تفعيل رادار الطلب</h3>
    <p class="sub">احفظ طلبك، وأول ما يُنشر إعلان يطابقه نبلغك فوراً — ونبلغ البائع إن فيه مشتري جاهز.</p>
    <form data-form="radar">
      <div class="field"><label>وش تدور عليه؟</label><input class="input" name="item" required value="${esc(pref.item || '')}" placeholder="مثلاً: آيفون 14 برو"></div>
      <div class="field"><label>القسم</label>
        <select class="input" name="cat"><option value="">أي قسم</option>${CATS.map(c => `<option value="${c.id}" ${pref.cat === c.id ? 'selected' : ''}>${c.emoji} ${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>أقصى سعر</label><div class="price-input"><input class="input" name="max" type="number" inputmode="numeric" min="1" required value="${pref.max || ''}" placeholder="3000"><span>ريال</span></div></div>
      <div class="field"><label>الحي</label><select class="input" name="hood">${hoodOpts.map(h => `<option ${pref.hood === h ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
      <button class="btn green block">تفعيل الرادار 🎯</button>
    </form>`);
}

function saveRadar(fd) {
  const item = fd.get('item').trim();
  const maxPrice = +fd.get('max');
  if (!item || !maxPrice) return toast('عبّ السلعة وأقصى سعر');
  const cat = fd.get('cat') || detectCat(item) || '';
  const r = { id: 'r' + uid(), item, cat, keywords: keywords(item), maxPrice, hood: fd.get('hood'), createdAt: Date.now() };
  S.myRadars.unshift(r);
  const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
  save();
  closeSheet();
  toast(`تم تفعيل الرادار 🎯 ${n ? `— فيه ${n} إعلان يطابق طلبك الحين` : 'بنبلغك أول ما ينزل إعلان مطابق'}`, 'radar');
  if (ui.tab === 'assistant') {
    ui.assistant.push({ from: 'bot', type: 'text', text: `تم ✅ الرادار شغّال على «${item}» بحد أقصى ${fmt(maxPrice)} ريال${r.hood !== 'أي حي' ? ` في ${r.hood}` : ''}.\nتلقى رادارك بصفحة «حسابي» وتقدر تحذفه متى ما بغيت.` });
    renderAssistantMsgs();
  } else refreshAll();
}

/* =========================================================
   3) أضف إعلان / أعلن بالصوت
   ========================================================= */
const PUBLISH_EXAMPLES = [
  'أبي أبيع ايفون 14 برو 256 نظيف بـ 2900 في النرجس على السوم',
  'كنب 7 مقاعد شبه جديد بـ 2000 في العقيق سعر نهائي',
  'ساعة ابل واتش الترا 2 جديدة بالكرتون بـ 2600 في الملقا',
  'كامري موديل 2022 ممشى 50 الف بـ 85 الف في الياسمين قابل للتفاوض',
];
const newDraft = () => ({ title: '', cat: null, price: '', hood: S.hood, condition: null, priceType: 'fixed', minOffer: '', desc: '', photos: [], auto: false, raw: '' });

function renderAdd() {
  if (!ui.draft) ui.draft = newDraft();
  const d = ui.draft;
  $('#screen').innerHTML = `
    <div class="s-head"><h1>أضف إعلان</h1><p>انشر إعلانك في 10 ثواني — تكلّم أو اكتب جملة قصيرة ✨</p></div>

    <div class="voice-hero">
      <span class="timer-pill">⚡ نشر سريع خلال 10 ثوانٍ</span>
      <button class="big-mic" data-action="voice" data-mode="publish" aria-label="أعلن بالصوت">${icon('mic')}</button>
      <h2>اضغط وتكلّم</h2>
      <p>«أبي أبيع ايفون 14 برو بـ 2900 في النرجس على السوم»</p>
    </div>

    <div class="or">أو اكتب جملة قصيرة</div>
    <div class="panel">
      <textarea class="input" id="quickText" rows="2" placeholder="مثال: كنب 7 مقاعد شبه جديد بـ 2000 في العقيق">${esc(d.raw)}</textarea>
      <button class="btn green block" style="margin-top:10px" data-action="extract" id="extractBtn">${icon('wand')} استخرج بيانات الإعلان تلقائياً</button>
      <div class="examples">${PUBLISH_EXAMPLES.slice(0, 3).map(e => `<button class="example" data-action="example" data-text="${esc(e)}">💬 ${esc(e)}</button>`).join('')}</div>
    </div>

    <div class="panel">
      <h3>${icon('camera', 'sm')} الصور <span class="hint" style="margin:0;font-weight:400">(حتى 6 صور)</span></h3>
      <div class="photos">
        <label class="photo-add">${icon('plus')}<span>إضافة صور</span><input type="file" id="photoInput" accept="image/*" multiple hidden></label>
        ${d.photos.map((p, i) => `<div class="photo"><img src="${p}" alt=""><button data-action="photo-rm" data-i="${i}" aria-label="حذف">×</button></div>`).join('')}
      </div>
    </div>

    <div class="panel" id="draftPanel">
      <h3>📝 مسودة الإعلان ${d.auto ? '<span class="auto">✨ معبأة تلقائياً</span>' : ''}</h3>
      <div class="field"><label>العنوان ${d.auto ? '<span class="ai">✨ تلقائي</span>' : ''}</label>
        <input class="input" id="dTitle" value="${esc(d.title)}" placeholder="عنوان احترافي واضح"></div>
      <div class="field"><label>القسم</label>
        <div class="seg">${CATS.map(c => `<button data-action="d-cat" data-v="${c.id}" class="${d.cat === c.id ? 'on' : ''}">${c.emoji} ${c.name}</button>`).join('')}</div></div>
      <div class="field"><label>السعر</label>
        <div class="price-input"><input class="input" id="dPrice" type="number" inputmode="numeric" min="1" value="${d.price}" placeholder="0"><span>ريال</span></div></div>
      <div class="field" id="fairBox"></div>
      <div class="field"><label>طريقة التسعير</label>
        <div class="seg two">
          <button data-action="d-ptype" data-v="fixed" class="${d.priceType === 'fixed' ? 'on' : ''}">🔒 سعر نهائي</button>
          <button data-action="d-ptype" data-v="negotiable" class="${d.priceType === 'negotiable' ? 'on' : ''}">🤝 على السوم</button>
        </div>
        ${d.priceType === 'negotiable' ? `
          <div style="margin-top:10px"><label>أقل سوم مقبول</label>
            <div class="price-input"><input class="input" id="dMin" type="number" inputmode="numeric" value="${d.minOffer}" placeholder="مثلاً ${d.price ? Math.round(d.price * 0.9) : 2500}"><span>ريال</span></div>
            <p class="hint">🔐 لا يظهر للمشترين — أي سوم أقل منه يُرفض تلقائياً بلطف.</p></div>` : ''}
      </div>
      <div class="field"><label>الحي</label>
        <select class="input" id="dHood">${Object.keys(HOODS).map(h => `<option ${d.hood === h ? 'selected' : ''}>${h}</option>`).join('')}</select></div>
      <div class="field"><label>حالة السلعة</label>
        <div class="seg">${CONDITIONS.map(c => `<button data-action="d-cond" data-v="${c}" class="${d.condition === c ? 'on' : ''}">${c}</button>`).join('')}</div></div>
      <div class="field"><label>الوصف (اختياري)</label>
        <textarea class="input" id="dDesc" rows="3" placeholder="تفاصيل تهم المشتري…">${esc(d.desc)}</textarea></div>
    </div>
    <div class="pad"><button class="btn green block" data-action="publish" style="height:56px;font-size:16px">نشر الإعلان 🚀</button></div>
  `;
  const bind = (id, key, num) => {
    const el = $('#' + id);
    el?.addEventListener('input', () => { d[key] = num ? (el.value === '' ? '' : +el.value) : el.value; if (key === 'price' || key === 'title') updateFairBox(); });
  };
  bind('dTitle', 'title'); bind('dPrice', 'price', true); bind('dMin', 'minOffer', true); bind('dDesc', 'desc');
  $('#dHood').addEventListener('change', e => { d.hood = e.target.value; });
  $('#quickText').addEventListener('input', e => { d.raw = e.target.value; });
  $('#photoInput').addEventListener('change', e => addPhotos(e.target.files));
  updateFairBox();
}

function updateFairBox() {
  const box = $('#fairBox');
  if (!box) return;
  const d = ui.draft;
  const market = d.cat ? estimateMarket(d.title, d.cat, d.condition) : null;
  if (!market) { box.innerHTML = `<div class="fair"><div class="fair-top">💡 حدّد القسم والعنوان لنقترح لك نطاق السعر العادل</div></div>`; return; }
  const [a, b] = fairRange(market);
  const lo = market * 0.6, hi = market * 1.35;
  const pos = v => clamp(((v - lo) / (hi - lo)) * 100, 2, 98).toFixed(1);
  let msg = '', cls = '';
  if (d.price) {
    const badge = priceBadge({ price: +d.price, market });
    cls = badge.cls;
    msg = cls === 'hot' ? `🔥 سعرك لقطة! بيظهر بشارة «سعر لقطة» ويتباع بسرعة` : cls === 'fair' ? `✓ سعرك ضمن النطاق العادل — بيظهر بشارة «سعر عادل»` : `⚠️ سعرك أعلى من السوق بـ ${Math.round((d.price / market - 1) * 100)}% — ننصح تنزل لـ ${fmt(b)} أو أقل`;
  }
  box.innerHTML = `<div class="fair">
    <div class="fair-top"><span>📊 مؤشر السعر العادل المقترح</span><b>${fmt(a)} – ${fmt(b)} ريال</b></div>
    <div class="fair-bar"><span class="zone" style="right:${pos(a)}%;left:${100 - pos(b)}%"></span>${d.price ? `<i style="right:${pos(+d.price)}%"></i>` : ''}</div>
    <div class="fair-legend"><span>أرخص</span><span>متوسط السوق ${fmt(market)}</span><span>أغلى</span></div>
    ${msg ? `<p class="fair-msg ${cls}">${msg}</p>` : ''}
  </div>`;
}

async function addPhotos(files) {
  const d = ui.draft;
  for (const f of [...files].slice(0, 6 - d.photos.length)) {
    try { d.photos.push(await shrinkImage(f, 720)); } catch { /* ignore broken file */ }
  }
  renderAdd();
}
function shrinkImage(file, max) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = rej;
    img.src = url;
  });
}

function runExtraction(text) {
  text = (text || '').trim();
  if (!text) return toast('اكتب أو قل جملة قصيرة عن سلعتك');
  const btn = $('#extractBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '⏳ جاري التحليل الذكي…'; }
  setTimeout(() => {
    const p = parseListing(text);
    const d = ui.draft;
    Object.assign(d, {
      raw: text, auto: true,
      title: p.title || d.title,
      cat: p.cat || d.cat,
      price: p.price ?? d.price,
      hood: p.hood || d.hood,
      condition: p.condition || d.condition || 'مستعمل - ممتاز',
      priceType: p.priceType || d.priceType,
      minOffer: p.minOffer ?? d.minOffer,
    });
    if (!d.desc) d.desc = `${d.title}. متوفر في حي ${d.hood} بالرياض، والتواصل عبر محادثة سوق أو واتساب.`;
    renderAdd();
    ['dTitle', 'dPrice', 'dHood'].forEach(id => $('#' + id)?.classList.add('flash'));
    $('#draftPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const missing = [!p.cat && 'القسم', !p.price && 'السعر'].filter(Boolean);
    toast(missing.length ? `✨ تم الاستخراج — كمّل: ${missing.join(' و ')}` : '✨ تم تعبئة المسودة تلقائياً — راجعها وانشر');
  }, 650);
}

function publish() {
  const d = ui.draft;
  if (!d.title?.trim()) return toast('اكتب عنوان الإعلان');
  if (!d.cat) return toast('اختر القسم');
  if (!d.price || d.price <= 0) return toast('حدد السعر');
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
    id: S.nextId++, cat: d.cat, title: d.title.trim(), price: +d.price, market,
    priceType: d.priceType, minOffer, hood: d.hood,
    lat: c.lat + (Math.random() - 0.5) * 0.01, lng: c.lng + (Math.random() - 0.5) * 0.01,
    condition: d.condition, emoji, seller: { name: USER.name, phone: USER.phone, rating: USER.rating },
    mine: true, status: 'active', photos: d.photos.slice(), confirmed: todayStr(), postedAt: Date.now(), views: 0,
    desc: d.desc?.trim() || d.title,
  };
  S.listings.unshift(l);
  const matches = S.buyerRadars.filter(r => radarMatch(r, l));
  if (matches.length) {
    S.notifications.unshift({ id: 'n' + uid(), icon: '🎯', text: `يوجد ${matches.length > 1 ? matches.length + ' مشترين جاهزين' : 'مشترٍ جاهز'} لإعلانك «${l.title}»`, t: Date.now(), read: false, listingId: l.id });
  }
  save();
  ui.draft = null;
  setTab('home');
  openOverlay('details', { id: l.id });
  if (matches.length) {
    toast('🎯 يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!', 'radar');
    setTimeout(() => showRadarHit(l, matches), 500);
  } else {
    toast('تم نشر إعلانك بنجاح 🚀');
  }
}

function showRadarHit(l, matches) {
  openSheet(`<div class="radar-hit">
    <div class="radar-anim">🎯</div>
    <h3>يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!</h3>
    <p class="sub" style="margin:6px 0 0">إعلانك «${esc(l.title)}» طابق ${matches.length > 1 ? `${matches.length} طلبات رادار` : 'طلب رادار'}</p>
    <ul>${matches.map(r => `<li>🛒 <b>${esc(r.buyer || 'رادارك أنت')}</b> يبحث عن «${esc(r.item)}» بحد أقصى <b>${fmt(r.maxPrice)} ريال</b>${r.hood !== 'أي حي' ? ` في ${r.hood}` : ''}</li>`).join('')}</ul>
    <div class="btn-col">
      ${matches.some(r => r.buyer) ? `<button class="btn green block" data-action="radar-contact" data-id="${l.id}" data-buyer="${esc(matches.find(r => r.buyer).buyer)}">💬 راسل المشتري الآن</button>` : ''}
      <button class="btn light block" data-action="close-sheet">عرض إعلاني</button>
    </div></div>`);
}

/* ───── الصوت (Web Speech API مع محاكاة احتياطية) ───── */
function openVoice(mode) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let vmode = mode === 'search' ? 'search' : mode;
  const examples = () => vmode === 'publish' ? PUBLISH_EXAMPLES : vmode === 'assistant' ? AS_SUGGEST.slice(0, 3) : ['آيفون 15 برو قريب مني', 'كنب رمادي في الياسمين', 'ساعة رولكس'];
  const title = () => vmode === 'publish' ? 'أعلن بالصوت 🎙️' : vmode === 'assistant' ? 'كلّم المساعد 🎙️' : 'ابحث بالصوت 🎙️';
  let transcript = '', rec = null, done = false;

  const finish = text => {
    if (done) return; done = true;
    closeSheet();
    if (!text.trim()) return;
    if (vmode === 'publish') {
      if (ui.tab !== 'add') { ui.draft = ui.draft || newDraft(); setTab('add'); }
      ui.draft.raw = text;
      renderAdd();
      runExtraction(text);
    } else if (vmode === 'assistant') {
      if (ui.tab !== 'assistant') setTab('assistant');
      assistantSend(text);
    } else {
      openSearch(text);
    }
  };

  openSheet(`<div class="voice">
      <h3 id="vTitle">${title()}</h3>
      ${mode === 'search' ? `<div class="seg two vmode"><button data-vm="search" class="on">🔎 بحث</button><button data-vm="publish">📢 نشر إعلان</button></div>` : ''}
      <button class="big-mic" id="vMic">${icon('mic')}</button>
      <div class="wave" id="vWave">${Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(i % 7) * 0.1}s"></i>`).join('')}</div>
      <div class="transcript ph" id="vText">تكلّم الحين… أنا أسمعك</div>
      <p class="vstatus" id="vStatus"></p>
      <button class="btn green block" id="vDone">تم ✓</button>
      <p class="hint" style="margin-top:14px">أو جرّب مثال:</p>
      <div class="examples" id="vEx"></div>
    </div>`, {
    onMount(sheet) {
      const vText = $('#vText', sheet), vStatus = $('#vStatus', sheet), vWave = $('#vWave', sheet), vMic = $('#vMic', sheet);
      const setIdle = idle => { vWave.classList.toggle('idle', idle); vMic.classList.toggle('idle', idle); };
      const renderEx = () => { $('#vEx', sheet).innerHTML = examples().map(e => `<button class="example" data-ex="${esc(e)}">💬 ${esc(e)}</button>`).join(''); };
      renderEx();
      $$('[data-vm]', sheet).forEach(b => b.addEventListener('click', () => {
        vmode = b.dataset.vm;
        $$('[data-vm]', sheet).forEach(x => x.classList.toggle('on', x === b));
        $('#vTitle', sheet).textContent = title();
        renderEx();
      }));
      const simulate = text => {
        try { rec?.abort(); } catch { }
        setIdle(false);
        vText.classList.remove('ph');
        let i = 0;
        const words = text.split(' ');
        const iv = setInterval(() => {
          i++;
          vText.textContent = words.slice(0, i).join(' ');
          if (i >= words.length) { clearInterval(iv); setIdle(true); setTimeout(() => finish(text), 450); }
        }, 140);
      };
      $('#vEx', sheet).addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) simulate(b.dataset.ex); });
      $('#vDone', sheet).addEventListener('click', () => { try { rec?.stop(); } catch { } finish(transcript); });

      const start = () => {
        if (!SR) {
          setIdle(true);
          vText.textContent = 'التعرّف الصوتي غير مدعوم في هذا المتصفح';
          vStatus.textContent = 'اضغط أي مثال تحت لمحاكاة التسجيل الصوتي 👇 (يعمل الصوت الحقيقي في Chrome و Edge)';
          return;
        }
        rec = new SR();
        rec.lang = 'ar-SA'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
        rec.onresult = e => {
          transcript = [...e.results].map(r => r[0].transcript).join(' ');
          vText.classList.remove('ph');
          vText.textContent = transcript;
        };
        rec.onerror = e => {
          setIdle(true);
          vStatus.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed'
            ? 'الميكروفون غير مسموح — فعّل الإذن أو اختر مثالاً 👇'
            : e.error === 'no-speech' ? 'ما سمعت شي — اضغط المايك وجرّب مرة ثانية' : 'تعذّر التعرّف الصوتي — اختر مثالاً 👇';
        };
        rec.onend = () => {
          setIdle(true);
          if (transcript && !done) setTimeout(() => finish(transcript), 500);
        };
        try { rec.start(); setIdle(false); vStatus.textContent = '🎙️ يستمع… (عربي - السعودية)'; } catch { setIdle(true); }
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
  $('#screen').innerHTML = `
    <div class="s-head"><h1>الرسائل</h1><p>محادثاتك مع البائعين والمشترين</p></div>
    ${list.length ? list.map(c => {
      const l = findL(c.listingId); const last = c.messages.at(-1);
      return `<button class="convo" data-action="open-chat" data-id="${c.id}">
        ${avaHTML(c.with)}
        <div class="convo-body">
          <div class="convo-top"><b>${esc(c.with)}</b><span>${last ? timeAgo(last.t) : ''}</span></div>
          <div class="convo-item">${l ? esc(l.title) : ''}</div>
          <div class="convo-last">${last ? (last.from === 'me' ? 'أنت: ' : '') + esc(last.text) : 'ابدأ المحادثة'}</div>
        </div>
        ${c.unread ? `<span class="unread">${c.unread}</span>` : ''}
      </button>`;
    }).join('') : '<div class="empty"><div class="e">💬</div>ما عندك محادثات للحين.<br>افتح أي إعلان واضغط «محادثة».</div>'}
  `;
}

function startChat(listingId, withName) {
  const l = findL(listingId);
  const name = withName || l?.seller?.name || 'البائع';
  let c = S.convos.find(c => c.listingId === +listingId && c.with === name);
  if (!c) { c = { id: 'c' + uid(), listingId: +listingId, with: name, unread: 0, messages: [] }; S.convos.unshift(c); save(); }
  openOverlay('chat', { id: c.id });
  return c;
}

function sellerReply(c, text) {
  const l = findL(c.listingId);
  const t = norm(text);
  if (l?.mine) {
    // المحادثة مع مشترٍ (أنت البائع)
    if (/سوم|اسوم|بكم|اخر/.test(t)) return 'تمام، أفكر فيها وأرد عليك 👍';
    return ['ممتاز، متى أقدر أشوفها؟', 'تمام، أرسل لي الموقع لو سمحت', 'أبشر، إن شاء الله نتفق 🤝'][Math.floor(Math.random() * 3)];
  }
  if (/سوم|اسوم/.test(t)) {
    const m = t.match(/(\d[\d,]*)/); const v = m ? +m[1].replace(/,/g, '') : 0;
    if (l?.priceType !== 'negotiable') return 'السعر نهائي يا غالي، والسلعة تستاهل 🙏';
    if (v && v >= l.minOffer) return `أبشر، موافق على ${fmt(v)} 🤝 متى تبي تمر؟`;
    return 'السوم قليل شوي 😅 قرّب للسعر ونتفق إن شاء الله';
  }
  if (/اخر|كم تبي|ينقص|تنزل|خصم/.test(t)) return l?.priceType === 'negotiable' ? `آخر شي ${fmt(Math.round((l.price * 0.97) / 50) * 50)} ولا تكسر خاطري 😄` : 'السعر نهائي يا غالي والسلعة نظيفة 👌';
  if (/متوفر|موجود|باقي|لسا|للحين/.test(t)) return l && isConfirmed(l) ? 'إي متوفر ومؤكد اليوم ✓' : 'إي متوفر للحين 👍';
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
      <div class="ov-head">
        <button class="round" data-action="back" aria-label="رجوع">${icon('back')}</button>
        ${avaHTML(c.with, 'sm')}
        <h2>${esc(c.with)}<br><span style="font-size:11.5px;color:var(--green-d);font-weight:500">متصل الآن</span></h2>
        ${l && !l.mine ? `<a class="round" href="tel:${l.seller.phone}" aria-label="اتصال">${icon('phone')}</a>` : ''}
      </div>
      ${l ? `<button class="thread-item" data-action="open" data-id="${l.id}">${thumbHTML(l)}</div><div style="min-width:0"><b>${esc(l.title)}</b><span>${fmt(l.price)} ريال · ${l.priceType === 'negotiable' ? 'على السوم' : 'سعر نهائي'}</span></div></button>` : ''}
      <div class="thread" id="thread-${c.id}"></div>
      <div class="thread-foot">
        <div class="quick">${(l?.mine ? ['متوفر ✓', 'تقدر تمر اليوم', 'السعر نهائي'] : ['متوفر؟', 'آخر سعر؟', 'وين الموقع؟', 'أبي صور زيادة']).map(q => `<button class="chip sm" data-action="quick-msg" data-text="${q}">${q}</button>`).join('')}</div>
        <form class="composer" data-form="chat" data-id="${c.id}">
          <input name="msg" placeholder="اكتب رسالة…" autocomplete="off">
          <button class="send" aria-label="إرسال">${icon('send', 'flip')}</button>
        </form>
      </div>`;
    this.renderMsgs(o);
  },
  renderMsgs(o) {
    const c = S.convos.find(x => x.id === o.data.id);
    const box = $('#thread-' + c.id, o.el);
    if (!box) return;
    box.innerHTML = (c.messages.length ? '<span class="day">اليوم</span>' : '<div class="empty"><div class="e">👋</div>ابدأ المحادثة — البائع يرد عادة خلال دقائق</div>') +
      c.messages.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'bot'}">${esc(m.text)}<span class="t">${clock(m.t)}${m.from === 'me' ? ' ✓✓' : ''}</span></div>`).join('') +
      (o.typing ? '<div class="msg bot"><span class="typing"><i></i><i></i><i></i></span></div>' : '');
    box.scrollTop = box.scrollHeight;
  },
  send(o, text) {
    text = text.trim();
    if (!text) return;
    const c = S.convos.find(x => x.id === o.data.id);
    c.messages.push({ from: 'me', text, t: Date.now() });
    save();
    this.renderMsgs(o);
    setTimeout(() => { o.typing = true; this.renderMsgs(o); }, 500);
    setTimeout(() => {
      o.typing = false;
      c.messages.push({ from: 'them', text: sellerReply(c, text), t: Date.now() });
      save();
      if (overlays.includes(o)) this.renderMsgs(o); else { c.unread = (c.unread || 0) + 1; save(); renderTab(); }
    }, 1700);
  },
};

/* =========================================================
   5) حسابي
   ========================================================= */
function renderProfile() {
  const mine = S.listings.filter(l => l.mine);
  const act = mine.filter(l => l.status === 'active');
  const sold = mine.filter(l => l.status === 'sold');
  const favs = S.favorites.map(findL).filter(l => l && l.status === 'active');
  const t = ui.profileTab;
  let body = '';
  if (t === 'listings') {
    body = act.length ? act.map(mineHTML).join('') : '<div class="empty"><div class="e">📦</div>ما عندك إعلانات نشطة.<br><button class="link" data-action="tab" data-tab="add">أضف إعلانك الأول</button></div>';
    if (sold.length) body += `<div class="sec-head" style="margin-top:8px"><h2 style="font-size:15px">المؤرشفة (تم البيع)</h2><span>${sold.length}</span></div>` + sold.map(mineHTML).join('');
  } else if (t === 'radar') {
    body = `<div class="pad" style="margin-bottom:12px"><button class="btn white block" data-action="radar-open">＋ رادار طلب جديد</button></div>` +
      (S.myRadars.length ? S.myRadars.map(r => {
        const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
        return `<div class="radar-item">
          <span class="radar-ico">🎯</span>
          <div class="radar-body" data-action="radar-view" data-id="${r.id}" style="cursor:pointer">
            <b>${esc(r.item)}</b>
            <span>حتى ${fmt(r.maxPrice)} ريال · ${r.hood}${r.cat ? ' · ' + catById(r.cat).name : ''}</span><br>
            <span class="match">${n ? `${n} إعلان مطابق الحين ←` : 'يراقب الإعلانات الجديدة…'}</span>
          </div>
          <button class="del" data-action="radar-del" data-id="${r.id}" aria-label="حذف">${icon('trash', 'sm')}</button>
        </div>`;
      }).join('') : '<div class="empty"><div class="e">🎯</div>ما عندك طلبات رادار.<br>فعّل رادار وخلّ الإعلانات تجيك.</div>');
  } else {
    body = favs.length ? `<div class="grid">${favs.map(cardHTML).join('')}</div>` : '<div class="empty"><div class="e">🤍</div>ما عندك مفضلة للحين.<br>اضغط القلب على أي إعلان.</div>';
  }
  $('#screen').innerHTML = `
    <div class="s-head"><h1>حسابي</h1></div>
    <div class="profile-card">
      <div class="p-top">${avaHTML(USER.name)}<div><h2>${USER.name}</h2><p>⭐ ${USER.rating} · عضو منذ ${USER.since} · حي ${S.hood}</p></div></div>
      <div class="stats">
        <div class="stat"><b>${act.length}</b><span>إعلانات نشطة</span></div>
        <div class="stat"><b>${sold.length}</b><span>تم البيع</span></div>
        <div class="stat"><b>${S.myRadars.length}</b><span>رادارات</span></div>
      </div>
    </div>
    <div class="seg two ptabs" style="grid-template-columns:1fr 1fr 1fr">
      <button data-action="ptab" data-v="listings" class="${t === 'listings' ? 'on' : ''}">📦 إعلاناتي</button>
      <button data-action="ptab" data-v="radar" class="${t === 'radar' ? 'on' : ''}">🎯 الرادار</button>
      <button data-action="ptab" data-v="favs" class="${t === 'favs' ? 'on' : ''}">🤍 المفضلة</button>
    </div>
    ${body}
    <button class="reset" data-action="reset">إعادة ضبط البيانات التجريبية</button>
  `;
}

function mineHTML(l) {
  const conf = isConfirmed(l);
  return `<div class="mine">
    <div class="mine-top" data-action="open" data-id="${l.id}">${thumbHTML(l)}</div>
      <div class="row-body">
        <h3 style="font-size:14px">${esc(l.title)}</h3>
        <div class="price">${fmt(l.price)} <small>ريال · ${l.priceType === 'negotiable' ? 'على السوم' : 'نهائي'}</small></div>
        <div class="meta">${icon('eye', 'xs')} ${l.views} مشاهدة · ${timeAgo(l.postedAt)} ${l.status === 'sold' ? '<span class="sold-tag">تم البيع</span>' : ''}</div>
      </div>
    </div>
    ${l.status === 'active' ? `<div class="mine-actions">
      <button class="btn ok ${conf ? 'done' : ''}" data-action="confirm" data-id="${l.id}">${conf ? 'مؤكد اليوم ✓' : 'تأكيد التوفر اليوم ✓'}</button>
      <button class="btn sold" data-action="sold" data-id="${l.id}">تم البيع — أرشفة</button>
    </div>` : `<div class="mine-actions" style="grid-template-columns:1fr"><button class="btn light" data-action="relist" data-id="${l.id}">↺ إعادة نشر</button></div>`}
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
    const c = catById(l.cat);
    const b = priceBadge(l);
    const [fa, fb] = fairRange(l.market);
    const lo = l.market * 0.6, hi = l.market * 1.35;
    const pos = v => clamp(((v - lo) / (hi - lo)) * 100, 2, 98).toFixed(1);
    const diff = Math.round((1 - l.price / l.market) * 100);
    const similar = active().filter(x => x.cat === l.cat && x.id !== l.id).sort((a, b2) => dist(a) - dist(b2)).slice(0, 6);
    const scrollTop = $('.ov-scroll', o.el)?.scrollTop || 0;
    const waText = encodeURIComponent(`السلام عليكم، بخصوص إعلانك في تطبيق سوق: ${l.title} (${fmt(l.price)} ريال)`);
    const waNum = '966' + l.seller.phone.replace(/^0/, '');
    o.el.innerHTML = `
      <div class="ov-scroll">
        <div class="d-hero" style="background:${c.grad}">
          ${l.photos?.length ? `<img src="${l.photos[0]}" alt="">` : `<span class="thumb-emoji">${l.emoji || c.emoji}</span>`}
          <div class="d-hero-bar">
            <button class="round" data-action="back" aria-label="رجوع">${icon('back')}</button>
            <div style="display:flex;gap:8px">
              <button class="round" data-action="share" data-id="${l.id}" aria-label="مشاركة">${icon('share')}</button>
              <button class="round fav-d" data-action="fav" data-id="${l.id}" aria-label="مفضلة" style="color:${S.favorites.includes(l.id) ? 'var(--hot)' : 'inherit'}">${icon('heart').replace('<svg', `<svg style="fill:${S.favorites.includes(l.id) ? 'var(--hot)' : 'none'}"`)}</button>
            </div>
          </div>
          ${l.photos?.length > 1 ? `<div class="d-dots">${l.photos.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
        </div>
        <div class="d-body">
          <div class="d-price"><div class="price">${fmt(l.price)} <small>ريال</small></div><span class="pill ${b.cls}" style="font-size:12.5px;padding:6px 12px">${b.text}</span></div>
          <h1 class="d-title">${esc(l.title)}</h1>
          <div class="d-tags">
            ${isConfirmed(l) ? '<span class="pill ok">متوفر ومؤكد اليوم ✓</span>' : ''}
            ${l.status === 'sold' ? '<span class="pill">تم البيع</span>' : ''}
            <span class="pill">${l.priceType === 'negotiable' ? '🤝 على السوم' : '🔒 سعر نهائي'}</span>
            <span class="pill">${l.condition}</span>
            <span class="pill">${c.emoji} ${c.name}</span>
          </div>
          <div class="d-meta">
            <span>${icon('pin', 'xs')} ${l.hood} · <b style="color:var(--green-d)">${kmTxt(l)} كم عنك</b></span>
            <span>${icon('clock', 'xs')} ${timeAgo(l.postedAt)}</span>
            <span>${icon('eye', 'xs')} ${l.views}</span>
          </div>

          <div class="d-sec">
            <h4>📊 مؤشر السعر العادل</h4>
            <div class="fair" style="padding:0;background:none">
              <div class="fair-top"><span>النطاق العادل لهذه السلعة</span><b>${fmt(fa)} – ${fmt(fb)} ريال</b></div>
              <div class="fair-bar"><span class="zone" style="right:${pos(fa)}%;left:${100 - pos(fb)}%"></span><i style="right:${pos(l.price)}%"></i></div>
              <div class="fair-legend"><span>أرخص</span><span>متوسط السوق ${fmt(l.market)}</span><span>أغلى</span></div>
              <p class="fair-msg ${b.cls}">${b.cls === 'hot' ? `🔥 أقل من سعر السوق بـ ${diff}% — فرصة لا تفوتك` : b.cls === 'fair' ? '✓ السعر ضمن النطاق العادل للسوق' : `أعلى من متوسط السوق بـ ${-diff}% — جرّب تسوم`}</p>
            </div>
          </div>

          <div class="d-sec">
            <h4>التفاصيل</h4>
            <div class="info-grid">
              <div><span>القسم</span><b>${c.name}</b></div>
              <div><span>الحالة</span><b>${l.condition}</b></div>
              <div><span>الحي</span><b>${l.hood}، الرياض</b></div>
              <div><span>المسافة</span><b>${kmTxt(l)} كم</b></div>
            </div>
            <p style="margin-top:12px">${esc(l.desc)}</p>
          </div>

          <div class="d-sec">
            <div class="seller">${avaHTML(l.seller.name)}
              <div style="flex:1"><b>${esc(l.seller.name)}${l.mine ? ' (أنت)' : ''}</b><span>⭐ ${l.seller.rating} · يرد عادة خلال ساعة · هوية موثقة ✓</span></div>
            </div>
          </div>

          <div class="d-sec">
            <h4>📍 الموقع التقريبي</h4>
            <p>حي ${l.hood}، الرياض — يبعد <b>${kmTxt(l)} كم</b> عن موقعك (حي ${S.hood})</p>
            <button class="btn light block" style="margin-top:10px" data-action="nearby" data-focus="${l.id}">${icon('map', 'sm')} عرض على الخريطة</button>
          </div>

          ${similar.length ? `<div class="sec-head" style="padding:18px 0 0"><h2 style="font-size:16px">إعلانات مشابهة قريبة</h2></div><div class="hscroll" style="margin:8px -18px 0;padding:2px 18px 6px">${similar.map(miniHTML).join('')}</div>` : ''}
        </div>
      </div>
      <div class="d-bar">
        ${l.mine ? (l.status === 'active' ? `<div class="mine-actions" style="margin:0">
            <button class="btn ok ${isConfirmed(l) ? 'done' : ''}" data-action="confirm" data-id="${l.id}">${isConfirmed(l) ? 'مؤكد اليوم ✓' : 'تأكيد التوفر اليوم ✓'}</button>
            <button class="btn sold" data-action="sold" data-id="${l.id}">تم البيع — أرشفة</button></div>`
          : `<button class="btn light block" data-action="relist" data-id="${l.id}">↺ إعادة نشر الإعلان</button>`) : `
          ${l.priceType === 'negotiable' ? `<div class="offer-strip"><span>🤝 السعر قابل للسوم</span><button class="btn sm" data-action="offer" data-id="${l.id}">قدّم سومك</button></div>` : ''}
          <div class="row3">
            <button class="btn green" data-action="chat-start" data-id="${l.id}">${icon('chat', 'sm')} محادثة</button>
            <a class="btn wa" href="https://wa.me/${waNum}?text=${waText}" target="_blank" rel="noopener">${icon('wa', 'sm')} واتساب</a>
            <a class="btn" href="tel:${l.seller.phone}">${icon('phone', 'sm')} اتصال</a>
          </div>`}
      </div>`;
    $('.ov-scroll', o.el).scrollTop = scrollTop;
  },
  refresh(o) { this.render(o); },
};

function openOfferSheet(id) {
  const l = findL(id);
  openSheet(`<h3>🤝 قدّم سومك</h3>
    <p class="sub">السعر المطلوب ${fmt(l.price)} ريال — البائع حدّد أقل سوم يقبله (سري).</p>
    <form data-form="offer" data-id="${l.id}">
      <div class="field"><div class="price-input"><input class="input" name="v" type="number" inputmode="numeric" required value="${Math.round(l.price * 0.93 / 50) * 50}"><span>ريال</span></div></div>
      <div class="seg" style="margin-bottom:14px">${[0.9, 0.93, 0.96].map(p => `<button type="button" data-set="${Math.round(l.price * p / 50) * 50}">${fmt(Math.round(l.price * p / 50) * 50)}</button>`).join('')}</div>
      <button class="btn green block">إرسال السوم للبائع</button>
    </form>`, {
    onMount(sh) { $$('[data-set]', sh).forEach(b => b.addEventListener('click', () => { $('input[name=v]', sh).value = b.dataset.set; })); },
  });
}

function submitOffer(id, v) {
  const l = findL(id);
  if (!v) return;
  closeSheet();
  if (v >= l.minOffer) {
    toast('✅ سومك ضمن المقبول — أرسلناه للبائع');
  } else {
    toast('سومك أقل من الحد المقبول عند البائع — جرّب سوم أعلى 🙏');
    return;
  }
  const c = startChat(id);
  setTimeout(() => { const o = overlays.at(-1); if (o?.type === 'chat') OVR.chat.send(o, `أسوم بـ ${fmt(v)} ريال`); }, 350);
}

/* =========================================================
   البحث + القرب الجغرافي + الخريطة الحية
   ========================================================= */
const RADII = [2, 5, 10];

function searchFilter(q) {
  const text = (q || '').trim();
  if (!text) return () => true;
  const cat = detectCat(text);
  const hood = detectHood(text);
  const maxP = extractPrice(text)?.value;
  const kws = keywords(text, maxP);
  return l => {
    if (cat && l.cat !== cat) return false;
    if (hood && l.hood !== hood) return false;
    if (maxP && l.price > maxP * 1.03) return false;
    if (kws.length) {
      const hay = norm(l.title + ' ' + l.desc + ' ' + catById(l.cat).name);
      const hit = kws.filter(k => hay.includes(k)).length;
      if (hit / kws.length < 0.5) return false;
    }
    return true;
  };
}

function openSearch(q) { openOverlay('search', { q, radius: 0, sort: /قريب|جنبي|مني/.test(q || '') ? 'near' : 'deal' }); }

OVR.search = {
  render(o) {
    const d = o.data;
    o.el.innerHTML = `
      <div class="ov-head">
        <button class="round" data-action="back" aria-label="رجوع">${icon('back')}</button>
        <form class="ov-search" data-form="search">${icon('search', 'sm')}<input name="q" value="${esc(d.q || '')}" placeholder="ابحث…" autocomplete="off" enterkeyhint="search"></form>
      </div>
      <div class="filters" id="sFilters"></div>
      <div class="res-count" id="sCount"></div>
      <div class="ov-scroll"><div class="rows" id="sRows" style="padding-bottom:90px"></div></div>
      <button class="btn fab" data-action="nearby" data-q="${esc(d.q || '')}">${icon('map', 'sm')} عرض على الخريطة</button>`;
    this.refresh(o);
  },
  refresh(o) {
    const d = o.data;
    const f = searchFilter(d.q);
    let res = active().filter(f).filter(l => !d.radius || dist(l) <= d.radius);
    const sorters = { near: (a, b) => dist(a) - dist(b), cheap: (a, b) => a.price - b.price, deal: (a, b) => (a.price / a.market) - (b.price / b.market), new: (a, b) => b.postedAt - a.postedAt };
    res.sort(sorters[d.sort]);
    $('#sFilters', o.el).innerHTML =
      [[0, 'كل المسافات'], ...RADII.map(r => [r, `خلال ${r} كم`])].map(([r, t]) => `<button class="chip sm ${d.radius === r ? 'on' : ''}" data-action="s-radius" data-v="${r}">📍 ${t}</button>`).join('') +
      [['deal', 'أفضل صفقة'], ['near', 'الأقرب'], ['cheap', 'الأرخص'], ['new', 'الأحدث']].map(([k, t]) => `<button class="chip sm ${d.sort === k ? 'on' : ''}" data-action="s-sort" data-v="${k}">${t}</button>`).join('');
    $('#sCount', o.el).textContent = `${res.length} نتيجة${d.q ? ` لـ «${d.q}»` : ''}${d.radius ? ` خلال ${d.radius} كم من حي ${S.hood}` : ''}`;
    $('#sRows', o.el).innerHTML = res.map(l => rowHTML(l)).join('') || `<div class="empty"><div class="e">🔍</div>ما لقينا نتائج.<br><button class="link" data-action="radar-open" data-item="${esc(d.q || '')}">فعّل رادار الطلب لهذا البحث 🎯</button></div>`;
  },
};

OVR.nearby = {
  render(o) {
    const d = o.data;
    if (d.radius == null) d.radius = ui.radius;
    if (d.mode == null) d.mode = 'map';
    o.el.innerHTML = `
      <div class="ov-head">
        <button class="round" data-action="back" aria-label="رجوع">${icon('back')}</button>
        <h2>الخريطة الحية${d.q ? ` · «${esc(d.q)}»` : ''}</h2>
        <div class="seg two" style="width:150px;padding:3px">
          <button data-action="nb-mode" data-v="map" class="${d.mode === 'map' ? 'on' : ''}" style="padding:7px 4px">${icon('map', 'xs')} خريطة</button>
          <button data-action="nb-mode" data-v="list" class="${d.mode === 'list' ? 'on' : ''}" style="padding:7px 4px">${icon('list', 'xs')} قائمة</button>
        </div>
      </div>
      <div class="dist-panel">
        <div class="dist-top"><span>📍 حول حي ${S.hood}</span><span id="nbCount"></span></div>
        <input class="range" id="nbRange" type="range" min="0" max="${RADII.length - 1}" step="1" value="${RADII.indexOf(d.radius)}" aria-label="المسافة">
        <div class="range-labels" id="nbLabels">${RADII.map(r => `<span data-r="${r}">${r} كم</span>`).join('')}</div>
      </div>
      <div class="map-wrap" style="${d.mode === 'list' ? 'display:none' : ''}"><div class="map-el" id="map-${o.data.uid = o.data.uid || uid()}" dir="ltr"></div></div>
      <div class="carousel" id="nbCar" style="${d.mode === 'list' ? 'display:none' : ''}"></div>
      <div class="list-mode" id="nbList" style="${d.mode === 'map' ? 'display:none' : ''}"><div class="rows" id="nbRows"></div></div>`;
    $('#nbRange', o.el).addEventListener('input', e => { d.radius = RADII[+e.target.value]; ui.radius = d.radius; this.update(o, true); });
    this.initMap(o);
    this.update(o, true);
  },
  initMap(o) {
    o.destroy?.();
    const el = $('.map-el', o.el);
    const c = here();
    if (window.L) {
      try {
        const map = L.map(el, { zoomControl: false, attributionControl: true }).setView([c.lat, c.lng], 13);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '© OpenStreetMap',
        }).addTo(map);
        L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: null }), interactive: false, zIndexOffset: -10 }).addTo(map);
        o.circle = L.circle([c.lat, c.lng], { radius: 1000, color: '#12a150', weight: 1.5, fillColor: '#12a150', fillOpacity: .07 }).addTo(map);
        o.layer = L.layerGroup().addTo(map);
        o.map = map;
        o.destroy = () => { try { map.remove(); } catch { } o.map = null; };
        setTimeout(() => { if (o.map) { map.invalidateSize(); this.fit(o); } }, 350);
        return;
      } catch { /* fallback below */ }
    }
    o.map = null;
  },
  fit(o) {
    if (o.map && o.circle) o.map.fitBounds(o.circle.getBounds(), { padding: [16, 16] });
  },
  filtered(o) {
    const f = searchFilter(o.data.q);
    return active().filter(f).filter(l => dist(l) <= o.data.radius).sort((a, b) => dist(a) - dist(b));
  },
  update(o, refit) {
    const d = o.data;
    const res = this.filtered(o);
    $('#nbCount', o.el).innerHTML = `<b>${res.length}</b> إعلان خلال <b>${d.radius} كم</b>`;
    $$('#nbLabels span', o.el).forEach(s => s.classList.toggle('on', +s.dataset.r === d.radius));
    const empty = `<div class="empty" style="padding:16px;width:100%"><div class="e">🗺️</div>ما فيه إعلانات خلال ${d.radius} كم — وسّع المسافة</div>`;
    $('#nbCar', o.el).innerHTML = res.map(l => rowHTML(l)).join('') || empty;
    $('#nbRows', o.el).innerHTML = res.map(l => rowHTML(l)).join('') || empty;
    $$('#nbCar .row', o.el).forEach((r, i) => { r.dataset.idx = i; });

    if (o.map) {
      o.circle.setRadius(d.radius * 1000);
      o.circle.setLatLng([here().lat, here().lng]);
      o.layer.clearLayers();
      o.markers = {};
      res.forEach(l => {
        const b = priceBadge(l);
        const m = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin ${b.cls}" data-id="${l.id}">${shortPrice(l.price)}</div>`, iconSize: null }) });
        m.on('click', () => this.select(o, l.id, true));
        m.addTo(o.layer);
        o.markers[l.id] = m;
      });
      if (refit) this.fit(o);
    } else {
      // خريطة احتياطية مبسطة في حال تعذّر تحميل Leaflet
      const el = $('.map-el', o.el);
      const R = d.radius, c = here();
      const W = el.clientWidth || 360, H = el.clientHeight || 300, rad = Math.min(W, H) * 0.42;
      el.innerHTML = `<div class="fake-map"><div class="fake-ring" style="left:50%;top:50%;width:${rad * 2}px;height:${rad * 2}px"></div>
        <div class="fake-pin me-pin" style="left:50%;top:50%"><span></span></div>
        ${res.map(l => {
          const dx = (l.lng - c.lng) * 101.2, dy = (l.lat - c.lat) * 111.2;
          return `<div class="fake-pin" style="left:${W / 2 + dx / R * rad}px;top:${H / 2 - dy / R * rad}px"><div class="mpin ${priceBadge(l).cls}" data-id="${l.id}" data-action="pin">${shortPrice(l.price)}</div></div>`;
        }).join('')}</div>`;
    }
    if (o.data.focus) { const id = o.data.focus; o.data.focus = null; setTimeout(() => this.select(o, id, true), 400); }
  },
  select(o, id, scroll) {
    $$('.mpin', o.el).forEach(p => p.classList.toggle('sel', +p.dataset.id === +id));
    const card = $(`#nbCar .row[data-id="${id}"]`, o.el);
    $$('#nbCar .row', o.el).forEach(r => r.classList.toggle('sel', r === card));
    if (card && scroll) card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    const l = findL(id);
    if (o.map && l) o.map.panTo([l.lat, l.lng], { animate: true });
  },
  refresh(o) { this.update(o, false); },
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
  const html = `<h3>🔔 الإشعارات</h3><p class="sub">تنبيهات الرادار والأسعار والرسائل</p>
    ${S.notifications.length ? S.notifications.map(n => `<button class="notif ${n.read ? '' : 'unread'}" data-action="notif" data-id="${n.listingId || ''}"><span class="e">${n.icon}</span><span><p>${esc(n.text)}</p><span>${timeAgo(n.t)}</span></span></button>`).join('') : '<div class="empty">ما فيه إشعارات</div>'}`;
  openSheet(html);
  S.notifications.forEach(n => { n.read = true; });
  save();
  renderTab();
}

/* =========================================================
   الأحداث (Event delegation)
   ========================================================= */
const ACTIONS = {
  tab: (d) => setTab(d.tab),
  open: (d) => { closeSheet(true); openOverlay('details', { id: +d.id }); },
  back: () => closeOverlay(),
  'close-sheet': () => closeSheet(),
  fav: (d) => {
    const id = +d.id; const i = S.favorites.indexOf(id);
    if (i >= 0) { S.favorites.splice(i, 1); toast('أُزيل من المفضلة'); } else { S.favorites.push(id); toast('أُضيف للمفضلة 🤍'); }
    save(); refreshAll();
  },
  cat: (d) => { ui.cat = d.cat; renderHome(); },
  'pick-hood': () => openHoodPicker(),
  'set-hood': (d) => { S.hood = d.v; save(); closeSheet(); refreshAll(); overlays.forEach(o => { if (o.type === 'nearby') { OVR.nearby.render(o); } }); toast(`📍 موقعك الحين: حي ${d.v}، الرياض`); },
  notifs: () => openNotifs(),
  notif: (d) => { closeSheet(true); if (d.id) openOverlay('details', { id: +d.id }); },
  voice: (d) => openVoice(d.mode),
  nearby: (d) => openOverlay('nearby', { q: d.q || '', focus: d.focus ? +d.focus : null, radius: d.focus ? RADII.find(r => r >= dist(findL(d.focus))) || 10 : ui.radius }),
  'nb-mode': (d) => {
    const o = overlays.at(-1); o.data.mode = d.v;
    $$('[data-action="nb-mode"]', o.el).forEach(b => b.classList.toggle('on', b.dataset.v === d.v));
    $('.map-wrap', o.el).style.display = d.v === 'map' ? '' : 'none';
    $('#nbCar', o.el).style.display = d.v === 'map' ? '' : 'none';
    $('#nbList', o.el).style.display = d.v === 'list' ? '' : 'none';
    if (d.v === 'map' && o.map) setTimeout(() => { o.map.invalidateSize(); OVR.nearby.fit(o); }, 50);
  },
  pin: (d) => { const o = overlays.at(-1); if (o?.type === 'nearby') OVR.nearby.select(o, +d.id, true); },
  's-radius': (d) => { const o = overlays.at(-1); o.data.radius = +d.v; OVR.search.refresh(o); },
  's-sort': (d) => { const o = overlays.at(-1); o.data.sort = d.v; OVR.search.refresh(o); },
  'chat-start': (d) => startChat(+d.id),
  'open-chat': (d) => openOverlay('chat', { id: d.id }),
  'quick-msg': (d) => { const o = overlays.at(-1); if (o?.type === 'chat') OVR.chat.send(o, d.text); },
  offer: (d) => openOfferSheet(+d.id),
  share: (d) => {
    const l = findL(d.id); const text = `${l.title} — ${fmt(l.price)} ريال على تطبيق سوق`;
    if (navigator.share) navigator.share({ title: 'سوق', text }).catch(() => { });
    else navigator.clipboard?.writeText(text).then(() => toast('تم نسخ تفاصيل الإعلان 📋'), () => toast(text));
  },
  confirm: (d) => { const l = findL(d.id); l.confirmed = todayStr(); save(); refreshAll(); toast('✓ تم تأكيد التوفر اليوم — يظهر الإعلان بشارة «متوفر ومؤكد اليوم»'); },
  sold: (d) => { const l = findL(d.id); l.status = 'sold'; save(); refreshAll(); toast('🎉 مبروك البيع! تمت أرشفة الإعلان'); },
  relist: (d) => { const l = findL(d.id); l.status = 'active'; l.postedAt = Date.now(); l.confirmed = todayStr(); save(); refreshAll(); toast('↺ تمت إعادة نشر الإعلان'); },
  ptab: (d) => { ui.profileTab = d.v; renderProfile(); },
  'radar-open': (d) => openRadarSheet({ item: d.item, cat: d.cat, max: d.max, hood: d.hood }),
  'radar-del': (d) => { S.myRadars = S.myRadars.filter(r => r.id !== d.id); save(); renderProfile(); toast('تم حذف الرادار'); },
  'radar-view': (d) => {
    const r = S.myRadars.find(x => x.id === d.id);
    openOverlay('search', { q: `${r.item} تحت ${r.maxPrice}${r.hood !== 'أي حي' ? ' في ' + r.hood : ''}`, radius: 0, sort: 'deal' });
  },
  'radar-contact': (d) => {
    closeSheet(true);
    const c = startChat(+d.id, d.buyer);
    if (!c.messages.length) {
      const l = findL(d.id);
      c.messages.push({ from: 'them', text: `هلا والله، شفت إعلانك «${l.title}» وأنا أدور عليه بالضبط! متوفر؟ 🙌`, t: Date.now() });
      save();
      const o = overlays.at(-1); if (o?.type === 'chat') OVR.chat.renderMsgs(o);
    }
  },
  'as-chip': (d) => assistantSend(d.text),
  extract: () => runExtraction($('#quickText')?.value),
  example: (d) => { ui.draft.raw = d.text; const t = $('#quickText'); if (t) t.value = d.text; runExtraction(d.text); },
  'd-cat': (d) => { ui.draft.cat = d.v; renderAdd(); },
  'd-cond': (d) => { ui.draft.condition = d.v; renderAdd(); },
  'd-ptype': (d) => {
    ui.draft.priceType = d.v;
    if (d.v === 'negotiable' && !ui.draft.minOffer && ui.draft.price) ui.draft.minOffer = Math.round(ui.draft.price * 0.92 / 50) * 50;
    renderAdd();
  },
  'photo-rm': (d) => { ui.draft.photos.splice(+d.i, 1); renderAdd(); },
  publish: () => publish(),
  reset: () => {
    if (!confirm('إعادة ضبط كل البيانات التجريبية؟ (إعلاناتك ورسائلك المضافة تنحذف)')) return;
    localStorage.removeItem(STORE_KEY); S = seedState(); ui.assistant = []; ui.draft = null; save(); setTab('home'); toast('تمت إعادة الضبط');
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]');
  if (!t || t.tagName === 'A') return;
  const fn = ACTIONS[t.dataset.action];
  if (fn) { e.preventDefault(); fn(t.dataset, t, e); }
});

document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  switch (f.dataset.form) {
    case 'home-search': { const q = fd.get('q').trim(); if (q) openSearch(q); break; }
    case 'search': { const o = overlays.at(-1); o.data.q = fd.get('q').trim(); OVR.search.refresh(o); $('.fab', o.el).dataset.q = o.data.q; f.querySelector('input').blur(); break; }
    case 'assistant': { const inp = f.querySelector('input'); assistantSend(inp.value); inp.value = ''; break; }
    case 'chat': { const o = overlays.at(-1); const inp = f.querySelector('input'); OVR.chat.send(o, inp.value); inp.value = ''; break; }
    case 'radar': saveRadar(fd); break;
    case 'offer': submitOffer(+f.dataset.id, +fd.get('v')); break;
  }
});

/* ───────── Boot ───────── */
$$('.tabbar .ti').forEach(s => { s.innerHTML = icon(s.dataset.icon); });
renderTab();
