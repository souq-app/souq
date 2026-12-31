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
// A saved or listed neighbourhood can be missing from HOODS (renamed in a data update, a GPS name we don't list,
// a corrupt save). Never let that crash rendering: fall back to the default neighbourhood / the listing's own hood.
const FALLBACK_HOOD = 'العقيق';
const hasLL = p => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng);
const here = () => (hasLL(HOODS[S.hood]) ? HOODS[S.hood] : HOODS[FALLBACK_HOOD] || Object.values(HOODS).find(hasLL));
const dist = l => { const p = hasLL(l) ? l : HOODS[l?.hood]; const h = here(); return hasLL(p) && hasLL(h) ? haversine(h, p) : Infinity; };
const kmTxt = l => { const d = dist(l); return !Number.isFinite(d) ? '—' : d < 10 ? d.toFixed(1) : Math.round(d); };

function timeAgo(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return m <= 1 ? 'الآن' : `منذ ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : h <= 10 ? `منذ ${h} ساعات` : `منذ ${h} ساعة`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? 'منذ يوم' : d === 2 ? 'منذ يومين' : `منذ ${d} أيام`;
  if (d < 30) { const w = Math.round(d / 7); return w === 1 ? 'منذ أسبوع' : w === 2 ? 'منذ أسبوعين' : `منذ ${w} أسابيع`; }
  if (d < 365) { const mo = Math.round(d / 30); return mo === 1 ? 'منذ شهر' : mo === 2 ? 'منذ شهرين' : mo <= 10 ? `منذ ${mo} شهور` : `منذ ${mo} شهر`; }
  const y = Math.round(d / 365); return y === 1 ? 'منذ سنة' : y === 2 ? 'منذ سنتين' : `منذ ${y} سنوات`;
}
const XS = () => (IS_EN ? 1 : -1); // اتجاه scrollLeft (RTL سالب)
const clock = ts => new Date(ts).toLocaleTimeString(IS_EN ? 'en-US' : 'ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });

const AVA_COLORS = ['#d4f53c', '#7dd3fc', '#fda4af', '#c4b5fd', '#fdba74', '#86efac', '#e5e7eb'];
const avaColor = name => AVA_COLORS[[...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVA_COLORS.length];
const myPhoto = name => (name === USER.name && typeof S !== 'undefined' && S?.account?.photo) || null;
const avaHTML = (name, cls = '', online = false) => name === 'دعم سوق' ? `<span class="ava sup ${cls}">S</span>` : myPhoto(name) ? `<span class="ava has-img ${cls}"><img src="${myPhoto(name)}" alt="">${online ? '<i class="on"></i>' : ''}</span>` : `<span class="ava ${cls}" style="background:${avaColor(name)}">${esc([...String(T(name)).replace(/^(Abu|Umm)\s+/, '').replace(/^(أبو|أم|ابو|ام)\s+/, '')][0] || '؟')}${online ? '<i class="on"></i>' : ''}</span>`;

/* ───────── Icons ───────── */
const ICONS = {
  compare: '<rect x="3" y="4" width="7" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="4" width="7" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>',
  fontsize: '<path d="M4 7V5h16v2M9 19h6M12 5v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  spark: '<g transform="translate(-1.75 0.35)"><path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></g>', // optically centred (the small star pulls the shape right)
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
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/>',
  more: '<circle cx="12" cy="5.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  reply: '<path d="M10 8 5 12.5l5 4.5"/><path d="M5 12.5h9a5 5 0 0 1 5 5V19"/>',
  flag: '<path d="M5 21V4.5"/><path d="M5 4.5c2.2-1.4 4.4-1.4 6.6 0s4.4 1.4 6.6 0v8.4c-2.2 1.4-4.4 1.4-6.6 0s-4.4-1.4-6.6 0"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  type: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7S5 17.5 4 15l-1.2-3a1.5 1.5 0 0 1 2.6-1.4L8 13"/>',
  badge: '<path d="M12 3l2.4 1.8 3-.2.8 2.9 2.5 1.6-1.1 2.9 1.1 2.9-2.5 1.6-.8 2.9-3-.2L12 21l-2.4-1.8-3 .2-.8-2.9-2.5-1.6 1.1-2.9-1.1-2.9 2.5-1.6.8-2.9 3 .2z"/><path d="m9 12 2 2 4-4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  zoom: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.6 6.6A17 17 0 0 0 2.5 12S6 18 12 18a9.5 9.5 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
};
Object.assign(ICONS, ICONS_EXTRA);
// The Souq logo, drawn in one place only: souqMark() is the S alone, souqLogo() is the S with SOUQ beside it. Its colour is the text colour.
const SOUQ_MARK = '<path fill="currentColor" fill-rule="evenodd" d="M-49.267 -153.712L100.145 -153.715A26 26 0 0 1 118.127 -108.937L49.820 -43.528A15 15 0 0 0 58.567 -17.780A86 86 0 0 1 49.267 153.712L-100.145 153.715A26 26 0 0 1 -118.127 108.937L-49.820 43.528A15 15 0 0 0 -58.567 17.780A86 86 0 0 1 -49.267 -153.712ZM-21.331 -69.697A130.08 130.08 0 0 0 59.747 41.752A28 28 0 1 1 21.331 69.697A130.08 130.08 0 0 0 -59.747 -41.752A28 28 0 1 1 -21.331 -69.697Z"/>';
const SOUQ_WORD = '<path fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" d="M79 17C71 6 57 0 41 0C18 0 3 11 3 27C3 44 20 48 42 51C65 54 82 59 82 75C82 91 65 100 42 100C22 100 7 93 0 81M175 0A50 50 0 1 0 175 100A50 50 0 1 0 175 0M267 0V57A43 43 0 0 0 353 57V0M445 0A50 50 0 1 0 445 100A50 50 0 1 0 445 0M457 64L497 104"/>';
const souqMark = () => `<svg class="souq-mark" viewBox="-190 -190 380 380" role="img" aria-label="سوق">${SOUQ_MARK}</svg>`;
const souqLogo = () => `<svg class="souq-logo" viewBox="0 0 128 35" role="img" aria-label="سوق SOUQ"><g transform="translate(15 17.5) scale(.1)">${SOUQ_MARK}</g><g transform="translate(40 8.9) scale(.172)">${SOUQ_WORD}</g></svg>`;
// The pulse in the header logo: every few seconds two beats cross between the two dots inside the S. Rests while the app is hidden, and is off for people who asked for less motion.
(() => {
  const BODY = SOUQ_MARK.match(/ d="([^Z]+Z)/)[1], FULL = SOUQ_MARK.match(/ d="([^"]+)"/)[1], REST = 4000, BEAT = 1100, SETTLE = 500, AX = 83.738, DOT = 28, COS = Math.cos(.94184), SIN = Math.sin(.94184);
  const ease = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, ball = (x, c, r) => Math.sqrt(Math.max(0, r * r - (x - c) ** 2));
  // the cut-out (two dots, their line and the beats) is one outline: its half-width at every point along the axis
  const cut = (beat, dot) => {
    const end = AX + dot, up = [], down = [], p = beat < 1 ? AX * Math.cos(Math.PI * (beat * .65 + ease(beat) * .35)) : AX;
    for (let i = 0; i <= 120; i++) {
      const x = -end * Math.cos(Math.PI * i / 120), w = Math.max(Math.abs(x) < 68.906 ? 134.083 - Math.sqrt(130.083 ** 2 - x * x) : 0, ball(Math.abs(x), AX, dot), ball(Math.abs(x), Math.abs(p), 24));
      up.push((x * COS - w * SIN).toFixed(1) + ' ' + (x * SIN + w * COS).toFixed(1)); down.unshift((x * COS + w * SIN).toFixed(1) + ' ' + (x * SIN - w * COS).toFixed(1));
    }
    return BODY + 'M' + up.concat(down).join('L') + 'Z';
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), paint = d => document.querySelectorAll('.appbar .souq-logo path[fill], .dk-logo .souq-logo path[fill]').forEach(p => { if (p.getAttribute('fill') !== 'none') p.setAttribute('d', d); });
  const beat = () => {
    if (document.hidden || calm.matches || document.documentElement.classList.contains('opening')) return setTimeout(beat, REST);
    const t0 = performance.now(), step = now => {
      const t = Math.max(0, now - t0), late = (t - BEAT + 120) / 1000;
      if (t >= BEAT + SETTLE) { paint(FULL); return setTimeout(beat, REST); }
      paint(cut(t / BEAT, DOT * (1 + (late > 0 ? .3 * Math.exp(-7 * late) * Math.sin(16 * late) : 0)))); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  setTimeout(beat, REST);
})();
const icon = (n, cls = '') => { if (IS_EN && (n === 'back' || n === 'chevL')) n = n === 'back' ? 'chevL' : 'back'; return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`; };
const CAT_ICON = { phones: 'mobile', cars: 'car', furniture: 'sofa', watches: 'watch', ...CAT_ICON_EXTRA };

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
      { id: 'n1', icon: '🎯', text: 'تنبيهك «آيفون جديد» لقى إعلان في العقيق بـ 3,900 ر.س', t: now - 2 * H, read: false, listingId: 1 },
      { id: 'n2', icon: '🔄', text: 'حدّث إعلان «طاولة طعام رخام» عشان يرجع لأول القائمة', t: now - 5 * H, read: false, listingId: 12 },
      { id: 'n3', icon: '🔥', text: 'سعر لقطة قريب منك: كنب مودرن 7 مقاعد بـ 1,800 ر.س في الياسمين', t: now - 9 * H, read: true, listingId: 11 },
    ],
    nextId: 100,
  };
}

let S;
try { S = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { S = null; }
if (!S || !S.listings) { S = seedState(); freshUser(S); } else if (S.onboarded === undefined) S.onboarded = true;
S.settings = { theme: 'dark', radarAlerts: true, msgAlerts: true, dealAlerts: true, dropAlerts: true, ...(S.settings || {}) };
S.account = { phone: null, email: null, ...(S.account || {}) };
if (S.account.name) USER.name = S.account.name;
if (S.account.since) USER.since = S.account.since;
if (S.account.phone) USER.phone = '0' + S.account.phone.replace(/^\+966/, '');
migrateV4(S); migrateV5(S); migrateV6(S); migrateV7(S); migrateV8(S); migrateV9(S); migrateV10(S); fixV10Photos(S); migrateV11(S);
if (!S.hood || !HOODS[S.hood]) S.hood = FALLBACK_HOOD; // repaired on start (all cities + GPS-saved hoods are already in HOODS here)
if (!S.v3) { [3, 9, 14].forEach(id => { const l = S.listings.find(x => x.id === id); if (l && !l.mine) l.showPhone = false; }); delete S.settings.showPhone; S.v3 = true; }
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch { toast('مساحة سوق في جوالك امتلأت — احذف صورة أو صورتين من الإعلان'); }
}

const ui = { tab: 'home', cat: 'all', profileTab: 'listings', assistant: [], draft: null, scroll: {}, seg: {}, animate: true, msgQ: '', msgF: 'all' };
// Short counts for tight spots (stats, badges): 999 · 1.2k · 98k · 1.5M · max 4 characters
const numShort = n => { n = +n || 0; if (n < 1000) return String(n); if (n < 1e4) return (Math.floor(n / 100) / 10) + "k"; if (n < 1e6) return Math.floor(n / 1000) + "k"; if (n < 1e7) return (Math.floor(n / 1e5) / 10) + "M"; return Math.min(999, Math.floor(n / 1e6)) + "M"; };

/* ───────── المظهر: ليلي / نهاري / تلقائي ───────── */
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(animate = false) {
  const mode = S.settings.theme;
  const resolved = mode === 'auto' ? (darkMQ.matches ? 'dark' : 'light') : mode;
  const root = document.documentElement;
  if (animate) { root.classList.add('theme-fade'); setTimeout(() => root.classList.remove('theme-fade'), 500); }
  root.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'light' ? '#f3f3ef' : '#0a0a0b');
}
function setTheme(mode) {
  if (S.settings.theme === mode) return;
  S.settings.theme = mode; save(); haptic(8);
  applyTheme(true);
  $$('.set-row.theme .seg button').forEach(b => b.classList.toggle('on', b.dataset.v === mode));
  layoutSegs(baseEl());
}
darkMQ.addEventListener?.('change', () => { if (S.settings.theme === 'auto') applyTheme(true); });
applyTheme();

const active = () => S.listings.filter(l => l.status === 'active');
const findL = id => S.listings.find(l => l.id === +id) || (S.movedIds?.[id] ? S.listings.find(l => l.id === +S.movedIds[id]) : undefined); // an ad gets its final number once it is uploaded; the first one still finds it
// after signing in, go on with what was asked for: waits until the name step and every window are closed
const whenFree = fn => { let n = 0; const go = () => { if (n++ > 900) return; if (isLoggedOut() || $('#onboard') || $('#sheet-root')?.children.length) return setTimeout(go, 250); fn(); }; return () => setTimeout(go, 200); };
const isConfirmed = l => l.status === 'active' && l.confirmed === todayStr();

/* ── The usual price: only from other sellers' ads of the very same thing on Souq. ──
   Fewer than USUAL_MIN of them = no usual price and no badge, never a guess or a fixed list. */
const USUAL_MIN = 3;
const isSampleAd = l => !!l && !l.cloud && !l.mine && l.id < 1000000 && l.market > 0; // the example ads that leave before the launch
const kindWords = l => l._kw && l._kwT === l.title ? l._kw : (Object.defineProperties(l, { _kw: { value: new Set(norm(String(l.title || '').replace(/ — .*/, '')).split(' ').filter(w => w.length > 1 && !STOPWORDS.has(w))), configurable: true }, _kwT: { value: l.title, configurable: true } }), l._kw);
const sizeOf = l => (norm(l.title || '').match(/(\d+)\s*(?:جيجا|gb|تيرا|tb|مقاعد|مقعد|بوصه|قدم|كيلو|مل)(?=\s|$)/) || [])[0] || '';
function sameThing(a, b) {
  if (!a || !b || a.cat !== b.cat || !(b.price > 0)) return false;
  if (a.condition && b.condition && (a.condition === 'جديد') !== (b.condition === 'جديد')) return false;
  if (a.cat === 'cars' && (!a.model || a.model !== b.model || !a.year || !b.year || Math.abs(a.year - b.year) > 1)) return false;
  if ((a.brand || '') !== (b.brand || '') || (a.model || '') !== (b.model || '')) return false;
  const sa = sizeOf(a), sb = sizeOf(b); if (sa && sb && sa !== sb) return false;
  if (a.model && ['cars', 'phones', 'games'].includes(a.cat)) return true;
  const A = kindWords(a), B = kindWords(b); if (!A.size || !B.size) return false;
  let n = 0; A.forEach(w => { if (B.has(w)) n++; });
  return n >= 2 && n / Math.min(A.size, B.size) >= 0.6;
}
// two ads that can be compared: every sub-section is the same (maker or kind, model, and the year); with none chosen, the same words in the title
const byMaker = c => /الشركة|الماركة/.test(taxoOf(c)?.level1 || '');
function sameModel(a, b) {
  if (!a || !b || a.cat !== b.cat || (a.brand || '') !== (b.brand || '') || (a.model || '') !== (b.model || '') || +(a.year || 0) !== +(b.year || 0)) return false;
  if (a.model || (a.brand && !byMaker(a.cat))) return true;
  const A = kindWords(a), B = kindWords(b); let n = 0; A.forEach(w => { if (B.has(w)) n++; });
  return n >= 2 && n / Math.min(A.size, B.size) >= 0.6;
}
// its name on the compare page: «تويوتا كامري 2021», or the item's own title when it has no model
const modelOf = l => {
  if (!l) return '';
  if (!l.model && (!l.brand || byMaker(l.cat))) return T(String(l.title || '')).split(' — ')[0];
  const b = l.brand ? brandName(l.cat, l.brand) : '', m = l.model ? modelName(l.cat, l.brand, l.model) : '';
  return (m && b && !m.includes(b) ? `${b} ${m}` : (m || b || l.title)) + (l.year ? ` ${l.year}` : '');
};
const likeAds = (l, all) => { // one ad per seller, and never two ads with the same photo
  const who = new Set([l.seller?.name].filter(Boolean)), pics = new Set((l.photos || []).slice(0, 1));
  return S.listings.filter(x => x.id !== l.id && x.status === 'active' && (all || !isSampleAd(x)) && sameThing(l, x)).sort((a, b) => a.price - b.price)
    .filter(x => { const p = x.photos?.[0]; if ((!l.mine && who.has(x.seller?.name)) || (p && pics.has(p))) return false; who.add(x.seller?.name); if (p) pics.add(p); return true; });
};
const _usual = new Map(); let _usualT = 0, _usualN = 0;
function usualPrice(l) { // { mid, lo, hi, n, ids } or null
  if (!l || !l.cat) return null;
  if (isSampleAd(l)) return { mid: l.market, lo: Math.round(l.market * 0.9 / 50) * 50, hi: Math.round(l.market * 1.08 / 50) * 50, n: 0, ids: [], sample: true };
  if (Date.now() - _usualT > 4000 || _usualN !== S.listings.length) { _usual.clear(); _usualT = Date.now(); _usualN = S.listings.length; }
  const key = l.id && !l._draft ? l.id + '|' + l.title + '|' + l.condition : null; if (key && _usual.has(key)) return _usual.get(key);
  const L = likeAds(l), p = L.map(x => x.price); let r = null;
  if (p.length >= USUAL_MIN) { const m = p.length >> 1, mid = p.length % 2 ? p[m] : Math.round((p[m - 1] + p[m]) / 2); r = { mid, lo: p[0], hi: p.at(-1), n: p.length, ids: L.map(x => x.id) }; }
  if (key) _usual.set(key, r);
  return r;
}
const judge = (price, u) => { // «لقطة» = at least 15% under the usual and not dearer than any ad like it
  if (!u) return 'none';
  if (!price || price < u.mid * 0.45) return 'odd';
  if (price <= u.mid * 0.85 && price <= u.lo) return 'hot';
  return price <= u.hi ? (price < u.lo ? 'low' : 'fair') : 'high';
};
/* A low price is «لقطة» only when nothing the seller wrote explains it. True = the ad names a fault, a car has gone far for its age or its mileage is not said,
   or a used thing has no word about its state. The fault is read with the words before it, so «بدون خدوش» is not one. */
const FLAW = /^[ولبف]*(ال)?(عطل\S*|عطلان\S*|خربان\S*|خراب|مكسور\S*|كسر|كسور|مشروخ\S*|شرخ|شروخ|مشقوق\S*|خدش|خدوش|مخدوش\S*|صدم(ه|ات|تين)|مصدوم\S*|حادث|حوادث|تشليح|غرقان\S*|غارق\S*|مقلوب\S*|عيب|عيوب|تسريب|تهريب|مهترئ\S*|ممزق\S*|تالف\S*|سمكره|صدا|broken|cracked|crack|scratch(es|ed)?|dents?|dented|faulty|damaged?|accidents?)$/;
function priceHasReason(l) {
  if (!l || l.condition === 'جديد') return false;
  const own = String(l.desc || '').trim(); if (own.length < 12 && !l.year) return true;
  const t = (l.title + ' . ' + own).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  if (/(ما|لا|مو|غير) ?(ت|ي)?(شتغل|عمل|شحن|فتح)(?![ء-ي])|(?<![ء-ي])(ت|ي)?حتاج(ه)?\s+(الي |ل)?\S*(صيانه|تصليح|اصلاح|تغيير|توضيب|شاشه|بطاري|رش|سمكر|مكين|قير|شغل)|لل?قطع|for parts|not working|needs? (repair|fix)/.test(t)) return true;
  const NO = /^و?(بدون|بلا|بغير|غير|لا|ولا|ما|مو|مب|خالي|خاليه|سليم|سليمه|نظيف|نظيفه|مافي\S*|ماعلي\S*|ضد|no|without|zero)$/;
  if (t.split(/[.،,؛;!؟?\n()—]|(?<![ء-ي])(?:بس|لكن|ولكن)(?![ء-ي])|(?<![a-z])but(?![a-z])/).some(p => { const w = p.trim().split(/\s+/); return w.some((x, i) => FLAW.test(x) && !w.slice(Math.max(0, i - 5), i).some(y => NO.test(y))); })) return true;
  if (l.cat !== 'cars') return false;
  const km = +String(carSays(l.title + ' ' + own).km || '').replace(/,/g, '').replace(/^([\d.]+) ألف.*/, (m, n) => n * 1000).replace(/[^\d.]/g, '');
  return !km || (l.year > 0 && km > 30000 * Math.max(1, new Date().getFullYear() - l.year));
}
function priceBadge(l) {
  let c = judge(l.price, l.usual || usualPrice(l));
  if (c === 'hot' && priceHasReason(l)) c = 'none';
  if (c === 'hot') return { cls: 'hot', text: 'سعر لقطة', ico: '🔥' };
  if (c === 'fair' || c === 'low') return { cls: 'fair', text: 'سعر عادل', ico: '✓' };
  if (c === 'high') return { cls: 'high', text: 'أعلى من المعتاد', ico: '' };
  return { cls: c, text: '', ico: '' };
}
const priceRatio = l => { const u = usualPrice(l); return u ? l.price / u.mid : 1; };
const shortPrice = p => p >= 1000 ? (p >= 100000 ? Math.round(p / 1000) : +(p / 1000).toFixed(1)) + 'K' : String(p);

/* ───────── Media (with shimmer + graceful fallback) ───────── */
const LOADED = new Set();
window.imgOk = img => { LOADED.add(img.getAttribute("src")); img.classList.add("ok"); img.parentNode?.classList.add("loaded"); img.closest(".media")?.classList.add("loaded"); };
const FAILED = new Set();
window.imgFail = img => {
  FAILED.add(img.getAttribute("src"));
  const m = img.parentNode; if (!m) return;
  m.classList.add('loaded');
  img.replaceWith(Object.assign(document.createElement('span'), { className: 'emo', textContent: m.dataset.emo || '🛍️' }));
};
// الكرت صغير — نطلب نسخة أخف من الصورة بدل 640px (يوفّر أغلب حجم التحميل)
const cardSrc = p => typeof p === "string" && p.includes("images.unsplash.com") ? p.replace(/([?&])w=\d+/, "$1w=400").replace(/([?&])q=\d+/, "$1q=60") : p;
function mediaHTML(l, extra = '', idx = 0) {
  let src = cardSrc(l.photos?.[idx]);
  if (FAILED.has(src)) src = cardSrc(l.photos.find(p => !FAILED.has(cardSrc(p))));
  const emo = l.emoji || catById(l.cat)?.emoji || '🛍️';
  const done = !src || LOADED.has(src);
  return `<div class="media ${done ? "loaded" : "shimmer"}" data-emo="${emo}">${src
    ? `<img src="${esc(src)}" class="${LOADED.has(src) ? "ok" : ""}" alt="" loading="lazy" decoding="async" onload="imgOk(this)" onerror="imgFail(this)">`
    : `<span class="emo">${emo}</span>`}${extra}</div>`;
}
// المفضلة لإعلانات غيرك النشطة بس — إعلانك أو المباع ما ينحفظ (إلا لو محفوظ من قبل عشان تقدر تشيله)
const canFav = l => !l.mine && (l.status === 'active' || S.favorites.includes(l.id));
const favBtn = l => !canFav(l) ? '' : `<button class="fav ${S.favorites.includes(l.id) ? 'on' : ''}" data-action="fav" data-id="${l.id}" aria-label="المفضلة">${icon('heart')}</button>`;
const tagHTML = l => { const b = priceBadge(l); return b.cls === 'high' || b.cls === 'odd' || b.cls === 'none' ? '' : `<span class="tag ${b.cls}">${b.cls === 'fair' ? icon('check') : '🔥'} ${b.text}</span>`; };

