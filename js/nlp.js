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
  phones: ['ايفون', 'iphone', 'سامسونج', 'جالكسي', 'galaxy', 'samsung', 'جوال', 'جوالات', 'هاتف', 'شاومي', 'هواوي', 'بكسل', 'pixel', 'اوبو', 'ريلمي', 'جلكسي', 'موبايل', 'تلفون', 'ردمي', 'ريدمي', 'نوكيا', 'هونر', 'فيفو', 'ون بلس', 'xiaomi', 'redmi'],
  cars: ['سياره', 'سيارات', 'كامري', 'كورولا', 'النترا', 'سوناتا', 'لاندكروزر', 'لاند كروزر', 'يوكن', 'تاهو', 'اكسنت', 'هايلكس', 'باترول', 'ددسن', 'غماره', 'غمارتين', 'شفر', 'شيروكي', 'شارجر', 'فورتشنر', 'كيا', 'هيونداي', 'تويوتا', 'نيسان', 'فورد', 'لكزس', 'جيب', 'مازدا', 'اكورد', 'هوندا', 'k5', 'ممشي', 'جمس', 'ونيت', 'وانيت', 'شاص', 'دفع رباعي', 'بيك اب'],
  furniture: ['كنب', 'كنبه', 'طاوله', 'سرير', 'دولاب', 'مجلس', 'كرسي', 'مكتب', 'خزانه', 'اثاث', 'طقم', 'غرفه نوم', 'جلسه', 'مرتبه', 'تسريحه', 'كنبات', 'زوليه', 'زوالي', 'موكيت', 'ستاير', 'ستاره', 'سجاد', 'كومدينه', 'بوفيه'],
};

