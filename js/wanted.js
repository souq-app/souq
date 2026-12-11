/* =========================================================
   v3.0 — «مطلوب»: تجربة كاملة للي يطلب واللي يرد عليه
   - طلب غرض أو خدمة، بتفاصيل وصورة وميزانية ومكان وطرق تواصل
   - صفحة تفاصيل الطلب + خريطة تقريبية + صاحب الطلب
   - تقديم عرض بدون ما تحتاج إعلان (أو أرفق إعلانك)
   - تواصل مباشر: محادثة / اتصال / واتساب حسب اختيار صاحب الطلب
   - الطلبات على الخريطة، وإدارة «طلباتي» والعروض اللي وصلتني
   ========================================================= */
const SVC_CATS = [
  ['plumb', 'سباكة', '🔧'], ['elec', 'كهرباء', '💡'], ['ac', 'مكيفات', '❄️'], ['move', 'نقل عفش', '🚚'],
  ['repair', 'صيانة أجهزة', '🛠️'], ['clean', 'تنظيف', '🧽'], ['tutor', 'تدريس', '📚'], ['other', 'خدمة ثانية', '✨'],
];
const svcCat = k => SVC_CATS.find(x => x[0] === k) || SVC_CATS.at(-1);
const URGENCY = [['today', 'اليوم ⚡'], ['week', 'هالأسبوع'], ['any', 'مو مستعجل']];
const urgLabel = k => (URGENCY.find(x => x[0] === k) || URGENCY[2])[1];
const COND_REQ = { any: 'أي حالة', used: 'مستعمل نظيف', new: 'جديد' };
const REQ_NAMES = { b1: 'سعود', b2: 'أم فيصل', b3: 'ماجد', b4: 'ريم', b5: 'عبدالله', b6: 'خالد', b7: 'نورة', b8: 'فهد', b9: 'تركي' };
const SEED_SERVICES = [
  { id: 's1', type: 'service', scat: 'plumb', item: 'سبّاك لتسريب تحت مغسلة المطبخ', name: 'أبو ناصر', hoodName: 'العقيق', maxPrice: 250, urgency: 'today', note: 'التسريب بسيط بس يبي له قطعة جديدة على الأغلب. أكون بالبيت بعد العصر.', call: true, wa: true },
  { id: 's2', type: 'service', scat: 'move', item: 'نقل عفش شقة 3 غرف', name: 'هيفاء', hoodName: 'النرجس', maxPrice: 1500, urgency: 'week', note: 'من النرجس إلى الياسمين، الدور الثاني بدون مصعد. أبي فك وتركيب.', call: false, wa: true },
  { id: 's3', type: 'service', scat: 'repair', item: 'تبديل شاشة آيفون 13', name: 'بدر', hoodName: 'الملقا', maxPrice: 600, urgency: 'week', note: 'الشاشة مكسورة واللمس شغال. أفضّل شاشة أصلية مع ضمان.', call: true, wa: false },
  { id: 's4', type: 'service', scat: 'tutor', item: 'مدرّس رياضيات ثالث متوسط', name: 'أم سلطان', hoodName: 'الياسمين', maxPrice: 150, urgency: 'any', note: 'حصتين بالأسبوع، بالبيت أو أونلاين. السعر للحصة.', call: false, wa: true },
];
function migrateV8(S) {
  if (S.v8) return;
  S.buyerRadars = S.buyerRadars || [];
  SEED_SERVICES.forEach(s => {
    if (S.buyerRadars.some(r => r.id === s.id)) return;
    S.buyerRadars.push({ ...s, buyer: `${s.name} في حي ${s.hoodName}`, cat: '', keywords: [], hood: 'أي حي' });
  });
  S.buyerRadars.forEach(r => {
    const h = hashStr(r.id), hood = wantedHood(r) || r.hoodName || 'العقيق', c = HOODS[hood] || HOODS['العقيق'];
    r.type = r.type || 'item';
    r.name = r.name || REQ_NAMES[r.id] || 'مشتري';
    r.hoodName = hood;
    r.lat = r.lat ?? c.lat + ((h % 100) - 50) / 9000; r.lng = r.lng ?? c.lng + (((h >> 3) % 100) - 50) / 9000;
    r.urgency = r.urgency || ['today', 'week', 'any'][h % 3];
    r.cond = r.cond || (r.type === 'item' ? ['any', 'used', 'new'][h % 3] : '');
    r.call = r.call ?? h % 2 === 0; r.wa = r.wa ?? true;
    r.rating = r.rating || (4.3 + (h % 7) / 10).toFixed(1);
    r.days = r.days || 14;
    r.createdAt = r.createdAt || Date.now() - (2 + h % 70) * 3600e3;
    r.offers = r.offers ?? h % 4;
    r.responses = r.responses || [];
  });
  S.v8 = true;
}
const reqIco = r => r.type === 'service' ? `<span class="emo">${svcCat(r.scat)[2]}</span>` : icon(CAT_ICON[r.cat] || 'tag', 'sm');
const reqCatName = r => r.type === 'service' ? svcCat(r.scat)[1] : (r.cat ? catById(r.cat).name : 'غرض');
const reqDist = r => r.lat ? haversine(here(), r) : 0;
const reqBudget = r => r.maxPrice ? `حتى ${fmt(r.maxPrice)} ر.س` : 'على حسب العرض';
const reqMine = r => !!r.mine;
const reqById = id => (S.buyerRadars || []).find(x => x.id === id);
const kmOf = d => d < 10 ? d.toFixed(1) : String(Math.round(d));
const reqPhone = r => '05' + String(10000000 + hashStr(r.id + r.name) % 89999999).slice(0, 8);