// صور الكرت تتحرك يمين ويسار من برى لو فيه أكثر من صورة
function mediaMultiHTML(l, extra = '', late = false) {
  const ph = (l.photos || []).map(cardSrc).filter(p => !FAILED.has(p)).slice(0, 6);
  if (ph.length < 2) return mediaHTML(l, extra);
  const emo = l.emoji || catById(l.cat)?.emoji || '🛍️';
  return `<div class="media multi ${LOADED.has(ph[0]) ? 'loaded' : 'shimmer'}" data-emo="${emo}">
    <div class="m-track">${ph.map((p, i) => `<div class="m-slide" data-emo="${emo}"><img src="${esc(p)}" class="${LOADED.has(p) ? 'ok' : ''}" alt="" draggable="false" loading="${i || late ? 'lazy' : 'eager'}" decoding="async" onload="imgOk(this)" onerror="imgFail(this)"></div>`).join('')}</div>
    <div class="m-dots">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>${extra}</div>`;
}
document.addEventListener('scroll', e => {
  const t = e.target; if (!t.classList?.contains('m-track')) return;
  const i = Math.round(Math.abs(t.scrollLeft) / (t.clientWidth || 1));
  t.parentNode.querySelectorAll('.m-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
}, true);
function cardHTML(l, i = 0) {
  return `<article class="card" data-action="open" data-id="${l.id}" style="--i:${i}">
    ${mediaMultiHTML(l, `${favBtn(l)}${tagHTML(l)}`)}
    <div class="card-b">
      ${l.status === 'sold' ? '<span class="sold-tag">تم البيع</span>' : ''}<h3>${esc(l.title)}</h3>
      <div class="price num">${fmt(l.price)} ${SAR}${dropHTML(l)}</div>
      <div class="meta">${icon('pin', 'xs')} ${l.hood} · <span class="km num">${kmTxt(l)} كم</span></div>
    </div></article>`;
}
function rowHTML(l, i = 0) {
  const b = priceBadge(l);
  return `<button class="row" data-action="open" data-id="${l.id}" style="--i:${i}">
    ${mediaHTML(l)}
    <div class="row-b">
      <h3>${esc(l.title)}</h3>
      <div class="price num">${fmt(l.price)} ${SAR}${dropHTML(l)}</div>
      <div class="pills">${b.cls !== 'none' && b.cls !== 'high' ? `<span class="pill ${b.cls}">${b.ico} ${b.text}</span>` : ''}</div>
      <div class="meta">${icon('pin', 'xs')} <span class="km num">${kmTxt(l)} كم</span> · ${l.hood} · ${wasBumped(l) ? `<span class="bumped">${icon('sync', 'xs')} ${timeAgo(l.postedAt)}</span>` : timeAgo(l.createdAt || l.postedAt)}</div>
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
// Toast with an «تراجع» button for reversible deletes (instead of an «are you sure?» dialog)
function toastUndo(text, undo, label = 'تراجع') {
  const el = $('#toast');
  el.textContent = text;
  const b = document.createElement('button'); b.className = 't-act'; b.type = 'button'; b.textContent = label;
  b.onclick = () => { clearTimeout(toastTimer); el.classList.remove('show', 'act'); undo(); };
  el.append(b); el.className = 'act';
  raf2(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 5000);
}

/* ───────── Bottom sheet (drag to dismiss) ───────── */
let sheetCleanup = null;
function openSheet(html, { onMount } = {}) {
  closeSheet(true);
  ui.sheetAt = Date.now(); // the tap that opened it never presses something inside it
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
    if (dy > 120 || (v > 0.6 && dy > 30)) { ACTIONS['close-sheet']({}); }
    else sheet.style.setProperty('--drag', '0px');
    y0 = null;
  };
  const grip = $('.sheet-grip', sheet);
  grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); start(e, false); });
  grip.addEventListener('pointermove', move);
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  body.addEventListener('touchstart', e => { if (e.target.closest?.('input, textarea, select, [contenteditable]')) return; start(e.touches[0], true); }, { passive: true });
  body.addEventListener('touchmove', e => { if (y0 != null) move(e.touches[0]); }, { passive: true });
  body.addEventListener('touchend', end);
}

/* =========================================================
   Navigation stack — push/pop with parallax + swipe-back
   ========================================================= */
const stack = [];
const OVR = { seller: OVR_SELLER, imgsearch: OVR_IMGSEARCH, settings: OVR_SETTINGS, myreviews: OVR_MYREVIEWS, wanted: OVR_WANTED, wmap: OVR_WMAP, reqnew: OVR_REQNEW, wantedlist: OVR_WANTEDLIST };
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
// المشاهدات: مرة وحدة لكل جهاز لكل إعلان، والرقم يتحدث فوراً في كل مكان ظاهر
/* Calls and WhatsApp reach nobody for now (owner's request): every ad, request and chat uses this dead number.
   To go live with the real numbers: use l.seller.phone again where NO_PHONE is used. */
const NO_PHONE = '0000000000', NO_WA = '966000000000';
const paintViews = l => $$(`[data-views="${l.id}"]`).forEach(x => { x.textContent = l.views || 0; });
function countView(l) {
  S.seenL = S.seenL || {};
  if (S.seenL[l.id]) return;
  S.seenL[l.id] = 1; l.views = (l.views || 0) + 1; save(); paintViews(l);
  if (l.cloud && typeof cloudBumpView === 'function') cloudBumpView(l);
}
function refreshVisible() {
  renderTab(false);
  stack.forEach(o => OVR[o.type].refresh?.(o));
}
function updateChrome() {
  $('.tabbar').classList.toggle('hide', stack.length > 0 || !!ui.barHidden);
}

function enableSwipeBack(o) {
  const el = o.el;
  let x0 = null, y0 = 0, dx = 0, t0 = 0, locked = false, prev = null;
  el.addEventListener('pointerdown', e => {
    const r = $('#app').getBoundingClientRect();
    if ((IS_EN ? e.clientX > r.left + 26 : e.clientX < r.right - 26) || e.button > 0) return; // من حافة البداية فقط
    x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = performance.now(); locked = false;
    prev = stack.length > 1 ? stack.at(-2).el : baseEl();
  });
  el.addEventListener('pointermove', e => {
    if (x0 == null) return;
    const mx = (x0 - e.clientX) * XS() * -1, my = Math.abs(e.clientY - y0);
    if (!locked) { if (mx > 8 && mx > my) { locked = true; el.setPointerCapture(e.pointerId); } else if (my > 10) { x0 = null; return; } else return; }
    const w = el.clientWidth;
    dx = clamp(mx, 0, w);
    const p = dx / w;
    el.classList.add('dragging'); prev.classList.add('dragging');
    el.style.transform = `translateX(${-dx * -XS()}px)`;
    prev.style.transform = `translateX(${26 * (1 - p) * -XS()}%)`;
    prev.style.filter = `brightness(${0.45 + 0.55 * p})`;
  });
  const end = e => {
    if (x0 == null) return;
    x0 = null;
    if (!locked) return;
    const v = dx / (performance.now() - t0);
    el.classList.remove('dragging'); prev.classList.remove('dragging');
    // cancelled (Safari took the gesture, a call came in…): snap back at once, never close the page
    if (e?.type === 'pointercancel') { el.style.transform = ''; prev.style.transform = ''; prev.style.filter = ''; return; }
    if (dx > el.clientWidth * 0.32 || v > 0.55) {
      el.style.transform = `translateX(${XS() * 100}%)`;
      prev.style.transform = ''; prev.style.filter = '';
      // same path as the back button (pop and all its wrappers), so a finger swipe does exactly what the arrow does
      if (stack.at(-1) === o) { el.classList.add('swiped'); pop(); }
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
  if (ui.msgEdit && tab !== 'messages') { ui.msgEdit = false; ui.msgSel = []; ui.barHidden = false; const cb = document.getElementById('cvBar'); if (cb) { cb.innerHTML = ''; cb.classList.remove('on'); } }
  if (ui.tab === tab && !stack.length) { baseEl().scrollTo({ top: 0, behavior: 'smooth' }); return; }
  ui.scroll[ui.tab] = baseEl().scrollTop;
  ui.tab = tab;
  clearStack();
  closeSheet(true);
  ui.barHidden = false;
  updateChrome();
  const idx = TABS.indexOf(tab);
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  inkTo(idx);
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

/* large-title collapse (الشريط السفلي ثابت ما يختفي مع السكرول) */
function onBaseScroll() {
  const y = baseEl().scrollTop;
  baseEl().classList.toggle('scrolled', y > 40);
  const ch = ui.tab === 'home' && $('.home-chips', baseEl());
  baseEl().classList.toggle('deep', !!ch && ch.getBoundingClientRect().bottom < 60);
  const vb = ui.tab === 'home' && $('#homeGrid', baseEl()), ab = $('.appbar', baseEl());
  baseEl().classList.toggle('vdeep', !!vb && !!ab && vb.getBoundingClientRect().top < ab.getBoundingClientRect().bottom - 20);
}

/* ───────── فقاعة الشريط السفلي السائلة (spring + تمدد حسب السرعة + سحب بالإصبع) ───────── */
const ink = { x: null, v: 0, target: 0, raf: 0, drag: false, press: 0, pressT: 0 };
const tabEls = () => $$('.tabbar .tab');
function tabPos(idx) { const t = tabEls()[idx]; return { x: t.offsetLeft, w: t.offsetWidth }; }
function paintInk() {
  const el = $('.tab-ink');
  const sp = Math.min(Math.abs(ink.v) / 2600, 0.32);           // تمدد أثناء الحركة
  const pr = 1 + ink.press * 0.1;                               // تكبير عند الضغط
  el.style.transform = `translateX(${ink.x.toFixed(2)}px) scale(${((1 + sp) * pr).toFixed(3)}, ${((1 - sp * 0.45) * pr).toFixed(3)})`;
}
function runInk() {
  if (ink.raf) return;
  let last = performance.now();
  const step = now => {
    const dt = Math.min(32, now - last) / 1000; last = now;
    const k = ink.drag ? 900 : 420, c = ink.drag ? 48 : 30;   // نابض: ارتداد خفيف عند الوقوف
    ink.v += (k * (ink.target - ink.x) - c * ink.v) * dt;
    ink.x += ink.v * dt;
    ink.press += ((ink.pressT) - ink.press) * Math.min(1, dt * 14);
    paintInk();
    if (!ink.drag && Math.abs(ink.target - ink.x) < 0.3 && Math.abs(ink.v) < 4 && Math.abs(ink.press - ink.pressT) < 0.01) {
      ink.x = ink.target; ink.v = 0; ink.press = ink.pressT; paintInk(); ink.raf = 0; return;
    }
    ink.raf = requestAnimationFrame(step);
  };
  ink.raf = requestAnimationFrame(step);
}
function inkTo(idx, instant = false) {
  const p = tabPos(idx);
  $('.tab-ink').style.width = p.w + 'px';
  ink.target = p.x;
  if (instant || ink.x == null || matchMedia('(prefers-reduced-motion: reduce)').matches) { ink.x = p.x; ink.v = 0; paintInk(); return; }
  runInk();
}
function enableTabDrag() {
  const bar = $('.tabbar');
  let down = null, moved = false, suppress = false;
  const nearest = x => { let best = 0, bd = 1e9; tabEls().forEach((t, i) => { const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - x); if (d < bd) { bd = d; best = i; } }); return best; };
  const localX = e => e.clientX - bar.getBoundingClientRect().left;
  bar.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    down = { x: e.clientX, id: e.pointerId }; moved = false;
    bar.setPointerCapture(e.pointerId);
    ink.pressT = 1; ink.drag = true;
    const w = tabPos(0).w;
    ink.target = clamp(localX(e) - w / 2, 4, bar.clientWidth - w - 4);
    runInk();
  });
  bar.addEventListener('pointermove', e => {
    if (!down) return;
    if (!moved && Math.abs(e.clientX - down.x) > 6) moved = true;
    const w = tabPos(0).w;
    ink.target = clamp(localX(e) - w / 2, 4, bar.clientWidth - w - 4);
    const n = nearest(ink.target + w / 2);
    tabEls().forEach((t, i) => t.classList.toggle('hover', i === n && moved));
  });
  const end = e => {
    if (!down) return;
    down = null; ink.drag = false; ink.pressT = 0;
    tabEls().forEach(t => t.classList.remove('hover'));
    const w = tabPos(0).w;
    const idx = nearest(ink.target + w / 2);
    if (e.type === 'pointercancel') { inkTo(TABS.indexOf(ui.tab)); return; }
    suppress = true; setTimeout(() => { suppress = false; }, 60);
    if (TABS[idx] === ui.tab && !moved) { inkTo(idx); setTab(TABS[idx]); return; }
    if (TABS[idx] === ui.tab) { inkTo(idx); return; }
    setTab(TABS[idx]);
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  // الضغطة تتعالج من pointerup — نمنع click المكرر (لكن نخلي تفعيل الكيبورد)
  bar.addEventListener('click', e => { if (suppress || e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ───────── سحب أفقي بالماوس لكل القوائم الأفقية (الأقسام، الصور، الكاروسيل) ───────── */
let dragJustMoved = false;
function hScroller(t) {
  for (let n = t; n && n !== document.body; n = n.parentElement) {
    if (n.classList?.contains('leaflet-container') || n.classList?.contains('zoomed')) return null;
    if (n.scrollWidth > n.clientWidth + 2) { const ox = getComputedStyle(n).overflowX; if (ox === 'auto' || ox === 'scroll') return n; }
  }
  return null;
}
function enableDragScroll() {
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    // أي عنصر يتمرر أفقياً (يكتشف تلقائياً — عشان أي صف جديد يتسحب بدون ما نضيفه يدوياً)
    const el = hScroller(e.target);
    if (!el || el.scrollWidth <= el.clientWidth + 2 || e.target.closest('input, textarea, select')) return;
    const x0 = e.clientX, s0 = el.scrollLeft;
    let lastX = x0, lastT = performance.now(), v = 0, moved = false;
    const move = ev => {
      const dx = ev.clientX - x0;
      if (!moved) { if (Math.abs(dx) < 5) return; moved = true; el.style.scrollSnapType = 'none'; el.style.scrollBehavior = 'auto'; el.classList.add('grabbing'); }
      el.scrollLeft = s0 - dx;
      const now = performance.now();
      if (now - lastT > 0) { v = 0.7 * ((ev.clientX - lastX) / (now - lastT)) + 0.3 * v; }
      lastX = ev.clientX; lastT = now;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!moved) return;
      dragJustMoved = true; setTimeout(() => { dragJustMoved = false; }, 80);
      el.classList.remove('grabbing');
      if (performance.now() - lastT > 90) v = 0;
      // زخم خفيف: يكمل حركة اليد شوي بدون ما يقفز عدة عناصر
      const speed = Math.abs(v), fling = speed < 0.25 || el.classList.contains('chips') ? 0 : clamp(-v * 140, -el.clientWidth * 0.3, el.clientWidth * 0.3);
      el.style.scrollBehavior = '';
      if (fling) el.scrollBy({ left: fling, behavior: 'smooth' });
      setTimeout(() => { el.style.scrollSnapType = ''; }, fling ? 450 : 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  document.addEventListener('click', e => { if (dragJustMoved) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('dragstart', e => { if (e.target.closest?.('.chips, .hs, .track')) e.preventDefault(); });
}

/* pull-to-refresh (touch) */
function enablePullToRefresh() {
  const scr = baseEl();
  let y0 = null, x0 = 0, dy = 0;
  scr.addEventListener('touchstart', e => { if (ui.tab === 'home' && scr.scrollTop <= 0 && !stack.length) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; } }, { passive: true });
  // a cancelled pull (or a sideways swipe — that's the back gesture) hides the spinner at once
  const cancel = () => { y0 = null; const p = $('#ptr'); if (p) { p.style.transition = 'none'; p.style.transform = ''; p.style.opacity = 0; } };
  scr.addEventListener('touchcancel', cancel);
  scr.addEventListener('touchmove', e => {
    if (y0 == null) return;
    if (Math.abs(e.touches[0].clientX - x0) > Math.abs(e.touches[0].clientY - y0) + 6) return cancel();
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
function appbarHTML(title, dock = '') {
  const unread = S.notifications.filter(n => !n.read).length;
  return `<header class="appbar">
    <div class="acts"><button class="ibtn" data-action="notifs" aria-label="الإشعارات">${icon('bell', 'sm')}${unread ? '<i class="dot"></i>' : ''}</button></div>
    <span class="mini-title">${title}</span>
    <span class="logo" data-raw>${souqLogo()}</span>${dock}
  </header>`;
}

function renderHome() {
  const st = S.settings, sortKey = SORTS[st.homeSort] ? st.homeSort : 'new';
  const list = active().filter(l => ui.cat === 'all' || (l.cat === ui.cat && homeSubFilter(l)))
    .filter(l => !st.homeConfirmed || isConfirmed(l)).sort(SORTS[sortKey][1]);
  const near5 = active().filter(l => dist(l) <= 5).length, myCity = cityOf(S.hood), inCity = active().filter(l => cityOf(l.hood) === myCity).length, nearest = Math.min(...active().map(dist));
  baseEl().innerHTML = `
    <div class="ptr" id="ptr">${icon('refresh', 'sm')}</div>
    ${appbarHTML('الرئيسية', homeDockHTML())}
    <div class="big-title">
      <h1>الرئيسية</h1>
      <button class="loc-btn" data-action="pick-hood">${icon("pin", "xs")} <span><b>حي ${S.hood}</b>، ${cityOf(S.hood)}</span> ${icon("chev", "xs")}</button>
    </div>
    <div class="search fake" data-action="open-search" role="button" tabindex="0">
      ${icon('search', 'sm')}<span class="sph">ابحث أو اسأل المساعد</span>
      <button class="fbtn" data-action="filters" aria-label="فلترة">${icon("sliders", "sm")}</button>
      <button class="mic" data-action="voice" data-mode="search" aria-label="بحث بالصوت">${icon("mic", "sm")}</button>
    </div>
    <div class="chips home-chips">
      <button class="chip ${ui.cat === 'all' ? 'on' : ''}" data-action="cat" data-cat="all">${icon('all')} الكل <span class="cnt num">${active().length}</span></button>
      ${CATS.map(c => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-action="cat" data-cat="${c.id}">${icon(CAT_ICON[c.id])} ${c.name} <span class="cnt num">${active().filter(l => l.cat === c.id).length}</span></button>`).join('')}
    </div>
    ${homeSubHTML()}
    <button class="near" data-action="nearby">
      <span class="near-ico">${icon('map', 'sm')}</span>
      <span><b>الإعلانات القريبة على الخريطة</b><span>${near5 ? `${near5} إعلان خلال 5 كم من حي ${S.hood}` : inCity ? `${inCity} إعلان في ${myCity} · أقربها على بعد ${Math.max(1, Math.round(nearest))} كم` : `أقرب إعلان لك على بعد ${Math.round(nearest)} كم`}</span></span>
      <span class="go">${icon('chevL', 'sm')}</span>
    </button>
    <div class="sec"><h2>${ui.cat === 'all' ? (sortKey === 'new' ? 'أحدث الإعلانات' : 'الإعلانات') : homePathTitle()}</h2><span class="c">${list.length} إعلان</span></div>
    <div class="view-bar">
      <button class="chip sm" data-action="home-sort">${icon('sliders', 'xs')} ${SORTS[sortKey][0]} ${icon('chev', 'xs')}</button>
      <div class="views">
        ${[['grid', 'grid', 'شبكة'], ['list', 'list', 'قائمة'], ['big', 'photo', 'صور كبيرة']].map(([v, ic, lb]) => `<button class="${(st.homeView || 'grid') === v ? 'on' : ''}" data-action="home-view" data-v="${v}" aria-label="${lb}">${icon(ic, 'xs')}</button>`).join('')}
      </div>
    </div>
    <div class="${homeListClass()} ${ui.animate ? 'stagger' : ''}" id="homeGrid">${homeItemsWithWanted(list) || '<div class="empty" style="grid-column:1/-1">ما فيه إعلانات هنا حالياً</div>'}</div>`;
}
const homeListClass = () => ({ list: 'rows', big: 'grid big' })[S.settings.homeView] || 'grid';
const homeItemHTML = (l, i) => S.settings.homeView === 'list' ? rowHTML(l, i) : cardHTML(l, i);
function refreshHomeList() {
  const y = baseEl().scrollTop;
  ui.animate = true; renderHome(); ui.animate = false; baseEl().scrollTop = y;
}
function openHomeSort() {
  const cur = SORTS[S.settings.homeSort] ? S.settings.homeSort : 'new';
  const desc = { auto: 'يوازن بين السعر والقرب والتوفر', deal: 'الأرخص مقارنة بسعر السوق أولاً', near: 'الأقرب لحي ' + S.hood, cheap: 'من الأقل سعراً للأعلى', new: 'آخر الإعلانات المنشورة أو المحدّثة', fresh: 'حسب تاريخ النشر الأصلي — التحديث ما يقدّمها' };
  openSheet(`<h3>ترتيب الإعلانات</h3><p class="sub">اختر كيف تبي تشوف الإعلانات في الرئيسية</p>
    ${Object.entries(SORTS).map(([k, [name]]) => `<button class="opt ${cur === k ? 'on' : ''}" data-action="home-sort-set" data-v="${k}"><span class="e">${{ auto: '✨', deal: '🔥', near: '📍', cheap: '💰', new: '🆕', fresh: '🗓️' }[k]}</span><span><b>${name}</b><span>${desc[k]}</span></span>${cur === k ? `<span class="chk">${icon('check')}</span>` : ''}</button>`).join('')}`);
}

/* =========================================================
   2) المساعد الذكي + الرادار
   ========================================================= */
const AS_SUGGEST = IS_EN ? ['Samsung phone around 2000', 'Clean sofa under 2500 in Al Aqiq', 'Camry, my budget is 90k', 'Apple Watch for 2500'] : ['أبي جوال سامسونج بحدود 2000', 'كنب نظيف تحت 2500 في العقيق', 'كامري ميزانيتي 90 ألف', 'ساعة أبل واتش بـ 2500'];
const countWord = n => n === 1 ? 'خيار واحد' : n === 2 ? 'خيارين' : n <= 10 ? `${n} خيارات` : `${n} خيار`;

function renderAssistant() {
  if (!ui.assistant.length) ui.assistant.push({ from: 'bot', type: 'text', text: 'هلا والله! 👋 قل لي وش تدور عليه وكم ميزانيتك، وأطلع لك أفضل الإعلانات مع مقارنة الأسعار بالسوق.\nوإذا ما لقيت طلبك، اضغط «نبّهني إذا نزل» 🎯 وأبلغك أول ما ينزل.', t: Date.now() });
  baseEl().innerHTML = `
    ${appbarHTML('المساعد الذكي')}
    <div class="big-title"><h1>المساعد الذكي</h1><p>ابحث عن أي منتج أو أعلن عنه بالصوت أو النص</p></div>
    <div class="chat" id="asChat"></div>
    <div class="composer-wrap">
      <div class="chips">${AS_SUGGEST.map(s => `<button class="chip sm" data-action="as-chip" data-text="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div id="asAtt">${asAttHTML()}</div>
      <form class="composer" data-form="assistant">
        <button type="button" class="cam" data-action="radar-open" aria-label="تنبيه جديد">${icon('target', 'sm')}</button>
        <button type="button" class="cam att" data-action="as-photo" aria-label="أرفق صورة">${icon('image', 'sm')}</button>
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
    if (m.from === 'me' && m.img) return `<div class="bub me ph"><img src="${m.img}" alt="">${m.text ? `<span>${esc(m.text)}</span>` : ''}</div>`;
    if (m.type === 'photores') return photoResHTML(m);
    if (m.from === 'me') return `<div class="bub me">${m.voice ? `<span class="mi">${icon('mic', 'xs')}</span>` : ''}<span>${esc(m.text)}</span></div>`;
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
        <div><h4>نظرة على الأسعار</h4><p>متوسط سعر ${esc(m.radar.item)} المطابقة لطلبك حوالي <b class="num">${fmt(avgP)} ر.س</b></p></div>
        ${sparkSVG(series)}
      </div>
      <div class="range-bar"><i class="avg" style="${IS_EN ? "left" : "right"}:${pos(avgP)}%" data-l="${T("المتوسط")}"></i>${budget ? `<i class="bud" style="${IS_EN ? "left" : "right"}:${pos(clamp(budget, lo, hi))}%" data-l="${T("ميزانيتك")}"></i>` : ''}</div>
      <div class="legend"><span class="num">أقل ${fmt(lo)}</span><span class="num">أعلى ${fmt(hi)}</span></div>
      ${m.tip ? `<p class="tip">${esc(m.tip)}</p>` : ''}
    </div>
    <div class="as-actions">
      ${m.wantQ ? `<button class="chip sm outline-lime" data-action="sm-want" data-q="${esc(m.wantQ)}">${icon('wanted', 'sm')} ارفع طلبك في مطلوب</button>` : ''}
      <button class="chip sm" data-action="nearby" data-q="${esc(m.q)}">${icon('map')} اعرض على الخريطة</button>
      <button class="chip sm" data-action="as-edit" data-text="${esc(m.q)}">${icon('sliders')} عدّل البحث</button>
      ${catName ? `<button class="chip sm" data-action="results" data-q="${esc(catName)}">${icon(CAT_ICON[m.radar.cat])} أظهر ${catName} فقط</button>` : ''}
      <button class="chip sm outline-lime" data-action="radar-open" data-item="${esc(m.radar.item)}" data-cat="${m.radar.cat || ''}" data-max="${m.radar.maxPrice}" data-hood="${esc(m.radar.hood)}">${icon('target')} نبّهني إذا نزل</button>
    </div>
  </div>`;
}

function itemLabel(kws, cat) {
  let t = kws.join(' ');
  TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); });
  return t.trim() || catById(cat)?.name || 'سلعة';
}

function assistantAnswer(text) {
  text = enQueryToAr(text);
  const cat = detectCat(text);
  const budget = extractPrice(text)?.value || null;
  const hood = detectHood(text), city = hood ? null : detectCity(text);
  const kws = keywords(text, budget);
  if (!cat && !kws.length) return { from: 'bot', type: 'text', text: 'ما فهمت عليك زين 😅\nوش السلعة اللي تدور عليها؟ مثلاً: «أبي آيفون 14 بحدود 2500» أو «كنب تحت 2000 في الياسمين».' };
  let pool = active().filter(l => (!cat || l.cat === cat) && (!city || cityOf(l.hood) === city));
  let exact = true;
  if (kws.length) {
    const rel = pool.filter(l => kwScore(l.title, kws) >= 0.5);
    if (rel.length) pool = rel; else if (cat) exact = false; else pool = [];
  }
  if (!pool.length) return { from: 'bot', type: 'text', text: `للأسف ما لقيت إعلانات عن «${itemLabel(kws, cat)}» حالياً 😕\nاضغط 🎯 «نبّهني إذا نزل»، وأول ما ينزل إعلان أبلغك.` };
  const prices = pool.map(l => l.price);
  const avgP = Math.round(avg(prices) / 10) * 10;
  let lo = Math.min(...prices), hi = Math.max(...prices);
  if (budget) { lo = Math.min(lo, budget); hi = Math.max(hi, budget); }
  if (lo === hi) { lo *= 0.8; hi *= 1.2; }
  const series = Array.from({ length: 9 }, (_, i) => avgP * (1.08 - i * 0.012 + Math.sin(i * 1.7 + prices.length) * 0.025));
  const score = l => priceRatio(l) + dist(l) / 40 + (hood && l.hood !== hood ? 0.3 : 0) - (isConfirmed(l) ? 0.05 : 0);
  let within = budget ? pool.filter(l => l.price <= budget * 1.03) : pool.slice();
  within.sort((a, b) => score(a) - score(b));
  const label = itemLabel(kws, cat);
  let txt, tip = '';
  if (within.length) {
    txt = `${exact ? 'حصلت لك' : 'ما لقيت نفس الطلب بالضبط، بس حصلت لك'} ${countWord(within.length)} من ${label}${budget ? ` بحدود ${fmt(budget)} ر.س` : ''}${hood ? ` قريبة من ${hood}` : city ? ` في ${city}` : ''} 👇`;
  } else {
    txt = `ما فيه شي حالياً بميزانيتك ${fmt(budget)} ر.س 😕 أرخص خيار موجود بـ ${fmt(Math.min(...prices))} ر.س. اضغط «نبّهني إذا نزل» وأبلغك أول ما ينزل إعلان بسعرك 🎯`;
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

// assistant input: at most AS_MAX characters (cut with a short notice); code/markup symbols are dropped before it's read
const AS_MAX = 200, AS_CUT_MSG = 'رسالتك أطول من 200 حرف — أخذنا أول 200 بس';
document.addEventListener('input', e => {
  const i = e.target; if (i.id !== 'asInput' || i.value.length <= AS_MAX) return;
  i.value = i.value.slice(0, AS_MAX); toast(AS_CUT_MSG);
});
function assistantSend(text, voice) {
  text = String(text || '').replace(/<[^>]*>?/g, ' ').replace(/[<>{}\[\]=`\\|^~]/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length > AS_MAX) { text = (/\s/.test(text[AS_MAX]) ? text.slice(0, AS_MAX) : text.slice(0, AS_MAX).replace(/\s+\S*$/, '')).trim(); toast(AS_CUT_MSG); } // cut at a word, never mid-word
  if (!text) return;
  ui.assistant.push({ from: 'me', text, voice: !!voice, t: Date.now() });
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
  openSheet(`<h3>🎯 نبّهني إذا نزل</h3>
    <p class="sub">احفظ طلبك، وأول ما يُنشر إعلان يطابقه نبلغك فوراً — ونبلغ البائع إن فيه مشتري جاهز.</p>
    <form data-form="radar">
      <div class="field"><label>وش تدور عليه؟</label><input class="input" name="item" required value="${esc(pref.item || '')}" placeholder="مثلاً: آيفون 14 برو"></div>
      <div class="field"><label>القسم</label><select class="input" name="cat"><option value="">أي قسم</option>${CATS.map(c => `<option value="${c.id}" ${pref.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>أقصى سعر</label><div class="money"><input class="input" name="max" type="number" inputmode="numeric" min="1" required value="${pref.max || ''}" placeholder="3000"><span>ر.س</span></div></div>
      <div class="field"><label>الحي</label><select class="input" name="hood"><option>أي حي</option>${hoodSelectOpts(pref.hood)}</select></div>
      <button class="btn lime block">تفعيل التنبيه</button>
    </form>`);
}
function saveRadar(fd) {
  const item = fd.get('item').trim(), maxPrice = +fd.get('max');
  if (!item || !maxPrice) return toast('عبّ السلعة وأقصى سعر');
  const cat = fd.get('cat') || detectCat(item) || '';
  if (S.myRadars.some(r => norm(r.item) === norm(item) && r.maxPrice === maxPrice && r.hood === fd.get('hood'))) { closeSheet(); return toast('نفس التنبيه شغّال عندك'); }
  const r = { id: 'r' + uid(), item, cat, keywords: keywords(item), maxPrice, hood: fd.get('hood'), createdAt: Date.now() };
  S.myRadars.unshift(r);
  const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
  save(); closeSheet(); haptic(14);
  toast(`🎯 تم تفعيل التنبيه${n ? ` — ${n} إعلان يطابق طلبك الحين` : ''}`, 'radar');
  if (ui.tab === 'assistant' && !stack.length) {
    ui.assistant.push({ from: 'bot', type: 'text', text: `تم ✅ التنبيه شغّال على «${item}» بحد أقصى ${fmt(maxPrice)} ر.س${r.hood !== 'أي حي' ? ` في ${r.hood}` : ''}. تلقاه في «حسابي ← تنبيهاتي».` });
    renderAssistantMsgs();
  } else refreshVisible();
}

/* =========================================================
   3) أعلن بالصوت
   ========================================================= */
const PUBLISH_EXAMPLES = IS_EN ? ['Selling iPhone 14 Pro 256GB, clean, for 2900 in An Narjis, negotiable', 'Camry 2020, 88k km mileage, no accidents, for 62k in Al Yasmin', 'Sofa 7 seats like new for 2000 in Al Aqiq, final price'] : [
  'أبي أبيع ايفون 14 برو 256 نظيف بـ 2900 في النرجس على السوم',
  'كامري موديل 2020 ممشى 88 الف بدون حوادث بـ 62 الف في الياسمين',
  'كنب 7 مقاعد شبه جديد بـ 2000 في العقيق سعر نهائي',
];
const newDraft = () => ({ title: '', cat: null, price: '', hood: S.hoodPicked || S.hood !== FALLBACK_HOOD ? S.hood : null, condition: null, priceType: '', minOffer: '', desc: '', photos: [], auto: false, raw: '', showPhone: false });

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
        <label class="ph-add" aria-label="إضافة صور">${icon('image', 'sm')}<span>${d.photos.length ? 'صور أكثر' : 'أضف صور'}</span><input type="file" id="photoInput" accept="image/*" multiple hidden></label>
        ${d.photos.map((p, i) => `<div class="ph"><img src="${p}" alt=""><button data-action="photo-rm" data-i="${i}" aria-label="حذف">×</button></div>`).join('')}
      </div>
      ${row('title', 'type', 'عنوان الإعلان', esc(d.title))}
      ${row('desc', 'text', 'الوصف', esc(d.desc))}
      ${row('cat', 'tag', 'القسم', d.cat ? catById(d.cat).name : '')}
      ${taxoOf(d.cat) ? row('brand', 'tag', taxoOf(d.cat).level1, d.brand ? esc(brandName(d.cat, d.brand)) : '') + (d.brand ? row('model', 'tag', taxoOf(d.cat).level2, d.model ? esc(modelName(d.cat, d.brand, d.model)) : '') : '') + (taxoOf(d.cat).years ? row('year', 'clock', 'سنة الصنع', d.year ? String(d.year) : '', 'num') : '') : ''}
      ${row('price', 'money', 'السعر', d.price ? `${fmt(d.price)} ر.س · ${d.priceType === 'negotiable' ? 'قابل للسوم' : d.priceType ? 'سعر نهائي' : 'نهائي أو للسوم؟'}` : '', 'price-v num')}
      <div id="fairBox"></div>
      ${row('orig', 'tag', 'سعر الشراء الأصلي (اختياري)', d.origPrice ? `${fmt(d.origPrice)} ر.س` : '', 'num')}
      ${row('hood', 'pin', 'الحي', hoodLabel(d.hood))}
      ${locModeHTML(d)}
      ${row('cond', 'badge', 'حالة السلعة', d.condition || '')}
      ${contactModeHTML(d)}
    </div>
    <div style="padding:0 18px"><button class="btn lime block" data-action="publish" style="height:54px;font-size:16px">نشر الإعلان</button></div>`;
  $('#photoInput').addEventListener('change', e => addPhotos(e.target.files));
  const qt = $('#quickText');
  qt.addEventListener('input', () => { d.raw = qt.value; $('.quick-in .send').classList.toggle('ready', !!qt.value.trim()); });
  updateFairBox();
}

const adsN = n => IS_EN ? `${n} listing${n === 1 ? '' : 's'}` : n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانين' : `${n} ${n <= 10 ? 'إعلانات' : 'إعلان'}`;
// not enough ads of the same thing to call it «usual»: show the facts there are, or say so
function likeHTML(d) {
  if (!d?.cat || !d.title) return '';
  const L = likeAds(draftAd(d), true);
  if (!L.length) return '';
  return `<button type="button" class="fair fair-like" data-action="like-ads"><span class="fair-top"><span>${IS_EN ? `${adsN(L.length)} like yours on Souq now` : `فيه ${adsN(L.length)} مثل سلعتك في سوق الحين`}</span><b class="num">${fmt(L[0].price)}${L.length > 1 ? ` – ${fmt(L.at(-1).price)}` : ''}</b></span><span class="fair-msg">شوفها قبل ما تحط سعرك</span></button>`;
}
function fairHTML(u, price) {
  if (!u) return '';
  const a = u.lo, b = u.hi, market = u.mid;
  const lo = Math.min(market * 0.6, a * 0.9), hi = Math.max(market * 1.35, b * 1.05);
  const pos = v => clamp(((v - lo) / (hi - lo)) * 100, 2, 98).toFixed(1);
  let msg = '', cls = '';
  // Every message says exactly what buyers will see on the listing. Never a scary warning, never a percentage.
  if (price) {
    cls = judge(+price, u);
    msg = cls === 'odd' ? `سعرك أقل بكثير من المعتاد لهالسلعة. تأكد إنك كتبته كامل. إعلانك بينزل عادي، بس بدون شارة.`
      : cls === 'low' ? `سعرك أقل من المعتاد شوي، فبيطلع على إعلانك شارة <b>✓ سعر عادل</b>.`
      : cls === 'hot' && ui.draft && priceHasReason(draftAd(ui.draft)) ? 'سعرك أقل من المعتاد. إعلانك بينزل عادي، وشارة «لقطة» تطلع بس إذا الوصف يوضح إن الحالة سليمة، والسيارة يكون ممشاها مكتوب ومناسب لسنتها.'
      : cls === 'hot' ? `سعرك أقل من المعتاد، فبيطلع على إعلانك شارة <b>🔥 لقطة</b>.`
      : cls === 'fair' ? `سعرك ضمن المعتاد، فبيطلع على إعلانك شارة <b>✓ سعر عادل</b>.`
      : `سعرك أعلى من المعتاد شوي، وهذا حقك. إعلانك بينزل عادي بدون أي تنبيه للمشترين، بس بدون شارة. لو تبي شارة «سعر عادل» خله <b class="num">${fmt(b)}</b> أو أقل.`;
  }
  return `<div class="fair">
    <div class="fair-top"><span>السعر المعتاد لهالسلعة في سوق</span><b class="num">${fmt(a)} – ${fmt(b)}</b></div>
    <div class="fair-bar"><span class="zone" style="right:${pos(a)}%;left:${100 - pos(b)}%"></span>${price ? `<i style="right:${pos(+price)}%"></i>` : ''}</div>
    <div class="legend"><span>أرخص</span><span>${IS_EN ? `from ${adsN(u.n)}` : `من ${adsN(u.n)} في سوق`}</span><span>أغلى</span></div>
    ${msg ? `<p class="fair-msg ${cls}">${msg}</p>` : ''}</div>`;
}
function updateFairBox(box = $('#fairBox')) {
  if (!box) return;
  const d = ui.draft;
  const u = draftUsual(d); box.innerHTML = u ? fairHTML(u, d.price) : likeHTML(d);
}
const draftAd = d => { const x = d.cat ? detectTaxo(d.cat, d.title + ' ' + (d.desc || '')) : {}; return { _draft: true, id: d.editId || 0, mine: true, cat: d.cat, title: d.title, condition: d.condition, brand: d.brand || x.brand || null, model: d.model || x.model || null, year: d.year || x.year || null, photos: d.photos, price: +d.price || 0 }; };
const draftUsual = d => d && d.cat && d.title ? usualPrice(draftAd(d)) : null;
const draftMarket = d => draftUsual(d)?.mid || null;

/* محرر الحقول (bottom sheet) */
function openFieldEditor(f) {
  const d = ui.draft;
  const opts = (items, cur, act) => items.map(([v, t, sub]) => `<button class="opt ${cur === v ? 'on' : ''}" data-action="${act}" data-v="${esc(v)}"><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span>${cur === v ? `<span class="chk">${icon('check')}</span>` : ''}</button>`).join('');
  const titles = { title: 'عنوان الإعلان', desc: 'الوصف', cat: 'القسم', price: 'السعر', ptype: 'طريقة التسعير', hood: 'الحي', cond: 'حالة السلعة', orig: 'سعر الشراء الأصلي', brand: taxoOf(d.cat)?.level1, model: taxoOf(d.cat)?.level2, year: 'سنة الصنع' };
  let body = '';
  if (f === 'title') body = `<form data-form="field" data-f="title"><textarea class="input title-ta" name="v" rows="2" placeholder="عنوان احترافي واضح" enterkeyhint="done" autofocus>${esc(d.title)}</textarea><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  if (f === 'desc') body = `<form data-form="field" data-f="desc"><textarea class="input" name="v" rows="4" placeholder="تفاصيل تهم المشتري…">${esc(d.desc)}</textarea><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  // Price + how it's priced live in ONE sheet. Nothing here is forced: closing keeps what you had,
  // an empty price is allowed while editing (only publishing asks for it), numbers get thousands separators as you type.
  if (f === 'price' || f === 'ptype') {
    f = 'price';
    const neg = d.priceType === 'negotiable';
    body = `<form data-form="field" data-f="price" class="price-sh">
      <div class="money"><input class="input num" name="v" type="text" inputmode="numeric" autocomplete="off" data-money value="${d.price ? fmt(d.price) : ''}" placeholder="مثال: 2,500" id="fPrice"><span>ر.س</span></div>
      <p class="ps-lab">طريقة البيع</p>
      ${segHTML('ptype', [['fixed', 'سعر نهائي'], ['negotiable', 'قابل للسوم']], d.priceType, 'ptype')}
      <p class="hint ps-why" id="ptHint">${neg ? 'المشترين يقدرون يرسلون لك سومهم، وأنت تقرر.' : d.priceType ? 'المشتري يشوف السعر ثابت، وما يطلع له زر السوم.' : 'اختر وحدة منهم، عشان المشتري يعرف.'}</p>
      <input type="hidden" name="pt" value="${d.priceType}">
      <div id="fFair" style="margin-top:12px"></div>
      <button class="btn lime block" style="margin-top:14px">حفظ</button></form>`;
  }
  if (f === 'orig') body = `<form data-form="field" data-f="orig"><div class="money"><input class="input num" name="v" type="text" inputmode="numeric" autocomplete="off" data-money value="${d.origPrice ? fmt(d.origPrice) : ''}" placeholder="0"><span>ر.س</span></div><p class="hint">💡 يظهر للمشتري كم يوفّر مقارنة بسعر الشراء — يرفع ثقته بالسعر</p><button class="btn lime block" style="margin-top:12px">حفظ</button></form>`;
  if (f === 'brand') body = opts(taxoOf(d.cat).brands.map(b => [b.id, tn(b.n)]), d.brand, 'set-field');
  if (f === 'model') body = opts(taxoBrand(d.cat, d.brand).models.map(m => [m[0], IS_EN ? m[2] : m[1]]), d.model, 'set-field');
  if (f === 'year') body = `<div class="year-grid">${YEARS.slice(0, 40).map(y => `<button class="chip sm ${d.year === y ? 'on' : ''}" data-action="set-field" data-v="${y}">${y}</button>`).join('')}</div>`;
  if (f === 'cat') body = `<div class="cat-find"><input class="input" type="search" id="catFind" placeholder="ابحث: ايفون، كنب، كامري…" autocomplete="off" enterkeyhint="search"></div><p class="hint cat-sug" id="catSug" hidden></p>` + opts(CATS.map(c => [c.id, `${c.emoji} ${c.name}`]), d.cat, 'set-field');
  if (f === 'hood') return openHoodPicker({ act: 'set-field', cur: d.hood, field: 'hood', title: 'حي السلعة', sub: 'وين السلعة؟ يظهر للناس اسم الحي بس، مو موقعك بالضبط', gps: true, gpsAct: 'draft-gps' });
  if (f === 'cond') body = opts(CONDITIONS.map(c => [c, c]), d.condition, 'set-field');
  const subs = { price: 'اكتب سعرك واختر طريقة البيع' };
  openSheet(`<h3>${titles[f]}</h3><p class="sub">${subs[f] || (d.auto ? 'اقترحه المساعد، عدّله براحتك' : 'عدّل القيمة ثم احفظ')}</p>${body}`, {
    onMount(sh) {
      sh.dataset.field = f;
      const inp = $('input[name=v], textarea[name=v]', sh);
      if (inp && inp.type !== 'hidden') setTimeout(() => inp.focus({ preventScroll: true }), 380);
      $$('[data-money]', sh).forEach(moneyInput);
      // Category search: matches the section name, or understands the item («ايفون» → جوالات) and floats it to the top.
      const cf = $('#catFind', sh);
      if (cf) {
        const list = $$('.opt', sh);
        cf.addEventListener('input', () => {
          const q = norm(cf.value.trim()), guess = q ? detectCat(cf.value) : null;
          list.forEach(b => { const hit = !q || norm(b.textContent).includes(q) || b.dataset.v === guess; b.hidden = !hit; b.classList.toggle('sug', !!guess && b.dataset.v === guess); });
          const g = guess && list.find(b => b.dataset.v === guess); if (g) g.parentNode.insertBefore(g, list.find(b => !b.hidden && b !== g) || null);
          const sug = $('#catSug', sh); sug.hidden = !guess; if (guess) sug.textContent = `غالباً قسمه «${catById(guess).name}»`;
        });
      }
      const fp = $('#fPrice', sh);
      if (fp) {
        // The fair-price note waits until you stop typing, so «5» on the way to «5,600» never shouts "too low".
        let t = 0;
        const up = (now) => {
          clearTimeout(t);
          const run = () => {
            const u = draftUsual(d), v = moneyVal(fp.value);
            $('#fFair', sh).innerHTML = u ? fairHTML(u, v || '') : likeHTML(d);
          };
          now === true ? run() : (t = setTimeout(run, 700));
        };
        fp.addEventListener('input', up); fp.addEventListener('blur', () => up(true)); up(true);
      }
    },
  });
}
/* Money inputs: digits only (Arabic digits too), thousands separators while typing, caret kept in place. */
const moneyVal = s => { const n = +String(s || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d]/g, ''); return n > 0 ? n : ''; };
function moneyInput(el) {
  el.addEventListener('input', () => {
    const before = el.value, pos = el.selectionStart ?? before.length;
    const digitsLeft = before.slice(0, pos).replace(/[^\d٠-٩]/g, '').length;
    const v = moneyVal(before);
    const out = v === '' ? '' : fmt(Math.min(v, 999999999));
    if (out === before) return;
    el.value = out;
    let i = 0, seen = 0; while (i < out.length && seen < digitsLeft) { if (/\d/.test(out[i])) seen++; i++; }
    try { el.setSelectionRange(i, i); } catch { }
  });
}
function applyField(f, v, extra = {}) {
  const d = ui.draft;
  if (f === 'price') {
    d.price = moneyVal(v);
    const was = descPriceOf(d); if (extra.pt) d.priceType = extra.pt === 'negotiable' ? 'negotiable' : 'fixed';
    descFollow(d, was);
    d.minOffer = ''; // pricing is only «سعر نهائي» or «قابل للسوم» — no minimum offer
  }
  else if (f === 'orig') d.origPrice = moneyVal(v);
  else if (f === 'cat') { if (d.cat !== v) { d.brand = d.model = d.year = null; } d.cat = v; }
  else if (f === 'brand') { if (d.brand !== v) d.model = null; d.brand = v; }
  else if (f === 'year') d.year = +v || null;
  else if (f === 'cond') d.condition = v;
  else if (f === 'ptype') { d.priceType = v; d.minOffer = ''; }
  else d[f] = v;
  // A clear title picks the section for you (still a suggestion: the row flashes and stays editable).
  const got = f === 'title' && window.fillFromTitle ? fillFromTitle(d) : [];
  closeSheet();
  renderAdd();
  if (got.length) { setTimeout(() => ['cat', 'brand', 'model', 'year'].forEach(k => $('#fr-' + k)?.classList.add('flash')), 60); toast(`عبّينا ${got.join(' و')} من العنوان، تقدر تغيّرها`); }
  const r = $('#fr-' + f); r?.classList.add('flash');
}

/* The description never contradicts the price box: an old price or «السعر: نهائي» written inside it follows the change. */
const descPriceOf = d => ({ price: +d._descPrice || +d.price || 0 });
function descFollow(d, was) {
  if (!d.desc) return;
  const now = +d.price, old = was.price; let s = d.desc;
  if (old && now && old !== now) {
    const num = String(old), pat = num.replace(/\B(?=(\d{3})+(?!\d))/g, '[,٬]?');
    s = s.replace(new RegExp(`(^|[^\\d])${pat}(?=\\s*(?:ريال|ر\\.?س|SAR|riyals?))`, 'gi'), (_, p) => p + fmt(now)).replace(new RegExp(`((?:السعر|سعره|سعرها|بـ|ب|price|for)\\s*:?\\s*)${pat}(?!\\d|\\s*(?:كم|جيجا|سنة))`, 'gi'), (_, p) => p + fmt(now));
    if (old % 1000 === 0) s = s.replace(new RegExp(`((?:السعر|سعره|سعرها|بـ|ب)\\s*:?\\s*)${old / 1000}\\s*(?:ألف|الف|آلاف|الاف)`, 'g'), (_, p) => p + fmt(now));
  }
  s = s.replace(/^•?\s*السعر:\s*(?:نهائي|قابل للتفاوض.*|قابل للسوم.*)\s*$\n?/gm, '');
  if (d.priceType === 'fixed') s = s.replace(/[،,.]?\s*و?(?:السعر\s+)?قابل لل(?:سوم|تفاوض)/g, ''); else if (d.priceType === 'negotiable') s = s.replace(/[،,.]?\s*و?(?:السعر|سعر)\s+نهائي/g, '');
  s = s.trim(); if (s !== d.desc) { if (d.desc === d.descAuto) d.descAuto = s; d.desc = s; }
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
    const en = IS_EN && window.enAd ? enAd(text) : null; // English words are read as English first
    const p = parseListing(enQueryToAr(en ? en.said : text));
    if (en) Object.assign(p, { title: en.title || p.title, desc: en.desc, price: en.price ?? p.price });
    const d = ui.draft;
    Object.assign(d, {
      raw: text, auto: true, title: p.title || d.title, cat: p.cat || d.cat, price: p.price ?? d.price,
      hood: p.hood || d.hood, hoodAsk: p.hoodAsk, condition: p.condition || d.condition || null,
      priceType: p.priceType || d.priceType, minOffer: null,
    });
    const tx = detectTaxo(d.cat, text + ' ' + enQueryToAr(text));
    Object.assign(d, {
      brand: tx.brand || d.brand || null, model: tx.model || (tx.brand && tx.brand !== d.brand ? null : d.model) || null, year: tx.year || d.year || null,
    });
    if (!d.desc || d.desc === d.descAuto) d.desc = d.descAuto = p.desc || '';
    renderAdd();
    $$('.frow').forEach((r, i) => setTimeout(() => r.classList.add('flash'), i * 70));
    $('#draftPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    haptic(14);
    const missing = [!d.cat && 'القسم', !d.price && 'السعر'].filter(Boolean);
    if (p.hoodAsk) { toast(`حي ${p.hoodAsk} موجود في أكثر من مدينة، اختر مدينتك`); setTimeout(() => { openFieldEditor('hood'); const q = $('#hoodQ, #sheet-root input[type=search]'); if (q) { q.value = p.hoodAsk; q.dispatchEvent(new Event('input', { bubbles: true })); } }, 500); }
    else toast(missing.length ? `عبّينا اللي قلته، باقي: ${missing.join(' و')}` : 'عبّينا الخانات من كلامك، راجعها');
  }, 700);
}

// «نهائي أو قابل للسوم؟»: asked once, right before publishing, when the seller did not say
function askPriceType() {
  openSheet(`<h3>السعر نهائي أو قابل للسوم؟</h3><p class="sub"><b class="num">${fmt(+ui.draft.price)}</b> ر.س</p>
    <button class="opt" data-action="pt-set" data-v="fixed"><span><b>سعر نهائي</b><span>ما يطلع للمشتري زر السوم</span></span></button>
    <button class="opt" data-action="pt-set" data-v="negotiable"><span><b>قابل للسوم</b><span>يرسلون لك سومهم، وأنت تقرر</span></span></button>`);
}
function publish() {
  const d = ui.draft;
  if (!d.title?.trim()) { toast('باقي العنوان'); $('#in-title')?.focus(); return $('#in-title') ? null : openFieldEditor('title'); }
  if (!d.cat) { toast('باقي القسم'); return openFieldEditor('cat'); }
  if (!d.price || d.price <= 0) { toast('باقي السعر، اكتبه وننشر إعلانك'); return openFieldEditor('price'); }
  if (!d.priceType) return askPriceType();
  if (!d.condition) { toast('باقي حالة السلعة'); return openFieldEditor('cond'); }
  if (!d.hood) { toast('باقي الحي: وين السلعة؟'); return openFieldEditor('hood'); }
  if (typeof requireLogin === 'function' && requireLogin('عشان تنشر إعلانك')) { ui.afterLink = whenFree(() => publish()); return; }
  if (d.showPhone && !myPhone()) d.showPhone = false; // only a number confirmed by a code
  if (!d.photos.length && !d.noPhotoOk) return askNoPhoto();
  if (!d.reviewed && typeof openPublishReview === 'function') return openPublishReview();
  const minOffer = null; // no minimum offer: an ad is «سعر نهائي» or «قابل للسوم»
  const c = HOODS[d.hood];
  const market = draftMarket(d) || null; // no estimate = no badge (never pretend the asking price is the market)
  const emoji = d.cat === 'furniture' ? (/سرير|نوم/.test(d.title) ? '🛏️' : /طاول|كرسي|مكتب/.test(d.title) ? '🪑' : '🛋️') : catById(d.cat).emoji;
  const l = {
    id: S.nextId++, cat: d.cat, title: d.title.trim(), price: +d.price, market, priceType: d.priceType, minOffer, hood: d.hood,
    ...listingLL(d), exactLoc: !!(d.exactLoc && d.exactPt),
    condition: d.condition, emoji, showPhone: d.showPhone !== false, seller: { name: USER.name, phone: USER.phone, rating: typeof myRating === 'function' ? myRating() : USER.rating },
    mine: true, status: 'active', photos: d.photos.slice(), confirmed: todayStr(), postedAt: Date.now(), createdAt: Date.now(), views: 0,
    desc: d.desc?.trim() || d.title, comments: [], origPrice: +d.origPrice > d.price ? +d.origPrice : null,
    ...(() => { const x = detectTaxo(d.cat, d.title + ' ' + (d.desc || '')); return { brand: d.brand || x.brand || null, model: d.model || (d.brand && d.brand !== x.brand ? null : x.model) || null, year: d.year || x.year || null }; })(),
  };
  S.listings.unshift(l);
  const matches = S.buyerRadars.filter(r => radarMatch(r, l));
  if (matches.length) S.notifications.unshift({ id: 'n' + uid(), icon: '🎯', text: `${matches.length > 1 ? `فيه ${matches.length} يدورون` : 'فيه من يدوّر'} على مثل إعلانك «${l.title}»`, t: Date.now(), read: false, listingId: l.id, want: matches.map(r => r.id) });
  save();
  ui.draft = null;
  haptic(20);
  setTab('home');
  setTimeout(() => {
    push('details', { id: l.id });
    if (matches.length) { toast('تم نشر إعلانك بنجاح 🚀'); setTimeout(() => showRadarHit(l, matches), 650); }
    else toast('تم نشر إعلانك بنجاح 🚀');
  }, 120);
}
function showRadarHit(l, matches) {
  openSheet(`<div class="radar-hit">
    <div class="radar-anim">🎯</div>
    <h3>${matches.length > 1 ? 'فيه ناس يدورون على مثل سلعتك' : 'فيه من يدوّر على مثل سلعتك'}</h3>
    <p class="sub" style="margin:6px 0 0">طلبهم قريب من إعلانك «${esc(l.title)}». راسلهم وشوف إذا يناسبهم.</p>
    <ul>${matches.map(r => `<li>🛒 <b>${esc(r.name || r.buyer || 'طلب في سوق')}</b>: «${esc(r.item)}»${r.maxPrice ? `، لين <b class="num">${fmt(r.maxPrice)}</b> ر.س` : ''}${r.hood && r.hood !== 'أي حي' ? `، ${esc(r.hood)}` : ''}</li>`).join('')}</ul>
    <div class="btn-col">
      <button class="btn lime block" data-action="radar-contact" data-id="${l.id}" data-buyer="${esc(matches[0].buyer)}">${icon('chat', 'sm')} راسله الحين</button>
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
    else if (vmode === 'want') wantVoice(text);
    else if (vmode === 'assistant') { if (ui.tab !== 'assistant') setTab('assistant'); if (ui.asAtt) assistantPhotoSend(ui.asAtt, text); else assistantSend(text, true); }
    else { addRecent(text); push('results', { f: homeArea(filtersFromQuery(text)) }); }
  };
  openSheet(`<div class="voice">
      <h3 id="vTitle">${title()}</h3>

      <button class="orb idle" id="vMic"><span class="core">${icon('mic')}</span></button>
      <div class="wave idle" id="vWave">${Array.from({ length: 16 }, (_, i) => `<i style="animation-delay:${(i % 8) * 0.09}s"></i>`).join('')}</div>
      <div class="transcript ph" id="vText">تكلّم الحين… أنا أسمعك</div>
      <input class="input v-q" id="vQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="كلامك يظهر هنا وتقدر تعدّله" aria-label="نص البحث" hidden>
      <p class="vstatus" id="vStatus"></p>
      <button class="btn lime block" id="vDone">تم</button>
      <p class="hint" style="margin-top:14px;text-align:start">أو جرّب مثال:</p>
      <div class="examples" id="vEx"></div>
    </div>`, {
    onMount(sheet) {
      const vText = $('#vText', sheet), vStatus = $('#vStatus', sheet), vWave = $('#vWave', sheet), vMic = $('#vMic', sheet), vQ = $('#vQ', sheet), vDone = $('#vDone', sheet);
      const setIdle = idle => { vWave.classList.toggle('idle', idle); vMic.classList.toggle('idle', idle); vMic.classList.toggle('live', !idle); };
      // search: the words go into an editable field and nothing opens until «بحث» is tapped (publish/assistant keep their flow)
      const isSearch = () => vmode !== 'publish' && vmode !== 'assistant' && vmode !== 'want';
      const syncMode = () => {
        vQ.hidden = !isSearch(); vText.hidden = isSearch();
        vDone.innerHTML = isSearch() ? `${icon('search', 'sm')} بحث` : 'تم';
        vDone.disabled = isSearch() && !vQ.value.trim();
      };
      const show = text => { transcript = text; if (isSearch()) { vQ.value = text; vDone.disabled = !text.trim(); } else { vText.classList.remove('ph'); vText.textContent = text; } };
      // one way to stop listening: abort + stop, drop the handlers and the reference, close every mic track, reset the button
      let iv = 0;
      const killRec = () => {
        clearInterval(iv);
        const r = rec; rec = null;
        if (r) { r.onresult = r.onend = r.onerror = null; if (window.souqRecOff) window.souqRecOff(r); else { try { r.stop(); } catch { } } }
        window.souqMicKill?.(true); // also stops every open mic track
        setIdle(true);
      };
      const renderEx = () => { $('#vEx', sheet).innerHTML = examples().map(e => `<button class="example" data-ex="${esc(e)}">💬 ${esc(e)}</button>`).join(''); };
      renderEx(); syncMode();
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-action="vmode"]');
        if (!b) return;
        e.stopPropagation();
        vmode = b.dataset.v;
        $$('[data-action="vmode"]', sheet).forEach(x => x.classList.toggle('on', x === b));
        layoutSegs(sheet);
        $('#vTitle', sheet).textContent = title();
        renderEx(); syncMode();
      }, true);
      const simulate = text => {
        killRec();
        setIdle(false);
        const words = text.split(' '); let i = 0;
        iv = setInterval(() => {
          show(words.slice(0, ++i).join(' '));
          if (i >= words.length) { clearInterval(iv); setIdle(true); if (!isSearch()) setTimeout(() => finish(text), 420); }
        }, 130);
      };
      $('#vEx', sheet).addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) simulate(b.dataset.ex); });
      const go = () => { const text = isSearch() ? vQ.value : transcript; killRec(); finish(text); };
      vDone.addEventListener('click', () => { if (!vDone.disabled) go(); });
      // touching the field to edit stops listening, so the words stay put
      vQ.addEventListener('pointerdown', () => { if (rec) { killRec(); vStatus.textContent = 'عدّل النص واضغط «بحث»'; } });
      vQ.addEventListener('input', () => { transcript = vQ.value; vDone.disabled = !vQ.value.trim(); });
      vQ.addEventListener('keydown', e => { if (e.key === 'Enter' && vQ.value.trim()) { e.preventDefault(); go(); } });
      const start = () => {
        if (!SR) { setIdle(true); vText.textContent = 'التعرّف الصوتي غير مدعوم في هذا المتصفح'; vStatus.textContent = 'اكتب بدل الصوت، أو افتح سوق من Chrome أو Edge أو Safari'; return; }
        killRec();
        const r = new SR(); // the app shares one recognizer (fixes.js): wait if it is still finishing the last session
        if (r._live) {
          vStatus.textContent = 'لحظة…';
          let again = false; const go2 = () => { if (again) return; again = true; if (!done && !rec) start(); };
          r.addEventListener('end', go2, { once: true });
          setTimeout(() => { if (r._live) { try { r.abort(); } catch { } r._live = false; } go2(); }, 1500); // never stuck waiting
          return;
        }
        rec = r;
        r.lang = IS_EN ? 'en-US' : 'ar-SA'; r.interimResults = true; r.continuous = false;
        r.onresult = e => {
          if (rec !== r) return;
          show([...e.results].map(x => x[0].transcript).join(' '));
          // iPhone keeps listening after the sentence: a final result ends the session right away
          if ([...e.results].some(x => x.isFinal)) window.souqRecOff ? window.souqRecOff(r) : r.stop();
        };
        r.onerror = e => {
          if (rec !== r) return;
          killRec();
          vStatus.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'الميكروفون غير مسموح — فعّل الإذن أو اختر مثالاً 👇'
            : e.error === 'no-speech' ? 'ما سمعت شي — اضغط المايك وجرّب مرة ثانية' : 'تعذّر التعرّف الصوتي — اختر مثالاً 👇';
        };
        r.onend = () => {
          if (rec !== r) return;
          killRec();
          if (!transcript.trim()) return;
          if (isSearch()) vStatus.textContent = 'تأكد من النص واضغط «بحث»';
          else if (!done) setTimeout(() => finish(transcript), 450);
        };
        try { r.start(); setIdle(false); vStatus.textContent = '🎙️ يستمع… (عربي - السعودية)'; haptic(10); } catch { killRec(); }
      };
      vMic.addEventListener('click', () => { if (done) return; if (rec) { killRec(); vStatus.textContent = ''; return; } transcript = ''; if (isSearch()) { vQ.value = ''; vDone.disabled = true; } start(); });
      start();
      sheetCleanup = () => { done = true; killRec(); };
    },
  });
}

/* =========================================================
   4) الرسائل
   ========================================================= */
const MSG_FILTERS = [
  ['all', 'الكل', () => true, ''],
  ['unread', 'غير مقروءة', c => c.unread > 0, 'محادثات فيها رسائل جديدة ما قرأتها'],
  ['selling', 'على إعلاناتي', c => findL(c.listingId)?.mine, 'ناس تواصلوا معك يبون يشترون شي أنت معلن عنه'],
  ['buying', 'مع البائعين', c => !findL(c.listingId)?.mine, 'محادثاتك أنت مع بائعين عن إعلانات تبي تشتريها'],
  ['offers', 'عروض سعر', c => c.messages.some(m => /سوم|أسوم/.test(m.text)), 'محادثات فيها سوم — يعني عرض سعر أقل من المعلن'],
];
function convoMatches(c, q) {
  if (!q) return true;
  const l = findL(c.listingId);
  const hay = norm([c.with, l?.title, ...c.messages.map(m => m.text)].join(' '));
  return norm(q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
const hl = (text, q) => {
  const t = esc(text); if (!q.trim()) return t;
  const words = q.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return t.replace(new RegExp(`(${words.join('|')})`, 'g'), '<mark>$1</mark>');
};
function renderConvoList(anim = false) {
  const box = $('#cvList'); if (!box) return;
  const q = ui.msgQ, f = MSG_FILTERS.find(x => x[0] === ui.msgF)[2];
  const list = S.convos.filter(c => f(c) && convoMatches(c, q)).sort((a, b) => (!!b.pinned - !!a.pinned) || ((b.messages.at(-1)?.t || 0) - (a.messages.at(-1)?.t || 0)));
  box.className = anim ? 'stagger' : '';
  box.innerHTML = list.length ? list.map((c, i) => {
    const l = findL(c.listingId), last = c.messages.at(-1);
    const hit = q.trim() ? (c.messages.slice().reverse().find(m => norm(m.text).includes(norm(q.trim()))) || last) : last;
    const sel = ui.msgEdit && (ui.msgSel || []).includes(c.id);
    return `<button class="convo ${ui.msgEdit ? 'selecting' : ''} ${sel ? 'sel' : ''}" data-action="${ui.msgEdit ? 'cv-sel' : 'open-chat'}" data-id="${c.id}" style="--i:${i}">${ui.msgEdit ? `<span class="cv-check">${icon('check', 'xs')}</span>` : ''}
      ${avaHTML(c.with, '', i === 0)}
      <div class="convo-b">
        <div class="convo-top"><b>${hl(c.with, q)}${c.support ? ' <span class="off-tag">رسمي</span>' : ''}${c.pinned ? ' <small>📌</small>' : ''}${c.muted ? ' <small>🔕</small>' : ''}</b><span>${last ? timeAgo(last.t) : ''}</span></div>
        <div class="convo-item">${l ? hl(l.title, q) : c.reqId && reqById(c.reqId) ? `📢 طلب: ${hl(reqById(c.reqId).item, q)}` : ''}${l?.mine ? ' · <span style="color:var(--lime-t)">إعلانك</span>' : ''}</div>
        <div class="convo-last">${hit ? (hit.from === 'me' ? 'أنت: ' : '') + (hit.deleted ? '🚫 رسالة محذوفة' : hit.audio ? '🎙️ رسالة صوتية' : hit.img ? '📷 صورة' : hl(hit.text || '', q)) : 'ابدأ المحادثة'}</div>
      </div>${c.unread ? `<span class="unread">${c.unread}</span>` : ''}</button>`;
  }).join('') : S.convos.length
    ? (q ? `<div class="empty"><div class="e">🔎</div>ما لقينا محادثات مطابقة لـ «${esc(q)}».</div>` : `<div class="empty"><div class="e">💬</div>${({ unread: 'قرأت كل رسائلك 👌', selling: 'ما أحد تواصل معك عن إعلاناتك للحين.', buying: 'ما راسلت أي بائع للحين.', offers: 'ما فيه محادثات فيها عروض سعر للحين.' })[ui.msgF] || 'ما فيه محادثات.'}</div>`)
    : '<div class="empty"><div class="e">💬</div>ما عندك محادثات للحين.<br>افتح أي إعلان واضغط «محادثة».</div>';
  cvBarUpdate(list);
}
function renderMessages() {
  if (isLoggedOut()) { baseEl().innerHTML = `${appbarHTML('الرسائل')}<div class="big-title"><h1>الرسائل</h1></div>${loginPromptHTML('سجّل دخولك عشان تشوف رسائلك', 'محادثاتك محفوظة وترجع لك أول ما تدخل')}`; return; }
  const counts = Object.fromEntries(MSG_FILTERS.map(([k, , fn]) => [k, S.convos.filter(fn).length]));
  baseEl().innerHTML = `
    ${appbarHTML('الرسائل')}
    <div class="big-title msg-head" style="margin-bottom:12px"><h1>الرسائل</h1><p>محادثاتك مع البائعين والمشترين</p>${S.convos.length ? `<button class="edit-btn ${ui.msgEdit ? 'on' : ''}" data-action="msg-edit">${ui.msgEdit ? 'تم' : 'تحرير'}</button>` : ''}</div>
    <div class="msg-tools">
      <label class="search">${icon('search', 'sm')}<input id="msgQ" type="search" value="${esc(ui.msgQ)}" placeholder="ابحث بالاسم أو الإعلان أو نص الرسالة" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips">${MSG_FILTERS.map(([k, name]) => `<button class="chip ${ui.msgF === k ? 'on' : ''}" data-action="msg-f" data-v="${k}">${name}${counts[k] && k !== 'all' ? ` <span class="n">${counts[k]}</span>` : ''}</button>`).join('')}</div>
      <p class="msg-hint" id="msgHint">${icon('info', 'xs')} <span>${MSG_FILTERS.find(x => x[0] === ui.msgF)[3]}</span></p>
    </div>
    <div id="cvList"></div>`;
  renderConvoList(ui.animate);
  const qi = $('#msgQ');
  qi.addEventListener('input', () => { ui.msgQ = qi.value; renderConvoList(); });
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
  if (/متوفر|موجود|باقي|للحين/.test(t)) return 'إي متوفر 👍';
  if (/وين|موقع|لوكيشن|مكان/.test(t)) return `في حي ${l?.hood || ''}، ${cityOf(l?.hood)}، أرسل لك اللوكيشن على الواتساب 📍`;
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
        <button class="chat-who" ${c.support ? '' : `data-action="seller" data-name="${esc(c.with)}"`} aria-label="عرض الملف">
          ${avaHTML(c.with, 'sm', true)}
          <h2>${esc(c.with)}${c.support ? ' <span class="off-tag">رسمي</span>' : ''}${c.muted ? ' <small>🔕</small>' : ''}<br><span>${c.support ? 'فريق الدعم' : c.blocked ? 'محظور' : 'اضغط لعرض الملف'}</span></h2>
        </button>
        ${c.support ? '' : `<button class="ibtn" data-action="call" data-id="${c.id}" aria-label="اتصال">${icon('phone', 'sm')}</button>`}
        <button class="ibtn" data-action="chat-menu" aria-label="خيارات">${icon('more', 'sm')}</button>
      </div>
      ${l ? `<button class="thread-item" data-action="open" data-id="${l.id}">${mediaHTML(l)}<div style="min-width:0;flex:1"><b>${esc(l.title)}</b><span class="num">${fmt(l.price)} ر.س · ${l.priceType === 'negotiable' ? 'قابل للسوم' : 'سعر نهائي'}</span></div>${icon('chevL', 'sm')}</button>` : c.reqId && reqById(c.reqId) ? `<button class="thread-item" data-action="req-open" data-id="${c.reqId}"><span class="rq-ci">${reqIco(reqById(c.reqId))}</span><div style="min-width:0;flex:1"><b>📢 ${esc(reqById(c.reqId).item)}</b><span class="num">${reqBudget(reqById(c.reqId))} · ${reqById(c.reqId).mine ? 'طلبك' : 'طلب ' + esc(reqById(c.reqId).name)}</span></div>${icon('chevL', 'sm')}</button>` : ''}
      <div class="scroll" id="th-${c.id}"><div class="thread"></div></div>
      <div class="thread-foot">${chatFootHTML(c, l)}</div>`;
    o.replyTo = o.editing = null;
    const inp = $('input[name=msg]', o.el), snd = $('.send', o.el), form = $('.composer', o.el);
    if (inp) {
      inp.addEventListener('input', () => { const on = !!inp.value.trim(); snd.classList.toggle('ready', on); form.classList.toggle('typing', on); });
      inp.addEventListener('focus', () => setTimeout(() => this.scrollEnd(o), 250));
    }
    this.renderMsgs(o, false);
    bindSwipeReply(o);
  },
  scrollEnd(o, smooth = true) { const sc = $('.scroll', o.el); sc?.scrollTo({ top: sc.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); },
  renderMsgs(o, smooth = true) {
    const c = S.convos.find(x => x.id === o.data.id);
    const box = $('.thread', o.el);
    if (!box) return;
    let dirty = false;
    c.messages.forEach((m, i) => { if (!m.id) { m.id = 'm' + c.id + '_' + i; dirty = true; } });
    if (dirty) save();
    box.innerHTML = (c.messages.length ? '<span class="day">اليوم</span>' : '<div class="empty"><div class="e">👋</div>اكتب أول رسالة</div>') +
      c.messages.map(m => msgHTML(c, m)).join('') +
      (o.typing ? '<div class="msg them"><span class="typing"><i></i><i></i><i></i></span></div>' : '');
    requestAnimationFrame(() => this.scrollEnd(o, smooth));
  },
  send(o, text, extra) {
    text = (text || '').trim(); if (!text && !extra?.audio && !extra?.img) return;
    const c = S.convos.find(x => x.id === o.data.id);
    if (c.blocked) return toast('ألغِ الحظر أولاً عشان تراسله');
    if (o.editing) {
      const em = c.messages.find(x => x.id === o.editing);
      if (em && text && text !== em.text) { em.text = text; em.edited = true; save(); toast('تم تعديل الرسالة ✓'); }
      o.editing = null; chatBar(o); this.renderMsgs(o, false); return;
    }
    const m = { id: 'm' + uid(), from: 'me', t: Date.now(), ...(extra?.audio ? { audio: extra.audio, dur: extra.dur } : extra?.img ? { img: extra.img } : { text }) };
    if (o.replyTo) { const r = c.messages.find(x => x.id === o.replyTo); if (r) m.replyTo = { id: r.id, from: r.from, text: r.audio ? '🎙️ رسالة صوتية' : r.img ? '📷 صورة' : r.text || '' }; o.replyTo = null; chatBar(o); }
    c.messages.push(m); save();
    haptic(6);
    this.renderMsgs(o);
    setTimeout(() => { o.typing = true; this.renderMsgs(o); }, 500);
    setTimeout(() => {
      o.typing = false;
      c.messages.push({ id: 'm' + uid(), from: 'them', t: Date.now(), ...(c.support ? supportReply(c, m) : { text: m.img ? 'وصلت الصورة 👍' : m.audio ? 'وصلني المقطع الصوتي 👍 أبشر' : sellerReply(c, text) }) }); save();
      if (stack.includes(o)) this.renderMsgs(o); else { c.unread = (c.unread || 0) + 1; save(); renderTab(); }
    }, 1700);
  },
};

/* =========================================================
   5) حسابي
   ========================================================= */
function renderProfile() {
  if (isLoggedOut()) return renderLoggedOut();
  const mine = S.listings.filter(l => l.mine);
  const act = mine.filter(l => l.status === 'active'), sold = mine.filter(l => l.status === 'sold');
  const favs = S.favorites.map(findL).filter(l => l && l.status === 'active');
  const t = ui.profileTab;
  let body = '';
  if (t === 'listings') {
    body = act.length ? act.map(mineHTML).join('') : '<div class="empty"><div class="e">📦</div>ما عندك إعلانات نشطة.<br><button class="link" data-action="tab" data-tab="add">أضف إعلانك الأول</button></div>';
    if (sold.length) {
      const vis = S.settings.archiveVis === 'private' ? 'أنا فقط' : 'ظاهر للعامة';
      body += `<div class="sec" style="margin-top:8px"><h2 style="font-size:15px">المؤرشفة (تم البيع) <span class="c">${sold.length}</span></h2><button class="more" data-action="archive-vis">${vis}</button></div>` + sold.map(mineHTML).join('');
    }
  } else if (t === 'radar') {
    body = myRequestsHTML();
  } else if (t === 'alerts') {
    body = `<div class="sec" style="margin-top:0"><h2 style="font-size:16px">تنبيهاتي</h2><span class="c">${S.myRadars.length || ''}</span></div>
      <p class="al-sub">نبلغك أول ما ينزل إعلان يطابق اللي تدوّر عليه — ما يشوفه أحد غيرك.</p>
      <div style="padding:0 18px 12px"><button class="btn block outline" data-action="radar-open">${icon('plus', 'sm')} تنبيه جديد</button></div>` +
      (S.myRadars.length ? S.myRadars.map(r => {
        const n = active().filter(l => !l.mine && radarMatch(r, l)).length;
        return `<div class="radar-item"><span class="radar-ico">${icon('target')}</span>
          <div class="radar-b" data-action="radar-view" data-id="${r.id}"><b>${esc(r.item)}</b><span class="num">${r.maxPrice >= 9e9 ? 'أي سعر' : `حتى ${fmt(r.maxPrice)} ر.س`} · ${r.hood}</span><span class="match">${n ? `${n} إعلان مطابق الحين ←` : 'يراقب الإعلانات الجديدة…'}</span></div>
          <button class="del" data-action="radar-del" data-id="${r.id}" aria-label="حذف">${icon('trash', 'sm')}</button></div>`;
      }).join('') : '<div class="empty"><div class="e">🔔</div>ما عندك تنبيهات.<br>سوّ تنبيه وبنبلغك أول ما ينزل اللي تبيه.</div>');
  } else if (t === 'following') {
    body = followingHTML();
  } else {
    body = favs.length ? `<div class="${h2Phone() ? 'c-home' : 'grid'}">${adsHTML(favs)}</div>` : '<div class="empty"><div class="e">🤍</div>ما عندك مفضلة للحين.<br>اضغط القلب على أي إعلان.</div>';
  }
  baseEl().innerHTML = `
    ${appbarHTML('حسابي')}
    <div class="big-title"><h1>حسابي</h1></div>
    <div class="pcard">
      <div class="p-top">
        <button class="p-ava" data-action="photo-sheet" aria-label="الصورة الشخصية">${avaHTML(USER.name, 'lg')}<span class="p-cam">${icon('camera', 'xs')}</span></button>
        <div style="flex:1;min-width:0" class="p-name-tap" data-action="edit-profile" role="button" tabindex="0" aria-label="تعديل الملف الشخصي"><h2>${esc(USER.name)} ${S.account.phone ? `<span class="verified-i" title="حساب موثق">${icon('badge', 'xs')}</span>` : ''}</h2><p class="p-meta">${myRating() ? `<span class="p-rate">${icon('star', 'xs')}<b class="num">${myRating()}</b></span>` : '<span class="p-new">حساب جديد</span>'}<span class="p-since">عضو منذ ${USER.since}</span></p></div>
        <button class="ibtn" data-action="edit-profile" aria-label="تعديل الملف الشخصي">${icon('edit', 'sm')}</button>
      </div>
      <button class="p-hood" data-action="my-loc" aria-label="حدّث حيّك من موقعك">${icon('pin', 'xs')}<span class="p-hood-n">${esc(hoodLabel(S.hood))}</span><em>تحديث</em></button>
      ${S.account.bio ? `<p class="p-bio">${esc(S.account.bio)}</p>` : ''}
      <div class="stats">
        <div class="stat"><b>${numShort(act.length)}</b><span>إعلانات نشطة</span></div>
        <div class="stat"><b>${numShort(sold.length)}</b><span>تم البيع</span></div>
        <button class="stat" data-action="my-reviews"><b>${numShort(myReviews().length)}</b><span>تقييمات</span></button>
        <button class="stat" data-action="ptab" data-v="following"><b>${numShort(S.following.length)}</b><span>أتابعهم</span></button>
      </div>
      ${profileCompleteHTML()}
    </div>
    <div class="ptabs" style="margin-top:18px">${segHTML('ptab', [['listings', 'إعلاناتي'], ['radar', 'طلباتي'], ['alerts', 'تنبيهاتي'], ['favs', 'المفضلة']], t, 'ptab')}</div>
    <div class="screen-enter" id="pBody">${body}</div>
    ${profileMenuHTML()}`;
}
const fmtPhone = v => v.replace(/^\+966(\d{2})(\d{3})(\d{4})$/, '+966 $1 $2 $3');
function accountRow(k) {
  const isPhone = k === 'phone', val = isPhone ? myPhone() : S.account[k];
  return `<button class="set-row" data-action="${isPhone ? 'link-phone' : 'link-email'}"><span class="si">${icon(isPhone ? 'phone' : 'mail', 'sm')}</span>
    <span class="sb"><b>${isPhone ? 'رقم الجوال' : 'البريد الإلكتروني'}</b><span ${val ? 'dir="ltr" style="text-align:right"' : ''}>${val ? esc(isPhone ? fmtPhone(val) : val) : (isPhone ? 'ينضاف برمز تحقق' : 'أضف إيميلك لتسجيل الدخول واستعادة الحساب')}</span></span>
    <span class="st ${val ? 'ok' : 'add'}">${val ? '✓ مربوط' : '+ إضافة'}</span></button>`;
}
function settingsHTML() {
  const st = S.settings;
  const sw = (k, label, sub, ic) => `<div class="set-row"><span class="si g">${icon(ic, 'sm')}</span><span class="sb"><b>${label}</b><span>${sub}</span></span>
    <button class="switch ${st[k] ? 'on' : ''}" role="switch" aria-checked="${!!st[k]}" aria-label="${label}" data-action="set-toggle" data-k="${k}"></button></div>`;
  const lang = LANGS.find(x => x[0] === (st.lang || 'ar'));
  return `<div id="settings">
    <div class="set-group"><h4>المظهر واللغة</h4><div class="set-card">
      <div class="set-row theme"><span class="si g">${icon('moon', 'sm')}</span><span class="sb"><b>مظهر التطبيق</b><span>ليلي، نهاري، أو حسب إعدادات جهازك</span></span>
        ${segHTML('theme', [['dark', '🌙 ليلي'], ['light', '☀️ نهاري'], ['auto', '⚙️ تلقائي']], st.theme, 'theme')}</div>
      <div class="set-row theme"><span class="si g">${icon('fontsize', 'sm')}</span><span class="sb"><b>حجم الخط</b><span>كبّر الكلام والأزرار عشان تقرأ براحة</span></span>
        ${segHTML('fs', [['1', 'عادي'], ['1.15', 'كبير'], ['1.3', 'كبير جداً']], String(st.fontScale || 1), 'font-size')}</div>
      <button class="set-row" data-action="open-lang"><span class="si g">${icon('globe', 'sm')}</span><span class="sb"><b>اللغة</b><span>${lang[2]} ${lang[1]}</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>
    </div></div>
    <div class="set-group"><h4>الإشعارات</h4><div class="set-card">
      ${sw('radarAlerts', 'تنبيهات «نبّهني إذا نزل»', 'لما يوصل إعلان يطابق طلبك أو مشتري لسلعتك', 'target')}
      ${sw('msgAlerts', 'الرسائل الجديدة', 'رسائل البائعين والمشترين والسوم', 'chat')}
      ${sw('dealAlerts', 'أسعار اللقطة القريبة', 'عروض أقل من سعر السوق حولك', 'bell')}
      ${sw('dropAlerts', 'نزول سعر المفضلة', 'نبلغك إذا البائع نزّل سعر إعلان حفظته', 'heart')}
    </div></div>
    <p class="set-foot">إظهار رقمك أو إخفاؤه تتحكم فيه من كل إعلان على حدة (عند النشر أو من صفحة الإعلان).</p>
  </div>`;
}
function mineHTML(l) {
  const conf = isConfirmed(l);
  return `<div class="mine">
    <div class="mine-top" data-action="open" data-id="${l.id}">${mediaHTML(l)}
      <div class="row-b"><h3 style="font-size:14px">${esc(l.title)}</h3>
        <div class="price num">${fmt(l.price)} ${SAR} <small style="color:var(--muted)">· ${l.priceType === 'negotiable' ? 'قابل للسوم' : 'نهائي'}</small></div>
        <div class="meta">${icon('eye', 'xs')} <span class="num" data-views="${l.id}">${l.views || 0}</span> مشاهدة · ${timeAgo(l.postedAt)} ${l.status === 'sold' ? '<span class="sold-tag">تم البيع</span>' : ''}</div></div>
    </div>
    ${l.status === 'active' ? `<div class="mine-actions">
      ${bumpHTML(l)}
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
    if (!o.viewed) { o.viewed = true; if (!l.mine) countView(l); }
    const c = catById(l.cat), b = priceBadge(l);
    // «مشابهة قريبة» = near THIS ad (not the viewer): same section, within 15 km of it, nearest first.
    // Fewer than 2 that close → plain «مشابهة» with the nearest ones; none → no section.
    const lp = hasLL(l) ? l : HOODS[l.hood], dAd = x => { const p = hasLL(x) ? x : HOODS[x.hood]; return hasLL(lp) && hasLL(p) ? haversine(lp, p) : Infinity; };
    const simAll = active().filter(x => x.cat === l.cat && x.id !== l.id).map(x => [x, dAd(x)]).sort((a, b2) => a[1] - b2[1]);
    const simNear = simAll.filter(([, k]) => k <= 15);
    const simIsNear = simNear.length >= 2;
    const similar = (simIsNear ? simNear : simAll.filter(([, k]) => Number.isFinite(k))).slice(0, 6).map(([x]) => x);
    const st = $('.scroll', o.el)?.scrollTop || 0;
    const slideIdx = o.slide || 0;
    const showPhone = l.showPhone !== false;
    const waNum = NO_WA;
    const waText = encodeURIComponent(`السلام عليكم، بخصوص إعلانك في تطبيق سوق: ${l.title} (${fmt(l.price)} ر.س)`);
    const photos = l.photos?.length ? l.photos : [null];
    const shown = o.allComments ? l.comments : l.comments.slice(0, 2);
    const isFav = S.favorites.includes(l.id);
    const us = usualPrice(l);
    const many = photos.length > 1;
    const spec = (k, v) => `<div class="spec"><span>${k}</span><b>${v}</b></div>`;

    const ownerBox = l.mine ? `<div class="d-sec owner">
        <h3>إدارة إعلانك</h3>
        ${l.status === 'active' ? `<div class="mine-actions">
          ${bumpHTML(l)}
          <button class="btn" data-action="sold" data-id="${l.id}">تم البيع — أرشفة</button></div>`
        : `<button class="btn block" data-action="relist" data-id="${l.id}">↺ إعادة نشر الإعلان</button>`}
        <div class="set-row inline"><span class="si g">${icon(showPhone ? 'phone' : 'eyeOff', 'sm')}</span><span class="sb"><b>إظهار رقمي في هذا الإعلان</b><span>${showPhone ? 'المشتري يقدر يتصل ويراسلك واتساب' : 'التواصل بالمحادثة داخل التطبيق فقط'}</span></span>
          <button class="switch ${showPhone ? 'on' : ''}" role="switch" aria-checked="${showPhone}" aria-label="إظهار رقمي" data-action="l-phone" data-id="${l.id}"></button></div>
      </div>` : '';

    o.el.innerHTML = `
      <div class="ohead" id="dHead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>${esc(c.name)}</h2>
        ${l.mine ? '' : `<button class="ibtn ${(S.compare || []).includes(l.id) ? 'on' : ''}" data-action="cmp-add" data-id="${l.id}" aria-label="قارن">${icon('compare', 'sm')}</button>`}
        <button class="ibtn" data-action="share" data-id="${l.id}" aria-label="مشاركة">${icon('share', 'sm')}</button>
        ${canFav(l) ? `<button class="ibtn fav ${isFav ? 'on' : ''}" style="position:static;backdrop-filter:none" data-action="fav" data-id="${l.id}" aria-label="المفضلة">${icon('heart', 'sm')}</button>` : ''}
      </div>
      <div class="scroll" id="dScroll">
        <div class="d-body d-head-body">
          ${l.status === 'sold' && !l.mine ? `<p class="d-note d-sold">${icon('check', 'xs')} <b>تم البيع</b> — هذا الإعلان انباع وما عاد متاح للتواصل</p>` : ''}
          ${l.acceptedOffer && l.status === 'active' ? `<p class="d-note offer-neg">🤝 <b>قيد التفاوض</b> — ${l.mine ? `قبلت سوم ${esc(l.acceptedOffer.by || '')} بـ <span class="num">${fmt(l.acceptedOffer.v)}</span> ريال` : 'فيه سوم مقبول حالياً، وتقدر تقدّم سومك'}</p>` : ''}
          ${tagsHTML(l)}
          <h1 class="d-title">${esc(l.title)}</h1>
          <div class="d-top">
            <div class="d-price num">${fmt(l.price)} <small>ر.س</small>${l.priceType === 'negotiable' ? '<em class="exp" data-action="explain" data-k="nego" role="button">قابل للسوم ⓘ</em>' : ''}</div>
            ${b.cls === 'hot' || b.cls === 'fair' ? `<button class="pill ${b.cls} exp" data-action="usual" data-id="${l.id}">${b.ico} ${b.text} ⓘ</button>` : ''}
          </div>
          <div class="d-sub">
            <button class="exp-plain" data-action="explain" data-k="${l.exactLoc ? 'locx' : 'loc'}">${icon('pin', 'xs')} ${l.exactLoc ? '🏪 ' : ''}حي ${l.hood} · <b class="num">${kmTxt(l)} كم</b> ⓘ</button>
            <span>${icon('clock', 'xs')} نُشر ${timeAgo(l.createdAt || l.postedAt)}</span>
            ${wasBumped(l) ? `<span class="c-upd">${icon('sync', 'xs')} آخر تحديث ${timeAgo(l.postedAt)}</span>` : ''}
            <span>${icon('eye', 'xs')} <b class="num" data-views="${l.id}">${l.views || 0}</b></span>
            <button class="exp-plain ref-no" data-action="copy-ref" data-id="${l.id}" title="رقم الإعلان">رقم الإعلان <b class="num">${l.cloudPending ? '…' : window.refOf ? refOf(l.id) : l.id}</b></button>
            ${l.status === 'sold' ? '<span class="pill">تم البيع</span>' : ''}
          </div>
          <div class="seller slim ${l.mine ? "" : "tap"}" ${l.mine ? "" : `data-action="seller" data-name="${esc(l.seller.name)}" role="button" tabindex="0"`}>${avaHTML(l.seller.name, "", true)}
            <div class="seller-b"><b>${esc(l.seller.name)}${l.mine ? ' (أنت)' : ''} ${l.cloud ? '' : `<span class="verified-i" title="بائع موثق">${icon('badge', 'xs')}</span>`}</b><span>${+l.seller.rating ? `⭐ ${l.seller.rating}` : 'بائع جديد'}</span></div>${l.mine ? '' : followBtnHTML(l.seller.name)}
          </div>
          ${l.mine ? '' : `<p class="d-note s-sure"><button type="button" class="link" data-action="explain" data-k="sure">${icon('shield', 'xs')} وش تأكدنا منه عن البائع؟</button></p>`}
          ${window.copyNote ? copyNote(l) : ''}
          ${!l.mine && !showPhone ? `<p class="d-note">${icon('eyeOff', 'xs')} البائع يفضّل التواصل بالمحادثة داخل التطبيق</p>` : ''}
          ${ownerBox}
        </div>

        <div class="d-body">
          <div class="d-sec first boxed">
            <h3>الوصف</h3>
            <p class="desc">${esc(l.desc)}</p>
          </div>

          ${photos[0] ? `<div class="d-sec boxed">
            <h3>الصور <span class="c num">${photos.length}</span></h3>
            <div class="d-photos">${photos.map((p, i) => `<button class="d-ph" data-action="zoom-photo" data-i="${i}" aria-label="تكبير الصورة">${mediaHTML({ ...l, photos: [p] })}<span class="d-ph-n num">${icon('zoom', 'xs')} ${i + 1}/${photos.length}</span></button>`).join('')}</div>
          </div>` : ''}

          <div class="d-sec">
            <h3>المعلومات</h3>
            <div class="specs">
              ${spec('الحالة', esc(l.condition))}
              ${extraSpecs(l).map(([k, v]) => spec(k, esc(v))).join('')}
              ${origPriceSpec(l)}
              ${spec('الفئة', c.name)}
              ${spec('التسعير', l.priceType === 'negotiable' ? 'قابل للسوم' : 'سعر نهائي')}
              ${!us ? '' : spec(`<button class="exp-plain" data-action="usual" data-id="${l.id}">السعر المعتاد ⓘ</button>`, `<span class="num">${fmt(us.lo)} – ${fmt(us.hi)}</span> ر.س`)}
              <button class="spec link-row" data-action="nearby" data-focus="${l.id}"><span>الموقع</span><b>حي ${l.hood} ${icon('chevL', 'xs')}</b></button>
            </div>
          </div>

          ${commentsHTML(o, l)}

          ${safetyHTML(l)}
          ${similar.length ? `<div class="d-sec" style="padding-bottom:0"><h3>${simIsNear ? 'إعلانات مشابهة قريبة' : 'إعلانات مشابهة'}</h3></div><div class="hs" style="margin:0 -18px">${similar.map(miniHTML).join('')}</div>` : ''}
          <div style="height:${l.mine ? 40 : 110}px"></div>
        </div>
      </div>
      ${l.mine || l.status === 'sold' ? '' : `<div class="d-bar"><div class="inner">
        ${showPhone ? `<button class="btn ic dark" data-action="call" data-lid="${l.id}" aria-label="اتصال">${icon('phone', 'sm')}</button>
        <a class="btn ic wa" href="https://wa.me/${waNum}?text=${waText}" target="_blank" rel="noopener" aria-label="واتساب">${icon('wa', 'sm')}</a>` : ''}
        ${l.priceType === 'negotiable' ? `<button class="btn dark grow" data-action="offer" data-id="${l.id}"><span class="bem">🤝</span> قدّم سومك</button>` : ''}
        <button class="btn lime grow" data-action="chat-start" data-id="${l.id}">${icon('chat', 'sm')} محادثة</button>
      </div></div>`}`;
    this.bind(o, st);
  },
  step(o, d) {
    const track = $('#dGal .track', o.el), n = $$('.slide', track).length;
    const i = clamp((o.slide || 0) + d, 0, n - 1);
    track.scrollTo({ left: XS() * i * track.clientWidth, behavior: 'smooth' });
    haptic(5);
  },
  bind(o, st) {
    const sc = $('#dScroll', o.el), head = $('#dHead', o.el), gal = $('#dGal', o.el);
    sc.scrollTop = st;
    const onScroll = () => { head.classList.toggle('solid', sc.scrollTop > 4); };
    sc.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    bindComments(o);
    if (!gal) return;
    // مزامنة النقاط + العداد + الأسهم
    const track = $('.track', gal), n = $$('.slide', gal).length;
    const sync = i => {
      o.slide = i;
      $$('.dots i', gal).forEach((d, k) => d.classList.toggle('on', k === i));
      const cb = $('.count-badge', gal); if (cb) cb.innerHTML = `${icon('zoom', 'xs')} ${i + 1}/${n}`;
      $('.g-nav.prev', gal)?.classList.toggle('off', i === 0);
      $('.g-nav.next', gal)?.classList.toggle('off', i === n - 1);
    };
    track.scrollLeft = XS() * (o.slide || 0) * track.clientWidth;
    sync(o.slide || 0);
    let tmr;
    track.addEventListener('scroll', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        if (i !== o.slide) sync(i);
      }, 60);
    }, { passive: true });
  },
  refresh(o) { this.render(o); },
};

