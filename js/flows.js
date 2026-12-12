/* =========================================================
   v3.9 — تدفقات أوضح وأأمن:
   مراجعة قبل النشر، تأكيد للأزرار المهمة، تعديل الإعلان بعد النشر،
   شاشة «تم البيع» مع حاسبة العمولة
   ========================================================= */

/* ── نافذة تأكيد عامة ── */
let CF_FN = null;
function confirmSheet(title, sub, yes, fn, danger = true) {
  CF_FN = fn;
  openSheet(`<div class="cf-sh"><h3>${title}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}
    <div class="f-actions"><button class="btn" data-action="close-sheet">تراجع</button><button class="btn ${danger ? 'danger' : 'lime'} grow" data-action="cf-yes">${yes}</button></div></div>`);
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
      ${(() => { const m = estimateMarket(d.title, d.cat, d.condition); if (!m) return ''; const [a, b] = fairRange(m); return row('السعر العادل', `<span class="num">${fmt(a)} – ${fmt(b)}</span> ر.س`); })()}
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
  };
  clearStack(); setTab('add');
  baseEl().scrollTop = 0;
}
function saveEdit(d) {
  const l = findL(d.editId); if (!l) { ui.draft = null; return renderAdd(); }
  let minOffer = null;
  if (d.priceType === 'negotiable') {
    minOffer = d.minOffer ? +d.minOffer : Math.round(d.price * 0.9);
    if (minOffer > d.price) return toast('أقل سوم لازم يكون أقل من السعر');
  }
  const oldPrice = l.price;
  Object.assign(l, {
    title: d.title.trim(), cat: d.cat, price: +d.price, priceType: d.priceType, minOffer, condition: d.condition || l.condition,
    desc: d.desc?.trim() || d.title.trim(), photos: d.photos.slice(), showPhone: d.showPhone !== false,
    origPrice: +d.origPrice > d.price ? +d.origPrice : null, editedAt: Date.now(),
  });
  if (d.hood && d.hood !== l.hood && HOODS[d.hood]) { const c = HOODS[d.hood]; l.hood = d.hood; l.lat = c.lat + (Math.random() - 0.5) * 0.02; l.lng = c.lng + (Math.random() - 0.5) * 0.02; }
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
      if (!d.price || d.price <= 0) return openFieldEditor('price');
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
    if (l?.mine && l.status === 'active') { const fv = $('#dHead .ibtn.fav', o.el); if (fv) fv.outerHTML = `<button class="ibtn edit-h" data-action="l-edit" data-id="${l.id}" aria-label="تعديل الإعلان" title="تعديل الإعلان">${icon('edit', 'sm')}</button>`; }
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
    'cf-yes': () => { const f = CF_FN; CF_FN = null; closeSheet(true); if (f) setTimeout(f, 60); },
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
    ['البائع', l => `${esc(l.seller.name)}<br><small>⭐ ${l.seller.rating}</small>`, wRate],
    ['السوم', l => l.priceType === 'negotiable' ? 'يقبل السوم' : 'سعر نهائي'],
    ['متوفر اليوم', l => isConfirmed(l) ? '✓' : '—'],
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
