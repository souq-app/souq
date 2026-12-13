/* =========================================================
   سوق — المساعد الذكي v2
   مجاني 100٪: يشتغل كامل داخل المتصفح (بدون أي خدمة مدفوعة أو مفتاح أو بطاقة).
   الصوت من ميزة المتصفح نفسها (Web Speech API).
   - يفهم الأرقام المنطوقة: «سبعطعش» → 17، «الفين وخمسميه» → 2500
   - يفهم النية: بحث، فلترة (سعر/قسم/مدينة/حالة/ترتيب)، «مطلوب»، نشر إعلان، أسئلة عامة
   - يكمل على كلامك اللي قبل: «طيب أرخص» ، «في جدة» ، «تحت 3000»
   - إذا ما فيه نفس طلبك بالضبط يعطيك أقرب الخيارات بدل صفحة فاضية
   ========================================================= */

/* ── 1) الأرقام المنطوقة → أرقام ── */
const SP_NUM = {
  واحد: 1, وحده: 1, اثنين: 2, ثنين: 2, اثنان: 2, ثلاث: 3, ثلاثه: 3, ثلات: 3, تلاته: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5,
  ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثمانيه: 8, ثمنيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10,
  احدعش: 11, حداعش: 11, احدعشر: 11, اطنعش: 12, اثنعش: 12, ثنعش: 12, ثلطعش: 13, ثلاثطعش: 13, ثلثطعش: 13, اربعطعش: 14, ارباطعش: 14,
  خمسطعش: 15, ستطعش: 16, سطعش: 16, سبعطعش: 17, سبعتعش: 17, ثمنطعش: 18, ثمانطعش: 18, تسعطعش: 19,
  عشرين: 20, ثلاثين: 30, اربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, تسعين: 90,
  ميه: 100, مية: 100, مائه: 100, ميتين: 200, مئتين: 200, ثلاثميه: 300, ثلثميه: 300, اربعميه: 400, خمسميه: 500, ستميه: 600, سبعميه: 700, ثمنميه: 800, ثمانميه: 800, تسعميه: 900,
};
const SP_K = new Set(['الف', 'الاف', 'آلاف']);
function spokenToDigits(text) {
  const toks = norm(text).split(' ');
  const out = [];
  let total = 0, cur = 0, inNum = false;
  const flush = () => { if (inNum) out.push(String(total + cur)); total = 0; cur = 0; inNum = false; };
  const isNumW = x => x === 'الفين' || x in SP_NUM;
  for (const raw of toks) {
    let w = inNum && raw.length > 2 && raw.startsWith('و') ? raw.slice(1) : raw;
    let pre = '';
    if (!isNumW(w)) for (const p of ['ب', 'بال', 'ل']) { const r = w.slice(p.length); if (w.startsWith(p) && isNumW(r) && r !== 'ست') { pre = p; w = r; break; } }  // «بالفين» ، «بخمسميه»
    if (pre && inNum) flush();
    if (pre) out.push('ب');
    // ألوف جديدة بعد ألوف = رقم ثاني: «بين الفين و ثلاث الاف»
    if (w === 'الفين') { if (total >= 1000) { flush(); out.push('و'); } total += (cur || 0) * 1000 + 2000; cur = 0; inNum = true; continue; }
    if (SP_K.has(w) && inNum) { if (total >= 1000) { const c = cur; cur = 0; flush(); out.push('و'); total = (c || 1) * 1000; inNum = true; continue; } total += (cur || 1) * 1000; cur = 0; continue; }
    if (w in SP_NUM) {
      const v = SP_NUM[w];
      if (v === 10 && inNum && cur > 0 && cur < 10) { cur += 10; continue; }   // «سبعة عشر» = 17
      if (v === 100 && inNum && cur > 0 && cur < 10) { cur *= 100; continue; } // «خمس ميه» = 500
      cur += v; inNum = true; continue;
    }
    if (inNum && w === 'و') continue;
    flush(); out.push(raw);
  }
  flush();
  return out.join(' ');
}