/* ───────── عارض الصور بملء الشاشة (تكبير بالضغط المزدوج/القرص + سحب + أسهم) ───────── */
function openLightbox(id, start = 0) {
  const l = id?.photos ? id : findL(id); if (!l?.photos?.length) return; // an ad's number, or anything with photos (a request)
  const photos = l.photos, n = photos.length;
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `
    <div class="lb-top"><button class="ibtn" data-lb="close" aria-label="إغلاق">${icon('x', 'sm')}</button><span class="num lb-count"></span><span style="width:40px"></span></div>
    <div class="lb-track">${photos.map(p => `<div class="lb-slide"><img src="${p.replace(/w=\d+/, 'w=1400')}" alt="" draggable="false"></div>`).join('')}</div>
    ${n > 1 ? `<button class="lb-nav prev" data-lb="prev" aria-label="السابقة">${icon('back', 'sm')}</button><button class="lb-nav next" data-lb="next" aria-label="التالية">${icon('chevL', 'sm')}</button>
    <div class="lb-thumbs">${photos.map((p, i) => `<button data-lb="go" data-i="${i}"><img src="${p}" alt=""></button>`).join('')}</div>` : ''}
    <p class="lb-hint">اضغط مرتين للتكبير</p>`;
  $('#app').appendChild(lb);
  const track = $('.lb-track', lb), slides = $$('.lb-slide', lb);
  let cur = start, z = { s: 1, x: 0, y: 0 };
  const img = () => $('img', slides[cur]);
  const apply = (anim = true) => { const im = img(); im.style.transition = anim ? 'transform .35s var(--ease)' : 'none'; im.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`; track.classList.toggle('zoomed', z.s > 1); };
  const reset = () => { if (z.s !== 1 || z.x || z.y) { z = { s: 1, x: 0, y: 0 }; apply(); } };
  const sync = () => {
    $('.lb-count', lb).textContent = `${cur + 1} / ${n}`;
    $$('.lb-thumbs button', lb).forEach((b, i) => b.classList.toggle('on', i === cur));
    $('.lb-nav.prev', lb)?.classList.toggle('off', cur === 0);
    $('.lb-nav.next', lb)?.classList.toggle('off', cur === n - 1);
  };
  const go = (i, smooth = true) => { reset(); cur = clamp(i, 0, n - 1); track.scrollTo({ left: XS() * cur * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); sync(); };
  const close = () => { lb.classList.remove('in'); document.removeEventListener('keydown', onKey, true); setTimeout(() => lb.remove(), 300); };
  const onKey = e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft') go(cur + 1); else if (e.key === 'ArrowRight') go(cur - 1);
  };
  document.addEventListener('keydown', onKey, true);
  lb.addEventListener('click', e => {
    const b = e.target.closest('[data-lb]'); if (!b) return;
    e.stopPropagation();
    ({ close, prev: () => go(cur - 1), next: () => go(cur + 1), go: () => go(+b.dataset.i) })[b.dataset.lb]();
  });
  let st;
  track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth); if (i !== cur) { reset(); cur = i; sync(); } }, 60); }, { passive: true });
  // تكبير بالضغط المزدوج حول نقطة الضغط
  const zoomAt = (cx, cy, s) => {
    const r = slides[cur].getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    z = s > 1 ? { s, x: -ox * (s - 1), y: -oy * (s - 1) } : { s: 1, x: 0, y: 0 };
    apply();
  };
  track.addEventListener('dblclick', e => { zoomAt(e.clientX, e.clientY, z.s > 1 ? 1 : 2.5); haptic(6); });
  track.addEventListener('wheel', e => { if (!e.ctrlKey && z.s === 1) return; e.preventDefault(); const s = clamp(z.s * (e.deltaY < 0 ? 1.15 : 0.87), 1, 4); zoomAt(e.clientX, e.clientY, s); }, { passive: false });
  // سحب للتحريك وقت التكبير + قرص بإصبعين + سحب لتحت للإغلاق
  const pts = new Map(); let base = null, lastTap = 0;
  track.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'touch' && pts.size === 1) { const now = Date.now(); if (now - lastTap < 280) { zoomAt(e.clientX, e.clientY, z.s > 1 ? 1 : 2.5); lastTap = 0; return; } lastTap = now; }
    if (pts.size === 2 || z.s > 1 || e.pointerType !== 'mouse') {
      const [a, b2] = [...pts.values()];
      base = { s: z.s, x: z.x, y: z.y, d: b2 ? Math.hypot(a.x - b2.x, a.y - b2.y) : 0, px: e.clientX, py: e.clientY, down: z.s === 1 && pts.size === 1 };
      if (z.s > 1 || pts.size === 2) track.setPointerCapture(e.pointerId);
    }
  });
  track.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !base) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && base.d) {
      const [a, b2] = [...pts.values()];
      z.s = clamp(base.s * Math.hypot(a.x - b2.x, a.y - b2.y) / base.d, 1, 4); apply(false);
    } else if (z.s > 1) {
      z.x = base.x + (e.clientX - base.px); z.y = base.y + (e.clientY - base.py); apply(false);
    } else if (base.down) {
      const dy = e.clientY - base.py, dx = Math.abs(e.clientX - base.px);
      if (dy > 10 && dy > dx * 1.4) { lb.style.setProperty('--pull', dy + 'px'); lb.classList.add('pulling'); }
    }
  });
  const up = e => {
    pts.delete(e.pointerId);
    const pull = parseFloat(lb.style.getPropertyValue('--pull')) || 0;
    if (lb.classList.contains('pulling')) { lb.classList.remove('pulling'); lb.style.removeProperty('--pull'); if (pull > 120 && e.type !== 'pointercancel') return close(); }
    if (z.s <= 1.02) reset();
    if (!pts.size) base = null;
  };
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);
  requestAnimationFrame(() => { go(start, false); lb.classList.add('in'); });
  haptic(8);
}

function openOfferSheet(id) {
  const l = findL(id);
  const opts = [0.9, 0.93, 0.96].map(p => Math.round(l.price * p / 50) * 50);
  openSheet(`<h3>🤝 قدّم سومك</h3>
    <p class="sub">السعر المطلوب <span class="num">${fmt(l.price)}</span> ر.س — اكتب سومك ويوصل للبائع، وهو يقرر.</p>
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
  toast('✅ أرسلنا سومك للبائع');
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
        <button type="button" class="cam" data-action="img-search" aria-label="ابحث بصورة">${icon('camera', 'sm')}</button>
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
        <button class="s-item" data-action="results" data-q="${esc(q)}"><span class="lime">${icon('search', 'sm')}</span><span class="sb" style="color:var(--lime-t);font-weight:600">عرض كل النتائج لـ «${esc(q)}»</span></button></div>`;
      return;
    }
    box.innerHTML = `
      ${S.recent.length ? `<div class="sec"><h2 style="font-size:15px">عمليات البحث الأخيرة</h2><button class="more" data-action="clear-recent">مسح الكل</button></div>
      <div class="s-list">${S.recent.map(r => `<button class="s-item" data-action="results" data-q="${esc(r)}">${icon('clock', 'sm')}<span class="sb">${esc(r)}</span><span class="chev">${icon('chevL', 'sm')}</span></button>`).join('')}</div>` : ''}
      <div class="sec"><h2 style="font-size:15px">عمليات البحث المحفوظة</h2><button class="more" data-action="radar-open">+ جديد</button></div>
      <div class="s-list">${S.myRadars.map(r => `<button class="s-item" data-action="radar-view" data-id="${r.id}"><span class="lime">${icon('bell', 'sm')}</span><span class="sb">${esc(r.item)}<small class="num">${r.maxPrice >= 9e9 ? 'أي سعر' : `حتى ${fmt(r.maxPrice)} ر.س`} · تنبيه فوري</small></span><span class="chev">${icon('chevL', 'sm')}</span></button>`).join('') || '<div class="empty" style="padding:18px">احفظ بحثك ليصلك تنبيه أول ما ينزل إعلان مطابق</div>'}</div>
      <div class="sec"><h2 style="font-size:15px">الأكثر بحثاً الآن</h2></div>
      <div class="chips" style="flex-wrap:wrap;-webkit-mask-image:none;mask-image:none">${TRENDING.map((t, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-action="results" data-q="${esc(t)}">${icon('trend')} ${esc(t)}</button>`).join('')}</div>`;
  },
};

// results quick-filter chip: selected = the solid «on» chip with ✓ (and ✕ to clear when `clear` names the action)
const qChip = (on, attrs, ico, label, clear) => `<button class="chip sm q-chip ${on ? 'on' : ''}" ${attrs} aria-pressed="${on}">${on ? icon('check', 'xs') : ico ? icon(ico) : ''} ${label}${on && clear ? `<span class="x" data-action="${clear}" aria-label="إلغاء">✕</span>` : ''}</button>`;
const cityLbl = c => c === 'المدينة' ? 'المدينة المنورة' : c; // the city «المدينة» must not read like the empty chip
const SORTS = { auto: ['الأنسب', (a, b) => relScore(a) - relScore(b)], deal: ['أفضل صفقة', (a, b) => priceRatio(a) - priceRatio(b)], near: ['الأقرب', (a, b) => dist(a) - dist(b)], cheap: ['الأرخص', (a, b) => a.price - b.price], new: ['الأحدث', (a, b) => b.postedAt - a.postedAt], fresh: ['الأحدث نشراً', (a, b) => (b.createdAt || b.postedAt) - (a.createdAt || a.postedAt)] };
const relScore = l => priceRatio(l) + dist(l) / 25 - (isConfirmed(l) ? 0.08 : 0) - Math.min(l.views || 0, 400) / 4000;
function filtersFromQuery(q) {
  const raw = q; q = enQueryToAr(q);
  const p = extractPrice(q)?.value || null;
  const hood = detectHood(q);
  return taxoFromQuery({ q: raw, cat: detectCat(q), hood, city: hood ? null : detectCity(q), maxPrice: p, kws: keywords(q, p), radius: /قريب|جنبي|مني/.test(norm(q)) ? 5 : 0, sort: /قريب|جنبي|مني/.test(norm(q)) ? 'near' : 'auto' }, raw);
}
function applyFilters(f) {
  return active().filter(l => {
    if (f.cat && l.cat !== f.cat) return false;
    if (f.brand && l.brand !== f.brand) return false;
    if (f.model && l.model !== f.model) return false;
    if (f.yearMin && !(l.year >= f.yearMin)) return false;
    if (f.yearMax && !(l.year <= f.yearMax)) return false;
    if (f.kmMax && l.cat === 'cars' && !(carKm(l) && carKm(l) <= f.kmMax * 1000)) return false;
    if (f.city && cityOf(l.hood) !== f.city) return false;
    if (f.hood && l.hood !== f.hood) return false;
    if (f.region && regionOfCity(cityOf(l.hood)) !== f.region) return false;
    if (f.maxPrice && l.price > f.maxPrice * 1.03) return false;
    if (f.minPrice && l.price < f.minPrice) return false;
    if (f.radius && dist(l) > f.radius) return false;
    if (f.cond && l.condition !== f.cond) return false;
    if (f.ptype && l.priceType !== f.ptype) return false;
    if (f.confirmed && !isConfirmed(l)) return false;
    if (f.age && Date.now() - (l.createdAt || l.postedAt) > f.age * 864e5) return false;
    if (f.deals && priceBadge(l).cls !== 'hot') return false;
    if (f.kws.length) {
      const hay = norm(l.title + ' ' + l.desc + ' ' + catById(l.cat).name + (IS_EN ? ' ' + T(l.title) + ' ' + T(l.desc) : ''));
      const words = norm(l.title + (IS_EN ? ' ' + T(l.title) : '')).split(/[\s—-]+/);
      if (f.kws.some(k => /^\d+$/.test(k) && !words.includes(k))) return false;
      if (f.kws.filter(k => hay.includes(k)).length / f.kws.length < 0.5) return false;
    }
    return true;
  }).sort(SORTS[f.sort][1]);
}
const OWN = {}; // normalised word → the way the person wrote it, so chips and alerts never show «ماكينه» for «ماكينة»
const ownWord = k => String(k).split(' ').map(w => OWN[w] || w).join(' ');
const ownPhrase = f => { const said = norm(f.said || f.q || ''), at = k => { const i = said.indexOf(k); return i < 0 ? 1e6 : i; }; return [...f.kws].sort((a, b) => at(a) - at(b)).map(kwLabel).join(' '); };
const kwLabel = k => { let t = ownWord(k); TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); }); return t; };