// كلمات الأقسام الجديدة — تطابق بداية الكلمة (عشان «ارض» ما تطابق «ارضيه»)
const CAT_WORDS = {
  games: ['بلايستيشن', 'بلاستيشن', 'بلي ستيشن', 'بلي 5', 'بلي5', 'بلي 4', 'ps5', 'ps4', 'اكس بوكس', 'اكسبوكس', 'xbox', 'نينتندو', 'سويتش', 'يد تحكم', 'قيمنق', 'قيمينق', 'العاب فيديو'],
  realestate: ['شقه', 'شقق', 'فيلا', 'فله', 'فلل', 'ارض$', 'اراضي', 'عماره', 'ملحق', 'استراحه', 'استراحات', 'عقار', 'للايجار', 'ايجار', 'محل تجاري', 'مستودع', 'شاليه', 'دبلكس', 'مخطط'],
  electronics: ['لابتوب', 'لاب توب', 'ماك بوك', 'ماكبوك', 'macbook', 'كمبيوتر', 'حاسب', 'ايباد', 'ipad', 'تابلت', 'تلفزيون', 'تلفاز', 'شاشه سامسونج', 'شاشه ال جي', 'شاشه 4k', 'كاميرا', 'كانون', 'نيكون', 'سماعه', 'سماعات', 'ايربودز', 'airpods', 'طابعه', 'بروجكتر', 'راوتر', 'درون', 'سوني a', 'جي بي اس', 'رسيفر', 'ريسيفر', 'سماعه بلوتوث'],
  parts: ['قطع غيار', 'قطعه غيار', 'تشليح', 'جنوط', 'جنط', 'رنجات', 'كفرات', 'كفر سياره', 'اطارات', 'صدام', 'شمعات', 'دبه', 'رديتر', 'قير$', 'شاشه اندرويد', 'شاشه سياره'],
  appliances: ['ثلاجه', 'ثلاجات', 'غساله', 'نشافه', 'مكيف', 'مكيفات', 'فريزر', 'فرن', 'ميكرويف', 'مايكرويف', 'دفايه', 'مكنسه', 'قلايه', 'خلاط', 'براده', 'سخان', 'غساله صحون', 'براد$', 'دافور', 'مروحه', 'مراوح', 'طباخه', 'شفاط', 'مكواه', 'كاتل', 'ماكينه قهوه', 'مكينه قهوه'],
  animals: ['غنم', 'خروف', 'خرفان', 'طلي', 'نعجه', 'ماعز', 'تيس', 'حاشي', 'ناقه', 'بعير', 'جمل$', 'حصان', 'خيل', 'فرس', 'قطه', 'قطط', 'بسه', 'كلب', 'جرو', 'طيور', 'ببغاء', 'حمام$', 'دجاج', 'سمك', 'نعيمي', 'نجدي', 'حري$', 'سواكني', 'شيرازي', 'هيمالايا', 'تيوس', 'حريه', 'عنز', 'عنوز', 'سخل', 'سخال', 'حوار', 'حيران', 'قعود', 'قعدان', 'بكار', 'ابل$', 'هجن', 'مجاهيم', 'مغاتير', 'رخل', 'رخال', 'بقر', 'ثور$', 'ديك', 'ديوك', 'صقر', 'صقور', 'شاهين', 'ارنب', 'ارانب', 'بط$', 'وز$', 'كناري', 'حسون', 'سلحفاه', 'قطو', 'مواشي'],
  fashion: ['عطر', 'عطور', 'بخور', 'دهن عود', 'شنطه', 'شنط', 'حقيبه', 'ثوب', 'ثياب', 'شماغ', 'عبايه', 'عبايات', 'فستان', 'جزمه', 'حذاء', 'نظاره', 'مجوهرات', 'ذهب$', 'خاتم', 'قلاده', 'جاكيت', 'بشت', 'كندره', 'كنادر', 'نعال', 'نعل$', 'صندل', 'جزم$', 'تيشيرت', 'بنطلون', 'جينز', 'سديري', 'غتره'],
  kids: ['عربيه اطفال', 'عربيه بيبي', 'كرسي سياره', 'العاب اطفال', 'لعبه اطفال', 'بيبي', 'رضاعه', 'حفاضات', 'مشايه', 'سياره كهربائيه للاطفال', 'سياره اطفال', 'للاطفال', 'اطفال$', 'طفل$'],
  sports: ['دراجه', 'سيكل', 'دباب', 'دبابات', 'جهاز جري', 'سير مشي', 'اوزان', 'دمبل', 'خيمه', 'خيام', 'كشته', 'كشتات', 'مخيم', 'عده رحلات', 'كوره', 'رياضه', 'قارب', 'جت سكي', 'بايك', 'صيد', 'رياضي'],
  equipment: ['معدات', 'مولد', 'مولدات', 'ضاغط', 'كمبروسر', 'حفار', 'شيول', 'رافعه', 'بوكلين', 'دينا', 'لوري', 'تريلا', 'مكينه لحام', 'دريل', 'منشار', 'عده نجاره', 'عده بناء', 'سقاله', 'ماكينه لحام', 'مكينه لحام', 'كريك'],
};
const catWordRe = {};
for (const [c, ws] of Object.entries(CAT_WORDS)) catWordRe[c] = ws.map(w => new RegExp('(^|\\s)(ال|و|بال|لل)?' + w.replace('$', '') + (w.endsWith('$') ? '(\\s|$)' : '')));
const hasCatWord = (t, c) => catWordRe[c].some(re => re.test(t));

