/* =========================================================
   v3.9 — تدفقات أوضح وأأمن:
   مراجعة قبل النشر، تأكيد للأزرار المهمة، تعديل الإعلان بعد النشر،
   شاشة «تم البيع» مع حاسبة العمولة
   ========================================================= */

/* ── نافذة تأكيد عامة ── */
let CF_FN = null, CF_BACK = null;
// back (اختياري): وين يرجع «تراجع» — مثلاً مربع المسودات اللي فتحت منه الحذف
function confirmSheet(title, sub, yes, fn, danger = true, back = null) {
  CF_FN = fn; CF_BACK = back;
  openSheet(`<div class="cf-sh"><h3>${title}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}
    <div class="f-actions"><button class="btn" data-action="cf-no">تراجع</button><button class="btn ${danger ? 'danger' : 'lime'} grow" data-action="cf-yes">${yes}</button></div></div>`);
}

/* ── مراجعة الإعلان قبل النشر ── */
function openPublishReview() {
  const d = ui.draft, c = catById(d.cat), neg = d.priceType === 'negotiable';
  const row = (k, v) => `<div class="pv-row"><span>${k}</span><b>${v}</b></div>`;
  openSheet(`<h3>👀 راجع إعلانك قبل النشر</h3><p class="sub">كذا بيشوفه الناس — تأكد إن كل شي صحيح</p>
    <div class="pv-card">
      ${d.photos[0] ? `<img src="${d.photos[0]}" alt="">` : `<div class="pv-ph">${c.emoji || '📦'}</div>`}
      <div class="pv-b"><b>${esc(d.title)}</b>
        <div class="pv-price num">${fmt(+d.price)} <small>ر.س</small></div>
        <div class="pv-meta">${neg ? '🤝 على السوم' : '🔒 سعر نهائي'}</div></div>
    </div>
    <div class="pv-rows">
      ${row('القسم', `${c.emoji || ''} ${c.name}`)}
      ${(() => { const x = detectTaxo(d.cat, d.title + ' ' + (d.desc || '')); return extraSpecs({ ...d, brand: d.brand || x.brand, model: d.model || x.model, year: d.year || x.year, title: d.title, desc: d.desc || '' }).map(([k, v]) => row(k, esc(v))).join(''); })()}
      ${row('الحالة', esc(d.condition || 'مستعمل'))}
      ${row('طريقة التسعير', neg ? `على السوم${d.minOffer ? ` · أقل سوم <span class="num">${fmt(+d.minOffer)}</span> ر.س` : ''}` : 'سعر نهائي')}
      ${+d.origPrice > +d.price ? row('سعر الشراء الأصلي', `<span class="num">${fmt(+d.origPrice)}</span> ر.س`) : ''}
      ${(() => { const m = draftMarket(d); if (!m) return ''; const [a, b] = fairRange(m); return row('السعر العادل', `<span class="num">${fmt(a)} – ${fmt(b)}</span> ر.س`); })()}
      ${row('الموقع', esc(hoodLabel(d.hood)))}
      ${row('الصور', d.photos.length ? `<span class="num">${d.photos.length}</span>` : 'بدون صور')}
      ${row('رقم جوالك', d.showPhone !== false ? 'يظهر للمشتري' : 'مخفي — محادثة بس')}
    </div>
    <h4 class="pv-h">الوصف</h4>
    <p class="pv-desc">${esc(d.desc?.trim() || d.title)}</p>
    <div class="f-actions"><button class="btn" data-action="close-sheet">✏️ أبي أعدّل</button><button class="btn lime grow" data-action="pub-confirm">🚀 انشر الإعلان</button></div>`);
}

/* ── تعديل الإعلان بعد النشر (نفس صفحة الإضافة) ── */
function startEditListing(id) {
  const l = findL(id); if (!l || !l.mine) return;
  ui.draft = {
    ...newDraft(), editId: l.id, title: l.title, cat: l.cat, price: l.price, hood: l.hood, condition: l.condition,
    priceType: l.priceType, minOffer: l.minOffer || '', desc: l.desc || '', photos: (l.photos || []).slice(),
    showPhone: l.showPhone !== false, origPrice: l.origPrice || '', brand: l.brand, model: l.model, year: l.year, noPhotoOk: true,
    exactLoc: !!l.exactLoc, exactPt: l.exactLoc ? { lat: l.lat, lng: l.lng } : undefined,
  };
  clearStack(); setTab('add');
  baseEl().scrollTop = 0;
}
function saveEdit(d) {
  const l = findL(d.editId); if (!l) { ui.draft = null; return renderAdd(); }
  let minOffer = null;
  if (d.priceType === 'negotiable') {
    minOffer = d.minOffer ? +d.minOffer : null; // no hidden floor unless the seller sets one
    if (minOffer > d.price) return toast('أقل سوم لازم يكون أقل من السعر');
  }
  const oldPrice = l.price;
  Object.assign(l, {
    title: d.title.trim(), cat: d.cat, price: +d.price, priceType: d.priceType, minOffer, condition: d.condition || l.condition,
    desc: d.desc?.trim() || d.title.trim(), photos: d.photos.slice(), showPhone: d.showPhone !== false,
    origPrice: +d.origPrice > d.price ? +d.origPrice : null, editedAt: Date.now(),
  });
  // batch 1: exact location only when the seller chose it; otherwise an approximate point in the district
  if (d.exactLoc && d.exactPt) { l.lat = d.exactPt.lat; l.lng = d.exactPt.lng; l.exactLoc = true; if (d.hood && HOODS[d.hood]) l.hood = d.hood; }
  else if (l.exactLoc || (d.hood && d.hood !== l.hood && HOODS[d.hood])) { if (d.hood && HOODS[d.hood]) l.hood = d.hood; Object.assign(l, approxLL(l.hood)); l.exactLoc = false; }
  l.market = estimateMarket(l.title, l.cat, l.condition) || l.market;
  const x = detectTaxo(l.cat, l.title + ' ' + l.desc); l.brand = d.brand || x.brand || null; l.model = d.model || x.model || null; l.year = d.year || x.year || null;
  save(); ui.draft = null; haptic(14);
  setTab('home');
  setTimeout(() => { push('details', { id: l.id }); toast(+d.price < oldPrice ? '✅ حفظنا التعديل — ونبّهنا اللي حاطينه بالمفضلة إن السعر نزل' : '✅ حفظنا تعديلات إعلانك'); }, 120);
}

/* ── «تم البيع»: لمين بعت + حاسبة العمولة ── */
const COMMISSION = 0.01;
openRateBuyer = function (l) {
  const buyers = [...new Set(S.convos.filter(c => c.listingId === l.id && !c.support).map(c => c.with))];
  const p0 = l.soldPrice || l.price;
  openSheet(`<div class="sold-sh"><div class="sold-hero">🎉</div><h3>مبروك البيع!</h3><p class="sub">«${esc(l.title)}» انتقل للأرشيف واختفى من البحث.</p>
    <h4 class="sold-h">لمين بعته؟</h4>
    <div class="act-list">${buyers.map(b => `<button class="act" data-action="rate-buyer" data-name="${esc(b)}">${avaHTML(b, 'xs')}<span>${esc(b)} <small>— قيّمه</small></span>${icon('chevL', 'xs')}</button>`).join('')}
      <button class="act" data-action="sold-outside" data-id="${l.id}">${icon('user', 'sm')}<span>بعته لشخص من خارج التطبيق</span>${icon('chevL', 'xs')}</button></div>
    <div class="comm-box">
      <h4>🧮 حاسبة العمولة</h4>
      <p class="sub">عمولة سوق <b class="num">1%</b> من سعر البيع — أمانة في ذمّة البائع</p>
      <label class="comm-l">بكم بعته؟</label>
      <div class="comm-in"><input class="input num" id="commP" type="number" inputmode="numeric" value="${p0}"><span>ر.س</span></div>
      <div class="comm-res"><span>العمولة</span><b class="num" id="commV">${fmt(Math.ceil(p0 * COMMISSION))}</b><small>ر.س</small></div>
      <button class="btn block" data-action="comm-copy">📋 نسخ مبلغ العمولة</button>
    </div>
    <button class="btn lime block big" data-action="close-sheet" style="margin-top:12px">تم</button></div>`, {
    onMount(sh) {
      const inp = $('#commP', sh), out = $('#commV', sh);
      inp.addEventListener('input', () => { const p = Math.max(0, +inp.value || 0); out.textContent = fmt(Math.ceil(p * COMMISSION)); l.soldPrice = p || null; save(); });
    },
  });
};

/* ── تثبيت كل شي بعد ما تجهز الإجراءات ── */
window.addEventListener('DOMContentLoaded', () => {
  // مراجعة قبل النشر + حفظ التعديل
  const _publish = publish;
  publish = function () {
    const d = ui.draft;
    if (d?.editId) {
      if (!d.title?.trim()) return openFieldEditor('title');
      if (!d.cat) return openFieldEditor('cat');
      if (!d.price || d.price <= 0) { toast('باقي السعر، اكتبه وننشر إعلانك'); return openFieldEditor('price'); }
      return saveEdit(d);
    }
    return _publish();
  };

  // صفحة الإضافة في وضع التعديل
  const _renderAdd = renderAdd;
  renderAdd = function () {
    _renderAdd();
    baseEl().classList.toggle('editing', !!ui.draft?.editId);
    const d = ui.draft; if (!d?.editId) return;
    const root = baseEl();
    root.classList.add('editing');
    const h = $('.big-title', root); if (h) h.innerHTML = `<h1>تعديل الإعلان</h1><p>عدّل اللي تبي — السعر، الصور، الوصف أو الحي — واضغط «حفظ التعديلات»</p>`;
    $('.voice-hero', root)?.remove(); $('form.composer', root)?.remove();
    const b = $('[data-action="publish"]', root);
    if (b) { b.textContent = '💾 حفظ التعديلات'; b.insertAdjacentHTML('afterend', `<button class="btn block" data-action="edit-cancel" style="margin-top:8px">إلغاء التعديل</button>`); }
  };

  // زر «تعديل الإعلان» داخل صفحة إعلاني
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    _det.call(this, o);
    const l = findL(o.data.id), box = $('.d-sec.owner', o.el);
    if (l?.mine && l.status === 'active') {
      // زر التعديل فوق (مكان المفضلة) + زر واضح باسمه داخل «إدارة إعلانك»
      const eh = `<button class="ibtn edit-h" data-action="l-edit" data-id="${l.id}" aria-label="تعديل الإعلان" title="تعديل الإعلان">${icon('edit', 'sm')}</button>`;
      const fv = $('#dHead .ibtn.fav', o.el), sh = $('#dHead [data-action="share"]', o.el);
      if (fv) fv.outerHTML = eh; else if (sh && !$('#dHead .edit-h', o.el)) sh.insertAdjacentHTML('afterend', eh);
      if (box && !$('.edit-big', box)) $('h3', box)?.insertAdjacentHTML('afterend', `<button class="btn block edit-big" data-action="l-edit" data-id="${l.id}">${icon('edit', 'sm')} تعديل الإعلان (السعر، الصور، الوصف)</button>`);
    }
    if (isLoggedOut()) { const i = $('#cmtSec input[name=c]', o.el); if (i) i.placeholder = 'سجّل دخولك عشان تعلّق'; }
  };

  // تأكيد قبل الأزرار المهمة
  const guard = (name, ask) => {
    const fn = ACTIONS[name]; if (!fn) return;
    ACTIONS[name] = (d, el) => { const a = ask(d); if (!a) return fn(d, el); confirmSheet(a[0], a[1], a[2], () => fn(d, el)); };
  };
  guard('sold', d => { const l = findL(+d.id); return l && [`تم بيع «${esc(l.title)}»؟`, 'بيتأرشف الإعلان ويختفي من البحث. تقدر ترجعه بعدين من «إعادة نشر».', '✓ إيه، تم البيع']; });
  guard('cm-del', () => ['حذف التعليق؟', 'ما تقدر ترجعه بعد الحذف.', '🗑️ احذف']);
  guard('rc-del', () => ['حذف التعليق؟', 'ما تقدر ترجعه بعد الحذف.', '🗑️ احذف']);
  guard('req-del', () => ['حذف الطلب؟', 'بيختفي طلبك والعروض اللي وصلتك عليه، وما تقدر ترجعه.', '🗑️ احذف الطلب']);
  guard('req-done', () => ['تقفل الطلب؟', 'معناها لقيت اللي تبيه — ما بتوصلك عروض جديدة. تقدر تفتحه بعدين.', '✓ إيه، لقيته']);
  guard('radar-del', () => ['حذف التنبيه؟', 'ما بنبلغك إذا نزل إعلان يطابقه.', '🗑️ احذف']);

  Object.assign(ACTIONS, {
    'cf-yes': () => { const f = CF_FN; CF_FN = CF_BACK = null; closeSheet(true); if (f) setTimeout(f, 60); },
    'cf-no': () => { const b = CF_BACK; CF_FN = CF_BACK = null; closeSheet(true); if (b) setTimeout(b, 60); },
    'pub-confirm': () => { closeSheet(true); if (!ui.draft) return; ui.draft.reviewed = true; publish(); },
    'l-edit': d => startEditListing(+d.id),
    'edit-cancel': () => confirmSheet('تلغي التعديل؟', 'إعلانك بيبقى مثل ما كان.', 'إيه، ألغِ', () => { const id = ui.draft?.editId; clearDraft(); baseEl().classList.remove('editing'); renderAdd(); if (id) { setTab('home'); setTimeout(() => push('details', { id }), 100); } }),
    'sold-outside': d => { const l = findL(+d.id); if (l) { l.soldTo = 'outside'; save(); } toast('تمام 👍 سجّلنا إنك بعته خارج التطبيق'); haptic(6); },
    'comm-copy': () => { const v = $('#commV')?.textContent || ''; navigator.clipboard?.writeText(v.replace(/[^\d]/g, '')).then(() => toast(`📋 نسخنا المبلغ: ${v} ر.س`), () => toast(`العمولة: ${v} ر.س`)); },
  });
});

