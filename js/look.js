/* The new look, page by page (phone only). Shape and place only: every button keeps its own action.
   To go back: remove the «look» line from index.html. To compare: open with ?old=1. */
/* a refresh inside an ad or a request (or its shared link): the parts of the app get ready one after another, each after a short
   wait. Here the waits shrink (same order), and the page shows once, complete: before, it opened early and lost its map and frames */
if (/^#[lr]\/[\w-]+$/.test(location.hash)) {
  const root = document.documentElement, own = window.setTimeout, wait = own.bind(window); root.classList.add('ad-boot'); window.__reqWait = location.hash[1] === 'r';
  window.addEventListener('DOMContentLoaded', () => {
    window.setTimeout = (f, ms, ...a) => wait(f, ms >= 100 && ms <= 1600 ? ms / 8 : ms, ...a);
    wait(() => { // every part has asked for its turn by now
      window.setTimeout = own;
      wait(() => {
        try { stack.forEach(o => { if (['details', 'wanted'].includes(o.type)) OVR[o.type].render(o); }); } catch { }
        wait(() => root.classList.remove('ad-boot'), 60);
      }, 230);
    }, 0);
  });
  wait(() => root.classList.remove('ad-boot'), 4000); // whatever happens, the page is never left hidden
}
(() => {
  if (/[?&]old=1/.test(location.search)) return;
  document.documentElement.classList.add('look');
  const q = (s, r = document) => r.querySelector(s);
  const onPhone = () => !document.documentElement.classList.contains('desk') && typeof calmOn === 'function' && calmOn();

  /* ── home and search results: the ways to view are one icon with a menu, the map keeps its own button beside it ── */
  const VIEWS = [['list', 'list', 'قائمة', 'List'], ['grid', 'grid', 'شبكة', 'Grid'], ['big', 'image', 'صور كبيرة', 'Large photos']];
  const views = box => {
    const row = q('.h2-locrow', box), map = row && q('.h2-views [data-v="map"]', row); if (!map) return;
    const [, ic, ar, en] = VIEWS.find(v => v[0] === h2View()), act = q('.h2-views [data-v="list"]', row).dataset.action;
    map.classList.add('h2-pill', 'lk-map'); map.insertAdjacentHTML('beforeend', `<b data-raw>${calmT('الخريطة', 'Map')}</b>`);
    row.append(map); shut();
    row.insertAdjacentHTML('beforeend', `<button type="button" class="h2-pill lk-vbtn" data-action="lk-views" data-act="${act}" aria-haspopup="menu" aria-expanded="false" aria-label="${calmT('طريقة العرض: ' + ar, 'View: ' + en)}">${icon(ic, 'sm')}${icon('chev', 'xs')}</button>`);
  };
  const shut = () => { q('.lk-menu')?.remove(); document.querySelectorAll('.lk-vbtn').forEach(b => b.setAttribute('aria-expanded', 'false')); };
  const openViews = (d, btn) => {
    const app = q('#app'); if (!btn) return;
    if (q('.lk-menu')) return shut();
    const b = btn.getBoundingClientRect(), a = app.getBoundingClientRect();
    app.insertAdjacentHTML('beforeend', `<div class="lk-menu" role="menu" data-raw style="top:${b.bottom - a.top + 6}px;${document.dir === 'rtl' ? `left:${Math.max(10, Math.min(b.left - a.left, a.width - 190))}px` : `right:${Math.max(10, Math.min(a.right - b.right, a.width - 190))}px`}">${VIEWS.map(([v, ic, ar, en]) => `<button type="button" role="menuitemradio" aria-checked="${h2View() === v}" class="${h2View() === v ? 'on' : ''}" data-action="${d.act}" data-v="${v}">${icon(ic, 'sm')}<span>${calmT(ar, en)}</span>${h2View() === v ? icon('check', 'xs') : ''}</button>`).join('')}</div>`);
    btn.setAttribute('aria-expanded', 'true'); haptic(5);
  };
  // a tap anywhere, a scroll or Esc closes it
  document.addEventListener('click', e => { if (!e.target.closest('.lk-vbtn')) setTimeout(shut, 0); });
  // while it is open a tap outside only closes it, it never opens the ad under the finger
  document.addEventListener('click', e => { if (e.isTrusted && q('.lk-menu') && !e.target.closest('.lk-menu, .lk-vbtn')) { shut(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { const _p = push, _t = setTab; push = function () { shut(); return _p.apply(this, arguments); }; setTab = function () { shut(); return _t.apply(this, arguments); }; }, 1100));
  document.addEventListener('scroll', e => { if (e.target.matches?.('#screen, .scroll')) shut(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });

  /* ── an updated ad: the two round arrows take the clock's place, beside the time of the update.
        The real posting date is inside the ad («تاريخ النشر») ── */
  const updated = () => document.querySelectorAll('#app :is(.h2-row, .h2-card) .c-when:not([data-lk])').forEach(w => {
    w.dataset.lk = '1';
    const c = w.closest('.h2-row, .h2-card'), req = c.dataset.action === 'req-open', it = req ? reqById(c.dataset.id) : findL(+c.dataset.id); if (!it) return;
    const today = !req && isConfirmed(it); if (!today && !(req ? reqBumped(it) : wasBumped(it))) return;
    const ic = q('svg', w), t = q('span', w); if (!ic) return;
    ic.outerHTML = `<span class="lk-upd" role="img" aria-label="${today ? calmT('موجود للحين', 'Still available') : calmT('محدّث', 'Updated')}">${icon('sync', 'xs')}</span>`;
    // «still there» was pressed today on an older ad: the update is today's, not the day it was posted
    if (today && t && new Date(it.postedAt).toDateString() !== new Date().toDateString()) t.textContent = calmT('اليوم', 'Today');
    if (req && t && c.closest('.fav-reqs')) t.textContent = (IS_EN ? T(timeAgo(reqT(it))).replace(/ ago$/, '') : timeAgo(reqT(it)).replace(/^منذ /, '')); // saved requests show the update's time too
    c.querySelectorAll('.media .check').forEach(x => x.remove());
  });

  /* ── a wanted card has the heart too: the same button its own page has, in the place the sale card has it ── */
  const wantHeart = () => document.querySelectorAll('#app :is(.h2-row, .h2-card)[data-action="req-open"]:not([data-lkf])').forEach(c => {
    c.dataset.lkf = '1';
    const r = reqById(c.dataset.id); if (!r || reqMine(r)) return;
    const b = `<button type="button" class="fav ${(S.favReqs || []).includes(r.id) ? 'on' : ''}" data-action="req-fav" data-id="${r.id}" aria-label="المفضلة">${icon('heart')}</button>`;
    if (c.matches('.h2-row')) q('.h2-ph', c)?.insertAdjacentHTML('beforeend', b); else q('.media', c)?.insertAdjacentHTML('beforeend', b);
  });

  /* ── the ad and wanted pages: the heart and share go up beside compare, the report sits written under the safety tips ── */
  const page = p => {
    const head = q('.ohead', p); if (!head) return;
    p.querySelectorAll(':is(.d-bar, .rq-bar) .bar-ic').forEach(b => head.append(b));
    const cmp = q('[data-action="cmp-add"]', head); if (cmp && cmp.nextElementSibling?.matches('.bar-ic')) head.append(cmp); // compare stays last
    const r = q('[data-action="report"]', head), s = q('.safety', p); if (!r || !s) return;
    q('.report-l', s)?.remove(); // the older hidden link to the same report
    const done = r.classList.contains('on'); r.className = 'lk-rep' + (done ? ' on' : '');
    r.insertAdjacentHTML('beforeend', `<span data-raw>${done ? calmT('تم الإبلاغ', 'Reported') : p.matches('.ov-wanted') ? calmT('بلّغ عن الطلب', 'Report this request') : calmT('بلّغ عن الإعلان', 'Report this listing')}</span>${icon('chevL', 'xs')}`); s.append(r);
  };

  /* ── one pass over whatever was just drawn (before it is painted) ── */
  const dress = () => {
    if (!onPhone()) return document.documentElement.classList.contains('desk') ? wantHeart() : undefined; // the computer has the same heart on a wanted card
    updated(); wantHeart();
    const scr = q('#screen'); if (scr) scr.dataset.t = ui.tab; // lets a style speak to one tab only
    if (scr && ui.tab === 'home') views(scr);
    document.querySelectorAll('#rLoc').forEach(views);
    document.querySelectorAll('#stack :is(.ov-details, .ov-wanted)').forEach(page);
  };
  addEventListener('DOMContentLoaded', () => {
    ACTIONS['lk-views'] = openViews;
    // the report opened from a wanted page speaks about the request, not a seller
    const report = ACTIONS.report;
    ACTIONS.report = function (d) {
      const onReq = stack.at(-1)?.type === 'wanted', r = report.apply(this, arguments);
      const h = onReq && d.seller && q('#sheet-root .sheet h3'), sub = h && h.nextElementSibling; if (!h) return r;
      if (q('#sheet-root form[data-form="report"]')) { h.textContent = calmT('الإبلاغ عن الطلب', 'Report this request'); if (sub?.matches('.sub')) sub.textContent = calmT('بلاغك سري، وصاحب الطلب ما يعرف مين بلّغ', 'Your report is private; the person who posted it won’t know'); }
      else h.textContent = calmT('بلّغت عن هالطلب', 'You reported this request');
      return r;
    };
    new MutationObserver(dress).observe(q('#app'), { childList: true, subtree: true }); dress();
  });
})();
