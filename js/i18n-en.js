/* =========================================================
   سوق — القاموس الإنجليزي
   ========================================================= */
(() => {
  const D = o => Object.entries(o).forEach(([k, v]) => EN_DICT.set(k, v));
  const N = o => Object.entries(o).forEach(([k, v]) => EN_NOUNS.set(k, v));
  const R = (re, fn) => EN_RULES.push([re, fn]);
  const tr = s => (s == null ? '' : lookupDeep(String(s).trim()) ?? W(s));

  /* ── أسماء علم ── */
  const HOODS_EN = {
    'العقيق': 'Al Aqiq', 'الياسمين': 'Al Yasmin', 'النرجس': 'An Narjis', 'الملقا': 'Al Malqa', 'الروضة': 'Ar Rawdah',
    'حطين': 'Hittin', 'الصحافة': 'As Sahafah', 'العارض': 'Al Arid', 'القيروان': 'Al Qirawan', 'الربيع': 'Ar Rabi',
    'الغدير': 'Al Ghadir', 'المروج': 'Al Muruj', 'النخيل': 'An Nakheel', 'الورود': 'Al Wurud', 'السليمانية': 'As Sulimaniyah',
    'العليا': 'Al Olaya', 'الملز': 'Al Malaz', 'قرطبة': 'Qurtubah', 'اليرموك': 'Al Yarmuk', 'المونسية': 'Al Munsiyah',
    'السويدي': 'As Suwaidi', 'ظهرة لبن': 'Dhahrat Laban',
  };
  window.HOODS_EN = HOODS_EN;
  N(HOODS_EN);
  N({
    'الرياض': 'Riyadh',
    'جوالات': 'Phones', 'سيارات': 'Cars', 'أثاث': 'Furniture', 'ساعات': 'Watches',
    'جديد': 'New', 'مستعمل - ممتاز': 'Used - Excellent', 'مستعمل - جيد': 'Used - Good', 'مستعمل': 'Used',
    'أبو خالد': 'Abu Khalid', 'أبو ريان': 'Abu Rayan', 'أم عبدالله': 'Umm Abdullah', 'بندر': 'Bandar', 'تركي': 'Turki',
    'خالد الشمري': 'Khalid Al-Shammari', 'خالد العنزي': 'Khalid Al-Anazi', 'ريم': 'Reem', 'سارة': 'Sarah', 'سلطان': 'Sultan',
    'عبدالرحمن': 'Abdulrahman', 'عبدالعزيز': 'Abdulaziz', 'عبدالله': 'Abdullah', 'فهد': 'Fahad', 'فيصل العتيبي': 'Faisal Al-Otaibi',
    'لمى': 'Lama', 'ماجد': 'Majed', 'محمد القحطاني': 'Mohammed Al-Qahtani', 'مشاري': 'Mishari', 'ناصر': 'Nasser', 'نورة': 'Noura',
    'نوف': 'Nouf', 'هند': 'Hind', 'ياسر': 'Yasser', 'عبدالرحمن (أنت)': 'Abdulrahman (you)', 'أنت': 'You',
    'أي حي': 'Any district', 'كل الأحياء': 'All districts',
  });
  // أول حرف للصورة الرمزية
  'خرعسفلمنهيبتد'.split('').forEach(c => EN_DICT.set(c, ({ خ: 'K', ر: 'R', ع: 'A', س: 'S', ف: 'F', ل: 'L', م: 'M', ن: 'N', ه: 'H', ي: 'Y', ب: 'B', ت: 'T', د: 'D' })[c]));

  /* ── كلمات للعناوين المركّبة (المساعد) ── */
  const WORDS = {
    'آيفون': 'iPhone', 'ايفون': 'iPhone', 'برو': 'Pro', 'ماكس': 'Max', 'الترا': 'Ultra', 'ألترا': 'Ultra', 'سامسونج': 'Samsung', 'جالكسي': 'Galaxy',
    'كامري': 'Camry', 'كورولا': 'Corolla', 'النترا': 'Elantra', 'إلنترا': 'Elantra', 'لاندكروزر': 'Land Cruiser', 'لكزس': 'Lexus', 'تويوتا': 'Toyota',
    'هيونداي': 'Hyundai', 'كيا': 'Kia', 'رولكس': 'Rolex', 'اوميغا': 'Omega', 'أوميغا': 'Omega', 'كاسيو': 'Casio', 'سيكو': 'Seiko', 'بكسل': 'Pixel',
    'جوجل': 'Google', 'ابل': 'Apple', 'أبل': 'Apple', 'واتش': 'Watch', 'كنب': 'sofa', 'كنبه': 'sofa', 'طاوله': 'table', 'طاولة': 'table', 'سرير': 'bed',
    'مكتب': 'desk', 'كرسي': 'chair', 'دولاب': 'wardrobe', 'جلسه': 'seating', 'جلسة': 'seating', 'مجلس': 'majlis', 'ساعه': 'watch', 'ساعة': 'watch',
    'جوال': 'phone', 'سياره': 'car', 'سيارة': 'car', 'اثاث': 'furniture', 'رمادي': 'gray', 'اسود': 'black', 'ابيض': 'white', 'مودرن': 'modern',
    'جيجا': 'GB', 'سلعة': 'item', 'جديد': 'new', 'مستعمل': 'used', 'مرحبا': 'hello', 'هلا': 'hi', 'شوك': 'Shock', 'جي': 'G',
    'جوالات': 'phones', 'سيارات': 'cars', 'ساعات': 'watches',
  };
  const W = s => String(s).split(/\s+/).map(w => WORDS[w] ?? WORDS[w.replace(/^ال/, '')] ?? EN_NOUNS.get(w) ?? w).join(' ');
  window.enWords = W;

  /* ── الواجهة ── */
  D({
    'Souq — سوق ذكي للمستعمل والجديد': 'Souq — smart marketplace for new & used',
    // تبويبات وعناوين
    'الرئيسية': 'Home', 'المساعد': 'Assistant', 'أضف إعلان': 'Post ad', 'الرسائل': 'Messages', 'حسابي': 'Profile', 'إعلان': 'Post',
    'التنقل الرئيسي': 'Main navigation', 'المساعد الذكي': 'Smart assistant', 'الخريطة': 'Map', 'الخريطة الحية': 'Live map', 'خريطة': 'Map',
    'البحث': 'Search', 'النتائج': 'Results', 'الإشعارات': 'Notifications', 'الإعدادات': 'Settings', 'رجوع': 'Back', 'تم': 'Done',
    'حفظ': 'Save', 'حذف': 'Delete', 'نسخ': 'Copy', 'إرسال': 'Send', 'نشر': 'Publish', 'مشاركة': 'Share', 'اتصال': 'Call', 'واتساب': 'WhatsApp',
    'تيليجرام': 'Telegram', 'رسالة': 'SMS', 'البريد': 'Email', 'محادثة': 'Chat', 'الكل': 'All', 'إلى': 'To', 'من': 'From',
    'المزيد': 'More', 'إغلاق': 'Close', 'إلغاء': 'Cancel', 'تأكيد': 'Confirm', 'تعديل': 'Edit', 'التالي': 'Next', 'بحث': 'Search',
    // الرئيسية
    'ابحث أو اسأل المساعد': 'Search or ask the assistant', 'ابحث بالصوت': 'Voice search', 'بحث بالصوت': 'Voice search',
    'فلترة': 'Filter', 'فلترة البحث': 'Filter search', 'عروض قريبة': 'Nearby deals', 'عروض أقل من سعر السوق حولك': 'Below-market deals around you',
    'عرض الكل': 'See all', 'آخر الإعلانات المنشورة': 'Latest listings', 'الإعلانات': 'Listings', 'الأكثر بحثاً الآن': 'Trending searches',
    'الترتيب': 'Sort', 'ترتيب الإعلانات': 'Sort listings', 'الأحدث': 'Newest', 'الأرخص': 'Cheapest', 'الأقرب': 'Nearest', 'أفضل صفقة': 'Best deal',
    'الأرخص مقارنة بسعر السوق أولاً': 'Cheapest vs. market price first', 'من الأقل سعراً للأعلى': 'Lowest price first',
    'شبكة': 'Grid', 'قائمة': 'List', 'المظهر والخط': 'Look & text size', 'المظهر والخط واللغة': 'Look, text size and language', 'نوع الإعلانات': 'Listing type', 'البيع فقط': 'For sale only', 'مطلوب فقط': 'Wanted only', 'سوق SOUQ': 'SOUQ', 'صور كبيرة': 'Large photos', 'اختر كيف تبي تشوف الإعلانات في الرئيسية': 'Choose how listings appear on Home',
    'متوفر اليوم': 'Available today', 'متوفر اليوم فقط': 'Available today only', 'متوفر ومؤكد اليوم': 'Confirmed available today',
    'متوفر ومؤكد اليوم فقط': 'Confirmed today only', 'مؤكد اليوم ✓': 'Confirmed today ✓', 'متوفر ومؤكد اليوم ✓': 'Confirmed available today ✓',
    '● متوفر اليوم': '● Available today',
    '📍 غيّر موقعك': '📍 Change location', 'الموقع': 'Location', 'موقعي الحالي': 'My current location', 'استخدم موقعي الحالي': 'Use my current location',
    'نحدد أقرب حي لك تلقائياً': 'We’ll pick the nearest district automatically', 'ابحث عن حي… (مثلاً: حطين، الملز)': 'Search a district… (e.g. Hittin, Al Malaz)',
    'المسافات والنتائج القريبة تتحدث حسب الحي المختار': 'Distances and nearby results update for the chosen district',
    'سعر لقطة': 'Steal price', '🔥 سعر لقطة': '🔥 Steal price', 'سعر عادل': 'Fair price', '✓ سعر عادل': '✓ Fair price', 'السعر العادل': 'Fair price',
    'على السوم': 'Negotiable', '🤝 على السوم': '🤝 Negotiable', 'سعر نهائي': 'Final price', '🔒 سعر نهائي': '🔒 Final price', 'نهائي': 'Final',
    'قابل للسوم': 'Negotiable', 'فيها سوم': 'Negotiable', 'مطلوب': 'Wanted', 'اليوم': 'Today', 'الآن': 'Just now',
    '📱 جوالات': '📱 Phones', '🚗 سيارات': '🚗 Cars', '🛋️ أثاث': '🛋️ Furniture', '⌚ ساعات': '⌚ Watches',
    'ر.س': 'SAR', 'نتيجة': 'results', 'ما لقينا نتائج.': 'No results found.', 'تم تحديث الإعلانات ✨': 'Listings refreshed ✨',
    // البحث والفلاتر
    'ابحث عن أي شيء في Souq': 'Search anything on Souq', 'وش تدور عليه؟': 'What are you looking for?',
    'عمليات البحث الأخيرة': 'Recent searches', 'عمليات البحث المحفوظة': 'Saved searches', 'مسح الكل': 'Clear all', 'حفظ البحث': 'Save search',
    'احفظ البحث وفعّل التنبيه 🎯': 'Save search & get alerts 🎯', 'كلمة البحث (اختياري): آيفون، كامري…': 'Keyword (optional): iPhone, Camry…',
    'القسم': 'Category', 'أي قسم': 'Any category', 'الحي': 'District', 'نطاق البحث': 'Search radius', 'أي مسافة': 'Any distance', 'كل المسافات': 'All distances',
    'نطاق البحث بالكيلومتر': 'Search radius in km', 'السعر': 'Price', 'أقصى سعر': 'Max price', 'الحالة': 'Condition', 'التسعير': 'Pricing',
    'ما فيه نتائج — عدّل الفلتر': 'No results — adjust filters', 'عرض نتيجة واحدة': 'Show 1 result', 'عرض نتيجتين': 'Show 2 results',
    'إعادة ضبط': 'Reset', 'تطبيق': 'Apply', 'أظهر النتائج': 'Show results', 'الفلاتر': 'Filters', 'عرض كل النتائج': 'Show all results',
    'المسافة من حي العقيق': 'Distance from Al Aqiq', 'الأقرب لحي العقيق': 'Nearest to Al Aqiq',
    'اعرض على الخريطة': 'Show on map', 'عدّل البحث': 'Refine search', 'المتوسط': 'Average', 'ميزانيتك': 'Your budget',
    'ما فيه إعلانات قريبة للحين': 'No nearby listings yet',
    // الخريطة
    'الصورة التالية': 'Next photo', 'الصورة السابقة': 'Previous photo',
    // المساعد
    'اسأل عن أي منتج...': 'Ask about any product...', 'تكلّم': 'Speak', 'تنبيه جديد': 'New radar', 'ابحث عن أي منتج أو أعلن عنه بالصوت أو النص': 'Find any product or sell it by voice or text',
    'هلا والله! 👋 قل لي وش تدور عليه وكم ميزانيتك، وأطلع لك أفضل الإعلانات مع مقارنة الأسعار بالسوق. وإذا ما لقيت طلبك، اضغط «نبّهني إذا نزل» 🎯 وأبلغك أول ما ينزل.':
      'Hey there! 👋 Tell me what you’re looking for and your budget, and I’ll find the best listings with market price comparisons. If I can’t find it, turn on “Demand radar” 🎯 and I’ll tell you as soon as one is posted.',
    'ما فهمت عليك زين 😅 وش السلعة اللي تدور عليها؟ مثلاً: «أبي آيفون 14 بحدود 2500» أو «كنب تحت 2000 في الياسمين».':
      'I didn’t quite get that 😅 What item are you looking for? e.g. “iPhone 14 around 2500” or “sofa under 2000 in Al Yasmin”.',
    'نظرة على الأسعار': 'Price overview', 'نبّهني إذا نزل': 'Turn on demand radar', '🎯 نبّهني إذا نزل': '🎯 Turn on demand radar',
    '💡 ميزانيتك أقل من متوسط السوق — ركّز على الإعلانات «على السوم».': '💡 Your budget is below the market average — focus on “Negotiable” listings.',
    '👌 ميزانيتك فوق المتوسط، تقدر تختار براحتك وتفاوض على الأفضل.': '👌 Your budget is above average — pick freely and negotiate for the best.',
    '✅ ميزانيتك قريبة من المتوسط — إعلانات «سعر لقطة 🔥» هي فرصتك.': '✅ Your budget is close to average — “Steal price 🔥” listings are your chance.',
    'تكلّم الحين… أنا أسمعك': 'Speak now… I’m listening', '🎙️ يستمع… (عربي - السعودية)': '🎙️ Listening… (English)', '🎙️ يستمع…': '🎙️ Listening…',
    'الميكروفون غير مسموح — فعّل الإذن أو اختر مثالاً 👇': 'Microphone not allowed — enable it or pick an example 👇', 'أو جرّب مثال:': 'Or try an example:',
    'اضغط للتحدث': 'Tap to speak', 'اضغط للتحدث · نشر في 10 ثوانٍ ⚡': 'Tap to speak · post in 10 seconds ⚡', 'أعلن بالصوت': 'Sell by voice',
    'جوال سامسونج': 'Samsung phone', 'كنب مستعمل': 'Used sofa', 'كامري': 'Camry', 'آيفون 15 برو': 'iPhone 15 Pro', 'أبل واتش': 'Apple Watch',
    'أبي جوال سامسونج بحدود 2000': 'Samsung phone around 2000', 'كنب نظيف تحت 2500 في العقيق': 'Clean sofa under 2500 in Al Aqiq',
    'كامري ميزانيتي 90 ألف': 'Camry, my budget is 90k', 'ساعة أبل واتش بـ 2500': 'Apple Watch for 2500', 'ساعة رولكس': 'Rolex watch',
    'آيفون جديد': 'New iPhone', 'آيفون 15 برو قريب مني': 'iPhone 15 Pro near me', 'كنب رمادي في الياسمين': 'Gray sofa in Al Yasmin',
    'كنب تحت 2500 في العقيق': 'Sofa under 2500 in Al Aqiq', 'أبي جوال سامسونج بحدود 4000': 'Samsung phone around 4000', 'كامري 2020': 'Camry 2020',
    'آيفون 15 برو بـ 1000': 'iPhone 15 Pro for 1000', 'مرحبا': 'Hello',
    // الرادار
    'الرادار': 'Radar', 'رادارات': 'Radars', 'تفعيل التنبيه': 'Turn on radar', 'تنبيه جديد': 'New demand radar', 'تنبيهات «نبّهني إذا نزل»': 'Demand radar alerts',
    'احفظ طلبك، وأول ما يُنشر إعلان يطابقه نبلغك فوراً — ونبلغ البائع إن فيه مشتري جاهز.': 'Save your request — the moment a matching listing is posted we’ll notify you, and tell the seller there’s a ready buyer.',
    'مثلاً: آيفون 14 برو': 'e.g. iPhone 14 Pro', 'وش تدور عليه': 'What are you looking for', 'السلعة': 'Item', 'تم حذف التنبيه': 'Radar deleted',
    'عبّ السلعة وأقصى سعر': 'Fill in the item and max price', 'راسل المشتري الآن': 'Message the buyer now', 'عرض إعلاني': 'View my listing',
    'يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!': 'A ready buyer is looking for your exact item at this price!',
    '🎯 يوجد مشتري جاهز يبحث عن نفس سلعتك بهذا السعر!': '🎯 A ready buyer is looking for your exact item at this price!',
    '🔔 تم حفظ البحث — بنبلغك أول ما ينزل إعلان مطابق': '🔔 Search saved — we’ll notify you when a match is posted',
    'طلب رادار': '1 radar request',
    // إضافة إعلان
    'تحدث عن ما تريد بيعه، وسيقوم المساعد الذكي بإعداد الإعلان لك': 'Describe what you’re selling and the smart assistant will prepare the listing for you',
    'أو اكتب جملة: كنب 7 مقاعد بـ 2000 في العقيق': 'Or type a sentence: 7-seat sofa for 2000 in Al Aqiq', 'استخراج': 'Extract',
    'مسودة الإعلان': 'Listing draft', 'اضغط للتعبئة': 'Tap to fill', 'عنوان الإعلان': 'Listing title', 'الوصف': 'Description', 'الفئة': 'Category',
    'السعر (ر.س)': 'Price (SAR)', 'طريقة التسعير': 'Pricing', 'حالة السلعة': 'Condition', 'إضافة صور': 'Add photos', 'نشر الإعلان': 'Publish listing',
    'أقل سوم مقبول': 'Lowest acceptable offer', 'عنوان احترافي واضح': 'A clear, professional title', 'تفاصيل تهم المشتري…': 'Details buyers care about…',
    'عدّل القيمة ثم احفظ': 'Edit the value, then save', 'حدّد الفئة لنقترح نطاق السعر العادل': 'Pick a category to get a fair price range',
    'السعر المقترح': 'Suggested price', 'السعر المطلوب': 'Asking price', 'إظهار رقمي في هذا الإعلان': 'Show my number on this listing',
    'المشتري يقدر يتصل ويراسلك واتساب': 'Buyers can call you and message on WhatsApp', 'البائع يفضّل التواصل بالمحادثة داخل التطبيق': 'The seller prefers in-app chat',
    '🔐 لا يظهر للمشترين — أي سوم أقل منه يُرفض تلقائياً بلطف.': '🔐 Hidden from buyers — any lower offer is politely declined automatically.',
    'اكتب أو قل جملة قصيرة عن سلعتك': 'Type or say a short sentence about your item', 'أقل سوم لازم يكون أقل من السعر': 'The lowest offer must be below the price',
    'تم نشر إعلانك بنجاح 🚀': 'Your listing is live 🚀', '✨ تم تعبئة المسودة تلقائياً': '✨ Draft filled automatically',
    'تعذّر الحفظ: مساحة التخزين ممتلئة (قلّل الصور)': 'Couldn’t save: storage is full (use fewer photos)', 'أبيع': 'Sell', 'أشتري': 'Buy',
    'شبه جديد': 'Like new', 'ممتاز': 'Excellent', 'جيد': 'Good', '📢 نشر إعلان': '📢 Post ad',
    'أبي أبيع ايفون 14 برو 256 نظيف بـ 2900 في النرجس على السوم': 'Selling iPhone 14 Pro 256GB, clean, for 2900 in An Narjis, negotiable',
    'كامري موديل 2020 ممشى 88 الف بدون حوادث بـ 62 الف في الياسمين': 'Camry 2020, 88k km mileage, no accidents, for 62k in Al Yasmin',
    'كنب 7 مقاعد شبه جديد بـ 2000 في العقيق سعر نهائي': 'Sofa 7 seats like new for 2000 in Al Aqiq, final price',
    // تفاصيل الإعلان
    'المعلومات': 'Details', 'التعليقات': 'Comments', 'إعلانات مشابهة قريبة': 'Similar listings nearby', 'بائع موثق': 'Verified seller',
    'اكتب تعليق أو سؤال…': 'Write a comment or question…', 'تم نشر تعليقك 💬': 'Comment posted 💬', 'إدارة إعلانك': 'Manage your listing',
    'تأكيد التوفر اليوم ✓': 'Confirm available today ✓', 'تم البيع': 'Sold', 'تم البيع — أرشفة': 'Sold — archive', 'إعادة النشر': 'Relist',
    '✓ تم تأكيد التوفر اليوم': '✓ Confirmed available today', '🎉 مبروك البيع! تمت أرشفة الإعلان': '🎉 Congrats on the sale! Listing archived',
    '↺ تمت إعادة نشر الإعلان': '↺ Listing relisted', 'إظهار رقمي': 'Show my number', '📞 رقمك ظاهر في هذا الإعلان': '📞 Your number is shown on this listing',
    '🔒 رقمك مخفي — التواصل بالمحادثة فقط': '🔒 Your number is hidden — chat only', '🤝 قدّم سومك': '🤝 Make an offer', 'قدّم سومك': 'Make an offer',
    'إرسال السوم للبائع': 'Send offer to seller', 'سومك': 'Your offer', '✅ سومك ضمن المقبول — أرسلناه للبائع': '✅ Your offer is acceptable — sent to the seller',
    'سومك أقل من الحد المقبول عند البائع — جرّب سوم أعلى 🙏': 'Your offer is below the seller’s minimum — try higher 🙏',
    'مشاركة الإعلان': 'Share listing', 'رابط الإعلان': 'Listing link', 'نسخ الرابط': 'Copy link', '🔗 تم نسخ رابط الإعلان': '🔗 Listing link copied',
    'أُضيف للمفضلة 🤍': 'Added to favorites 🤍', 'أُزيل من المفضلة': 'Removed from favorites', 'المفضلة': 'Favorites', 'ابدأ المحادثة': 'Start chat',
    'ابدأ المحادثة — البائع يرد عادة خلال دقائق': 'Start chatting — the seller usually replies within minutes', 'متصل الآن': 'Online now',
    'اكتب رسالة…': 'Type a message…', 'متاحة': 'Available', 'السعر حلو مقارنة بالسوق 🔥': 'Great price vs. the market 🔥', 'متوفر؟': 'Available?',
    'آخر سعر؟': 'Best price?', 'وين الموقع؟': 'Where’s the location?', 'أبي صور زيادة': 'More photos please', 'اسوم ب1000': 'Offer 1000',
    'ر.س — البائع حدّد أقل سوم يقبله (سري).': 'SAR — the seller set a minimum offer (private).',
    // التعليقات وردود البائع
    'الجهاز نظيف جداً، والتعامل ممتاز. أنصح فيه.': 'Very clean device and great to deal with. Recommended.',
    'تم التواصل، البائع سريع الرد.': 'Got in touch, the seller replies fast.', 'شريت من نفس البائع قبل، ثقة 👌': 'Bought from this seller before, trustworthy 👌',
    'متى أقدر أعاين؟ أنا قريب من الحي.': 'When can I see it? I’m close to the area.', 'هل فيه مجال بسيط بالسعر؟': 'Is there a little room on the price?',
    'السلام عليكم، الجوال متوفر؟': 'Hi, is the phone still available?', 'السلام عليكم، الكنب كم مقاس الكبيرة؟': 'Hi, what size is the big sofa?',
    'هلا، السيارة فيها حوادث؟': 'Hi, has the car had any accidents?', 'لا والله نظيفة، بس صدمة خفيفة بالباب مصلحة، والفحص الدوري جديد': 'No, it’s clean — just a small fixed dent on the door, and the inspection is new',
    'تمام، أبي أشوفها بكرة إن شاء الله': 'Great, I’d like to see it tomorrow', 'تقدر تمر تشوفه بالعقيق بعد العصر': 'You can come see it in Al Aqiq this afternoon',
    'وعليكم السلام، إي متوفر ومؤكد اليوم 👍': 'Hi, yes — confirmed available today 👍', 'وعليكم السلام، الكبيرة 3 متر تقريباً': 'Hi, the big one is about 3 meters',
    'وإذا تبيه أنزل لك 100 ريال 🌹': 'And if you want it, I’ll take 100 off 🌹',
    'تمام، أفكر فيها وأرد عليك 👍': 'OK, let me think and get back to you 👍', 'ممتاز، متى أقدر أشوفها؟': 'Great, when can I see it?',
    'تمام، أرسل لي الموقع لو سمحت': 'OK, please send me the location', 'أبشر، إن شاء الله نتفق 🤝': 'Sure, hope we can agree 🤝',
    'السعر نهائي يا غالي، والسلعة تستاهل 🙏': 'The price is final, my friend — it’s worth it 🙏', 'السوم قليل شوي 😅 قرّب للسعر ونتفق إن شاء الله': 'That offer is a bit low 😅 come closer and we’ll agree',
    'السعر نهائي يا غالي والسلعة تستاهل 🙏': 'The price is final, my friend — it’s worth it 🙏',
    'إي متوفر ومؤكد اليوم ✓': 'Yes, confirmed available today ✓', 'إي متوفر للحين 👍': 'Yes, still available 👍', 'أبشر، أرسل لك صور زيادة الحين 📸': 'Sure, sending more photos now 📸',
    'وعليكم السلام ورحمة الله، حياك الله 🌹': 'Hi and welcome 🌹', 'تمام، حياك الله 🌹': 'Sure, you’re welcome 🌹', 'أبشر بسعدك': 'Of course',
    'وصلت، أكلمك بعد شوي': 'Got it, I’ll call you shortly', 'إن شاء الله، تامر أمر': 'Sure thing, at your service',
    // الرسائل
    'محادثاتك مع البائعين والمشترين': 'Your chats with sellers and buyers', 'ابحث بالاسم أو الإعلان أو نص الرسالة': 'Search by name, listing or message',
    'غير مقروءة': 'Unread', 'عروض': 'Offers', 'ما لقينا محادثات مطابقة.': 'No matching conversations.',
    // الحساب
    'إعلاناتي': 'My listings', 'إعلانات نشطة': 'Active listings', 'تعديل الملف الشخصي': 'Edit profile', 'الاسم': 'Name', 'الحي الافتراضي': 'Default district',
    'اسمك يظهر للمشترين في إعلاناتك ومحادثاتك': 'Your name is shown to buyers on your listings and chats', 'اكتب اسمك': 'Enter your name',
    '✅ تم حفظ ملفك الشخصي': '✅ Profile saved', 'تسجيل الدخول وربط الحساب': 'Sign-in & linked accounts', 'رقم الجوال': 'Mobile number',
    'البريد الإلكتروني': 'Email', 'أضف جوالك لتسجيل الدخول برمز SMS': 'Add your mobile to sign in with an SMS code',
    'أضف إيميلك لتسجيل الدخول واستعادة الحساب': 'Add your email to sign in and recover your account', '+ إضافة': '+ Add', '+ جديد': '+ New',
    '📱 ربط رقم الجوال': '📱 Link mobile number', '✉️ ربط البريد الإلكتروني': '✉️ Link email', 'نستخدمه للتواصل مع المشترين واسترجاع حسابك': 'Used to contact buyers and recover your account',
    'نرسل لك عليه الإشعارات المهمة وإيصالات البيع': 'We send important notifications and sale receipts here', 'إرسال رمز التحقق': 'Send verification code',
    'اكتب الرمز كامل': 'Enter the full code', 'اكتب بريد إلكتروني صحيح': 'Enter a valid email', 'رقم الجوال لازم يبدأ بـ 5 ويتكون من 9 أرقام': 'The mobile number must start with 5 and be 9 digits',
    '✅ تم ربط رقم الجوال بحسابك': '✅ Mobile number linked to your account', '✅ تم ربط البريد الإلكتروني بحسابك': '✅ Email linked to your account',
    'تم فك ربط الجوال': 'Mobile unlinked', 'تم فك ربط الإيميل': 'Email unlinked', 'تحقق': 'Verify', 'تأكيد الرمز': 'Verify code', 'فك الربط': 'Unlink',
    'تغيير': 'Change', 'إعادة إرسال الرمز': 'Resend code', 'رمز التحقق': 'Verification code',
    'المظهر واللغة': 'Appearance & language', 'مظهر التطبيق': 'App theme', 'ليلي، نهاري، أو حسب إعدادات جهازك': 'Dark, light, or match your device',
    '🌙 ليلي': '🌙 Dark', '☀️ نهاري': '☀️ Light', '⚙️ تلقائي': '⚙️ Auto', 'اللغة': 'Language', 'لغة التطبيق': 'App language', 'اختر لغة الواجهة': 'Choose the interface language',
    'العربية': 'العربية', 'اردو': 'اردو', 'قريباً': 'Soon', 'قريباً — الترجمة قيد الإعداد': 'Soon — translation in progress',
    'تنبيهات الطلبات والأسعار والرسائل': 'Radar, price and message alerts', 'لما يوصل إعلان يطابق طلبك أو مشتري لسلعتك': 'When a listing matches your request or a buyer wants your item',
    'الرسائل الجديدة': 'New messages', 'رسائل البائعين والمشترين والسوم': 'Messages and offers from sellers and buyers', 'أسعار اللقطة القريبة': 'Nearby steal prices',
    'إظهار رقمك أو إخفاؤه تتحكم فيه من كل إعلان على حدة (عند النشر أو من صفحة الإعلان).': 'You control showing or hiding your number per listing (when posting or on the listing page).',
    'إظهار رقم جوالي': 'Show my mobile number', 'إعادة ضبط البيانات التجريبية': 'Reset demo data', 'إعادة ضبط كل البيانات التجريبية؟': 'Reset all demo data?',
    'تمت إعادة الضبط': 'Reset done', 'نبّهني إذا نزل ': 'Turn on demand radar',
    'جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً': 'Your device doesn’t support location — pick a district manually',
    'ما قدرنا نحدد موقعك — اسمح بالوصول للموقع أو اختر يدوياً': 'We couldn’t get your location — allow access or pick manually',
    'يبدو إنك خارج الرياض — اختر الحي يدوياً 🙏': 'Looks like you’re outside Riyadh — pick a district manually 🙏',
    'جاري التحويل للعربية…': 'جاري التحويل للعربية…',
    // بيانات تجريبية: عناوين
    'آيفون 13 — 128 جيجا، بطارية 89%': 'iPhone 13 — 128GB, battery 89%', 'آيفون 14 برو 256 جيجا — بنفسجي': 'iPhone 14 Pro 256GB — Purple',
    'آيفون 15 برو ماكس 256 جيجا — تيتانيوم طبيعي': 'iPhone 15 Pro Max 256GB — Natural Titanium', 'أوميغا سيماستر 300M — قرص أزرق': 'Omega Seamaster 300M — Blue dial',
    'تويوتا كامري 2021 GLE فل كامل': 'Toyota Camry 2021 GLE, fully loaded', 'تويوتا لاندكروزر GXR 2018': 'Toyota Land Cruiser GXR 2018',
    'جلسة عربية أرضية — 5 قطع': 'Arabic floor seating — 5 pieces', 'جوجل بكسل 8 برو — جديد مغلف': 'Google Pixel 8 Pro — new, sealed',
    'رولكس صبمارينر 2020 أصلية مع الأوراق': 'Rolex Submariner 2020, genuine with papers', 'ساعة أبل واتش ألترا 2 — 49 ملم': 'Apple Watch Ultra 2 — 49mm',
    'سامسونج جالكسي S24 ألترا 512 جيجا': 'Samsung Galaxy S24 Ultra 512GB', 'سيكو بريساج كوكتيل تايم': 'Seiko Presage Cocktail Time',
    'طاولة طعام رخام مع 6 كراسي': 'Marble dining table with 6 chairs', 'غرفة نوم كاملة خشب زان': 'Complete beech-wood bedroom set',
    'كاسيو جي شوك فل ميتال — فضي': 'Casio G-Shock Full Metal — Silver', 'كنب مودرن 7 مقاعد — رمادي فاتح': 'Modern 7-seat sofa — light gray',
    'كيا K5 موديل 2022 ستاندر': 'Kia K5 2022 Standard', 'لكزس ES 350 موديل 2019 — لؤلؤي': 'Lexus ES 350 2019 — Pearl',
    'مكتب خشبي مع كرسي طبي': 'Wooden desk with ergonomic chair', 'هيونداي إلنترا 2020 — ممشى 95 ألف': 'Hyundai Elantra 2020 — 95k km',
    'سيارات مستعملة': 'Used cars', 'أثاث منزلي': 'Home furniture',
    // بيانات تجريبية: أوصاف
    'البطارية 100%، معها سير رياضي إضافي. السبب: جاتني هدية ثانية.': 'Battery 100%, comes with an extra sport band. Reason: I got another one as a gift.',
    'الجهاز نظيف جداً ما فيه ولا خدش، البطارية 94%، معه الكرتون والشاحن الأصلي. استخدام شخصي بحرص، والضمان ساري لين شهر 3.': 'Very clean, not a single scratch, battery 94%, with the box and original charger. Carefully used, warranty valid until March.',
    'السيارة نظيفة ومكينة وقير ممتازة، فيها صدمة بسيطة بالباب الخلفي مصلحة. التأمين ساري.': 'Clean car, engine and gearbox excellent; a small repaired dent on the rear door. Insurance valid.',
    'الفئة الأعلى، مالك أول، صيانة وكالة. داخلية بيج وفل كامل مع ماركلفنسون.': 'Top trim, first owner, dealer-serviced. Beige interior, fully loaded with Mark Levinson.',
    'جديد بالكرتون لم يفتح، نسخة دولية تدعم الشريحتين. الفاتورة موجودة.': 'New in box, unopened, international dual-SIM version. Receipt included.',
    'جديدة بالكرتون، تشحن بالطاقة الشمسية وتدعم البلوتوث.': 'New in box, solar charging with Bluetooth.',
    'جلسة أرضية مع مساند وطاولة وسط، ألوان بيج وذهبي.': 'Floor seating with cushions and a center table, beige and gold.',
    'رخام إيطالي أبيض، الكراسي مخمل كحلي. الطاولة 180 سم.': 'White Italian marble, navy velvet chairs. Table is 180 cm.',
    'سرير كنق مع مرتبة، دولاب 6 أبواب، تسريحة وكومودينتين. الفك والتركيب علينا.': 'King bed with mattress, 6-door wardrobe, dresser and two nightstands. We handle disassembly and installation.',
    'شراء من الوكيل بالرياض 2022 مع الفاتورة. حالة ممتازة.': 'Bought from the Riyadh dealer in 2022 with receipt. Excellent condition.',
    'فيه خدش بسيط بالإطار من تحت، والشاشة سليمة. مناسب للطلاب أو جوال ثاني.': 'A small scratch on the bottom of the frame, screen is perfect. Great for students or as a second phone.',
    'قرص أزرق مميز، أوتوماتيك، مع العلبة. السعر نهائي.': 'Distinctive blue dial, automatic, with the box. Price is final.',
    'كاملة الملحقات: العلبة والضمان والكرت. ملبوسة بالمناسبات فقط، والفحص في الوكيل مرحب فيه.': 'Full set: box, warranty and card. Worn only on occasions; inspection at the dealer is welcome.',
    'لون أسود تيتانيوم، مع القلم والكفر الأصلي. ما انفتح ولا تصلّح، الشاشة عليها حماية من أول يوم.': 'Titanium black, with the S Pen and original case. Never opened or repaired; screen protector since day one.',
    'ماشي 140 ألف، سرفس كامل قبل شهر، كفرات جديدة. السيارة ما تشكي من شي.': '140k km, full service a month ago, new tires. Nothing wrong with the car.',
    'مستخدم سنة وحدة فقط بمجلس الضيوف، القماش ما عليه بقع. التحميل على المشتري.': 'Used for just one year in the guest room, fabric has no stains. Buyer handles pickup.',
    'مستعجل على البيع بسبب السفر، الجهاز نظيف والبطارية 88%. السعر لقطة للي يبي يلحق.': 'Need to sell fast due to travel; clean device, battery 88%. A steal for whoever’s quick.',
    'مكتب 140 سم مع أدراج، والكرسي من نوع إرجونومك ظهره شبك. مناسب للدراسة والعمل عن بعد.': '140 cm desk with drawers, ergonomic mesh-back chair. Great for study and remote work.',
    'ممشى 41 ألف، ضمان وكالة باقي، لون أبيض. السعر نهائي.': '41k km, dealer warranty remaining, white. Price is final.',
    'ممشى 68 ألف، صيانة وكالة بالكامل، بدون حوادث. فتحة سقف وشاشة وكاميرا خلفية. الفحص الدوري جديد.': '68k km, fully dealer-serviced, no accidents. Sunroof, screen and rear camera. New inspection.',
  });

  /* ── أنماط للنصوص المتغيرة ── */
  const n = s => s; // الأرقام تبقى كما هي
  const pl = (k, one, many) => (+String(k).replace(/,/g, '') === 1 ? `1 ${one}` : `${k} ${many}`);
  R(/^([\d.,]+) كم$/, m => `${m[1]} km`);
  R(/^([\d.,]+) ر\.س$/, m => `${m[1]} SAR`);
  R(/^الآن$/, () => 'Just now');
  R(/^منذ (\d+) د$/, m => `${m[1]}m ago`);
  R(/^منذ ساعة$/, () => '1h ago'); R(/^منذ ساعتين$/, () => '2h ago');
  R(/^منذ (\d+) (?:ساعات|ساعة)$/, m => `${m[1]}h ago`);
  R(/^منذ يوم$/, () => '1d ago'); R(/^منذ يومين$/, () => '2d ago');
  R(/^منذ (\d+) أيام$/, m => `${m[1]}d ago`);
  R(/^(\d+) مشاهدة$/, m => pl(m[1], 'view', 'views'));
  R(/^(\d+) إعلان$/, m => pl(m[1], 'listing', 'listings'));
  R(/^(\d+) (?:نتائج|نتيجة)$/, m => pl(m[1], 'result', 'results'));
  R(/^(\d+) إعلان خلال (\d+) كم$/, m => `${pl(m[1], 'listing', 'listings')} within ${m[2]} km`);
  R(/^(\d+) إعلان خلال (\d+) كم من حي (.+)$/, m => `${pl(m[1], 'listing', 'listings')} within ${m[2]} km of ${noun(m[3])}`);
  R(/^(\d+) إعلان مطابق الحين ←$/, m => `${pl(m[1], 'matching listing', 'matching listings')} now →`);
  R(/^حي (.+?)(?:، (.+))?$/, m => (HOODS_EN[m[1]] ? HOODS_EN[m[1]] + (m[2] ? ', ' + noun(m[2]) : '') : null));
  R(/^المسافة من حي (.+)$/, m => `Distance from ${noun(m[1])}`);
  R(/^الأقرب لحي (.+)$/, m => `Nearest to ${noun(m[1])}`);
  R(/^عرض كل التعليقات \((\d+)\)$/, m => `View all comments (${m[1]})`);
  R(/^عرض (\d+) (?:نتائج|نتيجة)$/, m => `Show ${m[1]} results`);
  R(/^أقل ([\d,]+)$/, m => `Low ${m[1]}`);
  R(/^أعلى ([\d,]+)$/, m => `High ${m[1]}`);
  R(/^حتى ([\d,]+) ر\.س$/, m => `Up to ${m[1]} SAR`);
  R(/^تنبيه فوري$/, () => 'Instant alert');
  R(/^أظهر (.+) فقط$/, m => `Show ${tr(m[1]).toLowerCase()} only`);
  R(/^أسعار اللقطة فقط( 🔥)?$/, m => `Steal prices only${m[1] || ''}`);
  R(/^⭐ ([\d.]+)$/, m => `⭐ ${m[1]}`);
  R(/^يرد عادة خلال ساعة$/, () => 'usually replies within an hour');
  R(/^عضو منذ (\d+)$/, m => `Member since ${m[1]}`);
  R(/^في (.+)$/, m => (EN_NOUNS.has(m[1]) ? `in ${EN_NOUNS.get(m[1])}` : null));
  R(/^أنت: (.+)$/, m => `You: ${tr(m[1])}`);
  R(/^متوسط سعر (.+) المطابقة لطلبك حوالي$/, m => `Average price for matching “${W(m[1])}” is about`);
  const COUNT = { 'خيار واحد': 'one option', 'خيارين': 'two options' };
  const cw = s => COUNT[s] ?? s.replace(/^(\d+) (?:خيارات|خيار)$/, '$1 options');
  R(/^(حصلت لك|ما لقيت نفس الطلب بالضبط، بس حصلت لك) (.+?) من (.+?)(?: بحدود ([\d,]+) ر\.س)?(?: قريبة من (.+?)| في (.+?))? 👇$/,
    m => `${m[1] === 'حصلت لك' ? 'Found you' : 'Couldn’t find an exact match, but found you'} ${cw(m[2])} for “${W(m[3])}”${m[4] ? ` around ${m[4]} SAR` : ''}${m[5] ? ` near ${noun(m[5])}` : m[6] ? ` in ${noun(m[6])}` : ''} 👇`);
  R(/^ما فيه شي حالياً بميزانيتك ([\d,]+) ر\.س 😕 أرخص خيار موجود بـ ([\d,]+) ر\.س\. اضغط «نبّهني إذا نزل» وأبلغك أول ما ينزل إعلان بسعرك 🎯$/,
    m => `Nothing within your ${m[1]} SAR budget right now 😕 The cheapest option is ${m[2]} SAR. Turn on demand radar and I’ll tell you as soon as one is posted at your price 🎯`);
  R(/^للأسف ما لقيت إعلانات عن «(.+)» حالياً 😕 اضغط 🎯 «نبّهني إذا نزل»، وأول ما ينزل إعلان أبلغك\.$/,
    m => `Sorry, no listings for “${W(m[1])}” right now 😕 Tap the radar button 🎯 to save your request and I’ll tell you when one is posted.`);
  R(/^تم ✅ التنبيه شغّال على «(.+)» بحد أقصى ([\d,]+) ر\.س(?: في (.+?))?\. تلقاه في «حسابي ← تنبيهاتي»\.$/,
    m => `Done ✅ Radar is on for “${W(m[1])}” up to ${m[2]} SAR${m[3] ? ` in ${noun(m[3])}` : ''}. Find it under “Profile → Radar”.`);
  R(/^ما لقينا محادثات مطابقة لـ «(.+)»\.$/, m => `No conversations match “${m[1]}”.`);
  R(/^تنبيهك «(.+)» لقى إعلان في (.+) بـ ([\d,]+) ر\.س$/, m => `Your radar “${W(m[1])}” found a listing in ${noun(m[2])} for ${m[3]} SAR`);
  R(/^سعر لقطة قريب منك: (.+) بـ ([\d,]+) ر\.س في (.+)$/, m => `Steal price near you: ${tr(m[1])} for ${m[2]} SAR in ${noun(m[3])}`);
  R(/^أكّد توفر «(.+)» اليوم ليظهر بشارة «متوفر ومؤكد اليوم»$/, m => `Confirm “${tr(m[1])}” is available today to get the “Confirmed today” badge`);
  R(/^يوجد (مشترٍ جاهز|(\d+) مشترين جاهزين) لإعلانك «(.+)»$/, m => `${m[2] ? m[2] + ' ready buyers' : 'A ready buyer'} for your listing “${tr(m[3])}”`);
  R(/^إعلانك «(.+)» طابق (?:(\d+) طلبات تنبيه|طلب رادار)$/, m => `Your listing “${tr(m[1])}” matched ${m[2] ? m[2] + ' radar requests' : 'a radar request'}`);
  R(/^🛒 (.+?) يبحث عن «(.+)» بحد أقصى$/, m => `🛒 ${noun(m[1])} is looking for “${W(m[2])}” up to`);
  R(/^🎯 تم تفعيل التنبيه(?: — (\d+) إعلان يطابق طلبك الحين)?$/, m => `🎯 Radar on${m[1] ? ` — ${pl(m[1], 'listing matches', 'listings match')} now` : ''}`);
  R(/^📍 موقعك الحين: حي (.+)، (.+)$/, m => `📍 Your location: ${noun(m[1])}, ${noun(m[2])}`);
  R(/^📍 موقعك: حي (.+)$/, m => `📍 Location: ${noun(m[1])}`);
  R(/^✨ تم الاستخراج — كمّل: (.+)$/, m => `✨ Extracted — still need: ${m[1].split(' و ').map(x => ({ 'الفئة': 'category', 'السعر': 'price' })[x] || x).join(' and ')}`);
  R(/^(.+) قريباً — بنبلغك أول ما تتوفر$/, m => `${m[1]} coming soon — we’ll let you know`);
  R(/^أبشر، موافق على ([\d,]+) 🤝 متى تبي تمر؟$/, m => `Deal, I accept ${m[1]} 🤝 When can you come?`);
  R(/^آخر شي ([\d,]+) ولا تكسر خاطري 😄$/, m => `${m[1]} is my last price 😄`);
  R(/^في حي (.*)، (.+)، أرسل لك اللوكيشن على الواتساب 📍$/, m => `In ${noun(m[1])}, ${noun(m[2])} — I’ll send the location on WhatsApp 📍`);
  R(/^(.+?)، (جديد|مستعمل|مستعمل - ممتاز|مستعمل - جيد)\. متوفر في حي (.+)، (.+)\.$/, m => `${tr(m[1])}, ${noun(m[2]).toLowerCase()}. Available in ${noun(m[3])}, ${noun(m[4])}.`);
  R(/^سومك (\d[\d,]*)$/, m => `Offer ${m[1]}`);
  R(/^💬 (.+)$/, m => { const x = lookupDeep(m[1]); return x == null ? null : `💬 ${x}`; });
  R(/^منذ (\d+)$/, m => `since ${m[1]}`);

  /* ── فهم الإنجليزي في البحث والنشر ── */
  const Q = (re, ar) => EN_QUERY.push([re, ` ${ar} `]);
  Object.entries(HOODS_EN).forEach(([ar, en]) => {
    const core = en.toLowerCase().replace(/^(al|an|as|ar|ad)\s+/, '');
    Q(new RegExp(`\\b(?:(?:al|an|as|ar|ad)[\\s-]?)?${core.replace(/\s+/g, '[\\s-]?')}\\b(?:\\s+district)?`, 'g'), ar);
  });
  [
    [/\b(i\s+)?(want|wanna|would like|looking|need)\s+(to\s+)?(sell|buy|for)\b/g, ''], [/\bselling\b|\bfor sale\b/g, 'ابيع'],
    [/\biphones?\b/g, 'ايفون'], [/\bpro max\b/g, 'برو ماكس'], [/\bpro\b/g, 'برو'], [/\bmax\b(?!\s*\d)/g, 'ماكس'], [/\bultra\b/g, 'الترا'],
    [/\bsamsung\b/g, 'سامسونج'], [/\bgalaxy\b/g, 'جالكسي'], [/\bpixel\b/g, 'بكسل'], [/\b(phones?|mobiles?|smartphones?)\b/g, 'جوال'],
    [/\bland ?cruiser\b/g, 'لاندكروزر'], [/\bcamry\b/g, 'كامري'], [/\bcorolla\b/g, 'كورولا'], [/\belantra\b/g, 'النترا'], [/\blexus\b/g, 'لكزس'],
    [/\btoyota\b/g, 'تويوتا'], [/\bhyundai\b/g, 'هيونداي'], [/\bkia\b/g, 'كيا'], [/\bcars?\b|\bvehicles?\b/g, 'سياره'],
    [/\bapple watch\b/g, 'ابل واتش'], [/\brolex\b/g, 'رولكس'], [/\bomega\b/g, 'اوميغا'], [/\bcasio\b/g, 'كاسيو'], [/\bseiko\b/g, 'سيكو'], [/\bwatch(es)?\b/g, 'ساعه'],
    [/\b(sofas?|couch(es)?)\b/g, 'كنب'], [/\b(dining )?tables?\b/g, 'طاوله'], [/\bbed(room)?s?\b/g, 'سرير'], [/\bdesks?\b/g, 'مكتب'], [/\bchairs?\b/g, 'كرسي'],
    [/\bwardrobes?\b/g, 'دولاب'], [/\bseating\b/g, 'جلسه'], [/\bfurniture\b/g, 'اثاث'], [/\bseats?\b/g, 'مقاعد'],
    [/\b(gr[ae]y)\b/g, 'رمادي'], [/\bblack\b/g, 'اسود'], [/\bwhite\b/g, 'ابيض'],
    [/\b(under|below|less than|max(imum)?|up to|at most|no more than|cheaper than)\b/g, 'تحت'], [/\b(my )?budget( is)?\b/g, 'ميزانيتي'],
    [/\b(around|about|approx(imately)?|roughly)\b/g, 'بحدود'], [/\bfor\b(?=\s*\d)/g, 'ب'], [/\b(sar|riyals?|sr)\b/g, 'ريال'],
    [/\b(\d+)\s*k\s*(km|kilometers?|mileage|miles)\b/g, 'ممشي $1 الف'], [/\bmileage\b/g, 'ممشي'], [/\b(km|kilometers?)\b/g, 'كم'],
    [/\b(near ?me|nearby|close to me|close by|near)\b/g, 'قريب مني'], [/\blike new\b|\bas new\b/g, 'شبه جديد'], [/\bbrand new|sealed|new\b/g, 'جديد'],
    [/\bused\b/g, 'مستعمل'], [/\b(clean|excellent|mint)\b/g, 'نظيف'], [/\bnegotiable|obo|open to offers\b/g, 'على السوم'],
    [/\b(final price|price is final|fixed price|firm)\b/g, 'سعر نهائي'], [/\bin\b/g, 'في'], [/\bno accidents\b/g, 'بدون حوادث'],
    [/\b(\d+)\s*gb\b/g, '$1 جيجا'], [/\b(hi|hello|hey)\b/g, 'مرحبا'],
  ].forEach(([re, ar]) => Q(re, ar));

  /* عنوان إعلان إنجليزي من جملة المستخدم */
  const CAP = { iphone: 'iPhone', gb: 'GB', km: 'km', ps5: 'PS5', gle: 'GLE', gxr: 'GXR' };
  window.enTitle = text => {
    let s = ' ' + String(text).replace(/[.,!]+(?=\s|$)/g, ' ') + ' ';
    const kill = [
      /\b(i\s+)?(want|wanna|would like|need)\s+to\s+sell\b/gi, /\bselling\b|\bfor sale\b|\bi\s+have\b/gi,
      /\bfor\s+[\d,.]+\s*k?\b/gi, /\b[\d,.]+\s*k?\s*(sar|riyals?|sr)\b/gi, /\b(negotiable|obo|open to offers|final price|price is final|fixed price|firm)\b/gi,
      /\b(in|at)\s+(?:(?:al|an|as|ar|ad)[\s-]?)?\w+(\s+district)?\s*$/gi, /\b(in|at)\s+riyadh\b/gi, /\bclean\b|\blike new\b|\bas new\b/gi,
    ];
    kill.forEach(re => { s = s.replace(re, ' '); });
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) return null;
    return s.split(' ').map(w => CAP[w.toLowerCase()] ?? (/^\d/.test(w) ? w.replace(/gb$/i, 'GB') : w[0].toUpperCase() + w.slice(1))).join(' ');
  };
})();
(() => {
  EN_DICT.set('أرخص', 'Cheapest'); EN_DICT.set('أغلى', 'Highest');
  EN_DICT.set('تم الإنشاء بالمساعد', 'Created with the assistant');
  EN_DICT.set('✓ سعرك ضمن النطاق العادل — بشارة «سعر عادل»', '✓ Your price is in the fair range — “Fair price” badge');
  EN_DICT.set('✨ تم الاقتراح بواسطة المساعد — عدّل براحتك', '✨ Suggested by the assistant — edit freely');
  EN_DICT.set('📊 نطاق السعر العادل المقترح', '📊 Suggested fair price range');
  EN_DICT.set('طاولة طعام رخام', 'Marble dining table');
  EN_DICT.set('كنب مودرن 7 مقاعد', 'Modern 7-seat sofa');
  EN_RULES.push([/^أقل سوم ([\d,]+) ر\.س$/, m => `Min offer ${m[1]} SAR`]);
  EN_RULES.push([/^متوسط السوق ([\d,]+)$/, m => `Market avg ${m[1]}`]);
})();
(() => {
  EN_DICT.set('🔥 سعرك لقطة! بيظهر بشارة «سعر لقطة» ويتباع بسرعة', '🔥 Steal price! It gets the “Steal price” badge and sells fast');
  EN_RULES.push([/^⚠️ أعلى من السوق بـ (\d+)% — ننصح بـ ([\d,]+) أو أقل$/, m => `⚠️ ${m[1]}% above market — we suggest ${m[2]} or less`]);
})();
/* ── v2.4: مزايا حراج ومستعمل ── */
(() => {
  const D = o => Object.entries(o).forEach(([k, v]) => EN_DICT.set(k, v));
  const R = (re, fn) => EN_RULES.push([re, fn]);
  ['عمر:Omar', 'منيرة:Munira', 'راكان:Rakan', 'أبو فيصل:Abu Faisal', 'نواف:Nawaf', 'شهد:Shahad'].forEach(p => { const [a, e] = p.split(':'); EN_NOUNS.set(a, e); });
  EN_DICT.set('ش', 'S');
  D({
    'طلبات المشترين': 'Buyer requests', '+ أضف طلبك': '+ Add request', 'عندي واحد': 'I have one', 'مطلوب': 'Wanted',
    'آيفون 14 برو': 'iPhone 14 Pro', 'كنب': 'Sofa', 'تويوتا كامري': 'Toyota Camry', 'ساعة أبل واتش': 'Apple Watch', 'سامسونج جالكسي': 'Samsung Galaxy',
    'التصنيف': 'Category path', 'متابعة': 'Follow', 'تتابعه': 'Following', 'متابعين': 'Followers', 'أتابعهم': 'Following', 'بلاغ': 'Report',
    'السعة': 'Storage', 'البطارية': 'Battery', 'سعر الشراء': 'Original price', 'سنة الصنع': 'Year', 'سنة الشراء': 'Purchased', 'الممشى': 'Mileage',
    'الحوادث': 'Accidents', 'بدون حوادث': 'No accidents', 'صدمة بسيطة مصلحة': 'Minor dent, repaired',
    'نصائح للأمان': 'Safety tips', 'عاين السلعة وقابل البائع في مكان عام': 'Inspect the item and meet the seller in a public place',
    'لا تحوّل عربون أو أي مبلغ قبل المعاينة': 'Don’t send a deposit or any money before inspecting',
    'لا تشارك رمز التحقق أو بياناتك البنكية مع أحد': 'Never share verification codes or bank details',
    'الإبلاغ عن الإعلان': 'Report this listing', 'تم الإبلاغ عن الإعلان': 'Listing reported', 'الإبلاغ عن البائع': 'Report this seller',
    'تحديث الإعلان — يرجع لأول القائمة': 'Bump listing — back to the top', 'التحديث القادم بعد ساعة': 'Next bump in 1 hour',
    '⬆️ تم تحديث إعلانك — صار في أول القائمة': '⬆️ Listing bumped — it’s at the top now',
    'إعلانات البائع': 'Seller’s listings', 'التقييمات': 'Reviews', '⭐ قيّم البائع': '⭐ Rate seller', 'ما عنده إعلانات حالياً': 'No listings right now',
    'بائع محترم والسلعة مثل الوصف بالضبط 👌': 'Respectful seller, item exactly as described 👌', 'تعامل راقي وسريع بالرد، أنصح فيه': 'Classy and quick to reply — recommended',
    'السلعة ممتازة، بس تأخر شوي بالموعد': 'Great item, just a bit late to the meetup', 'صادق وأمين، الله يوفقه': 'Honest and trustworthy',
    'المعاينة كانت سهلة والسعر مناسب': 'Easy inspection and a fair price', 'كل شي تمام، والتغليف ممتاز': 'All good, great packaging',
    'تقييمك يساعد المشترين يتعاملون بثقة': 'Your rating helps buyers deal with confidence', 'كيف كان التعامل؟ (اختياري)': 'How was the deal? (optional)',
    'إرسال التقييم': 'Submit rating', 'اختر عدد النجوم': 'Pick a star rating', '⭐ شكراً، تم نشر تقييمك': '⭐ Thanks, your review is live',
    'سيء': 'Poor', 'مقبول': 'Okay', 'ممتاز جداً 👌': 'Excellent 👌',
    'بلاغك سري، والبائع ما يعرف مين بلّغ': 'Reports are confidential — the seller won’t know who reported',
    'احتيال أو نصب': 'Fraud or scam', 'طلب تحويل مقدم، رابط مشبوه، أو بيانات مزيفة': 'Asks for prepayment, suspicious link, or fake details',
    'سلعة ممنوعة': 'Prohibited item', 'سلعة مخالفة للأنظمة أو سياسة السوق': 'Violates regulations or marketplace policy',
    'معلومات غير صحيحة': 'Incorrect information', 'السعر أو الصور أو الوصف ما يطابق السلعة': 'Price, photos or description don’t match',
    'إعلان مكرر': 'Duplicate listing', 'نفس الإعلان منشور أكثر من مرة': 'Same listing posted more than once',
    'السلعة مباعة': 'Already sold', 'البائع ما زال يعرضها وهي مباعة': 'Still listed although it’s sold', 'سبب آخر': 'Other reason',
    'تفاصيل إضافية (اختياري)': 'More details (optional)', 'إرسال البلاغ': 'Send report', 'اختر سبب البلاغ': 'Pick a reason',
    '🛡️ شكراً، استلمنا بلاغك وبنراجعه': '🛡️ Thanks, we got your report and will review it',
    'استلمنا بلاغك مسبقاً — فريقنا يراجعه 🙏': 'You already reported this — our team is reviewing it 🙏',
    'ما تتابع أحد للحين.': 'You’re not following anyone yet.', 'اضغط «متابعة» في صفحة أي بائع.': 'Tap “Follow” on any seller’s page.',
    'سعر الشراء الأصلي (اختياري)': 'Original purchase price (optional)', 'سعر الشراء الأصلي': 'Original purchase price',
    '💡 يظهر للمشتري كم يوفّر مقارنة بسعر الشراء — يرفع ثقته بالسعر': '💡 Shows buyers how much they save vs. the original price — builds trust',
  });
  R(/^وفّر (\d+)%$/, m => `Save ${m[1]}%`);
  R(/^(\d+) ألف كم$/, m => `${m[1]}k km`);
  R(/^(\d+) جيجا$/, m => `${m[1]} GB`);
  R(/^\((\d+) تقييم\)$/, m => `(${m[1]} reviews)`);
  R(/^(\d+) إعلان نشط$/, m => `${m[1]} active ${m[1] === '1' ? 'listing' : 'listings'}`);
  R(/^(مشترٍ|مشترية) في حي (.+)$/, m => `Buyer in ${noun(m[2])}`);
  R(/^قيّم (.+)$/, m => `Rate ${noun(m[1])}`);
  R(/^التحديث القادم بعد (\d+) ساعة$/, m => `Next bump in ${m[1]} hours`);
  R(/^🔔 تتابع (.+) — بنبلغك أول ما ينزل إعلان جديد$/, m => `🔔 Following ${noun(m[1])} — we’ll notify you of new listings`);
  R(/^ألغيت متابعة (.+)$/, m => `Unfollowed ${noun(m[1])}`);
  R(/^📝 جهّزنا مسودة «(.+)» — كمّل السعر والصور وانشر$/, m => `📝 Draft “${tr(m[1])}” is ready — add price & photos, then publish`);
  const tr = s => lookupDeep(s) ?? enWords(s);
})();

