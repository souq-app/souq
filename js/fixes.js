/* =========================================================
   Round of UX fixes (loaded last):
   1) Saudi dialect request verbs (دور لي / شوف لي / جيب لي …) never become part of the item
   2) iPhone mic indicator: release the audio session after recognition ends
   3) Home: compact sticky header + bottom bar hides while scrolling down
   4) Home filter sheet: updates in place, tap again to deselect, reset, dot on the icon
   5) Assistant: send button, last actions never hidden behind the composer
   ========================================================= */
(() => {
  /* ── 1) dialect ── */
  const MARKS = /[​-‏ـً-ْ]/g;
  const REQ = [
    /(^|\s)و?[تاين]?دور(?:و|ي|ين)?\s*(?:لي|لنا)?(?=\s|$)/g,
    /(^|\s)و?[تاين]?دورلي(?=\s|$)/g,
    /(^|\s)و?[تاين]?(?:شوف|طلع|لق|ابحث|بحث)(?:و|ي)?\s*(?:لي|لنا)(?=\s|$)/g,
    /(^|\s)(?:جيب|هات|عط|اعط)(?:و|ي)?\s*(?:لي|لنا)(?=\s|$)/g,
    /(^|\s)(?:ابيك|ابغاك|ابغيك|تكفى|تكفي|لو\s+سمحت|الله\s+يعافيك|يعطيك\s+العافيه)(?=\s|$)/g,
  ];
  const COND_USED = /(^|\s)(?:مستخدم|مستخدمه|مستعمل|مستعمله)(?=\s|$)/;
  const DROP = new Set(['مستخدم', 'مستخدمه', 'مستعمل', 'مستعمله', 'جديد', 'جديده', 'نظيف', 'نظيفه', 'دور', 'تدور', 'ادور', 'دورلي', 'لي', 'شوف', 'جيب', 'هات']);
  const cleanReq = q => { let t = norm(String(q || '').replace(MARKS, '')); REQ.forEach(re => { t = t.replace(re, ' '); }); return t.replace(/\s+/g, ' ').trim(); };
  window.cleanReq = cleanReq;

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    if (typeof smartFilters === 'function') {
      const _sf = smartFilters;
      smartFilters = function (q, ...rest) {
        const c = cleanReq(q);
        const f = _sf.call(this, c || q, ...rest);
        if (f) {
          if (Array.isArray(f.kws)) f.kws = f.kws.filter(k => !DROP.has(norm(k)));
          if (!f.cond && COND_USED.test(c)) f.cond = 'مستعمل';
          if (c) f.q = c;
        }
        return f;
      };
      filtersFromQuery = q => smartFilters(q);
    }
  }, 0));

  /* ── 2) iPhone mic: after recognition ends, open+close the mic once so iOS drops the orange dot ── */
  /* (round 32) no more open+close trick (it re-lit the dot); every recognizer and mic stream is tracked
     and killed the moment the voice sheet closes, the tab/page changes or the app goes to background */
  const RECS = new Set(), STREAMS = new Set();
  const voiceOpen = () => !!document.querySelector('#sheet-root .voice');
  const noteRec = () => typeof rec !== 'undefined' && rec.mr && rec.mr.state === 'recording';
  window.souqMicKill = (force = false) => {
    if (!force && voiceOpen()) return;
    RECS.forEach(r => { r.onresult = r.onend = r.onerror = null; window.souqRecOff(r); });
    if (!force && noteRec()) return;
    STREAMS.forEach(s => s.getTracks().forEach(t => { try { t.stop(); } catch { } })); STREAMS.clear();
  };
  const gum2 = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
  if (gum2) navigator.mediaDevices.getUserMedia = async c => { const s = await gum2(c); STREAMS.add(s); return s; };
  // background / leaving the page: smart.js «souqStopMic» calls souqMicKill(true) (one listener, not two)
  // iPhone: every new recognizer opened its own mic session, and abort() on one that had already ended could
  // keep the orange dot on. Now the whole app shares ONE recognizer; it is stopped only while it is live —
  // stop() first (iOS releases the mic on a clean stop), abort() only if it is still live a moment later.
  window.souqRecOff = r => {
    if (!r || !r._live || r._offT) return; // already stopping: one stop() per session
    // an ad told on the computer: a short pause is not the end, so it stops only after 2.5 quiet seconds (closing or «تم» clears onresult and stops at once)
    clearTimeout(r._quiet); if (r._long && r.onresult) { r._quiet = setTimeout(() => { r._long = false; window.souqRecOff(r); }, 2500); return; }
    try { r.stop(); } catch { }
    r._offT = setTimeout(() => { r._offT = 0; if (r._live) { try { r.abort(); } catch { } } }, 400);
  };
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(n => {
    const SR = window[n]; if (!SR) return;
    let one = null;
    const W = function () {
      if (one) return one;
      const r = one = new SR(); r._live = false; RECS.add(r);
      // live from the moment start() succeeds (a close right after tapping the mic must still stop it)
      const st = r.start.bind(r); r.start = () => { clearTimeout(r._quiet); r._long = !!window.__souqLongTalk?.(); if (r._long) r.continuous = true; st(); r._live = true; };
      r.addEventListener('start', () => { r._live = true; });
      r.addEventListener('end', () => { r._live = false; clearTimeout(r._offT); clearTimeout(r._quiet); r._offT = 0; });
      return r;
    };
    W.prototype = SR.prototype;
    window[n] = W;
  });

  /* ── 3) bottom bar hides on scroll down (home + wanted), comes back on scroll up ── */
  let lastY = 0;
  document.addEventListener('scroll', e => {
    if (typeof baseEl !== 'function' || e.target !== baseEl()) return;
    const bar = document.querySelector('.tabbar'); if (!bar) return;
    const y = e.target.scrollTop;
    if (document.documentElement.classList.contains('desk') || !['home', 'wanted'].includes(ui.tab)) { bar.classList.remove('scrollhide'); lastY = y; return; }
    if (y > lastY + 6 && y > 160) bar.classList.add('scrollhide');
    else if (y < lastY - 6 || y < 80) bar.classList.remove('scrollhide');
    lastY = y;
  }, true);

  /* ── 4) filter sheet ── */
  const fActive = () => (typeof h2SortKey === 'function' && !['auto', 'new', 'fresh'].includes(h2SortKey())) || !!S.settings.homeConfirmed || S.settings.homeKind === 'want' || S.settings.homeKind === 'sale';
  const markFilter = () => document.querySelectorAll('[data-action="home-filter"]').forEach(b => b.classList.toggle('has-dot', fActive()));
  window.markFilter = markFilter;
  const syncSheet = () => {
    const sh = document.querySelector('#sheet-root .sheet'); if (!sh) return;
    const cur = h2SortKey(), v = h2View();
    sh.querySelectorAll('[data-action="h2-sort"]').forEach(b => b.classList.toggle('on', b.dataset.v === cur));
    sh.querySelectorAll('[data-action="h2-view"]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    sh.querySelectorAll('[data-action="h2-confirmed"]').forEach(b => b.classList.toggle('on', !!S.settings.homeConfirmed));
    const r = sh.querySelector('[data-action="h2-reset"]'); if (r) r.hidden = !fActive();
  };
  const after = () => { save(); haptic?.(5); refreshHomeList(); syncSheet(); markFilter(); };

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    if (typeof h2FilterSheet === 'function') {
      const _fs = h2FilterSheet;
      h2FilterSheet = function () {
        _fs.apply(this, arguments);
        const done = document.querySelector('#sheet-root .sheet .h2-primary');
        done?.insertAdjacentHTML('beforebegin', `<button class="btn block h2-reset" data-action="h2-reset" ${fActive() ? '' : 'hidden'}>${icon('x', 'sm')} إلغاء الفلاتر والرجوع للوضع العام</button>`);
      };
    }
    Object.assign(ACTIONS, {
      // tap the selected sort again → back to the default
      'h2-sort': d => { S.settings.homeSort = (h2SortKey() === d.v && d.v !== 'auto') ? 'auto' : d.v; after(); },
      'h2-confirmed': () => { S.settings.homeConfirmed = !S.settings.homeConfirmed; after(); },
      'h2-view': d => { setH2View(d.v); after(); },
      'h2-reset': () => { S.settings.homeSort = 'auto'; S.settings.homeConfirmed = false; after(); toast('رجعت الرئيسية للوضع العام'); },
    });
    if (typeof refreshHomeList === 'function') { const _r = refreshHomeList; refreshHomeList = function () { const x = _r.apply(this, arguments); markFilter(); return x; }; }
    if (typeof renderHome === 'function') { const _h = renderHome; renderHome = function () { const x = _h.apply(this, arguments); markFilter(); return x; }; }
    if (typeof setTab === 'function') { const _t = setTab; setTab = function () { document.querySelector('.tabbar')?.classList.remove('scrollhide'); return _t.apply(this, arguments); }; }

    /* ── 5) assistant send button ── */
    if (typeof renderAssistant === 'function') {
      const _ra = renderAssistant;
      renderAssistant = function () {
        const x = _ra.apply(this, arguments);
        const f = document.querySelector('#screen form[data-form="assistant"]');
        if (f && !f.querySelector('.as-send')) f.insertAdjacentHTML('beforeend', `<button type="submit" class="send as-send" aria-label="إرسال">${icon('send', 'sm')}</button>`);
        return x;
      };
    }
    if (ui.tab === 'assistant' || ui.tab === 'home') renderTab?.();
    markFilter();
  }, 0));
})();

/* ── round 2: header returns on scroll up; favorites page ── */
(() => {
  let lastY = 0;
  document.addEventListener('scroll', e => {
    if (typeof baseEl !== 'function' || e.target !== baseEl()) return;
    const el = e.target, y = el.scrollTop;
    if (ui.tab !== 'home' || !el.classList.contains('deep')) { el.classList.remove('hdr-hide'); lastY = y; return; }
    if (y > lastY + 6) el.classList.add('hdr-hide');
    else if (y < lastY - 6) el.classList.remove('hdr-hide');
    lastY = y;
  }, true);

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    OVR.favs = {
      render(o) {
        const favs = S.favorites.map(findL).filter(l => l && l.status === 'active');
        o.el.innerHTML = `
          <div class="ohead">
            <button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button>
            <h2>المفضلة</h2><span style="width:40px"></span>
          </div>
          ${favs.length ? (h2Phone() ? `<div class="c-home">${adsHTML(favs, { view: 'list' })}</div>` : `<div class="h2-rows">${favs.map((l, i) => h2RowHTML(l, i)).join('')}</div>`)
            : '<div class="empty"><div class="e">🤍</div>ما عندك مفضلة للحين.<br>اضغط القلب على أي إعلان.</div>'}`;
      },
      refresh(o) { const y = o.el.scrollTop; this.render(o); o.el.scrollTop = y; },
    };
    ACTIONS['open-favs'] = () => push('favs');
  }, 0));
})();

/* ── round 3: floating header that never changes the page layout (no jump), for home + wanted ── */
(() => {
  const dockOn = () => ['home', 'wanted'].includes(ui.tab) && !document.documentElement.classList.contains('desk');
  function mountDock() {
    const el = baseEl(); if (!el || !dockOn()) return;
    el.querySelectorAll(':scope > .fdock').forEach(d => d.remove());
    let inner = '';
    if (ui.tab === 'home') {
      const d = el.querySelector('.h2-top .home-dock'); if (!d) return;
      d.querySelector('.hd-view')?.remove();
      inner = d.innerHTML; d.remove();
    } else {
      const cats = el.querySelector('.w-cats'); if (!cats) return;
      inner = `<div class="hd-row">
        <button class="hd-search" data-action="w2-focus">${icon('search', 'xs')}<span>${esc(ui.wq || 'ابحث في الطلبات')}</span></button>
        <button class="ibtn sm" data-action="w2-filter" aria-label="فلترة">${icon('sliders', 'xs')}</button>
        <button class="ibtn sm" data-action="go-top" aria-label="للأعلى">${icon('chev', 'xs up')}</button>
      </div>
      <div class="hd-chips">${[...cats.querySelectorAll('.chip')].map(c => c.outerHTML.replace('class="chip', 'class="chip sm')).join('')}</div>`;
    }
    el.insertAdjacentHTML('afterbegin', `<div class="fdock"><div class="hd-in">${inner}</div></div>`);
    const on = el.querySelector('.fdock .chip.on'), row = el.querySelector('.fdock .hd-chips');
    if (on && row) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    sync(el);
  }
  window.mountDock = mountDock;
  let lastY = 0;
  function sync(el, y = el.scrollTop) {
    const anchor = el.querySelector(ui.tab === 'home' ? '.h2-cats' : '.w-cats');
    const past = !!anchor && anchor.getBoundingClientRect().bottom < el.getBoundingClientRect().top + 4;
    const down = y > lastY + 4, up = y < lastY - 4;
    if (!past) el.classList.remove('dock-show');
    else if (up) el.classList.add('dock-show');
    else if (down) el.classList.remove('dock-show');
    if (up || down) lastY = y;
  }
  document.addEventListener('scroll', e => {
    if (typeof baseEl !== 'function' || e.target !== baseEl() || !dockOn()) return;
    sync(e.target);
  }, true);

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const wrap = name => { const f = window[name]; if (typeof f !== 'function') return; window[name] = function () { const x = f.apply(this, arguments); try { lastY = baseEl().scrollTop; mountDock(); } catch { } return x; }; };
    // renderHome/renderWantedV2 are globals; wrap after the others so the dock is mounted last
    const _rh = renderHome; renderHome = function () { const x = _rh.apply(this, arguments); lastY = baseEl().scrollTop; mountDock(); return x; };
    if (typeof renderWantedV2 === 'function') { const _rw = renderWantedV2; renderWantedV2 = function () { const x = _rw.apply(this, arguments); mountDock(); markW(); return x; }; }
    if (typeof w2Repaint === 'function') { const _wr = w2Repaint; w2Repaint = function () { const x = _wr.apply(this, arguments); mountDock(); markW(); return x; }; }
    void wrap;

    /* wanted filter: same behaviour as home (in place, tap again to deselect, reset, dot) */
    const wActive = () => (S.settings.wSort && S.settings.wSort !== 'new') || !!ui.wToday;
    const markW = () => document.querySelectorAll('[data-action="w2-filter"]').forEach(b => b.classList.toggle('has-dot', wActive()));
    window.markW = markW;
    const syncW = () => {
      const sh = document.querySelector('#sheet-root .sheet'); if (!sh) return;
      sh.querySelectorAll('[data-action="w2-sort"]').forEach(b => b.classList.toggle('on', b.dataset.v === wSet().wSort));
      sh.querySelectorAll('[data-action="w2-view"]').forEach(b => b.classList.toggle('on', b.dataset.v === w2View()));
      sh.querySelectorAll('[data-action="w2-today"]').forEach(b => b.classList.toggle('on', !!ui.wToday));
      const r = sh.querySelector('[data-action="w2-freset"]'); if (r) r.hidden = !wActive();
    };
    const afterW = () => { save(); haptic?.(5); w2Repaint(); syncW(); markW(); };
    if (typeof w2FilterSheet === 'function') {
      const _f = w2FilterSheet;
      w2FilterSheet = function () {
        _f.apply(this, arguments);
        document.querySelector('#sheet-root .sheet .h2-primary')?.insertAdjacentHTML('beforebegin', `<button class="btn block h2-reset" data-action="w2-freset" ${wActive() ? '' : 'hidden'}>${icon('x', 'sm')} إلغاء الفلاتر والرجوع للوضع العام</button>`);
      };
    }
    Object.assign(ACTIONS, {
      'w2-sort': d => { S.settings.wSort = (wSet().wSort === d.v && d.v !== 'new') ? 'new' : d.v; afterW(); },
      'w2-today': () => { ui.wToday = !ui.wToday; afterW(); },
      'w2-view': d => { S.settings.wView = d.v; afterW(); },
      'w2-freset': () => { S.settings.wSort = 'new'; ui.wToday = false; afterW(); toast('رجعت الطلبات للوضع العام'); },
      'w2-focus': () => { baseEl().scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('w2Q')?.focus(), 350); },
    });
    if (['home', 'wanted'].includes(ui.tab)) renderTab();
  }, 0));
})();

/* ── round 4: «أضف إعلان» asks: sell something, or ask for something (wanted request) ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _tab = ACTIONS.tab;
  ACTIONS.tab = (d, el) => {
    if (d.tab !== 'add' || ui.tab === 'add' || d.direct) return _tab(d, el);
    openSheet(`<h3>وش تبي تضيف؟</h3><p class="sub">بيع غرض، أو اطلب شي تدوّر عليه والبائعين يجونك بعروضهم</p>
      <div class="add-pick">
        <button class="opt" data-action="add-sell"><span class="e">${icon('plus')}</span><span><b>أبيع شي</b><span>أضف إعلان بالصور أو بصوتك</span></span></button>
        <button class="opt" data-action="add-want"><span class="e">${icon('wanted')}</span><span><b>أدوّر على شي</b><span>اكتب وش تبي وكم ميزانيتك، ونعرضه في «مطلوب»</span></span></button>
      </div>`);
  };
  ACTIONS['add-sell'] = () => { closeSheet(true); _tab({ tab: 'add' }); };
  ACTIONS['add-want'] = () => { closeSheet(true); ACTIONS['req-new']({}); };
}, 0));

/* ── round 5 ── */
(() => {
  /* «أضف إعلان»: the tab bar calls setTab directly from pointerup, so catch the tap there */
  let addTapAt = 0;
  document.addEventListener('pointerup', e => { if (e.target.closest?.('.tabbar .tab[data-tab="add"]')) addTapAt = Date.now(); }, true);
  // The X is explicit (older users don't know tapping outside closes it); tapping outside still works.
  // saved drafts (listings + requests) are reachable from here, the one place everyone starts from
  const draftsRow = () => {
    if (typeof draftsOf !== 'function') return '';
    const nl = draftsOf('listing').length, nr = draftsOf('request').length;
    const row = (k, n, t) => n ? `<button class="drafts-strip" data-action="drafts-open" data-k="${k}">📥 <span>${t} <b class="num">${n}</b></span></button>` : '';
    return nl || nr ? `<div class="pick-drafts">${row('listing', nl, 'مسودات إعلانات')}${row('request', nr, 'مسودات طلبات')}</div>` : '';
  };
  const openAddPick = () => openSheet(`<div class="sh-head"><h3>وش تبي تضيف؟</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div><p class="sub">اختر نوع الإعلان</p>
    <div class="add-pick">
      <button class="opt" data-action="add-sell"><span class="e">${icon('plus')}</span><span><b>أبيع شي</b><span>إعلان بيع بالصور أو بصوتك</span></span></button>
      <button class="opt" data-action="add-want" data-t="item"><span class="e">${icon('wanted')}</span><span><b>أبي أشتري غرض</b><span>جوال، سيارة، أثاث… والبائعين يجونك بعروضهم</span></span></button>
      <button class="opt" data-action="add-want" data-t="service"><span class="e">${icon('gear')}</span><span><b>أحتاج خدمة</b><span>سباك، نقل عفش، تدريس… وأصحاب الخدمة يتواصلون معك</span></span></button>
    </div>${draftsRow()}`);
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const _st = setTab;
    setTab = function (t, ...a) {
      // «أضف إعلان» always offers the three choices, also when you're already on the sell page (your draft stays)
      if (t === 'add' && Date.now() - addTapAt < 600 && !window.__addDirect) {
        addTapAt = 0; openAddPick();
        try { inkTo(TABS.indexOf(ui.tab)); } catch { }
        return;
      }
      return _st.call(this, t, ...a);
    };
    const _tab = ACTIONS.tab;
    ACTIONS.tab = (d, el) => d.tab === 'add' ? openAddPick() : _tab(d, el);
    // straight to the sell page: the tab-bar tap rules must not turn this into another «أضف إعلان» tap
    const goSell = () => { if (ui.tab !== 'add') ui.addFrom = ui.tab === 'assistant' ? 'home' : ui.tab || 'home'; addTapAt = 0; window.__addDirect = true; try { setTab('add'); } finally { window.__addDirect = false; } };
    // not signed in: ask now, then open the page that was picked (after the name step of a new account, if any)
    const guestPick = (act, d, why) => {
      if (!isLoggedOut()) return false;
      requireLogin(why);
      const go = (n = 0) => {
        if (isLoggedOut()) return;
        if ($('#sheet-root .sheet')) { if (n < 600) setTimeout(() => go(n + 1), 300); return; }
        ACTIONS[act](d);
      };
      ui.afterLink = () => go(); ui.afterLink.pick = 1;
      return true;
    };
    // back from the sell page: the page you came from, with the three choices open on it
    ACTIONS['add-back'] = () => { const ed = ui.draft?.editId; setTab(ui.addFrom || 'home'); if (!ed) setTimeout(openAddPick, 60); };
    // «أبيع شي» with an unfinished listing: one box (the preview-card one), never two
    ACTIONS['add-sell'] = () => {
      if (guestPick('add-sell', {}, 'عشان تنشر إعلانك')) return;
      closeSheet(true);
      const d = ui.draft;
      if (typeof draftHasContent === 'function' && draftHasContent(d) && !d.editId && typeof openResumeDraft === 'function') { ui.draftAway = false; return openResumeDraft(); }
      if (ui.tab === 'add') { baseEl().scrollTo({ top: 0, behavior: 'smooth' }); return; }
      ui.draftAway = false; goSell();
    };
    // continue: just go there (the automatic «عندك إعلان» box is switched off for this trip)
    ACTIONS['draft-resume'] = () => { closeSheet(true); haptic(5); ui.draftAway = false; if (ui.tab !== 'add') goSell(); else baseEl().scrollTo({ top: 0, behavior: 'smooth' }); };
    // new: the old listing is kept in drafts (it used to be wiped)
    ACTIONS['draft-new'] = () => {
      const d = ui.draft; closeSheet(true);
      if (d?.editId) { clearDraft(); renderAdd(); return toast('ألغينا التعديل، إعلانك مثل ما كان'); }
      if (draftHasContent(d)) storeDraft('listing', d, d.title || d.raw || 'إعلان بدون عنوان');
      ui.draft = null; S.savedDraft = null; ui.draftAway = false; save();
      if (ui.tab !== 'add') goSell(); else { renderAdd(); baseEl().scrollTop = 0; }
      toast('📥 حفظنا إعلانك السابق في المسودات، وبدينا إعلان جديد');
    };
    // «أبي أشتري» / «أحتاج خدمة» with a saved request of that kind: the same box as selling (continue or start fresh)
    ACTIONS['add-want'] = d => {
      if (guestPick('add-want', d, 'عشان ترفع طلب')) return;
      closeSheet(true);
      const type = d.t === 'service' ? 'service' : 'item';
      const dr = (S.drafts || []).find(x => x.kind === 'request' && (x.data.type || 'item') === type);
      if (!dr) return push('reqnew', { type, fromPick: true });
      const x = dr.data, c = x.cat ? catById(x.cat) : null;
      openSheet(`<div class="resume-sh"><div class="sold-hero">📝</div><h3>عندك ${type === 'service' ? 'طلب خدمة' : 'طلب'} ما كمّلته</h3>
        <div class="pv-card">${x.photo ? `<img src="${x.photo}" alt="">` : `<div class="pv-ph">${type === 'service' ? '🛠️' : (c?.emoji || '🔎')}</div>`}
          <div class="pv-b"><b>${esc(dr.title)}</b>${+x.maxPrice ? `<div class="pv-price num">${fmt(+x.maxPrice)} <small>ر.س</small></div>` : ''}<div class="pv-meta">${c ? c.name + ' · ' : ''}${timeAgo(dr.t)}</div></div></div>
        <div class="btn-col"><button class="btn lime block big" data-action="req-resume" data-id="${dr.id}">✏️ كمّل طلبي</button>
          <button class="btn block" data-action="req-fresh" data-t="${type}">🆕 ابدأ طلب جديد</button></div>
        <p class="f-note" style="text-align:center;margin-top:10px">طلبك المحفوظ يبقى في المسودات</p></div>`);
    };
    ACTIONS['req-resume'] = d => { closeSheet(true); ACTIONS['draft-load']({ id: d.id }); const o = curOv('reqnew'); if (o) o.data.fromPick = true; };
    ACTIONS['req-fresh'] = d => { closeSheet(true); push('reqnew', { type: d.t === 'service' ? 'service' : 'item', fromPick: true }); };
    // opened from the «أضف إعلان» chooser: the back arrow returns to the chooser, not to the page behind it
    const _back = ACTIONS.back;
    void _back;
    const _popP = window.pop;
    window.pop = pop = function () { const top = stack.at(-1); const r = _popP.apply(this, arguments); if (top?.type === 'reqnew' && top.data?.fromPick) setTimeout(openAddPick, 260); return r; };

    /* messages: just «الكل» and «غير مقروءة» */
    if (typeof MSG_FILTERS !== 'undefined') { MSG_FILTERS.splice(2); if (!MSG_FILTERS.some(f => f[0] === ui.msgF)) ui.msgF = 'all'; }

    /* comment report: pick a reason, optional details, then send */
    const REASONS = ['🤬 سب أو إساءة', '🎣 احتيال أو نصب', '📢 إزعاج أو سبام', '🪪 ينشر معلومات شخصية', '❓ سبب ثاني'];
    const _cr = ACTIONS['cm-report'];
    ACTIONS['cm-report'] = d => {
      _cr(d);
      const list = document.querySelector('#sheet-root .sheet .act-list'); if (!list || !list.querySelector('[data-action="cm-report-send"]')) return;
      const a = list.querySelector('[data-action="cm-report-send"]');
      const attrs = `data-k="${a.dataset.k}" data-p="${a.dataset.p}" data-c="${a.dataset.c}"`;
      list.outerHTML = `<div class="opts rep-opts">${REASONS.map(r => `<button type="button" class="opt radio" data-action="rep-pick" data-r="${r}"><span><b>${r}</b></span><span class="rd"></span></button>`).join('')}</div>
        <textarea class="input rep-note" rows="2" placeholder="تفاصيل إضافية (اختياري)" style="margin-top:10px"></textarea>
        <button class="btn danger block rep-go" style="margin-top:10px" data-action="rep-go" ${attrs} disabled>${icon('flag', 'sm')} إرسال البلاغ</button>`;
      const p = document.querySelector('#sheet-root .sheet .sub[style]'); if (p) p.innerHTML = '<b>وش المشكلة؟</b> اختر السبب:';
    };
    ACTIONS['rep-pick'] = (d, el) => {
      el.parentElement.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b === el));
      const g = document.querySelector('#sheet-root .rep-go'); if (g) { g.disabled = false; g.dataset.r = d.r; }
      haptic?.(5);
    };
    ACTIONS['rep-go'] = d => {
      const sh = document.querySelector('#sheet-root .sheet'); if (!d.r) return toast('اختر سبب البلاغ');
      const note = sh?.querySelector('.rep-note')?.value.trim() || '';
      const who = (sh?.querySelector('h3')?.innerText || '').replace(/^🚩\s*بلاغ عن تعليق\s*/, '');
      const text = (sh?.querySelector('.rep-q')?.innerText || '').replace(/^«|»$/g, '');
      (S.cReports = S.cReports || []).unshift({ who, text, reason: d.r, note, t: Date.now(), lid: d.k === 'l' ? +d.p : null });
      ACTIONS['cm-report-send']({ ...d, r: note ? `${d.r} — ${note}` : d.r });
    };

    /* «بلاغاتي» */
    OVR.myreports = {
      render(o) {
        const reasonName = k => (typeof REPORT_REASONS !== 'undefined' && (REPORT_REASONS.find(x => x[0] === k) || [])[2]) || k;
        const items = [
          ...(S.reports || []).map(r => { const l = r.id && findL(r.id); return { t: r.t, kind: r.seller ? 'بائع' : 'إعلان', title: r.seller ? r.seller : (l ? l.title : `إعلان رقم ${r.id}`), reason: reasonName(r.reason), note: r.note, id: l ? l.id : null }; }),
          ...(S.cReports || []).map(r => ({ t: r.t, kind: 'تعليق', title: `${r.who}: «${r.text}»`, reason: r.reason, note: r.note, id: r.lid && findL(r.lid) ? r.lid : null })),
        ].sort((a, b) => (b.t || 0) - (a.t || 0));
        o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>بلاغاتي</h2><span style="width:40px"></span></div>
          <div class="scroll" style="padding:6px 16px 40px">
          ${items.length ? `<div class="set-card">${items.map(x => `<button class="set-row rep-row" ${x.id ? `data-action="open" data-id="${x.id}"` : ''}>
              <span class="si">${icon('flag', 'sm')}</span>
              <span class="sb"><b>${esc(x.title)}</b><span>${esc(x.kind)} · ${esc(x.reason)}${x.note ? ' · ' + esc(x.note) : ''}</span><span class="rep-st">⏳ قيد المراجعة · ${x.t ? timeAgo(x.t) : ''}</span></span>
            </button>`).join('')}</div>` : '<div class="empty"><div class="e">🛡️</div>ما رفعت أي بلاغ.<br>تقدر تبلّغ عن إعلان أو بائع أو تعليق من صفحته.</div>'}
          <p class="sub" style="margin-top:14px;text-align:center">بلاغاتك سرية، وفريقنا يراجعها.</p></div>`;
      },
    };
    ACTIONS['my-reports'] = () => push('myreports');
    if (typeof profileMenuHTML === 'function') {
      const _pm = profileMenuHTML;
      profileMenuHTML = function () {
        const n = (S.reports || []).length + (S.cReports || []).length;
        return _pm.apply(this, arguments).replace(/(<button class="set-row[^"]*" data-action="safety-tips")/, `<button class="set-row" data-action="my-reports"><span class="si g">${icon('flag', 'sm')}</span><span class="sb"><b>بلاغاتي</b><span>${n ? `${n} بلاغ — تابع حالتها` : 'البلاغات اللي رفعتها وحالتها'}</span></span></button>$1`);
      };
    }

    /* support info opened from inside the support chat: «رجوع للخيارات» instead of reopening the same chat */
    if (typeof openSupportInfo === 'function') {
      const _si = openSupportInfo;
      openSupportInfo = function () {
        const r = _si.apply(this, arguments);
        const o = typeof curOv === 'function' && curOv('chat');
        const b = document.querySelector('#sheet-root .sheet [data-action="support-chat"]');
        if (o && b) { b.dataset.action = 'sup-back'; b.className = 'btn block'; b.innerHTML = `${icon('back', 'sm flip')} رجوع للخيارات`; }
        return r;
      };
      ACTIONS['sup-info'] = () => openSupportInfo();
      ACTIONS['sup-back'] = () => { const o = curOv('chat'); if (o && typeof chatMenu === 'function') chatMenu(o); else closeSheet(); };
    }

    /* short listing numbers: searching «14» also offers «إعلان رقم 14» on top of the results */
    const R = OVR.results, _ref = R.refresh;
    R.refresh = function (o) {
      const x = _ref.apply(this, arguments);
      const q = String(o.data?.f?.q || o.data?.q || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/^#/, '').trim();
      o.el.querySelector('.ref-hit')?.remove();
      const l = /^\d{1,7}$/.test(q) && findL(+q);
      if (l && l.status === 'active') {
        const list = o.el.querySelector('#rList');
        list?.insertAdjacentHTML('beforebegin', `<button class="ref-hit" data-action="open" data-id="${l.id}">${icon('search', 'xs')} <span>إعلان رقم <b class="num">${l.id}</b>: ${esc(l.title)}</span>${icon('chevL', 'xs')}</button>`);
      }
      return x;
    };
  }, 0));
})();

/* ── round 6: reports — «other» needs an explanation, follow-up hint, cancel with a reason ── */
(() => {
  const FOLLOW = document.documentElement.classList.contains('desk') ? 'تتابعه من «حسابي ← بلاغاتي»' : 'تتابعه من «حسابي ← المساعدة والدعم ← بلاغاتي»';
  const isOther = r => /^other$|سبب (ثاني|آخر)/.test(String(r || ''));
  const findComment = cid => {
    let hit = null;
    const walk = arr => (arr || []).forEach(c => { if (hit) return; if (c.id === cid) hit = c; else walk(c.replies); });
    [...(S.listings || []), ...(S.buyerRadars || [])].forEach(x => walk(x.comments));
    return hit;
  };
  const dropListingReport = i => {
    S.reports.splice(i, 1);
    if (typeof CLOUD !== 'undefined' && CLOUD.snap && i < CLOUD.snap.reports) CLOUD.snap.reports--; // keep the cloud sync index aligned
  };
  const cancelReport = (kind, key, why) => {
    if (kind === 'l') { const i = S.reports.findIndex(r => String(r.id ?? r.seller) === String(key)); if (i > -1) dropListingReport(i); }
    else { const c = findComment(key); if (c) delete c.reported; S.cReports = (S.cReports || []).filter(r => r.cid !== key); }
    (S.reportCancels = S.reportCancels || []).push({ kind, key, why, t: Date.now() });
    save(); closeSheet(true); haptic?.(8); toast('ألغينا بلاغك 👍'); refreshVisible?.();
    const o = typeof curOv === 'function' && curOv('myreports'); if (o) OVR.myreports.render(o);
  };
  const askCancel = (kind, key, title = '') => openSheet(`<h3>إلغاء البلاغ</h3><p class="sub">${title ? esc(title) + ' — ' : ''}قل لنا ليش تبي تلغيه:</p>
    <div class="opts rep-opts can-opts">${['✅ انحلت المشكلة', '🙈 بلّغت بالغلط', '❓ سبب ثاني'].map(r => `<button type="button" class="opt radio" data-action="can-pick" data-r="${r}"><span><b>${r}</b></span><span class="rd"></span></button>`).join('')}</div>
    <textarea class="input can-note" rows="2" placeholder="تفاصيل (اختياري)" style="margin-top:10px"></textarea>
    <div class="f-actions"><button class="btn" data-action="close-sheet">رجوع</button><button class="btn danger grow can-go" data-action="can-go" data-kind="${kind}" data-key="${esc(String(key))}" disabled>إلغاء البلاغ</button></div>`);
  const pickIn = (el, btnSel, noteSel, r) => {
    el.parentElement.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b === el));
    const g = document.querySelector(btnSel); if (g) { g.disabled = false; g.dataset.r = r; }
    const n = document.querySelector(noteSel);
    if (n) { const must = isOther(r); n.placeholder = must ? 'اكتب السبب (مطلوب)' : 'تفاصيل إضافية (اختياري)'; n.classList.remove('must'); if (must) setTimeout(() => n.focus(), 50); }
    haptic?.(5);
  };

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    /* listing / seller report form */
    const _rf = EXTRA_FORMS.report;
    EXTRA_FORMS.report = f => {
      const r = new FormData(f).get('r');
      if (r && isOther(r) && !f.note.value.trim()) { f.note.classList.add('must'); f.note.focus(); return toast('اكتب سبب البلاغ'); }
      const before = S.reports.length; _rf(f);
      if (S.reports.length > before) {
        const key = S.reports.at(-1).id ?? S.reports.at(-1).seller;
        undoToast(`🛡️ استلمنا بلاغك وبنراجعه — ${FOLLOW}`, () => { const i = S.reports.findIndex(x => String(x.id ?? x.seller) === String(key)); if (i > -1) dropListingReport(i); save(); refreshVisible?.(); toast('ألغينا البلاغ'); }, 7000);
      }
    };
    document.addEventListener('change', e => {
      const f = e.target.closest?.('form[data-form="report"]'); if (!f || e.target.name !== 'r') return;
      const must = isOther(e.target.value); f.note.placeholder = must ? 'اكتب السبب (مطلوب)' : 'تفاصيل إضافية (اختياري)'; f.note.classList.remove('must'); if (must) f.note.focus();
    });
    // red only after sending without a reason; it goes away with the first letter
    document.addEventListener('input', e => { if (e.target.matches?.('textarea.must') && e.target.value.trim()) e.target.classList.remove('must'); });
    // tapping the report icon again: status + cancel
    const _ors = openReportSheet;
    openReportSheet = function ({ id, seller }) {
      const r = id ? S.reports.find(x => x.id === +id) : S.reports.find(x => x.seller === seller);
      if (!r) return _ors.apply(this, arguments);
      const l = id && findL(+id), name = seller || l?.title || '';
      openSheet(`<h3>🚩 بلّغت عن ${seller ? 'هالبائع' : 'هالإعلان'}</h3><p class="sub">${esc(name)}</p>
        <div class="rep-stat"><b>⏳ قيد المراجعة</b><span>${timeAgo(r.t)}</span></div>
        <div class="f-actions"><button class="btn" data-action="my-reports">بلاغاتي</button><button class="btn danger grow" data-action="rep-cancel" data-kind="l" data-key="${esc(String(id ? +id : seller))}">إلغاء البلاغ</button></div>`);
    };

    /* comment report */
    ACTIONS['rep-pick'] = (d, el) => pickIn(el, '#sheet-root .rep-go', '#sheet-root .rep-note', d.r);
    ACTIONS['rep-go'] = d => {
      const sh = document.querySelector('#sheet-root .sheet'); if (!d.r) return toast('اختر سبب البلاغ');
      const note = sh?.querySelector('.rep-note')?.value.trim() || '';
      if (isOther(d.r) && !note) { const n = sh.querySelector('.rep-note'); n?.classList.add('must'); n?.focus(); return toast('اكتب سبب البلاغ'); }
      const who = (sh?.querySelector('h3')?.innerText || '').replace(/^🚩\s*بلاغ عن تعليق\s*/, '');
      const text = (sh?.querySelector('.rep-q')?.innerText || '').replace(/^«|»$/g, '');
      (S.cReports = S.cReports || []).unshift({ cid: d.c, who, text, reason: d.r, note, t: Date.now(), lid: d.k === 'l' ? +d.p : null });
      ACTIONS['cm-report-send']({ ...d, r: note ? `${d.r} — ${note}` : d.r });
      const sp = document.querySelector('#toast span'); if (sp) sp.textContent = `🚩 وصلنا بلاغك وبنراجعه — ${FOLLOW}`;
      if (typeof UNDO_FN === 'function') { const u = UNDO_FN; UNDO_FN = () => { u(); S.cReports = (S.cReports || []).filter(r => r.cid !== d.c); save(); }; }
    };
    ACTIONS['cm-report-undo'] = d => askCancel('c', d.c);
    ACTIONS['rep-cancel'] = d => askCancel(d.kind, d.key);
    ACTIONS['can-pick'] = (d, el) => pickIn(el, '#sheet-root .can-go', '#sheet-root .can-note', d.r);
    ACTIONS['can-go'] = d => {
      const note = document.querySelector('#sheet-root .can-note')?.value.trim() || '';
      if (!d.r) return toast('اختر سبب الإلغاء');
      if (isOther(d.r) && !note) { const n = document.querySelector('#sheet-root .can-note'); n?.classList.add('must'); n?.focus(); return toast('اكتب سبب الإلغاء'); }
      cancelReport(d.kind, d.key, note ? `${d.r} — ${note}` : d.r);
    };
    ACTIONS['my-reports'] = () => { closeSheet(true); push('myreports'); };

    /* «بلاغاتي» with a cancel button on each */
    OVR.myreports.render = function (o) {
      const reasonName = k => (REPORT_REASONS.find(x => x[0] === k) || [])[2] || k;
      const items = [
        ...(S.reports || []).map(r => { const l = r.id && findL(r.id); return { t: r.t, kind: r.seller ? 'بائع' : 'إعلان', k: 'l', key: r.id ?? r.seller, title: r.seller ? r.seller : (l ? l.title : `إعلان رقم ${r.id}`), reason: reasonName(r.reason), note: r.note, id: l ? l.id : null }; }),
        ...(S.cReports || []).filter(r => r.cid).map(r => ({ t: r.t, kind: 'تعليق', k: 'c', key: r.cid, title: `${r.who}: «${r.text}»`, reason: r.reason, note: r.note, id: r.lid && findL(r.lid) ? r.lid : null })),
      ].sort((a, b) => (b.t || 0) - (a.t || 0));
      o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>بلاغاتي</h2><span style="width:40px"></span></div>
        <div class="scroll" style="padding:6px 16px 40px">
        ${items.length ? `<div class="set-card">${items.map(x => `<div class="set-row rep-row">
            <span class="si">${icon('flag', 'sm')}</span>
            <span class="sb" ${x.id ? `data-action="open" data-id="${x.id}" role="button"` : ''}><b>${esc(x.title)}</b><span>${esc(x.kind)} · ${esc(x.reason)}${x.note ? ' · ' + esc(x.note) : ''}</span><span class="rep-st">⏳ قيد المراجعة · ${x.t ? timeAgo(x.t) : ''}</span></span>
            <button class="rep-x" data-action="rep-cancel" data-kind="${x.k}" data-key="${esc(String(x.key))}">إلغاء</button>
          </div>`).join('')}</div>` : '<div class="empty"><div class="e">🛡️</div>ما عندك بلاغات.<br>تقدر تبلّغ عن إعلان أو بائع أو تعليق من صفحته.</div>'}
        <p class="sub" style="margin-top:14px;text-align:center">بلاغاتك سرية، وفريقنا يراجعها.</p></div>`;
    };
  }, 30));
})();

/* ── round 7 ── */
/* long, distinctive listing numbers: 7xxxxxxx (8 digits) — never confused with «آيفون 14» */
window.refOf = id => (typeof id === 'number' && id > 0 && id < 1e7) ? 70000000 + id : id;
window.idOfRef = q => {
  const s = String(q || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/^(?:#|رقم\s*(?:ال)?[اإ]علان\s*:?\s*#?)\s*/, '');
  return /^7\d{7}$/.test(s) ? +s - 70000000 : null;
};
(() => {
  /* the tab bar captures the pointer, so pointerup lands on the bar itself — remember the add tab at pointerdown */
  let addDownAt = 0, addX = 0, addY = 0;
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest?.('.tabbar .tab[data-tab="add"]');
    addDownAt = t ? Date.now() : 0; addX = e.clientX; addY = e.clientY;
  }, true);
  document.addEventListener('pointerup', e => {
    if (addDownAt && Math.hypot(e.clientX - addX, e.clientY - addY) > 24) addDownAt = 0; // a drag, not a tap
  }, true);

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const _st = setTab; // already wrapped by round 5; add the pointerdown-based check in front
    setTab = function (t, ...a) {
      if (t === 'add' && ui.tab !== 'add' && addDownAt && Date.now() - addDownAt < 1500 && !window.__addDirect) {
        addDownAt = 0;
        ACTIONS.tab({ tab: 'add' });
        try { inkTo(TABS.indexOf(ui.tab)); } catch { }
        return;
      }
      return _st.call(this, t, ...a);
    };

    /* listing number search + copy */
    ACTIONS['copy-ref'] = async d => {
      const t = String(refOf(+d.id || d.id));
      try { await navigator.clipboard.writeText(t); toast(`📋 نسخت رقم الإعلان ${t}`); } catch { toast(`رقم الإعلان: ${t}`); }
      haptic?.(8);
    };
    const _p = push;
    push = function (type, data = {}) {
      if (type === 'results' && data?.f?.q) {
        const id = idOfRef(data.f.q);
        if (id != null) {
          const l = findL(id);
          if (l) return _p.call(this, 'details', { id: l.id });
          return toast(`ما لقيت إعلان برقم ${refOf(id)} — يمكن انحذف أو انباع`);
        }
      }
      return _p.apply(this, arguments);
    };
    // short numbers are normal text searches now (no «إعلان رقم 14» hint)
    const R = OVR.results, _ref = R.refresh;
    R.refresh = function (o) { const x = _ref.apply(this, arguments); o.el.querySelector('.ref-hit')?.remove(); return x; };

    /* map cards show the seller too */
    if (typeof mapCardHTML === 'function') {
      const _mc = mapCardHTML;
      mapCardHTML = function (l) {
        const n = l.seller?.name;
        return _mc.apply(this, arguments).replace('<span class="mc-m">', n ? `<span class="mc-s"><span class="h2-ava">${esc(n.trim().charAt(0))}</span>${esc(n)}</span><span class="mc-m">` : '<span class="mc-m">');
      };
    }

    /* cancelling a report also removes it from the database */
    const del = async (target, id) => {
      if (typeof CLOUD === 'undefined' || !CLOUD.user || !id) return;
      try { await CLOUD.sb.from('reports').delete().eq('reporter', CLOUD.user.id).eq('target', target).eq('target_id', String(id).slice(0, 60)); } catch { }
    };
    const _cg = ACTIONS['can-go'];
    ACTIONS['can-go'] = d => {
      if (d.r) {
        if (d.kind === 'l') {
          const r = S.reports.find(x => String(x.id ?? x.seller) === String(d.key));
          if (r) { const l = r.id ? findL(r.id) : null; if (r.id) del('listing', r.id); else del('user', l?.owner || r.seller); }
        } else {
          const walk = arr => { for (const c of arr || []) { if (c.id === d.key) return c; const h = walk(c.replies); if (h) return h; } return null; };
          let c = null; for (const x of [...S.listings, ...(S.buyerRadars || [])]) { c = walk(x.comments); if (c) break; }
          if (c?.cloudId) { del('comment', c.cloudId); delete c._repSent; }
        }
      }
      return _cg(d);
    };
  }, 60));
})();

/* ── round 8 ── */
/* listing numbers: 8 scattered digits, reversible (affine map mod 9e7, then +1e7) */
(() => {
  const N = 90000000n, A = 37139213n, B = 48271903n;
  const inv = (a, m) => { let [r0, r1, s0, s1] = [m, a % m, 0n, 1n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return ((s0 % m) + m) % m; };
  const AI = inv(A, N);
  window.refOf = id => { const n = Number(id); if (!Number.isInteger(n) || n < 0 || n >= 9e7) return id; return Number(10000000n + ((BigInt(n) * A + B) % N)); };
  window.idOfRef = q => {
    const s = String(q || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/^(?:#|رقم\s*(?:ال)?[اإ]علان\s*:?\s*#?)\s*/, '');
    if (!/^[1-9]\d{7}$/.test(s)) return null;
    const id = Number((((BigInt(s) - 10000000n - B) % N + N) % N * AI) % N);
    return typeof findL === 'function' && findL(id) ? id : null; // unknown → treat as a normal search
  };
  /* request form: when the type was already chosen from «أضف إعلان», don't ask again */
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const R = OVR.reqnew, _r = R.render;
    R.render = function (o) {
      const x = _r.apply(this, arguments);
      if (o.data.type && !o.data.edit) o.el.querySelector('.rq-type')?.remove();
      return x;
    };
  }, 70));
})();
/* listing numbers v2: hashed, then re-hashed until no digit appears 3+ times and no straight run (1234 / 4321) */
(() => {
  const mix = x => { x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };
  const good = s => {
    const n = {}; for (const c of s) if ((n[c] = (n[c] || 0) + 1) > 2) return false;
    for (let i = 0; i + 3 < s.length; i++) { const d = [0, 1, 2].map(k => s.charCodeAt(i + k + 1) - s.charCodeAt(i + k)); if (d.every(v => v === 1) || d.every(v => v === -1)) return false; }
    return true;
  };
  const cache = new Map();
  window.refOf = id => {
    const n = Number(id); if (!Number.isInteger(n) || n < 0) return id;
    if (cache.has(n)) return cache.get(n);
    let r = 0;
    for (let salt = 0; salt < 500; salt++) { r = 10000000 + mix((n * 2654435761 + salt * 40503 + 97) >>> 0) % 90000000; if (good(String(r))) break; }
    cache.set(n, r); return r;
  };
  window.idOfRef = q => {
    const s = String(q || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/^(?:#|رقم\s*(?:ال)?[اإ]علان\s*:?\s*#?)\s*/, '');
    if (!/^[1-9]\d{7}$/.test(s)) return null;
    const l = (S.listings || []).find(x => refOf(x.id) === +s);
    return l ? l.id : null;
  };
})();
/* listing page: «موجود للحين» sits beside the price (saves a whole line under it) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const D = OVR.details; if (!D) return;
  const _r = D.render;
  D.render = function (o) {
    const x = _r.apply(this, arguments);
    const ok = o.el.querySelector('.d-sub .ok-dot'), top = o.el.querySelector('.d-top');
    if (ok && top) { ok.classList.add('top-ok'); top.append(ok); }
    return x;
  };
}, 80));

/* ── round 11 ── */
/* official Saudi riyal sign (SAMA, ryal-symbol.svg) everywhere «ر.س» shows on screen */
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const D = ['M240.555 382.706C233.658 398 229.098 414.597 227.352 432.003L373.316 400.974C380.214 385.684 384.769 369.083 386.52 351.678L240.555 382.706Z',
    'M373.316 308.014C380.213 292.723 384.772 276.123 386.519 258.717L272.817 282.9V236.412L373.312 215.056C380.21 199.765 384.769 183.165 386.516 165.759L272.814 189.921V22.7383C255.391 32.5206 239.918 45.5419 227.341 60.9013V199.59L181.868 209.256V0C164.445 9.77887 148.972 22.8036 136.394 38.1631V218.917L34.6481 240.538C27.7506 255.829 23.1878 272.43 21.4376 289.835L136.394 265.405V323.948L13.1957 350.128C6.29825 365.418 1.73891 382.019 -0.0078125 399.424L128.947 372.02C139.444 369.837 148.467 363.63 154.333 355.089L177.982 320.028V320.021C180.437 316.393 181.868 312.02 181.868 307.309V255.74L227.341 246.074V339.049L373.312 308.007L373.316 308.014Z'];
  const mk = () => {
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 387 432'); s.setAttribute('class', 'sar'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'ريال');
    D.forEach(d => { const p = document.createElementNS(SVG_NS, 'path'); p.setAttribute('d', d); s.append(p); });
    return s;
  };
  const RX = /ر\.س/;
  const fix = root => {
    if (!root) return;
    if (root.nodeType === 3) { swap(root); return; }
    if (root.nodeType !== 1 || root.closest?.('textarea,input,script,style,[contenteditable]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => RX.test(n.data) && !n.parentElement?.closest('textarea,script,style,[contenteditable]') ? 1 : 3 });
    const list = []; while (w.nextNode()) list.push(w.currentNode); list.forEach(swap);
  };
  const swap = n => {
    if (!RX.test(n.data) || !n.parentNode) return;
    const parts = n.data.split(/ر\.س/), frag = document.createDocumentFragment();
    parts.forEach((t, i) => { if (t) frag.append(t); if (i < parts.length - 1) frag.append(mk()); });
    n.parentNode.replaceChild(frag, n);
  };
  window.sarFix = fix;
  const start = () => {
    fix(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') swap(m.target); else m.addedNodes.forEach(fix); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  document.readyState === 'loading' ? window.addEventListener('DOMContentLoaded', start) : start();
})();

/* listing header like a clean classifieds page: title → place · time → seller; the rest goes under the description */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const Dt = OVR.details; if (!Dt) return;
  const _r = Dt.render;
  Dt.render = function (o) {
    const x = _r.apply(this, arguments);
    const sub = o.el.querySelector('.d-sub'), sec = o.el.querySelector('.d-sec.first');
    if (sub && sec && !sub.dataset.split) {
      sub.dataset.split = 1;
      const foot = document.createElement('div'); foot.className = 'd-foot';
      [...sub.children].slice(2).forEach(c => foot.append(c)); // keep place + posted time on top
      if (foot.children.length) sec.append(foot);
    }
    return x;
  };
}, 90));

/* ── round 13: views + listing number in the description header (with a copy button) ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const Dt = OVR.details; if (!Dt) return;
  const _r = Dt.render;
  Dt.render = function (o) {
    const x = _r.apply(this, arguments);
    const sec = o.el.querySelector('.d-sec.first'), foot = sec?.querySelector('.d-foot'), h = sec?.querySelector('h3'), sub = o.el.querySelector('.d-sub');
    if (!foot || !h) return x;
    const meta = document.createElement('div'); meta.className = 'd-sec-meta';
    [...foot.children].forEach(c => {
      const t = c.textContent || '';
      if (/حُدّث/.test(t)) sub?.append(c);                   // «updated» sits with «posted» on top
      else if (c.classList.contains('ref-no')) {
        const id = c.dataset.id;
        c.innerHTML = `<span class="num">#${esc(String(refOf(+id)))}</span>`;
        c.removeAttribute('data-action');
        const cp = document.createElement('button');
        cp.type = 'button'; cp.className = 'd-copy'; cp.dataset.action = 'copy-ref'; cp.dataset.id = id; cp.setAttribute('aria-label', 'انسخ رقم الإعلان'); cp.innerHTML = icon('copy', 'xs');
        const g = document.createElement('span'); g.className = 'd-ref'; g.append(c, cp); meta.append(g);
      } else meta.append(c);
    });
    foot.remove();
    const row = document.createElement('div'); row.className = 'd-sec-h';
    h.replaceWith(row); row.append(h, meta);
    return x;
  };
}, 100));

/* ── round 14: views next to «posted» on top; the header keeps only the listing number + copy ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const Dt = OVR.details; if (!Dt) return;
  const _r = Dt.render;
  Dt.render = function (o) {
    const x = _r.apply(this, arguments);
    const meta = o.el.querySelector('.d-sec-meta'), sub = o.el.querySelector('.d-sub');
    if (meta && sub) [...meta.children].forEach(c => { if (!c.classList.contains('d-ref') && /^\s*[\d,٬]+\s*$/.test(c.textContent)) { const posted = [...sub.children].find(s => /نُشر/.test(s.textContent)); posted ? posted.after(c) : sub.append(c); } });
    return x;
  };
}, 110));

/* ── round 17: fixes from the six-persona test ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) support chat: a stale half-finished topic no longer swallows a new question */
  const _sup = ACTIONS['support-chat'];
  if (_sup) ACTIONS['support-chat'] = (...a) => {
    const c = S.convos.find(x => x.support);
    const last = c?.messages?.at(-1)?.t || 0;
    if (c && c.flow !== 'human' && c.flow !== 'topic' && Date.now() - last > 20 * 60e3) {
      c.flow = 'topic'; c.topic = null;
      c.messages.push({ id: 'm' + uid(), from: 'them', text: 'هلا من جديد 👋 وش نوع طلبك هالمرة؟', chips: SUP_TOPICS.map(x => x[0]), t: Date.now() });
      save();
    }
    return _sup(...a);
  };

  /* 2) saved searches: never the same one twice */
  const radarKey = r => [r.item, r.cat || '', (r.keywords || []).join(' '), r.maxPrice, r.hood || ''].join('|');
  const dedupeRadars = () => {
    if (!Array.isArray(S.myRadars)) return false;
    const seen = new Set(), n = S.myRadars.length;
    S.myRadars = S.myRadars.filter(r => { const k = radarKey(r); if (seen.has(k)) return false; seen.add(k); return true; });
    return S.myRadars.length !== n;
  };
  if (dedupeRadars()) save();
  const _ss = ACTIONS['save-search'];
  if (_ss) ACTIONS['save-search'] = (...a) => {
    const n = S.myRadars.length; _ss(...a);
    if (S.myRadars.length > n && S.myRadars.slice(1).some(r => radarKey(r) === radarKey(S.myRadars[0]))) {
      S.myRadars.shift(); save(); toast('هذا البحث محفوظ عندك من قبل 🔔');
    }
  };
  if (typeof saveRadar === 'function') {
    const _sr = saveRadar;
    saveRadar = function (fd) {
      const item = (fd.get('item') || '').trim(), max = +fd.get('max');
      if (item && max && S.myRadars.some(r => r.item === item && +r.maxPrice === max && (r.hood || '') === (fd.get('hood') || ''))) {
        closeSheet(); return toast('هذا التنبيه موجود عندك من قبل 🔔');
      }
      return _sr.apply(this, arguments);
    };
  }

  /* 3) comments: safe links only, no insults, no flooding */
  const SHORT = /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|rb\.gy|is\.gd|shorturl\.at|ow\.ly|tiny\.cc|s\.id|linktr\.ee\/?\S*\?)/i;
  window.SOUQ_URL_RX = () => /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|\b[a-z0-9-]{2,}(\.[a-z0-9-]+)*\.(com|net|org|ly|me|io|co|sa|link|xyz|app|info|to|gl|store|shop|be|tv|gg)\b(\/[^\s<>"']*)?)/gi;
  const CRUDE = ['منيوك', 'شرموط', 'شرموطه', 'قحبه', 'خرا', 'حقير', 'زق', 'يلعن', 'ملعون', 'طيز', 'زب', 'كس', 'كسمك', 'تفو'];
  const NAMECALL = ['حمار', 'كلب', 'حيوان', 'غبي', 'تافه', 'خنزير', 'وسخ', 'قذر', 'جحش', 'بقره', 'ثور'];
  const norm = s => s.replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(.)\1{2,}/g, '$1$1');
  const rude = txt => {
    const t = norm(txt), w = t.split(/[^ء-يa-z]+/i).filter(Boolean).map(x => x.replace(/^(وال|ال|و)(?=..)/, ''));
    if (w.some(x => CRUDE.includes(x))) return true;
    return NAMECALL.some(n => new RegExp('(^|\\s)(يا|انت|انتي|يال)\\s*(ال)?' + n).test(t));
  };
  const log = window.__cmtLog = window.__cmtLog || [];
  window.addEventListener('submit', e => {
    const f = e.target.closest?.('[data-form="comment"], [data-form="rc"]'); if (!f) return;
    const txt = (f.querySelector('[name=c]')?.value || '').trim(); if (!txt) return;
    const stop = msg => { e.preventDefault(); e.stopImmediatePropagation(); toast(msg); if (typeof haptic === 'function') haptic(30); };
    const links = txt.match(window.SOUQ_URL_RX()) || [];
    if (links.some(u => SHORT.test(u))) return stop('🔗 الروابط المختصرة ممنوعة لأنها تخفي وين بتوديك — حط الرابط كامل');
    if (links.length > 1) return stop('🔗 رابط واحد بس في التعليق');
    if (links.some(u => /(login|signin|verify|otp|bank|pay|wallet|\.apk\b)/i.test(u))) return stop('🔗 هالرابط شكله يطلب بيانات دخول أو دفع — ممنوع لحمايتك');
    if (rude(txt)) return stop('🙏 تعليقك فيه كلام مسيء — عدّله وخلّ سوق محترم للكل');
    const now = Date.now(), k = norm(txt).replace(/\s+/g, '');
    while (log.length && now - log[0].t > 10 * 60e3) log.shift();
    if (log.some(x => x.k === k)) return stop('كتبت نفس التعليق قبل شوي ✋');
    if (log.filter(x => now - x.t < 60e3).length >= 5) return stop('شوي شوي 😅 انتظر دقيقة وعلّق مرة ثانية');
    log.push({ t: now, k });
  }, true);

  /* 4) font size one tap away from «حسابي» */
  const fsVal = () => String(S.settings?.fontScale || 1);
  const fsLabel = () => ({ '1': 'عادي', '1.15': 'كبير', '1.3': 'كبير جداً' })[fsVal()] || 'عادي';
  const addFsRow = () => {
    if (ui.tab !== 'profile') return;
    const set = $('#screen [data-action="go-settings"]'); if (!set || $('#screen [data-action="fs-quick"]')) return;
    set.insertAdjacentHTML('beforebegin', `<button class="set-row" data-action="fs-quick"><span class="si g fsq-ico">Aa</span><span class="sb"><b>حجم الخط</b><span>${fsLabel()} — كبّره عشان تقرأ براحة</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>`);
  };
  ACTIONS['fs-quick'] = () => openSheet(`<h3>حجم الخط</h3><p class="sub">اختر الحجم اللي يريحك — يتغيّر على طول</p>
    <div class="fsq">${[['1', 'عادي', 15], ['1.15', 'كبير', 18], ['1.3', 'كبير جداً', 21]].map(([v, t, px]) => `<button class="fsq-b ${fsVal() === v ? 'on' : ''}" data-action="font-size" data-v="${v}" style="font-size:${px}px">${t}<small>أهلاً بك في سوق</small></button>`).join('')}</div>
    <button class="btn block" style="margin-top:12px" data-action="close-sheet">تمام</button>`);
  const _fs = ACTIONS['font-size'];
  if (_fs) ACTIONS['font-size'] = (d, el) => {
    _fs(d, el);
    $$('#sheet-root .fsq-b').forEach(b => b.classList.toggle('on', b.dataset.v === fsVal()));
    const r = $('#screen [data-action="fs-quick"] .sb span'); if (r) r.textContent = fsLabel() + ' — كبّره عشان تقرأ براحة';
  };
  const _rt = renderTab;
  renderTab = function () { const r = _rt.apply(this, arguments); addFsRow(); return r; };
  addFsRow();
}, 120));

/* ── round 18: useful links, phone hint, farming «حشيش», no phone verification anywhere, quick theme + language ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) links in comments: shown as the bare domain, opening only after a «you're leaving Souq» sheet */
  const hostOf = u => { try { return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const linkify = p => {
    if (p.dataset.lk) return; p.dataset.lk = '1';
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const rx = window.SOUQ_URL_RX?.(); if (!rx || !rx.test(n.data)) return; rx.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = rx.exec(n.data))) {
        const u = m[0].replace(/[).,،!?؟]+$/, ''), h = hostOf(u); if (!h) continue;
        frag.append(n.data.slice(last, m.index));
        const a = document.createElement('button'); a.type = 'button'; a.className = 'ext-link'; a.dataset.action = 'ext-link'; a.dataset.u = u;
        a.textContent = '🔗 ' + h; frag.append(a); last = m.index + u.length;
      }
      frag.append(n.data.slice(last)); n.replaceWith(frag);
    });
  };
  const scan = root => root.querySelectorAll?.('#cmts .cmt p[dir=auto], #cmts p[dir=auto], #rqC .rc-b > p').forEach(linkify);
  ACTIONS['ext-link'] = d => {
    const u = /^https?:/i.test(d.u) ? d.u : 'https://' + d.u, h = hostOf(u);
    openSheet(`<h3>🔗 بتطلع من سوق</h3><p class="sub">الرابط يوديك إلى:</p>
      <div class="ext-host" dir="ltr">${esc(h)}</div>
      <ul class="tips"><li>سوق ما يتحكم بهالموقع ولا يضمنه</li><li>لا تدخل كلمة سر أو رمز تحقق أو بيانات بطاقة</li><li>لا تحوّل فلوس قبل ما تعاين السلعة</li></ul>
      <div class="f-actions"><button class="btn" data-action="close-sheet">رجوع</button><a class="btn lime grow" href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow" data-action="close-sheet">افتح الرابط</a></div>`);
  };

  /* 2) one clear row under every comment box: add my number — for everyone, or for the owner only */
  const phRow = f => {
    const who = f.dataset.form === 'rc' ? 'صاحب الطلب' : 'صاحب الإعلان';
    return `<div class="cmt-ph" role="group" aria-label="أضف رقم جوالي"><span class="cmt-ph-l">📞 أضف رقمي</span>
      <button type="button" data-action="cmt-ph" data-v="owner">🔒 لـ${who} بس</button><button type="button" data-action="cmt-ph" data-v="all">🌐 للكل</button></div>`;
  };
  const addHint = root => root.querySelectorAll?.('form.cmt-form').forEach(f => {
    if (f.nextElementSibling?.classList.contains('cmt-ph')) return;
    f.insertAdjacentHTML('afterend', phRow(f));
  });
  const applyPh = (f, v) => {
    if (!f?.isConnected) return;
    const inp = f.querySelector('[name=c]'), ph = USER.phone || ('0' + String(S.account.phone || '').replace(/^\+966/, ''));
    inp.value = inp.value.replace(/\s*0?5\d{8}\s*/g, ' ').trim();
    inp.value = (inp.value + ' ' + ph).trim() + ' ';
    f.dataset.vis = v; f.classList.add('has-ph');
    f.nextElementSibling?.querySelectorAll('[data-action="cmt-ph"]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    inp.focus(); inp.setSelectionRange?.(inp.value.length, inp.value.length);
    toast(v === 'owner' ? '🔒 أضفنا رقمك — يشوفه صاحب الإعلان بس' : '🌐 أضفنا رقمك — يشوفه الكل');
  };
  ACTIONS['cmt-ph'] = (d, el) => {
    const f = el?.closest('.cmt-ph')?.previousElementSibling;
    if (!f?.matches('form.cmt-form')) return;
    if (f.dataset.vis === d.v && f.classList.contains('has-ph')) {   // tap again = remove it
      const inp = f.querySelector('[name=c]'); inp.value = inp.value.replace(/\s*0?5\d{8}\s*/g, ' ').trim();
      delete f.dataset.vis; f.classList.remove('has-ph'); el.classList.remove('on'); return toast('شلنا رقمك من التعليق');
    }
    if (!myPhone()) { const sel = 'form.cmt-form[data-form="' + f.dataset.form + '"][data-id="' + f.dataset.id + '"]'; ui.afterLink = () => setTimeout(() => applyPh(document.querySelector(sel), d.v), 120); return openLinkSheet('phone'); }
    applyPh(f, d.v);
  };

  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) { scan(n); addHint(n); if (n.matches?.('#cmts p, .rc-b > p')) linkify(n); } }); })
    .observe(document.body, { childList: true, subtree: true });
  scan(document); addHint(document);

  /* 3) «حشيش» for lawns and farming is fine; the drug is not */
  const SAFE = ['حشيش صناعي', 'حشيش طبيعي', 'حشيش زراعي', 'حشيش زراعه', 'حشيش للحديقه', 'حشيش حديقه', 'حشيش حدائق', 'حشيش ملاعب', 'حشيش للملاعب', 'حشيش رول', 'رول حشيش', 'حشيش جداري', 'حشيش ديكور', 'حشيش للحوش', 'حشيش حوش', 'حشيش برسيم', 'حشيش اعلاف', 'حشيش للمواشي', 'حشيش للغنم', 'حشيش للحلال', 'قص حشيش', 'قص الحشيش', 'مكينه حشيش', 'ماكينه حشيش', 'مكينه قص حشيش', 'قصاصه حشيش', 'جزازه حشيش', 'تركيب حشيش', 'زراعه حشيش', 'بذور حشيش', 'بذور الحشيش'];
  const nrm = s => ' ' + String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^ء-يa-z0-9]+/gi, ' ') + ' ';
  window.SOUQ_SAFE_PHRASES = SAFE;
  if (typeof bannedHit === 'function') {
    const _bh = bannedHit;
    bannedHit = function (text) {
      let t = nrm(text);
      SAFE.forEach(p => { const q = ' ' + p + ' '; const alt = ' ' + p.replace(/(^| )(\S)/g, '$1ال$2') + ' '; t = t.split(q).join(' ✓ ').split(alt).join(' ✓ '); });
      return _bh(t);
    };
  }

  /* 4) phone numbers, one rule everywhere: a number is added only after a code sent to it is typed. No code, no number.
     One number per account: an ad is «chat only» or «chat + calls» with that number, in one tap.
     WhatsApp is not linked yet: set window.SOUQ_PHONE_CODE = { send: async n => true, check: async (n, code) => true }
     (both answered by the server, which must also keep the verified number) and the whole flow opens. */
  const P_RE = /^\+9665\d{8}$/, pUid = () => (typeof CLOUD !== 'undefined' && CLOUD.user?.id) || '', pShow = n => fmtMobile('0' + n.slice(4));
  const pKeep = n => {
    S.myPhone = n ? { uid: pUid(), n } : null; S.account.phone = n; S.account.phoneVerified = !!n; USER.phone = n ? '0' + n.slice(4) : ''; save();
  };
  window.myPhone = () => (!isLoggedOut() && S.myPhone?.uid === pUid() && P_RE.test(S.myPhone.n) ? S.myPhone.n : null);
  const pRead = v => { const n = '+966' + String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '').replace(/^(966|0)/, ''); return P_RE.test(n) ? n : null; };
  const pDone = n => { const go = ui.phoneThen; ui.phoneThen = null; const after = go || ui.afterLink; if (!go) ui.afterLink = null; closeSheet(); refreshAll?.(); if (typeof after === 'function') setTimeout(() => after(n), 380); };
  const addPhone = then => {
    if (isLoggedOut()) { requireLogin('عشان تضيف رقمك'); return; }
    if (!window.SOUQ_PHONE_CODE) {
      ui.afterLink = null;
      return openSheet(`<div class="soon-sh"><div class="soon-e">⏳</div><h3>إضافة الأرقام قريباً</h3>
        <p class="sub">الرقم ينضاف برمز يوصلك على الواتساب، عشان ما أحد يحط رقم غيره.<br>لين ذاك الوقت التواصل بالمحادثة.</p>
        <button class="btn lime block big" data-action="close-sheet">تمام</button>
        ${S.account.phone && !myPhone() ? '<button type="button" class="btn block" style="margin-top:8px" data-action="unlink" data-k="phone">شيل الرقم المحفوظ</button>' : ''}</div>`);
    }
    ui.phoneThen = then || null;
    openSheet(`<h3>رقم جوالك</h3><p class="sub">نرسل له رمز على الواتساب، تكتبه وينضاف.</p>
      <form data-form="ph-send"><div class="phone-in field"><span class="cc">+966</span><input class="input" name="v" type="tel" inputmode="numeric" placeholder="5X XXX XXXX" maxlength="11" required autocomplete="tel-national"></div>
      <button class="btn lime block">أرسل الرمز</button></form>`, { onMount: sh => setTimeout(() => $('input[name=v]', sh)?.focus(), 350) });
  };
  EXTRA_FORMS['ph-send'] = async f => {
    const n = pRead(f.v.value), b = $('button', f);
    if (!n) { f.v.focus(); return toast('رقم الجوال لازم يبدأ بـ 5 ويتكون من 9 أرقام'); }
    if (myPhone() === n) { toast('هذا الرقم مضاف عندك'); return pDone(n); }
    b.disabled = true; let ok = false; try { ok = await window.SOUQ_PHONE_CODE.send(n); } catch { }
    if (!f.isConnected) return; b.disabled = false;
    if (!ok) return toast('ما قدرنا نرسل الرمز، جرّب بعد شوي');
    f.outerHTML = `<form data-form="ph-code" data-n="${n}"><p class="hint-s">أرسلنا الرمز إلى <b dir="ltr">${pShow(n)}</b></p>
      <div class="field"><input class="input ph-code" name="c" dir="ltr" inputmode="numeric" maxlength="6" required aria-label="رمز التحقق" autocomplete="one-time-code"></div>
      <button class="btn lime block">تأكيد</button></form>`;
    $('.ph-code')?.focus();
  };
  EXTRA_FORMS['ph-code'] = async f => {
    const n = f.dataset.n, c = String(f.c.value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''), b = $('button', f);
    if (c.length < 4) return toast('اكتب الرمز كامل');
    b.disabled = true; let ok = false; try { ok = await window.SOUQ_PHONE_CODE.check(n, c); } catch { }
    if (!f.isConnected) return; b.disabled = false;
    if (!ok) { f.c.value = ''; f.c.focus(); return toast('الرمز غير صحيح'); }
    pKeep(n); haptic?.(12); toast('✅ أضفنا الرقم'); pDone(n);
  };
  // old doors that kept a number without a real code stay shut
  delete EXTRA_FORMS['phone-save'];
  const _lv = linkVerify; linkVerify = function (f) { if (f?.dataset.k !== 'phone') return _lv.apply(this, arguments); closeSheet(); addPhone(); };
  const _ols = openLinkSheet;
  openLinkSheet = function (kind) {
    if (kind !== 'phone' || isLoggedOut()) return _ols.apply(this, arguments);
    const n = myPhone(); if (!n) return addPhone();
    openSheet(`<h3>رقم جوالك</h3><p class="sub">ما يظهر إلا في الإعلان اللي تختار له «محادثة + اتصال».</p>
      <div class="set-card"><div class="set-row"><span class="si g">${icon('phone', 'sm')}</span><span class="sb"><b><bdi dir="ltr" class="num tel-n">${pShow(n)}</bdi></b></span><button type="button" class="link del-mini" data-action="unlink" data-k="phone">${icon('trash', 'xs')} حذف</button></div></div>
      <button type="button" class="btn block outline" style="margin-top:12px" data-action="tel-change">غيّر الرقم</button>`);
  };
  ACTIONS['tel-change'] = () => addPhone();
  const _unl = ACTIONS.unlink;
  ACTIONS.unlink = (d, el) => { if (d.k === 'phone') pKeep(null); return _unl(d, el); };

  /* the ad: chat only, or chat + calls with your number in one tap */
  contactModeHTML = function (d) {
    const n = myPhone(), on = d.showPhone !== false && !!n, open = !!window.SOUQ_PHONE_CODE;
    const row = (v, b, sub, sel, cls = '') => `<button type="button" class="cm-opt ${sel ? 'on' : ''} ${cls}" data-action="contact-mode" data-v="${v}" aria-pressed="${!!sel}"><b>${b}</b><span>${sub}</span></button>`;
    return `<div class="cm-box" id="cmBox"><div class="cm-h">${icon('chat', 'sm')}<b>كيف يتواصل معك المشتري؟</b></div>
      <div class="cm-opts">
        ${row('chat', '💬 محادثة بس', 'رقمك مخفي تماماً', !on)}
        ${row('all', '📞 محادثة + اتصال', n ? `يظهر رقمك <bdi dir="ltr" class="num tel-n">${pShow(n)}</bdi>` : open ? 'ينضاف رقمك برمز تحقق' : 'قريباً، رقمك ينضاف برمز تحقق', on, n || open ? '' : 'soon')}
      </div></div>`;
  };
  const cmSet = on => { const d = ui.draft; if (!d) return; d.showPhone = !!on; const b = $('#cmBox'); if (b) b.outerHTML = contactModeHTML(d); };
  ACTIONS['contact-mode'] = d => { if (!ui.draft) return; haptic(5); return d.v !== 'all' ? cmSet(false) : myPhone() ? cmSet(true) : addPhone(() => cmSet(true)); };
  const _lph = ACTIONS['l-phone'];
  ACTIONS['l-phone'] = (d, el) => { const l = findL(d.id); if (l && l.showPhone === false && !myPhone()) return addPhone(() => ACTIONS['l-phone'](d, el)); return _lph(d, el); };

  /* «verified» badge only once a number is really verified; «add my number» under comments only when there is a way to have one */
  const phCls = () => document.documentElement.classList.toggle('no-ph', !window.SOUQ_PHONE_CODE && !myPhone());
  phCls(); const _ra = refreshAll; refreshAll = function () { phCls(); return _ra.apply(this, arguments); };
  new MutationObserver(() => { if (!myPhone() && ui.tab === 'profile') $$('#screen h2 .verified-i').forEach(x => x.remove()); }).observe(document.body, { childList: true, subtree: true });
  /* request contact: call / WhatsApp without a number asks for it, then turns on */
  const _tog = ACTIONS['rn-tog'];
  if (_tog) ACTIONS['rn-tog'] = (d, el) => {
    if (!myPhone() && (d.k === 'call' || d.k === 'wa')) return addPhone(() => _tog(d, el));
    return _tog(d, el);
  };
  Object.assign(EN_DICT, {
    'عشان تضيف رقمك': 'to add your number', 'إضافة الأرقام قريباً': 'Phone numbers are coming soon', 'الرقم ينضاف برمز يوصلك على الواتساب، عشان ما أحد يحط رقم غيره.': 'A number is added with a code sent on WhatsApp, so nobody can use someone else’s number.',
    'لين ذاك الوقت التواصل بالمحادثة.': 'Until then, contact is by chat.', 'تمام': 'OK', 'شيل الرقم المحفوظ': 'Remove the saved number', 'غيّر الرقم': 'Change number', 'ما يظهر إلا في الإعلان اللي تختار له «محادثة + اتصال».': 'It shows only in listings where you choose “Chat + calls”.',
    'نرسل له رمز على الواتساب، تكتبه وينضاف.': 'We send it a code on WhatsApp; type it and the number is added.', 'أرسل الرمز': 'Send the code', 'هذا الرقم مضاف عندك': 'You already have this number',
    'ما قدرنا نرسل الرمز، جرّب بعد شوي': 'We couldn’t send the code, try again shortly', 'أرسلنا الرمز إلى': 'We sent the code to', 'رمز التحقق': 'Verification code', 'الرمز غير صحيح': 'Wrong code', '✅ أضفنا الرقم': '✅ Number added',
    'ينضاف رقمك برمز تحقق': 'Your number is added with a code', 'قريباً، رقمك ينضاف برمز تحقق': 'Coming soon, your number is added with a code', 'يظهر رقمك': 'Shows your number', 'ينضاف برمز تحقق': 'Added with a verification code',
  });

  /* 5) theme + language one tap away from «حسابي» */
  const addLook = () => {
    if (ui.tab !== 'profile') return;
    const fs = $('#screen [data-action="fs-quick"]'); if (!fs || $('#screen .look-row')) return;
    const th = S.settings.theme || 'auto', L = (typeof LANGS !== 'undefined' ? LANGS : []).find(x => x[0] === (S.settings.lang || 'ar')) || ['ar', 'العربية', '🇸🇦'];
    fs.insertAdjacentHTML('afterend', `<div class="set-row look-row"><span class="si g">${icon('moon', 'sm')}</span><span class="sb"><b>المظهر</b></span>
        <span class="look-seg">${[['light', '☀️', 'نهاري'], ['dark', '🌙', 'ليلي'], ['auto', '⚙️', 'تلقائي']].map(([v, e, t]) => `<button type="button" class="${th === v ? 'on' : ''}" data-action="look-theme" data-v="${v}" aria-label="${t}">${e}<small>${t}</small></button>`).join('')}</span></div>
      <button class="set-row" data-action="open-lang"><span class="si g">${icon('globe', 'sm')}</span><span class="sb"><b>اللغة</b><span>${L[2]} ${L[1]}</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>`);
  };
  ACTIONS['look-theme'] = d => { ACTIONS.theme(d); $$('#screen .look-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); haptic?.(6); };
  const _rt = renderTab;
  renderTab = function () { const r = _rt.apply(this, arguments); addLook(); return r; };
  addLook();
}, 140));

/* ── round 19: «add my number» in comments, settings without duplicates, more languages + search, smarter banned-word check, cleaner listing header ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {

  /* 2) settings: theme / font / language now live in «حسابي», so drop the duplicate group */
  if (OVR.settings?.render) {
    const _sr = OVR.settings.render;
    OVR.settings.render = function (o) {
      const r = _sr.apply(this, arguments);
      const root = o?.el || stack.at(-1)?.el || document;
      root.querySelectorAll('.set-group').forEach(g => { if (/المظهر واللغة|Appearance/.test(g.querySelector('h4')?.textContent || '')) g.remove(); });
      return r;
    };
  }

  /* 3) more languages, with a search box */
  const MORE = [['ur', 'اردو', '🇵🇰', 'الأردية اوردو اردي باكستاني urdu'], ['hi', 'हिन्दी', '🇮🇳', 'الهندية هندي hindi'], ['bn', 'বাংলা', '🇧🇩', 'البنغالية بنغالي بنقالي bengali bangla'],
    ['fil', 'Filipino', '🇵🇭', 'الفلبينية فلبيني تاغالوغ tagalog filipino'], ['id', 'Bahasa Indonesia', '🇮🇩', 'الإندونيسية اندونيسي indonesian'], ['ne', 'नेपाली', '🇳🇵', 'النيبالية نيبالي nepali'],
    ['ml', 'മലയാളം', '🇮🇳', 'المالايالامية malayalam'], ['ta', 'தமிழ்', '🇮🇳', 'التاميلية tamil'], ['te', 'తెలుగు', '🇮🇳', 'التيلوغوية telugu'],
    ['si', 'සිංහල', '🇱🇰', 'السنهالية sinhala'], ['ps', 'پښتو', '🇦🇫', 'البشتو pashto'], ['fa', 'فارسی', '🇮🇷', 'الفارسية فارسي ايراني persian farsi'],
    ['tr', 'Türkçe', '🇹🇷', 'التركية تركي turkish'], ['fr', 'Français', '🇫🇷', 'الفرنسية فرنسي french'], ['es', 'Español', '🇪🇸', 'الإسبانية اسباني spanish'],
    ['de', 'Deutsch', '🇩🇪', 'الألمانية الماني german'], ['ru', 'Русский', '🇷🇺', 'الروسية روسي russian'], ['zh', '中文', '🇨🇳', 'الصينية صيني chinese'],
    ['sw', 'Kiswahili', '🇰🇪', 'السواحيلية swahili'], ['am', 'አማርኛ', '🇪🇹', 'الأمهرية حبشي اثيوبي amharic'], ['so', 'Soomaali', '🇸🇴', 'الصومالية صومالي somali'],
    ['ha', 'Hausa', '🇳🇬', 'الهوسا hausa'], ['ms', 'Bahasa Melayu', '🇲🇾', 'الماليزية malay']];
  const LQ = { ar: 'العربية arabic عربي', en: 'الإنجليزية english انجليزي' };
  if (typeof LANGS !== 'undefined') {
    MORE.forEach(([k, n, f, q]) => { LQ[k] = q; const ex = LANGS.find(x => x[0] === k); if (!ex) LANGS.push([k, n, f, false]); });
    const nq = s => String(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    openLangSheet = function () {
      const cur = S.settings.lang || 'ar';
      const row = ([k, name, flag, ready]) => `<button class="opt ${cur === k ? 'on' : ''} ${ready ? '' : 'soon'}" data-action="lang" data-v="${k}" data-q="${esc(nq(name + ' ' + (LQ[k] || '') + ' ' + k))}"><span class="e">${flag}</span><span><b>${name}</b><span>${ready ? 'متاحة' : 'قريباً'}</span></span></button>`;
      openSheet(`<h3>${icon('globe', 'sm')} لغة التطبيق</h3>
        <div class="lang-q"><input class="input" id="langQ" type="search" placeholder="ابحث عن لغتك… (عربي أو English)" autocomplete="off"></div>
        <div class="lang-list">${LANGS.filter(x => x[3]).map(row).join('')}<p class="lang-sub">لغات جاية قريباً</p>${LANGS.filter(x => !x[3]).map(row).join('')}<p class="lang-none" hidden>ما لقينا هاللغة — اقترحها علينا من «تواصل مع الدعم» 💚</p></div>`);
      const q = $('#langQ'); if (!q) return;
      q.addEventListener('input', () => {
        const v = nq(q.value.trim()); let n = 0;
        $$('#sheet-root .lang-list .opt').forEach(b => { const ok = !v || b.dataset.q.includes(v); b.hidden = !ok; if (ok) n++; });
        $('#sheet-root .lang-sub').hidden = !!v; $('#sheet-root .lang-none').hidden = n > 0;
      });
    };
  }

  /* 4) banned words: legitimate contexts pass (tools, toys, negations, accessories) */
  const SAFE_RX = [
    /(مو|ليس|ليست|غير|بدون|مب|ماهو|ماهي|مهو|مش|مافيه|ما فيه|لا)\s+(ال)?(تقليد|مقلد|مقلده|كوبي|هاي كوبي|ماستر كوبي)/g,
    /(ال)?مسدس\s+(ال)?(حراري|حراره|سيليكون|شمع|رش|بخاخ|مسامير|دباسه|ماء|مويه|لعبه|العاب|هواء|تنظيف|غسيل|بويه|دهان|مساج|تدليك|غراء|صمغ|قياس)/g,
    /(ال)?(بندقيه|رشاش)\s+(ال)?(لعبه|العاب|ماء|مويه|خرز|فقاعات|صابون|رش)/g,
    /(لعبه|العاب|لعبة)\s+(ال)?(مسدس|بندقيه|سلاح|رشاش)/g,
    /(ال)?سلاح\s+(ال)?(لعبه|العاب|الجو|البحريه)/g,
    /(ال)?صاعق\s+(ال)?(حشرات|بعوض|ناموس|ذباب)/g,
    /(حافظه|محفظه|جراب|كفر|غلاف|حامل)\s+(ال)?(هويه|بطاقه)/g,
    /(محفظه|جهاز)\s+(ال)?(عملات رقميه|بيتكوين|تعدين)/g,
  ];
  window.SOUQ_SAFE_RX = SAFE_RX;
  if (typeof bannedHit === 'function') {
    const _bh2 = bannedHit;
    bannedHit = function (text) {
      let t = ' ' + String(text).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^ء-يa-z0-9]+/gi, ' ') + ' ';
      SAFE_RX.forEach(rx => { t = t.replace(rx, ' ✓ '); });
      return _bh2(t);
    };
  }
  /* the block sheet also offers to ask support when we got it wrong */
  const _os = openSheet;
  openSheet = function (html, ...rest) {
    if (typeof html === 'string' && html.includes('class="ban-sh"') && !html.includes('data-action="support-chat"'))
      html = html.replace(/<\/div>\s*$/, `<button class="btn block" style="margin-top:8px" data-action="support-chat">شايفينها غلط؟ كلّم الدعم</button></div>`);
    return _os.call(this, html, ...rest);
  };
}, 160));

/* ── round 20: tag #screen with the current tab (lets the account page style its empty states compactly) ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const tag = () => { const s = baseEl?.(); if (s) s.dataset.tab = ui.tab || ''; };
  const _rt = renderTab;
  renderTab = function () { const r = _rt.apply(this, arguments); tag(); return r; };
  tag();
}, 170));

/* ── round 21: banned words in two tiers — clearly illegal = blocked; could-be-legal = a «make sure it's legal» confirmation ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof BANNED_RULES === 'undefined') return;
  const WARN = {
    'الأسلحة والذخيرة': ['مسدس', 'بندقيه', 'سلاح', 'اسلحه', 'رشاش', 'صاعق كهربائي'],
    'الوثائق والحسابات والشرائح': ['حساب سناب', 'حساب تيك توك', 'حساب انستقرام', 'متابعين'],
    'القروض والاستثمار': ['قرض', 'قروض', 'تمويل شخصي', 'بيتكوين', 'عملات رقميه'],
  };
  const WARN_RULES = [];
  BANNED_RULES.forEach(rule => {
    const w = WARN[rule[0]]; if (!w) return;
    rule[1] = rule[1].filter(x => !w.includes(x));
    WARN_RULES.push([rule[0], w]);
  });
  const WHY = {
    'الأسلحة والذخيرة': 'بيع الأسلحة النارية والذخيرة ممنوع. المسموح: الأدوات (مسدس حراري، سيليكون، مساج)، الألعاب، ومستلزمات الصيد المرخّصة بدون السلاح نفسه.',
    'الوثائق والحسابات والشرائح': 'بيع الحسابات يخالف شروط التطبيقات وكثير منه نصب. المسموح: خدمات التصميم والإدارة والتسويق — مو بيع الحساب أو المتابعين.',
    'السلع المقلّدة': 'بيع المقلّد اللي يحمل اسم أو شعار ماركة ممنوع نظاماً. المسموح: إكسسوارات وتصاميم بدون علامة تجارية، أو الأصلي.',
    'القروض والاستثمار': 'الإقراض وجمع الأموال يحتاج ترخيص، والوعود بأرباح مضمونة نصب. المسموح: بيع أجهزة (مثل أجهزة التعدين أو المحافظ) أو خدمات استشارية نظامية.',
  };
  const norm2 = s => ' ' + String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^ء-يa-z0-9]+/gi, ' ') + ' ';
  const warnHit = text => {
    let t = norm2(text);
    (window.SOUQ_SAFE_RX || []).forEach(rx => { t = t.replace(rx, ' ✓ '); });
    for (const [name, words] of WARN_RULES) for (const w of words) if (new RegExp('(\\s)(ال|و|ب|بال)?' + w + '(ات|ه|ين)?(\\s)').test(t)) return { name, word: w };
    return null;
  };
  window.warnHit = warnHit;
  const _pub = publish;
  publish = function () {
    const d = ui.draft;
    const hit = d && !d.legalOk && !bannedHit(`${d.title || ''} ${d.desc || ''} ${d.raw || ''}`) && (window.warnHit || warnHit)(`${d.title || ''} ${d.desc || ''} ${d.raw || ''}`);
    if (hit) {
      return openSheet(`<div class="ban-sh warn"><div class="ban-e">⚠️</div><h3>تأكد إن إعلانك نظامي</h3>
        <p class="sub">إعلانك فيه «<b>${esc(hit.word)}</b>» — وهذا ممكن يكون مسموح أو ممنوع حسب السلعة.</p>
        <p class="sub">${WHY[hit.name] || ''}</p>
        <button class="btn lime block big" data-action="legal-ok">إعلاني نظامي — انشر</button>
        <button class="btn block" style="margin-top:8px" data-action="close-sheet">أعدّل الإعلان</button>
        <p class="f-note" style="margin-top:10px">${icon('shield', 'xs')} الإعلانات المخالفة تنحذف بعد البلاغ، وتكرارها يوقف الحساب</p></div>`);
    }
    return _pub.apply(this, arguments);
  };
  ACTIONS['legal-ok'] = () => { if (ui.draft) ui.draft.legalOk = true; closeSheet(true); setTimeout(() => publish(), 250); };
}, 180));

/* ── round 22b (hashish hair oil allowed) ── round 22: banned-word list tuned with real listings from Haraj / OpenSooq / Mstaml ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof BANNED_RULES === 'undefined') return;
  const rule = n => BANNED_RULES.find(r => r[0] === n);
  const swap = (n, drop, add = []) => { const r = rule(n); if (!r) return; r[1] = r[1].filter(w => !drop.includes(w)).concat(add.filter(w => !r[1].includes(w))); };
  // «مونجارو» is mostly the Geely car → only the injection is banned
  swap('الأدوية والإبر', ['مونجارو'], ['ابر مونجارو', 'ابره مونجارو', 'قلم مونجارو']);
  // «شريحة باسم العميل» is a normal SIM sale → ban only pre-activated SIMs / SIMs in someone else's name
  swap('الوثائق والحسابات والشرائح', ['شريحه باسم', 'شرائح باسم'], ['شريحه مفعله', 'شرائح مفعله', 'شريحه باسم غيرك', 'شرائح باسم غيرك']);
  // counterfeit: the clear phrases stay banned (incl. the «quality» dodge); bare «تقليد / مقلد» becomes a confirmation (costume jewellery, «احذر التقليد»)
  swap('السلع المقلّدة', ['تقليد', 'مقلد'], ['ماستر كوالتي', 'ماستر كواليتي', 'هاي كوالتي', 'هاي كواليتي', 'كوبي ماستر']);
  // «أرباح مضمونة» is common in business-for-sale ads → confirmation; daily-profit / guaranteed-investment stay banned
  swap('القروض والاستثمار', ['ارباح مضمونه'], []);
  // extra legitimate contexts seen in real listings
  const more = [
    /(تحليل|فحص|كشف|كاشف|اختبار|جهاز تحليل)\s+(ال)?(مخدرات|مخدر|سموم|كبتاجون|حشيش|امفيتامين)/g,
    /زيت\s+(ال)?حشيش/g,
    /(قش\s+(ال)?حشيش|حشيش\s+(ال)?(تيموثي|للارانب|ارانب|للحيوانات|للخيل|خيل|علف))/g,
    /(ال)?خمره/g,
    /(صندوق|شنطه|حقيبه)\s+(ال)?ذخيره|ذخيره(\s+\S+){0,5}\s+(ال)?(جل|خرز|بلاستر|العاب|لعبه)/g,
    /(سموم|السموم)\s+و\s*(ال)?(مخدر|مخدرات)/g,
    /(لعبه|العاب)(\s+\S+){0,3}\s+(كلاشن|كلاشنكوف|رشاش|بندقيه|مسدس)/g,
  ];
  if (Array.isArray(window.SOUQ_SAFE_RX)) window.SOUQ_SAFE_RX.unshift(...more);
  // the confirmation tier gets the moved words
  const W = window.SOUQ_WARN_EXTRA = {
    'السلع المقلّدة': ['تقليد', 'مقلد'],
    'القروض والاستثمار': ['ارباح مضمونه', 'قرض شخصي', 'قرض بنكي', 'اقراض', 'تمويل شخصي', 'قروض'],
  };
  if (typeof warnHit === 'function') {
    const _wh = warnHit, norm3 = s => ' ' + String(s).toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^ء-يa-z0-9]+/gi, ' ') + ' ';
    window.warnHit = warnHit = function (text) {
      let t = norm3(text);
      (window.SOUQ_SAFE_RX || []).forEach(rx => { t = t.replace(rx, ' ✓ '); });
      // bare «قرض» is the acacia tree (wood, honey) → not a loan
      t = t.replace(/ (ال)?قرض (?!(شخصي|بنكي|حسن|سريع|فوري))/g, ' ✓ ');
      const base = _wh(t); if (base && base.word !== 'قرض') return base;
      for (const [name, words] of Object.entries(W)) for (const w of words) if (new RegExp('(\\s)(ال|و|ب|بال)?' + w + '(ات|ه|ين)?(\\s)').test(t)) return { name, word: w };
      return null;
    };
  }
}, 190));

/* ── round 23: moderation — admin panel + alerts, «under review» notice for the owner (needs 007 SQL) ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof CLOUD === 'undefined') return;
  const MOD = window.SOUQ_MOD = { admin: false, unseen: 0, checked: 0 };

  // owner side: a hidden listing says why
  if (typeof cloudFromRow === 'function') {
    const _cf = cloudFromRow;
    window.cloudFromRow = cloudFromRow = function (r, old) { const l = _cf(r, old); l.underReview = r?.status === 'review'; return l; };
  }
  const told = new Set(JSON.parse(localStorage.getItem('souq_review_told') || '[]'));
  const tellOwner = () => {
    const mine = (S.listings || []).filter(l => l.mine && l.underReview && !told.has(l.id));
    if (!mine.length) return;
    mine.forEach(l => told.add(l.id)); localStorage.setItem('souq_review_told', JSON.stringify([...told]));
    openSheet(`<div class="mod-own"><div class="mo-e">⏸️</div><h3>إعلانك موقوف مؤقتاً للمراجعة</h3>
      <p class="sub">«${esc(mine[0].title)}»${mine.length > 1 ? ` و${mine.length - 1} غيره` : ''} وصله أكثر من بلاغ من مستخدمين مختلفين، فأخفيناه لين نراجعه. لو طلع سليم يرجع ظاهر بنفسه.</p>
      <button class="btn block" data-action="close-sheet">تمام</button>
      <button class="btn ghost block" data-action="support-chat">عندي اعتراض — كلّم الدعم</button></div>`);
  };
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    const r = _det.apply(this, arguments);
    const l = findL(o.data.id);
    if (l?.mine && l.underReview && !o.el.querySelector('.mod-banner')) {
      (o.el.querySelector('.scroll') || o.el).insertAdjacentHTML('afterbegin', `<div class="mod-banner">⏸️ <b>موقوف للمراجعة</b> — إعلانك مخفي عن الناس بسبب بلاغات، ونراجعه قريب.</div>`);
    }
    return r;
  };

  // admin side
  const rpc = (fn, args) => CLOUD.sb.rpc(fn, args || {});
  // another account (or none) on this phone: the answer about the last one no longer counts
  const who = () => { const u = CLOUD.user?.id || ''; if (MOD.uid !== undefined && MOD.uid !== u) { MOD.admin = false; MOD.checked = 0; MOD.unseen = 0; } MOD.uid = u; return u && !isLoggedOut(); };
  const check = async () => {
    who();
    if (!CLOUD.on?.() || !CLOUD.user) return;
    try {
      if (!MOD.checked) { const { data, error } = await rpc('is_admin'); if (error) return; MOD.admin = !!data; MOD.checked = 1; }
      if (!MOD.admin) return;
      const { count } = await CLOUD.sb.from('admin_alerts').select('id', { count: 'exact', head: true }).eq('seen', false);
      const before = MOD.unseen; MOD.unseen = count || 0;
      paint();
      if (MOD.unseen > before) toast(`🛡️ عندك ${MOD.unseen} تنبيه بلاغات جديد — من «حسابي» ← لوحة الإدارة`);
    } catch (e) { /* 007 not run yet */ }
  };
  const paint = () => {
    if (!who()) document.querySelector('#screen [data-action="mod-open"]')?.remove();
    const tab = document.querySelector('.tabbar [data-tab="profile"]');
    if (tab) { tab.classList.toggle('mod-dot', MOD.admin && MOD.unseen > 0); }
    if (ui.tab !== 'profile' || !MOD.admin || isLoggedOut()) return;
    const anchor = document.querySelector('#screen [data-action="fs-quick"]') || document.querySelector('#screen [data-action="go-settings"]');
    if (!anchor) return;
    let row = document.querySelector('#screen [data-action="mod-open"]');
    if (!row) { anchor.insertAdjacentHTML('beforebegin', `<button class="set-row" data-action="mod-open"><span class="si g">🛡️</span><span class="sb"><b>لوحة الإدارة</b><span class="mod-sub"></span></span><span class="chev">${icon('chevL', 'xs')}</span></button>`); row = document.querySelector('#screen [data-action="mod-open"]'); }
    row.querySelector('.mod-sub').textContent = MOD.unseen ? `${MOD.unseen} تنبيه جديد يحتاج قرارك` : 'البلاغات والإعلانات الموقوفة';
    row.classList.toggle('hot', MOD.unseen > 0);
  };
  const _rt = renderTab;
  renderTab = function () { const r = _rt.apply(this, arguments); paint(); return r; };

  const TL = { listing: 'إعلان', request: 'طلب', comment: 'تعليق' };
  const RN = k => (typeof REPORT_REASONS !== 'undefined' && (REPORT_REASONS.find(x => x[0] === k) || [])[2]) || String(k).replace(/^\S+\s/, '');
  const openPanel = async () => {
    openSheet(`<h3>🛡️ لوحة الإدارة</h3><p class="sub">جاري التحميل…</p>`);
    const { data, error } = await rpc('admin_queue');
    if (error) return openSheet(`<h3>🛡️ لوحة الإدارة</h3><p class="sub">ما قدرنا نجيب البلاغات. تأكد إنك شغّلت ملف 007 في Supabase.</p>`);
    await CLOUD.sb.from('admin_alerts').update({ seen: true }).eq('seen', false);
    MOD.unseen = 0; paint();
    const items = (data || []).filter(x => x.target !== 'user');
    const card = x => `<div class="mod-it ${x.status === 'review' ? 'rev' : ''}">
      <div class="mi-h"><span class="mi-t">${TL[x.target] || x.target}</span>${x.status === 'review' ? '<span class="mi-s">⏸️ مخفي للمراجعة</span>' : ''}<span class="mi-n">${x.count} بلاغ</span></div>
      <b class="mi-ttl">${esc(x.title || '')}</b>
      <div class="mi-r">${(x.reasons || []).map(k => `<span>${esc(RN(k))}</span>`).join('')}</div>
      ${(x.notes || []).length ? `<div class="mi-note">«${esc(String(x.notes[0]).slice(0, 140))}»</div>` : ''}
      <div class="mi-a">
        ${x.target === 'listing' ? `<button class="btn ghost sm" data-action="mod-view" data-id="${esc(x.target_id)}">${icon('eye', 'xs')} افتح</button>` : ''}
        <button class="btn ghost sm" data-action="mod-act" data-a="ok" data-t="${x.target}" data-id="${esc(x.target_id)}">✅ سليم</button>
        <button class="btn danger sm" data-action="mod-act" data-a="delete" data-t="${x.target}" data-id="${esc(x.target_id)}">🗑️ احذف</button>
      </div></div>`;
    openSheet(`<h3>🛡️ لوحة الإدارة</h3>
      <p class="sub">تُراجع البلاغات لحماية الجميع؛ ويُعاد الإعلان بعد التحقق مع رصد البلاغات الكيدية.</p>
      ${items.length ? `<div class="mod-list">${items.map(card).join('')}</div>` : `<div class="mod-empty">🎉 ما فيه بلاغات مفتوحة</div>`}`);
  };
  ACTIONS['mod-open'] = openPanel;
  ACTIONS['mod-view'] = d => { closeSheet(); const l = findL(+d.id); if (l) push('details', { id: l.id }); else toast('الإعلان مو محمّل — حدّث الصفحة'); };
  ACTIONS['mod-act'] = async (d, el) => {
    if (d.a === 'delete' && !el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
    el.disabled = true;
    const { error } = await rpc('admin_resolve', { p_target: d.t, p_target_id: d.id, p_action: d.a });
    if (error) { el.disabled = false; return toast('ما تم — ' + (error.message || 'خطأ')); }
    if (d.a === 'delete' && d.t === 'listing') { S.listings = S.listings.filter(l => String(l.id) !== String(d.id)); save(); refreshAll?.(); }
    if (d.a === 'ok' && d.t === 'listing') { const l = findL(+d.id); if (l) { l.status = 'active'; l.underReview = false; save(); } }
    haptic?.(10); toast(d.a === 'delete' ? '🗑️ انحذف' : '✅ رجع ظاهر'); openPanel();
  };

  const tick = () => { check(); tellOwner(); };
  setTimeout(tick, 3500);
  setInterval(check, 120e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}, 200));

/* ── round 24: admin check retries until sign-in finishes; sign-in code shows 6 boxes over one real field ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  // admin: the first check often ran before the session was ready → keep trying every 4s until it answers
  const M = window.SOUQ_MOD;
  if (M && typeof CLOUD !== 'undefined') {
    let tries = 0;
    const iv = setInterval(async () => {
      if (++tries > 60 || M.checked) return clearInterval(iv);
      if (!CLOUD.on?.() || !CLOUD.user) return;
      try {
        const { data, error } = await CLOUD.sb.rpc('is_admin');
        if (error) return;
        M.admin = !!data; M.checked = 1;
        if (M.admin) { if (ui.tab === 'profile') renderTab(); document.dispatchEvent(new Event('visibilitychange')); }
      } catch (e) {}
    }, 4000);
  }
  // code field: one real input (paste + autofill keep working), drawn as 6 boxes
  const boxify = () => {
    const inp = document.getElementById('auCode');
    if (!inp || inp.dataset.boxed) return;
    inp.dataset.boxed = 1; inp.placeholder = '';
    const wrap = inp.parentElement; wrap.classList.add('otp6');
    wrap.insertAdjacentHTML('beforeend', `<div class="otp6-cells" aria-hidden="true">${'<span></span>'.repeat(6)}</div>`);
    const cells = [...wrap.querySelectorAll('.otp6-cells span')];
    const draw = () => {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 6);
      const v = inp.value, focus = document.activeElement === inp;
      cells.forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('cur', focus && i === Math.min(v.length, 5)); c.classList.toggle('full', !!v[i]); });
    };
    ['input', 'focus', 'blur', 'keyup'].forEach(e => inp.addEventListener(e, draw));
    draw(); setTimeout(() => inp.focus(), 50);
  };
  new MutationObserver(boxify).observe(document.body, { childList: true, subtree: true });
}, 210));

/* ── round 25: compare as a page — same category only, «＋» opens that category in a compare-pick mode, up to 3 ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const MAX = 2;
  const kind = l => { if (!l) return ""; const b = l.brand ? brandName(l.cat, l.brand) : "", m = l.model ? modelName(l.cat, l.brand, l.model) : ""; return m && b && !m.includes(b) ? `${b} ${m}` : (m || b || catName(l.cat)); };
  const sameKind = (a, b) => a.cat === b.cat && (!a.brand || a.brand === b.brand) && (!a.model || a.model === b.model);
  const catName = c => { const x = catById(c); return x?.name || x?.label || x?.title || 'القسم'; };
  const list = () => (S.compare || []).map(findL).filter(l => l && l.status !== 'deleted').slice(-MAX);
  if ((S.compare || []).length > MAX) S.compare = S.compare.slice(-MAX); // kept from when three were allowed
  const cmpCat = () => list()[0]?.cat;
  // the old floating bar is replaced by the page
  window.cmpUpdate = cmpUpdate = function () { $('#cmpBar')?.remove(); };
  cmpUpdate();
  const syncBtns = () => $$('[data-action="cmp-add"]').forEach(b => b.classList.toggle('on', (S.compare || []).includes(+b.dataset.id)));

  // the price tag: on the phone the same «لقطة» / «سعر عادل» tag as the home cards
  const priceTag = l => { const b = priceBadge(l); return calmOn() && CALM_TAGS[b.cls] ? CALM_TAGS[b.cls]() : b.text ? `<span class="pill ${b.cls}">${`${b.ico} ${b.text}`.trim()}</span>` : ''; };
  const best = (L, vals, pick) => { const ok = vals.filter(x => x != null && !isNaN(x)); if (ok.length < 2) return vals.map(() => false); const v = pick(...ok); return vals.map(x => L.length > 1 && x != null && x === v); };
  const tableHTML = L => {
    if (L.length < 2) return '';
    const wPrice = best(L, L.map(l => +l.price), Math.min);
    const wDist = best(L, L.map(l => +dist(l).toFixed(1)), Math.min);
    const wRate = best(L, L.map(l => +l.seller?.rating || 0), Math.max).map((w, i) => w && +L[i].seller?.rating > 0); // no rating is never «the best»
    const wYear = best(L, L.map(l => l.year ? +l.year : null), Math.max);
    const rows = [
      ['السعر', l => `<b class="num">${fmt(l.price)}</b> ر.س`, wPrice],
      ['تقييم السعر', l => priceTag(l) || '—'],
      ['الحالة', l => esc(l.condition || '—')],
      ['الشركة', l => l.brand ? esc(brandName(l.cat, l.brand)) : '—'],
      ['الموديل', l => l.model ? esc(modelName(l.cat, l.brand, l.model)) : '—'],
      ['السنة', l => l.year ? `<span class="num">${l.year}</span>` : '—', wYear],
      ['المسافة', l => `<span class="num">${kmTxt(l)}</span> كم<br><small>${esc(l.hood || '')}</small>`, wDist],
      ['البائع', l => `${esc(l.seller?.name || '')}<br><small>⭐ ${+l.seller?.rating || '—'}</small>`, wRate],
      ['السوم', l => l.priceType === 'negotiable' ? 'قابل للسوم' : 'سعر نهائي'],
      ['موجود للحين', l => isConfirmed(l) ? (calmOn() ? `<span class="cp-ok" role="img" aria-label="${calmT('موجود للحين', 'Still available')}">${icon('sync', 'xs')}</span>` : '✓') : '—'],
      ['نُشر', l => timeAgo(l.createdAt || l.postedAt)],
    ].filter(([k, fn]) => L.some(l => { const v = fn(l); return v && v !== '—'; }));
    return `<div class="cp-tw"><table class="cp-t">${rows.map(([k, fn, w]) => `<tr><th>${k}</th>${L.map((l, i) => `<td class="${w?.[i] ? 'win' : ''}">${fn(l)}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="cp-note">🟢 الأخضر = الأفضل في الصف</p>`;
  };

  OVR.cmp = {
    refresh(o) { this.render(o); },
    render(o) {
      const L = list(), cat = cmpCat();
      const slot = l => `<div class="cp-col"><button class="cp-x" data-action="cp-rm" data-id="${l.id}" aria-label="${calmT('شيل', 'Remove')}">✕</button>
        <button class="cp-ph" data-action="open" data-id="${l.id}">${l.photos?.[0] ? `<img src="${l.photos[0]}" alt="">` : `<span>${l.emoji || '📦'}</span>`}</button>
        <button class="cp-tb" data-action="open" data-id="${l.id}"><b class="cp-ti">${esc(l.title)}</b><span class="cp-pr num">${fmt(l.price)} ر.س</span><small class="cp-go">افتح الإعلان ‹</small></button></div>`;
      const plus = `<button class="cp-col cp-plus" data-action="cp-pick-open"><span class="cp-pl">＋</span><b>أضف للمقارنة</b><small>${calmT(`${esc(kind(L[0]))} ثاني`, `another ${esc(T(kind(L[0])))}`)}</small></button>`;
      o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2 class="cp-h">${icon('compare', 'sm')}<span>مقارنة${cat ? ` · ${esc(catName(cat))}` : ''}</span></h2></div>
        <div class="scroll"><div class="cp-body">
          <div class="cp-cols" style="--n:${Math.min(L.length + (L.length < MAX ? 1 : 0), MAX)}"><div class="cp-sp"></div>${L.map(slot).join('')}${L.length < MAX ? plus : ''}</div>
          ${L.length < 2 ? `<p class="cp-hint">اضغط <b>＋</b> واختر إعلان ثاني من نفس القسم عشان تشوف الفرق بينهم</p>` : tableHTML(L)}
          ${L.length ? `<button class="btn ghost block" data-action="cp-clear" style="margin-top:14px">ابدأ مقارنة جديدة</button>` : ''}
          <div style="height:40px"></div></div></div>`;
    },
  };
  OVR.cmppick = {
    render(o) {
      const L = list(), cat = cmpCat(), q = (o.q || '').trim().toLowerCase();
      const have = new Set(L.map(l => l.id));
      const base = L[0]; const R = active().filter(l => base && sameKind(base, l) && !have.has(l.id) && (!q || `${l.title} ${l.desc || ''}`.toLowerCase().includes(q)))
        .sort((a, b) => dist(a) - dist(b)).slice(0, 80);
      const row = l => `<button class="row" data-action="cp-pick" data-id="${l.id}">${mediaHTML(l)}<div class="row-b"><h3>${esc(l.title)}</h3><div class="price num">${fmt(l.price)} ${SAR}</div><div class="pills">${priceTag(l)}</div><div class="meta">${icon('pin', 'xs')} <span class="km num">${kmTxt(l)} كم</span> · ${esc(l.hood || '')}</div></div><span class="cp-addb">＋ قارن</span></button>`;
      const first = !o.el.innerHTML;
      if (first) o.el.innerHTML = `<div class="cp-mode"><span data-raw>${icon('compare', 'xs')} ${calmT(`<b>وضع المقارنة</b> — اختر <b>${esc(kind(L[0]))}</b> ثاني`, `<b>Compare mode</b> — pick another <b>${esc(T(kind(L[0])))}</b>`)}</span><button data-action="back" aria-label="إلغاء">✕</button></div>
        <div class="cp-search"><input class="input" id="cpQ" type="search" placeholder="${calmT(`ابحث في ${esc(kind(L[0]))}…`, `Search ${esc(T(kind(L[0])))}…`)}" autocomplete="off"></div>
        <div class="scroll"><div class="cp-res"></div></div>`;
      $('.cp-res', o.el).innerHTML = R.length ? R.map(row).join('') : `<p class="cp-hint">${q ? 'ما لقينا إعلان يطابق بحثك' : `ما فيه إعلان ${esc(kind(L[0]))} ثاني حالياً — المقارنة تكون بين نفس النوع والموديل عشان تكون عادلة`}</p>`;
      if (first) $('#cpQ', o.el).addEventListener('input', e => { o.q = e.target.value; this.render(o); });
    },
  };

  const openCmp = () => { const top = stack.at(-1); if (top?.type === 'cmp') OVR.cmp.render(top); else push('cmp'); };
  window.openCompare = openCompare = openCmp;
  ACTIONS['cmp-add'] = d => {
    const id = +d.id, l = findL(id); if (!l) return;
    S.compare = (S.compare || []).filter(x => findL(x));
    if (S.compare.length && !sameKind(findL(S.compare[0]), l)) S.compare = [];   // other category → fresh comparison
    if (!S.compare.includes(id)) { if (S.compare.length >= MAX) S.compare.pop(); S.compare.push(id); }
    save(); syncBtns(); haptic?.(8); openCmp();
  };
  ACTIONS['cmp-open'] = openCmp;
  ACTIONS['cp-pick-open'] = () => { if (!cmpCat()) return toast('افتح إعلان واضغط «قارن» أول'); push('cmppick'); };
  ACTIONS['cp-pick'] = d => {
    S.compare = S.compare || [];
    if (S.compare.length < MAX && !S.compare.includes(+d.id)) S.compare.push(+d.id);
    save(); syncBtns(); haptic?.(8); pop();
    setTimeout(() => { const top = stack.at(-1); if (top?.type === 'cmp') OVR.cmp.render(top); }, 60);
  };
  ACTIONS['cp-rm'] = d => { S.compare = (S.compare || []).filter(x => x !== +d.id); save(); syncBtns(); const top = stack.at(-1); top?.type === 'cmp' && OVR.cmp.render(top); };
  ACTIONS['cp-clear'] = () => { S.compare = []; save(); syncBtns(); pop(); toast('انمسحت المقارنة'); };
}, 220));

/* round 26: no red «كان …🔻» next to prices (read like a stock ticker) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => { window.dropHTML = dropHTML = () => ''; refreshAll?.(); }, 230));

/* round 27: the «in compare» tip shows only on listings of the same kind, and offers to compare with it */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const same = (a, b) => a && b && a.cat === b.cat && (!a.brand || a.brand === b.brand) && (!a.model || a.model === b.model);
  const kind = l => { const b = l.brand ? brandName(l.cat, l.brand) : '', m = l.model ? modelName(l.cat, l.brand, l.model) : ''; return m && b && !m.includes(b) ? b + ' ' + m : (m || b || 'إعلانك'); };
  const fix = o => {
    const tip = o.el.querySelector('.cmp-inline'); if (!tip) return;
    const l = findL(o.data.id), base = findL((S.compare || [])[0]);
    if (!l || !base || l.id === base.id || !same(base, l)) { tip.remove(); return; }
    tip.dataset.action = 'cmp-add'; tip.dataset.id = l.id;
    tip.innerHTML = icon('compare', 'xs') + ' <span>عندك <b>' + esc(kind(base)) + '</b> في المقارنة — <u>قارنه مع هذا</u></span>';
  };
  const _r = OVR.details.render;
  OVR.details.render = function (o) { const r = _r.apply(this, arguments); fix(o); return r; };
}, 240));

/* round 28: every demo listing gets a same-model twin (different seller, place, price) so comparing can be tried */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (S.demoTwins === 2) return;
  const names = ['أبو فيصل', 'نوره', 'سعود', 'أم ريان', 'تركي', 'ريم', 'أبو عبدالله', 'مشاري', 'هيا', 'بندر'];
  const hoods = Object.keys(HOODS || {});
  const base = S.listings.filter(l => !l.cloud && !l.mine && l.id < 900000 && l.status === 'active');
  const have = new Set(S.listings.map(l => l.id));
  base.forEach((l, i) => {
    const id = 900000 + l.id; if (have.has(id)) return;
    const h = hoods[(i * 7 + 3) % hoods.length] || l.hood, c = HOODS[h] || {};
    const f = [0.92, 1.06, 0.97, 1.1, 0.9][i % 5];
    const t = { ...JSON.parse(JSON.stringify(l)), id, price: Math.round(l.price * f / 50) * 50, hood: h,
      lat: (c.lat || l.lat) + 0.004, lng: (c.lng || l.lng) - 0.003,
      seller: { name: names[i % names.length], phone: null, rating: [4.6, 4.9, 4.3, 5, 4.7][i % 5] },
      year: l.year ? l.year - (i % 2) : l.year, postedAt: Date.now() - (5 + i * 3) * 3600e3, createdAt: undefined,
      views: 20 + (i * 13) % 150, comments: [], confirmed: i % 3 ? null : todayStr(), demoTwin: true };
    if (l.year && t.year !== l.year) t.title = String(l.title).replace(String(l.year), String(t.year));
    if (l.minOffer) t.minOffer = Math.round(t.price * 0.93 / 50) * 50;
    S.listings.push(t);
  });
  S.demoTwins = 2; save(); refreshAll?.();
}, 250));

/* round 29: the compare page never ends up empty — a lone listing has no ✕, and an empty comparison closes the page */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const n = () => (S.compare || []).map(findL).filter(Boolean).length;
  const _r = OVR.cmp.render;
  OVR.cmp.render = function (o) {
    if (!n()) { setTimeout(() => { if (stack.at(-1) === o) pop(); }, 0); return; }
    const r = _r.apply(this, arguments);
    if (n() === 1) o.el.querySelectorAll('.cp-x').forEach(x => x.remove());
    return r;
  };
}, 260));

/* round 30: leaving the compare page ends the comparison (button back to normal); no «start a new comparison» button */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _pop = window.pop;
  window.pop = pop = function () {
    const top = stack.at(-1);
    const r = _pop.apply(this, arguments);
    if (top?.type === 'cmp' && !stack.some(o => o.type === 'cmp')) {
      S.compare = []; save();
      document.querySelectorAll('[data-action="cmp-add"].on').forEach(b => b.classList.remove('on'));
    }
    return r;
  };
  const _r = OVR.cmp.render;
  OVR.cmp.render = function (o) { const r = _r.apply(this, arguments); o.el.querySelector('[data-action="cp-clear"]')?.remove(); return r; };
}, 270));

/* =========================================================
   round 32 — user test notes: phone back-swipe goes back exactly one step (no double snapshot),
   swipe to next/previous listing, double-tap guard, WhatsApp opens the normal app,
   simpler «sell» page, inline title/description, photo preview + long-press reorder
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const NOANIM = fn => {
    document.documentElement.classList.add('no-anim');
    try { fn(); } finally { setTimeout(() => document.documentElement.classList.remove('no-anim'), 90); }
  };

  /* 1) history: one entry per open page/sheet, so the iPhone edge swipe (or Android back) goes back one step.
        When the browser already animated its own snapshot, our page closes instantly (no second animation). */
  window.__navV2 = true;
  let navDepth = history.state?.souq ?? (navGuard ? 1 : 0); // batch 1: after a refresh the open ad is already one entry deep
  // one history step per open layer: pages, a sheet, the photo viewer, and the assistant screen (a tab with no tab-bar
  // button, opened from home) — so Safari's back swipe closes it instead of leaving the app
  const lbOpen = () => !!document.querySelector('#app > .lightbox.in');
  const asOpen = () => ui.tab === 'assistant' || (calmOn() && ui.tab === 'add'); // these two were opened from somewhere: back returns there
  // the main tabs are left only from the bottom bar: one spare step is kept under them, so a back swipe lands on the same tab.
  // The installed app on iPhone has no back gesture there, and on Android the home still closes the app as usual.
  const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, droid = /Android/i.test(navigator.userAgent);
  const stay = () => (calmOn() && !(alone && (!droid || (ui.tab === 'home' && !stack.length && !sheetOn))) ? 1 : 0);
  const obOpen = () => { const el = document.getElementById('onboard'); return el && !el.classList.contains('out') && calmOn() ? Math.max(0, ob.step + 1) : 0; }; // start screens: one step each
  const want = () => stack.length + (sheetOn ? 1 : 0) + (lbOpen() ? 1 : 0) + (asOpen() ? 1 : 0) + obOpen() + stay();
  const closeTop = () => {
    const lb = document.querySelector('#app > .lightbox.in');
    if (lb) { lb.querySelector('[data-lb="close"]')?.click(); lb.remove(); return; }
    if (sheetOn) return closeSheet(true);
    if (obOpen()) { if (ob.step > 0) { ob.step -= 1; obRender(); } else ACTIONS['ob-lang-back'](); return; }
    if (stack.length) return pop();
    if (asOpen()) { if (ui.tab === 'assistant' && ACTIONS['as-back']) ACTIONS['as-back'](); else if (ui.tab === 'add' && ACTIONS['add-back']) ACTIONS['add-back'](); else setTab('home'); }
  };
  // The browser's own history.state is the source of truth (a counter kept on the side drifted and left
  // a stale entry, so one back press did nothing). Duplicate entries converge: we keep stepping back until in step.
  navSync = function () {
    if (navSkip) return; // a history.go() of ours is still landing
    const w = want();
    navDepth = history.state?.souq || 0;
    while (navDepth < w) { navDepth += 1; history.pushState({ souq: navDepth }, ''); }
    if (navDepth > w) { const n = navDepth - w; navDepth = w; navSkip = true; history.go(-n); }
    navGuard = navDepth > 0;
    syncUrl();
  };
  // batch 1: an open listing keeps its link (#l/ID) in the address, so a refresh reopens it instead of going home
  const syncUrl = () => {
    const top = stack.at(-1), h = top?.type === 'details' && top.data?.id != null ? '#l/' + top.data.id : '';
    if (location.hash !== h && (h || /^#l\//.test(location.hash))) history.replaceState(history.state, '', location.pathname + location.search + h);
  };
  // batch 1: after a back step the closed pages stay as «forward» entries; a stray swipe from the other edge
  // replayed one (a chat flashed, then the app jumped back). We drop them: step back one entry and push the same depth.
  let truncTo = null;
  const dropForward = idx => {
    if (history.state?.souq == null) { history.pushState({ souq: 0 }, ''); return; } // the very first entry: nothing below it to step onto
    truncTo = idx; navSkip = 'trunc'; history.go(-1);
  };
  window.addEventListener('popstate', e => {
    window.__popAt = Date.now(); // a back/forward step changes #l/ID too: that must not reopen the ad (openFromHash)
    if (navSkip === 'trunc') { navSkip = false; const d = truncTo; truncTo = null; history.pushState({ souq: d }, ''); navDepth = d; syncUrl(); return; }
    if (navSkip) { // our own history.go() (the in-app back arrow / edge swipe); re-check in case it landed on a duplicate entry
      navSkip = false; const at = e.state?.souq || 0;
      if (at === want()) { navDepth = at; setTimeout(() => dropForward(at), 0); return; }
      setTimeout(navSync, 0); return;
    }
    const idx = e.state?.souq || 0, was = navDepth;
    navDepth = idx;
    if (want() > idx) NOANIM(() => { let g = 12; while (want() > idx && g--) closeTop(); });
    // the legacy handler in wanted.js is disabled (__navV2), so exactly one page closes per back step
    if (idx < was && want() === idx) { setTimeout(() => dropForward(idx), 0); return; }
    setTimeout(navSync, 0);
  }, true);
  // the in-app edge swipe pops without pop(): keep history in step
  const _uc = updateChrome;
  updateChrome = function () { const r = _uc.apply(this, arguments); navLater(); return r; };

  /* 2) double taps: the same button twice within 380 ms counts once; the same page is never pushed twice */
  let lastEl = null, lastT = 0;
  document.addEventListener('click', e => {
    const t = e.target.closest?.('[data-action]'); if (!t) return;
    if (/zoom|step|inc|dec|qty/.test(t.dataset.action)) return;
    const now = Date.now();
    if (t === lastEl && now - lastT < 380) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    lastEl = t; lastT = now;
  }, true);
  // the order to swipe through: ads and «مطلوب» requests exactly as the list showed them (keys: l<id> / r<id>)
  const keyOf = (type, id) => (type === 'wanted' ? 'r' : 'l') + id;
  const seqFrom = (el, key) => {
    if (!el) return null;
    const ks = [...new Set([...el.querySelectorAll('[data-action="open"][data-id], [data-action="req-open"][data-id]')].map(b => (b.dataset.action === 'open' ? 'l' : 'r') + b.dataset.id))]
      .filter(k => (k[0] === 'l' ? findL(+k.slice(1)) : reqById(k.slice(1))));
    return ks.includes(key) && ks.length > 1 ? ks : null;
  };
  const _push = window.push; let lastPush = { k: '', t: 0 };
  window.push = function (type, data) {
    const top = stack.at(-1);
    if (top && data && data.id != null && top.type === type && String(top.data?.id) === String(data.id)) return top;
    const k = type + ':' + (data ? (data.id ?? data.q ?? data.f?.q ?? '') : '');
    if (k === lastPush.k && Date.now() - lastPush.t < 700) return top;
    lastPush = { k, t: Date.now() };
    const sw = (type === 'details' || type === 'wanted') && data && data.id != null;
    if (sw && !data.seq) {
      const key = keyOf(type, data.id);
      data.seq = seqFrom(top ? top.el : baseEl(), key);
      if (!data.seq && $('#sheet-root .sheet')) data.seq = seqFrom($('#sheet-root .sheet'), key);
    }
    const o = _push.apply(this, arguments);
    if (sw && o?.data?.seq) swipeOn(o);
    return o;
  };

  /* 3) inside an ad or a request: swipe left/right (away from the screen edges) for the next/previous one in the list */
  const hScroller = n => { for (; n && n !== document.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; if (/gal|hero|media|zoom|leaflet/.test(n.className?.toString?.() || '')) return true; } return false; };
  const step = (o, dir) => {
    const seq = o.data.seq; if (!seq) return;
    const i = seq.indexOf(keyOf(o.type, o.data.id)), j = i + dir;
    if (i < 0 || j < 0 || j >= seq.length) { toast(dir > 0 ? 'هذا آخر شي في القائمة' : 'هذا أول شي في القائمة'); return; }
    haptic(6);
    o.el.classList.add(dir > 0 ? 'sw-next' : 'sw-prev');
    setTimeout(() => {
      const k = seq[j], type = k[0] === 'l' ? 'details' : 'wanted';
      if (o.type !== type) { o.destroy?.(); o.el.classList.replace('ov-' + o.type, 'ov-' + type); o.type = type; } // an ad ⇄ a request: same page, other kind
      o.data = { id: type === 'details' ? +k.slice(1) : k.slice(1), seq }; o.allComments = false;
      OVR[type].render(o);
      $('.scroll', o.el)?.scrollTo(0, 0);
      updateChrome?.();
      o.el.classList.remove('sw-next', 'sw-prev'); o.el.classList.add(dir > 0 ? 'sw-in-next' : 'sw-in-prev');
      setTimeout(() => o.el.classList.remove('sw-in-next', 'sw-in-prev'), 300);
    }, 130);
  };
  function swipeOn(o) {
    if (o._sw) return; o._sw = true;
    let x0 = null, y0 = 0, t0 = 0;
    o.el.addEventListener('touchstart', e => {
      const t = e.touches[0];
      if (e.touches.length > 1 || t.clientX < 36 || t.clientX > innerWidth - 36 || e.target.closest('input, textarea, select') || hScroller(e.target)) { x0 = null; return; }
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
    }, { passive: true });
    o.el.addEventListener('touchend', e => {
      if (x0 == null) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - t0 > 700) return;
      step(o, (dx > 0 ? 1 : -1) * (IS_EN ? -1 : 1)); // RTL: the next one comes from the left
    }, { passive: true });
    if (!localStorage.getItem('souq.swHint')) { localStorage.setItem('souq.swHint', '1'); setTimeout(() => { if (stack.at(-1)?.type === 'details') toast('💡 اسحب يمين أو يسار وتنتقل للي بعده'); }, 900); }
  }
  window.__souqSwipeStep = step;

  /* 4) WhatsApp: on Android phones ask «واتساب / واتساب أعمال» and open that app itself (no stuck web page) */
  // iPhone/iPad: never replace the wa.me link — Safari opens WhatsApp from the real link tap (universal link);
  // whatsapp:// failed silently there, and the 1.6 s window.open fallback ran outside the tap, so Safari blocked it
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (matchMedia('(pointer:coarse)').matches && !isIOS) document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href*="wa.me/"]'); if (!a || e.defaultPrevented) return;
    let u; try { u = new URL(a.href); } catch { return; }
    const phone = u.pathname.replace(/\D/g, ''), text = u.searchParams.get('text') || '';
    e.preventDefault();
    // Android: ask which WhatsApp (regular / Business) — the last choice comes first. The intent opens that app straight on
    // the chat (with a number) or on its «send to…» list (no number) with the text ready; not installed → wa.me in the browser.
    WA_GO = pkg => {
      try { localStorage.setItem('souq.waApp', pkg); } catch { }
      const q = (phone ? 'phone=' + phone : '') + (phone && text ? '&' : '') + (text ? 'text=' + encodeURIComponent(text) : '');
      location.href = `intent://send/?${q}#Intent;scheme=whatsapp;package=${pkg};S.browser_fallback_url=${encodeURIComponent(a.href)};end`;
    };
    const last = localStorage.getItem('souq.waApp'), opts = [['com.whatsapp', 'واتساب'], ['com.whatsapp.w4b', 'واتساب أعمال']];
    if (last === 'com.whatsapp.w4b') opts.reverse();
    openSheet(`<h3>${icon('wa', 'sm')} افتح بـ</h3><p class="sub">${phone ? 'يفتح المحادثة مباشرة والرسالة جاهزة.' : 'تختار المحادثة في واتساب والرسالة جاهزة.'}</p>
      <div class="wa-pick">${opts.map(([p, t], i) => `<button class="btn ${i ? '' : 'lime'} block big" data-action="wa-go" data-v="${p}">${icon('wa', 'sm')} ${t}${i === 0 && last ? ' <small>آخر اختيار</small>' : ''}</button>`).join('')}</div>`);
  });
  let WA_GO = null;
  ACTIONS['wa-go'] = d => { closeSheet(true); WA_GO?.(d.v); };

  /* 5) the «sell» page: one input with the mic inside it, one row of shortcuts, form folded until needed */
  const htmlEl = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
  const _ra = renderAdd;
  renderAdd = function () {
    const r = _ra.apply(this, arguments);
    const scr = baseEl(), d = ui.draft; if (!d || !$('#draftPanel', scr)) return r;
    $$('.appbar *', scr).forEach(n => { if (!n.children.length && n.textContent.trim() === 'أعلن بالصوت') n.textContent = 'أعلن'; });
    const bt = $('.big-title', scr); if (bt) bt.innerHTML = '<h1>وش تبي تبيع؟</h1><p>تكلّم 🎤 أو اكتب جملة وحدة، ونجهّز لك الإعلان كامل</p>';
    $('.voice-hero', scr)?.remove();
    const form = $('.quick-in', scr);
    if (form && !$('.q-mic', form)) form.insertAdjacentHTML('afterbegin', `<button type="button" class="q-mic" data-action="voice" data-mode="publish" aria-label="تكلّم">${icon('mic', 'sm')}</button>`);
    const qt = $('#quickText', scr); if (qt) qt.placeholder = 'مثال: كنب 7 مقاعد بـ 2000 في العقيق';
    const paste = $('.paste-cta', scr), ex = $('.examples', scr);
    const exs = ex ? [...ex.querySelectorAll('.example')].map(b => b.dataset.text) : [];
    paste?.remove(); ex?.remove();
    // one page: the helper box (optional) on top, then the whole form, then publish. The user fills the form;
    // the helper only pre-fills fields they can see and change.
    // Calm header (review): one title + one line, then the optional helper input. No emoji, no example chips
    // (the placeholder inside the input already shows an example).
    if (bt) bt.innerHTML = '<h1>وش تبي تبيع؟</h1><p>اكتب أو تكلّم ونعبّي الخانات لك، أو عبّها بنفسك تحت</p>';
    void exs;
    const panel = $('#draftPanel', scr);
    const ph3 = $('.panel-h h3', panel); if (ph3) ph3.innerHTML = 'تفاصيل الإعلان';
    const tag = $('.ai-tag', panel); if (tag) tag.textContent = '✨ عبّاها المساعد — راجعها';
    // the form below is already split into simple boxes (photos → title & description → section → price → location → contact)
    // title + description: type straight into them
    const inl = (f, label, val, ph, rows) => `<div class="f-inline" id="fr-${f}"><label for="in-${f}">${label}</label><textarea id="in-${f}" data-f="${f}" rows="${rows}" placeholder="${ph}"${f === 'title' ? ' maxlength="90" enterkeyhint="done"' : ''}>${esc(val || '')}</textarea></div>`;
    $('#fr-title', scr)?.replaceWith(htmlEl(inl('title', 'عنوان الإعلان', d.title, 'مثال: آيفون 13 برو 256 نظيف', 1)));
    $('#fr-desc', scr)?.replaceWith(htmlEl(inl('desc', 'الوصف', d.desc, 'الحالة، العمر، سبب البيع، أي ملاحظة تهم المشتري…', 3)));
    $$('.f-inline textarea', scr).forEach(ta => {
      grow(ta);
      ta.addEventListener('input', () => { d[ta.dataset.f] = ta.value; grow(ta); });
      ta.addEventListener('change', () => {
        d[ta.dataset.f] = ta.value.trim();
        // a clear title fills section, brand, model and year (only empty ones; rows flash and stay editable)
        const got = ta.dataset.f === 'title' && window.fillFromTitle ? fillFromTitle(d) : [];
        if (got.length) { renderAdd(); setTimeout(() => ['cat', 'brand', 'model', 'year'].forEach(k => $('#fr-' + k)?.classList.add('flash')), 60); toast(`عبّينا ${got.join(' و')} من العنوان، تقدر تغيّرها`); return; }
        if (typeof updateFairBox === 'function') updateFairBox();
      });
      if (ta.dataset.f === 'title') ta.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ta.blur(); } });
    });
    // photos: tap = preview, long-press and drag = reorder, number shows the order
    const box = $('.photos', scr);
    if (box) {
      $$('.ph', box).forEach((ph, i) => {
        ph.querySelector('button')?.remove();
        ph.dataset.i = i; ph.dataset.action = 'ph-view';
        ph.insertAdjacentHTML('beforeend', `<span class="ph-n">${i ? i + 1 : '⭐ الرئيسية'}</span>`);
      });
      if (d.photos.length > 1 && !$('.ph-tip', panel)) box.insertAdjacentHTML('afterend', '<p class="ph-tip">اضغط الصورة تكبرها وتعدّلها · اضغط مطوّل واسحبها ترتّبها</p>');
      bindReorder(box);
    }
    return r;
  };
  ACTIONS['add-manual'] = () => { ui.addManual = true; renderAdd(); setTimeout(() => $('#draftPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  ACTIONS['add-photos'] = () => { ui.addManual = true; renderAdd(); $('#photoInput')?.click(); };

  let dragged = 0;
  function bindReorder(box) {
    let drag = null, timer = 0, sx = 0, sy = 0;
    const place = (x, y) => { drag.style.transform = 'none'; const r = drag.getBoundingClientRect(); drag.style.transform = `translate(${x - r.left - r.width / 2}px, ${y - r.top - r.height / 2}px) scale(1.08)`; };
    box.addEventListener('touchstart', e => {
      const ph = e.target.closest('.ph'); if (!ph || e.touches.length > 1) return;
      const t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      clearTimeout(timer);
      timer = setTimeout(() => { drag = ph; ph.classList.add('lift'); box.classList.add('sorting'); haptic(12); place(sx, sy); }, 300);
    }, { passive: true });
    box.addEventListener('touchmove', e => {
      const t = e.touches[0];
      if (!drag) { if (Math.hypot(t.clientX - sx, t.clientY - sy) > 8) clearTimeout(timer); return; }
      e.preventDefault();
      const over = document.elementsFromPoint(t.clientX, t.clientY).find(n => n.classList?.contains('ph') && n !== drag && box.contains(n));
      if (over) { const r = over.getBoundingClientRect(), mid = r.left + r.width / 2; const after = IS_EN ? t.clientX > mid : t.clientX < mid; if (after) over.after(drag); else over.before(drag); }
      const br = box.getBoundingClientRect();
      if (t.clientX < br.left + 34) box.scrollLeft -= 10; else if (t.clientX > br.right - 34) box.scrollLeft += 10;
      place(t.clientX, t.clientY);
    }, { passive: false });
    const end = () => {
      clearTimeout(timer); if (!drag) return;
      const old = ui.draft.photos.slice(), order = $$('.ph', box).map(n => +n.dataset.i);
      drag = null; dragged = Date.now();
      ui.draft.photos = order.map(i => old[i]).filter(Boolean);
      renderAdd(); haptic(6);
    };
    box.addEventListener('touchend', end); box.addEventListener('touchcancel', end);
    box.addEventListener('contextmenu', e => e.preventDefault());
  }
  ACTIONS['ph-view'] = d => {
    if (Date.now() - dragged < 400) return;
    const i = +d.i, p = ui.draft?.photos?.[i]; if (!p) return;
    openSheet(`<div class="phv"><img src="${p}" alt=""></div>
      <div class="phv-b">${i ? `<button class="btn block" data-action="ph-main" data-i="${i}">⭐ خلها الصورة الرئيسية</button>` : '<p class="hint" style="text-align:center;margin:0">⭐ هذي الصورة الرئيسية — تطلع أول شي في إعلانك</p>'}
      <button class="btn block ph-del" data-action="ph-del" data-i="${i}">🗑️ احذف الصورة</button>
      <button class="btn lime block" data-action="close-sheet">تم</button></div>`);
  };
  ACTIONS['ph-main'] = d => { const a = ui.draft.photos; a.unshift(a.splice(+d.i, 1)[0]); closeSheet(); renderAdd(); toast('صارت الصورة الرئيسية ⭐'); };
  ACTIONS['ph-del'] = (d, el) => {
    if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = 'متأكد؟ اضغط مرة ثانية للحذف'; return; }
    ui.draft.photos.splice(+d.i, 1); closeSheet(); renderAdd(); toast('انحذفت الصورة');
  };

  /* 6) mic: shut it the moment the voice sheet closes, the tab changes or another page opens */
  const _cs = window.closeSheet;
  window.closeSheet = function () { const had = !!$('#sheet-root .voice'); const r = _cs.apply(this, arguments); if (had) setTimeout(() => window.souqMicKill?.(true), 30); return r; };
  const _st = setTab;
  setTab = function () { window.souqMicKill?.(); return _st.apply(this, arguments); };
  const _p3 = window.push;
  window.push = function () { window.souqMicKill?.(); return _p3.apply(this, arguments); };
}, 280));

/* r32b: map / wanted-map cards open on the first tap (the "select first, open on second tap" step felt laggy) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => { centerFirstTap = function () { }; }, 285));

/* ───────── Round 33: «انقل إعلانك بالرابط» — Edge Function import-listing, never a dead end ───────── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof GATED_ACTS !== 'undefined') GATED_ACTS['import-link'] = 'عشان تنقل إعلانك';
  const basePaste = EXTRA_FORMS['paste-ad'];
  const canImport = () => typeof CLOUD !== 'undefined' && CLOUD.sb && CLOUD.user;
  // a shared link usually comes with a line like «أعجبني هذا الإعلان في حراج» — keep only the link
  // a link however it was copied: full URL, or a bare «haraj.com.sa/…» / «www.…» from a phone share sheet
  const firstUrl = raw => { const m = raw.match(/https?:\/\/[^\s]+/i) || raw.match(/(?:^|[\s(])((?:www\.|m\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|sa|net|org|me|app|co)(?:\.sa)?\/[^\s]+)/i); const u = m ? (m[1] && !/^https?:/i.test(m[0]) ? 'https:\/\/' + m[1] : m[0]) : ''; return u.trim().replace(/[)\]،.»"']+$/, ''); };
  const onlyUrl = raw => { const u = firstUrl(raw); URL_RE.lastIndex = 0; const rest = raw.replace(URL_RE, ' ').trim(); return u && (rest.length < 70 || /أعجبني|شاهد|اطلع|حراج|مستعمل|السوق المفتوح|سوم|إعلان|اعلان/.test(rest) && rest.length < 140) ? u : ''; };
  const toFile = async src => { const b = await (await fetch(src)).blob(); return new File([b], 'p.jpg', { type: b.type || 'image/jpeg' }); };

  // fallback: the paste box, already open, with a calm line — no error wording
  function softFallback(note) {
    {
      EXTRA_ACTIONS['paste-ad']();
      const ta = $('.sheet textarea[name=t]');
      ta?.insertAdjacentHTML('beforebegin', `<p class="imp-note">${note}</p>`);
      setTimeout(() => ta?.focus(), 250);
    }
  }

  async function importLink(url) {
    if (!/^https?:/i.test(url)) url = 'https://' + url;
    let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { }
    if (!canImport()) return softFallback('انسخ نص إعلانك من هناك والصقه هنا، ونعبّي لك الباقي 👇');
    openSheet(`<div class="imp-load"><div class="imp-spin"></div><h3>ننقل إعلانك…</h3>
      <p class="sub">نقرأ العنوان والوصف والصور من ${esc(host || 'الرابط')}</p></div>`);
    let r = null;
    try {
      const call = CLOUD.sb.functions.invoke('import-listing', { body: { url } });
      const res = await Promise.race([call, new Promise(ok => setTimeout(() => ok({ error: 'timeout' }), 25000))]);
      r = res && !res.error ? res.data : null;
    } catch { }
    if (!r?.ok) {
      if (r?.reason === 'realestate') { closeSheet(); return toast('قسم العقار ما هو متاح في سوق للحين'); }
      if (r?.reason === 'gone') return softFallback('الإعلان هذا محذوف أو منتهي في الموقع — تأكد من الرابط، أو الصق نص إعلانك هنا');
      if (r?.reason === 'blocked') return softFallback('الموقع هذا ما يسمح بالنقل بالرابط — انسخ نص إعلانك من هناك والصقه هنا، والصور أضفها من جوالك');
      const note = r?.reason === 'limit' ? 'نقلت إعلانات كثير اليوم 👍 هذا الإعلان انسخ نصه والصقه هنا' : 'ما قدرنا نقرأ الصفحة هذي المرة — انسخ نص إعلانك من هناك والصقه هنا، ونعبّي لك الباقي 👇';
      return softFallback(note);
    }
    const photos = [];
    // every photo they had (up to the app's limit); the first 6 a bit sharper, like the normal picker
    for (const p of (r.photos || []).slice(0, r.car ? 30 : 20)) { try { photos.push(await shrinkImage(await toFile(p), photos.length < 6 ? 720 : 600)); } catch { } }
    // LITERAL copy, field to field: their title → title, their text → description, their price → price.
    // Nothing is reworded or merged; anything odd only gets a note.
    const car = r.car && (r.car.gear || r.car.mileage || r.car.condition) ? r.car : null;
    const tags = (r.tags || []).concat(r.crumbs || []).join(' ');
    const d = ui.draft = { ...newDraft(), photos };
    d.title = String(r.title || '');
    d.desc = String(r.desc || '');
    d.price = +r.price || '';
    d.priceType = d.price ? 'fixed' : 'negotiable';
    // the section comes from the site's own category path, not from reading the text
    const CAT_MAP = [[/قطع غيار|ملحقات|لوحة|لوحه/, 'parts'], [/شاحنات|معدات ثقيلة|معدات/, 'equipment'], [/مواشي|حيوانات|طيور/, 'animals'], [/مستلزمات شخصية|ازياء|أزياء|ملابس|عطور/, 'fashion'], [/السيارات|سيارات/, 'cars'], [/اثاث|أثاث|مفروشات|مجالس|أسرة|خزائن/, 'furniture'], [/ايفون|iPhone|جوال|موبايل|سامسونج|هواوي|شاومي/i, 'phones'], [/ايباد|iPad|تابلت/i, 'electronics'],
      [/ساعات|ساعة/, 'watches'], [/بلاي ?ستيشن|PS\d|اكس ?بوكس|نينتندو|العاب|ألعاب/i, 'games'], [/اجهزة منزليه|أجهزة منزلية|مكيف|ثلاج|غسال/, 'appliances'],
      [/الأجهزة|الاجهزة|كمبيوتر|لابتوب|شاشات|كاميرا|سماعات/, 'electronics']];
    // most specific first: the deepest step of the site's path that names a section wins (موبايل beats أجهزة منزلية)
    const path = (r.crumbs || []).concat(r.tags || []).filter(Boolean);
    const byPath = [...path].reverse().map(p => (CAT_MAP.find(([re]) => re.test(p)) || [])[1]).find(Boolean);
    d.cat = car ? 'cars' : (byPath || null);
    let tx = {}; try { if (d.cat) tx = detectTaxo(d.cat, tags + ' ' + d.title) || {}; } catch { }
    d.brand = tx.brand || null; d.model = tx.model || null;
    // the year from the site's own car data, or its model tag (e.g. «سبارك 2020») — never from the free text
    const tagYear = d.cat === 'cars' ? +((r.tags || []).join(' ').match(/(?:19[89]\d|20[0-3]\d)/) || [])[0] || null : null;
    d.year = (car && car.year) || tagYear;
    d.condition = car ? (car.condition === 'NEW' ? 'جديد' : 'مستعمل') : null;
    d.auto = true; d.raw = '';
    closeSheet();
    renderAdd();
    $$('.frow').forEach((row, i) => setTimeout(() => row.classList.add('flash'), i * 60));
    // notes only — the user decides
    const miss = [!d.cat && 'القسم', !d.condition && 'الحالة', !d.desc && 'الوصف', !photos.length && 'الصور'].filter(Boolean);
    const notes = [];
    if (/(?:\+?966|0)5\d{8}/.test(d.desc.replace(/[\s-]/g, ''))) notes.push('في الوصف رقم جوال — تقدر تشيله وتخلي التواصل من التطبيق');
    if (d.price && d.price < 100) notes.push('السعر ' + d.price + ' — تأكد منه');
    const want = Math.min(r.imagesTotal || 0, r.car ? 30 : 20);
    if (want && photos.length < want) notes.unshift(`نقلنا ${photos.length} من ${want} صورة — الباقي أضفه من جوالك`);
    toast(r.dup ? '⚠️ هذا الإعلان انقل قبل — تأكد إنه إعلانك'
      : `✅ نقلنا إعلانك زي ما هو${miss.length ? ' — اختر ' + miss.join(' و') : ''}${notes.length ? ' · ' + notes[0] : ''}`);
  }
  window.souqImportLink = importLink;

  EXTRA_ACTIONS['import-link'] = () => {
    openSheet(`<h3>📋 الصق إعلانك</h3><p class="sub">الصق رابط إعلانك من حراج أو مستعمل أو أي موقع أو تطبيق — وننقل العنوان والوصف والسعر والصور زي ما هي.</p>
      <form data-form="import-link">
        <input class="input" name="u" type="text" inputmode="url" dir="ltr" placeholder="الصق الرابط هنا" autocomplete="off" autocapitalize="off" spellcheck="false">
        <div class="pa-row"><button type="button" class="chip sm" data-action="import-clip">📋 الصق من الحافظة</button></div>
        <button class="btn lime block" style="margin-top:10px">انقل الإعلان</button>
        <button type="button" class="btn ghost block" data-action="paste-ad" style="margin-top:6px">أو الصق نص الإعلان بدل الرابط</button>
      </form>`, { onMount(sh) {
        const i = $('input[name=u]', sh);
        // pasted share text → keep just the link, so nothing needs deleting by hand
        const tidy = () => { const u = firstUrl(i.value); if (u && u !== i.value.trim()) i.value = u; };
        i.addEventListener('paste', () => setTimeout(tidy, 20)); i.addEventListener('input', tidy);
        setTimeout(() => i.focus(), 250);
      } });
  };
  EXTRA_ACTIONS['import-clip'] = async () => {
    try { const t = (await navigator.clipboard.readText() || '').trim(), u = firstUrl(t); const i = $('.sheet input[name=u]'); if (u && i) { i.value = u; importLink(u); } else toast('انسخ رابط إعلانك أول'); }
    catch { toast('اضغط مطوّل داخل الخانة واختر «لصق»'); }
  };
  EXTRA_FORMS['import-link'] = f => {
    const v = f.u.value.trim();
    if (!v) return toast('الصق رابط إعلانك أول');
    const u = firstUrl(v);
    if (!u) { EXTRA_ACTIONS['paste-ad'](); const ta = $('.sheet textarea[name=t]'); if (ta) ta.value = v; return; }
    importLink(u);
  };
  // a link pasted into «الصق إعلان جاهز» gets the full import too
  EXTRA_FORMS['paste-ad'] = f => { const u = onlyUrl(f.t.value.trim()); return u && canImport() ? importLink(u) : basePaste(f); };
  const pa = EXTRA_ACTIONS['paste-ad'];
  EXTRA_ACTIONS['paste-ad'] = (...a) => {
    pa(...a);
    if (canImport()) { const b = $('.sheet .pa-link'); if (b) b.innerHTML = '<b>🔗 رابط إعلان — تمام!</b><span>اضغط «عبّي الإعلان» وننقل لك العنوان والوصف والسعر والصور.</span>'; }
  };
  // register in the live dispatch table too (the login gate wrapped ACTIONS at load time)
  if (typeof GATED_FORMS !== 'undefined') GATED_FORMS['import-link'] = 'عشان تنقل إعلانك';
  ACTIONS['import-link'] = (...a) => (isLoggedOut() ? requireLogin('عشان تنقل إعلانك') : EXTRA_ACTIONS['import-link'](...a));
  ACTIONS['import-clip'] = EXTRA_ACTIONS['import-clip'];
  const gpa = ACTIONS['paste-ad']; ACTIONS['paste-ad'] = (...a) => (isLoggedOut() ? gpa(...a) : EXTRA_ACTIONS['paste-ad'](...a));
}, 290));

/* ── round 35: how many people saved each ad (♥ count) ──
   Favorites live in the cloud table `favorites` (011); anyone can read counts through fav_counts(),
   never who saved. Demo/local ads have no cloud id, so they only count you. */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const FC = window.FAV_COUNTS = {};
  const isCloud = id => Number.isFinite(+id) && +id >= 100000;
  // one short format everywhere: 7 · 42 · 999 · 1.2k · 12k · 1.2M (never longer than 4 characters)
  const favFmt = n => n < 1000 ? String(n) : n < 10000 ? (Math.floor(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : n < 1e6 ? Math.floor(n / 1000) + 'k' : n < 1e7 ? (Math.floor(n / 1e5) / 10).toString().replace(/\.0$/, '') + 'M' : Math.min(999, Math.floor(n / 1e6)) + 'M';
  const count = id => (FC[id] ?? 0) || (S.favorites.includes(+id) && !isCloud(id) ? 1 : 0);
  // only on the ad page: a small badge on the corner of the round heart button (the heart keeps its size)
  const paint = () => $$('.ibtn.fav[data-id]').forEach(b => {
    const n = count(b.dataset.id); let s = b.querySelector(':scope > .fav-badge');
    b.classList.toggle('has-badge', !!n);
    if (!n) { if (s) s.outerHTML = ''; return; }
    if (!s) { s = document.createElement('span'); s.className = 'fav-badge num'; b.append(s); }
    const txt = favFmt(n); if (s.textContent !== txt) s.textContent = txt;
    b.title = `${n} شخص حفظوا الإعلان`;
  });
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 60); }).observe(document.body, { childList: true, subtree: true });
  const loadCounts = async () => {
    if (!CLOUD?.sb) return;
    const ids = S.listings.map(l => +l.id).filter(isCloud).slice(0, 500); if (!ids.length) return;
    try {
      const { data } = await CLOUD.sb.rpc('fav_counts', { ids });
      ids.forEach(id => { FC[id] = 0; }); (data || []).forEach(r => { FC[r.listing_id] = r.n; }); paint();
      // favourites saved before this existed: add them once so they count too
      if (CLOUD.user && !S.favSynced) {
        const mine = S.favorites.filter(isCloud).map(id => ({ listing_id: +id }));
        if (mine.length) await CLOUD.sb.from('favorites').upsert(mine, { onConflict: 'user_id,listing_id', ignoreDuplicates: true });
        S.favSynced = true; save();
      }
    } catch (e) { console.warn('fav counts', e); }
  };
  const _load = cloudLoadListings;
  cloudLoadListings = async function () { const r = await _load.apply(this, arguments); loadCounts(); return r; };
  setTimeout(loadCounts, 1500);
  const fav = ACTIONS.fav;
  ACTIONS.fav = (d, el) => {
    const id = +d.id, was = S.favorites.includes(id);
    fav(d, el);
    const now = S.favorites.includes(id); if (now === was) return;
    if (isCloud(id)) {
      FC[id] = Math.max(0, (FC[id] || 0) + (now ? 1 : -1));
      if (CLOUD?.user) {
        const q = now ? CLOUD.sb.from('favorites').upsert({ listing_id: id }, { onConflict: 'user_id,listing_id', ignoreDuplicates: true })
          : CLOUD.sb.from('favorites').delete().eq('listing_id', id).eq('user_id', CLOUD.user.id);
        q.then(({ error }) => error && console.warn('fav sync', error));
      }
    }
    paint();
  };
}, 300));

/* ── round 35: ad page — ONE frame from the title to the last photo, so it's clear where the ad starts and ends:
   top band (title, price, place, seller) on a tinted background, description + photos below on a light one ── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const wrap = () => $$('.d-head-body').forEach(head => {
    if (head.parentElement.classList.contains('d-ad')) return;
    const body = head.nextElementSibling; if (!body?.classList.contains('d-body')) return;
    const desc = body.querySelector(':scope > .d-sec.first.boxed');
    const box = document.createElement('div'); box.className = 'd-ad';
    body.prepend(box); box.append(head);
    if (!desc) return;
    const main = document.createElement('div'); main.className = 'd-ad-main'; box.append(main); main.append(desc);
    const ph = box.nextElementSibling; if (ph?.matches('.d-sec.boxed') && ph.querySelector('.d-photos')) main.append(ph);
  });
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(wrap, 30); }).observe(document.body, { childList: true, subtree: true });
}, 300));

/* ── round 36: «السلعة مباعة» is no longer a report reason (not a violation); old «sold» reports still get a readable name. ── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof REPORT_REASONS !== 'undefined' && !REPORT_REASONS.some(r => r[0] === 'sold')) REPORT_REASONS.push(['sold', '✅', 'السلعة مباعة', '']);
  // ad info row: short labels so place · time · views fit in one even line (the place stays tappable for the map note)
  const tidy = () => $$('.ov-details .d-sub:not(.tidy)').forEach(sub => {
    sub.classList.add('tidy');
    const kids = [...sub.children], bumped = kids.find(e => /حُدّث/.test(e.textContent));
    const posted = kids.find(e => /نُشر/.test(e.textContent));
    if (bumped && posted) posted.replaceWith(bumped);   // a bumped ad shows only «حُدّث منذ…», in the time slot (one time, not two)
    sub.querySelectorAll(':scope > *').forEach(el => el.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s*ⓘ/g, '').replace(/نُشر\s+/, '');
    }));
    // the real first-posted time always stays findable: «تاريخ النشر» in the info list (the top row may show «حُدّث»)
    const ov = sub.closest('.ov-details'), id = ov?.querySelector('[data-action="copy-ref"][data-id]')?.dataset.id;
    const l = id && findL(+id), specs = ov?.querySelector('.specs');
    if (l && specs && !specs.querySelector('.spec-posted')) {
      const t = l.createdAt || l.postedAt, d = new Date(t);
      const date = d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
      const row = document.createElement('div'); row.className = 'spec spec-posted';
      row.innerHTML = calmOn() ? `<span>تاريخ النشر</span><b>${date}</b>` : `<span>تاريخ النشر</span><b>${timeAgo(t)} <small>· ${date}</small></b>`;
      const cat = [...specs.children].find(s => s.querySelector('span')?.textContent === 'الفئة');
      cat ? cat.after(row) : specs.append(row);
    }
  });
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(tidy, 40); }).observe(document.body, { childList: true, subtree: true });
}, 320));

/* round 38: one icon language — empty states and the «add» choices use the same line icons as the tab bar (no emoji stand-ins) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const MAP = { '📦': 'tag', '🏷️': 'tag', '🔎': 'search', '🔍': 'search', '👥': 'user', '💬': 'chat', '🤍': 'heart', '🔔': 'bell', '✉️': 'mail', '📍': 'pin', '🗺️': 'map', '🖼️': 'image', '🛡️': 'shield', '🎯': 'target', '🔄': 'refresh', '📱': 'mobile' };
  const paint = root => (root.querySelectorAll ? root : document).querySelectorAll('.empty > .e:not(.ic-done)').forEach(e => {
    e.classList.add('ic-done'); const k = MAP[e.textContent.trim()]; if (k && typeof ICONS !== "undefined" && ICONS[k]) { e.innerHTML = icon(k); e.classList.add('e-ic'); }
    else if (e.querySelector('svg')) e.classList.add('e-ic');
  });
  paint(document);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) paint(n.parentNode || n); }).observe(document.body, { childList: true, subtree: true });
}, 0));

/* round 40: your neighbourhood comes from where you really are (GPS). Manual pick is only a fallback when location
   is unavailable, and only inside your current city — browsing other cities belongs to search/filters, not your profile. */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const setMine = (h, el) => {
    const inForm = el?.closest('form');
    if (h === S.hood) return toast(`📍 موقعك نفسه — ${hoodLabel(h)}`);
    if (!inForm) return ACTIONS['set-hood']({ v: h });
    S.hood = h; save(); // inside «تعديل الملف»: update in place, keep the form open
    const n = el.querySelector('.p-hood-n'); if (n) n.textContent = hoodLabel(h);
    toast(`📍 موقعك الحين: ${hoodLabel(h)}`); refreshVisible();
  };
  ACTIONS['my-loc'] = async (d, el) => {
    const lbl = el?.querySelector('em'), old = lbl?.textContent;
    if (lbl) lbl.textContent = 'جاري التحديد…';
    try {
      const r = await souqLocateHood();
      setMine(r.hood, el);
      if (r.acc > 150) toast('📍 الدقة ضعيفة — تأكد إنه حيّك');
    } catch (e) {
      // No manual pick: your neighbourhood only changes from your real location. Explain, keep it as is, offer a retry.
      // Souq ships as a phone app: if the system can still ask → one tap asks again; if location is blocked for Souq →
      // the phone's own Settings steps (iPhone / Android) and «افتح الإعدادات» (native shell opens the app's settings page).
      const denied = e?.code === 1;
      let state = 'prompt';
      try { state = (await navigator.permissions?.query({ name: 'geolocation' }))?.state || 'prompt'; } catch { }
      const blocked = denied && state === 'denied';
      const android = /Android/i.test(navigator.userAgent);
      const steps = (typeof IS_EN !== 'undefined' && IS_EN) ? (android
        ? ['Open <b>Settings</b> → <b>Apps</b> → <b>Souq</b>', 'Tap <b>Permissions</b> → <b>Location</b>', 'Choose “<b>Allow only while using the app</b>”', 'Make sure <b>Location</b> is on in the quick settings panel']
        : ['Open <b>Settings</b> → <b>Souq</b>', 'Tap <b>Location</b>', 'Choose “<b>While Using the App</b>”', 'Make sure <b>Location Services</b> is on: Settings → Privacy &amp; Security'])
        : android
        ? ['افتح <b>الإعدادات</b> ← <b>التطبيقات</b> ← <b>سوق</b>', 'اختر <b>الأذونات</b> ← <b>الموقع</b>', 'اختر «<b>السماح أثناء استخدام التطبيق</b>»', 'وتأكد إن <b>الموقع</b> شغّال من الشريط العلوي في جوالك']
        : ['افتح <b>الإعدادات</b> ← <b>سوق</b>', 'اضغط <b>الموقع</b>', 'اختر «<b>أثناء استخدام التطبيق</b>»', 'وتأكد إن <b>خدمات الموقع</b> شغّالة: الإعدادات ← الخصوصية والأمان'];
      openSheet(`<div class="note-sh">
        <div class="note-ic">${icon('pin')}</div>
        <h3>${blocked ? 'الموقع مقفل لسوق' : denied ? 'نحتاج إذنك للموقع' : 'ما قدرنا نحدد موقعك'}</h3>
        <p>${blocked ? 'عشان نحدّث حيّك، اسمح لسوق بالوصول للموقع من إعدادات جوالك:' : denied ? 'نستخدم موقعك وقت ما تضغط «تحديث» بس، عشان نعرف حيّك.' : 'تأكد إن الموقع (GPS) شغّال في جوالك وإنك متصل بالنت.'}</p>
        ${blocked ? `<ol class="note-steps">${steps.map(s => `<li><span>${s}</span></li>`).join('')}</ol>` : ''}
        <p class="note-keep">${icon('check', 'xs')} <span>حيّك باقي زي ما هو: <b>${esc(hoodLabel(S.hood))}</b></span></p>
        <button class="btn lime block" data-action="${blocked ? 'my-loc-settings' : 'my-loc-retry'}">${blocked ? 'افتح الإعدادات' : denied ? 'اسمح بالموقع' : 'حاول مرة ثانية'}</button>
        <button class="btn block outline" data-action="close-sheet">مو الحين</button>
      </div>`);
    } finally { if (lbl?.isConnected) lbl.textContent = old; }
  };
  ACTIONS['my-loc-retry'] = () => { closeSheet(true); ACTIONS['my-loc']({}, document.querySelector('.p-hood')); };
  // Native app shell (Capacitor etc.) exposes SouqNative.openAppSettings(); when Souq comes back to the front we re-check once.
  ACTIONS['my-loc-settings'] = () => {
    closeSheet(true);
    if (window.SouqNative?.openAppSettings) {
      window.SouqNative.openAppSettings();
      const back = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', back); ACTIONS['my-loc']({}, document.querySelector('.p-hood')); };
      document.addEventListener('visibilitychange', back);
    } else ACTIONS['my-loc']({}, document.querySelector('.p-hood')); // browser test build: just ask again
  };
}, 0));

/* Request expiry: a request is up for as long as «متى تحتاجه» says (URG_DAYS). After that it leaves «مطلوب»;
   the owner's copy is closed (kept in «طلباتي», one tap to re-post) and they get one notification. */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const sweep = () => {
    let changed = false;
    (S.buyerRadars || []).forEach(r => {
      // the sample requests stay up like the sample ads: they used to run out 14 days after a visitor's first day, and «مطلوب» went empty for everyone who came back
      if (!r.cloud && !r.mine && /^[bs]\d$/.test(r.id)) {
        const life = (r.days || 14) * 864e5; if (r.done && !r.expired || !r.createdAt || Date.now() < r.createdAt + life) return;
        r.createdAt = Date.now() - (2 + hashStr(r.id) % 70) * 3600e3; r.done = false; delete r.expired; changed = true; return;
      }
      if (r.done || !r.createdAt) return;
      if (Date.now() < r.createdAt + (r.days || 14) * 864e5) return;
      r.done = true; r.expired = true; changed = true;
      if (r.mine) S.notifications.unshift({ id: 'n' + uid(), icon: '⏳', text: `انتهت مدة طلبك «${r.item}». تلقاه في «طلباتي» وتقدر ترجّعه بضغطة`, t: Date.now(), read: false });
    });
    if (changed) { save(); try { refreshVisible(); } catch { } }
  };
  sweep(); setInterval(sweep, 10 * 60e3);
}, 0));

/* Sort & view (review): one meaning per option, always exactly one selected (a radio list, so nothing to "unselect"),
   no «الأنسب» black box, one «الأحدث», «اللقطات أول» uses the same word and fire as the لقطة badge, price both ways.
   No «موجود للحين» filter: it made the other listings look fake. Legacy keys (auto/fresh) keep working as «الأحدث». */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const ratio = l => l.market ? l.price / l.market : 9;
  const newest = (a, b) => (b.postedAt || b.createdAt || 0) - (a.postedAt || a.createdAt || 0);
  SORTS.new = ['الأحدث', newest];
  SORTS.auto = ['الأحدث', newest];
  SORTS.fresh = ['الأحدث', newest];
  // names: short, same shape, same words as elsewhere in the app (the 🔥 «لقطة» badge)
  SORTS.near[0] = 'الأقرب';
  SORTS.deal = ['سعر لقطة', (a, b) => ratio(a) - ratio(b)];
  SORTS.cheap = ['الأقل سعراً', (a, b) => a.price - b.price];
  SORTS.exp = ['الأعلى سعراً', (a, b) => b.price - a.price];
  if (S.settings.homeConfirmed) { S.settings.homeConfirmed = false; save(); }
  if (['auto', 'fresh', 'deal'].includes(S.settings.homeSort)) S.settings.homeSort = 'new';

  const SORT_UI = () => [
    ['new', icon('clock', 'sm'), 'آخر الإعلانات المنشورة والمحدّثة'],
    ['near', icon('pin', 'sm'), `من موقعك (${hoodLabel(S.hood)})`],
    // «سعر لقطة» is not here: the «سعر لقطة فقط» switch in the filter already answers it
    ['cheap', '↓', 'من الأرخص للأغلى'],
    ['exp', '↑', 'من الأغلى للأرخص'],
  ];
  const sortRows = (cur, act) => SORT_UI().map(([k, e, sub]) => `<button type="button" class="opt sort-opt ${cur === k ? 'on' : ''}" data-action="${act}" data-v="${k}" aria-pressed="${cur === k}"><span class="e">${e}</span><span><b>${SORTS[k][0]}</b><span>${sub}</span></span><span class="rg-radio ${cur === k ? 'on' : ''}"></span></button>`).join('');
  const homeCur = () => { const k = h2SortKey(); return ['auto', 'fresh'].includes(k) ? 'new' : k; };
  // one sheet for everything on home: sort + view on top (they apply at once), then every filter below
  window.homeSortHTML = () => `<div class="f-grp"><h4>الترتيب</h4><div class="sort-list">${sortRows(homeCur(), 'h2-sort')}</div></div>`;
  const paintRadios = (root, cur) => root?.querySelectorAll('.sort-opt').forEach(b => { const on = b.dataset.v === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('.rg-radio')?.classList.toggle('on', on); });
  h2FilterSheet = () => openFilterSheet(ui.cat !== 'all' ? { cat: ui.cat, brand: ui.brand, model: ui.model } : null, { home: true });
  Object.assign(ACTIONS, {
    'home-filter': () => h2FilterSheet(),
    'home-sort': () => h2FilterSheet(),
    'h2-adv': () => h2FilterSheet(),
    // a radio: picking one moves the dot; there is always exactly one
    'h2-sort': d => { S.settings.homeSort = d.v; save(); haptic(5); refreshHomeList(); paintRadios(document.querySelector('#sheet-root .sheet'), d.v); window.markFilter?.(); },
    'h2-view': d => { setH2View(d.v); save(); haptic(5); refreshHomeList(); document.querySelectorAll('#sheet-root [data-action="h2-view"]').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); },
  });
  // results page: a sheet with the same five choices instead of cycling blindly on each tap
  ACTIONS['r-sort'] = () => {
    const o = curOv('results'); if (!o) return;
    const cur = ['auto', 'fresh'].includes(o.data.f.sort) ? 'new' : o.data.f.sort;
    openSheet(`<div class="sh-head"><h3>رتّب النتائج حسب</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div><div class="sort-list">${sortRows(cur, 'r-sort-set')}</div>`);
  };
  ACTIONS['r-sort-set'] = d => { const o = curOv('results'); if (!o) return; o.data.f.sort = d.v; closeSheet(); haptic(5); OVR.results.refresh(o, true); };
}, 0));

/* region sheet: «حدّث موقعي» refreshes your location and keeps you in the sheet (the note updates in place) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  ACTIONS['rg-gps'] = (d, el) => souqGps(h => {
    S.hood = h; save(); refreshVisible();
    // after souqGps restores its «جاري…» label
    setTimeout(() => { const b = document.querySelector('#sheet-root [data-action="rg-gps"] b'); if (b) b.textContent = hoodLabel(h); }, 0);
  }, el);
}, 0));

/* title → section + brand + model + year («كامري 2018» fills سيارات › تويوتا › كامري › 2018).
   Only empty fields are filled, never what the seller already picked. */
window.fillFromTitle = function (d) {
  if (!d?.title || d.title.trim().length < 3) return [];
  const got = [];
  if (!d.cat) { const g = detectCat(d.title); if (g && g !== 'other') { d.cat = g; got.push('القسم'); } }
  if (d.cat && typeof detectTaxo === 'function') {
    const x = detectTaxo(d.cat, d.title);
    if (x.brand && !d.brand) { d.brand = x.brand; got.push(d.cat === 'cars' ? 'الشركة' : 'النوع'); }
    if (x.model && !d.model && (!d.brand || d.brand === x.brand)) { d.model = x.model; got.push('الموديل'); }
    if (x.year && !d.year) { d.year = x.year; got.push('السنة'); }
  }
  return got;
};

/* «نبّهني» where people look: one quiet line (never a popup) in a section, in search results, and under similar
   listings on an ad. Hidden once an alert for the same thing exists. Tapping opens the usual alert sheet, pre-filled. */
window.radarLineHTML = (item, cat, txt) => {
  if (!item) return '';
  if (calmOn()) return ''; // the phone has one small button instead (alertPill, Batch 15)
  const have = (S.myRadars || []).some(r => norm(r.item || '') === norm(item) && (!cat || !r.cat || r.cat === cat));
  if (have) return `<p class="radar-line on">${icon('check', 'xs')} عندك تنبيه على «${esc(item)}»</p>`;
  return `<button type="button" class="radar-line" data-action="radar-open" data-item="${esc(item)}" data-cat="${cat || ''}">🔔 <span>${txt || `نبّهني إذا نزل جديد في «${esc(item)}»`}</span>${icon('chev', 'xs')}</button>`;
};
window.homeRadarHTML = () => {
  if (!ui.cat || ui.cat === 'all') return '';
  if (calmOn()) return alertPill({ cat: ui.cat, brand: ui.brand, model: ui.model, year: ui.year });
  const item = ui.model ? modelName(ui.cat, ui.brand, ui.model) : ui.brand ? brandName(ui.cat, ui.brand) : catById(ui.cat).name;
  return `<div class="radar-wrap">${radarLineHTML(item, ui.cat)}</div>`;
};
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  // search / section results: under the chips
  const rr = OVR.results.refresh;
  OVR.results.refresh = function (o) {
    const x = rr.apply(this, arguments);
    const f = o.data.f || {}; o.el.querySelector('.radar-wrap')?.remove();
    const item = f.q || (f.model ? modelName(f.cat, f.brand, f.model) : f.brand ? brandName(f.cat, f.brand) : f.cat ? catById(f.cat).name : '');
    if (calmOn()) {
      o.el.querySelector('.al-pill')?.remove();
      if (item) (o.el.querySelector('.save-s') || o.el.querySelector('#rChips'))?.insertAdjacentHTML('afterend', alertPill({ cat: f.cat, brand: f.brand, model: f.model, year: f.year, q: f.q }));
    } else if (item) o.el.querySelector('#rChips')?.insertAdjacentHTML('afterend', `<div class="radar-wrap">${radarLineHTML(item, f.cat)}</div>`);
    return x;
  };
  // ad page: under «إعلانات مشابهة قريبة»
  const dr = OVR.details.render;
  OVR.details.render = function (o) {
    const x = dr.apply(this, arguments);
    const l = findL(o.data.id); const h = [...o.el.querySelectorAll('.d-sec h3')].find(e => ['إعلانات مشابهة قريبة', 'إعلانات مشابهة'].includes(e.textContent.trim()));
    // bottom bar (review): one «تواصل» button opens chat / call / WhatsApp; the space goes to ♡ and share.
    // Report and compare stay on top. The original call/WhatsApp buttons stay hidden in the bar and are clicked from the sheet.
    const inner = o.el.querySelector('.inner'), chat = inner?.querySelector('[data-action="chat-start"]');
    if (l && inner && chat && !inner.dataset.merged) {
      inner.dataset.merged = 1;
      inner.querySelectorAll('[data-action="call"], [data-action="wa"], [data-action="contact-login"], a.wa').forEach(b => b.classList.add('ct-hidden'));
      // a hidden real «محادثة» button, so the normal checks (login, busy state) run when it's picked from the sheet
      chat.insertAdjacentHTML('beforebegin', `<button type="button" class="ct-hidden ct-chat" data-action="chat-start" data-id="${chat.dataset.id || l.id}"></button>`);
      chat.dataset.action = 'contact-menu'; chat.innerHTML = `${icon('chat', 'sm')} تواصل`;
      const fav = o.el.querySelector('.ohead [data-action="fav"]'), sh = o.el.querySelector('.ohead [data-action="share"]');
      if (fav) { fav.classList.add('bar-ic'); inner.appendChild(fav); }
      if (sh) { sh.classList.add('bar-ic'); inner.appendChild(sh); }
    }
    if (l && h && calmOn()) { if (!o.el.querySelector('.al-pill')) { h.classList.add('al-h'); h.insertAdjacentHTML('beforeend', alertPill({ cat: l.cat, brand: l.brand, model: l.model })); } }
    else if (l && h && !o.el.querySelector('.radar-wrap')) {
      const item = l.model ? modelName(l.cat, l.brand, l.model) : l.brand ? brandName(l.cat, l.brand) : catById(l.cat).name;
      h.closest('.d-sec').insertAdjacentHTML('beforebegin', `<div class="radar-wrap d">${radarLineHTML(item, l.cat, `نبّهني إذا نزل مثله («${esc(item)}»)`)}</div>`);
    }
    return x;
  };
}, 0));

/* «تواصل» sheet on the ad page: the seller's ways to be reached, chat first (safest) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  ACTIONS['contact-menu'] = () => {
    const o = stack.at(-1), inner = o?.el.querySelector('.inner'); if (!inner) return;
    const call = inner.querySelector('.ct-hidden[data-action="call"], .ct-hidden.ct-call'), wa = inner.querySelector('.ct-hidden.wa');
    const isReq = o.type === 'wanted', who = isReq ? 'صاحب الطلب' : 'البائع', about = isReq ? 'الطلب' : 'الإعلان'; // the request page uses this sheet too
    const row = (k, ico, t, sub) => `<button class="opt" data-action="contact-pick" data-k="${k}"><span class="e">${icon(ico)}</span><span><b>${t}</b><span>${sub}</span></span>${icon('chev', 'xs')}</button>`;
    // phone: a way the other side switched off stays visible with the reason, so it never looks like a missing button
    const off = (ico, t, sub) => calmOn() ? `<div class="opt c-off" aria-disabled="true"><span class="e">${icon(ico)}</span><span><b>${t}</b><span>${sub}</span></span></div>` : '';
    openSheet(`<div class="sh-head"><h3>تواصل مع ${who}</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div>
      <div class="add-pick">
        ${row('chat', 'chat', 'محادثة داخل سوق', 'الأكثر أماناً، ومحفوظة عندك')}
        ${call ? row('call', 'phone', 'اتصال', `يتصل على رقم ${who}`) : off('phone', 'اتصال', `${who} يفضّل المحادثة`)}
        ${wa ? (wa.tagName === 'A'
          // a real link the user taps (not a hidden one clicked by code): iPhone opens WhatsApp from a real tap only
          ? `<a class="opt" href="${esc(wa.href)}" target="_blank" rel="noopener" data-wa-pick><span class="e">${icon('wa')}</span><span><b>واتساب</b><span>يفتح واتساب برسالة جاهزة عن ${about}</span></span>${icon('chev', 'xs')}</a>`
          : row('wa', 'wa', 'واتساب', `يفتح واتساب برسالة جاهزة عن ${about}`)) : off('wa', 'واتساب', `${who} يفضّل المحادثة`)}
      </div>
      ${call || wa || calmOn() ? '' : `<p class="f-note">${who} اختار التواصل بالمحادثة بس</p>`}`, {
      onMount: sh => $('[data-wa-pick]', sh)?.addEventListener('click', () => setTimeout(() => closeSheet(true), 400)),
    });
  };
  ACTIONS['contact-pick'] = d => {
    const inner = stack.at(-1)?.el.querySelector('.inner'); if (!inner) return closeSheet(true);
    const el = d.k === 'chat' ? inner.querySelector('.ct-chat') : d.k === 'call' ? inner.querySelector('.ct-hidden[data-action="call"], .ct-hidden.ct-call') : inner.querySelector('.ct-hidden.wa');
    if (!el) return closeSheet(true);
    const isReq = el.dataset.action === 'req-chat';
    // signed out: the sign-in box replaces this one (closing first raced with it and the sign-in box vanished)
    if (d.k === 'chat') { if (requireLogin(isReq ? 'عشان تراسل صاحب الطلب' : 'عشان تراسل البائع')) return; closeSheet(true); return isReq ? el.click() : startChat(+el.dataset.id); }
    closeSheet(true); el.click();
  };
}, 0));

/* drafts: «حذف الكل» (one confirm) next to the title; single drafts keep their own delete button */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  ACTIONS['drafts-clear'] = d => {
    const k = d.k === 'request' ? 'request' : 'listing', n = (S.drafts || []).filter(x => x.kind === k).length;
    confirmSheet(`تحذف كل المسودات (${n})؟`, 'ما تقدر ترجعها بعد الحذف.', '🗑️ احذف الكل', () => {
      S.drafts = (S.drafts || []).filter(x => x.kind !== k); save();
      if (ui.tab === 'add' && !stack.length) renderAdd();
      const o = curOv('reqnew'); if (o) OVR_REQNEW.render(o);
      toast('حذفنا المسودات');
    }, true, $('#sheet-root .dr-list') ? () => openDrafts(k) : null);
  };
}, 0));
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  ACTIONS['offer-at'] = d => { closeSheet(true); submitOffer(+d.id, +d.v); };
}, 0));

/* =========================================================
   Batch 1 (critical fixes): the phone box returns to «تعديل الملف الشخصي» after adding or removing a number
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  // what was typed in «تعديل الملف» (birthday too), put back when the form opens again
  window.pfKeep = pf => {
    const K = ['name', 'bio', 'bday_d', 'bday_m', 'bday_y'], v = K.map(k => pf.elements[k]?.value);
    return () => { const f = $('#sheet-root form[data-form="profile"]'); if (f) K.forEach((k, i) => { if (f.elements[k] && v[i] != null) f.elements[k].value = v[i]; }); };
  };
  ['link-phone', 'link-email'].forEach(a => {
    const orig = ACTIONS[a]; if (!orig) return;
    ACTIONS[a] = (d, el) => {
      const pf = $('#sheet-root form[data-form="profile"]');
      ui.linkBack = null;
      if (pf) {
        const keep = pfKeep(pf);
        ui.linkBack = () => {
          ui.linkBack = null; openProfileSheet();
          setTimeout(keep, 30);
        };
        if (!ui.afterLink) ui.afterLink = ui.linkBack;
      }
      const r = orig(d, el), sh = ui.linkBack && $('#sheet-root .sheet'); if (sh) sh._back = ui.linkBack;
      return r;
    };
  });
  // «تمام» (or closing it) on a sheet opened from «تعديل الملف» goes back there
  const _cs = ACTIONS['close-sheet'];
  ACTIONS['close-sheet'] = (d, el) => {
    const back = $('#sheet-root .sheet')?._back; if (!back) return _cs(d, el);
    if (ui.afterLink === back) ui.afterLink = null;
    back();
  };
  const _unlink = ACTIONS.unlink;
  if (_unlink) ACTIONS.unlink = (d, el) => {
    const back = ui.linkBack; ui.linkBack = null; if (ui.afterLink === back) ui.afterLink = null;
    const r = _unlink(d, el);
    if (back) setTimeout(back, 380);
    return r;
  };
}, 0));

/* Batch 1: sold archive — always kept for the seller; who sees it is the seller's choice (public / only me / delete) */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const vis = () => (S.settings.archiveVis === 'private' ? 'private' : 'public');
  const applyVis = () => { S.listings.forEach(l => { if (l.mine && l.status === 'sold') l.archive = vis(); }); save(); };
  ACTIONS['archive-vis'] = () => {
    const cur = vis(), n = S.listings.filter(l => l.mine && l.status === 'sold').length;
    const opt = (k, e, t, s) => `<button class="opt ${cur === k ? 'on' : ''}" data-action="archive-set" data-v="${k}"><span class="e">${e}</span><span><b>${t}</b><span>${s}</span></span>${cur === k ? `<span class="chk">${icon('check')}</span>` : ''}</button>`;
    openSheet(`<h3>مين يشوف أرشيفك؟</h3><p class="sub">الإعلانات المباعة ما تطلع في الرئيسية ولا البحث أبد — هذا بس لصفحتك.</p>
      ${opt('public', icon('eye'), 'ظاهر للعامة', 'تظهر في صفحتك بشارة «تم البيع»')}
      ${opt('private', icon('eyeOff'), 'أنا فقط', 'مخفية عن الزوار، وتبقى عندك')}
      <button class="opt" data-action="archive-del-all"><span class="e">🗑️</span><span><b>حذف نهائي</b><span>تنحذف ${n ? `الـ <span class="num">${n}</span> إعلانات المباعة` : 'الإعلانات المباعة'} مع صورها، وما ترجع</span></span></button>`);
  };
  ACTIONS['archive-set'] = d => { S.settings.archiveVis = d.v === 'private' ? 'private' : 'public'; applyVis(); closeSheet(); renderTab(); haptic?.(8); toast(d.v === 'private' ? 'أرشيفك صار لك أنت بس' : 'أرشيفك ظاهر للعامة'); };
  ACTIONS['archive-del-all'] = () => {
    const ids = S.listings.filter(l => l.mine && l.status === 'sold').map(l => l.id);
    if (!ids.length) { closeSheet(); return toast('ما عندك إعلانات مباعة'); }
    confirmSheet(`تحذف ${ids.length > 1 ? `<span class="num">${ids.length}</span> إعلانات مباعة` : 'الإعلان المباع'} نهائياً؟`, 'تنحذف مع صورها من حسابك ومن السيرفر، وما تقدر ترجعها.', '🗑️ احذف نهائياً', () => {
      S.listings = S.listings.filter(l => !ids.includes(l.id)); save(); renderTab(); toast('حذفنا الأرشيف');
    }, true, ACTIONS['archive-vis']);
  };
}, 0));

/* Batch 1: «عروض قريبة» on the map opened from a listing never lists that same listing,
   and opening a listing that is already open further back returns to it instead of opening it twice */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const M = OVR.map;
  if (M?.update) {
    const _u = M.update;
    M.update = function (o, ...rest) {
      if (o?.data && o.data.focus != null) { o.data.from = o.data.focus; o.data.focus = null; } // the listing we came from is not a «nearby deal»
      const r = _u.call(this, o, ...rest);
      const f = o?.data?.from, car = f != null && $('#mCar', o.el);
      const c = car && $(`.mini[data-id="${f}"]`, car);
      if (c) {
        const wasSel = c.classList.contains('sel'); c.remove();
        const first = $('.mini', car);
        if (wasSel && first && M.select) M.select(o, +first.dataset.id, false);
        if (!first) car.innerHTML = '<div class="empty mc-empty">ما فيه عروض ثانية قريبة — وسّع النطاق</div>';
      }
      return r;
    };
  }
  const _open = ACTIONS.open;
  if (_open) ACTIONS.open = (d, el) => {
    const i = stack.findIndex(o => o.type === 'details' && String(o.data?.id) === String(d.id));
    if (i >= 0 && i < stack.length - 1) { closeSheet(true); let g = 8; while (stack.length - 1 > i && g--) pop(); return; }
    return _open(d, el);
  };
}, 0));

/* Batch 1: accept an offer (no payment until a payment gateway exists).
   One accepted offer per listing at a time; the seller cancels it before accepting another.
   Other buyers can still make offers and see «قيد التفاوض». */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const rePaintChat = () => { const o = curOv('chat'); if (o) OVR.chat.renderMsgs(o, false); };
  Object.assign(ACTIONS, {
    'offer-accept': d => {
      const l = findL(d.id), c = S.convos.find(x => String(x.id) === String(d.c)); if (!l?.mine || !c) return;
      if (l.acceptedOffer && !offerIsMine(l, c)) return toast('عندك سوم مقبول ثاني — ألغه أول');
      const v = +d.v;
      confirmSheet(`تقبل سوم ${esc(c.with)} بـ ${fmt(v)} ريال؟`, 'الإعلان يبقى معروض، والباقين يشوفون إن فيه سوم مقبول (قيد التفاوض) ويقدرون يسومون. تقدر تلغي القبول متى ما تبي.', 'اقبل السوم', () => {
        l.acceptedOffer = { v, by: c.with, peer: c.peer || null, convo: c.id, at: Date.now() };
        save(); haptic(12); rePaintChat(); refreshVisible?.();
        const o = curOv('chat'); if (o && String(o.data.id) === String(c.id)) OVR.chat.send(o, `✅ قبلت سومك بـ ${fmt(v)} ريال — نتفق على المعاينة والتسليم`);
        toast('🤝 قبلت السوم — الإعلان صار «قيد التفاوض»');
      }, false);
    },
    'offer-unaccept': d => {
      const l = findL(d.id); if (!l?.mine || !l.acceptedOffer) return;
      confirmSheet('تلغي قبول السوم؟', 'يرجع الإعلان عادي وتقدر تقبل سوم ثاني.', 'إلغاء القبول', () => {
        delete l.acceptedOffer; save(); haptic(8); rePaintChat(); refreshVisible?.(); toast('ألغيت قبول السوم');
      });
    },
  });
  // others see that an offer is accepted, but can still offer
  const _oos = openOfferSheet;
  openOfferSheet = function (id) {
    const r = _oos.apply(this, arguments);
    const l = findL(id), f = $('#sheet-root form[data-form="offer"]');
    if (l?.acceptedOffer && !l.mine && f && !$('.offer-neg', f.parentElement)) f.insertAdjacentHTML('beforebegin', '<p class="d-note offer-neg">🤝 فيه سوم مقبول حالياً (قيد التفاوض) — تقدر تقدّم سومك، ولو ما تمّت الصفقة يرجع البائع للسومات</p>');
    return r;
  };
}, 0));

/* Batch 2: «تواصل» on the ad page already lists WhatsApp, so the call box opened from it has no second WhatsApp button.
   Where the call box keeps WhatsApp (from a chat), it opens the seller's WhatsApp straight away with a ready message. */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _pick = ACTIONS['contact-pick'];
  ACTIONS['contact-pick'] = d => {
    if (d.k === 'call') ui.callNoWa = !!stack.at(-1)?.el.querySelector('.inner .ct-hidden.wa');
    try { return _pick(d); } finally { setTimeout(() => { ui.callNoWa = false; }, 0); }
  };
  const _ocs = openCallSheet;
  openCallSheet = function (name, l, convoId) {
    const r = _ocs.apply(this, arguments);
    const sh = $('#sheet-root .call-sh'), wa = sh && $('.wa-btn', sh);
    if (wa && ui.callNoWa) wa.remove();
    else if (wa && wa.tagName === 'A') {
      const msg = l ? `السلام عليكم، بخصوص إعلانك في تطبيق سوق: ${l.title} (${fmt(l.price)} ر.س)` : 'السلام عليكم، تواصلت معك من تطبيق سوق';
      wa.href = wa.href.split('?')[0] + '?text=' + encodeURIComponent(msg);
      wa.addEventListener('click', () => setTimeout(() => closeSheet(true), 300));
    }
    return r;
  };
}, 0));

/* Batch 2: a voice comment is not sent when recording stops — a preview bar lets you listen, delete or send it */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  let pAudio = null;
  const stopPlay = f => { if (pAudio) { pAudio.pause(); pAudio = null; } const b = f && $('.rp-play', f); if (b) b.innerHTML = icon('play', 'sm'); };
  const clearPrev = f => { if (!f) return; stopPlay(f); f._voice = null; f.classList.remove('previewing'); };
  const showPrev = (f, url, dur) => {
    if (!f?.isConnected) return;
    if (!$('.rec-prev', f)) f.insertAdjacentHTML('afterbegin', `<div class="rec-prev">
      <button type="button" class="rp-play" data-action="cmt-prev-play" aria-label="استماع">${icon('play', 'sm')}</button>
      <span class="rp-wave">${'<i></i>'.repeat(16)}</span><span class="rp-t num"></span>
      <button type="button" class="rp-del" data-action="cmt-prev-x" aria-label="حذف التسجيل">${icon('trash', 'sm')}<span>حذف</span></button></div>`);
    f._voice = { url, dur }; $('.rp-t', f).textContent = fmtDur(dur);
    f.classList.add('previewing'); haptic(8);
  };
  ACTIONS['cmt-rec'] = (d, el) => { const f = el.closest('form'); if (f?.classList.contains('previewing')) return; startRec(f, (url, dur) => showPrev(f, url, dur)); };
  ACTIONS['cmt-prev-x'] = (d, el) => { clearPrev(el.closest('form')); toast('حذفنا التسجيل'); };
  ACTIONS['cmt-prev-play'] = (d, el) => {
    const f = el.closest('form'), v = f?._voice; if (!v) return;
    if (pAudio) return stopPlay(f);
    pAudio = new Audio(v.url); el.innerHTML = icon('pause', 'sm');
    pAudio.onended = () => stopPlay(f); pAudio.play().catch(() => stopPlay(f));
  };
  const _cf = EXTRA_FORMS.comment;
  EXTRA_FORMS.comment = f => {
    if (f._voice && !rec.mr) { const v = f._voice; clearPrev(f); return addComment(+f.dataset.id, { audio: v.url, dur: v.dur }); }
    return _cf(f);
  };
}, 0));

/* Batch 2: the helper bar on «أضف إعلان» shows a clear send button as soon as you type */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _ra2 = renderAdd;
  renderAdd = function () {
    const r = _ra2.apply(this, arguments);
    const form = $('#screen .quick-in'), qt = form && $('#quickText', form), btn = form && $('.send', form);
    if (!qt || !btn || form._b2) return r;
    form._b2 = true;
    btn.innerHTML = icon('send', 'sm flip'); btn.setAttribute('aria-label', 'إرسال');
    const paint = () => { const on = !!qt.value.trim(); form.classList.toggle('typing', on); btn.classList.toggle('ready', on); };
    qt.addEventListener('input', paint); paint();
    return r;
  };
}, 0));

/* Batch 2: «يوجد مشتري جاهز» only for a real match — same kind of item:
   a service request never matches a listing, the request's section is known (or read from its words),
   and when the request names a brand or model, the listing must have the same one */
{
  const _rm = radarMatch;
  radarMatch = function (r, l) {
    if (!r || !l || r.type === 'service' || r.scat) return false;
    const cat = r.cat || detectCat(r.item || '') || null;
    if (!cat && !r.keywords?.length) return false; // too vague to promise a buyer
    if (cat && cat !== l.cat) return false;
    if (cat && typeof detectTaxo === 'function') {
      const want = detectTaxo(cat, r.item || ''), lt = l.brand ? l : detectTaxo(l.cat, l.title || '');
      if (want.brand && lt.brand && want.brand !== lt.brand) return false;
      if (want.model && lt.model && want.model !== lt.model) return false;
      if (want.model && !lt.model && typeof taxoBrand === 'function') { // listing model unknown: the requested model must be named in it
        const mm = taxoBrand(cat, want.brand)?.models?.find(m => m[0] === want.model), txt = norm((l.title || '') + ' ' + (l.desc || ''));
        if (mm && ![mm[1], mm[2]].some(n => n && txt.includes(norm(n)))) return false;
      }
    }
    return _rm({ ...r, cat: cat || r.cat }, l);
  };
}

/* batch 1 (Safari iOS): a sheet (e.g. «تواصل») closes on its own — never together with the back swipe —
   and nothing is left behind after a close or a back step: no drag offset, no dim, no page shadow at the edge */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const EDGE = 24; // Safari's own back-swipe zone at both screen sides
  // 1) the sheet drag is vertical only: a sideways or edge swipe never moves the sheet, so it can't run with the back swipe
  const _drag = enableSheetDrag;
  enableSheetDrag = function (sheet) {
    const r = _drag.apply(this, arguments);
    let x0 = null, y0 = 0, horiz = false;
    const reset = () => { sheet.classList.remove('dragging'); sheet.style.setProperty('--drag', '0px'); const bd = $('#sheet-root .sheet-bd'); if (bd) bd.style.opacity = ''; };
    const down = (x, y, e) => {
      horiz = false; x0 = x; y0 = y;
      if (x < EDGE || x > innerWidth - EDGE) { horiz = true; e.stopPropagation(); } // an edge touch belongs to the back swipe
    };
    const move = (x, y, e) => {
      if (x0 == null) return;
      if (!horiz && Math.abs(x - x0) > 6 && Math.abs(x - x0) > Math.abs(y - y0)) { horiz = true; reset(); }
      if (horiz) e.stopPropagation();
    };
    const up = () => { if (horiz) reset(); x0 = null; };
    sheet.addEventListener('touchstart', e => down(e.touches[0].clientX, e.touches[0].clientY, e), { capture: true, passive: true });
    sheet.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { capture: true, passive: true });
    sheet.addEventListener('touchend', up, true); sheet.addEventListener('touchcancel', up, true);
    sheet.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') down(e.clientX, e.clientY, e); }, true);
    sheet.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') move(e.clientX, e.clientY, e); }, true);
    return r;
  };
  // 2) closing a sheet clears the drag offset and the backdrop's inline dim at once;
  //    a close that comes from a back step (or while the app is in the background) is instant: Safari already animated
  const _cs = window.closeSheet;
  window.closeSheet = function (immediate) {
    const root = $('#sheet-root'), sh = $('.sheet', root), bd = $('.sheet-bd', root);
    if (sh) { sh.classList.remove('dragging'); sh.style.removeProperty('--drag'); }
    if (bd) bd.style.opacity = '';
    if (immediate !== true && (document.hidden || Date.now() - (window.__popAt || 0) < 80)) immediate = true;
    return _cs.call(this, immediate);
  };
  // 3) after every back step: no page keeps an inline transform/dim, and a closed page is hidden right away
  const settle = () => {
    $$('#stack > .layer').forEach(el => {
      el.classList.remove('dragging'); el.style.transform = ''; el.style.filter = '';
      // only a page that has left the stack (closing) is hidden — a page opened a moment ago has no «in» yet
      if (el.classList.contains('overlay') && !stack.some(s => s.el === el)) el.style.visibility = 'hidden';
    });
    const root = $('#sheet-root');
    // a sheet still showing although it's closed: clear it (a sheet mid close-animation has no «in» and clears itself)
    if (!sheetOn && root.classList.contains('in')) { root.replaceChildren(); root.className = ''; }
    // scrolling and touch come back: no leftover pull-to-refresh spinner or inline scroll lock
    const p = $('#ptr'); if (p) { p.style.transform = ''; p.style.opacity = 0; }
    [baseEl(), ...$$('#stack > .layer')].forEach(el => { if (el.style.overflow) el.style.overflow = ''; if (el.style.touchAction) el.style.touchAction = ''; });
  };
  window.addEventListener('popstate', () => setTimeout(settle, 0), true);
  window.addEventListener('pageshow', e => { if (e.persisted) settle(); }); // back from WhatsApp/phone: Safari's page cache
  document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(); });
  // 4) the assistant screen and the photo viewer take a history step too (see want() in round 32)
  const _st = setTab;
  setTab = function () { const r = _st.apply(this, arguments); navLater(); return r; };
  const _lb = openLightbox;
  openLightbox = function () {
    const r = _lb.apply(this, arguments);
    const lb = $$('#app > .lightbox').at(-1);
    if (lb) { new MutationObserver(navLater).observe(lb, { attributes: true, attributeFilter: ['class'] }); setTimeout(navLater, 60); }
    return r;
  };
}, 0));

/* ── batch 1 (UX): every sheet gets the same ✕ close button (the existing .sh-x) when it has none of its own ── */
window.addEventListener('DOMContentLoaded', () => {
  const root = $('#sheet-root'); if (!root) return;
  const addX = () => {
    const sh = root.querySelector('.sheet'); if (!sh || sh.querySelector('.sh-x')) return;
    sh.insertAdjacentHTML('afterbegin', `<button type="button" class="sh-x sh-x-auto" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button>`);
  };
  new MutationObserver(addX).observe(root, { childList: true, subtree: true });
});

/* ── batch 1: ad photos — a small thumbnail strip under the swipeable photo row, to jump straight to a photo ── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const build = () => $$('.d-ad-main .d-photos').forEach(row => {
    const phs = [...row.querySelectorAll('.d-ph')];
    if (phs.length < 2 || row.nextElementSibling?.classList.contains('d-ph-nav')) return;
    const thumbs = phs.map((p, i) => {
      const src = p.querySelector('img')?.getAttribute('src') || '';
      return `<button type="button" role="tab" class="${i ? '' : 'on'}" data-i="${i}" aria-label="الصورة ${i + 1}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</button>`;
    }).join('');
    row.insertAdjacentHTML('afterend', `<div class="d-ph-nav" role="tablist" aria-label="الصور">${thumbs}</div>`);
    const nav = row.nextElementSibling, btns = [...nav.children];
    const mark = i => btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
    nav.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      const i = +b.dataset.i; phs[i].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); mark(i); // RTL-safe
    });
    let t = 0;
    row.addEventListener('scroll', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const r = row.getBoundingClientRect(), mid = r.left + r.width / 2;
        let best = 0, bd = 1e9;
        phs.forEach((p, k) => { const pr = p.getBoundingClientRect(), d = Math.abs(pr.left + pr.width / 2 - mid); if (d < bd) { bd = d; best = k; } });
        mark(best);
      }, 60);
    }, { passive: true });
  });
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(build, 60); }).observe(document.body, { childList: true, subtree: true });
}, 320));

/* ── batch 1: «إعادة نشر» asks first (a mis-tap no longer puts a sold ad back in search) ── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const _rl = ACTIONS.relist; if (!_rl) return;
  ACTIONS.relist = (d, el) => {
    const l = findL(+d.id); if (!l) return;
    confirmSheet(`تعيد نشر «${esc(l.title.length > 40 ? l.title.slice(0, 40) + '…' : l.title)}»؟`, 'يرجع الإعلان للبحث كأنه جديد، ويشوفه الناس من جديد.', '↺ إيه، أعد النشر', () => _rl(d, el), false);
  };
}, 400));

/* ── batch 1: right after «تم البيع» a short «تراجع» — undoing puts the ad back and closes «لمين بعته» (it never reopens) ── */
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof openRateBuyer !== 'function') return;
  const _orb = openRateBuyer;
  openRateBuyer = function (l) {
    const r = _orb.apply(this, arguments);
    if (!l || l.status !== 'sold') return r;
    const prev = { archive: l.archive, soldTo: l.soldTo };
    undoToast('تم البيع — انتقل للأرشيف', () => {
      if (l.status !== 'sold') return;
      l.status = 'active'; if (prev.archive === undefined) delete l.archive; else l.archive = prev.archive;
      if (prev.soldTo === undefined) delete l.soldTo; else l.soldTo = prev.soldTo;
      save(); haptic(6);
      if ($('#sheet-root .sold-sh')) closeSheet();
      refreshVisible();
      toast('رجّعنا الإعلان — رجع يظهر في البحث');
    }, 5000);
    return r;
  };
}, 400));

/* ── batch 1: the description box grows with the text on every phone (iOS has no CSS field-sizing) ── */
(() => {
  const SEL = 'textarea.input[name="v"][rows="4"], .ov-reqnew textarea.input[name="note"], form[data-form="req-offer"] textarea.input[name="note"]'; // the ad's description, the request's details and the offer note
  const fit = ta => { if (CSS.supports?.('field-sizing', 'content')) return; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, innerHeight * 0.5) + 'px'; };
  document.addEventListener('input', e => { if (e.target.matches?.(SEL)) fit(e.target); });
  document.addEventListener('focusin', e => { if (e.target.matches?.(SEL)) fit(e.target); });
})();

/* =========================================================
   Batch 2 (UX): unfollow asks first, review report looks like the listing report,
   settings without the account duplicate, cancel a support ticket, «واجهتك مشكلة؟» in «حسابي»
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {

  /* 1) unfollow asks first (following stays one tap) */
  const _fol = ACTIONS.follow;
  if (_fol) ACTIONS.follow = (d, el, e) => {
    e?.stopPropagation?.();
    if (!(S.following || []).includes(d.name)) return _fol(d, el, e);
    confirmSheet(`تلغي متابعة ${esc(d.name)}؟`, 'ما بتوصلك إعلاناته الجديدة، وتقدر ترجع تتابعه أي وقت.', 'إلغاء المتابعة', () => _fol(d, el, null), true);
  };

  /* 2) review report: the same cards as the listing report (emoji, title, hint, round dot) */
  const REV_INFO = {
    abuse: ['🤬', 'سب، شتم، أو تهديد'], nodeal: ['🙅', 'ما صار بيننا بيع ولا محادثة'], fake: ['🎭', 'حساب وهمي أو منافس يبي يضرّك'],
    private: ['🪪', 'رقم جوال، عنوان، أو اسم كامل'], wrong: ['✏️', 'السعر أو تفاصيل الصفقة غلط'], other: ['💬', ''],
  };
  const _rvr = ACTIONS['rv-report'];
  if (_rvr && typeof REV_REPORT !== 'undefined') ACTIONS['rv-report'] = (d, el) => {
    _rvr(d, el);
    const f = $('#sheet-root form[data-form="rv-report"]'); if (!f) return;
    f.querySelectorAll('label.opt.radio').forEach(x => x.remove());
    f.insertAdjacentHTML('afterbegin', `<div class="opts">${REV_REPORT.map(([k, t]) => { const [e, s] = REV_INFO[k] || ['💬', '']; return `<label class="opt radio"><input type="radio" name="reason" value="${k}" required><span class="e">${e}</span><span><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span><span class="dot-r"></span></label>`; }).join('')}</div>`);
    const note = f.querySelector('textarea[name=note]');
    if (note) { note.hidden = false; note.rows = 2; note.placeholder = 'تفاصيل إضافية (اختياري)'; note.style.marginTop = '10px'; }
    const go = f.querySelector('button.btn.danger'); if (go && !go.querySelector('svg')) go.insertAdjacentHTML('afterbegin', icon('flag', 'sm') + ' ');
  };
  const _rvf = EXTRA_FORMS['rv-report'];
  if (_rvf) EXTRA_FORMS['rv-report'] = f => {
    if (!f.reason?.value) return toast('اختر سبب البلاغ');
    return _rvf(f);
  };

  /* 3) back to where you were: the photo chosen or removed from «تعديل الملف» returns to it (name/bio kept),
        and unblocking someone keeps «المحظورين» open while others are still there */
  let photoBack = null;
  const _ps = ACTIONS['photo-sheet'];
  if (_ps) ACTIONS['photo-sheet'] = (d, el) => {
    const pf = $('#sheet-root form[data-form="profile"]');
    photoBack = null;
    if (pf) {
      const keep = pfKeep(pf);
      photoBack = () => {
        openProfileSheet();
        setTimeout(keep, 30);
      };
    }
    const r = _ps(d, el), sh = photoBack && $('#sheet-root .sheet'); if (sh) sh._back = () => { const b = photoBack; photoBack = null; b?.(); };
    return r;
  };
  const takeBack = () => { const b = photoBack; photoBack = null; if (b) setTimeout(b, 380); };
  if (typeof setMyPhoto === 'function') {
    const _smp = setMyPhoto;
    setMyPhoto = async function () { const had = S.account.photo; const r = await _smp.apply(this, arguments); if (S.account.photo && S.account.photo !== had) takeBack(); else photoBack = null; return r; };
  }
  const _pdel = ACTIONS['photo-del'];
  if (_pdel) ACTIONS['photo-del'] = (d, el) => { const r = _pdel(d, el); takeBack(); return r; };
  const _unb = ACTIONS.unblock;
  if (_unb) ACTIONS.unblock = (d, el) => {
    const r = _unb(d, el);
    if (S.convos.some(c => c.blocked) && ACTIONS['blocked-list']) setTimeout(() => ACTIONS['blocked-list'](), 380);
    return r;
  };

  /* 4) settings: profile / phone / email already sit at the top of «حسابي» and in «تعديل الملف» — drop the duplicate group */
  if (OVR.settings?.render) {
    const _sr2 = OVR.settings.render;
    OVR.settings.render = function (o) {
      const r = _sr2.apply(this, arguments);
      const root = o?.el || stack.at(-1)?.el || document;
      root.querySelectorAll('.set-group').forEach(g => { if (/الحساب وتسجيل الدخول|Account & login/.test(g.querySelector('h4')?.textContent || '')) g.remove(); });
      return r;
    };
  }
  /* 5) the «الإعدادات» row says what is really inside (appearance lives in «حسابي») */
  const fixSetSub = () => {
    if (ui.tab !== 'profile' || !$('#screen .look-row')) return;
    const s = $('#screen [data-action="go-settings"] .sb > span'); if (!s || !/المظهر|appearance/i.test(s.textContent)) return;
    const blocked = S.convos.filter(c => c.blocked).length;
    s.textContent = T('الإشعارات، الخصوصية، البيانات') + (blocked ? ` · ${blocked} ${T('محظور')}` : '');
  };
  const _rt2 = renderTab;
  renderTab = function () { const r = _rt2.apply(this, arguments); fixSetSub(); return r; };
  fixSetSub();

  /* 6) support chat: an open ticket can be cancelled (asks first) */
  const supConvo = () => S.convos.find(x => x.support);
  const ticketBar = o => {
    const c = S.convos.find(x => x.id === o?.data?.id); if (!c?.support) return;
    $('.sup-tk', o.el)?.remove();
    if (!c.ticket || !['ticket', 'human'].includes(c.flow)) return;
    $('.ohead', o.el)?.insertAdjacentHTML('afterend', `<div class="sup-tk"><span>${icon('chat', 'xs')} تذكرة <b class="num">#${c.ticket}</b> مفتوحة</span><button type="button" class="btn sm" data-action="sup-cancel">إلغاء التذكرة</button></div>`);
  };
  if (OVR.chat?.render) {
    const _cr2 = OVR.chat.render;
    OVR.chat.render = function (o) { const r = _cr2.apply(this, arguments); ticketBar(o); return r; };
    const _rm = OVR.chat.renderMsgs;
    if (_rm) OVR.chat.renderMsgs = function (o) { const r = _rm.apply(this, arguments); ticketBar(o); return r; };
  }
  ACTIONS['sup-cancel'] = () => {
    const c = supConvo(); if (!c?.ticket) return;
    const n = c.ticket;
    confirmSheet(`تلغي التذكرة #${n}؟`, 'نقفل طلبك وما بنكمل عليه. تقدر تفتح طلب جديد أي وقت.', 'إلغاء التذكرة', () => {
      c.messages.push({ id: 'm' + uid(), from: 'them', t: Date.now(), text: `تم إلغاء التذكرة #${n} ✓\nإذا احتجت شي ثاني اختر نوع الطلب.`, chips: SUP_TOPICS.map(x => x[0]) });
      delete c.ticket; c.flow = 'topic'; delete c.topic; save(); haptic?.(8);
      const o = curOv('chat'); if (o) OVR.chat.renderMsgs(o);
      toast('تم إلغاء التذكرة');
    }, true);
  };

  /* 7) «واجهتك مشكلة؟» in «حسابي»: pick a kind or write it, add a photo — it opens a ticket in the support chat */
  if (typeof profileMenuHTML === 'function') {
    const _pm2 = profileMenuHTML;
    profileMenuHTML = function () {
      return _pm2.apply(this, arguments).replace(/(<button class="set-row[^"]*" data-action="support-chat")/, `<button class="set-row" data-action="problem-open"><span class="si g">${icon('wrench', 'sm')}</span><span class="sb"><b>واجهتك مشكلة؟</b><span>اختر نوعها أو اكتبها، وأرفق صورة لو تحب</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>$1`);
    };
  }
  let probImg = null;
  ACTIONS['problem-open'] = () => {
    probImg = null;
    openSheet(`<h3>واجهتك مشكلة؟</h3><p class="sub">قل لنا وش صار، ونفتح لك تذكرة في محادثة الدعم ونرد عليك فيها.</p>
      <form data-form="problem-send">
        <div class="opts">${SUP_TOPICS.map(([t], i) => `<label class="opt radio"><input type="radio" name="k" value="${i}" required><span><b>${esc(t)}</b></span><span class="dot-r"></span></label>`).join('')}</div>
        <textarea class="input" name="t" rows="3" maxlength="1000" placeholder="اكتب وش صار بالتفصيل…" style="margin-top:10px"></textarea>
        <div class="prob-ph"><label class="btn block prob-add">${icon('camera', 'sm')} <span>أرفق صورة (اختياري)</span><input type="file" accept="image/*" hidden></label></div>
        <button class="btn lime block" style="margin-top:12px">إرسال للدعم</button>
      </form>`, {
      onMount: sh => {
        const inp = $('.prob-add input', sh), box = $('.prob-ph', sh);
        inp?.addEventListener('change', async () => {
          const file = inp.files?.[0]; if (!file) return;
          try { probImg = await shrinkImage(file, 1200); } catch { probImg = null; return toast('تعذّر قراءة الصورة'); }
          $('.prob-thumb', box)?.remove();
          box.insertAdjacentHTML('afterbegin', `<div class="prob-thumb"><img alt="" src="${probImg}"><button type="button" class="sh-x" data-action="problem-img-x" aria-label="شيل الصورة">${icon('x', 'sm')}</button></div>`);
          $('.prob-add span', box).textContent = 'غيّر الصورة';
        });
      },
    });
  };
  ACTIONS['problem-img-x'] = () => { probImg = null; $('#sheet-root .prob-thumb')?.remove(); const s = $('#sheet-root .prob-add span'); if (s) s.textContent = 'أرفق صورة (اختياري)'; };
  EXTRA_FORMS['problem-send'] = f => {
    const k = f.k?.value, text = String(f.t.value || '').trim();
    if (k === '' || k == null) return toast('اختر نوع المشكلة');
    if (text.length < 3 && !probImg) { f.t.focus(); return toast('اكتب وش صار، أو أرفق صورة'); }
    const topic = SUP_TOPICS[+k]?.[0] || SUP_TOPICS.at(-1)[0], img = probImg; probImg = null;
    closeSheet(true);
    ACTIONS['support-chat']();
    const c = supConvo(); if (!c) return;
    const now = Date.now(), add = m => c.messages.push({ id: 'm' + uid(), t: now, ...m });
    add({ from: 'me', text: topic });
    if (text) add({ from: 'me', text });
    if (img) add({ from: 'me', img });
    c.flow = 'details'; c.topic = topic;
    add({ from: 'them', ...supportReply(c, { text: text || '📷' }) });
    save(); haptic?.(10);
    const o = curOv('chat'); if (o) OVR.chat.renderMsgs(o);
  };
}, 450));

/* =========================================================
   Batch 3: a small approximate-location map under every ad, and the big map opens on the ad itself
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  // «موقع تقريبي» is the middle of the district the seller named, always; the ad's own point was moved by chance and could fall in the next district.
  // («own» districts were saved from a phone's own place, so they are never shown as they are)
  const adLL = l => { const h = HOODS[l?.hood]; return !l?.exactLoc && hasLL(h) && !h.own ? { lat: +h.lat, lng: +h.lng } : hasLL(l) ? { lat: +l.lat, lng: +l.lng } : null; };
  window.__souqAdSpot = adLL;
  const lime = () => getComputedStyle(document.documentElement).getPropertyValue('--lime').trim() || '#d4f53c';

  /* 1) the mini map: drawn only when it scrolls into view, removed with the page; a circle (never a pin) unless the seller chose «موقعي الفعلي» */
  const dropMini = o => { try { o._dmap?.remove(); } catch { } o._dmap = null; o._dmapIO?.disconnect(); o._dmapIO = null; };
  const drawMini = (o, l, box) => {
    if (!window.L || o._dmap) return;
    const p = adLL(l); if (!p) return;
    try {
      const m = L.map(box, { zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, tap: false })
        .setView([p.lat, p.lng], l.exactLoc ? 15 : 14);
      L.tileLayer(souqTiles().url, { maxZoom: 19, attribution: souqTiles().attr }).addTo(m);
      const c = lime();
      if (l.exactLoc) L.circleMarker([p.lat, p.lng], { radius: 9, color: '#111', weight: 2, fillColor: c, fillOpacity: 1 }).addTo(m);
      else L.circle([p.lat, p.lng], { radius: 700, color: c, weight: 2, fillColor: c, fillOpacity: 0.22 }).addTo(m);
      o._dmap = m;
      setTimeout(() => { try { m.invalidateSize(); } catch { } }, 60);
    } catch { o._dmap = null; }
  };
  const addMini = o => {
    const l = findL(o?.data?.id); if (!l) return;
    dropMini(o);
    const row = $('.specs [data-action="nearby"][data-focus]', o.el); if (!row || $('.d-map', o.el)) return;
    if (!adLL(l)) return;
    row.closest('.specs').insertAdjacentHTML('afterend', `<button type="button" class="d-map" data-action="nearby" data-focus="${l.id}" aria-label="اعرض الموقع على الخريطة">
      <div class="d-map-c" aria-hidden="true"></div>${l.exactLoc ? `<span class="d-map-b exact">${icon('pin', 'xs')} موقع دقيق</span>` : `<span class="d-map-b">${icon('shield', 'xs')} موقع تقريبي</span>`}
      <span class="d-map-n">${icon('pin', 'xs')}<span>${l.exactLoc ? 'موقع البائع كما حدده' : 'الموقع تقريبي لحماية خصوصية البائع'}</span><span>· حي ${esc(window.__souqHoodName?.(l.hood) || l.hood)}</span></span>
    </button>`);
    const box = $('.d-map-c', o.el);
    if (!('IntersectionObserver' in window)) return drawMini(o, l, box);
    o._dmapIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o._dmapIO?.disconnect(); o._dmapIO = null; drawMini(o, l, box); } }, { rootMargin: '200px 0px' });
    o._dmapIO.observe(box);
  };
  if (OVR.details?.render) {
    const _dr3 = OVR.details.render;
    OVR.details.render = function (o) { dropMini(o); const r = _dr3.apply(this, arguments); addMini(o); return r; };
  }
  const _pop3 = window.pop;
  if (typeof _pop3 === 'function') window.pop = pop = function () { const top = stack.at(-1); if (top?.type === 'details') dropMini(top); return _pop3.apply(this, arguments); };

  /* 2) «الموقع» / the mini map opens the big map centred on the ad, with its card showing — even when the ad is far from you */
  const _near = ACTIONS.nearby;
  if (_near) ACTIONS.nearby = (d, el) => {
    if (!d.focus) return _near(d, el);
    const l = findL(+d.focus); if (!l) return _near(d, el);
    const k = dist(l);
    // «adFocus» (not «focus»): the ad itself stays in the cards here, so its card can sit at the bottom
    return push('map', { f: null, adFocus: l.id, radius: Number.isFinite(k) ? ([2, 5, 10, 15].find(x => x >= k) || Math.ceil(k + 1)) : 15 });
  };
  if (OVR.map?.initMap) {
    const _im = OVR.map.initMap;
    OVR.map.initMap = function (o) {
      const r = _im.apply(this, arguments);
      const id = o?.data?.adFocus, l = id && findL(id), p = l && adLL(l);
      if (o.map && p) {
        try { o.map.setView([p.lat, p.lng], 14, { animate: false }); } catch { }
        setTimeout(() => { if (stack.includes(o)) { OVR.map.select(o, id, true); try { o.map.setView([p.lat, p.lng], 14); } catch { } } }, 700);
      }
      return r;
    };
  }
}, 500));

/* =========================================================
   Batch 4a: first launch starts with the language, then the usual intro (its «تخطي» stays).
   Wrapped now (before DOMContentLoaded) so the very first screen is already the language one.
   ========================================================= */
if (typeof obRender === 'function' && typeof ob === 'object') {
  const _obL = obRender;
  obRender = function () {
    if (ob.step === 0 && S.onboarded === false && !S.settings.langPicked) ob.step = -1;
    if (ob.step !== -1) return _obL.apply(this, arguments);
    let el = $('#onboard');
    if (!el) { el = document.createElement('div'); el.id = 'onboard'; $('#app').appendChild(el); }
    const cur = ob.lang || S.settings.lang || 'ar';
    el.innerHTML = `<div class="ob-top"><span class="logo" data-raw>${souqLogo()}</span></div>
      <div class="ob-mid left"><h1 data-raw>اختر لغتك</h1><p data-raw dir="ltr" class="ob-lang-en">Choose your language</p>
        <div class="add-pick ob-langs">${LANGS.filter(x => x[3]).map(([k, name]) => `<button class="opt radio ${cur === k ? 'on' : ''}" data-action="ob-lang-pick" data-v="${k}" aria-pressed="${cur === k}" data-raw><span class="e ob-lang-k">${k === 'ar' ? 'ع' : 'EN'}</span><span><b>${name}</b><span>${k === 'ar' ? 'الواجهة بالعربي' : 'Interface in English'}</span></span><span class="dot-r"></span></button>`).join('')}</div>
      </div>
      <div class="ob-bot"><button class="btn lime block big ob-lang-go" data-action="ob-lang" data-v="${cur}" data-raw>${cur === 'en' ? 'Continue' : 'متابعة'}</button></div>`;
  };
  // a tap only marks the language; the button under it moves on
  EXTRA_ACTIONS['ob-lang-pick'] = d => {
    ob.lang = d.v; haptic(5);
    $$('.ob-langs .opt').forEach(b => { const on = b.dataset.v === d.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const go = $('.ob-lang-go'); if (go) { go.dataset.v = d.v; go.textContent = d.v === 'en' ? 'Continue' : 'متابعة'; }
    const tag = $('.ob-tag'); if (tag) tag.textContent = obTag(d.v);
  };
  EXTRA_ACTIONS['ob-lang'] = d => {
    ob.lang = null; S.settings.langPicked = true;
    if ((d.v || 'ar') === (S.settings.lang || 'ar') && (d.v || 'ar') === LANG) { save(); ob.step = 0; haptic(5); return obRender(); }
    S.settings.lang = d.v; save(); setTimeout(() => location.reload(), 150); // the interface language is read once at start
  };
}

/* =========================================================
   Batch 4b: «مطلوب» lives inside the home (الكل / معروض / مطلوب), and the bottom tab becomes «التنبيهات»
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof renderHomeV2 !== 'function' || typeof w2BodyHTML !== 'function') return;
  if (typeof ACTIONS['ob-lang'] !== 'function') ACTIONS['ob-lang'] = EXTRA_ACTIONS['ob-lang'];
  ACTIONS['ob-lang-pick'] = EXTRA_ACTIONS['ob-lang-pick'];
  // one merged home list; «مطلوب فقط» (in the filter sheet) narrows it to requests
  const hKind = () => (S.settings.homeKind === 'want' || S.settings.homeKind === 'sale' ? S.settings.homeKind : 'all');

  /* requests that pass the home's section + place filters */
  const homeReqs = () => {
    if (ui.brand || hKind() === 'sale') return [];
    const L = h2Loc();
    let list = (S.buyerRadars || []).filter(r => !r.done && (ui.cat === 'all' || reqPass(r, ui.cat)));
    if (L.mode === 'near') list = list.filter(r => reqDist(r) <= NEAR_KM);
    else if (L.city) list = list.filter(r => reqCity(r) === L.city && (!window.__souqHoodOk?.(L) || r.hood === L.hood || r.hoodName === L.hood));
    else if (L.region) list = list.filter(r => regionOfCity(reqCity(r)) === L.region);
    return list;
  };
  // «مطلوب» sits at the start of the title, never on the photo
  const badge = html => html.replace('<h3>', `<h3><span class="kind-b">${icon('wanted', 'xs')}مطلوب</span> `);
  const reqItem = (r, i) => badge(h2View() === 'list' ? w2RowHTML(r, i) : w2CardHTML(r, i));
  const mixHTML = (onlyReq = false) => {
    const ls = onlyReq ? [] : h2List(), rs = homeReqs(), k = h2SortKey(), v = h2View();
    // listings lead; one request after every 4 listings (requests in the same order: nearest or newest), the rest at the end
    const q = rs.slice().sort(k === 'near' ? (a, b) => reqDist(a) - reqDist(b) : (a, b) => reqT(b) - reqT(a)), mix = [];
    ls.forEach((l, i) => { mix.push(l); if (i % 4 === 3 && q.length) mix.push(q.shift()); });
    mix.push(...q);
    if (!mix.length) return onlyReq ? '<div class="empty">ما فيه طلبات هنا حالياً</div>' : '<div class="empty">ما فيه إعلانات أو طلبات هنا حالياً</div>';
    const html = mix.map((x, i) => (isReq(x) ? (onlyReq ? (v === 'list' ? w2RowHTML(x, i) : w2CardHTML(x, i)) : reqItem(x, i)) : v === 'list' ? h2RowHTML(x, i) : h2CardHTML(x, i))).join('');
    return v === 'list' ? `<div class="h2-rows">${html}</div>` : `<div class="h2-grid ${v === 'big' ? 'big' : ''}">${html}</div>`;
  };
  const isReq = x => !!x && (S.buyerRadars || []).includes(x);
  const _rh = renderHome;
  renderHome = function () {
    const r = _rh.apply(this, arguments);
    const grid = $('#homeGrid', baseEl()); if (!grid) return r;
    grid.innerHTML = hKind() === 'want'
      // the «مطلوب» badges are gone in this view: say plainly what's showing, one tap brings the ads back
      ? `<div class="h2-wo"><button type="button" class="h2-pill on" data-action="h2-wantonly" aria-label="إلغاء «مطلوب فقط» وعرض الكل">${icon('wanted', 'xs')} <b>تعرض: مطلوب فقط</b> ${icon('x', 'xs')}</button></div><button class="w2-new h2-primary" data-action="req-new">${icon('plus', 'sm')} <span><b>اطلب شي تبيه</b><small>اكتب وش تدور عليه، والبائعين يجونك بعروضهم</small></span></button>${mixHTML(true)}`
      : hKind() === 'sale'
        ? `<div class="h2-wo"><button type="button" class="h2-pill on" data-action="h2-kind" data-v="all" aria-label="إلغاء «البيع فقط» وعرض الكل">${icon('tag', 'xs')} <b>تعرض: البيع فقط</b> ${icon('x', 'xs')}</button></div>${mixHTML()}`
        : mixHTML();
    return r;
  };
  window.__souqIsReq = isReq;

  /* «مطلوب فقط» in the home's «الترتيب والفلترة» sheet: same switch as «سعر لقطة فقط», applies at once like the sort */
  const _hs = window.homeSortHTML;
  // one question, three answers: everything / for sale only (requests hidden) / requests only
  if (typeof _hs === 'function') window.homeSortHTML = () => _hs() + `<div class="f-grp h2-kinds"><h4>نوع الإعلانات</h4><div class="wrap-opts">${[['all', 'الكل'], ['sale', 'البيع فقط'], ['want', 'مطلوب فقط']].map(([v, t]) => `<button type="button" class="chip sm ${hKind() === v ? 'on' : ''}" data-action="h2-kind" data-v="${v}" aria-pressed="${hKind() === v}">${t}</button>`).join('')}</div></div>`;
  ACTIONS['h2-kind'] = (d, el) => {
    S.settings.homeKind = d.v === 'want' || d.v === 'sale' ? d.v : 'all'; save(); haptic(5);
    $$('#sheet-root .h2-kinds button').forEach(b => { const on = b.dataset.v === hKind(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    refreshHomeList(); window.markFilter?.();
  };
  ACTIONS['h2-wantonly'] = () => ACTIONS['h2-kind']({ v: hKind() === 'want' ? 'all' : 'want' });
  // «مسح الكل» in the sheet also brings the ads back
  document.addEventListener('click', e => { if (e.target.closest('#sheet-root #fForm[data-home] #fReset') && hKind() !== 'all') { S.settings.homeKind = 'all'; save(); } }, true);

  // anything that still opens the old «مطلوب» tab now opens the home with «مطلوب فقط»
  const _st = setTab;
  setTab = function (tab) {
    if (tab === 'wanted') { S.settings.homeKind = 'want'; save(); if (ui.tab === 'home' && !stack.length) { clearStack(); return refreshHomeList(); } tab = 'home'; }
    return _st.call(this, tab);
  };

  /* ── «التنبيهات» tab in place of «مطلوب» ── */
  // signed out, only what this device itself asked for shows: the welcome, search alerts and saved ads' prices. The account's own alerts wait for its owner
  const myNotes = () => (S.notifications || []).filter(n => !isLoggedOut() || n.id === 'n0' || n.alert || n.icon === '🔻');
  const unreadN = () => myNotes().filter(n => !n.read).length;
  const ALERTS = IS_EN ? '<span data-raw>Alerts</span>' : '<span>التنبيهات</span>'; // «Notifications» is wider than its place in the bottom bar
  const tb = $('.tabbar .tab[data-tab="wanted"]') || $('.tabbar .tab[data-tab="assistant"]');
  if (tb) {
    tb.dataset.tab = 'alerts';
    tb.innerHTML = `<span class="ti">${icon('bell')}</span>${ALERTS}<i class="tab-cnt num" hidden></i>`;
    TABS[1] = 'alerts';
  }
  const paintCnt = () => {
    const c = $('.tabbar .tab[data-tab="alerts"] .tab-cnt'); if (!c) return;
    const n = ui.tab === 'alerts' ? 0 : unreadN();
    c.hidden = !n; c.textContent = n > 9 ? '9+' : String(n);
    c.closest('.tab')?.setAttribute('aria-label', IS_EN ? (n ? `Alerts, ${n} new` : 'Alerts') : (n ? `التنبيهات، ${n} جديدة` : 'التنبيهات'));
  };
  const markRead = () => {
    if (!unreadN()) return;
    myNotes().forEach(n => { n.read = true; }); save(true);
    try { if (CLOUD?.user) CLOUD.sb.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).then(() => { }, () => { }); } catch { }
    paintCnt();
  };
  const notifRow = n => `<button class="notif ${n.read ? '' : 'unread'}" data-action="notif" data-id="${n.listingId || ''}"><span class="e">${n.icon || '🔔'}</span><span><p>${esc(n.text)}</p><span>${timeAgo(n.t)}</span></span></button>`;
  function renderAlerts() {
    const all = myNotes().sort((a, b) => (b.t || 0) - (a.t || 0));
    const fresh = all.filter(n => !n.read), old = all.filter(n => n.read), mine = (S.myRadars || []).length;
    baseEl().innerHTML = `
      ${appbarHTML(ALERTS)}
      <div class="big-title"><h1>${ALERTS}</h1><p>الردود والتقييمات وتنبيهات الإعلانات اللي تدوّر عليها</p></div>
      <button class="near al-mine" data-action="al-mine"><span class="near-ico">${icon('target', 'sm')}</span><span><b>تنبيهات البحث</b><span>${mine ? `<span class="num">${mine}</span> تنبيه نشط — نبلغك أول ما ينزل اللي تبيه` : 'سوّ تنبيه ونبلغك أول ما ينزل اللي تدوّر عليه'}</span></span><span class="go">${icon('chevL', 'sm')}</span></button>
      <div class="al-list">
        ${!all.length ? `<div class="empty"><div class="e">🔔</div>ما عندك تنبيهات للحين.<br>بنبلغك هنا بالردود والتقييمات والأسعار.</div>` : ''}
        ${fresh.length ? `<div class="sec"><h2>جديدة <span class="c num">${fresh.length}</span></h2></div>${fresh.map(notifRow).join('')}` : ''}
        ${old.length ? `<div class="sec"><h2>${fresh.length ? 'سابقة' : 'كل التنبيهات'}</h2></div>${old.map(notifRow).join('')}` : ''}
      </div>
      <div style="height:30px"></div>`;
    setTimeout(() => { if (ui.tab === 'alerts') markRead(); }, 600);
  }
  const _rt4 = renderTab;
  renderTab = function (enter = false) {
    if (ui.tab !== 'alerts') { const r = _rt4.apply(this, arguments); tidy(); return r; }
    const scr = baseEl(), top = scr.scrollTop;
    ui.animate = enter; renderAlerts(); tidy();
    scr.classList.remove('v2');
    scr.classList.toggle('screen-enter', enter);
    if (!enter) scr.scrollTop = top;
    const ud = S.convos.reduce((a, c) => a + (c.unread || 0), 0); $('.tab-dot').hidden = !ud;
    ui.animate = false;
  };
  // the bell has its own tab now: no second bell in the top bars
  function tidy() { $$('.appbar [data-action="notifs"]', baseEl()).forEach(b => b.remove()); paintCnt(); }
  ACTIONS.notifs = () => setTab('alerts');
  ACTIONS['al-mine'] = () => { ui.profileTab = 'alerts'; setTab('profile'); };
  const _sv = save;
  save = function () { const r = _sv.apply(this, arguments); paintCnt(); return r; };
  if (ui.tab === 'wanted') { S.settings.homeKind = 'want'; ui.tab = ''; setTab('home'); }
  else if (!stack.length) renderTab();
  inkTo(Math.max(0, TABS.indexOf(ui.tab)), true);
  paintCnt();

  /* ── search results: requests that match the search, under the listings ── */
  // words with no known section («شاشة»، «نقل عفش»): listings named so come alone; a word that only passes by in a
  // description counts when no title has it, and two words must both be there (one of them alone is another item)
  const _af = applyFilters;
  applyFilters = function (f) {
    const res = _af.apply(this, arguments), ks = f?.kws || [];
    if (!ks.length || f.cat) return res;
    const has = (l, body) => { const t = norm(`${l.title} ${body ? l.desc || '' : ''}${IS_EN ? ` ${T(l.title)} ${body ? T(l.desc || '') : ''}` : ''}`); return ks.every(k => t.includes(k)); };
    const named = res.filter(l => has(l)); if (named.length) return named;
    const told = res.filter(l => has(l, true)); return told.length || ks.length < 3 ? told : res;
  };
  // a request answers the same questions a listing does: section, maker, model, year, words and place
  const reqHits = (r, f) => {
    const said = norm(f.q || '').trim(), whole = !f.brand && r.type !== 'service' && said.includes(' ') && norm(r.item).includes(said); // the very phrase, whatever section it was read as
    if (f.cat && !whole && !reqPass(r, f.cat)) return false;
    if (f.brand || f.model || f.yearMin || f.yearMax) {
      const s = r.specs || {}, t = detectTaxo(f.cat, r.item || ''), models = s.models?.length ? s.models : t.model ? [t.model] : [];
      if (f.brand && (s.brand || t.brand) !== f.brand) return false;
      if (f.model && !models.includes(f.model)) return false;
      if (t.year && ((f.yearMin && t.year < f.yearMin) || (f.yearMax && t.year > f.yearMax))) return false;
    }
    const text = norm(`${r.item} ${f.cat ? r.note || '' : ''} ${reqCatName(r)}`), words = f.kws || []; // with no known section the note does not count («الشاشة سليمة» is not a screen)
    // words the search understood as a section or a maker are already checked above; what is left must be in the request
    if (words.length ? !words.every(k => text.includes(norm(String(k)))) : !f.cat && !text.includes(said)) return false;
    if (f.radius) return reqDist(r) <= f.radius;
    if (f.hood) return r.hoodName === f.hood;
    if (f.city) return reqCity(r) === f.city;
    return !f.region || regionOfCity(reqCity(r)) === f.region;
  };
  const rr4 = OVR.results.refresh;
  OVR.results.refresh = function (o) {
    const x = rr4.apply(this, arguments);
    o.el.querySelector('.r-want')?.remove();
    const f = o.data.f || {};
    if (!f.q && !f.cat && !(f.kws || []).length) return x;
    const reqs = (S.buyerRadars || []).filter(r => !r.done && reqHits(r, f))
      .sort((a, b) => reqT(b) - reqT(a));
    if (!reqs.length) return x;
    o.el.querySelector('#rList')?.insertAdjacentHTML('afterend', `<div class="r-want ${calmOn() ? 'c-home' : ''}"><div class="sec"><h2>مطلوب يطابق بحثك <span class="c num">${reqs.length}</span></h2></div>
      <p class="r-want-sub">ناس يدوّرون على نفس الشي — إذا عندك، رد عليهم.</p>
      <div class="h2-rows">${reqs.slice(0, 4).map((r, i) => badge(w2RowHTML(r, i))).join('')}</div>
      ${reqs.length > 4 ? `<button class="btn block outline" data-action="r-want-all">اعرض كل الطلبات <span class="num">(${reqs.length})</span></button>` : ''}</div>`);
    return x;
  };

  /* ── a mistyped word («كمري»): when nothing at all matches, the nearest word Souq knows is searched instead,
        the page says so, and one tap searches the word exactly as it was typed ── */
  const anyHit = f => applyFilters(f).length > 0 || (S.buyerRadars || []).some(r => !r.done && reqHits(r, f));
  const knownWords = () => {
    const m = new Map(), add = (s, n) => norm(s).split(/[^\p{L}\p{N}]+/u).forEach(w => { if (w.length > 2 && !/\d/.test(w)) m.set(w, (m.get(w) || 0) + n); });
    active().forEach(l => add(l.title, 1)); (S.buyerRadars || []).forEach(r => add(r.item, 1));
    CATS.forEach(c => { add(c.name, 0); (taxoOf(c.id)?.brands || []).forEach(b => { [...b.n, ...(b.alias || [])].forEach(x => add(x, 0)); b.models.forEach(x => x.slice(1).forEach(y => add(y, 0))); }); });
    [...Object.values(CAT_KEYWORDS), ...Object.values(CAT_WORDS)].flat().forEach(w => add(w, 0));
    [...Object.keys(HOODS), ...CITIES.map(c => c.id)].forEach(w => add(w, 0));
    return m;
  };
  // letters to change, add, drop or swap to get from one word to the other
  const farBy = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let k = 1; k <= b.length; k++) d[0][k] = k;
    for (let i = 1; i <= a.length; i++) for (let k = 1; k <= b.length; k++) {
      d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) d[i][k] = Math.min(d[i][k], d[i - 2][k - 2] + 1);
    }
    return d[a.length][b.length];
  };
  const nearWord = (w, known) => {
    const all = [...known.keys()], bare = w.replace(/^ال/, '');
    if (w.length < 3 || /\d/.test(w) || STOPWORDS.has(w) || known.has(w) || known.has(bare)) return w;
    const last = all.find(k => k.length === w.length + 1 && k.startsWith(w) && !k.endsWith('ه')); if (last && w.length > 3) return last; // «iphon»
    if (all.some(k => k.startsWith(w) || k.startsWith(bare))) return w; // the start of a real word
    if (w.length === 3) return all.find(k => k.length === 4 && known.get(k) && farBy(w, k) === 1) || w; // «برو مكس»: one letter was skipped
    const one = w.replace(/(.)\1+/g, '$1'); if (known.has(one)) return one; // «كاااامري»
    const max = w.length > 6 ? 2 : 1; let best = null;
    for (const k of all) {
      if (k.length < 4 || Math.abs(k.length - one.length) > max || (k[0] !== one[0] && one.length < 5)) continue;
      const far = farBy(one, k); if (far > max) continue;
      const rank = far * 1000 + (k[0] === one[0] ? 0 : 500) - Math.min(known.get(k), 400);
      if (!best || rank < best.rank) best = { k, rank };
    }
    return best ? best.k : w;
  };
  // the corrected words, or null when the search already finds something, or no better words do
  const typoFix = q => {
    const raw = String(q || '').trim(); if (!raw || raw.length > 60 || anyHit(filtersFromQuery(raw))) return null;
    const known = knownWords(), out = norm(raw).split(' ').map(w => nearWord(w, known)).join(' ');
    return out !== norm(raw) && anyHit(filtersFromQuery(out)) ? kwLabel(out) : null;
  };
  const _pushT = push;
  push = function (type, data = {}) {
    if (type === 'results' && data?.f?.q && !data.saved && !data.typed && smartIntent(data.f.q) === 'search') {
      const fix = typoFix(data.f.q);
      if (fix) data = { ...data, typed: data.f.q, fixed: fix, f: homeArea(filtersFromQuery(fix)) };
    }
    return _pushT.call(this, type, data);
  };
  const rrT = OVR.results.refresh;
  OVR.results.refresh = function (o) {
    const x = rrT.apply(this, arguments), d = o.data;
    o.el.querySelector('.r-typo')?.remove();
    if (d.typed && d.f.q === filtersFromQuery(d.fixed).q) o.el.querySelector('#rList')?.insertAdjacentHTML('beforebegin', `<div class="r-typo" data-raw><span>${calmT('هذي نتايج', 'Showing results for')} <b>«${esc(d.fixed)}»</b></span>
      <button class="btn sm outline" data-action="r-typed">${calmT('ابحث عن', 'Search')} «${esc(d.typed)}»</button></div>`);
    return x;
  };
  ACTIONS['r-typed'] = () => { const o = curOv('results'); if (!o?.data.typed) return; o.data.f = homeArea(filtersFromQuery(o.data.typed)); o.data.typed = null; o.data.saved = false; haptic(5); OVR.results.refresh(o, true); };
  // the suggestions under the search box follow the corrected word too
  if (OVR.search?.body) {
    const _sb = OVR.search.body;
    OVR.search.body = function (o, q) {
      const fix = q.trim() ? typoFix(q) : null, x = _sb.call(this, o, fix || q);
      const h = fix && $('#sBody .sec h2', o.el); if (h) h.textContent = calmT(`تقصد «${fix}»؟`, `Did you mean “${fix}”?`);
      return x;
    };
  }
  ACTIONS['r-want-all'] = () => { const f = curOv('results')?.data.f || {}; if (f.cat && CATS.some(c => c.id === f.cat)) { ui.cat = f.cat; ui.brand = ui.model = ui.year = null; } setTab('wanted'); };
}, 520));

/* =========================================================
   Home only: request cards use the listing card's own template («الكل» and «مطلوب»).
   Same photo box, price slot, tag pill and bottom line as a listing; what differs is the data:
   «حتى X ﷼» / «حسب العرض», «⚡ يبيه اليوم», «طلبك · N عروض», km in «القريب». Search results keep their cards.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof w2RowHTML !== 'function' || typeof h2OneLine !== 'function') return;
  const emoOf = r => (r.type === 'service' ? svcCat(r.scat)[2] : (r.cat && catById(r.cat)?.emoji) || '🛍️');
  const media = r => {
    const e = emoOf(r);
    return `<div class="media loaded" data-emo="${e}">${r.photo ? `<img src="${esc(r.photo)}" class="ok" alt="" loading="lazy" decoding="async" onerror="imgFail(this)">` : `<span class="emo">${e}</span>`}</div>`;
  };
  const price = r => (r.maxPrice ? `<div class="h2-price num"><small class="rq-upto">حتى</small> ${fmt(r.maxPrice)} ${SAR}</div>` : '<div class="h2-price rq-open">حسب العرض</div>');
  const tag = r => (reqToday(r) ? '<span class="h2-hot h2-inl">⚡ يبيه اليوم</span>' : '');
  const offersTxt = n => (!n ? 'طلبك' : `طلبك · ${n === 1 ? 'عرض واحد' : n === 2 ? 'عرضين' : `${n} عروض`}`);
  const who = r => (reqMine(r) ? `<span class="w2-mine">${offersTxt((r.responses || []).length)}</span>`
    : r.name ? `<div class="h2-seller"><span class="h2-ava">${esc(String(r.name).trim().charAt(0))}</span><span>${esc(r.name)}</span></div>` : '');
  const where = r => { if (h2Loc().mode !== 'near') return esc(reqCity(r)); const d = reqDist(r); return `<span class="num">${Number.isFinite(d) ? (d < 10 ? d.toFixed(1) : Math.round(d)) : '—'} كم</span>`; };
  const uRow = (r, i = 0) => `<article class="h2-row rq-u" data-action="req-open" data-id="${r.id}" style="--i:${+i || 0}">
    <div class="h2-ph">${media(r)}</div>
    <div class="h2-b">
      <h3>${esc(r.item)}</h3>
      <div class="h2-pr h2-pr2">${price(r)}${tag(r)}</div>
      ${h2OneLine(where(r), reqT(r), who(r))}
    </div>
  </article>`;
  const uCard = (r, i = 0) => `<article class="h2-card rq-u" data-action="req-open" data-id="${r.id}" style="--i:${+i || 0}">
    ${media(r)}
    <div class="h2-b">
      <h3>${esc(r.item)}</h3>
      <div class="h2-pr">${price(r)}${tag(r)}</div>
      <div class="h2-meta h2-gt"><span class="h2-when">${icon('clock', 'xs')} ${timeAgo(reqT(r))}</span><span class="h2-where">${icon('pin', 'xs')} ${where(r)}</span></div>
      <div class="h2-meta">${who(r)}</div>
    </div>
  </article>`;
  window.__reqCard = (r, i) => uCard(r, i).replace('<h3>', `<h3><span class="kind-b">${icon('wanted', 'xs')}مطلوب</span> `); // the same card on the advertiser's profile
  // the home's own render borrows these two for its request cards; everywhere else keeps the old ones
  const _rhU = renderHome;
  renderHome = function () {
    const a = w2RowHTML, b = w2CardHTML;
    w2RowHTML = uRow; w2CardHTML = uCard;
    try { return _rhU.apply(this, arguments); }
    finally {
      w2RowHTML = a; w2CardHTML = b;
      $$('#homeGrid .h2-grid.w2-grid', baseEl()).forEach(g => g.classList.toggle('w2-grid', false)); // same grid spacing as listings
    }
  };
  if (ui.tab === 'home' && !stack.length) refreshHomeList();
}, 540));

/* =========================================================
   The home's map button opens the map on the home's own choices:
   section (+ brand / model / year), «الموثّق فقط», and the place —
   «القريب» = around you; a picked city or region = that area's ads, wherever you are.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const M = OVR.map;
  if (!M?.base || typeof ACTIONS.nearby !== 'function' || typeof h2Loc !== 'function') return;
  const areaOn = o => !!(o?.data?.area && !o.data.center); // «ابحث في هالمنطقة» (center) takes over from the area
  const inArea = (o, l) => { const a = o.data.area; return a.hood ? l.hood === a.hood : a.city ? lCity(l) === a.city : regionOfCity(lCity(l)) === a.region; };

  const _near = ACTIONS.nearby;
  ACTIONS.nearby = (d, el) => {
    if (d?.focus || d?.q || ui.tab !== 'home' || stack.length) return _near(d, el);
    const f = { ...emptyFilters(), kws: [] };
    if (ui.cat !== 'all') Object.assign(f, { cat: ui.cat, brand: ui.brand || null, model: ui.model || null, yearMin: ui.year || null, yearMax: ui.year || null });
    if (S.settings.homeConfirmed) f.confirmed = true;
    const kind = ['want', 'sale'].includes(S.settings.homeKind) ? S.settings.homeKind : 'all'; // the same ads as the home, requests too
    const L = h2Loc();
    const hood = window.__souqHoodOk?.(L) ? L.hood : null; // a picked district: the map shows that district's ads
    if (L.mode === 'region' && (L.city || L.region)) return push('map', { f, kind, area: { city: L.city || null, hood, region: L.city ? null : L.region, label: hood ? `حي ${window.__souqHoodName ? __souqHoodName(hood) : hood}` : L.city || L.region }, radius: RMAX });
    return push('map', { f, kind, radius: L.mode === 'near' ? Math.min(NEAR_KM, RMAX) : 10 });
  };

  const _base = M.base;
  M.base = function (o) {
    if (!areaOn(o)) return _base.call(this, o);
    return applyFilters({ ...o.data.f, radius: 0, cat: null }).filter(l => inArea(o, l));
  };
  const _fit = M.fit;
  M.fit = function (o, anim = true) {
    if (!areaOn(o) || !o.map) return _fit.call(this, o, anim);
    const pts = this.filtered(o).filter(l => Number.isFinite(l.lat) && Number.isFinite(l.lng)).map(l => [l.lat, l.lng]);
    if (!pts.length) { // nothing here yet: still fly to the picked place, not to you
      const a = o.data.area, p = a.hood && hasLL(HOODS[a.hood]) ? HOODS[a.hood] : a.city ? cityCenter(a.city) : null;
      if (p) try { o.map.flyTo([p.lat, p.lng], a.hood ? 14 : 11, { duration: anim ? 0.6 : 0.01 }); } catch { }
      return;
    }
    try { o.map.flyToBounds(L.latLngBounds(pts), { paddingTopLeft: [30, 230], paddingBottomRight: [30, 240], maxZoom: 14, duration: anim ? 0.6 : 0.01 }); } catch { }
  };
  const _upd = M.update;
  M.update = function (o, refit) {
    const r = _upd.call(this, o, refit);
    // an area has no «distance from you»: the sheet names the area and the circle around you goes
    if (areaOn(o)) {
      const h = $('#mSheet .sec h2', o.el); if (h) h.textContent = `عروض في ${o.data.area.label}`;
      const car = $('#mCar', o.el); if (car && !$('.mini', car)) car.innerHTML = `<div class="empty" style="padding:10px 18px;width:100%">ما فيه إعلانات في ${esc(o.data.area.label)} بهالفلتر</div>`;
      o.circle?.setStyle?.({ opacity: 0, fillOpacity: 0 });
      if (refit) this.fit(o, false);
    } else {
      o.circle?.setStyle?.({ opacity: 1, fillOpacity: 0.1 });
      const h = $('#mSheet .sec h2', o.el); if (h && o.data.area) h.textContent = 'عروض قريبة';
    }
    return r;
  };
  // «عرض الكل» from an area: the list keeps the area, not a distance from you
  const _all = ACTIONS['map-all'];
  ACTIONS['map-all'] = (d, el) => {
    const o = curOv('map');
    if (!areaOn(o)) return _all(d, el);
    const f = { ...o.data.f, radius: 0, sort: 'near' };
    if (o.data.cat !== undefined && o.data.cat !== (f.cat || null)) { f.cat = o.data.cat; f.brand = f.model = f.yearMin = f.yearMax = null; }
    if (o.data.area.city) f.city = o.data.area.city;
    if (o.data.area.hood) f.hood = o.data.area.hood;
    if (o.data.area.region && !f.city) f.region = o.data.area.region;
    push('results', { f, view: 'list' });
  };
}, 560));

/* =========================================================
   Request page + ad page, review round:
   1) the request's mini map is one tap that opens the requests map on it (like the ad's mini map)
   3) the request's bottom bar follows the ad's: the main action on top, then «تواصل» (chat / call / WhatsApp sheet) + share
   4) the ad's «الموقع» row is plain text (city · district): the mini map right under it already opens the map
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const W = OVR.wanted;
  if (W?.render) {
    const _wr = W.render;
    W.render = function (o) {
      const x = _wr.apply(this, arguments);
      const r = reqById(o.data.id); if (!r) return x;
      const m = $(`#rqMap-${r.id}`, o.el), sec = m?.closest('.d-sec');
      if (m && sec && !m.closest('.d-map')) {
        m.insertAdjacentHTML('beforebegin', `<button type="button" class="d-map rq-dmap" data-action="wmap" data-focus="${r.id}" aria-label="اعرض الطلب على الخريطة"></button>`);
        const b = m.previousElementSibling;
        b.appendChild(m);
        b.insertAdjacentHTML('beforeend', `<span class="d-map-b">${icon('shield', 'xs')} موقع تقريبي</span><span class="d-map-n">${icon('pin', 'xs')}<span>الموقع تقريبي لحماية خصوصية صاحب الطلب</span>${r.hoodName ? `<span>· حي ${esc(r.hoodName)}</span>` : ''}</span>`);
        $$('.btn[data-action="wmap"], .f-note', sec).forEach(e => e.remove());
      }
      const bar = $('.rq-bar', o.el), offer = bar && $('[data-action="req-offer"]', bar);
      if (offer && !reqMine(r)) {
        // signed out, call / WhatsApp are «سجّل دخولك» buttons in the same places
        const chat = $('[data-action="req-chat"]', bar), tel = $('a[href^="tel:"], .ibtn.big:not(.wa)[data-action="contact-login"]', bar), wa = $('a.wa, .wa[data-action="contact-login"]', bar), sh = $('.ohead [data-action="req-share"]', o.el);
        bar.classList.add('rq-bar2');
        bar.insertAdjacentHTML('beforeend', '<div class="inner"></div>');
        const inner = bar.lastElementChild;
        chat?.classList.add('ct-hidden', 'ct-chat'); tel?.classList.add('ct-hidden', 'ct-call'); wa?.classList.add('ct-hidden');
        [chat, tel, wa].forEach(e => e && inner.appendChild(e)); // kept (hidden) so the sheet uses the real chat / call / WhatsApp
        inner.insertAdjacentHTML('beforeend', `<button type="button" class="btn dark grow" data-action="contact-menu">${icon('chat', 'sm')} تواصل</button>`
          + `<button type="button" class="ibtn bar-ic fav ${(S.favReqs || []).includes(r.id) ? 'on' : ''}" data-action="req-fav" data-id="${r.id}" aria-label="المفضلة">${icon('heart')}</button>`);
        if (sh) { sh.classList.add('bar-ic'); inner.appendChild(sh); }
      }
      // «الموقع» in the request's info, as text (the mini map below opens the map) — same as the ad page
      const info = [...$$('.d-sec h3', o.el)].find(h => h.textContent.trim() === 'معلومات الطلب')?.closest('.d-sec')?.querySelector('.specs');
      if (info && !info.querySelector('.rq-loc')) {
        const place = [reqCity(r), r.hoodName ? `حي ${r.hoodName}` : ''].filter(Boolean).join(' · ');
        if (place) info.insertAdjacentHTML('beforeend', `<div class="spec rq-loc"><span>الموقع</span><b>${esc(place)}</b></div>`);
      }
      return x;
    };
  }
  const D = OVR.details;
  if (D?.render) {
    const _dr = D.render;
    D.render = function (o) {
      const x = _dr.apply(this, arguments);
      const l = findL(o.data.id), row = $('.specs .spec[data-action="nearby"][data-focus]', o.el);
      if (l && row) row.outerHTML = `<div class="spec"><span>الموقع</span><b>${esc([lCity(l), l.hood ? `حي ${window.__souqHoodName?.(l.hood) || l.hood}` : ''].filter(Boolean).join(' · '))}</b></div>`;
      return x;
    };
  }
}, 580));

/* =========================================================
   One share sheet for the ad, the request and «شارك التطبيق»:
   WhatsApp, Snapchat, Telegram, X, SMS, email, the phone's own share menu (every other app), copy link.
   Requests get their own link (#r/ID) that opens the request.
   Saved requests: ♡ on the request page, «طلبات محفوظة» under «المفضلة» (kept on this phone).
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  let SH = null; // what the open sheet shares: { title, text, url }
  const reqUrl = r => `${location.origin}${location.pathname}#r/${r.id}`;
  const reqEmo = r => (r.type === 'service' ? svcCat(r.scat)[2] : (r.cat && catById(r.cat)?.emoji) || '🛍️');
  window.souqShareSheet = (...a) => shareSheet(...a); // Batch 11: the order page shares each step with the same sheet
  function shareSheet({ head, prev = '', title, text, url, label = 'الرابط' }) {
    SH = { title, text, url };
    const u = encodeURIComponent(url), m = encodeURIComponent(text), mu = encodeURIComponent(`${text}\n${url}`);
    const apps = [
      ['واتساب', '#25d366', icon('wa'), `https://wa.me/?text=${mu}`],
      ['سناب شات', '#fffc00;color:#111', '<b style="font-size:24px">👻</b>', `https://www.snapchat.com/scan?attachmentUrl=${u}`],
      ['تيليجرام', '#2aabee', icon('send', 'flip'), `https://t.me/share/url?url=${u}&text=${m}`],
      ['X', '#111;border:1px solid #3a3a3c', '<b style="font-family:Inter;font-size:22px">𝕏</b>', `https://twitter.com/intent/tweet?text=${m}&url=${u}`],
      ['رسالة', '#34c759', icon('chat'), `sms:?&body=${mu}`],
      ['البريد', '#0a84ff', icon('mail'), `mailto:?subject=${encodeURIComponent(title)}&body=${mu}`],
    ];
    // phone: the apps' own logos on their plain official colours
    if (calmOn()) {
      const logo = (d, vb = '0 0 24 24', x = '') => `<svg class="br" viewBox="${vb}" aria-hidden="true"><path fill="currentColor" d="${d}" ${x}/></svg>`;
      const LOGO = [
        ['#25d366', logo('M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z')],
        ['#fffc00', logo('M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z', '-1 -1 26 26', 'stroke="#1b1b1b" stroke-width="1.3" stroke-linejoin="round" paint-order="stroke"')],
        ['#26a5e4', logo('M5.5 11.74l11.57-4.46c.53-.2 1 .13.83.94l-1.97 9.28c-.15.66-.54.82-1.09.51l-3-2.21-1.44 1.39c-.16.16-.3.3-.61.3l.21-3.05 5.56-5.02c.25-.22-.05-.34-.37-.13L8.32 13.6l-2.96-.92c-.64-.2-.66-.64.14-.95z', '3.4 4.8 16.6 15')],
        ['#000', logo('M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z', '-2 -2 28 28')],
        ['#34c759', logo('M12 3.2c-5.4 0-9.8 3.6-9.8 8 0 2.7 1.6 5 4.1 6.5-.1 1-.6 2.1-1.5 3 1.800-.2 3.400-1 4.600-2 .8.2 1.700.3 2.600.3 5.400 0 9.800-3.500 9.800-7.900s-4.400-7.900-9.800-7.900z')],
        ['#0a84ff', '<svg class="br" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.800" y="4.500" width="20.400" height="15" rx="3.200" fill="currentColor"/><path d="M3.400 6.800l7.300 6a2 2 0 0 0 2.600 0l7.300-6" fill="none" stroke="#2a93fb" stroke-width="1.600" stroke-linecap="round"/></svg>'],
      ];
      apps.forEach((a, i) => { a[1] = `${LOGO[i][0]};color:#fff`; a[2] = LOGO[i][1]; });
      // the link's own row below already copies it: its place here goes to one more app
      apps.push([calmT('فيسبوك', 'Facebook'), '#0866ff;color:#fff', logo('M13.7 23.6V14h3.3l.7-4h-4V8.400c0-1.200.6-2 2.200-2h1.900V2.800c-.5-.1-1.700-.2-2.900-.2-3 0-5 1.800-5 5.100V10H6.500v4h3.400v9.600z', '1 1 22 22'), `https://www.facebook.com/sharer/sharer.php?u=${u}`]);
    }
    openSheet(`<div class="sh-head"><h3>${head}</h3><button type="button" class="sh-x" data-action="close-sheet" aria-label="إغلاق">${icon('x', 'sm')}</button></div>
      ${prev}
      <div class="share-grid">
        ${apps.map(([n, bg, ic, href]) => `<a href="${href}" target="_blank" rel="noopener"><span class="si" style="background:${bg}">${ic}</span>${n}</a>`).join('')}
        ${navigator.share ? `<button type="button" data-action="shr-native"><span class="si" style="background:var(--card2);color:var(--text)">${icon('share')}</span>المزيد</button>` : ''}
        ${calmOn() ? '' : `<button type="button" data-action="shr-copy"><span class="si" style="background:var(--lime);color:var(--lime-ink)">${icon('link')}</span>نسخ الرابط</button>`}
      </div>
      <div class="copy-row"><input value="${esc(url)}" readonly aria-label="${label}"><button type="button" class="btn sm lime" data-action="shr-copy">نسخ</button></div>`);
  }
  Object.assign(ACTIONS, {
    'shr-copy': () => { if (!SH) return; navigator.clipboard?.writeText(SH.url).then(() => { closeSheet(); toast('تم نسخ الرابط ✓'); }, () => toast('تعذّر النسخ')); },
    'shr-native': async () => { if (!SH) return; try { await navigator.share({ title: SH.title, text: SH.text, url: SH.url }); closeSheet(); } catch { } },
  });
  // the ad
  openShareSheet = id => {
    const l = findL(id); if (!l) return;
    shareSheet({ head: 'مشاركة الإعلان', label: 'رابط الإعلان', title: l.title, text: `${l.title} — ${fmt(l.price)} ر.س على تطبيق سوق`, url: listingUrl(l),
      prev: `<div class="share-prev">${mediaHTML(l)}<div><b>${esc(l.title)}</b><span class="num">${fmt(l.price)} ر.س</span></div></div>` });
  };
  ACTIONS.share = d => openShareSheet(+d.id);
  // the request
  ACTIONS['req-share'] = d => {
    const r = reqById(d.id); if (!r) return;
    const e = reqEmo(r), media = `<div class="media loaded" data-emo="${e}">${r.photo ? `<img src="${esc(r.photo)}" class="ok" alt="" onerror="imgFail(this)">` : `<span class="emo">${e}</span>`}</div>`;
    shareSheet({ head: 'مشاركة الطلب', label: 'رابط الطلب', title: `مطلوب: ${r.item}`, text: `${r.type === 'service' ? 'مطلوب خدمة' : 'مطلوب'}: ${r.item} — ${reqBudget(r)} على تطبيق سوق`, url: reqUrl(r),
      prev: `<div class="share-prev">${media}<div><b>مطلوب: ${esc(r.item)}</b><span class="num">${esc(reqBudget(r))}</span></div></div>` });
  };
  // «شارك التطبيق»
  if (typeof openInviteSheet === 'function') openInviteSheet = () => shareSheet({ head: 'شارك التطبيق', title: 'Souq', text: T('جرّب تطبيق سوق — بيع واشترِ بالصوت قريب منك'), url: location.origin + '/',
    prev: '<p class="sub" style="margin:-4px 0 14px">ادعُ أصحابك يبيعون ويشترون معك</p>' });

  // a shared request link opens the request (once the requests are loaded; gone → say so)
  const openReqHash = () => {
    const m = location.hash.match(/^#r\/([\w-]+)$/); if (!m) return;
    const id = m[1], clear = () => history.replaceState(history.state, '', location.pathname + location.search);
    let n = 0;
    const tryOpen = () => {
      const r = reqById(id) || reqById(+id);
      if (r && !r.done) { clear(); if (curOv('wanted')?.data.id !== r.id) ACTIONS['req-open']({ id: r.id }); return; }
      if (++n < 16) return setTimeout(tryOpen, 500);
      clear(); toast('الطلب انتهى أو انحذف');
    };
    tryOpen();
  };
  window.addEventListener('hashchange', openReqHash);
  openReqHash();

  // ♡ on a request
  ACTIONS['req-fav'] = (d, el) => {
    const id = reqById(d.id)?.id ?? d.id;
    S.favReqs = S.favReqs || [];
    const i = S.favReqs.indexOf(id), on = i < 0;
    if (on) S.favReqs.push(id); else S.favReqs.splice(i, 1);
    save(); haptic(on ? 10 : 5);
    el?.classList.toggle('on', on);
    toast(on ? 'انحفظ الطلب في المفضلة ❤️' : 'انشال الطلب من المفضلة');
  };
  // «طلبات محفوظة» under the saved ads (the profile tab and the «المفضلة» page)
  const favReqs = () => (S.favReqs || []).map(reqById).filter(r => r && !r.done);
  const addFavReqs = box => {
    if (!box || box.querySelector('.fav-reqs')) return;
    const rs = favReqs(); if (!rs.length) return;
    box.querySelector(':scope > .empty')?.remove(); // saved requests but no saved ads: no «ما عندك مفضلة»
    box.insertAdjacentHTML('beforeend', `<div class="fav-reqs"><h3 class="fav-h">طلبات محفوظة <span class="num">${rs.length}</span></h3><div class="h2-rows">${rs.map((r, i) => w2RowHTML(r, i)).join('')}</div></div>`);
  };
  const _rp = renderProfile;
  renderProfile = function () { const x = _rp.apply(this, arguments); if (ui.profileTab === 'favs') addFavReqs($('#pBody', baseEl())); return x; };
  if (OVR.favs?.render) { const _fr = OVR.favs.render; OVR.favs.render = function (o) { const x = _fr.apply(this, arguments); addFavReqs(o.el); return x; }; }
}, 600));

/* =========================================================
   Batch 5a: start screens (back / language), a first-time tour of the home icons,
   «واجهتك مشكلة؟» with several photos + video, support replies as chat buttons, the ad number on top
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) start screens: a clear back button on every intro page, and the language on the first one */
  if (typeof obRender === 'function' && typeof ob === 'object') {
    const _obB = obRender;
    obRender = function () {
      const x = _obB.apply(this, arguments);
      const top = $('#onboard .ob-top');
      if (top && ob.step >= 0 && ob.step <= 3 && !$('.ob-back', top)) {
        const logo = $('.logo', top);
        const btn = ob.step === 0
          ? (calmOn() ? `<button class="ibtn ob-back" data-action="ob-lang-back" aria-label="رجوع">${icon('back', 'sm')}</button>` : `<button class="ob-back ob-langbtn" data-action="ob-lang-back" data-raw>${icon('globe', 'sm')}<span>${LANG === 'en' ? 'English' : 'العربية'}</span></button>`)
          : `<button class="ibtn ob-back" data-action="ob-go" data-s="${ob.step - 1}" aria-label="رجوع">${icon('back', 'sm')}</button>`;
        if (logo) logo.outerHTML = btn; else top.insertAdjacentHTML('afterbegin', btn);
      }
      if (calmOn()) obNum(); // again here: the sign-in page is drawn anew by its own file
      return x;
    };
    ACTIONS['ob-lang-back'] = () => { ob.step = -1; S.settings.langPicked = false; haptic?.(5); obRender(); };
  }

  /* 2) a first-time tour: each home icon lit up in turn, with an arrow, a short line and «3 / 12» */
  const TOUR = [
    // 5 steps only: the essentials, in step with what's new
    ['.h2-search .search', 'دوّر بطريقتك', 'اكتب اللي تدوره، أو صوّره بالكاميرا، أو اسأل المساعد الذكي.'],
    ['.h2-filter', 'الفلترة والمنطقة', 'رتّب، واختر «مطلوب» أو «للبيع»، وحدّد المدينة والحي.'],
    ['.h2-locrow .h2-views', 'طريقة العرض', 'قائمة، أو صور كبيرة، أو على الخريطة.'],
    ['.tabbar .tab[data-tab="add"]', 'أضف إعلان أو طلب', 'انشر اللي تبيعه أو اللي تدوره، بالكتابة أو بصوتك.'],
    ['.tabbar .tab[data-tab="profile"]', 'حسابي', 'إعلاناتك، و«سوماتي وطلبات الشراء»، وتجربة الدفع الآمن.'],
  ];
  const tourEl = sel => { const e = sel.startsWith('.tabbar') ? $(sel) : $(sel, baseEl()); const r = e?.getBoundingClientRect(); return r && r.width && r.height ? e : null; };
  let tourI = 0, tourOn = false;
  const tourDraw = () => {
    const steps = TOUR.filter(t => tourEl(t[0]));
    if (!steps.length) return tourEnd();
    tourI = Math.max(0, Math.min(tourI, steps.length - 1));
    const [sel, title, text] = steps[tourI], el = tourEl(sel), r = el.getBoundingClientRect(), pad = 6;
    let box = $('#tour');
    if (!box) { box = document.createElement('div'); box.id = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.appendChild(box); }
    const below = r.top + r.height / 2 < innerHeight / 2, last = tourI === steps.length - 1;
    const cx = Math.round(Math.min(Math.max(r.left + r.width / 2, 24), innerWidth - 24));
    box.innerHTML = `<div class="tour-hole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>
      <div class="tour-card ${below ? 'below' : 'above'}" style="${below ? `top:${r.bottom + pad + 14}px` : `bottom:${innerHeight - r.top + pad + 14}px`}">
        <span class="tour-arrow" style="left:${cx - 16 - 9}px"></span>
        <div class="tour-h"><b>${esc(title)}</b><span class="tour-n num" dir="ltr">${tourI + 1} / ${steps.length}</span></div>
        <p>${esc(text)}</p>
        <div class="tour-dots">${steps.map((_, i) => `<i class="${i === tourI ? 'on' : ''}"></i>`).join('')}</div>
        <div class="tour-bot"><button class="btn sm tour-skip" data-action="tour-end">تخطي الجولة</button><span class="grow"></span>${tourI ? '<button class="btn sm" data-action="tour-go" data-d="-1">السابق</button>' : ''}<button class="btn sm lime" data-action="tour-go" data-d="1">${last ? 'يلا نبدأ' : 'التالي'}</button></div>
      </div>`;
    box.dataset.n = steps.length;
  };
  const tourEnd = () => { tourOn = false; $('#tour')?.remove(); removeEventListener('resize', tourDraw); S.settings.tourDone = true; save(); };
  window.souqTour = () => { if (tourOn) return; tourOn = true; tourI = 0; const b = baseEl(); if (b) b.scrollTop = 0; addEventListener('resize', tourDraw); setTimeout(tourDraw, 250); };
  ACTIONS['tour-go'] = d => { const n = +($('#tour')?.dataset.n || 0); if (+d.d > 0 && tourI >= n - 1) return tourEnd(); tourI += +d.d; haptic?.(4); tourDraw(); };
  ACTIONS['tour-end'] = () => tourEnd();
  document.addEventListener('keydown', e => { if (tourOn && e.key === 'Escape') tourEnd(); });
  if (typeof obFinish === 'function') {
    const _of = obFinish;
    obFinish = function () { const x = _of.apply(this, arguments); if (!S.settings.tourDone) setTimeout(() => { if (!stack.length && ui.tab === 'home') souqTour(); }, 900); return x; };
  }

  /* 3) «واجهتك مشكلة؟»: up to 6 photos and 1 video (the video stays on this phone: a still of it goes to the chat) */
  const MAX_PH = 6;
  let probMedia = [];
  const probDraw = () => {
    const box = $('#sheet-root .prob-ph'); if (!box) return;
    $('.prob-list', box)?.remove();
    if (probMedia.length) box.insertAdjacentHTML('afterbegin', `<div class="prob-list hs">${probMedia.map((m, i) => `<div class="prob-thumb">${m.video ? `<video src="${m.url}" muted playsinline preload="metadata"></video><span class="prob-vid">${icon('play', 'xs')} ${m.dur ? fmtDur(m.dur) : 'فيديو'}</span>` : `<img alt="" src="${m.img}">`}<button type="button" class="sh-x" data-action="problem-img-x" data-i="${i}" aria-label="شيل">${icon('x', 'sm')}</button></div>`).join('')}</div>`);
    const s = $('.prob-add span', box); if (s) s.textContent = probMedia.length ? `أضف صور أو فيديو (${probMedia.length})` : 'أرفق صور أو فيديو (اختياري)';
  };
  const fmtDur = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const vidStill = url => new Promise(res => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    const done = img => { v.removeAttribute('src'); res(img); };
    v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch { done(null); } };
    v.onseeked = () => { try { const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); done({ img: c.toDataURL('image/jpeg', .78), dur: v.duration }); } catch { done(null); } };
    v.onerror = () => done(null); setTimeout(() => done(null), 6000);
  });
  ACTIONS['problem-open'] = () => {
    probMedia.forEach(m => m.url && URL.revokeObjectURL(m.url)); probMedia = [];
    openSheet(`<h3>واجهتك مشكلة؟</h3><p class="sub">قل لنا وش صار، ونفتح لك تذكرة في محادثة الدعم ونرد عليك فيها.</p>
      <form data-form="problem-send">
        <div class="opts">${SUP_TOPICS.map(([t], i) => `<label class="opt radio"><input type="radio" name="k" value="${i}" required><span><b>${esc(t)}</b></span><span class="dot-r"></span></label>`).join('')}</div>
        <textarea class="input" name="t" rows="3" maxlength="1000" placeholder="اكتب وش صار بالتفصيل…" style="margin-top:10px"></textarea>
        <div class="prob-ph"><label class="btn block prob-add">${icon('camera', 'sm')} <span>أرفق صور أو فيديو (اختياري)</span><input type="file" accept="image/*,video/*" multiple hidden></label></div>
        <button class="btn lime block" style="margin-top:12px">إرسال للدعم</button>
      </form>`, {
      onMount: sh => {
        const inp = $('.prob-add input', sh);
        inp?.addEventListener('change', async () => {
          const files = [...(inp.files || [])]; inp.value = '';
          let skipped = 0;
          for (const file of files) {
            if (file.type.startsWith('video/')) {
              if (probMedia.some(m => m.video)) { skipped++; continue; }
              if (file.size > 60 * 1024 * 1024) { toast('الفيديو كبير — الحد 60 ميجا'); continue; }
              const url = URL.createObjectURL(file), st = await vidStill(url);
              probMedia.push({ video: true, url, img: st?.img || null, dur: st?.dur || 0, name: file.name });
            } else if (file.type.startsWith('image/')) {
              if (probMedia.filter(m => !m.video).length >= MAX_PH) { skipped++; continue; }
              try { probMedia.push({ img: await shrinkImage(file, 1200) }); } catch { toast('تعذّر قراءة صورة'); }
            }
            probDraw();
          }
          if (skipped) toast(`الحد ${MAX_PH} صور وفيديو واحد`);
        });
      },
    });
  };
  ACTIONS['problem-img-x'] = d => { const m = probMedia.splice(+d.i || 0, 1)[0]; if (m?.url) URL.revokeObjectURL(m.url); probDraw(); };
  EXTRA_FORMS['problem-send'] = f => {
    const k = f.k?.value, text = String(f.t.value || '').trim();
    if (k === '' || k == null) return toast('اختر نوع المشكلة');
    if (text.length < 3 && !probMedia.length) { f.t.focus(); return toast('اكتب وش صار، أو أرفق صورة أو فيديو'); }
    const topic = SUP_TOPICS[+k]?.[0] || SUP_TOPICS.at(-1)[0], media = probMedia; probMedia = [];
    closeSheet(true);
    ACTIONS['support-chat']();
    const c = S.convos.find(x => x.support); if (!c) return;
    const now = Date.now(), add = m => c.messages.push({ id: 'm' + uid(), t: now, ...m });
    add({ from: 'me', text: topic });
    if (text) add({ from: 'me', text });
    media.forEach(m => {
      if (!m.video) return add({ from: 'me', img: m.img });
      if (m.img) add({ from: 'me', img: m.img });
      add({ from: 'me', text: `🎬 مقطع فيديو${m.dur ? ` (${fmtDur(m.dur)})` : ''}` });
      URL.revokeObjectURL(m.url);
    });
    c.flow = 'details'; c.topic = topic;
    add({ from: 'them', ...supportReply(c, { text: text || '📷' }) });
    save(); haptic?.(10);
    const o = curOv('chat'); if (o) OVR.chat.renderMsgs(o);
  };

  /* 4) the ad number now sits on top of the ad (next to its section path), so the fraud help points there */
  const fr = SUP_TOPICS.find(t => /احتيال/.test(t[0]));
  if (fr) fr[1] = fr[1].replace('(تلقاه في صفحة الإعلان تحت السعر)', '(تلقاه أعلى صفحة الإعلان جنب القسم)');
  const Dt = OVR.details;
  if (Dt?.render) {
    const _dr = Dt.render;
    Dt.render = function (o) {
      const x = _dr.apply(this, arguments);
      const ref = $('.d-sec-meta .d-ref', o.el), head = $('.d-head-body', o.el), tags = head && $('.d-tags', head);
      if (ref && tags && !$('.d-toprow', head)) { const row = document.createElement('div'); row.className = 'd-toprow'; tags.replaceWith(row); row.append(tags, ref); }
      return x;
    };
  }
}, 620));

/* =========================================================
   Batch 5a+: the search bar — camera on the home bar, the assistant button is a hint that opens the search page
   (the assistant card there is its one way in), a send arrow while typing, the assistant's typing bar sits on the tab bar,
   and its photo button asks «التقط صورة» or «اختر من الصور»
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const homeBar = () => {
    const bar = $('.h2-search .search.fake', baseEl()); if (!bar) return;
    const as = $('.h2-as', bar);
    if (as) { as.dataset.action = 'open-search'; as.setAttribute('aria-label', 'المساعد الذكي — تلقاه في صفحة البحث'); }
    if (!$('.h2-cam', bar)) (as || bar.lastElementChild).insertAdjacentHTML('beforebegin', `<button type="button" class="h2-cam" data-action="img-search" aria-label="ابحث بصورة">${icon('camera', 'sm')}</button>`);
  };
  const _rhC = renderHome;
  renderHome = function () { const x = _rhC.apply(this, arguments); homeBar(); return x; };
  homeBar();

  /* the search page: the mic turns into a send arrow as soon as there is text */
  const SRc = OVR.search;
  if (SRc?.render) {
    const _sr = SRc.render;
    SRc.render = function (o) {
      const x = _sr.apply(this, arguments);
      const form = $('form.search', o.el), inp = $('#sInput', o.el);
      if (form && inp && !$('.s-go', form)) {
        $('.mic', form)?.insertAdjacentHTML('afterend', `<button type="submit" class="s-go" aria-label="بحث">${icon('send', 'sm flip')}</button>`);
        const sync = () => form.classList.toggle('has-q', !!inp.value.trim());
        inp.addEventListener('input', sync); sync();
      }
      return x;
    };
  }

  /* the assistant's photo button: take one or pick one */
  const asPick = cam => pickImage(async src => {
    closeSheet(true);
    try { ui.asAtt = await shrinkDataUrl(src, 700); } catch { ui.asAtt = src; }
    paintAsAtt(); haptic?.(5); $('#asInput')?.focus();
  }, cam);
  ACTIONS['as-photo'] = () => openSheet(`<h3>أرفق صورة</h3><p class="sub">صوّر الغرض أو اختر صورته، والمساعد يدوّر لك على اللي يشبهه.</p>
    <div class="act-list as-pick">
      <button class="set-row" data-action="as-photo-go" data-c="1"><span class="si g">${icon('camera', 'sm')}</span><span class="sb"><b>التقط صورة</b><span>افتح الكاميرا الحين</span></span></button>
      <button class="set-row" data-action="as-photo-go" data-c="0"><span class="si g">${icon('image', 'sm')}</span><span class="sb"><b>اختر من الصور</b><span>من ألبوم جوالك</span></span></button>
    </div>`);
  ACTIONS['as-photo-go'] = d => asPick(d.c === '1');
}, 640));

/* =========================================================
   Batch 5b: the filter sheet reads as a short list — each section folds open (its current choice shows on the row),
   long lists get a quick search, and «نوع الإعلانات» (الكل / البيع فقط / مطلوب فقط) sits on top with the sort
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof openFilterSheet !== 'function') return;
  const DEF = ['الكل', 'أي وقت', 'أي مسافة'];
  const SEC_ICON = { 'الترتيب': 'sliders', 'القسم': 'grid', 'السعر': 'money', 'حالة السلعة': 'badge', 'تاريخ النشر': 'clock', 'طريقة التسعير': 'hand', 'الشركة': 'tag', 'الموديل': 'tag', 'سنة الصنع': 'clock', 'المسافة': 'target' };
  const pickTxt = g => {
    const so = g.querySelector('.sort-opt.on b'); if (so) return so.textContent.trim();
    const on = [...g.querySelectorAll('.chip.on')].map(c => c.textContent.trim()).filter(t => !DEF.includes(t));
    if (on.length) return on.join('، ');
    const ins = [...g.querySelectorAll('input.num, input[type="number"]')].map(i => i.value.trim());
    if (ins.some(Boolean)) return `${ins[0] || '…'} — ${ins[1] || '…'}`;
    return 'الكل';
  };
  const addSearch = g => {
    const list = $('.wrap-opts', g); if (!list || $('.f-search', g) || list.children.length < 9) return;
    list.insertAdjacentHTML('beforebegin', `<div class="f-search f-qs">${icon('search', 'xs')}<input class="input" placeholder="ابحث في القائمة…" autocomplete="off"></div>`);
    const q = $('.f-qs input', g);
    q.addEventListener('input', e => { e.stopPropagation(); const v = norm(q.value.trim()); $$('.chip', list).forEach(c => { c.hidden = !!v && !!c.dataset.fv && !norm(c.textContent).includes(v); }); });
  };
  const fold = (sh, g) => {
    if (g.dataset.acc || g.classList.contains('h2-kinds') || g.hidden || g.id === 'fLocGrp') return;
    const h = $(':scope > h4', g); if (!h) return;
    g.dataset.acc = 1; g.classList.add('f-acc');
    const body = document.createElement('div'); body.className = 'f-acc-b';
    [...g.childNodes].filter(n => n !== h).forEach(n => body.append(n));
    g.append(body);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'f-acc-h'; btn.setAttribute('aria-expanded', 'false');
    const title = h.textContent.trim(), ic = Object.entries(SEC_ICON).find(([k]) => title.startsWith(k))?.[1] || 'tag';
    btn.innerHTML = `<span class="f-acc-i">${icon(ic, 'sm')}</span><b>${h.innerHTML}</b><span class="f-acc-v"></span>${icon('chev', 'xs')}`;
    h.replaceWith(btn);
    brandTiles(body);
    const val = () => { const t = pickTxt(body); const v = $('.f-acc-v', btn); v.textContent = t; v.classList.toggle('set', t !== 'الكل'); };
    // open/closed is the person's: only a tap on the row changes it (and it survives the list redrawing after a pick)
    const key = title.split(' · ')[0]; sh._open ||= new Set();
    const setOpen = open => { g.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); sh._open[open ? 'add' : 'delete'](key); };
    if (sh._open.has(key)) setOpen(true);
    btn.addEventListener('click', () => {
      const open = !g.classList.contains('open');
      setOpen(open); haptic?.(4);
      if (open) setTimeout(() => g.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    });
    // a pick does not fold the section: it stays open until the person taps its row again
    body.addEventListener('click', () => setTimeout(val, 0));
    body.addEventListener('input', () => setTimeout(val, 0));
    addSearch(body); val();
  };
  // the companies: each one's logo with its name under it (free Simple Icons; a monogram when a logo is missing)
  const SLUG = { apple: 'apple', applew: 'apple', google: 'google' };
  const NO_LOGO = new Set('lexus gmc mercedes isuzu dodge landrover lincoln changan geely haval tank rolex omega casio seiko tag'.split(' ')); // not in the free set: a neat letter badge instead of a failed load
  window.__souqLogoX = img => { const s = img.parentElement; img.remove(); s.classList.add('mono'); };
  function brandTiles(body) {
    const list = $('.wrap-opts', body); if (!list || list.dataset.tiles || !$('.chip[data-fk="brand"]', list)) return;
    const cat = $('#fCats .chip.on', body.closest('form'))?.dataset.fv, tx = cat && taxoOf(cat);
    if (!tx || !/الشركة|الماركة/.test(tx.level1)) return; // «النوع» (furniture types) are not companies: they stay as chips
    const isBrand = true;
    list.dataset.tiles = 1; list.classList.add('f-cat-tiles', 'f-brand-tiles');
    $$('.chip[data-fk="brand"]', list).forEach(c => {
      const id = c.dataset.fv, b = id && taxoBrand(cat, id), name = b ? tn(b.n) : c.textContent.trim();
      if (!id) { c.innerHTML = `${icon('all', 'sm')}<span>${esc(name)}</span>`; return; }
      const slug = SLUG[id] || String(b?.n?.[1] || id).toLowerCase().replace(/[^a-z0-9]/g, '');
      c.innerHTML = isBrand && !NO_LOGO.has(id)
        ? `<span class="f-logo" data-l="${esc(name.trim().charAt(0))}"><img alt="" loading="lazy" src="https://cdn.simpleicons.org/${slug}" onerror="__souqLogoX(this)"></span><span>${esc(name)}</span>`
        : `<span class="f-logo mono" data-l="${esc(name.trim().charAt(0))}"></span><span>${esc(name)}</span>`;
    });
  }
  // the sections: the categories become tidy tiles with the app's own line icons (no cartoon emoji)
  const catTiles = sh => {
    const box = $('#fCats', sh); if (!box || box.dataset.tiles) return;
    box.dataset.tiles = 1; box.classList.add('f-cat-tiles');
    $$('.chip[data-fk="cat"]', box).forEach(c => { const id = c.dataset.fv, cat = id && catById(id); c.innerHTML = `${icon(id ? CAT_ICON[id] || 'grid' : 'all', 'sm')}<span>${esc(cat ? cat.name : 'الكل')}</span>`; });
  };
  const enhance = sh => {
    const form = $('#fForm', sh); if (!form) return;
    catTiles(sh);
    $$(':scope > .f-grp', form).forEach(g => fold(sh, g));
    $$('#fTaxo > .f-grp', form).forEach(g => fold(sh, g));
    layoutSegs(sh);
  };
  const _ofs = openFilterSheet;
  openFilterSheet = function () {
    const x = _ofs.apply(this, arguments);
    const sh = $('#sheet-root .sheet'); if (!sh) return x;
    enhance(sh);
    const tx = $('#fTaxo', sh);
    if (tx) new MutationObserver(() => $$(':scope > .f-grp', tx).forEach(g => fold(sh, g))).observe(tx, { childList: true });
    return x;
  };
}, 660));

/* =========================================================
   Batch 5c: «المنطقة والمدينة» goes one step further — once a city is picked, the two columns slide over:
   the cities stay on the right and that city's districts open right beside them (no scrolling down)
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof rgPaint !== 'function' || typeof h2RegionSheet !== 'function') return;
  const nq = s => norm(s || '').replace(/^ال/, '');
  const hoodOk = L => L && L.mode === 'region' && L.city && L.hood && cityOf(L.hood) === L.city;
  window.__souqHoodOk = hoodOk;

  /* the home list (and its requests) narrow to the district */
  const _hl = h2List;
  h2List = function () { const r = _hl.apply(this, arguments), L = h2Loc(); return hoodOk(L) ? r.filter(l => l.hood === L.hood) : r; };
  const _hll = h2LocLabel;
  const hoodName = h => String(h || '').replace(/\s*-\s*[^-]+$/, ''); // «الإزدهار - الرياض» → «الإزدهار»: the city is already picked
  window.__souqHoodName = hoodName;
  h2LocLabel = function (L = h2Loc()) { return hoodOk(L) ? [`حي ${hoodName(L.hood)}`, true] : _hll.call(this, L); };

  /* the sheet */
  const _rp = rgPaint;
  rgPaint = function () {
    const g = ui.rg, sh = $('.sheet'); if (!sh || !g) return;
    const rq = $('#rgRq', sh), cq = $('#rgCq', sh);
    if (!g.city) {
      if (rq) rq.placeholder = 'ابحث عن منطقة'; if (cq) cq.placeholder = 'ابحث عن مدينة';
      sh.classList.remove('rg-hoods');
      return _rp.apply(this, arguments);
    }
    sh.classList.add('rg-hoods');
    if (rq) rq.placeholder = 'مدينة…'; if (cq) cq.placeholder = 'ابحث عن حي…';
    const region = g.region || regionOfCity(g.city);
    const radio = on => `<span class="rg-radio ${on ? 'on' : ''}"></span>`;
    // right: the region's cities (the picked one lit), with a way back to the regions
    let cs = citiesOfRegion(region);
    if (g.rq) cs = allCities().filter(c => nq(c).includes(nq(g.rq)));
    $('#rgR', sh).innerHTML = `<button class="rg-it rg-back" data-action="rg-back">${icon('back', 'xs')}<span>${esc(region || 'المناطق')}</span></button>`
      + (cs.slice(0, 80).map(c => `<button class="rg-it ${g.city === c ? 'on' : ''}" data-action="rg-c" data-v="${esc(c)}"><span>${esc(c)}</span>${g.city === c ? icon('chevL', 'xs') : ''}</button>`).join('') || '<p class="rg-none">ما فيه مدينة بهالاسم</p>');
    // left: that city's districts
    let hs = hoodsOf(g.city).sort((a, b) => a.localeCompare(b, 'ar'));
    if (g.cq) hs = hs.filter(h => nq(h).includes(nq(g.cq)));
    $('#rgC', sh).innerHTML = (!g.cq ? `<button class="rg-it city ${!g.hood ? 'on' : ''}" data-action="rg-h" data-v="">${radio(!g.hood)}<span>كل أحياء ${esc(g.city)}</span></button>` : '')
      + (hs.map(h => `<button class="rg-it city ${g.hood === h ? 'on' : ''}" data-action="rg-h" data-v="${esc(h)}">${radio(g.hood === h)}<span>${esc(hoodName(h))}</span></button>`).join('') || '<p class="rg-none">ما فيه حي بهالاسم</p>');
    $('.rg-it.on', $('#rgR', sh))?.scrollIntoView({ block: 'nearest' });
    $('.rg-it.on', $('#rgC', sh))?.scrollIntoView({ block: 'nearest' });
  };
  const clearQ = () => { const g = ui.rg; g.rq = g.cq = ''; $$('#rgRq, #rgCq').forEach(i => { i.value = ''; }); };
  const _rc = ACTIONS['rg-c'];
  ACTIONS['rg-c'] = (d, el) => { const was = ui.rg?.city; if (ui.rg) { ui.rg.hood = null; if (!was) clearQ(); } return _rc(d, el); };
  ACTIONS['rg-h'] = d => { ui.rg.hood = d.v || null; haptic?.(4); rgPaint(); };
  ACTIONS['rg-back'] = () => { ui.rg.city = null; ui.rg.hood = null; clearQ(); haptic?.(4); rgPaint(); };
  const _rr = ACTIONS['rg-r'];
  ACTIONS['rg-r'] = (d, el) => { if (ui.rg) ui.rg.hood = null; return _rr(d, el); };
  const _rcl = ACTIONS['rg-clear'];
  ACTIONS['rg-clear'] = (d, el) => { if (ui.rg) ui.rg.hood = null; return _rcl(d, el); };
  const _ra = ACTIONS['rg-apply'];
  ACTIONS['rg-apply'] = (d, el) => {
    const g = ui.rg; if (g) { const t = g.t || 'h2'; locOf(t).hood = g.city ? g.hood || null : null; S.settings[t + 'lasthood'] = locOf(t).hood; }
    return _ra(d, el);
  };
  const _rs = h2RegionSheet;
  h2RegionSheet = function () {
    const x = _rs.apply(this, arguments);
    const L = locOf(ui.rg?.t || 'h2');
    if (ui.rg) { ui.rg.hood = ui.rg.city && L.city === ui.rg.city ? L.hood || null : null; rgPaint(); }
    // «مسح الكل» + «عرض الإعلانات» on the same frosted band as the filter sheet (the small «مسح» link up top goes)
    const sh = $('#sheet-root .sheet'), go = sh && $('.sheet-body > [data-action="rg-apply"]', sh);
    if (go) {
      $('.rg-head [data-action="rg-clear"]', sh)?.classList.add('hidden');
      go.outerHTML = `<div class="f-actions rg-actions"><button type="button" class="btn" data-action="rg-clear">مسح الكل</button><button type="button" class="btn lime grow" data-action="rg-apply">عرض الإعلانات</button></div>`;
    }
    return x;
  };
  ACTIONS['h2-region'] = () => h2RegionSheet();
}, 680));

/* =========================================================
   Batch 5d — the request page in the ad page's shape:
   photo on top, one card (badge + category, title, budget, place · time, the account, then the details),
   «معلومات الطلب» with the place and its mini map, comments, the same safety box. No ردود/تعليقات counters.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const W = OVR.wanted; if (!W?.render) return;
  const _wr = W.render;
  const secBy = (root, re) => [...$$('.d-sec', root)].find(s => re.test($(':scope > h3, .d-sec-h h3', s)?.textContent || ''));
  const drop = e => e && e.parentNode && e.parentNode.removeChild(e);
  W.render = function (o) {
    const x = _wr.apply(this, arguments);
    const r = reqById(o.data.id), body = $('.rq-body', o.el); if (!r || !body || body.dataset.v2) return x;
    body.dataset.v2 = 1; body.classList.add('rq-v2');
    const mine = reqMine(r), d = reqDist(r);
    const owner = mine ? '' : (secBy(body, /^صاحب الطلب/)?.querySelector('.seller')?.outerHTML || '');
    const urg = r.done ? '<span class="pill ok">✓ مغلق</span>' : reqToday(r) ? '<span class="pill hot">⚡ يبيه اليوم</span>' : '';
    const place = [r.hoodName ? `حي ${esc(r.hoodName)}` : '', reqCity(r) ? esc(reqCity(r)) : ''].filter(Boolean).join(' - ');
    const card = `<div class="d-ad rq-ad"><div class="d-body d-head-body">
        <div class="d-toprow"><nav class="d-tags" aria-label="التصنيف"><span class="rq-kind">${icon('wanted', 'xs')} مطلوب</span><span class="d-tag">${esc(r.type === 'service' ? 'خدمة · ' : '')}${esc(reqCatName(r))}</span>${urg}</nav></div>
        <h1 class="d-title">${esc(r.item)}</h1>
        <div class="d-top"><div class="d-price num">${reqBudget(r)}</div><span class="rq-bud">الميزانية</span></div>
        <div class="d-sub tidy"><span>${icon('pin', 'xs')} ${place || 'قريب منك'}${Number.isFinite(d) ? ` · <b class="num">${kmOf(d)} كم</b>` : ''}</span><span>${icon('clock', 'xs')} ${timeAgo(r.createdAt)}</span></div>
        ${owner}
      </div>${r.note ? `<div class="d-ad-main"><div class="d-sec first boxed"><div class="d-sec-h"><h3>التفاصيل</h3></div><p class="desc">${esc(r.note)}</p></div></div>` : ''}</div>`;
    // the old head pieces and the sections now inside the card
    $$(':scope > .rq-tags, :scope > .d-title, :scope > .d-price, :scope > .d-sub', body).forEach(drop);
    [secBy(body, /^التفاصيل/), secBy(body, /^صاحب الطلب/)].forEach(drop);
    const photo = $('.rq-photo', body), phSec = photo?.closest('.d-sec');
    body.insertAdjacentHTML('afterbegin', card);
    if (photo) { body.prepend(photo); if (phSec && !phSec.contains(photo)) drop(phSec); } // the photo leads the page, like the ad's photos
    // the mini map goes under the request's info (as on the ad page); its own section goes
    const info = secBy(body, /^معلومات الطلب/), locSec = secBy(body, /^الموقع التقريبي/);
    const map = locSec && $('.d-map', locSec);
    if (info && map) { $('.specs', info).after(map); drop(locSec); }
    $$(':scope > .d-sec.boxed', body).forEach(s => s.classList.toggle('boxed', false));
    const ch = $('#rqC > h3', body); if (ch?.firstChild?.nodeType === 3) ch.firstChild.textContent = 'التعليقات ';
    // the same safety box as the ad page
    const tips = $('.tips-box', body)?.closest('.d-sec');
    tips?.replaceWith(Object.assign(document.createElement('div'), { className: 'safety', innerHTML: `<div class="sf-h">${icon('shield', 'sm')} <b>نصائح للأمان</b></div><ul><li>اتفقوا على السعر والتفاصيل بوضوح من البداية</li><li>تأكد من الطرف الثاني ومن تفاصيل الاتفاق قبل أي تعامل مالي</li><li>لا تشارك رمز التحقق أو بياناتك البنكية مع أحد</li></ul>${mine ? '' : `<button class="link report-l" data-action="report" data-seller="${esc(r.name)}">${icon('flag', 'xs')} الإبلاغ عن الطلب</button>`}` }));
    return x;
  };
}, 700));

/* =========================================================
   Batch 6 — bids, a price check while typing, no «لقطة» on an impossible price
   1) «السوم» next to the comments: rank, who, amount, time left, status (سارية / مجددة / منتهية).
      A bid lasts 24h. While live: رفع/تعديل, سحب. After it ends: تجديد, رفع السومة, سحب. No daily lock, a lower bid is allowed
      (just told where it will rank). Every change still reaches the seller in the chat («أسوم بـ X ريال»), and the
      buyer can share the bid on WhatsApp by hand. Bids are kept on this phone (S.bids); the seller sees the bids that reached
      his chats on his own ad.
   2) the ad's price box warns while typing when the number can't be right for the section (a missing or extra zero,
      «100» meaning 100 ألف) and offers the likely number in one tap.
   3) a price far below the usual one shows «بانتظار التحقق», never «لقطة».
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const DAY = 864e5, BID_RE = /أسوم بـ\s*([\d,٬]+)/;
  const bids = () => (S.bids ||= {});
  const live = b => b.exp > Date.now();
  // a live clock (h:mm:ss) that ticks every second; under an hour it turns amber
  const p2 = n => String(n).padStart(2, '0');
  const left = b => { const ms = b.exp - Date.now(); if (ms <= 0) return 'انتهى'; const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${p2(Math.floor(s % 3600 / 60))}:${p2(s % 60)}`; };
  const status = b => (!live(b) ? ['ended', 'منتهية'] : b.renewed ? ['renew', 'مجددة'] : ['live', 'سارية']);

  // every bid on this ad that this phone knows: mine as a buyer, or the ones that reached my chats as the seller
  const listOf = l => {
    const out = [];
    if (l.mine) {
      (S.convos || []).filter(c => c.listingId === l.id && !c.support).forEach(c => {
        let b = null;
        (c.messages || []).forEach(m => {
          if (m.from !== 'them' || !m.text) return;
          if (/سحبت سومي/.test(m.text)) { b = null; return; }
          const x = m.text.match(BID_RE); if (!x) return;
          const v = +x[1].replace(/[^\d]/g, ''), t = m.t || 0;
          // the same amount after the last one ended = renewed; another amount = edited (the old one shows struck through)
          const nb = { by: c.with, v, t, exp: t + DAY, renewed: !!b && (b.v === v ? t >= b.exp : b.renewed), prev: b && b.v !== v ? b.v : b?.prev };
          b = nb;
        });
        if (b && b.v) out.push(b);
      });
    } else if (bids()[l.id]) out.push({ ...bids()[l.id], by: USER.name, me: true });
    return out.sort((a, b) => b.v - a.v || a.t - b.t);
  };
  const rankFor = (l, v) => listOf(l).filter(b => !b.me && b.v > v).length + 1;

  const rowHTML = (l, b, i) => {
    const [cls, txt] = status(b);
    const acts = b.me ? (live(b)
      ? `<button class="btn sm" data-action="offer" data-id="${l.id}">${icon('up', 'xs')} رفع / تعديل</button><button class="btn sm" data-action="bid-x" data-id="${l.id}">سحب</button>`
      : `<button class="btn sm lime" data-action="bid-renew" data-id="${l.id}">${icon('refresh', 'xs')} تجديد</button><button class="btn sm" data-action="offer" data-id="${l.id}">${icon('up', 'xs')} رفع السومة</button><button class="btn sm" data-action="bid-x" data-id="${l.id}">سحب</button>`)
      + `<a class="btn sm bid-wa" href="${waHref(l, b)}" target="_blank" rel="noopener">${icon('wa', 'xs')} أرسلها واتساب</a>`
      : l.mine ? `<button class="btn sm" data-action="bid-chat" data-id="${l.id}" data-name="${esc(b.by)}">${icon('chat', 'xs')} رد</button>` : '';
    const soon = live(b) && b.exp - Date.now() < 36e5;
    return `<div class="bid ${b.me ? 'me' : ''} ${cls} ${i >= 3 && !b.me ? 'more' : ''}">
      <div class="bid-r"><span class="bid-rk num">#${i + 1}</span>${avaHTML(b.by, 'sm')}
        <div class="bid-b"><b>${b.me ? 'سومك' : esc(b.by)}${b.prev ? ' <i class="bid-ed">معدّلة</i>' : ''}</b><span><i class="bid-st ${cls}">${txt}</i>${live(b) ? ` · <span class="bid-cd num ${soon ? 'soon' : ''}" data-exp="${b.exp}">${left(b)}</span>` : ''}</span></div>
        <span class="bid-v num">${b.prev ? `<s>${fmt(b.prev)}</s>` : ''}<b>${fmt(b.v)} <small>ر.س</small></b></span></div>
      ${acts ? `<div class="bid-acts">${acts}</div>` : ''}</div>`;
  };
  // the top 3 show; the rest open with «عرض كل السوم» (like the comments). My own bid always shows.
  const secHTML = (l, all) => {
    const list = listOf(l), my = bids()[l.id], more = list.filter((b, i) => i >= 3 && !b.me).length;
    return `<div class="d-sec bids ${all ? 'all' : ''}" id="dBids"><h3>السوم <span class="c num">${list.length}</span></h3>
      ${list.length ? list.map((b, i) => rowHTML(l, b, i)).join('') : `<p class="bid-empty">${l.mine ? 'لسا ما وصلك سوم على هالإعلان.' : 'ما فيه سوم ظاهر لك على هالإعلان. كن أول من يسوم.'}</p>`}
      ${more ? `<button class="btn block bid-more" data-action="bids-more">${all ? 'أقل' : `عرض كل السوم (${list.length})`}</button>` : ''}
      ${!l.mine && !my && l.status !== 'sold' ? `<button class="btn block dark bid-new" data-action="offer" data-id="${l.id}"><span class="bem">🤝</span> قدّم سومك</button>` : ''}
      <p class="f-note bid-note">${icon('clock', 'xs')} السوم يبقى 24 ساعة، وبعدها تقدر تجدده أو ترفعه. ${l.mine ? '' : 'يوصل للبائع في المحادثة.'}</p></div>`;
  };
  function waHref(l, b) {
    const url = `${location.origin}${location.pathname}#l/${l.id}`;
    const text = `السلام عليكم، سومي على إعلانك «${l.title}» في سوق: ${fmt(b.v)} ريال 🤝\n${url}`;
    const ph = NO_WA;
    return `https://wa.me/${ph}?text=${encodeURIComponent(text)}`;
  }

  // the section sits right before the comments (only on ads open to offers, or when bids already exist)
  const D = OVR.details, _dr = D.render;
  D.render = function (o) {
    const x = _dr.apply(this, arguments);
    const l = findL(o.data.id); if (!l) return x;
    $('#dBids', o.el)?.replaceWith(document.createTextNode(''));
    if (l.priceType !== 'negotiable' && !listOf(l).length) return x;
    const cm = [...$$('.d-body .d-sec', o.el)].find(s => /^التعليقات/.test(($(':scope > h3', s) || $('.d-sec-h h3', s))?.textContent.trim() || ''));
    if (cm) cm.insertAdjacentHTML('beforebegin', secHTML(l, o._bidsAll));
    // with a bid already, the bar's button says what it does now
    const my = bids()[l.id], bb = my && $('.d-bar [data-action="offer"]', o.el);
    if (bb) bb.innerHTML = `<span class="bem">🤝</span> ${live(my) ? 'سومك' : 'ارفع سومك'} <span class="num">${fmt(my.v)}</span>`;
    return x;
  };
  const repaint = () => stack.filter(o => o.type === 'details').forEach(o => { const y = $('.scroll', o.el)?.scrollTop || 0; D.render(o); const s = $('.scroll', o.el); if (s) s.scrollTop = y; });
  setInterval(() => $$('.bid-cd[data-exp]').forEach(e => { const exp = +e.dataset.exp; e.textContent = left({ exp }); e.classList.toggle('soon', exp - Date.now() < 36e5); if (exp <= Date.now()) setTimeout(repaint, 0); }), 1000);

  // the chat gets every change, exactly as the first offer did
  const tell = (l, text) => { startChat(l.id); setTimeout(() => { const o = stack.at(-1); if (o?.type === 'chat') OVR.chat.send(o, text); }, 500); };

  // no daily lock on offers any more; a lower bid is fine (told where it ranks); my bid is remembered for 24h
  const _oos = openOfferSheet;
  openOfferSheet = function (id) {
    if (S.offerTries) delete S.offerTries[id];
    const r = _oos.apply(this, arguments);
    const l = findL(id), sh = $('#sheet-root .sheet'), f = sh && $('form[data-form="offer"]', sh); if (!l || !f) return r;
    const my = bids()[l.id], inp = $('input[name=v]', f);
    const sub = $('.sub', sh); if (sub) sub.innerHTML = `السعر المطلوب <span class="num">${fmt(l.price)}</span> ر.س. سومك يظهر لك وللبائع في قسم «السوم» ويوصله في المحادثة، ويبقى 24 ساعة.`;
    if (my) {
      $('h3', sh).textContent = live(my) ? '🤝 عدّل سومك' : '🤝 ارفع سومك';
      inp.value = my.v; $('.btn.lime.block', f).textContent = live(my) ? 'حفظ السوم' : 'إرسال السوم الجديد';
    }
    f.insertAdjacentHTML('beforeend', '<p class="bid-hint" id="bidHint" hidden></p>');
    const hint = $('#bidHint', f), top = listOf(l).filter(b => !b.me)[0];
    const paint = () => { const v = +inp.value; hint.hidden = !(top && v && v < top.v); if (!hint.hidden) hint.innerHTML = `${icon('info', 'xs')} أعلى سومة حالياً <b class="num">${fmt(top.v)}</b> ر.س — سومتك بتظهر في الترتيب <b class="num">#${rankFor(l, v)}</b>`; };
    inp.addEventListener('input', paint); $$('[data-set]', f).forEach(b => b.addEventListener('click', () => setTimeout(paint, 0))); paint();
    return r;
  };
  const _so = submitOffer;
  submitOffer = function (id, v) {
    const l = findL(id); if (!l || !v || !(v >= 1) || v >= l.price) return _so.apply(this, arguments);
    if (S.offerTries) delete S.offerTries[id];
    const prev = bids()[l.id], now = Date.now();
    bids()[l.id] = { v: +v, t: now, exp: now + DAY, renewed: !!prev && (!live(prev) || prev.renewed), prev: prev && prev.v !== +v ? prev.v : prev?.prev, title: l.title };
    save();
    const r = _so.apply(this, arguments);
    setTimeout(repaint, 0);
    return r;
  };
  Object.assign(ACTIONS, {
    'bid-renew': d => {
      const l = findL(d.id), b = l && bids()[l.id]; if (!b) return;
      b.exp = Date.now() + DAY; b.t = Date.now(); b.renewed = true; save(); haptic(8);
      repaint(); toast('جددنا سومك 24 ساعة ✓');
      tell(l, `أسوم بـ ${fmt(b.v)} ريال`); // the exact offer wording, so the seller gets «اقبل السوم» on it
    },
    'bids-more': () => { const o = stack.at(-1); if (o?.type !== 'details') return; o._bidsAll = !o._bidsAll; haptic(5); repaint(); },
    'bid-x': d => {
      const l = findL(d.id); if (!l || !bids()[l.id]) return;
      confirmSheet('تسحب سومك؟', 'ينشال سومك من هالإعلان ونبلّغ البائع في المحادثة.', 'سحب السوم', () => {
        delete bids()[l.id]; save(); haptic(8); repaint(); toast('سحبت سومك');
        tell(l, 'سحبت سومي على الإعلان');
      });
    },
    'bid-chat': d => startChat(+d.id, d.name),
  });

  /* 2) the price check while typing (the ad's price box) */
  const ref = dr => {
    const m = typeof draftMarket === 'function' ? draftMarket(dr) : 0; if (m) return m;
    const same = active().filter(l => l.cat === dr.cat && l.price > 0 && (!dr.brand || l.brand === dr.brand)).map(l => l.price).sort((a, b) => a - b);
    return same.length >= 3 ? same[Math.floor(same.length / 2)] : 0;
  };
  const _ofe = openFieldEditor;
  openFieldEditor = function (f) {
    const r = _ofe.apply(this, arguments);
    const inp = $('#sheet-root #fPrice'), dr = ui.draft; if (!inp || !dr) return r;
    inp.closest('.money').insertAdjacentHTML('afterend', '<div class="psan" id="pSan" hidden></div>');
    const box = $('#pSan');
    const check = () => {
      const v = +String(inp.value).replace(/[^\d]/g, ''), m = ref(dr), cat = catById(dr.cat)?.name || 'هالقسم';
      if (!v || !m) { box.hidden = true; return; }
      const ok = x => x >= m * 0.2 && x <= m * 5;
      let msg = '', fix = 0;
      if (v < m * 0.1) { fix = [1000, 100, 10].map(k => v * k).find(ok) || 0; msg = `<b>تأكد من السعر:</b> <span class="num">${fmt(v)}</span> ر.س قليل جداً على ${esc(cat)} (المعتاد في سوق حول <span class="num">${fmt(m)}</span>). يمكن نقص صفر، أو تقصد «${fmt(v)} ألف»؟`; }
      else if (v > m * 10) { fix = [10, 100, 1000].map(k => Math.round(v / k)).find(ok) || 0; msg = `<b>تأكد من السعر:</b> <span class="num">${fmt(v)}</span> ر.س أعلى بكثير من المعتاد على ${esc(cat)} (حول <span class="num">${fmt(m)}</span>). يمكن زاد صفر؟`; }
      box.hidden = !msg;
      if (msg) box.innerHTML = `${icon('info', 'sm')}<div>${msg}${fix ? `<button type="button" class="chip sm" data-psan="${fix}">اعتمد <span class="num">${fmt(fix)}</span> ر.س</button>` : ''}</div>`;
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-psan]'); if (!b) return; inp.value = fmt(+b.dataset.psan); inp.dispatchEvent(new Event('input', { bubbles: true })); haptic(6); });
    inp.addEventListener('input', () => setTimeout(check, 0)); check();
    return r;
  };

  /* 3) a price far below the usual one: «بانتظار التحقق», never «لقطة» */
  const _pb = priceBadge;
  priceBadge = function (l) { const b = _pb.apply(this, arguments); return b.cls === 'odd' ? { ...b, text: 'بانتظار التحقق', ico: '⏳' } : b; };
}, 720));

/* =========================================================
   Batch 7 — the search camera, «شراء» on fixed-price ads, «سوماتي»
   1) the camera in search asks first: «صوّر المنتج» (opens the camera, then searches by the photo) or «اختر من الصور».
   2) a fixed-price ad («سعر نهائي») gets «شراء» where an open-to-offers ad has «قدّم سومك». It sends a purchase request to
      the seller's chat at the asking price; the seller accepts it exactly like an offer (the same step a safe payment
      will hook into later).
   3) «سوماتي وطلبات الشراء» in «حسابي»: every bid and purchase request on this phone, with status, time left and quick actions.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) the search camera */
  ACTIONS['img-search'] = () => openSheet(`<h3>ابحث بصورة</h3><p class="sub">صوّر المنتج اللي قدامك أو اختر صورته، ونطلع لك اللي يشبهه في سوق.</p>
    <div class="act-list as-pick">
      <button class="set-row" data-action="img-search-go" data-c="1"><span class="si g">${icon('camera', 'sm')}</span><span class="sb"><b>صوّر المنتج</b><span>تفتح الكاميرا وتبحث على طول</span></span></button>
      <button class="set-row" data-action="img-search-go" data-c="0"><span class="si g">${icon('image', 'sm')}</span><span class="sb"><b>اختر من الصور</b><span>من ألبوم جوالك</span></span></button>
    </div>`);
  // the picker opens inside the tap itself (Safari blocks it later); the sheet stays until the photo arrives
  ACTIONS['img-search-go'] = d => pickImage(src => { closeSheet(true); startImgSearch(src); }, d.c === '1');

  /* 2) «شراء» on a fixed-price ad */
  const buys = () => (S.buyReqs ||= {});
  const BUY_RE = /^🛒 أبي أشتري بالسعر المطلوب ([\d,]+) ريال$/;
  const D = OVR.details, _dr = D.render;
  D.render = function (o) {
    const x = _dr.apply(this, arguments);
    const l = findL(o.data.id), chat = l && $('.d-bar .inner .ct-chat, .d-bar .inner [data-action="chat-start"]', o.el);
    if (!l || l.mine || l.status !== 'active' || l.priceType === 'negotiable' || !chat || $('.d-bar [data-action="buy"]', o.el)) return x;
    const sent = buys()[l.id];
    chat.insertAdjacentHTML('beforebegin', `<button class="btn dark grow" data-action="buy" data-id="${l.id}"><span class="bem">🛒</span> ${sent ? 'طلبت الشراء ✓' : 'شراء آمن'}</button>`);
    return x;
  };
  ACTIONS.buy = d => {
    const l = findL(d.id); if (!l) return;
    if (requireLogin?.('عشان تطلب الشراء')) return;
    if (buys()[l.id]) return startChat(l.id); // already asked: back to the chat with the seller
    openSheet(`<div class="cf-sh"><div class="cf-ico">🛒</div><h3>تشتري «${esc(l.title)}»؟</h3>
      <p class="sub">بالسعر المطلوب <b class="num">${fmt(l.price)}</b> ر.س (سعر نهائي). نرسل طلب الشراء للبائع في المحادثة، ولما يقبله تتفقون على الدفع والتسليم.</p>
      <div class="f-actions"><button class="btn" data-action="close-sheet">إلغاء</button><button class="btn lime grow" data-action="buy-go" data-id="${l.id}">أرسل طلب الشراء</button></div></div>`);
  };
  ACTIONS['buy-go'] = d => {
    const l = findL(d.id); if (!l) return;
    closeSheet(true);
    buys()[l.id] = { v: l.price, t: Date.now(), title: l.title }; save(); haptic(10);
    toast('✅ أرسلنا طلب الشراء للبائع');
    startChat(l.id);
    setTimeout(() => { const o = stack.at(-1); if (o?.type === 'chat') OVR.chat.send(o, `🛒 أبي أشتري بالسعر المطلوب ${fmt(l.price)} ريال`); }, 500);
  };
  // in the chat, a purchase request gets the same accept bar as an offer, worded for buying
  if (typeof offerBarHTML === 'function') {
    const _ob = offerBarHTML;
    offerBarHTML = function (c, m) {
      const x = typeof m?.text === 'string' && m.text.match(BUY_RE); if (!x) return _ob.apply(this, arguments);
      return _ob.call(this, c, { ...m, text: `أسوم بـ ${x[1]} ريال` })
        .replace('data-action="offer-accept"', 'data-action="buy-accept"').replace('🤝 اقبل السوم', '✅ اقبل طلب الشراء')
        .replace('قبلت هالسوم', 'قبلت طلب الشراء').replace('البائع قبل سومك', 'البائع قبل طلب الشراء').replace('عندك سوم مقبول ثاني', 'عندك طلب مقبول ثاني');
    };
  }
  ACTIONS['buy-accept'] = d => {
    const l = findL(d.id), c = S.convos.find(x => String(x.id) === String(d.c)); if (!l?.mine || !c) return;
    if (l.acceptedOffer && l.acceptedOffer.convo !== c.id) return toast('عندك طلب مقبول ثاني — ألغه أول');
    const v = +d.v;
    confirmSheet(`تقبل طلب شراء ${esc(c.with)} بـ ${fmt(v)} ريال؟`, 'الإعلان يبقى معروض «قيد التفاوض» لين تتفقون على الدفع والتسليم. تقدر تلغي القبول.', 'اقبل الطلب', () => {
      l.acceptedOffer = { v, by: c.with, peer: c.peer || null, convo: c.id, at: Date.now(), kind: 'buy' };
      save(); haptic(12);
      const o = curOv('chat'); if (o) { OVR.chat.renderMsgs(o, false); if (String(o.data.id) === String(c.id)) OVR.chat.send(o, `✅ قبلت طلب الشراء بـ ${fmt(v)} ريال — نتفق على الدفع والتسليم`); }
      refreshVisible?.(); toast('✅ قبلت طلب الشراء');
    }, false);
  };

  /* 3) «سوماتي وطلبات الشراء» */
  const DAY = 864e5, p2 = n => String(n).padStart(2, '0');
  const clock = exp => { const s = Math.floor((exp - Date.now()) / 1000); return s <= 0 ? '' : `${Math.floor(s / 3600)}:${p2(Math.floor(s % 3600 / 60))}:${p2(s % 60)}`; };
  const mineAll = () => [
    ...Object.entries(S.bids || {}).map(([id, b]) => ({ id: +id, kind: 'bid', ...b })),
    ...Object.entries(S.buyReqs || {}).map(([id, b]) => ({ id: +id, kind: 'buy', ...b })),
  ].sort((a, b) => b.t - a.t);
  const liveN = () => Object.values(S.bids || {}).filter(b => b.exp > Date.now()).length;
  const myBidsHTML = () => {
    const all = mineAll();
    return `<h3>سوماتي وطلبات الشراء</h3><p class="sub">كل سوم أو طلب شراء قدّمته من هالجوال.</p>
      <div class="mb-list">${all.length ? all.map(b => {
        const l = findL(b.id), on = b.kind === 'bid' && b.exp > Date.now();
        const st = b.kind === 'buy' ? ['buy', 'طلب شراء'] : on ? (b.renewed ? ['renew', 'مجددة'] : ['live', 'سارية']) : ['ended', 'منتهية'];
        return `<div class="mb-row">
          <button class="mb-main" data-action="open" data-id="${b.id}">${l ? mediaHTML(l) : '<span class="mb-ph">🏷️</span>'}
            <span class="mb-b"><b>${esc(l?.title || b.title || 'إعلان محذوف')}</b>
              <span><i class="bid-st ${st[0]}">${st[1]}</i>${on ? ` · <span class="bid-cd num" data-exp="${b.exp}">${clock(b.exp)}</span>` : ''}${l && l.status !== 'active' ? ' · الإعلان مو متاح' : ''}</span></span>
            <span class="mb-v num">${b.prev ? `<s>${fmt(b.prev)}</s>` : ''}<b>${fmt(b.v)}</b><small>ر.س</small></span></button>
          ${b.kind !== 'bid' ? '' : `<div class="bid-acts">${on
            ? `<button class="btn sm" data-action="offer" data-id="${b.id}">${icon('up', 'xs')} تعديل السومة</button>`
            : l?.status === 'active' ? `<button class="btn sm lime" data-action="bid-renew" data-id="${b.id}">${icon('refresh', 'xs')} تجديد</button><button class="btn sm" data-action="offer" data-id="${b.id}">${icon('up', 'xs')} رفع السومة</button>` : ''}${l
            ? `<button class="btn sm mb-x" data-action="bid-x" data-id="${b.id}">${icon('x', 'xs')} ${on ? 'سحب السومة' : 'سحب'}</button>`
            : `<button class="btn sm mb-x" data-action="mb-del" data-id="${b.id}">${icon('x', 'xs')} حذف من القائمة</button>`}</div>`}
        </div>`;
      }).join('') : '<div class="empty">لسا ما قدّمت سوم ولا طلب شراء.</div>'}</div>`;
  };
  ACTIONS['my-bids'] = () => openSheet(myBidsHTML());
  // a bid on an ad that's gone: nobody to tell, so it just leaves the list
  ACTIONS['mb-del'] = d => { if (S.bids) delete S.bids[d.id]; save(); haptic(6); ACTIONS['my-bids'](); };
  // renewing from this list closes it first: the renewal lands in the chat with the seller, like on the ad page
  const _ren = ACTIONS['bid-renew'];
  ACTIONS['bid-renew'] = (d, el) => { if (el?.closest?.('.mb-list')) closeSheet(true); return _ren(d, el); };
  if (typeof profileMenuHTML === 'function') {
    const _pm = profileMenuHTML;
    profileMenuHTML = function () {
      const h = _pm.apply(this, arguments), n = liveN();
      const row = `<button class="set-row" data-action="my-bids"><span class="si g">${icon('hand', 'sm')}</span><span class="sb"><b>سوماتي وطلبات الشراء</b><span>${n ? `${n} سوم ساري` : 'كل سوم أو طلب شراء قدّمته'}</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>`;
      return h.replace(/(<button class="set-row [^"]*" data-action="my-reviews")/, `${row}$1`);
    };
  }
}, 760));

/* =========================================================
   Batch 8 — cancel a purchase request; safe payment as a SIMULATION (no real money, no card fields, this phone only)
   An order walks: 0 the bid / purchase request → 1 seller accepts → 2 buyer pays (held by Souq) → 3 seller delivers
   → 4 buyer confirms → money released. «عندي مشكلة» holds the money for Souq's decision. Before paying, the buyer can cancel.
   «جرّب الدفع الآمن (محاكاة)» in «حسابي» starts a demo order on a sample item, with «أنا المشتري / أنا البائع»
   to play both sides. A real chat acceptance («✅ قبلت سومك…») gets «ادفع بأمان (محاكاة)» under it.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const orders = () => (S.orders ||= {});
  const tell = (lid, text) => { startChat(lid); setTimeout(() => { const o = stack.at(-1); if (o?.type === 'chat') OVR.chat.send(o, text); }, 500); };
  const curOrder = () => stack.findLast?.(o => o.type === 'order') || [...stack].reverse().find(o => o.type === 'order');

  /* 1) cancel a purchase request (until it's paid) */
  const BUY_RE = /^🛒 أبي أشتري بالسعر المطلوب ([\d,]+) ريال$/, BUY_X = 'ألغيت طلب الشراء';
  ACTIONS.buy = d => {
    const l = findL(d.id); if (!l) return;
    if (requireLogin?.('عشان تطلب الشراء')) return;
    if (!S.buyReqs?.[l.id]) return openSheet(`<div class="cf-sh"><div class="cf-ico">🛒</div><h3>تشتري «${esc(l.title)}»؟</h3>
      <p class="sub">بالسعر المطلوب <b class="num">${fmt(l.price)}</b> ر.س (سعر نهائي). نرسل طلب الشراء للبائع في المحادثة، ولما يقبله تدفع بأمان: فلوسك تنحجز عند بوابة الدفع ولا توصل البائع لين تستلم.</p>
      <div class="f-actions"><button class="btn" data-action="close-sheet">إلغاء</button><button class="btn lime grow" data-action="buy-go" data-id="${l.id}">أرسل طلب الشراء</button></div></div>`);
    openSheet(`<h3>طلب الشراء</h3><p class="sub">طلبت تشتري «${esc(l.title)}» بـ <b class="num">${fmt(S.buyReqs[l.id].v)}</b> ر.س. تقدر تلغيه لين ما تدفع.</p>
      <div class="act-list as-pick">
        <button class="set-row" data-action="buy-chat" data-id="${l.id}"><span class="si g">${icon('chat', 'sm')}</span><span class="sb"><b>افتح المحادثة مع البائع</b><span>تابع ردّه وتفاهم معه</span></span></button>
        <button class="set-row danger" data-action="buy-cancel" data-id="${l.id}"><span class="si">${icon('x', 'sm')}</span><span class="sb"><b>إلغاء طلب الشراء</b><span>نبلّغ البائع في المحادثة</span></span></button>
      </div>`);
  };
  ACTIONS['buy-chat'] = d => { closeSheet(true); startChat(+d.id); };
  ACTIONS['buy-cancel'] = d => {
    const l = findL(d.id); if (!l || !S.buyReqs?.[l.id]) return;
    confirmSheet('تلغي طلب الشراء؟', 'ينشال طلبك ونبلّغ البائع في المحادثة. تقدر تطلب مرة ثانية بعدين.', 'إلغاء الطلب', () => {
      delete S.buyReqs[l.id]; save(); haptic(8); toast('ألغيت طلب الشراء');
      stack.filter(o => o.type === 'details').forEach(o => OVR.details.render(o));
      tell(l.id, BUY_X);
    });
  };
  // the seller: a request the buyer cancelled loses its «اقبل» button
  if (typeof offerBarHTML === 'function') {
    const _ob = offerBarHTML;
    offerBarHTML = function (c, m) {
      if (typeof m?.text === 'string' && BUY_RE.test(m.text)) {
        const ms = c?.messages || [], i = ms.indexOf(m);
        if (i >= 0 && ms.slice(i + 1).some(x => x.from === m.from && x.text === BUY_X)) return `<span class="m-offer">${m.from === 'me' ? 'ألغيت هالطلب' : 'ألغى المشتري هالطلب'}</span>`;
      }
      // the buyer: an acceptance from the seller → pay safely (simulation)
      const acc = m?.from === 'them' && typeof m.text === 'string' && m.text.match(/^✅ قبلت (سومك|طلب الشراء) بـ ([\d,]+) ريال/);
      if (acc) {
        const l = findL(c.listingId); if (!l) return _ob.apply(this, arguments);
        const od = Object.values(orders()).find(x => x.convo === c.id && x.v === +acc[2].replace(/,/g, ''));
        return `<button class="btn sm lime m-offer-btn" data-action="${od ? 'order-open' : 'order-from-chat'}" data-id="${od ? od.id : l.id}" data-c="${c.id}" data-v="${acc[2].replace(/,/g, '')}" data-k="${acc[1] === 'سومك' ? 'bid' : 'buy'}">${od ? `${icon('tag', 'xs')} صفحة الطلب` : `${icon('shield', 'xs')} ادفع بأمان (محاكاة)`}</button>`;
      }
      return _ob.apply(this, arguments);
    };
  }

  /* 2) the order */
  const STEPS = ['الطلب', 'القبول', 'الدفع', 'التسليم', 'الاستلام'];
  const newOrder = x => { const id = 'o' + uid(); orders()[id] = { id, t: Date.now(), fee: 0, log: [], ...x }; addLog(orders()[id], x.step === 1 ? (x.kind === 'bid' ? 'البائع قبل السوم' : 'البائع قبل طلب الشراء') : (x.kind === 'bid' ? `قدّم المشتري سوم ${fmt(x.v)} ر.س` : `طلب المشتري الشراء بـ ${fmt(x.v)} ر.س`)); save(); return orders()[id]; };
  function addLog(od, text) { od.log.push({ t: Date.now(), text }); }
  ACTIONS['order-from-chat'] = d => {
    const l = findL(d.id); if (!l) return;
    const od = newOrder({ lid: l.id, convo: d.c, title: l.title, photo: l.photos?.[0] || '', emoji: l.emoji || '', v: +d.v, kind: d.k, step: 1, role: 'buyer', buyer: USER.name, seller: l.seller?.name || 'البائع' });
    push('order', { id: od.id });
  };
  ACTIONS['order-open'] = d => { closeSheet(true); push('order', { id: d.id }); };
  ACTIONS['pay-demo'] = () => openSheet(`<h3>جرّب الدفع الآمن</h3><p class="sub">محاكاة كاملة على سلعة تجريبية: ما فيه دفع حقيقي ولا تنلمس إعلاناتك ومحادثاتك. تقدر تبدّل بين «أنا المشتري» و«أنا البائع» وتضغط كل خطوة بنفسك.</p>
    <div class="act-list as-pick">
      <button class="set-row" data-action="pay-demo-go" data-k="bid"><span class="si g">${icon('hand', 'sm')}</span><span class="sb"><b>سوم مقبول</b><span>تسوم 3,500 على آيفون بـ 3,900، والبائع يقبل، وبعدها تدفع</span></span></button>
      <button class="set-row" data-action="pay-demo-go" data-k="buy"><span class="si g">${icon('shield', 'sm')}</span><span class="sb"><b>شراء مباشر</b><span>تشتري بالسعر النهائي 3,900، والبائع يقبل، وبعدها تدفع</span></span></button>
    </div>`);
  ACTIONS['pay-demo-go'] = d => {
    closeSheet(true);
    const od = newOrder({ demo: true, lid: 0, title: 'آيفون 15 برو 256 جيجا (تجريبي)', emoji: '📱', price: 3900, v: d.k === 'bid' ? 3500 : 3900, kind: d.k, step: 0, role: 'buyer', buyer: USER.name || 'أنت', seller: 'متجر تجريبي' });
    setTimeout(() => push('order', { id: od.id }), 80);
    toast('🧪 بدأت المحاكاة — بدّل لـ «أنا البائع» واقبل الطلب');
  };

  const role = od => od.role || 'buyer';
  // Batch 11: gateway fee 1.5% (paid by the buyer, never refunded), a delivery deadline the buyer picks, a delivery code
  const GW = 0.015, HRS = 36e5, WARN = 5 * HRS, DAY = 864e5;
  const fmt2 = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const feeOf = od => Math.round(od.v * GW * 100) / 100;
  const leftTxt = ms => { if (ms <= 0) return 'انتهت'; const s = Math.floor(ms / 1000), p = n => String(n).padStart(2, '0'), d = Math.floor(s / 86400); return `${d ? d + ' يوم · ' : ''}${p(Math.floor(s % 86400 / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`; };
  const DL = [[24, '24 ساعة'], [48, 'يومين'], [120, '5 أيام'], [168, '7 أيام']];
  const dlName = h => (DL.find(x => x[0] === h) || [0, `${h} ساعة`])[1];
  const notify = (icon_, text, lid) => { S.notifications?.unshift({ id: 'n' + uid(), icon: icon_, text, t: Date.now(), read: false, ...(lid ? { listingId: lid } : {}) }); };
  // the log ends with a closing line once the deal can't move any more
  const noGuarHTML = `<p class="od-warn od-nog">${icon('info', 'xs')} <span><b>تنبيه:</b> سوق ما يضمن حالة السلعة ولا سلامتها. افحصها زين، ولا تعطي كود التسليم إلا بعد ما تعاينها وتتأكد منها.</span></p>`;
  const closedHTML = od => {
    const end = { done: 'انقفلت الصفقة ✓', refunded: 'انقفلت الصفقة', cancelled: 'انقفل الطلب', expired: 'انقفل الطلب' }[od.status];
    return end ? `<li class="od-end"><b>🔒 ${end}</b><span>${timeAgo(od.log.at(-1)?.t || Date.now())} · ما عاد فيه خطوات</span></li>` : '';
  };
  const rateHTML = od => {
    if (od.rated) return `<div class="od-rate done"><div class="od-stars">${[1, 2, 3, 4, 5].map(n => `<span class="${od.rating >= n ? 'on' : ''}">★</span>`).join('')}</div><span>شكراً — قيّمت ${esc(od.seller)}</span>${od.ratingNote ? `<p class="od-rn">«${esc(od.ratingNote)}»</p>` : ''}</div>`;
    const p = ui.odRate?.id === od.id ? ui.odRate : null, v = p?.v || 0;
    return `<div class="od-rate"><div class="od-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-action="od-rate" data-v="${n}" class="${v >= n ? 'on' : ''}" aria-label="${n} من 5">★</button>`).join('')}</div><span>قيّم ${esc(od.seller)}</span>
      ${v ? `<textarea class="input od-rnote" rows="2" maxlength="300" placeholder="ملاحظة عن تعاملك (اختياري)">${esc(p.n || '')}</textarea><button type="button" class="btn lime block" data-action="od-rate-send">أرسل التقييم</button>` : ''}</div>`;
  };
  const stateOf = od => {
    const r = role(od), v = `<b class="num">${fmt(od.v)}</b> ر.س`, what = od.kind === 'bid' ? 'السوم' : 'طلب الشراء';
    if (od.status === 'expired') return ['⌛', 'انتهت مهلة التسليم', 'ما تم التسليم خلال المهلة، فانلغى الطلب تلقائياً ورجع المبلغ للمشتري.' + (r === 'buyer' ? ' رسوم بوابة الدفع غير مستردة.' : ''), []];
    if (od.status === 'cancelled' && od.cancelBy === 'seller') return ['↩️', 'البائع ألغى البيعة', 'رجع المبلغ للمشتري.' + (r === 'buyer' ? ' رسوم بوابة الدفع غير مستردة.' : ''), []];
    if (od.status === 'cancelled' && od.cancelBy === 'buyer') return ['↩️', 'المشتري ألغى الطلب', 'رجع المبلغ للمشتري.' + (r === 'buyer' ? ' رسوم بوابة الدفع غير مستردة.' : ''), []];
    if (od.status === 'cancelled') return ['❌', 'انلغى الطلب', 'المشتري ألغى الطلب قبل الدفع، وما انخصم شي.', []];
    if (od.status === 'rejected') return r === 'buyer'
      ? ['🚫', `البائع رفض ${od.kind === 'bid' ? 'سومك' : what}`, od.kind === 'bid' ? `تقدر تجدّد سومك بسعر أعلى من ${v}.` : 'تقدر تدوّر على إعلان ثاني.', od.kind === 'bid' ? [['od-act', 'rebid', 'جدّد سومك بسعر أعلى', 'lime']] : []]
      : ['🚫', `رفضت ${what}`, 'بلّغنا المشتري، ويقدر يجدّد سومه بسعر أعلى.', []];
    if (od.status === 'refunded') return ['↩️', 'رجع المبلغ للمشتري', `فريق سوق راجع البلاغ ورجّع ${v} للمشتري.`, []];
    if (od.status === 'dispute') return ['🛟', 'فيه بلاغ على الطلب', `المبلغ ${v} محجوز عند بوابة الدفع لين يطلع القرار. فريق سوق يراجع خلال 24 ساعة ويتواصل مع الطرفين.`,
      od.demo ? [['od-act', 'refund', 'قرار سوق: رجّع المبلغ', ''], ['od-act', 'release', 'قرار سوق: حوّل للبائع', 'lime']] : []];
    const S0 = {
      buyer: [
        od.counter
          ? ['💬', 'البائع رد بعرض مضاد', `البائع يبيعها لك بـ <b class="num">${fmt(od.counter)}</b> ر.س بدل سومك ${v}.`, [['od-act', 'counter-no', 'رفض', 'od-no'], ['od-act', 'counter-ok', `اقبل ${fmt(od.counter)} ر.س`, 'lime']]]
          : ['⏳', 'بانتظار رد البائع', `أرسلت ${what} ${v}. لما يقبله البائع تقدر تدفع بأمان.`, [['od-act', 'cancel', 'إلغاء الطلب', '']]],
        ['✅', `البائع قبل ${od.kind === 'bid' ? 'سومك' : what} — ادفع بأمان`, 'فلوسك تنحجز عند بوابة الدفع، وما توصل البائع إلا لما تعطيه كود التسليم.', [['od-act', 'cancel', 'إلغاء', ''], ['od-pay', '', `ادفع بأمان ${fmt2(od.v + feeOf(od))} ر.س`, 'lime']]],
        ['🔒', 'دفعت ✓ — المبلغ محجوز عند بوابة الدفع', 'عاين السلعة، وإذا كانت مناسبة لك أعطِ البائع كود التسليم.', [], 'إذا ما تم التسليم خلال المهلة، ينلغي الطلب ويرجع لك المبلغ تلقائياً.'],
        ['📦', 'البائع يقول إنه سلّمك', 'عاين السلعة زين. إذا كل شي تمام أكّد الاستلام ويتحول المبلغ للبائع.', [['od-act', 'confirm', 'استلمت وكل شي تمام', 'lime']]],
        ['🎉', 'تمت الصفقة ✓', `تحوّل ${v} للبائع. مبروك عليك!`, []],
      ],
      seller: [
        od.counter
          ? ['⏳', 'أرسلت عرض مضاد', `عرضت <b class="num">${fmt(od.counter)}</b> ر.س. ننتظر رد المشتري.`, []]
          : ['🔔', od.kind === 'bid' ? 'وصلك سوم' : 'وصلك طلب شراء', `${esc(od.buyer)} ${od.kind === 'bid' ? 'يسوم' : 'يبي يشتري'} بـ ${v}.`, od.kind === 'bid'
            ? [['od-act', 'reject', 'رفض', 'od-no'], ['od-act', 'counter', 'عرض مضاد', ''], ['od-act', 'accept', 'قبول السوم', 'lime']]
            : [['od-act', 'reject', 'رفض', 'od-no'], ['od-act', 'accept', 'اقبل طلب الشراء', 'lime']]],
        ['⏳', 'قبلت — بانتظار دفع المشتري', 'لا تسلّم السلعة قبل ما يوصلك إشعار إن المشتري دفع.', []],
        ['🔒', 'المشتري دفع — المبلغ محجوز', 'سلّم السلعة، وإذا كانت مناسبة للمشتري اطلب منه كود التسليم. لما تكتبه يتحول لك المبلغ تلقائياً.', []],
        ['⏳', 'بانتظار تأكيد المشتري', 'المشتري يعاين السلعة. إذا ما أكّد ولا بلّغ عن مشكلة خلال 48 ساعة، يتحول لك المبلغ.', []],
        ['💰', 'وصلك المبلغ ✓', `تحوّل لك ${v}${od.demo ? ' (محاكاة)' : ''}.`, []],
      ],
    };
    return S0[r][od.step];
  };
  const stepperHTML = od => {
    const cur = od.status === 'done' ? 5 : od.step + 1, bad = ['cancelled', 'rejected', 'refunded', 'dispute'].includes(od.status);
    return `<ol class="od-steps">${STEPS.map((t, i) => `<li class="${i < cur ? 'ok' : i === cur ? (bad ? 'bad' : 'on') : ''}"><span>${i < cur ? icon('check', 'xs') : i + 1}</span><b>${i === 0 ? (od.kind === 'bid' ? 'السوم' : 'طلب الشراء') : t}</b></li>`).join('')}</ol>`;
  };
  OVR.order = {
    render(o) {
      const od = orders()[o.data.id];
      if (!od) { o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>الطلب</h2></div><div class="empty">الطلب مو موجود</div>`; return; }
      const [ico, title, text, acts, note] = stateOf(od), m = { mada: 'مدى', apple: 'Apple Pay', card: 'بطاقة ائتمانية' };
      const live2 = !od.status && od.step === 2; // paid, waiting for the delivery code
      const safety = `<div class="safety"><div class="sf-h">${icon('shield', 'sm')} <b>كيف يحميك الدفع الآمن؟</b></div><ul><li>المبلغ ينحجز عند بوابة الدفع، وما يوصل البائع إلا بكود التسليم</li><li>لا تعطي كود التسليم إلا بعد ما تعاين السلعة وتتأكد منها</li><li>لا تحوّل أي مبلغ ولا تشارك بيانات بطاقتك برا التطبيق</li></ul></div>`;
      o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="رجوع">${icon('back', 'sm')}</button><h2>${od.kind === 'bid' ? (od.step >= 1 || od.status === 'done' ? 'سوم مقبول' : 'صفقة سوم') : 'شراء مباشر'}</h2><button class="ibtn od-flag ${od.reports?.length ? 'on' : ''}" data-action="od-report" aria-label="بلاغ عن ${role(od) === 'buyer' ? 'البائع' : 'المشتري'}">${icon('flag', 'sm')}</button></div>
        <div class="scroll"><div class="d-body od">
          <div class="od-demo">🧪 محاكاة — ما فيه دفع حقيقي ولا ينخصم أي مبلغ</div>
          ${od.demo ? `<div class="od-role">${segHTML('odRole', [['buyer', 'أنا المشتري'], ['seller', 'أنا البائع']], role(od), 'od-role')}</div>` : ''}
          <button class="od-item" ${od.lid ? `data-action="open" data-id="${od.lid}"` : 'disabled'}>${od.photo ? `<img src="${od.photo}" alt="">` : `<span class="od-em">${od.emoji || '🏷️'}</span>`}
            <span class="od-ib"><b>${esc(od.title)}</b><span>${od.kind === 'bid' ? `سوم مقبول · السعر المطلوب <span class="num">${fmt(od.price || od.v)}</span>` : 'شراء بالسعر النهائي'}</span></span>
            <b class="od-v num">${fmt(od.v)} <small>ر.س</small></b></button>
          ${stepperHTML(od)}
          <div class="od-state ${od.status || ''}"><div class="od-ico">${ico}</div><h3>${title}</h3><p>${text}</p>
            ${live2 && od.deadline ? `<p class="od-clock ${od.deadline - Date.now() < WARN ? 'soon' : ''}">${icon('clock', 'xs')} باقي على مهلة التسليم <b class="num od-cd" data-dl="${od.deadline}">${leftTxt(od.deadline - Date.now())}</b></p>` : ''}
            ${live2 && role(od) === 'seller' && od.deadline && od.deadline - Date.now() < WARN ? `<p class="od-warn">${icon('info', 'xs')} المهلة قربت تخلص. إذا ما تم التسليم قبلها، ينلغي الطلب ويرجع المبلغ للمشتري.</p>` : ''}
            ${!od.status && od.step === 1 && role(od) === 'buyer' ? noGuarHTML : ''}
            ${live2 && role(od) === 'buyer' && od.code ? `<div class="od-code"><span>كود التسليم</span><b class="num" dir="ltr">${od.code}</b><small>أعطه البائع بس لما تعاين السلعة وتتأكد إنها مناسبة لك</small></div>` : ''}
            ${live2 && role(od) === 'seller' ? `<form class="od-codef" data-form="od-code" novalidate><input class="input num" name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="4" placeholder="كود التسليم من المشتري" aria-label="كود التسليم من المشتري"><button class="btn lime">تأكيد</button></form>${od.demo ? `<p class="od-note">🧪 للتجربة فقط — الكود عند «أنا المشتري»: <b class="num">${od.code}</b></p>` : ''}` : ''}
            ${acts.length ? `<div class="f-actions od-acts">${acts.map(([a, k, t, c]) => `<button class="btn ${c} ${acts.length === 1 || c ? 'grow' : ''}" data-action="${a}" data-k="${k}">${t}</button>`).join('')}</div>` : ''}
            ${note ? `<p class="od-note">${icon('clock', 'xs')} ${note}</p>` : ''}
            ${live2 && role(od) === 'seller' ? `<button type="button" class="od-cx" data-action="od-act" data-k="seller-cancel">إلغاء البيعة</button>` : ''}
            ${live2 && role(od) === 'buyer' ? `<button type="button" class="od-cx" data-action="od-act" data-k="buyer-cancel">إلغاء الطلب</button>` : ''}
            ${od.status === 'done' && role(od) === 'buyer' ? rateHTML(od) : ''}
            <button type="button" class="od-share" data-action="od-share">${icon('share', 'xs')} مشاركة</button>
          </div>
          ${!od.status && od.step === 1 && role(od) === 'buyer' ? safety : ''}
          <div class="d-sec"><h3>${role(od) === 'seller' ? 'ملخص البيعة' : 'ملخص الدفع'}</h3><div class="specs">
            <div class="spec"><span>${od.kind === 'bid' ? 'السوم' : 'السعر'}</span><b class="num">${od.prevV ? `<s class="od-old">${fmt(od.prevV)}</s> ` : ''}${fmt(od.v)} ر.س</b></div>
            ${role(od) === 'seller' ? `<div class="spec"><span>يوصلك</span><b class="num">${fmt(od.v)} ر.س</b></div>` // the gateway fee is the buyer's — never shown to the seller
            : `<div class="spec"><span class="od-fee">رسوم بوابة الدفع <small>(غير مستردة)</small> <button type="button" class="od-i" data-action="od-fee-info" aria-label="تفاصيل رسوم بوابة الدفع">!</button></span><b class="num">${fmt2(feeOf(od))} ر.س</b></div>
            <div class="spec"><span>الإجمالي</span><b class="num">${fmt2(od.v + feeOf(od))} ر.س</b></div>`}
            ${od.method ? `<div class="spec"><span>طريقة الدفع</span><b>${m[od.method] || od.method}</b></div>` : ''}
            ${od.deadlineH ? `<div class="spec"><span>مهلة التسليم</span><b>${dlName(od.deadlineH)}</b></div>` : ''}
            <div class="spec"><span>البائع</span><b>${esc(od.seller)}</b></div><div class="spec"><span>المشتري</span><b>${esc(od.buyer)}</b></div>
          </div></div>
          <div class="d-sec"><h3>سجل الطلب</h3><ol class="od-log">${od.log.map(x => `<li><b>${esc(x.text)}</b><span>${timeAgo(x.t)}</span></li>`).join('')}${closedHTML(od)}</ol></div>
          ${!od.status && od.step === 1 && role(od) === 'buyer' ? '' : safety}
          <div style="height:40px"></div>
        </div></div>`;
      layoutSegs(o.el);
    },
  };
  const rerender = () => { const o = curOrder(); if (o) { const y = $('.scroll', o.el)?.scrollTop || 0; OVR.order.render(o); const s = $('.scroll', o.el); if (s) s.scrollTop = y; } };
  ACTIONS['od-role'] = d => { const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return; od.role = d.v; save(); haptic(5); rerender(); };
  ACTIONS['od-act'] = d => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    const go = (patch, log, msg) => { Object.assign(od, patch); addLog(od, log); save(); haptic(10); rerender(); if (msg) toast(msg); };
    const k = d.k;
    // accepting: a gentle note on Souq's 1% first (an explanation — nothing is deducted here)
    if (k === 'accept') {
      const c = Math.ceil(od.v * 0.01);
      return openSheet(`<div class="od-trust"><div class="od-trust-ic">${icon('shield', 'sm')}</div><h3>قبل ما تقبل، معلومة صغيرة 🤍</h3>
        <p class="sub">عمولة سوق <b class="num">1%</b> بس، ومبنية على الثقة بيننا: نحمي فلوسك وفلوس المشتري لين تتم الصفقة.</p>
        <div class="specs od-sum"><div class="spec"><span>${od.kind === 'bid' ? 'السوم' : 'السعر'}</span><b class="num">${fmt(od.v)} ر.س</b></div><div class="spec"><span>عمولة سوق (1%)</span><b class="num">− ${fmt(c)} ر.س</b></div><div class="spec tot"><span>صافي لك</span><b class="num">${fmt(od.v - c)} ر.س</b></div></div>
        <p class="f-note">${icon('info', 'xs')} هذا توضيح بس، وما ينخصم منك شي الحين.</p>
        <div class="f-actions"><button class="btn" data-action="close-sheet">تراجع</button><button class="btn lime grow" data-action="od-act" data-k="accept-go">${od.kind === 'bid' ? 'قبول السوم' : 'قبول الطلب'}</button></div></div>`);
    }
    if (k === 'accept-go') { closeSheet(true); return go({ step: 1 }, od.kind === 'bid' ? 'البائع قبل السوم' : 'البائع قبل طلب الشراء', od.demo ? '✅ قبلت — بدّل لـ «أنا المشتري» وادفع' : '✅ قبلت'); }
    if (k === 'reject') return confirmSheet(od.kind === 'bid' ? 'ترفض السوم؟' : 'ترفض الطلب؟', 'نبلّغ المشتري، ويقدر يجدّد سومه بسعر أعلى.', 'رفض', () => {
      notify('🚫', `${od.demo ? '🧪 ' : ''}البائع رفض ${od.kind === 'bid' ? 'سومك' : 'طلبك'} على «${od.title}» — تقدر تجدّده بسعر أعلى`, od.lid);
      go({ status: 'rejected', counter: undefined }, od.kind === 'bid' ? 'البائع رفض السوم' : 'البائع رفض الطلب', od.demo ? '🚫 رفضت — بدّل لـ «أنا المشتري» وجدّد السوم' : 'رفضت — بلّغنا المشتري');
    });
    if (k === 'counter') return openSheet(`<h3>عرض مضاد</h3><p class="sub">المشتري سام بـ <b class="num">${fmt(od.v)}</b> ر.س. اكتب السعر اللي تبيع فيه.</p>
      <form data-form="od-counter" novalidate><div class="comm-in"><input class="input num" name="v" type="number" inputmode="numeric" min="${od.v + 1}" value="${od.price && od.price > od.v ? od.price : od.v + 1}" aria-label="سعرك"><span>ر.س</span></div>
      <button class="btn lime block big">أرسل العرض</button></form>`);
    if (k === 'counter-ok') return go({ prevV: od.v, v: od.counter, counter: undefined, step: 1 }, `المشتري قبل العرض المضاد ${fmt(od.counter)} ر.س`, od.demo ? '✅ قبلت العرض — ادفع بأمان' : '✅ قبلت العرض');
    if (k === 'counter-no') return go({ counter: undefined }, 'المشتري رفض العرض المضاد', 'رفضت العرض — سومك باقي عند البائع');
    if (k === 'rebid') return openSheet(`<h3>جدّد سومك</h3><p class="sub">سومك السابق <b class="num">${fmt(od.v)}</b> ر.س. السوم الجديد لازم يكون أعلى منه.</p>
      <form data-form="od-rebid" novalidate><div class="comm-in"><input class="input num" name="v" type="number" inputmode="numeric" min="${od.v + 1}" value="" placeholder="أعلى من ${fmt(od.v)}" aria-label="سومك الجديد"><span>ر.س</span></div>
      <button class="btn lime block big">أرسل السوم الجديد</button></form>`);
    if (k === 'seller-cancel') return confirmSheet('تلغي البيعة؟', 'يرجع المبلغ للمشتري. انتبه: الإلغاء المتكرر يضعف تقييم حسابك.', 'إلغاء البيعة', () => {
      notify('↩️', `${od.demo ? '🧪 ' : ''}البائع ألغى بيعة «${od.title}» ورجع لك المبلغ`, od.lid);
      go({ status: 'cancelled', cancelBy: 'seller' }, 'البائع ألغى البيعة — رجع المبلغ للمشتري', 'ألغيت البيعة');
    });
    // the buyer, after paying and before the delivery code: the price comes back, the gateway fee does not
    if (k === 'buyer-cancel') return confirmSheet('تلغي الطلب؟', `يرجع لك <b class="num">${fmt(od.v)}</b> ر.س. رسوم بوابة الدفع <b class="num">${fmt2(feeOf(od))}</b> ر.س غير مستردة. انتبه: كثرة الإلغاءات تأثر على تقييم حسابك.`, 'إلغاء الطلب', () => {
      notify('↩️', `${od.demo ? '🧪 ' : ''}المشتري ألغى طلب «${od.title}»`, od.lid);
      go({ status: 'cancelled', cancelBy: 'buyer' }, 'المشتري ألغى الطلب — رجع له المبلغ بدون رسوم البوابة', 'ألغيت الطلب');
    });
    if (k === 'cancel') return confirmSheet('تلغي الطلب؟', 'ما انخصم منك شي، ونبلّغ البائع.', 'إلغاء الطلب', () => go({ status: 'cancelled' }, 'المشتري ألغى الطلب', 'انلغى الطلب'));
    if (k === 'deliver') return go({ step: 3 }, 'البائع سلّم السلعة', od.demo ? '📦 سلّمت — بدّل لـ «أنا المشتري» وأكّد الاستلام' : '📦 بلّغنا المشتري');
    if (k === 'confirm') return confirmSheet('استلمت السلعة وكل شي تمام؟', `بعد التأكيد يتحول ${fmt(od.v)} ر.س للبائع، وما تقدر تتراجع.`, 'أكّد الاستلام', () => go({ step: 4, status: 'done' }, 'المشتري أكّد الاستلام وتحوّل المبلغ للبائع', '🎉 تمت الصفقة'), false);
    if (k === 'problem') return confirmSheet('عندك مشكلة في الطلب؟', 'المبلغ يبقى محجوز عند بوابة الدفع، وفريق سوق يراجع البلاغ خلال 24 ساعة ويتواصل مع الطرفين.', 'بلّغ عن مشكلة', () => go({ status: 'dispute' }, 'المشتري بلّغ عن مشكلة — المبلغ محجوز', '🛟 وصلنا بلاغك'));
    if (k === 'refund') return go({ status: 'refunded' }, 'قرار سوق: رجع المبلغ للمشتري', '↩️ رجع المبلغ للمشتري');
    if (k === 'release') return go({ status: 'done', step: 4 }, 'قرار سوق: تحوّل المبلغ للبائع', '💰 تحوّل المبلغ للبائع');
  };
  // stars pick a rating; an optional note; «أرسل التقييم» locks it
  ACTIONS['od-rate'] = d => { const o = curOrder(), od = o && orders()[o.data.id]; if (!od || od.rated) return; const n = $('.od-rnote', o.el)?.value || ''; ui.odRate = { id: od.id, v: +d.v, n }; haptic(6); rerender(); setTimeout(() => $('.od-rnote', o.el)?.focus({ preventScroll: true }), 50); };
  ACTIONS['od-rate-send'] = () => {
    const o = curOrder(), od = o && orders()[o.data.id], p = ui.odRate; if (!od || od.rated || p?.id !== od.id || !p.v) return;
    const note = ($('.od-rnote', o.el)?.value || '').trim().slice(0, 300);
    Object.assign(od, { rating: p.v, ratingNote: note, rated: true }); ui.odRate = null;
    addLog(od, `المشتري قيّم ${od.seller} ${'★'.repeat(p.v)}`); save(); haptic(12); rerender(); toast('شكراً، وصل تقييمك');
  };

  /* 3) the payment sheet: methods are buttons only — no card number, nothing sensitive is typed */
  ACTIONS['od-pay'] = () => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    ui.odPay = ui.odPay || od.method || 'mada'; ui.odDl = ui.odDl || od.deadlineH || 24;
    const m = [['mada', 'مدى', 'money'], ['apple', 'Apple Pay', 'mobile'], ['card', 'بطاقة ائتمانية', 'money']], tot = fmt2(od.v + feeOf(od));
    openSheet(`<h3>الدفع الآمن</h3><p class="sub">🧪 محاكاة — ما ينخصم أي مبلغ، وما نطلب منك أي بيانات بطاقة.</p>
      <div class="specs od-sum"><div class="spec"><span>${esc(od.title)}</span><b class="num">${fmt(od.v)} ر.س</b></div><div class="spec"><span class="od-fee">رسوم بوابة الدفع <small>(غير مستردة)</small> <button type="button" class="od-i" data-action="od-fee-info" data-from="pay" aria-label="تفاصيل رسوم بوابة الدفع">!</button></span><b class="num">${fmt2(feeOf(od))} ر.س</b></div><div class="spec tot"><span>الإجمالي</span><b class="num">${tot} ر.س</b></div></div>
      <p class="ps-lab">مهلة التسليم</p>
      <div class="od-dls">${DL.map(([h, t]) => `<button type="button" class="od-dl ${ui.odDl === h ? 'on' : ''}" data-action="od-dl" data-v="${h}">${t}</button>`).join('')}</div>
      <p class="f-note od-dl-note">إذا ما تم التسليم خلال المهلة، ينلغي الطلب تلقائياً ويرجع لك المبلغ. بينكم شحن؟ اختر مهلة أطول.</p>
      <ul class="od-ship">
        <li>${icon('shield', 'xs')} اطلب من البائع رقم تتبع الشحنة، وتابعها من موقع شركة الشحن نفسها</li>
        <li>${icon('shield', 'xs')} لا تعطي كود التسليم قبل ما توصلك السلعة وتعاينها</li>
        <li>${icon('shield', 'xs')} لا تحوّل أي مبلغ خارج التطبيق، ولا تضغط روابط شحن تجيك برسالة</li>
      </ul>
      <p class="ps-lab">طريقة الدفع</p>
      <div class="od-methods">${m.map(([k, t, e]) => `<button type="button" class="od-m ${ui.odPay === k ? 'on' : ''}" data-action="od-m" data-v="${k}"><span>${icon(e, 'sm')}</span><b>${t}</b></button>`).join('')}</div>
      ${noGuarHTML}
      <button class="btn lime block big" data-action="od-pay-go" id="odPayGo">ادفع ${tot} ر.س (محاكاة)</button>`);
  };
  ACTIONS['od-m'] = d => { ui.odPay = d.v; $$('#sheet-root .od-m').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); haptic(4); };
  ACTIONS['od-dl'] = d => { ui.odDl = +d.v; $$('#sheet-root .od-dl').forEach(b => b.classList.toggle('on', +b.dataset.v === ui.odDl)); haptic(4); };
  ACTIONS['od-fee-info'] = d => {
    feeInfo(d);
    // opened from the payment sheet: any way out (button, drag, backdrop, back) returns to the payment sheet
    // (another sheet opened in its place → the fee sheet is gone → stay there)
    if (d.from === 'pay') sheetCleanup = () => setTimeout(() => { const r = $('#sheet-root'); if (!r.innerHTML || $('.fee-sh', r)) ACTIONS['od-pay'](); }, 0);
  };
  const feeInfo = d => openSheet(`<h3 class="fee-sh">رسوم بوابة الدفع</h3>
    <p class="sub">رسوم <b class="num">1.5%</b> تروح لشركة الدفع مقابل معالجة العملية، ويدفعها المشتري مع المبلغ.</p>
    <p class="od-warn">${icon('info', 'xs')} هذي الرسوم <b>غير مستردة في كل الأحوال</b>، حتى لو انلغى الطلب أو رجع لك المبلغ.</p>
    <div class="safety"><div class="sf-h">${icon('shield', 'sm')} <b>نصائح الأمان</b></div><ul><li>ادفع من داخل التطبيق بس، ولا تحوّل لأي حساب</li><li>لا تعطي كود التسليم إلا بعد ما تعاين السلعة</li><li>اختر مهلة تسليم تكفي للشحن إذا بينكم شحن</li></ul></div>
    <button class="btn block big" data-action="close-sheet" style="margin-top:12px">${d.from === 'pay' ? 'رجوع للدفع' : 'فهمت'}</button>`);
  ACTIONS['od-pay-go'] = () => {
    const o = curOrder(), od = o && orders()[o.data.id], b = $('#odPayGo'); if (!od || !b || b.disabled) return;
    b.disabled = true; b.innerHTML = '<span class="od-spin"></span> جاري الدفع…';
    setTimeout(() => {
      closeSheet(true);
      od.method = ui.odPay; od.fee = feeOf(od); od.deadlineH = ui.odDl || 24; od.deadline = Date.now() + od.deadlineH * HRS; od.warned = false;
      od.code = String(1000 + Math.floor(Math.random() * 9000)); od.step = 2;
      addLog(od, `دفع المشتري ${fmt2(od.v + od.fee)} ر.س (${{ mada: 'مدى', apple: 'Apple Pay', card: 'بطاقة' }[od.method]}) — المبلغ محجوز عند بوابة الدفع، ومهلة التسليم ${dlName(od.deadlineH)}`); save(); haptic(14);
      ui.odPay = null; ui.odDl = null;
      rerender(); toast(od.demo ? '🔒 تم الدفع — عندك كود التسليم، بدّل لـ «أنا البائع» واكتبه' : '🔒 تم الدفع والمبلغ محجوز عند بوابة الدفع');
    }, 1300);
  };

  /* Batch 11: counter offer, a higher bid after a refusal, the delivery code, share, the delivery deadline */
  EXTRA_FORMS['od-counter'] = f => {
    const o = curOrder(), od = o && orders()[o.data.id], v = Math.round(+f.v.value); if (!od) return;
    if (!(v > od.v)) { f.v.focus(); return toast(`العرض لازم يكون أعلى من السوم ${fmt(od.v)} ر.س`); }
    closeSheet(true); od.counter = v; addLog(od, `البائع قدّم عرض مضاد ${fmt(v)} ر.س`);
    notify('💬', `${od.demo ? '🧪 ' : ''}البائع رد على سومك في «${od.title}» بعرض ${fmt(v)} ر.س`, od.lid); save(); haptic(10); rerender();
    toast(od.demo ? '💬 أرسلت العرض — بدّل لـ «أنا المشتري» ورد عليه' : '💬 أرسلنا عرضك للمشتري');
  };
  EXTRA_FORMS['od-rebid'] = f => {
    const o = curOrder(), od = o && orders()[o.data.id], v = Math.round(+f.v.value); if (!od) return;
    if (!(v > od.v)) { f.v.focus(); return toast(`لازم يكون أعلى من سومك السابق ${fmt(od.v)} ر.س`); }
    closeSheet(true); const old = od.v;
    Object.assign(od, { prevV: old, v, status: undefined, counter: undefined, step: 0 }); addLog(od, `المشتري جدّد سومه بـ ${fmt(v)} ر.س`);
    // the new bid shows in «السوم» above the comments of the ad (the struck-through old one beside it)
    if (od.lid && findL(od.lid)) { const t = Date.now(); (S.bids ||= {})[od.lid] = { v, t, exp: t + DAY, renewed: true, prev: old, title: od.title }; stack.filter(x => x.type === 'details').forEach(x => OVR.details.render(x)); }
    save(); haptic(10); rerender(); toast(od.demo ? '🤝 جدّدت سومك — بدّل لـ «أنا البائع» ورد عليه' : '🤝 جدّدنا سومك');
  };
  EXTRA_FORMS['od-code'] = f => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    const c = String(f.c.value).replace(/[^\d]/g, '');
    if (c !== od.code) { f.c.select?.(); haptic(20); return toast('الكود غير صحيح — تأكد منه مع المشتري'); }
    Object.assign(od, { step: 4, status: 'done' }); addLog(od, 'البائع أدخل كود التسليم — تحوّل المبلغ للبائع'); save(); haptic(16); rerender();
    openSheet(`<div class="sold-sh"><div class="sold-hero">🎉</div><h3>مبروك البيع!</h3><p class="sub">تحوّل لك <b class="num">${fmt(od.v)}</b> ر.س${od.demo ? ' (محاكاة)' : ''}. الله يبارك لك فيه.</p>
      ${typeof commBoxHTML === 'function' ? commBoxHTML(od.v) : ''}
      <button class="btn lime block big" data-action="close-sheet" style="margin-top:12px">تم</button></div>`);
  };
  /* report the other side of the deal — same look as the ad/seller report, with several photos and a note.
     Souq guarantees nothing here: reports are gathered on that account and reviewed. Real deals also go to the
     server's reports (as a report on that user, like any seller report); the demo deal stays on this phone. */
  const OD_REASONS = [
    ['notmatch', '📦', 'السلعة ما تطابق الوصف', 'الحالة أو المواصفات أو الصور غير اللي في الإعلان'],
    ['defect', '🔧', 'عيب مخفي أو السلعة تالفة', 'عطل أو كسر ما ذكره البائع'],
    ['outside', '💸', 'طلب الدفع أو التواصل خارج التطبيق', 'تحويل مباشر، رابط دفع، أو رقم حساب'],
    ['noshow', '⏰', 'ما سلّم أو ما حضر للموعد', 'تأخير أو اختفاء بعد الاتفاق'],
    ['scam', '🚫', 'احتيال أو نصب', 'بيانات مزيفة أو محاولة خداع'],
    ['abuse', '🤬', 'تعامل مسيء', 'ألفاظ أو تهديد أو إزعاج'],
    ['other', '💬', 'سبب آخر', ''],
  ];
  let odPh = [];
  const odPhDraw = () => {
    const box = $('#sheet-root .prob-ph'); if (!box) return;
    $('.prob-list', box)?.remove();
    if (odPh.length) box.insertAdjacentHTML('afterbegin', `<div class="prob-list hs">${odPh.map((img, i) => `<div class="prob-thumb"><img alt="" src="${img}"><button type="button" class="sh-x" data-action="od-rep-x" data-i="${i}" aria-label="شيل الصورة">${icon('x', 'sm')}</button></div>`).join('')}</div>`);
    const s = $('.prob-add span', box); if (s) s.textContent = odPh.length ? `أضف صور (${odPh.length} من 6)` : 'أرفق صور (اختياري)';
  };
  ACTIONS['od-report'] = () => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    const who = role(od) === 'buyer' ? od.seller : od.buyer, whoK = role(od) === 'buyer' ? 'البائع' : 'المشتري';
    odPh = [];
    openSheet(`<h3>الإبلاغ عن ${whoK}</h3><p class="sub">${esc(who)} · بلاغك سري، وما يعرف مين بلّغ</p>
      <p class="od-warn">${icon('info', 'xs')} <span>سوق يجمع البلاغات على الحساب ويراجعها. البلاغ ما يوقف الصفقة ولا يضمن استرجاع المبلغ.</span></p>
      <form data-form="od-report" novalidate>
        <div class="opts">${OD_REASONS.map(([k, e, t, s]) => `<label class="opt radio"><input type="radio" name="r" value="${k}" required><span class="e">${e}</span><span><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span><span class="dot-r"></span></label>`).join('')}</div>
        <textarea class="input" name="note" rows="3" maxlength="1000" placeholder="اكتب وش صار (اختياري)" style="margin-top:10px"></textarea>
        <div class="prob-ph"><label class="btn block prob-add">${icon('camera', 'sm')} <span>أرفق صور (اختياري)</span><input type="file" accept="image/*" multiple hidden></label></div>
        <button class="btn danger block" style="margin-top:12px">${icon('flag', 'sm')} إرسال البلاغ</button>
      </form>`, {
      onMount: sh => {
        $('form', sh).addEventListener('change', e => { if (e.target.name !== 'r') return; const n = $('form', sh).note, must = e.target.value === 'other'; n.placeholder = must ? 'اكتب السبب (مطلوب)' : 'اكتب وش صار (اختياري)'; n.classList.remove('must'); });
        const inp = $('.prob-add input', sh);
        inp?.addEventListener('change', async () => {
          const files = [...(inp.files || [])].filter(f => f.type.startsWith('image/')); inp.value = '';
          for (const f of files) { if (odPh.length >= 6) { toast('الحد 6 صور'); break; } try { odPh.push(await shrinkImage(f, 1200)); } catch { toast('تعذّر قراءة صورة'); } }
          odPhDraw();
        });
      },
    });
  };
  ACTIONS['od-rep-x'] = d => { odPh.splice(+d.i || 0, 1); odPhDraw(); };
  EXTRA_FORMS['od-report'] = f => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    const r = new FormData(f).get('r'), note = String(f.note.value || '').trim();
    if (!r) return toast('اختر سبب البلاغ');
    if (r === 'other' && !note) { f.note.classList.add('must'); f.note.focus(); return toast('اكتب سبب البلاغ'); }
    const who = role(od) === 'buyer' ? od.seller : od.buyer, name = (OD_REASONS.find(x => x[0] === r) || [])[2] || r;
    (od.reports ||= []).push({ by: role(od), who, reason: r, note, photos: odPh, t: Date.now() }); odPh = [];
    // a real deal: also into the reports list (sent to the server like any report on a user; shown in «بلاغاتي»)
    if (!od.demo) (S.reports ||= []).push({ seller: who, reason: name, note: `صفقة «${od.title}»${note ? ' — ' + note : ''}`, t: Date.now(), order: od.id });
    addLog(od, `بلّغت عن ${role(od) === 'buyer' ? 'البائع' : 'المشتري'}: ${name}`);
    save(); closeSheet(true); haptic(12); rerender();
    toast('🛡️ وصلنا بلاغك وبنراجعه');
  };
  ACTIONS['od-share'] = () => {
    const o = curOrder(), od = o && orders()[o.data.id]; if (!od) return;
    const [, title] = stateOf(od), l = od.lid && findL(od.lid);
    const url = l && typeof listingUrl === 'function' ? listingUrl(l) : `${location.origin}${location.pathname}`;
    const text = `«${od.title}» — ${title.replace(/<[^>]+>/g, '')} عبر الدفع الآمن في سوق`;
    if (typeof souqShareSheet === 'function') return souqShareSheet({ head: 'مشاركة خطوة الطلب', title: od.title, text, url });
    navigator.share?.({ title: od.title, text, url }).catch(() => { });
  };
  // the deadline: a live countdown, a reminder to the seller 5 hours before, an automatic cancel when it ends
  setInterval(() => {
    $$('.od-cd[data-dl]').forEach(e => { const ms = +e.dataset.dl - Date.now(); e.textContent = leftTxt(ms); e.closest('.od-clock')?.classList.toggle('soon', ms < WARN); });
    let changed = false;
    Object.values(orders()).forEach(od => {
      if (od.status || od.step !== 2 || !od.deadline) return;
      const ms = od.deadline - Date.now();
      if (ms <= 0) { od.status = 'expired'; addLog(od, 'انتهت مهلة التسليم — انلغى الطلب ورجع المبلغ للمشتري'); notify('⌛', `انتهت مهلة تسليم «${od.title}» — انلغى الطلب ورجع المبلغ للمشتري`, od.lid); changed = true; }
      else if (ms < WARN && !od.warned) { od.warned = true; notify('⏰', `باقي أقل من 5 ساعات على مهلة تسليم «${od.title}». سلّم السلعة قبلها وإلا ينلغي الطلب`, od.lid); changed = true; }
    });
    if (changed) { save(); rerender(); }
  }, 1000);

  /* 4) entry points: «حسابي» (demo + list), «سوماتي» lists the orders */
  if (typeof profileMenuHTML === 'function') {
    const _pm = profileMenuHTML;
    profileMenuHTML = function () {
      const row = `<button class="set-row" data-action="pay-demo"><span class="si g">${icon('shield', 'sm')}</span><span class="sb"><b>جرّب الدفع الآمن (محاكاة)</b><span>شوف خطوات السوم المقبول والشراء المباشر كاملة</span></span><span class="chev">${icon('chevL', 'xs')}</span></button>`;
      return _pm.apply(this, arguments).replace(/(<button class="set-row [^"]*" data-action="my-reviews")/, `${row}$1`);
    };
  }
  const _mb = ACTIONS['my-bids'];
  ACTIONS['my-bids'] = d => {
    const r = _mb(d), ods = Object.values(orders()).sort((a, b) => b.t - a.t), body = $('#sheet-root .sheet-body');
    if (body) {
      body.querySelectorAll('.mb-row').forEach(row => { const b = row.querySelector('.mb-main'), id = b && +b.dataset.id; if (S.buyReqs?.[id] && row.querySelector('.bid-st.buy') && !row.querySelector('[data-action="buy-cancel"]')) row.insertAdjacentHTML('beforeend', `<div class="bid-acts"><button class="btn sm mb-x" data-action="buy-cancel" data-id="${id}">${icon('x', 'xs')} إلغاء طلب الشراء</button></div>`); });
      if (ods.length) $('h3', body).insertAdjacentHTML('afterend', `<p class="ps-lab">صفقاتي</p><div class="mb-list od-list">${ods.map(od => {
        const st = od.status === 'done' ? 'تمت' : od.status === 'dispute' ? 'فيه بلاغ' : od.status === 'cancelled' ? 'ملغي' : od.status === 'rejected' ? 'مرفوض' : od.status === 'refunded' ? 'مسترجع' : od.status === 'expired' ? 'انتهت المهلة' : od.counter ? 'عرض مضاد' : ['بانتظار القبول', 'بانتظار الدفع', 'المبلغ محجوز', 'بانتظار الاستلام', 'تمت'][od.step];
        const canX = !od.status && od.step <= 1 && role(od) === 'buyer';
        return `<div class="mb-row"><button class="mb-main" data-action="order-open" data-id="${od.id}"><span class="mb-ph">${od.emoji || '📦'}</span><span class="mb-b"><b>${esc(od.title)}</b><span>${od.demo ? '🧪 ' : ''}${od.kind === 'bid' ? 'سوم مقبول' : 'شراء مباشر'} · <i class="bid-st live">${st}</i></span></span><span class="mb-v num"><b>${fmt(od.v)}</b><small>ر.س</small></span></button>${canX ? `<div class="bid-acts"><button class="btn sm lime" data-action="order-open" data-id="${od.id}">${od.step === 1 ? 'ادفع بأمان' : 'صفحة الطلب'}</button><button class="btn sm mb-x" data-action="od-x" data-id="${od.id}">${icon('x', 'xs')} إلغاء الطلب</button></div>` : ''}</div>`;
      }).join('')}</div><p class="ps-lab">السوم وطلبات الشراء</p>`);
    }
    return r;
  };
  ACTIONS['od-x'] = d => {
    const od = orders()[d.id]; if (!od) return;
    confirmSheet('تلغي الطلب؟', 'ما انخصم منك شي، ونبلّغ البائع.', 'إلغاء الطلب', () => { od.status = 'cancelled'; addLog(od, 'المشتري ألغى الطلب'); save(); haptic(8); toast('انلغى الطلب'); setTimeout(() => ACTIONS['my-bids'](), 350); });
  };
  // the buy-cancel from «سوماتي» closes the list first (the cancel lands in the chat)
  const _bc = ACTIONS['buy-cancel'];
  ACTIONS['buy-cancel'] = (d, el) => { if (el?.closest?.('.mb-list')) closeSheet(true); return _bc(d, el); };
}, 780));

/* =========================================================
   Batch 9 — the ad number sits facing «الصور» (or «الوصف» when there are no photos) so the category path
   on top keeps one line; the big map opened from an «approximate» ad shows its area only (no price pin
   on a point, no blue «you» dot that reads like the seller's spot).
  
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) the ad number next to «الصور» */
  const Dt = OVR.details;
  if (Dt?.render) {
    const _dr = Dt.render;
    Dt.render = function (o) {
      const x = _dr.apply(this, arguments);
      // bar buttons: the line icons of the app instead of emoji (🤝 bid, 🛒 safe buy)
      $$('.bem', o.el).forEach(b => { const k = { '🤝': 'hand', '🛒': 'shield' }[b.textContent.trim()]; if (k) { b.innerHTML = icon(k, 'sm'); b.classList.add('bem-ic'); } });
      const ref = $('.d-toprow .d-ref', o.el) || $('.d-head-body .d-ref', o.el); if (!ref) return x;
      const ph = [...o.el.querySelectorAll('.d-sec > h3')].find(h => /^الصور/.test(h.textContent.trim()));
      if (ph) {
        const row = document.createElement('div'); row.className = 'd-sec-h d-ref-h';
        ph.replaceWith(row); row.append(ph, ref);
      } else {
        const meta = $('.d-sec.first .d-sec-meta', o.el);
        if (meta) meta.append(ref);
      }
      return x;
    };
  }

  /* 2) the map from an approximate ad: an area, not a point */
  const approxFocus = o => { const l = o?.data?.adFocus && findL(o.data.adFocus); return l && !l.exactLoc ? l : null; };
  // the wide ring is around you; beside the ad's own ring it only confuses (computer only: the phone keeps its look)
  const noRing = o => { if (o?.data?.adFocus && document.documentElement.classList.contains('desk')) try { o.circle?.setStyle({ opacity: 0, fillOpacity: 0 }); } catch { } };
  if (OVR.map?.initMap) {
    const _im = OVR.map.initMap;
    OVR.map.initMap = function (o) {
      const r = _im.apply(this, arguments);
      const l = approxFocus(o), at = l && window.__souqAdSpot?.(l);
      noRing(o);
      if (o.map && at) {
        try { o.me && o.map.removeLayer(o.me); } catch { }
        try {
          const c = getComputedStyle(document.documentElement).getPropertyValue('--lime').trim() || '#d4f53c';
          o.area = L.circle([at.lat, at.lng], { radius: 700, color: c, weight: 2, fillColor: c, fillOpacity: 0.22, interactive: false }).addTo(o.map);
        } catch { }
        o.el.classList.add('map-approx');
        o.el.dataset.hidePin = l.id;
      }
      return r;
    };
  }
  if (OVR.map?.update) {
    const _up = OVR.map.update;
    OVR.map.update = function (o) {
      const r = _up.apply(this, arguments);
      const id = o?.el?.dataset?.hidePin;
      if (id) o.layer?.eachLayer?.(m => { const e = m.getElement?.(); if (e?.querySelector(`.mpin[data-id="${id}"]`)) e.style.display = 'none'; });
      noRing(o);
      return r;
    };
  }
}, 800));


/* ── Batch 10: the banned-word check also guards «مطلوب» requests (same block sheet as publishing an ad) ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  if (typeof bannedHit !== 'function' || !EXTRA_FORMS['req-new']) return;
  const _reqNew = EXTRA_FORMS['req-new'];
  EXTRA_FORMS['req-new'] = f => {
    const hit = bannedHit(`${f.item?.value || ''} ${f.note?.value || ''}`);
    if (hit) {
      return openSheet(`<div class="ban-sh"><div class="ban-e">🚫</div><h3>ما نقدر ننشر هالطلب</h3>
        <p class="sub">فيه كلمة «<b>${esc(hit.word)}</b>» وتدل إنه من <b>${hit.name}</b> — وهذا من الطلبات الممنوعة في سوق.</p>
        <p class="sub">لو فهمناك غلط، عدّل هالكلمة في الطلب أو الملاحظة وجرّب مرة ثانية.</p>
        <button class="btn lime block big" data-action="close-sheet">أعدّل الطلب</button>
        <button class="btn block" style="margin-top:8px" data-action="legal" data-v="banned">وش الممنوع في سوق؟</button></div>`);
    }
    return _reqNew(f);
  };
}, 820));

/* =========================================================
   Batch 11 — the commission calculator comes back (one component for «تم البيع» and for the delivery code),
   «بعته خارج التطبيق» with a check above it, and the sold archive gets a clear visibility button and «تحرير»
   to delete several sold ads at once.
   Souq's 1% is on the item's FULL price: a deposit (عربون) is never the base, and never charged twice.
   ========================================================= */
function commBoxHTML(v) {
  const p = Math.max(0, Math.round(+v || 0));
  return `<div class="comm-box" data-comm>
    <h4>${icon('money', 'xs')} حاسبة العمولة</h4>
    <p class="sub">عمولة سوق <b class="num">1%</b> من السعر الإجمالي للسلعة — أمانة مبنية على الثقة 🤍</p>
    <label class="comm-l" for="commP">سعر البيع الإجمالي</label>
    <div class="comm-in"><input class="input num" id="commP" type="text" dir="ltr" inputmode="numeric" maxlength="11" autocomplete="off" value="${p ? fmt(p) : ''}"><span>ر.س</span></div>
    <p class="comm-dep">${icon('info', 'xs')} استلمت عربون بس؟ اكتب سعر السلعة كامل: العمولة 1% من السعر الإجمالي مرة وحدة، مو من العربون.</p>
    <div class="comm-res"><span>عمولة سوق</span><b class="num" id="commV">${fmt(Math.ceil(p * 0.01))}</b><small>ر.س</small></div>
    <button type="button" class="btn lime block" data-action="comm-pay">${icon('money', 'xs')} ادفع العمولة</button></div>`;
}
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) the calculator: live result; on a sold ad the price is remembered */
  document.addEventListener('input', e => {
    if (e.target.id !== 'commP' || !e.target.closest('[data-comm]')) return;
    const i = e.target, p = typeNum(i), out = $('#commV');
    if (out) out.textContent = fmt(Math.ceil(p * 0.01));
    const lid = +i.closest('[data-comm]').dataset.lid, l = lid && findL(lid); if (l) { l.soldPrice = p || null; save(); }
  });
  /* «ادفع العمولة»: a payment simulation like the order's — buttons only, no card data is typed */
  let CP = null;
  ACTIONS['comm-pay'] = () => {
    const box = $('[data-comm]'), p = numOf($('#commP')?.value), c = Math.ceil(p * 0.01);
    if (!c) return toast('اكتب سعر البيع أول');
    CP = { c, p, lid: +box?.dataset.lid || null, m: CP?.m || 'mada' };
    const m = [['mada', 'مدى', 'money'], ['apple', 'Apple Pay', 'mobile'], ['card', 'بطاقة ائتمانية', 'money']];
    openSheet(`<h3>ادفع عمولة سوق</h3><p class="sub">🧪 محاكاة — ما ينخصم أي مبلغ، وما نطلب منك أي بيانات بطاقة.</p>
      <div class="specs od-sum"><div class="spec"><span>سعر البيع</span><b class="num">${fmt(p)} ر.س</b></div><div class="spec tot"><span>عمولة سوق <span class="num">1%</span></span><b class="num">${fmt(c)} ر.س</b></div></div>
      <p class="ps-lab">طريقة الدفع</p>
      <div class="od-methods">${m.map(([k, t, e]) => `<button type="button" class="od-m ${CP.m === k ? 'on' : ''}" data-action="comm-m" data-v="${k}"><span>${icon(e, 'sm')}</span><b>${t}</b></button>`).join('')}</div>
      <button class="btn lime block big" data-action="comm-pay-go" id="commPayGo">ادفع ${fmt(c)} ر.س (محاكاة)</button>`);
  };
  ACTIONS['comm-m'] = d => { if (CP) CP.m = d.v; $$('#sheet-root .od-m').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); haptic(4); };
  ACTIONS['comm-pay-go'] = () => {
    const b = $('#commPayGo'); if (!CP || !b || b.disabled) return;
    b.disabled = true; b.innerHTML = '<span class="od-spin"></span> جاري الدفع…';
    setTimeout(() => {
      const l = CP.lid && findL(CP.lid); if (l) { l.commPaid = { v: CP.c, t: Date.now(), m: CP.m }; save(); }
      closeSheet(true); haptic(16);
      openSheet(`<div class="sold-sh"><div class="sold-hero">🤍</div><h3>شكراً على أمانتك!</h3><p class="sub">وصلت عمولة سوق <b class="num">${fmt(CP.c)}</b> ر.س (محاكاة). الله يبارك لك في رزقك.</p>
        <button class="btn lime block big" data-action="close-sheet" style="margin-top:12px">تم</button></div>`);
    }, 900);
  };

  /* 2) «تم البيع»: the congrats sheet + «بعته خارج التطبيق» (check) + the calculator under it.
     Sold through the safe payment → the paid amount fills in; otherwise the ad's price. Always editable. */
  if (typeof openRateBuyer === 'function') {
    const _orb = openRateBuyer;
    openRateBuyer = function (l) {
      const r = _orb.apply(this, arguments);
      const sh = $('#sheet-root .sold-sh'); if (!sh || !l || $('.comm-box', sh)) return r;
      const out = $('[data-action="sold-outside"]', sh);
      if (out) { const dot = $('.dot-r', out); if (dot) dot.outerHTML = ''; out.insertAdjacentHTML('beforeend', `<span class="ck" aria-hidden="true">${icon('check', 'xs')}</span>`); }
      const paid = Object.values(S.orders || {}).find(o => o.lid === l.id && o.status === 'done');
      ($('.act-list', sh) || $('.sub', sh)).insertAdjacentHTML('afterend', commBoxHTML(paid ? paid.v : (l.soldPrice || l.price)));
      $('.comm-box', sh).dataset.lid = l.id;
      return r;
    };
  }

  /* 3) the sold archive: a clear button for who sees it (line icon, not an emoji) + «تحرير» to delete several at once */
  const soldMine = () => S.listings.filter(l => l.mine && l.status === 'sold');
  const _rp = renderProfile;
  renderProfile = function () {
    const x = _rp.apply(this, arguments);
    if (ui.profileTab !== 'listings') return x;
    const vb = $('[data-action="archive-vis"]', baseEl()); if (!vb) return x;
    const priv = S.settings.archiveVis === 'private', sold = soldMine();
    if (!sold.length) ui.archEdit = false;
    const pick = ui.archPick || (ui.archPick = new Set());
    vb.outerHTML = `<div class="arch-tools"><button class="arch-vis" data-action="archive-vis" aria-label="مين يشوف أرشيفك؟ ${priv ? 'أنا فقط' : 'ظاهر للعامة'}">${icon(priv ? 'eyeOff' : 'eye', 'xs')}<span>${priv ? 'أنا فقط' : 'ظاهر للعامة'}</span>${icon('chev', 'xs')}</button>
      <button class="arch-ed ${ui.archEdit ? 'on' : ''}" data-action="arch-edit">${ui.archEdit ? 'تم' : 'تحرير'}</button></div>`;
    if (ui.archEdit) {
      $$('.mine', baseEl()).forEach(m => {
        const top = $('.mine-top', m), id = +top?.dataset.id, l = findL(id); if (!l || !l.mine || l.status !== 'sold') return;
        m.classList.add('arch-sel'); if (pick.has(id)) m.classList.add('on');
        top.dataset.action = 'arch-pick';
        top.insertAdjacentHTML('afterbegin', `<span class="arch-ck" role="checkbox" aria-checked="${pick.has(id)}" aria-label="تحديد ${esc(l.title)}">${icon('check', 'xs')}</span>`);
      });
      const all = sold.length && sold.every(l => pick.has(l.id));
      // sits in the archive section itself, right under its header — not floating over the page
      const sec = $('.arch-tools', baseEl())?.closest('.sec');
      (sec || baseEl()).insertAdjacentHTML(sec ? 'afterend' : 'beforeend', `<div class="arch-bar"><button class="btn" data-action="arch-all">${all ? 'إلغاء التحديد' : 'تحديد الكل'}</button><button class="btn danger grow" data-action="arch-del" ${pick.size ? '' : 'disabled'}>${icon('trash', 'xs')} حذف${pick.size ? ` (<span class="num">${pick.size}</span>)` : ''}</button></div>`);
    }
    return x;
  };
  Object.assign(ACTIONS, {
    'arch-edit': () => { ui.archEdit = !ui.archEdit; ui.archPick = new Set(); haptic(5); renderTab(); },
    'arch-pick': d => { const id = +d.id, p = ui.archPick || (ui.archPick = new Set()); if (p.has(id)) p.delete(id); else p.add(id); haptic(4); const b = baseEl(), y = b.scrollTop; renderTab(); b.scrollTop = y; },
    'arch-all': () => { const s = soldMine(), p = ui.archPick || (ui.archPick = new Set()); const all = s.every(l => p.has(l.id)); ui.archPick = all ? new Set() : new Set(s.map(l => l.id)); haptic(5); const b = baseEl(), y = b.scrollTop; renderTab(); b.scrollTop = y; },
    'arch-del': () => {
      const ids = [...(ui.archPick || [])].filter(id => findL(id)?.status === 'sold'); if (!ids.length) return;
      confirmSheet(`تحذف ${ids.length > 1 ? `<span class="num">${ids.length}</span> إعلانات مباعة` : 'الإعلان المباع'} نهائياً؟`, 'تنحذف مع صورها من حسابك، وما تقدر ترجعها.', 'احذف نهائياً', () => {
        S.listings = S.listings.filter(l => !ids.includes(l.id)); ui.archPick = new Set(); ui.archEdit = false; save(); renderTab(); toast(ids.length > 1 ? `حذفنا ${ids.length} إعلانات من الأرشيف` : 'حذفنا الإعلان من الأرشيف');
      });
    },
  });
}, 840));

/* =========================================================
   Batch 12 — the compare page is where «رجوع» comes back to; a bid goes to the seller's chat while the buyer stays
   on the ad; a «مطلوب» offer can be edited or withdrawn.
   ========================================================= */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) an ad opened from the compare page always opens on top of it, so «رجوع» lands back on the comparison */
  const _open = ACTIONS.open;
  ACTIONS.open = (d, el) => { if (stack.at(-1)?.type === 'cmp') { closeSheet(true); return push('details', { id: +d.id }); } return _open(d, el); };

  /* 2) quiet chat: the message reaches the chat (and the cloud, when signed in) without leaving the current page */
  const quietConvo = (lid, name) => { const _p = push; push = () => { }; try { return startChat(lid, name); } finally { push = _p; } };
  const quietSend = (c, text) => { if (c && text) OVR.chat.send({ type: 'chat', data: { id: c.id }, el: document.createElement('div') }, text); };
  const sentToast = (c, text) => setTimeout(() => toastUndo(text, () => push('chat', { id: c.id }), 'افتح المحادثة'), 60);

  const _so = submitOffer;
  submitOffer = function (id, v) {
    let c = null; const _sc = startChat;
    startChat = function (lid, n) { const _p = push; push = () => { }; try { c = _sc.call(this, lid, n); } finally { push = _p; } return c; };
    let r; try { r = _so.apply(this, arguments); } finally { startChat = _sc; }
    if (c) { quietSend(c, `أسوم بـ ${fmt(v)} ريال`); sentToast(c, '✅ وصل سومك للبائع'); }
    return r;
  };
  // renewing / withdrawing a bid tells the seller the same way, without leaving the ad
  const BIDS = () => (S.bids ||= {});
  const repaintAds = () => stack.filter(o => o.type === 'details').forEach(o => { const y = $('.scroll', o.el)?.scrollTop || 0; OVR.details.render(o); const s = $('.scroll', o.el); if (s) s.scrollTop = y; });
  const tellQuiet = (l, text, msg) => { const c = quietConvo(l.id); quietSend(c, text); if (c && msg) sentToast(c, msg); };
  ACTIONS['bid-renew'] = d => {
    const l = findL(d.id), b = l && BIDS()[l.id]; if (!b) return;
    b.exp = Date.now() + 864e5; b.t = Date.now(); b.renewed = true; save(); haptic(8);
    repaintAds(); tellQuiet(l, `أسوم بـ ${fmt(b.v)} ريال`, 'جددنا سومك 24 ساعة ✓');
  };
  ACTIONS['bid-x'] = d => {
    const l = findL(d.id); if (!l || !BIDS()[l.id]) return;
    confirmSheet('تسحب سومك؟', 'ينشال سومك من هالإعلان ونبلّغ البائع في المحادثة.', 'سحب السوم', () => {
      delete BIDS()[l.id]; save(); haptic(8); repaintAds(); tellQuiet(l, 'سحبت سومي على الإعلان', 'سحبت سومك');
    });
  };

  // the bids box: every action button the same width with its icon (2×2 when there are four)
  const _dr12 = OVR.details.render;
  OVR.details.render = function (o) {
    const x = _dr12.apply(this, arguments);
    $$('#dBids .bid-acts', o.el).forEach(a => {
      const bs = $$(':scope > .btn', a); a.style.setProperty('--n', bs.length === 4 ? 2 : bs.length);
      bs.forEach(b => { if (!$('svg', b) && b.dataset.action === 'bid-x') b.insertAdjacentHTML('afterbegin', icon('x', 'xs') + ' '); });
      const wa = $('.bid-wa', a); if (wa) wa.innerHTML = `${icon('wa', 'xs')} واتساب`;
    });
    return x;
  };

  /* 3) «مطلوب»: my sent offer — edit it or withdraw it (the request page's button opens it) */
  const myOffer = r => {
    let best = null;
    S.convos.forEach(c => (c.messages || []).forEach(m => { if (m.from === 'me' && m.req && String(m.req.id) === String(r.id) && !m.req.withdrawn && (!best || m.t > best.m.t)) best = { c, m }; }));
    return best;
  };
  const repaintMap = () => stack.filter(o => o.type === 'wmap').forEach(o => OVR_WMAP.update(o)); // the cards under the requests map
  const repaintReq = () => { stack.filter(o => o.type === 'wanted').forEach(o => OVR.wanted.render(o)); repaintMap(); };
  const W = OVR.wanted;
  if (W?.render) {
    const _wr = W.render;
    W.render = function (o) {
      const x = _wr.apply(this, arguments);
      const r = reqById(o.data.id), b = r && !reqMine(r) && $('.rq-bar [data-action="req-offer"]', o.el), mo = b && myOffer(r);
      if (mo) { b.dataset.action = 'req-my-offer'; b.innerHTML = `${icon('check', 'xs')} عرضك${mo.m.req.price ? ` <span class="num">${fmt(mo.m.req.price)}</span> ر.س` : ' مُرسل'} · تعديل`; }
      return x;
    };
  }
  Object.assign(ACTIONS, {
    'req-my-offer': d => {
      const r = reqById(d.id), mo = r && myOffer(r); if (!mo) return r && openReqOffer(r);
      const q = mo.m.req, l = q.listingId && findL(q.listingId);
      openSheet(`<h3>عرضك على «${esc(r.item)}»</h3><p class="sub">أرسلته ${timeAgo(mo.m.t)}${mo.m.edited ? ' · معدّل' : ''}</p>
        <div class="specs od-sum">${q.price ? `<div class="spec"><span>سعرك</span><b class="num">${fmt(q.price)} ر.س</b></div>` : ''}
          ${l ? `<div class="spec"><span>الإعلان المرفق</span><b>${esc(l.title)}</b></div>` : ''}
          ${mo.m.text && mo.m.text !== `أقدر أوفره لك بـ ${fmt(q.price || 0)} ر.س` ? `<div class="spec ro-note"><span>رسالتك</span><b>${esc(mo.m.text)}</b></div>` : ''}</div>
        <div class="f-actions"><button class="btn od-no" data-action="req-offer-x" data-id="${r.id}">إلغاء العرض</button><button class="btn lime grow" data-action="req-offer-edit" data-id="${r.id}">${icon('edit', 'xs')} تعديل العرض</button></div>
        <button class="btn ghost block" data-action="req-offer-new" data-id="${r.id}" style="margin-top:8px">أرسل عرض ثاني</button>`);
    },
    'req-offer-new': d => { const r = reqById(d.id); if (r) { closeSheet(true); openReqOffer(r); } },
    'req-offer-edit': d => {
      const r = reqById(d.id), mo = r && myOffer(r); if (!mo) return;
      closeSheet(true); openReqOffer(r);
      const f = $('#sheet-root form[data-form="req-offer"]'); if (!f) return;
      const q = mo.m.req; f.dataset.edit = mo.m.id;
      f.price.value = q.price || '';
      const auto = q.price ? `أقدر أوفره لك بـ ${fmt(q.price)} ر.س` : '';
      f.note.value = mo.m.text && mo.m.text !== auto ? mo.m.text : '';
      $$('input[name="lid"]', f).forEach(i => { i.checked = String(i.value) === String(q.listingId || ''); });
      const h = $('#sheet-root h3'); if (h) h.textContent = 'عدّل عرضك';
      const s = $('.btn.lime.block.big', f); if (s) s.textContent = 'حفظ التعديل';
    },
    'req-offer-x': d => {
      const r = reqById(d.id), mo = r && myOffer(r); if (!mo) return;
      confirmSheet('تلغي عرضك؟', 'ينشال عرضك ونبلّغ صاحب الطلب في المحادثة.', 'إلغاء العرض', () => {
        mo.m.req.withdrawn = true;
        if (!myOffer(r)) { r.sentBy = (r.sentBy || []).filter(n => n !== USER.name); r.offers = Math.max(0, (r.offers || 1) - 1); }
        save(); haptic(8); quietSend(mo.c, `سحبت عرضي على طلبك «${r.item}»`); repaintReq(); toast('ألغيت عرضك');
      });
    },
  });
  const _ro = EXTRA_FORMS['req-offer'];
  EXTRA_FORMS['req-offer'] = f => {
    if (!f.dataset.edit) { const x = _ro(f); repaintMap(); return x; }
    const r = reqById(f.dataset.id); if (!r) return;
    let mo = null; S.convos.some(c => { const m = (c.messages || []).find(x => x.id === f.dataset.edit); if (m) mo = { c, m }; return !!m; }); if (!mo) return _ro(f);
    const price = +f.price.value || 0, note = f.note.value.trim(), lid = +(f.lid?.value || 0) || null;
    if (!price && !note && !lid) return toast('اكتب سعرك أو وصف بسيط');
    const text = note || (price ? `أقدر أوفره لك بـ ${fmt(price)} ر.س` : '');
    mo.m.req = { ...mo.m.req, price, listingId: lid };
    // through the chat's own edit, which also updates the cloud copy when signed in
    if (text !== mo.m.text) OVR.chat.send({ type: 'chat', data: { id: mo.c.id }, el: document.createElement('div'), editing: mo.m.id }, text);
    else mo.m.edited = true;
    save(); closeSheet(true); haptic(10); repaintReq(); toast('عدّلنا عرضك ✓');
  };
}, 860));

/* Batch 13: a new version reaches the phone at once. The published index.html carries <meta name="souq-v"> and
   version.txt (both written at publish time). On open: newer → reload into it. Back to an app left open: offer «حدّث»
   (never reload under the user's hands). One try per version, so it can never loop. */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const cur = document.querySelector('meta[name="souq-v"]')?.content; if (!cur) return; // only on the published site
  const latest = () => fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => t.trim()).catch(() => '');
  const update = async v => {
    const k = 'souq.upd.' + v; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1');
    try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch { } // refresh the cached page itself
    location.reload();
  };
  latest().then(v => { if (v && v !== cur) update(v); });
  let asked = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - asked < 60000) return;
    latest().then(v => { if (v && v !== cur && !sessionStorage.getItem('souq.upd.' + v)) { asked = Date.now(); toastUndo('فيه تحديث جديد لسوق', () => update(v), 'حدّث'); } });
  });
}, 880));

/* =========================================================
   Batch 14: the calm phone look (styles: «الشكل الهادي» at the end of styles.css). Phone only — the desktop layout
   (html.desk) is left exactly as it is. Start screens, round section icons with a travelling ring, one tag spot on
   the photo, icons that draw themselves, and the card photo growing into the ad.
   ========================================================= */
const bigText = () => document.documentElement.matches('[data-fs="lg"], [data-fs="xl"]');
const calmOn = () => !document.documentElement.classList.contains('desk');
const calmStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const calmT = (ar, en) => (typeof LANG !== 'undefined' && LANG === 'en' ? en : ar);
// the phone opens on the list, home and «مطلوب» alike. An earlier version stored the grid by itself on every phone,
// so those move to the list once (viewList marks it); whatever is picked after that stays.
if (typeof S === 'object' && calmOn() && !S.settings.viewList) {
  if (S.settings.homeView !== 'big') S.settings.homeView = 'list';
  S.settings.wView = 'list'; S.settings.viewList = 1;
}

// two round arrows (still available) and the up/down pair (compare)
if (!ICONS.sync) ICONS.sync = '<path d="M3 12a9 9 0 0 1 9-9 9.750 9.750 0 0 1 6.740 2.740L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.750 9.750 0 0 1-6.740-2.740L3 16"/><path d="M8 16H3v5"/>';
// two arrows to the right that cross in the middle: one goes down, one goes up (phone and computer alike)
ICONS.compare = '<path d="M3 7h3.200c1.300 0 2.500.6 3.300 1.700l4 6.600c.8 1.100 2 1.700 3.300 1.700H21"/><path d="M3 17h3.200c1.300 0 2.500-.6 3.300-1.700l4-6.600C14.300 7.600 15.500 7 16.800 7H21"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>';
if (calmOn()) {
  // post it again: two arrows going round
  ICONS.repost = '<path d="m17 2.500 3.500 3.500L17 9.500"/><path d="M3.500 11.500V10a4 4 0 0 1 4-4h13"/><path d="m7 21.500-3.500-3.500L7 14.500"/><path d="M20.500 12.500V14a4 4 0 0 1-4 4h-13"/>';
  ICONS.logout = '<path d="M9.500 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h3.500"/><path d="M10 12h10.500M16.800 8.300l3.700 3.700-3.700 3.700"/>';
  // the messages tab: two bubbles, one behind the other
  ICONS.chats = '<path d="M6.500 3.800h6.500a3.500 3.500 0 0 1 3.500 3.500v2.900a3.500 3.500 0 0 1-3.500 3.500H9l-3.600 2.900v-3.100A3.500 3.500 0 0 1 3 10.200V7.300a3.500 3.500 0 0 1 3.500-3.500z"/><path d="M19.300 9.100A3.400 3.400 0 0 1 21 12v2.500a3.400 3.400 0 0 1-2.200 3.200v2.700l-3.200-2.500H12a3.400 3.400 0 0 1-2.700-1.300"/>';
  ICONS.pushpin = '<path d="M9 3.500h6M10 3.500v5.700L7 13v1.500h10V13l-3-3.800V3.500M12 14.500v6"/>';
  ICONS.bellOff = '<path d="M8.700 3.900A6 6 0 0 1 18 8.800c0 2.300.4 4 .9 5.200M6.200 7.400C6.100 14 3 16 3 16h13M10 20a2 2 0 0 0 4 0M3.500 3.500l17 17"/>';
  ICONS.ban = '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>';
  ICONS.dots = '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.400"/>';
  // messages: a soft round bubble with three quiet dots
  ICONS.chat = '<path d="M12 4.200c5 0 8.800 3.200 8.800 7.300s-3.800 7.300-8.800 7.300c-.9 0-1.800-.1-2.600-.3-1.200.9-2.700 1.400-4.300 1.500.6-.8 1-1.700 1.100-2.700-1.900-1.300-3-3.400-3-5.800 0-4.100 3.800-7.300 8.800-7.300z"/><path d="M8.600 11.600h.01M12 11.600h.01M15.400 11.600h.01" stroke-width="2.200"/>';
}
// «منذ 5 ساعات» → a clock and «5 ساعات»
const whenIcon = (e, t = e.textContent.trim()) => { if (/^حُدّث/.test(t)) return; if (typeof LANG !== 'undefined' && LANG === 'en') t = T(t).replace(/ ago$/, ''); e.dataset.raw = ''; e.classList.add('c-when'); e.innerHTML = icon('clock', 'xs') + '<span>' + t.replace(/^منذ /, '') + '</span>'; };

// the short time for narrow cards, counted from the real date: 5 د · 5 س · 3 أيام · 21 يوم · 3 شهور · 4 سنين
const shortAgo = ts => {
  const en = document.documentElement.lang === 'en', m = Math.max(1, Math.round((Date.now() - ts) / 6e4)), h = Math.round(m / 60), d = Math.round(h / 24), mo = Math.round(d / 30), y = Math.round(d / 365);
  const n = (v, one, two, few, many) => v === 1 ? one : v === 2 ? two : `${v} ${v <= 10 ? few : many}`;
  if (m < 60) return m <= 1 ? (en ? 'now' : 'الآن') : en ? m + 'm' : m + ' د';
  if (h < 24) return en ? h + 'h' : h + ' س';
  if (d < 30) return en ? d + 'd' : n(d, 'يوم', 'يومين', 'أيام', 'يوم');
  if (d < 365) return en ? mo + 'mo' : n(mo, 'شهر', 'شهرين', 'شهور', 'شهر');
  return en ? y + 'y' : n(y, 'سنة', 'سنتين', 'سنين', 'سنة');
};
const calmTag = (k, t) => `<span class="c-tag ${k}" data-raw>${t}</span>`;
const CALM_TAGS = { hot: () => calmTag('hot', calmT('لقطة', 'Steal')), fair: () => calmTag('fair', calmT('سعر عادل', 'Fair price')), want: () => calmTag('want', calmT('مطلوب', 'Wanted')), today: () => calmTag('today', calmT('مطلوب اليوم', 'Needed today')) };

// English: strings these screens were still showing in Arabic
if (typeof EN_DICT !== 'undefined') {
  Object.entries({
    'إيميلك': 'Your email', 'أرسل لي رمز الدخول': 'Send me a login code', 'أرسل لي رابط الدخول': 'Send me a login link', 'أو أسهل لك': 'Or an easier way',
    'الدخول بـ Google': 'Continue with Google', 'الدخول بـ Apple': 'Continue with Apple', 'الدخول بالواتساب': 'Continue with WhatsApp',
    'سجّل في سوق — مجاناً': 'Join Souq — free', 'التصفح متاح للكل، لكن النشر والتعليق والمحادثة تحتاج تسجيل.': 'Anyone can browse. Posting, commenting and chatting need an account.',
    'بدون كلمة مرور. نتحقق إن الإيميل أو الحساب لك عشان نحمي الكل من الحسابات الوهمية.': 'No password. We check that the email or account is yours, to protect everyone from fake accounts.',
    'حتى': 'up to', 'نوع الإعلانات': 'Listing type', 'البيع فقط': 'For sale only', 'مطلوب فقط': 'Wanted only', 'سعر لقطة فقط 🔥': 'Steal prices only 🔥', 'سعر لقطة فقط': 'Steal prices only',
    'ابحث في القائمة…': 'Search the list…', 'ترتيب': 'Sort', 'الأقل سعراً': 'Lowest price', 'موقع تقريبي': 'Approximate location',
    'ما فيه سوم ظاهر لك على هالإعلان. كن أول من يسوم.': 'No offers visible to you on this listing. Be the first to make one.',
    'السوم يبقى 24 ساعة، وبعدها تقدر تجدده أو ترفعه. يوصل للبائع في المحادثة.': 'An offer stays for 24 hours, then you can renew or raise it. It reaches the seller in chat.',
    'خلال أسبوع': 'Within a week', 'خلال شهر': 'Within a month', 'الموقع تقريبي لحماية خصوصية صاحب الطلب': "Approximate, to protect the requester's privacy",
    'اتفقوا على السعر والتفاصيل بوضوح من البداية': 'Agree on the price and details clearly from the start', 'تأكد من الطرف الثاني ومن تفاصيل الاتفاق قبل أي تعامل مالي': 'Check who you are dealing with and the details of the deal before any payment', 'عاين السلعة وتأكد من حالتها قبل ما تتفق': 'Inspect the item and check its condition before you agree', 'الإبلاغ عن الطلب': 'Report this request',
    'وش يشوف الناس من موقعك؟': 'What do people see of your location?', '🏘️ الحي بس': '🏘️ District only', 'موقع تقريبي، الأنسب لأغلب الناس': 'Approximate, best for most people', '🏪 الموقع الدقيق': '🏪 Exact location', 'للمعارض والمحلات': 'For showrooms and shops',
    'يظهر للناس اسم الحي وموقع تقريبي بس، مو موقعك بالضبط': 'People see the district and an approximate spot, never your exact location',
  }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); });
  EN_RULES.push([/^نبّهني إذا نزل (?:جديد في|مثله) [«(]+(.+?)[»)]+$/, m => `Notify me about new “${T(m[1])}”`]);
  EN_RULES.push([/^(عادي|كبير جداً|كبير) — كبّره عشان تقرأ براحة$/, m => `${T(m[1])} — make it bigger for easy reading`]);
  EN_RULES.push([/^(.+?) - (.+?) ·$/, m => `${T(m[1])} - ${T(m[2])} ·`]);
  EN_RULES.push([/^يبقى طلبك ظاهر (أسبوع|شهر)\. /, m => `Your request stays visible for a ${m[1] === 'شهر' ? 'month' : 'week'}. Then it leaves “Wanted” but stays in “My requests”, where you can bring it back.`]);
}

/* start screens (wrapped now, before the first paint) */
const obTag = lang => (lang === 'en' ? 'The smart market for used and new' : 'سوق ذكي للمستعمل والجديد');
// one count for all six pages after the language: «1 / 6» in the middle of the top row, instead of dots and then a second count
const obNum = () => {
  const top = $('#onboard .ob-top'); if (!top || ob.step < 0 || ob.step > 5) return;
  $('#onboard .ob-dots')?.remove();
  let n = $('.ob-n', top); if (!n) { n = document.createElement('span'); n.className = 'ob-n num'; n.dir = 'ltr'; top.append(n); }
  n.textContent = `${ob.step + 1} / 6`;
};
if (typeof obRender === 'function' && typeof ob === 'object') {
  const _obC = obRender;
  const shot = (cat, q) => S.listings.find(l => l.cat === cat && l.photos?.[0] && l.title.includes(q)) || S.listings.find(l => l.cat === cat && l.photos?.[0]);
  const mini = (cat, q, tag, name, price, css) => `<div class="ob-m" style="${css}"><div class="shot">${icon(CAT_ICON[cat])}${shot(cat, q) ? `<img src="${esc(shot(cat, q).photos[0])}" alt="" onerror="this.remove()">` : ''}${CALM_TAGS[tag]()}</div><b>${name}</b><i>${price}</i></div>`;
  const line = (ic, t, s, i) => `<div class="ob-r ${i ? '' : 'on'}" style="animation-delay:${i * .12}s"><span>${icon(ic)}</span><span>${t}<small>${s}</small></span></div>`;
  const ART = [
    () => mini('watches', 'ألترا', 'hot', calmT('ساعة أبل ألترا 2', 'Apple Watch Ultra 2'), '2,400', 'width:158px;right:2px;top:0')
      + mini('phones', '15 برو', 'fair', calmT('آيفون 15 برو', 'iPhone 15 Pro'), '3,900', 'width:148px;left:2px;top:46px;animation-delay:.14s')
      + `<div class="ob-pill" style="right:20px;bottom:0">${icon('pin')} ${calmT('يبعد عنك 0.7 كم', '0.7 km away')}</div>`,
    () => `<div class="ob-micr">${icon('mic')}</div><div class="ob-wave">${Array.from({ length: 19 }, (_, i) => `<u style="animation-delay:${-(i * 137 % 900)}ms"></u>`).join('')}</div>`
      + line('sofa', calmT('كنب مودرن 7 مقاعد', 'Modern 7-seat sofa'), calmT('العقيق · 2,000 ريال', 'Al Aqiq · SAR 2,000'), 1)
      + `<div class="ob-pill" style="position:relative;width:max-content;margin:0 auto">${icon('spark')} ${calmT('انكتب إعلانك', 'Your ad is written')}</div>`,
    () => line('shield', calmT('تقدر تخفي رقمك', 'You can hide your number'), calmT('وتتواصل بالمحادثة بس', 'and use in-app chat only'), 0)
      + line('money', calmT('السعر العادل', 'Fair price'), calmT('نقارنه لك بأسعار السوق', 'compared with the market for you'), 1)
      + line('star', calmT('بائعين مقيّمين', 'Rated sellers'), calmT('تقييمات من صفقات موثّقة', 'reviews from verified deals'), 2),
  ];
  // the sections of the app, floating around the logo: [icon, size, x, y, delay, speed]
  const BUBBLES = [['car', 54, 9, 16, .15, 2.6], ['mobile', 46, 70, 4, .25, 3.1], ['sofa', 58, 80, 42, .35, 2.8], ['watch', 44, 4, 56, .3, 3.3], ['gamepad', 48, 20, 80, .42, 2.5], ['laptop', 46, 70, 80, .5, 3]];
  const stage = () => `<div class="ob-stage" aria-hidden="true">${BUBBLES.map(([ic, s, x, y, d, t]) => `<span class="bb" style="--s:${s}px;--x:${x}%;--y:${y}%;--d:${d}s;--t:${t}s"><i>${icon(ic)}</i></span>`).join('')}<span class="logo" data-raw>${souqMark()}</span></div>`;
  obRender = function () {
    const r = _obC.apply(this, arguments), el = $('#onboard');
    if (!el || !calmOn()) return r;
    if (ob.step === -1) {
      const mid = $('.ob-mid', el);
      if (mid && !$('.ob-stage', mid)) mid.insertAdjacentHTML('afterbegin', `${stage()}<p class="ob-tag" data-raw>${obTag(ob.lang || S.settings.lang)}</p>`);
    } else if (ob.step < 3) {
      const a = $('.ob-art', el); if (a) { a.classList.add('c'); a.dataset.raw = ''; a.innerHTML = ART[ob.step](); }
      // the way back to the language, there from the very first paint
      const logo = ob.step === 0 && $('.ob-top .logo', el); if (logo) logo.outerHTML = `<button class="ibtn ob-back" data-action="ob-lang-back" aria-label="رجوع">${icon('back', 'sm')}</button>`;
    }
    obNum();
    if (typeof navLater === 'function') navLater(); // the phone's back button walks these screens one by one
    return r;
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const app = $('#app');
  /* tags, round icons and the entrance, on whatever list was just drawn (runs before it is painted) */
  const tagOf = c => {
    if (c.dataset.action === 'req-open') return c.querySelector('.h2-inl') ? 'today' : c.querySelector('.kind-b') ? 'want' : '';
    const l = findL(+c.dataset.id), b = l && l.status !== 'sold' && priceBadge(l);
    return b && (b.cls === 'hot' || b.cls === 'fair') ? b.cls : '';
  };
  /* a second tap on the chosen section goes back to «الكل»; the small ✕ on it says so (sub-sections: the tap only, their «الكل» is right there) */
  const OFF = ['cat', 'wanted-cat', 'map-cat', 'wm-f'], OFF2 = ['sub-brand', 'sub-model', 'sub-year'];
  const isAll = c => ['all', ''].includes(c.dataset.cat ?? c.dataset.v ?? '');
  const offX = c => {
    if (!c || c.dataset.off || isAll(c)) return; c.dataset.off = '1';
    const name = [...c.childNodes].filter(n => !n.classList?.contains('n') && !n.classList?.contains('cnt')).map(n => n.textContent).join(' ').trim();
    c.setAttribute('aria-label', calmT(`${name}، اضغط عشان ترجع للكل`, `${T(name)}, tap to show all`));
    c.insertAdjacentHTML('beforeend', `<span class="chip-x">${icon('x', 'xs')}</span>`);
  };
  document.addEventListener('click', e => {
    const c = calmOn() && e.target.closest?.('.chip.on[data-action]'); if (!c || isAll(c) || ![...OFF, ...OFF2].includes(c.dataset.action)) return;
    if (typeof dragJustMoved !== 'undefined' && dragJustMoved) return;
    const all = [...c.parentElement.children].find(x => x.dataset?.action === c.dataset.action && isAll(x)); if (!all) return;
    e.preventDefault(); e.stopPropagation(); all.click();
  }, true);
  let ringFrom = null; // where the ring was before the section changed
  const cats = row => {
    row.dataset.c = '1';
    row.querySelectorAll('.chip').forEach(c => {
      const id = c.dataset.cat, k = CATS.find(x => x.id === id), name = id === 'all' ? calmT('الكل', 'All') : c.textContent.trim();
      if (k?.grad) c.style.setProperty('--g', k.grad);
      c.innerHTML = `<span class="c-ic">${icon(id === 'all' ? 'grid' : CAT_ICON[id])}</span><span${id === 'all' ? ' data-raw' : ''}>${name}</span>`;
    });
    const on = row.querySelector('.chip.on'); if (!on) return;
    offX(on); // before the lime is measured
    const ring = document.createElement('i'); ring.className = 'c-ring'; row.append(ring);
    // the lime moves from the old section to the new one, under the names
    const x = on.offsetLeft, w = on.offsetWidth, at = (l, k) => ({ transform: `translateX(${l}px)`, width: k + 'px' });
    Object.assign(ring.style, at(x, w));
    const from = ringFrom; ringFrom = { x, w };
    if (!from || (from.x === x && from.w === w) || calmStill()) return;
    ring.animate([at(from.x, from.w), at(x, w)], { duration: 340, easing: 'cubic-bezier(.32,.72,0,1)' });
    draw(on.querySelector('.c-ic'));
  };
  // the icon's lines draw themselves
  const draw = box => {
    if (!box || calmStill()) return;
    box.querySelectorAll('svg *').forEach(p => p.setAttribute('pathLength', '1'));
    box.classList.remove('c-draw'); void box.offsetWidth; box.classList.add('c-draw');
    clearTimeout(box._c); box._c = setTimeout(() => box.classList.remove('c-draw'), 620);
  };
  const dress = () => {
    if (!calmOn()) return;
    const row = $('#screen .h2-cats:not([data-c])'); if (row) cats(row);
    OFF.forEach(a => $$(`.chip.on[data-action="${a}"]:not([data-off])`, app).forEach(offX));
    const fresh = !!$('#screen .stagger') && !calmStill(); let k = 0;
    $$('.h2-row:not([data-c]), .h2-card:not([data-c])', app).forEach(c => {
      c.dataset.c = '1';
      const t = tagOf(c), pr = c.querySelector('.h2-pr');
      // every view reads the same: title, then price with its tag at the end, then seller · city with the time under the tag
      if (t === 'hot' || t === 'fair') pr?.insertAdjacentHTML('beforeend', CALM_TAGS[t]());
      else if (t) { c.insertAdjacentHTML('afterbegin', CALM_TAGS[t]()); c.firstElementChild.insertAdjacentHTML('afterbegin', icon('wanted', 'xs')); c.classList.add('c-want'); }
      const w = c.querySelector('.h2-when'), at = c.querySelector('.h2-where'), by = c.querySelector('.h2-who, .h2-seller, .w2-mine'), old = [...c.querySelectorAll('.h2-meta')];
      if (w && old.length) {
        whenIcon(w); if (!c.closest('.h2-grid.big') && (bigText() || c.matches('.h2-card'))) { const x = w.querySelector('span'), it = c.dataset.action === 'req-open' ? reqById(c.dataset.id) : findL(+c.dataset.id), ts = it && (it.postedAt || it.createdAt); if (x && ts) x.textContent = shortAgo(ts); }
        const m = document.createElement('div'); m.className = 'h2-meta c-line'; if (by && by.textContent.trim()) m.append(by); if (at) { m.append(at); if (at.textContent.trim().length > 7) m.classList.add('c-far'); } m.append(w); old[0].before(m); old.forEach(o => o.remove());
      }
      if (!c.querySelector('.media img')) c.classList.add('c-nop');
      c.querySelector('h3')?.childNodes.forEach(n => { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/ — /g, '\u00a0— ').replace(/ (?=\d{1,2}(?!\d| ?(?:ملم|جيجا|رام|مل|كيلو|قدم|ألف|شهور|GB|mm)))/g, '\u00a0').replace(/(\d) (?=ملم|جيجا|رام|مل|كيلو|قدم|ألف|شهور|GB|mm)/g, '$1\u00a0'); }); // a dash never opens a line, a number stays with its word
      if (t || c.querySelector('.kind-b')) c.classList.add('c-tagged');
      // only the first screenful rises in; the rest is simply there, so nothing can ever stay blank on a slow phone
      if (fresh && k < 6 && c.closest('#homeGrid')) { c.style.setProperty('--d', k++ * 50 + 'ms'); c.classList.add('c-in'); }
    });
    // results, seller and similar ads: the same words on their own tag (its place and colour come from the styles)
    $$('.card .media > .tag:is(.hot, .fair):not([data-raw])', app).forEach(t => { t.dataset.raw = ''; const cd = t.closest('.card'), p = cd.querySelector('.price'); if (p) { p.insertAdjacentHTML('beforeend', CALM_TAGS[t.matches('.hot') ? 'hot' : 'fair']()); t.remove(); } });
    $$('.ov-details .d-photos:not([data-c])', app).forEach(p => {
      p.dataset.c = '1';
      const sec = p.closest('.d-sec'); if (!sec) return;
      sec.classList.add('c-photo');
    });
  };
  new MutationObserver(dress).observe(app, { childList: true, subtree: true }); dress();

  /* bottom bar: the drop stretches more, the icon you land on draws itself, the page comes from that side */
  setTimeout(() => {
    paintInk = function () {
      const el = $('.tab-ink'), sp = Math.min(Math.abs(ink.v) / 1900, .5), pr = 1 + ink.press * .08;
      el.style.transform = `translateX(${ink.x.toFixed(2)}px) scale(${((1 + sp) * pr).toFixed(3)}, ${((1 - sp * .55) * pr).toFixed(3)})`;
    };
    const _st = setTab;
    setTab = function (tab) {
      const at = t => $(`.tabbar .tab[data-tab="${t}"]`), a = at(ui.tab), was = ui.tab;
      const b = at(tab === 'wanted' ? 'home' : tab);
      if (calmOn()) baseEl().style.setProperty('--sx', a && b && a !== b ? (b.offsetLeft < a.offsetLeft ? '-22px' : '22px') : '0px');
      const r = _st.apply(this, arguments);
      if (calmOn() && was && ui.tab !== was) draw($(`.tabbar .tab[data-tab="${ui.tab}"] .ti`));
      return r;
    };
    // the «swipe» tip belongs to the ad: it goes away with it
    const _uc = updateChrome;
    updateChrome = function () {
      const r = _uc.apply(this, arguments), t = $('#toast');
      if (t && !stack.length && /اسحب يمين أو يسار|Swipe/.test(t.textContent)) t.classList.remove('show');
      return r;
    };
  }, 900);
});

/* =========================================================
   Batch 15 (phone only): one-tap alerts that follow the picked section, the calmer ad page, the photo that travels
   to the ad and back, and one icon language instead of emoji (chats and people's own words keep theirs).
   ========================================================= */

/* ── «نبّهني»: one small button. It remembers exactly what is picked: a section, a maker, a model, a year or a search ── */
const alertOf = f => {
  const n = f.q || [f.model ? modelName(f.cat, f.brand, f.model) : f.brand ? brandName(f.cat, f.brand) : f.cat ? catById(f.cat).name : '', f.year || ''].filter(Boolean).join(' ');
  return { item: n, cat: f.cat || '', brand: f.brand || '', model: f.model || '', year: +f.year || 0 };
};
const alertSaved = a => (S.myRadars || []).find(r => norm(r.item || '') === norm(a.item) && (r.cat || '') === a.cat && (r.brand || '') === a.brand && (r.model || '') === a.model && (+r.year || 0) === a.year);
window.alertPill = f => {
  const a = alertOf(f); if (!a.item) return '';
  const on = !!alertSaved(a);
  return `<button type="button" class="al-pill ${on ? 'on' : ''}" data-action="alert-quick" aria-pressed="${on}" aria-label="${calmT('نبّهني إذا نزل جديد في', 'Alert me about new listings in')} ${esc(a.item)}" data-item="${esc(a.item)}" data-cat="${a.cat}" data-brand="${a.brand}" data-model="${a.model}" data-year="${a.year || ''}" data-q="${f.q ? 1 : ''}" data-raw>${icon(on ? 'check' : 'bell', 'xs')}<b>${on ? calmT('بننبّهك', 'Alert on') : calmT('نبّهني', 'Alert me')}</b></button>`;
};
document.addEventListener('DOMContentLoaded', () => {
  const paint = (d, on) => $$('.al-pill').forEach(b => {
    if (b.dataset.item !== d.item || b.dataset.cat !== d.cat || b.dataset.year !== d.year) return;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.innerHTML = `${icon(on ? 'check' : 'bell', 'xs')}<b>${on ? calmT('بننبّهك', 'Alert on') : calmT('نبّهني', 'Alert me')}</b>`;
  });
  ACTIONS['alert-quick'] = d => {
    const a = { item: d.item, cat: d.cat, brand: d.brand, model: d.model, year: +d.year || 0 }, had = alertSaved(a);
    if (had) {
      S.myRadars = S.myRadars.filter(r => r !== had); save(); haptic(6); paint(d, false);
      return toastUndo(calmT(`أوقفنا تنبيه «${d.item}»`, `Alert for “${d.item}” is off`), () => { S.myRadars.unshift(had); save(); paint(d, true); }, calmT('تراجع', 'Undo'));
    }
    if (typeof requireLogin === 'function' && requireLogin('عشان تفعّل تنبيه')) return;
    S.myRadars.unshift({ id: 'r' + uid(), ...a, quick: !d.q, keywords: d.q ? keywords(d.item) : [], maxPrice: 9e9, hood: 'أي حي', createdAt: Date.now() });
    save(); haptic(12); paint(d, true);
    toast(calmT(`بننبّهك إذا نزل جديد في «${d.item}»`, `We'll alert you about new “${d.item}”`));
  };
  // an alert made for a maker, a model or a year accepts only that
  const _rm = radarMatch;
  radarMatch = function (r, l) {
    if (r && l && ((r.brand && l.brand !== r.brand) || (r.model && l.model !== r.model) || (r.year && +l.year !== +r.year))) return false;
    return _rm.apply(this, arguments);
  };
  /* saved alerts now really speak: a listing published after the alert was made, by someone else, that matches it */
  const check = () => {
    if (document.hidden || !(S.myRadars || []).length) return;
    let hit = null, dirty = false;
    S.myRadars.forEach(r => {
      if (!r.from) { r.from = Date.now(); dirty = true; }
      const got = r.got || (r.got = []);
      active().forEach(l => {
        if (l.mine || (l.createdAt || 0) <= r.from || got.includes(l.id) || !radarMatch(r, l)) return;
        got.push(l.id); dirty = true;
        if (S.notifications.some(n => n.alert && n.listingId === l.id)) return; // two alerts, one listing: say it once
        S.notifications.unshift({ id: 'n' + uid(), icon: '🔔', alert: 1, text: `نزل جديد في «${r.item}»: ${l.title}`, t: Date.now(), read: false, listingId: l.id }); hit = r;
      });
    });
    if (dirty) save();
    if (hit) toast(`نزل جديد في «${hit.item}»`);
  };
  setTimeout(check, 3500); setInterval(check, 9000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 1500); });
});
if (typeof EN_RULES !== 'undefined') {
  EN_RULES.push([/^نزل جديد في «(.+?)»(?:: (.+))?$/, m => `New in “${T(m[1])}”${m[2] ? ': ' + T(m[2]) : ''}`]);
  Object.entries({ 'الموقع': 'Location', 'كل المناطق': 'All regions', 'القريب منك': 'Near you', 'أي سعر': 'Any price', 'المشاهدات': 'Views', 'رقم الإعلان': 'Listing no.', 'إعلان': 'listings' }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); });
  if (calmOn()) EN_DICT.set('الكل', 'All');
  Object.entries({ 'سوماتي وطلبات الشراء': 'My offers & purchases', 'كل سوم أو طلب شراء قدّمته': 'Every offer or purchase request you made', 'كل سوم أو طلب شراء قدّمته من هالجوال.': 'Every offer or purchase request you made from this phone.', 'لسا ما قدّمت سوم ولا طلب شراء.': 'You haven’t made an offer or purchase request yet.', 'جرّب الدفع الآمن (محاكاة)': 'Try secure payment (demo)', 'جرّب الدفع الآمن': 'Try secure payment', 'شوف خطوات السوم المقبول والشراء المباشر كاملة': 'See every step of an accepted offer and a direct purchase', 'ظاهر للعامة': 'Visible to everyone', 'بدون كلمة مرور — نتحقق إن الإيميل أو الحساب لك.': 'No password. We just check that the email or account is yours.', 'بدخولك توافق على': 'By logging in you agree to the ', 'و': ' and ', 'اختر الحجم اللي يريحك — يتغيّر على طول': 'Pick a comfortable size. It changes right away', 'أهلاً بك في سوق': 'Welcome to Souq', 'سوم مقبول': 'Accepted offer', 'شراء مباشر': 'Direct purchase' }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); });
  EN_RULES.push([/^المسافة منك \(من (.+)\)$/, m => `Distance from you (${T(m[1])})`]);
  Object.entries({ 'عرض ثاني': 'New offer', 'قدّم عرضك': 'Make an offer', 'صاحب الطلب يفضّل المحادثة': 'The requester prefers chat', 'البائع يفضّل المحادثة': 'The seller prefers chat', 'مدة السوم': 'How long an offer lasts', 'كن أول من يسوم': 'Be the first to make an offer' }).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); });
}

document.addEventListener('DOMContentLoaded', () => {
  const app = $('#app');

  /* ── the ad page: price, title, one line, seller. What was said twice is gone, the small facts join «المعلومات» ── */
  const tidyAd = head => {
    head.dataset.c = '1';
    const ov = head.closest('.ov-details'), specs = $('.specs', ov);
    const o = stack.find(s => s.el === ov), l = o && findL(+o.data.id), b = l && l.status !== 'sold' && priceBadge(l), sub = $('.d-sub', head);
    if (b && (b.cls === 'hot' || b.cls === 'fair')) {
      $('.d-top', head)?.insertAdjacentHTML('beforeend', CALM_TAGS[b.cls]()); ov.classList.add('c-tagd');
      Object.assign($('.d-top > .c-tag', head).dataset, { action: 'explain', k: b.cls });
    }
    // one line under the price: city · time · views, and the two round arrows of «موجود للحين» at its end (district and distance are in «المعلومات»)
    if (l && sub) {
      const loc = $('[data-k^="loc"]', sub), when = [...sub.children].filter(e => e.matches('span') && /نُشر|حُدّث|منذ|ago|Posted/.test(e.textContent)), ok = $('.top-ok, .ok-dot', head);
      if (loc) loc.textContent = lCity(l);
      if (when.length) { when[0].textContent = wasBumped(l) ? `حُدّث ${timeAgo(l.postedAt)}` : timeAgo(l.createdAt || l.postedAt); when.slice(1).forEach(e => e.remove()); whenIcon(when[0]); }
      if (ok) { sub.append(ok); ok.dataset.raw = ''; ok.innerHTML = icon('sync', 'xs'); ok.setAttribute('aria-label', calmT('موجود للحين', 'Still available')); }
    }
    // the seller's preference is said where it matters: in the «تواصل» sheet
    $$('.d-note', head).forEach(n => { if (/يفضّل التواصل|prefers in-app/.test(n.textContent)) n.remove(); });
    const rep = $('.seller-b > span', head); if (rep) rep.innerHTML = bigText() ? rep.innerHTML.replace(' · يرد عادة خلال ساعة', '') : rep.innerHTML.replace('يرد عادة خلال ساعة', 'يرد خلال ساعة').replace(/ · usually repl\w+[^<]*/i, bigText() ? '' : ' · replies in 1h');
    if (specs) {
      const row = (k, v) => { const e = document.createElement('div'); e.className = 'spec'; e.innerHTML = `<span>${k}</span><b></b>`; e.lastElementChild.append(v); specs.append(e); };
      const ref = $('.d-ref', ov), nego = $('.d-price .exp', head);
      const cell = t => [...specs.children].find(s => s.firstElementChild?.textContent.trim() === t)?.querySelector('b'), at = cell('الموقع') || cell('Location');
      if (at) at.classList.add('c-loc');
      if (l && at && document.documentElement.lang === 'en') at.insertAdjacentHTML('afterbegin', `<small class="num">${kmTxt(l)} km</small>`);
      else if (l && at) at.innerHTML = `<small class="num">${kmTxt(l)} كم</small>${l.hood ? `<span>حي ${esc(window.__souqHoodName?.(l.hood) || l.hood)}</span>` : ''}`;
      if (ref) { const w = ref.closest('.d-ref-h'); row('رقم الإعلان', ref); if (w) w.classList.add('c-gone'); }
      // the riyal sign never drops to a line of its own
      specs.querySelectorAll('.spec > b:not(.c-loc) > .num').forEach(n => { const s = n.nextElementSibling; if (!s || s.matches('.save, small')) return; const w = document.createElement('span'); w.className = 'c-amt'; n.before(w); w.append(n, ' ', s); });
      if (nego) [...specs.children].forEach(s => { if (/^(التسعير|Pricing)$/.test(s.firstElementChild?.textContent)) s.remove(); });
    }
  };
  // the request's main button: one short line, so it shares the row with «تواصل» like the ad's bar
  const tidyReq = b => { b.dataset.c = '1'; const sent = /أرسلت/.test(b.textContent); b.innerHTML = `${icon('tag', 'sm')} ${sent ? 'عرض ثاني' : 'قدّم عرضك'}`; };
  const dress = () => { if (calmOn()) { $$('.ov-details .d-head-body:not([data-c])', app).forEach(tidyAd); $$('.rq-bar2 > [data-action="req-offer"]:not([data-c])', app).forEach(tidyReq); $$('#dBids:not([data-c])', app).forEach(tidyBids); $$('.ov-wanted .d-sub.tidy:not([data-c])', app).forEach(tidyWhere); $$('input[name="c"][placeholder*="@"]', app).forEach(i => { i.placeholder = calmT('اكتب تعليق…', 'Write a comment…'); }); $$('.ov-wanted > .scroll:not([data-c])', app).forEach(barOf); $$('.wm-note:not([data-c])', app).forEach(noteOf); $$('button:not([data-pen])', app).forEach(penOf);
    $$('.ov-chat .ohead h2 > span:not([data-c]), .ohead [data-action="seller"] h2 > span:not([data-c])', app).forEach(s => { s.dataset.c = '1'; s.textContent = s.textContent.replace(/ · (?:اضغط لعرض الملف|tap to view profile)$/, ''); });
    if (ui.tab === 'profile') { const m = $('#screen'); if ($('.set-row[data-action="logout"]', m)) meOf(m); const late = $('.set-row[data-action="mod-open"]:not([data-me])', m); if (late && $('.me-out', m)) admOf(late, m); $$('.me-g .set-row', m).forEach(meRow); } $$('.cmt-more:not([data-c])', app).forEach(dotsOf); $$('.convo-last:not([data-c]), .m-del:not([data-c])', app).forEach(goneOf); $$('.cv-acts button:not([data-c])', app).forEach(cvBar); $$('.btn.ok.done:not([data-c])', app).forEach(okOf); $$('.edit-btn:not([data-c])', app).forEach(b => { b.dataset.c = '1'; b.insertAdjacentHTML('afterbegin', icon(b.matches('.on') ? 'check' : 'edit', 'xs')); }); $$('.tab[data-tab="messages"] .ti:not([data-c])', app).forEach(t => { t.dataset.c = '1'; t.innerHTML = icon('chats'); }); $$('.ov-details [data-action="offer"] .bem:not([data-c])', app).forEach(e => { e.dataset.c = '1'; e.innerHTML = icon('tag', 'sm'); }); $$('.ov-details .d-sec > h3.al-h:not([data-c])', app).forEach(simBox); } };
  // every «تعديل / تحرير» button carries the pen, wherever it is
  const PEN = /^(?:تحرير|تعديل|عدّل|أعدّل|رفع \/ تعديل|Edit|Raise \/ edit)(?=\s|$)/;
  function penOf(b) {
    b.dataset.pen = '1'; const t = b.textContent.trim();
    if (b.matches('.edit-btn, .set-row, .opt') || !(PEN.test(t) || b.matches('[data-op="edit"]'))) { if (b.matches('.arch-ed.on')) b.insertAdjacentHTML('afterbegin', icon('check', 'xs')); return; }
    const s = b.querySelector('svg'); if (!s) return b.insertAdjacentHTML('afterbegin', icon('edit', 'xs'));
    if (!s.innerHTML.includes('M4 20h4')) s.outerHTML = icon('edit', b.matches('.act') ? 'sm' : 'xs');
  }
  // «حسابي»: the options in cards by subject, one short line each, the value at the end of the line
  const ME = [['my-bids'], ['fs-quick', 'look', 'open-lang', 'go-settings'], ['help-hub', 'invite']];
  // everything about help sits in one page behind «المساعدة والدعم»; the reviews are already in the numbers at the top
  const HUB = [['support-chat', 'problem-open', 'my-reports'], ['help', 'safety-tips', 'terms'], ['pay-demo']];
  OVR.helphub = {
    render(o) {
      const all = document.createElement('div'); all.innerHTML = profileMenuHTML();
      o.el.innerHTML = `<div class="ohead"><button class="ibtn" data-action="back" aria-label="${calmT('رجوع', 'Back')}">${icon('back', 'sm')}</button><h2>${calmT('المساعدة والدعم', 'Help & support')}</h2></div><div class="scroll"></div>`;
      HUB.forEach(ks => {
        const g = document.createElement('div'); g.className = 'set-group'; g.innerHTML = '<div class="set-card"></div>';
        ks.forEach(k => { const r = $(`.set-row[data-action="${k}"]`, all); if (r) g.firstChild.append(r); });
        if (g.firstChild.children.length) $('.scroll', o.el).append(g);
      });
      const pay = $('[data-action="pay-demo"] .si', o.el); if (pay) pay.innerHTML = icon('money', 'sm'); // the shield is the control panel's
    },
  };
  ACTIONS['help-hub'] = () => push('helphub');
  function meOf(root) {
    const out = $('.set-row[data-action="logout"]', root); if (!out) return;
    const inv = $('.set-row[data-action="invite"]', root);
    inv?.insertAdjacentHTML('beforebegin', `<button class="set-row" data-action="help-hub"><span class="si g">${icon('info', 'sm')}</span><span class="sb"><b>${calmT('المساعدة والدعم', 'Help & support')}</b></span><span class="chev">${icon('chevL', 'xs')}</span></button>`);
    [...HUB.flat(), 'my-reviews'].forEach(k => $(`.set-row[data-action="${k}"]`, root)?.remove());
    const gs = $$(':scope > .set-group', root), at = document.createElement('div'); at.className = 'me-groups'; gs[0].before(at);
    ME.forEach(ks => {
      const g = document.createElement('div'); g.className = 'set-group me-g'; g.innerHTML = '<div class="set-card"></div>';
      ks.forEach(k => { const r = $(k === 'look' ? '.look-row' : `.set-row[data-action="${k}"]`, root); if (r) g.firstChild.append(r); });
      at.append(g);
    });
    const rest = gs.flatMap(g => $$('.set-row', g)).filter(r => r !== out && r.dataset.action !== 'mod-open'), adm = $('.set-row[data-action="mod-open"]', root); if (rest.length) at.lastChild.firstChild.append(...rest); // anything new stays reachable
    out.className = 'me-out'; out.innerHTML = `${icon('logout', 'sm')}<b>${$('b', out).innerHTML}</b>`; at.append(out); if (adm) admOf(adm, root); gs.forEach(g => g.remove());
    $$('.me-g .set-row', at).forEach(meRow);
    // «اكتمال ملفك»: one line like the district's above it, naming the next missing thing; gone when nothing is missing
    const pc = $('.p-complete', root);
    if (pc) {
      const A = S.account, nx = [
        [!A.photo, 'photo-sheet', 'أضف صورة', 'Add a photo'], [!A.bio, 'edit-profile', 'أضف نبذة عنك', 'Add a bio'], [window.SOUQ_PHONE_CODE && !myPhone(), 'link-phone', 'أضف جوالك', 'Add your number'],
        [!A.email, 'link-email', 'أضف إيميلك', 'Add your email'], [!A.bday, 'edit-profile', 'أضف تاريخ ميلادك', 'Add your birthday']].find(x => x[0]);
      if (nx) pc.outerHTML = `<button class="p-hood p-next" data-action="${nx[1]}">${icon('user', 'xs')}<span class="p-hood-n">${calmT('كمّل ملفك', 'Complete your profile')}</span><em>${calmT(nx[2], nx[3])}</em></button>`; else pc.remove();
    }
    const st = $('.stats .stat span', root); if (st) st.textContent = calmT('نشطة', 'Active');
  }
  // admins only: the control panel stands alone in its own box, away from «بلاغاتي»
  function admOf(row, root) {
    const g = document.createElement('div'); g.className = 'set-group me-g me-adm'; g.innerHTML = `<h4>${calmT('لمدراء التطبيق فقط', 'App admins only')}</h4><div class="set-card"></div>`;
    $('.me-adm', root)?.remove(); g.lastChild.append(row); $('.me-out', root).before(g);
  }
  function meRow(r) {
    r.dataset.me = '1'; const k = r.dataset.action, s = $('.sb > span', r); if (!s) return;
    const t = s.textContent.trim(), v = k === 'fs-quick' ? t.split(' — ')[0] : k === 'open-lang' ? t.replace(/^\P{L}+/u, '') : k === 'my-reviews' ? (myReviews().length ? String(myRating()) : '') : k === 'mod-open' ? (r.matches('.hot') ? (t.match(/\d+/) || [''])[0] : '') : /^(my-bids|my-reports)$/.test(k) ? (t.match(/^\d+/) || [''])[0] : '';
    let e = $('.me-v', r); if (!e) { e = document.createElement('span'); e.className = 'me-v'; const ch = $('.chev', r); if (ch) ch.before(e); else { r.append(e); r.insertAdjacentHTML('beforeend', `<span class="chev">${icon('chevL', 'xs')}</span>`); } }
    if (e.textContent !== v) e.textContent = v; e.hidden = !v;
  }
  // the owner's «موجود للحين»: short, with the same two arrows the ad shows
  function okOf(b) { b.dataset.c = '1'; b.innerHTML = `${icon('sync', 'xs')} <span>${calmT('موجود للحين', b.closest('.ov-wanted') ? 'Still needed' : 'Still available')}</span>`; }
  // a comment's «…»: its own small button; «رد» is already beside it, so the menu does not repeat it
  function dotsOf(b) { b.dataset.c = '1'; b.innerHTML = icon('dots', 'sm'); }
  // the messages: line icons in place of the emoji, for a deleted message and in the edit bar
  function goneOf(n) { n.dataset.c = '1'; const t = [...n.childNodes].find(x => x.nodeType === 3 && x.nodeValue.includes('🚫')); if (!t) return; const [a, z] = t.nodeValue.split('🚫'), s = document.createElement('span'); s.className = 'c-gone-m'; s.innerHTML = icon('ban', 'xs'); s.append(z.trim()); t.replaceWith(a, s); }
  function cvBar(b) { b.dataset.c = '1'; const k = b.dataset.op, on = /إلغاء|Un/.test(b.textContent), i = b.querySelector('i:not(.ic)'); if (i && (k === 'pin' || k === 'mute')) { const s = document.createElement('span'); s.className = 'cv-i'; s.innerHTML = icon(k === 'pin' ? 'pushpin' : on ? 'bell' : 'bellOff', 'sm'); i.replaceWith(s); } }
  // every map: the privacy line is short enough to stay on one line
  function noteOf(n) { n.dataset.c = '1'; n.dataset.raw = ''; n.innerHTML = `${icon('shield', 'xs')}<span>${calmT('المواقع تقريبية على مستوى الحي', 'Locations are approximate')}</span>`; }
  // similar ads sit together in one light frame
  function simBox(h) { h.dataset.c = '1'; const s = h.closest('.d-sec'), row = s?.nextElementSibling; if (!row?.matches('.hs')) return; const b = document.createElement('div'); b.className = 'c-sim'; s.before(b); b.append(s, row); }
  // the 24-hour rule is one tap away instead of two lines on the page
  if (typeof EXPLAIN === 'object') EXPLAIN.bid24 = ['مدة السوم', 'السوم يبقى 24 ساعة، وبعدها تقدر تجدده أو ترفعه. يوصل للبائع في المحادثة.'];
  function tidyBids(s) {
    s.dataset.c = '1'; $('.bid-note', s)?.remove();
    $('h3', s)?.insertAdjacentHTML('beforeend', `<button type="button" class="c-info c-ask" data-action="explain" data-k="bid24" aria-label="مدة السوم">${icon('info', 'xs')}</button>`);
    const e = $('.bid-empty', s); if (e && /كن أول/.test(e.textContent)) e.textContent = 'كن أول من يسوم';
  }
  // same as the ad: the city under the price, district and distance in the info
  function tidyWhere(s) {
    const o = stack.find(x => x.el.contains(s)), r = o && reqById(o.data.id), [at, when] = s.children, b = o && $('.rq-loc b', o.el); if (!r || !when || !b) return;
    s.dataset.c = '1';
    const km = $('.num', at)?.textContent; at.textContent = reqCity(r); when.textContent = reqBumped(r) ? `حُدّث ${timeAgo(reqT(r))}` : timeAgo(r.createdAt); whenIcon(when);
    if (reqOk(r)) s.insertAdjacentHTML('beforeend', `<span class="top-ok" role="img" aria-label="${calmT('موجود للحين', 'Still needed')}" data-raw>${icon('sync', 'xs')}</span>`);
    if (r.hoodName) { b.classList.add('c-loc'); b.innerHTML = `${km ? `<small class="num">${esc(km)}</small>` : ''}<span>حي ${esc(r.hoodName)}</span>`; }
  }
  // the request page's top bar stands out once the page moves, like the ad's
  function barOf(s) { s.dataset.c = '1'; const h = s.parentElement.querySelector('.ohead'); s.addEventListener('scroll', () => h?.classList.toggle('solid', s.scrollTop > 8), { passive: true }); }
  new MutationObserver(dress).observe(app, { childList: true, subtree: true }); dress();

  /* ── the photo travels to the ad, and back to its card ──
     Any touch, wheel, back or a page that moved under it ends the trip at once: the real photo is simply there. */
  let trip = null;
  const plain = () => !calmOn() || calmStill() || document.documentElement.matches('.no-anim, [data-fs="lg"], [data-fs="xl"]');
  const whole = im => { // the ad shows the whole photo inside its frame: the rectangle the photo really covers
    const r = im.getBoundingClientRect(), nw = im.naturalWidth || r.width, nh = im.naturalHeight || r.height, z = Math.min(r.width / nw, r.height / nh);
    return { left: r.left + (r.width - nw * z) / 2, top: r.top + (r.height - nh * z) / 2, width: nw * z, height: nh * z };
  };
  const hide = im => { im.style.transition = 'none'; im.style.opacity = 0; };
  const show = im => { im.style.opacity = ''; requestAnimationFrame(() => { im.style.transition = ''; }); };
  const stop = () => trip?.end();
  const fly = (src, a, ra, target, rectOf, rb, ms, under) => {
    stop();
    const f = document.createElement('img'), px = o => ({ left: o.left + 'px', top: o.top + 'px', width: o.width + 'px', height: o.height + 'px' });
    f.className = 'c-fly' + (under ? ' under' : ''); f.alt = ''; f.src = src; Object.assign(f.style, px(a), { borderRadius: ra + 'px' });
    app.append(f); hide(target);
    const b = rectOf(target), t = trip = { done: false, end() { if (t.done) return; t.done = true; if (trip === t) trip = null; show(target); f.remove(); clearTimeout(cap); } };
    const cap = setTimeout(() => t.end(), ms + 900);
    const go = f.animate([{ ...px(a), borderRadius: ra + 'px' }, { ...px(b), borderRadius: rb + 'px' }], { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' });
    go.onfinish = () => { const ok = () => t.end(); target.complete ? ok() : target.addEventListener('load', ok, { once: true }); };
    const watch = () => { if (t.done) return; const n = rectOf(target); if (!target.isConnected || Math.abs(n.top - b.top) > 3 || Math.abs(n.left - b.left) > 3) return t.end(); requestAnimationFrame(watch); };
    requestAnimationFrame(watch);
  };
  ['touchstart', 'pointerdown', 'wheel', 'popstate'].forEach(k => window.addEventListener(k, stop, { capture: true, passive: true }));

  let from = null; // the card that was just tapped
  document.addEventListener('click', e => {
    from = null; if (plain()) return;
    const card = e.target.closest?.('[data-action]'); if (!card || card.dataset.action !== 'open' || card.closest('.sheet')) return;
    const box = card.querySelector('.media') || card, r0 = box.getBoundingClientRect();
    const im = [...card.querySelectorAll('img.ok')].find(i => { const r = i.getBoundingClientRect(); return r.width > 40 && Math.abs(r.left - r0.left) < 8; });
    if (im) from = { id: +card.dataset.id, src: im.currentSrc || im.src, rect: im.getBoundingClientRect(), t: performance.now() };
  }, true);
  const inner = o => $$('.d-photos img', o.el);
  setTimeout(() => {
    const _push = window.push, _pop = window.pop;
    window.push = push = function (type, data) {
      const f = from; from = null;
      const o = _push.apply(this, arguments);
      if (!f || type !== 'details' || +data?.id !== f.id || performance.now() - f.t > 600 || plain() || !o?.el) return o;
      const el = o.el; o.hero = true; el.classList.add('c-hero', 'in');
      setTimeout(() => el.classList.remove('c-hero'), 420);
      const im = inner(o)[0]; if (im) fly(f.src, f.rect, 17, im, whole, 18, 340);
      return o;
    };
    window.pop = pop = function () {
      const o = stack.at(-1); stop();
      const drag = o && (o.el.matches('.dragging, .swiped') || !!o.el.style.transform);
      if (!o || o.type !== 'details' || !o.hero || drag || plain()) return _pop.apply(this, arguments);
      // the photo on screen now; scrolled away or on another photo → the page just fades, nothing flies
      const sc = $('#dScroll', o.el), im = inner(o)[0], r = im && whole(im), v = sc?.getBoundingClientRect();
      const seen = im?.complete && im.naturalWidth && r.top >= v.top - 30 && Math.abs(im.getBoundingClientRect().left - $('.d-photos', o.el).getBoundingClientRect().left) < 8;
      const id = +o.data.id, src = im && (im.currentSrc || im.src);
      o.el.classList.add('c-leave');
      // the list under the ad is refreshed once the page has gone, so nothing blinks or waits on the way back
      const rv = refreshVisible; let x;
      refreshVisible = () => {};
      try { x = _pop.apply(this, arguments); } finally { refreshVisible = rv; }
      setTimeout(() => refreshVisible(), 460);
      if (!seen) return x;
      const root = topEl(), lim = root.getBoundingClientRect(), t = $$(`[data-action="open"][data-id="${id}"] .media img`, root).find(i => { const b = i.getBoundingClientRect(); return b.width > 40 && b.top > lim.top + 40 && b.bottom < lim.bottom - 24; });
      if (t) fly(src, r, 18, t, i => i.getBoundingClientRect(), 17, 320, true);
      return x;
    };
  }, 1000);

  /* ── one icon language: emoji inside the app's own words become its line icons (or go, when they only decorate).
     Chats, comments, titles and descriptions belong to people and stay as written. ── */
  if (!ICONS.sun) ICONS.sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  const TO = {};
  Object.entries({ bell: '🔔🔕📢', pin: '📍📌🏪', target: '🎯', check: '✅👍👌', chat: '💬🗨📨', shield: '🔒🛡🔑🪪🛟', tag: '🏷📦🛍🛒', trash: '🗑🧹', camera: '📷📸', mic: '🎙🎤', search: '🔎🔍👀', edit: '✏📝✍📥', flag: '🚩🚫⚠🎣', ban: '⛔', eyeOff: '🤬🙈', link: '🔗📎', image: '🖼', phone: '📞☎', mobile: '📱', mail: '✉📩', spark: '✨💡', money: '💰💸', clock: '⏳⌛⏰🗓⚡⏸', hand: '🤝', reply: '↩', gear: '⚙', sun: '☀', moon: '🌙', globe: '🌐', map: '🗺🏙', repost: '↺', house: '🏘🏠🏡', copy: '📋📑', refresh: '🔄', send: '🚀', plus: '🆕', wrench: '🛠🔧', play: '🎬', info: 'ℹ❓❔', user: '👤👥🙋👷', heart: '🤍❤💚', up: '⬆', car: '🚗🚙', sofa: '🛋', watch: '⌚', laptop: '💻', all: '📊' })
    .forEach(([k, v]) => { if (ICONS[k]) for (const c of v) TO[c] = k; });
  const EMO = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*\uFE0F?|ⓘ|↺)/gu;
  const KEEP = /[©®™♥♡▪☰-☿]/u;
  const THEIRS = '.bub, .msg, .msgs, .ch-list, .convo, .as-msgs, .composer, textarea, input, select, script, style, svg, .emo, .media, [data-emo], .leaflet-container, .d-title, .desc, .cmt, .cmt2, .cmt-b, .rc, .rc-b, .react, .rx, .bday, #bday, [data-action="open"] h3, .rv-txt, .c-e, .emoji-row';
  const swap = n => {
    const p = n.parentElement; if (!p || !EMO.test(n.nodeValue)) return; EMO.lastIndex = 0;
    if (p.closest(THEIRS)) return;
    const own = !n.nodeValue.replace(EMO, '').trim() && p.childNodes.length === 1; // the emoji is the icon itself (.e boxes)
    const out = document.createDocumentFragment(); let at = 0, did = false;
    for (const m of n.nodeValue.matchAll(EMO)) {
      const c = m[0], ch = [...c][0]; if (KEEP.test(ch) || ch === '⭐') continue;
      did = true;
      const k = c === 'ⓘ' ? 'info' : TO[ch] || (own ? 'spark' : ''), t = n.nodeValue.slice(at, m.index); at = m.index + c.length;
      if (t.trim()) out.append(t);
      if (k) { const i = document.createElement('i'); i.className = c === 'ⓘ' ? 'c-e c-info' : own ? 'c-e own' : 'c-e'; i.innerHTML = icon(k, 'xs'); out.append(i); }
    }
    if (!did) return;
    const rest = n.nodeValue.slice(at); if (rest.trim()) out.append(rest);
    n.replaceWith(out);
  };
  // a listing with no photo shows its section's own icon on a quiet ground
  const blank = root => root.querySelectorAll && root.querySelectorAll('.media .emo:not([data-c])').forEach(e => {
    e.dataset.c = '1';
    const c = e.closest('[data-id]'), it = c && (findL(+c.dataset.id) || (typeof reqById === 'function' && reqById(c.dataset.id)));
    e.classList.add('c-emo'); e.innerHTML = icon((it && CAT_ICON[it.cat]) || TO[[...e.textContent.trim()][0]] || 'tag');
  });
  const sweep = root => {
    if (!root.isConnected) return; // the computer draws the same icons as the phone
    blank(root.nodeType === 1 && root.matches('.emo') ? root.parentElement : root);
    if (root.nodeType === 3) return swap(root);
    if (root.nodeType !== 1 || root.closest(THEIRS)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) { EMO.lastIndex = 0; if (EMO.test(w.currentNode.nodeValue)) all.push(w.currentNode); }
    EMO.lastIndex = 0; all.forEach(n => { EMO.lastIndex = 0; swap(n); });
  };
  new MutationObserver(ms => ms.forEach(m => m.type === 'characterData' ? sweep(m.target) : m.addedNodes.forEach(sweep))).observe(document.body, { childList: true, subtree: true, characterData: true });
  sweep(document.body);
});

/* ── comments stay where you are: the box to write a reply opens under the comment itself, and posting never throws the page ── */
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const near = (sc, el) => { // only as far as needed to see it, above the bottom bar
    if (!sc || !el) return;
    const bar = sc.parentElement.querySelector(':scope > .d-bar, :scope > .rq-bar'), r = el.getBoundingClientRect(), v = sc.getBoundingClientRect();
    const low = v.bottom - (bar ? bar.offsetHeight : 0) - 14, top = v.top + 70;
    const by = r.bottom > low ? Math.min(r.bottom - low, r.top - top) : r.top < top ? r.top - top : 0;
    if (Math.abs(by) > 2) sc.scrollBy({ top: by, behavior: 'smooth' });
  };
  const box = o => { // the ad already has one box; the request's form and its number row are wrapped into the same kind
    const w = $('.cmt-compose', o.el); if (w) return w;
    const f = $('#rqC .rc-form', o.el); if (!f) return null;
    const d = document.createElement('div'); d.className = 'cmt-compose'; f.before(d);
    const ph = f.nextElementSibling; d.append(f); if (ph?.matches('.cmt-ph')) d.append(ph);
    return d;
  };
  const place = o => {
    if (!calmOn() || !o?.el) return;
    const id = o.type === 'details' ? o.replyTo?.id : o.rcTo?.id, at = id && $(`#${o.type === 'details' ? 'cm' : 'rc'}-${CSS.escape(id)}`, o.el), b = at && box(o);
    if (!b) return;
    b.classList.add('c-here');
    if (o.type !== 'details' && !$('.reply-bar', b)) b.insertAdjacentHTML('afterbegin', `<div class="reply-bar on">↩ رد على <b>@${esc(o.rcTo.by)}</b><button type="button" data-action="rc-reply-x" aria-label="إلغاء">✕</button></div>`);
    if (at.nextElementSibling !== b) at.after(b);
  };
  const _dr = OVR.details.render, _wr = OVR_WANTED.render;
  // the page is drawn again on every reply, translation or like, and what is above the comments settles a moment later:
  // the comment in front of you is held where it was until that is over (a touch or a wheel lets go at once)
  let free = false, held = 0, now = null; // now: the hold still running, so a second redraw keeps the same place
  ['touchstart', 'wheel', 'pointerdown'].forEach(k => window.addEventListener(k, () => { held++; }, { capture: true, passive: true }));
  const mark = o => {
    const sc = calmOn() && !free && o?.el && $('.scroll', o.el); if (!sc || sc.scrollTop < 40) return null;
    if (now && now.o === o && now.me === held && performance.now() < now.end) return now.m;
    const v = sc.getBoundingClientRect(), el = [...sc.querySelectorAll('.cmt2[id], .rc[id], #cmtSec, #rqC')].filter(e => e.offsetHeight).find(e => { const r = e.getBoundingClientRect(); return e.matches('.cmt2, .rc') ? r.bottom > v.top + 90 && r.top < v.bottom - 90 : r.top > v.top && r.top < v.bottom - 120; });
    return el && { id: el.id, top: el.getBoundingClientRect().top };
  };
  const hold = (o, m, ms = 420) => {
    if (!m) return; const me = ++held, end = performance.now() + ms; now = { o, m, me, end };
    const fix = () => { const sc = $('.scroll', o.el), el = sc && $('#' + CSS.escape(m.id), sc); if (!el) return; const by = el.getBoundingClientRect().top - m.top; if (Math.abs(by) > 1) sc.scrollTo({ top: sc.scrollTop + by, behavior: 'instant' }); };
    const run = () => { if (me !== held || !o.el.isConnected) return; fix(); if (performance.now() < end) setTimeout(run, 16); };
    fix(); setTimeout(run, 0);
  };
  const steady = fn => function (o) { const m = mark(o), r = fn.apply(this, arguments); place(o); hold(o, m); return r; };
  OVR.details.render = steady(_dr); OVR_WANTED.render = steady(_wr);
  const _jump = ACTIONS['cmt-jump']; ACTIONS['cmt-jump'] = function () { free = true; try { return _jump.apply(this, arguments); } finally { free = false; } };

  const _rep = ACTIONS['cmt-reply'], _rc = ACTIONS['rc-reply'];
  ACTIONS['cmt-reply'] = function (d, el) {
    const o = curOv('details'); if (!calmOn() || !o || isLoggedOut()) return _rep.apply(this, arguments);
    const c = findL(o.data.id)?.comments.find(x => x.id === d.c); if (!c) return;
    o.replyTo = { id: c.id, by: c.by }; o.focusCmt = true; haptic(6);
    OVR.details.render(o); setTimeout(() => near($('#dScroll', o.el), $('.cmt-compose', o.el)), 460);
  };
  ACTIONS['rc-reply'] = function (d, el) {
    const o = stack.at(-1), row = el?.closest?.('.rc'); if (!calmOn() || !row || !o || isLoggedOut()) return _rc.apply(this, arguments);
    const sc = $('.scroll', o.el), y = sc.scrollTop; $('.reply-bar', o.el)?.remove();
    o.rcTo = { id: row.id.slice(3), by: d.name }; place(o); sc.scrollTop = y; haptic(6);
    const i = $('#rqC input[name=c]', o.el); i.value = `@${d.name} `; i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length);
    setTimeout(() => near(sc, $('.cmt-compose', o.el)), 90);
  };
  ACTIONS['rc-reply-x'] = () => { const o = stack.at(-1); if (!o) return; o.rcTo = null; const i = $('#rqC input[name=c]', o.el); if (i) i.value = ''; OVR_WANTED.render(o); };

  // after posting: the page stays, and moves only if the new comment is out of sight
  const posted = (o, id) => { $('#' + CSS.escape(id), o.el)?.classList.add('fresh'); setTimeout(() => near($('.scroll', o.el), $('#' + CSS.escape(id), o.el)), 460); };
  const _add = window.addComment;
  window.addComment = addComment = function (lid) {
    const o = curOv('details'), r = _add.apply(this, arguments);
    if (o && calmOn()) posted(o, 'cm-' + findL(lid).comments.at(-1).id);
    return r;
  };
  const _f = EXTRA_FORMS.rc;
  EXTRA_FORMS.rc = function (f) {
    const o = stack.at(-1), r = reqById(f.dataset.id), n = r?.comments?.length || 0, to = o?.rcTo, out = _f.apply(this, arguments);
    const c = r?.comments?.at(-1); if (!calmOn() || !o || !c || r.comments.length === n) return out;
    if (to) { c.replyTo = { ...to }; o.rcTo = null; save(); }
    const i = $('#rqC input[name=c]', o.el); if (i) i.value = '';
    OVR_WANTED.render(o); posted(o, 'rc-' + c.id);
    return out;
  };
  const _menu = ACTIONS['cm-menu'];
  ACTIONS['cm-menu'] = function () { const r = _menu.apply(this, arguments); if (calmOn()) $$('.sheet [data-action="cm-reply"]').forEach(b => b.remove()); return r; };
}, 1200));

/* ── sign in: the email first, then «أو», then Google, Apple and WhatsApp as full-width buttons in one line ── */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof authBoxHTML !== 'function') return;
  if (typeof EN_DICT !== 'undefined' && !EN_DICT.has('أو')) EN_DICT.set('أو', 'or');
  const _box = authBoxHTML;
  authBoxHTML = function () {
    const h = _box.apply(this, arguments); if (!calmOn()) return h;
    const t = document.createElement('template'); t.innerHTML = h;
    const b = t.content.firstElementChild, form = b.querySelector('.au-form'), or = b.querySelector('.lg-or'); if (!form || !or) return h;
    b.classList.add('au-new'); or.firstElementChild.textContent = 'أو'; b.prepend(form, or);
    b.querySelectorAll('.au-btn').forEach(x => { [...x.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()).forEach(n => { const s = document.createElement('span'); s.className = 'au-t'; s.textContent = n.nodeValue.trim(); n.replaceWith(s); }); });
    return b.outerHTML;
  };
});

/* =========================================================
   Round 11 (phone): the start screens, the sell page's back button, the map's ads that hide and glide,
   one question open at a time, «حسابي» in frames, and a light home list.
   ========================================================= */
if (typeof EN_DICT !== 'undefined') Object.entries({
  'في أقرب وقت': 'As soon as possible',
}).forEach(([k, v]) => { if (!EN_DICT.has(k)) EN_DICT.set(k, v); });

document.addEventListener('DOMContentLoaded', () => {
  // questions: opening one closes the one that was open
  document.addEventListener('toggle', e => {
    const d = e.target; if (!d.matches?.('.faq > details') || !d.open) return;
    $$(':scope > details[open]', d.parentElement).forEach(x => { if (x !== d) x.open = false; });
  }, true);
});

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  /* 1) where you are: the automatic location, then the city and its districts in two boxes, each with its own search */
  // a thin bar that shows there is more to scroll (drawn here: phones hide their own); press it or drag it to move the list
  const moreBar = (el, y) => {
    const bar = document.createElement('i'), t = document.createElement('u'); bar.className = 'ob-sb' + (y ? ' y' : ''); bar.setAttribute('aria-hidden', 'true'); bar.append(t); el.after(bar);
    const dir = y || document.documentElement.dir === 'ltr' ? 1 : -1;
    const size = () => { const all = y ? el.scrollHeight : el.scrollWidth, see = y ? el.clientHeight : el.clientWidth, len = y ? bar.clientHeight : bar.clientWidth; return { all, see, len, th: Math.max(24, len * see / all) }; };
    const draw = () => {
      if (y) bar.style.height = el.clientHeight + 'px';
      const { all, see, len, th } = size();
      bar.style.visibility = all > see + 2 ? '' : 'hidden'; if (!len || all <= see + 2) return;
      const at = Math.min(1, Math.abs(y ? el.scrollTop : el.scrollLeft) / (all - see)) * (len - th);
      t.style[y ? 'height' : 'width'] = th + 'px'; t.style.transform = y ? `translateY(${at}px)` : `translateX(${dir * at}px)`;
    };
    el.addEventListener('scroll', draw, { passive: true }); new ResizeObserver(draw).observe(el); draw();
    let grab = null; // where on the thumb the finger holds it
    const pos = e => { const r = bar.getBoundingClientRect(), k = y ? bar.offsetHeight / r.height : bar.offsetWidth / r.width; return (y ? e.clientY - r.top : dir > 0 ? e.clientX - r.left : r.right - e.clientX) * k; };
    const go = e => { const { all, see, len, th } = size(), f = Math.max(0, Math.min(1, (pos(e) - grab) / (len - th))) * (all - see); if (y) el.scrollTop = f; else el.scrollLeft = dir * f; };
    bar.addEventListener('pointerdown', e => {
      const { all, see, len, th } = size(), at = Math.abs(y ? el.scrollTop : el.scrollLeft) / (all - see) * (len - th), p = pos(e);
      grab = p >= at && p <= at + th ? p - at : th / 2; bar.setPointerCapture(e.pointerId); bar.classList.add('on'); go(e);
    });
    bar.addEventListener('pointermove', e => { if (grab != null) go(e); });
    ['pointerup', 'pointercancel'].forEach(n => bar.addEventListener(n, () => { grab = null; bar.classList.remove('on'); }));
    return draw;
  };
  const _ob = obRender;
  obRender = function () {
    const old = $('#onboard .ob-box .ob-hoods'), was = old && { y: old.scrollTop, city: old.dataset.city };
    const x = _ob.apply(this, arguments);
    const mid = calmOn() && ob.step === 4 && $('#onboard .ob-mid'); if (!mid || $('.ob-box', mid)) return x;
    const q = $('.ob-search', mid), res = $('#obLocRes', mid), gps = $('[data-action="ob-gps"]', mid), sub = $('.ob-sub', mid), cs = $('.ob-cities', mid), hs = $('.ob-hoods', mid);
    if (!q || !gps || !cs || !hs) return x;
    const left = cs.scrollLeft, city = ui.obCity || cityOf(S.hood), name = v => (typeof LANG !== 'undefined' && LANG === 'en' ? T(v) : v);
    const find = (id, ph) => { const f = document.createElement('div'); f.className = 'f-search ob-search'; f.innerHTML = `${icon('search', 'xs')}<input id="${id}" class="input" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="search" data-raw>`; return f; };
    const box = (cls, h, f, el) => { const b = document.createElement('div'); b.className = 'ob-box ' + cls; b.innerHTML = `<div class="ob-box-h" data-raw>${h}</div>`; b.append(f, el); return b; };
    sub?.remove(); q.remove(); res?.remove(); gps.classList.add('ob-gps');
    const h1 = $('h1', mid), p = $('h1 + p', mid);
    h1.textContent = calmT('خلّنا نقرّب لك', 'What’s near you?');
    if (p) p.textContent = calmT('اختر مدينتك وحيّك، ونوريك الإعلانات القريبة منك. موقعك ما يظهر لأحد.', 'Pick your city and district and we’ll show you listings nearby. Your location is never shown to anyone.');
    const b1 = box('ob-b1', calmT('المدينة', 'City'), find('obCityQ', calmT('ابحث عن مدينتك', 'Search your city')), cs);
    const b2 = box('ob-b2', calmT(`أحياء ${esc(city)}`, `Districts in ${esc(name(city))}`), find('obHoodQ', calmT('ابحث عن حيّك', 'Search your district')), hs);
    gps.after(b1, b2);
    cs.scrollLeft = left;
    const on = $('.chip.on', cs); if (on && !left) { const a = cs.getBoundingClientRect(), b = on.getBoundingClientRect(); cs.scrollLeft += b.left + b.width / 2 - a.left - a.width / 2; }
    // the districts fill what is left of the screen above «التالي»
    const bot = $('#onboard .ob-bot'), z = hs.getBoundingClientRect().width / hs.offsetWidth || 1, room = bot ? (bot.getBoundingClientRect().top - hs.getBoundingClientRect().top) / z - 32 : 232;
    hs.style.maxHeight = Math.max(148, Math.min(330, Math.round(room))) + 'px';
    // the districts scroll inside their box: same place after a tap, otherwise at the chosen one
    hs.dataset.city = city; const pick = $('.chip.on', hs);
    if (was && was.city === city) hs.scrollTop = was.y; else if (pick) hs.scrollTop = pick.offsetTop - hs.offsetTop - (hs.clientHeight - pick.offsetHeight) / 2;
    const d1 = moreBar(cs), d2 = moreBar(hs, true);
    // each search filters its own box; a district of another city shows with its city's name, and choosing it moves the city too
    const none = (el, show, t) => { let n = $('.ob-none', el); if (!show) return n?.remove(); if (!n) { n = document.createElement('p'); n.className = 'ob-none'; n.dataset.raw = ''; el.append(n); } n.textContent = t; };
    const c1 = $('#obCityQ', mid), c2 = $('#obHoodQ', mid);
    c1.addEventListener('input', () => {
      const ws = placeWords(c1.value); let k = 0;
      $$('.chip', cs).forEach(b => { b.hidden = ws.length > 0 && !cityHit(b.dataset.c, ws); k += !b.hidden; });
      none(cs, !k, calmT('ما لقينا مدينة بهالاسم', 'No city with this name')); cs.scrollLeft = 0; d1();
    });
    c2.addEventListener('input', () => {
      const ws = placeWords(c2.value); let k = 0;
      $$('.chip.far', hs).forEach(b => b.remove());
      $$('.chip', hs).forEach(b => { b.hidden = ws.length > 0 && !hoodHit(b.dataset.v, ws, true); k += !b.hidden; });
      if (ws.length) Object.keys(HOODS).filter(h => HOODS[h].city !== city && hoodHit(h, ws)).slice(0, 12).forEach(h => { k++; const c = HOODS[h].city, full = name(h.replace(` - ${c}`, '')) , p = / \((.+)\)$/.exec(name(h)); hs.insertAdjacentHTML('beforeend', `<button class="chip far" data-action="ob-hood" data-v="${esc(h)}" data-raw><span>${esc(p ? name(h).slice(0, p.index) : full)}</span><small>${esc(p ? p[1] : name(c))}</small></button>`); });
      none(hs, !k, calmT('ما لقينا حي بهالاسم', 'No district with this name')); hs.scrollTop = 0; d2();
    });
    // another city is open but its district is not picked yet: «التالي» waits for it, so the old city's district is never kept by mistake
    const next = $('#onboard .ob-bot .btn.lime');
    if (next && cityOf(S.hood) !== city && hoodsOf(city).length) { next.dataset.action = 'ob-need'; next.classList.add('wait'); next.dataset.raw = ''; next.textContent = calmT(`اختر حيّك في ${city}`, `Pick your district in ${name(city)}`); }
    // the keyboard covers half the screen: the box being searched moves to the top
    [[c1, b1], [c2, b2]].forEach(([i, b]) => i.addEventListener('focus', () => setTimeout(() => b.isConnected && b.scrollIntoView({ block: 'start', behavior: 'smooth' }), 260)));
    return x;
  };
  ACTIONS['ob-need'] = () => {
    const b = $('#onboard .ob-b2'); if (!b) return; haptic(8);
    b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); b.classList.remove('ask'); void b.offsetWidth; b.classList.add('ask'); // the districts box lights up: this is what is missing
  };
  if ($('#onboard') && ob.step === 4) obRender();

  /* 2) the sell page has a back arrow like every other page */
  const _ra = renderAdd;
  renderAdd = function () {
    const x = _ra.apply(this, arguments), a = calmOn() && $('.appbar .acts', baseEl());
    if (a && !$('.add-back', a)) a.insertAdjacentHTML('afterbegin', `<button class="ibtn add-back" data-action="add-back" aria-label="رجوع">${icon('back', 'sm')}</button>`);
    return x;
  };
  if (ui.tab === 'add') renderTab();
  // signing in was dropped for another page: the picked page does not open by surprise later
  const _st = setTab;
  setTab = function () { if (ui.afterLink?.pick && isLoggedOut()) ui.afterLink = null; return _st.apply(this, arguments); };

  /* 3) both maps: the ads at the bottom glide with the finger, and hide to leave the whole screen to the map */
  const hider = (sh, carSel, cardSel) => {
    const car = $(carSel, sh), n = () => $$(cardSel, car).length, head = $('.sec', sh), more = $('.more', head);
    $('.grip', sh)?.remove();
    sh.insertAdjacentHTML('afterbegin', `<button type="button" class="m-grip" data-action="m-sheet" aria-label="${calmT('إخفاء الإعلانات', 'Hide listings')}">${icon('chev')}</button>`);
    more.innerHTML = `<span data-raw>${carSel === '#mCar' ? calmT('عرض الكل', 'View all') : calmT('اطلب شي', 'Request something')}</span>${icon('chevL', 'xs')}`; // the arrow points to the page it opens
    sh.insertAdjacentHTML('beforeend', '<button type="button" class="m-up" data-action="m-sheet" data-raw></button>');
    const up = $('.m-up', sh), req = carSel === '#wmCar';
    const lbl = () => { const k = n(); up.innerHTML = `${icon('chev', 'xs up')}<span>${k ? (req ? calmT(`اعرض الطلبات (${k})`, `Show requests (${k})`) : calmT(`اعرض الإعلانات (${k})`, `Show listings (${k})`)) : req ? calmT('اعرض الطلبات', 'Show requests') : calmT('اعرض الإعلانات', 'Show listings')}</span>`; };
    new MutationObserver(lbl).observe(car, { childList: true }); lbl();
    return head;
  };
  const glide = (o, sh, carSel, cardSel, pin, go) => {
    const car = $(carSel, o.el); if (!car || car.dataset.glide) return; car.dataset.glide = '1';
    let raf = 0, end = 0;
    const mark = () => {
      raf = 0; if (o.byTap) return;
      const r = car.getBoundingClientRect(), mid = r.left + r.width / 2; let best = null, bd = 1e9;
      $$(cardSel, car).forEach(c => { const b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd) { bd = d; best = c; } });
      if (!best || best.classList.contains('sel')) return;
      $$(cardSel, car).forEach(c => c.classList.toggle('sel', c === best)); pin(best.dataset.id);
    };
    car.addEventListener('scroll', () => { clearTimeout(end); end = setTimeout(() => { o.byTap = false; }, 160); if (!raf) raf = requestAnimationFrame(mark); }, { passive: true });
    car.addEventListener('pointerdown', () => { o.byTap = false; }, { passive: true });
    // a tap on a side card only brings it to the middle (and moves the map to it); the card in the middle opens.
    // a finger that slips a little is still a tap, not a slide
    let tp = null, moved = 0;
    car.addEventListener('scroll', () => { moved = Date.now(); }, { passive: true });
    car.addEventListener('touchstart', e => { tp = e.touches.length === 1 && Date.now() - moved > 120 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
    car.addEventListener('touchend', e => {
      const p = tp, f = e.changedTouches[0], b = e.target.closest?.('[data-action]'); tp = null;
      if (!p || !b || !car.contains(b) || Date.now() - p.t > 450 || Math.hypot(f.clientX - p.x, f.clientY - p.y) > 14) return;
      if (e.cancelable) e.preventDefault(); b.click();
    });
    car.addEventListener('click', e => {
      const c = e.target.closest(cardSel); if (!c) return; o.pick = c.dataset.id; if (c.classList.contains('sel')) return;
      e.preventDefault(); e.stopImmediatePropagation(); go(c.dataset.id); haptic(5);
      $$(cardSel, car).forEach(m => m.classList.toggle('sel', m === c)); pin(c.dataset.id);
    }, true);
    const head = hider(sh, carSel, cardSel);
    // the handle and the title follow the finger down
    let y0 = null, dy = 0;
    const down = e => { if (e.target.closest('.more')) return; y0 = e.touches[0].clientY; dy = 0; };
    const move = e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 4) { sh.classList.add('drag'); sh.style.transform = `translateY(${dy}px)`; } };
    const up2 = () => { if (y0 == null) return; y0 = null; sh.classList.remove('drag'); sh.style.transform = ''; if (dy > 46) { sh.classList.add('collapsed'); haptic(5); } };
    [$('.m-grip', sh), head].forEach(h => { h.addEventListener('touchstart', down, { passive: true }); h.addEventListener('touchmove', move, { passive: true }); h.addEventListener('touchend', up2); h.addEventListener('touchcancel', up2); });
  };
  ACTIONS['m-sheet'] = (d, el) => { el.closest('.near-sheet')?.classList.toggle('collapsed'); haptic(5); };
  const M = OVR.map, WM = typeof OVR_WMAP === 'object' ? OVR_WMAP : OVR.wmap;

  /* the map opened from the home shows what the home shows: requests sit with the ads, each as a stand-in with a number below zero */
  const reqNo = r => -(hashStr(r.id) % 1e9) - 1, reqOf = n => (S.buyerRadars || []).find(r => reqNo(r) === +n);
  const standIn = r => ({ id: reqNo(r), req: r, title: r.item, price: r.maxPrice || 0, cat: r.cat, hood: r.hoodName, ...reqSpot(r) });
  const mapReqs = o => {
    const d = o.data; if (!d.kind || d.kind === 'sale' || d.f?.brand) return [];
    const a = !d.center && !d.view && d.area, c = d.center || here();
    return (S.buyerRadars || []).filter(r => !r.done).filter(r => { const p = reqSpot(r);
      return d.view ? d.view.contains([p.lat, p.lng]) : !a ? haversine(c, p) <= d.radius : a.hood ? r.hoodName === a.hood : a.city ? reqCity(r) === a.city : regionOfCity(reqCity(r)) === a.region; }).map(standIn);
  };
  const _mb = M.base;
  M.base = function (o) { const rs = mapReqs(o); return o.data.kind === 'want' ? rs : _mb.apply(this, arguments).concat(rs); };
  const _pbw = priceBadge; priceBadge = function (l) { return l?.req ? { cls: 'want' } : _pbw.apply(this, arguments); };
  const _mh = miniHTML; miniHTML = function (l) { return l?.req ? '<button class="card mini"></button>' : _mh.apply(this, arguments); }; // redrawn by mapCardHTML right after
  const _mch = mapCardHTML;
  mapCardHTML = function (l) {
    const r = l?.req; if (!r) return _mch.apply(this, arguments);
    return `<button class="card mini mcard c-want" data-action="map-req" data-id="${l.id}">
      <span class="c-tag">${icon('wanted', 'xs')}${calmT('مطلوب', 'Wanted')}</span>
      <span class="mc-img">${r.photo ? `<div class="media loaded"><img src="${esc(r.photo)}" class="ok" alt="" loading="lazy"></div>` : `<span class="mc-ico">${reqIco(r)}</span>`}</span>
      <span class="mc-b"><b class="mc-t">${esc(r.item)}</b><span class="mc-p num">${r.maxPrice ? `<small>${calmT('حتى', 'up to')}</small> ${fmt(r.maxPrice)} <small>${SAR}</small>` : `<small>${calmT('حسب العرض', 'Open budget')}</small>`}</span>
      ${r.name ? `<span class="mc-s"><span class="h2-ava">${esc(String(r.name).trim().charAt(0))}</span>${esc(r.name)}</span>` : ''}
      <span class="mc-m">${icon('pin', 'xs')} ${esc(r.hoodName || '')} · <span class="num">${kmOf(reqDist(r))}</span> كم</span></span></button>`;
  };
  window.__souqReqOf = reqOf;
  ACTIONS['map-req'] = (d, el) => { const r = reqOf(d.id); if (r) ACTIONS['req-open']({ id: r.id }, el); };
  // the sheet holds ads and requests now, so its title is not «عروض»
  const mapTitle = o => {
    const h = $('#mSheet .sec h2', o.el); if (!h) return;
    const w = o.data.kind === 'want', t = h.textContent, n = calmT(w ? 'طلبات' : 'إعلانات', w ? 'Requests' : 'Listings');
    if (t === 'عروض قريبة') h.textContent = calmT(w ? 'الطلبات القريبة' : 'الإعلانات القريبة', w ? 'Nearby requests' : 'Nearby listings');
    else if (t === 'عروض في هالمنطقة') h.textContent = calmT(n + ' هالمنطقة', n + ' in this area');
    else if (t.startsWith('عروض حول حي ')) h.textContent = calmT(t.replace('عروض', n), `${n} around ${T(t.slice(12))}`);
    else if (t.startsWith('عروض في ')) h.textContent = calmT(t.replace('عروض', n), `${n} in ${T(t.slice(8))}`);
  };
  const _mu = M.update;
  M.update = function (o) {
    const x = _mu.apply(this, arguments);
    $$('.mpin.want:not([data-w])', o.el).forEach(p => { p.dataset.w = '1'; const r = reqOf(p.dataset.id); p.innerHTML = icon('wanted', 'xs') + (r?.maxPrice ? shortPrice(r.maxPrice) : ''); });
    const em = o.data.kind === 'want' && $('#mCar .empty', o.el); if (em) em.textContent = calmT('ما فيه طلبات هنا. حرّك الخريطة أو صغّرها', 'No requests here. Move the map or zoom out');
    mapTitle(o); if (o.map && !o.ttl) { o.ttl = 1; o.map.on('moveend', () => mapTitle(o)); }
    return x;
  };
  const _msl = M.select;
  M.select = function (o, id) {
    const x = _msl.apply(this, arguments), r = +id < 0 && reqOf(id);
    if (r && o.map) { const p = reqSpot(r); o.map.panTo([p.lat, p.lng], { animate: true, duration: .8, easeLinearity: .15 }); }
    return x;
  };
  // «عرض كقائمة» from the home's map is the home itself, on the section picked on the map
  const _mall = ACTIONS['map-all'];
  ACTIONS['map-all'] = (d, el) => {
    const o = curOv('map'); if (!o?.data.kind || ui.tab !== 'home') return _mall(d, el);
    const cat = o.data.cat !== undefined ? o.data.cat || 'all' : ui.cat;
    if (calmOn()) S.settings.homeView = 'list'; save(); pop();
    if (cat !== ui.cat) ACTIONS.cat({ cat }); else refreshHomeList();
  };

  const wire = (ov, sh, car, card, pinSel, key) => {
    const _r = ov.render, _s = ov.select, _f = ov.refresh;
    // back from an ad: the card that was opened is the one in the middle
    ov.refresh = function (o) {
      const x = _f.apply(this, arguments), el = calmOn() && $(car, o.el), c = el && o.pick && $$(card, el).find(m => m.dataset.id === String(o.pick)); if (!c) return x;
      $$(card, el).forEach(m => m.classList.toggle('sel', m === c)); $$(pinSel, o.el).forEach(p => p.classList.toggle('sel', String(p.dataset[key]) === String(o.pick)));
      const a = el.getBoundingClientRect(), b = c.getBoundingClientRect(); el.scrollLeft += b.left + b.width / 2 - a.left - a.width / 2;
      return x;
    };
    ov.render = function (o) {
      const x = _r.apply(this, arguments), s = $(sh, o.el);
      if (s && !calmOn()) hider(s, car, card); // the computer: the same two buttons, a click opens the ad at once
      else if (s) glide(o, s, car, card, id => $$(pinSel, o.el).forEach(p => p.classList.toggle('sel', String(p.dataset[key]) === String(id))), id => ov.select(o, id, true));
      return x;
    };
    ov.select = function (o, id, scroll) {
      if (!scroll && $(sh, o.el)?.classList.contains('collapsed')) return; // hidden stays hidden, and the map stays where the finger left it
      if (scroll) { o.byTap = true; $(sh, o.el)?.classList.remove('collapsed'); clearTimeout(o.byT); o.byT = setTimeout(() => { o.byTap = false; }, 900); }
      return _s.apply(this, arguments);
    };
  };
  // some sellers show their exact place, so the ads map does not say every place is approximate (each ad says which it is); requests always are, so their map keeps the line
  const _mrn = M.render; M.render = function (o) { const x = _mrn.apply(this, arguments); $('.wm-note', o.el)?.remove(); return x; };
  wire(M, '#mSheet', '#mCar', '.mini', '.mpin', 'id'); wire(WM, '#wmSheet', '#wmCar', '.wanted[data-id]', '.mpin[data-rid]', 'rid');

  /* 4) «حسابي»: the four sections and what is in them share one frame */
  const _rp = renderProfile;
  renderProfile = function () {
    const x = _rp.apply(this, arguments), t = calmOn() && $('.ptabs', baseEl()), b = $('#pBody', baseEl());
    if (t && b && !t.closest('.me-box')) { const w = document.createElement('div'); w.className = 'me-box'; t.before(w); w.append(t, b); layoutSegs(w); }
    // a green word is not clearly a button: the same framed button as «تنبيه جديد»
    if (t && b) $$('.link[data-action="req-new"], .empty .link', b).forEach(l => {
      const sec = l.closest('.sec'), t2 = l.textContent.replace(/^\s*\+\s*/, '').trim();
      l.className = 'btn block outline'; l.innerHTML = icon('plus', 'sm') + ' '; l.append(t2);
      if (sec) { l.classList.add('me-new'); sec.after(l); } else l.previousElementSibling?.matches('br') && l.previousElementSibling.remove();
    });
    return x;
  };
  if (ui.tab === 'profile' && !stack.length) renderTab();

  /* 5) settings: «حذف الحساب» looks like «تسجيل الخروج» */
  const _se = OVR.settings.render;
  OVR.settings.render = function (o) {
    const x = _se.apply(this, arguments), r = calmOn() && $('.set-row[data-action="del-account"]', o.el); if (!r) return x;
    const g = r.closest('.set-group'), b = document.createElement('button');
    b.className = 'me-out'; b.dataset.action = 'del-account'; b.innerHTML = `${icon('trash', 'sm')}<b>${$('b', r).innerHTML}</b>`;
    r.remove(); g.after(b); if (!$('.set-row', g)) g.remove();
    return x;
  };

  /* 6) the home list: a card far from the screen is not drawn, so long lists of big photos stay light on the phone */
  const _rh = renderHome;
  const inH = e => { const c = getComputedStyle(e); return e.offsetHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth); }; // the reserved height is the inside of the card only
  renderHome = function () {
    // the same view drawn again keeps every card's height, so the page stays exactly where it was
    const v = h2View() + document.documentElement.dataset.fs, was = new Map(); if (calmOn() && $('#homeGrid', baseEl())?.dataset.v === v) $$('#homeGrid :is(.h2-card, .h2-row)', baseEl()).forEach(e => was.set(e.dataset.action + e.dataset.id, inH(e)));
    const x = _rh.apply(this, arguments), g = calmOn() && $('#homeGrid', baseEl()), c = g && $('.h2-card:not(.c-want), .h2-row:not(.c-want)', g);
    if (c) { const h = inH(c); if (h > 0) g.style.setProperty('--ch', h + 'px'); const u = g.querySelector('.rq-u'), w = u && inH(u); if (w > 0) g.style.setProperty('--cw', w + 'px'); g.dataset.v = v; g.classList.add('lite'); if (was.size) $$('.h2-card, .h2-row', g).forEach(e => { const k = was.get(e.dataset.action + e.dataset.id); if (k > 0) e.style.containIntrinsicHeight = `auto ${k}px`; }); }
    return x;
  };
  if (ui.tab === 'home' && !stack.length) refreshHomeList();
}, 1500));

/* =========================================================
   A request is an ad: its page, its owner's tools and its advertiser's profile use the sale page's own pieces.
   What stays different is the meaning: «حتى» before the price, «قدّم عرضك», when it is needed, when it ends.
   The refresh time (postedAt) and «موجود للحين» (confirmed) travel with the request like its other details.
   ========================================================= */
window.reqT = r => Math.max(r.createdAt || 0, Math.min(Date.now(), +r.postedAt || 0));
window.reqBumped = r => reqT(r) - (r.createdAt || 0) > 3600e3;
window.reqOk = r => !r.done && r.confirmed === todayStr();
window.reqRef = r => refOf(hashStr(r.id));
window.addEventListener('DOMContentLoaded', () => { if (typeof RQ_DATA_KEYS !== 'undefined') ['postedAt', 'confirmed'].forEach(k => RQ_DATA_KEYS.includes(k) || RQ_DATA_KEYS.push(k)); });
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const W = OVR.wanted, P = OVR.seller; if (!W?.render) return;
  const _w = W.render;
  W.render = function (o) {
    const x = _w.apply(this, arguments), r = reqById(o.data.id), body = $('.rq-v2', o.el), head = $('.d-head-body', body || o.el);
    if (!r || !body || !head) return x; // the computer shows the same page as the phone
    const mine = reqMine(r), svc = r.type === 'service', bar = $('.ohead', o.el);
    $('h2', bar).textContent = reqCatName(r);
    $('[data-action="report"]', bar)?.classList.add('rep-h');
    // «مطلوب» takes the price tag's place; the row above the title stays only for «يبيه اليوم» / «مغلق»
    const top = $('.d-top', head), row = $('.d-toprow', head), urg = $('.pill', row), kind = $('.rq-kind', row);
    $('.rq-bud', top)?.remove(); if (kind) { kind.className = 'c-tag rq-tag'; top.append(kind); }
    if (urg) $('.d-tags', row).replaceChildren(urg); else row?.remove();
    $('.d-price', top).innerHTML = r.maxPrice ? `<small class="rq-to" data-raw>${calmT('حتى', 'up to')}</small> ${fmt(r.maxPrice)} <small>ر.س</small>` : `<span class="rq-any">حسب العرض</span>`;
    // the photo leads the same card, like the ad's
    const ph = $(':scope > .rq-photo', body); if (ph) $('.d-ad', body).prepend(ph);
    // the account: the same box, rating and follow button
    const nm = mine ? USER.name : r.name, inf = sellerInfo(nm), stars = mine ? +myRating() || 0 : inf.ratingCount ? inf.rating : 0;
    const box = `<div class="seller slim ${mine ? '' : 'tap'}" ${mine ? '' : `data-action="seller" data-name="${esc(nm)}" role="button" tabindex="0"`}>${avaHTML(nm, '', true)}
      <div class="seller-b"><b>${esc(nm)}${mine ? ' (أنت)' : ''}</b><span>${stars ? `⭐ ${stars}` : calmT('معلن جديد', 'New advertiser')}${mine || inf.real || bigText() ? '' : calmT(' · يرد خلال ساعة', ' · replies in 1h')}</span></div>${mine ? '' : followBtnHTML(nm)}</div>`;
    const old = $('.seller', head); if (old) old.outerHTML = box; else $('.d-sub', head).insertAdjacentHTML('afterend', box);
    const dh = $('.d-sec.first h3', body); if (dh) dh.textContent = 'الوصف';
    // the info list: the ad's name for it, and the rows it was missing
    const info = [...$$('.d-sec > h3', body)].find(h => /^معلومات الطلب/.test(h.textContent)), specs = info && $('.specs', info.parentElement);
    if (specs) {
      info.textContent = 'المعلومات';
      const mk = (k, v) => { const e = document.createElement('div'); e.className = 'spec'; e.innerHTML = `<span>${k}</span><b>${v}</b>`; return e; };
      const when = [...specs.children].find(e => /^متى يحتاجه/.test(e.textContent)), ref = reqRef(r);
      const date = new Date(r.createdAt).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
      const add = [mk('الفئة', esc(reqCatName(r))), mk('تاريخ النشر', date)];
      if (when) when.before(...add); else specs.append(...add);
      specs.append(mk('رقم الإعلان', `<span class="d-ref"><span class="num">#${ref}</span><button type="button" class="d-copy" data-action="copy-ref" data-id="${hashStr(r.id)}" aria-label="انسخ رقم الإعلان">${icon('copy', 'xs')}</button></span>`));
    }
    const end = body.lastElementChild;
    // the owner's tools: the ad's own bar, in the ad's place; delete at the end of the page
    if (mine) {
      const stat = (ic, n, lb) => `<span class="ob-st">${icon(ic, 'xs')} <b class="num">${n}</b> ${lb}</span>`;
      head.insertAdjacentHTML('beforeend', `<div class="own-bar"><div class="ob-stats">${stat('chat', (r.comments || []).length, 'تعليق')}${stat('tag', (r.responses || []).length, calmT('عرض', (r.responses || []).length === 1 ? 'offer' : 'offers'))}</div>
        ${r.done ? `<div class="ob-sold"><span class="sold-tag">${calmT('الطلب مغلق', 'Request closed')}</span><button class="btn lime" data-action="req-reopen" data-id="${r.id}">↺ إعادة نشر</button></div>` : `<div class="ob-acts">
        <button class="btn" data-action="req-edit" data-id="${r.id}">${icon('edit', 'sm')} تعديل</button>
        ${reqOk(r) ? '<button class="btn ok done" disabled aria-disabled="true">✓ موجود للحين</button>' : `<button class="btn ok" data-action="req-ok" data-id="${r.id}">${icon('sync', 'xs')} <span>${calmT('موجود للحين', 'Still needed')}</span></button>`}
        <button class="btn" data-action="req-done" data-id="${r.id}">${calmT('حصّلته', 'Found it')}</button></div>`}</div>`);
      $('.rq-bar', o.el)?.remove();
      end.insertAdjacentHTML('beforebegin', `<div class="d-sec owner-settings"><button class="btn block del-l" data-action="req-del" data-id="${r.id}">${icon('trash', 'sm')} حذف الطلب</button></div>`);
    }
    // similar requests: near this one first (15 km), else the nearest ones; none = no section
    const at = reqSpot(r), far = q => haversine(at, reqSpot(q));
    const all = (S.buyerRadars || []).filter(q => q.id !== r.id && !q.done && !reqMine(q) && q.type === r.type && (svc || q.cat === r.cat)).sort((a, b) => far(a) - far(b));
    const same = svc ? all.filter(q => q.scat === r.scat) : all, pool = same.length ? same : all;
    const near = pool.filter(q => far(q) <= 15), sim = (near.length >= 2 ? near : pool).slice(0, 6);
    const simT = !same.length ? calmT('طلبات خدمات ثانية', 'Other service requests') : near.length >= 2 ? calmT('طلبات مشابهة قريبة', 'Similar requests nearby') : calmT('طلبات مشابهة', 'Similar requests');
    if (sim.length) end.insertAdjacentHTML('beforebegin', `<div class="c-sim"><div class="d-sec" style="padding-bottom:0"><h3>${simT}</h3></div><div class="hs" style="margin:0 -18px">${sim.map(q => `<button class="card mini" data-action="req-open" data-id="${q.id}">
      <div class="media loaded" data-emo="🛍️">${q.photo ? `<img src="${esc(q.photo)}" class="ok" alt="" loading="lazy" decoding="async" onerror="imgFail(this)">` : `<span class="mc-ico">${reqIco(q)}</span>`}</div>
      <div class="card-b"><h3>${esc(q.item)}</h3><div class="price num">${q.maxPrice ? `<small>${calmT('حتى', 'up to')}</small> ${fmt(q.maxPrice)} ${SAR}` : 'حسب العرض'}</div><div class="meta">${esc(q.hoodName || '')} · <span class="km num">${kmOf(reqDist(q))} كم</span></div></div></button>`).join('')}</div></div>`);
    return x;
  };
  // once a day, like the ad: the request says «حُدّث» and goes back to the top of its list
  ACTIONS['req-ok'] = d => {
    const r = reqById(d.id); if (!r || !reqMine(r) || r.done) return;
    if (!reqOk(r)) { r.confirmed = todayStr(); r.postedAt = Date.now(); save(); haptic(12); }
    toast(calmT('حدّثنا طلبك، صار في أول القائمة', 'Request refreshed, now at the top')); refreshVisible();
  };

  /* the profile lists everything the person posted, requests too, and does not call them a seller */
  if (P?.render) {
    const _p = P.render;
    P.render = function (o) {
      const x = _p.apply(this, arguments); if (!calmOn()) return x;
      const rs = (S.buyerRadars || []).filter(r => !r.done && !reqMine(r) && r.name === o.data.name).sort((a, b) => reqT(b) - reqT(a));
      const h = [...$$('.d-sec > h3', o.el)].find(e => /^إعلانات البائع/.test(e.textContent)), list = h?.closest('.d-sec').nextElementSibling;
      if (h) {
        const c = $('.c', h), n = $('.stats .stat b', o.el);
        h.firstChild.textContent = calmT('الإعلانات ', 'Ads ');
        if (rs.length) {
          if (c) c.textContent = +c.textContent + rs.length; if (n) n.textContent = +n.textContent + rs.length;
          const cards = rs.map((r, i) => window.__reqCard(r, i)).join(''), grid = $('.h2-grid', list);
          if (grid) grid.insertAdjacentHTML('beforeend', cards); else list.innerHTML = h2Wrap(cards, 'grid');
        }
      }
      const b = $('[data-action="rate-seller"]', o.el); if (b) b.textContent = calmT('⭐ قيّم المعلن', '⭐ Rate advertiser');
      return x;
    };
  }

  /* a request's number opens it from the search, like an ad's */
  const _ps = push;
  push = function (type, data = {}) {
    const q = type === 'results' && String(data?.f?.q || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)), m = q && /^(?:#|رقم\s*(?:ال)?[اإ]علان\s*:?\s*#?)?\s*([1-9]\d{7})$/.exec(q);
    const r = m && idOfRef(q) == null && (S.buyerRadars || []).find(k => !k.done && reqRef(k) === +m[1]);
    return r ? _ps.call(this, 'wanted', { id: r.id }) : _ps.apply(this, arguments);
  };

  /* full-screen photos: one tap leaves the photo alone on the screen, another brings the buttons back.
     The tap waits a moment, so two quick taps still zoom */
  const _ol = openLightbox;
  openLightbox = function () {
    const x = _ol.apply(this, arguments), lb = $$('#app > .lightbox').at(-1), tr = lb && $('.lb-track', lb);
    if (!calmOn() || !tr || lb.dataset.tap) return x; lb.dataset.tap = '1';
    const hint = $('.lb-hint', lb); if (hint) { hint.dataset.raw = ''; hint.textContent = calmT('ضغطة تخفي الأزرار، وضغطتين للتكبير', 'Tap to hide the buttons, double-tap to zoom'); }
    // a finger's second tap already zoomed; the browser's own double-click right after it would undo that
    let touchAt = 0; tr.addEventListener('dblclick', e => { if (Date.now() - touchAt < 600) e.stopImmediatePropagation(); }, true);
    const flip = () => lb.classList.toggle('bare'), on = new Set();
    let wait = 0, last = 0, tap = null;
    tr.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') touchAt = Date.now();
      on.add(e.pointerId); const now = Date.now(), quick = now - last < 280; last = quick ? 0 : now;
      if (wait) { clearTimeout(wait); wait = 0; if (!quick) flip(); }
      tap = on.size === 1 && !quick ? { x: e.clientX, y: e.clientY, t: now } : null;
    });
    tr.addEventListener('pointerup', e => {
      on.delete(e.pointerId); const p = tap; tap = null;
      if (p && Date.now() - p.t < 350 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) wait = setTimeout(() => { wait = 0; flip(); }, 290);
    });
    tr.addEventListener('pointercancel', e => { on.delete(e.pointerId); tap = null; });
    return x;
  };
}, 1550));


/* appearance: three small screens (light, dark, half and half) instead of three icons; same place, same action */
{
  const _sh = segHTML, scr = c => `<i class="${c}"><u></u><u></u><u></u></i>`;
  segHTML = function (key, opts, value, action) {
    if (key !== 'theme' || !calmOn()) return _sh.apply(this, arguments);
    const all = [['light', scr('L') + '</span>نهاري'], ['dark', scr('D') + '</span>ليلي'], ['auto', scr('L') + scr('D half') + '</span>تلقائي']].map(([v, h]) => [v, `<span class="th-p" aria-hidden="true">${h}`]);
    return _sh.call(this, key, all, value, action).replace('class="seg"', 'class="seg th-seg"');
  };
}

/* the internet drops or comes back: say so, so a page that stops updating is not a mystery */
window.addEventListener('offline', () => toast('انقطع النت — ما فيه تحديث لين يرجع'));
window.addEventListener('online', () => toast('رجع النت'));