/* ── بطاقات الرئيسية ── */
function wantedCardHTML(r) {
  const m = r.type === 'item' && wantedMine(r), sent = r.sentBy?.includes(USER.name);
  return `<div class="wanted" data-action="req-open" data-id="${r.id}" role="button" tabindex="0">
    <div class="w-top"><span class="w-ico">${reqIco(r)}</span><span class="w-type ${r.type}">${r.type === 'service' ? 'خدمة' : 'غرض'}</span></div>
    <b class="w-item">${esc(r.item)}</b>
    <span class="w-max num">${reqBudget(r)}</span>
    <span class="w-by">${icon('pin', 'xs')} ${esc(r.hoodName)} · <span class="num">${kmOf(reqDist(r))}</span> كم</span>
    <span class="w-offers">${r.urgency === 'today' ? '⚡ يبيه اليوم' : timeAgo(r.createdAt)}${m && !sent ? ' · 🎯 يطابق إعلانك' : ''}</span>
    ${reqMine(r) ? `<span class="btn sm">طلبك · ${r.responses.length} عروض</span>` : `<button class="btn ${sent ? '' : 'lime'} sm" data-action="req-offer" data-id="${r.id}">${sent ? '✓ أرسلت عرض' : r.type === 'service' ? 'أقدر أخدمه' : 'عندي واحد'}</button>`}
  </div>`;
}
function wantedHTML() {
  const list = (S.buyerRadars || []).filter(r => !r.done).sort((a, b) => b.createdAt - a.createdAt);
  return `<div class="sec"><h2>مطلوب</h2><div class="sec-acts"><button class="c link pad" data-action="wmap">${icon('map', 'xs')} الخريطة</button><button class="c link pad" data-action="wanted-all">عرض الكل (${list.length}) ${icon('chevL', 'xs')}</button></div></div>
    <div class="hs wanted-row">
      <button class="wanted w-add" data-action="req-new"><span class="w-ico">${icon('plus', 'sm')}</span><b>اطلب شي</b><span>غرض تبي تشتريه أو خدمة تحتاجها — وخلّ الناس يجونك</span></button>
      ${list.slice(0, 8).map(wantedCardHTML).join('')}
    </div>`;
}
const reqPass = (r, f) => f === 'all' || (f === 'item' && r.type === 'item') || (f === 'service' && r.type === 'service') || r.cat === f || r.scat === f;
function wantedAllHTML(f = 'all') {
  const all = (S.buyerRadars || []).filter(r => !r.done).sort((a, b) => b.createdAt - a.createdAt);
  const list = all.filter(r => reqPass(r, f));
  const chips = [['all', 'الكل'], ['item', '🛍️ أغراض'], ['service', '🛠️ خدمات'], ...CATS.map(c => [c.id, c.name]), ...SVC_CATS.map(s => [s[0], `${s[2]} ${s[1]}`])];
  return `<h3>مطلوب</h3><p class="sub">ناس يدوّرون على أغراض أو يحتاجون خدمات — إذا عندك، رد عليهم مباشرة.</p>
    <div class="w-tools"><button class="w-cta" data-action="req-new">${icon('plus', 'sm')}<span><b>اطلب شي</b><small>غرض أو خدمة</small></span></button><button class="w-cta map" data-action="wmap">${icon('map', 'sm')}<span><b>الخريطة</b><small>الطلبات حولك</small></span></button></div>
    <div class="chips w-cats">${chips.map(([id, n]) => { const k = all.filter(r => reqPass(r, id)).length; return k || id === f ? `<button class="chip sm ${f === id ? 'on' : ''}" data-action="wanted-cat" data-v="${id}">${n} <span class="cnt num">${k}</span></button>` : ''; }).join('')}</div>
    <div class="w-list">${list.length ? list.map(r => `<div class="w-row" data-action="req-open" data-id="${r.id}" role="button"><span class="w-ico">${reqIco(r)}</span>
        <div class="w-rb"><b>${esc(r.item)}</b><span class="num">${reqBudget(r)} · ${esc(r.hoodName)} · ${kmOf(reqDist(r))} كم</span><span>${r.urgency === 'today' ? '⚡ يبيه اليوم · ' : ''}${timeAgo(r.createdAt)} · ${(r.offers || 0) + r.responses.length} ردود</span></div>
        ${icon('chevL', 'xs')}</div>`).join('') : '<div class="empty">ما فيه طلبات هنا حالياً</div>'}</div>`;
}