function detectCat(text) {
  const t = norm(text);
  const carStrong = /ممشي|ممشى|موديل\s*20|كيلو متر/.test(t);
  // الترتيب مهم: الأخص أول
  for (const cat of ['games', 'watches', 'realestate'].filter(catEnabled)) if (cat === 'watches' ? CAT_KEYWORDS.watches.some(k => t.includes(k)) : hasCatWord(t, cat)) return cat;
  // سيارة للبيع (مو قطعة): مواصفات بيع سيارة، أو ماركة/موديل في أول الإعلان وما قبلها اسم قطعة
  const explicitParts = /قطع غيار|قطعه غيار|تشليح|مشلح/.test(t);
  const carSale = /قير\s*(اوتوماتيك|اوتماتيك|عادي|تماتيك)|(^|\s)(اوتوماتيك|اوتماتيك|بنزين|ديزل|نص فل|فل كامل|ستاندر|استاندر|فحص دوري|استماره|سته سلندر|ثمان سلندر|اربع سلندر)(\s|$)/.test(t);
  const head = t.split(' ').slice(0, 4).join(' ');
  const carHead = typeof detectTaxo === 'function' && !!detectTaxo('cars', head).brand && !hasCatWord(head, 'parts');
  if (!explicitParts && (carStrong || carSale || carHead)) return 'cars';
  if (!carStrong && hasCatWord(t, 'parts')) return 'parts';
  if (/(^|\s)(خيمه|خيام|كشته|مخيم|تخييم|عده رحلات)/.test(t)) return 'sports';
  if (hasCatWord(t, 'appliances')) return 'appliances';
  if (CAT_KEYWORDS.phones.some(k => t.includes(k)) && !hasCatWord(t, 'electronics')) return 'phones';
  if (hasCatWord(t, 'electronics')) return 'electronics';
  if (CAT_KEYWORDS.phones.some(k => t.includes(k))) return 'phones';
  if (hasCatWord(t, 'kids')) return 'kids';
  if (hasCatWord(t, 'sports') && !carStrong) return 'sports';
  if (hasCatWord(t, 'equipment')) return 'equipment';
  if (CAT_KEYWORDS.cars.some(k => t.includes(k))) return 'cars';
  if (CAT_KEYWORDS.furniture.some(k => t.includes(k))) return 'furniture';
  for (const cat of ['animals', 'fashion']) if (hasCatWord(t, cat)) return cat;
  return null;
}
// batch 2: the item named at the start wins over car hints later in the text
// («غسالة سامسونج أوتوماتيك» is a washer, «عطر توم فورد» a perfume, «مولد هوندا» equipment)
const _detectCatBase = detectCat;
detectCat = function (text) {
  const t = norm(text || ''), head = t.split(' ').slice(0, 2).join(' ');
  if (CAT_KEYWORDS.watches.some(k => head.includes(k)) || hasCatWord(head, 'games')) return _detectCatBase(text);
  if (/(^|\s)غرف(ه)? نوم(\s|$)/.test(t.split(' ').slice(0, 3).join(' '))) return 'furniture'; // «غرفة نوم أطفال» is a bedroom (furniture has «غرف نوم › أطفال»)
  if (catEnabled('sports') && /(^|\s)(دباب|دبابات|سيكل|دراجه|جت سكي|قارب)(\s|$)/.test(head)) return 'sports'; // «دباب سوزوكي» is a bike, whoever made it
  for (const c of ['appliances', 'fashion', 'equipment', 'animals', 'kids']) if (catEnabled(c) && hasCatWord(head, c)) return c;
  return _detectCatBase(text);
};

function detectHood(text) {
  const t = norm(text);
  // الأطول أول (عشان «الشاطئ الغربي» قبل «الشاطئ»)، وكلمة كاملة بس
  for (const h of Object.keys(HOODS).sort((a, b) => b.length - a.length)) {
    const core = norm(h).replace(/^ال/, '');
    if (new RegExp('(^|\\s)(حي |في |ب|بال)?(ال)?' + core + '(\\s|$)').test(t)) return h;
  }
  return null;
}