/* ── المقارنة: بحث وإضافة من داخل صفحة المقارنة + إبراز الأفضل في كل صف ── */
function cmpSuggest(q) {
  const L = cmpList(), ids = new Set(L.map(l => l.id)), cat = L[0]?.cat;
  if (q.trim()) { const f = filtersFromQuery(q); return applyFilters({ ...f, sort: 'auto' }).filter(l => !ids.has(l.id) && !l.mine).slice(0, 6); }
  return active().filter(l => !ids.has(l.id) && !l.mine && (!cat || l.cat === cat)).sort((a, b) => dist(a) - dist(b)).slice(0, 6);
}
function cmpResHTML(q) {
  const R = cmpSuggest(q);
  if (!R.length) return `<p class="hint">${q.trim() ? 'ما لقينا إعلان يطابق بحثك' : 'ابحث عن أي إعلان تبي تقارنه'}</p>`;
  return (q.trim() ? '' : `<p class="cmp-sug">${cmpList().length ? 'مشابهة وقريبة منك' : 'اقتراحات'}</p>`) + R.map(l => `<button class="cmp-r" data-action="cmp-pick" data-id="${l.id}">
      ${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="" loading="lazy">` : `<span class="cmp-r-e">${l.emoji || '📦'}</span>`}
      <span class="cmp-r-b"><b>${esc(l.title)}</b><span><b class="num">${fmt(l.price)}</b> ر.س · <span class="num">${kmTxt(l)}</span> كم</span></span>
      <span class="cmp-r-add">＋</span></button>`).join('');
}
compareHTML = function () {
  const L = cmpList();
  const best = (vals, pick) => { const v = pick(...vals); return vals.map(x => L.length > 1 && x === v); };
  const wPrice = best(L.map(l => l.price), Math.min), wDist = best(L.map(l => +dist(l).toFixed(1)), Math.min), wRate = best(L.map(l => +l.seller.rating || 0), Math.max);
  const rows = [
    ['السعر', l => `<b class="num">${fmt(l.price)}</b> ر.س`, wPrice],
    ['تقييم السعر', l => { const b = priceBadge(l); return `<span class="pill ${b.cls}">${b.ico} ${b.text}</span>`; }],
    ['السعر العادل', l => { if (!l.market) return '—'; const [a, b] = fairRange(l.market); return `<span class="num">${fmt(a)} – ${fmt(b)}</span>`; }],
    ['الحالة', l => esc(l.condition || '—')],
    ['الشركة', l => l.brand ? esc(brandName(l.cat, l.brand)) : '—'],
    ['الموديل', l => l.model ? esc(modelName(l.cat, l.brand, l.model)) : '—'],
    ['السنة', l => l.year ? `<span class="num">${l.year}</span>` : '—'],
    ['المسافة', l => `<span class="num">${kmTxt(l)}</span> كم · ${esc(l.hood)}`, wDist],
    ['البائع', l => `${esc(l.seller.name)}<br><small>⭐ ${+l.seller.rating || '—'}</small>`, wRate],
    ['السوم', l => l.priceType === 'negotiable' ? 'يقبل السوم' : 'سعر نهائي'],
    ['موجود للحين', l => isConfirmed(l) ? '✓' : '—'],
    ['نُشر', l => timeAgo(l.createdAt || l.postedAt)],
  ];
  const table = L.length ? `<div class="cmp-wrap"><table class="cmp-t" style="--n:${L.length}">
      <tr><th></th>${L.map((l, i) => `<td><button class="cmp-ph" data-action="open" data-id="${l.id}">${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="">` : `<span>${l.emoji || '📦'}</span>`}</button><b class="cmp-ti">${esc(l.title)}</b>${wPrice[i] ? '<span class="cmp-best">الأرخص</span>' : ''}<button class="link sm" data-action="cmp-rm" data-id="${l.id}">إزالة</button></td>`).join('')}</tr>
      ${rows.map(([k, fn, w]) => `<tr><th>${k}</th>${L.map((l, i) => `<td class="${w?.[i] ? 'win' : ''}">${fn(l)}</td>`).join('')}</tr>`).join('')}
    </table></div>${L.length > 1 ? '<p class="cmp-note">🟢 الأخضر = الأفضل في الصف</p>' : ''}` : '';
  const add = L.length < 3 ? `<div class="cmp-add"><h4>＋ أضف إعلان للمقارنة <small class="num">(${L.length}/3)</small></h4>
      <div class="f-search">${icon('search', 'xs')}<input class="input" id="cmpQ" placeholder="ابحث: آيفون 14، كامري 2020، كنب…" autocomplete="off"></div>
      <div class="cmp-res" id="cmpRes">${cmpResHTML('')}</div></div>`
    : '<p class="hint cmp-full">وصلت الحد: 3 إعلانات — شيل واحد عشان تضيف غيره</p>';
  return `<h3>${icon('compare', 'sm')} مقارنة الإعلانات</h3>${L.length < 2 ? add + table : table + add}
    ${L.length ? `<button class="btn block" data-action="cmp-clear-all" style="margin-top:12px">مسح المقارنة</button>` : ''}`;
};
function openCompare() {
  openSheet(compareHTML(), {
    onMount(sh) {
      const q = $('#cmpQ', sh), res = $('#cmpRes', sh); if (!q) return;
      let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { res.innerHTML = cmpResHTML(q.value); }, 150); });
    },
  });
}
const cmpSync = () => { save(); cmpUpdate(); $$('[data-action="cmp-add"]').forEach(b => b.classList.toggle('on', (S.compare || []).includes(+b.dataset.id))); };
window.addEventListener('DOMContentLoaded', () => {
  Object.assign(ACTIONS, {
    'cmp-open': (d, el, e) => { if (e?.target?.closest('.cmp-x')) return; openCompare(); },
    'cmp-pick': d => { S.compare = S.compare || []; if (S.compare.length >= 3) return toast('تقدر تقارن 3 إعلانات بالكثير'); S.compare.push(+d.id); cmpSync(); haptic(8); openCompare(); },
    'cmp-rm': d => { S.compare = (S.compare || []).filter(x => x !== +d.id); cmpSync(); haptic(6); openCompare(); },
    'cmp-clear-all': () => confirmSheet('تمسح المقارنة؟', 'بنشيل كل الإعلانات من المقارنة.', 'امسح', () => { S.compare = []; cmpSync(); }),
  });
  // أول إضافة للمقارنة تفتح صفحة المقارنة عشان تختار الثاني منها مباشرة
  const add = ACTIONS['cmp-add'];
  ACTIONS['cmp-add'] = (d, el) => { const had = (S.compare || []).includes(+d.id); add(d, el); if (!had && (S.compare || []).length === 1) setTimeout(openCompare, 350); };
});

/* ── الصفحة الشخصية: تنقّل ناعم بين التبويبات بدون اهتزاز ── */
window.addEventListener('DOMContentLoaded', () => {
  const orig = ACTIONS.ptab;
  ACTIONS.ptab = d => {
    const root = baseEl(), old = $('#pBody', root);
    if (!old || ui.profileTab === d.v) return orig(d);
    const h = old.offsetHeight, y = root.scrollTop;
    ui.profileTab = d.v; haptic(5);
    renderProfile(); layoutSegs(root);
    const nb = $('#pBody', root);
    nb.classList.remove('screen-enter');
    nb.style.minHeight = h + 'px';      // ما تنكمش الصفحة فجأة
    root.scrollTop = y;
    nb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    // بعدها تتقلص الخانة بنعومة لحجم محتواها الحقيقي — بدون فراغ
    requestAnimationFrame(() => { nb.style.transition = 'min-height .3s ease'; const real = [...nb.children].reduce((s, c) => s + c.offsetHeight, 0); nb.style.minHeight = real + 'px'; setTimeout(() => { nb.style.minHeight = ''; nb.style.transition = ''; }, 340); });
  };
});

/* تعليق إنجليزي تجريبي — عشان يبان زر «ترجمة» (يظهر بس للتعليقات بلغة ثانية) */
window.addEventListener('DOMContentLoaded', () => {
  if (S.v12) return;
  const l = findL(4);
  if (l && !l.comments.some(c => c.id === 'c4_en')) l.comments.push({ id: 'c4_en', by: 'James', text: 'Is the battery original? Can I see it this evening?', t: Date.now() - 5 * 3600e3, likes: 1 });
  S.v12 = true; save();
});

/* ── بعد تسجيل الخروج: التصفح مسموح، أي تفاعل يطلب تسجيل دخول ── */
const GATED_ACTS = {
  'cmt-like': 'عشان تتفاعل مع التعليقات', 'cmt-reply': 'عشان ترد على التعليقات', 'cm-reply': 'عشان ترد على التعليقات', 'rc-reply': 'عشان ترد على التعليقات',
  'cm-edit': 'عشان تعدّل تعليقك', 'cm-del': 'عشان تحذف التعليق', 'cm-pin': 'عشان تثبّت التعليق', 'cm-phone': '', 'cm-report': 'عشان ترسل بلاغ',
  call: 'عشان تشوف رقم البائع', 'req-new': 'عشان تنشر طلبك', 'l-edit': 'عشان تعدّل إعلانك', sold: '', bump: '', confirm: '', relist: '',
  'rate-buyer': 'عشان تقيّم', 'sold-outside': '', 'paste-ad': 'عشان تنشر إعلانك', 'req-done': '', 'req-del': '', 'req-reopen': '', 'radar-del': '',
};
const GATED_FORMS = { comment: 'عشان تعلّق', rc: 'عشان تعلّق', offer: 'عشان تقدّم سومك', chat: 'عشان تراسل', 'req-new': 'عشان تنشر طلبك', 'req-offer': 'عشان ترد على الطلب', rate: 'عشان تقيّم', report: 'عشان ترسل بلاغ', 'cm-edit': '', 'rv-reply': '', 'paste-ad': 'عشان تنشر إعلانك' };
window.addEventListener('DOMContentLoaded', () => {
  for (const [k, why] of Object.entries(GATED_ACTS)) {
    const fn = ACTIONS[k]; if (!fn) continue;
    ACTIONS[k] = (...a) => (requireLogin(why) ? undefined : fn(...a));
  }
  document.addEventListener('submit', e => {
    const f = e.target, k = f?.dataset?.form;
    if (!(k in GATED_FORMS) || !isLoggedOut()) return;
    e.preventDefault(); e.stopImmediatePropagation(); requireLogin(GATED_FORMS[k]);
  }, true);
  // الضغط على خانة التعليق وأنت طالع من حسابك يطلب تسجيل دخول على طول
  document.addEventListener('focusin', e => {
    const f = e.target.closest?.('form[data-form="comment"], form[data-form="rc"]');
    if (f && isLoggedOut()) { e.target.blur(); requireLogin('عشان تعلّق'); }
  });
});

/* حالة السلعة صارت: جديد / مستعمل بس — نحوّل البيانات القديمة */
window.addEventListener('DOMContentLoaded', () => {
  let ch = false;
  (S.listings || []).forEach(l => { if (/^مستعمل - /.test(l.condition || '')) { l.condition = 'مستعمل'; ch = true; } });
  if (ch) save();
});

/* ── مسودة الإعلان: زر إلغاء + «عندك إعلان ما كمّلته» ── */
const draftHasContent = d => !!d && !!(d.title?.trim() || +d.price || d.photos?.length || d.desc?.trim() || d.raw?.trim());
function keepDraft() {
  const d = ui.draft;
  if (draftHasContent(d)) {
    S.savedDraft = { ...d };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch { S.savedDraft = { ...d, photos: [] }; save(); } // لو الصور كبيرة نحفظ البيانات بدونها
  } else if (S.savedDraft) { S.savedDraft = null; save(); }
}
function clearDraft() { ui.draft = null; S.savedDraft = null; save(); }
function openResumeDraft() {
  const d = ui.draft; if (!draftHasContent(d)) return;
  const c = d.cat ? catById(d.cat) : null;
  openSheet(`<div class="resume-sh"><div class="sold-hero">📝</div><h3>${d.editId ? 'عندك تعديل ما حفظته' : 'عندك إعلان ما كمّلته'}</h3>
    <div class="pv-card">${d.photos?.[0] ? `<img src="${d.photos[0]}" alt="">` : `<div class="pv-ph">${c?.emoji || '📦'}</div>`}
      <div class="pv-b"><b>${esc(d.title || d.raw || 'إعلان بدون عنوان')}</b>${+d.price ? `<div class="pv-price num">${fmt(+d.price)} <small>ر.س</small></div>` : ''}${c ? `<div class="pv-meta">${c.name}</div>` : ''}</div></div>
    <div class="btn-col"><button class="btn lime block big" data-action="draft-resume">✏️ ${d.editId ? 'كمّل التعديل' : 'كمّل إعلاني'}</button>
      <button class="btn block" data-action="draft-new">${d.editId ? 'ألغِ التعديل' : '🆕 ابدأ إعلان جديد'}</button></div></div>`);
}
window.addEventListener('DOMContentLoaded', () => {
  // بعد إعادة فتح التطبيق: نرجّع المسودة المحفوظة
  if (!ui.draft && draftHasContent(S.savedDraft)) { ui.draft = { ...S.savedDraft }; ui.draftAway = true; }

  const _setTab = setTab;
  setTab = function (tab, ...rest) {
    const from = ui.tab;
    if (from === 'add' && tab !== 'add') { keepDraft(); ui.draftAway = draftHasContent(ui.draft); }
    const r = _setTab(tab, ...rest);
    if (tab === 'add' && from !== 'add' && ui.draftAway && draftHasContent(ui.draft)) { ui.draftAway = false; setTimeout(openResumeDraft, 250); }
    return r;
  };

  // بعد النشر أو حفظ التعديل نمسح المسودة المحفوظة
  const _pub = publish;
  publish = function () { const r = _pub(); if (!ui.draft && S.savedDraft) { S.savedDraft = null; save(); } return r; };

  // زر «إلغاء» في صفحة الإضافة
  const _ra = renderAdd;
  renderAdd = function () {
    _ra();
    const d = ui.draft, b = $('[data-action="publish"]', baseEl());
    if (b && !d?.editId && draftHasContent(d) && !$('[data-action="draft-cancel"]', baseEl())) b.insertAdjacentHTML('afterend', `<button class="btn block" data-action="draft-cancel" style="margin-top:8px">إلغاء ومسح البيانات</button>`);
  };

  Object.assign(ACTIONS, {
    'draft-resume': () => { closeSheet(true); haptic(5); },
    'draft-new': () => { const ed = ui.draft?.editId; closeSheet(true); clearDraft(); renderAdd(); baseEl().scrollTop = 0; toast(ed ? 'ألغينا التعديل — إعلانك مثل ما كان' : '🆕 بدينا إعلان جديد'); },
    'draft-cancel': () => confirmSheet('تلغي الإعلان؟', 'بنمسح كل البيانات والصور اللي عبّيتها.', '🗑️ إيه، امسح', () => { clearDraft(); renderAdd(); baseEl().scrollTop = 0; toast('مسحنا بيانات الإعلان'); }),
  });
});

/* ── المقارنة v2: تصفّح مصغّر بالأقسام + بطاقات إعلانات + بحث ── */
cmpSuggest = function (q) {
  const L = cmpList(), ids = new Set(L.map(l => l.id));
  if (q.trim()) { const f = filtersFromQuery(q); return applyFilters({ ...f, sort: 'auto' }).filter(l => !ids.has(l.id) && !l.mine).slice(0, 12); }
  const cat = ui.cmpCat === undefined ? (L[0]?.cat || 'all') : ui.cmpCat;
  return active().filter(l => !ids.has(l.id) && !l.mine && (cat === 'all' || l.cat === cat)).sort((a, b) => dist(a) - dist(b)).slice(0, 12);
};
cmpResHTML = function (q) {
  const R = cmpSuggest(q);
  if (!R.length) return `<p class="hint">${q.trim() ? 'ما لقينا إعلان يطابق بحثك' : 'ما فيه إعلانات ثانية في هالقسم'}</p>`;
  return `<div class="cmp-grid">${R.map(l => `<div class="cmp-card">
      <button class="cmp-c-ph" data-action="cmp-peek" data-id="${l.id}" aria-label="شوف الإعلان">${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="" loading="lazy">` : `<span>${l.emoji || '📦'}</span>`}</button>
      <b class="cmp-c-t">${esc(l.title)}</b>
      <span class="cmp-c-p"><b class="num">${fmt(l.price)}</b> ر.س · <span class="num">${kmTxt(l)}</span> كم</span>
      <button class="cmp-c-add" data-action="cmp-pick" data-id="${l.id}">＋ قارن</button></div>`).join('')}</div>`;
};
function cmpCatsHTML() {
  const L = cmpList(), cur = ui.cmpCat === undefined ? (L[0]?.cat || 'all') : ui.cmpCat;
  return `<div class="chips cmp-cats">${[{ id: 'all', name: 'الكل', emoji: '✨' }, ...CATS].map(c => `<button type="button" class="chip sm ${cur === c.id ? 'on' : ''}" data-action="cmp-cat" data-c="${c.id}">${c.emoji || ''} ${c.name}</button>`).join('')}</div>`;
}
const _cmpHTML = compareHTML;
compareHTML = function () {
  return _cmpHTML().replace('<div class="cmp-res" id="cmpRes">', `${cmpCatsHTML()}<div class="cmp-res" id="cmpRes">`);
};
openCompare = function () {
  openSheet(compareHTML(), {
    onMount(sh) {
      const q = $('#cmpQ', sh), res = $('#cmpRes', sh), cats = $('.cmp-cats', sh); if (!q) return;
      let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { res.innerHTML = cmpResHTML(q.value); if (cats) cats.style.display = q.value.trim() ? 'none' : ''; }, 150); });
      const on = cats && $('.chip.on', cats); if (on) cats.scrollLeft = on.offsetLeft - cats.clientWidth / 2 + on.offsetWidth / 2;
    },
  });
};
window.addEventListener('DOMContentLoaded', () => {
  Object.assign(ACTIONS, {
    'cmp-cat': (d, el) => {
      ui.cmpCat = d.c; haptic(4);
      $$('.cmp-cats .chip').forEach(c => c.classList.toggle('on', c === el));
      const res = $('#cmpRes'); if (res) res.innerHTML = cmpResHTML('');
    },
    // نظرة سريعة على الإعلان بدون ما تطلع من المقارنة
    'cmp-peek': d => {
      const l = findL(+d.id); if (!l) return;
      const [a, b] = l.market ? fairRange(l.market) : [0, 0];
      openSheet(`<div class="peek">${l.photos?.[0] ? `<img class="peek-ph" src="${l.photos[0]}" alt="">` : ''}
        <h3>${esc(l.title)}</h3><div class="pv-price num">${fmt(l.price)} <small>ر.س</small></div>
        <div class="pv-rows" style="margin-top:10px">
          <div class="pv-row"><span>الحالة</span><b>${esc(l.condition)}</b></div>
          ${extraSpecs(l).map(([k, v]) => `<div class="pv-row"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}
          ${l.market ? `<div class="pv-row"><span>السعر العادل</span><b><span class="num">${fmt(a)} – ${fmt(b)}</span> ر.س</b></div>` : ''}
          <div class="pv-row"><span>الموقع</span><b><span>${esc(hoodLabel(l.hood))}</span> · <span class="num">${kmTxt(l)}</span> كم</b></div>
        </div>
        <p class="pv-desc">${esc(l.desc || '')}</p>
        <div class="f-actions"><button class="btn" data-action="cmp-back">↩ رجوع للمقارنة</button><button class="btn lime grow" data-action="cmp-pick" data-id="${l.id}">＋ أضفه للمقارنة</button></div></div>`);
    },
    'cmp-back': () => openCompare(),
  });
  // لما تفتح إعلان من جدول المقارنة وترجع، تقدر تكمل
  const det = OVR.details.render;
  OVR.details.render = function (o) {
    det.call(this, o);
    const n = cmpList().length;
    if (n && !$('.cmp-inline', o.el)) $('.d-body.d-head-body', o.el)?.insertAdjacentHTML('beforeend', `<button class="cmp-inline" data-action="cmp-open">${icon('compare', 'xs')} عندك ${n === 1 ? 'إعلان' : n === 2 ? 'إعلانين' : n + ' إعلانات'} في المقارنة — افتح المقارنة</button>`);
  };
});