/* ───────── لوحة الفلترة (من الرئيسية أو النتائج) ───────── */
const emptyFilters = () => ({ q: '', cat: null, brand: null, model: null, yearMin: null, yearMax: null, hood: null, minPrice: null, maxPrice: null, kws: [], radius: 0, sort: 'auto', cond: null, ptype: null, confirmed: false, deals: false });
const filterCount = f => [f.cat, f.brand, f.model, f.yearMin || f.yearMax, f.kmMax, f.region, f.city, f.hood, f.minPrice, f.maxPrice, f.radius, f.cond, f.ptype, f.confirmed, f.deals, f.age].filter(Boolean).length;
// a price typed with thousands separators («3,900»): numOf reads the number back (Arabic digits included),
// typeNum puts the commas in while typing and keeps the caret after the same digit
const numOf = v => +String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 9) || 0;
function typeNum(i) {
  const p = numOf(i.value), left = i.value.slice(0, i.selectionStart).replace(/[^\d٠-٩]/g, '').length;
  i.value = p ? fmt(p) : '';
  let at = 0, n = 0; while (n < left && at < i.value.length) if (/\d/.test(i.value[at++])) n++;
  i.setSelectionRange(at, at);
  return p;
}
function openFilterSheet(base, opts = {}) {
  const f = { ...emptyFilters(), ...(base || {}), kws: (base?.kws || []).slice() };
  const grp = (title, key, opts) => `<div class="f-grp"><h4>${title}</h4><div class="wrap-opts">${opts.map(([v, t]) => `<button type="button" class="chip sm ${String(f[key] ?? '') === String(v ?? '') ? 'on' : ''}" data-fk="${key}" data-fv="${v ?? ''}">${t}</button>`).join('')}</div></div>`;
  openSheet(`<div class="sh-head"><h3>${opts.home ? 'الترتيب والفلترة' : 'فلترة البحث'}</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div>
    <form data-form="filters" id="fForm" ${opts.home ? 'data-home="1"' : ''}>
      ${opts.home && typeof homeSortHTML === 'function' ? homeSortHTML() : ''}
      <div class="field"><input class="input" name="q" value="${esc(f.q || '')}" placeholder="كلمة البحث (اختياري): آيفون، كامري…" autocomplete="off"></div>
      <div class="f-grp"><h4>القسم</h4>
        <div class="f-search">${icon('search', 'xs')}<input class="input" id="fCatQ" placeholder="ابحث عن قسم… (مثلاً: سيارات، ألعاب)" autocomplete="off"></div>
        <div class="wrap-opts" id="fCats">${[[null, 'الكل'], ...CATS.map(c => [c.id, `${c.emoji || ''} ${c.name}`])].map(([v, t]) => `<button type="button" class="chip sm ${String(f.cat ?? '') === String(v ?? '') ? 'on' : ''}" data-fk="cat" data-fv="${v ?? ''}">${t}</button>`).join('')}</div>
        <p class="hint" id="fCatNone" hidden>ما فيه قسم بهالاسم</p>
      </div>
      <div id="fTaxo">${taxoFilterHTML(f)}</div>
      <div class="f-grp"><h4>السعر (ر.س)</h4><div class="f-price">
        <input class="input num" name="minPrice" type="text" dir="ltr" inputmode="numeric" maxlength="11" autocomplete="off" aria-label="السعر من" placeholder="من" value="${f.minPrice ? fmt(f.minPrice) : ''}">
        <span>—</span>
        <input class="input num" name="maxPrice" type="text" dir="ltr" inputmode="numeric" maxlength="11" autocomplete="off" aria-label="السعر إلى" placeholder="إلى" value="${f.maxPrice ? fmt(f.maxPrice) : ''}">
      </div></div>
      ${grp('المسافة منك (من ' + T(hoodLabel(S.hood)) + ')', 'radius', [[0, 'أي مسافة'], [2, '2 كم'], [5, '5 كم'], [10, '10 كم'], [15, '15 كم']])}
      <div class="f-grp" id="fLocGrp" ${f.radius ? 'hidden' : ''}><h4>المدينة والحي</h4>
        <input type="hidden" name="city" value="${esc(f.city || '')}"><input type="hidden" name="hood" value="${esc(f.hood || '')}">
        <div class="loc-pick" id="fLocSel"></div>
        <div class="f-search">${icon('search', 'xs')}<input class="input" id="fLocQ" placeholder="اكتب اسم المدينة أو الحي… (مثلاً: جدة، النرجس)" autocomplete="off"></div>
        <div class="loc-res" id="fLocRes"></div>
      </div>
      ${grp('حالة السلعة', 'cond', [[null, 'الكل'], ...CONDITIONS.map(c => [c, c])])}
      ${grp('تاريخ النشر', 'age', [[null, 'أي وقت'], ...Object.entries(AGE_LBL)])}
      ${grp('طريقة التسعير', 'ptype', [[null, 'الكل'], ['fixed', '🔒 سعر نهائي'], ['negotiable', '🤝 قابل للسوم']])}
      <div class="f-grp"><div class="set-card">
        <div class="set-row"><span class="sb"><b>سعر لقطة فقط 🔥</b></span><button type="button" class="switch ${f.deals ? 'on' : ''}" data-fsw="deals" role="switch" aria-checked="${f.deals}" aria-label="أسعار اللقطة فقط"></button></div>
      </div></div>
      <div class="f-actions"><button type="button" class="btn" id="fReset">مسح الكل</button><button class="btn lime grow" id="fApply">عرض النتائج</button></div>
    </form>`, {
    onMount(sh) {
      const form = $('#fForm', sh), apply = $('#fApply', sh);
      // home already has «المنطقة» and «القريب» on the page: no second copy in the sheet
      if (opts.home) { const lg = $('#fLocGrp', sh); if (lg) { lg.hidden = true; lg.style.display = 'none'; } $('[data-fk="radius"]', sh)?.closest('.f-grp')?.remove(); }
      const read = () => {
        const fd = new FormData(form);
        f.q = fd.get('q').trim();
        f.minPrice = numOf(fd.get('minPrice')) || null; f.maxPrice = numOf(fd.get('maxPrice')) || null;
        f.city = fd.get('city') || null; f.hood = fd.get('hood') || null; if (f.hood && f.city && cityOf(f.hood) !== f.city) f.hood = null;
        if (f.city || f.hood || f.radius) f.region = null;
        f.yearMin = +fd.get('yearMin') || null; f.yearMax = +fd.get('yearMax') || null;
        const p = filtersFromQuery(f.q); f.kws = f.q ? p.kws : [];
        if (f.q && !f.cat && p.cat && !form.dataset.catTouched) { f.cat = p.cat; f.brand = p.brand; f.model = p.model; $('#fTaxo', sh).innerHTML = taxoFilterHTML(f); }
        return f;
      };
      const count = () => { if (opts.home && !filterCount(read()) && !f.q) { apply.textContent = 'تم'; return; } const n = applyFilters(opts.home ? homeArea({ ...read() }) : read()).length; if (n && document.documentElement.classList.contains('desk')) { apply.textContent = 'عرض النتائج'; return; } apply.textContent = n === 0 ? "ما فيه نتائج — عدّل الفلتر" : n === 1 ? "عرض نتيجة واحدة" : n === 2 ? "عرض نتيجتين" : n <= 10 ? `عرض ${n} نتائج` : `عرض ${n} نتيجة`; };
      sh.addEventListener('click', e => {
        const c = e.target.closest('[data-fk]');
        if (c) {
          const k = c.dataset.fk, defV = k === 'sort' ? 'auto' : k === 'radius' ? '0' : '';
          // الضغط على خيار مختار يلغيه ويرجع للافتراضي
          const raw = c.classList.contains('on') && c.dataset.fv !== defV ? defV : c.dataset.fv;
          f[k] = raw === '' ? (k === 'radius' ? 0 : null) : (k === 'radius' ? +raw : raw);
          if (k === 'cat') { form.dataset.catTouched = 1; f.brand = f.model = f.yearMin = f.yearMax = f.kmMax = null; }
          if (k === 'brand') f.model = null;
          if (k === 'cat' || k === 'brand') $('#fTaxo', sh).innerHTML = taxoFilterHTML(f);
          // a distance from you and a chosen city/district are two answers to one question: show one at a time
          if (k === 'radius') { const g = $('#fLocGrp', sh); if (g) g.hidden = !!f.radius; if (f.radius) { form.city.value = ''; form.hood.value = ''; } }
          $$(`[data-fk="${k}"]`, sh).forEach(x => x.classList.toggle('on', x.dataset.fv === raw));
          haptic(5); count();
        }
        const s = e.target.closest('[data-fsw]');
        if (s) { f[s.dataset.fsw] = !f[s.dataset.fsw]; s.classList.toggle('on', f[s.dataset.fsw]); haptic(6); count(); }
      });
      form.addEventListener('input', e => { if (e.target.id === 'fCatQ' || e.target.id === 'fLocQ') return; if (/^(min|max)Price$/.test(e.target.name)) typeNum(e.target); count(); });
      // بحث يدوي عن القسم
      const catQ = $('#fCatQ', sh);
      catQ.addEventListener('input', () => {
        const q = norm(catQ.value.trim()); let shown = 0;
        $$('#fCats .chip', sh).forEach(ch => { const ok = !q || !ch.dataset.fv || norm(ch.textContent).includes(q) || norm(T(ch.textContent)).toLowerCase().includes(q.toLowerCase()); ch.hidden = !ok; if (ok && ch.dataset.fv) shown++; });
        $('#fCatNone', sh).hidden = !q || shown > 0;
      });
      // بحث يدوي عن المدينة والحي
      const locQ = $('#fLocQ', sh), locRes = $('#fLocRes', sh), locSel = $('#fLocSel', sh);
      const drawSel = () => {
        locSel.innerHTML = !form.city.value && !form.hood.value ? f.region ? `<button type="button" class="chip sm on" data-loc-x="region">📍 ${esc(f.region)} ✕</button>` : `<span class="hint">كل المدن والأحياء</span>`
          : `${form.city.value ? `<button type="button" class="chip sm on" data-loc-x="city">📍 ${esc(form.city.value)} ✕</button>` : ''}${form.hood.value ? `<button type="button" class="chip sm on" data-loc-x="hood">حي ${esc(form.hood.value)} ✕</button>` : ''}`;
      };
      const drawRes = () => {
        const ws = placeWords(locQ.value);
        if (!ws.length) { locRes.innerHTML = ''; return; }
        const cities = CITIES.filter(c => cityHit(c.id, ws)).slice(0, 4);
        const hoods = Object.keys(HOODS).filter(h => hoodHit(h, ws)).slice(0, 8);
        locRes.innerHTML = cities.map(c => `<button type="button" class="opt" data-loc-city="${esc(c.id)}"><span class="e">🏙️</span><span><b>${esc(c.id)}</b><span>كل أحياء ${esc(c.id)}</span></span></button>`).join('')
          + hoods.map(h => `<button type="button" class="opt" data-loc-hood="${esc(h)}"><span class="e">📍</span><span><b>حي ${esc(h)}</b><span>${esc(cityOf(h))}</span></span></button>`).join('')
          || `<p class="hint">ما لقينا مدينة أو حي بهالاسم</p>`;
      };
      locQ.addEventListener('input', drawRes);
      sh.addEventListener('click', e => {
        const c = e.target.closest('[data-loc-city]'), h = e.target.closest('[data-loc-hood]'), x = e.target.closest('[data-loc-x]');
        if (c) { form.city.value = c.dataset.locCity; if (form.hood.value && cityOf(form.hood.value) !== form.city.value) form.hood.value = ''; }
        else if (h) { form.hood.value = h.dataset.locHood; form.city.value = cityOf(h.dataset.locHood); }
        else if (x?.dataset.locX === 'region') f.region = null;
        else if (x) { form[x.dataset.locX].value = ''; if (x.dataset.locX === 'city') form.hood.value = ''; }
        else return;
        locQ.value = ''; drawRes(); drawSel(); haptic(5); count();
      });
      drawSel();
      $('#fReset', sh).addEventListener('click', () => { closeSheet(true); if (opts.home) { S.settings.homeSort = 'new'; save(); refreshHomeList?.(); } openFilterSheet({ q: f.q, kws: f.kws }, opts); });
      form._read = read;
      count();
    },
  });
}
function applyFilterForm(form) {
  if (form.dataset.home && !filterCount(form._read()) && !form._read().q) return closeSheet(); // home: only sort/view changed
  const f = form._read();
  if (form.dataset.home && ['auto', 'new'].includes(f.sort || 'auto') && SORTS[S.settings.homeSort]) f.sort = S.settings.homeSort; // the order picked in this same window
  closeSheet();
  if (f.q) addRecent(f.q);
  const o = curOv('results');
  if (o) { o.data.f = f; o.data.saved = false; OVR.results.refresh(o, true); }
  else push('results', { f: homeArea(f) });
}

