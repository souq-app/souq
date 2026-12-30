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
const URGENCY = [['today', 'اليوم'], ['week', 'خلال أسبوع'], ['month', 'خلال شهر'], ['any', 'مو مستعجل']];
// how long a request stays visible follows «when do you need it»; after that it leaves «مطلوب» and waits in «طلباتي»
const URG_DAYS = { today: 3, week: 7, month: 30, any: 30 };
// «يبيه اليوم» holds for 24 hours from posting; after that the request simply shows its age
const reqToday = r => r.urgency === 'today' && Date.now() - (r.createdAt || 0) < 864e5;
const reqWhen = r => (r.urgency === 'today' && !reqToday(r) ? 'في أقرب وقت' : urgLabel(r.urgency));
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
const reqSpot = r => { const c = HOODS[r.hoodName] || HOODS['العقيق'], h = hashStr(r.id + 'spot'); return { lat: c.lat + ((h % 81) - 40) / 10000, lng: c.lng + (((h >> 4) % 81) - 40) / 10000 }; };
const reqDist = r => haversine(here(), reqSpot(r));
const reqBudget = r => r.maxPrice ? `حتى ${fmt(r.maxPrice)} ر.س` : 'على حسب العرض';
const reqMine = r => !!r.mine;
const reqById = id => (S.buyerRadars || []).find(x => x.id === id) || (S.movedIds?.[id] ? S.buyerRadars.find(x => x.id === S.movedIds[id]) : undefined);
const kmOf = d => '~' + Math.max(1, Math.round(d));
const reqPhone = () => NO_PHONE;