/* =========================================================
   v4.1 — صفحة الطلب بنفس شكل الإعلان، تعليقات الطلبات بنفس المزايا،
   صفحة النشر بإطارات، وأرشفة الإعلان/الطلب كمسودة
   ========================================================= */

/* ── تعليقات الطلبات: نفس أزرار تعليقات الإعلانات (لايك، رد، ترجمة، ⋯) ── */
reqCommentsHTML = function (r, keep = '') {
  const cs0 = [...(r.comments || [])].sort((a, b) => a.t - b.t), cs = [...cs0.filter(c => c.pinned), ...cs0.filter(c => !c.pinned)];
  const body = c => esc(canSeePhone(r.mine, c) ? c.text : maskPhones(c.text)).split(PHONE_MASK).join('<span class="ph-mask">' + PHONE_MASK + '</span>');
  const trv = c => TR_STATE[c.id];
  return `<div class="d-sec" id="rqC"><h3>الأسئلة والتعليقات <span class="c num">${cs.length}</span></h3>
    ${cs.length ? cs.map(c => `<div class="rc" id="rc-${c.id}">
      ${avaHTML(c.by, 'sm')}<div class="rc-b"><div class="rc-top"><b>${esc(c.by)}</b>${c.by === r.name ? '<span class="off-tag">صاحب الطلب</span>' : ''}${c.pinned ? '<span class="s-tag pin">📌 مثبّت</span>' : ''}${c.phonePrivate && canSeePhone(r.mine, c) ? '<span class="s-tag priv">🔒 الرقم لك بس</span>' : ''}${c.edited ? '<span class="ed">(معدّل)</span>' : ''}<span>${timeAgo(c.t)}</span></div>
      <p dir="auto">${body(c)}</p>
      ${trv(c) ? `<div class="tr-box ${trv(c) === '…' ? 'loading' : ''}" data-raw dir="auto">${trv(c) === '…' ? '<span class="typing"><i></i><i></i><i></i></span>' : `<span class="tr-lbl">${icon('globe', 'xs')} ${T('مترجم')}</span>${esc(trv(c))}`}</div>` : ''}
      <div class="rc-acts">
        <button class="${c.liked ? 'on' : ''}" data-action="rc-like" data-id="${r.id}" data-c="${c.id}" aria-label="إعجاب">${icon('heart', 'xs')} <span class="num">${c.likes || ''}</span></button>
        <button data-action="rc-reply" data-name="${esc(c.by)}">${icon('reply', 'xs flip')} رد</button>
        ${c.text ? `<button data-action="rc-tr" data-id="${r.id}" data-c="${c.id}">${icon('globe', 'xs')} ${trv(c) && trv(c) !== '…' ? 'عرض الأصل' : 'ترجمة'}</button>` : ''}
        <button class="cmt-more" data-action="cm-menu" data-k="r" data-p="${r.id}" data-c="${c.id}" aria-label="خيارات التعليق">⋯</button></div></div></div>`).join('')
      : '<p class="hint">ما فيه تعليقات — اسأل صاحب الطلب أو علّق 👋</p>'}
    <form class="cmt-form rc-form" data-form="rc" data-id="${r.id}"><input name="c" maxlength="1000" placeholder="${isLoggedOut() ? 'سجّل دخولك عشان تعلّق' : 'اسأل عن الطلب أو علّق…'}" autocomplete="off" value="${esc(keep)}"><button class="send" aria-label="نشر">${icon('send', 'sm flip')}</button></form>
    <p class="f-note" style="margin:6px 0 0">${icon('shield', 'xs')} التعليقات يشوفها الكل — ولو كتبت رقمك تقدر تخليه لصاحب الطلب بس</p></div>`;
};

/* ── أرشيف المسودات (إعلانات وطلبات) ── */
const draftsOf = kind => (S.drafts || []).filter(x => x.kind === kind);
function storeDraft(kind, data, title) {
  S.drafts = S.drafts || [];
  const item = { id: 'dr' + uid(), kind, data: JSON.parse(JSON.stringify(data)), title: title || 'بدون عنوان', t: Date.now() };
  S.drafts.unshift(item);
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch { item.data.photos = []; item.data.photo = null; save(); toast('حفظناها بدون الصور — المساحة ما تكفي'); }
}
function draftsStripHTML(kind) {
  const n = draftsOf(kind).length; if (!n) return '';
  return `<button class="drafts-strip" data-action="drafts-open" data-k="${kind}">📥 <span>${n === 1 ? 'عندك مسودة محفوظة' : n === 2 ? 'عندك مسودتين محفوظة' : `عندك <b class="num">${n}</b> مسودات محفوظة`} — كمّلها</span>${icon('chevL', 'xs')}</button>`;
}
function openDrafts(kind) {
  const L = draftsOf(kind);
  if (!L.length) return closeSheet(true);
  openSheet(`<div class="sh-head"><h3>📥 ${kind === 'request' ? 'طلبات محفوظة' : 'إعلانات محفوظة'}</h3>${L.length > 1 ? `<button type="button" class="link dr-clear" data-action="drafts-clear" data-k="${kind}">حذف الكل</button>` : ''}</div><p class="sub">كمّل اللي تبي وانشره متى ما جهزت</p>
    <div class="dr-list">${L.map(x => `<div class="dr-item">
      ${x.data.photos?.[0] || x.data.photo ? `<img src="${x.data.photos?.[0] || x.data.photo}" alt="">` : `<span class="dr-e">${kind === 'request' ? '🔎' : (x.data.cat ? catById(x.data.cat).emoji : '📦')}</span>`}
      <span class="dr-b"><b>${esc(x.title)}</b><span>${+(x.data.price || x.data.maxPrice) ? `<span class="num">${fmt(+(x.data.price || x.data.maxPrice))}</span> ر.س · ` : ''}${timeAgo(x.t)}</span></span>
      <span class="dr-acts"><button class="btn lime" data-action="draft-load" data-id="${x.id}">كمّل المسودة</button>
      <button class="btn outline" data-action="draft-del" data-id="${x.id}">${icon('trash', 'xs')} حذف</button></span></div>`).join('')}</div>`);
}

/* ── صفحة النشر: نقسّمها إطارات واضحة ── */
function boxAddPanel(root) {
  const p = $('#draftPanel', root); if (!p || p.dataset.boxed) return;
  p.dataset.boxed = 1;
  // Order (review): photos first (fastest, and the helper reads them) → title → section/details → price (fair-price needs the section) → description (longest, last) → location → contact
  const groups = [['photos', 'الصور'], ['title', 'العنوان'], ['cat', 'القسم والتفاصيل'], ['price', 'السعر'], ['desc', 'الوصف'], ['loc', 'الموقع والحالة'], ['contact', 'التواصل']];
  const box = {}; groups.forEach(([k, t]) => { box[k] = document.createElement('div'); box[k].className = 'add-box'; box[k].innerHTML = `<h4>${t}</h4>`; });
  const pick = el => {
    if (el.classList.contains('photos')) return 'photos';
    const id = el.id || '';
    if (id === 'fr-title') return 'title';
    if (id === 'fr-desc') return 'desc';
    if (/^fr-(cat|brand|model|year|km|specs?)/.test(id)) return 'cat';
    if (/^fr-(price|orig|ptype)$/.test(id) || id === 'fairBox') return 'price';
    if (/^fr-(hood|cond)$/.test(id) || el.classList.contains('f-note')) return 'loc';
    return /^fr-/.test(id) ? 'cat' : 'contact';
  };
  [...p.children].forEach(el => { if (el.classList.contains('panel-h')) return; box[pick(el)].appendChild(el); });
  groups.forEach(([k]) => { if (box[k].children.length > 1) p.appendChild(box[k]); });
}