const resCls = o => (h2Phone() ? 'c-home' : { list: 'rows', big: 'grid big' }[o.data.view] || 'grid');
OVR.results = {
  render(o) {
    o.data.view = o.data.view || 'grid'; // the phone follows the view picked on the home page (see refresh)
    o.el.innerHTML = `
      <div class="ohead">
        <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
        <h2>النتائج</h2>
        ${h2Phone() ? `<button class="ibtn save-s" id="rSave" data-action="save-search" data-raw></button>` : ''}<button class="ibtn fbadge" data-action="filters" aria-label="فلترة" id="rFilt">${icon("sliders", "sm")}</button>
      </div>
      <div class="chips" id="rChips"></div>
      ${h2Phone() ? '<div class="c-home" id="rLoc"></div>' : `<div class="res-bar">
        <span class="cnt num" id="rCount"></span>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="save-s" id="rSave" data-action="save-search">${icon('bell', 'xs')} حفظ البحث</button>
          <div class="views">
            <button data-action="r-view" data-v="list" aria-label="قائمة">${icon('list', 'xs')}</button>
            <button data-action="r-view" data-v="grid" aria-label="شبكة">${icon('grid', 'xs')}</button>
            <button data-action="r-view" data-v="big" aria-label="صور كبيرة">${icon('image', 'xs')}</button>
            <button data-action="r-view" data-v="map" aria-label="خريطة">${icon('map', 'xs')}</button>
          </div>
        </div>
      </div>`}
      <div class="scroll"><div id="rList" style="padding-bottom:30px"></div></div>`;
    this.refresh(o, true);
  },
  refresh(o, animate = false) {
    const f = o.data.f;
    o.data.view = h2View(); // one choice for home and results
    const res = applyFilters(f);
    const chips = [];
    if (f.cat) chips.push(['cat', `${icon(CAT_ICON[f.cat])} ${catById(f.cat).name}`]);
    chips.push(...taxoChips(f));
    if (f.kws.length) chips.push(['kws', esc(ownPhrase(f))]); // the words are one thing («ماكينة خياطة»), so they are one chip
    if (f.maxPrice) chips.push(['max', `<span class="num">≤ ${fmt(f.maxPrice)}</span>`]);
    if (f.hood && !h2Phone()) chips.push(['hood', `حي ${f.hood}`]); // the phone names it on the «المنطقة» button
    if (f.minPrice) chips.push(['min', `<span class="num">≥ ${fmt(f.minPrice)}</span>`]);
    if (f.cond) chips.push(['cond', esc(f.cond)]);
    if (f.ptype) chips.push(['ptype', f.ptype === 'negotiable' ? '🤝 قابل للسوم' : '🔒 سعر نهائي']);
    if (f.deals) chips.push(['deals', '🔥 لقطة']);
    if (f.age) chips.push(['age', '🗓️ ' + AGE_LBL[f.age]]);
    $('#rChips', o.el).innerHTML =
      chips.map(([k, t]) => `<button class="chip sm on" data-action="r-rm" data-k="${k}">${t}<span class="x">✕</span></button>`).join('') +
      // quick filters: one «القريب» (same 30 km as the home page) and a city picker, then the order.
      // Selected = solid lime with ✓ (same «on» look as the chips above); «القريب» and the city also get ✕ to clear.
      // The phone has both beside the view buttons, as on the home page.
      (h2Phone() ? '' : qChip(!!f.radius, 'data-action="r-near"', 'target', 'القريب', 'r-near') +
      qChip(!!f.city, 'data-action="r-city"', 'pin', f.city ? esc(cityLbl(f.city)) : 'المدينة', 'r-city-clear')) +
      // the default order is already the newest, so «الأحدث» is on by default; «ترتيب» names only the other orders
      qChip(['auto', 'new', 'fresh'].includes(f.sort), 'data-action="r-qsort" data-v="auto"', '', 'الأحدث') +
      qChip(f.sort === 'cheap', 'data-action="r-qsort" data-v="cheap"', '', 'الأقل سعراً') +
      `<button class="chip sm" data-action="r-sort">${icon('sliders')} ${['auto', 'new', 'fresh', 'cheap'].includes(f.sort) ? 'ترتيب' : SORTS[f.sort]?.[0] || 'ترتيب'}</button>`;
    if (h2Phone()) $('#rLoc', o.el).innerHTML = `<div class="h2-locrow">${h2PillsHTML(resLoc(f), 'r-near')}${h2ViewsHTML(o.data.view, 'r-view', 'r-view')}</div>`;
    else $('#rCount', o.el).innerHTML = `${res.length} <span>نتيجة</span>`;
    { const n = filterCount(f), fb = $('#rFilt', o.el); if (fb) fb.dataset.n = n || ''; }
    $$('.views button', o.el).forEach(b => b.classList.toggle('on', b.dataset.v === o.data.view));
    $('#rSave', o.el).classList.toggle('on', !!o.data.saved);
    $('#rSave', o.el).innerHTML = h2Phone() ? `${icon(o.data.saved ? 'check' : 'bell', 'xs')}<b>${o.data.saved ? calmT('بننبّهك', 'Alert on') : calmT('نبّهني', 'Alert me')}</b>` : `${icon('bell', 'xs')} ${o.data.saved ? 'محفوظ' : 'حفظ البحث'}`;
    const list = $('#rList', o.el);
    list.className = (animate ? 'stagger ' : '') + resCls(o);
    list.innerHTML = (res.length ? adsHTML(res, { view: o.data.view, km: !!f.radius }) : '')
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
        <div class="map-float">
          <div class="map-top">
            <div class="row1"><span>نطاق البحث${d.f?.q ? ` · «${esc(d.f.q)}»` : ''}</span><b class="num" id="mVal"></b></div>
            <input class="slider" id="mRange" type="range" min="${RMIN}" max="${RMAX}" step="0.5" value="${d.radius}" aria-label="نطاق البحث بالكيلومتر">
            <div class="ticks">${[2, 5, 10].map(r => `<button data-action="map-snap" data-v="${r}"><span data-r="${r}">${r} كم</span></button>`).join('')}<span id="mCount"></span></div>
          </div>
          <div class="chips map-cats" id="mCats"></div>
        </div>
        <div class="near-sheet" id="mSheet">
          <button class="locate" data-action="map-locate" aria-label="موقعي الحالي">${icon('locate', 'sm')}</button>
          <div class="grip" data-action="map-sheet"></div>
          <div class="sec"><h2>عروض قريبة</h2><button class="more" data-action="map-all">عرض الكل</button></div>
          <div class="hs" id="mCar"></div>
        </div>
      </div>`;
    this.renderCats(o);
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
      L.tileLayer(souqTiles().url, { maxZoom: 19, attribution: souqTiles().attr }).addTo(map);
      o.me = L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: null }), interactive: false }).addTo(map);
      o.circle = L.circle([c.lat, c.lng], { radius: 1000, color: '#d4f53c', weight: 1.5, fillColor: '#d4f53c', fillOpacity: .1 }).addTo(map);
      o.layer = L.layerGroup().addTo(map);
      o.map = map;
      o.destroy = () => { o.map = null; try { map.stop(); } catch { } setTimeout(() => { try { map.remove(); } catch { } }, 450); };
      setTimeout(() => { if (o.map) { map.invalidateSize(); this.fit(o, false); } }, 520);
    } catch { o.map = null; }
  },
  fit(o, anim = true) { if (o.map) o.map.flyToBounds(o.circle.getBounds(), { paddingTopLeft: [20, 230], paddingBottomRight: [20, 240], duration: anim ? 0.6 : 0.01 }); },
  base(o) { return (o.data.f ? applyFilters({ ...o.data.f, radius: 0, cat: null }) : active()).filter(l => dist(l) <= o.data.radius); },
  filtered(o) {
    const cat = o.data.cat !== undefined ? o.data.cat : (o.data.f?.cat || null);
    return this.base(o).filter(l => !cat || l.cat === cat).sort((a, b) => dist(a) - dist(b));
  },
  renderCats(o) {
    const el = $('#mCats', o.el); if (!el) return;
    const cur = o.data.cat !== undefined ? o.data.cat : (o.data.f?.cat || null);
    const base = this.base(o);
    el.innerHTML = [['all', 'الكل', 'grid', base.length], ...CATS.map(c => [c.id, c.name, CAT_ICON[c.id], base.filter(l => l.cat === c.id).length])]
      .map(([id, name, ic, n]) => `<button class="chip ${(cur || 'all') === id ? 'on' : ''}" data-action="map-cat" data-v="${id}">${icon(ic, 'xs')} ${name} <span class="n">${n}</span></button>`).join('');
  },
  update(o, refit) {
    const d = o.data, res = this.filtered(o);
    const range = $('#mRange', o.el);
    range.style.setProperty('--p', ((d.radius - RMIN) / (RMAX - RMIN) * 100) + '%');
    $('#mVal', o.el).textContent = `${d.radius} كم`;
    $('#mCount', o.el).innerHTML = `<span style="color:var(--lime-t)">${res.length}</span> إعلان`;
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
    this.renderCats(o);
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
    if (o.map && l) o.map.panTo([l.lat, l.lng], { animate: true, duration: 0.8, easeLinearity: 0.15 });
  },
  refresh(o) { o.lastKey = null; this.update(o, false); },
};

/* ───────── المشاركة ───────── */
const listingUrl = l => `${location.origin}${location.pathname}#l/${l.id}`;
function openShareSheet(id) {
  const l = findL(id); if (!l) return;
  const url = listingUrl(l), msg = `${l.title} — ${fmt(l.price)} ر.س على تطبيق سوق`;
  const u = encodeURIComponent(url), m = encodeURIComponent(msg), mu = encodeURIComponent(`${msg}\n${url}`);
  const apps = [
    ['واتساب', '#25d366', icon('wa'), `https://wa.me/?text=${mu}`],
    ['تيليجرام', '#2aabee', icon('send', 'flip'), `https://t.me/share/url?url=${u}&text=${m}`],
    ['X', '#111', '<b style="font-family:Inter;font-size:22px">𝕏</b>', `https://twitter.com/intent/tweet?text=${m}&url=${u}`],
    ['رسالة', '#34c759', icon('chat'), `sms:?&body=${mu}`],
    ['البريد', '#0a84ff', icon('mail'), `mailto:?subject=${encodeURIComponent(l.title)}&body=${mu}`],
  ];
  openSheet(`<h3>مشاركة الإعلان</h3>
    <div class="share-prev">${mediaHTML(l)}<div><b>${esc(l.title)}</b><span class="num">${fmt(l.price)} ر.س</span></div></div>
    <div class="share-grid">
      ${apps.map(([n, bg, ic, href]) => `<a href="${href}" target="_blank" rel="noopener"><span class="si" style="background:${bg}">${ic}</span>${n}</a>`).join('')}
      ${navigator.share ? `<button data-action="share-native" data-id="${l.id}"><span class="si" style="background:var(--card2);color:var(--text)">${icon('share')}</span>المزيد</button>` : ''}
      <button data-action="share-copy" data-id="${l.id}"><span class="si" style="background:var(--lime);color:var(--lime-ink)">${icon('link')}</span>نسخ الرابط</button>
    </div>
    <div class="copy-row"><input value="${esc(url)}" readonly aria-label="رابط الإعلان"><button class="btn sm lime" data-action="share-copy" data-id="${l.id}">نسخ</button></div>`);
}

/* ───────── اللغة ───────── */
const LANGS = [['ar', 'العربية', '🇸🇦', true], ['en', 'English', '🇬🇧', true], ['ur', 'اردو', '🇵🇰', false], ['hi', 'हिन्दी', '🇮🇳', false], ['fil', 'Filipino', '🇵🇭', false], ['bn', 'বাংলা', '🇧🇩', false]];
function openLangSheet() {
  const cur = S.settings.lang || 'ar';
  openSheet(`<h3>${icon('globe', 'sm')} لغة التطبيق</h3><p class="sub">اختر لغة الواجهة</p>
    ${LANGS.map(([k, name, flag, ready]) => `<button class="opt ${cur === k ? 'on' : ''} ${ready ? '' : 'soon'}" data-action="lang" data-v="${k}"><span class="e">${flag}</span><span><b>${name}</b><span>${ready ? 'متاحة' : 'قريباً — الترجمة قيد الإعداد'}</span></span>${cur === k ? `<span class="chk">${icon('check')}</span>` : ''}</button>`).join('')}`);
}
function setLang(k) {
  const L = LANGS.find(x => x[0] === k);
  if (!L[3]) return toast(`${L[2]} ${L[1]} قريباً — بنبلغك أول ما تتوفر`);
  if ((S.settings.lang || 'ar') === k && LANG === k) return closeSheet();
  S.settings.lang = k; save(); closeSheet(); toast(k === 'en' ? 'Switching to English…' : 'جاري التحويل للعربية…'); window.keepPlace?.(); setTimeout(() => location.reload(), 250);
}

/* ───────── تعديل الملف الشخصي ───────── */
function openProfileSheet() {
  const ac = S.account;
  openSheet(`<h3>تعديل الملف الشخصي</h3><p class="sub">اسمك يظهر للمشترين في إعلاناتك ومحادثاتك</p>
    <form data-form="profile">
      <button type="button" class="pe-photo" data-action="photo-sheet">${avaHTML(USER.name, 'xl')}<span>${S.account.photo ? 'تغيير الصورة' : 'إضافة صورة شخصية'}</span></button>
      <div class="field"><label>الاسم</label><input class="input" name="name" value="${esc(USER.name)}" maxlength="30" required autocomplete="name"></div>
      <div class="field"><label>نبذة عنك (اختياري)</label><textarea class="input" name="bio" maxlength="140" rows="2" placeholder="مثال: أبيع أجهزة أصلية مع الفاتورة، والمعاينة في العقيق">${esc(S.account.bio || '')}</textarea></div>
      <div class="set-card" style="margin-bottom:14px">${accountRow('phone')}${accountRow('email')}</div>
      <div class="pe-save"><button class="btn lime block">حفظ</button></div>
    </form>`);

}
function saveProfile(fd) {
  const name = String(fd.get('name') || '').trim();
  if (!name) return toast('اكتب اسمك');
  USER.name = S.account.name = name;
  S.listings.filter(l => l.mine).forEach(l => { l.seller.name = name; });
  S.hood = fd.get('hood') || S.hood;
  S.account.bio = String(fd.get('bio') || '').trim().slice(0, 140);
  save(); closeSheet(); refreshVisible(); toast('✅ تم حفظ ملفك الشخصي');
}

/* ───────── ربط الجوال والإيميل (تحقق برمز — تجريبي محلياً) ───────── */
function openLinkSheet(kind) {
  const isPhone = kind === 'phone', cur = S.account[kind];
  openSheet(`<h3>${isPhone ? '📱 ربط رقم الجوال' : '✉️ ربط البريد الإلكتروني'}</h3>
    <p class="sub">${isPhone ? 'نستخدمه للتواصل مع المشترين واسترجاع حسابك' : 'نرسل لك عليه الإشعارات المهمة وإيصالات البيع'}</p>
    <form data-form="link-start" data-k="${kind}" id="linkForm">
      ${isPhone ? `<div class="phone-in field"><span class="cc">+966</span><input class="input" name="v" type="tel" inputmode="numeric" placeholder="5X XXX XXXX" maxlength="11" required value="${esc(cur ? cur.replace(/^\+966/, '') : '')}" autocomplete="tel-national"></div>`
        : `<div class="field"><input class="input" name="v" type="email" dir="ltr" placeholder="name@example.com" required value="${esc(cur || '')}" autocomplete="email"></div>`}
      <button class="btn lime block">إرسال رمز التحقق</button>
      ${cur ? `<button type="button" class="btn block" style="margin-top:8px" data-action="unlink" data-k="${kind}">فك الربط</button>` : ''}
    </form>`, { onMount: sh => setTimeout(() => $('input[name=v]', sh)?.focus(), 350) });
}
function linkStart(kind, raw) {
  let v = String(raw || '').trim();
  if (kind === 'phone') {
    v = v.replace(/[^\d]/g, '').replace(/^(966|0)/, '');
    if (!/^5\d{8}$/.test(v)) return toast('رقم الجوال لازم يبدأ بـ 5 ويتكون من 9 أرقام');
    v = '+966' + v;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return toast('اكتب بريد إلكتروني صحيح');
  const sh = $('.sheet');
  $('#linkForm', sh).outerHTML = `<form data-form="link-verify" data-k="${kind}" data-v="${esc(v)}">
      <p class="hint-s">أرسلنا رمز من 4 أرقام إلى <b dir="ltr">${esc(kind === 'phone' ? v.replace(/^\+966(\d{2})(\d{3})(\d{4})$/, '+966 $1 $2 $3') : v)}</b><br><small>(نسخة تجريبية: اكتب أي 4 أرقام)</small></p>
      <div class="otp">${[0, 1, 2, 3].map(i => `<input name="d${i}" inputmode="numeric" maxlength="1" aria-label="الرقم ${i + 1}" autocomplete="${i ? 'off' : 'one-time-code'}">`).join('')}</div>
      <button class="btn lime block">تأكيد</button>
    </form>`;
  const ins = $$('.otp input', sh);
  ins.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.replace(/\D/g, '').slice(-1);
      if (inp.value && ins[i + 1]) ins[i + 1].focus();
      if (ins.every(x => x.value)) inp.form.requestSubmit();
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
    inp.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (t.length === 4) { e.preventDefault(); ins.forEach((x, k) => { x.value = t[k]; }); inp.form.requestSubmit(); } });
  });
  setTimeout(() => ins[0].focus(), 50);
  haptic(8);
}
function linkVerify(f) {
  const code = $$('.otp input', f).map(i => i.value).join('');
  if (!/^\d{4}$/.test(code)) return toast('اكتب الرمز كامل');
  const wasOut = S.account.loggedOut; S.account[f.dataset.k] = f.dataset.v; S.account.loggedOut = false; save(); haptic(16);
  const after = ui.afterLink; ui.afterLink = null; if (after) setTimeout(after, 380);
  if (wasOut) { closeSheet(); refreshAll(); return toast('أهلاً بعودتك 👋'); }
  closeSheet();
  refreshAll();
  toast(f.dataset.k === 'phone' ? '✅ تم ربط رقم الجوال بحسابك' : '✅ تم ربط البريد الإلكتروني بحسابك');
}