/* ── 2) كلمات زايدة في الكلام (دوّر لي، عطني، وريني…) ── */
['دور', 'دورلي', 'ادورلي', 'طلع', 'طلعلي', 'جيب', 'جيبلي', 'عطني', 'اعطني', 'وريني', 'ورني', 'اعرض', 'اعرضلي', 'ابحثلي', 'شوف', 'شوفلي',
  'ابغاها', 'ودي', 'يعطيك', 'العافيه', 'الله', 'هلا', 'مرحبا', 'السلام', 'عليكم', 'لقيت', 'تلقالي', 'تلقى', 'فيه', 'موجود', 'عندكم', 'تكفى', 'بليز',
  'please', 'بين', 'اطلب', 'يطلبون', 'ناس', 'الناس', 'وش', 'طيب', 'ابي', 'ابغي', 'ابغا', 'ابغى', 'اريد', 'محتاج', 'احتاج', 'يكون', 'كويس', 'حلو', 'زين', 'نظيف'].forEach(w => STOPWORDS.add(w));

/* ── 3) فهم النية ── */
const IN = {
  greet: /^(هلا|اهلا|مرحبا|السلام|سلام|هاي|hi|hello|صباح|مساء)(\s|$)/,
  thanks: /(شكرا|مشكور|يعطيك العافيه|تسلم|الله يجزاك|thanks)/,
  help: /(وش تقدر|ايش تقدر|وش تسوي|كيف استخدم|كيف اشتغل|ساعدني|وش انت|مين انت|help)/,
  publish: /(ابي ابيع|ابغي ابيع|ابغا ابيع|ودي ابيع|حاب ابيع|كيف ابيع|ابيع|انزل اعلان|نزل اعلان|نزلي اعلان|اضيف اعلان|احط اعلان|اعلن عن|انشر اعلان|اعلان جديد)|(عندي .+ للبيع)/,
  wantNew: /(اطلب|ارفع طلب|انزل طلب|حط طلب|اسوي طلب|طلب جديد|ابي اطلب)/,
  wantList: /(مطلوب|الطلبات|وش يطلبون|مين يدور|احد يدور|ناس تدور|ناس يدورون|يبي يشتري|يبون يشترون)/,
  mine: /(اعلاناتي|اعلاني)/, msgs: /(رسايلي|رسائلي|المحادثات|محادثاتي)/, favs: /(المفضله|مفضلتي|حفظتها)/,
  cheap: /(ارخص|الارخص|اقل سعر|الاقل سعر|ارخصها)/, near: /(اقرب|قريب|جنبي|حولي|مني)/, fresh: /(احدث|الجديده اليوم|اليوم|توه نازل|جديد نزل)/,
  deal: /(لقطه|لقطات|عروض|صفقه|افضل سعر)/,
  newCond: /(^|\s)(جديد|جديده|مغلف|مختوم)(\s|$)/, usedCond: /(مستعمل|مستعمله|مستخدم)/,
};
function smartClean(q) { return spokenToDigits(enQueryToAr(String(q || ''))); }
function smartIntent(q) {
  const t = norm(smartClean(q));
  const short = t.split(' ').length <= 3;
  if (IN.publish.test(t)) return 'publish';
  if (IN.wantNew.test(t)) return 'wantNew';
  if (IN.wantList.test(t) && !/(ابي|ابغي|ابغا|دور)/.test(t.replace(IN.wantList, ''))) return 'wantList';
  if (IN.mine.test(t) && short) return 'mine';
  if (IN.msgs.test(t) && short) return 'msgs';
  if (IN.help.test(t)) return 'help';
  if (IN.thanks.test(t) && short) return 'thanks';
  if (IN.greet.test(t) && short) return 'greet';
  return 'search';
}
// فلاتر كاملة من الجملة: سعر من/إلى، حالة، ترتيب
function smartFilters(q) {
  const clean = smartClean(q), t = norm(clean);
  const f = _origFFQ(clean); f.q = q;
  const nums = (t.match(/\d[\d,]*(?:\s*(?:الاف|الف))?/g) || []).map(s => { const k = /الف|الاف/.test(s); return (+s.replace(/[^\d]/g, '')) * (k ? 1000 : 1); });
  const between = t.match(/(?:بين|من)\s*(\d[\d,]*)\s*(الاف|الف)?\s*(?:و|الي|لين|ل)\s*(\d[\d,]*)\s*(الاف|الف)?/);
  if (between) {
    const a = +between[1].replace(/,/g, '') * (between[2] ? 1000 : 1), b = +between[3].replace(/,/g, '') * (between[4] || between[2] && +between[3] < 100 ? 1000 : 1);
    if (a >= 50 && b > a) { f.minPrice = a; f.maxPrice = b; f.kws = f.kws.filter(k => !/^\d+$/.test(k)); }
  } else {
    const over = t.match(/(?:فوق|اكثر من|اعلي من|يبدا من)\s*(\d[\d,]*)\s*(الاف|الف)?/);
    if (over) { f.minPrice = +over[1].replace(/,/g, '') * (over[2] ? 1000 : 1); if (f.maxPrice === f.minPrice) f.maxPrice = null; }
  }
  void nums;
  if (IN.newCond.test(t) && !IN.usedCond.test(t)) f.cond = 'جديد'; else if (IN.usedCond.test(t)) f.cond = 'مستعمل';
  if (IN.cheap.test(t)) f.sort = 'cheap'; else if (IN.fresh.test(t) && !f.kws.length) f.sort = 'new'; else if (IN.deal.test(t)) { f.sort = 'deal'; }
  f.kws = f.kws.filter(k => !['ارخص', 'الارخص', 'احدث', 'لقطه', 'عروض', 'اقرب', 'مستعمل', 'مستعمله', 'جديد', 'جديده'].includes(k));
  return f;
}
const hasItem = f => !!(f.cat || f.brand || f.model || f.kws.length);
const hasRefine = f => !!(f.maxPrice || f.minPrice || f.city || f.hood || f.cond || f.sort !== 'auto' || f.radius);