function detectCondition(text) {
  const t = norm(text);
  // بطارية أقل من 100% أو «مستعمل» = مستعمل أكيد — حتى لو معه الكرتون
  if (/بطاريه\s*(\d{1,2})\s*%|بطاريه\s*%\s*\d{1,2}(?!\d)|مستعمل|مستخدم|استخدام/.test(t)) return 'مستعمل';
  if (/شبه جديد|كالجديد|زي الجديد|نظيف جدا|ممتاز|نظيف|استخدام خفيف/.test(t)) return 'مستعمل';
  // «مع الكرتون» يعني معه ملحقاته — ما يعني إنه جديد
  if (/جديد|مغلف|مختوم|بكرتونه|بكرتونها|لم يستخدم|ما استخدم|ما انفتح|لم يفتح/.test(t)) return 'جديد';
  if (/مستعمل|يحتاج|خدوش|خدش|جيد/.test(t)) return 'مستعمل';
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
  let m = t.match(new RegExp('(?:\\sب|بسعر|بقيمه|ابي فيه|ابي فيها|طالب فيه|طالب فيها|سعره|السعر|سعر|بحدود|حدود|ميزانيتي|ميزانيه|اقل من|تحت|ما يتعدي|لا يزيد عن|حتي|الي)\\s*' + NUM));
  if (m && val(m[1], m[2]) >= 50) return { value: val(m[1], m[2]), match: m[0].trim() };

  // 2) رقم يتبعه "ريال"
  m = t.match(new RegExp(NUM + '\\s*(?:ريال|رس|sar)'));
  if (m) return { value: val(m[1], m[2]), match: m[0].trim() };

  // 3) أي رقم مناسب (مع تجاهل الممشى والسعة والسنوات)
  const carish = ['cars', 'parts', 'sports', 'watches'].includes(typeof detectCat === 'function' ? detectCat(text) : '');
  const re = new RegExp(NUM, 'g');
  let best = null, mm;
  while ((mm = re.exec(t))) {
    const before = t.slice(Math.max(0, mm.index - 8), mm.index);
    const after = t.slice(mm.index + mm[0].length, mm.index + mm[0].length + 10);
    if (/ممشي|ماشي|ممشا/.test(before) || /^\s*(كم|كيلو)/.test(after)) continue;
    if (/^\s*(وحده|وحدات|btu)/i.test(after)) continue; // قدرة المكيف مو سعر
    if (/^\s*(جيجا|gb|تيرا|tb|مقاعد|مقعد|كراسي|كرسي|%|ملم|ملي|mm|انش|بوصه|لتر|سم|قطع|كيلو|سنه|شهر|يوم|حصان)/.test(after)) continue;
    if (/^(19|20)\d\d$/.test(mm[1]) && !mm[2] && (carish || /موديل|سنه|صنع|شراء|من عام|عام\s*$/.test(before))) continue;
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

const FILLER = /(^|\s)(ابي ابيع|ابغي ابيع|ابغا ابيع|ودي ابيع|حاب ابيع|ابيع|للبيع|عندي|ابي|ابغي|ابغا|ودي|معروض|بيع|ريال|على السوم|علي السوم|السوم|سوم|وقابل للتفاوض|والسعر قابل للتفاوض|قابل التفاوض|قابل للتفاوض|وعلى السوم|سعر نهائي|السعر نهائي|نهائي|في حي|بحي|حي|في|بالرياض|الرياض|و|ب|اقل سوم|ما انزل عن|لون)(?=\s|$)/g;
const COND_WORDS = /(^|\s)(شبه جديد|كالجديد|زي الجديد|نظيف جدا|نظيفه|نظيف|ممتازه|ممتاز|جديده|جديد|مغلف|مختوم|بكرتونه|بكرتونها|بالكرتون|كرتون|مستعمله|مستعمل|استخدام خفيف|بحاله|جيده|جيد|جدا)(?=\s|$)/g;

function buildTitle(text, priceMatch, cat, condition) {
  let t = norm(text);
  let mileage = "";
  const mil = t.match(/(?:ممشي|ماشي)\s*(\d[\d,]*)\s*(الاف|الف|كم|كيلو)?/);
  if (mil) { mileage = ` — ممشى ${mil[1]}${mil[2] === "الف" || mil[2] === "الاف" ? " ألف" : ""} كم`; t = t.replace(mil[0], " "); }
  if (priceMatch) t = t.replace(priceMatch, ' ');
  // قدرة المكيف «24 الف وحده» جزء من المواصفات — نحفظها قبل ما نشيل أرقام السعر
  const units = [];
  t = t.replace(/(\d[\d,]*)\s*(?:الف|الاف)\s*(وحده|وحدات|btu)/gi, (_, n) => { units.push(`${n} ألف وحدة`); return ` §${units.length - 1}§ `; });
  // مدة الاستخدام «مستعمل سنه» مكانها الوصف مو العنوان
  t = t.replace(/(مستعمل|مستخدم|استخدام|استعمال)\s+(لمده\s+|مده\s+)?(\d+\s*)?(سنه|سنتين|سنوات|شهر|شهرين|شهور|اشهر|اسبوع|اسبوعين|يوم|ايام)(?=\s|$)/g, ' $1 ');
  t = t.replace(/(\d[\d,]*)\s*(?:ريال|الف|الاف)/g, ' ');
  t = t.replace(/(?:اقل سوم|ما انزل عن)\s*\d[\d,]*/g, ' ');
  for (const h of Object.keys(HOODS)) t = t.replace(new RegExp('(^|\\s)(حي |في |ب)?(ال)?' + norm(h).replace(/^ال/, '') + '(?=\\s|$)', 'g'), ' ');
  if (typeof CITIES !== 'undefined') for (const c of CITIES) t = t.replace(new RegExp('(^|\\s)(في |ب)?' + norm(c.id) + '(?=\\s|$)', 'g'), ' ');
  for (let i = 0; i < 3; i++) t = t.replace(FILLER, ' ').replace(COND_WORDS, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/(^|\s)(64|128|256|512)(?!\s*جيجا)(?=\s|$)/g, '$1$2 جيجا');
  TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); });
  t = t.replace(/\s+/g, ' ').trim();
  // نرجّع الكلمات لإملائها الأصلي (ة، أ، ى…) بدل النسخة المبسّطة
  const orig = new Map(); String(text).split(/\s+/).forEach(w => { const c = w.replace(/[.,،!؟?]+$/, ''); const k = norm(c); if (k && !orig.has(k)) orig.set(k, c); });
  t = t.split(' ').map(w => orig.get(w) ?? w).join(' ');
  t = t.replace(/§(\d+)§/g, (_, i) => units[+i] || '').replace(/\s+/g, ' ').trim();
  if (!t) t = cat ? (CATS.find(c => c.id === cat)?.name || 'سلعة') : 'سلعة للبيع';
  const suffix = condition === 'جديد' ? ' — جديد بالكرتون' : condition === 'مستعمل' ? (/ممتاز|نظيف|شبه جديد|كالجديد/.test(norm(text)) ? ' — بحالة ممتازة' : ' — مستعمل') : '';
  return t + mileage + suffix;
}