/* ── صفحة تفاصيل الطلب ── */
const OVR_WANTED = {
  refresh(o) { this.render(o); },
  render(o) {
    const r = reqById(o.data.id);
    if (!r) { o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>الطلب</h2></div><div class="empty">الطلب انحذف أو انتهى</div>`; return; }
    const y = $('.scroll', o.el)?.scrollTop || 0, mine = reqMine(r), d = reqDist(r);
    const left = Math.max(0, Math.ceil((r.createdAt + r.days * 864e5 - Date.now()) / 864e5));
    const spec = (k, v) => `<div class="spec"><span>${k}</span><b>${v}</b></div>`;
    const resp = [...r.responses].sort((a, b) => b.t - a.t);
    const sent = r.sentBy?.includes(USER.name);
    o.el.innerHTML = `
      <div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>${r.type === 'service' ? 'طلب خدمة' : 'طلب شراء'}</h2>
        <button class="ibtn" data-action="req-share" data-id="${r.id}" aria-label="مشاركة">${icon('share', 'sm')}</button>
        ${mine ? '' : `<button class="ibtn" data-action="report" data-seller="${esc(r.name)}" aria-label="بلاغ">${icon('flag', 'sm')}</button>`}</div>
      <div class="scroll"><div class="d-body rq-body">
        <div class="rq-tags"><span class="w-type ${r.type}">${r.type === 'service' ? '🛠️ خدمة' : '🛍️ غرض'}</span><span class="rq-cat">${reqCatName(r)}</span>${r.done ? '<span class="pill ok">✓ مغلق</span>' : r.urgency === 'today' ? '<span class="pill hot">⚡ يبيه اليوم</span>' : ''}</div>
        <h1 class="d-title">${esc(r.item)}</h1>
        <div class="d-price num">${reqBudget(r)}</div>
        <div class="d-sub"><span>${icon('pin', 'xs')} حي ${esc(r.hoodName)} · <b class="num">${kmOf(d)} كم</b></span><span>${icon('clock', 'xs')} ${timeAgo(r.createdAt)}</span><span>💬 <b class="num">${(r.offers || 0) + resp.length}</b> ردود</span></div>
        ${r.photo ? `<img class="rq-photo" src="${r.photo}" alt="">` : ''}
        ${r.note ? `<div class="d-sec"><h3>التفاصيل</h3><p class="d-desc">${esc(r.note)}</p></div>` : ''}
        <div class="d-sec"><h3>معلومات الطلب</h3><div class="specs">
          ${spec('الميزانية', reqBudget(r))}
          ${r.type === 'item' ? spec('الحالة المطلوبة', COND_REQ[r.cond] || 'أي حالة') : ''}
          ${spec('متى يحتاجه', urgLabel(r.urgency))}
          ${spec('التواصل', ['💬 محادثة', r.call ? '📞 اتصال' : '', r.wa ? '🟢 واتساب' : ''].filter(Boolean).join(' · '))}
          ${spec('ينتهي الطلب', r.done ? 'مغلق' : `بعد ${left} يوم`)}
        </div></div>
        <div class="d-sec"><h3>الموقع التقريبي</h3><div class="rq-map" id="rqMap-${r.id}" dir="ltr"></div>
          <button class="btn block outline" style="margin-top:10px" data-action="wmap" data-focus="${r.id}">${icon('map', 'sm')} شوف الطلبات حوله على الخريطة</button>
          <p class="f-note" style="margin:8px 0 0">${icon('shield', 'xs')} الدائرة تقريبية لحماية خصوصية صاحب الطلب</p></div>
        ${mine ? '' : `<div class="d-sec"><h3>صاحب الطلب</h3><div class="seller slim tap" data-action="seller" data-name="${esc(r.name)}" role="button" tabindex="0">${avaHTML(r.name, '', true)}<div class="seller-b"><b>${esc(r.name)} <span class="verified-i">${icon('badge', 'xs')}</span></b><span>⭐ ${r.rating} · جوال موثّق</span></div>${icon('chevL', 'xs')}</div></div>`}
        ${mine ? `<div class="d-sec"><h3>العروض اللي وصلتك <span class="c num">${resp.length}</span></h3>${resp.length ? resp.map(x => `<div class="rq-off">
            ${avaHTML(x.by, 'sm')}<div class="rq-ob"><b>${esc(x.by)}</b><span class="num">${x.price ? `${fmt(x.price)} ر.س` : 'بدون سعر'} · ${timeAgo(x.t)}</span>${x.note ? `<p>${esc(x.note)}</p>` : ''}${x.listingId ? `<button class="link sm" data-action="open" data-id="${x.listingId}">عرض الإعلان المرفق</button>` : ''}</div>
            <button class="btn lime sm" data-action="req-chat" data-id="${r.id}" data-name="${esc(x.by)}">${icon('chat', 'xs')} رد</button></div>`).join('') : '<div class="empty" style="padding:14px 0">لسا ما وصلك عرض — بنبلغك أول ما يوصل 🔔</div>'}</div>` : ''}
        <div class="d-sec"><div class="tips-box">${icon('shield', 'sm')}<div><b>نصائح للأمان</b><span>عاين قبل تدفع، ولا تحوّل عربون لأحد ما تعرفه، وخلّ التواصل داخل التطبيق قدر الإمكان.</span></div></div></div>
        <div style="height:110px"></div>
      </div></div>
      <div class="rq-bar">${mine ? (r.done ? `<button class="btn lime grow" data-action="req-reopen" data-id="${r.id}">↺ إعادة نشر الطلب</button>`
        : `<button class="btn" data-action="req-edit" data-id="${r.id}">${icon('type', 'sm')} تعديل</button><button class="btn lime grow" data-action="req-done" data-id="${r.id}">✓ حصّلت اللي أبيه</button>`)
        : `<button class="ibtn big" data-action="req-chat" data-id="${r.id}" aria-label="محادثة">${icon('chat', 'sm')}</button>
           ${r.call ? `<a class="ibtn big" href="tel:${reqPhone(r)}" aria-label="اتصال">${icon('phone', 'sm')}</a>` : ''}
           ${r.wa ? `<a class="ibtn big wa" href="https://wa.me/966${reqPhone(r).slice(1)}?text=${encodeURIComponent('السلام عليكم، شفت طلبك «' + r.item + '» في سوق')}" target="_blank" rel="noopener" aria-label="واتساب">${icon('wa', 'sm')}</a>` : ''}
           <button class="btn lime grow" data-action="req-offer" data-id="${r.id}">${sent ? '✓ أرسلت عرض — أرسل ثاني' : r.type === 'service' ? '🛠️ قدّم عرضك' : '🛍️ عندي — قدّم عرض'}</button>`}</div>`;
    $('.scroll', o.el).scrollTop = y;
    this.mapInit(o, r);
  },
  mapInit(o, r) {
    o.destroy?.();
    const el = $(`#rqMap-${r.id}`, o.el); if (!el) return;
    if (!window.L) { el.innerHTML = '<div class="fake-map"><div class="fake-ring" style="left:50%;top:50%;width:120px;height:120px"></div></div>'; return; }
    try {
      const map = L.map(el, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false }).setView([r.lat, r.lng], 14);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      L.circle([r.lat, r.lng], { radius: 600, color: '#d4f53c', weight: 2, fillColor: '#d4f53c', fillOpacity: .18 }).addTo(map);
      o.destroy = () => { try { map.remove(); } catch { } o.destroy = null; };
      setTimeout(() => map.invalidateSize(), 450);
    } catch { }
  },
};