/* ── 4) أقرب الخيارات لو ما فيه نفس الطلب ── */
function smartRelax(f) {
  const steps = [];
  if (f.yearMin || f.yearMax) steps.push(x => ({ ...x, yearMin: null, yearMax: null }));
  if (f.model) steps.push(x => ({ ...x, model: null }));
  if (f.kws.some(k => /^\d+$/.test(k))) steps.push(x => ({ ...x, kws: x.kws.filter(k => !/^\d+$/.test(k)) }));
  if (f.maxPrice) steps.push(x => ({ ...x, maxPrice: Math.round(x.maxPrice * 1.3) }));
  if (f.radius) steps.push(x => ({ ...x, radius: 0 }));
  if (f.hood) steps.push(x => ({ ...x, hood: null }));
  if (f.cond) steps.push(x => ({ ...x, cond: null }));
  if (f.brand) steps.push(x => ({ ...x, brand: null, kws: [] }));
  if (f.kws.length && f.cat) steps.push(x => ({ ...x, kws: [] }));
  let cur = { ...f };
  for (const s of steps) { cur = s(cur); const r = applyFilters(cur); if (r.length) return { f: cur, res: r }; }
  return { f: cur, res: [] };
}
function smartItemName(f) {
  const parts = [];
  if (f.model && typeof modelName === 'function') parts.push(modelName(f.cat, f.brand, f.model));
  else if (f.brand && typeof brandName === 'function') parts.push(brandName(f.cat, f.brand));
  if (f.kws.length) parts.push(f.kws.map(k => typeof kwLabel === 'function' ? kwLabel(k) : k).join(' '));
  if (!parts.length && f.cat) parts.push(catById(f.cat).name);
  return parts.join(' ').trim() || 'طلبك';
}