/* ───────── Sheets: الحي + الإشعارات ───────── */
// a place typed any way: «الرياض المونسية», «المونسية، الرياض», «حي المونسية بالرياض» — each word counts on its own.
// Every word must be in the district or its city; onlyCity also accepts a city name alone.
function placeWords(q) {
  const w = norm(q).replace(/[,\-–—·./]/g, ' ').split(/\s+/).filter(x => x && x !== 'حي' && x !== 'في' && x !== 'al');
  return (w.length > 1 ? w.filter(x => !/^(?:مدينه|المنوره|المكرمه)$/.test(x)) : w).map(x => x.replace(/^ب?ال/, '')).filter(Boolean);
}
const placeText = s => norm(s) + (IS_EN ? ' ' + norm(T(s)) : '');
const cityHit = (c, ws) => { const t = placeText(c); return ws.length > 0 && ws.every(w => t.includes(w)); };
function hoodHit(h, ws, onlyCity) {
  const n = placeText(h), c = placeText(cityOf(h));
  return ws.length > 0 && ws.every(w => n.includes(w) || c.includes(w)) && (!!onlyCity || ws.some(w => n.includes(w)));
}
function hoodOptsHTML(q = '', act = 'set-hood', cur = S.hood) {
  const ws = placeWords(q), nq = ws.length > 0;
  if (!ui.hoodCity) ui.hoodCity = cityOf(cur);
  const lock = ui.hoodLock || null; // your own neighbourhood: manual fallback stays inside your current city
  const city = lock || (nq ? null : ui.hoodCity);
  const hoods = Object.keys(HOODS)
    .filter(h => (lock ? cityOf(h) === lock : true) && (nq ? hoodHit(h, ws, true) : cityOf(h) === city))
    .map(h => [h, active().filter(l => haversine(HOODS[h], l) <= 5).length])
    .sort((a, b) => (b[0] === cur) - (a[0] === cur) || b[1] - a[1]);
  const cities = (nq || lock) ? '' : `<div class="chips hood-cities">${CITIES.map(c => `<button class="chip sm ${c.id === city ? 'on' : ''}" data-action="hood-city" data-c="${c.id}">${c.id}</button>`).join('')}</div>`;
  return cities + (hoods.map(([h, n]) => `<button class="opt ${cur === h ? 'on' : ''}" data-action="${act}" data-v="${h}"><span class="e">🏘️</span><span><b>${hoodLabel(h)}</b><span>${n ? `${n} إعلان خلال 5 كم` : 'ما فيه إعلانات قريبة للحين'}</span></span>${cur === h ? `<span class="chk">${icon('check')}</span>` : ''}</button>`).join('')
    || `<div class="empty" style="padding:24px 10px"><div class="e">🔎</div>ما لقينا حي أو مدينة باسم «${esc(q)}»</div>`);
}
function openHoodPicker(o = {}) {
  const act = o.act || 'set-hood', cur = o.cur || S.hood;
  ui.hoodCity = cityOf(cur); ui.hoodLock = o.lock || null;
  openSheet(`<h3>${o.title || '📍 غيّر موقعك'}</h3><p class="sub">${o.sub || 'المسافات والنتائج القريبة تتحدث حسب الحي المختار'}</p>
    <label class="search hood-q">${icon('search', 'sm')}<input id="hoodQ" type="search" placeholder="ابحث عن حي أو مدينة… (مثلاً: حطين، جدة)" autocomplete="off"></label>
    ${o.gps === false ? '' : `<button class="opt gps" data-action="${o.gpsAct || 'use-gps'}"><span class="e">🎯</span><span><b>استخدم موقعي الحالي</b><span>نحدد أقرب حي لك تلقائياً</span></span></button>`}
    <div id="hoodList">${hoodOptsHTML('', act, cur)}</div>`, {
    onMount(sh) {
      if (o.field) sh.dataset.field = o.field;
      sh.dataset.hact = act; sh.dataset.hcur = cur;
      const i = $('#hoodQ', sh); i.addEventListener('input', () => { $('#hoodList', sh).innerHTML = hoodOptsHTML(i.value, act, cur); });
    },
  });
}
EXTRA_ACTIONS['hood-city'] = d => {
  ui.hoodCity = d.c; haptic(4);
  const sh = $('.sheet'), list = sh && $('#hoodList', sh); if (!list) return;
  const x = $('.hood-cities', list)?.scrollLeft || 0;
  list.innerHTML = hoodOptsHTML('', sh.dataset.hact || 'set-hood', sh.dataset.hcur || S.hood);
  const c = $('.hood-cities', list); if (c) c.scrollLeft = x;
};
function useGps(el) {
  if (!navigator.geolocation) return toast('جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً');
  const lbl = $('b', el); lbl.textContent = 'جاري تحديد موقعك…';
  navigator.geolocation.getCurrentPosition(pos => {
    const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const [best, d] = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], p)]).sort((a, b) => a[1] - b[1])[0];
    if (d > 40) { lbl.textContent = 'استخدم موقعي الحالي'; return toast('ما لقينا حي مسجّل قريب منك — اختر حيّك يدوياً 🙏'); }
    ACTIONS['set-hood']({ v: best });
  }, () => { lbl.textContent = 'استخدم موقعي الحالي'; toast('ما قدرنا نحدد موقعك — اسمح بالوصول للموقع أو اختر يدوياً'); }, { timeout: 8000, maximumAge: 60000 });
}
function openNotifs() {
  openSheet(`<h3>الإشعارات</h3><p class="sub">تنبيهات الطلبات والأسعار والرسائل</p>
    ${S.notifications.map(n => `<button class="notif ${n.read ? '' : 'unread'}" data-action="notif" data-id="${n.listingId || ''}" data-n="${n.id}"><span class="e">${n.icon}</span><span><p>${esc(n.text)}</p><span>${timeAgo(n.t)}</span></span></button>`).join('') || '<div class="empty">ما فيه إشعارات</div>'}`);
  S.notifications.forEach(n => { n.read = true; });
  save();
  setTimeout(() => renderTab(), 400);
}

