/* =========================================================
   سوق — البيانات التجريبية (أحياء الرياض، الأقسام، 20 إعلان)
   ========================================================= */

// مراكز الأحياء (تقريبية) — تُستخدم لحساب المسافة الفعلية بالكيلومتر
const HOODS = {
  'العقيق':   { lat: 24.7705, lng: 46.6305 },
  'الملقا':   { lat: 24.8010, lng: 46.6020 },
  'الياسمين': { lat: 24.8215, lng: 46.6420 },
  'النرجس':   { lat: 24.8360, lng: 46.6720 },
  'الروضة':   { lat: 24.7330, lng: 46.7740 },
  'حطين':     { lat: 24.7590, lng: 46.6050 },
  'الصحافة':  { lat: 24.8090, lng: 46.6440 },
  'العارض':   { lat: 24.8700, lng: 46.6300 },
  'القيروان': { lat: 24.8450, lng: 46.5900 },
  'الربيع':   { lat: 24.7920, lng: 46.6580 },
  'الغدير':   { lat: 24.7760, lng: 46.6560 },
  'المروج':   { lat: 24.7520, lng: 46.6620 },
  'النخيل':   { lat: 24.7400, lng: 46.6260 },
  'الورود':   { lat: 24.7230, lng: 46.6810 },
  'السليمانية': { lat: 24.7020, lng: 46.6970 },
  'العليا':   { lat: 24.6950, lng: 46.6830 },
  'الملز':    { lat: 24.6640, lng: 46.7350 },
  'قرطبة':    { lat: 24.8130, lng: 46.7350 },
  'اليرموك':  { lat: 24.8090, lng: 46.7720 },
  'المونسية': { lat: 24.8270, lng: 46.7710 },
  'السويدي':  { lat: 24.5940, lng: 46.6720 },
  'ظهرة لبن': { lat: 24.6280, lng: 46.5530 },
};

const CATS = [
  { id: 'phones',    name: 'جوالات', emoji: '📱', grad: 'linear-gradient(145deg,#eef3ff,#dde7ff)' },
  { id: 'cars',      name: 'سيارات', emoji: '🚗', grad: 'linear-gradient(145deg,#fff6ec,#ffe4c7)' },
  { id: 'furniture', name: 'أثاث',   emoji: '🛋️', grad: 'linear-gradient(145deg,#effaf2,#d7f1df)' },
  { id: 'watches',   name: 'ساعات',  emoji: '⌚', grad: 'linear-gradient(145deg,#f8f0ff,#eadbff)' },
];

const CONDITIONS = ['جديد', 'مستعمل - ممتاز', 'مستعمل - جيد'];

const USER = { name: 'عبدالرحمن', phone: '0500000000', since: '2023', rating: 4.9 };

