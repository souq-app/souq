/* =========================================================
   Trust & clarity: what the 100-person trial asked for.
   Usual price explained from real ads, English ads read as English, clear messages, offers the seller accepted.
   ========================================================= */

/* ── an ad said or typed in English ── */
const EN_N = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function enDigits(s) { // «fifteen hundred» → 1500, «one hundred twenty eight» → 128, «twenty twenty one» → 2021
  const out = []; let tot = 0, cur = 0, on = false, prev = -1;
  const flush = () => { if (on) out.push(String(tot + cur)); tot = cur = 0; on = false; prev = -1; };
  String(s).replace(/(\w)-(?=\w)/g, (m, a, i, all) => (/(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)$/i.test(all.slice(0, i + 1)) ? a + ' ' : m)).split(/\s+/).forEach((w, i, L) => {
    const k = w.toLowerCase().replace(/[.,;!?]+$/, ''), end = /[.,;!?]+$/.exec(w)?.[0] || '';
    if (k in EN_N) {
      const v = EN_N[k];
      if (on && prev >= 0 && !tot && cur >= 20 && cur < 100 && v >= 20) cur = cur * 100 + v; // years
      else if (on && prev >= 0 && prev < 20 && cur % 100 && v >= 10) { flush(); cur = v; } else cur += v;
      on = true; prev = v;
    } else if (k === 'hundred' && (on || /^\d+$/.test(out.at(-1) || ''))) { if (!on) { cur = +out.pop(); on = true; } cur = (cur || 1) * 100; prev = -1; }
    else if (k === 'thousand' && (on || /^\d+$/.test(out.at(-1) || ''))) { if (!on) { cur = +out.pop(); on = true; } tot += (cur || 1) * 1000; cur = 0; prev = -1; }
    else if (k === 'and' && on && prev === -1 && (L[i + 1] || '').toLowerCase().replace(/\W/g, '') in EN_N) return;
    else { flush(); out.push(w); return; }
    if (end) { flush(); out[out.length - 1] += end; }
  });
  flush(); return out.join(' ');
}
const EN_MONEY = '(?:sar|sr|riyals?|riyal|saudi riyals?)';
function enAd(text) {
  const said = enDigits(String(text).replace(/\s+/g, ' ').trim()).replace(/(\d)\s*(gigabytes?|gigs?)\b/gi, '$1 GB').replace(/\bpercent\b/gi, '%').replace(/(\d) %/g, '$1%');
  let price = null; const p = said.match(new RegExp(`(?:\\b(?:for|at|asking|price(?: is)?|only)\\s+)?(\\d[\\d,.]*)\\s*(k|thousand)?\\s*${EN_MONEY}\\b`, 'i')) || said.match(/\b(?:for|asking|price(?: is)?:?|at)\s+(\d[\d,]*)\s*(k|thousand)?\b(?!\s*(?:gb|km|kilo|kg|year|month|%|inch|seat))/i);
  if (p) price = Math.round(+p[1].replace(/[,]/g, '').replace(/\.$/, '') * (p[2] ? 1000 : 1)) || null;
  let t = p ? said.replace(p[0], ' § ') : said;
  t = t.replace(/^\s*(?:hi|hello|hey)\b[,!. ]*/i, '').replace(/\b(?:i(?:'| a)?m|i am)\s+selling\b|\b(?:i\s+)?(?:want|would like|wanna|need|like)\s+to\s+sell\b|\bi(?: ha|')ve\b|\bselling\b(?!\s+(?:because|as|since|due))|\bfor sale\b/gi, ' ').replace(/^\s*(?:my|a|an|the)\s+/i, '');
  t = t.replace(/[,.]?\s*\b(?:price\s+(?:is\s+)?)?(?:slightly\s+)?(?:negotiable|open to offers|obo|final price|price is final|fixed price|firm)\b/gi, ' ').replace(new RegExp(`\\b${EN_MONEY}\\b`, 'gi'), ' ');
  t = t.replace(/[,.]?\s*\b(?:in|at|located in|pick ?up (?:from|in))\s+(?:(?:al|an|as|ar|ad|at|ash)[\s-])\w+(?:\s+(?:district|riyadh))?/gi, ' § ').replace(/[,.]?\s*\b(?:in|at)\s+(?:riyadh|jeddah|dammam|khobar|makkah|mecca|madinah|medina)\b/gi, ' § ');
  t = t.replace(/^[^,.§]*?\b(my|a|an)\s+(?=\w)/i, (m, a) => (m.length < 14 ? '' : m));
  const parts = t.split(/\s*(?:§|[,.;!?\n](?!\d))\s*/).map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length > 1 && !/^(and|in|at|for|the|it'?s|al|with)$/i.test(x));
  const cap = s => (/^i(?:Ph|Pa|Ma|Wa)/i.test(s) ? s : s.replace(/^\w/, c => c.toUpperCase()));
  let title = (parts[0] || '').replace(/\b(?:very\s+)?(?:used|clean|excellent condition|good condition|brand new|like new|works fine|working)\b.*$/i, m => (/^used\s+\w+/i.test(m) && (parts[0] || '').toLowerCase().startsWith('used') ? m.slice(5) : '')).trim() || (parts[0] || '');
  title = (window.enTitle ? enTitle(title) : title) || title;
  const gb = !/\bGB\b/i.test(title) && said.match(/\b(\d{2,4})\s?GB\b/i); if (gb) title += ` ${gb[1]}GB`;
  const desc = parts.map((x, i) => cap(i ? x.replace(/^and\s+/i, '') : x)).join('. ');
  return { said, price, title: title.split(' ').slice(0, 9).join(' '), desc: desc ? desc + '.' : '' };
}

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* one rating for one seller, the same everywhere */
  const oneRating = () => { let ch = false; S.listings.forEach(l => { if (l.cloud || l.mine || !l.seller) return; l.seller.r0 ??= l.seller.rating; const r = sellerInfo(l.seller.name); if (r.ratingCount && l.seller.rating !== r.rating) { l.seller.rating = r.rating; ch = true; } }); if (ch) save(); };
  oneRating(); const _rate = EXTRA_FORMS.rate; if (_rate) EXTRA_FORMS.rate = function () { const r = _rate.apply(this, arguments); oneRating(); return r; };

  /* ── the usual price: where it comes from, with the ads themselves ── */
  const rowsOf = L => `<div class="us-list">${L.map(x => `<button class="opt us-row" data-action="open" data-id="${x.id}">${mediaHTML(x)}<span class="us-b"><b>${esc(x.title)}</b><span>${esc(lCity(x))} · ${timeAgo(x.postedAt || x.createdAt)}</span></span><b class="num us-p">${fmt(x.price)}</b></button>`).join('')}</div>`;
  const ok = `<button class="btn lime block" data-action="close-sheet" style="margin-top:14px">فهمت</button>`;
  Object.assign(ACTIONS, {
    usual: d => {
      const l = findL(d.id), u = l && usualPrice(l); if (!u) return;
      const c = priceBadge(l).cls;
      openSheet(`<h3>السعر المعتاد</h3><p class="us-big num">${fmt(u.lo)} – ${fmt(u.hi)} <small>ر.س</small></p>
        <p class="explain-t">${c === 'hot' ? calmT('هذا الإعلان عليه علامة <b data-raw>لقطة</b>: أرخص من المعتاد بـ 15% أو أكثر، والبائع ما ذكر عيب يفسر السعر. شيّك عليه قبل تشتري.', 'This ad is marked <b data-raw>Great deal</b>: at least 15% below the usual price, and the seller mentions no fault that explains it. Check it before you buy.') : c === 'fair' ? calmT('هذا الإعلان <b data-raw>سعره عادل</b>: قريب من المعتاد.', 'This ad has a <b data-raw>fair price</b>: close to the usual.') : judge(l.price, u) === 'hot' ? calmT('سعره أقل من المعتاد، وما عليه علامة لقطة لأن حالته ممكن تفسر السعر، أو البائع ما وضحها.', 'It is below the usual price, but not marked a great deal: its condition may explain the price, or the seller did not describe it.') : 'سعر هذا الإعلان أعلى من المعتاد.'}</p>
        <p class="explain-t">${u.sample ? 'هذا إعلان تجريبي، فسعره المعتاد مثال. في الإعلانات الحقيقية نحسبه من إعلانات نفس السلعة في سوق.' : 'محسوب من هالإعلانات في سوق، نفس السلعة ومن بائعين غيره:'}</p>
        ${u.ids.length ? rowsOf(u.ids.map(findL).filter(Boolean)) : ''}
        ${u.sample ? `<p class="f-note">إذا كان فيه أقل من ${USUAL_MIN} إعلانات لنفس السلعة، ما نحط سعر معتاد ولا علامة لقطة.</p>` : ''}${ok}`);
    },
    'like-ads': () => { const L = ui.draft ? likeAds(draftAd(ui.draft), true) : []; if (L.length) openSheet(`<h3>إعلانات مثل سلعتك</h3><p class="sub">أسعارها الحين في سوق</p>${rowsOf(L)}${ok}`); },
    'pt-set': d => { if (!ui.draft) return; const was = descPriceOf(ui.draft); ui.draft.priceType = d.v; descFollow(ui.draft, was); closeSheet(true); haptic(6); renderAdd(); setTimeout(publish, 60); },
  });

  /* «التالي — حي …» on the first screens is a choice of that district */
  const _og = ACTIONS['ob-go']; ACTIONS['ob-go'] = (d, el) => { if (ob.step === 4 && el?.matches('.lime')) { S.hoodPicked = true; save(); } return _og(d, el); };

  /* a sold ad has no «someone is looking for it» left in the alerts */
  ['sold', 'sold-outside'].forEach(k => { const f = ACTIONS[k]; if (f) ACTIONS[k] = (d, el) => { const r = f(d, el); S.notifications = S.notifications.filter(n => !(n.want && +n.listingId === +d.id)); save(); return r; }; });

  /* the seller's «موافق» shows on the offer itself and in the alerts */
  const _sr = sellerReply;
  sellerReply = function (c, text) {
    const r = _sr.apply(this, arguments), m = /موافق على ([\d,]+)/.exec(r || ''), b = m && S.bids?.[c.listingId];
    if (b && +m[1].replace(/,/g, '') === b.v) { b.ok = b.v; const l = findL(c.listingId); S.notifications.unshift({ id: 'n' + uid(), icon: '🤝', text: `${c.with} وافق على سومك ${fmt(b.v)} ر.س على «${l?.title || ''}»`, t: Date.now(), read: false, listingId: c.listingId }); save(); }
    return r;
  };
}, 900));

/* ── what is missing in a form is said in the page's own language, never the browser's ── */
document.addEventListener('invalid', e => {
  const i = e.target, v = i.validity; if (!v || i.closest('[data-own-check]')) return;
  e.preventDefault(); if (i.form?._saidAt > Date.now() - 400) return; if (i.form) i.form._saidAt = Date.now();
  toast(i.type === 'radio' ? 'اختر سبب أول' : v.valueMissing ? 'عبّ الخانة الفاضية أول' : v.rangeOverflow ? (i.form?.dataset.form === 'offer' ? 'سومك لازم يكون أقل من السعر المطلوب' : `أكثر شي ${fmt(+i.max)}`) : v.rangeUnderflow ? `أقل شي ${fmt(+i.min)}` : v.typeMismatch && i.type === 'email' ? 'اكتب إيميل صحيح' : 'راجع الخانة، فيها شي ناقص');
  i.focus({ preventScroll: true });
}, true);

