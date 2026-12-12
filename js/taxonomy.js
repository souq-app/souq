/* =========================================================
   سوق — شجرة الأقسام (القسم ← الشركة/النوع ← الموديل ← السنة)
   كل عنصر: [id, عربي, English, ...أسماء بديلة للمطابقة]
   ========================================================= */
const TAXO = {
  cars: {
    level1: 'الشركة', level2: 'الموديل', years: true,
    brands: [
      { id: 'toyota', n: ['تويوتا', 'Toyota'], models: [['camry', 'كامري', 'Camry'], ['landcruiser', 'لاندكروزر', 'Land Cruiser', 'لاند كروزر'], ['prado', 'برادو', 'Prado'], ['corolla', 'كورولا', 'Corolla'], ['hilux', 'هايلكس', 'Hilux'], ['yaris', 'يارس', 'Yaris']], alias: ['كامري', 'لاندكروزر', 'كورولا', 'هايلكس'] },
      { id: 'hyundai', n: ['هيونداي', 'Hyundai'], models: [['elantra', 'إلنترا', 'Elantra'], ['sonata', 'سوناتا', 'Sonata'], ['accent', 'أكسنت', 'Accent'], ['tucson', 'توسان', 'Tucson']], alias: ['النترا', 'سوناتا', 'اكسنت'] },
      { id: 'lexus', n: ['لكزس', 'Lexus'], models: [['es', 'ES', 'ES'], ['lx', 'LX', 'LX'], ['rx', 'RX', 'RX'], ['is', 'IS', 'IS']] },
      { id: 'kia', n: ['كيا', 'Kia'], models: [['k5', 'K5', 'K5'], ['sportage', 'سبورتاج', 'Sportage'], ['cerato', 'سيراتو', 'Cerato']] },
      { id: 'nissan', n: ['نيسان', 'Nissan'], models: [['patrol', 'باترول', 'Patrol'], ['altima', 'ألتيما', 'Altima'], ['sunny', 'صني', 'Sunny']], alias: ['باترول'] },
      { id: 'ford', n: ['فورد', 'Ford'], models: [['taurus', 'توروس', 'Taurus'], ['explorer', 'إكسبلورر', 'Explorer'], ['expedition', 'إكسبيدشن', 'Expedition']] },
      { id: 'gmc', n: ['جي إم سي', 'GMC', 'جمس'], models: [['yukon', 'يوكن', 'Yukon'], ['sierra', 'سييرا', 'Sierra']], alias: ['يوكن'] },
      { id: 'chevrolet', n: ['شفروليه', 'Chevrolet', 'شيفروليه'], models: [['tahoe', 'تاهو', 'Tahoe'], ['malibu', 'ماليبو', 'Malibu'], ['silverado', 'سلفرادو', 'Silverado']], alias: ['تاهو'] },
      { id: 'mercedes', n: ['مرسيدس', 'Mercedes'], models: [['c', 'C-Class', 'C-Class'], ['e', 'E-Class', 'E-Class'], ['s', 'S-Class', 'S-Class']] },
      { id: 'honda', n: ['هوندا', 'Honda'], models: [['accord', 'أكورد', 'Accord'], ['civic', 'سيفيك', 'Civic']], alias: ['اكورد'] },
    ],
  },
  phones: {
    level1: 'الشركة', level2: 'الموديل',
    brands: [
      { id: 'apple', n: ['آيفون', 'iPhone', 'ايفون', 'أبل'], models: [['ip17pm', 'آيفون 17 برو ماكس', 'iPhone 17 Pro Max'], ['ip17p', 'آيفون 17 برو', 'iPhone 17 Pro'], ['ip17', 'آيفون 17', 'iPhone 17'], ['ip16pm', 'آيفون 16 برو ماكس', 'iPhone 16 Pro Max'], ['ip16p', 'آيفون 16 برو', 'iPhone 16 Pro'], ['ip16', 'آيفون 16', 'iPhone 16'], ['ip15pm', 'آيفون 15 برو ماكس', 'iPhone 15 Pro Max'], ['ip15p', 'آيفون 15 برو', 'iPhone 15 Pro'], ['ip15', 'آيفون 15', 'iPhone 15'], ['ip14pm', 'آيفون 14 برو ماكس', 'iPhone 14 Pro Max'], ['ip14p', 'آيفون 14 برو', 'iPhone 14 Pro'], ['ip14', 'آيفون 14', 'iPhone 14'], ['ip13pm', 'آيفون 13 برو ماكس', 'iPhone 13 Pro Max'], ['ip13p', 'آيفون 13 برو', 'iPhone 13 Pro'], ['ip13', 'آيفون 13', 'iPhone 13'], ['ip12', 'آيفون 12', 'iPhone 12'], ['ip11', 'آيفون 11', 'iPhone 11']] },
      { id: 'samsung', n: ['سامسونج', 'Samsung'], models: [['s24u', 'جالكسي S24 ألترا', 'Galaxy S24 Ultra', 'S24 الترا'], ['s23', 'جالكسي S23', 'Galaxy S23'], ['fold', 'جالكسي Z فولد', 'Galaxy Z Fold', 'فولد'], ['a54', 'جالكسي A54', 'Galaxy A54']], alias: ['جالكسي'] },
      { id: 'google', n: ['جوجل بكسل', 'Google Pixel', 'بكسل'], models: [['p8p', 'بكسل 8 برو', 'Pixel 8 Pro'], ['p8', 'بكسل 8', 'Pixel 8']] },
      { id: 'huawei', n: ['هواوي', 'Huawei'], models: [['p60', 'P60', 'P60'], ['mate', 'ميت 60', 'Mate 60']] },
      { id: 'xiaomi', n: ['شاومي', 'Xiaomi'], models: [['x13', 'شاومي 13', 'Xiaomi 13'], ['redmi', 'ريدمي نوت', 'Redmi Note']] },
    ],
  },
  watches: {
    level1: 'الماركة', level2: 'الموديل',
    brands: [
      { id: 'rolex', n: ['رولكس', 'Rolex'], models: [['sub', 'صبمارينر', 'Submariner'], ['datejust', 'ديت جست', 'Datejust'], ['daytona', 'دايتونا', 'Daytona'], ['gmt', 'جي إم تي', 'GMT-Master']] },
      { id: 'omega', n: ['أوميغا', 'Omega', 'اوميجا'], models: [['seamaster', 'سيماستر', 'Seamaster'], ['speedmaster', 'سبيدماستر', 'Speedmaster']] },
      { id: 'applew', n: ['أبل واتش', 'Apple Watch'], models: [['ultra', 'ألترا', 'Ultra'], ['s9', 'سيريس 9', 'Series 9']] },
      { id: 'casio', n: ['كاسيو', 'Casio'], models: [['gshock', 'جي شوك', 'G-Shock'], ['edifice', 'إديفس', 'Edifice']] },
      { id: 'seiko', n: ['سيكو', 'Seiko'], models: [['presage', 'بريساج', 'Presage'], ['five', 'سيكو 5', 'Seiko 5']] },
      { id: 'tag', n: ['تاغ هوير', 'TAG Heuer', 'تاغ'], models: [['carrera', 'كاريرا', 'Carrera']] },
    ],
  },
  furniture: {
    level1: 'النوع', level2: 'التصنيف',
    brands: [
      { id: 'sofas', n: ['كنب', 'Sofas', 'كنبات', 'كنبه'], models: [['modern', 'مودرن', 'Modern'], ['classic', 'كلاسيك', 'Classic'], ['corner', 'زاوية', 'Corner']] },
      { id: 'dining', n: ['طاولات طعام', 'Dining tables', 'طاولة طعام', 'طاولة'], models: [['marble', 'رخام', 'Marble'], ['wood', 'خشب', 'Wood']] },
      { id: 'bedroom', n: ['غرف نوم', 'Bedrooms', 'غرفة نوم', 'سرير'], models: [['king', 'كنق', 'King'], ['single', 'مفرد', 'Single'], ['kids', 'أطفال', 'Kids']] },
      { id: 'office', n: ['مكاتب وكراسي', 'Office', 'مكتب', 'كرسي'], models: [['desk', 'مكتب', 'Desk'], ['chair', 'كرسي', 'Chair']] },
      { id: 'seating', n: ['جلسات عربية', 'Floor seating', 'جلسة', 'جلسه'], models: [['floor', 'أرضية', 'Floor'], ['majlis', 'مجلس', 'Majlis']] },
      { id: 'wardrobe', n: ['دواليب', 'Wardrobes', 'دولاب'], models: [['door', 'أبواب', 'Doors'], ['sliding', 'سحاب', 'Sliding']] },
    ],
  },
};

