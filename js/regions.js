/* =========================================================
   سوق — كل مدن المملكة + أقسام أكثر (على طريقة حراج ومستعمل)
   يُحمّل بعد data.js ويوسّع HOODS و CATS و SEED_LISTINGS
   ========================================================= */

// المدن ومراكزها (تقريبية)
const CITIES = [
  { id: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { id: 'جدة', lat: 21.5433, lng: 39.1728 },
  { id: 'مكة', lat: 21.3891, lng: 39.8579 },
  { id: 'المدينة', lat: 24.4672, lng: 39.6112 },
  { id: 'الدمام', lat: 26.4207, lng: 50.0888 },
  { id: 'الخبر', lat: 26.2172, lng: 50.1971 },
  { id: 'الأحساء', lat: 25.3833, lng: 49.5867 },
  { id: 'الجبيل', lat: 27.0046, lng: 49.6460 },
  { id: 'الطائف', lat: 21.2703, lng: 40.4158 },
  { id: 'أبها', lat: 18.2164, lng: 42.5053 },
  { id: 'خميس مشيط', lat: 18.3000, lng: 42.7333 },
  { id: 'تبوك', lat: 28.3838, lng: 36.5550 },
  { id: 'بريدة', lat: 26.3592, lng: 43.9818 },
  { id: 'عنيزة', lat: 26.0840, lng: 43.9935 },
  { id: 'حائل', lat: 27.5114, lng: 41.7208 },
  { id: 'جازان', lat: 16.8892, lng: 42.5511 },
  { id: 'نجران', lat: 17.4924, lng: 44.1277 },
  { id: 'ينبع', lat: 24.0890, lng: 38.0618 },
  { id: 'الخرج', lat: 24.1556, lng: 47.3120 },
  { id: 'الباحة', lat: 20.0129, lng: 41.4677 },
  { id: 'الجوف', lat: 29.9697, lng: 40.2064 },
  { id: 'عرعر', lat: 30.9753, lng: 41.0381 },
];

// أحياء باقي المدن (أسماء الأحياء ما تتكرر عشان الحي يدل على مدينته)
const CITY_HOODS = {
  'جدة': { 'الحمراء': [21.5169, 39.1662], 'الشاطئ': [21.5990, 39.1120], 'الصفا': [21.5850, 39.2090], 'النعيم': [21.6170, 39.1550], 'السلامة': [21.5880, 39.1490], 'المروة': [21.6230, 39.2050], 'أبحر الشمالية': [21.7400, 39.1100], 'الزهراء': [21.5650, 39.1350], 'البوادي': [21.5900, 39.1700], 'الرحاب': [21.5560, 39.2220] },
  'مكة': { 'العزيزية': [21.4050, 39.8880], 'الشوقية': [21.3650, 39.8340], 'العوالي': [21.3590, 39.8710], 'النسيم': [21.3990, 39.8480], 'الزاهر': [21.4330, 39.8070], 'الششة': [21.4060, 39.8510] },
  'المدينة': { 'قباء': [24.4400, 39.6170], 'العيون': [24.5050, 39.5700], 'شوران': [24.4120, 39.6050], 'الحرة الشرقية': [24.4630, 39.6450], 'سلطانة': [24.4870, 39.5900], 'الدفاع': [24.4980, 39.6300] },
  'الدمام': { 'الشاطئ الغربي': [26.4560, 50.0980], 'الفيصلية': [26.4060, 50.0500], 'النور': [26.3710, 50.0430], 'الجلوية': [26.4300, 50.0950], 'المزروعية': [26.4140, 50.0750], 'الفيحاء': [26.3870, 50.0820] },
  'الخبر': { 'العقربية': [26.2930, 50.1990], 'الراكة': [26.3270, 50.2060], 'الثقبة': [26.2700, 50.1960], 'الحزام الذهبي': [26.2450, 50.2050], 'الخبر الشمالية': [26.2990, 50.2130], 'الجسر': [26.2100, 50.1850] },
  'الأحساء': { 'المبرز': [25.4100, 49.5800], 'الهفوف': [25.3640, 49.5860], 'محاسن': [25.3910, 49.6050], 'المزروع': [25.3750, 49.6000] },
  'الجبيل': { 'الفناتير': [27.0700, 49.5800], 'الدفي': [27.0500, 49.5800], 'جلمودة': [27.0200, 49.6200] },
  'الطائف': { 'الحوية': [21.4260, 40.4950], 'شهار': [21.2470, 40.4140], 'الشفا': [21.0700, 40.3600], 'القمرية': [21.2830, 40.3950], 'الوشحاء': [21.2600, 40.4400] },
  'أبها': { 'المنسك': [18.2200, 42.5200], 'الخالدية': [18.2350, 42.5000], 'السد': [18.2040, 42.5130], 'المفتاحة': [18.2210, 42.5060] },
  'خميس مشيط': { 'الراقي': [18.3120, 42.7380], 'ضمك': [18.2950, 42.7600], 'الموسى': [18.3080, 42.7230] },
  'تبوك': { 'المصيف': [28.4000, 36.5800], 'الأخضر': [28.3700, 36.5700], 'المروج الشمالي': [28.4100, 36.5400] },
  'بريدة': { 'الإسكان': [26.3400, 43.9500], 'الريان': [26.3600, 43.9900], 'الخليج': [26.3800, 44.0000], 'النقع': [26.3300, 43.9700] },
  'عنيزة': { 'الشبيلي': [26.0900, 43.9900], 'الفاخرية': [26.0750, 44.0000] },
  'حائل': { 'المنتزه': [27.5300, 41.7000], 'النقرة': [27.5000, 41.6900], 'الزبارة': [27.5200, 41.7400] },
  'جازان': { 'الروابي': [16.9000, 42.5600], 'السويس': [16.8800, 42.5700], 'المطار': [16.9000, 42.5850] },
  'نجران': { 'الفهد': [17.5100, 44.1700], 'الضيافة': [17.5000, 44.1500], 'أبا السعود': [17.4950, 44.1100] },
  'ينبع': { 'الصريف': [24.0900, 38.0700], 'السميري': [24.0800, 38.0500], 'ينبع الصناعية': [23.9900, 38.2300] },
  'الخرج': { 'السيح': [24.1600, 47.3100], 'الخزامى': [24.1400, 47.3200] },
  'الباحة': { 'الحاوية': [20.0200, 41.4700], 'شهبة': [20.0000, 41.4600] },
  'الجوف': { 'سكاكا': [29.9700, 40.2000], 'دومة الجندل': [29.8100, 39.8700] },
  'عرعر': { 'المساعدية': [30.9800, 41.0300], 'الناصرية': [30.9650, 41.0450] },
};
Object.values(HOODS).forEach(h => { if (!h.city) h.city = 'الرياض'; });
for (const [city, hs] of Object.entries(CITY_HOODS))
  for (const [h, [lat, lng]] of Object.entries(hs)) if (!HOODS[h]) HOODS[h] = { lat, lng, city };

const cityOf = h => HOODS[h]?.city || 'الرياض';
const hoodsOf = city => Object.keys(HOODS).filter(h => HOODS[h].city === city);
const hoodLabel = h => `حي ${String(h || '').split(' - ')[0]}، ${cityOf(h)}`;
// خيارات <select> للأحياء مجمّعة حسب المدينة
function hoodSelectOpts(sel, first = '') {
  return first + CITIES.map(c => `<optgroup label="${c.id}">${hoodsOf(c.id).map(h => `<option value="${h}" ${sel === h ? 'selected' : ''}>${h}</option>`).join('')}</optgroup>`).join('');
}
function detectCity(text) {
  const t = norm(text);
  for (const c of CITIES) { const k = norm(c.id).replace(/^ال/, ''); if (new RegExp('(^|\\s)(في |ب)?(ال)?' + k + '(\\s|$)').test(t)) return c.id; }
  return null;
}

/* ── أقسام أكثر (مستوحاة من أقسام حراج ومستعمل) ── */
const NEW_CATS = [
  { id: 'realestate', name: 'عقارات', emoji: '🏠', grad: 'linear-gradient(145deg,#eef6ff,#d6e8ff)' },
  { id: 'electronics', name: 'إلكترونيات', emoji: '💻', grad: 'linear-gradient(145deg,#eef3ff,#dfe5ff)' },
  { id: 'appliances', name: 'أجهزة منزلية', emoji: '🧺', grad: 'linear-gradient(145deg,#f0fbff,#d8f1fb)' },
  { id: 'games', name: 'ألعاب فيديو', emoji: '🎮', grad: 'linear-gradient(145deg,#f6efff,#e6d9ff)' },
  { id: 'parts', name: 'قطع غيار', emoji: '🔧', grad: 'linear-gradient(145deg,#fff4ec,#ffe2cc)' },
  { id: 'animals', name: 'حيوانات ومواشي', emoji: '🐑', grad: 'linear-gradient(145deg,#f6fbe9,#e5f3c8)' },
  { id: 'fashion', name: 'أزياء وعطور', emoji: '👔', grad: 'linear-gradient(145deg,#fff0f5,#ffdbe8)' },
  { id: 'kids', name: 'مستلزمات أطفال', emoji: '🧸', grad: 'linear-gradient(145deg,#fff8e8,#ffecc2)' },
  { id: 'sports', name: 'رياضة وتخييم', emoji: '⛺', grad: 'linear-gradient(145deg,#eefbf3,#d3f2df)' },
  { id: 'equipment', name: 'معدات', emoji: '🏗️', grad: 'linear-gradient(145deg,#fbf6ea,#f1e4c3)' },
  { id: 'other', name: 'أخرى', emoji: '📦', grad: 'linear-gradient(145deg,#f3f3f3,#e4e4e4)' },
];
/* أقسام موقوفة مؤقتاً: تختفي من القوائم والفلاتر ونموذج الإعلان والفهم الآلي.
   لإرجاع قسم: شيله من هالقائمة بس — باقي الكود (البيانات والكلمات والأيقونات) باقي زي ما هو */
const DISABLED_CATS = ['realestate'];
const catEnabled = id => !DISABLED_CATS.includes(id);
{
  const order = ['phones', 'cars', 'realestate', 'electronics', 'furniture', 'appliances', 'watches', 'games', 'parts', 'animals', 'fashion', 'kids', 'sports', 'equipment', 'other'];
  const all = [...CATS, ...NEW_CATS.filter(n => !CATS.some(c => c.id === n.id))];
  CATS.splice(0, CATS.length, ...order.filter(catEnabled).map(id => all.find(c => c.id === id)).filter(Boolean));
}
const CAT_ICON_EXTRA = { realestate: 'house', electronics: 'laptop', appliances: 'fridge', games: 'gamepad', parts: 'wrench', animals: 'paw', fashion: 'shirt', kids: 'toy', sports: 'tent', equipment: 'crane', other: 'box' };
const ICONS_EXTRA = {
  house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  fridge: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 10h12M9 6v2M9 13v3"/>',
  gamepad: '<path d="M7 8h10a4 4 0 0 1 4 4l.6 4.2a2.4 2.4 0 0 1-4.3 1.7L15.5 16h-7l-1.8 1.9a2.4 2.4 0 0 1-4.3-1.7L3 12a4 4 0 0 1 4-4z"/><path d="M8 11v3M6.5 12.5h3M15 12h.01M17 13.5h.01"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M8 17c0-2.5 1.8-5 4-5s4 2.5 4 5c0 1.7-1.6 2.5-4 2.5S8 18.7 8 17z"/>',
  shirt: '<path d="M8 3l-5 3 2 4 3-1.5V21h8V8.5l3 1.5 2-4-5-3a4 4 0 0 1-8 0z"/>',
  toy: '<circle cx="12" cy="13" r="6"/><circle cx="7" cy="6" r="2.2"/><circle cx="17" cy="6" r="2.2"/><path d="M10 12h.01M14 12h.01M10.5 15.5c.9.7 2.1.7 3 0"/>',
  tent: '<path d="M12 3L3 20h18L12 3z"/><path d="M12 3v17M9 20l3-6 3 6"/>',
  crane: '<path d="M4 21V7l12-3v4M4 7h16M16 8v5"/><path d="M14 13h4v3h-4zM2 21h8"/>',
  box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5v-9z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
};

/* ── إعلانات تجريبية في الأقسام والمدن الجديدة ── */
const S_ = (name, n) => ({ name, phone: '05000' + String(n).padStart(5, '0'), rating: +(4.4 + (n % 6) / 10).toFixed(1) });
const EXTRA_SEED = [
  // عقارات
  { id: 1001, cat: 'realestate', title: 'شقة للإيجار 3 غرف وصالة — دور ثاني', price: 32000, market: 34000, priceType: 'negotiable', minOffer: 30000, hood: 'الياسمين', condition: 'جديد', emoji: '🏢', seller: S_('مكتب الديار العقاري', 1001), hoursAgo: 3, confirmedToday: true, views: 412, desc: 'شقة نظيفة في عمارة جديدة، 3 غرف نوم وصالة ومطبخ راكب و2 دورة مياه. الإيجار سنوي يدفع على دفعتين. قريبة من الخدمات.' },
  { id: 1002, cat: 'realestate', title: 'فيلا درج داخلي مع ملحق — للبيع', price: 1450000, market: 1550000, priceType: 'negotiable', minOffer: 1400000, hood: 'الصفا', condition: 'مستعمل', emoji: '🏡', seller: S_('أبو ريان', 1002), hoursAgo: 20, confirmedToday: false, views: 690, desc: 'مساحة 375م، شارع 15 جنوبي، مع ملحق خارجي ومسبح صغير. الصك إلكتروني وجاهزة للإفراغ.' },
  { id: 1003, cat: 'realestate', title: 'استراحة للإيجار اليومي — مسبح وملعب', price: 900, market: 1100, priceType: 'fixed', minOffer: null, hood: 'المبرز', condition: 'مستعمل', emoji: '🏊', seller: S_('استراحات الواحة', 1003), hoursAgo: 7, confirmedToday: true, views: 233, desc: 'مجلس رجال ومجلس نساء، مسبح بفلتر، ملعب صناعي وجلسات خارجية. السعر لليلة في أيام الأسبوع.' },
  // إلكترونيات
  { id: 1004, cat: 'electronics', title: 'ماك بوك برو 14 M3 — 16 رام 512', price: 6200, market: 7100, priceType: 'negotiable', minOffer: 5900, hood: 'الشاطئ', condition: 'مستعمل', emoji: '💻', seller: S_('عبدالله الغامدي', 1004), hoursAgo: 4, confirmedToday: true, views: 288, desc: 'دورات البطارية 61، معه الشاحن والكرتون. استخدام مكتبي خفيف وما فيه أي خدوش.' },
  { id: 1005, cat: 'electronics', title: 'شاشة سامسونج 65 بوصة 4K سمارت', price: 1900, market: 2300, priceType: 'fixed', minOffer: null, hood: 'الفيصلية', condition: 'مستعمل', emoji: '📺', seller: S_('ماجد', 1005), hoursAgo: 11, confirmedToday: false, views: 175, desc: 'موديل 2023 مع الريموت والقاعدة. السبب: ركّبت شاشة أكبر.' },
  { id: 1006, cat: 'electronics', title: 'كاميرا كانون R6 مع عدسة 24-105', price: 7800, market: 8600, priceType: 'negotiable', minOffer: 7400, hood: 'العزيزية', condition: 'مستعمل', emoji: '📷', seller: S_('مصور مكة', 1006), hoursAgo: 26, confirmedToday: false, views: 142, desc: 'عدد الشتر 18 ألف، مع بطاريتين وشنطة. نظيفة جداً.' },
  { id: 1007, cat: 'electronics', title: 'سماعات ايربودز برو 2 — جديدة مغلفة', price: 720, market: 850, priceType: 'fixed', minOffer: null, hood: 'الملقا', condition: 'جديد', emoji: '🎧', seller: S_('تركي', 1007), hoursAgo: 1, confirmedToday: true, views: 96, desc: 'هدية وما احتجتها، مغلفة بالكرتون مع الفاتورة.' },
  // أجهزة منزلية
  { id: 1008, cat: 'appliances', title: 'ثلاجة إل جي بابين 24 قدم — انفرتر', price: 2100, market: 2600, priceType: 'negotiable', minOffer: 1900, hood: 'النرجس', condition: 'مستعمل', emoji: '🧊', seller: S_('أم فهد', 1008), hoursAgo: 6, confirmedToday: true, views: 201, desc: 'استخدام سنة ونص، تبريد ممتاز وموفرة للكهرباء. البيع بسبب النقل.' },
  { id: 1009, cat: 'appliances', title: 'غسالة سامسونج أوتوماتيك 9 كيلو', price: 850, market: 1050, priceType: 'fixed', minOffer: null, hood: 'الحمراء', condition: 'مستعمل', emoji: '🧺', seller: S_('نواف', 1009), hoursAgo: 15, confirmedToday: false, views: 88, desc: 'شغالة 100% بدون أي مشاكل، فيها خدش بسيط من الجنب.' },
  { id: 1010, cat: 'appliances', title: 'مكيف سبليت جري 24 ألف وحدة — حار بارد', price: 1600, market: 1900, priceType: 'negotiable', minOffer: 1500, hood: 'الراكة', condition: 'مستعمل', emoji: '❄️', seller: S_('سعد', 1010), hoursAgo: 30, confirmedToday: false, views: 120, desc: 'مستعمل صيف واحد، مع الريموت. يحتاج فك وتركيب على حساب المشتري.' },
  // ألعاب فيديو
  { id: 1011, cat: 'games', title: 'بلايستيشن 5 مع يدين و3 ألعاب', price: 1650, market: 1900, priceType: 'negotiable', minOffer: 1550, hood: 'قرطبة', condition: 'مستعمل', emoji: '🎮', seller: S_('بدر', 1011), hoursAgo: 2, confirmedToday: true, views: 344, desc: 'نسخة السي دي، معه يد أصلية ثانية وألعاب: فيفا، كول اوف ديوتي، سبايدر مان.' },
  { id: 1012, cat: 'games', title: 'نينتندو سويتش OLED — أبيض', price: 980, market: 1150, priceType: 'fixed', minOffer: null, hood: 'قباء', condition: 'مستعمل', emoji: '🕹️', seller: S_('يزن', 1012), hoursAgo: 19, confirmedToday: false, views: 71, desc: 'مع ماريو كارت وزيلدا، والكرتون كامل.' },
  // قطع غيار
  { id: 1013, cat: 'parts', title: 'جنوط لاندكروزر 20 بوصة مع كفرات', price: 3200, market: 3800, priceType: 'negotiable', minOffer: 3000, hood: 'الإسكان', condition: 'مستعمل', emoji: '🛞', seller: S_('تشليح القصيم', 1013), hoursAgo: 8, confirmedToday: true, views: 156, desc: 'جنوط وكالة مع كفرات ميشلان ممشى بسيط، أربع حبات.' },
  { id: 1014, cat: 'parts', title: 'شاشة أندرويد لكامري 2015-2017', price: 450, market: 550, priceType: 'fixed', minOffer: null, hood: 'العقربية', condition: 'جديد', emoji: '🔧', seller: S_('محل الصوتيات', 1014), hoursAgo: 12, confirmedToday: false, views: 64, desc: 'تدعم كاربلاي وأندرويد أوتو، مع الإطار والأسلاك.' },
  // حيوانات ومواشي
  { id: 1015, cat: 'animals', title: 'طلي نعيمي عمر 8 شهور', price: 1800, market: 2000, priceType: 'negotiable', minOffer: 1650, hood: 'النقع', condition: 'جديد', emoji: '🐑', seller: S_('أبو مشعل', 1015), hoursAgo: 5, confirmedToday: true, views: 210, desc: 'طلي سمين ومربى على الشعير والبرسيم، سليم من العيوب.' },
  { id: 1016, cat: 'animals', title: 'قطة شيرازي أنثى — مطعمة', price: 600, market: 700, priceType: 'fixed', minOffer: null, hood: 'السلامة', condition: 'جديد', emoji: '🐈', seller: S_('ريم', 1016), hoursAgo: 22, confirmedToday: false, views: 133, desc: 'عمرها 4 شهور، أليفة ومتعودة على الرمل، معها جوازها والتطعيمات.' },
  { id: 1017, cat: 'animals', title: 'حاشي مجهم عمر سنتين', price: 9500, market: 10500, priceType: 'negotiable', minOffer: 9000, hood: 'النقرة', condition: 'جديد', emoji: '🐪', seller: S_('مزرعة حائل', 1017), hoursAgo: 40, confirmedToday: false, views: 98, desc: 'حاشي مجهم سليم، مناسب للتربية أو الذبح.' },
  // أزياء وعطور
  { id: 1018, cat: 'fashion', title: 'عطر توم فورد عود وود 100 مل', price: 690, market: 900, priceType: 'fixed', minOffer: null, hood: 'العليا', condition: 'جديد', emoji: '🧴', seller: S_('سارة', 1018), hoursAgo: 3, confirmedToday: true, views: 180, desc: 'أصلي من الوكيل، مغلف. أقدر أرسل الفاتورة.' },
  { id: 1019, cat: 'fashion', title: 'شنطة كوتش أصلية — بني', price: 520, market: 650, priceType: 'negotiable', minOffer: 480, hood: 'الزهراء', condition: 'مستعمل', emoji: '👜', seller: S_('لمى', 1019), hoursAgo: 17, confirmedToday: false, views: 77, desc: 'استخدام مرتين، مع الكيس والكرت.' },
  // مستلزمات أطفال
  { id: 1020, cat: 'kids', title: 'عربية أطفال ماماز آند باباز مع كرسي سيارة', price: 750, market: 950, priceType: 'negotiable', minOffer: 680, hood: 'الروضة', condition: 'مستعمل', emoji: '👶', seller: S_('أم ريان', 1020), hoursAgo: 9, confirmedToday: true, views: 92, desc: 'نظيفة جداً، تنطوي بسهولة، مع غطاء المطر.' },
  { id: 1021, cat: 'kids', title: 'سيارة كهربائية للأطفال — ريموت', price: 450, market: 550, priceType: 'fixed', minOffer: null, hood: 'المنسك', condition: 'مستعمل', emoji: '🚙', seller: S_('خالد', 1021), hoursAgo: 28, confirmedToday: false, views: 58, desc: 'البطارية تحتاج شحن ساعة وتكفي ساعتين لعب.' },
  // رياضة وكشتات
  { id: 1022, cat: 'sports', title: 'سير مشي كهربائي — يتحمل 120 كيلو', price: 1100, market: 1400, priceType: 'negotiable', minOffer: 1000, hood: 'الصحافة', condition: 'مستعمل', emoji: '🏃', seller: S_('هشام', 1022), hoursAgo: 4, confirmedToday: true, views: 117, desc: 'استخدام خفيف، ينطوي ويوفر مساحة.' },
  { id: 1023, cat: 'sports', title: 'عدة كشتة كاملة — خيمة وكراسي وشواية', price: 1300, market: 1600, priceType: 'negotiable', minOffer: 1200, hood: 'المصيف', condition: 'مستعمل', emoji: '⛺', seller: S_('أبو عبدالعزيز', 1023), hoursAgo: 13, confirmedToday: false, views: 205, desc: 'خيمة 4×4، 6 كراسي، شواية فحم، مطبخ متنقل وإضاءة.' },
  { id: 1024, cat: 'sports', title: 'دباب ياماها رابتر 700 — 2021', price: 26000, market: 29000, priceType: 'negotiable', minOffer: 24500, hood: 'الشفا', condition: 'مستعمل', emoji: '🏍️', seller: S_('فهد الثبيتي', 1024), hoursAgo: 33, confirmedToday: false, views: 310, desc: 'نظيف جداً مع استمارة، صيانة دورية.' },
  // معدات
  { id: 1025, cat: 'equipment', title: 'مولد كهرباء هوندا 7 كيلو', price: 3400, market: 3900, priceType: 'negotiable', minOffer: 3200, hood: 'الفناتير', condition: 'مستعمل', emoji: '⚡', seller: S_('مؤسسة البناء', 1025), hoursAgo: 10, confirmedToday: true, views: 84, desc: 'ساعات تشغيل قليلة، يشتغل من أول ضغطة.' },
  { id: 1026, cat: 'equipment', title: 'عدة نجارة كاملة — منشار ودريل وصاروخ', price: 1250, market: 1500, priceType: 'fixed', minOffer: null, hood: 'السويس', condition: 'مستعمل', emoji: '🧰', seller: S_('أبو علي', 1026), hoursAgo: 45, confirmedToday: false, views: 46, desc: 'ماركة ديوالت وبوش، كلها شغالة.' },
  // أخرى
  { id: 1027, cat: 'other', title: 'مجموعة كتب روايات عربية — 40 كتاب', price: 300, market: 400, priceType: 'fixed', minOffer: null, hood: 'الخالدية', condition: 'مستعمل', emoji: '📚', seller: S_('نوف', 1027), hoursAgo: 21, confirmedToday: false, views: 39, desc: 'روايات ومجموعات قصصية بحالة ممتازة.' },
  // أقسام قديمة في مدن جديدة
  { id: 1028, cat: 'cars', title: 'هايلكس 2022 غمارتين — ممشى 60 ألف', price: 98000, market: 104000, priceType: 'negotiable', minOffer: 94000, hood: 'الريان', condition: 'مستعمل', emoji: '🛻', seller: S_('معرض القصيم', 1028), hoursAgo: 6, confirmedToday: true, views: 520, desc: 'فل كامل دبل، بدون حوادث، صيانة الوكالة.' },
  { id: 1029, cat: 'cars', title: 'هيونداي سوناتا 2020 — نظيفة', price: 58000, market: 62000, priceType: 'negotiable', minOffer: 55000, hood: 'النعيم', condition: 'مستعمل', emoji: '🚗', seller: S_('أبو سلطان', 1029), hoursAgo: 18, confirmedToday: false, views: 260, desc: 'ممشى 110 ألف، كل الصيانات عند الوكالة، بدون رش.' },
  { id: 1030, cat: 'phones', title: 'آيفون 15 — 128 جيجا أزرق', price: 2450, market: 2900, priceType: 'negotiable', minOffer: 2300, hood: 'الثقبة', condition: 'مستعمل', emoji: '📱', seller: S_('حسن', 1030), hoursAgo: 5, confirmedToday: true, views: 190, desc: 'البطارية 93%، مع كفر وشاحن.' },
  { id: 1031, cat: 'phones', title: 'سامسونج جالكسي A55 — جديد', price: 1250, market: 1400, priceType: 'fixed', minOffer: null, hood: 'الحوية', condition: 'جديد', emoji: '📱', seller: S_('بندر', 1031), hoursAgo: 14, confirmedToday: false, views: 61, desc: 'جديد مغلف بالضمان.' },
  { id: 1032, cat: 'furniture', title: 'مجلس عربي مودرن 12 متر', price: 2800, market: 3400, priceType: 'negotiable', minOffer: 2600, hood: 'الجلوية', condition: 'مستعمل', emoji: '🛋️', seller: S_('أم عبدالله', 1032), hoursAgo: 8, confirmedToday: true, views: 145, desc: 'مجلس مع مساند وطاولات، استخدام سنة.' },
  { id: 1033, cat: 'watches', title: 'ساعة كاسيو إديفيس — كرونو', price: 380, market: 450, priceType: 'fixed', minOffer: null, hood: 'الضيافة', condition: 'مستعمل', emoji: '⌚', seller: S_('مازن', 1033), hoursAgo: 29, confirmedToday: false, views: 33, desc: 'نظيفة مع العلبة.' },
];
const EXTRA_PHOTOS = {
  1001: ['1502672260266-1c1ef2d93688', '1560448204-e02f11c3d0e2'],
  1002: ['1568605114967-8130f3a36994', '1600596542815-ffad4c1539a9'],
  1003: ['1571896349842-33c89424de2d'],
  1004: ['1517336714731-489689fd1ca8', '1496181133206-80ce9b88a853'],
  1005: ['1593359677879-a4bb92f829d1'],
  1006: ['1516035069371-29a1b244cc32'],
  1007: ['1600294037681-c80b4cb5b434'],
  1008: ['1571175443880-49e1d25b2bc5'],
  1009: ['1626806787461-102c1bfaaea1'],
  1011: ['1606144042614-b2417e99c4e3', '1593305841991-05c297ba4575'],
  1012: ['1578303512597-81e6cc155b3e'],
  1013: ['1578844251758-2f71da64c96f'],
  1015: ['1484557985045-edf25e08da73'],
  1016: ['1514888286974-6c03e2ca1dba'],
  1018: ['1541643600914-78b084683601'],
  1019: ['1584917865442-de89df76afd3'],
  1022: ['1576678927484-cc907957088c'],
  1023: ['1504280390367-361c6d9f38f4'],
  1028: ['1559416523-140ddc3d238c'],
  1030: ['1592750475338-74b7b21085ab'],
  1032: ['1555041469-a586c61ea9bc'],
};
EXTRA_SEED.forEach((l, i) => {
  l.dlat = ((i * 37) % 9 - 4) / 1000; l.dlng = ((i * 53) % 9 - 4) / 1000;
  if (catEnabled(l.cat) && !SEED_LISTINGS.some(x => x.id === l.id)) SEED_LISTINGS.push(l);
  if (EXTRA_PHOTOS[l.id]) LISTING_PHOTOS[l.id] = EXTRA_PHOTOS[l.id];
});

// للمستخدمين الحاليين: نضيف الإعلانات الجديدة بدون ما نلمس بياناتهم
function migrateV10(S) {
  if (S.v10) return;
  const have = new Set(S.listings.map(l => l.id));
  const fresh = seedState().listings.filter(l => l.id >= 1001 && !have.has(l.id));
  S.listings.push(...fresh);
  S.v10 = true;
}
// تصحيح صورة إعلان آيفون 15 للي عندهم البيانات القديمة
function fixV10Photos(S) { const l = S.listings.find(x => x.id === 1030); if (l && l.photos?.[0]?.includes('1695048133142')) l.photos = [PHOTO('1592750475338-74b7b21085ab')]; }

/* ===== v3.8 — تاريخ النشر الأصلي (التحديث ما يغيّره) ===== */
const AGE_LBL = { 1: 'آخر 24 ساعة', 7: 'آخر أسبوع', 30: 'آخر شهر', 90: 'آخر 3 شهور', 180: 'آخر 6 شهور' };
const wasBumped = l => !!l.createdAt && l.postedAt - l.createdAt > 3600e3;
function migrateV11(S) {
  if (S.v11) return;
  // بعض الإعلانات التجريبية قديمة ومحدّثة، عشان يبان الفرق بين تاريخ النشر والتحديث
  S.listings.forEach(l => { if (!l.createdAt) l.createdAt = l.postedAt - (!l.mine && l.id % 4 === 0 ? (l.id % 9 + 1) * 21 * 864e5 : 0); });
  S.v11 = true;
  (S.wanted || []).forEach(w => { if (!w.createdAt && w.postedAt) w.createdAt = w.postedAt; });
}

/* ===== v3.9 ===== */
// الترجمة تظهر بس إذا التعليق بلغة غير لغة التطبيق
const needsTr = t => { const s = String(t || ''); const ar = (s.match(/[\u0600-\u06FF]/g) || []).length, la = (s.match(/[A-Za-z]/g) || []).length; return IS_EN ? ar > la : la > ar; };