/* =========================================================
   الأحداث
   ========================================================= */
const curOv = type => { const o = stack.at(-1); return o?.type === type ? o : null; };
const ACTIONS = {
  ...EXTRA_ACTIONS,
  tab: d => setTab(d.tab),
  open: d => { closeSheet(true); push('details', { id: +d.id }); },
  back: () => pop(),
  'close-sheet': () => closeSheet(),
  fav: (d, el) => {
    const id = +d.id, i = S.favorites.indexOf(id); const L0 = findL(id); if (i < 0 && L0 && !canFav(L0)) return toast(L0.mine ? 'هذا إعلانك 🙂' : 'هذا الإعلان انباع — ما ينحفظ بالمفضلة');
    if (i >= 0) S.favorites.splice(i, 1); else S.favorites.push(id);
    save(); haptic(10);
    $$(`.fav[data-id="${id}"]`).forEach(b => { b.classList.toggle('on', i < 0); b.classList.remove('pop'); b.offsetWidth; b.classList.add('pop'); });
    toast(i >= 0 ? 'أُزيل من المفضلة' : 'أُضيف للمفضلة 🤍');
    if (ui.tab === 'profile') setTimeout(() => renderTab(), 300);
  },
  cat: d => {
    if (ui.cat === d.cat) return;
    ui.cat = d.cat; ui.brand = ui.model = ui.year = null; haptic(5);
    const phone = typeof calmOn === 'function' && calmOn(), sl = $('.home-chips')?.scrollLeft || 0;
    const grid = $('#homeGrid');
    if (grid) { grid.style.transition = 'opacity .15s'; grid.style.opacity = 0; }
    setTimeout(() => {
      ui.animate = true; renderHome(); ui.animate = false;
      if (phone) return; // the phone keeps its own row in place (renderHomeV2)
      const row = $('.home-chips'), ch = row && $(`.chip[data-cat="${d.cat}"]`, row);
      if (!row) return; row.scrollLeft = sl;
      if (ch) { const r = row.getBoundingClientRect(), c = ch.getBoundingClientRect(); row.scrollBy({ left: (c.left + c.width / 2) - (r.left + r.width / 2), behavior: 'smooth' }); }
    }, 140);
  },
  'pick-hood': () => openHoodPicker(),
  'set-hood': d => { S.hood = d.v; S.hoodPicked = true; save(); closeSheet(); refreshVisible(); toast(`📍 موقعك الحين: ${hoodLabel(d.v)}`); },
  notifs: () => openNotifs(),
  notif: d => {
    closeSheet(true); const l = d.id && findL(d.id); if (!l) return;
    push('details', { id: l.id });
    const n = d.n && S.notifications.find(x => x.id === d.n), W = n?.want && l.status === 'active' ? S.buyerRadars.filter(r => n.want.includes(r.id)) : [];
    if (W.length) setTimeout(() => showRadarHit(l, W), 450); // «فيه من يدوّر»: straight to the people, with the button that writes to them
  },
  voice: d => openVoice(d.mode),
  'open-search': () => push('search'),
  results: d => { const f = filtersFromQuery(d.q); addRecent(d.q); push('results', { f: ui.tab === 'assistant' ? f : homeArea(f) }); },
  'clear-recent': () => { S.recent = []; save(); const o = curOv('search'); o && OVR.search.body(o, ''); },
  nearby: d => {
    const focus = d.focus ? +d.focus : null;
    const r = focus ? ([2, 5, 10, 15].find(x => x >= dist(findL(focus))) || 15) : 10;
    push('map', { f: d.q ? filtersFromQuery(d.q) : null, focus, radius: r });
  },
  'map-snap': d => { const o = curOv('map'); if (!o) return; o.data.radius = +d.v; $('#mRange', o.el).value = d.v; OVR.map.update(o, false); OVR.map.fit(o); haptic(6); },
  'map-sheet': () => { const o = curOv('map'); $('#mSheet', o.el).classList.toggle('collapsed'); haptic(5); },
  'map-locate': (d, el) => {
    const o = curOv('map'); if (!o) return;
    const c = here(); haptic(8);
    // الضغطة الأولى: يرجعك لموقعك (زي قوقل ماب) — الثانية: يعرض نطاق البحث كامل
    if (el.classList.contains('on')) { el.classList.remove('on'); OVR.map.fit(o); return; }
    el.classList.add('on');
    if (o.map) o.map.flyTo([c.lat, c.lng], 15, { duration: 0.8 });
    const me = $('.me-pin', o.el); if (me) { me.classList.remove('ping'); me.offsetWidth; me.classList.add('ping'); }
    toast(`📍 موقعك: حي ${S.hood}`);
  },
  'map-all': () => { const o = curOv('map'); const f = o.data.f ? { ...o.data.f } : filtersFromQuery(''); const cat = o.data.cat !== undefined ? o.data.cat : f.cat || null; if (cat !== (f.cat || null)) { f.cat = cat; f.brand = f.model = f.yearMin = f.yearMax = null; } f.radius = [2, 5, 10].find(x => x >= o.data.radius) || 0; f.sort = 'near'; push('results', { f, view: 'list' }); },
  pin: d => { const o = curOv('map'); if (o) OVR.map.select(o, +d.id, true); },
  'r-view': d => {
    const o = curOv('results'); if (!o) return;
    if (d.v === 'map' && h2Phone() && !o.data.f.radius) {
      const f = o.data.f, L = resLoc(f); // same hand-off as the home page: the map opens on the picked area
      if (L.city || L.region) return push('map', { f: { ...f, city: null, hood: null, region: null }, area: { city: L.city, hood: L.hood, region: L.city ? null : L.region, label: h2LocLabel(L)[0] }, radius: RMAX });
    }
    if (d.v === 'map') return push('map', { f: o.data.f, radius: o.data.f.radius || 10 });
    o.data.view = d.v;
    setH2View(d.v); save(); if (ui.tab === 'home') refreshHomeList(); // one choice for home and results
    OVR.results.refresh(o, true); haptic(5);
  },
  'r-rm': d => {
    const o = curOv('results'), f = o.data.f;
    if (d.k === 'km') f.kmMax = null; else if (d.k === 'cat') { f.cat = null; f.brand = f.model = f.yearMin = f.yearMax = f.kmMax = null; } else if (d.k === 'brand') { f.brand = f.model = null; } else if (d.k === 'model') f.model = null; else if (d.k === 'year') { f.yearMin = f.yearMax = null; } else if (d.k === 'max') f.maxPrice = null; else if (d.k === 'hood') f.hood = null;
    else if (d.k === 'min') f.minPrice = null; else if (['cond', 'ptype', 'city', 'hood', 'age'].includes(d.k)) f[d.k] = null; else if (['confirmed', 'deals'].includes(d.k)) f[d.k] = false;
    else if (d.k === 'kws') f.kws = [];
    if (['cat', 'brand', 'model', 'kws', 'year'].includes(d.k)) f.q = f.said = f.asName = f.kws.length ? ownPhrase(f) : ''; // nothing of the old words keeps working out of sight
    o.data.saved = false; OVR.results.refresh(o, true); haptic(5);
  },
  // «القريب» and «المدينة» exclude each other (like the filter sheet): near = around you, closest first
  'r-near': () => {
    const o = curOv('results'), f = o.data.f;
    if (f.radius) { f.radius = 0; if (f.sort === 'near') f.sort = 'auto'; } else { f.radius = NEAR_KM; f.city = f.hood = f.region = null; if (f.sort === 'auto') f.sort = 'near'; }
    o.data.saved = false; OVR.results.refresh(o, true); haptic(5);
  },
  // «المدينة» opens the full, fixed list of supported cities («كل المدن» first, yours next) with a search box;
  // every city can be picked, results or not (no counts)
  'r-city': () => {
    const o = curOv('results'); if (!o) return;
    const f = o.data.f, mine = cityOf(S.hood), cur = f.city || '';
    const cities = CITIES.map(c => c.id).sort((a, b) => (b === mine) - (a === mine));
    const row = (v, ico, t, sub = '') => `<button type="button" class="opt sort-opt ${cur === v ? 'on' : ''}" data-action="r-city-set" data-v="${esc(v)}" data-n="${esc(norm(t + ' ' + v))}" aria-pressed="${cur === v}"><span class="e">${ico}</span><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="rg-radio ${cur === v ? 'on' : ''}"></span></button>`;
    openSheet(`<div class="sh-head"><h3>اختر المدينة</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div>
      <input class="input city-q" id="cityQ" type="search" placeholder="ابحث عن مدينة" autocomplete="off" enterkeyhint="search" aria-label="ابحث عن مدينة">
      <div class="sort-list" id="cityList">${row('', '🇸🇦', 'كل المدن')}${cities.map(c => row(c, icon('pin', 'sm'), esc(cityLbl(c)), c === mine ? 'مدينتك' : '')).join('')}</div>
      <p class="f-note city-none" id="cityNone" hidden>ما لقينا مدينة بهالاسم</p>`, {
      onMount: sh => {
        const q = $('#cityQ', sh);
        q.addEventListener('input', () => {
          const t = norm(q.value.trim()).replace(/^ال/, '');
          let shown = 0;
          $$('#cityList [data-action="r-city-set"]', sh).forEach(b => { const ok = !t || b.dataset.n.includes(t); b.hidden = !ok; if (ok) shown++; });
          $('#cityNone', sh).hidden = shown > 0;
        });
      },
    });
  },
  'r-city-set': d => {
    const o = curOv('results'); if (!o) return;
    const f = o.data.f;
    f.city = d.v || null;
    if (f.city) { f.radius = 0; f.hood = null; if (f.sort === 'near') f.sort = 'auto'; }
    o.data.saved = false; closeSheet(); haptic(5); OVR.results.refresh(o, true);
  },
  'r-city-clear': () => { const o = curOv('results'); if (!o) return; o.data.f.city = null; if (h2Phone()) o.data.f.hood = o.data.f.region = null; o.data.saved = false; OVR.results.refresh(o, true); haptic(5); },
  // «الأحدث» / «الأقل سعراً» pick the order; tapping «الأقل سعراً» again goes back to the newest
  'r-qsort': d => {
    const o = curOv('results'), f = o.data.f;
    f.sort = d.v === 'cheap' && f.sort === 'cheap' ? 'auto' : d.v;
    OVR.results.refresh(o, true); haptic(5);
  },
  'r-sort': () => { const o = curOv('results'), ks = Object.keys(SORTS); o.data.f.sort = ks[(ks.indexOf(o.data.f.sort) + 1) % ks.length]; OVR.results.refresh(o, true); },
  'save-search': () => {
    const o = curOv('results'); if (!o || o.data.saved) return;
    const f = o.data.f, res = applyFilters(f);
    const item = f.kws.length ? itemLabel([ownPhrase(f)], f.cat) : f.model ? modelName(f.cat, f.brand, f.model) : f.brand ? brandName(f.cat, f.brand) : f.cat ? catById(f.cat).name : f.said || f.q || 'بحث محفوظ';
    S.myRadars.unshift({ id: 'r' + uid(), item, cat: f.cat || '', brand: f.brand || null, model: f.model || null, keywords: f.kws.slice(), maxPrice: f.maxPrice || 9e9, hood: f.hood || 'أي حي', createdAt: Date.now() });
    save(); o.data.saved = true; OVR.results.refresh(o); haptic(14);
    toast('🔔 تم حفظ البحث — بنبلغك أول ما ينزل إعلان مطابق', 'radar');
  },
  'chat-start': d => startChat(+d.id),
  'open-chat': d => push('chat', { id: d.id }),
  'draft-gps': (d, el) => souqGps(h => { if (!ui.draft) return; ui.draft.hood = h; closeSheet(); renderAdd(); $('#fr-hood')?.classList.add('flash'); }, el),
  'quick-msg': d => { const o = curOv('chat'); if (o) OVR.chat.send(o, d.text); },
  offer: d => openOfferSheet(+d.id),
  'all-comments': () => { const o = curOv('details'); o.allComments = true; OVR.details.render(o); },
  share: d => openShareSheet(+d.id),
  'share-native': d => {
    const l = findL(d.id);
    navigator.share?.({ title: l.title, text: `${l.title} — ${fmt(l.price)} ر.س`, url: listingUrl(l) }).catch(() => { });
  },
  'share-copy': (d, el) => {
    const url = listingUrl(findL(d.id));
    const done = () => { haptic(10); el.innerHTML = `${icon('check', 'sm')} تم النسخ`; toast('🔗 تم نسخ رابط الإعلان'); setTimeout(() => { el.innerHTML = 'نسخ'; }, 1800); };
    (navigator.clipboard?.writeText(url) || Promise.reject()).then(done, () => { const i = $('.copy-row input'); i?.select(); document.execCommand?.('copy'); done(); });
  },
  filters: () => { const o = curOv('results'); openFilterSheet(o ? o.data.f : null); },
  'zoom-photo': d => { const o = curOv('details'); if (o) openLightbox(o.data.id, +d.i); },
  'g-step': d => { const o = curOv('details'); if (o) OVR.details.step(o, +d.d); },
  'l-phone': d => { const l = findL(d.id); l.showPhone = l.showPhone === false; save(); haptic(8); const o = curOv('details'); o && OVR.details.render(o); toast(l.showPhone ? '📞 رقمك ظاهر في هذا الإعلان' : '🔒 رقمك مخفي — التواصل بالمحادثة فقط'); },
  'use-gps': (d, el) => useGps(el),
  'home-sort': () => openHomeSort(),
  'home-sort-set': d => { S.settings.homeSort = d.v; save(); closeSheet(); refreshHomeList(); haptic(6); },
  'home-view': d => { if (S.settings.homeView === d.v) return; S.settings.homeView = d.v; save(); refreshHomeList(); haptic(5); },
  'home-confirmed': () => { S.settings.homeConfirmed = !S.settings.homeConfirmed; save(); refreshHomeList(); haptic(5); },
  'draft-phone': (d, el) => { const on = ui.draft.showPhone = ui.draft.showPhone === false; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); el.previousElementSibling.querySelector('b').textContent = on ? 'المشتري يقدر يتصل ويراسلك واتساب' : 'مخفي — التواصل بالمحادثة فقط'; haptic(6); },
  lang: d => setLang(d.v),
  'open-lang': () => openLangSheet(),
  'edit-profile': () => openProfileSheet(),
  'map-cat': d => { const o = curOv('map'); if (!o) return; o.data.cat = d.v === 'all' ? null : d.v; OVR.map.update(o, false); OVR.map.renderCats(o); haptic(5); },
  'msg-f': d => { if (ui.msgF === d.v) return; ui.msgF = d.v; haptic(5); renderConvoList(true); $$('.msg-tools .chip').forEach(c => c.classList.toggle('on', c.dataset.v === d.v)); const h = $('#msgHint span'); if (h) { h.textContent = MSG_FILTERS.find(x => x[0] === d.v)[3]; h.parentElement.classList.remove('flash'); h.parentElement.offsetWidth; h.parentElement.classList.add('flash'); } },
  theme: d => { setTheme(d.v); const so = curOv('settings'); if (so) layoutSegs(so.el); },
  'set-toggle': (d, el) => { S.settings[d.k] = !S.settings[d.k]; save(); el.classList.toggle('on', S.settings[d.k]); el.setAttribute('aria-checked', S.settings[d.k]); haptic(8); },
  'link-phone': () => openLinkSheet('phone'),
  'link-email': () => openLinkSheet('email'),
  'unlink': d => { S.account[d.k] = null; save(); closeSheet(); refreshAll(); toast(d.k === 'phone' ? 'تم فك ربط الجوال' : 'تم فك ربط الإيميل'); },
  'go-settings': () => push('settings'),
  sold: d => { const l = findL(d.id); l.status = 'sold'; l.archive = S.settings.archiveVis === 'private' ? 'private' : 'public'; save(); haptic(16); refreshVisible(); toast('🎉 مبروك البيع! تمت أرشفة الإعلان'); },
  relist: d => { const l = findL(d.id); l.status = 'active'; l.postedAt = l.bumpedAt = Date.now(); l.confirmed = todayStr(); save(); refreshVisible(); toast('↺ تمت إعادة نشر الإعلان'); },
  ptab: d => {
    if (ui.profileTab === d.v) return;
    ui.profileTab = d.v; haptic(5);
    const y = baseEl().scrollTop; renderProfile(); layoutSegs(baseEl()); baseEl().scrollTop = y;
  },
  ptype: (d, el) => {
    const sh = el.closest('.sheet');
    $$('[data-action="ptype"]', sh).forEach(b => b.classList.toggle('on', b === el));
    layoutSegs(sh);
    const pt = $('input[name=pt]', sh); if (pt) pt.value = d.v;
    const h = $('#ptHint', sh); if (h) h.textContent = d.v === 'negotiable' ? 'المشترين يقدرون يرسلون لك سومهم، وأنت تقرر.' : 'المشتري يشوف السعر ثابت، وما يطلع له زر السوم.';
    const mb = $('#minBox', sh); if (mb) mb.hidden = d.v !== 'negotiable';
  },
  'radar-open': d => openRadarSheet({ item: d.item, cat: d.cat, max: d.max, hood: d.hood }),
  'radar-del': d => { S.myRadars = S.myRadars.filter(r => r.id !== d.id); save(); renderProfile(); layoutSegs(baseEl()); toast('تم حذف التنبيه'); },
  'radar-view': d => {
    const r = S.myRadars.find(x => x.id === d.id);
    push('results', { f: { q: r.quick ? '' : r.item, cat: r.cat || null, brand: r.brand || null, model: r.model || null, year: r.year || null, hood: r.hood !== 'أي حي' ? r.hood : null, maxPrice: r.maxPrice >= 9e9 ? null : r.maxPrice, kws: (r.keywords || []).slice(), radius: 0, sort: 'deal' }, saved: true });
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
    if (!confirm(T('إعادة ضبط كل البيانات التجريبية؟'))) return;
    const keepAcct = S.account; clearStack(); localStorage.removeItem(STORE_KEY); S = seedState(); migrateV4(S); migrateV5(S); migrateV6(S); migrateV7(S); migrateV8(S); migrateV9(S); migrateV10(S); fixV10Photos(S); migrateV11(S); S.account = keepAcct || { phone: null, email: null }; ui.assistant = []; ui.draft = null; save(); ui.tab = ''; setTab('home'); toast('تمت إعادة الضبط');
  },
};

