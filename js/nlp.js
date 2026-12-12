/* =========================================================
   سوق — محرك فهم اللغة (عربي/لهجة سعودية) — يعمل محلياً بالكامل
   استخراج: القسم، السعر، الحي، الحالة، نوع التسعير، العنوان الاحترافي
   ========================================================= */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toLatinDigits = s => String(s).replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',');

function norm(s) {
  return toLatinDigits(s ?? '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')   // تشكيل + تطويل
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[،!؟?؛:()«»"']/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const CAT_KEYWORDS = {
  watches: ['ساعه', 'ساعات', 'رولكس', 'اوميغا', 'اوميجا', 'كاسيو', 'جي شوك', 'سيكو', 'ابل واتش', 'واتش', 'تاغ', 'جارمن', 'rolex', 'omega', 'casio', 'seiko', 'watch'],
  phones: ['ايفون', 'iphone', 'سامسونج', 'جالكسي', 'galaxy', 'samsung', 'جوال', 'جوالات', 'هاتف', 'شاومي', 'هواوي', 'بكسل', 'pixel', 'اوبو', 'ريلمي'],
  cars: ['سياره', 'سيارات', 'كامري', 'كورولا', 'النترا', 'سوناتا', 'لاندكروزر', 'لاند كروزر', 'يوكن', 'تاهو', 'اكسنت', 'هايلكس', 'باترول', 'كيا', 'هيونداي', 'تويوتا', 'نيسان', 'فورد', 'لكزس', 'جيب', 'مازدا', 'اكورد', 'هوندا', 'k5', 'ممشي', 'جمس'],
  furniture: ['كنب', 'كنبه', 'طاوله', 'سرير', 'دولاب', 'مجلس', 'كرسي', 'مكتب', 'خزانه', 'اثاث', 'طقم', 'غرفه نوم', 'جلسه', 'مرتبه', 'تسريحه', 'كنبات'],
};

function detectCat(text) {
  const t = norm(text);
  for (const cat of ['watches', 'phones', 'cars', 'furniture'])
    for (const k of CAT_KEYWORDS[cat]) if (t.includes(k)) return cat;
  return null;
}

function detectHood(text) {
  const t = norm(text);
  for (const h of Object.keys(HOODS)) {
    const core = norm(h).replace(/^ال/, '');
    if (t.includes(core)) return h;
  }
  return null;
}

function detectCondition(text) {
  const t = norm(text);
  if (/شبه جديد|كالجديد|زي الجديد|نظيف جدا|ممتاز|نظيف|استخدام خفيف/.test(t)) return 'مستعمل - ممتاز';
  if (/جديد|كرتون|مغلف|لم يستخدم|ما استخدم/.test(t)) return 'جديد';
  if (/مستعمل|يحتاج|خدوش|خدش|جيد/.test(t)) return 'مستعمل - جيد';
  return null;
}

function detectPriceType(text) {
  const t = norm(text);
  if (/سوم|تفاوض|قابل للنقاش/.test(t)) return 'negotiable';
  if (/نهائي|ثابت|ما ينقص|بدون نقاش/.test(t)) return 'fixed';
  return null;
}

/** يستخرج السعر/الميزانية. يُرجع {value, match} أو null */
function extractPrice(text) {
  const t = ' ' + norm(text) + ' ';
  const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*(الاف|الف|k)?';
  const val = (n, mul) => { let v = parseFloat(n.replace(/,/g, '')); if (mul) v *= 1000; return Math.round(v); };

  // 1) سعر صريح بعد كلمة دالة: "بـ 2900" ، "بسعر" ، "ميزانيتي 3 الاف" ، "تحت 2500"
  let m = t.match(new RegExp('(?:\\sب|بسعر|سعره|السعر|سعر|بحدود|حدود|ميزانيتي|ميزانيه|اقل من|تحت|ما يتعدي|لا يزيد عن|حتي|الي)\\s*' + NUM));
  if (m && val(m[1], m[2]) >= 50) return { value: val(m[1], m[2]), match: m[0].trim() };

  // 2) رقم يتبعه "ريال"
  m = t.match(new RegExp(NUM + '\\s*(?:ريال|رس|sar)'));
  if (m) return { value: val(m[1], m[2]), match: m[0].trim() };

  // 3) أي رقم مناسب (مع تجاهل الممشى والسعة والسنوات)
  const re = new RegExp(NUM, 'g');
  let best = null, mm;
  while ((mm = re.exec(t))) {
    const before = t.slice(Math.max(0, mm.index - 8), mm.index);
    const after = t.slice(mm.index + mm[0].length, mm.index + mm[0].length + 10);
    if (/ممشي|ماشي|ممشا/.test(before) || /^\s*(كم|كيلو)/.test(after)) continue;
    if (/^\s*(جيجا|gb|تيرا|tb|مقاعد|مقعد|كراسي|كرسي|%|ملم|mm|انش|بوصه|لتر|سم|قطع)/.test(after)) continue;
    if (/^(19|20)\d\d$/.test(mm[1]) && !mm[2]) continue;
    const v = val(mm[1], mm[2]);
    if (v < 50) continue;
    if (mm[2]) return { value: v, match: mm[0].trim() };
    if (!best || v > best.value) best = { value: v, match: mm[0].trim() };
  }
  if (best) return best;
  if (/الفين/.test(t)) return { value: 2000, match: 'الفين' };
  if (/\sالف\s/.test(t)) return { value: 1000, match: 'الف' };
  return null;
}

function extractMinOffer(text) {
  const t = norm(text);
  const m = t.match(/(?:اقل سوم|اقل شي|حد ادني|ما انزل عن|ما اقبل اقل من)\s*(\d[\d,]*)\s*(الاف|الف)?/);
  if (!m) return null;
  let v = parseFloat(m[1].replace(/,/g, '')); if (m[2]) v *= 1000;
  return Math.round(v);
}

// إصلاح الكتابة لعنوان احترافي
const TITLE_FIX = [
  [/ايفون|iphone/g, 'آيفون'], [/برو ماكس|pro max/g, 'برو ماكس'], [/الترا|ultra/g, 'ألترا'],
  [/ابل واتش|apple watch/g, 'أبل واتش'], [/اوميغا|اوميجا|omega/g, 'أوميغا'], [/رولكس|rolex/g, 'رولكس'],
  [/لاند كروزر/g, 'لاندكروزر'], [/النترا/g, 'إلنترا'], [/كنبه/g, 'كنبة'], [/طاوله/g, 'طاولة'],
  [/غرفه/g, 'غرفة'], [/ساعه/g, 'ساعة'], [/سياره/g, 'سيارة'], [/جلسه/g, 'جلسة'], [/مرتبه/g, 'مرتبة'],
  [/تسريحه/g, 'تسريحة'], [/خزانه/g, 'خزانة'], [/اسود/g, 'أسود'], [/ابيض/g, 'أبيض'], [/احمر/g, 'أحمر'],
  [/ازرق/g, 'أزرق'], [/اخضر/g, 'أخضر'], [/gb|جيقا/g, 'جيجا'], [/s(\d\d)/g, 'S$1'], [/k5/g, 'K5'],
];

const FILLER = /(^|\s)(ابي ابيع|ابغي ابيع|ابغا ابيع|ودي ابيع|حاب ابيع|ابيع|للبيع|عندي|ابي|ابغي|ابغا|ودي|معروض|بيع|ريال|على السوم|علي السوم|السوم|سوم|قابل للتفاوض|سعر نهائي|السعر نهائي|نهائي|في حي|بحي|حي|في|بالرياض|الرياض|و|ب|اقل سوم|ما انزل عن|لون)(?=\s|$)/g;
const COND_WORDS = /(^|\s)(شبه جديد|كالجديد|زي الجديد|نظيف جدا|نظيفه|نظيف|ممتازه|ممتاز|جديده|جديد|مغلف|بالكرتون|كرتون|مستعمله|مستعمل|استخدام خفيف|بحاله|جيده|جيد|جدا)(?=\s|$)/g;

function buildTitle(text, priceMatch, cat, condition) {
  let t = norm(text);
  let mileage = "";
  const mil = t.match(/(?:ممشي|ماشي)\s*(\d[\d,]*)\s*(الاف|الف|كم|كيلو)?/);
  if (mil) { mileage = ` — ممشى ${mil[1]}${mil[2] === "الف" || mil[2] === "الاف" ? " ألف" : ""} كم`; t = t.replace(mil[0], " "); }
  if (priceMatch) t = t.replace(priceMatch, ' ');
  t = t.replace(/(\d[\d,]*)\s*(?:ريال|الف|الاف)/g, ' ');
  t = t.replace(/(?:اقل سوم|ما انزل عن)\s*\d[\d,]*/g, ' ');
  for (const h of Object.keys(HOODS)) t = t.replace(new RegExp('(ال)?' + norm(h).replace(/^ال/, ''), 'g'), ' ');
  for (let i = 0; i < 3; i++) t = t.replace(FILLER, ' ').replace(COND_WORDS, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/(^|\s)(64|128|256|512)(?!\s*جيجا)(?=\s|$)/g, '$1$2 جيجا');
  TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); });
  t = t.replace(/\s+/g, ' ').trim();
  if (!t) t = cat ? (CATS.find(c => c.id === cat)?.name || 'سلعة') : 'سلعة للبيع';
  const suffix = condition === 'جديد' ? ' — جديد بالكرتون' : condition === 'مستعمل - ممتاز' ? ' — بحالة ممتازة' : condition === 'مستعمل - جيد' ? ' — بحالة جيدة' : '';
  return t + mileage + suffix;
}