/* v2.5 — category tree + comments */
Object.entries({
  'الشركة': 'Make', 'الموديل': 'Model', 'الماركة': 'Brand', 'النوع': 'Type', 'التصنيف': 'Style', 'السنة': 'Year',
  'سنة الصنع': 'Model year', 'سنة الشراء': 'Year bought', 'من': 'From', 'إلى': 'To',
  'أحدث الإعلانات': 'Latest listings',
  'إعجاب': 'Like', 'رد': 'Reply', 'البائع': 'Seller', 'أنت': 'You', '↩ رد على': '↩ Reply to', 'رد على': 'Reply to',
  'تشغيل': 'Play', 'إلغاء': 'Cancel', 'تعليق صوتي': 'Voice comment',
  'اكتب تعليق… استخدم @ للمنشن': 'Write a comment… use @ to mention',
  'أهلاً، السلعة متوفرة وتقدر تعاين بأي وقت 👍': 'Hi, it\'s still available and you can view it anytime 👍',
  'تم نشر تعليقك 💬': 'Comment posted 💬', '🎙️ تم نشر تعليقك الصوتي': '🎙️ Voice comment posted',
  'التسجيل قصير جداً': 'Recording too short', 'تم إلغاء التسجيل': 'Recording cancelled', 'تعذّر تشغيل المقطع': 'Couldn\'t play the clip',
  'اكتب تعليقك أول': 'Write your comment first', 'جهازك ما يدعم التسجيل الصوتي': 'Your device doesn\'t support voice recording',
  'الميكروفون غير مسموح — فعّل الإذن من إعدادات المتصفح': 'Microphone blocked — allow it in your browser settings',
}).forEach(([k, v]) => EN_DICT.set(k, v));