/* ── 5) أوامر سريعة ── */
function smartGoPublish(text) {
  if (requireLogin('عشان تنشر إعلان')) return;
  ui.draft = ui.draft || newDraft();
  setTab('add');
  const clean = text.replace(/(ابي|ابغي|ابغا|ودي|حاب)\s*(ابيع|انزل|اعلن|احط|اضيف)\s*(اعلان)?\s*(عن)?/g, '').trim();
  if (clean.length > 3) { ui.draft.raw = clean; renderAdd(); runExtraction(clean); }
}
function smartGoWantNew(text) {
  if (requireLogin('عشان ترفع طلب')) return;
  const f = smartFilters(text), d = reqDraftNew('item');
  const item = smartItemName(f);
  if (item !== 'طلبك') d.item = item;
  if (f.cat) d.cat = f.cat;
  if (f.maxPrice) d.maxPrice = f.maxPrice;
  push('reqnew', { d });
}
function smartGoWantList(text) {
  setTab('wanted');
  const f = smartFilters(text);
  if (f.cat && ui.wTab) { ui.wTab.data.f = f.cat; renderTab(); }
}

/* ── 6) ربطها بالتطبيق ── */
let _origFFQ = null;
window.addEventListener('DOMContentLoaded', () => {
  _origFFQ = filtersFromQuery;
  // كل بحث (مكتوب أو صوتي) يمر على الفهم الذكي
  filtersFromQuery = q => smartFilters(q);

  // البحث بالصوت/النص: لو قصدك تنشر أو تطلب أو تشوف «مطلوب» نوديك هناك على طول
  const _push = push;
  push = function (type, data = {}) {
    if (type === 'results' && data?.f?.q && !data._smart) {
      const it = smartIntent(data.f.q);
      if (it === 'publish') return smartGoPublish(data.f.q);
      if (it === 'wantNew') return smartGoWantNew(data.f.q);
      if (it === 'wantList') return smartGoWantList(data.f.q);
      if (it === 'mine') { setTab('profile'); return; }
      if (it === 'msgs') { setTab('messages'); return; }
    }
    return _push.apply(this, arguments);
  };

  // صفحة النتائج: إذا ما فيه نفس الطلب، أقرب الخيارات + «اطلبه في مطلوب»
  const R = OVR.results, _ref = R.refresh;
  R.refresh = function (o, animate) {
    _ref.call(this, o, animate);
    const list = $('#rList', o.el);
    if (!list || !$('.empty', list)) return;
    const f = o.data.f, near = smartRelax(f), name = smartItemName(f);
    const ask = `<div class="sm-ask"><b>ما لقيت «${esc(name)}» حالياً</b><span>اطلبه في «مطلوب» والبائعين يجونك، أو فعّل التنبيه وأبلغك أول ما ينزل.</span>
      <div class="sm-ask-b"><button class="btn lime sm" data-action="sm-want" data-q="${esc(f.q || name)}">${icon('wanted', 'sm')} اطلبه في مطلوب</button>
      <button class="btn sm" data-action="save-search">${icon('bell', 'sm')} نبّهني</button></div></div>`;
    list.className = o.data.view === 'list' ? 'rows' : 'grid';
    list.innerHTML = `<div style="grid-column:1/-1">${ask}</div>` + (near.res.length
      ? `<div class="sm-near-h" style="grid-column:1/-1">أقرب الخيارات لطلبك 👇</div>` + near.res.slice(0, 12).map((l, i) => o.data.view === 'list' ? rowHTML(l, i) : cardHTML(l, i)).join('')
      : '');
  };
  ACTIONS['sm-want'] = d => smartGoWantNew(d.q || '');

  // المساعد: محادثة تفهم وتكمل على كلامك
  assistantAnswer = function (text) {
    const it = smartIntent(text);
    const say = (t, acts) => ({ from: 'bot', type: 'text', text: t, acts });
    if (it === 'greet') return say('هلا والله! 👋 أنا مساعد سوق.\nقل لي وش تدور عليه وكم ميزانيتك، أو قل «أبي أبيع…» وأجهز لك الإعلان.', [['جوال آيفون تحت 3000', 'as-chip'], ['وش يطلبون الناس؟', 'as-chip']]);
    if (it === 'thanks') return say('العفو، بالخدمة دايم 🌷 تبي أدور لك على شي ثاني؟');
    if (it === 'help') return say('أقدر أساعدك في:\n• أدوّر لك في الإعلانات: «آيفون 15 برو تحت 3500 في جدة»\n• أفلتر: «الأرخص» ، «مستعمل» ، «قريب مني» ، «بين 2000 و 3000»\n• أكمّل على كلامك: «طيب في الرياض» أو «أرخص»\n• «مطلوب»: أشوف وش يطلبون الناس، أو أرفع طلبك\n• أجهز لك إعلان: «أبي أبيع بلايستيشن 5 بـ 1500»');
    if (it === 'publish') { setTimeout(() => smartGoPublish(text), 600); return say('أبشر، جهزت لك صفحة الإعلان وعبيت اللي فهمته من كلامك ✍️'); }
    if (it === 'wantNew') { setTimeout(() => smartGoWantNew(text), 600); return say('تمام، فتحت لك طلب جديد في «مطلوب» وعبيت اللي فهمته 👍'); }
    if (it === 'wantList') { setTimeout(() => smartGoWantList(text), 600); return say('هذي الطلبات اللي الناس يدورون عليها حولك 👇'); }
    if (it === 'mine') { setTimeout(() => setTab('profile'), 500); return say('هذي إعلاناتك 👇'); }
    if (it === 'msgs') { setTimeout(() => setTab('messages'), 500); return say('فتحت لك الرسائل 💬'); }

    let f = smartFilters(text);
    const prev = ui.asCtx;
    let follow = false;
    if (!hasItem(f) && prev) {
      if (hasRefine(f) || /(طيب|وش عن|وفي|بس|و$|غير)/.test(norm(text))) {
        f = { ...prev, ...Object.fromEntries(Object.entries(f).filter(([k, v]) => v && !(Array.isArray(v) && !v.length) && !(k === 'sort' && v === 'auto') && k !== 'q')), kws: prev.kws, q: prev.q + ' ' + text };
        follow = true;
      }
    }
    if (!hasItem(f) && !hasRefine(f)) return say('ما فهمت عليك زين 😅\nقل لي وش السلعة؟ مثلاً: «أبي آيفون 15 بحدود 2500» أو «كنب تحت 2000 في الياسمين».\nأو قل «وش تقدر تسوي» وأعلمك.');
    ui.asCtx = f;
    let res = applyFilters(f), exact = true, used = f;
    if (!res.length) { const r = smartRelax(f); res = r.res; used = r.f; exact = false; }
    const name = smartItemName(f);
    if (!res.length) return say(`للأسف ما لقيت إعلانات عن «${name}» حالياً 😕\nتبيني أرفع لك طلب في «مطلوب» عشان البائعين يجونك؟`, [['اطلبه في مطلوب', 'sm-want', f.q]]);
    const prices = res.map(l => l.price), avgP = Math.round(avg(prices) / 10) * 10, budget = f.maxPrice || null;
    let lo = Math.min(...prices), hi = Math.max(...prices);
    if (budget) { lo = Math.min(lo, budget); hi = Math.max(hi, budget); }
    if (lo === hi) { lo *= 0.8; hi *= 1.2; }
    const series = Array.from({ length: 9 }, (_, i) => avgP * (1.08 - i * 0.012 + Math.sin(i * 1.7 + prices.length) * 0.025));
    const where = f.hood ? ` في حي ${f.hood}` : f.city ? ` في ${f.city}` : f.radius ? ' قريب منك' : '';
    const range = f.minPrice && f.maxPrice ? ` بين ${fmt(f.minPrice)} و ${fmt(f.maxPrice)} ر.س` : budget ? ` بحدود ${fmt(budget)} ر.س` : f.minPrice ? ` فوق ${fmt(f.minPrice)} ر.س` : '';
    const sortTxt = f.sort === 'cheap' ? ' (مرتبة من الأرخص)' : f.sort === 'new' ? ' (الأحدث أول)' : f.sort === 'deal' ? ' (أفضل الصفقات أول)' : '';
    const txt = exact
      ? `${follow ? 'تمام، ' : ''}حصلت لك ${countWord(res.length)} من ${name}${f.cond ? ` (${f.cond})` : ''}${range}${where}${sortTxt} 👇`
      : `ما فيه «${name}»${range}${where} بالضبط حالياً، بس هذي أقرب الخيارات لك 👇`;
    let tip = '';
    if (budget && exact) tip = budget < avgP * 0.85 ? '💡 ميزانيتك أقل من متوسط السوق — ركّز على الإعلانات «على السوم».' : budget >= avgP * 1.1 ? '👌 ميزانيتك فوق المتوسط، تقدر تختار براحتك وتفاوض.' : '✅ ميزانيتك قريبة من المتوسط — إعلانات «سعر لقطة 🔥» فرصتك.';
    if (!exact) tip = '🎯 تقدر ترفع طلبك في «مطلوب» والبائعين اللي عندهم يجونك.';
    void used;
    return { from: 'bot', type: 'results', text: txt, q: f.q || text, ids: res.slice(0, 6).map(l => l.id), tip,
      stats: { lo, hi, avgP, budget, series }, radar: { item: name, cat: f.cat, maxPrice: budget || avgP, hood: f.hood || 'أي حي' } };
  };

  // رسائل المساعد النصية تقدر يكون فيها أزرار
  const _ram = renderAssistantMsgs;
  renderAssistantMsgs = function (scroll = true) {
    _ram(scroll);
    const box = $('#asChat'); if (!box) return;
    const bots = $$('.bub.bot', box);
    let bi = 0;
    ui.assistant.forEach(m => {
      if (m.type === 'typing' || m.from === 'me') return;
      const el = bots[bi]; bi += 1;
      if (m.type === 'results' || m.type === 'photores') return;
      if (el && m.acts?.length && !el.nextElementSibling?.classList.contains('sm-acts')) {
        el.insertAdjacentHTML('afterend', `<div class="as-actions sm-acts">${m.acts.map(([t, a, q]) => `<button class="chip sm ${a === 'sm-want' ? 'outline-lime' : ''}" data-action="${a}" data-text="${esc(t)}" data-q="${esc(q || '')}">${esc(t)}</button>`).join('')}</div>`);
      }
    });
  };
});