/** تحليل جملة إعلان كاملة → مسودة */
function parseListing(text) {
  const cat = detectCat(text);
  const p = extractPrice(text);
  const hood = detectHood(text);
  const condition = detectCondition(text);
  const priceType = detectPriceType(text);
  const title = buildTitle(text, p?.match, cat, condition);
  let minOffer = extractMinOffer(text);
  if (priceType === 'negotiable' && !minOffer && p) minOffer = Math.round(p.value * 0.92 / 50) * 50;
  return { title, cat, price: p?.value ?? null, hood, condition, priceType, minOffer };
}

/** تقدير سعر السوق المرجعي لمؤشر السعر العادل */
function estimateMarket(text, cat, condition) {
  const t = norm(text);
  let v = null;
  if (cat === 'phones') {
    const ip = t.match(/(?:ايفون|iphone)\s*(\d{1,2})/);
    if (ip) {
      v = ({ 11: 900, 12: 1250, 13: 1700, 14: 2350, 15: 2900, 16: 3500, 17: 4300 })[ip[1]] || 1500;
      if (/برو ماكس|pro max/.test(t)) v *= 1.55; else if (/برو|pro/.test(t)) v *= 1.35; else if (/بلس|plus/.test(t)) v *= 1.12;
      if (/512/.test(t)) v *= 1.12; if (/1 ?تيرا|1tb/.test(t)) v *= 1.22;
    } else if (/s(2[2-5])/.test(t)) {
      v = ({ 22: 1500, 23: 2100, 24: 2900, 25: 3700 })[t.match(/s(2[2-5])/)[1]];
      if (/الترا|ultra/.test(t)) v *= 1.3;
    } else if (/بكسل|pixel/.test(t)) v = 2300;
    else if (/سامسونج|جالكسي/.test(t)) v = 1400;
    else v = 1200;
  } else if (cat === 'cars') {
    const models = [['لاندكروزر', 260000], ['لاند كروزر', 260000], ['باترول', 230000], ['تاهو', 230000], ['يوكن', 220000], ['لكزس', 190000],
      ['كامري', 115000], ['اكورد', 105000], ['سوناتا', 90000], ['k5', 95000], ['هايلكس', 100000], ['كورولا', 80000], ['النترا', 75000], ['اكسنت', 55000]];
    let base = 75000;
    for (const [k, b] of models) if (t.includes(k)) { base = b; break; }
    const y = (t.match(/(20[0-2]\d|19[89]\d)/) || [])[1];
    const age = y ? Math.max(0, 2026 - +y) : 4;
    v = base * Math.pow(0.92, age);
  } else if (cat === 'furniture') {
    const items = [['غرفه نوم', 5000], ['كنب', 2400], ['مجلس', 1800], ['جلسه', 1300], ['طاوله', 1500], ['سرير', 1500], ['دولاب', 1200], ['تسريحه', 700], ['مكتب', 850], ['كرسي', 400], ['مرتبه', 700]];
    v = 1000;
    for (const [k, b] of items) if (t.includes(k)) { v = b; break; }
  } else if (cat === 'watches') {
    const items = [['رولكس', 55000], ['اوميغا', 19000], ['اوميجا', 19000], ['تاغ', 9000], ['الترا', 2900], ['ابل واتش', 1300], ['واتش', 1300], ['جي شوك', 650], ['كاسيو', 350], ['سيكو', 1400], ['جارمن', 1800]];
    v = 800;
    for (const [k, b] of items) if (t.includes(k)) { v = b; break; }
  } else {
    return null;
  }
  if (condition === 'جديد') v *= 1.12; else if (condition === 'مستعمل - جيد') v *= 0.85;
  return Math.round(v / 50) * 50;
}

