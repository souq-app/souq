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
  if (/مستعمل|يحتاج|خدوش|خدش|جيد|استعمال|ممشي|ممشاه|ماشيه? \d|مصدوم/.test(t)) return 'مستعمل';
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

// إصلاح الكتابة لعنوان احترافي
const TITLE_FIX = [
  [/ايفون|iphone/g, 'آيفون'], [/برو ماكس|pro max/g, 'برو ماكس'], [/الترا|ultra/g, 'ألترا'],
  [/ابل واتش|apple watch/g, 'أبل واتش'], [/اوميغا|اوميجا|omega/g, 'أوميغا'], [/رولكس|rolex/g, 'رولكس'],
  [/لاند كروزر/g, 'لاندكروزر'], [/النترا/g, 'إلنترا'], [/كنبه/g, 'كنبة'], [/طاوله/g, 'طاولة'],
  [/غرفه/g, 'غرفة'], [/ساعه/g, 'ساعة'], [/سياره/g, 'سيارة'], [/جلسه/g, 'جلسة'], [/مرتبه/g, 'مرتبة'],
  [/تسريحه/g, 'تسريحة'], [/خزانه/g, 'خزانة'], [/اسود/g, 'أسود'], [/ابيض/g, 'أبيض'], [/احمر/g, 'أحمر'],
  [/ازرق/g, 'أزرق'], [/اخضر/g, 'أخضر'], [/gb|جيقا/g, 'جيجا'], [/s(\d\d)/g, 'S$1'], [/k5/g, 'K5'],
];

/* ── the seller's own words → title, description, price. Nothing is added that they did not say. ──
   «§» marks where they paused (comma, full stop, new line), so a title never runs into the next sentence. */
const W = s => `(^|\\s)(?:${s})(?=\\s|$)`;
const SELL_WORDS = new RegExp(W('السلام عليكم|هلا|مرحبا|(?:و?(?:ابي|ابغي|ابغا|ودي|حاب|ناوي|راح|بغيت|نبي)\\s+)?(?:و|ب)?(?:ابيع|ابيعه|ابيعها|ابيعهم|نبيع|بيع|بايع|بايعه|انزل اعلان(?: عن)?|اعلان عن)|للبيع|معروض للبيع|معروض|و?(?:ابي|ابغي|ابغا)(?: فيه| فيها)|و?ابيه|و?ابيها|عندي|يا اخي|ياخي|والله|يعني|طيب|امم+'), 'g');
const ASK_WORDS = /(^|\s)(?:و?(?:بكم|كم|وش|ايش|هل|كيف|مين|وين|ليش)(?=\s)[^§]*)/g;
const SECRET_PRICE = /(^|\s)(?:و?(?:ال)?(?:اخر سعر|اخر شي|اخرها|اخره|حدي|حدها|حده|اقل سوم|اقل شي|حد ادني|ما انزل عن|ما اقبل اقل من|ما ابيعه باقل من|ما ابيعها باقل من))\s*(?:ب|هو|عندي)?\s*(\d[\d,]*)?\s*(الاف|الف|ريال)?(?:\s*ريال)?(?=\s|$)/g;
const NEGO_WORDS = /(^|\s)و?(?:(?:ال)?سعر\s*)?(?:(?:ما فيه?|بدون|غير|مو|ما هو|لا)\s*(?:قابل(?:ه)?\s*(?:لل)?)?\s*(?:ال)?(?:سوم|سومه|تفاوض|للسوم|للتفاوض|مجال|نقاش)|(?:ما\s*)?قابل(?:ه)?\s*(?:لل|ال)(?:سوم|تفاوض|نقاش)|(?:و?علي\s*)?(?:ال)?سوم|للسوم|للتفاوض|فيه مجال(?: بسيط)?|نهائي|ثابت|ما ينقص|من الاخر)(?=\s|$)/g;
const USE_TIME = /(^|\s)و?(?:مستعمل|مستعمله|مستخدم|مستخدمه|استعمال|استخدام|استعمالها|استخدامه|عمره|عمرها|له|لها|صار له|صار لها)\s+(?:لمده\s+|مده\s+|حوالي\s+|تقريبا\s+)?(?:(\d+)\s*)?(سنه|سنتين|سنوات|سنين|شهر|شهرين|شهور|اشهر|اسبوع|اسبوعين|يوم|ايام)(?:\s+(?:واحده|وحده|واحد|1))?(?=\s|$)/;
const COND_PHRASE = /(^|\s)(شبه جديد|شبه جديده|كالجديد|زي الجديد|بحاله ممتازه|بحاله جيده|حاله ممتازه|نظيف جدا|نظيفه جدا|نظيفه|نظيف|ممتازه|ممتاز|جديده بالكرتون|جديد بالكرتون|بالكرتون|بكرتونه|بكرتونها|جديده|جديد|مغلف|مغلفه|مختوم|مستعمله|مستعمل|مستخدمه|مستخدم|استعمال خفيف|استخدام خفيف|استخدام نظيف|شغال تمام|شغاله تمام|و?شغاله? تمام|و?يبرد)(?=\s|$)/g;
const markPauses = s => String(s ?? '').replace(/(?<!\d)[،,.؛;!؟?\n]+|[،,.؛;!؟?\n]+(?!\d)/g, ' § ');

