/* =========================================================
   سوق — English strings added in the design-review rounds (35–41)
   + all regions/cities in the region filter
   + a careful transliteration fallback for map neighbourhood names (OpenStreetMap has no English for most)
   Loaded right after i18n-en.js.
   ========================================================= */
(() => {
  if (typeof EN_DICT === 'undefined') return;
  const D = o => Object.entries(o).forEach(([k, v]) => EN_DICT.set(k, v));
  const N = o => Object.entries(o).forEach(([k, v]) => EN_NOUNS.set(k, v));
  const R = (re, fn) => EN_RULES.push([re, fn]);

  /* ── regions + every city in the region filter ── */
  N({
    'مكة المكرمة': 'Makkah Region', 'المدينة المنورة': 'Madinah Region', 'القصيم': 'Al Qassim', 'المنطقة الشرقية': 'Eastern Province',
    'عسير': 'Asir', 'الحدود الشمالية': 'Northern Borders', 'كل المناطق': 'All regions',
    'الدرعية': 'Diriyah', 'الدوادمي': 'Ad Dawadmi', 'المجمعة': 'Al Majmaah', 'شقراء': 'Shaqra', 'عفيف': 'Afif', 'وادي الدواسر': 'Wadi Ad Dawasir',
    'القويعية': 'Al Quwaiyah', 'حوطة بني تميم': 'Hotat Bani Tamim', 'ليلى': 'Layla', 'الأفلاج': 'Al Aflaj', 'حريملاء': 'Huraymila', 'الزلفي': 'Az Zulfi',
    'الغاط': 'Al Ghat', 'ضرما': 'Dhurma', 'المزاحمية': 'Al Muzahimiyah', 'الحريق': 'Al Hariq', 'السليل': 'As Sulayyil', 'الحائر': 'Al Hair', 'رماح': 'Rumah', 'ثادق': 'Thadiq',
    'رابغ': 'Rabigh', 'الليث': 'Al Lith', 'القنفذة': 'Al Qunfudhah', 'الشرائع': 'Ash Sharai', 'الجموم': 'Al Jumum', 'خليص': 'Khulais', 'الكامل': 'Al Kamil',
    'تربة': 'Turabah', 'رنية': 'Ranyah', 'الخرمة': 'Al Khurmah', 'أضم': 'Adham', 'العرضيات': 'Al Ardiyat', 'ميسان': 'Maysan', 'المويه': 'Al Muwayh', 'بحرة': 'Bahrah',
    'العلا': 'AlUla', 'بدر': 'Badr', 'المهد': 'Al Mahd', 'الحناكية': 'Al Hanakiyah', 'خيبر': 'Khaybar', 'العيص': 'Al Ais', 'وادي الفرع': 'Wadi Al Fara',
    'الرس': 'Ar Rass', 'المذنب': 'Al Mithnab', 'البكيرية': 'Al Bukayriyah', 'البدائع': 'Al Badai', 'الأسياح': 'Al Asyah', 'النبهانية': 'An Nabhaniyah',
    'الشماسية': 'Ash Shimasiyah', 'عيون الجواء': 'Uyun Al Jiwa', 'رياض الخبراء': 'Riyadh Al Khabra', 'عقلة الصقور': 'Uqlat As Suqur', 'ضرية': 'Dariyah', 'خصيبة': 'Khusaybah',
    'الظهران': 'Dhahran', 'القطيف': 'Al Qatif', 'حفر الباطن': 'Hafar Al Batin', 'الخفجي': 'Al Khafji', 'رأس تنورة': 'Ras Tanura', 'بقيق': 'Abqaiq',
    'النعيرية': 'An Nuayriyah', 'قرية العليا': 'Qaryat Al Ulya', 'العديد': 'Al Udayd', 'صفوى': 'Safwa', 'سيهات': 'Saihat', 'عنك': 'Anak', 'تاروت': 'Tarut',
    'بيشة': 'Bisha', 'النماص': 'An Namas', 'محايل عسير': 'Muhayil Asir', 'سبت العلاية': 'Sabt Al Alayah', 'أحد رفيدة': 'Ahad Rafidah', 'سراة عبيدة': 'Sarat Abidah',
    'رجال ألمع': 'Rijal Almaa', 'ظهران الجنوب': 'Dhahran Al Janub', 'تثليث': 'Tathlith', 'بلقرن': 'Balqarn', 'المجاردة': 'Al Majardah', 'تنومة': 'Tanomah',
    'ضبا': 'Duba', 'الوجه': 'Al Wajh', 'أملج': 'Umluj', 'تيماء': 'Tayma', 'حقل': 'Haql', 'نيوم': 'NEOM', 'البدع': 'Al Bad',
    'بقعاء': 'Baqaa', 'الغزالة': 'Al Ghazalah', 'الشنان': 'Ash Shinan', 'موقق': 'Mawqaq', 'الحائط': 'Al Hait', 'الحايط': 'Al Hait', 'السليمي': 'As Sulaimi', 'الشملي': 'Ash Shamli',
    'رفحاء': 'Rafha', 'طريف': 'Turaif', 'العويقيلة': 'Al Uwayqilah',
    'صبيا': 'Sabya', 'أبو عريش': 'Abu Arish', 'صامطة': 'Samtah', 'بيش': 'Baish', 'أحد المسارحة': 'Ahad Al Masarihah', 'الدرب': 'Ad Darb', 'فرسان': 'Farasan',
    'العارضة': 'Al Aridah', 'ضمد': 'Damad', 'الريث': 'Ar Rayth', 'العيدابي': 'Al Idabi', 'الطوال': 'At Tuwal',
    'شرورة': 'Sharurah', 'حبونا': 'Hubuna', 'بدر الجنوب': 'Badr Al Janub', 'يدمة': 'Yadamah', 'ثار': 'Thar', 'خباش': 'Khubash',
    'بلجرشي': 'Baljurashi', 'المندق': 'Al Mandaq', 'المخواة': 'Al Mikhwah', 'قلوة': 'Qilwah', 'القرى': 'Al Qura',
    'سكاكا': 'Sakaka', 'القريات': 'Al Qurayyat', 'دومة الجندل': 'Dumat Al Jandal', 'طبرجل': 'Tabarjal',
    'الدائر': 'Ad Dayer', 'مرات': 'Marat', 'حوطة سدير': 'Hawtat Sudair', 'البجادية': 'Al Bijadiyah', 'الرويضة': 'Ar Ruwaidah', 'مهد الذهب': 'Mahd Adh Dhahab',
    'الرفيعة': 'Ar Rafiah', 'غران': 'Ghuran', 'نمرة': 'Namirah', 'فرعة طريب': 'Farat Tarib', 'تمير': 'Tumair', 'السيل الكبير': 'As Sail Al Kabir',
    'القصب': 'Al Qasab', 'الجرادية': 'Al Jaradiyah', 'صوير': 'Suwayr', 'مكة': 'Makkah',
    'نوره': 'Noura', 'أبو عبدالله': 'Abu Abdullah',
  });

  /* ── transliteration fallback for neighbourhood names with no English source ──
     Saudi signage style: «Al» + sun-letter assimilation (As Safa, An Nakheel), long vowels from ا/و/ي, one helper vowel after the first consonant. */
  const SUN = new Set('تثدذرزسشصضطظلن');
  const MAP = { 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ء': '', 'ئ': 'y', 'ؤ': 'w' };
  const word = w => {
    let pre = '';
    if (/^ال./.test(w) && w.length > 3) { const f = w[2]; pre = SUN.has(f) ? 'A' + (MAP[f] || '')[0] + ' ' : 'Al '; w = w.slice(2); }
    const ch = [...w]; let out = ''; let vowelSeen = false;
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i], prev = ch[i - 1], next = ch[i + 1];
      const isCons = x => x && !'اأإآوىيةع'.includes(x);
      if (c === 'ا' || c === 'آ') { out += i === 0 ? 'A' : 'a'; vowelSeen = true; continue; }
      if (c === 'أ') { out += i === 0 ? 'A' : 'a'; vowelSeen = true; continue; }
      if (c === 'إ') { out += 'i'; vowelSeen = true; continue; }
      if (c === 'ع') { out += (i === 0 || !vowelSeen) ? 'a' : (isCons(next) ? 'a' : ''); vowelSeen = true; continue; }
      if (c === 'ى') { out += 'a'; continue; }
      if (c === 'ة') { out += (prev === 'ا' ? 'h' : 'ah'); continue; }
      if (c === 'و') { if (i > 0 && isCons(prev) && (isCons(next) || !next)) { out += 'u'; vowelSeen = true; } else out += 'w'; continue; }
      if (c === 'ي') { if (i > 0 && (isCons(prev) || prev === 'ع') && (isCons(next) || !next || next === 'ة')) { out += 'i'; vowelSeen = true; } else out += 'y'; continue; }
      if (/\d/.test(c)) { out += c; continue; }
      out += MAP[c] ?? '';
      if (!vowelSeen && isCons(next) && i === 0) { out += 'a'; vowelSeen = true; } // helper vowel after the first consonant
    }
    out = out.replace(/(.)\1{2,}/g, '$1$1');
    return pre + (out ? out[0].toUpperCase() + out.slice(1) : '');
  };
  const roman = s => String(s).split(/\s+/).map(w => EN_NOUNS.get(w) ?? word(w)).join(' ').replace(/\s+/g, ' ').trim();
  window.enRoman = roman;
  const placeEn = s => {
    if (EN_NOUNS.has(s)) return EN_NOUNS.get(s);
    if (EN_DICT.has(s)) return EN_DICT.get(s);
    const [h, c] = String(s).split(' - ');
    return c ? `${placeEn(h)} (${placeEn(c)})` : roman(h);
  };
  window.placeEn = placeEn;
  const isPlace = s => (typeof HOODS === 'object' && HOODS[s]) || (typeof REGION_OF === 'object' && REGION_OF[s]) || (typeof CITIES === 'object' && CITIES.some?.(c => c.id === s));
  // bare place names, «X ·» list prefixes, «X, City» and «حي X، City» labels
  R(/^(.+?)\s*·$/, m => (isPlace(m[1]) ? placeEn(m[1]) + ' ·' : null));
  R(/^حي (.+?)، (.+)$/, m => (isPlace(m[1]) ? `${placeEn(m[1])}, ${placeEn(m[2])}` : null));
  R(/^(.+?)[،,] (.+)$/, m => (isPlace(m[1]) && isPlace(m[2]) ? `${placeEn(m[1])}, ${placeEn(m[2])}` : null));
  R(/^(.+)$/, m => (isPlace(m[1]) ? placeEn(m[1]) : null));

  /* ── UI strings from the review rounds ── */
  D({
    // home / search
    'ابحث في سوق': 'Search Souq', 'المنطقة': 'Region', 'القريب': 'Nearby', '🔥 لقطة': '🔥 Steal', 'التنبيهات': 'Notifications',
    'معاينة التطبيق داخل إطار الجوال': 'App preview in a phone frame', 'الترتيب والفلترة': 'Sort & filter', 'طريقة العرض': 'View', 'سعر أقل من السوق': 'Below market price',
    'ابحث في سوق… مثلاً «كامري 2018 تحت 60 ألف»': 'Search Souq… e.g. “Camry 2018 under 60k”', 'عرض الجوال': 'Phone view', 'عرض الكمبيوتر': 'Desktop view',
    'المنطقة والمدينة': 'Region & city', 'عرض الإعلانات': 'Show listings', '«القريب» يحسب من حيّك:': '“Nearby” is measured from your district:',
    'ابحث عن منطقة': 'Search regions', 'ابحث عن مدينة': 'Search cities', 'ابحث عن قسم… (مثلاً: سيارات، ألعاب)': 'Search categories… (e.g. cars, games)',
    'اسأل المساعد': 'Ask the assistant', 'اوصف اللي تبغاه بكلامك وأنا أبحث لك، مثل «كنبة خضراء تحت 1500 قريبة مني».': 'Describe what you want in your own words and I’ll search for you, e.g. “green sofa under 1500 near me”.',
    'احفظ بحثك ليصلك تنبيه أول ما ينزل إعلان مطابق': 'Save your search to get an alert as soon as a matching listing is posted',
    // wanted
    'ابحث في الطلبات': 'Search requests', 'أغراض': 'Items', 'خدمات': 'Services', 'ميزانية': 'Budget', 'خريطة الطلبات': 'Requests map', 'مطلوب حولك': 'Wanted near you',
    'اطلب شي تبيه': 'Request something', 'اكتب وش تدور عليه، والبائعين يجونك بعروضهم': 'Say what you’re looking for, and sellers come to you with offers',
    '🔒 لـصاحب الطلب بس': '🔒 Request owner only',
    // add page
    'أعلن': 'Post', 'وش تبي تبيع؟': 'What are you selling?', 'اكتب أو تكلّم ونعبّي الخانات لك، أو عبّها بنفسك تحت': 'Type or speak and we’ll fill in the fields — or fill them in yourself below',
    'تكلّم 🎤 أو اكتب جملة وحدة، ونجهّز لك الإعلان كامل': 'Speak 🎤 or type one sentence, and we’ll prepare the whole listing',
    'تفاصيل الإعلان': 'Listing details', 'الصور': 'Photos', 'العنوان': 'Title', 'القسم والتفاصيل': 'Category & details', 'السعر': 'Price', 'الوصف': 'Description',
    'الموقع والحالة': 'Location & condition', 'التواصل': 'Contact', 'بنطلب رقمك بضغطة': 'We’ll ask for your number with one tap',
    'مثال: كنب 7 مقاعد بـ 2000 في العقيق': 'e.g. 7-seat sofa for 2000 in Al Aqiq', 'مثال: آيفون 13 برو 256 نظيف': 'e.g. iPhone 13 Pro 256, clean',
    'الحالة، العمر، سبب البيع، أي ملاحظة تهم المشتري…': 'Condition, age, reason for selling, anything a buyer should know…',
    'وش تبي تضيف؟': 'What do you want to add?', 'اختر نوع الإعلان': 'Choose the listing type', 'أبيع شي': 'Sell something', 'إعلان بيع بالصور أو بصوتك': 'A sale listing with photos or your voice',
    'أبي أشتري غرض': 'I want to buy an item', 'جوال، سيارة، أثاث… والبائعين يجونك بعروضهم': 'Phone, car, furniture… and sellers come to you with offers',
    'أحتاج خدمة': 'I need a service', 'سباك، نقل عفش، تدريس… وأصحاب الخدمة يتواصلون معك': 'Plumber, movers, tutoring… and providers contact you',
    // messages / empty states
    'ما عندك محادثات للحين.': 'No conversations yet.', 'افتح أي إعلان واضغط «محادثة».': 'Open any listing and tap “Chat”.',
    'ما عندك مفضلة للحين.': 'No favourites yet.', 'اضغط القلب على أي إعلان.': 'Tap the heart on any listing.',
    'ما رفعت طلبات. تدوّر على شي أو تحتاج خدمة؟': "You haven't posted any requests. Looking for something or need a service?", 'اطلبه الحين': 'Request it now',
    // profile
    'حساب جديد': 'New account', 'تحديث': 'Update', 'حيّك': 'Your district', 'حدّث حيّك من موقعك': 'Update your district from your location',
    'الملف المكتمل يزيد ثقة المشترين فيك ويشجعهم يتواصلون معك': 'A complete profile builds buyers’ trust in you and encourages them to contact you',
    'لوحة الإدارة': 'Admin panel', 'البلاغات والإعلانات الموقوفة': 'Reports and paused listings', 'كبير — كبّره عشان تقرأ براحة': 'Large — bigger for easier reading',
    'نهاري': 'Light', 'ليلي': 'Dark', 'تلقائي': 'Auto', 'بلاغاتي': 'My reports', 'البلاغات اللي رفعتها وحالتها': 'Reports you filed and their status',
    'تاريخ ميلادك (اختياري)': 'Your birthday (optional)', 'ما يشوفه أحد غيرك': 'Only you can see this', '✓ مربوط': '✓ Linked', 'الشهر': 'Month', 'اليوم': 'Day', 'السنة': 'Year',
    'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August',
    'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
    'حذفنا صورتك الشخصية': 'Profile photo deleted', 'تراجع': 'Undo', 'رجّعنا صورتك': 'Photo restored',
    'ما عندك بلاغات.': 'No reports.', 'تقدر تبلّغ عن إعلان أو بائع أو تعليق من صفحته.': 'You can report a listing, seller or comment from its page.',
    'بلاغاتك سرية، وفريقنا يراجعها.': 'Your reports are confidential, and our team reviews them.',
    'يحذف حسابك وإعلاناتك ومحادثاتك نهائياً': 'Permanently deletes your account, listings and chats',
    'بينحذف حسابك وملفك وإعلاناتك وطلباتك وتعليقاتك ومحادثاتك من سيرفرات سوق نهائياً، وما تقدر ترجعها.': 'Your account, profile, listings, requests, comments and chats will be permanently deleted from Souq’s servers and can’t be recovered.',
    // location note (phone app)
    'الموقع مقفل لسوق': 'Location is off for Souq', 'نحتاج إذنك للموقع': 'We need location permission', 'ما قدرنا نحدد موقعك': 'We couldn’t find your location',
    'عشان نحدّث حيّك، اسمح لسوق بالوصول للموقع من إعدادات جوالك:': 'To update your district, allow Souq to use your location in your phone settings:',
    'نستخدم موقعك وقت ما تضغط «تحديث» بس، عشان نعرف حيّك.': 'We only use your location when you tap “Update”, to find your district.',
    'تأكد إن الموقع (GPS) شغّال في جوالك وإنك متصل بالنت.': 'Make sure location (GPS) is on and you’re connected to the internet.',
    'حيّك باقي زي ما هو:': 'Your district stays the same:', 'افتح الإعدادات': 'Open Settings', 'اسمح بالموقع': 'Allow location', 'حاول مرة ثانية': 'Try again', 'مو الحين': 'Not now',
    'جاري التحديد…': 'Locating…', '📍 الدقة ضعيفة — تأكد إنه حيّك': '📍 Low accuracy — check it’s your district',
    // birthday
    'آمين، جزاكم الله خير': 'Ameen, thank you',
    'نسأل الله لك عمراً مديداً على طاعته، وأن يجعل أيامك القادمة عامرة بالخير والصحة والعافية، ويرزقك رزقاً واسعاً، ويكتب لك الخير حيث كان.': 'We pray for a long and blessed life for you, days ahead full of goodness, health and wellbeing, ample provision, and good wherever you are.',
    // ad page
    'تاريخ النشر': 'Posted on', '📞 أضف رقمي': '📞 Add my number', '🔒 لـصاحب الإعلان بس': '🔒 Listing owner only', '🌐 للكل': '🌐 Everyone',
    'رقم الإعلان': 'Listing ID', 'انسخ رقم الإعلان': 'Copy listing ID', 'أضف رقم جوالي': 'Add my phone number',
    'محتوى مسيء أو غير لائق': 'Abusive or inappropriate content', 'ألفاظ أو صور مسيئة أو مخلّة': 'Offensive or indecent words or images',
    'باقي لك': 'You have', 'محاولات اليوم': 'tries left today', 'أضف للمقارنة': 'Add to compare', 'أعلى من المعتاد': 'Above usual', 'اضغط': 'Tap',
    'واختر إعلان ثاني من نفس القسم عشان تشوف الفرق بينهم': 'and pick another listing in the same category to see the difference',
    // help / terms / language
    'كم عمولة سوق؟': 'How much is Souq’s commission?',
    'وش نقدّم، والعمولة 1% بعد البيع': 'What we do, and the 1% commission after a sale', 'حقوقك والتزاماتك': 'Your rights and obligations',
    'وش نجمع من بيانات وكيف نحميها': 'What data we collect and how we protect it', 'وش ما ينفع ينشر في سوق': 'What can’t be posted on Souq', 'كلّم فريق سوق': 'Talk to the Souq team',
    'يحذف حسابك وكل بياناته': 'Deletes your account and all its data', 'العربية': 'Arabic', 'لغات جاية قريباً': 'Languages coming soon', 'اردو': 'Urdu', 'پښتو': 'Pashto', 'فارسی': 'Persian',
    'ابحث عن لغتك… (عربي أو English)': 'Search your language… (Arabic or English)', 'ما لقينا هاللغة — اقترحها علينا من «تواصل مع الدعم» 💚': 'Language not found — suggest it via “Contact support” 💚',
  });
  // long help answers (prefix match keeps them maintainable)
  R(/^إذا تم البيع، 1% من السعر الإجمالي للسلعة/, () => 'Once the item is sold, 1% of its full price.');
  R(/^يطلع على إعلانك علامة «موجود للحين»/, () => 'Your listing shows a “Still available” mark so buyers know the item is still there. The confirmation ends at the end of the day, so confirm it daily — confirmed listings rank higher.');

  /* ── dynamic strings ── */
  R(/^يوم ميلادك اليوم يا ([^🤍]+)$/u, m => `It’s your birthday today, ${noun(m[1].trim())}`);
  R(/^يوم ميلادك اليوم$/, () => 'It’s your birthday today');
  R(/^يوم ميلادك اليوم(?: يا (.+?))? 🤍 (.+)$/, m => `It’s your birthday today${m[1] ? ', ' + noun(m[1]) : ''} 🤍 We pray for a long and blessed life for you, and days ahead full of goodness, health and wellbeing.`);
  R(/^📍 موقعك نفسه — (.+)$/, m => `📍 Same location — ${T(m[1])}`);
  R(/^📍 موقعك الحين: (.+)$/, m => `📍 Your location: ${T(m[1])}`);
  R(/^· (\d{1,2}) (\S+) (\d{4})$/, m => `· ${m[1]} ${EN_DICT.get(m[2]) || m[2]} ${m[3]}`);
  R(/^(\d{1,2}) (\S+) (\d{4})$/, m => (EN_DICT.has(m[2]) ? `${m[1]} ${EN_DICT.get(m[2])} ${m[3]}` : null));
  R(/^🔀 مقارنة · (.+)$/, m => `🔀 Compare · ${T(m[1])}`);
  R(/^مقارنة · (.+)$/, m => `Compare · ${T(m[1])}`);
  R(/^افتح الإعلان ‹$/, () => 'Open listing ›');
  R(/^(.+) ثاني$/, m => (!/[؀-ۿ]/.test(m[1]) ? `another ${m[1]}` : null));
  D({ 'أ': 'A', 'ح': 'H', '🔀 مقارنة': '🔀 Compare', 'مقارنة': 'Compare',
    'هيونداي سوناتا 2019 — نظيفة': 'Hyundai Sonata 2019 — clean', 'لكزس ES 350 موديل 2018 — لؤلؤي': 'Lexus ES 350, 2018 — pearl white',
    'تويوتا كامري 2020 GLE فل كامل': 'Toyota Camry 2020 GLE, fully loaded', 'كيا K5 موديل 2021 ستاندر': 'Kia K5 2021, standard' });
  N({ 'المحمدية': 'Al Muhammadiyah', 'مركز الملك عبدالله المالي': 'KAFD', 'الملك فيصل': 'King Faisal', 'الملك فهد': 'King Fahd', 'الندى': 'An Nada',
    'النسيم الغربي': 'West Naseem', 'النسيم الشرقي': 'East Naseem', 'السويدي الغربي': 'West Suwaidi', 'العريجاء الوسطى': 'Central Uraija', 'العريجاء الغربية': 'West Uraija',
    'منفوحة الجديدة': 'New Manfuhah', 'الدار البيضاء': 'Ad Dar Al Baida', 'المدينة الصناعية الثانية': '2nd Industrial City', 'اسكان الرياض': 'Riyadh Housing', 'الإزدهار': 'Al Izdihar', 'الأندلس': 'Al Andalus' });
  // commission calculator, its payment sheets and the «we got your report» line
  D({ 'حاسبة العمولة': 'Commission calculator', 'من السعر الإجمالي للسلعة — أمانة مبنية على الثقة': 'of the item’s full price — an honor system built on trust', 'من السعر الإجمالي للسلعة — أمانة مبنية على الثقة 🤍': 'of the item’s full price — an honor system built on trust 🤍',
    'سعر البيع الإجمالي': 'Total sale price', 'استلمت عربون بس؟ اكتب سعر السلعة كامل: العمولة 1% من السعر الإجمالي مرة وحدة، مو من العربون.': 'Only got a deposit? Enter the item’s full price: the 1% is charged once on the full price, not on the deposit.',
    'ادفع العمولة': 'Pay the commission', 'اكتب سعر البيع أول': 'Enter the sale price first', 'ادفع عمولة سوق': 'Pay Souq’s commission', 'سعر البيع': 'Sale price', 'طريقة الدفع': 'Payment method', 'مدى': 'mada', 'بطاقة ائتمانية': 'Credit card',
    '🧪 محاكاة — ما ينخصم أي مبلغ، وما نطلب منك أي بيانات بطاقة.': '🧪 Demo — nothing is charged and no card details are asked for.', 'محاكاة — ما ينخصم أي مبلغ، وما نطلب منك أي بيانات بطاقة.': 'Demo — nothing is charged and no card details are asked for.',
    'جاري الدفع…': 'Paying…', 'شكراً على أمانتك!': 'Thank you for your honesty!', 'وصلت عمولة سوق': 'We received Souq’s commission:', 'ر.س (محاكاة). الله يبارك لك في رزقك.': 'SAR (demo). Thank you!' });
  R(/^ادفع ([\d,]+) ر\.س \(محاكاة\)$/, m => `Pay ${m[1]} SAR (demo)`);
  R(/^(?:🛡️ استلمنا|🚩 وصلنا) بلاغك وبنراجعه — تتابعه من «حسابي ← (المساعدة والدعم ← )?بلاغاتي»$/, m => `We got your report and will review it — follow it in “Profile → ${m[1] ? 'Help & support → ' : ''}My reports”`);
})();