/* ── بطاقات الرئيسية ── */
function wantedCardHTML(r) {
  const m = r.type === 'item' && wantedMine(r), sent = r.sentBy?.includes(USER.name);
  const when = reqToday(r) ? '<b class="w-hot">⚡ يبيه اليوم</b>' : timeAgo(r.createdAt);
  return `<div class="wanted" data-action="req-open" data-id="${r.id}" role="button" tabindex="0">
    <div class="w-head"><span class="w-ico">${reqIco(r)}</span>
      <span class="w-tt"><b class="w-item">${esc(r.item)}</b><span class="w-max num">${reqBudget(r)}</span></span></div>
    <span class="w-by">${icon('pin', 'xs')} ${esc(r.hoodName)} · <span class="num">${kmOf(reqDist(r))}</span> كم · ${when}</span>
    ${m && !sent ? '<span class="w-match">🎯 يطابق إعلانك</span>' : ''}
    ${reqMine(r) ? `<span class="btn sm">طلبك · ${r.responses.length} عروض</span>` : `<button class="btn ${sent ? '' : 'lime'} sm" data-action="${sent ? 'req-my-offer' : 'req-offer'}" data-id="${r.id}">${sent ? '✓ أرسلت عرض' : 'قدّم عرضك'}</button>`}
  </div>`;
}
function wantedHTML() {
  const list = (S.buyerRadars || []).filter(r => !r.done).sort((a, b) => b.createdAt - a.createdAt);
  return `<section class="w-home">
    <div class="w-home-h"><button class="w-title" data-action="wanted-all"><span class="w-hico">🙋</span><span class="w-htx"><h2>مطلوب حولك</h2><p>ناس يدوّرون على هالأغراض<br>عندك شي منها؟</p></span></button>
      <button class="w-all" data-action="wanted-all">عرض الكل ${icon('chevL', 'xs')}</button></div>
    <div class="hs wanted-row">${list.slice(0, 8).map(wantedCardHTML).join('')}
      <button class="wanted w-more" data-action="wanted-all"><b>كل الطلبات</b><span class="num">${list.length} طلب</span>${icon('chevL', 'sm')}</button></div>
    <div class="w-home-f"><button class="w-fb" data-action="req-new">${icon('plus', 'xs')} اطلب شي تدوّره</button><button class="w-fb" data-action="wmap">${icon('map', 'xs')} على الخريطة</button></div>
  </section>`;
}
// «مطلوب» ينحط بعد أول صفين من الإعلانات — عشان أول شي تشوفه إعلانات، وبعدها اللي يدوّرون عليه
function homeItemsWithWanted(list) {
  const items = list.map((l, i) => homeItemHTML(l, i));
  if (ui.cat === 'all' && items.length && (S.buyerRadars || []).some(r => !r.done)) {
    const at = S.settings.homeView === 'list' ? 3 : S.settings.homeView === 'big' ? 2 : 4;
    items.splice(Math.min(at, items.length), 0, wantedHTML());
  }
  return items.join('');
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
        <div class="w-rb"><b>${esc(r.item)}</b><span class="num">${reqBudget(r)} · ${esc(r.hoodName)} · ${kmOf(reqDist(r))} كم</span><span>${reqToday(r) ? '⚡ يبيه اليوم · ' : ''}${timeAgo(r.createdAt)} · ${(r.offers || 0) + r.responses.length} ردود</span></div>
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
    const keepC = $('#rqC input[name=c]', o.el)?.value || '';
    o.el.innerHTML = `
      <div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>${r.type === 'service' ? 'طلب خدمة' : 'طلب شراء'}</h2>
        <button class="ibtn" data-action="req-share" data-id="${r.id}" aria-label="مشاركة">${icon('share', 'sm')}</button>
        ${mine ? '' : `<button class="ibtn" data-action="report" data-seller="${esc(r.name)}" aria-label="بلاغ">${icon('flag', 'sm')}</button>`}</div>
      <div class="scroll"><div class="d-body rq-body">
        <div class="rq-tags"><span class="w-type ${r.type}">${r.type === 'service' ? '🛠️ خدمة' : '🛍️ غرض'}</span><span class="rq-cat">${reqCatName(r)}</span>${r.done ? '<span class="pill ok">✓ مغلق</span>' : reqToday(r) ? '<span class="pill hot">⚡ يبيه اليوم</span>' : ''}</div>
        <h1 class="d-title">${esc(r.item)}</h1>
        <div class="d-price num">${reqBudget(r)}</div>
        <div class="d-sub"><span>${icon('pin', 'xs')} حي ${esc(r.hoodName)} · <b class="num">${kmOf(d)} كم</b></span><span>${icon('clock', 'xs')} ${timeAgo(r.createdAt)}</span><span>💬 <b class="num">${(r.offers || 0) + resp.length}</b> ردود</span><button class="link" data-action="rq-to-c">🗨️ <b class="num">${(r.comments || []).length}</b> تعليقات</button></div>
        ${r.photo ? `<img class="rq-photo" src="${r.photo}" alt="">` : ''}
        ${r.note ? `<div class="d-sec"><h3>التفاصيل</h3><p class="d-desc">${esc(r.note)}</p></div>` : ''}
        <div class="d-sec"><h3>معلومات الطلب</h3><div class="specs">
          ${spec('الميزانية', reqBudget(r))}
          ${reqSpecRows(r).map(([k, v]) => `<div class="spec"><span>${k}</span><b class="svs">${specValsHTML(v)}</b></div>`).join('')}
          ${r.type === 'item' ? spec('الحالة المطلوبة', COND_REQ[r.cond] || 'أي حالة') : ''}
          ${spec('متى يحتاجه', reqWhen(r))}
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
        ${reqCommentsHTML(r, keepC)}
        <div class="d-sec"><div class="tips-box">${icon('shield', 'sm')}<div><b>نصائح للأمان</b><span>عاين قبل تدفع، ولا تحوّل عربون لأحد ما تعرفه، وخلّ التواصل داخل التطبيق قدر الإمكان.</span></div></div></div>
        <div style="height:110px"></div>
      </div></div>
      <div class="rq-bar">${mine ? (r.done ? `<button class="btn lime grow" data-action="req-reopen" data-id="${r.id}">↺ إعادة نشر الطلب</button>`
        : `<button class="btn" data-action="req-edit" data-id="${r.id}">${icon('type', 'sm')} تعديل</button><button class="btn lime grow" data-action="req-done" data-id="${r.id}">✓ حصّلت اللي أبيه</button>`)
        : `<button class="ibtn big" data-action="req-chat" data-id="${r.id}" aria-label="محادثة">${icon('chat', 'sm')}</button>
           ${r.call ? `<a class="ibtn big" href="tel:${reqPhone(r)}" aria-label="اتصال">${icon('phone', 'sm')}</a>` : ''}
           ${r.wa ? `<a class="ibtn big wa" href="https://wa.me/${NO_WA}?text=${encodeURIComponent('السلام عليكم، شفت طلبك «' + r.item + '» في سوق')}" target="_blank" rel="noopener" aria-label="واتساب">${icon('wa', 'sm')}</a>` : ''}
           <button class="btn lime grow" data-action="req-offer" data-id="${r.id}">${sent ? '✓ أرسلت عرض — أرسل ثاني' : 'قدّم عرضك'}</button>`}</div>`;
    $('.scroll', o.el).scrollTop = y;
    this.mapInit(o, r);
  },
  mapInit(o, r) {
    o.destroy?.();
    const el = $(`#rqMap-${r.id}`, o.el); if (!el) return;
    if (!window.L) { el.innerHTML = '<div class="fake-map"><div class="fake-ring" style="left:50%;top:50%;width:120px;height:120px"></div></div>'; return; }
    try {
      const map = L.map(el, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false }).setView([reqSpot(r).lat, reqSpot(r).lng], 13);
      L.tileLayer(souqTiles().url, { maxZoom: 19, attribution: souqTiles().attr }).addTo(map);
      L.circle([reqSpot(r).lat, reqSpot(r).lng], { radius: 1300, color: '#d4f53c', weight: 2, fillColor: '#d4f53c', fillOpacity: .18 }).addTo(map);
      o.destroy = () => { try { map.remove(); } catch { } o.destroy = null; };
      setTimeout(() => { try { if (el.isConnected && map._loaded) map.invalidateSize(); } catch { } }, 450);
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
  return { type, item: '', cat: '', scat: '', note: '', maxPrice: '', open: false, cond: 'any', urgency: 'week', hood: S.hood, call: false, wa: false, days: 14, alert: true, photo: null };
}
const OVR_REQNEW = {
  refresh(o) { this.render(o); },
  render(o) {
    if (!o.data.d) {
      const e = o.data.edit && reqById(o.data.edit);
      o.data.d = e ? { ...e, specs: JSON.parse(JSON.stringify(e.specs || {})), hood: e.hoodName, open: !e.maxPrice, catTouched: true } : reqDraftNew(o.data.type);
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
        <div class="field"><label>${svc ? 'وش الخدمة اللي تحتاجها؟' : 'وش تدوّر عليه؟'}</label><div class="rq-say"><input class="input big" name="item" maxlength="80" value="${esc(d.item)}" placeholder="${svc ? 'مثال: سبّاك لتسريب بالمطبخ' : 'مثال: آيفون 14 برو 256'}"><button type="button" class="ibtn" data-action="voice" data-mode="want" aria-label="قلها بصوتك">${icon('mic', 'sm')}</button></div></div>
        <div class="field"><label>القسم</label><div class="chips wrap">${svc ? SVC_CATS.map(s => chip('scat', s[0], d.scat, `${s[2]} ${s[1]}`)).join('') : CATS.map(c => chip('cat', c.id, d.cat, `${icon(CAT_ICON[c.id], 'xs')} ${c.name}`)).join('')}</div></div>
        ${reqFieldsFormHTML(d)}
        <div class="field"><label>التفاصيل <small>كل ما وضّحت، جتك عروض أدق</small></label><textarea class="input" name="note" rows="4" maxlength="2000" placeholder="${svc ? 'وش المشكلة بالضبط؟ وأي وقت يناسبك؟' : 'الموديل، اللون، السعة، أي شي مهم لك'}">${esc(d.note || '')}</textarea></div>
        <div class="rq-photo-add">${d.photo ? `<img src="${d.photo}" alt=""><button type="button" class="link" data-action="rn-photo-x">إزالة الصورة</button>` : `<button type="button" class="btn sm" data-action="rn-photo">${icon('image', 'xs')} أرفق صورة توضيحية (اختياري)</button>`}</div>
        <div class="field"><label>${svc ? 'ميزانيتك للخدمة' : 'ميزانيتك'}</label>
          <div class="money ${d.open ? 'dis' : ''}"><input class="input" name="max" type="number" inputmode="numeric" min="1" value="${d.open ? '' : esc(d.maxPrice || '')}" placeholder="مثال: 3000" ${d.open ? 'disabled' : ''}><span>ر.س</span></div>
          <button type="button" class="chk ${d.open ? 'on' : ''}" data-action="rn-tog" data-k="open"><i>${d.open ? '✓' : ''}</i> ما عندي رقم محدد — على حسب العروض</button></div>
        ${svc ? '' : `<div class="field"><label>الحالة</label><div class="chips wrap">${Object.entries(COND_REQ).map(([k, t]) => chip('cond', k, d.cond, t)).join('')}</div></div>`}
        <div class="field"><label>متى تحتاجه؟</label><div class="chips wrap">${URGENCY.map(([k, t]) => chip('urgency', k, d.urgency, t)).join('')}</div>
          <p class="f-note" style="margin:8px 0 0">${icon('clock', 'xs')} يبقى طلبك ظاهر ${({ today: '3 أيام', week: 'أسبوع', month: 'شهر', any: 'شهر' })[d.urgency] || 'أسبوع'}. بعدها ينشال من «مطلوب» ويبقى عندك في «طلباتي»، وتقدر ترجّعه بضغطة</p></div>
        <div class="field"><label>${svc && d.scat === 'move' ? 'النقل من حي' : 'الموقع'}</label>
          <div class="rq-loc"><select class="input" name="hood">${hoodSelectOpts(d.hood)}</select>
          <button type="button" class="btn sm outline" data-action="rn-gps">${icon('locate', 'xs')} موقعي</button></div>
          <p class="f-note" style="margin:6px 0 0">${icon('shield', 'xs')} يظهر للناس موقع تقريبي على مستوى الحي، مو عنوانك</p></div>
        <div class="field"><label>كيف يتواصلون معك؟</label>
          <div class="set-card">
            <div class="set-row"><span class="si g">${icon('chat', 'sm')}</span><span class="sb"><b>محادثة داخل التطبيق</b><span>دايماً متاحة — الأكثر أماناً</span></span><span class="switch on dis" aria-hidden="true"></span></div>
            <div class="set-row"><span class="si g">${icon('phone', 'sm')}</span><span class="sb"><b>اتصال</b><span>يظهر رقمك للي يردون</span></span><button type="button" class="switch ${d.call ? 'on' : ''}" role="switch" aria-checked="${!!d.call}" aria-label="اتصال" data-action="rn-tog" data-k="call"></button></div>
            <div class="set-row"><span class="si g">${icon('wa', 'sm')}</span><span class="sb"><b>واتساب</b><span>يراسلونك واتساب على رقمك</span></span><button type="button" class="switch ${d.wa ? 'on' : ''}" role="switch" aria-checked="${!!d.wa}" aria-label="واتساب" data-action="rn-tog" data-k="wa"></button></div>
          </div></div>
        ${svc || o.data.edit ? '' : `<div class="set-card"><div class="set-row"><span class="si g">${icon('target', 'sm')}</span><span class="sb"><b>نبّهني إذا نزل إعلان يطابق</b><span>غير العروض اللي توصلك، نبلغك بالإعلانات الجديدة</span></span><button type="button" class="switch ${d.alert ? 'on' : ''}" role="switch" aria-checked="${!!d.alert}" aria-label="نبّهني" data-action="rn-tog" data-k="alert"></button></div></div>`}
        <button class="btn lime block big" style="margin-top:18px">${o.data.edit ? 'حفظ التعديل' : 'انشر الطلب'}</button>
        ${o.data.edit ? `<button type="button" class="btn block danger" style="margin-top:8px" data-action="req-del" data-id="${o.data.edit}">${icon('trash', 'sm')} حذف الطلب</button>` : ''}
        <div style="height:40px"></div>
      </form></div>`;
    $('.scroll', o.el).scrollTop = y;
    const f = $('form', o.el);
    f.item.addEventListener('input', () => {
      d.item = f.item.value;
      if (!svc && !d.catTouched) { const c = detectCat(d.item); if (c && c !== d.cat) { d.cat = c; d.specs = {}; const x = detectTaxo(c, d.item); if (x.brand) d.specs = { brand: x.brand, mmode: x.model ? 'one' : 'any', models: x.model ? [x.model] : [] }; rerenderKeep(o); const i = $('form', o.el).item; i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    });
    f.note.addEventListener('input', () => { d.note = f.note.value; });
    f.max.addEventListener('input', () => { d.maxPrice = f.max.value; });
    f.hood.addEventListener('change', () => { d.hood = f.hood.value; });
    bindReqFields(o);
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
  // Empty: one message + one call to action (no header row repeating it). With requests: header + «+ طلب جديد».
  return `${mine.length ? `<div class="sec" style="margin-top:0"><h2 style="font-size:16px">طلباتي المنشورة</h2><button class="c link pad" data-action="req-new">+ طلب جديد</button></div>` : ''}
    ${mine.length ? `<div class="w-list mine">${mine.map(r => `<div class="w-row" data-action="req-open" data-id="${r.id}" role="button"><span class="w-ico">${reqIco(r)}</span>
      <div class="w-rb"><b>${esc(r.item)}</b><span class="num">${reqBudget(r)} · ${timeAgo(r.createdAt)}</span><span class="${r.responses.length && !r.done ? 'w-match' : ''}">${r.done ? '✓ مغلق' : r.responses.length ? `📨 ${r.responses.length} عروض وصلتك` : 'بانتظار العروض…'}</span></div>${icon('chevL', 'xs')}</div>`).join('')}</div>`
      : `<div class="empty"><div class="e">${icon('wanted')}</div>ما رفعت طلبات. تدوّر على شي أو تحتاج خدمة؟<br><button class="link" data-action="req-new">اطلبه الحين</button></div>`}`;
}

/* ── الطلبات على الخريطة ── */
const OVR_WMAP = {
  refresh(o) { this.update(o); },
  render(o) {
    o.data.f = o.data.f || 'all';
    o.el.innerHTML = `<div class="map-screen">
      <div class="map-el" id="wm-${o.data.uid = o.data.uid || uid()}" dir="ltr"></div>
      <div class="ohead float solid" style="z-index:550"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2 style="opacity:1">المطلوب حولك</h2></div>
      <div class="map-float"><div class="chips map-cats" id="wmCats"></div><div class="wm-note">${icon('shield', 'xs')} المواقع تقريبية على مستوى الحي — ما نعرض مكان أحد بالضبط</div></div>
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
  list(o) { const f = o.data.f; return (S.buyerRadars || []).filter(r => !r.done && (f === 'all' || r.type === f)).sort((a, b) => reqDist(a) - reqDist(b)); },
  initMap(o) {
    const el = $('.map-el', o.el), c = here();
    if (!window.L) return;
    try {
      const map = L.map(el, { zoomControl: false, maxZoom: 14, minZoom: 10 }).setView([c.lat, c.lng], 12);
      L.tileLayer(souqTiles().url, { maxZoom: 19, attribution: souqTiles().attr }).addTo(map);
      L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'me-pin', html: '<span></span>', iconSize: null }), interactive: false }).addTo(map);
      o.layer = L.layerGroup().addTo(map); o.map = map;
      o.destroy = () => { o.map = null; try { map.stop(); } catch { } setTimeout(() => { try { map.remove(); } catch { } }, 450); };
      setTimeout(() => { if (o.map) { map.invalidateSize(); this.fit(o); } }, 520);
    } catch { o.map = null; }
  },
  fit(o) {
    const list = this.list(o); if (!o.map || !list.length) return;
    try { o.map.fitBounds(L.latLngBounds(list.map(r => [reqSpot(r).lat, reqSpot(r).lng]).concat([[here().lat, here().lng]])), { paddingTopLeft: [30, 130], paddingBottomRight: [30, 270], maxZoom: 14 }); } catch { }
  },
  update(o) {
    const list = this.list(o), f = o.data.f, all = (S.buyerRadars || []).filter(r => !r.done);
    $('#wmCats', o.el).innerHTML = [['all', 'الكل'], ['item', '🛍️ أغراض'], ['service', '🛠️ خدمات']].map(([k, t]) => `<button class="chip ${f === k ? 'on' : ''}" data-action="wm-f" data-v="${k}">${t} <span class="n">${all.filter(r => k === 'all' || r.type === k).length}</span></button>`).join('');
    $('#wmCar', o.el).innerHTML = list.map(wantedCardHTML).join('') || '<div class="empty" style="padding:10px 18px">ما فيه طلبات</div>';
    if (o.map) {
      o.layer.clearLayers();
      list.forEach(r => {
        const p = reqSpot(r);
        L.circle([p.lat, p.lng], { radius: 900, color: r.type === 'service' ? '#60a5fa' : '#a3c614', weight: 1, fillOpacity: .12, interactive: false }).addTo(o.layer);
        const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin req ${r.type}" data-rid="${r.id}">${r.type === 'service' ? svcCat(r.scat)[2] : '🛍️'} ${r.maxPrice ? shortPrice(r.maxPrice) : '؟'}</div>`, iconSize: null }) });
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
    if (o.map && r) { const h = $('#wmSheet', o.el)?.offsetHeight || 0; const z = 13, p = reqSpot(r); o.map.setView(o.map.unproject(o.map.project([p.lat, p.lng], z).add([0, h / 2 - 30]), z), z, { animate: true, duration: 0.8, easeLinearity: 0.15 }); }
  },
};

/* ── الإجراءات والنماذج ── */
Object.assign(EXTRA_ACTIONS, {
  'req-new': () => { closeSheet(true); push('reqnew', {}); }, // like an ad: written first, signing in comes with the post button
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
  'rq-to-c': () => { const el = stack.at(-1)?.el, sc = $('.scroll', el), c = $('#rqC', el); if (sc && c) sc.scrollTo({ top: sc.scrollTop + c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' }); },
  'req-del': d => {
    S.buyerRadars = S.buyerRadars.filter(x => x.id !== d.id); S.myRadars = S.myRadars.filter(x => x.reqId !== d.id);
    save(); haptic(12); clearStack(); refreshVisible(); toast('تم حذف الطلب');
  },
  'req-done': d => { const r = reqById(d.id); if (!r) return; r.done = true; S.myRadars = S.myRadars.filter(x => x.reqId !== r.id); save(); haptic(16); toast('🎉 مبروك! أغلقنا الطلب'); refreshVisible(); },
  'req-reopen': d => { const r = reqById(d.id); if (!r) return; r.done = false; r.createdAt = Date.now(); save(); toast('↺ رجع طلبك منشور'); refreshVisible(); },
  wmap: d => { closeSheet(true); push('wmap', { focus: d.focus || null }); },
  'wm-f': d => { const o = curOv('wmap'); if (!o) return; o.data.f = d.v; haptic(5); OVR_WMAP.update(o); },
  'ro-photo': () => pickImage(async src => { try { ui.roPhoto = await shrinkDataUrl(src, 700); const s = $('#roPh'); if (s) s.innerHTML = `<img src="${ui.roPhoto}" alt="">`; } catch { toast('ما قدرنا نقرأ الصورة'); } }),
  'rn-set': d => { const o = rnO(); if (!o) return; const D = o.data.d; if (['cat', 'scat', 'type'].includes(d.k) && D[d.k] !== d.v) D.specs = {}; D[d.k] = d.k === 'days' ? +d.v : d.v; if (d.k === 'cat') D.catTouched = true; haptic(5); rerenderKeep(o); },
  'rn-tog': d => { const o = rnO(); if (!o) return; o.data.d[d.k] = !o.data.d[d.k]; haptic(5); rerenderKeep(o); },
  'rn-photo': () => pickImage(async src => { const o = rnO(); if (!o) return; try { o.data.d.photo = await shrinkDataUrl(src, 800); rerenderKeep(o); } catch { toast('ما قدرنا نقرأ الصورة'); } }),
  'rn-photo-x': () => { const o = rnO(); if (!o) return; o.data.d.photo = null; rerenderKeep(o); },
  'rn-gps': () => {
    if (!navigator.geolocation) return toast('جهازك ما يدعم تحديد الموقع — اختر الحي يدوياً');
    toast('جاري تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(p => {
      const pt = { lat: p.coords.latitude, lng: p.coords.longitude };
      const [best, dk] = Object.keys(HOODS).map(h => [h, haversine(HOODS[h], pt)]).sort((a, b) => a[1] - b[1])[0];
      if (dk > 40) return toast('ما لقينا حي مسجّل قريب منك — اختر حيّك يدوياً 🙏');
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
    if ((d.call || d.wa) && !myPhone()) { d.call = false; d.wa = false; }
    const c = HOODS[d.hood] || here(), h = hashStr(d.item + Date.now());
    const base = {
      type: d.type, item: d.item, cat: d.type === 'item' ? (d.cat || detectCat(d.item) || '') : '', scat: d.type === 'service' ? d.scat : '', keywords: keywords(d.item),
      note: d.note, maxPrice: d.maxPrice, cond: d.type === 'item' ? d.cond : '', urgency: d.urgency, hoodName: d.hood, buyer: `${USER.name} في حي ${d.hood}`,
      hood: 'أي حي', call: d.call, wa: d.wa, days: URG_DAYS[d.urgency] || d.days || 7, photo: d.photo, name: USER.name, specs: d.specs || {},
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
    const edit = o.data.edit; o.data.fromPick = false; // published: don't reopen the add chooser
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

/* =========================================================
   v3.1 — تفاصيل حسب القسم، تعليقات على الطلب، رجوع صحيح
   ========================================================= */
const RF_TIME = { k: 'time', t: 'chips', label: 'الوقت المناسب من اليوم (اختياري)', opts: [['am', 'الصباح'], ['pm', 'العصر'], ['eve', 'المساء'], ['any', 'أي وقت']] };
const RF = {
  cars: [
    { k: 'brand', t: 'brand', label: 'الشركة' }, { k: 'models', t: 'models', label: 'الموديل' }, { k: 'years', t: 'years', label: 'سنة الصنع' },
    { k: 'km', t: 'chips', label: 'الممشى', opts: [['any', 'أي ممشى'], ['100', 'أقل من 100 ألف'], ['150', 'أقل من 150 ألف'], ['200', 'أقل من 200 ألف']] },
    { k: 'gear', t: 'chips', label: 'القير', opts: [['any', 'أي نوع'], ['auto', 'أوتوماتيك'], ['manual', LANG === 'en' ? 'Manual' : 'عادي']] },
  ],
  phones: [
    { k: 'brand', t: 'brand', label: 'الشركة' }, { k: 'models', t: 'models', label: 'الموديل' },
    { k: 'storage', t: 'multi', label: 'السعة', opts: [['128', '128GB'], ['256', '256GB'], ['512', '512GB'], ['1tb', '1TB']] },
    { k: 'battery', t: 'chips', label: 'صحة البطارية', opts: [['any', 'أي نسبة'], ['80', 'فوق 80٪'], ['85', 'فوق 85٪'], ['90', 'فوق 90٪']] },
  ],
  watches: [
    { k: 'brand', t: 'brand', label: 'الماركة' }, { k: 'models', t: 'models', label: 'الموديل' },
    { k: 'box', t: 'chips', label: 'العلبة والأوراق', opts: [['any', 'مو مهم'], ['yes', 'لازم تكون معها']] },
  ],
  furniture: [
    { k: 'brand', t: 'brand', label: 'النوع' }, { k: 'models', t: 'models', label: 'الستايل' },
    { k: 'color', t: 'text', label: 'اللون المفضل', ph: 'مثال: بيج أو رمادي' },
  ],
  plumb: [{ k: 'job', t: 'multi', label: 'نوع المشكلة', opts: [['leak', 'تسريب'], ['block', 'انسداد'], ['heater', 'سخان'], ['install', 'تركيب أدوات صحية']] }, RF_TIME],
  elec: [{ k: 'job', t: 'multi', label: 'نوع الشغل', opts: [['fault', 'عطل كهربائي'], ['lights', 'تركيب إنارة'], ['sockets', 'أفياش ومفاتيح'], ['panel', 'طبلون']] }, RF_TIME],
  ac: [
    { k: 'job', t: 'multi', label: 'نوع الشغل', opts: [['clean', 'تنظيف'], ['gas', 'تعبئة فريون'], ['fix', 'صيانة عطل'], ['install', 'تركيب']] },
    { k: 'actype', t: 'chips', label: 'نوع المكيف', opts: [['split', 'سبليت'], ['window', 'شباك'], ['central', 'مركزي']] },
    { k: 'units', t: 'chips', label: 'عدد المكيفات', opts: [['1', 'مكيف واحد'], ['2', 'مكيفين'], ['3', '3 مكيفات'], ['4', '4 وأكثر']] }, RF_TIME,
  ],
  move: [
    { k: 'to', t: 'hood', label: 'النقل إلى حي' },
    { k: 'rooms', t: 'chips', label: 'حجم العفش', opts: [['1', 'غرفة'], ['2', 'غرفتين'], ['3', '3 غرف'], ['4', '4 وأكثر']] },
    { k: 'floor', t: 'chips', label: 'الدور', opts: [['g', 'أرضي'], ['lift', 'فيه مصعد'], ['nolift', 'بدون مصعد']] },
    { k: 'assemble', t: 'chips', label: 'فك وتركيب', opts: [['yes', 'أبي فك وتركيب'], ['no', 'نقل بس']] },
  ],
  repair: [
    { k: 'device', t: 'chips', label: 'الجهاز', opts: [['phone', 'جوال'], ['laptop', 'لابتوب'], ['tv', 'تلفزيون'], ['appliance', 'جهاز منزلي']] },
    { k: 'dmodel', t: 'text', label: 'الماركة والموديل', ph: 'مثال: آيفون 13' },
  ],
  clean: [
    { k: 'place', t: 'chips', label: 'المكان', opts: [['apt', 'شقة'], ['villa', 'فيلا'], ['majlis', 'مجلس'], ['office', 'مكتب']] },
    { k: 'job', t: 'multi', label: 'المطلوب', opts: [['full', 'تنظيف شامل'], ['sofa', 'كنب وسجاد'], ['tanks', 'خزانات']] },
  ],
  tutor: [
    { k: 'subject', t: 'chips', label: 'المادة', opts: [['math', 'رياضيات'], ['eng', 'إنجليزي'], ['sci', 'علوم'], ['ar', 'لغتي'], ['other', 'مادة ثانية']] },
    { k: 'grade', t: 'chips', label: 'المرحلة', opts: [['prim', 'ابتدائي'], ['mid', 'متوسط'], ['high', 'ثانوي'], ['uni', 'جامعة']] },
    { k: 'mode', t: 'chips', label: 'طريقة الدرس', opts: [['home', 'حضوري'], ['online', 'أونلاين'], ['any', 'أي واحد']] },
  ],
};
const MMODES = [['any', 'أي موديل'], ['one', 'موديل محدد'], ['multi', 'أكثر من موديل']];
const reqFields = r => (r.type === 'service' ? RF[r.scat] : RF[r.cat]) || [];
const optLabel = (f, v) => (f.opts.find(o => o[0] === v) || [, v])[1];
const yearsText = s => s.yFrom && s.yTo ? `${s.yFrom}–${s.yTo}` : s.yFrom ? `${s.yFrom} وأحدث` : s.yTo ? `${s.yTo} وأقدم` : 'أي سنة';

/* قيم الحقول كقائمة [عنوان, [قيم]] — كل قيمة نص مستقل عشان تنترجم صح */
function reqSpecRows(r) {
  const s = r.specs || {}, rows = [];
  reqFields(r).forEach(f => {
    if (f.t === 'brand') { if (s.brand && s.brand !== 'any') rows.push([f.label, [brandName(r.cat, s.brand)]]); else if (s.brand === 'any') rows.push([f.label, [f.label === 'النوع' ? 'أي نوع' : 'أي شركة']]); }
    else if (f.t === 'models') {
      if (!s.brand || s.brand === 'any') return;
      const ms = (s.models || []).map(m => modelName(r.cat, s.brand, m)).filter(Boolean);
      if (!ms.length || s.mmode === 'any') rows.push([f.label, ['أي موديل']]);
      else rows.push([s.mmode === 'multi' && ms.length > 1 ? 'الموديلات' : f.label, ms.flatMap((m, i) => i ? ['أو', m] : [m])]);
    }
    else if (f.t === 'years') { if (s.yFrom || s.yTo) rows.push([f.label, [yearsText(s)]]); }
    else if (f.t === 'multi') { if (s[f.k]?.length) rows.push([f.label, s[f.k].map(v => optLabel(f, v))]); }
    else if (f.t === 'chips') { if (s[f.k]) rows.push([f.label.replace(' (اختياري)', ''), [optLabel(f, s[f.k])]]); }
    else if (s[f.k]) rows.push([f.label, [s[f.k]]]);
  });
  return rows;
}
const specValsHTML = vals => vals.map(v => `<span class="sv ${v === 'أو' ? 'or' : ''}">${esc(String(v))}</span>`).join('');

/* حقول النموذج */
function reqFieldsFormHTML(d) {
  const fl = reqFields(d); if (!fl.length) return '';
  const s = d.specs = d.specs || {};
  const ch = (k, v, on, t, act = 'rs-set') => `<button type="button" class="chip ${on ? 'on' : ''}" data-action="${act}" data-k="${k}" data-v="${v}">${esc(t)}</button>`;
  const tx = taxoOf(d.cat);
  return `<div class="rq-specs"><div class="rq-specs-h"><b>حدّد اللي تبيه بالضبط <small>(اختياري)</small></b><span>نوصّل طلبك للي عندهم نفس الشي بالضبط، وننبهك بالإعلانات المطابقة. اضغط الخيار مرة ثانية تلغيه</span></div>` + fl.map(f => {
    if (f.t === 'brand') return `<div class="field"><label>${f.label}</label><div class="chips wrap">${ch('brand', 'any', !s.brand || s.brand === 'any', f.label === 'النوع' ? 'أي نوع' : 'أي شركة')}${tx.brands.map(b => ch('brand', b.id, s.brand === b.id, tn(b.n))).join('')}</div></div>`;
    if (f.t === 'models') {
      const b = s.brand && s.brand !== 'any' && taxoBrand(d.cat, s.brand); if (!b) return '';
      const mode = s.mmode || 'any';
      return `<div class="field"><label>${f.label}</label><div class="seg-mini">${MMODES.map(([k, t]) => ch('mmode', k, mode === k, t)).join('')}</div>
        ${mode === 'any' ? '' : `<p class="f-note" style="margin:8px 0 6px">${mode === 'one' ? 'اختر الموديل' : 'اختر كل الموديلات اللي تناسبك'}</p><div class="chips wrap">${b.models.map(m => ch('models', m[0], (s.models || []).includes(m[0]), IS_EN ? m[2] : m[1], 'rs-model')).join('')}</div>`}</div>`;
    }
    if (f.t === 'years') {
      const opt = (cur, ph) => `<option value="">${ph}</option>` + YEARS.map(y => `<option ${+cur === y ? 'selected' : ''}>${y}</option>`).join('');
      return `<div class="field"><label>${f.label}</label><div class="rq-yrs"><select class="input" data-spec="yFrom">${opt(s.yFrom, 'من أي سنة')}</select><span>إلى</span><select class="input" data-spec="yTo">${opt(s.yTo, 'لأي سنة')}</select></div></div>`;
    }
    if (f.t === 'chips') return `<div class="field"><label>${f.label}</label><div class="chips wrap">${f.opts.map(([v, t]) => ch(f.k, v, s[f.k] === v, t)).join('')}</div></div>`;
    if (f.t === 'multi') return `<div class="field"><label>${f.label} <small>اختياري، وتقدر تختار أكثر من واحد</small></label><div class="chips wrap">${(f.k === 'job' && !f.opts.some(x => x[0] === 'other') ? [...f.opts, ['other', 'شي ثاني (وضّحه بالتفاصيل)']] : f.opts).map(([v, t]) => ch(f.k, v, (s[f.k] || []).includes(v), t, 'rs-multi')).join('')}</div></div>`;
    if (f.t === 'hood') return `<div class="field"><label>${f.label}</label><select class="input" data-spec="${f.k}"><option value="">اختر الحي</option>${hoodSelectOpts(s[f.k])}</select></div>`;
    return `<div class="field"><label>${f.label}</label><input class="input" data-spec="${f.k}" maxlength="40" value="${esc(s[f.k] || '')}" placeholder="${f.ph || ''}"></div>`;
  }).join('') + '</div>';
}
function bindReqFields(o) {
  const d = o.data.d; d.specs = d.specs || {};
  $$('[data-spec]', o.el).forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { d.specs[el.dataset.spec] = el.value; }));
}
Object.assign(EXTRA_ACTIONS, {
  'rs-set': d => {
    const o = rnO(); if (!o) return; const s = o.data.d.specs = o.data.d.specs || {};
    if (d.k === 'brand' && s.brand !== d.v) { s.models = []; s.mmode = 'any'; }
    if (d.k === 'mmode' && d.v === 'one') s.models = (s.models || []).slice(0, 1);
    // tapping the chosen chip again clears it (these are all optional)
    if (s[d.k] === d.v) s[d.k] = (d.k === 'brand' || d.k === 'mmode') ? 'any' : undefined; else s[d.k] = d.v;
    haptic(5); rerenderKeep(o);
  },
  'rs-multi': d => { const o = rnO(); if (!o) return; const s = o.data.d.specs = o.data.d.specs || {}; const a = s[d.k] || []; s[d.k] = a.includes(d.v) ? a.filter(x => x !== d.v) : [...a, d.v]; haptic(5); rerenderKeep(o); },
  'rs-model': d => {
    const o = rnO(); if (!o) return; const s = o.data.d.specs; const a = s.models || [];
    s.models = s.mmode === 'one' ? (a[0] === d.v ? [] : [d.v]) : (a.includes(d.v) ? a.filter(x => x !== d.v) : [...a, d.v]);
    haptic(5); rerenderKeep(o);
  },
});

/* ── التعليقات على الطلب ── */
const RQ_SEED_COMMENTS = {
  b1: [['منيرة', 'عندي واحد بس سعته 128، يمشي معك؟'], ['سعود', '@منيرة لا للأسف أبي 256 وفوق'], ['فيصل', 'السعر شوي قليل على الحالة اللي تبيها 😅']],
  s1: [['سلمان', 'الحي فيه سباكين كثير، جرّب مؤسسة النخبة'], ['أبو ناصر', 'شاكر لك، بس أبي أحد يجي اليوم إذا أمكن 🙏']],
  s2: [['أبو يزن للخدمات', 'عندنا دينا وعمال فك وتركيب، راسلتك بالخاص 👍']],
  b3: [['خالد', 'ممشى 150 ألف صعب تلقاه بهالسعر، بس الله يوفقك']],
};
function migrateV9(S) {
  if (S.v9) return;
  (S.buyerRadars || []).forEach(r => {
    r.comments = r.comments || (RQ_SEED_COMMENTS[r.id] || []).map(([by, text], i) => ({ id: 'rc' + r.id + i, by, text, t: r.createdAt + (i + 1) * 47 * 60e3, likes: (hashStr(r.id + i) % 5), liked: false }));
    if (r.specs) return;
    const s = {};
    if (r.type === 'item' && taxoOf(r.cat)) {
      const x = detectTaxo(r.cat, `${r.item} ${r.note || ''}`);
      if (x.brand) { s.brand = x.brand; s.mmode = x.model ? 'one' : 'any'; s.models = x.model ? [x.model] : []; }
      const y = String(r.note || '').match(/(19[89]\d|20[0-3]\d)/); if (y && r.cat === 'cars') s.yFrom = y[1];
      if (r.cat === 'cars' && /150/.test(r.note || '')) s.km = '150';
      if (r.cat === 'phones' && /256/.test(r.item + (r.note || ''))) s.storage = ['256'];
    }
    Object.assign(s, { s1: { job: ['leak'], time: 'pm' }, s2: { to: 'الياسمين', rooms: '3', floor: 'nolift', assemble: 'yes' }, s3: { device: 'phone', dmodel: 'آيفون 13' }, s4: { subject: 'math', grade: 'mid', mode: 'any' } }[r.id] || {});
    r.specs = s;
  });
  S.v9 = true;
}
function reqCommentsHTML(r, keep = '') {
  const cs0 = [...(r.comments || [])].sort((a, b) => a.t - b.t), cs = [...cs0.filter(c => c.pinned), ...cs0.filter(c => !c.pinned)];
  return `<div class="d-sec" id="rqC"><h3>الأسئلة والتعليقات <span class="c num">${cs.length}</span></h3>
    ${cs.length ? cs.map(c => `<div class="rc">
      ${avaHTML(c.by, 'sm')}<div class="rc-b"><div class="rc-top"><b>${esc(c.by)}</b>${c.by === r.name ? '<span class="off-tag">صاحب الطلب</span>' : ''}${c.pinned ? '<span class="s-tag pin">📌 مثبّت</span>' : ''}${c.phonePrivate && canSeePhone(r.mine, c) ? '<span class="s-tag priv">🔒 الرقم لك بس</span>' : ''}${c.edited ? '<span class="ed">(معدّل)</span>' : ''}<span>${timeAgo(c.t)}</span></div>
      <p>${esc(canSeePhone(r.mine, c) ? c.text : maskPhones(c.text)).split(PHONE_MASK).join('<span class="ph-mask">' + PHONE_MASK + '</span>')}</p>
      <div class="rc-acts"><button class="${c.liked ? 'on' : ''}" data-action="rc-like" data-id="${r.id}" data-c="${c.id}">${c.liked ? '♥' : '♡'} <span class="num">${c.likes || ''}</span></button><button data-action="rc-reply" data-name="${esc(c.by)}">رد</button><button class="cmt-more" data-action="cm-menu" data-k="r" data-p="${r.id}" data-c="${c.id}" aria-label="خيارات التعليق">⋯</button></div></div></div>`).join('')
      : '<p class="hint">ما فيه تعليقات — اسأل صاحب الطلب أو علّق 👋</p>'}
    <form class="cmt-form rc-form" data-form="rc" data-id="${r.id}"><input name="c" maxlength="1000" placeholder="اسأل عن الطلب أو علّق…" autocomplete="off" value="${esc(keep)}"><button class="send" aria-label="نشر">${icon('send', 'sm flip')}</button></form>
    <p class="f-note" style="margin:6px 0 0">${icon('shield', 'xs')} التعليقات يشوفها الكل — ولو كتبت رقمك تقدر تخليه لصاحب الطلب بس</p></div>`;
}
const rqOv = id => stack.find(x => x.type === 'wanted' && x.data.id === id);
function rqRerender(id) { const o = rqOv(id); if (o) OVR_WANTED.render(o); }
Object.assign(EXTRA_ACTIONS, {
  'rc-like': d => { const r = reqById(d.id), c = r?.comments.find(x => x.id === d.c); if (!c) return; if (requireLogin('عشان تتفاعل')) return; c.liked = !c.liked; c.likes = (c.likes || 0) + (c.liked ? 1 : -1); save(); haptic(6); rqRerender(r.id); },
  'rc-reply': d => { const i = $('#rqC input[name=c]', stack.at(-1)?.el); if (!i) return; i.value = `@${d.name} `; i.focus(); },
  'rc-del': d => { const r = reqById(d.id); if (!r) return; r.comments = r.comments.filter(x => x.id !== d.c); save(); toast('تم حذف تعليقك'); rqRerender(r.id); },
});
Object.assign(EXTRA_FORMS, {
  rc: f => {
    if (requireLogin('عشان تعلّق')) return;
    const r = reqById(f.dataset.id), txt = f.c.value.trim(); if (!r || !txt) return;
    r.comments = r.comments || [];
    r.comments.push({ id: 'rc' + uid(), by: USER.name, text: txt, t: Date.now(), likes: 0 });
    save(); haptic(8); toast('تم نشر تعليقك 💬'); rqRerender(r.id);
    if (!reqMine(r)) setTimeout(() => {
      const rr = reqById(r.id); if (!rr) return;
      rr.comments.push({ id: 'rc' + uid(), by: rr.name, text: `@${USER.name} هلا والله، الطلب للحين قائم 👍 إذا عندك راسلني بالخاص`, t: Date.now(), likes: 0 });
      save(); rqRerender(rr.id);
    }, 5000);
  },
});

/* ── الرجوع: زر الرجوع بالجوال/المتصفح يقفل آخر صفحة بدل ما يطلع من التطبيق ── */
let navGuard = false, navSkip = false, sheetOn = false;
const anyOpen = () => stack.length > 0 || sheetOn;
function navSync() {
  if (anyOpen() && !navGuard) { history.pushState({ souq: 1 }, ''); navGuard = true; }
  else if (!anyOpen() && navGuard) { navGuard = false; navSkip = true; history.back(); }
}
const navLater = () => { clearTimeout(navLater.t); navLater.t = setTimeout(navSync, 0); };
window.addEventListener('popstate', () => {
  if (window.__navV2) return; // fixes.js installs the one-step handler; this legacy one must never pop a second page
  if (navSkip) { navSkip = false; return; }
  navGuard = false;
  if (sheetOn) closeSheet(); else if (stack.length) pop();
  navLater();
});
window.addEventListener('DOMContentLoaded', () => {

  const _push = push, _pop = pop, _clear = clearStack, _open = openSheet, _close = closeSheet;
  window.push = function (...a) { const o = _push(...a); navLater(); return o; };
  window.pop = function () {
    const top = stack.at(-1); _pop(); navLater();
    if (top?.type === 'wanted' && top.data.fromAll) setTimeout(() => { { openSheet(wantedAllHTML(top.data.fromAll)); const b = $('.sheet .sheet-body'); if (b && ui.wAllY) b.scrollTop = ui.wAllY; } }, 60);
  };
  window.clearStack = function () { _clear(); navLater(); };
  window.openSheet = function (...a) { const r = _open(...a); sheetOn = true; navLater(); return r; };
  window.closeSheet = function (...a) { sheetOn = false; const r = _close(...a); navLater(); return r; };
  ACTIONS['wanted-all'] = () => { ui.wAllF = 'all'; ui.wAllY = 0; openSheet(wantedAllHTML('all')); };
  ACTIONS['wanted-cat'] = d => { const b = $('.sheet .sheet-body'); if (b) { ui.wAllF = d.v; b.innerHTML = wantedAllHTML(d.v); haptic(5); } };
  ACTIONS['req-open'] = d => {
    const fromAll = sheetOn && $('.sheet .w-list') ? (ui.wAllF || 'all') : null;
    if (fromAll) ui.wAllY = $('.sheet .sheet-body')?.scrollTop || 0;
    closeSheet(true); push('wanted', { id: d.id, fromAll });
  };
});

/* =========================================================
   v3.4 — صفحة «مطلوب» كاملة بنفس أدوات «أحدث الإعلانات»
   (الترتيب، يبيه اليوم، طريقة العرض) والشريط يثبت فوق وأنت تنزل
   ========================================================= */
const W_SORTS = {
  new: ['الأحدث', '🆕', 'آخر الطلبات المنشورة', (a, b) => b.createdAt - a.createdAt],
  near: ['الأقرب', '📍', 'الأقرب لحيّك', (a, b) => reqDist(a) - reqDist(b)],
  budget: ['الأعلى ميزانية', '💰', 'اللي ميزانيتهم أكبر أول', (a, b) => (b.maxPrice || 0) - (a.maxPrice || 0)],
  fresh: ['الأقل ردود', '🙋', 'فرصتك أكبر إنك أول واحد يرد', (a, b) => ((a.offers || 0) + a.responses.length) - ((b.offers || 0) + b.responses.length)],
};
const wSet = () => { const s = S.settings; s.wSort = W_SORTS[s.wSort] ? s.wSort : 'new'; s.wView = s.wView === 'list' ? 'list' : 'grid'; return s; };
function wantedListBody(o) {
  const s = wSet(), f = o.data.f || 'all';
  const all = (S.buyerRadars || []).filter(r => !r.done);
  const list = all.filter(r => reqPass(r, f)).filter(r => !ui.wToday || reqToday(r)).sort(W_SORTS[s.wSort][3]);
  const chips = [['all', 'الكل'], ['item', '🛍️ أغراض'], ['service', '🛠️ خدمات'], ...CATS.map(c => [c.id, c.name]), ...SVC_CATS.map(x => [x[0], `${x[2]} ${x[1]}`])];
  return `
    <div class="w-stick">
      <div class="chips w-cats">${chips.map(([id, n]) => { const k = all.filter(r => reqPass(r, id)).length; return k || id === f ? `<button class="chip sm ${f === id ? 'on' : ''}" data-action="wanted-cat" data-v="${id}">${n} <span class="cnt num">${k}</span></button>` : ''; }).join('')}</div>
      <div class="view-bar">
        <button class="chip sm" data-action="w-sort">${icon('sliders', 'xs')} ${W_SORTS[s.wSort][0]} ${icon('chev', 'xs')}</button>
        <button class="chip sm ${ui.wToday ? 'on' : ''}" data-action="w-today">⚡ يبيه اليوم</button>
        <div class="views">${[['grid', 'grid', 'شبكة'], ['list', 'list', 'قائمة']].map(([v, ic, lb]) => `<button class="${s.wView === v ? 'on' : ''}" data-action="w-view" data-v="${v}" aria-label="${lb}">${icon(ic, 'sm')}</button>`).join('')}</div>
      </div>
    </div>
    <div class="w-count">${list.length < all.length ? `يظهر ${list.length} من ${all.length} طلب <button class="link" data-action="w-reset">اعرض الكل</button>` : `${list.length} طلب`}</div>
    ${list.length ? (s.wView === 'list'
      ? `<div class="w-list">${list.map(r => `<div class="w-row" data-action="req-open" data-id="${r.id}" role="button"><span class="w-ico">${reqIco(r)}</span>
          <div class="w-rb"><b>${esc(r.item)}</b><span class="num">${reqBudget(r)} · ${esc(r.hoodName)} · ${kmOf(reqDist(r))} كم</span><span>${reqToday(r) ? '⚡ يبيه اليوم · ' : ''}${timeAgo(r.createdAt)} · ${(r.offers || 0) + r.responses.length} ردود</span></div>
          ${icon('chevL', 'xs')}</div>`).join('')}</div>`
      : `<div class="w-grid">${list.map(wantedCardHTML).join('')}</div>`)
      : `<div class="empty">ما فيه طلبات بهذا الفلتر${ui.wToday ? '<br><button class="link" data-action="w-today">اعرض كل الطلبات</button>' : ''}</div>`}
    <div style="height:30px"></div>`;
}
const OVR_WANTEDLIST = {
  refresh(o) { this.paint(o); },
  render(o) {
    o.el.innerHTML = `
      <div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>مطلوب</h2>
        <button class="ibtn" data-action="wmap" aria-label="الخريطة">${icon('map', 'sm')}</button>
        <button class="ibtn lime" data-action="req-new" aria-label="اطلب شي">${icon('plus', 'sm')}</button></div>
      <div class="scroll"><div class="wl-head"><p class="sub">ناس يدوّرون على أغراض أو يحتاجون خدمات — إذا عندك، رد عليهم مباشرة.</p></div><div id="wlBody"></div></div>`;
    this.paint(o);
  },
  paint(o) {
    const sc = $('.scroll', o.el), y = sc.scrollTop, cx = $('.w-cats', o.el)?.scrollLeft || 0;
    $('#wlBody', o.el).innerHTML = wantedListBody(o);
    sc.scrollTop = y; const c = $('.w-cats', o.el); if (c) c.scrollLeft = cx;
  },
};
const wlO = () => curOv('wantedlist');
Object.assign(EXTRA_ACTIONS, {
  'w-sort': () => {
    const cur = wSet().wSort;
    openSheet(`<h3>ترتيب الطلبات</h3><p class="sub">اختر كيف تبي تشوف الطلبات</p>
      ${Object.entries(W_SORTS).map(([k, [n, e, d]]) => `<button class="opt ${cur === k ? 'on' : ''}" data-action="w-sort-set" data-v="${k}"><span class="e">${e}</span><span><b>${n}</b><span>${d}</span></span>${cur === k ? icon('check', 'sm') : ''}</button>`).join('')}`);
  },
  'w-sort-set': d => { S.settings.wSort = d.v; save(); closeSheet(); haptic(6); const o = wlO(); if (o) OVR_WANTEDLIST.paint(o); },
  'w-reset': () => { ui.wToday = false; const o = wlO(); if (o) { o.data.f = 'all'; OVR_WANTEDLIST.paint(o); } },
  'w-today': () => { ui.wToday = !ui.wToday; haptic(5); const o = wlO(); if (o) OVR_WANTEDLIST.paint(o); },
  'w-view': d => { S.settings.wView = d.v; save(); haptic(5); const o = wlO(); if (o) OVR_WANTEDLIST.paint(o); },
});
window.addEventListener('DOMContentLoaded', () => {
  // الفلاتر تبدأ من جديد كل ما تفتح الصفحة — عشان «عرض الكل (13)» يعرض الـ13 فعلاً
  ACTIONS['wanted-all'] = d => { closeSheet(true); ui.wToday = false; delete S.settings.wToday; push('wantedlist', { f: d?.v || 'all' }); };
  ACTIONS['wanted-cat'] = d => { const o = wlO(); if (!o) return; o.data.f = d.v; haptic(5); OVR_WANTEDLIST.paint(o); };
});