// the price type exactly as said; null when it was not said (the seller is asked, never assumed)
function detectPriceType(text) {
  const t = norm(text);
  if (/(ما فيه?|بدون|غير|مو|ما هو|لا|ما)\s*(قابل(ه)?\s*(لل)?\s*)?(ال)?(سوم|سومه|تفاوض|نقاش|للسوم|للتفاوض|مجال)|نهائي|سعر ثابت|السعر ثابت|ما ينقص|من الاخر/.test(t)) return 'fixed';
  if (/سوم|تفاوض|للنقاش|فيه مجال|اخر سعر|حدي\s+\d/.test(t)) return 'negotiable';
  return null;
}

// removes everything that has its own box in the form (price, place, bargaining, their lowest price)
function adBody(said, priceMatch, hood) {
  let t = ' ' + norm(markPauses(said)) + ' ';
  t = t.replace(SECRET_PRICE, ' ').replace(NEGO_WORDS, ' ');
  if (priceMatch) t = t.replace(new RegExp('(^|\\s)(?:ب|و?السعر|بسعر|سعره|سعرها)?\\s*' + priceMatch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:\\s*(?:ريال|ر س|رس|sar))?(?=\\s|$)'), ' § ');
  t = t.replace(/(^|\s)(?:ب\s*)?\d[\d,]*\s*(?:الف|الاف)?\s*ريال(?=\s|$)/g, ' § ').replace(/(^|\s)(?:و?(?:ال)?سعر(?:ه|ها)?|ريال)(?=\s|$)/g, ' ');
  t = t.replace(ASK_WORDS, ' ').replace(SELL_WORDS, ' ');
  const place = hood ? norm(hood).replace(/ - .*/, '').replace(/^ال/, '') : '';
  if (place) t = t.replace(new RegExp(`(^|\\s)و?(?:انا\\s*)?(?:في|ب)?\\s*(?:حي\\s*)?(?:ب?ال)?${place}(?=\\s|$)`, 'g'), ' § ');
  if (typeof CITIES !== 'undefined') for (const c of CITIES) t = t.replace(new RegExp(`(^|\\s)و?(?:انا\\s*)?(?:في\\s*|ب)?${norm(c.id)}(?=\\s|$)`, 'g'), ' § ');
  t = t.replace(/(^|\s)(?:و?انا|في|بحي|حي)(?=\s*(?:§|$))/g, ' ').replace(/(^|\s)(?:و?انا\s+)?(?:في حي|بحي)(?=\s|$)/g, ' ');
  t = t.replace(/(^|\s)(?:من|في)\s*(?:ال)?مستودع(?=\s|$)/g, ' ');
  return t.replace(/\s+/g, ' ').replace(/(§\s*)+/g, '§ ').trim();
}
const respell = (t, text) => { // back to the spelling they used (ة، أ، ى)
  const m = new Map(); String(text).split(/\s+/).forEach(w => { const c = w.replace(/^[«"(]+|[.,،!؟?؛:»")]+$/g, ''), k = norm(c); if (k && !m.has(k)) m.set(k, c); });
  return t.split(' ').map(w => m.get(w) ?? w).join(' ');
};
const fixNames = t => { TITLE_FIX.forEach(([re, rep]) => { t = t.replace(re, rep); }); return t; };

