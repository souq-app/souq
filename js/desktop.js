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
    html.classList.toggle('phone-view', wide() && wantPhone());
    if (desk) document.documentElement.style.setProperty('--safe-t', '0px'); else document.documentElement.style.removeProperty('--safe-t');
  };
  apply(); // قبل أول رسم عشان ما يرمش
  window.addEventListener('resize', () => { const was = html.classList.contains('desk'); apply(); if (was !== html.classList.contains('desk') && typeof renderTab === 'function') { deskSync(); renderTab(); } });

  const setView = v => { try { localStorage.setItem(KEY, v); } catch { } apply(); deskSync(); if (typeof renderTab === 'function') renderTab(); };

  const NAV = [
    ['home', 'الرئيسية', 'home'], ['wanted', 'مطلوب', 'wanted'], ['assistant', 'المساعد الذكي', 'spark'], ['messages', 'الرسائل', 'chat'],
  ];
  function barHTML() {
    const hasWanted = !!document.querySelector('.tabbar .tab[data-tab="wanted"]');
    const items = NAV.filter(([t]) => t !== 'wanted' || hasWanted);
    return `<div class="dk-in">
      <button class="dk-logo" data-action="tab" data-tab="home" aria-label="سوق"><b>سوق</b><small>SOUQ</small></button>
      <nav class="dk-nav">${items.map(([t, n, ic]) => `<button class="dk-link" data-action="${t === 'assistant' ? 'open-assistant' : 'tab'}" data-tab="${t}">${icon(ic, 'sm')}<span>${n}</span>${t === 'messages' ? '<i class="dk-dot" hidden></i>' : ''}</button>`).join('')}</nav>
      <form class="dk-search" data-form="dk-search" role="search">
        ${icon('search', 'sm')}<input name="q" placeholder="ابحث في سوق… مثلاً «كامري 2018 تحت 60 ألف»" autocomplete="off" enterkeyhint="search">
        <button type="button" class="dk-mic" data-action="voice" data-mode="search" aria-label="بحث بالصوت" title="بحث بالصوت">${icon('mic', 'sm')}</button>
        <button type="button" class="dk-mic" data-action="img-search" aria-label="ابحث بصورة" title="ابحث بصورة">${icon('camera', 'sm')}</button>
        <button type="button" class="dk-mic dk-filt" data-action="home-filter" aria-label="الترتيب والفلترة" title="الترتيب والفلترة">${icon('sliders', 'sm')}</button>
      </form>
      <div class="dk-side">
        <button class="dk-ib" data-action="open-favs" aria-label="المفضلة" title="المفضلة">${icon('heart', 'sm')}</button>
        <button class="dk-ib" data-action="notifs" data-tab="alerts" aria-label="التنبيهات" title="التنبيهات">${icon('bell', 'sm')}</button>
        <button class="dk-ib" data-action="tab" data-tab="profile" aria-label="حسابي" title="حسابي">${icon('user', 'sm')}</button>
        <button class="btn lime dk-add" data-action="tab" data-tab="add">${icon('plus', 'sm')}<span>أضف إعلان</span></button>
        <button class="dk-ib dk-phone" data-action="dk-view" data-v="phone" title="معاينة التطبيق داخل إطار الجوال">${icon('mobile', 'sm')}<span>عرض الجوال</span></button>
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
    // «مطلوب» ما هو تبويب مستقل: هو الرئيسية وهي تعرض الطلبات بس، فيضيء هو بدال «الرئيسية»
    const want = tab === 'home' && typeof S !== 'undefined' && S.settings?.homeKind === 'want';
    const cur = want ? 'wanted' : tab;
    bar.querySelectorAll('.dk-link, .dk-ib[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === cur));
    const dot = document.querySelector('.tabbar .tab-dot'), dd = bar.querySelector('.dk-dot');
    if (dot && dd) dd.hidden = dot.hidden;
  }
  window.deskSync = deskSync;
  window.isDesk = () => html.classList.contains('desk');

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    // الأزرار في الشريط العلوي تمر على نفس نظام الأوامر حق التطبيق
    document.addEventListener('click', e => {
      const b = e.target.closest('#dkBar [data-action], #dkBack');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const a = b.dataset.action;
      if (a === 'dk-view') return setView(b.dataset.v);
      if (a === 'open-assistant') { if (ui.tab !== 'assistant') setTab('assistant'); return deskSync(); }
      if (a === 'notifs' && !ACTIONS.notifs) { const n = document.querySelector('[data-action="notifs"], [data-action="open-notifs"]'); if (n) n.click(); return; }
      // الفلترة ترتّب قائمة الرئيسية، فنفتحها من الرئيسية مثل الجوال
      if (a === 'home-filter' && (ui.tab !== 'home' || stack.length)) { closeSheet(true); clearStack(); setTab('home'); }
      if (ACTIONS[a]) ACTIONS[a](b.dataset, b, e);
      // «الرئيسية» من الشريط ترجّع كل الإعلانات لو كنت على «مطلوب»
      if (a === 'tab' && b.dataset.tab === 'home' && S.settings?.homeKind === 'want' && ACTIONS['h2-kind']) ACTIONS['h2-kind']({ v: 'all' });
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
      clearStack(); closeSheet(true);
      push('results', { f: filtersFromQuery(q) });
      f.q.blur();
    }, true);
    // نحدّث الشريط مع كل تبديل تبويب
    const _st = setTab;
    setTab = function () { const r = _st.apply(this, arguments); deskSync(); return r; };
    const _rt = renderTab;
    renderTab = function () { const r = _rt.apply(this, arguments); baseEl().dataset.tab = ui.tab; deskSync(); return r; };
    deskSync();
    if (typeof renderTab === 'function') renderTab();
  }, 0));
})();