const STOPWORDS = new Set(['ابي', 'ابغي', 'ابغا', 'ودي', 'حاب', 'احتاج', 'ابحث', 'ادور', 'دور', 'عن', 'في', 'من', 'الي', 'علي', 'ميزانيتي', 'ميزانيه',
  'بحدود', 'حدود', 'حوالي', 'تقريبا', 'اقل', 'تحت', 'اكثر', 'ريال', 'الف', 'الاف', 'لا', 'يزيد', 'ما', 'يتعدي', 'بس', 'نظيف', 'نظيفه', 'ممتاز',
  'جديد', 'جديده', 'مستعمل', 'مستعمله', 'حي', 'حق', 'لي', 'عندكم', 'فيه', 'شي', 'واحد', 'وحده', 'ابيع', 'للبيع', 'بيع', 'سعر', 'السعر', 'بسعر',
  'زين', 'حلو', 'رخيص', 'قريب', 'مني', 'جنبي', 'الرياض', 'يكون', 'او', 'و', 'مع', 'كم', 'عندي', 'ابيه', 'ابيها', 'تكفي', 'لو', 'سمحت', 'ممكن',
  'بكم', 'هل', 'اريد', 'اشتري', 'شراء', 'يا', 'ب', 'سوم', 'السوم', 'سياره', 'سيارات', 'جوال', 'جوالات', 'ساعه', 'ساعات', 'اثاث', 'هاتف', 'الحين',
  'ابغاه', 'ابغاها', 'رياض', 'لقطه', 'عادل', 'حدي', 'اللي', 'هذا', 'هذي', 'حدها', 'وش', 'ايش', 'افضل', 'احسن', 'شيء']);

function keywords(text, budget) {
  const hoodCores = Object.keys(HOODS).map(h => norm(h).replace(/^ال/, ''));
  let base = norm(text);
  const pm = extractPrice(text);
  if (pm) base = base.replace(pm.match, ' ');
  base = base.replace(/\d[\d,]*\s*(الاف|الف)/g, ' ');
  return base.split(/[\s,]+/)
    .map(w => (w.length > 4 && w.startsWith('ال') && !/^الترا/.test(w) ? w.slice(2) : w))
    .map(w => w.replace(/^ب(?=\d)/, ''))
    .filter(w => w.length >= 2 && !STOPWORDS.has(w) && !hoodCores.some(h => w.includes(h)))
    .filter(w => !(/^\d+$/.test(w) && (+w >= 300 || (budget && +w === budget))));
}

function kwScore(title, kws) {
  if (!kws.length) return 0;
  const t = norm(title);
  const words = t.split(/[\s—-]+/);
  if (kws.some(k => /^\d+$/.test(k) && !words.includes(k))) return 0; // أرقام الموديل يجب أن تتطابق
  return kws.filter(k => t.includes(k)).length / kws.length;
}
