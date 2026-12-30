/* تحديد الموقع بدقة + اسم الحي الحقيقي (مجاني: GPS الجوال + خرائط OpenStreetMap بدون مفاتيح)
   قبل: كان يقرب لأقرب حي من قائمتنا الصغيرة، فلو حيّك مو فيها يطلع حي بعيد.
   الحين: ياخذ أدق قراءة من الجوال، ويسأل عن اسم الحي الفعلي، ولو الحي جديد علينا نضيفه بإحداثياتك. */
const MYHOODS_KEY = 'souq_my_hoods';

/* Map tiles source. The public OSM servers forbid heavy/commercial use, so the provider is one setting:
   set CLOUD_CFG.tiles = { url: 'https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=…', attr: '© MapTiler © OpenStreetMap' }
   (a domain-restricted public key — safe in the front end). Until then we fall back to OSM. */
function souqTiles() {
  const t = (typeof CLOUD_CFG === 'object' && CLOUD_CFG.tiles) || null;
  return t && t.url ? t : { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap' };
}

/* كل أحياء ومدن السعودية (من sa-places.js) — نضيفها بدون ما نلمس أحياءنا الأساسية.
   لو نفس اسم الحي موجود في مدينة ثانية نسميه «الحي - المدينة» عشان ما يتلخبطون */
const CORE_HOODS = new Set(Object.keys(HOODS));
if (typeof SA_PLACES === 'object') {
  for (const [city, list] of Object.entries(SA_PLACES)) for (const [n, lat, lng] of list) {
    const ex = HOODS[n];
    if (ex && ex.city === city) continue;                 // نفس الحي عندنا من قبل
    const key = ex ? `${n} - ${city}` : n;
    if (!HOODS[key]) HOODS[key] = { lat, lng, city, osm: 1 };
  }
}
/* فهم البحث: الأحياء الجديدة كثيرة وبعض أسمائها كلمات عامة («السلام»، «البحر»)،
   فنتعرف عليها بس إذا انكتب قبلها «حي». أحياءنا الأساسية تبقى زي ما هي */
{
  let cache = null;
  const build = () => Object.keys(HOODS).sort((a, b) => b.length - a.length).map(h => {
    const core = norm(h.split(' - ')[0]).replace(/^ال/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return [h, HOODS[h].osm ? new RegExp('(^|\\s)حي (ال)?' + core + '(\\s|$)') : new RegExp('(^|\\s)(حي |في |ب|بال)?(ال)?' + core + '(\\s|$)')];
  });
  detectHood = function (text) {
    if (!cache || cache.n !== Object.keys(HOODS).length) { cache = build(); cache.n = Object.keys(HOODS).length; }
    const t = norm(text);
    // الحي في مدينة المستخدم أول
    const hit = cache.filter(([, re]) => re.test(t)).map(([h]) => h);
    return hit.find(h => typeof S !== 'undefined' && S && HOODS[h].city === cityOf(S.hood)) || hit[0] || null;
  };
}
// نرجّع الأحياء اللي اكتشفناها من موقع المستخدم قبل ما يرسم التطبيق أي شي
try { Object.entries(JSON.parse(localStorage.getItem(MYHOODS_KEY) || '{}')).forEach(([h, v]) => { if (!HOODS[h] && v && isFinite(v.lat) && isFinite(v.lng)) HOODS[h] = { lat: +v.lat, lng: +v.lng, city: String(v.city || 'الرياض'), own: 1 }; }); } catch { }

/* أدق قراءة GPS خلال ثواني (الجوال يبدأ تقريبي من الأبراج/الواي فاي ثم يدقّق) */
function souqFix(maxMs = 9000) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('nogeo'));
    let best = null, done = false;
    const end = () => { if (done) return; done = true; navigator.geolocation.clearWatch(w); clearTimeout(t); best ? res(best) : rej(new Error('nofix')); };
    const w = navigator.geolocation.watchPosition(p => {
      if (!best || p.coords.accuracy < best.acc) best = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) };
      if (best.acc <= 35) end();
    }, e => { if (e.code === 1) { done = true; navigator.geolocation.clearWatch(w); clearTimeout(t); rej(e); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: maxMs });
    const t = setTimeout(end, maxMs);
  });
}

/* اسم الحي والمدينة من الإحداثيات */
async function souqReverse(p) {
  const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1&accept-language=ar&lat=${p.lat.toFixed(5)}&lon=${p.lng.toFixed(5)}`;
  const r = await fetch(u, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('geo ' + r.status);
  const a = (await r.json()).address || {};
  const clean = s => String(s || '').replace(/[<>"'`]/g, '').replace(/^\s*حي\s+/, '').trim().slice(0, 40);
  const hood = clean(a.neighbourhood || a.suburb || a.quarter || a.city_district || a.residential || '');
  const city = clean(a.city || a.town || a.village || a.county || a.state || '');
  return { hood, city };
}