const tn = pair => (IS_EN ? pair[1] : pair[0]);
const taxoOf = cat => TAXO[cat] || null;
const taxoBrand = (cat, id) => taxoOf(cat)?.brands.find(b => b.id === id) || null;
const taxoModel = (cat, b, m) => taxoBrand(cat, b)?.models.find(x => x[0] === m) || null;
const brandName = (cat, id) => { const b = taxoBrand(cat, id); return b ? tn(b.n) : ''; };
const modelName = (cat, b, m) => { const x = taxoModel(cat, b, m); return x ? (IS_EN ? x[2] : x[1]) : ''; };

/* مطابقة نصية بحدود كلمات */
const tmatch = (text, alias) => {
  const a = norm(alias).toLowerCase();
  if (!a) return false;
  return new RegExp(`(^|\\s)${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s|$|\\d)`).test(text);
};
/* يستنتج الشركة والموديل والسنة من نص الإعلان */
function detectTaxo(cat, text) {
  const tx = taxoOf(cat); if (!tx) return {};
  const t = norm(text).toLowerCase();
  const mNames = m => [m[1], m[2], ...m.slice(3)];
  const modelIn = b => b.models.find(m => mNames(m).some(n => tmatch(t, n)))?.[0] || null;
  // 1) الشركة/النوع بالاسم، ثم الموديل داخلها بالترتيب
  let b = tx.brands.find(x => [...x.n, ...(x.alias || [])].some(n => tmatch(t, n)));
  let model = b ? modelIn(b) : null;
  // 2) ما ذُكرت الشركة؟ نستنتجها من موديل مميز (اسمه 3 أحرف فأكثر)
  if (!b) for (const x of tx.brands) { const m = x.models.find(mm => mNames(mm).some(n => n.length > 2 && tmatch(t, n))); if (m) { b = x; model = m[0]; break; } }
  let year = null;
  if (tx.years) { const y = String(text).match(/(?:^|\D)(19[89]\d|20[0-3]\d)(?!\d)/); if (y) year = +y[1]; }
  return { brand: b?.id || null, model, year };
}
const YEARS = (() => { const y = new Date().getFullYear() + 1, out = []; for (let i = y; i >= 1990; i--) out.push(i); return out; })();