/* «توم فورد» is a perfume house, not a Ford car */
// little English words are never the item
'i we a an the want wants need needs looking look for find me show under over below above less more than around about cheap cheapest good great deals deal please any some with without in at near my is are there do you have and of to buy riyals riyal sar sr budget max used'.split(' ').forEach(w => STOPWORDS.add(w));
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _sf = smartFilters, TF = /(توم|tom)\s*(فورد|ford)/i;
  smartFilters = function (q, ...r) {
    const f = _sf.call(this, q, ...r); if (!TF.test(norm(q))) return f;
    const g = _sf.call(this, norm(q).replace(TF, ' ') || 'عطر', ...r);
    return { ...g, q: f.q, cat: g.cat || null, brand: null, model: null, kws: ['توم', 'فورد', ...(g.kws || [])] };
  };
  filtersFromQuery = q => smartFilters(q);
}, 930));

/* =========================================================
   المساعد: a question gets an answer, a search gets real ads only, and nothing is made up
   ========================================================= */
const ASK_QA = [
  ['trust', /نصاب|نصب|احتيال|محتال|يغش|الغش|موثوق|يضمن|ضمان لي|اثق|تنصب|\bscam|\btrust|\bcheat|\bfraud|\bsafe\b|\blegit/i,
    'ما فيه أحد يقدر يضمن لك البائع مية بالمية، بس هذي تحميك:\n• عاين السلعة بنفسك قبل ما تدفع، وفي مكان عام.\n• لا تحوّل عربون لأحد ما شفته.\n• لا تعطي أحد رمز التحقق حتى لو قال إنه من سوق.\n• شف تقييمه وكم صار له في سوق من صفحة البائع.\n• إذا شكّيت، بلّغ عنه من صفحة الإعلان.',
    'Nobody can fully vouch for a seller, but this keeps you safe:\n• See the item yourself before you pay, in a public place.\n• Never send a deposit to someone you haven’t met.\n• Never share a verification code, even if they say they’re from Souq.\n• Check their rating and how long they’ve been here on the seller page.\n• If something feels wrong, report it from the ad page.', [['نصائح الأمان', 'Safety tips', 'safety-tips']]],
  ['deposit', /عربون|رقم حساب|احول لك|تحويل قبل|\bdeposit|pay (?:first|before|upfront)/i,
    'لا تدفع عربون ولا تحوّل أي مبلغ قبل ما تشوف السلعة بنفسك. اللي يستعجلك على التحويل غالباً مو صادق، وتقدر تبلّغ عنه من صفحة الإعلان.',
    'Don’t pay a deposit or send any money before you see the item yourself. Someone who rushes you to pay first is often a scammer. You can report them from the ad page.', [['نصائح الأمان', 'Safety tips', 'safety-tips']]],
  ['reach', /(مين|كم واحد|كم شخص|احد|ناس كثير).{0,14}(ب?يشوف|ب?يشوفون|يفتح)|ناس كثير هنا|how many people|who (?:will|can|would)? ?see|anyone (?:here|see)/i,
    'بصراحة، سوق جديد وعدد الناس لسا يزيد. إعلانك يطلع في الرئيسية والخريطة للي قريبين منك وفي البحث، وتشوف عدد المشاهدات داخل إعلانك. وعشان يوصل أكثر: أرسل رابط إعلانك في الواتساب، وشف «مطلوب» يمكن أحد يدوّر على سلعتك.',
    'Honestly, Souq is new and still growing. Your ad shows on the home page and map to people near you, and in search. You can see its views inside the ad. To reach more people, share its link on WhatsApp and check Wanted: someone may be looking for it.', [['وش يطلبون الناس؟', 'What are people looking for?', 'as-want-list']]],
  ['differ', /يميزكم|يميز سوق|يميزك|الفرق بين(?:كم)? .{0,10}حراج|عن حراج|عن القروبات|عن قروبات|اغير .{0,18}من هنا|عندي حراج|\bharaj\b|why (?:use )?souq/i,
    'اللي يفرق في سوق:\n• تنزّل إعلانك بصوتك والمساعد يرتبه.\n• الإعلانات القريبة منك أول، وعلى الخريطة.\n• السعر المعتاد لنفس السلعة إذا فيه إعلانات تكفي.\n• السوم والمحادثة داخل التطبيق، ورقمك مخفي.\n• بدون عمولة في مرحلة الإطلاق.\nونقولها بصراحة: حراج أكبر وإعلاناته أكثر، فممكن تعرض في الاثنين.',
    'What’s different on Souq:\n• Post an ad with your voice and the assistant tidies it up.\n• Ads near you come first, and on a map.\n• The usual price for the same item, when there are enough ads.\n• Offers and chat stay in the app and your number is hidden.\n• No commission during the launch.\nTo be fair, Haraj is bigger and has more ads, so you can list on both.', []],
  ['noshow', /يسومون|ما يجون|ولا يجون|ما يجي احد|no.?shows?|don'?t show up|time ?wasters?/i,
    'هذي تخفف عليك:\n• حدّد «سعر نهائي» إذا ما تبي سوم.\n• اكتب في الوصف وين المعاينة ومتى.\n• قبل الموعد بساعة اطلب منه يأكد لك.\n• لا تحجز السلعة لأحد بدون موعد واضح.\n• كل ما كانت الصور والوصف أوضح، جاك المشتري الجاد.',
    'This helps:\n• Choose “Final price” if you don’t want offers.\n• Write where and when the item can be seen.\n• Ask them to confirm an hour before the visit.\n• Don’t hold the item without a clear time.\n• Clear photos and details bring serious buyers.', []],
  ['fee', /عموله|كم تاخذون|كم تاخذ|مجاني|ببلاش|رسوم|\bfees?\b|\bcommission|\bfree to\b|how much do you (?:take|charge)/i,
    'سوق بدون عمولة في مرحلة الإطلاق، والإعلان مجاني. وممكن نضيف عمولة مستقبلاً، ونبلغك قبلها بوقت كافٍ.',
    'Souq has no commission during the launch, and posting is free. We may add one later and will tell you well in advance.', []],
  ['pay', /(كيف|وين|طريقه) .{0,8}(ادفع|الدفع)|تقسيط|الدفع عندكم|how (?:do|can) i pay|\binstal+ments?\b/i,
    'الدفع بينك وبين البائع مباشرة، وسوق ما ياخذ ولا يحفظ فلوس. الأفضل تدفع بعد ما تعاين وتستلم.',
    'You pay the seller directly. Souq doesn’t take or hold money. It’s best to pay after you see and receive the item.', []],
  ['number', /(اعطيكم|احط|اخفي|يشوف|يظهر) .{0,8}(رقمي|جوالي)|رقمي (?:يظهر|يطلع)|(?:my|hide) (?:phone )?number/i,
    'رقمك ما يظهر لأحد. الناس تراسلك بالمحادثة داخل سوق، وتدخل حسابك برمز يوصلك على الإيميل.',
    'Your number isn’t shown to anyone. People message you inside Souq, and you sign in with a code sent to your email.', []],
];
const ASK_VALUE = /(كم|بكم|وش سعر).{0,40}(يسوي|تسوي|يسوا|ينباع|تنباع|احطه|احطها|احط|اسعره|ابيعه|ابيعها|يجيب|تجيب|ارفعه|ارفعها)|سعري .{0,6}(رخيص|غالي|مناسب|زين)|(?:how much|what) .{0,24}(?:worth|sell (?:it )?for|ask for)|is my price/i;
const ASK_CMP = /محتار|محتاره|ايهم|ايهما|اي احسن|ايش احسن|وش احسن|ايش الافضل|وش الافضل|which (?:one )?is better|better (?:choice|deal)|\bor the one\b/i;
const ASK_Q = /^(?:طيب |يعني )?(وش|ايش|كيف|هل|ليش|ليه|لماذا|متي|مين|وين|كم|هو|هي|ممكن|اقدر|how|what|why|when|where|who|can|do|does|is|are|will|should)(\s|$)/i;
const ASK_SVC = [['move', /نقل|ينقل|عفش|move|moving|movers/i], ['plumb', /سباك|سباكه|تسريب|plumb/i], ['elec', /كهربائي|كهرباء البيت|electrician/i], ['clean', /تنظيف|شغاله بالساعه|عامله نظافه|cleaning|cleaner/i], ['repair', /تصليح|اصلاح|يصلح|صيانه|فني|repair|fix my/i], ['tutor', /مدرس|مدرسه خصوصي|دروس|معلم|tutor/i]];
const askSvc = t => { const h = ASK_SVC.find(([k, re]) => re.test(t)); return h && (SVC_CATS.some(s => s[0] === h[0]) ? h[0] : 'other'); };

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const enWords = t => (String(t).toLowerCase().match(/\b(the|is|are|i|my|me|a|an|to|for|how|what|under|with|want|you|good|any|why|who|near)\b/g) || []).length;
  const EN_STOP = /\b(i|we|want|wants|need|looking|look|for|a|an|the|under|over|below|less|than|around|about|cheap|cheapest|riyals?|sar|sr|in|any|good|great|deals?|used|please|find|me|show|is|are|there|do|you|have|with|budget|max|near|and|of|my|to|buy|by|from|trusted|seller)\b/gi;
  const cityHere = () => cityOf(S.hood), low = s => (/^[A-Z][a-z]+( & [a-z]+)?$/.test(s) ? s.toLowerCase() : s); // «Sofas» in the middle of a sentence
  const inName = l => (cityOf(l.hood) && cityOf(l.hood) !== cityHere() ? cityOf(l.hood) : '');

  // the item in the person's own spelling: «ماكينة خياطة», never «ماكينه خياطه»
  const nameOf = (f, text, en) => {
    const own = f.model || f.brand ? '' : String(text).replace(/[؟?!.،,«»"]/g, ' ').split(/\s+/).filter(w => { const n = norm(w); if (f.cat && f.kws.length && n.length > 2 && !STOPWORDS.has(n) && !/^\d/.test(n) && detectCat(n) === f.cat) return true; const b = n.replace(/^(وال|بال|لل|ال|و|ب|ل)/, ''); return b.length > 1 && f.kws.some(k => k === n || k === b || (k.length > 3 && (n.includes(k) || k.includes(b) && b.length > 3))); }).join(' ');
    const yr = f.yearMin ? (f.yearMax && f.yearMax !== f.yearMin ? ` ${f.yearMin}–${f.yearMax}` : f.yearMax ? ` ${f.yearMin}` : en ? ` ${f.yearMin} or newer` : ` ${f.yearMin} وفوق`) : '';
    if (en) {
      const ar = smartItemName(f), t = own && /[a-z]/i.test(own) ? own : window.enTitle ? enTitle(T(ar)) : T(ar);
      if (t && !/[\u0600-\u06ff]/.test(t) && !/your request/i.test(t)) return (f.brand || f.model ? t : low(t)) + yr;
      const mine = String(text).replace(/[?!.,«»"]/g, ' ').replace(EN_STOP, ' ').replace(/\b\d[\d,]*\b/g, ' ').replace(/\s+/g, ' ').trim();
      return (mine || (f.cat ? low(T(catById(f.cat).name)) : 'that item')) + yr;
    }
    const base = own || smartItemName(f); return (/^طلبك$/.test(base) ? (f.cat ? catById(f.cat).name : '') : base) + yr;
  };
  const nAds = (n, en) => en ? `${n} ad${n === 1 ? '' : 's'}` : adsN(n);
  const money = (v, en) => `${fmt(v)} ${en ? 'SAR' : 'ر.س'}`;

  // words that belong to no ad of that section are talk, not the item
  const toAr = t => { if (IS_EN || !/[a-z]{3}/i.test(t) || !EN_QUERY.length) return enQueryToAr(t); let x = ' ' + String(t).toLowerCase().replace(/[’']/g, '') + ' '; for (const [re, ar] of EN_QUERY) x = x.replace(re, ar); return x.replace(/\s+/g, ' ').trim(); };
  const readAsk = text => {
    let t = norm(spokenToDigits(toAr(text))).replace(/ممش\S* ?(?:اقل من|تحت|ما يتعدي)? ?\d[\d,]* ?(?:الف)?( كم| كيلو)?/g, ' ');
    const noAcc = /(بدون|بلا|ما ?فيها|مافيها|خاليه من|غير) ?(اي )?(صدم|حادث|حوادث|مصدوم)|no accidents?/.test(t);
    t = t.replace(/(بدون|بلا|ما ?فيها|مافيها|خاليه من|غير) ?(اي )?(صدم\S*|حادث|حوادث|مصدوم\S*)( في \S+)?/g, ' ')
      .replace(/ما (ابي|ابغي|ابغا|اقدر|ودي) (ادفع|اصرف|اتعدي)( ب?اكثر من| فوق)?|ما (ابي|ابغي|ابغا) اكثر من/g, ' تحت ').replace(/باقل من|ما يتعدي|لا يتعدي/g, ' تحت ')
      .replace(/(من|من عند) (بائع|بايع|احد|شخص) ?(موثوق|ثقه)?|وش عندكم|وش فيه|عندكم|سعرها صدق|هل|يدور\S*|كم واحد|بس|زي|مثل|نفس|بائع|بايع|وقريب\S*/g, ' ');
    const f = smartFilters(t); f.q = text;
    if (f.kws.length) {
      const pool = active().filter(l => !f.cat || l.cat === f.cat), hay = pool.map(l => norm(`${l.title} ${l.desc || ''}`));
      const known = f.kws.filter(k => hay.some(h => h.includes(k)));
      if (f.cat || f.brand) f.kws = f.brand || f.model ? known.filter(k => /\d/.test(k) || pool.some(l => norm(l.title).includes(k))) : known.length ? known : f.kws;
      f.kws = f.kws.filter(k => !/^(رخيص\S*|لقطه|قريب\S*|موثوق|ميزانيت\S*|كثير|هنا|الف)$/.test(k));
    }
    if (/رخيص|cheap/.test(t + ' ' + text)) f.sort = 'cheap';
    f.radius = 0; f.noAcc = noAcc;
    return f;
  };
  const pick = (f, budget = true) => applyFilters({ ...f, maxPrice: null, sort: f.sort === 'near' ? 'auto' : f.sort }).filter(l => !l.mine && (f.cat || f.brand || !f.kws?.length || f.kws.every(k => norm(`${l.title} ${l.desc || ''}`).includes(k))) && (!budget || !f.maxPrice || l.price <= f.maxPrice) && !(f.noAcc && /صدمة/.test(extraSpecs(l)?.acc || l.acc || (dentOf(l)))));
  const dentOf = l => { const t = norm(`${l.title} ${l.desc || ''}`); return /(?<!بدون |بلا |ما فيها |مافيها |ولا )صدمه/.test(t) && !/بدون (اي )?صدم/.test(t) ? 'صدمة' : ''; };
  const here = L => { const c = cityHere(), a = L.filter(l => cityOf(l.hood) === c); return [...a, ...L.filter(l => cityOf(l.hood) !== c).sort((x, y) => dist(x) - dist(y))]; };

  const priceLine = (L, en) => { const p = L.map(l => l.price); return { n: L.length, lo: Math.min(...p), hi: Math.max(...p) }; };

  function find(text, en) {
    let f = readAsk(text); const prev = ui.asCtx;
    const bare = norm(text).match(/^(\d[\d,]*)\s*(الاف|الف)?\s*(ريال|ر\.?س)?$/);
    if (bare && prev && hasItem(prev)) { f = { ...prev, maxPrice: +bare[1].replace(/,/g, '') * (bare[2] ? 1000 : 1), q: text }; }
    else if (!hasItem(f) && prev && (hasRefine(f) || f.noAcc)) f = { ...prev, ...Object.fromEntries(Object.entries(f).filter(([k, v]) => v && !(Array.isArray(v) && !v.length) && !(k === 'sort' && v === 'auto') && k !== 'q')), kws: prev.kws, asName: prev.asName, q: `${prev.q} ${text}` };
    if (!hasItem(f)) return null;
    const name = f.asName || nameOf(f, text, en); f.asName = name; ui.asCtx = f;
    const cap = f.maxPrice ? (en ? ` under ${money(f.maxPrice, en)}` : ` لين ${money(f.maxPrice)}`) : f.minPrice ? (en ? ` over ${money(f.minPrice, en)}` : ` فوق ${money(f.minPrice)}`) : '';
    const at = en && !IS_EN ? '' : f.hood ? (en ? ` in ${T(f.hood)}` : ` في حي ${f.hood}`) : f.city ? (en ? ` in ${T(f.city)}` : ` في ${cityLbl(f.city)}`) : '';
    const clean = f.noAcc ? (en ? ' with no dents' : ' بدون صدمات') : '';
    let L = here(pick(f)), exact = true, note = '';
    if (!L.length) {
      exact = false;
      const tries = [
        f.maxPrice && [x => pick(x, false).filter(l => l.price <= f.maxPrice * 1.3).sort((a, b) => a.price - b.price), en ? 'The closest ones cost a bit more:' : 'أقرب شي أغلى شوي من ميزانيتك:', f],
        (f.hood || f.city) && [pick, en ? 'Here it is in other places:' : 'موجود في أماكن ثانية:', { ...f, hood: null, city: null }],
        f.yearMin && [pick, en ? 'Same item, other years:' : 'نفسها بس موديل سنة ثانية:', { ...f, yearMin: null, yearMax: null }],
        f.cond && [pick, en ? 'Same item, different condition:' : 'نفسها بس حالتها غير:', { ...f, cond: null }],
        f.kws.some(k => /\d/.test(k)) && (f.model || f.brand) && [pick, en ? 'Close to what you asked for:' : 'قريب من اللي طلبته:', { ...f, kws: f.kws.filter(k => !/\d/.test(k)) }],
        f.model && f.brand && [pick, en ? 'Same brand, other models:' : 'نفس الشركة بس موديل ثاني:', { ...f, model: null, yearMin: null, yearMax: null, kws: [] }],
      ].filter(Boolean);
      for (const [fn, n, ff] of tries) { L = here(fn(ff)); if (L.length) { note = n; break; } }
    }
    const near = L.filter(l => !inName(l)).length, c = cityHere(), sameReq = (S.buyerRadars || []).find(r => reqMine(r) && !r.done && f.kws.concat(norm(name).split(' ')).filter(k => k.length > 2 && norm(r.item).includes(k)).length >= 1);
    if (!L.length) {
      return { from: 'bot', type: 'text', text: (en ? `There’s no ad for “${name}”${cap}${at} right now.` : `ما فيه إعلان عن «${name}»${cap}${at} الحين.`) + (sameReq ? (en ? `\nYour Wanted request for it is live, so sellers can reach you.` : `\nوطلبك في «مطلوب» شغّال، والبائعين يقدرون يوصلون لك.`) : (en ? `\nPost it in Wanted and sellers will come to you, or get an alert when one is posted.` : `\nاطلبه في «مطلوب» والبائعين يجونك، أو فعّل التنبيه وأبلغك أول ما ينزل.`)),
        acts: sameReq ? [[en ? 'Open my request' : 'افتح طلبي', 'req-open', '', { id: sameReq.id }]] : [[en ? 'Post in Wanted' : 'اطلبه في مطلوب', 'sm-want', text], [en ? 'Alert me' : 'نبّهني إذا نزل', 'radar-open', '', { item: name, cat: f.cat || '', max: f.maxPrice || '', hood: f.hood || '' }]] };
    }
    const where = exact && !f.city && !f.hood && near && near < L.length ? (en ? `, ${near} in ${T(c)}` : `، ${near === 1 ? 'واحد منها' : `منها ${near}`} في ${cityLbl(c)}`) : exact && !near && !f.city && !f.hood ? (en ? `, none in ${T(c)} yet` : `، ما فيه منها في ${cityLbl(c)} الحين`) : '';
    const txt = exact ? (en ? `Found ${nAds(L.length, en)} for ${name}${clean}${cap}${at}${where}.` : `لقيت ${nAds(L.length)} عن ${name}${clean}${cap}${at}${where}.`) : (en ? `There’s no ad for ${name}${clean}${cap}${at} right now. ${note}` : `ما فيه ${name}${clean}${cap}${at} الحين. ${note}`);
    // prices are shown for one same item only, from the ads themselves
    const same = f.model || (f.brand && f.kws.length) ? pick({ ...f, minPrice: null, hood: null, city: null }, false) : [];
    return { from: 'bot', type: 'results', v2: 1, en, text: txt, q: text, f, wantQ: exact || sameReq ? null : text, n: L.length, ids: L.slice(0, 6).map(l => l.id), name, stats: same.length > 1 ? { ...priceLine(same), budget: f.maxPrice || null } : null };
  }

  function worth(text, en) {
    const f = readAsk(text.replace(/(ابي|ابغى|أبي|أبغى|ودي)? ?(ا|أ)بيعه?ا?/g, ' ')), said0 = f.maxPrice; f.maxPrice = null; f.minPrice = null;
    if (!hasItem(f)) return { from: 'bot', type: 'text', text: en ? 'Tell me the item and its model, like “iPhone 13 128GB”, and I’ll show you what it sells for on Souq.' : 'قل لي وش السلعة وموديلها، مثل «آيفون 13 128»، وأوريك بكم تنعرض في سوق.' };
    const name = nameOf(f, text, en), L = here(pick(f, false)), P = priceLine(L, en), said = said0 > P.lo * 0.3 ? said0 : 0, specific = f.model || f.kws.length || f.brand;
    const acts = [[en ? 'Post my ad' : 'أضف إعلاني', 'as-sell', text]];
    if (!L.length || !specific) return { from: 'bot', type: 'text', acts, text: en ? `Nobody else is selling ${name} on Souq right now, so I can’t give you a price I’m sure of.` : `ما فيه أحد يعرض ${name} في سوق الحين، فما أقدر أعطيك سعر أنا متأكد منه.` };
    let t = L.length === 1 ? (en ? `One ad for ${name} on Souq, at ${money(P.lo, en)}. One ad isn’t enough to call it the usual price.` : `فيه إعلان واحد عن ${name} في سوق بـ ${money(P.lo)}، وإعلان واحد ما يكفي نقول إنه السعر المعتاد.`)
      : en ? `${name} is listed on Souq from ${fmt(P.lo)} to ${money(P.hi, en)}, in ${nAds(P.n, en)}.` : `${name} معروض في سوق من ${fmt(P.lo)} إلى ${money(P.hi)}، في ${nAds(P.n)}.`;
    if (said && L.length > 1) t += '\n' + (said < P.lo ? (en ? `Your ${money(said, en)} is below all of them, so you can raise it.` : `سعرك ${money(said)} أرخص منها كلها، فتقدر ترفعه.`) : said > P.hi ? (en ? `Your ${money(said, en)} is above all of them.` : `سعرك ${money(said)} أعلى منها كلها.`) : (en ? `Your ${money(said, en)} is within that.` : `سعرك ${money(said)} بينها.`));
    return { from: 'bot', type: 'results', v2: 1, en, text: t, q: text, f, n: L.length, ids: L.slice(0, 6).map(l => l.id), name, sell: 1, stats: L.length > 1 && f.model ? { ...P, budget: said || null } : null };
  }

  assistantAnswer = function (text) {
    const en = IS_EN || (!/[\u0600-\u06ff]/.test(text) && enWords(text) >= 2), say = (t, acts = []) => ({ from: 'bot', type: 'text', text: t, acts });
    const n = norm(text) + ' ' + String(text).toLowerCase(), qa = ASK_QA.filter(([, re]) => re.test(n));
    const actsOf = L => L.flatMap(q => q[4]).filter((a, i, A) => A.findIndex(b => b[2] === a[2]) === i).map(([a, e, act]) => [en ? e : a, act]);
    const talk = L => L.map(q => (en ? q[3] : q[2])).join('\n\n');
    // what is left of the sentence once its questions are answered may still be a search
    const rest = String(text).split(/[؟?!.\n]|[،,](?!\d)|\s(?=(?:و(?:كيف|وش|هل|ليش|مين|كم)|and (?:how|is|what|why))\s)/i).filter(s => s && !ASK_QA.some(([, re]) => re.test(norm(s) + ' ' + s.toLowerCase())) && !(qa.length && ASK_Q.test(norm(s).replace(/^و(?=كيف|وش|هل|ليش|مين|كم)/, '')) && !ASK_VALUE.test(norm(s)))).join('، ').trim();
    const it = smartIntent(text), full = readAsk(text), body = !qa.length ? text : rest || ((full.cat || full.brand) && (full.maxPrice || /(^|\s)(ابي|ابغي|ابغا|ادور|احتاج|want|need|looking)(\s|$)/i.test(n)) && !/^(how|is|are|كيف|هل|وش)\b/i.test(n) ? text : '');
    const f0 = body ? readAsk(body) : { kws: [] }, item = body && (f0.cat || f0.brand || f0.model);
    const add = r => { if (qa.length && r) { r.after = talk(qa); if (r.type !== 'results') { r.text += '\n\n' + r.after; r.acts = [...(r.acts || []), ...actsOf(qa)]; } else r.afterActs = actsOf(qa); } return r; };
    const hasV = body && (ASK_VALUE.test(norm(body)) || ASK_VALUE.test(body));
    const DEM = /(كم واحد|كم شخص|احد|مين|ناس|فيه من) .{0,8}(يدور|يدورون|يبي|يبون|يطلب)|(?:anyone|people|who).{0,12}(?:looking for|want)/i;
    if (body && item && DEM.test(norm(body) + ' ' + body)) {
      const w = (S.buyerRadars || []).filter(r => !r.done && !reqMine(r) && r.cat === f0.cat && (!(f0.model || f0.brand || f0.kws.length) || (() => { const g = readAsk(r.item); return (!f0.brand || g.brand === f0.brand) && (!f0.model || g.model === f0.model) && (f0.brand || f0.kws.some(k => norm(r.item).includes(k))); })())), nm = nameOf(f0, body, en);
      return add(say(w.length ? (en ? `${w.length} request${w.length === 1 ? '' : 's'} for ${nm} in Wanted right now.` : `فيه ${w.length === 1 ? 'طلب واحد' : w.length === 2 ? 'طلبين' : `${w.length} ${w.length < 11 ? 'طلبات' : 'طلب'}`} على ${nm} في «مطلوب» الحين.`) : (en ? `Nobody has asked for ${nm} in Wanted yet.` : `ما فيه أحد طلب ${nm} في «مطلوب» للحين.`), w.length ? [[en ? 'See requests' : 'شف الطلبات', 'as-want-list']] : [])); }
    if (hasV) return add(worth(body, en));
    if (qa.length && !item) return say(talk(qa), actsOf(qa));
    if (item && ASK_CMP.test(n)) {
      const f = { ...f0, maxPrice: null, minPrice: null, city: null, hood: null }, nums = (norm(spokenToDigits(body)).match(/\d[\d,]*(?:\s*(?:الاف|الف))?/g) || []).map(s => +s.replace(/[^\d]/g, '') * (/الف|الاف/.test(s) ? 1000 : 1));
      f.kws = f.kws.filter(k => !/^\d+$/.test(k)); let L = pick(f, false); const by = L.filter(l => nums.some(v => Math.abs(v - l.price) < l.price * 0.02)); if (by.length > 1) L = by; L = here(L).slice(0, 6);
      if (L.length > 1) { const a = L.find(x => L.some(y => y !== x && sameModel(x, y))), two = a && [a, L.find(y => y !== a && sameModel(a, y))]; return add({ from: 'bot', type: 'results', v2: 1, en, q: body, f, n: L.length, ids: L.map(l => l.id), name: nameOf(f, body, en), cmp: two && two.map(l => l.id),
        text: !two ? (en ? 'Here they are. Comparing side by side works for two ads in the very same section (model and year too).' : 'هذي هي. المقارنة جنب بعض تكون بين إعلانين من نفس القسم الفرعي، يعني نفس الموديل والسنة.') : en ? 'Here they are. Tap Compare to see them side by side: price, distance, condition and seller. If they are close, the nearer one is easier to inspect.' : 'هذي هي. اضغط «قارن بينهم» وتشوف السعر والمسافة والحالة والبائع جنب بعض. وإذا كانوا متقاربين، القريب أسهل تعاينه.', stats: null }); }
    }
    if (it === 'greet') return say(en ? 'Hi! I’m Souq’s assistant.\nTell me what you’re looking for and your budget, or say “I want to sell…” and I’ll prepare the ad.' : 'هلا والله! 👋 أنا مساعد سوق.\nقل لي وش تدور عليه وكم ميزانيتك، أو قل «أبي أبيع…» وأجهز لك الإعلان.', en ? [['iPhone under 3000', 'as-chip']] : [['آيفون تحت 3000', 'as-chip'], ['وش يطلبون الناس؟', 'as-want-list']]);
    if (it === 'thanks') return say(en ? 'You’re welcome! Want me to look for something else?' : 'العفو، بالخدمة دايم 🌷 تبي أدور لك على شي ثاني؟');
    if (it === 'help') return say(en ? 'I can:\n• Find ads: “iPhone 15 Pro under 3500 in Jeddah”\n• Narrow them down: “cheapest”, “used”, “between 2000 and 3000”\n• Tell you what your item sells for\n• Prepare your ad: “I want to sell a PlayStation 5 for 1500”\n• Answer questions about Souq and safety' : 'أقدر أساعدك في:\n• أدوّر لك في الإعلانات: «آيفون 15 برو تحت 3500 في جدة»\n• أضيّق البحث: «الأرخص»، «مستعمل»، «بين 2000 و3000»\n• أقول لك بكم تنعرض سلعتك في سوق\n• أجهز لك إعلان: «أبي أبيع بلايستيشن 5 بـ 1500»\n• أجاوبك عن سوق وعن الأمان');
    if (it === 'publish' && !ASK_CMP.test(n)) { setTimeout(() => smartGoPublish(body || text), 600); return add(say((en ? 'Done. I opened the ad and filled in what I understood.' : 'أبشر، جهزت لك صفحة الإعلان وعبيت اللي فهمته من كلامك ✍️'))); }
    const q2 = (!item || (ASK_Q.test(norm(text)) && !f0.brand && !f0.model && !f0.maxPrice && !/^(فيه|is there|are there|do you have|where can)/i.test(text))) && !qa.length && /[؟?]/.test(text) && !/(^|\s)(ابي|ابغي|ابغا|دور|want|need|find)(\s|$)/i.test(n);
    if (q2) return say(en ? 'If this is about a certain ad, open it and ask the seller with the Chat button. For anything about Souq itself, our team can help.' : 'إذا سؤالك عن إعلان معيّن، افتحه واسأل البائع من زر «محادثة». وإذا عن سوق نفسه، فريقنا يفيدك.', [[en ? 'Ask the Souq team' : 'اسأل فريق سوق', 'support-chat'], [en ? 'Common questions' : 'الأسئلة الشائعة', 'help']]);
    if (!item && !f0.kws?.filter(k => k.length > 2 && !/عرض|عروض|صفق|لقط/.test(k)).length && (/good deals?|bargains?/i.test(text) || IN.deal.test(norm(text)))) { const L = here(active().filter(l => !l.mine && priceBadge(l).cls === 'hot')); if (L.length) return { from: 'bot', type: 'results', v2: 1, en, q: text, f: { ...emptyFilters(), deals: true, asName: en ? 'great deals' : 'اللقطات' }, n: L.length, ids: L.slice(0, 6).map(l => l.id), name: en ? 'great deals' : 'اللقطات', stats: null, text: en ? `${nAds(L.length, en)} well below the usual price.` : `${nAds(L.length)} سعرها أقل من المعتاد بكثير.` }; }
    const svc = !item && askSvc(n);
    if (svc && (it === 'wantNew' || !ASK_Q.test(norm(text)))) return say(en ? 'That’s a service. Post it in Wanted and people who do it will send you their prices.' : 'هذي خدمة. اطلبها في «مطلوب» واللي يسوونها يرسلون لك أسعارهم.', [[en ? 'Request the service' : 'اطلب الخدمة', 'sm-want', text]]);
    if (it === 'wantNew') { setTimeout(() => smartGoWantNew(text), 600); return say(en ? 'OK, I opened a new Wanted request with what I understood.' : 'تمام، فتحت لك طلب جديد في «مطلوب» وعبيت اللي فهمته 👍'); }
    if (it === 'wantList') { setTimeout(() => smartGoWantList(text), 600); return say(en ? 'Here’s what people near you are looking for.' : 'هذي الطلبات اللي الناس يدورون عليها حولك 👇'); }
    if (it === 'mine' && !item) { setTimeout(() => setTab('profile'), 500); return say(en ? 'Here are your ads.' : 'هذي إعلاناتك 👇'); }
    if (it === 'msgs') { setTimeout(() => setTab('messages'), 500); return say(en ? 'Opening your messages.' : 'فتحت لك الرسائل 💬'); }
    if (item || f0.kws?.length && !ASK_Q.test(norm(text)) || hasRefine(f0) && ui.asCtx) { const r = find(body, en); if (r) return add(r); }
    if (ASK_Q.test(norm(text)) || /[؟?]/.test(text)) return say(en ? 'I don’t have a sure answer to that. The Souq team can help you.' : 'ما عندي جواب أكيد على هالسؤال. فريق سوق يقدر يفيدك.', [[en ? 'Ask the Souq team' : 'اسأل فريق سوق', 'support-chat'], [en ? 'Common questions' : 'الأسئلة الشائعة', 'help']]);
    return say(en ? 'I didn’t get that. What’s the item? For example: “iPhone 15 under 2500” or “sofa under 2000 in Al Yasmin”.' : 'ما فهمت عليك زين 😅\nقل لي وش السلعة؟ مثلاً: «أبي آيفون 15 بحدود 2500» أو «كنب تحت 2000 في الياسمين».');
  };

  const chip = (t, a, q = '', d = {}, ic = '') => `<button class="chip sm ${a === 'sm-want' || a === 'radar-open' || a === 'as-cmp' ? 'outline-lime' : ''}" data-action="${a}" data-text="${esc(t)}" data-q="${esc(q)}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${ic}${esc(t)}</button>`;
  const _rm = resultsMsgHTML;
  resultsMsgHTML = function (m) {
    if (!m.v2) return _rm(m);
    const en = m.en, L = m.ids.map(findL).filter(Boolean), s = m.stats, i = ui.assistant.indexOf(m), side = IS_EN ? 'left' : 'right';
    const pos = v => clamp((v - s.lo) / ((s.hi - s.lo) || 1) * 100, 3, 97).toFixed(1);
    return `<div class="bub bot"><span class="si">${icon('spark', 'sm')}</span><span class="pre" data-raw>${esc(m.text)}</span></div>
    <div class="bub wide">
      <div class="hs" style="margin:0 -18px">${L.map(l => { const c = inName(l); return c ? miniHTML(l).replace('<div class="meta">', `<div class="meta"><b class="as-city">${esc(cityLbl(c))}</b> · `) : miniHTML(l); }).join('')}</div>
      ${s ? `<div class="insight"><h4>${en ? 'Prices on Souq' : 'أسعارها في سوق'}</h4><p data-raw>${en ? `${esc(m.name)}: from <b class="num">${fmt(s.lo)}</b> to <b class="num">${fmt(s.hi)}</b> SAR, in ${nAds(s.n, 1)}` : `${esc(m.name)}: من <b class="num">${fmt(s.lo)}</b> إلى <b class="num">${fmt(s.hi)}</b> ر.س، في ${nAds(s.n)}`}</p>
        ${s.budget && s.hi > s.lo ? `<div class="range-bar as-bar"><i class="bud" style="${side}:${pos(clamp(s.budget, s.lo, s.hi))}%"></i></div><div class="legend" data-raw><span class="num">${fmt(s.lo)}</span><b>${m.sell ? (en ? 'Your price' : 'سعرك') : en ? 'Your budget' : 'ميزانيتك'} ${fmt(s.budget)}</b><span class="num">${fmt(s.hi)}</span></div>` : ''}</div>` : ''}
      <div class="as-actions">
        ${m.cmp ? chip(en ? 'Compare them' : 'قارن بينهم', 'as-cmp', '', { ids: m.cmp.join(',') }, icon('compare', 'sm') + ' ') : ''}
        ${m.sell ? chip(en ? 'Post my ad' : 'أضف إعلاني', 'as-sell', m.q) : ''}
        ${m.wantQ ? chip(en ? 'Post in Wanted' : 'اطلبه في مطلوب', 'sm-want', m.wantQ, {}, icon('wanted', 'sm') + ' ') : ''}
        ${m.n > L.length ? chip(en ? `All ${m.n} ads` : `كل الإعلانات (${m.n})`, 'as-all', '', { i }) : ''}
        ${m.sell || m.cmp ? '' : chip(en ? 'Show on map' : 'اعرض على الخريطة', 'nearby', m.f.asName || m.q, {}, icon('map') + ' ') + chip(en ? 'Edit search' : 'عدّل البحث', 'as-edit', '', { text: m.q }, icon('sliders') + ' ').replace(/data-text="[^"]*" data-q/, 'data-q') + chip(en ? 'Alert me' : 'نبّهني إذا نزل', 'radar-open', '', { item: m.name, cat: m.f.cat || '', max: m.f.maxPrice || '', hood: m.f.hood || 'أي حي' }, icon('target') + ' ')}
      </div>
    </div>${m.after ? `<div class="bub bot"><span class="si">${icon('spark', 'sm')}</span><span class="pre" data-raw>${esc(m.after)}</span></div>${m.afterActs?.length ? `<div class="as-actions">${m.afterActs.map(a => chip(a[0], a[1])).join('')}</div>` : ''}` : ''}`;
  };
  Object.assign(ACTIONS, {
    'as-want-list': () => smartGoWantList(''), 'as-sell': d => smartGoPublish(d.q || ''),
    'as-all': d => { const m = ui.assistant[+d.i]; if (m) push('results', { f: { ...emptyFilters(), ...m.f, q: m.f.asName || m.q }, _smart: 1 }); },
    'as-cmp': d => { S.compare = String(d.ids).split(',').map(Number); save(); ACTIONS['cmp-open']({}); },
  });
}, 950));

/* =========================================================
   Search in your own words, and a map you can read
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* the words are kept as they were written: chips, alerts and the search box show them so */
  const learn = q => String(q || '').split(/\s+/).forEach(w => {
    const c = w.replace(/^[«"'(]+|[»"'):؟?!،,.]+$/g, ''); if (!/[\u0621-\u064A]/.test(c) || c.length < 3) return;
    OWN[norm(c)] = c; const b = c.replace(/^(?:ال|لل|بال|وال)/, ''); if (b !== c && b.length > 2) OWN[norm(b)] = b;
  });
  const _sf = smartFilters;
  smartFilters = function (q) { learn(q); const f = _sf.apply(this, arguments); if (f) { f.said = String(q || '').trim(); if (f.kws) f.kws = f.kws.filter(w => !/^(ال|لل|ب|و)$/.test(w)); } return f; };
  filtersFromQuery = q => smartFilters(q);

  /* the computer's search box holds what the open results are about, and is empty everywhere else */
  if (typeof deskSync === 'function') {
    const _ds = deskSync;
    deskSync = window.deskSync = function () {
      const x = _ds.apply(this, arguments), i = $('.dk-search input'), t = stack.at(-1);
      if (i && document.activeElement !== i) i.value = t?.type === 'results' ? t.data.f.said || t.data.f.q || '' : '';
      return x;
    };
    const _push = push; push = function () { const x = _push.apply(this, arguments); setTimeout(() => deskSync(), 0); return x; };
    const _pop = pop; pop = function () { const x = _pop.apply(this, arguments); setTimeout(() => deskSync(), 0); return x; };
  }
  // back to the search page: a search saved a moment ago is already in the list
  OVR.search.refresh = o => { const i = $('#sInput', o.el); if (i) OVR.search.body(o, i.value); };
  const _is = startImgSearch; startImgSearch = function (src) { return $('#onboard') ? whenFree(() => _is(src))() : _is(src); };

  /* ── the map ── */
  // ads standing on each other: one shows its price with «+3», the rest wait under it; a tap comes closer until they part
  const thin = o => {
    if (!o?.map || !o.layer) return;
    const P = []; o.layer.eachLayer(m => { const p = m.getElement?.() && $('.mpin', m.getElement()); if (p && m.getLatLng) P.push({ m, p, sel: p.classList.contains('sel'), at: o.map.latLngToContainerPoint(m.getLatLng()) }); });
    P.sort((a, b) => b.sel - a.sel);
    const shown = [];
    P.forEach(x => {
      const w = Math.max(x.p.offsetWidth || 0, 44), top = shown.find(s => Math.abs(s.at.x - x.at.x) < (s.w + w) / 2 + 6 && Math.abs(s.at.y - x.at.y) < 36);
      x.p.closest('.leaflet-marker-icon')?.classList.toggle('mp-under', !!top);
      if (top) top.kids.push(x); else shown.push({ ...x, w, kids: [] });
    });
    shown.forEach(s => { s.p._kids = s.kids; if (s.kids.length) s.p.dataset.more = '+' + s.kids.length; else delete s.p.dataset.more; });
  };
  window.mapThin = thin;
  const part = (o, p) => { // come closer to the group; true when there was somewhere closer to go
    const pts = [p._m, ...p._kids.map(k => k.m)].map(m => m.getLatLng()), b = L.latLngBounds(pts), z = o.map.getZoom(), max = Math.min(o.map.getMaxZoom() || 18, 17);
    if (z >= max || b.getNorthEast().distanceTo(b.getSouthWest()) < 25) return false;
    const to = Math.min(max, Math.max(z + 1, o.map.getBoundsZoom(b, false, L.point(120, 260))));
    o.userMove = false; o.map.flyTo(b.getCenter(), to, { duration: .6 }); return true;
  };
  [OVR.map, OVR_WMAP].forEach(M => {
    const _r = M.render, _u = M.update, _s = M.select;
    const later = o => { cancelAnimationFrame(o.thF); o.thF = requestAnimationFrame(() => thin(o)); };
    M.update = function (o) { const x = _u.apply(this, arguments); later(o); return x; };
    M.select = function (o) { const x = _s.apply(this, arguments); later(o); return x; };
    M.render = function (o) {
      const x = _r.apply(this, arguments), el = $('.map-el', o.el);
      el?.addEventListener('click', e => {
        const p = e.target.closest?.('.mpin[data-more]'); if (!p || !o.map || !p._kids) return;
        o.layer.eachLayer(m => { if (m.getElement?.()?.contains(p)) p._m = m; });
        if (p._m && part(o, p)) { e.stopPropagation(); e.preventDefault(); haptic(5); }
      }, true);
      const on = () => o.map?.on('zoomend moveend', () => later(o)); if (o.map) on(); else setTimeout(on, 650);
      return x;
    };
  });
  const M = OVR.map, _mu = M.update;
  M.update = function (o) {
    const x = _mu.apply(this, arguments);
    // the picked section stays in sight
    const box = $('#mCats', o.el), c = box && $('.chip.on', box);
    if (c) { const a = box.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.width && (b.left < a.left + 8 || b.right > a.right - 8)) box.scrollLeft += b.left + b.width / 2 - a.left - a.width / 2; }
    // nothing here: a button that looks further, not a line that says so
    const em = $('#mCar .empty', o.el);
    if (em && o.map && !$('button', em)) em.insertAdjacentHTML('beforeend', `<br><button class="btn sm lime mc-wide" data-action="map-wider">${calmT('وسّع البحث', 'Search wider')}</button>`);
    return x;
  };
  ACTIONS['map-wider'] = () => { const o = curOv('map'); if (!o?.map) return; haptic(6); o.userMove = true; o.map.setZoom(Math.max((o.map.getMinZoom() || 5), o.map.getZoom() - 2)); };
  // the computer: the ad opened from the map is the one in the middle on the way back
  const _mr = M.render; M.render = function (o) { const x = _mr.apply(this, arguments); $('#mCar', o.el)?.addEventListener('click', e => { const c = e.target.closest('.mini'); if (c) o.pick = c.dataset.id; }, true); return x; };

  /* the computer: the chosen ad stands in the middle of the part of the map you can see (above the cards), with its neighbours around it */
  const deskMap = () => document.documentElement.classList.contains('desk');
  const seen = o => { const box = o.map.getContainer().getBoundingClientRect(), hit = s => $(s, o.el)?.getBoundingClientRect(), t = hit('.map-float'), b = hit('#mSheet'); const top = t ? Math.max(0, t.bottom - box.top) : 0, low = b ? Math.max(0, box.bottom - b.top) : 0; return { top, low, w: box.width, h: Math.max(120, box.height - top - low) }; };
  const middle = (o, p, z, anim) => { const v = seen(o); o.map.setView(o.map.unproject(o.map.project([p.lat, p.lng], z).add([0, (v.low - v.top) / 2]), z), z, anim ? { animate: true, duration: .6 } : { animate: false }); };
  const pinAt = (o, id) => { let p = null; o.layer?.eachLayer?.(m => { if (m.getLatLng && m.getElement?.()?.querySelector(`.mpin[data-id="${id}"]`)) p = m.getLatLng(); }); return p; };
  const _ms = M.select; M.select = function (o, id, scroll) {
    const x = _ms.apply(this, arguments), p = deskMap() && o.map && $(`.mpin.sel[data-id="${id}"]`, o.el) && pinAt(o, id); if (!p) return x;
    let z = o.map.getZoom();
    if (+id === +o.data.adFocus && !o.near) { // first look: close enough for the place, wide enough for three neighbours
      o.near = true; const v = seen(o), all = []; o.layer.eachLayer(m => m.getLatLng && all.push(m.getLatLng()));
      const inside = k => { const c = o.map.project(p, k); return all.filter(q => { const d = o.map.project(q, k).subtract(c); return Math.abs(d.x) < v.w / 2 - 60 && Math.abs(d.y) < v.h / 2 - 30; }).length; };
      for (z = 14; z > 11 && inside(z) < 4; z--);
    }
    middle(o, p, z, true); return x;
  };
  // back from an ad: its card and its pin are in the middle, once the page has its size again
  const _mrf = M.refresh; M.refresh = function (o) {
    const x = _mrf.apply(this, arguments);
    if (deskMap() && o.pick) setTimeout(() => { if (stack.at(-1) === o) M.select(o, +o.pick, true); }, 380);
    return x;
  };

  /* another language: the same page opens again after the switch */
  const KEEP = 'souq.keep', SIMPLE = ['settings', 'favs', 'details', 'help'];
  window.keepPlace = () => { try { sessionStorage.setItem(KEEP, JSON.stringify({ tab: ui.tab, st: stack.filter(o => SIMPLE.includes(o.type)).map(o => [o.type, { id: o.data.id }]), draft: ui.draft || null })); } catch { } };
  try {
    const k = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); sessionStorage.removeItem(KEEP);
    if (k) { if (k.draft) ui.draft = k.draft; if (k.tab && k.tab !== ui.tab) setTab(k.tab); k.st.forEach(([t, d]) => { if (OVR[t] && (t !== 'details' || findL(d.id))) push(t, d); }); }
  } catch { }
}, 1000));

/* =========================================================
   «مطلوب» gets what the sale ad already has (after every other part has dressed the page):
   the path on top, the number beside the description, the marks in the card's lower corner, what we checked, and WhatsApp for your own
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const W = OVR.wanted, _w = W.render, isDesk = () => document.documentElement.classList.contains('desk');
  ACTIONS['req-cat'] = d => { closeSheet(true); clearStack(); if (ui.tab !== 'home') setTab('home'); ACTIONS['h2-kind']({ v: 'want' }); if (ui.cat !== (d.v || 'all')) ACTIONS.cat({ cat: d.v || 'all' }); baseEl().scrollTop = 0; };
  ACTIONS['req-wa'] = d => { const r = reqById(d.id); if (r) window.open('https://wa.me/?text=' + encodeURIComponent(`${calmT('مطلوب', 'Wanted')}: ${r.item} — ${r.maxPrice ? calmT(`حتى ${fmt(r.maxPrice)} ر.س`, `up to ${fmt(r.maxPrice)} SAR`) : calmT('حسب العرض', 'open budget')}\n${location.origin}${location.pathname}#r/${r.id}`), '_blank', 'noopener'); };
  W.render = function (o) {
    const x = _w.apply(this, arguments), r = reqById(o.data.id), head = $('.rq-v2 .d-head-body', o.el); if (!r || !head) return x;
    const mine = reqMine(r), seller = $(':scope > .seller', head);
    if (!mine && seller && !$('.s-sure', head)) seller.insertAdjacentHTML('afterend', `<p class="d-note s-sure"><button type="button" class="link" data-action="explain" data-k="sureReq">${icon('shield', 'xs')} وش تأكدنا منه عن صاحب الطلب؟</button></p>`);
    const own = mine && !r.done && $('.own-bar', head);
    if (own && !$('[data-action="req-wa"]', own)) own.insertAdjacentHTML('beforeend', `<button class="btn block pub-wa" data-action="req-wa" data-id="${esc(r.id)}" data-raw>${icon('wa', 'sm')} ${calmT('أرسله واتساب', 'Send on WhatsApp')}</button>`);
    if (!isDesk()) return x;
    const sep = `<span class="sep">${icon('chevL', 'xs')}</span>`, h2 = $('.ohead h2', o.el);
    if (h2) h2.outerHTML = `<nav class="d-tags" aria-label="${T('التصنيف')}" data-raw><button class="d-tag" data-action="req-cat">${calmT('مطلوب', 'Wanted')}</button>${r.type === 'service' ? `${sep}<button class="d-tag" data-action="req-cat">${esc(T(reqCatName(r)))}</button>` : r.cat ? `${sep}<button class="d-tag" data-action="req-cat" data-v="${esc(r.cat)}">${esc(T(catById(r.cat).name))}</button>` : ''}</nav>`;
    // the words of the request always have their box, as the ad's do, and its number stands beside their title
    let main = $('.d-ad-main', o.el);
    if (!main) { head.insertAdjacentHTML('afterend', `<div class="d-ad-main"><div class="d-sec first boxed"><div class="d-sec-h"><h3>الوصف</h3></div><p class="desc rq-none">${mine ? 'ما كتبت وصف لطلبك. الوصف يجيب لك عروض أدق.' : 'ما كتب صاحب الطلب وصف. تقدر تسأله في المحادثة.'}</p></div></div>`); main = $('.d-ad-main', o.el); }
    const ref = $('.specs .d-ref', o.el), dh = $('.d-sec.first .d-sec-h', main);
    if (ref && dh) { const row = ref.closest('.spec'); dh.append(ref); row?.remove(); }
    const marks = [$('.d-top > .rq-tag', head), ...$$('.d-toprow .pill', head)].filter(Boolean);
    if (marks.length) { const line = document.createElement('div'); line.className = 'dk-says'; line.append(...marks); $('.d-toprow', head)?.remove(); head.append(line); }
    return x;
  };
  // the page that writes a request says it too: signing in comes with the post button
  const N = OVR_REQNEW, _n = N.render;
  N.render = function (o) {
    const x = _n.apply(this, arguments), f = $('form.rq-form', o.el);
    if (f && isLoggedOut() && !$('.g-note', f)) $('.rq-type', f)?.insertAdjacentHTML('afterend', `<p class="f-note g-note" data-raw>${icon('info', 'xs')} ${calmT('جهّز طلبك الحين، والتسجيل بس وقت النشر.', 'Prepare your request now. You only sign in to post it.')}</p>`);
    return x;
  };
}, 1590));

/* =========================================================
   Sample ads: the words say what the photo shows, and the second copy of a model tells its own story
   ========================================================= */
const SAMPLE_FIX = {
  2: { ph: [0] }, 4: { ph: [0] }, 5: { ph: [0] }, 6: { ph: [0] }, 7: { ph: [0] }, 9: { ph: [0] }, 12: { ph: [0], desc: 'رخام إيطالي أبيض، الكراسي مخمل أخضر. الطاولة 180 سم.' }, 13: { ph: [0] }, 14: { ph: [0] }, 16: { ph: [0] }, 18: { ph: [0] }, 19: { ph: [0] },
  8: { ph: [0], title: 'بي إم دبليو الفئة الثالثة 2019 — رمادي', brand: 'bmw', model: 's3', desc: 'مالك أول، صيانة وكالة، فل كامل. ماشية 72 ألف وبدون حوادث.' },
  10: { ph: [0], title: 'شفروليه كامارو 2022 — أزرق', brand: 'chevrolet', model: 'camaro', desc: 'ممشى 41 ألف، ضمان وكالة باقي، لون أزرق. السعر نهائي.' },
  11: { ph: [1] },
  15: { ph: [0], title: 'كنب جلد 3 مقاعد — عسلي', brand: 'sofas', model: 'modern', desc: 'جلد نظيف ما فيه تشققات، الطول متر و90.' },
  20: { ph: [0], desc: 'قرص وردي مميز، أوتوماتيك، مع العلبة. السعر نهائي.' },
  1004: { ph: [0] }, 1011: { ph: [0] },
  1008: { title: 'ثلاجة كلاسيك باب واحد — أخضر', model: null },
  1018: { title: 'عطر شانيل N°5 — 100 مل' },
  1019: { title: 'شنطة يد جلد — أحمر' },
  1022: { title: 'دمبلز حديد مع حامل — 10 أزواج', model: null, desc: 'استخدام خفيف، الأوزان من 5 إلى 25 كيلو.' },
  1030: { title: 'آيفون 15 — 128 جيجا أسود' },
  1032: { title: 'كنب مخمل 3 مقاعد — أخضر', desc: 'مخمل نظيف، استخدام سنة، التحميل على المشتري.' },
};
function sampleFix() {
  if (S.sampleFix === 2 && S.listings.some(l => l.id > 900000)) return;
  S.listings.forEach(l => {
    if (l.cloud) return;
    const twin = l.id > 900000 && l.id < 1000000, f = SAMPLE_FIX[twin ? l.id - 900000 : l.id], seed = [...SEED_LISTINGS].find(x => x.id === (twin ? l.id - 900000 : l.id)); if (!seed) return;
    if (f && (!l.mine || l.title === seed.title)) {
      const all = LISTING_PHOTOS[seed.id] || [];
      if (f.ph && (l.photos || []).length === all.length) l.photos = f.ph.map(i => all[i]).filter(Boolean).map(p => PHOTO(p));
      ['title', 'desc', 'brand', 'model'].forEach(k => { if (k in f) l[k] = f[k]; });
      if (f.title && l.year) l.title = l.title.replace(/20[12]\d/, l.year);
    }
    if (twin) {
      const n = l.id % 7, b = 84 + n;
      l.desc = l.cat === 'cars' ? `ممشى ${70 + n * 8} ألف، صيانة دورية والفحص ساري.` : l.cat === 'phones' ? (l.condition === 'جديد' ? 'جديد ما انفتح، مع الفاتورة.' : `البطارية ${b}%، بدون كرتون.`)
        : l.condition === 'جديد' ? 'جديد ما انستخدم، والاستلام من الحي.' : 'استخدام سنة، نظيف وجاهز للاستلام.';
      if (l.cat === 'cars') l.title = l.title.replace(/ — ممشى .*$/, '');
    }
    // a comment is never older than its ad, never the seller asking about their own, and fits what is sold
    (l.comments || []).forEach((c, i) => {
      if (/^الجهاز نظيف جداً، والتعامل/.test(c.text)) c.text = 'التعامل ممتاز والرد سريع. أنصح فيه.';
      if (!c.mine && !c.replyTo && c.by === l.seller?.name) c.by = 'أبو سامي';
      if (c.t < l.postedAt) c.t = l.postedAt + (i + 1) * 9 * 6e4;
      if (c.t > Date.now()) c.t = Date.now() - (6 - Math.min(i, 5)) * 6e4;
    });
  });
  if (S.listings.some(l => l.id > 900000)) S.sampleFix = 2;
  save();
}
try { sampleFix(); } catch (e) { console.warn(e); }

/* =========================================================
   A viewing appointment, the seller's check, an ad ready before signing in
   ========================================================= */
const MEET_RE = /^(?:موعد المعاينة: .+يناسبك؟|Viewing: .+Does that work for you\?)$/;
const MEET_YES = ['يناسبني، نشوفك على الموعد 👍', 'That works, see you then 👍'];
function meetBar(c, m) {
  if (m.from === 'me' || m.deleted || !MEET_RE.test(String(m.text || '').trim()) || c.messages.at(-1) !== m) return '';
  return `<span class="m-meet"><button class="btn sm lime" data-action="quick-msg" data-text="${calmT(...MEET_YES)}">${calmT('يناسبني', 'Works for me')}</button><button class="btn sm" data-action="meet-open">${calmT('وقت ثاني', 'Another time')}</button></span>`;
}
// real ads only: the same words under another seller's name
function copyNote(l) {
  if (!l.cloud || l.mine || norm(l.desc || '').length < 40) return '';
  const d = norm(l.desc), x = S.listings.find(y => y.cloud && y.id !== l.id && y.seller?.name !== l.seller?.name && norm(y.desc || '') === d);
  return x ? `<p class="d-note offer-neg">${icon('info', 'xs')} ${calmT('نفس الوصف موجود في إعلان بائع ثاني. تأكد وعاين قبل ما تدفع.', 'Another seller’s ad has the same description. Check, and see the item before you pay.')}</p>` : '';
}
function wantVoice(text) {
  const o = curOv('reqnew'), f = smartFilters(text), svc = askSvc(norm(text) + ' ' + String(text).toLowerCase());
  if (!o) return smartGoWantNew(text);
  const d = o.data.d; if (svc && !f.brand && !f.model) d.type = 'service';
  if (d.type === 'service') { if (svc) d.scat = svc; d.item = String(text).replace(/^\s*(أبي|ابي|أبغى|ابغى|ابغا|أحتاج|احتاج)\s+/, '').replace(/^(أحد|احد|واحد)\s+/, '').slice(0, 80); }
  else { const n = smartItemName(f); d.item = n && n !== 'طلبك' ? n : text.slice(0, 80); if (f.cat) { d.cat = f.cat; if (f.brand) d.specs = { ...(d.specs || {}), brand: f.brand, ...(f.model ? { mmode: 'one', models: [f.model] } : {}) }; } }
  if (f.maxPrice) { d.maxPrice = f.maxPrice; d.open = false; }
  rerenderKeep(o);
}

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  sampleFix();
  /* the appointment: a day, a time, one message */
  const dayName = (i, t) => i === 0 ? calmT('اليوم', 'Today') : i === 1 ? calmT('بكرة', 'Tomorrow') : t.toLocaleDateString(IS_EN ? 'en-US' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long' });
  const dayDate = t => t.toLocaleDateString(IS_EN ? 'en-US' : 'ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' });
  const TIMES = [10, 13, 16, 17, 18, 19, 20, 21], hour = h => clock(new Date(2026, 0, 1, h).getTime());
  let pick = null;
  const paint = () => {
    const now = new Date(), days = [...Array(7)].map((_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)), hs = TIMES.filter(h => pick.d || h > now.getHours());
    if (!hs.includes(pick.h)) pick.h = null;
    $('#sheet-root .mt-days').innerHTML = days.map((t, i) => `<button type="button" class="chip ${pick.d === i ? 'on' : ''}" data-action="meet-day" data-i="${i}">${dayName(i, t)}</button>`).join('');
    $('#sheet-root .mt-times').innerHTML = hs.map(h => `<button type="button" class="chip ${pick.h === h ? 'on' : ''}" data-action="meet-hour" data-h="${h}">${hour(h)}</button>`).join('') || `<span class="f-note">${calmT('خلص اليوم، اختر يوم ثاني', 'Today is over, choose another day')}</span>`;
    $('#sheet-root .mt-go').disabled = pick.h == null;
  };
  Object.assign(ACTIONS, {
    'meet-open': () => {
      if (!curOv('chat')) return; pick = { d: new Date().getHours() < 18 ? 0 : 1, h: null };
      openSheet(`<div data-raw><h3>${calmT('موعد المعاينة', 'Viewing time')}</h3><p class="sub">${calmT('اختر اليوم والوقت، ويوصل للطرف الثاني يوافق عليه أو يقترح غيره.', 'Pick a day and a time. The other person can accept it or suggest another.')}</p>
        <div class="field"><label>${calmT('اليوم', 'Day')}</label><div class="chips wrap mt-days"></div></div><div class="field"><label>${calmT('الوقت', 'Time')}</label><div class="chips wrap mt-times"></div></div>
        <button class="btn lime block big mt-go" data-action="meet-send">${calmT('أرسل الموعد', 'Send')}</button></div>`);
      paint();
    },
    'meet-day': d => { pick.d = +d.i; paint(); haptic(5); }, 'meet-hour': d => { pick.h = +d.h; paint(); haptic(5); },
    'meet-send': () => {
      const o = curOv('chat'); if (!o || !pick || pick.h == null) return;
      const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + pick.d);
      const w = t.toLocaleDateString(IS_EN ? 'en-US' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long' }); // the real day: «tomorrow» read the next day would be wrong
      closeSheet(true); OVR.chat.send(o, calmT(`موعد المعاينة: ${w} ${dayDate(t)}، الساعة ${hour(pick.h)}. يناسبك؟`, `Viewing: ${w}, ${dayDate(t)}, at ${hour(pick.h)}. Does that work for you?`));
    },
    'meet-ad': d => { ACTIONS['chat-start'](d); setTimeout(() => { if (stack.at(-1)?.type === 'chat') ACTIONS['meet-open'](); }, 520); },
    'pub-wa': d => { const l = findL(+d.id); if (l) window.open('https://wa.me/?text=' + encodeURIComponent(`${l.title} — ${fmt(l.price)} ${calmT('ر.س على تطبيق سوق', 'SAR on Souq')}\n${listingUrl(l)}`), '_blank', 'noopener'); },
  });

  /* every chat about an ad starts with the one rule that protects the money */
  const _cr = OVR.chat.render;
  OVR.chat.render = function (o) {
    const x = _cr.apply(this, arguments), c = S.convos.find(y => y.id === o.data.id), th = $('.thread', o.el);
    if (c && !c.support && th && !$('.ch-safe', o.el)) th.insertAdjacentHTML('beforebegin', `<p class="ch-safe" data-raw>${icon('shield', 'xs')} ${calmT('عاين قبل ما تدفع، ولا تحوّل عربون', 'See the item before you pay. Never send a deposit.')}</p>`);
    return x;
  };

  /* your own ad: send it where people already are */
  const _dr = OVR.details.render;
  OVR.details.render = function (o) {
    const x = _dr.apply(this, arguments), l = findL(o.data.id), box = l?.mine && l.status === 'active' && $('.owner', o.el);
    const ed = box && $$('[data-action="l-edit"]', o.el).find(b => b.closest('.d-head-body, .d-body') && b.offsetParent)?.parentElement;
    if (box && !$('[data-action="pub-wa"]', o.el)) (ed || box).insertAdjacentHTML(ed ? 'afterend' : 'beforeend', `<button class="btn block pub-wa" data-action="pub-wa" data-id="${l.id}" data-raw>${icon('wa', 'sm')} ${calmT('أرسله واتساب', 'Send on WhatsApp')}</button>`);
    return x;
  };

  /* a guest prepares the whole ad; signing in comes with the post button */
  const _ra = renderAdd;
  renderAdd = function () {
    const x = _ra.apply(this, arguments);
    if (isLoggedOut() && ui.tab === 'add' && !$('#screen .g-note')) $('#screen .quick-in, #screen form')?.insertAdjacentHTML('afterend', `<p class="f-note g-note" data-raw>${icon('info', 'xs')} ${calmT('جهّز إعلانك الحين، والتسجيل بس وقت النشر.', 'Prepare your ad now. You only sign in to post it.')}</p>`);
    return x;
  };

  /* the search box of the computer empties with every way back home */
  if (typeof deskSync === 'function') { const _cs = clearStack; clearStack = function () { const x = _cs.apply(this, arguments); setTimeout(() => deskSync(), 0); return x; }; }
}, 1050));