document.addEventListener('click', e => {
  if (e.isTrusted && e.detail && Date.now() - (ui.sheetAt || 0) < 260 && e.target.closest?.('.sheet')) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// the page frames never move by themselves: a browser that scrolls to a field or a section may not push the top bar away
document.addEventListener('scroll', e => { const t = e.target; if (t.nodeType === 1 && t.scrollTop && t.matches('#app, #stack, #device, .overlay, #sheet-root') && /hidden|clip/.test(getComputedStyle(t).overflowY)) t.scrollTop = 0; }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]');
  if (!t || t.tagName === 'A') return;
  const fn = ACTIONS[t.dataset.action];
  if (fn) { e.preventDefault(); e.stopPropagation(); fn(t.dataset, t, e); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#sheet-root').classList.contains('open')) ACTIONS['close-sheet']({}); else if (stack.length) pop(); }
  if (e.key === 'Enter' && e.target.matches?.('[role=button][data-action]')) e.target.click();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (EXTRA_FORMS[f.dataset.form]) return EXTRA_FORMS[f.dataset.form](f);
  switch (f.dataset.form) {
    case 'search': { const q = fd.get('q').trim(); if (q) { addRecent(q); push('results', { f: homeArea(filtersFromQuery(q)) }); } break; }
    case 'assistant': { const inp = f.querySelector('input'); if (ui.asAtt) assistantPhotoSend(ui.asAtt, inp.value); else assistantSend(inp.value); inp.value = ''; break; }
    case 'quick': runExtraction(fd.get('t')); break;
    case 'chat': { if (rec.mr) { stopRec(true); break; } const o = curOv('chat'); const inp = f.querySelector('input'); OVR.chat.send(o, inp.value); inp.value = ''; f.querySelector('.send').classList.remove('ready'); f.classList.remove('typing'); break; }
    case 'radar': saveRadar(fd); break;
    case 'offer': submitOffer(+f.dataset.id, +fd.get('v')); break;
    case 'field': applyField(f.dataset.f, fd.get('v'), { min: fd.get('min'), pt: fd.get('pt') }); break;
    case 'link-start': linkStart(f.dataset.k, fd.get('v')); break;
    case 'link-verify': linkVerify(f); break;
    case 'filters': applyFilterForm(f); break;
    case 'profile': saveProfile(fd); break;
    case 'comment': {
      if (requireLogin('عشان تعلّق')) return;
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
enableTabDrag();
enableDragScroll();
window.addEventListener('resize', () => { layoutSegs(); inkTo(TABS.indexOf(ui.tab), true); });
renderTab(true);
inkTo(0, true);
document.fonts?.ready.then(() => inkTo(TABS.indexOf(ui.tab), true));
// رابط إعلان مباشر (#l/ID) من زر المشاركة
function openFromHash() { if (Date.now() - (window.__popAt || 0) < 400) return; const m = location.hash.match(/^#l\/(\d+)$/); if (m && findL(m[1]) && !(stack.at(-1)?.type === 'details' && +stack.at(-1).data?.id === +m[1])) push('details', { id: +m[1] }); } // batch 1: the #l/ID link stays, so a second refresh still opens the ad
openFromHash();
window.addEventListener('hashchange', openFromHash);