const _nh = s => norm(String(s)).replace(/^ال/, '').replace(/\s+/g, '');
async function souqLocateHood() {
  const p = await souqFix();
  // المدينة: من قائمتنا (الأقرب)، ونتأكد من الاسم الحقيقي لو وصلنا
  const near = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], p)]).sort((a, b) => a[1] - b[1]);
  let city = near[0] ? cityOf(near[0][0]) : 'الرياض';
  let name = null;
  /* Local first (free, instant, no rate limits): our own list has ~4k neighbourhood centres.
     If the nearest one is close and clearly closer than the runner-up, that's the answer — no network call.
     Only ambiguous spots (on a border, or far from any known centre) ask the public geocoder, and the answer is cached. */
  const [h1, d1] = near[0] || [], d2 = near[1] ? near[1][1] : Infinity;
  if (h1 && d1 <= 1.5 && d2 - d1 >= 0.35) return { hood: h1, acc: p.acc, p, local: true };
  const ck = 'souq_geo_' + p.lat.toFixed(3) + ',' + p.lng.toFixed(3);
  try {
    let g = null; try { g = JSON.parse(localStorage.getItem(ck) || 'null'); } catch { }
    if (!g) { g = await souqReverse(p); try { localStorage.setItem(ck, JSON.stringify(g)); } catch { } }
    const c = CITIES.find(x => g.city && (_nh(g.city).includes(_nh(x.id)) || _nh(x.id).includes(_nh(g.city))));
    if (c) city = c.id;
    if (g.hood && _nh(g.hood) !== _nh(g.city)) {
      const same = Object.keys(HOODS).filter(h => _nh(h.split(' - ')[0]) === _nh(g.hood));
      name = same.find(h => HOODS[h].city === city) || same.sort((a, b) => haversine(HOODS[a], p) - haversine(HOODS[b], p)).find(h => haversine(HOODS[h], p) < 8) || null;
      if (!name && HOODS[g.hood]) g.hood = `${g.hood} - ${city}`;
      if (!name) { // حي جديد علينا: نضيفه بإحداثياتك الحقيقية
        name = g.hood;
        HOODS[name] = { lat: p.lat, lng: p.lng, city };
        try { const m = JSON.parse(localStorage.getItem(MYHOODS_KEY) || '{}'); m[name] = HOODS[name]; localStorage.setItem(MYHOODS_KEY, JSON.stringify(m)); } catch { }
      }
    }
  } catch { }
  // ما قدرنا نعرف الاسم (بدون نت مثلاً): أقرب حي معروف لكن بس لو فعلاً قريب
  if (!name) { if (near[0] && near[0][1] <= 3) name = near[0][0]; else throw Object.assign(new Error('far'), { far: near[0] }); }
  return { hood: name, acc: p.acc, p };
}

/* يشغّل التحديد ويحدّث الزر والرسائل */
async function souqGps(apply, el) {
  const lbl = el && $('b', el), old = lbl?.textContent;
  if (lbl) lbl.textContent = 'جاري تحديد موقعك بدقة…'; else toast('📍 جاري تحديد موقعك بدقة…');
  try {
    const r = await souqLocateHood();
    apply(r.hood);
    toast(`📍 حي ${r.hood}، ${cityOf(r.hood)}${r.acc > 150 ? ' — الدقة ضعيفة، تأكد إنه حيّك' : ''}`);
  } catch (e) {
    if (e.code === 1) toast('اسمح للتطبيق بالوصول للموقع من إعدادات الجوال، أو اختر الحي يدوياً');
    else if (e.far) toast('ما قدرنا نعرف اسم حيّك — اكتبه في البحث 🙏');
    else toast('ما قدرنا نحدد موقعك — تأكد إن الموقع (GPS) شغال أو اختر يدوياً');
  } finally { if (lbl && lbl.isConnected) lbl.textContent = old; }
}

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  ACTIONS['use-gps'] = (d, el) => souqGps(h => ACTIONS['set-hood']({ v: h }), el);
  ACTIONS['ob-gps'] = (d, el) => souqGps(h => { S.hood = h; S.hoodPicked = true; ui.obCity = cityOf(h); save(); obRender(); }, el);
  ACTIONS['rn-gps'] = () => souqGps(h => { const o = curOv('reqnew'); if (o) { o.data.d.hood = h; rerenderKeep(o); } });
}, 0));

