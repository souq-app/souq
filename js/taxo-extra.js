/* تفرعات الأقسام — موسّعة على طريقة تقسيم الحراج (الشركة/النوع ← الموديل/التصنيف)
   الصيغة: موديل = [id, 'عربي', 'English', ...كلمات بديلة]  ،  شركة/نوع = { id, n: ['عربي','English',...], models, alias } */
(() => {
  const addModels = (cat, bid, models) => { const b = taxoBrand(cat, bid); if (b) models.forEach(m => { if (!b.models.some(x => x[0] === m[0])) b.models.push(m); }); };
  const addBrands = (cat, brands) => { const t = TAXO[cat]; brands.forEach(b => { if (!t.brands.some(x => x.id === b.id)) t.brands.push(b); }); };

  /* ── السيارات: موديلات أكثر + شركات أكثر ── */
  addModels('cars', 'toyota', [['fortuner', 'فورتشنر', 'Fortuner'], ['rav4', 'راف فور', 'RAV4', 'راف4'], ['avalon', 'أفالون', 'Avalon', 'افالون'], ['fj', 'إف جي', 'FJ Cruiser', 'اف جي'], ['sequoia', 'سيكويا', 'Sequoia'], ['shas', 'شاص', 'Land Cruiser Pickup'], ['hiace', 'هايس', 'Hiace'], ['coaster', 'كوستر', 'Coaster'], ['innova', 'إنوفا', 'Innova', 'انوفا'], ['rush', 'راش', 'Rush']]);
  addModels('cars', 'hyundai', [['azera', 'أزيرا', 'Azera', 'ازيرا'], ['santafe', 'سنتافي', 'Santa Fe', 'سنتا في'], ['creta', 'كريتا', 'Creta'], ['h1', 'H1', 'H1', 'اتش ون'], ['palisade', 'باليسيد', 'Palisade'], ['kona', 'كونا', 'Kona']]);
  addModels('cars', 'nissan', [['pathfinder', 'باثفايندر', 'Pathfinder'], ['xtrail', 'إكس تريل', 'X-Trail', 'اكس تريل'], ['maxima', 'ماكسيما', 'Maxima'], ['navara', 'نافارا', 'Navara'], ['kicks', 'كيكس', 'Kicks'], ['urvan', 'أورفان', 'Urvan', 'اورفان']]);
  addModels('cars', 'ford', [['f150', 'إف 150', 'F-150', 'اف 150', 'f150'], ['mustang', 'موستنج', 'Mustang', 'موستانج'], ['ranger', 'رينجر', 'Ranger'], ['edge', 'إيدج', 'Edge'], ['bronco', 'برونكو', 'Bronco']]);
  addModels('cars', 'chevrolet', [['caprice', 'كابرس', 'Caprice', 'كابريس'], ['suburban', 'سوبربان', 'Suburban'], ['camaro', 'كمارو', 'Camaro', 'كامارو'], ['trailblazer', 'تريل بليزر', 'Trailblazer'], ['captiva', 'كابتيفا', 'Captiva'], ['groove', 'جروف', 'Groove']]);
  addModels('cars', 'gmc', [['acadia', 'أكاديا', 'Acadia', 'اكاديا'], ['terrain', 'تيرين', 'Terrain'], ['savana', 'سافانا', 'Savana']]);
  addModels('cars', 'kia', [['sorento', 'سورينتو', 'Sorento'], ['telluride', 'تيلورايد', 'Telluride'], ['pegas', 'بيجاس', 'Pegas'], ['rio', 'ريو', 'Rio'], ['carnival', 'كرنفال', 'Carnival'], ['seltos', 'سيلتوس', 'Seltos']]);
  addModels('cars', 'honda', [['crv', 'سي آر في', 'CR-V', 'crv'], ['pilot', 'بايلوت', 'Pilot'], ['city', 'سيتي', 'City']]);
  addModels('cars', 'lexus', [['gx', 'GX', 'GX'], ['ls', 'LS', 'LS'], ['nx', 'NX', 'NX'], ['ux', 'UX', 'UX']]);
  addModels('cars', 'mercedes', [['g', 'G-Class', 'G-Class', 'جي كلاس'], ['gle', 'GLE', 'GLE'], ['glc', 'GLC', 'GLC'], ['cla', 'CLA', 'CLA']]);
  addBrands('cars', [
    { id: 'mazda', n: ['مازدا', 'Mazda'], models: [['m6', 'مازدا 6', 'Mazda 6'], ['m3', 'مازدا 3', 'Mazda 3'], ['cx5', 'CX-5', 'CX-5', 'cx5'], ['cx9', 'CX-9', 'CX-9', 'cx9']] },
    { id: 'mitsubishi', n: ['ميتسوبيشي', 'Mitsubishi', 'متسوبيشي'], models: [['pajero', 'باجيرو', 'Pajero'], ['lancer', 'لانسر', 'Lancer'], ['l200', 'L200', 'L200'], ['attrage', 'أتراج', 'Attrage', 'اتراج']], alias: ['باجيرو'] },
    { id: 'isuzu', n: ['إيسوزو', 'Isuzu', 'ايسوزو'], models: [['dmax', 'دي ماكس', 'D-Max'], ['npr', 'NPR', 'NPR']] },
    { id: 'jeep', n: ['جيب', 'Jeep'], models: [['wrangler', 'رانجلر', 'Wrangler', 'رانقلر'], ['grandcherokee', 'جراند شيروكي', 'Grand Cherokee', 'شيروكي'], ['compass', 'كومباس', 'Compass']] },
    { id: 'dodge', n: ['دودج', 'Dodge'], models: [['charger', 'تشارجر', 'Charger', 'شارجر'], ['durango', 'دورانجو', 'Durango'], ['ram', 'رام', 'RAM'], ['challenger', 'تشالنجر', 'Challenger', 'شالنجر']] },
    { id: 'chrysler', n: ['كرايسلر', 'Chrysler'], models: [['c300', '300', '300C']] },
    { id: 'bmw', n: ['بي إم دبليو', 'BMW', 'بي ام', 'بي ام دبليو'], models: [['s3', 'الفئة الثالثة', '3 Series'], ['s5', 'الفئة الخامسة', '5 Series'], ['s7', 'الفئة السابعة', '7 Series'], ['x5', 'X5', 'X5'], ['x6', 'X6', 'X6']] },
    { id: 'audi', n: ['أودي', 'Audi', 'اودي'], models: [['a4', 'A4', 'A4'], ['a6', 'A6', 'A6'], ['a8', 'A8', 'A8'], ['q7', 'Q7', 'Q7'], ['q8', 'Q8', 'Q8']] },
    { id: 'vw', n: ['فولكس واجن', 'Volkswagen', 'فولكس'], models: [['touareg', 'طوارق', 'Touareg'], ['tiguan', 'تيجوان', 'Tiguan'], ['passat', 'باسات', 'Passat'], ['golf', 'جولف', 'Golf']] },
    { id: 'porsche', n: ['بورش', 'Porsche'], models: [['cayenne', 'كايين', 'Cayenne'], ['macan', 'ماكان', 'Macan'], ['911', '911', '911'], ['panamera', 'باناميرا', 'Panamera']] },
    { id: 'landrover', n: ['لاند روفر', 'Land Rover', 'رنج روفر', 'رنج'], models: [['sport', 'رنج سبورت', 'Range Rover Sport', 'رنج روفر سبورت'], ['rangerover', 'رنج روفر', 'Range Rover'], ['defender', 'ديفندر', 'Defender'], ['discovery', 'ديسكفري', 'Discovery']] },
    { id: 'cadillac', n: ['كاديلاك', 'Cadillac'], models: [['escalade', 'إسكاليد', 'Escalade', 'اسكاليد'], ['ct5', 'CT5', 'CT5']], alias: ['اسكاليد'] },
    { id: 'lincoln', n: ['لينكون', 'Lincoln', 'لنكولن'], models: [['navigator', 'نافيجيتور', 'Navigator'], ['aviator', 'أفياتور', 'Aviator']] },
    { id: 'infiniti', n: ['إنفينيتي', 'Infiniti', 'انفنتي'], models: [['qx80', 'QX80', 'QX80'], ['q50', 'Q50', 'Q50']] },
    { id: 'suzuki', n: ['سوزوكي', 'Suzuki'], models: [['jimny', 'جيمني', 'Jimny'], ['swift', 'سويفت', 'Swift'], ['dzire', 'ديزاير', 'Dzire'], ['vitara', 'فيتارا', 'Vitara']], alias: ['جيمني'] },
    { id: 'changan', n: ['شانجان', 'Changan', 'شانقان'], models: [['cs35', 'CS35', 'CS35'], ['cs75', 'CS75', 'CS75'], ['cs95', 'CS95', 'CS95'], ['alsvin', 'السفن', 'Alsvin']] },
    { id: 'geely', n: ['جيلي', 'Geely'], models: [['coolray', 'كولراي', 'Coolray'], ['emgrand', 'إمجراند', 'Emgrand', 'امجراند'], ['monjaro', 'مونجارو', 'Monjaro']] },
    { id: 'mg', n: ['إم جي', 'MG', 'ام جي'], models: [['mg5', 'MG5', 'MG5'], ['zs', 'ZS', 'ZS'], ['rx5', 'RX5', 'RX5'], ['gt', 'GT', 'GT']] },
    { id: 'haval', n: ['هافال', 'Haval'], models: [['h6', 'H6', 'H6'], ['jolion', 'جوليون', 'Jolion']] },
    { id: 'tank', n: ['تانك', 'Tank'], models: [['t300', 'تانك 300', 'Tank 300'], ['t500', 'تانك 500', 'Tank 500']] },
  ]);

  /* ── الجوالات: موديلات أكثر ── */
  addModels('phones', 'samsung', [['s25u', 'جالكسي S25 ألترا', 'Galaxy S25 Ultra', 'S25 الترا'], ['s25', 'جالكسي S25', 'Galaxy S25'], ['s24', 'جالكسي S24', 'Galaxy S24'], ['flip', 'جالكسي Z فليب', 'Galaxy Z Flip', 'فليب'], ['a55', 'جالكسي A55', 'Galaxy A55'], ['a35', 'جالكسي A35', 'Galaxy A35']]);
  addBrands('phones', [
    { id: 'oppo', n: ['أوبو', 'Oppo', 'اوبو'], models: [['reno', 'رينو', 'Reno'], ['find', 'فايند', 'Find X']] },
    { id: 'honor', n: ['هونر', 'Honor', 'اونر'], models: [['magic', 'ماجيك', 'Magic'], ['x9', 'X9', 'X9']] },
    { id: 'nokia', n: ['نوكيا', 'Nokia'], models: [['basic', 'جوال أزرار', 'Feature phone', 'ابو كشاف']] },
  ]);

  /* ── أقسام جديدة بتفرعاتها ── */
  const T = (level1, level2, brands, extra = {}) => ({ level1, level2, brands, ...extra });
  Object.assign(TAXO, {
    realestate: T('النوع', 'العرض', [
      { id: 'apt', n: ['شقق', 'Apartments', 'شقة', 'شقه'], models: [['sale', 'للبيع', 'For sale', 'تمليك'], ['rent', 'للإيجار', 'For rent', 'للايجار', 'ايجار']] },
      { id: 'villa', n: ['فلل', 'Villas', 'فيلا', 'فله', 'دوبلكس'], models: [['sale', 'للبيع', 'For sale'], ['rent', 'للإيجار', 'For rent', 'للايجار']] },
      { id: 'land', n: ['أراضي', 'Land', 'ارض', 'أرض', 'اراضي'], models: [['res', 'سكني', 'Residential'], ['com', 'تجاري', 'Commercial'], ['farm', 'زراعي', 'Agricultural']] },
      { id: 'building', n: ['عماير', 'Buildings', 'عمارة', 'عماره'], models: [['sale', 'للبيع', 'For sale'], ['rent', 'للإيجار', 'For rent']] },
      { id: 'rest', n: ['استراحات', 'Rest houses', 'استراحه', 'استراحة', 'شاليه'], models: [['sale', 'للبيع', 'For sale'], ['rent', 'للإيجار', 'For rent', 'يومي']] },
      { id: 'shop', n: ['محلات', 'Shops', 'محل', 'معرض'], models: [['sale', 'تقبيل/للبيع', 'For sale', 'تقبيل'], ['rent', 'للإيجار', 'For rent']] },
      { id: 'farmh', n: ['مزارع', 'Farms', 'مزرعه', 'مزرعة'], models: [['sale', 'للبيع', 'For sale'], ['rent', 'للإيجار', 'For rent']] },
    ]),
    electronics: T('النوع', 'الماركة', [
      { id: 'laptop', n: ['لابتوبات', 'Laptops', 'لابتوب', 'لاب توب'], models: [['macbook', 'ماك بوك', 'MacBook', 'ماكبوك'], ['dell', 'ديل', 'Dell'], ['hp', 'إتش بي', 'HP', 'اتش بي'], ['lenovo', 'لينوفو', 'Lenovo'], ['asus', 'أسوس', 'ASUS', 'اسوس'], ['msi', 'MSI', 'MSI']] },
      { id: 'tablet', n: ['تابلت', 'Tablets', 'ايباد', 'آيباد', 'تابلت'], models: [['ipad', 'آيباد', 'iPad', 'ايباد'], ['ipadpro', 'آيباد برو', 'iPad Pro', 'ايباد برو'], ['tab', 'جالكسي تاب', 'Galaxy Tab']] },
      { id: 'tv', n: ['شاشات وتلفزيونات', 'TVs', 'شاشه', 'شاشة', 'تلفزيون'], models: [['samsungtv', 'سامسونج', 'Samsung'], ['lg', 'إل جي', 'LG', 'ال جي'], ['sony', 'سوني', 'Sony'], ['tcl', 'TCL', 'TCL']] },
      { id: 'pc', n: ['كمبيوتر وقطع', 'PC & parts', 'كمبيوتر', 'بي سي', 'كرت شاشه'], models: [['desktop', 'جهاز مكتبي', 'Desktop', 'تجميعه'], ['gpu', 'كروت شاشة', 'GPUs', 'كرت شاشه'], ['monitor', 'شاشات كمبيوتر', 'Monitors']] },
      { id: 'camera', n: ['كاميرات', 'Cameras', 'كاميرا', 'كاميره'], models: [['canon', 'كانون', 'Canon'], ['nikon', 'نيكون', 'Nikon'], ['sonycam', 'سوني', 'Sony'], ['gopro', 'جو برو', 'GoPro', 'قوبرو'], ['security', 'كاميرات مراقبة', 'Security cams', 'مراقبه']] },
      { id: 'audio', n: ['سماعات وصوتيات', 'Audio', 'سماعه', 'سماعات', 'ايربودز'], models: [['airpods', 'إيربودز', 'AirPods', 'ايربودز'], ['headphones', 'سماعات رأس', 'Headphones'], ['speaker', 'مكبرات صوت', 'Speakers', 'سبيكر']] },
      { id: 'printer', n: ['طابعات', 'Printers', 'طابعه', 'طابعة'], models: [] },
    ]),
    appliances: T('النوع', 'التصنيف', [
      { id: 'ac', n: ['مكيفات', 'ACs', 'مكيف'], models: [['split', 'سبليت', 'Split'], ['window', 'شباك', 'Window'], ['stand', 'دولابي', 'Standing'], ['central', 'مركزي', 'Central']] },
      { id: 'fridge', n: ['ثلاجات', 'Fridges', 'ثلاجه', 'ثلاجة', 'فريزر'], models: [['double', 'بابين', 'Two-door'], ['side', 'سايد باي سايد', 'Side-by-side'], ['freezer', 'فريزر', 'Freezer']] },
      { id: 'washer', n: ['غسالات', 'Washers', 'غساله', 'غسالة', 'نشافه'], models: [['front', 'أمامية', 'Front-load'], ['top', 'علوية', 'Top-load'], ['dryer', 'نشافة', 'Dryer', 'نشافه'], ['dish', 'غسالة صحون', 'Dishwasher', 'صحون']] },
      { id: 'oven', n: ['أفران وطباخات', 'Ovens', 'فرن', 'طباخ', 'طباخه'], models: [['gas', 'غاز', 'Gas'], ['electric', 'كهرب', 'Electric'], ['micro', 'مايكرويف', 'Microwave', 'ميكرويف']] },
      { id: 'water', n: ['برادات وفلاتر', 'Water coolers', 'براده', 'برادة', 'فلتر'], models: [] },
      { id: 'small', n: ['أجهزة صغيرة', 'Small appliances', 'مكنسه', 'مكنسة', 'قهوه', 'مكينة قهوة'], models: [['vacuum', 'مكانس', 'Vacuums', 'مكنسه'], ['coffee', 'مكائن قهوة', 'Coffee machines', 'مكينة قهوه'], ['blender', 'خلاطات', 'Blenders', 'خلاط']] },
    ]),
    games: T('الجهاز', 'النوع', [
      { id: 'ps', n: ['بلايستيشن', 'PlayStation', 'بلايستيشن', 'سوني', 'ps'], models: [['ps5', 'بلايستيشن 5', 'PS5', 'بلي 5', 'ps5'], ['ps4', 'بلايستيشن 4', 'PS4', 'بلي 4', 'ps4'], ['pspro', 'PS5 برو', 'PS5 Pro']] },
      { id: 'xbox', n: ['إكس بوكس', 'Xbox', 'اكس بوكس', 'اكسبوكس'], models: [['seriesx', 'سيريس X', 'Series X'], ['seriess', 'سيريس S', 'Series S']] },
      { id: 'nintendo', n: ['نينتندو', 'Nintendo', 'سويتش'], models: [['switch', 'سويتش', 'Switch'], ['switch2', 'سويتش 2', 'Switch 2']] },
      { id: 'gpc', n: ['ألعاب كمبيوتر', 'PC gaming', 'قيمنق', 'جيمنج'], models: [] },
      { id: 'discs', n: ['أشرطة ألعاب', 'Game discs', 'شريط', 'اشرطه', 'سيدي'], models: [] },
      { id: 'acc', n: ['يدات وملحقات', 'Controllers & accessories', 'يد', 'يدة', 'جويستك'], models: [] },
    ]),
    parts: T('القطعة', 'التصنيف', [
      { id: 'engine', n: ['مكائن وقيربوكسات', 'Engines & gearboxes', 'مكينه', 'مكينة', 'محرك', 'قير'], models: [['engine', 'مكينة', 'Engine', 'مكينه'], ['gear', 'قير', 'Gearbox']] },
      { id: 'body', n: ['بودي وصدامات', 'Body parts', 'صدام', 'شنطه', 'رفرف', 'باب'], models: [['front', 'صدام أمامي', 'Front bumper'], ['rear', 'صدام خلفي', 'Rear bumper'], ['doors', 'أبواب', 'Doors']] },
      { id: 'lights', n: ['أنوار وإسطبات', 'Lights', 'اسطب', 'شمعات', 'انوار'], models: [] },
      { id: 'wheels', n: ['كفرات وجنوط', 'Tyres & rims', 'كفر', 'كفرات', 'جنوط', 'جنط'], models: [['tyres', 'كفرات', 'Tyres', 'كفر'], ['rims', 'جنوط', 'Rims', 'جنط']] },
      { id: 'battery', n: ['بطاريات', 'Batteries', 'بطاريه', 'بطارية'], models: [] },
      { id: 'caracc', n: ['إكسسوارات سيارات', 'Car accessories', 'شاشه سياره', 'كاميرا خلفيه', 'تظليل'], models: [] },
    ]),
    animals: T('النوع', 'السلالة', [
      { id: 'sheep', n: ['غنم', 'Sheep', 'خروف', 'خرفان', 'حري', 'طلي'], models: [['naimi', 'نعيمي', 'Naimi'], ['najdi', 'نجدي', 'Najdi'], ['harri', 'حري', 'Harri'], ['sawakni', 'سواكني', 'Sawakni'], ['barbari', 'بربري', 'Barbari']] },
      { id: 'goats', n: ['ماعز', 'Goats', 'تيس', 'عنز', 'معز'], models: [['shami', 'شامي', 'Shami'], ['ardi', 'عارضي', 'Ardi'], ['habashi', 'حبشي', 'Habashi']] },
      { id: 'camels', n: ['إبل', 'Camels', 'ابل', 'ناقه', 'ناقة', 'قعود', 'حاشي'], models: [['majaheem', 'مجاهيم', 'Majaheem'], ['wadh', 'وضح', 'Wadh'], ['hashi', 'حشوان', 'Calves', 'حاشي']] },
      { id: 'cows', n: ['أبقار', 'Cows', 'بقر', 'بقره', 'عجل'], models: [] },
      { id: 'horses', n: ['خيل', 'Horses', 'حصان', 'فرس', 'مهر'], models: [['arabian', 'عربي', 'Arabian'], ['english', 'إنجليزي', 'Thoroughbred']] },
      { id: 'birds', n: ['طيور', 'Birds', 'حمام', 'دجاج', 'ببغاء', 'صقر'], models: [['pigeons', 'حمام', 'Pigeons'], ['chickens', 'دجاج', 'Chickens'], ['parrots', 'ببغاوات', 'Parrots', 'ببغاء', 'كوكتيل'], ['falcons', 'صقور', 'Falcons', 'صقر', 'شاهين']] },
      { id: 'cats', n: ['قطط', 'Cats', 'قطه', 'قطة', 'بسه'], models: [['persian', 'شيرازي', 'Persian'], ['scottish', 'سكوتش', 'Scottish Fold'], ['british', 'بريتش', 'British']] },
      { id: 'fish', n: ['أسماك زينة', 'Aquarium fish', 'سمك', 'حوض'], models: [] },
      { id: 'supplies', n: ['مستلزمات وأعلاف', 'Feed & supplies', 'علف', 'شعير', 'قفص'], models: [] },
    ]),
    fashion: T('النوع', 'التصنيف', [
      { id: 'men', n: ['رجالي', 'Men', 'ثوب', 'شماغ', 'بشت'], models: [['thobe', 'ثياب', 'Thobes', 'ثوب'], ['shemagh', 'أشمغة', 'Shemaghs', 'شماغ'], ['bisht', 'بشوت', 'Bishts', 'بشت']] },
      { id: 'women', n: ['نسائي', 'Women', 'عبايه', 'عباية', 'فستان'], models: [['abaya', 'عبايات', 'Abayas', 'عبايه'], ['dress', 'فساتين', 'Dresses', 'فستان']] },
      { id: 'perfume', n: ['عطور وبخور', 'Perfume & oud', 'عطر', 'عود', 'دهن', 'بخور'], models: [['men', 'رجالية', "Men's"], ['women', 'نسائية', "Women's"], ['oud', 'دهن عود', 'Oud oil', 'دهن'], ['incense', 'بخور', 'Incense']] },
      { id: 'bags', n: ['شنط', 'Bags', 'شنطه', 'شنطة'], models: [] },
      { id: 'shoes', n: ['أحذية', 'Shoes', 'جزمه', 'نعال', 'شوز'], models: [] },
      { id: 'glasses', n: ['نظارات', 'Eyewear', 'نظاره', 'نظارة'], models: [] },
      { id: 'jewelry', n: ['ذهب ومجوهرات', 'Jewellery', 'ذهب', 'خاتم', 'سبحه', 'مسباح'], models: [['gold', 'ذهب', 'Gold'], ['silver', 'فضة', 'Silver', 'فضه'], ['misbaha', 'مسابح', 'Prayer beads', 'سبحه', 'مسباح']] },
    ]),
    kids: T('النوع', 'التصنيف', [
      { id: 'stroller', n: ['عربيات أطفال', 'Strollers', 'عربيه', 'عربية اطفال'], models: [] },
      { id: 'carseat', n: ['كراسي سيارة', 'Car seats', 'كرسي سياره'], models: [] },
      { id: 'crib', n: ['أسرة أطفال', 'Cribs', 'سرير اطفال', 'مهد'], models: [] },
      { id: 'toys', n: ['ألعاب أطفال', 'Toys', 'لعبه', 'العاب اطفال'], models: [] },
      { id: 'clothes', n: ['ملابس أطفال', 'Kids clothes', 'ملابس اطفال'], models: [] },
    ]),
    sports: T('النوع', 'التصنيف', [
      { id: 'camping', n: ['كشتات ورحلات', 'Camping', 'خيمه', 'خيمة', 'كشته', 'دفايه', 'مولد'], models: [['tent', 'خيام', 'Tents', 'خيمه'], ['heater', 'دفايات', 'Heaters', 'دفايه'], ['gen', 'مولدات', 'Generators', 'مولد'], ['kit', 'عدة كشتة', 'Camping kit', 'عده']] },
      { id: 'bikes', n: ['دراجات', 'Bikes', 'سيكل', 'دباب', 'دراجه'], models: [['bicycle', 'هوائية', 'Bicycle', 'سيكل'], ['motor', 'نارية', 'Motorbike', 'دباب نارية'], ['atv', 'دبابات برية', 'ATV', 'دباب']] },
      { id: 'gym', n: ['أجهزة رياضية', 'Gym equipment', 'سير', 'دمبل', 'جهاز رياضي'], models: [['treadmill', 'سير', 'Treadmill'], ['weights', 'أوزان', 'Weights', 'دمبلز']] },
      { id: 'fishing', n: ['صيد', 'Fishing & hunting', 'سناره', 'صنارة', 'شبك'], models: [['sea', 'صيد بحري', 'Fishing'], ['hunt', 'مقناص', 'Hunting', 'مقناص']] },
      { id: 'boats', n: ['قوارب وجت سكي', 'Boats', 'قارب', 'طراد', 'جت سكي', 'دباب بحري'], models: [] },
    ]),
    equipment: T('النوع', 'التصنيف', [
      { id: 'heavy', n: ['معدات ثقيلة', 'Heavy machinery', 'شيول', 'حفار', 'بوكلين', 'كرين'], models: [['loader', 'شيولات', 'Loaders', 'شيول'], ['excavator', 'حفارات', 'Excavators', 'حفار', 'بوكلين'], ['crane', 'رافعات', 'Cranes', 'كرين', 'ونش'], ['bobcat', 'بوبكات', 'Bobcat']] },
      { id: 'trucks', n: ['شاحنات', 'Trucks', 'تريله', 'دينا', 'لوري', 'قلاب'], models: [['trailer', 'تريلات', 'Trailers', 'تريله'], ['dyna', 'دينات', 'Dynas', 'دينا'], ['tipper', 'قلابات', 'Tippers', 'قلاب'], ['tanker', 'وايتات', 'Tankers', 'وايت']] },
      { id: 'gens', n: ['مولدات وكمبروسرات', 'Generators', 'مولد', 'كمبروسر'], models: [] },
      { id: 'tools', n: ['عدد وأدوات', 'Tools', 'عده', 'دريل', 'مكينه لحام'], models: [['hand', 'عدة يدوية', 'Hand tools'], ['power', 'عدد كهربائية', 'Power tools', 'دريل'], ['weld', 'لحام', 'Welding', 'مكينة لحام']] },
      { id: 'resto', n: ['معدات مطاعم وكافيهات', 'Restaurant equipment', 'معدات مطعم', 'مكينة اسبريسو'], models: [] },
    ]),
  });

  // الإعلانات اللي ما تعرّفنا على شركتها/نوعها قبل (لأن التفرعات كانت أقل) نصنّفها الحين
  const fill = () => (S?.listings || []).forEach(l => {
    if (l.brand || !taxoOf(l.cat)) return;
    const x = detectTaxo(l.cat, `${l.title || ''} ${l.desc || ''}`);
    if (x.brand) { l.brand = x.brand; l.model = l.model || x.model; l.year = l.year || x.year; }
  });
  window.addEventListener('DOMContentLoaded', () => { let n = 0; fill(); const t = setInterval(() => { fill(); if (++n > 10) clearInterval(t); }, 3000); });
})();