function buildTitle(text, priceMatch, cat, condition, hood) {
  const units = [], keep = s => { units.push(s); return ` ¤${units.length - 1}¤ `; };
  let t = ' ' + adBody(text, priceMatch, hood) + ' ';
  let km = '';
  t = t.replace(/(^|\s)و?(?:ممشي|ممشاها|ممشاه|ماشي|ماشيه|قاطع|قاطعه)\s*(\d[\d,]*)\s*(الاف|الف)?\s*(?:كم|كيلو)?(?=\s|$)/, (_, a, n, k) => { const v = +n.replace(/,/g, '') * (k || +n.replace(/,/g, '') < 1000 ? 1000 : 1); km = ` — ممشى ${v.toLocaleString('en-US')} كم`; return ' '; });
  t = t.replace(/(\d[\d,]*)\s*(?:الف|الاف)\s*(?:وحده|وحدات|btu)/gi, (_, n) => keep(`${n} ألف وحدة`)).replace(/(\d{2,3})\s*(?:وحده|وحدات)/g, (_, n) => keep(`${n} وحدة`));
  t = t.replace(USE_TIME, ' ').replace(COND_PHRASE, ' ');
  t = t.replace(/(^|\s)و?(?:ما فيها?|بدون|فيها?|معها?|بطاري\S*|البطاري\S*|سبب|لونه|لونها|اللون|ذاكرته|والفحص|الفحص|مصدوم\S*)(?=\s)/g, ' § $&');
  let segs = t.split('§').map(s => s.replace(/\s+/g, ' ').replace(/^و (?=\S)|^و(?=[^\s\d]{4,}\s)/, '').trim()).filter(Boolean);
  // the first sentence names the thing; later ones only lend a colour, a storage size or a count
  const first = [], extra = [];
  segs.forEach(s => {
    if (!first.length) { if (!/^(?:ما في|بدون|معه|فيه|سبب|بطاري|البطاري)/.test(s)) first.push(s); return; }
    const c = s.match(/^(?:(?:لونه|لونها|اللون)\s*)?(ا?سود|اسود|ابيض|احمر|ازرق|اخضر|رمادي|بني|بيج|فضي|ذهبي|كحلي|بنفسجي|وردي|تيتانيوم)(?=\s|$)/), g = s.match(/(?:^|\s)(64|128|256|512)\s*(?:جيجا|قيقا|جيقا|gb)?(?=\s|$)|(\d+)\s*(?:جيجا|قيقا|جيقا|gb)/);
    if (g && !/\d\s*جيجا/.test(first[0])) extra.push(`${g[1] || g[2]} جيجا`); if (c) extra.push(c[1]);
  });
  let s = [first[0] || '', ...new Set(extra)].join(' ').split(' ').filter(Boolean).slice(0, 10).join(' ');
  s = s.replace(/(^|\s)و(?=\s|$)|\s(?:في|من|ب|مع|علي|و)$/g, ' ').replace(/^(?:جوالي|جوال)\s+(?=ايفون|سامسونج|شاومي|هواوي|بكسل)|^سيارتي?\s+(?=\S)/, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/(^|\s)(64|128|256|512)(?!\s*جيجا)(?=\s|$)/g, '$1$2 جيجا').replace(/قيقا|جيقا/g, 'جيجا').replace(/(^|\s)موديل\s+(?=(?:19|20)\d\d)/, '$1');
  s = respell(s, text).split(' ').map(w => fixNames(w) !== w && norm(w) === w ? fixNames(w) : w).join(' '); s = fixNames(s);
  s = s.replace(/¤(\d+)¤/g, (_, i) => units[+i] || '').replace(/\s+/g, ' ').trim();
  if (!s || s.length < 2) return '';
  const n = norm(text), tail = /بالكرتون|بكرتون|مغلف|مختوم/.test(n) && condition === 'جديد' ? ' — جديد بالكرتون' : condition === 'جديد' ? ' — جديد' : /شبه جديد|كالجديد|زي الجديد/.test(n) ? ' — شبه جديد' : /(^|\s)نظيفه?(\s|$)/.test(n) ? (/(^|\s)نظيفه(\s|$)/.test(n) ? ' — نظيفة' : ' — نظيف') : '';
  return s + km + (km ? '' : tail);
}

/* The description: their own sentences in order, tidied. Price, bargaining and place are left out on purpose:
   they are shown beside it and may change later, so the text can never contradict them. */