// السعر market = متوسط سعر السوق المرجعي للسلعة (يُستخدم لمؤشر السعر العادل)
const SEED_LISTINGS = [
  // ───── جوالات ─────
  { id: 1, cat: 'phones', title: 'آيفون 15 برو ماكس 256 جيجا — تيتانيوم طبيعي', price: 3900, market: 4600,
    priceType: 'negotiable', minOffer: 3700, hood: 'العقيق', dlat: 0.0032, dlng: -0.0041, condition: 'مستعمل - ممتاز', emoji: '📱',
    seller: { name: 'أبو خالد', phone: '0500000101', rating: 4.8 }, hoursAgo: 2, confirmedToday: true, views: 214,
    desc: 'الجهاز نظيف جداً ما فيه ولا خدش، البطارية 94%، معه الكرتون والشاحن الأصلي. استخدام شخصي بحرص، والضمان ساري لين شهر 3.' },
  { id: 2, cat: 'phones', title: 'سامسونج جالكسي S24 ألترا 512 جيجا', price: 3600, market: 3700,
    priceType: 'fixed', minOffer: null, hood: 'النرجس', dlat: -0.0035, dlng: 0.0028, condition: 'مستعمل - ممتاز', emoji: '📱',
    seller: { name: 'فيصل العتيبي', phone: '0500000102', rating: 4.7 }, hoursAgo: 5, confirmedToday: true, views: 133,
    desc: 'لون أسود تيتانيوم، مع القلم والكفر الأصلي. ما انفتح ولا تصلّح، الشاشة عليها حماية من أول يوم.' },
  { id: 3, cat: 'phones', title: 'آيفون 13 — 128 جيجا، بطارية 89%', price: 1550, market: 1700,
    priceType: 'negotiable', minOffer: 1450, hood: 'الياسمين', dlat: 0.0022, dlng: 0.0035, condition: 'مستعمل - جيد', emoji: '📱',
    seller: { name: 'نورة', phone: '0500000103', rating: 4.9 }, hoursAgo: 9, confirmedToday: false, views: 98,
    desc: 'فيه خدش بسيط بالإطار من تحت، والشاشة سليمة. مناسب للطلاب أو جوال ثاني.' },
  { id: 4, cat: 'phones', title: 'آيفون 14 برو 256 جيجا — بنفسجي', price: 2700, market: 3300,
    priceType: 'negotiable', minOffer: 2550, hood: 'الملقا', dlat: -0.0018, dlng: -0.0026, condition: 'مستعمل - ممتاز', emoji: '📱',
    seller: { name: 'سلطان', phone: '0500000104', rating: 4.6 }, hoursAgo: 14, confirmedToday: true, views: 301,
    desc: 'مستعجل على البيع بسبب السفر، الجهاز نظيف والبطارية 88%. السعر لقطة للي يبي يلحق.' },
  { id: 5, cat: 'phones', title: 'جوجل بكسل 8 برو — جديد مغلف', price: 2900, market: 2950,
    priceType: 'fixed', minOffer: null, hood: 'الروضة', dlat: 0.0041, dlng: 0.0019, condition: 'جديد', emoji: '📱',
    seller: { name: 'محمد القحطاني', phone: '0500000105', rating: 4.5 }, hoursAgo: 30, confirmedToday: false, views: 57,
    desc: 'جديد بالكرتون لم يفتح، نسخة دولية تدعم الشريحتين. الفاتورة موجودة.' },

  // ───── سيارات ─────
  { id: 6, cat: 'cars', title: 'تويوتا كامري 2021 GLE فل كامل', price: 78000, market: 86000,
    priceType: 'negotiable', minOffer: 74000, hood: 'النرجس', dlat: 0.0026, dlng: -0.0033, condition: 'مستعمل - ممتاز', emoji: '🚗',
    seller: { name: 'عبدالعزيز', phone: '0500000106', rating: 4.8 }, hoursAgo: 4, confirmedToday: true, views: 512,
    desc: 'ممشى 68 ألف، صيانة وكالة بالكامل، بدون حوادث. فتحة سقف وشاشة وكاميرا خلفية. الفحص الدوري جديد.' },
  { id: 7, cat: 'cars', title: 'هيونداي إلنترا 2020 — ممشى 95 ألف', price: 42000, market: 52000,
    priceType: 'negotiable', minOffer: 40000, hood: 'العقيق', dlat: -0.0029, dlng: 0.0036, condition: 'مستعمل - جيد', emoji: '🚙',
    seller: { name: 'تركي', phone: '0500000107', rating: 4.4 }, hoursAgo: 7, confirmedToday: true, views: 388,
    desc: 'السيارة نظيفة ومكينة وقير ممتازة، فيها صدمة بسيطة بالباب الخلفي مصلحة. التأمين ساري.' },
  { id: 8, cat: 'cars', title: 'لكزس ES 350 موديل 2019 — لؤلؤي', price: 118000, market: 125000,
    priceType: 'fixed', minOffer: null, hood: 'الملقا', dlat: 0.0038, dlng: 0.0024, condition: 'مستعمل - ممتاز', emoji: '🚘',
    seller: { name: 'ماجد', phone: '0500000108', rating: 5.0 }, hoursAgo: 20, confirmedToday: false, views: 276,
    desc: 'الفئة الأعلى، مالك أول، صيانة وكالة. داخلية بيج وفل كامل مع ماركلفنسون.' },
  { id: 9, cat: 'cars', title: 'تويوتا لاندكروزر GXR 2018', price: 165000, market: 172000,
    priceType: 'negotiable', minOffer: 158000, hood: 'الياسمين', dlat: -0.0042, dlng: -0.0015, condition: 'مستعمل - ممتاز', emoji: '🚙',
    seller: { name: 'بندر', phone: '0500000109', rating: 4.7 }, hoursAgo: 26, confirmedToday: false, views: 640,
    desc: 'ماشي 140 ألف، سرفس كامل قبل شهر، كفرات جديدة. السيارة ما تشكي من شي.' },
  { id: 10, cat: 'cars', title: 'كيا K5 موديل 2022 ستاندر', price: 69000, market: 72000,
    priceType: 'fixed', minOffer: null, hood: 'الروضة', dlat: -0.0021, dlng: 0.0044, condition: 'مستعمل - ممتاز', emoji: '🚗',
    seller: { name: 'خالد الشمري', phone: '0500000110', rating: 4.6 }, hoursAgo: 40, confirmedToday: false, views: 190,
    desc: 'ممشى 41 ألف، ضمان وكالة باقي، لون أبيض. السعر نهائي.' },

  // ───── أثاث ─────
  { id: 11, cat: 'furniture', title: 'كنب مودرن 7 مقاعد — رمادي فاتح', price: 1800, market: 2600,
    priceType: 'negotiable', minOffer: 1650, hood: 'الياسمين', dlat: 0.0015, dlng: 0.0022, condition: 'مستعمل - ممتاز', emoji: '🛋️',
    seller: { name: 'أم عبدالله', phone: '0500000111', rating: 4.9 }, hoursAgo: 3, confirmedToday: true, views: 167,
    desc: 'مستخدم سنة وحدة فقط بمجلس الضيوف، القماش ما عليه بقع. التحميل على المشتري.' },
  { id: 12, cat: 'furniture', title: 'طاولة طعام رخام مع 6 كراسي', price: 2200, market: 2400,
    priceType: 'fixed', minOffer: null, hood: 'العقيق', dlat: 0.0012, dlng: 0.0009, condition: 'مستعمل - ممتاز', emoji: '🍽️',
    seller: null, mine: true, hoursAgo: 18, confirmedToday: false, views: 88,
    desc: 'رخام إيطالي أبيض، الكراسي مخمل كحلي. الطاولة 180 سم.' },
  { id: 13, cat: 'furniture', title: 'غرفة نوم كاملة خشب زان', price: 4500, market: 5200,
    priceType: 'negotiable', minOffer: 4200, hood: 'النرجس', dlat: -0.0011, dlng: 0.0041, condition: 'مستعمل - ممتاز', emoji: '🛏️',
    seller: { name: 'ريم', phone: '0500000113', rating: 4.8 }, hoursAgo: 11, confirmedToday: false, views: 142,
    desc: 'سرير كنق مع مرتبة، دولاب 6 أبواب، تسريحة وكومودينتين. الفك والتركيب علينا.' },
  { id: 14, cat: 'furniture', title: 'مكتب خشبي مع كرسي طبي', price: 650, market: 900,
    priceType: 'negotiable', minOffer: 600, hood: 'الملقا', dlat: 0.0009, dlng: 0.0031, condition: 'مستعمل - جيد', emoji: '🪑',
    seller: { name: 'ياسر', phone: '0500000114', rating: 4.5 }, hoursAgo: 6, confirmedToday: true, views: 75,
    desc: 'مكتب 140 سم مع أدراج، والكرسي من نوع إرجونومك ظهره شبك. مناسب للدراسة والعمل عن بعد.' },
  { id: 15, cat: 'furniture', title: 'جلسة عربية أرضية — 5 قطع', price: 1200, market: 1300,
    priceType: 'fixed', minOffer: null, hood: 'الروضة', dlat: 0.0029, dlng: -0.0025, condition: 'مستعمل - ممتاز', emoji: '🛋️',
    seller: { name: 'لمى', phone: '0500000115', rating: 4.7 }, hoursAgo: 52, confirmedToday: false, views: 61,
    desc: 'جلسة أرضية مع مساند وطاولة وسط، ألوان بيج وذهبي.' },

  // ───── ساعات ─────
  { id: 16, cat: 'watches', title: 'رولكس صبمارينر 2020 أصلية مع الأوراق', price: 52000, market: 56000,
    priceType: 'negotiable', minOffer: 50000, hood: 'الملقا', dlat: -0.0034, dlng: 0.0012, condition: 'مستعمل - ممتاز', emoji: '⌚',
    seller: { name: 'ناصر', phone: '0500000116', rating: 5.0 }, hoursAgo: 8, confirmedToday: true, views: 433,
    desc: 'كاملة الملحقات: العلبة والضمان والكرت. ملبوسة بالمناسبات فقط، والفحص في الوكيل مرحب فيه.' },
  { id: 17, cat: 'watches', title: 'ساعة أبل واتش ألترا 2 — 49 ملم', price: 2400, market: 2900,
    priceType: 'negotiable', minOffer: 2250, hood: 'العقيق', dlat: -0.0016, dlng: -0.0022, condition: 'مستعمل - ممتاز', emoji: '⌚',
    seller: { name: 'فهد', phone: '0500000117', rating: 4.8 }, hoursAgo: 1, confirmedToday: true, views: 120,
    desc: 'البطارية 100%، معها سير رياضي إضافي. السبب: جاتني هدية ثانية.' },
  { id: 18, cat: 'watches', title: 'أوميغا سيماستر 300M — قرص أزرق', price: 17500, market: 19000,
    priceType: 'fixed', minOffer: null, hood: 'النرجس', dlat: 0.0018, dlng: 0.0016, condition: 'مستعمل - ممتاز', emoji: '⌚',
    seller: { name: 'سارة', phone: '0500000118', rating: 4.9 }, hoursAgo: 22, confirmedToday: false, views: 205,
    desc: 'شراء من الوكيل بالرياض 2022 مع الفاتورة. حالة ممتازة.' },
  { id: 19, cat: 'watches', title: 'كاسيو جي شوك فل ميتال — فضي', price: 650, market: 700,
    priceType: 'negotiable', minOffer: 600, hood: 'الياسمين', dlat: -0.0023, dlng: 0.0029, condition: 'جديد', emoji: '⌚',
    seller: null, mine: true, hoursAgo: 28, confirmedToday: true, views: 64,
    desc: 'جديدة بالكرتون، تشحن بالطاقة الشمسية وتدعم البلوتوث.' },
  { id: 20, cat: 'watches', title: 'سيكو بريساج كوكتيل تايم', price: 1450, market: 1500,
    priceType: 'fixed', minOffer: null, hood: 'العقيق', dlat: 0.0044, dlng: 0.0021, condition: 'مستعمل - ممتاز', emoji: '⌚',
    seller: { name: 'هند', phone: '0500000120', rating: 4.6 }, hoursAgo: 35, confirmedToday: false, views: 49,
    desc: 'قرص أزرق مميز، أوتوماتيك، مع العلبة. السعر نهائي.' },
];