/* ── تقديم عرض (بإعلان أو بدون) ── */
function openReqOffer(r) {
  if (requireLogin('عشان ترد على الطلب')) return;
  const mineL = S.listings.filter(l => l.mine && l.status === 'active');
  const match = r.type === 'item' ? mineL.filter(l => radarMatch(r, l)) : [];
  const svc = r.type === 'service';
  openSheet(`<h3>${svc ? '🛠️ قدّم عرضك للخدمة' : '🛍️ قدّم عرضك'}</h3><p class="sub">على طلب «${esc(r.item)}» · ${reqBudget(r)}</p>
    <form data-form="req-offer" data-id="${r.id}">
      ${!svc && mineL.length ? `<div class="field"><label>أرفق إعلان من إعلاناتك (اختياري)</label><div class="ro-list">
        <label class="ro-l"><input type="radio" name="lid" value="" ${match.length ? '' : 'checked'}><span>بدون إعلان — عرض سريع</span></label>
        ${mineL.map(l => `<label class="ro-l"><input type="radio" name="lid" value="${l.id}" ${match[0]?.id === l.id ? 'checked' : ''}>${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="">` : ''}<span>${esc(l.title)}<small class="num">${fmt(l.price)} ر.س${match.includes(l) ? ' · 🎯 يطابق' : ''}</small></span></label>`).join('')}
      </div></div>` : ''}
      <div class="field"><label>${svc ? 'سعرك للخدمة' : 'سعرك'}</label><div class="money"><input class="input" name="price" type="number" inputmode="numeric" min="0" placeholder="${r.maxPrice || ''}" value="${match[0]?.price || ''}"><span>ر.س</span></div></div>
      <div class="field"><label>${svc ? 'وش تقدر تسوي ومتى تقدر تجي؟' : 'وصف سريع (الحالة، الموديل، متى تقدر تسلّم)'}</label><textarea class="input" name="note" rows="3" maxlength="300" placeholder="${svc ? 'مثال: عندي خبرة 8 سنين، أقدر أجيك اليوم بعد المغرب' : 'مثال: نظيف جداً، معه الكرتون، أقدر أسلّمه بكرة'}"></textarea></div>
      <div class="ro-ph"><button type="button" class="btn sm" data-action="ro-photo">${icon('image', 'xs')} أرفق صورة</button><span id="roPh"></span></div>
      <p class="f-note" style="margin:10px 0">${icon('chat', 'xs')} عرضك يوصل لصاحب الطلب في محادثة، ويقدر يرد عليك مباشرة.</p>
      <button class="btn lime block big">إرسال العرض</button>
    </form>`);
  ui.roPhoto = null;
}
function reqConvo(r, name) {
  let c = S.convos.find(x => x.reqId === r.id && x.with === name);
  if (!c) { c = { id: 'c' + uid(), listingId: 0, reqId: r.id, with: name, unread: 0, messages: [] }; S.convos.unshift(c); }
  return c;
}
function reqMsgCardHTML(m) {
  const r = reqById(m.req.id), l = m.req.listingId && findL(m.req.listingId);
  return `<button class="rq-card" data-action="req-open" data-id="${m.req.id}"><span class="rq-ci">${r ? reqIco(r) : '📢'}</span><span class="rq-cb"><small>عرض على طلب</small><b>${esc(m.req.item)}</b>${m.req.price ? `<span class="num">${fmt(m.req.price)} ر.س</span>` : ''}</span></button>${l ? `<button class="rq-card att" data-action="open" data-id="${l.id}">${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="">` : ''}<span class="rq-cb"><small>إعلان مرفق</small><b>${esc(l.title)}</b></span></button>` : ''}`;
}

/* ── رفع طلب جديد / تعديل ── */
function reqDraftNew(type = 'item') {
  return { type, item: '', cat: '', scat: '', note: '', maxPrice: '', open: false, cond: 'any', urgency: 'week', hood: S.hood, call: false, wa: !!S.account.phone, days: 14, alert: true, photo: null };
}
const OVR_REQNEW = {
  refresh(o) { this.render(o); },
  render(o) {
    if (!o.data.d) {
      const e = o.data.edit && reqById(o.data.edit);
      o.data.d = e ? { ...e, hood: e.hoodName, open: !e.maxPrice } : reqDraftNew(o.data.type);
    }
    const d = o.data.d, svc = d.type === 'service', y = $('.scroll', o.el)?.scrollTop || 0;
    const chip = (k, v, cur, t) => `<button type="button" class="chip ${String(v) === String(cur) ? 'on' : ''}" data-action="rn-set" data-k="${k}" data-v="${v}">${t}</button>`;
    o.el.innerHTML = `
      <div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>${o.data.edit ? 'تعديل الطلب' : 'اطلب شي'}</h2></div>
      <div class="scroll"><form class="d-body rq-form" data-form="req-new" novalidate>
        ${o.data.edit ? '' : `<div class="rq-type">
          <button type="button" class="${svc ? '' : 'on'}" data-action="rn-set" data-k="type" data-v="item"><span>🛍️</span><b>أبي أشتري غرض</b><small>جوال، سيارة، أثاث…</small></button>
          <button type="button" class="${svc ? 'on' : ''}" data-action="rn-set" data-k="type" data-v="service"><span>🛠️</span><b>أحتاج خدمة</b><small>سباك، نقل عفش، تدريس…</small></button>
        </div>`}
        <div class="field"><label>${svc ? 'وش الخدمة اللي تحتاجها؟' : 'وش تدوّر عليه؟'}</label><input class="input big" name="item" maxlength="60" value="${esc(d.item)}" placeholder="${svc ? 'مثال: سبّاك لتسريب بالمطبخ' : 'مثال: آيفون 14 برو 256'}"></div>
        <div class="field"><label>القسم</label><div class="chips wrap">${svc ? SVC_CATS.map(s => chip('scat', s[0], d.scat, `${s[2]} ${s[1]}`)).join('') : CATS.map(c => chip('cat', c.id, d.cat, `${icon(CAT_ICON[c.id], 'xs')} ${c.name}`)).join('') + chip('cat', '', d.cat, 'شي ثاني')}</div></div>
        <div class="field"><label>التفاصيل <small>كل ما وضّحت، جتك عروض أدق</small></label><textarea class="input" name="note" rows="3" maxlength="400" placeholder="${svc ? 'وش المشكلة بالضبط؟ وأي وقت يناسبك؟' : 'الموديل، اللون، السعة، أي شي مهم لك'}">${esc(d.note || '')}</textarea></div>
        <div class="rq-photo-add">${d.photo ? `<img src="${d.photo}" alt=""><button type="button" class="link" data-action="rn-photo-x">إزالة الصورة</button>` : `<button type="button" class="btn sm" data-action="rn-photo">${icon('image', 'xs')} أرفق صورة توضيحية (اختياري)</button>`}</div>
        <div class="field"><label>${svc ? 'ميزانيتك للخدمة' : 'ميزانيتك'}</label>
          <div class="money ${d.open ? 'dis' : ''}"><input class="input" name="max" type="number" inputmode="numeric" min="1" value="${d.open ? '' : esc(d.maxPrice || '')}" placeholder="مثال: 3000" ${d.open ? 'disabled' : ''}><span>ر.س</span></div>
          <button type="button" class="chk ${d.open ? 'on' : ''}" data-action="rn-tog" data-k="open"><i>${d.open ? '✓' : ''}</i> ما عندي رقم محدد — على حسب العروض</button></div>
        ${svc ? '' : `<div class="field"><label>الحالة</label><div class="chips wrap">${Object.entries(COND_REQ).map(([k, t]) => chip('cond', k, d.cond, t)).join('')}</div></div>`}
        <div class="field"><label>متى تحتاجه؟</label><div class="chips wrap">${URGENCY.map(([k, t]) => chip('urgency', k, d.urgency, t)).join('')}</div></div>
        <div class="field"><label>الموقع</label>
          <div class="rq-loc"><select class="input" name="hood">${Object.keys(HOODS).map(h => `<option ${d.hood === h ? 'selected' : ''}>${h}</option>`).join('')}</select>
          <button type="button" class="btn sm outline" data-action="rn-gps">${icon('locate', 'xs')} موقعي</button></div>
          <p class="f-note" style="margin:6px 0 0">${icon('shield', 'xs')} يظهر للناس موقع تقريبي على مستوى الحي، مو عنوانك</p></div>
        <div class="field"><label>كيف يتواصلون معك؟</label>
          <div class="set-card">
            <div class="set-row"><span class="si g">${icon('chat', 'sm')}</span><span class="sb"><b>محادثة داخل التطبيق</b><span>دايماً متاحة — الأكثر أماناً</span></span><span class="switch on dis" aria-hidden="true"></span></div>
            <div class="set-row"><span class="si g">${icon('phone', 'sm')}</span><span class="sb"><b>اتصال</b><span>يظهر رقمك للي يردون</span></span><button type="button" class="switch ${d.call ? 'on' : ''}" role="switch" aria-checked="${!!d.call}" aria-label="اتصال" data-action="rn-tog" data-k="call"></button></div>
            <div class="set-row"><span class="si g">${icon('wa', 'sm')}</span><span class="sb"><b>واتساب</b><span>يراسلونك واتساب على رقمك</span></span><button type="button" class="switch ${d.wa ? 'on' : ''}" role="switch" aria-checked="${!!d.wa}" aria-label="واتساب" data-action="rn-tog" data-k="wa"></button></div>
          </div></div>
        <div class="field"><label>مدة الطلب</label><div class="chips wrap">${[[3, '3 أيام'], [7, 'أسبوع'], [14, 'أسبوعين'], [30, 'شهر']].map(([k, t]) => chip('days', k, d.days, t)).join('')}</div></div>
        ${svc || o.data.edit ? '' : `<div class="set-card"><div class="set-row"><span class="si g">${icon('target', 'sm')}</span><span class="sb"><b>نبّهني إذا نزل إعلان يطابق</b><span>غير العروض اللي توصلك، نبلغك بالإعلانات الجديدة</span></span><button type="button" class="switch ${d.alert ? 'on' : ''}" role="switch" aria-checked="${!!d.alert}" aria-label="نبّهني" data-action="rn-tog" data-k="alert"></button></div></div>`}
        <button class="btn lime block big" style="margin-top:18px">${o.data.edit ? 'حفظ التعديل' : 'انشر الطلب'}</button>
        ${o.data.edit ? `<button type="button" class="btn block danger" style="margin-top:8px" data-action="req-del" data-id="${o.data.edit}">${icon('trash', 'sm')} حذف الطلب</button>` : ''}
        <div style="height:40px"></div>
      </form></div>`;
    $('.scroll', o.el).scrollTop = y;
    const f = $('form', o.el);
    f.item.addEventListener('input', () => {
      d.item = f.item.value;
      if (!svc && !d.catTouched) { const c = detectCat(d.item); if (c && c !== d.cat) { d.cat = c; $$('[data-k="cat"]', o.el).forEach(b => b.classList.toggle('on', b.dataset.v === c)); } }
    });
    f.note.addEventListener('input', () => { d.note = f.note.value; });
    f.max.addEventListener('input', () => { d.maxPrice = f.max.value; });
    f.hood.addEventListener('change', () => { d.hood = f.hood.value; });
  },
};
const rnO = () => curOv('reqnew');
function simulateReqResponse(r) {
  // نسخة تجريبية: بائع أو مقدّم خدمة يرد على طلبك بعد ثواني عشان تشوف التجربة كاملة
  setTimeout(() => {
    const rr = reqById(r.id); if (!rr || rr.done) return;
    const by = r.type === 'service' ? 'أبو يزن للخدمات' : ['فيصل', 'منيرة', 'سلمان'][hashStr(r.id) % 3];
    const price = rr.maxPrice ? Math.round(rr.maxPrice * 0.92 / 10) * 10 : 0;
    const note = r.type === 'service' ? 'هلا، أقدر أجيك اليوم بعد العصر، وعندي خبرة طويلة بهالشغل 👍' : 'عندي واحد نظيف جداً وبحالة ممتازة، وأقدر أسلّمه بكرة إن شاء الله';
    rr.responses.push({ by, price, note, t: Date.now() });
    const c = reqConvo(rr, by);
    c.messages.push({ id: 'm' + uid(), from: 'them', t: Date.now(), req: { id: rr.id, item: rr.item, price }, text: note });
    c.unread = (c.unread || 0) + 1;
    S.notifications.unshift({ id: 'n' + uid(), icon: '📨', text: `وصلك عرض على طلبك «${rr.item}» من ${by}`, t: Date.now(), read: false });
    save(); toast(`📨 وصلك عرض على طلبك «${rr.item}»`); refreshVisible();
  }, 9000);
}

/* ── «طلباتي» في حسابي ── */
function myRequestsHTML() {
  const mine = (S.buyerRadars || []).filter(reqMine);
  return `<div class="sec" style="margin-top:0"><h2 style="font-size:16px">طلباتي المنشورة</h2><button class="c link pad" data-action="req-new">+ طلب جديد</button></div>
    ${mine.length ? `<div class="w-list mine">${mine.map(r => `<div class="w-row" data-action="req-open" data-id="${r.id}" role="button"><span class="w-ico">${reqIco(r)}</span>
      <div class="w-rb"><b>${esc(r.item)}</b><span class="num">${reqBudget(r)} · ${timeAgo(r.createdAt)}</span><span class="${r.responses.length && !r.done ? 'w-match' : ''}">${r.done ? '✓ مغلق' : r.responses.length ? `📨 ${r.responses.length} عروض وصلتك` : 'بانتظار العروض…'}</span></div>${icon('chevL', 'xs')}</div>`).join('')}</div>`
      : `<div class="empty" style="padding:14px 18px">ما رفعت طلبات. تدوّر على شي أو تحتاج خدمة؟<br><button class="link" data-action="req-new">اطلبه الحين</button></div>`}
    <div class="sec" style="margin-top:18px"><h2 style="font-size:16px">تنبيهاتي</h2></div>`;
}

/* ── الطلبات على الخريطة ── */
const OVR_WMAP = {
  refresh(o) { this.update(o); },
  render(o) {
    o.data.f = o.data.f || 'all';
    o.el.innerHTML = `<div class="map-screen">
      <div class="map-el" id="wm-${o.data.uid = o.data.uid || uid()}" dir="ltr"></div>
      <div class="ohead float solid" style="z-index:550"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2 style="opacity:1">المطلوب حولك</h2></div>
      <div class="map-float"><div class="chips map-cats" id="wmCats"></div></div>
      <div class="near-sheet" id="wmSheet">
        <div class="sec"><h2>الطلبات</h2><button class="more" data-action="req-new">+ اطلب شي</button></div>
        <div class="hs wanted-row" id="wmCar"></div>
      </div></div>`;
    this.initMap(o); this.update(o);
    $('#wmCar', o.el).addEventListener('scroll', () => {
      clearTimeout(o.t); o.t = setTimeout(() => {
        const car = $('#wmCar', o.el); if (!car) return; const mid = car.getBoundingClientRect().left + car.clientWidth / 2;
        let best = null, bd = 1e9; $$('.wanted[data-id]', car).forEach(c => { const b = c.getBoundingClientRect(); const dd = Math.abs(b.left + b.width / 2 - mid); if (dd < bd) { bd = dd; best = c; } });
        if (best) this.select(o, best.dataset.id, false);
      }, 140);
    }, { passive: true });
    if (o.data.focus) setTimeout(() => this.select(o, o.data.focus, true), 700);
  },
  list(o) { const f = o.data.f; return (S.buyerRadars || []).filter(r => !r.done && r.lat && (f === 'all' || r.type === f)).sort((a, b) => reqDist(a) - reqDist(b)); },
  initMap(o) {
    const el = $('.map-el', o.el), c = here();
    if (!window.L) return;
    try {
      const map = L.map(el, { zoomControl: false }).setView([c.lat, c.lng], 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: null }), interactive: false }).addTo(map);
      o.layer = L.layerGroup().addTo(map); o.map = map;
      o.destroy = () => { try { map.remove(); } catch { } o.map = null; };
      setTimeout(() => { if (o.map) { map.invalidateSize(); this.fit(o); } }, 520);
    } catch { o.map = null; }
  },
  fit(o) {
    const list = this.list(o); if (!o.map || !list.length) return;
    try { o.map.fitBounds(L.latLngBounds(list.map(r => [r.lat, r.lng]).concat([[here().lat, here().lng]])), { paddingTopLeft: [30, 130], paddingBottomRight: [30, 270], maxZoom: 14 }); } catch { }
  },
  update(o) {
    const list = this.list(o), f = o.data.f, all = (S.buyerRadars || []).filter(r => !r.done && r.lat);
    $('#wmCats', o.el).innerHTML = [['all', 'الكل'], ['item', '🛍️ أغراض'], ['service', '🛠️ خدمات']].map(([k, t]) => `<button class="chip ${f === k ? 'on' : ''}" data-action="wm-f" data-v="${k}">${t} <span class="n">${all.filter(r => k === 'all' || r.type === k).length}</span></button>`).join('');
    $('#wmCar', o.el).innerHTML = list.map(wantedCardHTML).join('') || '<div class="empty" style="padding:10px 18px">ما فيه طلبات</div>';
    if (o.map) {
      o.layer.clearLayers();
      list.forEach(r => {
        const m = L.marker([r.lat, r.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin req ${r.type}" data-rid="${r.id}">${r.type === 'service' ? svcCat(r.scat)[2] : '🛍️'} ${r.maxPrice ? shortPrice(r.maxPrice) : '؟'}</div>`, iconSize: null }) });
        m.on('click', () => { this.select(o, r.id, true); haptic(5); });
        m.addTo(o.layer);
      });
      this.fit(o);
    }
  },
  select(o, id, scroll) {
    $$('.mpin[data-rid]', o.el).forEach(p => p.classList.toggle('sel', p.dataset.rid === id));
    $$('#wmCar .wanted', o.el).forEach(c => c.classList.toggle('sel', c.dataset.id === id));
    const card = $(`#wmCar .wanted[data-id="${id}"]`, o.el);
    if (scroll && card) card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    const r = reqById(id);
    if (o.map && r) { const h = $('#wmSheet', o.el)?.offsetHeight || 0; const z = Math.max(o.map.getZoom(), 13); o.map.setView(o.map.unproject(o.map.project([r.lat, r.lng], z).add([0, h / 2 - 30]), z), z, { animate: true, duration: 0.5 }); }
  },
};

/* ── الإجراءات والنماذج ── */
Object.assign(EXTRA_ACTIONS, {
  'req-new': () => { closeSheet(true); if (requireLogin('عشان ترفع طلب')) return; push('reqnew', {}); },
  'req-open': d => { closeSheet(true); push('wanted', { id: d.id }); },
  'req-offer': d => { const r = reqById(d.id); if (!r) return; if (reqMine(r)) return push('wanted', { id: r.id }); openReqOffer(r); },
  'req-chat': d => {
    if (requireLogin('عشان تراسل صاحب الطلب')) return;
    const r = reqById(d.id); if (!r) return;
    const c = reqConvo(r, d.name || r.name); save(); push('chat', { id: c.id });
  },
  'req-share': d => {
    const r = reqById(d.id); if (!r) return;
    const t = `${r.type === 'service' ? 'مطلوب خدمة' : 'مطلوب'}: ${r.item} — ${reqBudget(r)} في حي ${r.hoodName}`;
    navigator.clipboard?.writeText(`${t} ${location.origin}/`).then(() => toast('تم نسخ رابط الطلب ✓'), () => toast('تعذّر النسخ'));
  },
  'req-edit': d => push('reqnew', { edit: d.id }),
  'req-del': d => {
    S.buyerRadars = S.buyerRadars.filter(x => x.id !== d.id); S.myRadars = S.myRadars.filter(x => x.reqId !== d.id);
    save(); haptic(12); clearStack(); refreshVisible(); toast('تم حذف الطلب');
  },
  'req-done': d => { const r = reqById(d.id); if (!r) return; r.done = true; S.myRadars = S.myRadars.filter(x => x.reqId !== r.id); save(); haptic(16); toast('🎉 مبروك! أغلقنا الطلب'); refreshVisible(); },
  'req-reopen': d => { const r = reqById(d.id); if (!r) return; r.done = false; r.createdAt = Date.now(); save(); toast('↺ رجع طلبك منشور'); refreshVisible(); },
  'wanted-cat': d => { const b = $('.sheet .sheet-body'); if (b) { b.innerHTML = wantedAllHTML(d.v); haptic(5); } },
  wmap: d => { closeSheet(true); push('wmap', { focus: d.focus || null }); },
  'wm-f': d => { const o = curOv('wmap'); if (!o) return; o.data.f = d.v; haptic(5); OVR_WMAP.update(o); },
  'ro-photo': () => pickImage(async src => { try { ui.roPhoto = await shrinkDataUrl(src, 700); const s = $('#roPh'); if (s) s.innerHTML = `<img src="${ui.roPhoto}" alt="">`; } catch { toast('ما قدرنا نقرأ الصورة'); } }),
  'rn-set': d => { const o = rnO(); if (!o) return; const D = o.data.d; D[d.k] = d.k === 'days' ? +d.v : d.v; if (d.k === 'cat') D.catTouched = true; haptic(5); rerenderKeep(o); },
  'rn-tog': d => { const o = rnO(); if (!o) return; o.data.d[d.k] = !o.data.d[d.k]; haptic(5); rerenderKeep(o); },
  'rn-photo': () => pickImage(async src => { const o = rnO(); if (!o) return; try { o.data.d.photo = await shrinkDataUrl(src, 800); rerenderKeep(o); } catch { toast('ما قدرنا نقرأ الصورة'); } }),
  'rn-photo-x': () => { const o = rnO(); if (!o) return; o.data.d.photo = null; rerenderKeep(o); },
  'rn-gps': () => {
    if (!navigator.geolocation) return toast('جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً');
    toast('جاري تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(p => {
      const pt = { lat: p.coords.latitude, lng: p.coords.longitude };
      const [best, dk] = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], pt)]).sort((a, b) => a[1] - b[1])[0];
      if (dk > 40) return toast('يبدو إنك خارج الرياض — اختر الحي يدوياً 🙏');
      const o = rnO(); if (o) { o.data.d.hood = best; rerenderKeep(o); toast(`📍 حي ${best}`); }
    }, () => toast('ما قدرنا نحدد موقعك — اختر الحي من القائمة'), { timeout: 8000 });
  },
});
Object.assign(EXTRA_FORMS, {
  'req-offer': f => {
    const r = reqById(f.dataset.id); if (!r) return;
    const price = +f.price.value || 0, note = f.note.value.trim(), lid = +(f.lid?.value || 0) || null;
    if (!price && !note && !lid) return toast('اكتب سعرك أو وصف بسيط');
    const c = reqConvo(r, r.name);
    c.messages.push({ id: 'm' + uid(), from: 'me', t: Date.now(), req: { id: r.id, item: r.item, price, listingId: lid }, text: note || (price ? `أقدر أوفره لك بـ ${fmt(price)} ر.س` : '') });
    if (ui.roPhoto) c.messages.push({ id: 'm' + uid(), from: 'me', t: Date.now() + 1, img: ui.roPhoto });
    r.sentBy = [...new Set([...(r.sentBy || []), USER.name])]; r.offers = (r.offers || 0) + 1;
    save(); closeSheet(true); haptic(14); ui.roPhoto = null;
    toast('📨 وصل عرضك لصاحب الطلب');
    push('chat', { id: c.id });
    setTimeout(() => {
      c.messages.push({ id: 'm' + uid(), from: 'them', t: Date.now(), text: r.type === 'service' ? 'هلا والله، عرضك مناسب 👍 متى تقدر تجي بالضبط؟' : 'هلا، شكراً على العرض 🌹 ممكن صور زيادة؟ وإذا مناسب أمر أشوفه' });
      paintIncoming(c);
      save();
    }, 3500);
  },
  'req-new': f => {
    const o = rnO(); if (!o) return; const d = o.data.d;
    d.item = f.item.value.trim(); d.note = f.note.value.trim(); d.maxPrice = d.open ? 0 : +f.max.value || 0; d.hood = f.hood.value;
    if (d.item.length < 3) { f.item.focus(); return toast(d.type === 'service' ? 'اكتب وش الخدمة اللي تحتاجها' : 'اكتب وش تدوّر عليه'); }
    if (d.type === 'service' && !d.scat) return toast('اختر قسم الخدمة');
    if (!d.open && !d.maxPrice) { f.max.focus(); return toast('اكتب ميزانيتك، أو اختر «على حسب العروض»'); }
    if ((d.call || d.wa) && !S.account.phone) { ui.afterLink = () => f.requestSubmit(); openLinkSheet('phone'); return toast('وثّق جوالك عشان يقدرون يتصلون أو يراسلونك واتساب'); }
    const c = HOODS[d.hood] || here(), h = hashStr(d.item + Date.now());
    const base = {
      type: d.type, item: d.item, cat: d.type === 'item' ? (d.cat || detectCat(d.item) || '') : '', scat: d.type === 'service' ? d.scat : '', keywords: keywords(d.item),
      note: d.note, maxPrice: d.maxPrice, cond: d.type === 'item' ? d.cond : '', urgency: d.urgency, hoodName: d.hood, buyer: `${USER.name} في حي ${d.hood}`,
      hood: 'أي حي', call: d.call, wa: d.wa, days: d.days, photo: d.photo, name: USER.name,
      lat: c.lat + ((h % 100) - 50) / 9000, lng: c.lng + (((h >> 3) % 100) - 50) / 9000,
    };
    let r;
    if (o.data.edit) { r = reqById(o.data.edit); Object.assign(r, base); }
    else {
      r = { id: 'q' + uid(), ...base, mine: true, rating: myRating() || 'جديد', createdAt: Date.now(), offers: 0, responses: [] };
      S.buyerRadars.unshift(r);
      if (d.type === 'item' && d.alert) S.myRadars.unshift({ id: 'r' + uid(), item: d.item, cat: r.cat, keywords: r.keywords, maxPrice: d.maxPrice || 9e9, hood: 'أي حي', createdAt: Date.now(), reqId: r.id });
      simulateReqResponse(r);
    }
    save(); haptic(16);
    const edit = o.data.edit;
    pop(); setTimeout(() => { if (!edit) push('wanted', { id: r.id }); else refreshVisible(); toast(edit ? '✅ تم حفظ التعديل' : '📢 نشرنا طلبك — بنبلغك أول ما يوصلك عرض'); }, 380);
  },
});
window.addEventListener('DOMContentLoaded', () => {
  ACTIONS['have-it'] = d => { const r = reqById(d.id); if (r) openReqOffer(r); };
});
function paintIncoming(c) {
  const o = stack.find(x => x.type === 'chat' && x.data.id === c.id);
  if (o && stack.at(-1) === o) OVR.chat.renderMsgs(o);
  else { c.unread = (c.unread || 0) + 1; renderTab(); }
  save();
}