function buildDesc(text, priceMatch, hood) {
  let t = adBody(text, priceMatch, hood);
  t = t.replace(/(\d+)\s*(قيقا|جيقا|gb)/g, '$1 جيجا').replace(/(\d+)(\s*(?:الف|الاف))?\s*وحدات/g, '$1$2 وحدة').replace(/(\d) %/g, '$1%').replace(/(^|\s)(سنه|شهر|يوم) (?:1|واحده|وحده|واحد)(?=\s|$)/g, '$1$2');
  t = t.replace(/(ممشي|ممشاها|ممشاه|ماشيه?)\s*(\d[\d,]*)\s*(الف|الاف)?\s*(?:كم|كيلو)?(?=\s|$)/g, (_, w, n, k) => `${w} ${(+n.replace(/,/g, '') * (k || +n.replace(/,/g, '') < 1000 ? 1000 : 1)).toLocaleString('en-US')} كم`);
  const parts = t.split('§').map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s && s !== 'و' && !/^(?:و|في|من|ب|مع|حي)$/.test(s)).map(s => s.replace(/^و\s+/, ''));
  const s = fixNames(respell(parts.join('، '), text)).replace(/\s+،/g, '،').trim();
  return s ? s + (/[.!؟]$/.test(s) ? '' : '.') : '';
}

// numbers said as words become digits; everything else keeps its own spelling, so the title and description stay well written
function saidAs(text) {
  const spell = new Map(); String(text).split(/\s+/).forEach(w => { const c = w.replace(/[.,،!؟?]+$/, ''), k = norm(c); if (k && !/^\d[\d,.]*$/.test(k) && !spell.has(k)) spell.set(k, c); });
  return spokenToDigits(markPauses(text)).split(' ').map(w => spell.get(w) ?? w).join(' ').replace(/(^|\s)ب (?=\d)/g, '$1ب').replace(/\s*§\s*/g, '، ').replace(/(، )+/g, '، ').replace(/^، |، $/g, '').trim();
}

// a district name found in many cities: their own city first, then the city they named; otherwise it is asked, never guessed
function hoodInCity(h, text) {
  if (!h || typeof HOODS === 'undefined') return { hood: h };
  const base = h.replace(/ - .*/, ''), all = Object.keys(HOODS).filter(k => k === base || k.startsWith(base + ' - '));
  if (all.length < 2) return { hood: h };
  const named = typeof detectCity === 'function' ? detectCity(text) : null, mine = typeof S !== 'undefined' && S?.hood ? cityOf(S.hood) : null;
  const at = c => c && all.find(k => HOODS[k].city === c || cityOf(k) === c);
  const hit = at(named) || (named ? null : at(mine));
  return hit ? { hood: hit } : { hood: null, ask: base };
}

/** تحليل جملة إعلان كاملة → مسودة */
function parseListing(text) {
  if (typeof spokenToDigits === 'function') text = saidAs(text);
  const cat = detectCat(text);
  const open = norm(text).replace(SECRET_PRICE, ' ').replace(/\d[\d,]*\s*(?:الف|الاف)?\s*وحد\S*/g, ' '); // «24 ألف وحدة» is a size, not a price
  let p = extractPrice(open);
  // nobody sells a car for 75 riyals: «بخمسه وسبعين» is 75 thousand
  if (cat === 'cars' && (!p || p.value < 1000)) {
    const t = open, m = t.match(/(?:^|\s)(?:ب|بسعر|سعره|سعرها|السعر|سعر|بحدود|مطلوب)\s*(\d{1,3})(?!\s*(?:\d|الف|الاف|ريال|كم|كيلو|%|سلندر|ركاب|راكب))(?=\s|$)/) || (p && t.match(new RegExp(`(?:^|\\s)(${p.value})$`)));
    if (m && +m[1] >= 3) p = { value: +m[1] * 1000, match: m[0].trim() };
  }
  const found = detectHood(text), at = hoodInCity(found, text);
  const condition = detectCondition(text);
  const priceType = detectPriceType(text);
  const title = buildTitle(text, p?.match, cat, condition, found);
  return { title, cat, price: p?.value ?? null, hood: at.hood, hoodAsk: at.ask || null, condition, priceType, minOffer: null, desc: buildDesc(text, p?.match, found) };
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