/* ── 7) المايك ينطفي لما تطلع من التطبيق أو تقفل الشاشة ── */
(() => {
  const recs = new Set(), streams = new Set();
  const wrapSR = name => {
    const SR = window[name]; if (!SR) return;
    const W = function (...a) { const r = new SR(...a); recs.add(r); r.addEventListener?.('end', () => recs.delete(r)); return r; };
    W.prototype = SR.prototype;
    window[name] = W;
  };
  wrapSR('SpeechRecognition'); wrapSR('webkitSpeechRecognition');
  const gum = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
  if (gum) navigator.mediaDevices.getUserMedia = async c => { const s = await gum(c); streams.add(s); return s; };
  const stopAll = () => {
    recs.forEach(r => { try { r.abort(); } catch { } }); recs.clear();
    streams.forEach(s => s.getTracks().forEach(t => { try { t.stop(); } catch { } })); streams.clear();
    try { if (typeof rec !== 'undefined' && rec.mr && rec.mr.state !== 'inactive') rec.mr.stop(); } catch { }
    if ($('#sheet-root .voice')) closeSheet(true);
  };
  window.souqStopMic = stopAll;
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
  window.addEventListener('pagehide', stopAll);
  window.addEventListener('blur', () => { if (document.hidden) stopAll(); });
})();