// طلبات «رادار» من مشترين آخرين (طلب عكسي) — تُطابق عند نشر أي إعلان جديد
const BUYER_RADARS = [
  { id: 'b1', buyer: 'مشترٍ في حي النرجس', item: 'آيفون 14 برو', cat: 'phones', keywords: ['ايفون', '14', 'برو'], maxPrice: 3000, hood: 'أي حي' },
  { id: 'b2', buyer: 'مشترية في حي العقيق', item: 'كنب', cat: 'furniture', keywords: ['كنب'], maxPrice: 2500, hood: 'أي حي' },
  { id: 'b3', buyer: 'مشترٍ في حي الملقا', item: 'تويوتا كامري', cat: 'cars', keywords: ['كامري'], maxPrice: 90000, hood: 'أي حي' },
  { id: 'b4', buyer: 'مشترٍ في حي الياسمين', item: 'ساعة أبل واتش', cat: 'watches', keywords: ['ابل', 'واتش'], maxPrice: 2800, hood: 'أي حي' },
  { id: 'b5', buyer: 'مشترٍ في حي الروضة', item: 'سامسونج جالكسي', cat: 'phones', keywords: ['سامسونج'], maxPrice: 3500, hood: 'أي حي' },
];

// صور حقيقية للإعلانات (Unsplash) — يوجد بديل تلقائي إن تعذّر تحميل أي صورة
const PHOTO = (id, w = 640) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;
const LISTING_PHOTOS = {
  1: ['1592750475338-74b7b21085ab', '1510557880182-3d4d3cba35a5'],
  2: ['1610945265064-0e34e5519bbf', '1511707171634-5f897ff02aa9'],
  3: ['1632661674596-df8be070a5c5', '1510557880182-3d4d3cba35a5'],
  4: ['1663499482523-1c0c1bae4ce1', '1592750475338-74b7b21085ab'],
  5: ['1598327105666-5b89351aff97', '1511707171634-5f897ff02aa9'],
  6: ['1621007947382-bb3c3994e3fb', '1550355291-bbee04a92027'],
  7: ['1550355291-bbee04a92027', '1621007947382-bb3c3994e3fb'],
  8: ['1580273916550-e323be2ae537', '1605559424843-9e4c228bf1c2'],
  9: ['1533473359331-0135ef1b58bf', '1519641471654-76ce0107ad1b'],
  10: ['1552519507-da3b142c6e3d', '1494976388531-d1058494cdd8'],
  11: ['1555041469-a586c61ea9bc', '1493663284031-b7e3aefcae8e'],
  12: ['1617806118233-18e1de247200', '1615066390971-03e4e1c36ddf'],
  13: ['1505693416388-ac5ce068fe85', '1522771739844-6a9f6d5f14af'],
  14: ['1518455027359-f3f8164ba6bd', '1524758631624-e2822e304c36'],
  15: ['1540574163026-643ea20ade25', '1586023492125-27b2c045efd7'],
  16: ['1587836374828-4dbafa94cf0e', '1523170335258-f5ed11844a49'],
  17: ['1546868871-7041f2a55e12', '1508685096489-7aacd43bd3b1'],
  18: ['1547996160-81dfa63595aa', '1524592094714-0f0654e20314'],
  19: ['1523275335684-37898b6baf30', '1434056886845-dac89ffe9b56'],
  20: ['1522312346375-d1a52e2b99b3', '1533139502658-0198f920d8e8'],
};

// تعليقات تجريبية على الإعلانات
const COMMENT_POOL = [
  { by: 'خالد العنزي', text: 'الجهاز نظيف جداً، والتعامل ممتاز. أنصح فيه.' },
  { by: 'سارة', text: 'هل فيه مجال بسيط بالسعر؟' },
  { by: 'أبو ريان', text: 'شريت من نفس البائع قبل، ثقة 👌' },
  { by: 'مشاري', text: 'متى أقدر أعاين؟ أنا قريب من الحي.' },
  { by: 'نوف', text: 'السعر حلو مقارنة بالسوق 🔥' },
  { by: 'عبدالله', text: 'تم التواصل، البائع سريع الرد.' },
];

const TRENDING = IS_EN ? ['Samsung phone', 'Used sofa', 'Camry', 'iPhone 15 Pro', 'Apple Watch'] : ['جوال سامسونج', 'كنب مستعمل', 'كامري', 'آيفون 15 برو', 'أبل واتش'];