/* New models go on top (newest first). To add the next generation: one line here.
   Order inside a generation matters for title matching: «برو ماكس» before «برو» before the plain name. */
(() => {
  const newest = (cat, bid, models) => {
    const b = taxoBrand(cat, bid); if (!b) return;
    models.slice().reverse().forEach(m => { if (!b.models.some(x => x[0] === m[0])) b.models.unshift(m); });
  };
  newest('phones', 'apple', [
    ['ip18pm', 'آيفون 18 برو ماكس', 'iPhone 18 Pro Max', 'ايفون 18 برو ماكس'],
    ['ip18p', 'آيفون 18 برو', 'iPhone 18 Pro', 'ايفون 18 برو'],
    ['ipfold', 'آيفون المطوي (فولد)', 'iPhone Fold', 'ايفون فولد', 'آيفون فولد', 'ايفون دو', 'آيفون دو', 'ايفون المطوي', 'ايفون مطوي'],
    ['ip18', 'آيفون 18', 'iPhone 18', 'ايفون 18'],
    ['ipair', 'آيفون إير', 'iPhone Air', 'ايفون اير', 'آيفون اير'],
    ['ip17e', 'آيفون 17e', 'iPhone 17e', 'ايفون 17 اي'],
  ]);
})();

/* Server model list (supabase/012_catalog_models.sql): new models appear without an app update.
   Merged on top of the built-in lists, newest first; the last copy is kept on the phone for offline starts.
   If the table isn't there yet, nothing changes. */
(() => {
  const KEY = 'souq_catalog_v1';
  const merge = rows => {
    (rows || []).slice().sort((a, b) => (b.rank || 100) - (a.rank || 100)).forEach(r => {
      const b = typeof taxoBrand === 'function' && taxoBrand(r.cat, r.brand); if (!b) return;
      const m = [r.id, r.ar, r.en || r.ar, ...(r.aliases || [])];
      const i = b.models.findIndex(x => x[0] === r.id);
      if (i >= 0) b.models.splice(i, 1);
      b.models.unshift(m);
    });
  };
  try { merge(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { }
  const pull = async (n = 0) => {
    if (typeof CLOUD === 'undefined' || !CLOUD.sb) { if (n < 20) setTimeout(() => pull(n + 1), 1500); return; }
    try {
      const { data, error } = await CLOUD.sb.from('catalog_models').select('cat,brand,id,ar,en,aliases,rank').eq('active', true).limit(2000);
      if (error || !Array.isArray(data)) return;
      localStorage.setItem(KEY, JSON.stringify(data)); merge(data);
    } catch { }
  };
  window.addEventListener('DOMContentLoaded', () => setTimeout(pull, 2500));
})();