// numbers said as words become digits; everything else keeps its own spelling, so the title and description stay well written
function saidAs(text) {
  const spell = new Map(); String(text).split(/\s+/).forEach(w => { const c = w.replace(/[.,،!؟?]+$/, ''), k = norm(c); if (k && !/^\d[\d,.]*$/.test(k) && !spell.has(k)) spell.set(k, c); });
  return spokenToDigits(text).split(' ').map(w => spell.get(w) ?? w).join(' ').replace(/(^|\s)ب (?=\d)/g, '$1ب');
}

/** تحليل جملة إعلان كاملة → مسودة */
function parseListing(text) {
  if (typeof spokenToDigits === 'function') text = saidAs(text);
  const cat = detectCat(text);
  let p = extractPrice(text);
  // nobody sells a car for 75 riyals: «بخمسه وسبعين» is 75 thousand
  if (cat === 'cars' && (!p || p.value < 1000)) {
    const t = norm(text), m = t.match(/(?:^|\s)(?:ب|بسعر|سعره|سعرها|السعر|سعر|بحدود|مطلوب)\s*(\d{1,3})(?!\s*(?:\d|الف|الاف|ريال|كم|كيلو|%|سلندر|ركاب|راكب))(?=\s|$)/) || (p && t.match(new RegExp(`(?:^|\\s)(${p.value})$`)));
    if (m && +m[1] >= 3) p = { value: +m[1] * 1000, match: m[0].trim() };
  }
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
      v = ({ 11: 900, 12: 1250, 13: 1700, 14: 2350, 15: 2900, 16: 3500, 17: 4300 })[ip[1]] || null; // unknown generation (e.g. a new model) = no estimate, never a guess
      if (!v) return null;
      if (/برو ماكس|pro max/.test(t)) v *= 1.55; else if (/برو|pro/.test(t)) v *= 1.35; else if (/بلس|plus/.test(t)) v *= 1.12;
      if (/512/.test(t)) v *= 1.12; if (/1 ?تيرا|1tb/.test(t)) v *= 1.22;
    } else if (/s(2[2-5])/.test(t)) {
      v = ({ 22: 1500, 23: 2100, 24: 2900, 25: 3700 })[t.match(/s(2[2-5])/)[1]];
      if (/الترا|ultra/.test(t)) v *= 1.3;
    } else return null; // brand only (Pixel, Samsung…) or unknown phone: not enough to judge a price
  } else if (cat === 'cars') {
    const models = [['لاندكروزر', 260000], ['لاند كروزر', 260000], ['باترول', 230000], ['تاهو', 230000], ['يوكن', 220000], ['لكزس', 190000],
      ['كامري', 115000], ['اكورد', 105000], ['سوناتا', 90000], ['k5', 95000], ['هايلكس', 100000], ['كورولا', 80000], ['النترا', 75000], ['اكسنت', 55000]];
    let base = null;
    for (const [k, b] of models) if (t.includes(k)) { base = b; break; }
    const y = (t.match(/(20[0-2]\d|19[89]\d)/) || [])[1];
    if (!base || !y) return null; // model + year are both needed for a fair car price
    const age = Math.max(0, new Date().getFullYear() - +y);
    v = base * Math.pow(0.92, age);
  } else if (cat === 'furniture') {
    const items = [['غرفه نوم', 5000], ['كنب', 2400], ['مجلس', 1800], ['جلسه', 1300], ['طاوله', 1500], ['سرير', 1500], ['دولاب', 1200], ['تسريحه', 700], ['مكتب', 850], ['كرسي', 400], ['مرتبه', 700]];
    v = null;
    for (const [k, b] of items) if (t.includes(k)) { v = b; break; }
  } else if (cat === 'watches') {
    const items = [['رولكس', 55000], ['اوميغا', 19000], ['اوميجا', 19000], ['تاغ', 9000], ['الترا', 2900], ['ابل واتش', 1300], ['واتش', 1300], ['جي شوك', 650], ['كاسيو', 350], ['سيكو', 1400], ['جارمن', 1800]];
    v = null;
    for (const [k, b] of items) if (t.includes(k)) { v = b; break; }
  } else if (CAT_PRICES[cat]) {
    const [def, items] = CAT_PRICES[cat];
    v = null; void def;
    for (const [k, b] of items) if (t.includes(k)) { v = b; break; }
  } else {
    return null;
  }
  if (!v) return null;
  if (condition === 'جديد') v *= 1.12;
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
    .filter(w => w.length >= 2 && !STOPWORDS.has(w) && !hoodCores.includes(w) && !(typeof CITIES !== 'undefined' && CITIES.some(c => norm(c.id).replace(/^ال/, '') === w)))
    .filter(w => !(/^\d+$/.test(w) && (+w >= 300 || (budget && +w === budget))));
}

