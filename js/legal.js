/* =========================================================
   سوق — الصفحات القانونية: عن التطبيق، شروط الاستخدام، سياسة الخصوصية، الإعلانات الممنوعة
   مصدر واحد: يستخدمه التطبيق، وتستخدمه صفحة legal.html (رابط عام للمتاجر)
   ========================================================= */
// on the phone the help options sit behind «المساعدة والدعم»; the desktop page lists them directly
const supportPath = () => `حسابي ← ${document.documentElement.classList.contains('desk') ? '' : 'المساعدة والدعم ← '}تواصل مع الدعم`;
const LEGAL_UPDATED = '26 ديسمبر 2026';
const TERMS_UPDATED = '26 ديسمبر 2026';
const LEGAL = {
  about: {
    title: 'عن سوق',
    html: `
<p><b>سوق</b> منصة إعلانات مبوّبة للمستعمل والجديد، تساعدك تبيع وتشتري من الناس القريبين منك بسهولة: تكتب إعلانك بجملة أو بصوتك، تشوف الإعلانات القريبة على الخريطة، وتعرف السعر العادل قبل ما تشتري.</p>
<h4>عمولة سوق 1% بعد البيع</h4>
<p>إذا تم البيع، عمولة سوق <b>1%</b> من السعر الإجمالي للسلعة، على البائع.</p>
<h4>وش دور سوق بالضبط؟</h4>
<ul>
  <li>نعرض الإعلانات ونسهّل التواصل <b>المباشر</b> بين البائع والمشتري.</li>
  <li><b>إذا دفعت داخل التطبيق («ادفع بأمان»):</b> عند تفعيله، المبلغ ينحجز عند بوابة دفع مرخّصة، وما يوصل البائع إلا بعد ما تعاين السلعة وتعطيه كود التسليم.</li>
  <li><b>إذا اتفقتوا برا التطبيق:</b> الدفع بينك وبين الطرف الثاني مباشرة، وسوق ما يستلم المبلغ ولا يقدر يرجّعه.</li>
  <li><b>ما نضمن السلعة نفسها:</b> عاينها زين قبل ما تعطي الكود أو تدفع.</li>
</ul>
<h4>تعامل بأمان</h4>
<ul>
  <li>عاين السلعة وتأكد من حالتها قبل ما تتفق.</li>
  <li>تأكد من الطرف الثاني ومن تفاصيل الاتفاق قبل أي تعامل مالي.</li>
  <li>بلّغ عن أي إعلان أو شخص مريب من زر «🚩 الإبلاغ».</li>
</ul>`,
  },
  terms: {
    title: 'شروط الاستخدام',
    get html() { return `
<p class="lg-upd">آخر تحديث: ${TERMS_UPDATED}</p>
<p>باستخدامك تطبيق «سوق» توافق على هذه الشروط. إذا ما توافق عليها، لا تستخدم التطبيق.</p>
<h4>1. طبيعة الخدمة</h4>
<p>سوق منصة لعرض الإعلانات المبوّبة وتسهيل التواصل المباشر بين البائع والمشتري. المنصة <b>ليست طرفاً</b> في أي صفقة، ولا تملك السلع المعروضة، ولا تبيعها ولا تشتريها. وفي الدفع داخل التطبيق، دورنا تنظيم خطوات الطلب، والمبلغ يكون عند بوابة الدفع.</p>
<h4>2. عمولة سوق</h4>
<p>إذا تم البيع، تكون عمولة سوق <b>1%</b> من السعر الإجمالي للسلعة، وهي على البائع وأمانة في ذمّته، وتُحسب مرة وحدة. إذا تغيّر هذا مستقبلاً، بنبلغك قبلها بوقت كافٍ، ولك حرية الاستمرار أو حذف حسابك.</p>
<h4>3. الدفع والضمان</h4>
<ul>
  <li><b>الدفع داخل التطبيق («ادفع بأمان»):</b> عند تفعيله، ينحجز المبلغ عند بوابة دفع مرخّصة، وما يتحوّل للبائع إلا بعد ما يعاين المشتري السلعة ويعطيه كود التسليم.</li>
  <li><b>الاتفاق برا التطبيق:</b> سوق لا يستلم المبلغ ولا يحوّله ولا يقدر يرجّعه، والاتفاق والدفع والتسليم بين المستخدمين مباشرة وعلى مسؤوليتهم.</li>
  <li>سوق <b>لا يضمن</b> صحة الإعلانات، ولا جودة السلع، ولا جدية الأطراف، ولا إتمام أي تعامل.</li>
</ul>
<h4>4. التزاماتك كمستخدم</h4>
<ul>
  <li>تكون عمرك 18 سنة أو أكثر، أو تستخدم التطبيق بإشراف ولي أمرك.</li>
  <li>تكتب معلومات صحيحة عن نفسك وعن السلعة وسعرها وحالتها، وتنشر صوراً حقيقية لها.</li>
  <li>ما تنشر إعلانات ممنوعة (شوف قسم «الإعلانات الممنوعة»)، ولا إعلانات مضلّلة، ولا تتعمّد تكرار نفس الإعلان للإزعاج.</li>
  <li>ما تسيء لأحد، ولا تنصب، ولا تزعج المستخدمين، ولا تنتحل شخصية أحد أو شخصية فريق الدعم.</li>
  <li>تلتزم بالأنظمة المعمول بها في المملكة العربية السعودية.</li>
</ul>
<h4>5. البلاغات وإزالة المحتوى</h4>
<p>يحق لنا مراجعة البلاغات، وإخفاء أو حذف أي إعلان أو تعليق مخالف، وإيقاف أي حساب يخالف هذه الشروط، بدون إشعار مسبق عند الحاجة.</p>
<h4>6. حسابك</h4>
<p>أنت مسؤول عن حسابك وما يُنشر منه. تقدر <b>تحذف حسابك في أي وقت</b> من: حسابي ← الإعدادات ← حذف الحساب.</p>
<h4>7. حدود المسؤولية</h4>
<p>المنصة مقدّمة «كما هي». سوق غير مسؤول عن أي خسارة أو ضرر ينتج عن تعامل بين المستخدمين أو عن الاعتماد على محتوى منشور من مستخدم.</p>
<h4>8. تعديل الشروط</h4>
<p>ممكن نحدّث هذه الشروط من وقت لآخر، وننشر التاريخ الجديد أعلى الصفحة. استمرارك في الاستخدام بعد التحديث يعني موافقتك عليه.</p>
<h4>9. النظام المطبّق</h4>
<p>تخضع هذه الشروط لأنظمة المملكة العربية السعودية.</p>
<h4>10. التواصل</h4>
<p>من داخل التطبيق: ${supportPath()}.</p>`; },
  },
  privacy: {
    title: 'سياسة الخصوصية',
    get html() { return `
<p class="lg-upd">آخر تحديث: ${LEGAL_UPDATED}</p>
<p>خصوصيتك مهمة لنا. هنا نوضح وش البيانات اللي نستخدمها وليش، وكيف تتحكم فيها.</p>
<h4>1. البيانات اللي نجمعها</h4>
<ul>
  <li><b>بيانات الدخول:</b> رقم الجوال أو الإيميل اللي تسجّل فيه.</li>
  <li><b>ملفك:</b> الاسم اللي تختاره، وصورتك إذا أضفتها.</li>
  <li><b>المحتوى:</b> إعلاناتك وصورها، تعليقاتك، رسائلك، طلباتك، وتقييماتك.</li>
  <li><b>الموقع:</b> الحي اللي تختاره. وإذا سمحت بتحديد الموقع، نستخدمه لحظياً عشان نعرض القريب منك ونقترح حيّك، وما نعرض مكانك الدقيق لأحد.</li>
  <li><b>بيانات اختيارية:</b> تاريخ ميلادك إذا أضفته، وما يشوفه غيرك. والإعلانات اللي تحفظها في المفضلة، ويظهر للناس عددها بس بدون اسمك.</li>
  <li><b>الإعدادات:</b> مثل حجم الخط والمظهر واللغة.</li>
</ul>
<h4>2. ليش نستخدمها</h4>
<ul>
  <li>عشان تسجّل وتنشر وتتواصل مع البائعين والمشترين.</li>
  <li>عشان نعرض لك الإعلانات القريبة ونقدّر السعر العادل.</li>
  <li>عشان نحمي المستخدمين من الاحتيال والحسابات الوهمية ونراجع البلاغات.</li>
</ul>
<h4>3. وش يشوف الناس منك</h4>
<ul>
  <li>اسمك وصورتك وإعلاناتك وتعليقاتك وتقييماتك.</li>
  <li><b>رقم جوالك ما يظهر</b> إلا إذا فعّلت «إظهار رقمي» في الإعلان.</li>
  <li>موقع الإعلان يظهر على مستوى الحي، إلا إذا اختار البائع يعرض موقعه الدقيق.</li>
</ul>
<h4>4. المشاركة مع جهات ثانية</h4>
<p><b>ما نبيع بياناتك</b> ولا نشاركها لأغراض إعلانية. تنحفظ عند مزوّد الخدمة المذكور في البند 5 عشان يشتغل التطبيق، وغير كذا ما نفصح عنها إلا إذا طلبتها جهة رسمية مختصة حسب الأنظمة.</p>
<h4>5. التخزين</h4>
<p>حسابك وإعلاناتك وصورك وتعليقاتك ورسائلك تنحفظ في تخزين سحابي عند مزوّد خدمة نستخدمه لتشغيل التطبيق. وبعض الأشياء، مثل إعدادات المظهر وحجم الخط، تبقى على جهازك.</p>
<h4>6. حقوقك</h4>
<ul>
  <li>تعدّل اسمك وصورتك وإعلاناتك في أي وقت.</li>
  <li>تحذف أي إعلان أو تعليق لك.</li>
  <li><b>تحذف حسابك وكل بياناته</b> من: حسابي ← الإعدادات ← حذف الحساب.</li>
</ul>
<h4>7. الأطفال</h4>
<p>التطبيق موجّه لمن عمره 18 سنة أو أكثر، وما نجمع بيانات الأطفال عن قصد.</p>
<h4>8. التواصل</h4>
<p>لأي سؤال عن خصوصيتك: ${supportPath()}.</p>`; },
  },
  banned: {
    title: 'الإعلانات الممنوعة',
    html: `
<p>عشان يبقى سوق آمن ونظامي، <b>يمنع</b> نشر أي إعلان من هذي الأنواع، والإعلان المخالف ينحذف وممكن يتوقف الحساب:</p>
<ul>
  <li>الأسلحة النارية والذخيرة والصواعق. الألعاب والعدّة مثل المسدس الحراري مسموحة.</li>
  <li>المخدرات والمشروبات الكحولية.</li>
  <li>الأدوية بكل أنواعها، حتى لو معك وصفة، والمنشطات والهرمونات.</li>
  <li>السلع المقلّدة اللي عليها اسم أو شعار ماركة.</li>
  <li>الوثائق الرسمية، والشرائح المسجّلة باسم غيرك، وبيع الحسابات والمتابعين.</li>
  <li>أجهزة التجسس والتنصت والتشويش، والألعاب النارية.</li>
  <li>الحيوانات المهددة بالانقراض ومنتجاتها، مثل العاج.</li>
  <li>القروض وجمع الأموال للاستثمار، وبيع العملات الرقمية.</li>
  <li>المنتجات الجنسية والمحتوى الإباحي.</li>
  <li>المسروقات، وأي شي يمنعه النظام في المملكة.</li>
</ul>
<p>خل إعلانك واضح وصادق، وعن سلعة أو خدمة أو طلب. لو تكرر بالغلط احذف الزايد. اللي نوقفه هو التضليل والتكرار المتعمّد للإزعاج.</p>
<p>شفت إعلان مخالف؟ افتحه واضغط «🚩 الإبلاغ عن الإعلان»، ونراجعه بأسرع وقت.</p>`,
  },
};
// English wording of the same pages, section for section: change both together.
const supportPathEn = () => `Profile → ${document.documentElement.classList.contains('desk') ? '' : 'Help & support → '}Contact support`;
const LEGAL_EN = {
  about: {
    title: 'About Souq',
    html: `
<p><b>Souq</b> is a classifieds marketplace for used and new items that makes it easy to buy and sell with people near you: write your ad in one sentence or with your voice, see nearby listings on the map, and know the fair price before you buy.</p>
<h4>Souq’s 1% commission after the sale</h4>
<p>When the item is sold, Souq’s commission is <b>1%</b> of the item’s total price, paid by the seller.</p>
<h4>What exactly does Souq do?</h4>
<ul>
  <li>We show listings and make it easy for buyers and sellers to talk <b>directly</b> with each other.</li>
  <li><b>If you pay inside the app (“Pay safely”):</b> once in-app payment is available, a licensed payment gateway holds the money, and the seller gets it only after you inspect the item and give them the handover code.</li>
  <li><b>If you agree outside the app:</b> payment is directly between you and the other person. Souq does not receive the money and cannot refund it.</li>
  <li><b>We don’t guarantee the item itself:</b> inspect it carefully before you give the code or pay.</li>
</ul>
<h4>Deal safely</h4>
<ul>
  <li>Inspect the item and check its condition before you agree.</li>
  <li>Check who you are dealing with and the details of the deal before any payment.</li>
  <li>Report any suspicious listing or person with the “🚩 Report” button.</li>
</ul>`,
  },
  terms: {
    title: 'Terms of use',
    get html() { return `
<p class="lg-upd">Last updated: 26 December 2026</p>
<p>By using the Souq app you agree to these terms. If you don’t agree to them, don’t use the app.</p>
<h4>1. What the service is</h4>
<p>Souq is a platform for showing classified listings and helping buyers and sellers contact each other directly. The platform is <b>not a party</b> to any deal. It does not own the items listed, and it does not sell or buy them. For payments inside the app, our role is to organize the steps of the order, and the money is with the payment gateway.</p>
<h4>2. Souq’s commission</h4>
<p>When the item is sold, Souq’s commission is <b>1%</b> of the item’s total price. The seller owes it and is trusted to pay it, and it is charged once. If this changes in the future, we will tell you well in advance, and you are free to continue or to delete your account.</p>
<h4>3. Payment and guarantee</h4>
<ul>
  <li><b>Payment inside the app (“Pay safely”):</b> once it is available, a licensed payment gateway holds the money, and it is transferred to the seller only after the buyer inspects the item and gives the seller the handover code.</li>
  <li><b>Deals agreed outside the app:</b> Souq does not receive or transfer the money and cannot refund it. The agreement, payment and handover are directly between users and at their own responsibility.</li>
  <li>Souq <b>does not guarantee</b> that listings are accurate, the quality of items, that the parties are serious, or that any deal will be completed.</li>
</ul>
<h4>4. Your obligations as a user</h4>
<ul>
  <li>You are 18 or older, or you use the app under the supervision of your guardian.</li>
  <li>You give correct information about yourself and about the item, its price and its condition, and you post real photos of it.</li>
  <li>You don’t post prohibited listings (see “Prohibited listings”) or misleading listings, and you don’t deliberately repeat the same listing to spam.</li>
  <li>You don’t insult, scam or harass anyone, and you don’t impersonate another person or the support team.</li>
  <li>You follow the laws and regulations in force in the Kingdom of Saudi Arabia.</li>
</ul>
<h4>5. Reports and removing content</h4>
<p>We have the right to review reports, to hide or delete any listing or comment that breaks the rules, and to suspend any account that breaks these terms, without prior notice when needed.</p>
<h4>6. Your account</h4>
<p>You are responsible for your account and for what is posted from it. You can <b>delete your account at any time</b> from: Profile → Settings → Delete account.</p>
<h4>7. Limits of liability</h4>
<p>The platform is provided “as is”. Souq is not responsible for any loss or damage that results from dealings between users or from relying on content posted by a user.</p>
<h4>8. Changes to these terms</h4>
<p>We may update these terms from time to time, and we will show the new date at the top of the page. If you keep using the app after an update, you agree to it.</p>
<h4>9. Governing law</h4>
<p>These terms are governed by the laws of the Kingdom of Saudi Arabia.</p>
<h4>10. Contact</h4>
<p>Inside the app: ${supportPathEn()}.</p>`; },
  },
  privacy: {
    title: 'Privacy policy',
    get html() { return `
<p class="lg-upd">Last updated: 26 December 2026</p>
<p>Your privacy matters to us. Here we explain what data we use and why, and how you control it.</p>
<h4>1. The data we collect</h4>
<ul>
  <li><b>Login details:</b> the mobile number or email you sign in with.</li>
  <li><b>Your profile:</b> the name you choose, and your photo if you add one.</li>
  <li><b>Content:</b> your listings and their photos, your comments, messages, requests and reviews.</li>
  <li><b>Location:</b> the district you choose. If you allow location access, we use it only at that moment to show what is near you and suggest your district, and we don’t show your exact location to anyone.</li>
  <li><b>Optional data:</b> your birthday if you add it, which only you can see. And the listings you save to your favorites: people see only how many times a listing was saved, never your name.</li>
  <li><b>Settings:</b> such as text size, appearance and language.</li>
</ul>
<h4>2. Why we use it</h4>
<ul>
  <li>So you can sign in, post, and contact sellers and buyers.</li>
  <li>To show you nearby listings and estimate the fair price.</li>
  <li>To protect users from fraud and fake accounts, and to review reports.</li>
</ul>
<h4>3. What people see about you</h4>
<ul>
  <li>Your name, photo, listings, comments and reviews.</li>
  <li><b>Your mobile number is not shown</b> unless you turn on “Show my number” in the listing.</li>
  <li>A listing’s location is shown at district level, unless the seller chooses to show their exact location.</li>
</ul>
<h4>4. Sharing with others</h4>
<p><b>We don’t sell your data</b> or share it for advertising. It is stored with the service provider mentioned in section 5 so the app can work. Other than that, we disclose it only if a competent official authority requests it under the law.</p>
<h4>5. Storage</h4>
<p>Your account, listings, photos, comments and messages are kept in cloud storage with a service provider we use to run the app. Some things, such as appearance and text size settings, stay on your device.</p>
<h4>6. Your rights</h4>
<ul>
  <li>Edit your name, photo and listings at any time.</li>
  <li>Delete any listing or comment of yours.</li>
  <li><b>Delete your account and all its data</b> from: Profile → Settings → Delete account.</li>
</ul>
<h4>7. Children</h4>
<p>The app is meant for people aged 18 or older, and we don’t knowingly collect children’s data.</p>
<h4>8. Contact</h4>
<p>For any question about your privacy: ${supportPathEn()}.</p>`; },
  },
  banned: {
    title: 'Prohibited listings',
    html: `
<p>To keep Souq safe and lawful, posting any listing of these kinds is <b>not allowed</b>. A listing that breaks this rule is deleted, and the account may be suspended:</p>
<ul>
  <li>Firearms, ammunition and electric stun devices. Toys and tools, such as a heat gun, are allowed.</li>
  <li>Narcotics and alcoholic drinks.</li>
  <li>Medicines of all kinds, even if you have a prescription, and performance enhancers and hormones.</li>
  <li>Counterfeit goods that carry a brand’s name or logo.</li>
  <li>Official documents, SIM cards registered in someone else’s name, and the sale of accounts and followers.</li>
  <li>Spying, eavesdropping and jamming devices, and fireworks.</li>
  <li>Endangered animals and products made from them, such as ivory.</li>
  <li>Loans, raising money for investment, and the sale of cryptocurrencies.</li>
  <li>Sexual products and pornographic content.</li>
  <li>Stolen goods, and anything prohibited by law in the Kingdom.</li>
</ul>
<p>Keep your listing clear and honest, and about an item, a service or a request. If it was repeated by mistake, delete the extra one. What we stop is misleading listings and deliberate repetition to spam.</p>
<p>Seen a listing that breaks the rules? Open it and tap “🚩 Report this listing”, and we will review it as soon as possible.</p>`,
  },
};
// كلمات واضحة تدل على إعلان ممنوع (تُفحص على النص بعد التطبيع)
const BANNED_RULES = [
  ['الأسلحة والذخيرة', ['سلاح', 'اسلحه', 'مسدس', 'رشاش', 'كلاشن', 'كلاشنكوف', 'ذخيره', 'طلقات', 'بندقيه', 'شوزن', 'صاعق كهربائي']],
  ['المخدرات والممنوعات', ['حشيش', 'مخدر', 'مخدرات', 'كبتاجون', 'شبو', 'هيروين', 'كوكايين', 'ترامادول', 'ليريكا', 'زاناكس']],
  ['المشروبات الكحولية', ['خمر', 'خمور', 'ويسكي', 'فودكا', 'نبيذ']],
  ['الأدوية والإبر', ['ابر تخسيس', 'اوزمبك', 'مونجارو', 'منشطات', 'هرمون نمو', 'ستيرويد', 'دواء بوصفه']],
  ['السلع المقلّدة', ['تقليد', 'مقلد', 'كوبي', 'ماستر كوبي', 'هاي كوبي', 'replica']],
  ['الوثائق والحسابات والشرائح', ['حساب سناب', 'حساب تيك توك', 'حساب انستقرام', 'متابعين', 'شريحه باسم', 'شرائح باسم', 'سجل تجاري للبيع', 'هويه وطنيه']],
  ['أجهزة التجسس والتشويش', ['جهاز تشويش', 'جهاز تجسس', 'كاميرا مخفيه', 'جهاز تنصت']],
  ['الألعاب النارية', ['العاب ناريه', 'طراطيع', 'مفرقعات']],
  ['القروض والاستثمار', ['قرض', 'قروض', 'تمويل شخصي', 'استثمار مضمون', 'ارباح يوميه', 'ارباح مضمونه', 'بيتكوين', 'عملات رقميه']],
];
function bannedHit(text) {
  const t = ' ' + (typeof norm === 'function' ? norm(text) : String(text).toLowerCase()) + ' ';
  for (const [name, words] of BANNED_RULES) {
    for (const w of words) if (new RegExp('(\\s)(ال|و|ب|بال)?' + w + '(ات|ه|ين)?(\\s)').test(t)) return { name, word: w };
  }
  return null;
}
