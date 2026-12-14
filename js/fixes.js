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