Object.entries({
  'على إعلاناتي': 'On my listings', 'مع البائعين': 'With sellers', 'عروض سعر': 'Price offers',
  'كل محادثاتك مع البائعين والمشترين': 'All your chats with sellers and buyers',
  'محادثات فيها رسائل جديدة ما قرأتها': 'Chats with new messages you haven\'t read',
  'ناس تواصلوا معك يبون يشترون شي أنت معلن عنه': 'People who messaged you about something you\'re selling',
  'محادثاتك أنت مع بائعين عن إعلانات تبي تشتريها': 'Your chats with sellers about items you want to buy',
  'محادثات فيها سوم — يعني عرض سعر أقل من المعلن': 'Chats with a price offer below the listed price',
}).forEach(([k, v]) => EN_DICT.set(k, v));
Object.entries({
  'قرأت كل رسائلك 👌': 'You\'ve read all your messages 👌', 'ما أحد تواصل معك عن إعلاناتك للحين.': 'No one has messaged you about your listings yet.',
  'ما راسلت أي بائع للحين.': 'You haven\'t messaged any seller yet.', 'ما فيه محادثات فيها عروض سعر للحين.': 'No chats with price offers yet.', 'ما فيه محادثات.': 'No chats.',
}).forEach(([k, v]) => EN_DICT.set(k, v));

/* v2.6 — chat actions, calls, reviews, image search */
Object.entries({
  'عرض الملف': 'View profile', 'متصل الآن · اضغط لعرض الملف': 'Online · tap to view profile', 'خيارات': 'Options', 'محظور': 'Blocked',
  '🚫 حذفت هذه الرسالة': '🚫 You deleted this message', 'حذفت هذه الرسالة': 'You deleted this message', '🚫 تم حذف هذه الرسالة': '🚫 This message was deleted', 'تم حذف هذه الرسالة': 'This message was deleted',
  'وصلني المقطع الصوتي 👍 أبشر': 'Got your voice note 👍 sure thing', 'معدّلة': 'edited', 'رسالة صوتية': 'Voice message', '🎙️ رسالة صوتية': '🎙️ Voice message', '🚫 رسالة محذوفة': '🚫 Deleted message', 'رسالتك': 'your message',
  'نسخ النص': 'Copy text', 'حذف للجميع': 'Delete for everyone', 'حذف من عندي': 'Delete for me', 'تعديل': 'Edit', 'تعديل الرسالة': 'Editing message',
  'عرض الإعلان': 'View listing', 'تثبيت المحادثة فوق': 'Pin chat to top', 'إلغاء التثبيت': 'Unpin', 'كتم الإشعارات': 'Mute notifications', 'تشغيل الإشعارات': 'Unmute notifications',
  'مسح الرسائل': 'Clear messages', 'إبلاغ': 'Report', 'حظر': 'Block', 'إلغاء الحظر': 'Unblock', 'حذف المحادثة': 'Delete chat', 'مسح': 'Clear',
  'حذف المحادثة؟': 'Delete this chat?', 'بتنحذف المحادثة وكل رسائلها من عندك، وما تقدر ترجعها.': 'The chat and all its messages will be deleted for you. This can\'t be undone.',
  'مسح كل الرسائل؟': 'Clear all messages?', 'بتنمسح الرسائل من عندك فقط، والمحادثة تبقى.': 'Messages will be cleared for you only; the chat stays.',
  'نسخ الرقم': 'Copy number', 'لا تحوّل أي مبلغ قبل ما تعاين السلعة': 'Never transfer money before seeing the item',
  'يفضّل التواصل بالمحادثة — رقمه مخفي': 'Prefers chat — number hidden', 'اطلب رقمه بالمحادثة': 'Ask for the number in chat', 'ممكن رقمك للتواصل؟': 'Could I have your number?',
  '📞 جاري الاتصال…': '📞 Calling…', 'تم نسخ الرقم ✓': 'Number copied ✓', 'تم نسخ النص ✓': 'Text copied ✓', 'تعذّر النسخ': 'Couldn\'t copy', 'تم حذف الرسالة': 'Message deleted', 'تم تعديل الرسالة ✓': 'Message edited ✓',
  'الرسالة الأصلية محذوفة': 'Original message was deleted', 'ألغِ الحظر أولاً عشان تراسله': 'Unblock first to message them',
  '📌 ثبّتنا المحادثة أعلى القائمة': '📌 Chat pinned to the top', 'ألغينا التثبيت': 'Chat unpinned', '🔕 كتمنا إشعارات هذي المحادثة': '🔕 Chat muted', '🔔 رجعنا الإشعارات': '🔔 Chat unmuted',
  'ألغيت الحظر': 'Unblocked', 'تم مسح الرسائل': 'Messages cleared', 'تم حذف المحادثة': 'Chat deleted',
  'وصلت السلعة بحالة ممتازة، شكراً لك': 'Item arrived in great condition, thank you', 'سعره معقول ومتعاون بالسوم': 'Fair price and open to offers',
  'ثاني مرة أشتري منه وما قصّر': 'Second time buying from him, great as always', 'رد سريع ومواعيده مضبوطة': 'Quick replies and always on time',
  'السلعة نظيفة مثل الصور بالضبط': 'Item is clean, exactly like the photos', 'رجّال كفو والله يبارك له': 'A solid guy, highly recommended',
  'كويس بس الرد كان متأخر شوي': 'Good, but replies were a bit slow', 'السلعة زينة وفيها خدش بسيط ذكره بالإعلان': 'Nice item with a small scratch he mentioned in the ad',
  'التعامل ممتاز، الموقع كان بعيد شوي علي': 'Great to deal with, the location was a bit far for me',
  'ترجمة': 'Translate', 'عرض الأصل': 'Show original', 'مترجم': 'Translated', 'تعذّرت الترجمة — تأكد من اتصالك بالإنترنت': 'Translation failed — check your connection',
  'الأنسب': 'Best match', 'ابحث بصورة': 'Search by photo', 'البحث بالصورة': 'Photo search', 'نحلل الصورة…': 'Analyzing the photo…',
  'نقارنها بصور الإعلانات المتوفرة': 'Comparing it with listing photos', 'صورة ثانية': 'Another photo', 'مرتبة حسب التشابه بالألوان والشكل': 'Ranked by color and shape similarity',
  'الصورة تبقى على جهازك — المقارنة تتم داخل التطبيق.': 'Your photo stays on your device — matching happens inside the app.',
  'ما قدرنا نقرأ الصورة': 'Couldn\'t read the photo', 'جرّب صورة ثانية بصيغة JPG أو PNG': 'Try another JPG or PNG photo', 'ما لقينا إعلانات مشابهة.': 'No similar listings found.', 'اختر صورة': 'Choose a photo',
  'الأقرب': 'Closest',
}).forEach(([k, v]) => EN_DICT.set(k, v));
[['هيا', 'Haya'], ['سعود', 'Saud'], ['بندر', 'Bandar'], ['لمى', 'Lama'], ['ماجد', 'Majed'], ['جود', 'Joud'], ['تركي', 'Turki'], ['العنود', 'Alanoud'], ['دانة', 'Dana']].forEach(([k, v]) => { if (!EN_NOUNS.has(k)) EN_NOUNS.set(k, v); if (!EN_DICT.has(k)) EN_DICT.set(k, v); });
EN_RULES.push([/^\((\d+) تقييم\)$/, m => `(${m[1]} ${m[1] === '1' ? 'review' : 'reviews'})`]);
EN_RULES.push([/^(\d+) تقييم$/, m => `${m[1]} ${m[1] === '1' ? 'review' : 'reviews'}`]);
EN_RULES.push([/^عرض كل التقييمات \((\d+)\)$/, m => `View all reviews (${m[1]})`]);
EN_RULES.push([/^يعرض تقييمات (\d) نجوم فقط \((\d+)\)$/, m => `Showing ${m[1]}-star reviews only (${m[2]})`]);
EN_RULES.push([/^لقينا (\d+) إعلان مشابه$/, m => `Found ${m[1]} similar listing${m[1] === '1' ? '' : 's'}`]);
EN_RULES.push([/^حظرت (.+) — ما يقدر يراسلك$/, m => `You blocked ${noun(m[1])} — they can't message you`]);
EN_RULES.push([/^حظرت (.+)$/, m => `You blocked ${noun(m[1])}`]);
EN_RULES.push([/^تعذّر النسخ — الرقم: (.+)$/, m => `Couldn't copy — number: ${m[1]}`]);