/* ── 8) كل خانة «الحي» في التطبيق تفتح نفس منتقي الحي: بحث + «استخدم موقعي الحالي» ── */
window.addEventListener('DOMContentLoaded', () => {
  let cur = null; // القائمة (select) اللي نعبيها
  const label = sel => { const v = sel.value; return !v || v === 'أي حي' ? (v || 'اختر الحي') : `حي ${v} · ${cityOf(v) || ''}`; };
  const enhance = root => root?.querySelectorAll?.('select[name="hood"]:not([data-hp])').forEach(sel => {
    sel.dataset.hp = '1'; sel.hidden = true;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'input hood-btn';
    b.innerHTML = `${icon('pin', 'sm')}<span>${esc(label(sel))}</span>${icon('chev', 'xs')}`;
    b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation(); cur = sel;
      const host = sel.closest('#sheet-root') ? $('#sheet-root .sheet-body') : null; // خانة داخل نافذة (مثل تعديل الملف): نرجعها بعد الاختيار
      const any = [...sel.options].some(o => o.value === 'أي حي' || o.textContent === 'أي حي');
      openHoodPicker({ act: 'hood-field', cur: sel.value && sel.value !== 'أي حي' ? sel.value : S.hood, title: '📍 اختر الحي', sub: 'ابحث باسم الحي أو المدينة، أو خلنا نحدد موقعك' });
      if (host) sheetCleanup = () => setTimeout(() => { openSheet(''); $('#sheet-root .sheet-body')?.replaceWith(host); }, 250);
      if (any) $('#hoodList')?.insertAdjacentHTML('beforebegin', `<button class="opt" data-action="hood-field" data-v="أي حي"><span class="e">🗺️</span><span><b>أي حي</b><span>كل الأحياء</span></span></button>`);
    });
    sel.addEventListener('change', () => { $('span', b).textContent = label(sel); });
    sel.after(b);
  });
  ACTIONS['hood-field'] = d => {
    if (!cur) return closeSheet();
    if (![...cur.options].some(o => o.value === d.v)) cur.add(new Option(d.v, d.v));
    cur.value = d.v;
    cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true }));
    closeSheet(); haptic(5);
  };
  // «استخدم موقعي الحالي» داخل هالمنتقي يعبّي الخانة نفسها (مو يغيّر حيّك العام)
  const _set = ACTIONS['set-hood'];
  ACTIONS['set-hood'] = d => ($('.sheet')?.dataset.hact === 'hood-field' ? ACTIONS['hood-field'](d) : _set(d));
  enhance(document.body);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && enhance(n.matches?.('select') ? n.parentElement : n))))
    .observe(document.body, { childList: true, subtree: true });
});