function kwScore(title, kws) {
  if (!kws.length) return 0;
  const t = norm(title);
  const words = t.split(/[\s—-]+/);
  if (kws.some(k => /^\d+$/.test(k) && !words.includes(k))) return 0; // أرقام الموديل يجب أن تتطابق
  return kws.filter(k => t.includes(k)).length / kws.length;
}

// متوسطات أسعار تقريبية للأقسام الجديدة (للمؤشر العادل)
const CAT_PRICES = {
  realestate: [40000, [['فيلا', 1500000], ['فله', 1500000], ['ارض', 900000], ['عماره', 3500000], ['استراحه', 1000], ['شاليه', 1200], ['شقه', 35000], ['ملحق', 18000], ['محل', 45000], ['مستودع', 60000]]],
  electronics: [1200, [['ماك بوك', 6500], ['ماكبوك', 6500], ['لابتوب', 3000], ['ايباد', 2200], ['تلفزيون', 1800], ['شاشه', 1600], ['كاميرا', 5000], ['كانون', 5500], ['ايربودز', 800], ['سماع', 450], ['طابعه', 500], ['درون', 2800]]],
  appliances: [900, [['ثلاجه', 2300], ['غساله صحون', 1500], ['غساله', 1000], ['مكيف', 1700], ['فريزر', 1300], ['فرن', 900], ['ميكرويف', 300], ['قلايه', 250], ['دفايه', 200], ['سخان', 400]]],
  games: [800, [['بلايستيشن 5', 1800], ['بلي 5', 1800], ['ps5', 1800], ['بلايستيشن', 1100], ['اكس بوكس', 1500], ['سويتش', 1050], ['يد تحكم', 220]]],
  parts: [600, [['جنوط', 3000], ['كفرات', 1400], ['شاشه', 500], ['قير', 4000], ['صدام', 700], ['رديتر', 600]]],
  animals: [1500, [['حاشي', 10000], ['ناقه', 14000], ['حصان', 20000], ['خيل', 20000], ['طلي', 1900], ['نعيمي', 2000], ['نجدي', 2400], ['خروف', 1800], ['قطه', 650], ['شيرازي', 700], ['ببغاء', 1200], ['كلب', 1500]]],
  fashion: [500, [['توم فورد', 900], ['عطر', 450], ['دهن عود', 800], ['شنطه', 600], ['بشت', 1500], ['عبايه', 400], ['ذهب', 3000], ['نظاره', 700]]],
  kids: [500, [['عربيه', 900], ['كرسي سياره', 600], ['سرير', 700], ['سياره', 500]]],
  sports: [800, [['دباب', 28000], ['جت سكي', 35000], ['قارب', 60000], ['سير مشي', 1400], ['دراجه', 1200], ['سيكل', 1200], ['كشته', 1500], ['خيمه', 700]]],
  equipment: [2500, [['حفار', 180000], ['شيول', 200000], ['بوكلين', 220000], ['دينا', 60000], ['لوري', 90000], ['مولد', 3800], ['ضاغط', 1800], ['عده', 1400]]],
  other: [400, []],
};