/* v2.7 — profile, settings page, support, message edit mode */
Object.entries({
  'الصورة الشخصية': 'Profile photo', 'تقييمات': 'Reviews', 'اكتمال ملفك': 'Profile completion', 'الملف المكتمل يزيد ثقة المشترين ويرفع ظهور إعلاناتك': 'A complete profile builds buyer trust and boosts your listings',
  'نبذة عنك': 'About you', 'ربط الجوال': 'Link phone', 'ربط الإيميل': 'Link email', 'صورة شخصية': 'Profile photo', 'التقييمات اللي وصلتني': 'Reviews I received',
  'الحساب، المظهر، الإشعارات، الخصوصية': 'Account, appearance, notifications, privacy', 'الدعم': 'Support', 'المساعدة والأسئلة الشائعة': 'Help & FAQ',
  'تواصل مع الدعم': 'Contact support', 'نرد عادة خلال ساعة': 'We usually reply within an hour', 'نصائح الأمان للبيع والشراء': 'Safety tips for buying & selling',
  'الشروط وسياسة الخصوصية': 'Terms & privacy policy', 'شارك التطبيق مع أصحابك': 'Share the app with friends', 'تسجيل الخروج': 'Log out', 'Souq · الإصدار 2.7': 'Souq · version 2.7',
  'تظهر للمشترين في إعلاناتك ومحادثاتك': 'Shown to buyers on your listings and chats', 'اختيار صورة': 'Choose photo', 'اختيار صورة ثانية': 'Choose another photo', 'حذف الصورة': 'Remove photo',
  'إضافة صورة شخصية': 'Add profile photo', 'تغيير الصورة': 'Change photo', 'نبذة عنك (اختياري)': 'About you (optional)',
  'مثال: أبيع أجهزة أصلية مع الفاتورة، والمعاينة في العقيق': 'e.g. Genuine devices with receipts, viewings in Al Aqiq',
  'كيف أنشر إعلان؟': 'How do I post a listing?',
  'من تبويب «أضف إعلان» اضغط المايك وقل وش تبيع، أو اكتب جملة وحدة، والمساعد يعبّي الإعلان لك. راجع الحقول واضغط «نشر».': 'In “Post”, tap the mic and say what you\'re selling, or type one sentence — the assistant fills in the listing. Review the fields and tap “Publish”.',
  'وش يعني «لسّا موجود؟ أكّد»؟': 'What does “Still available? Confirm” mean?',
  'يطلع على إعلانك علامة «موجود للحين» عشان المشتري يعرف إن السلعة لسا موجودة. التأكيد ينتهي آخر اليوم، فأكّده كل يوم — والإعلان المؤكد يطلع قبل غيره في ترتيب «الأنسب»، ويظهر للي يفلترون على «موجود للحين».': 'Your listing gets a “Still available” mark so buyers know it\'s still there. It expires at the end of the day, so confirm it daily — confirmed listings show before others in the “Best match” sort and appear for buyers filtering by “Still available”.',
  'وش هو «نبّهني إذا نزل»؟': 'What is Radar?',
  'تحفظ طلبك (مثلاً: آيفون 15 بأقل من 3500)، وأول ما ينزل إعلان يطابقه نبلغك.': 'Save a request (e.g. iPhone 15 under 3,500) and we\'ll alert you as soon as a matching listing appears.',
  'كيف أخفي رقمي؟': 'How do I hide my number?',
  'رقمك ما يظهر إلا إذا اخترت «محادثة + اتصال» في الإعلان، وتقدر تخفيه من صفحة إعلانك.': 'Your number shows only if you choose “Chat + calls” in the listing, and you can hide it from your listing page.',
  'كيف أبلّغ عن إعلان أو شخص؟': 'How do I report a listing or person?',
  'من صفحة الإعلان أو ملف المعلن اضغط علامة البلاغ 🏳️، أو من قائمة ⋮ داخل المحادثة.': 'Tap the flag 🏳️ on the listing or seller profile, or use the ⋮ menu inside a chat.',
  'ما لقيت جوابك؟ كلّم الدعم': 'Didn\'t find your answer? Contact support', 'نصائح الأمان': 'Safety tips',
  'عاين السلعة وقابل البائع في مكان عام ومزدحم': 'Inspect the item and meet in a busy public place', 'تأكد من رقم الجهاز التسلسلي والفاتورة للأجهزة الغالية': 'Check the serial number and receipt for expensive devices',
  'استخدم المحادثة داخل التطبيق عشان يبقى عندك سجل': 'Use in-app chat so you keep a record', 'أي شي مريب؟ بلّغ عنه فوراً': 'Anything suspicious? Report it right away',
  'يمنع نشر السلع المخالفة للأنظمة أو المقلدة': 'Illegal or counterfeit items are not allowed', 'المعلن مسؤول عن صحة وصف السلعة وسعرها': 'Sellers are responsible for accurate descriptions and prices',
  'بياناتك محفوظة على جهازك في هذي النسخة التجريبية': 'In this demo, your data is stored on your device', 'رقمك ما يظهر إلا إذا فعّلت إظهاره بالإعلان': 'Your number only shows if you enable it on a listing',
  'تقدر تحذف حسابك وبياناتك أي وقت من الإعدادات': 'You can delete your account and data anytime from Settings',
  'تسجيل الخروج؟': 'Log out?', 'بنفك ربط جوالك وإيميلك من هذا الجهاز. إعلاناتك ومحادثاتك تبقى، وتقدر ترجع تدخل برقمك.': 'We\'ll unlink your phone and email from this device. Your listings and chats stay, and you can log back in with your number.',
  'المحظورين': 'Blocked users', 'ما حظرت أحد.': 'You haven\'t blocked anyone.', 'ما حظرت أحد': 'You haven\'t blocked anyone', 'تقدر تحظر من قائمة ⋮ داخل أي محادثة.': 'You can block from the ⋮ menu in any chat.',
  'حذف الحساب نهائياً؟': 'Delete account permanently?', 'بينحذف ملفك وصورتك وإعلاناتك ومحادثاتك من هذا الجهاز، وما تقدر ترجعها.': 'Your profile, photo, listings and chats will be deleted from this device. This can\'t be undone.',
  'اكتب «حذف» للتأكيد': 'Type “delete” to confirm', 'حذف الحساب': 'Delete account', 'الحساب وتسجيل الدخول': 'Account & login', 'الملف الشخصي': 'Profile', 'الخصوصية': 'Privacy',
  'إظهار رقمي في الإعلانات الجديدة': 'Show my number on new listings', 'تقدر تغيّره لكل إعلان على حدة': 'You can change it per listing', 'علامات القراءة ✓✓': 'Read receipts ✓✓',
  'إظهار علامات الإرسال تحت رسائلك': 'Show delivery ticks under your messages', 'البيانات': 'Data', 'يرجّع الإعلانات والمحادثات لحالتها الأولى': 'Restores listings and chats to their original state',
  'يحذف حسابك وكل بياناته من هذا الجهاز': 'Deletes your account and all its data from this device',
  'تحرير': 'Edit', 'اختر محادثات': 'Select chats', 'تحديد الكل': 'Select all', 'إلغاء التحديد': 'Deselect all', 'مقروءة': 'Read', 'تثبيت': 'Pin', 'كتم': 'Mute', 'إلغاء الكتم': 'Unmute',
  'بتنحذف مع كل رسائلها من عندك، وما تقدر ترجعها.': 'They\'ll be deleted with all messages for you. This can\'t be undone.',
  'دعم سوق': 'Souq Support', 'فريق الدعم · متصل الآن': 'Support team · online', 'هلا فيك 👋 معك فريق دعم سوق، كيف نقدر نساعدك؟': 'Hi 👋 this is Souq Support, how can we help?',
  'شكراً لتواصلك 🙏 استلمنا رسالتك، وبيرد عليك أحد من الفريق قريب.': 'Thanks for reaching out 🙏 we got your message and someone will reply soon.',
  '✅ تم تحديث صورتك الشخصية': '✅ Profile photo updated', 'تم حذف الصورة': 'Photo removed', 'تم نسخ رابط الدعوة ✓': 'Invite link copied ✓',
  'سجلت خروجك — اربط جوالك للدخول مرة ثانية': 'Logged out — link your phone to log back in', 'تم حذف حسابك': 'Account deleted', 'اكتب «حذف» للتأكيد ': 'Type “delete” to confirm',
  'تم التعليم كمقروءة ✓': 'Marked as read ✓', '📌 تم التثبيت': '📌 Pinned', '🔕 تم الكتم': '🔕 Muted', 'حساب موثق': 'Verified account',
  'جرّب تطبيق سوق — بيع واشترِ بالصوت قريب منك': 'Try Souq — buy and sell by voice near you',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^([\d.]+) من 5 · (\d+) تقييم$/, m => `${m[1]} of 5 · ${m[2]} reviews`]);
EN_RULES.push([/^تم تحديد (\d+)$/, m => `${m[1]} selected`]);
EN_RULES.push([/^حذف (\d+) محادثات؟$/, m => `Delete ${m[1]} chats?`]);
EN_RULES.push([/^تم حذف (\d+) محادثات$/, m => `${m[1]} chats deleted`]);
EN_RULES.push([/^(\d+) محظور$/, m => `${m[1]} blocked`]);

/* v2.8 — trusted reviews, official support, attachments, invite, login */
Object.entries({
  'محادثة مع فريق الدعم — تقدر ترفق صور': 'Chat with the support team — you can attach photos',
  'عرضها': 'Show them', 'ملف المقيّم': 'Reviewer profile', 'صفقة موثّقة': 'Verified deal', 'بدون صفقة موثّقة': 'No verified deal',
  'ردّك': 'Your reply', 'رد البائع': "Seller's reply", 'تقييمك': 'Your review', '👍 مفيد': '👍 Helpful', 'مفيد': 'Helpful', 'تعديل الرد': 'Edit reply', 'رد': 'Reply', 'إبلاغ': 'Report',
  '🚩 بلّغت عن هذا التقييم — قيد المراجعة': '🚩 You reported this review — under review',
  'ما تقدر تحذف أو تعدّل تقييم وصلك — تقدر ترد عليه مرة وحدة، أو تبلّغ عنه إذا فيه إساءة أو المقيّم ما تعامل معك، ونراجعه.': "You can't delete or edit a review you received — you can reply to it once, or report it if it's abusive or the reviewer never dealt with you, and we'll review it.",
  'ردّك يظهر للكل تحت التقييم. خلّه هادي ومختصر — الرد المحترم يكسب ثقة المشترين.': 'Your reply is shown publicly under the review. Keep it calm and short — a polite reply wins buyers’ trust.',
  'مثال: شكراً لك، والخدش كان مذكور بالإعلان 🙏': 'e.g. Thank you — the scratch was mentioned in the listing 🙏',
  'نشر الرد': 'Post reply', 'الإبلاغ عن تقييم': 'Report review',
  'التقييم يبقى ظاهر لين يراجعه فريقنا، وإذا خالف القواعد ينحذف وما يُحسب بالمعدّل.': "The review stays visible until our team checks it. If it breaks the rules, it's removed and not counted in the average.",
  'ألفاظ مسيئة أو تهديد': 'Abusive language or threats', 'المقيّم ما تعامل معي أصلاً': 'The reviewer never dealt with me',
  'تقييم مزيّف أو من منافس': 'Fake review or from a competitor', 'فيه معلومات شخصية': 'Contains personal information', 'معلومات غير صحيحة عن الصفقة': 'False information about the deal',
  'إرسال البلاغ': 'Send report', '✅ تم نشر ردك': '✅ Reply posted', 'تم حذف ردك': 'Reply removed', '🚩 وصلنا بلاغك — بنراجعه': '🚩 Report received — we’ll review it',
  'تقييمك بيظهر «صفقة موثّقة» لأنك تواصلت مع البائع داخل التطبيق': 'Your review will show “Verified deal” because you contacted the seller in the app',
  'ما لقينا تواصل بينك وبين البائع — تقييمك بيظهر «بدون صفقة موثّقة» وما يُحسب بالمعدّل': "We found no contact between you and the seller — your review will show “No verified deal” and won't count in the average",
  'ما تقدر تقيّم نفسك 🙂': "You can't rate yourself 🙂", 'قيّمت هذا البائع من قبل — تقييم واحد لكل شخص': "You've already rated this seller — one review per person",
  'التقييمات اللي وصلتني': 'Reviews I received', 'مترجم': 'Translated',
  'رسمي': 'Official', '🚫 مشكلة في إعلاني': '🚫 Problem with my listing', '⚠️ بلاغ عن احتيال': '⚠️ Report a scam', '👤 مشكلة في حسابي': '👤 Account problem',
  '⭐ اعتراض على تقييم': '⭐ Dispute a review', '💡 اقتراح أو ملاحظة': '💡 Suggestion or feedback', '❓ شي ثاني': '❓ Something else',
  'هلا فيك 👋 معك فريق دعم سوق. وش نوع المشكلة أو الطلب؟': 'Hi 👋 this is the Souq support team. What kind of issue or request is it?',
  'وش المشكلة بالضبط في إعلانك؟ اكتب التفاصيل، وإذا عندك لقطة شاشة أرفقها 📎': "What exactly is wrong with your listing? Write the details, and attach a screenshot if you have one 📎",
  'نعتذر لك 🙏 اكتب اسم الحساب أو عنوان الإعلان، ووش صار بالتفصيل. أرفق صور المحادثة أو التحويل إذا عندك.': "We're sorry 🙏 Write the account name or listing title and what happened in detail. Attach screenshots of the chat or transfer if you have them.",
  'وش المشكلة في حسابك؟ (تسجيل الدخول، الرقم، التقييمات…) اكتب التفاصيل.': "What's wrong with your account? (login, number, reviews…) Write the details.",
  'اكتب اسم المقيّم ونص التقييم، ووش سبب اعتراضك. بنراجعه بحسب قواعد التقييم.': "Write the reviewer's name, the review text and why you dispute it. We'll check it against the review rules.",
  'يسعدنا 💚 اكتب اقتراحك، وكل اقتراح يوصل لفريق التطوير.': 'Glad to hear it 💚 Write your suggestion — every one reaches the product team.',
  'تفضّل، اكتب طلبك بالتفصيل.': 'Go ahead, describe your request in detail.', 'أكيد، وش نوع الطلب؟': 'Sure, what kind of request?',
  'وصلت 👍 زودنا بتفاصيل أكثر، وتقدر ترفق صور 📎': 'Got it 👍 Give us more details — you can attach photos 📎',
  'أبي أكلم موظف': 'Talk to an agent', 'عندي طلب ثاني': 'I have another request', 'وصلت الصورة 👍': 'Got the photo 👍',
  'إرفاق صورة': 'Attach photo', 'عن فريق الدعم': 'About the support team', 'فريق دعم سوق': 'Souq support team',
  'هذا الحساب الرسمي الوحيد للدعم داخل التطبيق.': 'This is the only official support account in the app.',
  'ما نطلب منك أبداً كلمة مرور أو رمز تحقق': 'We never ask for a password or verification code', 'ما نطلب تحويل أي مبلغ': 'We never ask you to transfer money',
  'أي حساب ثاني يدّعي إنه الدعم بلّغ عنه': 'Report any other account claiming to be support', 'فتح محادثة الدعم': 'Open support chat',
  'ما قدرنا نقرأ الصورة': "Couldn't read the image", '📷 صورة': '📷 Photo', 'حذف للجميع': 'Delete for everyone', 'حذف من عندي': 'Delete for me',
  'شارك التطبيق': 'Share the app', 'ادعُ أصحابك يبيعون ويشترون معك': 'Invite your friends to buy and sell with you', 'إكس': 'X', 'رسالة SMS': 'SMS',
  'البريد': 'Email', 'تيليجرام': 'Telegram', 'واتساب': 'WhatsApp', 'المزيد…': 'More…', 'نسخ': 'Copy', 'تعذّر النسخ': "Couldn't copy",
  'بتطلع من حسابك على هذا الجهاز. إعلاناتك ومحادثاتك تبقى محفوظة، وترجع تدخل برقمك برمز تحقق.': "You'll be logged out on this device. Your listings and chats stay saved, and you can log back in with your number and a verification code.",
  'سجّلت خروجك 👋': 'Logged out 👋', 'أهلاً بعودتك 👋': 'Welcome back 👋',
  'سجّل دخولك': 'Log in', 'سجّل دخولك أول': 'Log in first', 'ادخل بإيميلك برمز تحقق — بدون كلمة مرور': 'Log in with your email and a verification code — no password',
  'الدخول برقم الجوال': 'Log in with phone', 'الدخول بالإيميل': 'Log in with email',
  'تقدر تتصفح الإعلانات بدون حساب، لكن النشر والمحادثة والتقييم والمفضلة تحتاج تسجيل دخول.': 'You can browse listings without an account, but posting, chatting, rating and favorites need you to log in.',
  'المظهر، اللغة، الإشعارات': 'Appearance, language, notifications', 'سجّل دخولك عشان تشوف رسائلك': 'Log in to see your messages',
  'محادثاتك محفوظة وترجع لك أول ما تدخل': "Your chats are saved and come back as soon as you log in", 'هذي الخاصية تحتاج تسجيل دخول': 'This feature requires logging in',
  'للأعلى': 'Back to top',
}).forEach(([k, v]) => EN_DICT.set(k, v));
const EN_WHY = { 'عشان تراسل البائع': 'to message the seller', 'عشان تقدّم سومك': 'to make an offer', 'عشان تحفظ بالمفضلة': 'to save favorites', 'عشان تتابع البائعين': 'to follow sellers',
  'عشان تنشر إعلانك': 'to post your listing', 'عشان تفعّل تنبيه': 'to save a radar request', 'عشان ترد على الطلب': 'to respond to a request', 'عشان تعلّق': 'to comment',
  'عشان تكلّم الدعم': 'to contact support', 'عشان تقيّم البائعين': 'to rate sellers' };