/* =========================================================
   English for the texts above
   ========================================================= */
if (typeof EN_DICT !== 'undefined') {
  Object.entries({
    'نفس التنبيه شغّال عندك': 'You already have this alert', 'اختر وحدة منهم، عشان المشتري يعرف.': 'Choose one, so buyers know.', 'سعرك أقل من المعتاد شوي، فبيطلع على إعلانك شارة': 'Your price is a little below usual, so your ad gets the badge',
    'عبّينا الخانات من كلامك، راجعها': 'We filled in the fields from your words. Check them.', 'السعر نهائي أو قابل للسوم؟': 'Final price, or open to offers?', 'نهائي أو للسوم؟': 'Final or open to offers?', 'ما يطلع للمشتري زر السوم': 'Buyers don’t see an offer button', 'يرسلون لك سومهم، وأنت تقرر': 'They send you offers, and you decide',
    'باقي حالة السلعة': 'The condition is missing', 'باقي الحي: وين السلعة؟': 'The district is missing: where is the item?', 'فيه ناس يدورون على مثل سلعتك': 'People are looking for an item like yours', 'فيه من يدوّر على مثل سلعتك': 'Someone is looking for an item like yours',
    'وش تأكدنا منه عن صاحب الطلب؟': 'What did we check about this person?', '✓ حساب صاحب الطلب: دخله برمز وصله.': '✓ The account: they signed in with a code we sent.',
    'قابله في مكان عام، ولا تسلّم السلعة إلا بعد ما يوصلك المبلغ. ولا تعطي أحد رمز التحقق. وإذا شكّيت، بلّغ من صفحة الطلب.': 'Meet in a public place, and hand the item over only after the money reaches you. Never share a verification code. If something feels off, report it from the request page.',
    'ما كتبت وصف لطلبك. الوصف يجيب لك عروض أدق.': 'You have not described your request. A description brings better offers.', 'ما كتب صاحب الطلب وصف. تقدر تسأله في المحادثة.': 'No description yet. You can ask in the chat.',
    'محسوب من هالإعلانات في سوق، نفس السلعة ومن بائعين غيره:': 'Worked out from these ads on Souq, the same item from other sellers:',
    'متوفر عندي': 'I have it', 'أرسل لك صور؟': 'Shall I send photos?', 'وين حيّك؟': 'Which district are you in?',
    '(اختياري)': '(optional)',
    'وش تأكدنا منه عن البائع؟': 'What did we check about the seller?', 'وش تأكدنا منه؟': 'What did we check?', '✓ حساب البائع: دخله برمز وصله.': '✓ The account: they signed in with a code we sent.', '✕ هويته: ما نتحقق منها للحين.': '✕ Their identity: we don’t check it yet.', '✕ السلعة: ما نفحصها.': '✕ The item: we don’t inspect it.',
    'التقييم من ناس تعاملوا معه، وتشوفه في صفحته.': 'Ratings come from people who dealt with them. See them on the seller’s page.', 'كيف تحمي نفسك': 'How to stay safe', 'عاين بنفسك في مكان عام، وادفع بعد المعاينة. لا تحوّل عربون، ولا تعطي أحد رمز التحقق. وإذا شكّيت، بلّغ من صفحة الإعلان.': 'See the item yourself in a public place, and pay after you see it. Never send a deposit or share a verification code. If something feels wrong, report it from the ad page.',
    'السعر المعتاد ⓘ': 'Usual price ⓘ', 'السعر المعتاد': 'Usual price', 'اشتراها البائع بـ': 'The seller paid', 'وصلت دقيقة، وهي أطول مدة. اسمعه وأرسله إذا ناسبك': 'That’s one minute, the longest we record. Listen, then send it if you like it.',
    'فيها صدمة أو صبغ؟': 'Any dents or repaint?', 'كم ممشاها؟': 'What’s the mileage?', 'الفحص ساري؟': 'Is the inspection valid?', 'كم صحة البطارية؟': 'What’s the battery health?', 'فيه ضمان؟': 'Is there a warranty?', 'موعد معاينة': 'Viewing time', 'تقدر تمر اليوم': 'You can come today',
    'الاتصال بالرقم يشتغل قريباً. راسله بالمحادثة الحين، ويوصلك رده هنا.': 'Calling is coming soon. Message them in the chat now, and the reply reaches you here.', 'يفضّل التواصل بالمحادثة — رقمه مخفي': 'Prefers chat. Their number is hidden.',
    'التقييمات بعد صفقة موثّقة': 'Verified deals only', 'وش اللي في الصورة؟': 'What’s in the photo?', 'كيف أعرف إن البائع مو نصّاب؟': 'How do I know the seller isn’t a scammer?',
    'عاين السلعة بنفسك في مكان عام قبل ما تدفع. انتبه إذا طلب عربون أو تحويل قبل المعاينة، أو رمز وصلك على جوالك، أو سعره أقل بكثير من المعتاد بدون سبب، أو رفض تشوف السلعة. شوف تقييماته ومتى سجّل، ولو شكيت اضغط علامة البلاغ في صفحة الإعلان.': 'See the item yourself in a public place before you pay. Be careful if they ask for a deposit or a transfer before you see it, ask for a code sent to your phone, price it far below usual for no reason, or refuse to let you see it. Check their ratings and when they joined. If in doubt, press Report on the ad page.',
    'وش يعني بائع موثق و«صفقة موثّقة»؟': 'What do “verified seller” and “verified deal” mean?', 'البائع الموثق أكّد حسابه برمز وصله، وما يعني إننا فحصنا السلعة أو ضمنّا الصفقة. و«صفقة موثّقة» على التقييم يعني إن اللي كتبه تراسل مع البائع داخل سوق.': 'A verified seller confirmed their account with a code. It doesn’t mean we inspected the item or guarantee the deal. “Verified deal” on a review means its writer messaged the seller inside Souq.',
    'هل الدفع يتم داخل سوق؟': 'Do I pay inside Souq?', 'لا. سوق يوصلك بالبائع بس، والدفع والاستلام بينكم وجهاً لوجه بعد المعاينة. أي أحد يطلب منك تدفع باسم سوق بلّغ عنه.': 'No. Souq only connects you with the seller. You pay and collect in person after you see the item. Report anyone who asks you to pay in Souq’s name.',
    'من وين يجي «السعر المعتاد»؟': 'Where does the “usual price” come from?', 'من إعلانات نفس السلعة عند بائعين ثانين في سوق. وإذا ما فيه إعلانات كافية ما نعرض أي رقم. و«لقطة» يعني أرخص من المعتاد بـ 15% أو أكثر، والبائع ما ذكر عيب يفسر السعر.': 'From other sellers’ ads for the same item on Souq. If there aren’t enough ads we show no number. “Great deal” means 15% or more below usual, with no fault mentioned that explains the price.',
    'الضمان': 'Warranty', 'عليه ضمان': 'Has a warranty', 'الممشى': 'Mileage', 'لا تدفع ولا تستلم أي مبلغ قبل ما تتقابلون': 'Don’t pay or accept any money before you meet', 'عاين السلعة أول، ولا تحوّل عربون قبل ما تشوفها': 'See the item first, and never send a deposit before you do', 'البائع وافق': 'Seller accepted', 'رتّب الموعد': 'Arrange a time', 'راجع إعلانك قبل النشر': 'Check your ad before you post it',
    'النقل من حي': 'Moving from', 'النقل إلى حي': 'Moving to', 'قلها بصوتك': 'Say it', 'اضغط لعرض الملف': 'Tap to see the profile', 'اكتب أول رسالة': 'Write the first message', 'فريق الدعم': 'Support team', 'السوم على هالإعلان': 'Offers on this ad', 'السوم على إعلانك': 'Offers on your ad', 'اختر الحي': 'Choose a district', 'ر.س. يمكن نقص صفر.': 'SAR. A zero may be missing.', 'إيه، أرسله': 'Yes, send it',
    'هايلكس 2022 غمارتين': 'Hilux 2022, double cab', 'هيونداي إلنترا 2020': 'Hyundai Elantra 2020', 'ثلاجة كلاسيك باب واحد — أخضر': 'Classic single-door fridge — green', 'دمبلز حديد مع حامل — 10 أزواج': 'Iron dumbbells with rack — 10 pairs', 'شنطة يد جلد — أحمر': 'Leather handbag — red', 'عطر شانيل N°5 — 100 مل': 'Chanel N°5 perfume — 100 ml',
    'كنب جلد 3 مقاعد — عسلي': 'Leather sofa, 3 seats — tan', 'كنب مخمل 3 مقاعد — أخضر': 'Velvet sofa, 3 seats — green', 'آيفون 15 — 128 جيجا أسود': 'iPhone 15 — 128GB, black',
    'رخام إيطالي أبيض، الكراسي مخمل أخضر. الطاولة 180 سم.': 'White Italian marble, green velvet chairs. The table is 180 cm.', 'مالك أول، صيانة وكالة، فل كامل. ماشية 72 ألف وبدون حوادث.': 'First owner, dealer serviced, fully loaded. 72k km, no accidents.', 'ممشى 41 ألف، ضمان وكالة باقي، لون أزرق. السعر نهائي.': '41k km, dealer warranty remaining, blue. Final price.',
    'جلد نظيف ما فيه تشققات، الطول متر و90.': 'Clean leather with no cracks, 190 cm long.', 'قرص وردي مميز، أوتوماتيك، مع العلبة. السعر نهائي.': 'Pink dial, automatic, with the box. Final price.', 'استخدام خفيف، الأوزان من 5 إلى 25 كيلو.': 'Lightly used, weights from 5 to 25 kg.', 'مخمل نظيف، استخدام سنة، التحميل على المشتري.': 'Clean velvet, used for a year. Buyer arranges pickup.',
    'جديد ما انفتح، مع الفاتورة.': 'New, unopened, with the receipt.', 'جديد ما انستخدم، والاستلام من الحي.': 'New and unused, pick up from the district.', 'استخدام سنة، نظيف وجاهز للاستلام.': 'Used for a year, clean and ready to collect.', 'بلايستيشن 5': 'PlayStation 5',
    'هذا إعلان تجريبي، فسعره المعتاد مثال. في الإعلانات الحقيقية نحسبه من إعلانات نفس السلعة في سوق.': 'This is a sample ad, so its usual price is an example. For real ads we work it out from ads for the same item on Souq.', 'إذا كان فيه أقل من 3 إعلانات لنفس السلعة، ما نحط سعر معتاد ولا علامة لقطة.': 'With fewer than 3 ads for the same item, we show no usual price and no Great deal badge.', 'هذا الإعلان عليه علامة': 'This ad has the badge', ': أرخص من المعتاد بـ 15% أو أكثر.': ': 15% or more below usual.',
    'سوق': 'Souq', 'سوق SOUQ': 'Souq', 'اليوم': 'Today', 'بلاغ واحد': '1 report', 'مشترية': 'Buyer', 'مشترٍ': 'Buyer', 'جاري التحويل للعربية…': 'Switching to Arabic…', 'أسبوع': '1 week', 'شهر': '1 month',
  }).forEach(([k, v]) => EN_DICT.set(k, v));
  EN_DICT.set('الوقت المناسب من اليوم', 'Preferred time of day');
  EN_RULES.push(
    [/^حي (.+) موجود في أكثر من مدينة، اختر مدينتك$/, m => `${T(m[1])} exists in more than one city. Choose yours.`],
    [/^عبّينا اللي قلته، باقي: (.+)$/, m => `We filled in what you said. Still missing: ${m[1].split(' و').map(x => T(x).toLowerCase()).join(' and ')}`],
    [/^فيه (\d+) يدورون على مثل إعلانك «(.+)»$/, m => `${m[1]} people are looking for something like “${T(m[2])}”`], [/^فيه من يدوّر على مثل إعلانك «(.+)»$/, m => `Someone is looking for something like “${T(m[1])}”`],
    [/^سومك ([\d,]+) ر\.س، متأكد؟$/, m => `${m[1]} SAR, are you sure?`],
    [/^بي إم دبليو الفئة الثالثة (\d+) — رمادي$/, m => `BMW 3 Series ${m[1]} — grey`], [/^شفروليه كامارو (\d+) — أزرق$/, m => `Chevrolet Camaro ${m[1]} — blue`],
    [/^ممشى (\d+) ألف، صيانة دورية والفحص ساري\.$/, m => `${m[1]}k km, regularly serviced, valid inspection.`], [/^البطارية (\d+)%، بدون كرتون\.$/, m => `Battery ${m[1]}%, no box.`],
    [/^([\d,]+) (?:SAR|ر\.س) · نهائي أو للسوم؟$/, m => `${m[1]} SAR · final or open to offers?`],
    [/^(.+) \(أنت\)$/, m => `${T(m[1])} (You)`], [/^(\d+) أيام$/, m => `${m[1]} days`],
  );
}

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* moving: «from» stands right above «to» */
  const _rq = OVR.reqnew.render;
  OVR.reqnew.render = function (o) {
    const x = _rq.apply(this, arguments), d = o.data.d, sp = d?.type === 'service' && d.scat === 'move' && $('.rq-specs', o.el), from = sp && $('[name="hood"]', o.el)?.closest('.field');
    if (from) sp.before(from);
    return x;
  };
  /* a visitor reads the safety tips and the terms before signing up */
  const _rt = renderTab;
  const guestRows = () => {
    if (ui.tab !== 'profile' || !isLoggedOut()) return;
    const h = $$('#screen .set-row').find(r => /^help/.test(r.dataset.action || '')); if (!h || $('#screen [data-action="safety-tips"]')) return;
    const row = (a, ic, t) => `<button class="set-row" data-action="${a}"><span class="si g">${icon(ic, 'sm')}</span><span class="sb"><b data-raw>${t}</b></span><span class="chev">${icon('chevL', 'xs')}</span></button>`;
    h.insertAdjacentHTML('afterend', row('safety-tips', 'shield', calmT('نصائح الأمان', 'Safety tips')) + row('terms', 'info', calmT('الشروط والخصوصية', 'Terms & privacy')));
  };
  renderTab = function () { const x = _rt.apply(this, arguments); guestRows(); return x; };
  guestRows();
}, 1100));