/* ── 9) الخريطة: «عروض قريبة» تتغير لـ«عروض في جدة» لما تكون في مدينة ثانية ── */
window.addEventListener('DOMContentLoaded', () => {
  const M = OVR.map, _u = M.update;
  const title = o => {
    const h2 = $('#mSheet .sec h2', o.el); if (!h2) return;
    const c = o.map ? o.map.getCenter() : (o.data.center || here());
    const p = { lat: c.lat, lng: c.lng };
    if (haversine(p, here()) <= 20) { h2.textContent = 'عروض قريبة'; return; }
    const [hood, d] = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], p)]).sort((a, b) => a[1] - b[1])[0] || [];
    const city = hood && cityOf(hood);
    h2.textContent = city && d < 40 ? (city === cityOf(S.hood) ? `عروض حول حي ${hood}` : `عروض في ${city}`) : 'عروض في هالمنطقة';
  };
  M.update = function (o, ...a) {
    const r = _u.call(this, o, ...a);
    title(o);
    if (o.map && !o._titleHook) { o._titleHook = true; o.map.on('moveend', () => title(o)); }
    return r;
  };
});

/* ── 10) رابط الإعلان المشترك (#l/رقم): يفتح الإعلان حتى لو لسه ما تحمّل من السيرفر أو الزائر جديد ── */
(() => {
  const m = location.hash.match(/^#l\/(\d+)$/); if (!m) return;
  const id = +m[1];
  window.addEventListener('DOMContentLoaded', () => {
    let tries = 0, fetched = false;
    const clear = () => history.replaceState(null, '', location.pathname + location.search);
    const go = async () => {
      if (curOv('details') && +curOv('details').data.id === id) { $('#onboard')?.remove(); return clear(); }
      if (findL(id)) { $('#onboard')?.remove(); closeSheet(true); push('details', { id }); return clear(); }
      if (!fetched && typeof CLOUD !== 'undefined' && CLOUD.on?.() && tries >= 2) {
        fetched = true;
        try {
          const { data } = await CLOUD.sb.from('listings').select('*, profiles(name)').eq('id', id).maybeSingle();
          if (data && !findL(id)) { S.listings.push(cloudFromRow(data)); save(true); }
        } catch { }
      }
      if (++tries > 30) { clear(); return toast('الإعلان هذا انحذف أو انباع 🙏'); }
      setTimeout(go, 350);
    };
    setTimeout(go, 250);
  });
})();

/* ── 11) فلتر الأقسام (السيارات وغيرها): يبان وش اخترت + كل سنوات الصنع ── */
window.addEventListener('DOMContentLoaded', () => {
  const _sub = homeSubHTML;
  homeSubHTML = function () {
    let h = _sub.apply(this, arguments);
    const tx = taxoOf(ui.cat); if (!tx) return h;
    if (tx.years) {
      const pool = active().filter(l => l.cat === ui.cat && (!ui.brand || l.brand === ui.brand) && (!ui.model || l.model === ui.model));
      const n = y => pool.filter(l => l.year === y).length;
      const chip = (v, label, k, on) => `<button class="chip sm ${on ? 'on' : ''} ${k === 0 ? 'dim' : ''}" data-action="sub-year" data-v="${v}">${label}${k ? ` <span class="cnt num">${k}</span>` : ''}</button>`;
      const row = `<div class="sub-lvl lvl3" data-raw><span class="sub-h">${T('السنة')}</span><div class="chips sub">${chip('', T('الكل'), 0, !ui.year)}${YEARS.map(y => chip(y, String(y), n(y), ui.year === y)).join('')}</div></div>`;
      const cut = h.indexOf('<div class="sub-lvl lvl3"');
      h = (cut >= 0 ? h.slice(0, cut) : h) + row;
    }
    const path = [ui.brand && brandName(ui.cat, ui.brand), ui.model && modelName(ui.cat, ui.brand, ui.model), ui.year].filter(Boolean);
    if (path.length) h += `<div class="sub-path">${icon('check', 'xs')} <span>اخترت: <b>${esc(path.join(' › '))}</b></span><button class="link" data-action="sub-brand" data-v="">مسح ✕</button></div>`;
    return h;
  };
  // الخيار المختار يجي في النص دايماً (ما يضيع آخر الصف)
  const center = () => requestAnimationFrame(() => $$('.sub-lvl .chips', baseEl()).forEach(row => {
    const on = $('.chip.on', row); if (!on) return;
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }));
  const _rhl = refreshHomeList;
  refreshHomeList = function () { const r = _rhl.apply(this, arguments); center(); return r; };
  const _rh = renderHome;
  renderHome = function () { const r = _rh.apply(this, arguments); center(); return r; };
});

/* ── 12) قسم «مطلوب» صار له تبويب خاص، فما نكرره في الرئيسية ── */
window.addEventListener('DOMContentLoaded', () => { wantedHTML = () => ''; });