window.addEventListener('DOMContentLoaded', () => {
  // صفحة الطلب: إطارات مثل صفحة الإعلان + الصورة في إطار «الصور»
  const _wr = OVR_WANTED.render;
  OVR_WANTED.render = function (o) {
    _wr.call(this, o);
    const body = $('.rq-body', o.el); if (!body) return;
    $$(':scope > .d-sec', body).forEach(s => { if (s.id !== 'rqC' && !s.querySelector('.tips-box')) s.classList.add('boxed'); });
    const ph = $(':scope > .rq-photo', body);
    if (ph) { const sec = document.createElement('div'); sec.className = 'd-sec boxed'; sec.innerHTML = '<h3>الصور</h3>'; ph.replaceWith(sec); sec.appendChild(ph); ph.dataset.action = 'rq-zoom'; }
  };

  // صفحة نشر الإعلان: إطارات + زر «احفظ كمسودة» + شريط المسودات
  const _ra = renderAdd;
  renderAdd = function () {
    _ra();
    const root = baseEl(), d = ui.draft;
    boxAddPanel(root);
    const b = $('[data-action="publish"]', root);
    if (b && !d?.editId && draftHasContent(d)) b.insertAdjacentHTML('afterend', `<button class="btn block outline" data-action="draft-store" style="margin-top:8px">📥 احفظ كمسودة وكمّل بعدين</button>`);
    const strip = draftsStripHTML('listing');
    if (strip && !d?.editId) $('.big-title', root)?.insertAdjacentHTML('afterend', `<div style="padding:0 18px">${strip}</div>`);
  };

  // صفحة نشر الطلب: نفس الإطارات + أرشفة
  const _rn = OVR_REQNEW.render;
  OVR_REQNEW.render = function (o) {
    _rn.call(this, o);
    const f = $('form.rq-form', o.el); if (!f) return;
    if (!o.data.edit) {
      const pub = $('button.btn.lime.block.big', f);
      pub?.insertAdjacentHTML('afterend', `<button type="button" class="btn block outline" data-action="req-store" style="margin-top:8px">📥 احفظ كمسودة وكمّل بعدين</button>`);
      // «save as draft» only appears once there is something to save (same as the sell page)
      const sb = $('[data-action="req-store"]', f);
      const has = () => !!(f.item?.value.trim() || f.note?.value.trim());
      if (sb) { sb.hidden = !has(); f.addEventListener('input', () => { sb.hidden = !has(); }); }
      const strip = draftsStripHTML('request'); if (strip) f.insertAdjacentHTML('afterbegin', strip);
    }
  };

  const readReq = () => {
    const o = curOv('reqnew'); if (!o) return null;
    const d = o.data.d, f = $('form.rq-form', o.el);
    if (f) { d.item = f.item?.value ?? d.item; d.note = f.note?.value ?? d.note; if (f.max && !d.open) d.maxPrice = +f.max.value || ''; if (f.hood) d.hood = f.hood.value; }
    return d;
  };

  Object.assign(ACTIONS, {
    'draft-store': () => {
      const d = ui.draft; if (!draftHasContent(d)) return toast('ما فيه شي تحفظه');
      storeDraft('listing', d, d.title || d.raw || 'إعلان بدون عنوان');
      ui.draft = null; S.savedDraft = null; save(); renderAdd(); baseEl().scrollTop = 0; haptic(8);
      toast('📥 حفظنا إعلانك كمسودة. تلقاه في «أضف إعلان»');
    },
    'req-store': () => {
      const d = readReq(); if (!d || !(d.item?.trim() || d.note?.trim())) return toast('اكتب وش تدوّر عليه أول');
      storeDraft('request', d, d.item || 'طلب بدون عنوان'); haptic(8); pop();
      toast('📥 حفظنا طلبك كمسودة. تلقاه في «أضف إعلان»');
    },
    'drafts-open': d => openDrafts(d.k),
    'draft-load': d => {
      const x = (S.drafts || []).find(y => y.id === d.id); if (!x) return;
      const go = () => {
        S.drafts = S.drafts.filter(y => y !== x); save(); closeSheet(true);
        if (x.kind === 'listing') { ui.draft = { ...newDraft(), ...x.data }; if (ui.tab !== 'add') setTab('add'); else renderAdd(); baseEl().scrollTop = 0; }
        else { const o = curOv('reqnew'); if (o) { o.data.d = { ...x.data }; OVR_REQNEW.render(o); } else push('reqnew', { d: { ...x.data } }); }
        toast('✏️ رجعنا لمسودتك — كمّل من وين ما وقفت');
      };
      // لو عنده إعلان مفتوح فيه بيانات، نحفظه بالأرشيف بدل ما يضيع
      if (x.kind === 'listing' && draftHasContent(ui.draft) && !ui.draft.editId) { storeDraft('listing', ui.draft, ui.draft.title || 'إعلان بدون عنوان'); toast('حفظنا اللي كنت تكتبه بالمسودات'); }
      go();
    },
    'draft-del': d => {
      const k = (S.drafts || []).find(y => y.id === d.id)?.kind, fromList = !!$('#sheet-root .dr-list');
      confirmSheet('تحذف المسودة؟', 'ما تقدر ترجعها بعد الحذف.', '🗑️ احذف', () => {
        const x = (S.drafts || []).find(y => y.id === d.id); S.drafts = (S.drafts || []).filter(y => y.id !== d.id); save();
        if (x) { if (ui.tab === 'add' && !stack.length) renderAdd(); const o = curOv('reqnew'); if (o) OVR_REQNEW.render(o); if (draftsOf(x.kind).length) openDrafts(x.kind); }
        toast('حذفنا المسودة');
      }, true, fromList && k ? () => openDrafts(k) : null);
    },
    'rc-tr': async d => {
      const r = reqById(d.id), c = r?.comments?.find(x => x.id === d.c); if (!c?.text) return;
      if (TR_STATE[c.id] && TR_STATE[c.id] !== '…') { delete TR_STATE[c.id]; return rqRerender(r.id); }
      if (TR_STATE[c.id] === '…') return;
      TR_STATE[c.id] = '…'; rqRerender(r.id); haptic(5);
      const out = await translateText(c.text);
      if (out) TR_STATE[c.id] = out; else { delete TR_STATE[c.id]; toast('تعذّرت الترجمة — تأكد من اتصالك بالإنترنت'); }
      rqRerender(r.id);
    },
    'rq-zoom': (d, el) => { const src = el?.getAttribute('src'); if (src) openSheet(`<img src="${src}" alt="" style="width:100%;border-radius:16px;display:block">`); },
  });

  // قائمة ⋯ وأنت طالع من حسابك: نسخ متاح، والرد والبلاغ يطلبون دخول، وما نعرض تعديل/حذف
  const menu = ACTIONS['cm-menu'];
  ACTIONS['cm-menu'] = (d, el) => {
    if (!isLoggedOut()) return menu(d, el);
    const opt = (act, ico, t, sub = '') => `<button class="opt" data-action="${act}" data-k="${d.k}" data-p="${d.p}" data-c="${d.c}"><span class="e">${ico}</span><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
    openSheet(`<h3>خيارات التعليق</h3>${opt('cm-copy', '📋', 'نسخ نص التعليق')}${opt('cm-reply', '↩️', 'رد على التعليق', 'يحتاج تسجيل دخول')}${opt('cm-report', '🚩', 'بلاغ عن التعليق', 'يحتاج تسجيل دخول')}`);
  };
});

/* =========================================================
   v4.2 — إصلاحات فحص الجودة والأمان
   ========================================================= */
const LIMITS = { title: 100, desc: 6000, comment: 1000, chat: 3000, note: 2000, quick: 1000, maxPrice: 100000000 };

/* ── 1.1 + 1.2: الترجمة ما ترسل ولا تعرض أي رقم جوال ── */
(() => {
  const _tr = translateText, MARK = '⟦#⟧';
  const hide = t => String(t).replace(/[+\d٠-٩][\d٠-٩\s-]{7,}[\d٠-٩]/g, m => m.replace(/[^\d٠-٩]/g, '').length >= 9 ? MARK : m);
  translateText = async function (text) {
    const out = await _tr(hide(text));                 // النص يطلع لخدمة الترجمة بدون أرقام
    return out == null ? out : hide(out).split(MARK).join('🔒').replace(/⟦\s*#\s*⟧/g, '🔒');
  };
})();

/* ── 1.3: روابط الاتصال وواتساب ما تحمل الرقم وأنت مسجل خروج ── */
function lockContactLinks(root) {
  if (!isLoggedOut() || !root) return;
  $$('a[href^="tel:"], a[href*="wa.me/"]', root).forEach(a => {
    const b = document.createElement('button');
    b.className = a.className; b.innerHTML = a.innerHTML; b.type = 'button';
    b.setAttribute('aria-label', a.getAttribute('aria-label') || 'تواصل'); b.dataset.action = 'contact-login';
    a.replaceWith(b);
  });
}

/* ── 1.4 + 3.1: السوم — اقتراحات منطقية، وحد للمحاولات عشان ما ينكشف «أقل سوم» ── */
const OFFER_TRIES = 3, OFFER_WINDOW = 864e5;
function offerTries(id) {
  S.offerTries = S.offerTries || {};
  const x = S.offerTries[id];
  if (!x || Date.now() - x.t > OFFER_WINDOW) return { n: 0, t: Date.now() };
  return x;
}
openOfferSheet = function (id) {
  const l = findL(id); if (!l) return;
  const tr = offerTries(id);
  if (tr.n >= OFFER_TRIES) return openSheet(`<div class="cf-sh"><div class="cf-ico">⏳</div><h3>وصلت حد السوم لهالإعلان اليوم</h3>
    <p class="sub">جرّبت ${OFFER_TRIES} مرات. تقدر تراسل البائع وتتفاهم معه مباشرة، أو ترجع تسوم بكرة.</p>
    <div class="f-actions"><button class="btn" data-action="sheet-close">تمام</button><button class="btn lime grow" data-action="chat-start" data-id="${l.id}">${icon('chat', 'sm')} راسل البائع</button></div></div>`);
  const r50 = v => Math.ceil(v / 50) * 50, p = l.price;
  // الاقتراحات تبدأ من حد معقول (90% أو حد البائع أيهما أعلى) — كذا ما ترفض الاقتراحات الجاهزة
  // an offer must be BELOW the asking price: round down with a step that fits the price, never equal to it
  const step = p <= 300 ? 5 : p <= 2000 ? 10 : p <= 20000 ? 50 : p <= 200000 ? 500 : 1000, rd = v => Math.floor(v / step) * step;
  const floor = l.minOffer && l.minOffer < p ? l.minOffer : 0;
  const opts = [...new Set([0.9, 0.94, 0.97].map(k => Math.max(rd(p * k), floor ? Math.ceil(floor / step) * step : 0)))].filter(v => v > 0 && v < p);
  const left = OFFER_TRIES - tr.n;
  openSheet(`<h3>🤝 قدّم سومك</h3>
    <p class="sub">السعر المطلوب <span class="num">${fmt(p)}</span> ر.س${floor ? '. البائع حاط حد أدنى للسوم، لو سومك تحته نقول لك وش أقل رقم يقبله' : ''}</p>
    <form data-form="offer" data-id="${l.id}">
      <div class="field"><div class="money"><input class="input" name="v" type="number" inputmode="numeric" min="1" max="${p - 1}" required value="${opts[1] ?? opts[0] ?? ''}"><span>ر.س</span></div></div>
      <div class="wrap-opts" style="margin-bottom:10px">${opts.map(v => `<button type="button" class="chip sm" data-set="${v}"><span class="num">${fmt(v)}</span></button>`).join('')}</div>
      <p class="f-note" style="margin:0 0 12px">${left === 1 ? 'باقي لك محاولة وحدة اليوم' : `باقي لك <span class="num">${left}</span> محاولات اليوم`}</p>
      <button class="btn lime block">إرسال السوم للبائع</button>
    </form>`, {
    onMount(sh) { $$('[data-set]', sh).forEach(b => b.addEventListener('click', () => { $('input[name=v]', sh).value = b.dataset.set; $$('[data-set]', sh).forEach(x => x.classList.toggle('on', x === b)); haptic(5); })); },
  });
};
const _submitOffer = submitOffer;
submitOffer = function (id, v) {
  const l = findL(id); if (!l || !v) return;
  if (!(v >= 1)) return toast('اكتب سوم صحيح');
  if (v >= l.price) return toast('هذا السعر المطلوب نفسه، مو سوم — اكتب رقم أقل أو راسل البائع وتشتري بالسعر');
  const tr = offerTries(id);
  if (tr.n >= OFFER_TRIES) { closeSheet(true); return openOfferSheet(id); }
  if (l.minOffer && v < l.minOffer) {
    // no guessing game: one honest try, then we tell the buyer where the seller starts (rounded up) with a one-tap offer
    S.offerTries[id] = { n: tr.n + 1, t: tr.t }; save();
    const p = l.price, step = p <= 300 ? 5 : p <= 2000 ? 10 : p <= 20000 ? 50 : p <= 200000 ? 500 : 1000;
    const from = Math.min(Math.ceil(l.minOffer / step) * step, p - 1);
    return openSheet(`<div class="resume-sh"><div class="sold-hero">🤝</div><h3>البائع يقبل السوم من <span class="num">${fmt(from)}</span> ر.س</h3>
      <p class="sub" style="text-align:center">سومك <span class="num">${fmt(v)}</span> أقل من الحد اللي حطه. تقدر تسوم بهالرقم أو أعلى منه، والسعر المطلوب <span class="num">${fmt(p)}</span></p>
      <div class="btn-col"><button class="btn lime block big" data-action="offer-at" data-id="${id}" data-v="${from}">سوم بـ <span class="num">${fmt(from)}</span> ر.س</button>
      <button class="btn block" data-action="offer" data-id="${id}">اكتب رقم ثاني</button></div></div>`);
  }
  else if (S.offerTries) delete S.offerTries[id];
  _submitOffer(id, v);
};

/* ── 2.3 + 2.4: الصور — رسالة واضحة للملف الغلط والزايد ── */
// العقار والسيارات تحتاج صور كثيرة (غرف، ملحق، داخلية، محرك…) — باقي الأقسام 20 صورة
const photoMax = cat => ['realestate', 'cars'].includes(cat) ? 30 : 20;
addPhotos = async function (files) {
  const d = ui.draft; if (!d) return;
  const max = photoMax(d.cat), all = [...files], imgs = all.filter(f => /^image\//.test(f.type)), room = Math.max(0, max - d.photos.length);
  const msgs = [];
  if (imgs.length < all.length) msgs.push(all.length - imgs.length === 1 ? 'تجاهلنا ملف مو صورة' : `تجاهلنا ${all.length - imgs.length} ملفات مو صور`);
  if (imgs.length > room) msgs.push(room <= 0 ? `وصلت الحد: ${max} صورة للإعلان` : `أضفنا ${room} بس — الحد ${max} صورة للإعلان`);
  // أول 6 صور بجودة أعلى، والباقي أخف شوي عشان تكفي مساحة الجهاز
  for (const f of imgs.slice(0, room)) {
    const big = d.photos.length < 6;
    try { d.photos.push(await shrinkImage(f, big ? 720 : 600)); } catch { }
  }
  renderAdd();
  if (msgs.length) toast(msgs.join(' · '));
};

/* عداد الحروف يظهر لما تقرب من الحد */
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches?.('input, textarea') || !(t.maxLength >= 300)) return;
  let c = t.nextElementSibling?.classList?.contains('len-c') ? t.nextElementSibling : null;
  const n = t.value.length, show = n >= t.maxLength * 0.8;
  if (!show) { c?.remove(); return; }
  if (!c) { c = document.createElement('span'); c.className = 'len-c num'; t.insertAdjacentElement('afterend', c); }
  c.textContent = `${n.toLocaleString('en')} / ${t.maxLength.toLocaleString('en')}`;
  c.classList.toggle('full', n >= t.maxLength);
}, true);

/* ── 2.1: حد أقصى لطول النصوص ── */
const LEN_RULES = [
  ['form[data-form="field"][data-f="title"] [name=v]', LIMITS.title], ['form[data-form="field"][data-f="desc"] [name=v]', LIMITS.desc],
  ['form[data-form="comment"] [name=c]', LIMITS.comment], ['form[data-form="cm-edit"] [name]', LIMITS.comment], ['form[data-form="rv-reply"] [name]', LIMITS.comment],
  ['form[data-form="chat"] input, form[data-form="chat"] textarea', LIMITS.chat], ['#quickText', LIMITS.quick], ['form[data-form="report"] textarea', 1000],
  ['form[data-form="paste-ad"] textarea', 8000],
];
document.addEventListener('focusin', e => {
  const t = e.target; if (!t.matches?.('input, textarea')) return;
  for (const [sel, n] of LEN_RULES) if (t.matches(sel)) { if (!(t.maxLength > 0)) t.maxLength = n; break; }
}, true);

window.addEventListener('DOMContentLoaded', () => {
  /* 1.3 */
  const det = OVR.details.render;
  OVR.details.render = function (o) { det.call(this, o); lockContactLinks(o.el); };
  const wr = OVR_WANTED.render;
  OVR_WANTED.render = function (o) { wr.call(this, o); lockContactLinks(o.el); };

  /* 3.2: اسمين واضحين للفرز */
  if (SORTS.new) SORTS.new[0] = 'آخر تحديث';

  /* 2.1 + 2.2 + 2.5 + 3.4: حماية النشر */
  const pub = publish;
  publish = function () {
    const d = ui.draft; if (!d) return pub();
    if ($('.quick-in .send .typing')) return toast('لحظة… المساعد يكمل قراءة إعلانك');
    if (d.title) d.title = d.title.slice(0, LIMITS.title);
    if (d.desc) d.desc = d.desc.slice(0, LIMITS.desc);
    if (d.price && (!(+d.price >= 1) || +d.price > LIMITS.maxPrice)) { toast('السعر لازم يكون بين 1 و 100 مليون'); return openFieldEditor('price'); }
    if (d.reviewed && d.photos?.length) {
      // نتأكد إن فيه مساحة تكفي قبل ما ننشر، عشان ما يختفي الإعلان بعدين
      const need = d.photos.reduce((s, p) => s + p.length, 0) * 2 + 20000;
      try { localStorage.setItem('souq_probe', 'x'.repeat(need)); localStorage.removeItem('souq_probe'); }
      catch {
        localStorage.removeItem('souq_probe');
        return openSheet(`<div class="cf-sh"><div class="cf-ico">📦</div><h3>المساحة ما تكفي للصور</h3>
          <p class="sub">جهازك ما فيه مكان يكفي لصور هالإعلان. احذف صورة أو أكثر، أو احذف إعلانات قديمة ما تحتاجها، وبعدها انشر.</p>
          <div class="f-actions"><button class="btn lime grow" data-action="sheet-close">تمام</button></div></div>`);
      }
    }
    // بعد النشر: لو الحفظ فشل نرجّع كل شي مثل ما كان بدل ما يختفي الإعلان بعدين
    const ids = new Set(S.listings.map(l => l.id)), copy = JSON.parse(JSON.stringify(d));
    const r = pub();
    if (S.listings.some(l => !ids.has(l.id))) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
      catch {
        S.listings = S.listings.filter(l => ids.has(l.id)); copy.reviewed = false; ui.draft = copy;
        clearStack(); if (ui.tab !== 'add') setTab('add'); else renderAdd();
        openSheet(`<div class="cf-sh"><div class="cf-ico">📦</div><h3>ما قدرنا نحفظ الإعلان</h3>
          <p class="sub">مساحة جهازك امتلت. احذف صورة أو أكثر، أو احذف إعلانات قديمة، وبعدها انشر — بياناتك ما راحت.</p>
          <div class="f-actions"><button class="btn lime grow" data-action="sheet-close">تمام</button></div></div>`);
      }
    }
    return r;
  };

  Object.assign(ACTIONS, {
    'contact-login': () => requireLogin('عشان تتواصل مع صاحب الإعلان'),
    'sheet-close': () => closeSheet(true),
  });
});

/* ── 2.2: التحقق من الأرقام في خانات السعر ── */
document.addEventListener('submit', e => {
  const f = e.target;
  const stop = msg => { e.preventDefault(); e.stopImmediatePropagation(); toast(msg); };
  if (f.matches?.('form[data-form="field"][data-f="price"], form[data-form="field"][data-f="orig"]')) {
    // Empty is fine while editing (publishing asks for the price once, clearly). Only an absurd number is stopped.
    const v = moneyVal(f.v?.value);
    if (v && v > LIMITS.maxPrice) return stop('السعر كبير مرة، تأكد منه (الحد 100 مليون)');
    const mn = moneyVal(f.min?.value);
    if (f.dataset.f === 'price' && mn && v && mn >= v && f.pt?.value === 'negotiable') return stop('أقل سوم لازم يكون أقل من سعرك');
  }
  if (f.matches?.('form[data-form="req-new"]') && f.max && !f.max.disabled && f.max.value) {
    const v = +f.max.value; if (!(v >= 1 && v <= LIMITS.maxPrice)) return stop('الميزانية لازم تكون بين 1 و 100 مليون');
  }
}, true);

/* ── 5.1: منع الضغط المزدوج + مؤشر انتظار على الزر ── */
const BUSY_MS = 700, BUSY_KEYS = new Map();
function markBusy(el) {
  el._busy = true; el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true');
  setTimeout(() => { el._busy = false; el.classList.remove('is-busy'); el.removeAttribute('aria-busy'); }, BUSY_MS);
}
document.addEventListener('submit', e => {
  const f = e.target; if (!f.matches?.('form[data-form]')) return;
  // المفتاح حسب نوع النموذج والعنصر — حتى لو انرسم النموذج من جديد ما يتكرر الإرسال
  const key = f.dataset.form + '|' + (f.dataset.id || f.dataset.f || ''), now = Date.now();
  if (f._busy || now - (BUSY_KEYS.get(key) || 0) < BUSY_MS) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  BUSY_KEYS.set(key, now); f._busy = true; setTimeout(() => { f._busy = false; }, BUSY_MS);
  const b = e.submitter || f.querySelector('button:not([type=button])'); if (b) markBusy(b);
}, true);
const BUSY_ACTS = new Set(['publish', 'pub-confirm', 'sold', 'sold-outside', 'cf-yes', 'bump', 'relist', 'confirm', 'req-done', 'req-reopen', 'rate-buyer', 'chat-start', 'req-chat', 'have-it']);
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-action]'); if (!b || !BUSY_ACTS.has(b.dataset.action)) return;
  if (b._busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  markBusy(b);
}, true);

/* عداد الصور على زر الإضافة + يختفي الزر لما توصل الحد */
window.addEventListener('DOMContentLoaded', () => {
  const ra = renderAdd;
  renderAdd = function () {
    ra();
    const d = ui.draft, b = $('#draftPanel .ph-add'); if (!d || !b) return;
    const max = photoMax(d.cat), n = d.photos.length;
    const s = $('span', b); if (s) s.innerHTML = n ? `صور أكثر <small class="num">${n}/${max}</small>` : `أضف صور <small class="num">حتى ${max}</small>`;
    if (n >= max) b.style.display = 'none';
    const inp = $('#photoInput'); if (inp && n >= max) inp.disabled = true;
  };
});

/* =========================================================
   v4.4 — ترجمة من قائمة ⋯ للكل، «نسيت كلمة السر؟» بصدق، والاسم الظاهر منفصل عن بيانات الدخول
   ========================================================= */

/* ── الاسم الظاهر: ما يكون رقم جوال أو إيميل ── */
const NAME_LEAKS = n => /@/.test(n) || (String(n).replace(/[^\d٠-٩]/g, '').length >= 6);
const NAME_LEAK_MSG = 'الاسم الظاهر ما يكون رقم جوال أو إيميل — عشان خصوصيتك اختر اسم أو كنية';
function openDisplayNameSheet(after) {
  ui.afterName = after || null;
  openSheet(`<div class="dn-sh"><div class="cf-ico">🪪</div><h3>وش الاسم اللي يشوفه الناس؟</h3>
    <p class="sub">هذا <b>الاسم الظاهر</b> في إعلاناتك وتعليقاتك ومحادثاتك. رقم جوالك وإيميلك للدخول بس — ما يظهرون لأي أحد.</p>
    <form data-form="dname"><input class="input big" name="n" maxlength="24" required placeholder="مثال: أبو محمد" autocomplete="nickname" value="${esc(S.account.name || '')}">
    <button class="btn lime block big" style="margin-top:12px">حفظ الاسم</button></form></div>`,
    { onMount: sh => setTimeout(() => $('input', sh)?.focus(), 350) });
}

/* ── «نسيت كلمة السر؟» — صادقة مع النسخة التجريبية ── */
const LOGIN_HELP_LINK = `<button type="button" class="link login-help" data-action="login-help">نسيت كلمة السر أو ما وصلك الرمز؟</button>`;
function openLoginHelp() {
  openSheet(`<div class="lh-sh"><h3>🔑 ما تقدر تدخل؟</h3>
    <p class="sub">سوق ما يستخدم كلمة سر أصلاً — الدخول دايماً <b>برمز تحقق</b> على جوالك أو إيميلك، فما فيه كلمة سر تنساها.</p>
    <div class="demo-note">⚠️ <b>نسخة تجريبية:</b> حالياً ما نرسل رسائل SMS ولا إيميلات حقيقية. لما تطلب رمز، اكتب أي 4 أرقام. الإرسال الحقيقي يشتغل لما نربط التطبيق بالسيرفر.</div>
    <button class="opt" data-action="login" data-k="phone"><span class="e">📱</span><span><b>ادخل برقم الجوال</b><span>نطلب لك رمز تحقق جديد</span></span></button>
    <button class="opt" data-action="login" data-k="email"><span class="e">✉️</span><span><b>ادخل بالإيميل بدل الجوال</b><span>لو ما عندك جوالك الحين</span></span></button>
    <button class="opt" data-action="login-reset"><span class="e">🔄</span><span><b>غيّرت رقمك أو فقدت جوالك؟</b><span>امسح بيانات الدخول المحفوظة على هذا الجهاز وسجّل برقم جديد — إعلاناتك واسمك تبقى</span></span></button>
    <p class="f-note" style="margin:12px 0 0">${icon('shield', 'xs')} استرجاع الحساب من جهاز ثاني عن طريق الدعم بعد التحقق من هويتك يتوفر مع النسخة الكاملة.</p></div>`);
}

window.addEventListener('DOMContentLoaded', () => {
  /* 1) الترجمة صارت زر ظاهر تحت كل تعليق (بجنب «رد») — مو داخل قائمة ⋯ */

  /* 2) الاسم الظاهر */
  const sp = window.saveProfile;
  window.saveProfile = fd => NAME_LEAKS(String(fd.get('name') || '')) ? toast(NAME_LEAK_MSG) : sp(fd);
  const obn = EXTRA_FORMS['ob-name'];
  if (obn) EXTRA_FORMS['ob-name'] = f => NAME_LEAKS(f.n.value) ? toast(NAME_LEAK_MSG) : obn(f);
  const ops = openProfileSheet;
  openProfileSheet = function () {
    ops();
    const sh = $('.sheet'); if (!sh) return;
    const sub = $('.sub', sh); if (sub) sub.innerHTML = 'الاسم الظاهر هو اللي يشوفه الناس في إعلاناتك وتعليقاتك ومحادثاتك.';
    const lbl = $('input[name=name]', sh)?.closest('.field')?.querySelector('label'); if (lbl) lbl.innerHTML = 'الاسم الظاهر <small>يشوفه الكل</small>';
    $('input[name=name]', sh)?.setAttribute('maxlength', '24');
    $('.set-card', sh)?.insertAdjacentHTML('beforebegin', `<h4 class="pe-h">🔒 بيانات الدخول <small>لك بس — ما تظهر لأي أحد</small></h4>`);
  };
  // بعد تسجيل الدخول: لو ما اختار اسم ظاهر، نطلبه منه
  const lv = linkVerify;
  linkVerify = function (f) {
    const was = S.account.loggedOut || !(S.account.phone || S.account.email);
    // حساب جديد: نسأله عن اسمه الظاهر دايماً، حتى لو فيه اسم قديم على الجهاز
    const isSignup = !!ui.signup; ui.signup = false;
    const needName = () => isSignup || !S.account.name || NAME_LEAKS(S.account.name);
    // لو بيطلب الاسم الظاهر، نأجّل «كمّل اللي كنت تبيه» لين يختار اسمه
    const after = was && needName() ? ui.afterLink : null;
    if (after) ui.afterLink = null;
    lv(f);
    if (isSignup && !S.account.loggedOut) toast('🎉 حيّاك في سوق! باقي خطوة: اختر اسمك');
    if (!S.account.loggedOut && was && needName()) setTimeout(() => openDisplayNameSheet(after), 450);
    else if (after) setTimeout(after, 380);
  };
  Object.assign(EXTRA_FORMS, {
    dname: f => {
      const n = f.n.value.trim().slice(0, 24);
      if (n.length < 2) return toast('اكتب اسم من حرفين أو أكثر');
      if (NAME_LEAKS(n)) return toast(NAME_LEAK_MSG);
      if (RESERVED_NAME.test(n)) return toast(RESERVED_MSG);
      S.account.name = n; USER.name = n; save(); closeSheet(true); refreshAll(); haptic(10);
      toast(`تمام — الناس بيشوفونك باسم «${n}» 👋`);
      const a = ui.afterName; ui.afterName = null; if (a) setTimeout(a, 350);
    },
  });
  // بيانات قديمة: لو الاسم كان رقم أو إيميل نخفيه ونطلب اسم جديد
  if (S.account.name && NAME_LEAKS(S.account.name)) { S.account.name = null; USER.name = 'مستخدم سوق'; save(); if (!S.account.loggedOut) setTimeout(() => openDisplayNameSheet(), 1200); }

  /* 3) «نسيت كلمة السر؟» في كل أماكن الدخول + نصوص صادقة عن الرمز */
  const lp = loginPromptHTML;
  loginPromptHTML = (t, s) => lp(t, s).replace('<p class="hint">', `${LOGIN_HELP_LINK}<p class="hint">`);
  const ol = openLinkSheet;
  openLinkSheet = function (kind) {
    ol(kind);
    const f = $('#linkForm'); if (f && (S.account.loggedOut || !S.account[kind])) f.insertAdjacentHTML('beforeend', LOGIN_HELP_LINK);
  };
  const ls = linkStart;
  linkStart = function (kind, raw) {
    ls(kind, raw);
    const f = $('.sheet form[data-form="link-verify"]'); if (!f) return;
    const to = $('.hint-s b', f)?.outerHTML || '';
    const h = $('.hint-s', f); if (h) h.innerHTML = `في النسخة الكاملة يوصلك رمز من 4 أرقام على ${to}<br><small class="demo-inline">⚠️ نسخة تجريبية: ما أرسلنا رسالة حقيقية — اكتب أي 4 أرقام</small>`;
    f.insertAdjacentHTML('beforeend', LOGIN_HELP_LINK);
  };
  const orr = obRender;
  obRender = function () {
    orr();
    const el = $('#onboard'); if (!el) return;
    if (ob.step === 5) $('form[data-form="ob-phone"]', el)?.insertAdjacentHTML('beforeend', LOGIN_HELP_LINK);
    if (ob.step === 6) {
      const p = $('.ob-mid p', el), to = $('b', p)?.outerHTML || '';
      if (p) p.innerHTML = `في النسخة الكاملة يوصلك رمز من 4 أرقام على ${to}<br><small class="demo-inline">⚠️ نسخة تجريبية: ما أرسلنا رسالة حقيقية — اكتب أي 4 أرقام</small>`;
      $('form[data-form="ob-otp"]', el)?.insertAdjacentHTML('beforeend', LOGIN_HELP_LINK);
    }
  };

  Object.assign(ACTIONS, {
    'cm-tr': d => { closeSheet(true); return d.k === 'r' ? ACTIONS['rc-tr']({ id: d.p, c: d.c }) : ACTIONS['cmt-tr']({ c: d.c }); },
    'login-help': () => { closeSheet(true); setTimeout(openLoginHelp, 200); },
    'login-reset': () => confirmSheet('تمسح بيانات الدخول من هذا الجهاز؟', 'بنمسح رقم الجوال والإيميل المحفوظين هنا عشان تسجّل برقم جديد. إعلاناتك واسمك الظاهر يبقون مثل ما هم.', '🔄 امسح وسجّل من جديد', () => {
      S.account.phone = null; S.account.email = null; S.account.loggedOut = true; USER.phone = ''; save(); refreshAll();
      toast('مسحنا بيانات الدخول — سجّل برقمك الجديد');
      setTimeout(() => openLinkSheet('phone'), 300);
    }),
  });
});

/* =========================================================
   v4.5 — شاشة البداية: مؤشر المظهر يتحرك + بحث يدوي للمدينة والحي
   ========================================================= */
function obLocResHTML(q) {
  const nq = norm(q.trim()).replace(/^حي\s*/, '').replace(/^ال/, '');
  if (!nq) return '';
  const has = s => norm(s).replace(/^ال/, '').includes(nq);
  const cities = CITIES.filter(c => has(c.id)).slice(0, 4);
  const hoods = Object.keys(HOODS).filter(h => has(h)).slice(0, 14);
  if (!cities.length && !hoods.length) return '<p class="hint" style="margin:6px 0">ما لقينا مدينة أو حي بهالاسم — جرّب كلمة ثانية</p>';
  return `<div class="loc-res">${cities.map(c => `<button type="button" class="loc-pick" data-action="ob-city" data-c="${esc(c.id)}">🏙️ <b>${esc(c.id)}</b><span>مدينة</span></button>`).join('')}
    ${hoods.map(h => `<button type="button" class="loc-pick" data-action="ob-hood" data-v="${esc(h)}">📍 <b>حي ${esc(h)}</b><span>${esc(cityOf(h))}</span></button>`).join('')}</div>`;
}
window.addEventListener('DOMContentLoaded', () => {
  // المظهر: نعيد رسم شاشة البداية عشان المؤشر يتحرك للخيار الجديد
  const th = ACTIONS.theme;
  ACTIONS.theme = (d, el) => { th(d, el); if ($('#onboard') && ob.step === 3) obRender(); };
  const fs = ACTIONS['font-size'];
  if (fs) ACTIONS['font-size'] = (d, el) => { fs(d, el); if ($('#onboard') && ob.step === 3) obRender(); };

  // اختيار حي من البحث: نخلي مدينته هي المختارة
  const oh = ACTIONS['ob-hood'];
  ACTIONS['ob-hood'] = (d, el) => { ui.obCity = cityOf(d.v); ui.obQ = ''; oh(d, el); };
  const oc = ACTIONS['ob-city'];
  ACTIONS['ob-city'] = (d, el) => { const fromSearch = !!ui.obQ; ui.obQ = ''; oc(d, el); if (fromSearch) obRender(); };

  const orr = obRender;
  obRender = function () {
    orr();
    const el = $('#onboard'); if (!el || ob.step !== 4) return;
    const sub = $('.ob-sub', el); if (!sub || $('#obLocQ', el)) return;
    sub.insertAdjacentHTML('afterend', `<div class="f-search ob-search">${icon('search', 'xs')}<input id="obLocQ" class="input" placeholder="ابحث عن مدينتك أو حيّك… مثال: النرجس" autocomplete="off" value="${esc(ui.obQ || '')}"></div><div id="obLocRes">${obLocResHTML(ui.obQ || '')}</div>`);
    const q = $('#obLocQ', el), res = $('#obLocRes', el);
    const hide = on => { $('.ob-cities', el).style.display = on ? 'none' : ''; $('.ob-hoods', el).style.display = on ? 'none' : ''; };
    hide(!!(ui.obQ || '').trim());
    q.addEventListener('input', () => { ui.obQ = q.value; res.innerHTML = obLocResHTML(q.value); hide(!!q.value.trim()); });
    // نرجّع التركيز للبحث بعد إعادة الرسم
    if (ui.obQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    // المدينة المختارة تبان في الشريط
    const on = $('.ob-cities .chip.on', el); if (on) $('.ob-cities', el).scrollLeft = on.offsetLeft - $('.ob-cities', el).clientWidth / 2 + on.offsetWidth / 2;
  };
});

/* ───────── v4.6 من اختبار تجربة المستخدم ───────── */
document.addEventListener('DOMContentLoaded', () => {
  // 1) بعد تسجيل الدخول نكمّل الضغطة اللي طلبت الدخول (محادثة، سوم، تعليق…)
  let lastTap = null;
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-action]');
    if (el && !el.closest('.sheet')) lastTap = { el, act: el.dataset.action, id: el.dataset.id || '', t: Date.now() };
  }, true);
  const SKIP_RESUME = new Set(['tab', 'link-open', 'contact-login', 'login-help']);
  const rl = requireLogin;
  requireLogin = function (why) {
    const blocked = rl(why);
    const tap = lastTap;
    if (blocked && tap && Date.now() - tap.t < 1500 && !SKIP_RESUME.has(tap.act) && !ui.afterLink) {
      const resume = (n = 0) => {
        if (isLoggedOut()) return;
        // ننتظر شيت الدخول يقفل تماماً، عشان ما يقفل معه الشيت الجديد (السوم مثلاً)
        if ($("#sheet-root").children.length && n < 12) return setTimeout(() => resume(n + 1), 120);
        let el = tap.el.isConnected ? tap.el : null;
        if (!el) el = [...document.querySelectorAll(`[data-action="${CSS.escape(tap.act)}"]${tap.id ? `[data-id="${CSS.escape(tap.id)}"]` : ''}`)].find(x => x.offsetParent);
        if (el) el.click();
      };
      ui.afterLink = () => resume();
    }
    return blocked;
  };

  // 2) عنوان الطلب: نشيل «ابي / ابغى / أدور على…» من أوله
  const REQ_LEAD = /^\s*(?:(?:انا|أنا)\s+)?(?:ابي|أبي|ابغى|أبغى|ابغي|أبغي|ابيه|ودي|ودّي|احتاج|أحتاج|محتاج|مطلوب|اطلب|أطلب|ادور|أدور|دوري|ابحث|أبحث|نبي|نبغى)(?:\s+(?:على|عن|لي|ل))?\s+/;
  const cleanReq = s => { let t = String(s || '').trim(), prev; do { prev = t; t = t.replace(REQ_LEAD, '').trim(); } while (t !== prev); return t; };
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches?.('form.rq-form') || !f.item) return;
    const c = cleanReq(f.item.value); if (c && c.length >= 2 && c !== f.item.value.trim()) f.item.value = c;
  }, true);
  window.cleanReq = cleanReq;
});

/* ───────── v4.7 تراجع بعد «بعته خارج التطبيق» + تنظيف المفضلة ───────── */
// رسالة فيها زر «تراجع» تبقى كم ثانية
let UNDO_FN = null;
function undoToast(text, undo, ms = 6000) {
  toast(text);
  const el = $('#toast'); UNDO_FN = undo;
  el.textContent = ''; el.classList.add('has-undo');
  el.append(Object.assign(document.createElement('span'), { textContent: IS_EN ? T(text) : text }));
  el.append(Object.assign(document.createElement('button'), { className: 't-undo', textContent: IS_EN ? 'Undo' : 'تراجع', type: 'button' }));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.toggle('show', false); setTimeout(() => el.classList.toggle('has-undo', false), 400); UNDO_FN = null; }, ms);
}
window.addEventListener('DOMContentLoaded', () => {
  $('#toast').addEventListener('click', e => {
    if (!e.target.closest('.t-undo') || !UNDO_FN) return;
    const f = UNDO_FN; UNDO_FN = null; clearTimeout(toastTimer);
    const el = $('#toast'); el.classList.toggle('show', false); el.classList.toggle('has-undo', false); f(); haptic(8);
  });
  ACTIONS['sold-outside'] = d => {
    if (requireLogin('')) return; const l = findL(+d.id); if (!l) return;
    const prev = l.soldTo; l.soldTo = 'outside'; save(); haptic(6);
    $$('.sold-sh [data-action="sold-outside"]').forEach(b => b.classList.toggle('on', true));
    undoToast('تمام 👍 سجّلنا إنك بعته خارج التطبيق', () => {
      l.soldTo = prev; save();
      $$('.sold-sh [data-action="sold-outside"]').forEach(b => b.classList.toggle('on', false));
      toast('رجّعناه — اختر لمين بعته');
    });
  };
  // إعلاناتك ما تنحفظ بالمفضلة — نشيلها لو انحفظت قبل
  const before = S.favorites.length;
  S.favorites = S.favorites.filter(id => !findL(id)?.mine);
  if (S.favorites.length !== before) save();
});

/* ───────── v4.8 «ما عندك حساب؟ سجّل حساب جديد» في كل نوافذ الدخول ───────── */
const SIGNUP_BLOCK = `<div class="lg-or"><span>ما عندك حساب؟</span></div>
  <button type="button" class="btn block outline signup-btn" data-action="signup" data-k="phone">🆕 سجّل حساب جديد — مجاناً</button>`;
window.addEventListener('DOMContentLoaded', () => {
  const lp = loginPromptHTML;
  loginPromptHTML = (t, s) => { const h = lp(t, s); return h.includes(LOGIN_HELP_LINK) ? h.replace(LOGIN_HELP_LINK, SIGNUP_BLOCK + LOGIN_HELP_LINK) : h.replace('<p class="hint">', SIGNUP_BLOCK + '<p class="hint">'); };

  // صفحة التسجيل: نفس الدخول برمز (بدون كلمة سر)، بس بعنوان وشرح واضح، وبعدها نطلب الاسم الظاهر
  const ol = openLinkSheet;
  openLinkSheet = function (kind) {
    ol(kind);
    if (!ui.signup) return;
    const sh = $('#linkForm')?.closest('.sheet'); if (!sh) return;
    const isPhone = kind === 'phone';
    const h = $('h3', sh); if (h) h.textContent = '🆕 حساب جديد في سوق';
    const p = $('.sub', sh); if (p) p.textContent = isPhone ? 'اكتب رقم جوالك ونرسل لك رمز تحقق — بدون كلمة سر. بعدها تختار اسمك اللي يشوفه الناس.' : 'اكتب إيميلك ونرسل لك رمز تحقق — بدون كلمة سر. بعدها تختار اسمك اللي يشوفه الناس.';
    $('.login-help', sh)?.remove();
    $('#linkForm', sh)?.insertAdjacentHTML('beforeend', `<div class="su-alt">
      <button type="button" class="link" data-action="signup" data-k="${isPhone ? 'email' : 'phone'}">${isPhone ? 'أفضّل أسجّل بالإيميل' : 'أفضّل أسجّل برقم الجوال'}</button>
      <span>·</span><button type="button" class="link" data-action="login" data-k="${kind}">عندي حساب — سجّل دخول</button></div>`);
  };
  const login0 = ACTIONS.login;
  Object.assign(ACTIONS, {
    signup: d => { ui.signup = true; closeSheet(true); openLinkSheet(d.k === 'email' ? 'email' : 'phone'); },
    login: (...a) => { ui.signup = false; return login0(...a); },
  });
});

/* ───────── v4.9 الفلاتر المؤقتة ما تنحفظ بين الزيارات ───────── */
// «موجود للحين» في الرئيسية و«يبيه اليوم» في مطلوب: لو نسيتها مفعّلة تحسب إن الإعلانات قليلة — فتبدأ كل مرة من جديد
window.addEventListener('DOMContentLoaded', () => {
  if (S.settings.homeConfirmed || S.settings.wToday) { S.settings.homeConfirmed = false; delete S.settings.wToday; save(); if (ui.tab === 'home') renderTab?.(); }
});

/* ───────── v5.0 حذف الإعلان (بتأكيد + تراجع لكم ثانية) ───────── */
window.addEventListener('DOMContentLoaded', () => {
  const delBtn = l => `<button class="btn block del-l" data-action="l-delete" data-id="${l.id}">${icon('trash', 'sm')} حذف الإعلان</button>`;
  // داخل صفحة إعلاني: آخر «إدارة إعلانك»
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    _det.call(this, o);
    const l = findL(o.data.id), box = $('.d-sec.owner', o.el);
    if (l?.mine && box && !$('.del-l', box)) box.insertAdjacentHTML('beforeend', delBtn(l));
  };
  // في «إعلاناتي» بحسابي: رابط صغير تحت أزرار الإعلان
  const _mine = mineHTML;
  mineHTML = l => _mine(l).replace(/<\/div>\s*$/, `<button class="link del-mini" data-action="l-delete" data-id="${l.id}">${icon('trash', 'xs')} حذف</button></div>`);

  ACTIONS['l-delete'] = d => {
    if (requireLogin('')) return;
    const l = findL(+d.id); if (!l?.mine) return;
    const sold = l.status === 'sold';
    confirmSheet(`تحذف «${esc(l.title.length > 40 ? l.title.slice(0, 40) + '…' : l.title)}»؟`,
      sold ? 'بيختفي من أرشيفك مع صوره.' : 'بيختفي من البحث ومن حسابك مع صوره وتعليقاته. <b>لو انباع</b>، الأفضل تضغط «تم البيع» بداله عشان يبقى في أرشيفك.',
      '🗑️ احذف', () => {
        const i = S.listings.indexOf(l); if (i < 0) return;
        const favHad = S.favorites.includes(l.id), cmpHad = (S.compare || []).includes(l.id);
        S.listings.splice(i, 1);
        S.favorites = S.favorites.filter(x => x !== l.id); S.compare = (S.compare || []).filter(x => x !== l.id);
        const notesHad = (S.notifications || []).filter(n => +n.listingId === l.id); S.notifications = (S.notifications || []).filter(n => +n.listingId !== l.id);
        save(); haptic(12);
        if (curOv('details')?.data.id === l.id) clearStack();
        refreshAll(); cmpUpdate?.();
        undoToast('🗑️ حذفنا إعلانك', () => {
          S.listings.splice(Math.min(i, S.listings.length), 0, l);
          if (favHad) S.favorites.push(l.id); if (cmpHad) (S.compare = S.compare || []).push(l.id);
          if (notesHad.length) S.notifications.unshift(...notesHad);
          save(); refreshAll(); cmpUpdate?.(); toast('↺ رجّعنا إعلانك');
        }, 7000);
      });
  };
});

/* ───────── v5.1 صفحة إعلاني: شريط إدارة صغير فوق، الإعلان كامل بعده، والإعدادات والحذف آخر الصفحة ───────── */
window.addEventListener('DOMContentLoaded', () => {
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    _det.call(this, o);
    const l = findL(o.data.id), box = $('.d-sec.owner', o.el);
    if (!l?.mine || !box) return;
    const chats = S.convos.filter(c => c.listingId === l.id && !c.support).length;
    const cmts = (l.comments || []).length, active = l.status === 'active';
    const stat = (ic, n, lb) => `<span class="ob-st">${ic} <b class="num">${fmt(n)}</b> ${lb}</span>`;
    const bar = `<div class="own-bar">
      <div class="ob-stats">${stat('👁', l.views || 0, 'مشاهدة')}${stat('💬', cmts, 'تعليق')}${stat('📨', chats, 'محادثة')}</div>
      ${active ? `<div class="ob-acts">
        <button class="btn" data-action="l-edit" data-id="${l.id}">${icon('edit', 'sm')} تعديل</button>
        ${isConfirmed(l) ? `<button class="btn ok done" disabled aria-disabled="true">✓ موجود للحين</button>` : `<button class="btn ok" data-action="confirm" data-id="${l.id}">لسّا موجود؟ ✓</button>`}
        <button class="btn" data-action="sold" data-id="${l.id}">تم البيع</button></div>`
      : `<div class="ob-sold"><span class="sold-tag">تم البيع — في أرشيفك</span><button class="btn lime" data-action="relist" data-id="${l.id}">↺ إعادة نشر</button></div>`}
    </div>`;
    box.insertAdjacentHTML('beforebegin', bar);
    // التعديل صار زر واضح في الشريط — نشيل القلم اللي فوق عشان ما يتكرر
    if (active) $('#dHead .edit-h', o.el)?.remove();

    // الصندوق الكبير ينتقل لآخر الإعلان (بعد التعليقات) ويصير «إعدادات إعلانك»
    $$('.edit-big, .mine-actions, [data-action="relist"]', box).forEach(e => e.remove());
    const h = $('h3', box); if (h) h.textContent = '⚙️ إعدادات إعلانك';
    box.classList.add('owner-settings');
    const body = $('.d-body', o.el), cm = $('#cmtSec', o.el)?.closest('.d-sec') || $('#cmtSec', o.el);
    if (cm && cm.parentNode) cm.after(box); else if (body) body.append(box);
  };
});

/* ───────── v5.2 «الصق إعلانك»: الروابط — ناخذ العنوان من الرابط ونشرح كيف ينسخ النص ───────── */
const URL_RE = /https?:\/\/[^\s]+|(?:www\.)?[a-z0-9-]+\.(?:com|sa|net|org)(?:\.sa)?\/[^\s]*/gi;
function titleFromUrl(u) {
  try {
    const p = decodeURIComponent(u.replace(/^(?:https?:\/\/)?[^/]+/i, '')).split(/[?#]/)[0];
    const segs = p.split('/').filter(Boolean).map(s => s.replace(/[_+\-]+/g, ' ').replace(/\.html?$/i, '').trim())
      .filter(s => /[؀-ۿ]/.test(s) || (/[a-z]{3,}/i.test(s) && s.includes(' ')));
    const t = segs.sort((a, b) => b.length - a.length)[0];
    return t && t.length >= 3 ? t.slice(0, 70) : null;
  } catch { return null; }
}
window.addEventListener('DOMContentLoaded', () => {
  // وصف الزر أوضح: النص مو الرابط
  const _ra = renderAdd;
  renderAdd = () => { _ra(); const s = $('.paste-cta .pc-b span'); if (s) s.textContent = 'انسخ نص إعلانك (مو الرابط) والصقه هنا مع صوره، ونعبّي لك كل شي'; };

  // داخل النافذة: أول ما يلصق رابط نشرح له
  const _pa = EXTRA_ACTIONS['paste-ad'];
  EXTRA_ACTIONS['paste-ad'] = (...a) => {
    _pa(...a);
    const ta = $('.sheet textarea[name=t]'); if (!ta) return;
    ta.insertAdjacentHTML('afterend', `<div class="pa-link" hidden>
      <b>🔗 هذا رابط — ما نقدر نفتح صفحات المواقع الثانية</b>
      <span>عشان نعبّي كل شي: افتح إعلانك هناك ← <b>اضغط مطوّل على الوصف</b> ← «تحديد الكل» ← «نسخ»، وارجع الصقه هنا. والصور احفظها من هناك وأضفها تحت.</span>
      <span class="pa-l2">أو اضغط «عبّي الإعلان» وناخذ العنوان من الرابط وتكمّل الباقي.</span></div>`);
    const box = ta.nextElementSibling;
    const chk = () => { const v = ta.value.trim(), noUrl = v.replace(URL_RE, '').trim(); box.hidden = !(URL_RE.test(v) && noUrl.length < 25); URL_RE.lastIndex = 0; };
    ta.addEventListener('input', chk); ta.addEventListener('paste', () => setTimeout(chk, 30));
    const clip = $('.sheet [data-action="paste-clip"]'); clip?.addEventListener('click', () => setTimeout(chk, 300));
  };

  // عند «عبّي»: نشيل الروابط من الوصف، ولو النص رابط بس ناخذ العنوان منه
  const _f = EXTRA_FORMS['paste-ad'];
  EXTRA_FORMS['paste-ad'] = f => {
    const raw = f.t.value.trim(), urls = raw.match(URL_RE) || [], rest = raw.replace(URL_RE, ' ').replace(/[ \t]+/g, ' ').trim();
    if (!urls.length) return _f(f);
    if (rest.length >= 25) { f.t.value = rest; return _f(f); }
    const t = urls.map(titleFromUrl).find(Boolean);
    if (!t) return toast('الرابط ما فيه معلومات — انسخ نص الإعلان نفسه والصقه', 'err');
    f.t.value = t; _f(f);
    setTimeout(() => { if (ui.draft) { ui.draft.desc = ''; ui.draft.title = t; renderAdd(); } toast('🔗 أخذنا العنوان من الرابط — كمّل السعر والوصف والصور'); }, 800);
  };
});

/* ───────── v5.4 الخرائط: زر «موقعي» بالـGPS الحقيقي + خريطة مطلوب بكل الأقسام ───────── */
function gpsLocate(o, el, fitFn) {
  if (!o?.map) return;
  haptic(8);
  if (el.classList.contains('on')) { el.classList.remove('on'); fitFn(o); return; } // الضغطة الثانية: يرجع يعرض الكل
  el.classList.add('on', 'busy');
  const go = (lat, lng, real) => {
    el.classList.remove('busy');
    if (!o.map) return;
    o.map.flyTo([lat, lng], real ? 15 : 14, { duration: 0.8 });
    if (real) {
      if (o.gps) o.gps.setLatLng([lat, lng]);
      else o.gps = L.marker([lat, lng], { icon: L.divIcon({ className: 'gps-dot', html: '<span></span>', iconSize: null }), interactive: false, zIndexOffset: 900 }).addTo(o.map);
    }
  };
  const c = here();
  if (!navigator.geolocation) { go(c.lat, c.lng, false); return toast(`📍 نعرض حيّك: ${S.hood}`); }
  navigator.geolocation.getCurrentPosition(
    p => { go(p.coords.latitude, p.coords.longitude, true); toast('📍 هذا موقعك الحين'); },
    () => { go(c.lat, c.lng, false); toast(`ما قدرنا نحدد موقعك — نعرض حيّك (${S.hood}). اسمح بالموقع من إعدادات المتصفح`); },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
}

window.addEventListener('DOMContentLoaded', () => {
  ACTIONS['map-locate'] = (d, el) => { const o = curOv('map'); if (o) gpsLocate(o, el, x => OVR.map.fit(x)); };
  ACTIONS['wm-locate'] = (d, el) => { const o = curOv('wmap'); if (o) gpsLocate(o, el, x => OVR_WMAP.fit(x)); };

  // خريطة مطلوب: نفس أقسام صفحة «مطلوب» كاملة، وتبدأ بنفس القسم اللي كنت فيه
  const W_CHIPS = () => [['all', 'الكل'], ['item', '🛍️ أغراض'], ['service', '🛠️ خدمات'], ...CATS.map(c => [c.id, c.name]), ...SVC_CATS.map(s => [s[0], `${s[2]} ${s[1]}`])];
  OVR_WMAP.list = o => (S.buyerRadars || []).filter(r => !r.done && reqPass(r, o.data.f || 'all')).sort((a, b) => reqDist(a) - reqDist(b));
  const _upd = OVR_WMAP.update.bind(OVR_WMAP);
  OVR_WMAP.update = o => {
    _upd(o);
    const all = (S.buyerRadars || []).filter(r => !r.done), f = o.data.f || 'all', box = $('#wmCats', o.el);
    if (box) {
      box.innerHTML = W_CHIPS().map(([k, t]) => { const n = all.filter(r => reqPass(r, k)).length; return n || k === f ? `<button class="chip ${f === k ? 'on' : ''}" data-action="wm-f" data-v="${k}">${t} <span class="n">${n}</span></button>` : ''; }).join('');
      $('.chip.on', box)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  };
  const _rnd = OVR_WMAP.render.bind(OVR_WMAP);
  OVR_WMAP.render = o => {
    _rnd(o);
    $('#wmSheet', o.el)?.insertAdjacentHTML('afterbegin', `<button class="locate" data-action="wm-locate" aria-label="موقعي الحالي">${icon('locate', 'sm')}</button>`);
  };
  OVR.wmap = OVR_WMAP;
  const _wm = ACTIONS.wmap;
  ACTIONS.wmap = (d = {}, el) => {
    const f = d.f || curOv('wantedlist')?.data.f || 'all';
    closeSheet(true); push('wmap', { focus: d.focus || null, f });
  };
  ACTIONS['wm-f'] = d => { const o = curOv('wmap'); if (!o) return; o.data.f = d.v; haptic(5); OVR_WMAP.update(o); OVR_WMAP.fit(o); };
});

/* ───────── v5.5 إعلان محذوف: لا صفحة بيضا، والتنبيهات القديمة تنشال ───────── */
window.addEventListener('DOMContentLoaded', () => {
  // تنبيهات تشير لإعلانات ما عادت موجودة (انحذفت قبل هالتحديث)
  const before = (S.notifications || []).length;
  S.notifications = (S.notifications || []).filter(n => !n.listingId || findL(+n.listingId));
  if (S.notifications.length !== before) save();
  // أي محاولة تفتح إعلان مو موجود: رسالة واضحة بدل صفحة فاضية
  const _push = push;
  push = (type, data = {}) => {
    if (type === 'details' && !findL(+data.id)) { toast('هذا الإعلان انحذف أو ما عاد موجود'); return null; }
    return _push(type, data);
  };
});

/* =========================================================
   v5.7 — جاهزية المتاجر: الأقسام الموقوفة، بدون عمولة، الشروط والخصوصية،
   الإعلانات الممنوعة، تأكيد بلاغ التعليق، شاشة الترحيب، الخريطة، Face ID
   ========================================================= */

/* ── شيت المستندات القانونية ── */
function openLegal(k) {
  const d = LEGAL[k]; if (!d) return;
  openSheet(`<div class="legal-doc"><h3>${d.title}</h3>${d.html}
    <a class="btn block outline" style="margin-top:16px" href="legal.html?p=${k}" target="_blank" rel="noopener">${icon('share', 'sm')} افتحها كصفحة (رابط عام)</a></div>`);
}
function openLegalMenu() {
  const row = (k, e, sub) => `<button class="act" data-action="legal" data-v="${k}"><span class="e" style="font-size:20px">${e}</span><span>${LEGAL[k].title}<small style="display:block;color:var(--muted)">${sub}</small></span>${icon('chevL', 'xs')}</button>`;
  openSheet(`<h3>عن سوق والسياسات</h3><div class="act-list">
    ${row('about', 'ℹ️', 'منصة مجانية للتواصل المباشر — بدون عمولة')}
    ${row('terms', '📜', 'حقوقك والتزاماتك')}
    ${row('privacy', '🔒', 'وش نجمع من بيانات وكيف نحميها')}
    ${row('banned', '🚫', 'وش ما ينفع ينشر في سوق')}
    <button class="act" data-action="support-chat"><span class="e" style="font-size:20px">💬</span><span>الدعم<small style="display:block;color:var(--muted)">كلّم فريق سوق</small></span>${icon('chevL', 'xs')}</button>
    <button class="act danger" data-action="del-account"><span class="e" style="font-size:20px">🗑️</span><span>حذف الحساب<small style="display:block;color:var(--muted)">يحذف حسابك وكل بياناته</small></span>${icon('chevL', 'xs')}</button>
  </div>`);
}

/* ── Face ID / البصمة (WebAuthn على الجهاز) ── */
const BIO = {
  ok: null,
  async available() {
    if (this.ok !== null) return this.ok;
    try { this.ok = !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { this.ok = false; }
    return this.ok;
  },
  rnd: n => crypto.getRandomValues(new Uint8Array(n)),
  b64: buf => btoa(String.fromCharCode(...new Uint8Array(buf))),
  unb64: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  label: () => /iPhone|iPad|Mac/i.test(navigator.userAgent) ? 'Face ID' : 'البصمة',
  async enable() {
    if (!S.account.phone && !S.account.email) return toast('سجّل دخولك أول');
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: this.rnd(32), rp: { name: 'سوق' },
        user: { id: this.rnd(16), name: S.account.phone || S.account.email, displayName: USER.name || 'مستخدم سوق' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000 } });
      S.account.bio = { id: this.b64(cred.rawId), at: Date.now() }; save();
      toast(`✅ فعّلنا الدخول بـ ${this.label()}`); return true;
    } catch { toast('ما تم التفعيل — جرّب مرة ثانية'); return false; }
  },
  disable() { delete S.account.bio; save(); toast(`أوقفنا الدخول بـ ${this.label()}`); },
  async login() {
    if (!S.account.bio) return;
    try {
      await navigator.credentials.get({ publicKey: { challenge: this.rnd(32), allowCredentials: [{ type: 'public-key', id: this.unb64(S.account.bio.id) }], userVerification: 'required', timeout: 60000 } });
      S.account.loggedOut = false; save(); haptic(16); closeSheet(true);
      if ($('#onboard')) obFinish(`حيّاك من جديد ${USER.name || ''} 👋`); else { refreshAll(); toast(`حيّاك من جديد ${USER.name || ''} 👋`); }
      const after = ui.afterLink; ui.afterLink = null; if (typeof after === 'function') setTimeout(after, 250);
    } catch { toast('ما تم التحقق — ادخل برقم جوالك'); }
  },
};
const bioBtnHTML = () => S.account.bio && BIO.ok ? `<button class="btn block bio-btn" data-action="bio-login">🔐 الدخول بـ ${BIO.label()}</button>` : '';

window.addEventListener('DOMContentLoaded', () => {
  BIO.available();

  /* 1) الأقسام الموقوفة: نخفي إعلاناتها وطلباتها المحفوظة (وترجع لو رجّعنا القسم) */
  {
    const off = l => !catEnabled(l.cat);
    const back = (S.offListings || []).filter(l => !off(l)), backR = (S.offRadars || []).filter(r => !r.cat || !off(r));
    const hideL = S.listings.filter(off), hideR = (S.buyerRadars || []).filter(r => r.cat && off(r));
    if (hideL.length || hideR.length || back.length || backR.length) {
      S.listings = [...S.listings.filter(l => !off(l)), ...back];
      S.offListings = [...(S.offListings || []).filter(off), ...hideL];
      S.buyerRadars = [...(S.buyerRadars || []).filter(r => !(r.cat && off(r))), ...backR];
      S.offRadars = [...(S.offRadars || []).filter(r => r.cat && off(r)), ...hideR];
      save();
    }
  }

  /* 2) بدون عمولة: شاشة «تم البيع» ما فيها حاسبة عمولة */
  const _rate = openRateBuyer;
  openRateBuyer = function (l) { _rate(l); $('.sheet .comm-box')?.remove(); };
  delete ACTIONS['comm-copy'];

  /* 3) الشروط والخصوصية وعن سوق */
  ACTIONS.terms = EXTRA_ACTIONS.terms = () => openLegalMenu();
  ACTIONS.legal = d => { closeSheet(true); setTimeout(() => openLegal(d.v), 180); };

  /* 4) زر البلاغ واضح فوق في صفحة أي إعلان مو لك */
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    _det.call(this, o);
    const l = findL(o.data.id), head = $('#dHead', o.el);
    if (l && !l.mine && head && !$('.rep-h', head)) {
      const done = S.reports.some(r => r.id === l.id);
      const share = $('[data-action="share"]', head);
      const b = `<button class="ibtn rep-h ${done ? 'on' : ''}" data-action="report" data-id="${l.id}" aria-label="${done ? 'تم الإبلاغ' : 'الإبلاغ عن الإعلان'}">${icon('flag', 'sm')}</button>`;
      if (share) share.insertAdjacentHTML('beforebegin', b); else head.insertAdjacentHTML('beforeend', b);
    }
  };

  /* 5) الإعلانات الممنوعة: نوقف النشر برسالة واضحة */
  const _pub = publish;
  publish = () => {
    const d = ui.draft; const hit = d && bannedHit(`${d.title || ''} ${d.desc || ''} ${d.raw || ''}`);
    if (hit) {
      return openSheet(`<div class="ban-sh"><div class="ban-e">🚫</div><h3>ما نقدر ننشر هالإعلان</h3>
        <p class="sub">فيه كلمة «<b>${esc(hit.word)}</b>» وتدل إنه من <b>${hit.name}</b> — وهذا من الإعلانات الممنوعة في سوق.</p>
        <p class="sub">لو فهمناك غلط، عدّل هالكلمة في العنوان أو الوصف وجرّب مرة ثانية.</p>
        <button class="btn lime block big" data-action="close-sheet">أعدّل الإعلان</button>
        <button class="btn block" style="margin-top:8px" data-action="legal" data-v="banned">وش الإعلانات الممنوعة؟</button></div>`);
    }
    return _pub();
  };

  /* 6) بلاغ التعليق: يسأل عن السبب أول، ومعه «تراجع» */
  const REP_REASONS = ['🤬 سب أو إساءة', '🎣 احتيال أو نصب', '📢 إزعاج أو سبام', '🪪 ينشر معلومات شخصية', '❓ سبب ثاني'];
  ACTIONS['cm-report'] = EXTRA_ACTIONS['cm-report'] = d => {
    const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return closeSheet(true);
    const attrs = `data-k="${d.k}" data-p="${d.p}" data-c="${c.id}"`;
    if (c.reported) return openSheet(`<h3>بلّغت عن هالتعليق</h3><p class="sub">السبب: ${esc(c.reported)} — فريقنا يراجعه.</p>
      <div class="f-actions"><button class="btn" data-action="close-sheet">تمام</button><button class="btn danger grow" data-action="cm-report-undo" ${attrs}>إلغاء البلاغ</button></div>`);
    const txt = c.audio ? '🎙️ تعليق صوتي' : esc((c.text || '').slice(0, 90)) + ((c.text || '').length > 90 ? '…' : '');
    openSheet(`<h3>🚩 بلاغ عن تعليق ${esc(c.by)}</h3><p class="sub rep-q">«${txt}»</p>
      <p class="sub" style="margin-top:10px"><b>وش المشكلة؟</b> اختر السبب عشان نرسل البلاغ:</p>
      <div class="act-list">${REP_REASONS.map(r => `<button class="act" data-action="cm-report-send" data-r="${r}" ${attrs}><span>${r}</span>${icon('chevL', 'xs')}</button>`).join('')}</div>
      <button class="btn block" style="margin-top:10px" data-action="close-sheet">إلغاء — ما أبي أبلّغ</button>`);
  };
  ACTIONS['cm-report-send'] = d => {
    const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return;
    c.reported = d.r; save(); closeSheet(true); haptic(10);
    undoToast('🚩 وصلنا بلاغك — بنراجعه', () => { delete c.reported; save(); toast('ألغينا البلاغ'); }, 6000);
  };
  ACTIONS['cm-report-undo'] = d => { const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (c) { delete c.reported; save(); } closeSheet(true); toast('ألغينا البلاغ'); };

  /* 7) شاشة الترحيب: «تخطي» يوديك للتسجيل مباشرة، وفيه «حساب جديد» */
  const _obr = obRender;
  obRender = function () {
    _obr();
    const el = $('#onboard'); if (!el) return;
    if (ob.step < 3) $('.ob-top [data-action="ob-go"]', el)?.setAttribute('data-s', '5');
    if (ob.step === 3 || ob.step === 4) { const top = $('.ob-top', el); if (top && !$('.ob-skip', top)) top.insertAdjacentHTML('beforeend', `<button class="link ob-skip" data-action="ob-go" data-s="5">تخطي</button>`); }
    if (ob.step === 5) {
      const mode = ui.obMode || 'new', mid = $('.ob-mid', el);
      const h1 = $('h1', mid), p = $('p', mid);
      if (h1) h1.textContent = mode === 'new' ? 'سجّل حساب جديد — مجاناً' : 'سجّل دخولك';
      if (p) p.textContent = mode === 'new' ? 'برقم جوالك وبدون كلمة مرور: نرسل لك رمز تحقق وتختار اسمك. التسجيل يحمي الكل من الحسابات الوهمية.' : 'اكتب رقم جوالك المسجّل ونرسل لك رمز تحقق.';
      h1?.insertAdjacentHTML('beforebegin', `<div class="ob-mode"><button class="${mode === 'new' ? 'on' : ''}" data-action="ob-mode" data-v="new">🆕 حساب جديد</button><button class="${mode === 'login' ? 'on' : ''}" data-action="ob-mode" data-v="login">🔑 عندي حساب</button></div>`);
      const sub = $('form[data-form="ob-phone"] .btn.lime', el); if (sub) sub.textContent = mode === 'new' ? 'إنشاء حساب — أرسل الرمز' : 'تسجيل الدخول — أرسل الرمز';
      if (mode === 'login' && bioBtnHTML()) $('form[data-form="ob-phone"]', el)?.insertAdjacentHTML('beforebegin', bioBtnHTML() + '<div class="lg-or"><span>أو</span></div>');
    }
  };
  ACTIONS['ob-mode'] = d => { ui.obMode = d.v; haptic(5); obRender(); };
  const _oto = EXTRA_FORMS['ob-otp'];
  EXTRA_FORMS['ob-otp'] = f => {
    const loginMode = ui.obMode === 'login' && (S.account.name || USER.name);
    _oto(f);
    if (loginMode && ob.step === 7) obFinish(`حيّاك من جديد ${USER.name} 👋`);
  };

  /* 8) Face ID / البصمة: زر في نوافذ الدخول + مفتاح في الإعدادات */
  const _lp = loginPromptHTML;
  loginPromptHTML = (t, s) => { const h = _lp(t, s); const b = bioBtnHTML(); return b ? h.replace('<button class="btn lime block" data-action="login"', b + '<button class="btn lime block" data-action="login"') : h; };
  const _ols = openLinkSheet;
  openLinkSheet = function (...a) {
    _ols.apply(this, a);
    const b = bioBtnHTML(), f = $('#linkForm');
    if (b && isLoggedOut() && f && !$('.sheet .bio-btn')) f.insertAdjacentHTML('beforebegin', b + '<div class="lg-or"><span>أو</span></div>');
  };
  ACTIONS['bio-login'] = () => BIO.login();
  ACTIONS['bio-toggle'] = async (d, el) => {
    if (S.account.bio) BIO.disable(); else await BIO.enable();
    el.classList.toggle('on', !!S.account.bio); el.setAttribute('aria-checked', !!S.account.bio);
  };
  const _set = OVR_SETTINGS.render.bind(OVR_SETTINGS);
  OVR_SETTINGS.render = function (o) {
    _set(o);
    BIO.available().then(ok => {
      if (!ok || isLoggedOut()) return;
      const anchor = $('[data-action="blocked-list"]', o.el); if (!anchor || $('.bio-row', o.el)) return;
      anchor.insertAdjacentHTML('beforebegin', `<div class="set-row bio-row"><span class="si g">🔐</span><span class="sb"><b>الدخول بـ ${BIO.label()}</b><span>تدخل حسابك بوجهك أو بصمتك بدل رمز التحقق</span></span>
        <button class="switch ${S.account.bio ? 'on' : ''}" role="switch" aria-checked="${!!S.account.bio}" data-action="bio-toggle" aria-label="الدخول بـ ${BIO.label()}"></button></div>`);
    });
  };
  OVR.settings = OVR_SETTINGS;

  /* 9) الخريطة: البطاقة اللي في النص واضحة واللي حولها شفافة + موقعها على الخريطة */
  const mark = (o, sel) => {
    $$('.mpin', o.el).forEach(p => p.classList.toggle('sel', sel(p)));
    o.layer?.eachLayer?.(m => m.setZIndexOffset?.(m.getElement?.()?.querySelector('.mpin.sel') ? 1000 : 0));
  };
  const _sel = OVR.map.select.bind(OVR.map);
  OVR.map.select = (o, id, scroll) => { _sel(o, id, scroll); $('#mCar', o.el)?.classList.add('has-sel'); mark(o, p => +p.dataset.id === +id); };
  const _wsel = OVR_WMAP.select?.bind(OVR_WMAP);
  if (_wsel) OVR_WMAP.select = (o, id, scroll) => { _wsel(o, id, scroll); $('#wmCar', o.el)?.classList.add('has-sel'); mark(o, p => p.dataset.rid === String(id)); };

  /* 10) الخريطة: «ابحث في هالمنطقة» لما تحرّك الخريطة لمكان ثاني */
  const _base = OVR.map.base.bind(OVR.map);
  OVR.map.base = o => {
    const c = o.data.center; if (!c) return _base(o);
    const src = o.data.f ? applyFilters({ ...o.data.f, radius: 0, cat: null }) : active();
    return src.filter(l => haversine(c, l) <= o.data.radius);
  };
  const _filt = OVR.map.filtered.bind(OVR.map);
  OVR.map.filtered = o => { const r = _filt(o), c = o.data.center; return c ? r.sort((a, b) => haversine(c, a) - haversine(c, b)) : r; };
  const _upd = OVR.map.update.bind(OVR.map);
  OVR.map.update = (o, refit) => {
    if (o.circle && o.data.center) o.circle.setLatLng([o.data.center.lat, o.data.center.lng]);
    _upd(o, refit);
    const car = $('#mCar', o.el); if (car && !$('.mini.sel', car)) { const f = $('.mini', car); if (f) { f.classList.add('sel'); car.classList.add('has-sel'); mark(o, p => +p.dataset.id === +f.dataset.id); } }
  };
  const _mr = OVR.map.render.bind(OVR.map);
  OVR.map.render = o => {
    _mr(o);
    $('.map-float', o.el)?.insertAdjacentHTML('beforeend', `<button class="area-btn" data-action="map-area" hidden>${icon('search', 'xs')} ابحث في هالمنطقة</button>`);
    const watch = () => {
      if (!o.map) return;
      o.map.on('moveend', () => {
        const btn = $('.area-btn', o.el); if (!btn || !o.map) return;
        const c = o.map.getCenter(), ref = o.data.center || here();
        btn.hidden = haversine(ref, { lat: c.lat, lng: c.lng }) < Math.max(1.5, o.data.radius * 0.45);
      });
    };
    if (o.map) watch(); else setTimeout(watch, 600);
  };
  ACTIONS['map-area'] = () => {
    const o = curOv('map'); if (!o?.map) return;
    const c = o.map.getCenter(); o.data.center = { lat: c.lat, lng: c.lng };
    o.lastKey = null; OVR.map.update(o, false); haptic(8);
    $('.area-btn', o.el).hidden = true;
    const n = OVR.map.filtered(o).length;
    toast(n ? `🔍 لقينا ${n} إعلان هنا` : 'ما فيه إعلانات في هالمنطقة — جرّب توسّع النطاق');
  };
  // «موقعي» يرجّع البحث حولك
  const _loc = ACTIONS['map-locate'];
  ACTIONS['map-locate'] = (d, el) => { const o = curOv('map'); if (o?.data.center && !el.classList.contains('on')) { o.data.center = null; o.lastKey = null; OVR.map.update(o, false); } _loc(d, el); };
});
FAQ.unshift(['هل سوق مجاني؟ وهل تاخذون عمولة؟', 'سوق مجاني بالكامل حالياً خلال فترة الإطلاق، وما ناخذ أي عمولة. دورنا نعرض الإعلانات ونسهّل التواصل المباشر بينك وبين البائع أو المشتري — ما نستلم فلوس ولا نتوسط في الدفع ولا نضمن التعاملات، فعاين قبل ما تدفع.']);

/* ───────── v5.8 الخريطة: بطاقات أنيقة تتوسّط، ضغطة توسّط وضغطتين تفتح، والإعلانات تتحدّث تلقائياً مع التنقل ───────── */
function mapCardHTML(l) {
  return `<button class="card mini mcard" data-action="open" data-id="${l.id}">
    <span class="mc-img">${mediaHTML(l, '')}</span>
    <span class="mc-b"><b class="mc-t">${esc(l.title)}</b><span class="mc-p num">${fmt(l.price)} <small>${SAR}</small></span>
    <span class="mc-m">${icon('pin', 'xs')} ${esc(l.hood)} · <span class="num">${kmTxt(l)}</span> كم</span></span></button>`;
}
// الضغطة على بطاقة جانبية: نجيبها للنص بدل ما نفتحها
function centerFirstTap(car, o, sel, pick) {
  if (!car || car.dataset.tap) return; car.dataset.tap = '1';
  car.addEventListener('click', e => {
    const c = e.target.closest(pick); if (!c || c.classList.contains('sel')) return;
    e.preventDefault(); e.stopPropagation(); sel(o, c.dataset.id); haptic(5);
  }, true);
}
window.addEventListener('DOMContentLoaded', () => {
  const M = OVR.map;

  // المنطقة الظاهرة بالخريطة بدل النطاق حول حيّك — لما تحرّك الخريطة بنفسك
  const _base = M.base;
  M.base = o => {
    const v = o.data.view; if (!v) return _base(o);
    const src = o.data.f ? applyFilters({ ...o.data.f, radius: 0, cat: null }) : active();
    return src.filter(l => v.contains([l.lat, l.lng]));
  };

  const _upd = M.update;
  M.update = (o, refit) => {
    _upd(o, refit);
    const car = $('#mCar', o.el); if (!car) return;
    if ($('.mini:not(.mcard)', car)) {
      const res = M.filtered(o), sel = $('.mini.sel', car)?.dataset.id;
      car.innerHTML = res.map(mapCardHTML).join('') || `<div class="empty mc-empty">${o.data.view ? 'ما فيه إعلانات في هالمنطقة — حرّك الخريطة أو صغّرها' : `ما فيه إعلانات خلال ${o.data.radius} كم — وسّع النطاق`}</div>`;
      const first = (sel && $(`.mini[data-id="${sel}"]`, car)) || $('.mini', car);
      if (first) { first.classList.add('sel'); car.classList.add('has-sel'); $$('.mpin', o.el).forEach(p => p.classList.toggle('sel', p.dataset.id === first.dataset.id)); }
      car.scrollLeft = 0;
    }
    if (o.data.view) {
      $('#mVal', o.el).textContent = 'المنطقة الظاهرة';
      o.circle?.setStyle({ opacity: 0, fillOpacity: 0 });
    } else o.circle?.setStyle({ opacity: 1, fillOpacity: .1 });
    centerFirstTap(car, o, (x, id) => M.select(x, +id, true), '.mini');
  };

  const _sel = M.select;
  M.select = (o, id, scroll) => { o.userMove = false; _sel(o, id, scroll); };

  const _rnd = M.render;
  M.render = o => {
    _rnd(o);
    $('.area-btn', o.el)?.remove();
    $('#mRange', o.el)?.addEventListener('input', () => { if (o.data.view) { o.data.view = null; o.data.center = null; o.lastKey = null; } });
    const hook = () => {
      if (!o.map) return;
      const el = $('.map-el', o.el);
      ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, () => { o.userMove = true; }, { passive: true }));
      o.map.on('moveend', () => {
        if (!o.userMove || !o.map) return;
        o.userMove = false;
        clearTimeout(o.mvT);
        o.mvT = setTimeout(() => {
          if (!o.map) return;
          const b = o.map.getBounds(), c = o.map.getCenter();
          o.data.view = b; o.data.center = { lat: c.lat, lng: c.lng }; o.lastKey = null;
          M.update(o, false);
        }, 250);
      });
    };
    if (o.map) hook(); else setTimeout(hook, 600);
  };

  // «موقعي» يرجّع البحث حولك بالنطاق
  const _loc = ACTIONS['map-locate'];
  ACTIONS['map-locate'] = (d, el) => { const o = curOv('map'); if (o && (o.data.view || o.data.center)) { o.data.view = null; o.data.center = null; o.lastKey = null; M.update(o, false); } _loc(d, el); };

  // خريطة مطلوب: نفس فكرة الضغطة الأولى توسّط
  const _wupd = OVR_WMAP.update;
  OVR_WMAP.update = o => {
    _wupd(o);
    const car = $('#wmCar', o.el); if (!car) return;
    if (!$('.wanted.sel', car)) { const f = $('.wanted[data-id]', car); if (f) { f.classList.add('sel'); car.classList.add('has-sel'); } }
    car.classList.add('mc-snap');
    centerFirstTap(car, o, (x, id) => OVR_WMAP.select(x, id, true), '.wanted[data-id]');
  };
});
// خريطة مطلوب: الطلبات تتحدّث تلقائياً حسب المنطقة اللي تحرّك لها
window.addEventListener('DOMContentLoaded', () => {
  const WM = OVR_WMAP, _list = WM.list;
  WM.list = o => { const v = o.data.view, r = _list(o); return v ? r.filter(x => { const p = reqSpot(x); return v.contains([p.lat, p.lng]); }) : r; };
  const _sel = WM.select;
  WM.select = (o, id, scroll) => { o.userMove = false; _sel(o, id, scroll); };
  const _rnd = WM.render;
  WM.render = o => {
    _rnd(o);
    const hook = () => {
      if (!o.map) return;
      const el = $('.map-el', o.el);
      ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, () => { o.userMove = true; }, { passive: true }));
      o.map.on('moveend', () => {
        if (!o.userMove || !o.map) return;
        o.userMove = false; clearTimeout(o.mvT);
        o.mvT = setTimeout(() => { if (!o.map) return; o.data.view = o.map.getBounds(); $('#wmCar', o.el)?.classList.remove('has-sel'); WM.update(o); const car = $('#wmCar', o.el); if (car) car.scrollLeft = 0; }, 250);
      });
    };
    if (o.map) hook(); else setTimeout(hook, 900);
  };
  const _wloc = ACTIONS['wm-locate'];
  ACTIONS['wm-locate'] = (d, el) => { const o = curOv('wmap'); if (o?.data.view) { o.data.view = null; WM.update(o); } _wloc(d, el); };
});

/* ───────── v5.9 خريطة الرئيسية: بدل شريط «نطاق البحث» رسالة الخصوصية نفسها حقت خريطة مطلوب ───────── */
// النطاق صار ما له داعي — الإعلانات تتحدّث تلقائياً على حسب المنطقة الظاهرة في الخريطة
window.addEventListener('DOMContentLoaded', () => {
  const r0 = OVR.map.render;
  OVR.map.render = function (o) {
    r0.call(this, o);
    const top = $('.map-top', o.el);
    if (top && !$('.wm-note', o.el)) {
      top.hidden = true; // نخليه مخفي بدل ما نشيله، لأن بقية كود الخريطة يقرأ منه
      ($('#mCats', o.el) || top).insertAdjacentHTML('afterend', `<div class="wm-note">${icon('shield', 'xs')} المواقع تقريبية على مستوى الحي — ما نعرض مكان أحد بالضبط</div>`);
    }
  };
});

/* v6.0 — «مطلوب» صار تبويب ثابت في الشريط السفلي بدل المساعد.
   المساعد ما راح: ينفتح من زر ✨ في خانة البحث بالرئيسية (وبالأوامر الصوتية زي قبل). */
window.addEventListener('DOMContentLoaded', () => {
  TABS[1] = 'wanted';
  const tb = $('.tabbar .tab[data-tab="assistant"]');
  if (tb) { tb.dataset.tab = 'wanted'; tb.innerHTML = `<span class="ti">${icon('hand')}</span><span>مطلوب</span>`; }

  ui.wTab = { data: { f: 'all' }, el: null };
  const wTabO = () => { ui.wTab.el = baseEl(); return ui.wTab; };
  function wNearHTML() {
    const open = (S.buyerRadars || []).filter(r => !r.done), d = open.map(reqDist), n5 = d.filter(x => x <= 5).length, nearest = d.length ? Math.min(...d) : 0;
    const sub = n5 ? `${n5} طلب خلال 5 كم من حي ${S.hood}` : open.length ? `${open.length} طلب حولك · أقربها على بعد ${Math.max(1, Math.round(nearest))} كم` : `ما فيه طلبات حولك للحين`;
    return `<button class="near wt-near" data-action="wmap"><span class="near-ico">${icon("map", "sm")}</span><span><b>الطلبات القريبة على الخريطة</b><span>${sub}</span></span><span class="go">${icon("chevL", "sm")}</span></button>`;
  }
  function renderWantedTab() {
    const n = (S.buyerRadars || []).filter(r => !r.done).length;
    baseEl().innerHTML = `
      ${appbarHTML('مطلوب')}
      <div class="big-title wt-title"><div><h1>مطلوب</h1><p>ناس يدوّرون على أغراض أو خدمات، إذا عندك رد عليهم مباشرة</p></div>
</div>
      <button class="wt-new" data-action="req-new"><span class="wt-plus">${icon('plus', 'sm')}</span><span><b>اطلب شي تبيه</b><small>اكتب وش تدور عليه، والبائعين يجونك بعروضهم</small></span></button>
      ${wNearHTML()}
      <div id="wlBody">${wantedListBody(wTabO())}</div>`;
  }
  const repaintW = () => {
    if (ui.tab !== 'wanted' || stack.length) return;
    const b = $('#wlBody', baseEl()); if (!b) return;
    const cx = $('.w-cats', baseEl())?.scrollLeft || 0;
    b.innerHTML = wantedListBody(wTabO());
    const c = $('.w-cats', baseEl()); if (c) c.scrollLeft = cx;
  };

  const _rt = renderTab;
  renderTab = function (enter = false) {
    if (ui.tab !== 'wanted') return _rt(enter);
    const scr = baseEl(), top = scr.scrollTop;
    ui.animate = enter;
    renderWantedTab();
    scr.classList.toggle('screen-enter', enter);
    if (!enter) scr.scrollTop = top;
    layoutSegs(scr);
    $('.tab-dot').hidden = !S.convos.reduce((a, c) => a + (c.unread || 0), 0);
    ui.animate = false;
  };
  // المساعد ما له زر تحت: المؤشر يختفي وهو مفتوح
  const _ink = inkTo;
  inkTo = function (idx, instant) {
    const el = $('.tab-ink');
    if (idx < 0) { el.style.opacity = '0'; return; }
    el.style.opacity = ''; return _ink(idx, instant);
  };

  // فلاتر صفحة مطلوب تشتغل في التبويب كمان
  ['w-sort-set', 'w-reset', 'w-today', 'w-view'].forEach(k => {
    const f = ACTIONS[k]; if (!f) return;
    ACTIONS[k] = d => { const r = f(d); if (!wlO()) { if (k === 'w-reset') ui.wTab.data.f = 'all'; repaintW(); } return r; };
  });
  const _wc = ACTIONS['wanted-cat'];
  ACTIONS['wanted-cat'] = d => { if (wlO()) return _wc(d); ui.wTab.data.f = d.v; haptic(5); repaintW(); };

  // زر ✨ للمساعد في خانة البحث بالرئيسية
  ACTIONS['open-assistant'] = () => setTab('assistant');
  const _rh = renderHome;
  renderHome = function () {
    _rh.apply(this, arguments);
    const s = $('.search.fake', baseEl());
    const ph = s && $('.sph', s); if (ph) ph.textContent = 'ابحث في سوق';
    if (s && !$('.as-open', s)) s.insertAdjacentHTML('beforeend', `<button class="as-open" data-action="open-assistant" aria-label="المساعد الذكي">${icon('spark', 'sm')}<span>المساعد</span></button>`);
  };
  const _ra = renderAssistant;
  renderAssistant = function () {
    _ra.apply(this, arguments);
    const h = $('.big-title', baseEl());
    if (h && !$('.as-back', h)) h.insertAdjacentHTML('afterbegin', `<button class="as-back" data-action="tab" data-tab="home">${icon('back', 'xs')} الرئيسية</button>`);
  };

  if (ui.tab === 'assistant') setTab('home');
  else { inkTo(TABS.indexOf(ui.tab), true); if (ui.tab === 'home' && !stack.length) renderTab(); }
});

/* v6.1 — أيقونة «مطلوب» (مكبّر صوت: «أعلن وش تبي») */
ICONS.wanted = '<path d="M3 10.5v3a1 1 0 0 0 1 1h2.5L15 19V5L6.5 9.5H4a1 1 0 0 0-1 1z"/><path d="M7 14.5 8.2 20h3l-1.1-4.6"/><path d="M18.5 9.2a3.6 3.6 0 0 1 0 5.6"/>';
window.addEventListener('DOMContentLoaded', () => {
  const tb = $('.tabbar .tab[data-tab="wanted"] .ti'); if (tb) tb.innerHTML = icon('wanted');
});

/* v6.1 — الأعداد الكبيرة داخل أزرار الأقسام تنختصر: 1250 → 1.2K، 15000 → 15K (نفس أسلوب الخريطة) */
(() => {
  const compactN = n => n >= 1e4 ? Math.floor(n / 1e3) + 'K' : (Math.floor(n / 100) / 10).toString().replace(/\.0$/, '') + 'K';
  const fix = root => root?.querySelectorAll?.('.chip .cnt').forEach(e => {
    const t = e.textContent; if (/K/.test(t)) return;
    const n = +t.replace(/[^\d]/g, ''); if (n >= 1000) { e.title = n.toLocaleString('en'); e.textContent = compactN(n); }
  });
  window.addEventListener('DOMContentLoaded', () => {
    fix(document.body);
    new MutationObserver(ms => { for (const m of ms) { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; fix(el?.closest?.('.chips') || el); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();

/* v6.1 — خريطة «مطلوب»: حركة أنعم
   - الضغط على طلب ما يقفز بالتكبير (يحافظ على تكبيرك، وأقل شي 12)
   - التمرير البرمجي للبطاقات ما يرجّع يختار طلب ثاني (كان يحرّك الخريطة مرتين)
   - التحديث التلقائي ما يرجّعك للعرض الكامل وأنت تتحرك في الخريطة */
window.addEventListener('DOMContentLoaded', () => {
  const W = OVR_WMAP;
  const _fit = W.fit, _upd = W.update;
  W.update = function (o) {
    const key = o.data.f;
    o._noFit = o._fitKey === key;
    const car = $("#wmCar", o.el), sx = car?.scrollLeft || 0; o._lock = Date.now() + 700;
    _upd.call(this, o);
    if (car && o._fitKey === key) car.scrollLeft = sx;
    o._noFit = false; o._fitKey = key;
    if (!$('#wmCar', o.el)?.classList.contains('has-sel')) o._selId = null;
    if (o._selId) { $$('.mpin[data-rid]', o.el).forEach(p => p.classList.toggle('sel', p.dataset.rid === o._selId)); $$('#wmCar .wanted', o.el).forEach(c => c.classList.toggle('sel', c.dataset.id === o._selId)); }
  };
  W.fit = function (o) { if (o._noFit) return; return _fit.call(this, o); };
  W.select = function (o, id, tap) {
    if (!tap && (Date.now() < (o._lock || 0) || o._selId === id)) return;
    o._selId = id; o.userMove = false;
    $("#wmCar", o.el)?.classList.add("has-sel");
    o.layer?.eachLayer?.(m => m.setZIndexOffset?.(m.getElement?.()?.querySelector(".mpin")?.dataset.rid === id ? 1000 : 0));
    if (tap) o._lock = Date.now() + 900;
    $$('.mpin[data-rid]', o.el).forEach(p => p.classList.toggle('sel', p.dataset.rid === id));
    $$('#wmCar .wanted', o.el).forEach(c => c.classList.toggle('sel', c.dataset.id === id));
    const card = $(`#wmCar .wanted[data-id="${id}"]`, o.el), car = $('#wmCar', o.el);
    if (tap && card && car) car.scrollTo({ left: card.offsetLeft - (car.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
    const r = reqById(id);
    if (o.map && r) {
      const h = $('#wmSheet', o.el)?.offsetHeight || 0, z = Math.max(o.map.getZoom(), 12), p = reqSpot(r);
      o.map.setView(o.map.unproject(o.map.project([p.lat, p.lng], z).add([0, h / 2 - 30]), z), z, { animate: true, duration: 0.45 });
    }
  };
});
