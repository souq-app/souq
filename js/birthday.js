/* =========================================================
   تاريخ الميلاد (اختياري) + تهنئة يوم الميلاد
   - نحفظ اليوم والشهر بس (بدون السنة) — يكفي للتهنئة وأخف على الخصوصية
   - محلياً في S.account.bday = "MM-DD"، وفي السحابة بجدول خاص user_private ما يشوفه إلا صاحبه
   ========================================================= */
(() => {
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const pad = n => String(n).padStart(2, '0');
  const valid = md => /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(md || '');
  const bdayText = md => { if (!valid(md)) return ''; const [m, d] = md.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
  window.bdayText = bdayText;

  function fieldHTML(cur) {
    const [m, d] = valid(cur) ? cur.split('-').map(Number) : [0, 0];
    const yr = +S.account.byear || 0, Y = new Date().getFullYear();
    return `<div class="field bday-field">
      <label>تاريخ ميلادك (اختياري)</label>
      <div class="bday-row">
        <select class="input" name="bday_d" aria-label="اليوم"><option value="">اليوم</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${d === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
        <select class="input" name="bday_m" aria-label="الشهر"><option value="">الشهر</option>${MONTHS.map((n, i) => `<option value="${i + 1}" ${m === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <select class="input" name="bday_y" aria-label="السنة"><option value="">السنة</option>${Array.from({ length: Y - 1930 - 9 }, (_, i) => Y - 10 - i).map(v => `<option value="${v}" ${yr === v ? "selected" : ""}>${v}</option>`).join("")}</select>
      </div>
      <p class="bday-hint">${icon('eyeOff', 'xs')} ما يشوفه أحد غيرك</p>
    </div>`;
  }

  // نضيف الخانة لنموذج تعديل الملف، ونافذة «آخر خطوة» بعد التسجيل، وخطوة الاسم في الترحيب
  const FORMS = 'form[data-form="profile"], form[data-form="cloud-name"], form[data-form="ob-name"]';
  const inject = () => {
    document.querySelectorAll(FORMS).forEach(f => {
      if (f.querySelector('.bday-field')) return;
      const html = fieldHTML(S.account.bday);
      const anchor = f.querySelector('.pe-h') || f.querySelector('.set-card') || f.querySelector('button.btn:not([type="button"])') || f.lastElementChild;
      anchor.insertAdjacentHTML('beforebegin', html);
    });
  };
  new MutationObserver(inject).observe(document.documentElement, { childList: true, subtree: true });

  // قبل ما يشتغل حفظ النموذج: ناخذ التاريخ (لو ناقص يوم أو شهر نتجاهله، لأنه اختياري)
  document.addEventListener('submit', e => {
    const f = e.target.closest?.(FORMS); if (!f || !f.querySelector('.bday-field')) return;
    const d = +f.bday_d.value, m = +f.bday_m.value, y = +(f.bday_y?.value || 0) || null;
    let md = null;
    if (d && m) {
      const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
      if (d > max) { e.preventDefault(); e.stopImmediatePropagation(); return toast(`${MONTHS[m - 1]} ما فيه ${d} يوم`); }
      if (y && m === 2 && d === 29 && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0)) { e.preventDefault(); e.stopImmediatePropagation(); return toast(`سنة ${y} ما فيها 29 فبراير`); }
      md = `${pad(m)}-${pad(d)}`;
    } else if (d || m || y) { e.preventDefault(); e.stopImmediatePropagation(); return toast("اختر اليوم والشهر (والسنة لو تبي)، أو خلهم فاضيين"); }
    const yy = md ? y : null;
    if (md !== (S.account.bday || null) || yy !== (S.account.byear || null)) { S.account.bday = md; S.account.byear = yy; save(true); bdayCloudSave(md, yy); }
  }, true);

  /* ── السحابة: جدول خاص ── */
  async function bdayCloudSave(md, yy = S.account.byear || null) {
    if (typeof CLOUD === 'undefined' || !CLOUD.user) return;
    try { await CLOUD.sb.from('user_private').upsert({ id: CLOUD.user.id, birthday_md: md, birth_year: yy, updated_at: new Date().toISOString() }); } catch { }
  }
  async function bdayCloudLoad() {
    if (typeof CLOUD === 'undefined' || !CLOUD.user) return;
    try {
      const { data } = await CLOUD.sb.from('user_private').select('birthday_md, birth_year').eq('id', CLOUD.user.id).maybeSingle();
      if (data && valid(data.birthday_md)) { S.account.bday = data.birthday_md; S.account.byear = data.birth_year || null; save(true); }
      else if (valid(S.account.bday)) bdayCloudSave(S.account.bday); // كان محفوظ بالجهاز قبل الدخول
    } catch { }
    check();
  }

  /* ── يوم الميلاد ── */
  const isToday = md => {
    if (!valid(md)) return false;
    const t = new Date(), y = t.getFullYear(), today = `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
    if (md === today) return true;
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return md === '02-29' && !leap && today === '02-28'; // مواليد ٢٩ فبراير نهنيهم ٢٨ فبراير
  };
  function celebrate() {
    const name = S.account.name && S.account.name !== 'مستخدم سوق' ? S.account.name : ''; // only the name the owner wrote
    const y = new Date().getFullYear();
    S.account.bdayYear = y;
    // Conservative wording on purpose (approved with the owner): says why it arrived (his birthday), then a du'a — no cake, confetti or party words.
    S.notifications.unshift({ id: 'n' + uid(), icon: '🤍', text: `يوم ميلادك اليوم${name ? ' يا ' + name : ''} 🤍 نسأل الله لك عمراً مديداً على طاعته، وأن يجعل أيامك القادمة عامرة بالخير والصحة والعافية.`, t: Date.now(), read: false });
    save(true);
    if (typeof refreshAll === 'function') refreshAll();
    setTimeout(() => {
      openSheet(`<div class="note-sh bday-calm">
        <div class="note-ic">${icon('heart')}</div>
        <h3>يوم ميلادك اليوم${name ? ' يا ' + esc(name) : ''}</h3>
        <p>نسأل الله لك عمراً مديداً على طاعته، وأن يجعل أيامك القادمة عامرة بالخير والصحة والعافية، ويرزقك رزقاً واسعاً، ويكتب لك الخير حيث كان.</p>
        <button class="btn lime block big" data-action="bday-ok">آمين، جزاكم الله خير</button>
      </div>`);
      haptic?.(20);
    }, 900);
  }
  function check() {
    if (typeof S === 'undefined' || !S.account || isLoggedOut()) return; // nobody is signed in: no one to greet
    if (!isToday(S.account.bday)) return;
    if (S.account.bdayYear === new Date().getFullYear()) return;
    if (document.getElementById('onboard')) return;
    celebrate();
  }
  window.bdayCheck = check;

  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    ACTIONS['bday-ok'] = () => closeSheet();
    if (typeof cloudOnAuth === 'function') {
      const _a = cloudOnAuth;
      cloudOnAuth = async function (session) { const r = await _a.apply(this, arguments); if (session?.user) bdayCloudLoad(); return r; };
    }
    setTimeout(check, 1500);
    // لو التطبيق مفتوح من أمس للصبح
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }, 0));
})();
