/* =========================================================
   نسخة الكمبيوتر — تشتغل بس على الشاشات العريضة (1024+)
   نفس التطبيق ونفس البيانات، بس بتصميم عريض: شريط علوي، شبكة إعلانات، نوافذ في الوسط.
   «عرض الجوال» يرجّع إطار الجوال كمعاينة (ويتذكر اختيارك).
   ========================================================= */
(() => {
  const KEY = 'souq_view';
  const wide = () => window.matchMedia('(min-width: 1024px)').matches;
  const wantPhone = () => { try { return localStorage.getItem(KEY) === 'phone'; } catch { return false; } };
  const html = document.documentElement;
  const apply = () => {
    const desk = wide() && !wantPhone();
    html.classList.toggle('desk', desk);
    if (desk) try { localStorage.setItem('souq.swHint', '1'); } catch { } // «swipe to the next ad» is a phone's hint
    html.classList.toggle('phone-view', wide() && wantPhone());
    if (desk) document.documentElement.style.setProperty('--safe-t', '0px'); else document.documentElement.style.removeProperty('--safe-t');
  };
  apply(); // قبل أول رسم عشان ما يرمش
  window.addEventListener('resize', () => { const was = html.classList.contains('desk'); apply(); fitText(); if (was !== html.classList.contains('desk') && typeof renderTab === 'function') { deskSync(); renderTab(); } });

  /* one comfortable text size here: the browser's own zoom does the rest (agreed with the owner). The phone keeps its own three */
  const fitText = () => { if (typeof applyFontScale !== 'function') return; applyFontScale(); };
  const setView = v => { try { localStorage.setItem(KEY, v); } catch { } apply(); fitText(); deskSync(); if (typeof renderTab === 'function') renderTab(); };

  // «مطلوب» has no place here: the owner took it out for good (29 Dec 2026). It lives on the home page: الكل / البيع فقط / مطلوب فقط
  const NAV = [
    ['home', 'الرئيسية', 'home'], ['assistant', 'المساعد الذكي', 'spark'], ['messages', 'الرسائل', 'chat'],
  ];
  function barHTML() {
    const items = NAV;
    return `<div class="dk-in"><div class="dk-r1">
      <button class="dk-logo" data-action="tab" data-tab="home" aria-label="سوق">${souqLogo()}</button>
      <form class="dk-search" data-form="dk-search" role="search">
        ${icon('search', 'sm')}<input name="q" placeholder="ابحث في سوق… مثلاً «كامري 2018 تحت 60 ألف»" autocomplete="off" enterkeyhint="search">
        <button type="button" class="dk-mic" data-action="voice" data-mode="search" aria-label="بحث بالصوت" title="بحث بالصوت">${icon('mic', 'sm')}</button>
        <button type="button" class="dk-mic" data-action="img-search" aria-label="ابحث بصورة" title="ابحث بصورة">${icon('camera', 'sm')}</button>
      </form>
      <div class="dk-side">
        <button class="dk-ib" data-action="open-favs" data-tab="favs" aria-label="المفضلة" title="المفضلة">${icon('heart', 'sm')}</button>
        <button class="dk-ib" data-action="notifs" data-tab="alerts" aria-label="التنبيهات" title="التنبيهات">${icon('bell', 'sm')}</button>
        <button class="dk-ib" data-action="tab" data-tab="profile" aria-label="حسابي" title="حسابي">${icon('user', 'sm')}</button>
        <button class="btn lime dk-add" data-action="tab" data-tab="add">${icon('plus', 'sm')}<span>أضف إعلان</span></button>
      </div></div>
      <div class="dk-r2"><nav class="dk-nav">${items.map(([t, n, ic]) => `<button class="dk-link" data-action="${t === 'assistant' ? 'open-assistant' : 'tab'}" data-tab="${t}" aria-label="${n}" title="${n}">${icon(ic, 'sm')}<span>${n}</span>${t === 'messages' ? '<i class="dk-dot" hidden></i>' : ''}</button>`).join('')}</nav>
        <span class="dk-r2e"><button class="dk-ib dk-phone dk-aa" data-action="dk-looks" aria-haspopup="dialog" aria-expanded="false" title="المظهر">${icon('moon', 'sm')}<span>المظهر</span></button>
        <button class="dk-ib dk-phone" data-action="dk-tongue" data-raw>${icon('globe', 'sm')}<span>${IS_EN ? 'العربية' : 'English'}</span></button>
        <button class="dk-ib dk-phone" data-action="dk-view" data-v="phone" aria-label="عرض الجوال" title="معاينة التطبيق داخل إطار الجوال">${icon('mobile', 'sm')}<span>عرض الجوال</span></button></span>
      </div>
    </div>`;
  }
  function deskSync() {
    let bar = document.getElementById('dkBar');
    if (!bar) { bar = document.createElement('header'); bar.id = 'dkBar'; document.body.prepend(bar); }
    let back = document.getElementById('dkBack');
    if (!back) { back = document.createElement('button'); back.id = 'dkBack'; back.dataset.action = 'dk-view'; back.dataset.v = 'desk'; document.body.append(back); }
    if (typeof icon !== 'function') return;
    if (!bar.dataset.ready) { bar.innerHTML = barHTML(); bar.dataset.ready = 1; }
    back.innerHTML = `${icon('all', 'sm')}<span>عرض الكمبيوتر</span>`;
    const tab = typeof ui !== 'undefined' ? ui.tab : 'home';
    // a page that belongs to no section (map, settings…) lights nothing; favourites light their heart
    const top = typeof stack !== 'undefined' ? stack.at(-1)?.type : null;
    const cur = top === 'favs' ? 'favs' : top && !['details', 'results', 'seller', 'imgsearch'].includes(top) ? '' : top === 'wanted' ? 'home' : tab;
    bar.querySelectorAll('.dk-link, .dk-ib[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === cur));
    const dot = document.querySelector('.tabbar .tab-dot'), dd = bar.querySelector('.dk-dot');
    if (dot && dd) dd.hidden = dot.hidden;
    barDown();
  }
  // once the page has moved, the bar takes its own colour, so it never melts into the white cards passing under it
  const barDown = () => {
    const o = typeof stack !== 'undefined' && stack.at(-1)?.el, s = o ? [o, ...o.querySelectorAll('.scroll, .h2-rows')].find(e => e.scrollTop > 0) : document.getElementById('screen');
    html.classList.toggle('dk-down', (s?.scrollTop || 0) > 24);
  };
  document.addEventListener('scroll', e => { if (html.classList.contains('desk') && e.target.closest?.('#screen, #stack')) barDown(); }, { capture: true, passive: true });
  window.deskSync = deskSync;

  /* ── the home page of the computer: a welcome band with real deals, and sections with their icons ── */
  let hero = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function heroCards() {
    const seen = new Set();
    return h2List().filter(l => l.photos?.[0] && l.status !== 'sold' && !seen.has(l.photos[0]) && seen.add(l.photos[0])).sort((a, b) => (priceBadge(b).cls === 'hot') - (priceBadge(a).cls === 'hot')).slice(0, 5);
  }
  function heroEl() {
    if (hero) return hero;
    const ls = heroCards(); if (ls.length < 5) return null;
    hero = document.createElement('section'); hero.className = 'dk-hero';
    hero.innerHTML = `<div class="dk-h-t"><h1>قلها بصوتك، وينزل إعلانك</h1><p>تكلّم عن اللي تبي تبيعه، وسوق يكتب الإعلان لك. راجعه وانشره.</p>
      <div class="dk-h-b"><button class="btn dk-h-go" data-action="voice" data-mode="publish">${icon('mic', 'sm')} أعلن بالصوت</button><button class="btn dk-h-2" data-action="dk-deals">أفضل الصفقات</button></div></div>
      <div class="dk-h-c">${ls.map((l, i) => `<button class="dk-hc" style="--n:${i}" data-action="open" data-id="${l.id}" aria-label="${esc(l.title)}"><img src="${esc(cardSrc(l.photos[0]))}" alt="" draggable="false"><b class="num">${fmt(l.price)} ${SAR}</b></button>`).join('')}</div>`;
    hero.querySelectorAll('img').forEach(im => { im.onerror = () => { im.parentElement.remove(); }; });
    setTimeout(() => hero.classList.add('dealt'), 1400); // the opening of the cards plays once, not with every redraw
    // the cards lean a little towards the pointer
    let raf = 0, x = 0, y = 0;
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || still()) return;
      const r = hero.getBoundingClientRect(); x = (e.clientX - r.left) / r.width - .5; y = (e.clientY - r.top) / r.height - .5;
      raf ||= requestAnimationFrame(() => { raf = 0; hero.style.setProperty('--mx', x.toFixed(3)); hero.style.setProperty('--my', y.toFixed(3)); });
    });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });
    return hero;
  }
  // the map has its own button, beside the ways to view and not one of them (as on the phone)
  const mapOut = (box, cls) => {
    const vs = box?.querySelector('.h2-views, .views'), m = vs?.querySelector('[data-v="map"]'); if (!m) return;
    m.className = cls + ' dk-map'; m.innerHTML = `${icon('map', 'sm')}<b data-raw>${calmT('الخريطة', 'Map')}</b>`; vs.before(m);
  };
  // a request's card carries the phone's own lime mark on its corner
  function dressCards() {
    if (!html.classList.contains('desk')) return document.querySelectorAll('#app .c-want[data-dw]').forEach(c => { c.classList.remove('c-want'); delete c.dataset.dw; c.querySelector(':scope > .c-tag')?.remove(); });
    document.querySelectorAll('#stack .res-bar').forEach(b => mapOut(b, 'save-s'));
    document.querySelectorAll('#app :is(.h2-row, .h2-card)[data-action="req-open"]:not([data-dw])').forEach(c => {
      c.dataset.dw = '1';
      const t = c.querySelector('.h2-inl') ? 'today' : c.querySelector('.kind-b') ? 'want' : ''; if (!t) return;
      c.insertAdjacentHTML('afterbegin', CALM_TAGS[t]()); c.firstElementChild.insertAdjacentHTML('afterbegin', icon('wanted', 'xs')); c.classList.add('c-want');
    });
  }
  function dressHome() {
    if (!html.classList.contains('desk')) return hero?.isConnected && hero.remove();
    const scr = baseEl(); if (ui.tab !== 'home') return;
    scr.querySelectorAll('.h2-cats .chip:not(:has(.c-ic))').forEach(c => c.insertAdjacentHTML('afterbegin', `<span class="c-ic">${icon(c.dataset.cat === 'all' ? 'grid' : CAT_ICON[c.dataset.cat] || 'tag')}</span>`));
    const row = [...scr.querySelectorAll('.h2-locrow')].find(r => !r.closest('.home-dock')), kind = ['want', 'sale'].includes(S.settings.homeKind) ? S.settings.homeKind : 'all';
    if (row && !row.querySelector('.dk-kind')) row.querySelector('.h2-views')?.insertAdjacentHTML('beforebegin', `<div class="dk-kind" role="group" aria-label="نوع الإعلانات">${[['all', 'الكل'], ['sale', 'البيع فقط'], ['want', 'مطلوب فقط']].map(([v, t]) => `<button type="button" class="${v === kind ? 'on' : ''}" data-action="h2-kind" data-v="${v}" aria-pressed="${v === kind}">${t}</button>`).join('')}</div>`);
    mapOut(row, 'h2-pill');
    // sorting and filtering stand with the other choices that change this list (the search box is for asking)
    if (row && !row.querySelector('.dk-filt')) { row.querySelector('[data-action="h2-near"]')?.insertAdjacentHTML('afterend', `<button type="button" class="h2-pill dk-filt" data-action="home-filter" aria-label="الترتيب والفلترة" title="الترتيب والفلترة">${icon('sliders', 'xs')} <b data-raw>${calmT('فلترة', 'Filter')}</b></button>`); window.markFilter?.(); }
    const cats = scr.querySelector('.h2-cats');
    if (cats && !scr.querySelector('.dk-hero')) { const h = heroEl(); if (h) cats.before(h); }
  }
  // the magnifier is a tool you pick up: off until its button is pressed, the same button puts it back
  let mag = false;
  const row0 = ov => ov.matches('.ov-details') && ov.querySelector('.d-ad-main .d-photos');
  const magBtn = () => `<button type="button" class="dk-mag ${mag ? 'on' : ''}" data-action="dk-mag" aria-pressed="${mag}">${icon('search', 'sm')}<b data-raw>${calmT('مكبّر', 'Magnifier')}</b></button>`;
  const setMag = v => { mag = v; document.querySelectorAll('.dk-mag').forEach(b => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); }); html.classList.toggle('dk-mag-on', v); if (!v) document.querySelector('.dk-lens')?.remove(); };
  /* the ad and wanted pages: contact and bid stand with the price beside the photos; save, share and compare stand together at the top, as on the phone */
  function dressAd() {
    const desk = html.classList.contains('desk');
    document.querySelectorAll('#stack :is(.ov-details, .ov-wanted)').forEach(ov => {
      const bar = ov.querySelector('.d-bar, .rq-bar'), head = ov.querySelector('.d-head-body'), top = ov.querySelector('.ohead'); if (!head) return;
      if (bar && desk && bar.parentElement !== head) head.append(bar);
      else if (bar && !desk && bar.parentElement === head) ov.append(bar);
      if (!desk) return;
      if (bar && top) bar.querySelectorAll('.bar-ic').forEach(b => top.append(b)); // compare is first, then save and share
      // the section path is the page's own path, so it stands in the top line; the card starts with the title
      const tags = ov.matches('.ov-details') && head.querySelector('.d-tags');
      if (tags && top) { top.querySelector('.d-tags')?.remove(); top.querySelector('h2')?.replaceWith(tags); head.querySelector('.d-toprow:empty')?.remove(); }
      // what is said about the price (great deal, open to offers) sits in the card's lower corner, away from the price; a press still explains each
      const dt = head.querySelector('.d-top'), says = dt && ov.matches('.ov-details') ? [...dt.querySelectorAll('.pill.exp, .d-price .exp')].filter(e => !e.closest('.dk-says')) : [];
      if (says.length) { let line = head.querySelector('.dk-says'); if (!line) { line = document.createElement('div'); line.className = 'dk-says'; head.append(line); } line.append(...says); says.forEach(e => { const t = e.firstChild; if (t?.nodeType === 3) t.data = t.data.replace(/^\s*●\s*/, ''); }); }
      const sl = head.querySelector('.dk-says'); if (sl && head.lastElementChild !== sl) head.append(sl);
      // the place reads from the large to the small: city, then district
      const pid = stack.find(o => o.el === ov)?.data?.id, l = ov.matches('.ov-details') && findL(pid), rq = ov.matches('.ov-wanted') && typeof reqById === 'function' && reqById(pid), city = l ? lCity(l) : rq && typeof reqCity === 'function' ? reqCity(rq) : '';
      if (city) [head.querySelector('.d-sub [data-k="loc"], .d-sub [data-k="locx"], .d-sub:not([data-split]) > span:first-child'), ov.querySelector('.d-map-n > span:last-child')].forEach(e => {
        const h = l ? l.hood : rq.hoodName, t = e && h && !e.dataset.city && [...e.childNodes].find(n => n.nodeType === 3 && n.data.trim()); if (!t) return;
        e.dataset.city = '1'; t.data = ` ${city} · حي ${window.__souqHoodName?.(h) || h}${/·\s*$/.test(t.data) ? ' · ' : ''}`;
      });
      if (row0(ov) && !ov.querySelector('.dk-mag')) row0(ov).insertAdjacentHTML('beforebegin', `<div class="dk-mag-at">${magBtn()}</div>`);
      const ref = ov.querySelector('.d-ref-h .d-ref'), dh = ov.querySelector('.d-ad-main > .d-sec.first .d-sec-h');
      if (ref && dh) dh.append(ref); // the ad's number sits with the description, so the photos lead
      const row = ov.querySelector('.d-ad-main .d-photos');
      row?.querySelectorAll('.d-ph img:not([data-fit])').forEach(im => { im.dataset.fit = 1; im.complete && im.naturalWidth ? fitPhoto(im) : im.addEventListener('load', () => fitPhoto(im), { once: true }); });
      if (row && row.children.length > 1 && !row.previousElementSibling?.matches('.dk-ar')) row.insertAdjacentHTML('beforebegin', `<div class="dk-ar"><button type="button" class="g-nav prev" data-action="dk-ph" data-v="-1" aria-label="السابقة">${icon('back', 'sm')}</button><button type="button" class="g-nav next" data-action="dk-ph" data-v="1" aria-label="التالية">${icon('chevL', 'sm')}</button></div>`);
    });
  }
  // a photo almost the shape of its frame fills it (no thin strips); any other shape stays whole
  const fitPhoto = im => { const r = im.closest('.d-ph').getBoundingClientRect(); if (!r.height) return; const k = (im.naturalWidth / im.naturalHeight) / (r.width / r.height); im.style.objectFit = k > .86 && k < 1.16 ? 'cover' : ''; };

  /* open in a new tab, as on any website: right click, the wheel button, or Ctrl + click. Every ad, request, section and account has its address */
  const GO = { favs: () => ACTIONS['open-favs']({}), alerts: () => ACTIONS.notifs({}), map: () => ACTIONS.nearby({}), cat: v => ACTIONS.cat({ cat: v }), seller: v => push('seller', { name: v }), deals: () => ACTIONS['dk-deals'](),
    find: v => push('results', { f: filtersFromQuery(v) }), near: v => findL(+v) && ACTIONS.nearby({ focus: +v }), wants: v => ACTIONS.wmap({ focus: v }), type: v => { const [cat, brand, model, year] = v.split('~'); ACTIONS['tax-go']({ cat, brand, model, year }); }, searches: () => ACTIONS['al-mine']({}) };
  const addressOf = t => {
    const b = t.closest?.('[data-action]'), d = b?.dataset; if (!b || b.closest('.sheet')) return null;
    const h = { open: () => '#l/' + d.id, 'req-open': () => '#r/' + d.id, tab: () => (d.tab === 'home' ? '' : '#go/' + d.tab), 'open-assistant': () => '#go/assistant', 'open-favs': () => '#go/favs', notifs: () => '#go/alerts', nearby: () => (d.focus ? '#go/near/' + d.focus : '#go/map'), wmap: () => (d.focus ? '#go/wants/' + encodeURIComponent(d.focus) : null), 'map-req': () => { const r = window.__souqReqOf?.(d.id); return r ? '#r/' + r.id : null; }, 'dk-deals': () => '#go/deals', 'al-mine': () => '#go/searches', notif: () => (d.id ? '#l/' + d.id : null), 'tax-go': () => '#go/type/' + encodeURIComponent([d.cat, d.brand, d.model, d.year].map(x => x || '').join('~')), results: () => (d.q ? '#go/find/' + encodeURIComponent(d.q) : null), cat: () => (d.cat ? '#go/cat/' + encodeURIComponent(d.cat) : null), seller: () => (d.name ? '#go/seller/' + encodeURIComponent(d.name) : null) }[d.action]?.();
    return h == null ? null : { url: location.origin + location.pathname + h, el: b };
  };
  const newTab = url => Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' }).dispatchEvent(new MouseEvent('click', { ctrlKey: true, metaKey: /Mac/.test(navigator.platform) }));
  let ghost = null, ghostAt = 0;
  const dropGhost = () => { if (ghost && Date.now() - ghostAt > 150) { ghost.remove(); ghost = null; } };
  // the page's own scrolling part: the whole page here is a set of layers, so the browser cannot guess it from the keyboard
  const canRoll = e => e && e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY);
  const roller = () => {
    const sh = document.querySelector('#sheet-root.open .sheet'); if (sh) return [...sh.querySelectorAll('*')].find(canRoll);
    const top = stack.at(-1)?.el; if (!top) return baseEl();
    return [top, ...top.querySelectorAll('*')].filter(canRoll).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
  };
  // the middle button: the browser moves only a part that scrolls by itself: not the top bar or a page's own header, and with the page zoomed out not even the sides.
  // For every press the whole window becomes a scrolling page as tall as the real one, and the real one follows it: the browser's own mark and speed everywhere
  let endRoll = null;
  window.addEventListener('pointerdown', e => {
    endRoll?.(); if (e.button !== 1 || e.pointerType !== 'mouse' || !(e.target instanceof Element)) return;
    if (e.target.closest('.dk-search')) { const no = f => { f.stopImmediatePropagation(); f.target.blur?.(); }; ['focus', 'focusin'].forEach(t => window.addEventListener(t, no, true)); setTimeout(() => ['focus', 'focusin'].forEach(t => window.removeEventListener(t, no, true)), 60); } // it moves the page, it does not open the search
    if (e.target.closest('.lightbox, .voice, a[href]')) return;
    let box = null;
    for (let b = e.target; b && b !== document.body && !box; b = b.parentElement) if (canRoll(b) && (b.clientHeight > 200 || !roller())) box = b;
    box ??= roller(); if (!canRoll(box)) return;
    // every part that scrolls by itself would keep the press, so they all wait until it ends
    const held = [...document.body.querySelectorAll('*')].filter(b => (b.scrollHeight > b.clientHeight + 4 || b.scrollWidth > b.clientWidth + 4) && /auto|scroll/.test(getComputedStyle(b).overflow)).map(b => [b, b.style.overflow, b.offsetWidth - b.clientWidth > 4 && getComputedStyle(b).scrollbarGutter === 'auto']);
    held.forEach(([b, , bar]) => { if (bar) b.style.scrollbarGutter = 'stable'; b.style.overflow = 'hidden'; }); // the scroll bar's place stays, so nothing shifts
    const tall = () => html.style.setProperty('--roll', innerHeight + box.scrollHeight - box.clientHeight + 'px'); tall(); html.classList.add('dk-roll'); window.scrollTo(0, box.scrollTop);
    const go = () => { box.scrollTop = window.scrollY; tall(); }; // a list that grows on the way keeps going
    document.addEventListener('scroll', go);
    endRoll = () => { endRoll = null; document.removeEventListener('scroll', go); html.classList.remove('dk-roll'); html.style.removeProperty('--roll'); held.forEach(([b, was]) => { b.style.overflow = was; b.style.scrollbarGutter = ''; }); window.scrollTo(0, 0); return box; };
  }, true);
  ['keydown', 'popstate', 'resize'].forEach(t => window.addEventListener(t, () => endRoll?.(), { capture: true, passive: true })); window.addEventListener('blur', e => { if (e.target === window) endRoll?.(); });
  // a button that is off swallows the press, so with a mouse it lets it through (desktop.css); an ordinary click on it still does nothing
  window.addEventListener('click', e => {
    if (e.detail && matchMedia('(hover: hover) and (pointer: fine)').matches && [...e.target.querySelectorAll?.(':disabled') || []].some(b => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; })) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('wheel', e => { // the first turn of the wheel after it still moves the page
    const box = endRoll?.(); if (!box || e.ctrlKey || e.shiftKey || !e.deltaY) return;
    e.stopImmediatePropagation(); box.scrollBy({ top: e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? box.clientHeight : 1), behavior: still() ? 'auto' : 'smooth' });
  }, { capture: true, passive: true });
  // the wheel over a place that does not move by itself (the top bar, the page's edges, around a narrow page) moves the page
  let rollTo = 0, rollAt = 0;
  window.addEventListener('wheel', e => {
    if (e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('.lightbox, .voice')) return;
    const t = e.target.nodeType === 1 ? e.target : document.body; if (t.closest('.leaflet-container, .dk-drop, .dk-looks, .lk-menu, textarea, select')) return;
    for (let b = t; b; b = b.parentElement) if (canRoll(b)) return;
    const box = roller(); if (!box) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? box.clientHeight : 1), now = Date.now(), max = box.scrollHeight - box.clientHeight;
    if (Math.abs(d) < 50) return void (box.scrollTop += d); // a touch pad already moves in small steps
    rollTo = Math.max(0, Math.min(max, (now - rollAt < 200 ? rollTo : box.scrollTop) + d)); rollAt = now; box.scrollTo({ top: rollTo, behavior: still() ? 'auto' : 'smooth' });
  }, { passive: true });
  function keysAndWheel() {
    const on = () => html.classList.contains('desk'), root = document.getElementById('sheet-root');
    // Esc closes what is open over the page (a window, a photo, a list); it never leaves the page itself
    let esc = false; const _pop = pop; pop = function () { if (esc) return; return _pop.apply(this, arguments); };
    let aim = 0, aimAt = 0;
    window.addEventListener('keydown', e => {
      if (!on() || e.defaultPrevented) return;
      if (e.key === 'Escape') { esc = true; setTimeout(() => { esc = false; }, 0); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target, lb = document.querySelector('#app > .lightbox.in');
      if (lb) { // in English the next photo is on the right
        if (IS_EN && /^Arrow(Left|Right)$/.test(e.key)) { e.stopImmediatePropagation(); lb.querySelector(e.key === 'ArrowRight' ? '[data-lb="next"]' : '[data-lb="prev"]')?.click(); }
        return;
      }
      if (t.closest?.('input, textarea, select, [contenteditable], .leaflet-container, .dk-drop, [role="slider"], [role="listbox"]')) return;
      if (e.code === 'Slash' && !e.shiftKey && !root.classList.contains('open')) { e.preventDefault(); document.querySelector('.dk-search input')?.focus(); return; }
      const press = t.closest?.('button, a, summary, [role="button"]');
      if (e.key === ' ' && press) { if (!press.matches('button, a, summary')) { e.preventDefault(); press.click(); } return; }
      if (/^Arrow(Left|Right)$/.test(e.key) && !root.classList.contains('open')) { // the ad's photos
        const b = stack.at(-1)?.type === 'details' && stack.at(-1).el.querySelector(`.dk-ar [data-v="${(e.key === 'ArrowLeft') !== IS_EN ? 1 : -1}"]`); if (b) { e.preventDefault(); b.click(); } return;
      }
      const box = roller(), page = box && box.clientHeight * .88, d = { PageDown: page, PageUp: -page, ArrowDown: 90, ArrowUp: -90, ' ': e.shiftKey ? -page : page, Home: -1e7, End: 1e7 }[e.key]; if (!d) return;
      e.preventDefault(); const now = Date.now(), top = box.scrollHeight - box.clientHeight;
      aim = Math.max(0, Math.min(top, (now - aimAt < 260 ? aim : box.scrollTop) + d)); aimAt = now; box.scrollTo({ top: aim, behavior: still() || e.repeat ? 'auto' : 'smooth' });
    }, true);
    // while a window is open the keyboard stays inside it, then goes back to where it was
    let back = null; const under = () => [document.getElementById('screen'), document.getElementById('stack'), document.getElementById('dkBar')];
    new MutationObserver(() => {
      const open = on() && root.classList.contains('open'), was = under()[0].inert; if (open === was) return;
      if (open) back = document.activeElement;
      under().forEach(x => { if (x) x.inert = open; });
      if (!open && back?.isConnected && back !== document.body) { back.focus({ preventScroll: true }); back = null; }
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  function newTabs() {
    const on = () => html.classList.contains('desk');
    window.addEventListener('mousedown', e => {
      ghost?.remove(); ghost = null;
      if (!e.button) return;
      const a = on() && addressOf(e.target);
      if (e.button === 1) return; // the middle button is the browser's own and only moves the page, over an ad too
      if (!a) return;
      // the browser offers «open in new tab» only over a real link: one lies over the card while its menu opens
      const r = a.el.getBoundingClientRect(); ghost = document.createElement('a'); ghostAt = Date.now(); ghost.href = a.url; ghost.className = 'dk-ghost'; ghost.setAttribute('aria-hidden', 'true'); ghost.tabIndex = -1;
      Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(ghost);
    }, true);
    window.addEventListener('pointermove', dropGhost, { passive: true });
    window.addEventListener('click', e => { if (!on() || !(e.ctrlKey || e.metaKey) || !e.isTrusted) return; const a = addressOf(e.target); if (a) { e.preventDefault(); e.stopImmediatePropagation(); newTab(a.url); } }, true);
    const m = location.hash.match(/^#go\/(\w+)(?:\/(.+))?$/); if (!m) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    let v = ''; try { v = decodeURIComponent(m[2] || ''); } catch { }
    setTimeout(() => (GO[m[1]] ? GO[m[1]](v) : ['add', 'messages', 'assistant', 'profile', 'wanted'].includes(m[1]) && setTab(m[1])), 500);
  }
  /* the theme, one click away on every page: the same switch the settings use */
  let looks = null;
  const shutLooks = () => { looks?.remove(); looks = null; document.querySelector('.dk-aa')?.setAttribute('aria-expanded', 'false'); };
  function openLooks() {
    if (looks) return shutLooks();
    const b = document.querySelector('.dk-aa'), r = b.getBoundingClientRect(), st = S.settings;
    looks = document.createElement('div'); looks.className = 'dk-looks'; looks.setAttribute('role', 'dialog'); looks.setAttribute('aria-label', 'المظهر');
    looks.innerHTML = `<b>المظهر</b>${segHTML('theme', [['light', 'نهاري'], ['dark', 'ليلي'], ['auto', 'تلقائي']], st.theme || 'auto', 'theme')}`;
    looks.style.top = r.bottom + 8 + 'px'; looks.style[r.left < innerWidth / 2 ? 'left' : 'right'] = (r.left < innerWidth / 2 ? r.left : innerWidth - r.right) + 'px';
    document.getElementById('app').append(looks); b.setAttribute('aria-expanded', 'true'); layoutSegs(looks);
    looks.addEventListener('click', e => { const x = e.target.closest('.seg button'); if (x) { x.parentElement.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === x)); setTimeout(() => looks && layoutSegs(looks), 0); } });
    looks.querySelector('button.on')?.focus({ preventScroll: true });
  }

  /* suggestions, earlier and saved searches under the search box: the search page's own list */
  let drop = null;
  const shutDrop = () => { drop?.el.remove(); drop = null; };
  function openDrop() {
    const f = document.querySelector('.dk-search'), q = f.q.value;
    if (!drop) {
      drop = { type: 'dksearch', data: {}, el: document.createElement('div') }; drop.el.className = 'dk-drop h2-srch'; drop.el.innerHTML = '<div id="sBody"></div>';
      f.parentElement.append(drop.el);
      drop.el.addEventListener('mousedown', e => e.preventDefault()); // the box keeps the keyboard
    }
    drop.el.style.left = f.offsetLeft + 'px'; drop.el.style.width = f.offsetWidth + 'px';
    OVR.search.body(drop, q);
  }
  const dropKeys = e => {
    const inp = e.target.closest?.('.dk-search input'), inDrop = e.target.closest?.('.dk-drop'); if (!inp && !inDrop) return;
    if (e.key === 'Escape') { shutDrop(); document.querySelector('.dk-search input').blur(); return; }
    if (!drop || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const all = [document.querySelector('.dk-search input'), ...drop.el.querySelectorAll('.s-item, .h2-ascard, .chip')], i = all.indexOf(document.activeElement);
    all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus();
  };
  window.isDesk = () => html.classList.contains('desk');

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const _fs = applyFontScale; applyFontScale = function () { _fs(); if (html.classList.contains('desk')) html.dataset.fs = innerWidth >= 1240 ? 'lg' : ''; }; applyFontScale();
    // الأزرار في الشريط العلوي تمر على نفس نظام الأوامر حق التطبيق
    document.addEventListener('click', e => {
      const b = e.target.closest('#dkBar [data-action], #dkBack');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const a = b.dataset.action;
      if (a === 'dk-looks') return openLooks();
      if (a === 'dk-tongue') return ACTIONS['lang']({ v: IS_EN ? 'ar' : 'en' }, b);
      if (b.closest('.dk-drop')) {
        if (a === 'recent-x' || a === 'clear-recent') { ACTIONS[a](b.dataset, b, e); return openDrop(); }
        shutDrop(); document.activeElement?.blur(); if (a === 'results') { clearStack(); closeSheet(true); document.querySelector('.dk-search').q.value = b.dataset.q || ''; }
      }
      if (a === 'dk-view') return setView(b.dataset.v);
      if (a === 'open-assistant') { if (ui.tab !== 'assistant') setTab('assistant'); return deskSync(); }
      if (a === 'notifs' && !ACTIONS.notifs) { const n = document.querySelector('[data-action="notifs"], [data-action="open-notifs"]'); if (n) n.click(); return; }
      // الفلترة ترتّب قائمة الرئيسية، فنفتحها من الرئيسية مثل الجوال
      if (a === 'home-filter' && (ui.tab !== 'home' || stack.length)) { closeSheet(true); clearStack(); setTab('home'); }
      if (ACTIONS[a]) ACTIONS[a](b.dataset, b, e);
      // «الرئيسية» من الشريط ترجّع كل الإعلانات، البيع والطلبات
      if (a === 'tab' && b.dataset.tab === 'home' && ['want', 'sale'].includes(S.settings?.homeKind) && ACTIONS['h2-kind']) ACTIONS['h2-kind']({ v: 'all' });
      deskSync();
    }, true);
    // أي ضغطة داخل التطبيق ممكن تغيّر الصفحة أو «مطلوب فقط»، فنحدّث إضاءة الشريط بعدها
    document.addEventListener('click', () => { if (html.classList.contains('desk')) setTimeout(deskSync, 0); });
    document.addEventListener('submit', e => {
      const f = e.target.closest('form[data-form="dk-search"]');
      if (!f) return;
      e.preventDefault(); e.stopPropagation();
      const q = f.q.value.trim(); if (!q) return;
      if (typeof addRecent === 'function') addRecent(q);
      shutDrop(); clearStack(); closeSheet(true);
      push('results', { f: filtersFromQuery(q) });
      f.q.blur();
    }, true);
    document.addEventListener('focusin', e => { if (e.target.matches?.('.dk-search input')) openDrop(); else if (drop && !e.target.closest('.dk-drop')) shutDrop(); });
    document.addEventListener('input', e => { if (e.target.matches?.('.dk-search input')) openDrop(); });
    document.addEventListener('keydown', dropKeys);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && looks) { shutLooks(); document.querySelector('.dk-aa')?.focus(); } });
    document.addEventListener('pointerdown', e => { if (drop && !e.target.closest('.dk-search, .dk-drop')) shutDrop(); if (looks && !e.target.closest('.dk-looks, .dk-aa')) shutLooks(); }, true);
    const _rh = renderHome; renderHome = function () { const r = _rh.apply(this, arguments); dressHome(); return r; }; // inside the drawing itself, so the scroll place stays right
    new MutationObserver(dressHome).observe(baseEl(), { childList: true });
    new MutationObserver(dressAd).observe(document.getElementById('stack'), { childList: true, subtree: true });
    window.addEventListener('resize', () => { dressHome(); dressAd(); document.querySelectorAll('#stack .d-ph img[data-fit]').forEach(fitPhoto); });
    new MutationObserver(dressCards).observe(document.getElementById('app'), { childList: true, subtree: true }); dressCards();
    // results, accounts and similar photos: the home's own cards, with the city; kilometres only when «القريب» is on
    const _ads = adsHTML; adsHTML = function (list, { view = 'grid', km = false, item = x => x } = {}) {
      if (!html.classList.contains('desk')) return _ads.apply(this, arguments);
      h2Km = km;
      try { return h2Wrap(list.map((l, i) => item(view === 'list' ? h2RowHTML(l, i) : h2CardHTML(l, i), i)).join(''), view); } finally { h2Km = null; }
    };
    // on the map, only a scroll by hand moves the choice: the row sliding by itself used to pick the ad beside the one you asked for
    let hand = 0;
    ['wheel', 'pointerdown', 'keydown'].forEach(t => document.addEventListener(t, e => { if (e.target.closest?.('#mCar, #wmCar')) hand = Date.now(); }, { capture: true, passive: true }));
    [OVR.map, typeof OVR_WMAP === 'object' ? OVR_WMAP : null].forEach(M => {
      if (!M?.select) return; const _s = M.select;
      M.select = function (o, id, scroll) { if (!scroll && html.classList.contains('desk') && Date.now() - hand > 1500 && o.el.querySelector('.hs .sel')) return; return _s.apply(this, arguments); };
    });
    ACTIONS['dk-deals'] = () => push('results', { f: { ...filtersFromQuery(''), sort: 'deal' } });
    const _hv = ACTIONS['home-view'];
    ACTIONS['home-view'] = function (d) {
      if (!html.classList.contains('desk')) return _hv.apply(this, arguments);
      if (h2View() === d.v) return;
      setH2View(d.v); save(); refreshHomeList();
    };
    // on both maps a press on a side ad only brings it to the middle, as in the app; the one in the middle opens
    window.addEventListener('click', e => {
      if (!html.classList.contains('desk') || e.ctrlKey || e.metaKey) return;
      const c = e.target.closest?.('#mCar .mini, #wmCar .wanted[data-id]'), o = c && !c.classList.contains('sel') && stack.at(-1), M = o && (c.closest('#mCar') ? OVR.map : typeof OVR_WMAP === 'object' ? OVR_WMAP : OVR.wmap);
      if (!M?.select) return;
      e.preventDefault(); e.stopImmediatePropagation(); o.pick = c.dataset.id; M.select(o, c.closest('#mCar') ? +c.dataset.id : c.dataset.id, true);
    }, true);
    keysAndWheel();
    // all the photos of a card, without opening it: the pointer's place along the photo picks which one, at once and with no sliding
    let over = null;
    const pick = (m, i) => {
      const tr = m.querySelector('.m-track'), im = tr?.children[i]?.querySelector('img'); if (!tr) return;
      m.want = i; const go = () => { if (m.want === i) tr.scrollTo({ left: (getComputedStyle(tr).direction === 'rtl' ? -1 : 1) * i * tr.clientWidth, behavior: 'instant' }); };
      if (im && !im.complete) { im.loading = 'eager'; im.addEventListener('load', go, { once: true }); } else go();
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.buttons || !html.classList.contains('desk')) return;
      const m = e.target.closest?.('.media.multi');
      if (m !== over) { if (over) pick(over, 0); over = m; m?.querySelectorAll('img').forEach(im => { im.loading = 'eager'; }); }
      if (!m) return;
      const r = m.getBoundingClientRect(), n = m.querySelectorAll('.m-slide').length, x = (e.clientX - r.left) / r.width;
      const i = Math.max(0, Math.min(n - 1, Math.floor((html.dir === 'ltr' ? x : 1 - x) * n)));
      if (i !== (m.want || 0)) pick(m, i);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { if (over) pick(over, 0); over = null; });
    // a lens over the ad's photo: what is under the pointer shows larger, a click still opens the photo whole.
    // The pointer hides only while the lens stands in its place
    const lens = document.createElement('span'); lens.className = 'dk-lens'; lens.setAttribute('aria-hidden', 'true'); lens.innerHTML = '<span><img alt=""></span><i></i>';
    const lensOff = () => lens.remove();
    document.addEventListener('pointermove', e => {
      const ph = e.pointerType === 'mouse' && !e.buttons && html.classList.contains('desk') && mag ? e.target.closest?.('.ov-details .d-photos .d-ph, .lightbox .lb-track:not(.zoomed) .lb-slide') : null, im = ph?.closest('.lb-out') ? null : ph?.querySelector('img');
      if (!im?.naturalWidth) return lensOff();
      if (lens.parentElement !== ph) { const c = lens.querySelector('img'); c.src = im.currentSrc || im.src; c.style.objectFit = getComputedStyle(im).objectFit; ph.append(lens); }
      const r = ph.getBoundingClientRect();
      lens.style.setProperty('--x', (e.clientX - r.left) / r.width * 100 + '%'); lens.style.setProperty('--y', (e.clientY - r.top) / r.height * 100 + '%');
    }, { passive: true });
    ['pointerdown', 'scroll', 'keydown'].forEach(t => document.addEventListener(t, lensOff, { capture: true, passive: true }));
    document.documentElement.addEventListener('pointerleave', lensOff);
    // telling an ad takes more than one breath: on the computer the microphone waits through short pauses (search still ends with its sentence)
    let talk = ''; const _ov = openVoice;
    openVoice = function (mode) {
      talk = mode; const r = _ov.apply(this, arguments);
      // some hold back because they think their voice itself is posted
      if (mode === 'publish' && html.classList.contains('desk')) document.querySelector('.voice #vTitle')?.insertAdjacentHTML('afterend', `<p class="v-note" data-raw>${calmT('كلامك يتحول لكتابة. صوتك ما ينحفظ في الإعلان ولا يسمعه أحد', 'Your words become text. Your voice is not kept in the ad and nobody hears it')}</p>`);
      return r;
    };
    window.__souqLongTalk = () => talk === 'publish' && html.classList.contains('desk') && !!document.querySelector('.voice #vMic');
    // the filter: one column, a name then its choices, every choice the same round button; the window scrolls, nothing folds
    const _ofs = openFilterSheet;
    openFilterSheet = function () {
      const r = _ofs.apply(this, arguments), form = html.classList.contains('desk') && document.querySelector('#sheet-root #fForm');
      if (form) queueMicrotask(() => { if (!form.classList.contains('f-flat')) flatFilter(form); }); // after the rows are made
      return r;
    };
    function flatFilter(form) {
      const q = s => form.querySelector(s), box = s => q(s)?.closest('.f-grp'), taxo = q('#fTaxo'), open = {};
      form.classList.add('f-flat');
      const mark = (g, k) => { if (g) g.classList.add('fx', 'fx-' + k); return g; };
      mark(q(':scope > .h2-kinds'), 'kind'); mark(q('#fCats')?.closest('.f-grp'), 'cat'); mark(box('[name="minPrice"]'), 'price');
      mark(box('[data-fk="cond"]'), 'cond'); mark(box('[data-fk="ptype"]'), 'ptype'); mark(box('[data-fk="age"]'), 'age'); mark(box('[data-fk="radius"]'), 'near'); const nr = q('.fx-near .f-acc-h > b'); if (nr) nr.textContent = calmT('المسافة منك', 'Distance from you'); mark(box('[data-action="h2-sort"]'), 'sort');
      if (q('#fLocGrp:not([style*="none"])')) mark(q('#fLocGrp'), 'loc');
      // no word box here: the word belongs to the search bar on top (a word already searched stays in force)
      // «لقطة» is one more round button beside the price; it presses the switch it came from
      const sw = q('[data-fsw="deals"]'), pr = q('.fx-price .f-price'); let deal;
      if (sw && pr) { deal = document.createElement('button'); deal.type = 'button'; deal.className = 'chip sm fx-dealb'; deal.innerHTML = icon('tag', 'xs') + '<span></span>'; deal.lastChild.textContent = calmT('سعر لقطة فقط', 'Great deals only'); deal.addEventListener('click', () => sw.click()); pr.append(deal); }
      const cq = q('#fCatQ'); if (cq) cq.placeholder = calmT('ابحث عن قسم', 'Find a category');
      // a long list shows its first ones and «المزيد»; the picked one is always in sight
      const KEEP = 11;
      const more = k => {
        const w = taxo.querySelector(`[data-fk="${k}"]`)?.closest('.wrap-opts'); if (!w) return;
        const l = [...w.querySelectorAll('[data-fk]')], find = w.parentElement.querySelector('.f-search input'), long = l.length > KEEP + 2 && !find?.value.trim(); let b = w.querySelector('.fx-more');
        // typing in the list's own search shows every match, also those behind «المزيد»
        if (find && !find.dataset.fx) { find.dataset.fx = '1'; find.placeholder = k === 'brand' ? calmT('ابحث عن شركة', 'Find a company') : calmT('ابحث عن موديل', 'Find a model'); find.addEventListener('input', () => { more(k); let n = w.nextElementSibling; if (!n?.matches('.fx-none')) { n = document.createElement('p'); n.className = 'hint fx-none'; n.textContent = calmT('ما فيه شي بهالاسم', 'Nothing by this name'); w.after(n); } n.hidden = l.some(c => c.dataset.fv && !c.hidden); }); }
        l.forEach((c, n) => c.classList.toggle('fx-off', long && !open[k] && n > KEEP && !c.classList.contains('on')));
        if (!long) return b?.remove();
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'chip sm fx-more'; b.addEventListener('click', () => { open[k] = !open[k]; more(k); }); w.append(b); }
        const t = open[k] ? calmT('أقل', 'Less') : calmT(`المزيد (${w.querySelectorAll('.fx-off').length})`, `More (${w.querySelectorAll('.fx-off').length})`); if (b.textContent !== t) b.textContent = t; b.setAttribute('aria-expanded', String(!!open[k]));
      };
      const sync = () => {
        form._read?.(); // a word typed above may bring its own category
        mark(taxo.querySelector('[name="yearMin"]')?.closest('.f-grp'), 'year'); ['brand', 'model'].forEach(k => { mark(taxo.querySelector(`[data-fk="${k}"]`)?.closest('.f-grp'), k); more(k); });
        if (deal) { const on = sw.classList.contains('on'); deal.classList.toggle('on', on); deal.setAttribute('aria-pressed', String(on)); }
        form.querySelectorAll('.fx .f-acc-h').forEach(h => { h.disabled = true; }); // names only, nothing folds here
      };
      sync(); form.addEventListener('click', () => setTimeout(sync, 0)); form.addEventListener('input', () => setTimeout(sync, 0));
      new MutationObserver(() => setTimeout(sync, 0)).observe(taxo, { childList: true });
    }
    ACTIONS['dk-mag'] = () => setMag(!mag);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mag && !document.querySelector('.lightbox.in')) setMag(false); });
    const _lbx = openLightbox;
    openLightbox = function () {
      const r = _lbx.apply(this, arguments), lb = [...document.querySelectorAll('#app > .lightbox')].at(-1), end = lb?.querySelector('.lb-top > span:last-child');
      if (!end || !html.classList.contains('desk')) return r;
      end.outerHTML = magBtn();
      const tr = lb.querySelector('.lb-track'), big = () => tr.classList.contains('zoomed');
      // one way of enlarging at a time: the magnifier puts a zoomed photo back whole, and zooming puts the magnifier away
      lb.querySelector('.dk-mag').addEventListener('click', () => { if (big()) tr.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }, true);
      tr.addEventListener('dblclick', e => { if (e.isTrusted && mag) setMag(false); });
      // a click on the dark place around the photo leaves it
      const outside = e => {
        if (big() || e.target.closest('button, .lb-thumbs, .lb-hint')) return false;
        const im = e.target.closest('.lb-slide')?.querySelector('img'); if (!im?.naturalWidth) return true;
        const b = im.getBoundingClientRect(), k = Math.min(b.width / im.naturalWidth, b.height / im.naturalHeight), w = im.naturalWidth * k / 2 + 6, h = im.naturalHeight * k / 2 + 6;
        return Math.abs(e.clientX - b.left - b.width / 2) > w || Math.abs(e.clientY - b.top - b.height / 2) > h;
      };
      let from = null;
      lb.addEventListener('pointerdown', e => { from = e.button ? null : outside(e); }, true);
      lb.addEventListener('pointermove', e => lb.classList.toggle('lb-out', e.pointerType === 'mouse' && outside(e)), { passive: true });
      lb.addEventListener('click', e => { if (from && e.detail < 2 && outside(e)) lb.querySelector('[data-lb="close"]').click(); from = null; });
      return r;
    };
    // far down the home page: one press back to its start
    const up = document.createElement('button'); up.type = 'button'; up.className = 'dk-up'; up.innerHTML = icon('up', 'sm'); up.setAttribute('aria-label', calmT('أعلى الصفحة', 'Back to top')); up.title = up.getAttribute('aria-label');
    document.getElementById('app').append(up);
    up.addEventListener('click', () => baseEl().scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }));
    const upSync = () => up.classList.toggle('in', html.classList.contains('desk') && ui.tab === 'home' && !stack.length && baseEl().scrollTop > 700);
    baseEl().addEventListener('scroll', upSync, { passive: true }); document.addEventListener('click', () => setTimeout(upSync, 60));
    // day and night: the new look opens as a circle from the button that was pressed
    let press = null; document.addEventListener('click', e => { press = e.detail ? [e.clientX, e.clientY] : null; }, true);
    const _theme = setTheme;
    setTheme = function (mode) {
      const now = html.dataset.theme, next = mode === 'auto' ? (darkMQ.matches ? 'dark' : 'light') : mode;
      if (!html.classList.contains('desk') || !document.startViewTransition || now === next || still()) return _theme(mode);
      const b = document.querySelector('.dk-aa')?.getBoundingClientRect(), [x, y] = press || (b ? [b.left + b.width / 2, b.top + b.height / 2] : [innerWidth / 2, 0]);
      const X = x / innerWidth * 100 + '%', Y = y / innerHeight * 100 + '%', far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / (Math.hypot(innerWidth, innerHeight) / Math.SQRT2) * 100 + 2 + '%';
      html.classList.add('dk-turn');
      const t = document.startViewTransition(() => { _theme(mode); html.classList.remove('theme-fade'); });
      t.ready.then(() => html.animate({ clipPath: [`circle(0% at ${X} ${Y})`, `circle(${far} at ${X} ${Y})`] }, { duration: 480, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
      t.finished.catch(() => {}).then(() => html.classList.remove('dk-turn'));
    };
    // the list is one wide row for each ad, with its main facts (the description stays inside the ad)
    // (only what helps in choosing: condition, mileage, accidents, storage, battery, year; the section and brand are already in the title)
    const TELLS = ['', 'الممشى', 'الحوادث', 'السعة', 'البطارية', 'سنة الصنع', 'سنة الشراء'];
    const facts = l => [['', l.condition], ...extraSpecs(l)].filter(([k, v]) => v && TELLS.includes(k) && !l.title.includes(v) && !(k === 'الممشى' && /ممشى/.test(l.title))).slice(0, 4).map(([k, v]) => `<span>${/^[\d.,%]+$/.test(v) ? `<i>${esc(k)}</i> ` : ''}<b>${esc(v)}</b></span>`).join('');
    const _row = h2RowHTML; h2RowHTML = function (l) { const h = _row.apply(this, arguments); return html.classList.contains('desk') ? h.replace('</h3>', `</h3><div class="dk-facts">${facts(l)}</div>`) : h; };
    ACTIONS['dk-ph'] = (d, el) => { const all = [...el.closest('.d-sec').querySelectorAll('.d-ph-nav button')], i = all.findIndex(b => b.classList.contains('on')); all[i + +d.v]?.click(); };
    newTabs();
    // نحدّث الشريط مع كل تبديل تبويب
    const _st = setTab;
    setTab = function () { const r = _st.apply(this, arguments); deskSync(); return r; };
    const _rt = renderTab;
    renderTab = function () { const r = _rt.apply(this, arguments); baseEl().dataset.tab = ui.tab; deskSync(); return r; };
    const _pu = push; push = function () { const o = _pu.apply(this, arguments); deskSync(); return o; };
    const _po = pop; pop = function () { const x = _po.apply(this, arguments); deskSync(); return x; };
    deskSync();
    if (typeof renderTab === 'function') renderTab();
  }, 0));
})();