EN_RULES.push([/^تحتاج تسجيل دخول (.+)$/, m => `You need to log in ${EN_WHY[m[1]] || ''}`.trim()]);
EN_RULES.push([/^المعدّل محسوب من (\d+) تقييم موثّق فقط$/, m => `Average based on ${m[1]} verified reviews only`]);
EN_RULES.push([/^الرد على تقييم (.+)$/, m => `Reply to ${T(m[1])}'s review`]);
EN_RULES.push([/^أضفنا (الصورة|المقطع الصوتي|رسالتك) لتذكرة #(\d+) ✓$/, m => `Added ${{ 'الصورة': 'the photo', 'المقطع الصوتي': 'the voice note', 'رسالتك': 'your message' }[m[1]]} to ticket #${m[2]} ✓`]);
EN_RULES.push([/^تم فتح تذكرة رقم #(\d+) ✅\s+الموضوع: (.+?)\s+بنراجع طلبك ونرد عليك هنا، ويوصلك إشعار\.$/s, m => `Ticket #${m[1]} opened ✅ Topic: ${T(m[2])}. We'll review it and reply here — you'll get a notification.`]);
EN_RULES.push([/^حوّلنا تذكرتك #(\S+) لموظف الدعم 👨‍💼.*$/s, m => `We've passed ticket #${m[1]} to a support agent 👨‍💼 They'll reply here in this chat. Any details or photos you add now go into the ticket.`]);

/* v2.9 — onboarding, text size, explanations, compare, price drops, buyer ratings */
Object.entries({
  'تخطي': 'Skip', 'بيع واشترِ قريب منك': 'Buy and sell near you', 'إعلانات من حيّك والأحياء اللي حولك، مع المسافة وسعر السوق لكل سلعة.': 'Listings from your neighborhood and the ones around it, with distance and market price for every item.',
  'أعلن بصوتك في ثواني': 'Post by voice in seconds', 'قل وش تبي تبيع وبكم، والتطبيق يكتب الإعلان عنك. وتقدر تدوّر بالصوت أو بالصورة بعد.': 'Say what you want to sell and for how much — the app writes the listing for you. You can also search by voice or photo.',
  'تعامل بثقة': 'Deal with confidence', 'تقييمات من صفقات موثّقة، ومؤشر «السعر العادل»، ونصائح أمان — وتقدر تخفي رقمك وتتواصل بالمحادثة بس.': 'Reviews from verified deals, a “fair price” guide and safety tips — and you can hide your number and use chat only.',
  'يلا نبدأ': "Let's start", 'اختر حجم الخط المريح لك': 'Pick a comfortable text size', 'تقدر تغيّره بعدين من الإعدادات.': 'You can change it later in Settings.',
  'عادي': 'Normal', 'كبير': 'Large', 'كبير جداً': 'Extra large', 'المظهر': 'Appearance', '⚙️ تلقائي': '⚙️ Auto',
  'وين ساكن؟': 'Where do you live?', 'عشان نوريك الإعلانات القريبة منك أول. ما نعرض موقعك لأحد.': "So we can show you nearby listings first. We never show your location to anyone.",
  'حدّد موقعي تلقائياً': 'Detect my location', 'أو اختر حيّك': 'Or pick your neighborhood', 'جاري تحديد موقعك…': 'Detecting your location…',
  'ما قدرنا نحدد موقعك — اختر حيّك من القائمة': "Couldn't detect your location — pick your neighborhood from the list",
  'سجّل برقم جوالك': 'Sign up with your phone', 'بدون كلمة مرور — نرسل لك رمز تحقق. التسجيل يحمي المشترين والبائعين من الحسابات الوهمية.': "No password — we'll text you a code. Signing up protects buyers and sellers from fake accounts.",
  'أتصفح بدون حساب': 'Browse without an account', 'التصفح متاح للكل، لكن النشر والمحادثة تحتاج تسجيل.': 'Anyone can browse, but posting and chatting need an account.',
  'تقدر تتصفح براحتك — سجّل وقت ما تبي 👋': 'Browse freely — sign up whenever you like 👋',
  'اكتب الرمز': 'Enter the code', 'أرسلنا رمز من 4 أرقام إلى': 'We sent a 4-digit code to', '(نسخة تجريبية: اكتب أي 4 أرقام)': '(Demo: enter any 4 digits)',
  'الرقم 1': 'Digit 1', 'الرقم 2': 'Digit 2', 'الرقم 3': 'Digit 3', 'الرقم 4': 'Digit 4',
  'وش نسميك؟': 'What should we call you?', 'هذا الاسم اللي يشوفه الناس في إعلاناتك ومحادثاتك. تقدر تكتب اسمك أو اسم مستعار، وتغيّره بعدين.': "This is the name people see on your listings and chats. Use your name or a nickname — you can change it later.",
  'مثال: أبو محمد': 'e.g. Abu Mohammed', 'ابدأ': 'Start',
  'قارن': 'Compare', 'فهمت': 'Got it',
  'سعر هذا الإعلان أقل من سعر السوق بشكل واضح (أرخص من المعتاد بـ 15٪ أو أكثر). نحسب سعر السوق من الإعلانات المشابهة.': "This price is clearly below the market price (15% or more cheaper than usual). We calculate the market price from similar listings.",
  'السعر قريب من سعر السوق للسلع المشابهة — لا هو غالي ولا رخيص بشكل غريب.': "The price is close to the market price for similar items — neither expensive nor suspiciously cheap.",
  'نطاق السعر المتوقع لسلعة بنفس النوع والحالة، محسوب من الإعلانات المشابهة. يساعدك تعرف إذا السعر معقول قبل تسوم.': "The expected price range for an item of the same type and condition, based on similar listings. It helps you judge the price before you make an offer.",
  'البائع يقبل تعرض عليه سعر أقل. اضغط «قدّم سومك» واكتب المبلغ اللي يناسبك، والبائع يقبل أو يرفض أو يرد بسعر ثاني.': "The seller accepts lower offers. Tap “Make an offer”, enter your amount, and the seller can accept, decline or counter.",
  'البائع أكّد اليوم إن السلعة لسا موجودة وما انباعت — يعني احتمال كبير تلقاها إذا تواصلت معه الحين.': "The seller confirmed today that the item is still available — so it's very likely still there if you contact them now.",
  'نعرض الحي والمسافة التقريبية من حيّك عشان خصوصية البائع، إلا إذا اختار البائع يعرض موقعه الدقيق.': "We show the district and approximate distance from yours to protect the seller's privacy, unless the seller chose to show the exact location.",
  '🔥 سعر لقطة': '🔥 Great deal', '✓ سعر عادل': '✓ Fair price', '📊 السعر العادل': '📊 Fair price', '🤝 قابل للسوم': '🤝 Open to offers', '● متوفر اليوم': '● Available today', '📍 الموقع': '📍 Location',
  'قابل للسوم ⓘ': 'Open to offers ⓘ', '● متوفر اليوم ⓘ': '● Available today ⓘ', 'السعر العادل ⓘ': 'Fair price ⓘ',
  'مقارنة الإعلانات': 'Compare listings', 'إزالة': 'Remove', 'تقييم السعر': 'Price rating', 'المسافة': 'Distance', 'السوم': 'Offers', 'يقبل السوم': 'Accepts offers', 'نُشر': 'Posted', 'الأرخص': 'Cheapest',
  'انشال من المقارنة': 'Removed from comparison', 'تقدر تقارن 3 إعلانات بالكثير': 'You can compare up to 3 listings', 'أُضيف للمقارنة — افتح إعلان ثاني واضغط زر المقارنة': 'Added to comparison — open another listing and tap the compare button',
  'أُضيف للمقارنة ✓': 'Added to comparison ✓', 'اختر إعلان ثاني للمقارنة': 'Pick another listing to compare',
  '📷 إعلانك بدون صور': '📷 Your listing has no photos', 'الإعلانات اللي فيها صور تنشاف أكثر وتنباع أسرع بكثير. صوّر السلعة من أكثر من زاوية وبإضاءة واضحة.': 'Listings with photos get seen more and sell much faster. Shoot the item from several angles in good light.',
  'أضف صور': 'Add photos', 'صور أكثر': 'More photos', 'انشر بدون صور': 'Post without photos', 'وثّق جوالك أول عشان تنشر 🔒': 'Verify your phone first to post 🔒',
  '🎉 مبروك البيع!': '🎉 Congrats on the sale!', 'شخص ثاني من خارج التطبيق': 'Someone else outside the app', 'بعته لشخص من خارج التطبيق': 'I sold it to someone outside the app',
  'تقييمك يساعد البائعين يعرفون المشتري الجاد': 'Your review helps sellers spot serious buyers', 'كمشتري': 'as buyer',
  'تقييمك بيظهر «صفقة موثّقة» لأنك تواصلت مع المشتري داخل التطبيق': 'Your review will show “Verified deal” because you contacted the buyer in the app',
  'يظهر للناس اسم الحي بس، مو موقعك بالضبط': 'People only see your neighborhood, not your exact location',
  'كيف يتواصل معك المشتري؟': 'How can buyers contact you?', '💬 محادثة بس': '💬 Chat only', 'رقمك مخفي تماماً': 'Your number stays hidden', '📞 محادثة + اتصال': '📞 Chat + calls', 'يظهر رقمك': 'Shows your number',
  'بنطلب توثيق جوالك وقت النشر': "We'll ask you to verify your phone when posting",
  'حجم الخط': 'Text size', 'كبّر الكلام والأزرار عشان تقرأ براحة': 'Make text and buttons bigger for easier reading',
  'نزول سعر المفضلة': 'Price drops on favorites', 'نبلغك إذا البائع نزّل سعر إعلان حفظته': 'We notify you when a seller lowers the price of a saved listing',
  'أُضيف للمفضلة 🤍 — بنبلغك إذا نزل سعره': "Added to favorites 🤍 — we'll tell you if the price drops",
  'تنبيهاتي': 'My alerts', 'الإعلانات القريبة على الخريطة': 'Nearby listings on the map', 'ناس يدوّرون على…': 'People looking for…', 'عندك منه؟ بيعه لهم': 'Got one? Sell it to them',
  '+ اطلب شي': '+ Request something', 'يدوّر عليه': 'Wanted', 'عندي وأبي أبيعه': 'I have one to sell', '🆕 حساب جديد': '🆕 New account',
  'هلا فيك في سوق! جرّب تعلن بصوتك من «أضف إعلان»، أو اسأل المساعد عن أي شي تدوّر عليه.': 'Welcome to Souq! Try posting by voice from “Post ad”, or ask the assistant about anything you’re looking for.',
  'نبّهني إذا نزل': 'Alert me when listed', '🎯 نبّهني إذا نزل': '🎯 Alert me when listed', 'تنبيهات «نبّهني إذا نزل»': '“Alert me” notifications', 'تنبيه جديد': 'New alert',
  'تفعيل التنبيه': 'Turn on alert', 'تم حذف التنبيه': 'Alert deleted', 'تنبيهات الطلبات والأسعار والرسائل': 'Request, price and message alerts', 'ما عندك طلبات تنبيه.': "You don't have any alerts.",
  'وش هو «نبّهني إذا نزل»؟': 'What is “Alert me when listed”?',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^(.+) · حي (.+)$/, m => `${m[1]} · ${T('حي ' + m[2])}`]);
EN_RULES.push([/^كم · (.+)$/, m => `km · ${T(m[1])}`]);
EN_RULES.push([/^🆕 حساب جديد · عضو منذ (\d+) · حي (.+)$/, m => `🆕 New account · member since ${m[1]} · ${T('حي ' + m[2])}`]);
EN_RULES.push([/^لمين بعت «(.+)»؟ قيّمه عشان يعرف الباقين كيف كان التعامل معه\.$/, m => `Who did you sell “${m[1]}” to? Rate them so others know what dealing with them was like.`]);
EN_RULES.push([/^Souq · الإصدار (.+)$/, m => `Souq · version ${m[1]}`]);
EN_RULES.push([/^التالي — حي (.+)$/, m => `Next — ${T('حي ' + m[1])}`]);
EN_RULES.push([/^أهلاً (.+) 👋 حسابك جاهز$/, m => `Welcome ${m[1]} 👋 your account is ready`]);
EN_RULES.push([/^نزل سعر «(.+)» من ([\d,]+) إلى ([\d,]+) ر\.س$/, m => `Price of “${T(m[1])}” dropped from ${m[2]} to ${m[3]} SAR`]);
EN_RULES.push([/^🔻 نزل سعر «(.+)» إلى ([\d,]+) ر\.س$/, m => `🔻 “${T(m[1])}” dropped to ${m[2]} SAR`]);
EN_RULES.push([/^🔻 كان ([\d,]+)$/, m => `🔻 was ${m[1]}`]);
EN_RULES.push([/^قارن (\d+) إعلانات$/, m => `Compare ${m[1]} listings`]);
Object.entries({ 'ما عندك إعلانات نشطة.': "You don't have any active listings.", 'أضف إعلانك الأول': 'Post your first listing', 'المؤرشفة (تم البيع)': 'Archived (sold)', '↺ إعادة نشر': '↺ Repost' }).forEach(([k, v]) => EN_DICT.set(k, v));

/* v2.9.1 — Wanted section */
Object.entries({
  'مطلوب': 'Wanted', 'بائع واحد ردّ': '1 seller replied', 'كن أول واحد يرد': 'Be the first to reply', 'عندي': 'I have it', 'عندي واحد': 'I have one', 'أرسل إعلانك': 'Send your listing', 'أرسل': 'Send', '✓ أرسلته': '✓ Sent',
  '🎯 إعلانك يطابق طلبه': '🎯 Your listing matches', 'تدوّر على شي؟': 'Looking for something?', 'اطلبه وخلّ البائعين يجونك': 'Request it and let sellers come to you',
  'ناس يدوّرون على هذي الأغراض — إذا عندك منها، بيعها لهم مباشرة.': "People are looking for these items — if you have one, sell it to them directly.",
  'تدوّر على شي ما لقيته؟': "Looking for something you can't find?", 'أضف طلبك، ونبلغك أول ما ينزل إعلان يطابقه': "Add a request and we'll tell you as soon as a matching listing is posted",
  'ما فيه طلبات في هذا القسم حالياً': 'No requests in this category right now',
  'نظيف وبطارية فوق 85٪': 'Clean, battery above 85%', 'نظيف وبحالة ممتازة': 'Clean and in excellent condition', 'بدون حوادث، والفحص ساري': 'No accidents, valid inspection',
  'أصلية مع العلبة إذا أمكن': 'Original, with the box if possible', 'الشاشة الداخلية سليمة بدون خطوط': 'Inner screen intact with no lines', 'نظيفة، وأقدر أستلم بنفسي': 'Clean — I can pick it up myself',
  'موديل 2018 وفوق، ممشى أقل من 150 ألف': '2018 or newer, under 150k km',
  'سامسونج جالكسي زد فولد': 'Samsung Galaxy Z Fold', 'غرفة نوم أطفال': "Kids' bedroom set", 'هيونداي أكسنت': 'Hyundai Accent', 'ساعة كاسيو جي شوك': 'Casio G-Shock watch',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^عرض الكل \((\d+)\)$/, m => `See all (${m[1]})`]);
EN_RULES.push([/^الميزانية حتى ([\d,]+) ر\.س$/, m => `Budget up to ${m[1]} SAR`]);
EN_RULES.push([/^الميزانية حتى ([\d,]+) ر\.س · (.+?) · (.+)$/, m => `Budget up to ${m[1]} SAR · ${T(m[2])} · ${T(m[3])}`]);
EN_RULES.push([/^(\d+) بائعين ردّوا$/, m => `${m[1]} sellers replied`]);
EN_RULES.push([/^(.+) · قريب منك$/, m => `${T(m[1])} · near you`]);
EN_RULES.push([/^«(.+)»$/, m => `“${T(m[1])}”`]);
EN_RULES.push([/^📨 أرسلنا إعلانك «(.+)» للمشتري — بيتواصل معك إذا ناسبه$/, m => `📨 We sent your listing “${T(m[1])}” to the buyer — they'll contact you if it suits them`]);

/* v3.0 — Wanted: items + services, details, offers, map */
Object.entries({
  'ناس يدوّرون على أغراض أو يحتاجون خدمات — إذا عندك، رد عليهم مباشرة.': 'People looking for items or needing services — if you can help, reply to them directly.',
  'اطلب شي': 'Request something', 'غرض أو خدمة': 'An item or a service', 'الطلبات حولك': 'Requests near you',
  '🛍️ أغراض': '🛍️ Items', '🛠️ خدمات': '🛠️ Services', '🔧 سباكة': '🔧 Plumbing', '💡 كهرباء': '💡 Electrical', '❄️ مكيفات': '❄️ AC',
  '🚚 نقل عفش': '🚚 Moving', '🛠️ صيانة أجهزة': '🛠️ Device repair', '🧽 تنظيف': '🧽 Cleaning', '📚 تدريس': '📚 Tutoring', '✨ خدمة ثانية': '✨ Other service',
  'سباكة': 'Plumbing', 'كهرباء': 'Electrical', 'مكيفات': 'AC', 'نقل عفش': 'Moving', 'صيانة أجهزة': 'Device repair', 'تنظيف': 'Cleaning', 'تدريس': 'Tutoring', 'خدمة ثانية': 'Other service',
  'سبّاك لتسريب تحت مغسلة المطبخ': 'Plumber for a leak under the kitchen sink', 'نقل عفش شقة 3 غرف': 'Move a 3-bedroom apartment',
  'تبديل شاشة آيفون 13': 'iPhone 13 screen replacement', 'مدرّس رياضيات ثالث متوسط': 'Math tutor for 9th grade',
  'التسريب بسيط بس يبي له قطعة جديدة على الأغلب. أكون بالبيت بعد العصر.': "Small leak, but it probably needs a new part. I'm home after Asr.",
  'من النرجس إلى الياسمين، الدور الثاني بدون مصعد. أبي فك وتركيب.': 'From Al Narjis to Al Yasmin, 2nd floor with no elevator. Need dismantling and assembly.',
  'الشاشة مكسورة واللمس شغال. أفضّل شاشة أصلية مع ضمان.': 'Screen is cracked but touch works. I prefer an original screen with warranty.',
  'حصتين بالأسبوع، بالبيت أو أونلاين. السعر للحصة.': 'Two sessions a week, at home or online. Price is per session.',
  'أبو ناصر': 'Abu Nasser', 'هيفاء': 'Haifa', 'بدر': 'Badr', 'أم سلطان': 'Umm Sultan', 'سعود': 'Saud', 'أم فيصل': 'Umm Faisal', 'ماجد': 'Majed', 'ريم': 'Reem',
  'عبدالله': 'Abdullah', 'خالد': 'Khalid', 'نورة': 'Noura', 'فهد': 'Fahad', 'تركي': 'Turki', 'أبو يزن للخدمات': 'Abu Yazan Services', 'فيصل': 'Faisal', 'منيرة': 'Munira', 'سلمان': 'Salman', 'مشتري': 'Buyer',
  'معلومات الطلب': 'Request info', 'طلب خدمة': 'Service request', 'طلب شراء': 'Buy request', '🛠️ خدمة': '🛠️ Service', '🛍️ غرض': '🛍️ Item', 'غرض': 'Item', 'خدمة': 'Service',
  '⚡ يبيه اليوم': '⚡ Needs it today', 'ردود': 'replies', 'التفاصيل': 'Details', 'الميزانية': 'Budget', 'متى يحتاجه': 'Needed by', 'التواصل': 'Contact',
  'ينتهي الطلب': 'Request ends', 'الموقع التقريبي': 'Approximate location', 'شوف الطلبات حوله على الخريطة': 'See nearby requests on the map',
  'الدائرة تقريبية لحماية خصوصية صاحب الطلب': "The circle is approximate to protect the requester's privacy", 'صاحب الطلب': 'Requester',
  'نصائح للأمان': 'Safety tips', 'عاين قبل تدفع، ولا تحوّل عربون لأحد ما تعرفه، وخلّ التواصل داخل التطبيق قدر الإمكان.': "Inspect before you pay, never send a deposit to someone you don't know, and keep the conversation in the app when you can.",
  '✓ أرسلت عرض — أرسل ثاني': '✓ Offer sent — send another', '🛍️ عندي — قدّم عرض': '🛍️ I have it — make an offer', '🛠️ قدّم عرضك': '🛠️ Make an offer',
  '🛍️ قدّم عرضك': '🛍️ Make an offer', '🛠️ قدّم عرضك للخدمة': '🛠️ Offer your service', 'الحالة المطلوبة': 'Wanted condition', 'مستعمل نظيف': 'Clean used', 'أي حالة': 'Any condition', 'جديد': 'New',
  'اليوم ⚡': 'Today ⚡', 'هالأسبوع': 'This week', 'مو مستعجل': 'No rush', 'العروض اللي وصلتك': 'Offers you received', '✓ حصّلت اللي أبيه': '✓ I got what I needed',
  'تعديل': 'Edit', '↺ إعادة نشر الطلب': '↺ Repost request', '✓ مغلق': '✓ Closed', 'مغلق': 'Closed', 'رد': 'Reply', 'بدون سعر': 'No price',
  'لسا ما وصلك عرض — بنبلغك أول ما يوصل 🔔': "No offers yet — we'll notify you as soon as one arrives 🔔", 'عرض الإعلان المرفق': 'View attached listing',
  'أرفق إعلان من إعلاناتك (اختياري)': 'Attach one of your listings (optional)', 'بدون إعلان — عرض سريع': 'No listing — quick offer', 'سعرك': 'Your price', 'سعرك للخدمة': 'Your price for the service',
  'وصف سريع (الحالة، الموديل، متى تقدر تسلّم)': 'Quick description (condition, model, when you can hand it over)', 'مثال: نظيف جداً، معه الكرتون، أقدر أسلّمه بكرة': 'e.g. Very clean, with the box, can hand it over tomorrow',
  'وش تقدر تسوي ومتى تقدر تجي؟': 'What can you do, and when can you come?', 'مثال: عندي خبرة 8 سنين، أقدر أجيك اليوم بعد المغرب': 'e.g. 8 years of experience, I can come today after Maghrib',
  'أرفق صورة': 'Attach a photo', 'عرضك يوصل لصاحب الطلب في محادثة، ويقدر يرد عليك مباشرة.': 'Your offer reaches the requester in a chat, and they can reply to you directly.', 'إرسال العرض': 'Send offer',
  'أبي أشتري غرض': 'I want to buy an item', 'جوال، سيارة، أثاث…': 'Phone, car, furniture…', 'أحتاج خدمة': 'I need a service', 'سباك، نقل عفش، تدريس…': 'Plumber, movers, tutoring…',
  'وش تدوّر عليه؟': 'What are you looking for?', 'مثال: آيفون 14 برو 256': 'e.g. iPhone 14 Pro 256', 'وش الخدمة اللي تحتاجها؟': 'What service do you need?', 'مثال: سبّاك لتسريب بالمطبخ': 'e.g. Plumber for a kitchen leak',
  'شي ثاني': 'Something else', 'كل ما وضّحت، جتك عروض أدق': 'The clearer you are, the better the offers', 'الموديل، اللون، السعة، أي شي مهم لك': 'Model, color, storage — anything that matters to you',
  'وش المشكلة بالضبط؟ وأي وقت يناسبك؟': "What's the problem exactly, and what time suits you?", 'أرفق صورة توضيحية (اختياري)': 'Attach a reference photo (optional)', 'إزالة الصورة': 'Remove photo',
  'ميزانيتك': 'Your budget', 'ميزانيتك للخدمة': 'Your budget for the service', 'مثال: 3000': 'e.g. 3000', 'ما عندي رقم محدد — على حسب العروض': 'No fixed number — depends on the offers',
  'متى تحتاجه؟': 'When do you need it?', 'موقعي': 'My location', 'يظهر للناس موقع تقريبي على مستوى الحي، مو عنوانك': 'People see an approximate neighborhood-level location, not your address',
  'كيف يتواصلون معك؟': 'How can people reach you?', 'محادثة داخل التطبيق': 'In-app chat', 'دايماً متاحة — الأكثر أماناً': 'Always on — the safest option', 'اتصال': 'Calls', 'يظهر رقمك للي يردون': 'Your number is shown to people who respond',
  'واتساب': 'WhatsApp', 'يراسلونك واتساب على رقمك': 'They can message you on WhatsApp', 'مدة الطلب': 'Request duration', '3 أيام': '3 days', 'أسبوع': '1 week', 'أسبوعين': '2 weeks', 'شهر': '1 month',
  'نبّهني إذا نزل إعلان يطابق': 'Alert me when a matching listing is posted', 'غير العروض اللي توصلك، نبلغك بالإعلانات الجديدة': "Besides the offers you get, we'll tell you about new listings", 'نبّهني': 'Alert me',
  'انشر الطلب': 'Post request', 'تعديل الطلب': 'Edit request', 'حفظ التعديل': 'Save changes', 'حذف الطلب': 'Delete request', 'المطلوب حولك': 'Wanted near you', 'الطلبات': 'Requests', 'كم': 'km',
  '✓ أرسلت عرض': '✓ Offer sent', 'أقدر أخدمه': 'I can do it', 'عرض على طلب': 'Offer on a request', 'إعلان مرفق': 'Attached listing', 'طلبك': 'Your request',
  'هلا والله، عرضك مناسب 👍 متى تقدر تجي بالضبط؟': 'Hi! Your offer works for me 👍 When exactly can you come?', 'هلا، شكراً على العرض 🌹 ممكن صور زيادة؟ وإذا مناسب أمر أشوفه': "Hi, thanks for the offer 🌹 Could you send more photos? If it's good I'll come see it",
  'هلا، أقدر أجيك اليوم بعد العصر، وعندي خبرة طويلة بهالشغل 👍': 'Hi, I can come today after Asr, and I have long experience with this 👍', 'عندي واحد نظيف جداً وبحالة ممتازة، وأقدر أسلّمه بكرة إن شاء الله': 'I have a very clean one in excellent condition, and can hand it over tomorrow',
  'طلباتي المنشورة': 'My posted requests', '+ طلب جديد': '+ New request', 'بانتظار العروض…': 'Waiting for offers…', 'ما رفعت طلبات. تدوّر على شي أو تحتاج خدمة؟': "You haven't posted any requests. Looking for something or need a service?",
  'اطلبه الحين': 'Request it now', 'تنبيهاتي': 'My alerts', 'طلباتي': 'My requests', 'الخريطة': 'Map', '+ اطلب شي': '+ Request something', 'ما فيه طلبات': 'No requests', 'ما فيه طلبات هنا حالياً': 'No requests here right now',
  'غرض تبي تشتريه أو خدمة تحتاجها — وخلّ الناس يجونك': 'Something to buy or a service you need — let people come to you', '⚡ يبيه اليوم · ': '⚡ Needs it today · ',
  'اكتب سعرك أو وصف بسيط': 'Enter your price or a short description', '📨 وصل عرضك لصاحب الطلب': '📨 Your offer reached the requester', 'اكتب وش الخدمة اللي تحتاجها': 'Write the service you need', 'اكتب وش تدوّر عليه': "Write what you're looking for",
  'اختر قسم الخدمة': 'Choose a service category', 'اكتب ميزانيتك، أو اختر «على حسب العروض»': 'Enter your budget, or choose “depends on the offers”', 'وثّق جوالك عشان يقدرون يتصلون أو يراسلونك واتساب': 'Verify your phone so people can call or WhatsApp you',
  '✅ تم حفظ التعديل': '✅ Changes saved', '📢 نشرنا طلبك — بنبلغك أول ما يوصلك عرض': "📢 Your request is live — we'll tell you when an offer arrives", 'تم حذف الطلب': 'Request deleted', '🎉 مبروك! أغلقنا الطلب': '🎉 Congrats! Request closed',
  '↺ رجع طلبك منشور': '↺ Your request is live again', 'تم نسخ رابط الطلب ✓': 'Request link copied ✓', 'تعذّر النسخ': "Couldn't copy", 'الطلب': 'Request', 'الطلب انحذف أو انتهى': 'This request was deleted or has ended',
  'جاري تحديد موقعك…': 'Finding your location…', 'جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً': "Your device doesn't support location — pick a neighborhood", 'يبدو إنك خارج الرياض — اختر الحي يدوياً 🙏': 'Looks like you are outside Riyadh — pick a neighborhood 🙏',
  'ما قدرنا نحدد موقعك — اختر الحي من القائمة': "We couldn't find your location — pick a neighborhood from the list", 'ما قدرنا نقرأ الصورة': "We couldn't read the photo",
  'عشان ترد على الطلب': 'to reply to this request', 'عشان ترفع طلب': 'to post a request', 'عشان تراسل صاحب الطلب': 'to message the requester', 'جديد ': 'New ',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^بعد (\d+) يوم$/, m => `In ${m[1]} day${m[1] === '1' ? '' : 's'}`]);
EN_RULES.push([/^⭐ ([\d.]+|جديد) · جوال موثّق$/, m => `⭐ ${m[1] === 'جديد' ? 'New' : m[1]} · Verified phone`]);
EN_RULES.push([/^طلبك · (\d+) عروض$/, m => `Your request · ${m[1]} offers`]);
EN_RULES.push([/^📨 (\d+) عروض وصلتك$/, m => `📨 ${m[1]} offers received`]);
EN_RULES.push([/^على طلب «(.+)» · (.+)$/, m => `On the request “${T(m[1])}” · ${T(m[2])}`]);
EN_RULES.push([/^📢 (.+)$/, m => `📢 ${T(m[1])}`]);
EN_RULES.push([/^حي (.+)$/, m => `${T(m[1])}`]);
EN_RULES.push([/^طلب (.+)$/, m => `${T(m[1])}'s request`]);
EN_RULES.push([/^📍 حي (.+)$/, m => `📍 ${T(m[1])}`]);
EN_RULES.push([/^📨 وصلك عرض على طلبك «(.+)»$/, m => `📨 New offer on your request “${T(m[1])}”`]);
EN_RULES.push([/^وصلك عرض على طلبك «(.+)» من (.+)$/, m => `New offer on your request “${T(m[1])}” from ${T(m[2])}`]);
EN_RULES.push([/^أقدر أوفره لك بـ ([\d,]+) ر\.س$/, m => `I can get it for you for ${m[1]} SAR`]);
EN_RULES.push([/^(مطلوب خدمة|مطلوب): (.+) — (.+) في حي (.+)$/, m => `${m[1] === 'مطلوب' ? 'Wanted' : 'Service wanted'}: ${T(m[2])} — ${T(m[3])} in ${T(m[4])}`]);
EN_RULES.push([/^طلب: (.+)$/, m => `Request: ${T(m[1])}`]);
EN_RULES.push([/^على حسب العرض$/, () => 'Open budget']);
EN_RULES.push([/^(\d+) ردود$/, m => `${m[1]} repl${m[1] === '1' ? 'y' : 'ies'}`]);
// جمل مركّبة بفواصل « · » — نترجم كل جزء لحاله
EN_RULES.push([/^(.+?) · (.+)$/, m => m[0].split(' · ').map(p => T(p)).join(' · ')]);

/* v3.1 — request details by category + comments */
Object.entries({
  'تعليقات': 'comments', 'الموديلات': 'Models', 'أو': 'or', 'القير': 'Transmission', 'أوتوماتيك': 'Automatic',
  'الأسئلة والتعليقات': 'Questions & comments', 'ما فيه تعليقات — اسأل صاحب الطلب أو علّق 👋': 'No comments yet — ask the requester or leave a comment 👋',
  'اسأل عن الطلب أو علّق…': 'Ask about this request or comment…', 'التعليقات يشوفها الكل — لا تكتب رقمك هنا، استخدم المحادثة': "Comments are public — don't post your number here, use chat",
  'عندي واحد بس سعته 128، يمشي معك؟': "I have one but it's 128GB, does that work?", '@منيرة لا للأسف أبي 256 وفوق': '@Munira Sorry, I need 256GB or more',
  'السعر شوي قليل على الحالة اللي تبيها 😅': 'The price is a bit low for the condition you want 😅', 'ممشى 150 ألف صعب تلقاه بهالسعر، بس الله يوفقك': "150k km is hard to find at that price, but good luck",
  'الحي فيه سباكين كثير، جرّب مؤسسة النخبة': 'There are lots of plumbers in the area, try Al Nukhba company', 'شاكر لك، بس أبي أحد يجي اليوم إذا أمكن 🙏': 'Thanks, but I need someone to come today if possible 🙏',
  'عندنا دينا وعمال فك وتركيب، راسلتك بالخاص 👍': "We have a truck and a crew for dismantling and assembly, I've messaged you 👍",
  'الستايل': 'Style', 'أي موديل': 'Any model', 'أقل من 150 ألف': 'Under 150k km', 'أقل من 100 ألف': 'Under 100k km', 'أقل من 200 ألف': 'Under 200k km', 'أي ممشى': 'Any mileage',
  'نوع المشكلة': 'Problem type', 'تسريب': 'Leak', 'انسداد': 'Blockage', 'سخان': 'Water heater', 'تركيب أدوات صحية': 'Fixture installation', 'الوقت المناسب': 'Preferred time',
  'الصباح': 'Morning', 'العصر': 'Afternoon', 'المساء': 'Evening', 'أي وقت': 'Any time', 'النقل إلى حي': 'Moving to', 'حجم العفش': 'Load size', '3 غرف': '3 rooms', 'غرفة': '1 room', 'غرفتين': '2 rooms',
  'الدور': 'Floor', 'بدون مصعد': 'No elevator', 'فيه مصعد': 'Has elevator', 'أرضي': 'Ground floor', 'فك وتركيب': 'Dismantle & assemble', 'أبي فك وتركيب': 'Dismantle & assemble', 'نقل بس': 'Moving only',
  'الجهاز': 'Device', 'جوال': 'Phone', 'لابتوب': 'Laptop', 'تلفزيون': 'TV', 'جهاز منزلي': 'Home appliance', 'الماركة والموديل': 'Brand & model', 'آيفون 13': 'iPhone 13', 'مثال: آيفون 13': 'e.g. iPhone 13',
  'المادة': 'Subject', 'رياضيات': 'Math', 'إنجليزي': 'English', 'علوم': 'Science', 'لغتي': 'Arabic', 'مادة ثانية': 'Other subject', 'المرحلة': 'Level', 'ابتدائي': 'Elementary', 'متوسط': 'Middle school', 'ثانوي': 'High school', 'جامعة': 'University',
  'طريقة الدرس': 'Lesson type', 'حضوري': 'In person', 'أونلاين': 'Online', 'أي واحد': 'Either',
  'تفاصيل تساعد اللي عندهم يردون عليك بدقة': 'Details that help people reply accurately', 'أي شركة': 'Any brand', 'أي نوع': 'Any type', 'من أي سنة': 'From any year', 'لأي سنة': 'To any year', 'إلى': 'to',
  'موديل محدد': 'Specific model', 'أكثر من موديل': 'Several models', 'اختر الموديل': 'Pick the model', 'اختر كل الموديلات اللي تناسبك': 'Pick every model that works for you', 'تقدر تختار أكثر من واحد': 'You can pick more than one',
  'صحة البطارية': 'Battery health', 'أي نسبة': 'Any', 'فوق 80٪': 'Above 80%', 'فوق 85٪': 'Above 85%', 'فوق 90٪': 'Above 90%', 'العلبة والأوراق': 'Box & papers', 'مو مهم': "Doesn't matter", 'لازم تكون معها': 'Must be included',
  'اللون المفضل': 'Preferred color', 'مثال: بيج أو رمادي': 'e.g. beige or grey', 'نوع الشغل': 'Job type', 'عطل كهربائي': 'Electrical fault', 'تركيب إنارة': 'Lighting installation', 'أفياش ومفاتيح': 'Sockets & switches', 'طبلون': 'Breaker panel',
  'تعبئة فريون': 'Refrigerant refill', 'صيانة عطل': 'Repair a fault', 'تركيب': 'Installation', 'نوع المكيف': 'AC type', 'سبليت': 'Split', 'شباك': 'Window', 'مركزي': 'Central', 'عدد المكيفات': 'Number of units',
  'مكيف واحد': '1 unit', 'مكيفين': '2 units', '3 مكيفات': '3 units', '4 وأكثر': '4 or more', 'اختر الحي': 'Choose a neighborhood', 'المكان': 'Place', 'شقة': 'Apartment', 'فيلا': 'Villa', 'مجلس': 'Majlis', 'مكتب': 'Office',
  'المطلوب': 'Needed', 'تنظيف شامل': 'Deep cleaning', 'كنب وسجاد': 'Sofas & carpets', 'خزانات': 'Water tanks', 'المواقع تقريبية على مستوى الحي — ما نعرض مكان أحد بالضبط': "Locations are approximate, neighborhood-level — we never show anyone's exact spot",
  'لحماية خصوصيتك لا تكتب رقمك في التعليقات — استخدم المحادثة 🙏': "For your privacy, don't post your number in comments — use chat 🙏", 'تم حذف تعليقك': 'Your comment was deleted', 'عشان تتفاعل': 'to react', 'حذف': 'Delete',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^(\d{4}) وأحدث$/, m => `${m[1]} or newer`]);
EN_RULES.push([/^(\d{4}) وأقدم$/, m => `${m[1]} or older`]);
EN_RULES.push([/^@(\S+) هلا والله، الطلب للحين قائم 👍 إذا عندك راسلني بالخاص$/, m => `@${m[1]} Hi! The request is still open 👍 If you have it, message me privately`]);

/* v3.2 — light safety */
Object.entries({
  '🔒 كود التحقق خاص فيك — لا ترسله لأحد، حتى لو قال إنه من سوق': "🔒 Your verification code is yours alone — don't send it to anyone, even if they say they're from Souq",
  '💡 قبل ما تسلّم، تأكد إن المبلغ وصل حسابك — صورة التحويل لحالها ما تكفي': '💡 Before handing over, make sure the money reached your account — a transfer screenshot alone is not enough',
  '💡 نصيحة سريعة: عاين الغرض قبل أي تحويل أو عربون': '💡 Quick tip: inspect the item before any transfer or deposit',
  'التعليقات يشوفها الكل — الرقم أرسله بالمحادثة 🙏': 'Comments are public — send your number in chat 🙏',
  'هذا الاسم محجوز — اختر اسم ثاني 🙏': 'This name is reserved — please choose another 🙏',
}).forEach(([k, v]) => EN_DICT.set(k, v));

/* v3.3 — phone visibility in comments */
Object.entries({
  '📞 تعليقك فيه رقم جوال': '📞 Your comment has a phone number', 'مين تبي يشوفه؟': 'Who should see it?',
  'صاحب الإعلان بس': 'Listing owner only', 'صاحب الطلب بس': 'Requester only', 'الباقين يشوفون «تعليق خاص»': 'Others see “private comment”',
  'قلها بصوتك، وينزل إعلانك': 'Say it, and your ad is ready', 'تكلّم عن اللي تبي تبيعه، وسوق يكتب الإعلان لك. راجعه وانشره.': 'Talk about what you want to sell and Souq writes the ad for you. Check it, then post it.', 'أعلن بالصوت': 'Post by voice', 'أفضل الصفقات': 'Best deals',
  'نجهّز الصورة…': 'Preparing the photo…', 'انقطع النت — ما فيه تحديث لين يرجع': "You're offline — nothing updates until you're back", 'رجع النت': 'Back online', 'ما قدرنا نقرأ الصورة — جرّب صورة ثانية': "Couldn't read the photo — try another one", 'أي أحد يفتح الصفحة يشوف رقمك': 'Anyone who opens the page sees your number', '🔒 خاص': '🔒 Private',
  '🔒 تعليقك خاص — ما يشوفه غير صاحبها': '🔒 Your comment is private — only the owner can see it',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^🔒 تعليق خاص من (.+) — يظهر لصاحب (الإعلان|الطلب) بس$/, m => `🔒 Private comment from ${T(m[1])} — visible to the ${m[2] === 'الإعلان' ? 'listing owner' : 'requester'} only`]);

/* v3.4 — comment controls + Wanted page toolbar */
Object.entries({
  'ترتيب الطلبات': 'Sort requests', 'اختر كيف تبي تشوف الطلبات': 'Choose how to see requests',
  'آخر الطلبات المنشورة': 'Most recently posted', 'الأقرب لحيّك': 'Closest to your area',
  'الأعلى ميزانية': 'Highest budget', 'اللي ميزانيتهم أكبر أول': 'Bigger budgets first',
  'الأقل ردود': 'Fewest replies', 'فرصتك أكبر إنك أول واحد يرد': 'Better chance to be the first to reply',
  'ناس يدوّرون على أغراض أو يحتاجون خدمات — إذا عندك، رد عليهم مباشرة.': 'People looking for items or needing services — if you have it, reply directly.',
  'ما فيه طلبات بهذا الفلتر': 'No requests match this filter', 'اعرض كل الطلبات': 'Show all requests',
  'خيارات التعليق': 'Comment options', 'تعليقك': 'Your comment',
  'التعليقات يشوفها الكل — ولو كتبت رقمك تقدر تخليه لصاحب الطلب بس': 'Comments are public — if you add your number you can keep it for the requester only',
  '🔒 الرقم لك بس': '🔒 Number visible to you only', '(معدّل)': '(edited)', '📌 مثبّت': '📌 Pinned',
  'تعديل التعليق': 'Edit comment', 'خلّ الرقم يظهر للكل': 'Show the number to everyone',
  'تثبيت أعلى التعليقات': 'Pin to top', 'إلغاء التثبيت': 'Unpin', 'مثلاً لرد مهم يشوفه الكل أول': 'e.g. an important reply everyone sees first',
  'حذف التعليق': 'Delete comment', 'بلاغ عن التعليق': 'Report comment', 'مسيء أو احتيال أو إزعاج': 'Abusive, scam or spam',
  'وصلنا بلاغك 🙏 بنراجعه': 'Report received 🙏 we\'ll review it', 'تم حذف التعليق': 'Comment deleted',
  '✅ تم تعديل تعليقك': '✅ Your comment was updated', '🌐 رقمك صار يظهر للكل': '🌐 Your number is now visible to everyone',
  '🔒 رقمك صار خاص': '🔒 Your number is now private', '📌 ثبّتنا التعليق': '📌 Comment pinned', 'ألغينا التثبيت': 'Unpinned',
  '🔒 رقم خاص': '🔒 private number', '🔒 نشرنا تعليقك — رقمك ما يشوفه غير صاحبها': '🔒 Comment posted — only the owner sees your number',
  'تعليقك يظهر للكل — بس الرقم مين يشوفه؟': 'Your comment is public — who should see the number?',
  'الباقين يشوفون تعليقك بدون الرقم': 'Others see your comment without the number', 'الرقم للكل': 'Number for everyone',
  '📞 تعليقك فيه رقم جوال': '📞 Your comment has a phone number', 'حفظ': 'Save',
  'خلّ الرقم لصاحب الطلب بس': 'Keep the number for the requester only', 'خلّ الرقم لصاحب الإعلان بس': 'Keep the number for the listing owner only',
  'الرقم لـصاحب الطلب بس': 'Number for the requester only', 'الرقم لـصاحب الإعلان بس': 'Number for the listing owner only',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^(\d+) طلب$/, m => `${m[1]} request${m[1] === '1' ? '' : 's'}`]);
EN_RULES.push([/^تعليق (.+)$/, m => `${T(m[1])}'s comment`]);

/* v3.5 — assistant photo search, private-number badge */
Object.entries({
  'اكتب وش تبي أو أرسلها كذا — أدوّر لك على شي يشبهها': 'Add a note or just send it — I\'ll look for something similar',
  'شيل الصورة': 'Remove photo', 'أرفق صورة': 'Attach a photo', 'مثلاً: دوّر لي زي هذا (اختياري)': 'e.g. find me one like this (optional)',
  'وش هو بالضبط؟': 'What is it exactly?', 'كل الإعلانات المشابهة': 'All similar listings',
  'ما لقيت إعلانات تشبه صورتك حالياً 😕 اضغط 🎯 «نبّهني إذا نزل» وأبلغك أول ما ينزل شي قريب.': 'No listings look like your photo right now 😕 Tap 🎯 “Alert me” and I\'ll tell you when something similar is posted.',
  'ما قدرت أقرأ الصورة 😅 جرّب صورة ثانية بصيغة JPG أو PNG.': 'I couldn\'t read the photo 😅 Try another JPG or PNG.',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_RULES.push([/^هذي أقرب (.+?) تشبه صورتك 👇(?: يبان لي إنها من قسم «(.+?)»\.)? أقارن بالألوان والشكل، فلو كتبت اسم الغرض مع الصورة تطلع النتائج أدق\.$/,
  m => `Here are the ${({ "خيار واحد": "1 option", "خيارين": "2 options" })[m[1]] || m[1].replace(/ خيارات?$/, " options")} closest to your photo 👇${m[2] ? ` Looks like it's in “${T(m[2])}”.` : ''} I compare colors and shape — add the item name for sharper results.`]);

/* v3.6 — paste your ad, bump confirms availability */
Object.entries({
  'عندك إعلان جاهز في مكان ثاني؟': 'Already listed it somewhere else?',
  'الصقه هنا مع صوره، ونعبّي لك كل شي بثواني': 'Paste it here with the photos — we fill everything in seconds',
  'الصق إعلانك': 'Paste your ad',
  'انسخ نص إعلانك من أي تطبيق أو موقع والصقه هنا — نطلع منه العنوان والقسم والسعر والحي والحالة.': 'Copy your ad text from any app or site and paste it here — we pull out the title, category, price, area and condition.',
  '📋 الصق من الحافظة': '📋 Paste from clipboard', 'أضف الصور': 'Add photos',
  'لو فيه رقم جوال بالنص نشيله، وتختار أنت طريقة التواصل.': 'Any phone number in the text is removed — you choose how buyers contact you.',
  '✨ عبّي الإعلان': '✨ Fill my listing',
  'الحافظة فاضية — انسخ إعلانك أول': 'Clipboard is empty — copy your ad first',
  'اضغط مطوّل داخل المربع واختر «لصق»': 'Long-press inside the box and choose “Paste”',
  'الصق نص الإعلان أول': 'Paste the ad text first',
  '⬆️ إعلانك صار أول القائمة — وتأكّد توفره اليوم ✓': '⬆️ Your listing is back on top — and confirmed available today ✓',
}).forEach(([k, v]) => EN_DICT.set(k, v));
EN_DICT.set('مثلاً: آيفون 14 برو 256 بنفسجي نظيف جداً بطارية 90% السعر 2900 في النرجس قابل للتفاوض', 'e.g. iPhone 14 Pro 256 purple, very clean, battery 90%, price 2900 in An Narjis, negotiable');

/* v3.7 — all cities, more categories, new sample listings */
(() => {
  const places = {
    'جدة': 'Jeddah', 'مكة': 'Makkah', 'المدينة': 'Madinah', 'الدمام': 'Dammam', 'الخبر': 'Khobar', 'الأحساء': 'Al Ahsa', 'الجبيل': 'Jubail',
    'الطائف': 'Taif', 'أبها': 'Abha', 'خميس مشيط': 'Khamis Mushait', 'تبوك': 'Tabuk', 'بريدة': 'Buraidah', 'عنيزة': 'Unaizah', 'حائل': 'Hail',
    'جازان': 'Jazan', 'نجران': 'Najran', 'ينبع': 'Yanbu', 'الخرج': 'Al Kharj', 'الباحة': 'Al Baha', 'الجوف': 'Al Jouf', 'عرعر': 'Arar',
  };
  const hoods = {
    'الحمراء': 'Al Hamra', 'الشاطئ': 'Ash Shati', 'الصفا': 'As Safa', 'النعيم': 'An Naeem', 'السلامة': 'As Salamah', 'المروة': 'Al Marwah', 'أبحر الشمالية': 'North Obhur', 'الزهراء': 'Az Zahra', 'البوادي': 'Al Bawadi', 'الرحاب': 'Ar Rehab',
    'العزيزية': 'Al Aziziyah', 'الشوقية': 'Ash Shawqiyah', 'العوالي': 'Al Awali', 'النسيم': 'An Naseem', 'الزاهر': 'Az Zaher', 'الششة': 'Ash Shisha',
    'قباء': 'Quba', 'العيون': 'Al Uyun', 'شوران': 'Shuran', 'الحرة الشرقية': 'Eastern Harrah', 'سلطانة': 'Sultanah', 'الدفاع': 'Ad Difa',
    'الشاطئ الغربي': 'West Shati', 'الفيصلية': 'Al Faisaliyah', 'النور': 'An Noor', 'الجلوية': 'Al Jalawiyah', 'المزروعية': 'Al Mazruiyah', 'الفيحاء': 'Al Fayha',
    'العقربية': 'Al Aqrabiyah', 'الراكة': 'Ar Rakah', 'الثقبة': 'Ath Thuqbah', 'الحزام الذهبي': 'Golden Belt', 'الخبر الشمالية': 'North Khobar', 'الجسر': 'Al Jisr',
    'المبرز': 'Al Mubarraz', 'الهفوف': 'Al Hofuf', 'محاسن': 'Mahasin', 'المزروع': 'Al Mazrua', 'الفناتير': 'Al Fanateer', 'الدفي': 'Ad Dafi', 'جلمودة': 'Jalmudah',
    'الحوية': 'Al Hawiyah', 'شهار': 'Shihar', 'الشفا': 'Ash Shafa', 'القمرية': 'Al Qamariyah', 'الوشحاء': 'Al Washha',
    'المنسك': 'Al Mansak', 'الخالدية': 'Al Khalidiyah', 'السد': 'As Sadd', 'المفتاحة': 'Al Muftaha', 'الراقي': 'Ar Raqi', 'ضمك': 'Dhamak', 'الموسى': 'Al Mousa',
    'المصيف': 'Al Masif', 'الأخضر': 'Al Akhdar', 'المروج الشمالي': 'North Muruj', 'الإسكان': 'Al Iskan', 'الريان': 'Ar Rayyan', 'الخليج': 'Al Khaleej', 'النقع': 'An Naqa',
    'الشبيلي': 'Ash Shubaili', 'الفاخرية': 'Al Fakhiriyah', 'المنتزه': 'Al Muntazah', 'النقرة': 'An Nuqrah', 'الزبارة': 'Az Zubarah',
    'الروابي': 'Ar Rawabi', 'السويس': 'As Suways', 'المطار': 'Al Matar', 'الفهد': 'Al Fahd', 'الضيافة': 'Ad Diyafah', 'أبا السعود': 'Aba As Saud',
    'الصريف': 'As Sarif', 'السميري': 'As Sumairi', 'ينبع الصناعية': 'Yanbu Industrial', 'السيح': 'As Sih', 'الخزامى': 'Al Khuzama',
    'الحاوية': 'Al Hawiyah (Baha)', 'شهبة': 'Shahbah', 'سكاكا': 'Sakaka', 'دومة الجندل': 'Dumat Al Jandal', 'المساعدية': 'Al Musaadiyah', 'الناصرية': 'An Nasiriyah',
  };
  Object.assign(window.HOODS_EN, hoods);
  [places, hoods].forEach(o => Object.entries(o).forEach(([k, v]) => EN_NOUNS.set(k, v)));
  Object.entries({
    'عقارات': 'Real estate', 'إلكترونيات': 'Electronics', 'أجهزة منزلية': 'Home appliances', 'ألعاب فيديو': 'Video games', 'قطع غيار': 'Car parts',
    'حيوانات ومواشي': 'Animals & livestock', 'أزياء وعطور': 'Fashion & perfumes', 'مستلزمات أطفال': 'Kids & baby', 'رياضة وكشتات': 'Sports & camping', 'رياضة ورحلات': 'Sports & outdoors', 'معدات': 'Equipment', 'أخرى': 'Other',
  }).forEach(([k, v]) => EN_NOUNS.set(k, v));
  Object.entries({
    'اختر المدينة': 'City', 'كل المدن': 'All cities', 'أو اختر مدينتك وحيّك': 'Or pick your city and district',
    'ابحث عن حي أو مدينة… (مثلاً: حطين، جدة)': 'Search a district or city… (e.g. Hittin, Jeddah)',
    'اختر المدينة والحي — يظهر للناس اسم الحي بس': 'Pick the city and district — people only see the district name',
    'ما لقينا حي مسجّل قريب منك — اختر حيّك يدوياً 🙏': "We couldn't find a listed district near you — pick yours manually 🙏",
    // sample listings
    'شقة للإيجار 3 غرف وصالة — دور ثاني': 'Apartment for rent, 3 bedrooms + living room — 2nd floor',
    'شقة نظيفة في عمارة جديدة، 3 غرف نوم وصالة ومطبخ راكب و2 دورة مياه. الإيجار سنوي يدفع على دفعتين. قريبة من الخدمات.': 'Clean apartment in a new building: 3 bedrooms, living room, fitted kitchen and 2 bathrooms. Yearly rent paid in two installments. Close to services.',
    'فيلا درج داخلي مع ملحق — للبيع': 'Villa with internal stairs and annex — for sale',
    'مساحة 375م، شارع 15 جنوبي، مع ملحق خارجي ومسبح صغير. الصك إلكتروني وجاهزة للإفراغ.': '375 m², south-facing 15 m street, outdoor annex and small pool. Electronic deed, ready for transfer.',
    'استراحة للإيجار اليومي — مسبح وملعب': 'Rest house for daily rent — pool and pitch',
    'مجلس رجال ومجلس نساء، مسبح بفلتر، ملعب صناعي وجلسات خارجية. السعر لليلة في أيام الأسبوع.': "Men's and women's majlis, filtered pool, artificial pitch and outdoor seating. Price per weekday night.",
    'ماك بوك برو 14 M3 — 16 رام 512': 'MacBook Pro 14 M3 — 16GB RAM, 512GB',
    'دورات البطارية 61، معه الشاحن والكرتون. استخدام مكتبي خفيف وما فيه أي خدوش.': '61 battery cycles, with charger and box. Light office use, no scratches.',
    'شاشة سامسونج 65 بوصة 4K سمارت': 'Samsung 65" 4K smart TV',
    'موديل 2023 مع الريموت والقاعدة. السبب: ركّبت شاشة أكبر.': '2023 model with remote and stand. Selling because I got a bigger one.',
    'كاميرا كانون R6 مع عدسة 24-105': 'Canon R6 camera with 24-105 lens',
    'عدد الشتر 18 ألف، مع بطاريتين وشنطة. نظيفة جداً.': '18k shutter count, two batteries and a bag. Very clean.',
    'سماعات ايربودز برو 2 — جديدة مغلفة': 'AirPods Pro 2 — new, sealed',
    'هدية وما احتجتها، مغلفة بالكرتون مع الفاتورة.': "A gift I didn't need, sealed in box with receipt.",
    'ثلاجة إل جي بابين 24 قدم — انفرتر': 'LG two-door fridge 24 ft — inverter',
    'استخدام سنة ونص، تبريد ممتاز وموفرة للكهرباء. البيع بسبب النقل.': 'Used 1.5 years, cools great and saves power. Selling because of a move.',
    'غسالة سامسونج أوتوماتيك 9 كيلو': 'Samsung automatic washer 9 kg',
    'شغالة 100% بدون أي مشاكل، فيها خدش بسيط من الجنب.': 'Works 100% with no issues, small scratch on the side.',
    'مكيف سبليت جري 24 ألف وحدة — حار بارد': 'Gree split AC 24k BTU — hot & cold',
    'مستعمل صيف واحد، مع الريموت. يحتاج فك وتركيب على حساب المشتري.': 'Used one summer, with remote. Buyer covers removal and installation.',
    'بلايستيشن 5 مع يدين و3 ألعاب': 'PlayStation 5 with two controllers and 3 games',
    'نسخة السي دي، معه يد أصلية ثانية وألعاب: فيفا، كول اوف ديوتي، سبايدر مان.': 'Disc edition, with a second original controller and games: FIFA, Call of Duty, Spider-Man.',
    'نينتندو سويتش OLED — أبيض': 'Nintendo Switch OLED — white',
    'مع ماريو كارت وزيلدا، والكرتون كامل.': 'With Mario Kart and Zelda, full box.',
    'جنوط لاندكروزر 20 بوصة مع كفرات': 'Land Cruiser 20" rims with tires',
    'جنوط وكالة مع كفرات ميشلان ممشى بسيط، أربع حبات.': 'Original dealer rims with low-mileage Michelin tires, set of four.',
    'شاشة أندرويد لكامري 2015-2017': 'Android screen for Camry 2015–2017',
    'تدعم كاربلاي وأندرويد أوتو، مع الإطار والأسلاك.': 'Supports CarPlay and Android Auto, with frame and wiring.',
    'طلي نعيمي عمر 8 شهور': 'Naimi lamb, 8 months old',
    'طلي سمين ومربى على الشعير والبرسيم، سليم من العيوب.': 'Well-fed lamb raised on barley and alfalfa, no defects.',
    'قطة شيرازي أنثى — مطعمة': 'Female Persian cat — vaccinated',
    'عمرها 4 شهور، أليفة ومتعودة على الرمل، معها جوازها والتطعيمات.': '4 months old, friendly and litter-trained, with passport and vaccinations.',
    'حاشي مجهم عمر سنتين': 'Mujaham young camel, 2 years old',
    'حاشي مجهم سليم، مناسب للتربية أو الذبح.': 'Healthy Mujaham camel, good for breeding or slaughter.',
    'عطر توم فورد عود وود 100 مل': 'Tom Ford Oud Wood perfume 100 ml',
    'أصلي من الوكيل، مغلف. أقدر أرسل الفاتورة.': 'Original from the dealer, sealed. I can send the receipt.',
    'شنطة كوتش أصلية — بني': 'Original Coach bag — brown',
    'استخدام مرتين، مع الكيس والكرت.': 'Used twice, with dust bag and card.',
    'عربية أطفال ماماز آند باباز مع كرسي سيارة': 'Mamas & Papas stroller with car seat',
    'نظيفة جداً، تنطوي بسهولة، مع غطاء المطر.': 'Very clean, folds easily, with rain cover.',
    'سيارة كهربائية للأطفال — ريموت': "Kids' electric car — remote control",
    'البطارية تحتاج شحن ساعة وتكفي ساعتين لعب.': 'Battery charges in an hour and lasts two hours of play.',
    'سير مشي كهربائي — يتحمل 120 كيلو': 'Electric treadmill — up to 120 kg',
    'استخدام خفيف، ينطوي ويوفر مساحة.': 'Lightly used, folds to save space.',
    'عدة كشتة كاملة — خيمة وكراسي وشواية': 'Full camping kit — tent, chairs and grill',
    'خيمة 4×4، 6 كراسي، شواية فحم، مطبخ متنقل وإضاءة.': '4×4 tent, 6 chairs, charcoal grill, portable kitchen and lighting.',
    'دباب ياماها رابتر 700 — 2021': 'Yamaha Raptor 700 ATV — 2021',
    'نظيف جداً مع استمارة، صيانة دورية.': 'Very clean with registration, regularly serviced.',
    'مولد كهرباء هوندا 7 كيلو': 'Honda 7 kW generator',
    'ساعات تشغيل قليلة، يشتغل من أول ضغطة.': 'Low running hours, starts first time.',
    'عدة نجارة كاملة — منشار ودريل وصاروخ': 'Full carpentry tool set — saw, drill and grinder',
    'ماركة ديوالت وبوش، كلها شغالة.': 'DeWalt and Bosch, all working.',
    'مجموعة كتب روايات عربية — 40 كتاب': 'Arabic novels collection — 40 books',
    'روايات ومجموعات قصصية بحالة ممتازة.': 'Novels and short-story collections in excellent condition.',
    'هايلكس 2022 غمارتين — ممشى 60 ألف': 'Hilux 2022 double cab — 60k km',
    'فل كامل دبل، بدون حوادث، صيانة الوكالة.': 'Fully loaded 4x4, no accidents, dealer-serviced.',
    'هيونداي سوناتا 2020 — نظيفة': 'Hyundai Sonata 2020 — clean',
    'ممشى 110 ألف، كل الصيانات عند الوكالة، بدون رش.': '110k km, all services at the dealer, original paint.',
    'آيفون 15 — 128 جيجا أزرق': 'iPhone 15 — 128GB blue',
    'البطارية 93%، مع كفر وشاحن.': 'Battery 93%, with case and charger.',
    'سامسونج جالكسي A55 — جديد': 'Samsung Galaxy A55 — new',
    'جديد مغلف بالضمان.': 'New, sealed, with warranty.',
    'مجلس عربي مودرن 12 متر': 'Modern Arabic majlis, 12 m',
    'مجلس مع مساند وطاولات، استخدام سنة.': 'Majlis with cushions and tables, used one year.',
    'ساعة كاسيو إديفيس — كرونو': 'Casio Edifice chronograph watch',
    'نظيفة مع العلبة.': 'Clean, with box.',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  Object.entries({
    'مكتب الديار العقاري': 'Al Diyar Real Estate', 'استراحات الواحة': 'Al Waha Rest Houses', 'عبدالله الغامدي': 'Abdullah Al-Ghamdi', 'مصور مكة': 'Makkah Photographer',
    'أم فهد': 'Umm Fahad', 'نواف': 'Nawaf', 'سعد': 'Saad', 'بدر': 'Badr', 'يزن': 'Yazan', 'تشليح القصيم': 'Qassim Scrapyard', 'محل الصوتيات': 'Car Audio Shop',
    'أبو مشعل': 'Abu Mishal', 'مزرعة حائل': 'Hail Farm', 'أم ريان': 'Umm Rayan', 'خالد': 'Khalid', 'هشام': 'Hisham', 'أبو عبدالعزيز': 'Abu Abdulaziz',
    'فهد الثبيتي': 'Fahad Al-Thubaiti', 'مؤسسة البناء': 'Al Binaa Est.', 'أبو علي': 'Abu Ali', 'معرض القصيم': 'Qassim Motors', 'أبو سلطان': 'Abu Sultan',
    'حسن': 'Hassan', 'مازن': 'Mazen',
  }).forEach(([k, v]) => EN_NOUNS.set(k, v));
  EN_RULES.push([/^(\d+) إعلان في (.+) · أقربها على بعد (\d+) كم$/, m => `${m[1]} listing${m[1] === '1' ? '' : 's'} in ${noun(m[2])} · nearest is ${m[3]} km away`]);
  EN_RULES.push([/^أقرب إعلان لك على بعد (\d+) كم$/, m => `The nearest listing is ${m[1]} km away`]);
  EN_RULES.push([/^ما لقينا حي أو مدينة باسم «(.+)»$/, m => `No district or city called “${m[1]}”`]);
  EN_RULES.push([/^📍 (.+)$/, m => (EN_NOUNS.has(m[1]) ? `📍 ${EN_NOUNS.get(m[1])}` : null)]);
})();
/* v3.7 — English search words for cities, new districts and categories */
(() => {
  const Q = (re, ar) => EN_QUERY.unshift([re, ` ${ar} `]);
  const words = [
    [/\b(apartments?|flats?)\b/g, 'شقه'], [/\bvillas?\b/g, 'فيلا'], [/\b(land|plot)\b/g, 'ارض'], [/\bfor rent|rent(al)?\b/g, 'للايجار'], [/\brest ?house\b/g, 'استراحه'],
    [/\b(laptops?|macbook)\b/g, 'لابتوب'], [/\b(tvs?|television)\b/g, 'تلفزيون'], [/\bcameras?\b/g, 'كاميرا'], [/\bairpods\b/g, 'ايربودز'], [/\b(headphones|earbuds)\b/g, 'سماعات'], [/\bipad\b/g, 'ايباد'],
    [/\b(fridges?|refrigerators?)\b/g, 'ثلاجه'], [/\bwashing machines?|washers?\b/g, 'غساله'], [/\b(ac|air ?conditioners?)\b/g, 'مكيف'], [/\bmicrowaves?\b/g, 'ميكرويف'],
    [/\b(playstation|ps5|ps4)\b/g, 'بلايستيشن'], [/\bxbox\b/g, 'اكس بوكس'], [/\b(nintendo|switch)\b/g, 'سويتش'],
    [/\b(rims?|wheels?)\b/g, 'جنوط'], [/\btires?|tyres?\b/g, 'كفرات'], [/\b(car )?parts\b/g, 'قطع غيار'],
    [/\b(sheep|lambs?)\b/g, 'غنم'], [/\bcamels?\b/g, 'حاشي'], [/\bhorses?\b/g, 'حصان'], [/\bcats?\b/g, 'قطه'], [/\bdogs?\b/g, 'كلب'], [/\bbirds?|parrots?\b/g, 'طيور'],
    [/\b(perfumes?|fragrances?|oud)\b/g, 'عطر'], [/\b(bags?|handbags?)\b/g, 'شنطه'], [/\b(abaya|abayas)\b/g, 'عبايه'],
    [/\b(strollers?|prams?)\b/g, 'عربيه اطفال'], [/\b(kids|baby|toys?)\b/g, 'للاطفال'],
    [/\b(bikes?|bicycles?)\b/g, 'دراجه'], [/\b(atv|quad)\b/g, 'دباب'], [/\btreadmills?\b/g, 'سير مشي'], [/\b(tents?|camping)\b/g, 'خيمه'],
    [/\bgenerators?\b/g, 'مولد'], [/\b(tools?|drill)\b/g, 'دريل'], [/\b(excavators?|equipment)\b/g, 'معدات'],
  ];
  const cityEn = { 'جدة': 'jedd?ah', 'مكة': 'mecca|makkah', 'المدينة': 'madinah|medina', 'الدمام': 'dammam', 'الخبر': 'khobar', 'الأحساء': 'al ?ahsa|hofuf', 'الجبيل': 'jubail',
    'الطائف': 'taif', 'أبها': 'abha', 'خميس مشيط': 'khamis(?: mushait)?', 'تبوك': 'tabuk', 'بريدة': 'buraid?ah', 'عنيزة': 'unaizah', 'حائل': 'hail', 'جازان': 'jazan|jizan',
    'نجران': 'najran', 'ينبع': 'yanbu', 'الخرج': 'kharj', 'الباحة': 'baha', 'الجوف': 'jouf', 'عرعر': 'arar', 'الرياض': 'riyadh' };
  for (const [ar, en] of Object.entries(cityEn)) Q(new RegExp(`\\b(?:al[\\s-]?)?(?:${en})\\b`, 'g'), ar);
  words.forEach(([re, ar]) => Q(re, ar));
  window.addEventListener('DOMContentLoaded', () => Object.entries(HOODS_EN).filter(([ar]) => HOODS[ar] && HOODS[ar].city !== 'الرياض').forEach(([ar, en]) => {
    const core = en.toLowerCase().replace(/ \(.*\)$/, '').replace(/^(al|an|as|ar|ad|ash|az|ath)\s+/, '');
    Q(new RegExp(`\\b(?:(?:al|an|as|ar|ad|ash|az|ath)[\\s-]?)?${core.replace(/\s+/g, '[\\s-]?')}\\b(?:\\s+district)?`, 'g'), ar);
  }));
})();
/* v3.8 — dates & listing page */
(() => {
  EN_RULES.push([/^منذ أسبوع$/, () => '1w ago'], [/^منذ أسبوعين$/, () => '2w ago'], [/^منذ (\d+) أسابيع$/, m => `${m[1]}w ago`],
    [/^منذ شهر$/, () => '1mo ago'], [/^منذ شهرين$/, () => '2mo ago'], [/^منذ (\d+) (?:شهور|شهر)$/, m => `${m[1]}mo ago`],
    [/^منذ سنة$/, () => '1y ago'], [/^منذ سنتين$/, () => '2y ago'], [/^منذ (\d+) سنوات$/, m => `${m[1]}y ago`],
    [/^نُشر (.+)$/, m => `Posted ${T(m[1])}`], [/^حُدّث (.+)$/, m => `Bumped ${T(m[1])}`]);
  Object.entries({ 'الصور': 'Photos', 'تاريخ النشر': 'Posted', 'أي وقت': 'Any time', 'آخر 24 ساعة': 'Last 24 hours', 'آخر أسبوع': 'Last week',
    'آخر شهر': 'Last month', 'آخر 3 شهور': 'Last 3 months', 'آخر 6 شهور': 'Last 6 months', '· حُدّث': '· bumped', 'تكبير الصورة': 'Zoom photo', 'الأحدث نشراً': 'Newest posted', 'يوازن بين السعر والقرب والتوفر': 'Balances price, distance and availability', 'آخر الإعلانات المنشورة أو المحدّثة': 'Latest posted or bumped', 'حسب تاريخ النشر الأصلي — التحديث ما يقدّمها': 'By original post date — bumping doesn’t move them up' }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^🗓️ (.+)$/, m => `🗓️ ${T(m[1])}`]);
})();

/* v3.9 — review, edit, sold & commission, compare search, filter search */
(() => {
  Object.entries({
    'الكل (الأنسب)': 'All (best match)', 'المدينة والحي': 'City & district', 'كل المدن والأحياء': 'All cities & districts',
    'اكتب اسم المدينة أو الحي… (مثلاً: جدة، النرجس)': 'Type a city or district… (e.g. Jeddah, An Narjis)', 'ابحث عن قسم… (مثلاً: عقار، ألعاب)': 'Search a category… (e.g. real estate, games)',
    'ما فيه قسم بهالاسم': 'No category with that name', 'ما لقينا مدينة أو حي بهالاسم': 'No city or district with that name',
    'رد على التعليق': 'Reply to comment', 'نسخ نص التعليق': 'Copy comment text', '📋 نسخنا التعليق': '📋 Comment copied', 'تعذّر النسخ': 'Couldn’t copy',
    '👀 راجع إعلانك قبل النشر': '👀 Review your listing before posting', 'كذا بيشوفه الناس — تأكد إن كل شي صحيح': 'This is how people will see it — make sure everything is right',
    'بدون صور': 'No photos', 'رقم جوالك': 'Your phone number', 'يظهر للمشتري': 'Visible to buyers', 'مخفي — محادثة بس': 'Hidden — chat only',
    '✏️ أبي أعدّل': '✏️ Edit first', '🚀 انشر الإعلان': '🚀 Post listing', 'الموقع': 'Location',
    'تعديل الإعلان': 'Edit listing', 'عدّل اللي تبي — السعر، الصور، الوصف أو الحي — واضغط «حفظ التعديلات»': 'Change what you want — price, photos, description or district — then tap “Save changes”',
    '💾 حفظ التعديلات': '💾 Save changes', 'إلغاء التعديل': 'Cancel editing', '✏️ تعديل الإعلان': '✏️ Edit listing', 'السعر، الصور، الوصف…': 'price, photos, description…',
    'تلغي التعديل؟': 'Cancel editing?', 'إعلانك بيبقى مثل ما كان.': 'Your listing stays as it was.', 'إيه، ألغِ': 'Yes, cancel',
    '✅ حفظنا تعديلات إعلانك': '✅ Your changes are saved', '✅ حفظنا التعديل — ونبّهنا اللي حاطينه بالمفضلة إن السعر نزل': '✅ Saved — people who favorited it will see the lower price',
    'تراجع': 'Go back', 'بيتأرشف الإعلان ويختفي من البحث. تقدر ترجعه بعدين من «إعادة نشر».': 'The listing will be archived and hidden from search. You can bring it back later with “Relist”.',
    '✓ إيه، تم البيع': '✓ Yes, it’s sold', 'حذف التعليق؟': 'Delete comment?', 'ما تقدر ترجعه بعد الحذف.': 'You can’t undo this.', '🗑️ احذف': '🗑️ Delete',
    'حذف الطلب؟': 'Delete request?', 'بيختفي طلبك والعروض اللي وصلتك عليه، وما تقدر ترجعه.': 'Your request and its offers will be removed for good.', '🗑️ احذف الطلب': '🗑️ Delete request',
    'تقفل الطلب؟': 'Close the request?', 'معناها لقيت اللي تبيه — ما بتوصلك عروض جديدة. تقدر تفتحه بعدين.': 'It means you found what you wanted — no new offers will come. You can reopen it later.',
    '✓ إيه، لقيته': '✓ Yes, found it', 'حذف التنبيه؟': 'Delete alert?', 'ما بنبلغك إذا نزل إعلان يطابقه.': 'We won’t notify you about matching listings.',
    'مبروك البيع!': 'Congrats on the sale!', 'لمين بعته؟': 'Who did you sell it to?', '— قيّمه': '— rate them', 'بعته لشخص من خارج التطبيق': 'I sold it to someone outside the app', 'بعته خارج التطبيق': 'Sold outside the app', 'تم البيع — انتقل للأرشيف': 'Sold — moved to your archive', 'رجّعنا الإعلان — رجع يظهر في البحث': 'Ad restored — it shows in search again',
    'الإشعارات، الخصوصية، البيانات': 'Notifications, privacy, data', 'واجهتك مشكلة؟': 'Having a problem?', 'اختر نوعها أو اكتبها، وأرفق صورة لو تحب': 'Pick the kind or describe it, add a photo if you like', 'قل لنا وش صار، ونفتح لك تذكرة في محادثة الدعم ونرد عليك فيها.': 'Tell us what happened — we open a ticket in the support chat and reply there.', 'اكتب وش صار بالتفصيل…': 'Describe what happened…', 'أرفق صورة (اختياري)': 'Add a photo (optional)', 'غيّر الصورة': 'Change photo', 'إرسال للدعم': 'Send to support', 'اختر نوع المشكلة': 'Pick the kind of problem', 'اكتب وش صار، أو أرفق صورة': 'Describe what happened, or add a photo', 'إلغاء التذكرة': 'Cancel ticket', 'تم إلغاء التذكرة': 'Ticket cancelled', 'نقفل طلبك وما بنكمل عليه. تقدر تفتح طلب جديد أي وقت.': 'We close your request. You can open a new one any time.', 'إلغاء المتابعة': 'Unfollow', 'ما بتوصلك إعلاناته الجديدة، وتقدر ترجع تتابعه أي وقت.': 'You won’t get their new listings. You can follow again any time.', 'سب، شتم، أو تهديد': 'Insults or threats', 'ما صار بيننا بيع ولا محادثة': 'We never dealt or chatted', 'حساب وهمي أو منافس يبي يضرّك': 'A fake account or a competitor', 'رقم جوال، عنوان، أو اسم كامل': 'A phone number, address or full name', 'السعر أو تفاصيل الصفقة غلط': 'Wrong price or deal details',
    'اكتب سومك ويوصل للبائع، وهو يقرر.': 'Make your offer — it goes to the seller, who decides.', '✅ أرسلنا سومك للبائع': '✅ Your offer was sent to the seller', 'سومك يوصل للبائع وهو يقرر.': 'Your offer goes to the seller, who decides.',
    '🧮 حاسبة العمولة': '🧮 Commission calculator', 'بكم بعته؟': 'Sold for how much?', 'العمولة': 'Commission', '📋 نسخ مبلغ العمولة': '📋 Copy commission amount', 'تم': 'Done',
    'تمام 👍 سجّلنا إنك بعته خارج التطبيق': 'Got it 👍 marked as sold outside the app',
    'إعلانات مشابهة': 'Similar listings', 'الموقع تقريبي لحماية خصوصية البائع': "Approximate location, to protect the seller's privacy", 'موقع البائع كما حدده': 'Location as set by the seller', 'اعرض الموقع على الخريطة': 'Show the location on the map',
    'الردود والتقييمات وتنبيهات الإعلانات اللي تدوّر عليها': "Replies, reviews and alerts for what you're looking for", 'تنبيهات البحث': 'Search alerts', 'سوّ تنبيه ونبلغك أول ما ينزل اللي تدوّر عليه': "Set an alert and we'll tell you as soon as it's listed", 'تنبيه نشط — نبلغك أول ما ينزل اللي تبيه': "active — we'll tell you as soon as it's listed", 'كل التنبيهات': 'All notifications', 'جديدة': 'New', 'سابقة': 'Earlier', 'ما عندك تنبيهات للحين.': 'No notifications yet.', 'بنبلغك هنا بالردود والتقييمات والأسعار.': "Replies, reviews and price alerts will show up here.", 'مطلوب يطابق بحثك': 'Wanted requests matching your search', 'ناس يدوّرون على نفس الشي — إذا عندك، رد عليهم.': 'People are looking for the same thing — if you have it, reply.', 'اعرض كل الطلبات': 'Show all requests', 'ما فيه إعلانات أو طلبات هنا حالياً': 'No listings or requests here right now',
    'مقارنة الإعلانات': 'Compare listings', 'ابحث: آيفون 14، كامري 2020، كنب…': 'Search: iPhone 14, Camry 2020, sofa…', 'مشابهة وقريبة منك': 'Similar & near you', 'اقتراحات': 'Suggestions',
    'ما لقينا إعلان يطابق بحثك': 'No listing matches your search', 'ابحث عن أي إعلان تبي تقارنه': 'Search any listing to compare', '🟢 الأخضر = الأفضل في الصف': '🟢 Green = best in the row',
    'وصلت الحد: 3 إعلانات — شيل واحد عشان تضيف غيره': 'Limit reached: 3 listings — remove one to add another', 'مسح المقارنة': 'Clear comparison',
    'تمسح المقارنة؟': 'Clear the comparison?', 'بنشيل كل الإعلانات من المقارنة.': 'All listings will be removed from the comparison.', 'امسح': 'Clear', 'إزالة': 'Remove',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push(
    [/^تم بيع «(.+)»؟$/, m => `Sold “${T(m[1])}”?`],
    [/^«(.+)» انتقل للأرشيف واختفى من البحث\.$/, m => `“${T(m[1])}” moved to the archive and is hidden from search.`],
    [/^عمولة سوق 1% من سعر البيع — أمانة في ذمّة البائع$/, () => 'Souq commission: 1% of the sale price — on the seller’s honor'],
    [/^📋 نسخنا المبلغ: (.+) ر\.س$/, m => `📋 Copied: ${m[1]} SAR`],
    [/^＋ أضف إعلان للمقارنة$/, () => '＋ Add a listing to compare'],
    [/^📍 (.+) ✕$/, m => `📍 ${noun(m[1])} ✕`], [/^حي (.+) ✕$/, m => `${noun(m[1])} ✕`],
    [/^كل أحياء (.+)$/, m => `All districts in ${noun(m[1])}`],
  );
})();
(() => {
  Object.entries({ 'عمولة سوق': 'Souq commission', 'من سعر البيع — أمانة في ذمّة البائع': 'of the sale price — on the seller’s honor', 'ما فيه تعليقات — اسأل البائع 👋': 'No comments yet — ask the seller 👋', '↺ إعادة نشر الإعلان': '↺ Relist' }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^إعلانك «(.+)» طابق (\d+ )?(?:طلب تنبيه|طلبات تنبيه)$/, m => `Your listing “${T(m[1])}” matched ${m[2] ? m[2] + 'alerts' : 'an alert'}`],
    [/^🛒 (.+?) (?:في (.+?) )?is looking for “(.+)” up to$/, m => `🛒 ${noun(m[1])}${m[2] ? ' in ' + T(m[2]) : ''} is looking for “${T(m[3])}” up to`]);
})();

/* v4.0 */
(() => {
  Object.entries({
    'مستعمل': 'Used', 'سجّل دخولك عشان تعلّق': 'Log in to comment', 'تعديل الإعلان': 'Edit listing', 'طريقة التسعير': 'Pricing', 'سعر الشراء الأصلي': 'Original purchase price', 'السعر العادل': 'Fair price', 'الوصف': 'Description',
    'عندك إعلان ما كمّلته': 'You have an unfinished listing', 'عندك تعديل ما حفظته': 'You have unsaved edits', '✏️ كمّل إعلاني': '✏️ Continue my listing', '✏️ كمّل التعديل': '✏️ Continue editing',
    '🆕 ابدأ إعلان جديد': '🆕 Start a new listing', 'ألغِ التعديل': 'Discard edits', 'إعلان بدون عنوان': 'Untitled listing', 'إلغاء ومسح البيانات': 'Cancel and clear',
    'تلغي الإعلان؟': 'Cancel this listing?', 'بنمسح كل البيانات والصور اللي عبّيتها.': 'Everything you filled in, including photos, will be cleared.', '🗑️ إيه، امسح': '🗑️ Yes, clear',
    'مسحنا بيانات الإعلان': 'Listing data cleared', '🆕 بدينا إعلان جديد': '🆕 Started a new listing', 'ألغينا التعديل — إعلانك مثل ما كان': 'Edits discarded — your listing is unchanged',
    '＋ قارن': '＋ Compare', '＋ أضفه للمقارنة': '＋ Add to comparison', '↩ رجوع للمقارنة': '↩ Back to comparison', 'ما فيه إعلانات ثانية في هالقسم': 'No other listings in this category', 'شوف الإعلان': 'View listing',
    'عشان تتفاعل مع التعليقات': 'to react to comments', 'عشان ترد على التعليقات': 'to reply to comments', 'عشان تعدّل تعليقك': 'to edit your comment', 'عشان تحذف التعليق': 'to delete the comment',
    'عشان تثبّت التعليق': 'to pin the comment', 'عشان ترسل بلاغ': 'to send a report', 'عشان تشوف رقم البائع': 'to see the seller’s number', 'عشان تنشر طلبك': 'to post your request',
    'عشان تعدّل إعلانك': 'to edit your listing', 'عشان تقيّم': 'to rate', 'عشان تنشر إعلانك': 'to post your listing', 'عشان تعلّق': 'to comment', 'عشان تقدّم سومك': 'to make an offer', 'عشان تراسل': 'to send messages', 'عشان ترد على الطلب': 'to respond to the request',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^عندك (إعلان|إعلانين|\d+ إعلانات) في المقارنة — افتح المقارنة$/, m => `You have ${m[1] === 'إعلان' ? 'one listing' : m[1] === 'إعلانين' ? 'two listings' : m[1].replace(/\D/g, '') + ' listings'} in comparison — open it`],
    [/^تحتاج تسجيل دخول (.+)$/, m => `You need to log in ${EN_DICT.get(m[1]) || T(m[1])}`]);
})();
/* v4.1 */
(() => {
  Object.entries({
    'الأسئلة والتعليقات': 'Questions & comments', 'خيارات التعليق': 'Comment options', 'يحتاج تسجيل دخول': 'Requires login', 'اسأل عن الطلب أو علّق…': 'Ask about the request or comment…',
    'ما فيه تعليقات — اسأل صاحب الطلب أو علّق 👋': 'No comments yet — ask the requester 👋', '📷 الصور': '📷 Photos', '📝 العنوان والوصف': '📝 Title & description', '🏷️ القسم والتفاصيل': '🏷️ Category & details',
    '💰 السعر': '💰 Price', '📍 الموقع والحالة': '📍 Location & condition', '📞 التواصل': '📞 Contact', '📥 احفظ كمسودة وكمّل بعدين': '📥 Save as draft, finish later',
    '📥 إعلانات محفوظة': '📥 Saved listings', '📥 طلبات محفوظة': '📥 Saved requests', 'كمّل اللي تبي وانشره متى ما جهزت': 'Finish any of them and post when ready', 'كمّل': 'Continue',
    'ما فيه شي تحفظه': 'Nothing to save', 'اكتب وش تدوّر عليه أول': 'Write what you’re looking for first', 'تحذف المسودة؟': 'Delete draft?', 'حذفنا المسودة': 'Draft deleted',
    '📥 حفظنا إعلانك كمسودة — تلقاه فوق صفحة «أضف إعلان»': '📥 Saved as a draft — find it at the top of “Post”', '📥 حفظنا طلبك كمسودة — تلقاه أول ما تفتح «اطلب شي»': '📥 Request saved as a draft — it’ll be there when you open “Request”',
    '✏️ رجعنا لمسودتك — كمّل من وين ما وقفت': '✏️ Draft restored — pick up where you left off', 'حفظنا اللي كنت تكتبه بالمسودات': 'What you were writing was saved to drafts', 'حفظناها بدون الصور — المساحة ما تكفي': 'Saved without photos — not enough space',
    'طلب بدون عنوان': 'Untitled request', 'مترجم': 'Translated', 'ما تقدر ترجعها بعد الحذف.': 'You can’t restore it after deleting.', '📥 احذف': '📥 Delete', '🗑️ احذف': '🗑️ Delete',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^عندك (مسودة|مسودتين|(\d+) مسودات) محفوظة — كمّلها$/, m => `You have ${m[1] === 'مسودة' ? 'a saved draft' : m[1] === 'مسودتين' ? '2 saved drafts' : m[2] + ' saved drafts'} — continue`]);
})();
/* v4.2 */
(() => {
  Object.entries({
    'آخر تحديث': 'Recently updated', 'وصلت حد السوم لهالإعلان اليوم': 'You’ve reached today’s offer limit for this listing', 'تمام': 'OK', 'راسل البائع': 'Message seller',
    'باقي لك محاولة وحدة اليوم': 'One attempt left today', 'اكتب سوم صحيح': 'Enter a valid offer', 'سومك أعلى من السعر المطلوب — تقدر تشتري بالسعر مباشرة': 'Your offer is above the asking price — you can just buy at that price',
    'تجاهلنا ملف مو صورة': 'Skipped a file that isn’t an image', 'وصلت الحد: 6 صور للإعلان': 'Limit reached: 6 photos per listing', 'لحظة… المساعد يكمل قراءة إعلانك': 'One moment… the assistant is still reading your listing',
    'السعر لازم يكون بين 1 و 100 مليون': 'Price must be between 1 and 100 million', 'اكتب سعر صحيح بين 1 و 100 مليون ريال': 'Enter a valid price between 1 and 100 million SAR', 'الميزانية لازم تكون بين 1 و 100 مليون': 'Budget must be between 1 and 100 million',
    'المساحة ما تكفي للصور': 'Not enough space for the photos', 'جهازك ما فيه مكان يكفي لصور هالإعلان. احذف صورة أو أكثر، أو احذف إعلانات قديمة ما تحتاجها، وبعدها انشر.': 'Your device doesn’t have room for this listing’s photos. Remove a photo or delete old listings, then post.',
    'ما قدرنا نحفظ الإعلان': 'We couldn’t save the listing', 'مساحة جهازك امتلت. احذف صورة أو أكثر، أو احذف إعلانات قديمة، وبعدها انشر — بياناتك ما راحت.': 'Your device storage is full. Remove a photo or delete old listings, then post — your data is safe.',
    'عشان تتواصل مع صاحب الإعلان': 'to contact the owner', 'تواصل': 'Contact',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^جرّبت (\d+) مرات\. تقدر تراسل البائع وتتفاهم معه مباشرة، أو ترجع تسوم بكرة\.$/, m => `You tried ${m[1]} times. Message the seller directly, or try again tomorrow.`],
    [/^باقي لك (\d+) محاولات اليوم$/, m => `${m[1]} attempts left today`], [/^تجاهلنا (\d+) ملفات مو صور$/, m => `Skipped ${m[1]} files that aren’t images`],
    [/^أضفنا (\d+) بس — الحد 6 صور للإعلان$/, m => `Added only ${m[1]} — limit is 6 photos`]);
})();
/* v4.3 */
(() => {
  EN_RULES.push([/^وصلت الحد: (\d+) صورة للإعلان$/, m => `Limit reached: ${m[1]} photos per listing`], [/^أضفنا (\d+) بس — الحد (\d+) صورة للإعلان$/, m => `Added only ${m[1]} — limit is ${m[2]} photos`],
    [/^حتى (\d+)$/, m => `up to ${m[1]}`]);
  EN_DICT.set('صور أكثر', 'More photos');
})();
/* v4.4 */
(() => {
  Object.entries({
    'ترجمة التعليق': 'Translate comment', 'عرض النص الأصلي': 'Show original', 'عربي ↔ English — ما تحتاج تسجيل دخول': 'Arabic ↔ English — no login needed',
    'نسيت كلمة السر أو ما وصلك الرمز؟': 'Forgot password or didn’t get the code?', '🔑 ما تقدر تدخل؟': '🔑 Can’t log in?',
    'ادخل برقم الجوال': 'Log in with phone', 'نطلب لك رمز تحقق جديد': 'We’ll request a new code', 'ادخل بالإيميل بدل الجوال': 'Use email instead of phone', 'لو ما عندك جوالك الحين': 'If you don’t have your phone now',
    'غيّرت رقمك أو فقدت جوالك؟': 'Changed your number or lost your phone?', 'امسح بيانات الدخول المحفوظة على هذا الجهاز وسجّل برقم جديد — إعلاناتك واسمك تبقى': 'Clear the login details saved on this device and sign up with a new number — your listings and name stay',
    'استرجاع الحساب من جهاز ثاني عن طريق الدعم بعد التحقق من هويتك يتوفر مع النسخة الكاملة.': 'Recovering your account from another device via support (after verifying your identity) comes with the full version.',
    'تمسح بيانات الدخول من هذا الجهاز؟': 'Clear login details from this device?', 'بنمسح رقم الجوال والإيميل المحفوظين هنا عشان تسجّل برقم جديد. إعلاناتك واسمك الظاهر يبقون مثل ما هم.': 'We’ll clear the phone and email saved here so you can register a new number. Your listings and display name stay.',
    '🔄 امسح وسجّل من جديد': '🔄 Clear and sign up again', 'مسحنا بيانات الدخول — سجّل برقمك الجديد': 'Login details cleared — sign up with your new number',
    '⚠️ نسخة تجريبية: ما أرسلنا رسالة حقيقية — اكتب أي 4 أرقام': '⚠️ Demo version: no real message was sent — enter any 4 digits',
    'وش الاسم اللي يشوفه الناس؟': 'What name should people see?', 'حفظ الاسم': 'Save name', 'اكتب اسم من حرفين أو أكثر': 'Enter at least 2 characters',
    'الاسم الظاهر ما يكون رقم جوال أو إيميل — عشان خصوصيتك اختر اسم أو كنية': 'Your display name can’t be a phone number or email — pick a name or nickname for your privacy',
    'الاسم الظاهر هو اللي يشوفه الناس في إعلاناتك وتعليقاتك ومحادثاتك.': 'Your display name is what people see on your listings, comments and chats.',
    'الاسم الظاهر': 'Display name', 'يشوفه الكل': 'visible to everyone', '🔒 بيانات الدخول': '🔒 Login details', 'لك بس — ما تظهر لأي أحد': 'only you — never shown to anyone', 'مستخدم سوق': 'Souq user',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^تمام — الناس بيشوفونك باسم «(.+)» 👋$/, m => `Done — people will see you as “${m[1]}” 👋`],
    [/^في النسخة الكاملة يوصلك رمز من 4 أرقام على (.+)$/, m => `In the full version a 4-digit code is sent to ${m[1]}`]);
})();
(() => {
  Object.entries({
    'سوق ما يستخدم كلمة سر أصلاً — الدخول دايماً': 'Souq doesn’t use passwords at all — you always log in', 'برمز تحقق': 'with a verification code', 'على جوالك أو إيميلك، فما فيه كلمة سر تنساها.': 'sent to your phone or email, so there’s no password to forget.',
    'نسخة تجريبية:': 'Demo version:', 'حالياً ما نرسل رسائل SMS ولا إيميلات حقيقية. لما تطلب رمز، اكتب أي 4 أرقام. الإرسال الحقيقي يشتغل لما نربط التطبيق بالسيرفر.': 'We don’t send real SMS or emails yet. When asked for a code, enter any 4 digits. Real sending starts once the app is connected to a server.',
    'في النسخة الكاملة يوصلك رمز من 4 أرقام على': 'In the full version a 4-digit code is sent to', 'هذا': 'This is your', 'في إعلاناتك وتعليقاتك ومحادثاتك. رقم جوالك وإيميلك للدخول بس — ما يظهرون لأي أحد.': 'on your listings, comments and chats. Your phone and email are only for logging in — never shown to anyone.',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
})();
(() => {
  Object.entries({ 'ابحث عن مدينتك أو حيّك… مثال: النرجس': 'Search your city or neighborhood… e.g. An Narjis', 'ما لقينا مدينة أو حي بهالاسم — جرّب كلمة ثانية': 'No city or neighborhood found — try another word', 'مدينة': 'City' }).forEach(([k, v]) => EN_DICT.set(k, v));
})();
(() => {
  Object.entries({
    'موجود للحين': 'Still available', 'موجود للحين ✓': 'Still available ✓', '● موجود للحين': '● Still available', '● موجود للحين ⓘ': '● Still available ⓘ',
    'موجود للحين — أكّده البائع اليوم': 'Still available — seller confirmed today', 'اللي أكّد البائع إنه موجود للحين': 'Seller confirmed still available',
    'لسّا موجود؟ أكّد ✓': 'Still available? Confirm ✓', '✓ موجود للحين — أكّدته اليوم': '✓ Still available — confirmed today',
    'أكّدته اليوم ✓ — تقدر تأكده مرة ثانية بكرة': 'Confirmed today ✓ — you can confirm again tomorrow', '✓ تمام — إعلانك عليه «موجود للحين» اليوم': '✓ Done — your listing shows “Still available” today',
    'إي موجود للحين — أكّدته اليوم ✓': 'Yes, still available — confirmed today ✓', 'هذا إعلانك 🙂': 'This is your listing 🙂', 'هذا الإعلان انباع — ما ينحفظ بالمفضلة': 'This listing is sold — it can’t be saved',
    '🙋 مطلوب حولك': '🙋 Wanted near you', 'ناس يدوّرون على هالأغراض — عندك شي منها؟': 'People are looking for these — got one?', 'كل الطلبات': 'All requests', 'على الخريطة': 'On the map', '🎯 يطابق إعلانك': '🎯 Matches your listing',
    'نبلغك أول ما ينزل إعلان يطابق اللي تدوّر عليه — ما يشوفه أحد غيرك.': 'We’ll tell you as soon as a matching listing is posted — only you can see this.',
    'ما عندك تنبيهات.': 'You have no alerts.', 'سوّ تنبيه وبنبلغك أول ما ينزل اللي تبيه.': 'Create an alert and we’ll tell you when what you want is posted.',
    'رجّعناه — اختر لمين بعته': 'Undone — pick who you sold it to', 'تراجع': 'Undo',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push(
    [/^تقدر تحدّثه بعد (\d+) ساعة — إعلانك لسّا فوق$/, m => `You can bump it in ${m[1]}h — it’s still near the top`],
    [/^تقدر تحدّثه بعد ساعة — إعلانك لسّا فوق$/, () => 'You can bump it in 1h — it’s still near the top'],
    [/^إعلانك لسّا جديد بأول القائمة — تقدر تحدّثه بعد (\d+) ساعة$/, m => `Your listing is new and near the top — you can bump it in ${m[1]}h`],
    [/^(\d+) طلب$/, m => `${m[1]} requests`],
    [/^«(.+)» لسّا موجودة؟ أكّدها عشان تطلع عليها شارة «موجود للحين»$/, m => `Is “${T(m[1])}” still available? Confirm it to show the “Still available” badge`]);
})();
(() => {
  Object.entries({
    'ما عندك حساب؟': 'Don’t have an account?', '🆕 سجّل حساب جديد — مجاناً': '🆕 Create a new account — free', '🆕 حساب جديد في سوق': '🆕 New Souq account',
    'اكتب رقم جوالك ونرسل لك رمز تحقق — بدون كلمة سر. بعدها تختار اسمك اللي يشوفه الناس.': 'Enter your mobile number and we’ll send a code — no password. Then pick the name people will see.',
    'اكتب إيميلك ونرسل لك رمز تحقق — بدون كلمة سر. بعدها تختار اسمك اللي يشوفه الناس.': 'Enter your email and we’ll send a code — no password. Then pick the name people will see.',
    'أفضّل أسجّل بالإيميل': 'Sign up with email instead', 'أفضّل أسجّل برقم الجوال': 'Sign up with mobile instead', 'عندي حساب — سجّل دخول': 'I have an account — log in',
    '🎉 حيّاك في سوق! باقي خطوة: اختر اسمك': '🎉 Welcome to Souq! One more step: pick your name',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
})();
(() => {
  Object.entries({ 'اعرض الكل': 'Show all', 'تعديل الإعلان (السعر، الصور، الوصف)': 'Edit listing (price, photos, description)' }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^يظهر (\d+) من (\d+) طلب$/, m => `Showing ${m[1]} of ${m[2]} requests`]);
})();
(() => {
  Object.entries({ 'حذف الإعلان': 'Delete listing', 'حذف': 'Delete', '🗑️ احذف': '🗑️ Delete', '🗑️ حذفنا إعلانك': '🗑️ Listing deleted', '↺ رجّعنا إعلانك': '↺ Listing restored', 'بيختفي من أرشيفك مع صوره.': 'It will be removed from your archive with its photos.' }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_RULES.push([/^تحذف «(.+)»؟$/, m => `Delete “${T(m[1])}”?`]);
})();
(() => { Object.entries({ 'بيختفي من البحث ومن حسابك مع صوره وتعليقاته.': 'It will disappear from search and your account, with its photos and comments.', 'لو انباع': 'If it sold', '، الأفضل تضغط «تم البيع» بداله عشان يبقى في أرشيفك.': ', tap “Sold” instead so it stays in your archive.' }).forEach(([k, v]) => EN_DICT.set(k, v)); })();
(() => { Object.entries({ 'مشاهدة': 'views', 'تعليق': 'comments', 'محادثة': 'Chat', 'تعديل': 'Edit', '✓ موجود للحين': '✓ Still available', 'لسّا موجود؟ ✓': 'Still available? ✓', 'تم البيع — في أرشيفك': 'Sold — in your archive', '⚙️ إعدادات إعلانك': '⚙️ Listing settings' }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); }); })();
(() => { Object.entries({ 'انسخ نص إعلانك (مو الرابط) والصقه هنا مع صوره، ونعبّي لك كل شي': 'Copy your ad text (not the link) and paste it here with photos — we fill in everything', '🔗 هذا رابط — ما نقدر نفتح صفحات المواقع الثانية': '🔗 That’s a link — we can’t open other sites’ pages', 'أو اضغط «عبّي الإعلان» وناخذ العنوان من الرابط وتكمّل الباقي.': 'Or tap “Fill listing” and we’ll take the title from the link.', '🔗 أخذنا العنوان من الرابط — كمّل السعر والوصف والصور': '🔗 Took the title from the link — add price, description and photos', 'الرابط ما فيه معلومات — انسخ نص الإعلان نفسه والصقه': 'The link has no details — copy the ad text itself' }).forEach(([k, v]) => EN_DICT.set(k, v)); })();
(() => { EN_DICT.set('عرض الكل', 'View all'); })();
(() => { EN_DICT.set('هذا الإعلان انحذف أو ما عاد موجود', 'This listing was deleted or is no longer available'); })();
(() => { EN_DICT.set('اطلب شي تدوّره', 'Request something'); EN_RULES.push([/^(\d+) طلب من ناس قريبين منك$/, m => `${m[1]} requests from people near you`]); })();
(() => { EN_DICT.set("ناس يدوّرون على هالأغراض", "People are looking for these"); EN_DICT.set("عندك شي منها؟", "Got any of them?"); })();
(() => { Object.entries({ 'عن سوق والسياسات': 'About & policies', 'عن سوق': 'About Souq', 'شروط الاستخدام': 'Terms of use', 'سياسة الخصوصية': 'Privacy policy', 'الإعلانات الممنوعة': 'Prohibited listings', 'حذف الحساب': 'Delete account', 'الدعم': 'Support', 'ما نقدر ننشر هالإعلان': 'We can’t publish this listing', 'أعدّل الإعلان': 'Edit listing', 'وش الإعلانات الممنوعة؟': 'What’s prohibited?', 'إلغاء — ما أبي أبلّغ': 'Cancel — don’t report', 'ألغينا البلاغ': 'Report cancelled', 'إلغاء البلاغ': 'Cancel report', '🆕 حساب جديد': '🆕 New account', '🔑 عندي حساب': '🔑 I have an account', 'سجّل حساب جديد — مجاناً': 'Create a free account', 'سجّل دخولك': 'Log in', 'إنشاء حساب — أرسل الرمز': 'Create account — send code', 'تسجيل الدخول — أرسل الرمز': 'Log in — send code', 'تخطي': 'Skip', 'ابحث في هالمنطقة': 'Search this area', 'افتحها كصفحة (رابط عام)': 'Open as a public page' }).forEach(([k, v]) => EN_DICT.set(k, v)); })();
(() => { EN_DICT.set("المنطقة الظاهرة", "Visible area"); })();
(() => { Object.entries({ 'البحث': 'Search', 'اكتب اللي تدور عليه، وتطلع لك الإعلانات القريبة منك.': 'Type what you are looking for and see listings near you.', 'المساعد الذكي': 'Smart assistant', 'قل له وش تبي، يدوّر لك أو يكتب إعلانك عنك.': 'Tell it what you want: it searches for you or writes your ad.', 'الفلترة': 'Filters', 'رتّب حسب السعر أو الأحدث، واختر «مطلوب فقط» أو «البيع فقط».': 'Sort by price or newest, and pick “Wanted only” or “For sale only”.', 'الأقسام': 'Categories', 'اسحب يمين ويسار واختر القسم اللي يهمك.': 'Swipe left and right and pick a category.', 'اختر المدينة والحي اللي تبي تشوف إعلاناتها.': 'Pick the city and district you want to see.', 'الإعلانات اللي حولك، الأقرب فالأقرب.': 'Listings around you, nearest first.', 'طريقة العرض': 'View', 'قائمة، أو شبكة، أو صور كبيرة، أو على الخريطة.': 'List, grid, large photos, or on the map.', 'كل إعلان أو طلب حفظته بالقلب تلقاه هنا.': 'Every listing or request you saved with the heart is here.', 'يوصلك تنبيه إذا نزل إعلان يطابق اللي تدوره.': 'Get an alert when a matching listing is posted.', 'انشر إعلانك بالكتابة أو بصوتك في ثواني.': 'Post your ad by typing or by voice in seconds.', 'محادثاتك مع البائعين والمشترين.': 'Your chats with sellers and buyers.', 'إعلاناتك، إعداداتك، والدعم.': 'Your listings, settings and support.', 'السابق': 'Back', 'يلا نبدأ': "Let's start", 'أرفق صور أو فيديو (اختياري)': 'Attach photos or a video (optional)', 'اكتب وش صار، أو أرفق صورة أو فيديو': 'Describe what happened, or attach a photo or video', 'الفيديو كبير — الحد 60 ميجا': 'The video is too large (60 MB max)', 'تعذّر قراءة صورة': "Couldn't read a photo" }).forEach(([k, v]) => EN_DICT.set(k, v)); EN_RULES.push([/^أضف صور أو فيديو \((\d+)\)$/, m => `Add photos or video (${m[1]})`], [/^الحد (\d+) صور وفيديو واحد$/, m => `Up to ${m[1]} photos and one video`], [/^🎬 مقطع فيديو(?: \(([\d:]+)\))?$/, m => `🎬 Video${m[1] ? ` (${m[1]})` : ''}`]); })();
(() => { Object.entries({ 'دوّر بطريقتك': 'Search your way', 'اكتب اللي تدوره، أو صوّره بالكاميرا، أو اسأل المساعد الذكي.': 'Type what you want, snap a photo of it, or ask the smart assistant.', 'الفلترة والمنطقة': 'Filter and area', 'رتّب، واختر «مطلوب» أو «للبيع»، وحدّد المدينة والحي.': 'Sort, choose “Wanted” or “For sale”, and set your city and district.', 'طريقة العرض': 'View', 'قائمة، أو صور كبيرة، أو على الخريطة.': 'A list, big photos, or on the map.', 'أضف إعلان أو طلب': 'Post an ad or a request', 'انشر اللي تبيعه أو اللي تدوره، بالكتابة أو بصوتك.': 'Post what you sell or what you need, by typing or by voice.', 'إعلاناتك، و«سوماتي وطلبات الشراء»، وتجربة الدفع الآمن.': 'Your ads, “My offers & purchase requests”, and the secure payment demo.', 'تخطي الجولة': 'Skip tour' }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); }); })();
