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
  let micReset = false;
  const releaseMic = async () => {
    if (!micReset) return; micReset = false;
    if (document.querySelector('#sheet-root .voice')) return;
    if (typeof rec !== 'undefined' && rec.mr && rec.mr.state === 'recording') return;
    try { const p = await navigator.permissions?.query({ name: 'microphone' }); if (!p || p.state !== 'granted') return; } catch { return; }
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch { }
  };
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(n => {
    const SR = window[n]; if (!SR) return;
    const W = function (...a) {
      const r = new SR(...a);
      r.addEventListener?.('end', () => { micReset = true; setTimeout(releaseMic, 700); });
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
  const fActive = () => (typeof h2SortKey === 'function' && h2SortKey() !== 'auto') || !!S.settings.homeConfirmed;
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
      'h2-view': d => { S.settings.homeView = d.v; after(); },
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
          ${favs.length ? `<div class="h2-rows">${favs.map((l, i) => h2RowHTML(l, i)).join('')}</div>`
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
        <button class="opt" data-action="add-sell"><span class="e">🏷️</span><span><b>أبيع شي</b><span>أضف إعلان بالصور أو بصوتك</span></span></button>
        <button class="opt" data-action="add-want"><span class="e">🔎</span><span><b>أدوّر على شي</b><span>اكتب وش تبي وكم ميزانيتك، ونعرضه في «مطلوب»</span></span></button>
      </div>`);
  };
  ACTIONS['add-sell'] = () => { closeSheet(true); _tab({ tab: 'add' }); };
  ACTIONS['add-want'] = () => { closeSheet(true); ACTIONS['req-new']({}); };
}, 0));
