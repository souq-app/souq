/* =========================================================
   سوق ☁️ — الربط بالسيرفر (Supabase)
   الدخول الحقيقي (إيميل / Google، وApple والواتساب قريباً)، الإعلانات والصور والتعليقات والبلاغات.
   التطبيق يبقى يشتغل محلياً لو السيرفر ما رد — ويتزامن أول ما يرجع.
   ========================================================= */
const CLOUD = {
  sb: null, user: null, profile: null, ready: false, loading: false,
  snap: { listings: new Map(), comments: new Set(), reports: 0, name: null },
  pendingDel: new Map(),
  on() { return !!this.sb; },
};

/* ── التهيئة ── */
(function cloudInit() {
  if (!window.supabase?.createClient || typeof CLOUD_CFG === 'undefined') return;
  CLOUD.sb = supabase.createClient(CLOUD_CFG.url, CLOUD_CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'souq_auth' },
  });
  // قبل ما يرد السيرفر: نعرف من الجلسة المحفوظة إذا هو داخل أو لا
  try { if (S && S.account) S.account.loggedOut = !localStorage.getItem('souq_auth'); } catch { }
})();

const cloudErr = e => {
  const m = String(e?.message || e || '');
  if (/BANNED:/.test(m)) { const [, cat, w] = m.match(/BANNED:([^:]+):(\S+)/) || []; return `الإعلان فيه «${w}» (${cat}) — وهذا ممنوع في سوق`; }
  if (/rate limit|too many|security purposes/i.test(m)) return 'طلبات كثيرة ورا بعض — انتظر دقيقة وجرّب';
  if (/fetch|network|Failed to/i.test(m)) return 'ما قدرنا نوصل للسيرفر — تأكد من الإنترنت';
  if (/expired|invalid.*(otp|token)|Token has expired/i.test(m)) return 'الرمز غلط أو انتهت صلاحيته';
  if (/sending.*email|smtp|Error sending/i.test(m)) return 'ما قدرنا نرسل الإيميل الحين — جرّب بعد دقيقة';
  if (/Email address .* is invalid/i.test(m)) return 'الإيميل هذا ما يقبله السيرفر — تأكد منه أو جرّب إيميل ثاني';
  if (/not authorized|Email address not authorized/i.test(m)) return 'الإرسال لهالإيميل غير متاح للحين (التجربة محدودة) — جرّب إيميل صاحب المشروع';
  return 'صار خطأ — جرّب مرة ثانية';
};

/* ── تحويل الإعلان بين التطبيق والسيرفر ── */
const L_DATA_KEYS = ['priceType', 'minOffer', 'condition', 'emoji', 'origPrice', 'brand', 'model', 'year', 'market', 'confirmed'];
function cloudFromRow(r, old) {
  const d = r.data || {};
  return {
    ...(old || {}), ...d,
    id: r.id, cat: r.cat, title: r.title, desc: r.description || r.title, price: +r.price, market: d.market || +r.price,
    hood: r.hood || '', lat: r.lat ?? HOODS[r.hood]?.lat, lng: r.lng ?? HOODS[r.hood]?.lng,
    photos: r.photos || [], status: r.status, showPhone: !!r.contact_phone,
    seller: { name: r.profiles?.name || 'مستخدم سوق', phone: r.contact_phone ? '0' + r.contact_phone.slice(4) : null, rating: old?.seller?.rating || 5, uid: r.owner },
    mine: !!CLOUD.user && CLOUD.user.id === r.owner, confirmed: d.confirmed || null,
    postedAt: Date.parse(r.created_at), createdAt: Date.parse(r.created_at), views: old?.views || 0,
    emoji: d.emoji || catById(r.cat)?.emoji || '📦', comments: old?.comments || [], cloud: true, owner: r.owner,
  };
}
function cloudToRow(l) {
  const data = {}; L_DATA_KEYS.forEach(k => { if (l[k] != null && l[k] !== '') data[k] = l[k]; });
  const ph = S.account.phone && /^\+9665\d{8}$/.test(S.account.phone) ? S.account.phone : null;
  return {
    cat: l.cat, title: String(l.title).slice(0, 120), description: String(l.desc || '').slice(0, 3000), price: +l.price,
    status: l.status === 'sold' ? 'sold' : 'active', hood: l.hood || null,
    lat: Number.isFinite(l.lat) ? l.lat : null, lng: Number.isFinite(l.lng) ? l.lng : null,
    photos: (l.photos || []).filter(p => /^https:\/\//.test(p)).slice(0, 10),
    contact_phone: l.showPhone !== false ? ph : null, data,
  };
}
const lHash = l => JSON.stringify(cloudToRow(l));

/* ── رفع الصور (dataURL → مخزن الصور) ── */
async function cloudUploadPhotos(photos) {
  const out = [];
  for (const [i, p] of (photos || []).entries()) {
    if (/^https:\/\//.test(p)) { out.push(p); continue; }
    if (!/^data:image\//.test(p)) continue;
    const blob = await (await fetch(p)).blob();
    const path = `${CLOUD.user.id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await CLOUD.sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    out.push(CLOUD.sb.storage.from('photos').getPublicUrl(path).data.publicUrl);
  }
  return out;
}

/* ── تحميل الإعلانات من السيرفر ── */
async function cloudLoadListings() {
  if (!CLOUD.on() || CLOUD.loading) return;
  CLOUD.loading = true;
  try {
    let q = CLOUD.sb.from('listings').select('*, profiles(name)').order('created_at', { ascending: false }).limit(400);
    const { data, error } = await q;
    if (error) throw error;
    const old = new Map(S.listings.filter(l => l.cloud).map(l => [l.id, l]));
    const rows = data.filter(r => r.status !== 'paused' || (CLOUD.user && r.owner === CLOUD.user.id));
    const fresh = rows.filter(r => !CLOUD.pendingDel.has(r.id)).map(r => cloudFromRow(r, old.get(r.id)));
    const keep = S.listings.filter(l => !l.cloud && (CLOUD_CFG.showDemo || l.mine) && !l.cloudPending);
    const pending = S.listings.filter(l => l.cloudPending);
    S.listings = [...pending, ...fresh, ...keep];
    CLOUD.snap.listings = new Map(fresh.filter(l => l.mine).map(l => [l.id, lHash(l)]));
    fresh.forEach(l => l.comments.forEach(c => c.cloudId && CLOUD.snap.comments.add(c.cloudId)));
    CLOUD.ready = true;
    save(true);
    if (!$('#sheet-root')?.children.length && !stack.length) refreshAll();
  } catch (e) { console.warn('cloud load', e); }
  finally { CLOUD.loading = false; }
}

/* ── التعليقات ── */
async function cloudLoadComments(l) {
  if (!CLOUD.on() || !l?.cloud || l._cLoading) return;
  l._cLoading = true;
  try {
    const { data, error } = await CLOUD.sb.from('comments').select('id, text, reply_to, created_at, owner, profiles(name)').eq('listing_id', l.id).order('created_at');
    if (error) throw error;
    const byId = new Map(data.map(c => [c.id, c]));
    const local = (l.comments || []).filter(c => !c.cloudId && c.pending);
    l.comments = [...data.map(c => ({
      id: 's' + c.id, cloudId: c.id, by: c.profiles?.name || 'مستخدم سوق', text: c.text, t: Date.parse(c.created_at), likes: 0,
      mineCloud: CLOUD.user?.id === c.owner,
      ...(c.reply_to && byId.get(c.reply_to) ? { replyTo: { id: 's' + c.reply_to, by: byId.get(c.reply_to).profiles?.name || '' } } : {}),
    })), ...local];
    l.comments.forEach(c => c.cloudId && CLOUD.snap.comments.add(c.cloudId));
    l._cAt = Date.now();
    const o = curOv('details'); if (o && +o.data.id === +l.id) OVR.details.render(o);
  } catch (e) { console.warn('cloud comments', e); }
  finally { l._cLoading = false; }
}

/* ── المزامنة بعد كل حفظ: إعلاناتي، تعليقاتي، البلاغات، الاسم ── */
let cloudSyncT = null, cloudSyncing = false;
function cloudScheduleSync() { if (!CLOUD.user) return; clearTimeout(cloudSyncT); cloudSyncT = setTimeout(cloudSync, 700); }
async function cloudSync() {
  if (!CLOUD.user || cloudSyncing) return;
  cloudSyncing = true;
  try {
    // 1) الاسم
    if (USER.name && CLOUD.profile && USER.name !== CLOUD.profile.name && USER.name.length >= 2) {
      const { error } = await CLOUD.sb.from('profiles').update({ name: USER.name.slice(0, 40) }).eq('id', CLOUD.user.id);
      if (!error) CLOUD.profile.name = USER.name;
    }
    // 2) إعلانات جديدة (نشرتها وما انرفعت)
    for (const l of S.listings.filter(x => x.mine && !x.cloud && !x.cloudFail && x.createdAt > (CLOUD.since || 0))) await cloudPublish(l);
    // 3) تعديلات على إعلاناتي
    const mineCloud = S.listings.filter(x => x.mine && x.cloud);
    for (const l of mineCloud) {
      const h = lHash(l);
      if (CLOUD.snap.listings.get(l.id) === h && !(l.photos || []).some(p => /^data:/.test(p))) continue;
      try {
        if ((l.photos || []).some(p => /^data:/.test(p))) l.photos = await cloudUploadPhotos(l.photos);
        const { error } = await CLOUD.sb.from('listings').update(cloudToRow(l)).eq('id', l.id);
        if (error) throw error;
        CLOUD.snap.listings.set(l.id, lHash(l));
      } catch (e) { toast('☁️ ' + cloudErr(e)); }
    }
    // 4) إعلانات انحذفت (ننتظر شوي عشان زر «تراجع»)
    const ids = new Set(mineCloud.map(l => l.id));
    for (const id of CLOUD.snap.listings.keys()) {
      if (ids.has(id) || CLOUD.pendingDel.has(id)) continue;
      CLOUD.pendingDel.set(id, setTimeout(async () => {
        CLOUD.pendingDel.delete(id);
        if (S.listings.some(l => l.id === id)) return; // رجّعه بـ «تراجع»
        const { error } = await CLOUD.sb.from('listings').delete().eq('id', id);
        if (!error) CLOUD.snap.listings.delete(id); else toast('☁️ ' + cloudErr(error));
      }, 7500));
    }
    // 5) التعليقات: الجديدة تنرفع، والمحذوفة تنحذف
    for (const l of S.listings.filter(x => x.cloud)) {
      for (const c of (l.comments || [])) {
        if (c.cloudId || c.audio || c.by !== USER.name || c.pushing || !(c.t > (CLOUD.since || 0))) continue;
        c.pushing = true;
        const reply = c.replyTo?.id && /^s\d+$/.test(c.replyTo.id) ? +c.replyTo.id.slice(1) : null;
        const { data, error } = await CLOUD.sb.from('comments').insert({ listing_id: l.id, text: String(c.text || '').slice(0, 1000), reply_to: reply }).select('id').single();
        c.pushing = false;
        if (error) { toast('☁️ ' + cloudErr(error)); continue; }
        c.cloudId = data.id; c.mineCloud = true; CLOUD.snap.comments.add(data.id);
      }
      const now = new Set((l.comments || []).map(c => c.cloudId).filter(Boolean));
      for (const cid of [...CLOUD.snap.comments]) {
        if (now.has(cid)) continue;
        const wasHere = l._cIds?.has(cid);
        if (!wasHere) continue;
        CLOUD.snap.comments.delete(cid);
        await CLOUD.sb.from('comments').delete().eq('id', cid);
      }
      l._cIds = now;
    }
    // 6) البلاغات
    const reps = S.reports || [];
    for (const r of reps.slice(CLOUD.snap.reports)) {
      const target = r.id ? 'listing' : 'user';
      const l = r.id ? findL(r.id) : null;
      if (target === 'listing' && !l?.cloud) continue;
      await CLOUD.sb.from('reports').insert({ target, target_id: String(r.id || l?.owner || r.seller || '').slice(0, 60), reason: String(r.reason || 'بلاغ').slice(0, 80), note: (r.note || '').slice(0, 500) || null });
    }
    CLOUD.snap.reports = reps.length;
    for (const l of S.listings.filter(x => x.cloud)) for (const c of (l.comments || [])) {
      if (c.reported && c.cloudId && !c._repSent) { c._repSent = true; await CLOUD.sb.from('reports').insert({ target: 'comment', target_id: String(c.cloudId), reason: String(c.reported).slice(0, 80) }); }
    }
    save(true);
  } catch (e) { console.warn('cloud sync', e); }
  finally { cloudSyncing = false; }
}
async function cloudPublish(l) {
  if (l.cloudPending) return;
  l.cloudPending = true;
  const oldId = l.id;
  try {
    const photos = await cloudUploadPhotos(l.photos);
    const row = { ...cloudToRow({ ...l, photos }) };
    const { data, error } = await CLOUD.sb.from('listings').insert(row).select('*, profiles(name)').single();
    if (error) throw error;
    const nl = cloudFromRow(data, { ...l, photos });
    Object.assign(l, nl); delete l.cloudPending;
    // نحدّث كل مكان يشير للرقم القديم
    S.favorites = (S.favorites || []).map(x => x === oldId ? l.id : x);
    (S.notifications || []).forEach(n => { if (+n.listingId === oldId) n.listingId = l.id; });
    stack.forEach(o => { if (o.type === 'details' && +o.data.id === oldId) o.data.id = l.id; });
    CLOUD.snap.listings.set(l.id, lHash(l));
    save(true);
  } catch (e) {
    delete l.cloudPending; l.cloudFail = true;
    const m = cloudErr(e);
    toast('☁️ ما انرفع إعلانك للسيرفر: ' + m);
    if (/BANNED/.test(String(e?.message))) { l.status = 'sold'; }
    save(true);
  }
}

/* ── الدخول ── */
function authBoxHTML(ctx = 'sheet') {
  const soon = (v, label, ic) => `<button type="button" class="btn block au-btn au-${v} au-soon" data-action="auth-soon" data-v="${v}">${ic} ${label}<span class="au-tag">قريباً</span></button>`;
  const g = `<svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
  const apple = `<svg width="17" height="20" viewBox="0 0 17 20" fill="currentColor" aria-hidden="true"><path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.3-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4zM11.6 3c.7-.9 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z"/></svg>`;
  const wa = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.7-.6 13.4 13.4 0 0 1-5.2-4.6c-.4-.6-1.3-1.7-1.3-3.3s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.1 1.4z"/></svg>`;
  return `<div class="auth-box" data-ctx="${ctx}">
    <form data-form="auth-email" class="au-form" novalidate>
      <label class="au-lb" for="auEmail">إيميلك</label>
      <input class="input big" id="auEmail" name="e" type="email" dir="ltr" inputmode="email" autocomplete="email" placeholder="name@example.com" value="${esc(ui.authEmail || '')}">
      <button class="btn lime block big au-send">${icon('mail', 'sm')} ${CLOUD_CFG.emailCode ? 'أرسل لي رمز الدخول' : 'أرسل لي رابط الدخول'}</button>
    </form>
    <div class="lg-or"><span>أو أسهل لك</span></div>
    ${CLOUD_CFG.google ? `<button type="button" class="btn block au-btn au-google" data-action="auth-google">${g} الدخول بـ Google</button>` : soon('google', 'الدخول بـ Google', g)}
    ${soon('apple', 'الدخول بـ Apple', apple)}
    ${soon('wa', 'الدخول بالواتساب', wa)}
  </div>`;
}
function authSentHTML(email) {
  return `<div class="auth-box au-sent">
    <div class="au-env">📩</div>
    <h3>شيك على إيميلك</h3>
    <p class="sub">أرسلنا ${CLOUD_CFG.emailCode ? 'رمز من 6 أرقام' : 'رابط دخول'} إلى<br><b dir="ltr">${esc(email)}</b></p>
    ${CLOUD_CFG.emailCode ? `<form data-form="auth-code"><div class="otp big au-otp" dir="ltr">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" maxlength="1" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="الرقم ${i + 1}">`).join('')}</div>
      <button class="btn lime block big">دخول</button></form>`
      : `<p class="au-steps">افتح الإيميل واضغط <b>«Log In»</b> — يفتح لك سوق وأنت مسجّل دخول.<br><small>ما وصلك خلال دقيقة؟ شيك على مجلد Spam أو «الرسائل غير المرغوبة».</small></p>`}
    <div class="au-meta"><button type="button" class="link" data-action="auth-change">غيّر الإيميل</button> · <button type="button" class="link au-resend" data-action="auth-resend" disabled>أعد الإرسال <span class="num"></span></button></div>
  </div>`;
}
function authMount(root) {
  const ins = $$('.au-otp input', root);
  ins.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      const v = inp.value.replace(/\D/g, '');
      if (v.length > 1) [...v].slice(0, ins.length - i).forEach((ch, k) => { ins[i + k].value = ch; }); else inp.value = v;
      const next = ins.find(x => !x.value); if (next) { if (inp.value) next.focus(); } else inp.form.requestSubmit();
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
  });
  const rs = $('.au-resend', root);
  if (rs) {
    let s = 60; const sp = $('span', rs);
    const t = setInterval(() => { if (!rs.isConnected) return clearInterval(t); s--; sp.textContent = s > 0 ? `(${s})` : ''; if (s <= 0) { rs.disabled = false; clearInterval(t); } }, 1000);
    sp.textContent = '(60)';
  }
  setTimeout(() => (ins[0] || $('#auEmail', root))?.focus(), 300);
}
function openAuthSheet(title = 'سجّل دخولك', sub = 'بدون كلمة مرور — نتحقق إن الإيميل أو الحساب لك.') {
  if (!CLOUD.on()) return toast('ما قدرنا نوصل للسيرفر — تأكد من الإنترنت');
  openSheet(`<div class="auth-sh"><div class="lg-logo">Souq</div><h3>${title}</h3><p class="sub">${sub}</p><div id="authSlot">${authBoxHTML('sheet')}</div>
    <p class="au-legal">بدخولك توافق على <button type="button" class="link" data-action="legal" data-v="terms">شروط الاستخدام</button> و<button type="button" class="link" data-action="legal" data-v="privacy">سياسة الخصوصية</button></p></div>`,
    { onMount: sh => authMount(sh) });
}
function authSlot() { return $('#onboard .auth-slot') || $('#authSlot'); }
async function authSendEmail(email) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toast('اكتب إيميل صحيح');
  ui.authEmail = email;
  const btn = $('.au-send'); if (btn) { btn.disabled = true; btn.textContent = 'جاري الإرسال…'; }
  const redirect = location.origin + location.pathname;
  const { error } = await CLOUD.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
  if (btn) { btn.disabled = false; btn.innerHTML = `${icon('mail', 'sm')} ${CLOUD_CFG.emailCode ? 'أرسل لي رمز الدخول' : 'أرسل لي رابط الدخول'}`; }
  if (error) return toast(cloudErr(error));
  const slot = authSlot(); if (!slot) return;
  slot.innerHTML = authSentHTML(email); authMount(slot); haptic(10);
}
async function authVerifyCode(f) {
  const token = $$('.au-otp input', f).map(i => i.value).join('');
  if (token.length !== 6) return toast('اكتب الرمز كامل');
  const { error } = await CLOUD.sb.auth.verifyOtp({ email: ui.authEmail, token, type: 'email' });
  if (error) { toast(cloudErr(error)); $$('.au-otp input', f).forEach(i => { i.value = ''; }); $('.au-otp input', f)?.focus(); }
}
function authSoon(v) {
  const name = { google: 'الدخول بـ Google', apple: 'الدخول بـ Apple', wa: 'الدخول بالواتساب' }[v] || 'هذا الخيار';
  const box = `<div class="soon-sh"><div class="soon-e">⏳</div><h3>${name} يتوفر قريباً</h3>
    <p class="sub">نشتغل عليه الحين 👷‍♂️ وبيكون جاهز قريب.<br>لين ذاك الوقت تقدر تدخل بإيميلك.</p>
    <button class="btn lime block big" data-action="auth-soon-ok">تمام، أدخل بالإيميل</button></div>`;
  if ($('#onboard')) { const s = authSlot(); if (s) { ui.authSoonBack = true; s.innerHTML = box; } return; }
  closeSheet(true); setTimeout(() => openSheet(box), 200);
}

/* ── تغيّر حالة الدخول ── */
async function cloudOnAuth(session) {
  const was = CLOUD.user?.id;
  CLOUD.user = session?.user || null;
  if (!CLOUD.user) {
    CLOUD.profile = null;
    if (S.account.cloudId) { S.account.loggedOut = true; delete S.account.cloudId; save(true); }
    else if (!S.account.loggedOut) { S.account.loggedOut = true; save(true); }
    return;
  }
  if (was === CLOUD.user.id && CLOUD.profile) return;
  const { data: prof } = await CLOUD.sb.from('profiles').select('id, name').eq('id', CLOUD.user.id).maybeSingle();
  CLOUD.profile = prof || { id: CLOUD.user.id, name: 'مستخدم سوق' };
  const fresh = !S.account.cloudId || S.account.cloudId !== CLOUD.user.id;
  S.account.cloudId = CLOUD.user.id; S.account.email = CLOUD.user.email || S.account.email; S.account.loggedOut = false;
  CLOUD.since = CLOUD.since || Date.now();
  const defaultName = !prof || prof.name === 'مستخدم سوق';
  if (!defaultName) { USER.name = prof.name; S.account.name = prof.name; }
  else if (S.account.name && S.account.name !== 'مستخدم سوق') { USER.name = S.account.name; }
  save(true);
  await cloudLoadListings();
  if (fresh) {
    const after = ui.afterLink; ui.afterLink = null;
    if ($('#onboard')) {
      if (defaultName) { ob.step = 7; obRender(); } else obFinish(`حيّاك من جديد ${USER.name} 👋`);
    } else {
      closeSheet(true);
      if (defaultName) setTimeout(cloudAskName, 300);
      else toast(`حيّاك ${USER.name} 👋`);
      refreshAll();
    }
    if (typeof after === 'function') setTimeout(after, 500);
  }
}
function cloudAskName() {
  openSheet(`<h3>آخر خطوة 👋</h3><p class="sub">وش الاسم اللي يشوفه الناس في إعلاناتك وتعليقاتك؟</p>
    <form data-form="cloud-name"><input class="input big" name="n" maxlength="24" required placeholder="مثال: أبو محمد" autocomplete="nickname" value="${esc(S.account.name && S.account.name !== 'مستخدم سوق' ? S.account.name : '')}">
    <button class="btn lime block big" style="margin-top:12px">حفظ</button></form>`, { onMount: sh => setTimeout(() => $('input', sh)?.focus(), 300) });
}

/* ── ربط كل شي بالتطبيق ── */
window.addEventListener('DOMContentLoaded', () => {
  if (!CLOUD.on()) return;

  // الحفظ يشغّل المزامنة
  const _save = save;
  save = function (quiet) { _save(); if (quiet !== true) cloudScheduleSync(); };

  // أزرار ونماذج الدخول
  Object.assign(ACTIONS, {
    login: () => { closeSheet(true); setTimeout(() => openAuthSheet(), 180); },
    signup: () => { closeSheet(true); setTimeout(() => openAuthSheet('سجّل حساب جديد — مجاناً', 'بإيميلك وبدون كلمة مرور. بعدها تختار اسمك اللي يشوفه الناس.'), 180); },
    'auth-soon': d => authSoon(d.v),
    'auth-soon-ok': () => {
      if ($('#onboard')) { const s = authSlot(); if (s) { s.innerHTML = authBoxHTML('ob'); authMount(s); } return; }
      closeSheet(true); setTimeout(() => openAuthSheet(), 200);
    },
    'auth-google': async () => {
      const { error } = await CLOUD.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) toast(cloudErr(error));
    },
    'auth-change': () => { const s = authSlot(); if (s) { s.innerHTML = authBoxHTML($('#onboard') ? 'ob' : 'sheet'); authMount(s); } },
    'auth-resend': () => authSendEmail(ui.authEmail),
  });
  Object.assign(EXTRA_FORMS, {
    'auth-email': f => authSendEmail(f.e.value),
    'auth-code': f => authVerifyCode(f),
    'cloud-name': async f => {
      const n = f.n.value.trim().slice(0, 24); if (n.length < 2) return toast('اكتب اسم من حرفين أو أكثر');
      USER.name = n; S.account.name = n; save(true);
      const { error } = await CLOUD.sb.from('profiles').update({ name: n }).eq('id', CLOUD.user.id);
      if (error) return toast(cloudErr(error));
      CLOUD.profile.name = n; closeSheet(true); refreshAll(); toast(`أهلاً ${n} 👋 حسابك جاهز`);
    },
  });

  // نافذة «سجّل دخولك» في أي مكان
  loginPromptHTML = (title, sub) => `<div class="login-card"><div class="lg-logo">Souq</div><h2>${title}</h2><p>${sub}</p>
    <div id="authSlot">${authBoxHTML('sheet')}</div></div>`;
  const _rl = requireLogin;
  requireLogin = function (why) { const r = _rl(why); if (r) setTimeout(() => authMount($('.sheet') || document), 50); return r; };

  // ربط الجوال/الإيميل: لو مو داخل → شاشة الدخول. الإيميل يجي من الحساب نفسه
  const _ols = openLinkSheet;
  openLinkSheet = function (kind, ...a) {
    if (!CLOUD.user) return openAuthSheet();
    if (kind === 'email') return openSheet(`<h3>✉️ إيميل حسابك</h3><p class="sub">حسابك مربوط بـ <b dir="ltr">${esc(CLOUD.user.email || '—')}</b> — وهو اللي تدخل فيه.</p><button class="btn block" data-action="close-sheet">تمام</button>`);
    return _ols.call(this, kind, ...a);
  };

  // شاشة الترحيب: الخطوة 5 صارت الدخول الحقيقي
  const _obr = obRender;
  obRender = function () {
    _obr();
    const el = $('#onboard'); if (!el || ob.step !== 5) return;
    el.innerHTML = `<div class="ob-top"><button class="ibtn" data-action="ob-go" data-s="4" aria-label="رجوع">${icon('back', 'sm')}</button><span class="ob-n num" dir="ltr">3 / 3</span></div>
      <div class="ob-mid left"><h2 class="ob-auth-h">سجّل في سوق — مجاناً</h2><p class="ob-auth-p">بدون كلمة مرور. نتحقق إن الإيميل أو الحساب لك عشان نحمي الكل من الحسابات الوهمية.</p>
        <div class="auth-slot">${authBoxHTML('ob')}</div></div>
      <div class="ob-bot"><button class="btn block" data-action="ob-guest">أتصفح بدون حساب</button><p class="hint">التصفح متاح للكل، لكن النشر والتعليق والمحادثة تحتاج تسجيل.</p></div>`;
    authMount(el);
  };
  const _obn = EXTRA_FORMS['ob-name'];
  EXTRA_FORMS['ob-name'] = f => {
    const n = f.n.value.trim().slice(0, 24);
    _obn(f);
    if (CLOUD.user && n.length >= 2) CLOUD.sb.from('profiles').update({ name: n }).eq('id', CLOUD.user.id).then(({ error }) => { if (!error && CLOUD.profile) CLOUD.profile.name = n; });
  };

  // تسجيل الخروج وحذف الحساب
  const _out = ACTIONS['logout-yes'];
  ACTIONS['logout-yes'] = async (...a) => {
    try { await CLOUD.sb.auth.signOut(); } catch { }
    delete S.account.cloudId; CLOUD.user = null; CLOUD.profile = null;
    S.listings.forEach(l => { if (l.cloud) l.mine = false; });
    return _out(...a);
  };
  const _del = ACTIONS['del-account-yes'];
  ACTIONS['del-account-yes'] = async (...a) => {
    const v = ($('#delConfirm')?.value || '').trim().toLowerCase();
    if (v !== 'حذف' && v !== 'delete') return toast('اكتب «حذف» للتأكيد');
    if (CLOUD.user) {
      toast('جاري حذف حسابك من السيرفر…');
      try {
        const { data: files } = await CLOUD.sb.storage.from('photos').list(CLOUD.user.id, { limit: 1000 });
        if (files?.length) await CLOUD.sb.storage.from('photos').remove(files.map(x => `${CLOUD.user.id}/${x.name}`));
        const { error } = await CLOUD.sb.rpc('delete_my_account');
        if (error) throw error;
        await CLOUD.sb.auth.signOut();
      } catch (e) { return toast('ما قدرنا نحذف الحساب: ' + cloudErr(e)); }
      CLOUD.user = null; CLOUD.profile = null;
    }
    return _del(...a);
  };

  // صفحة الإعلان: نجيب التعليقات من السيرفر
  const _det = OVR.details.render;
  OVR.details.render = function (o) {
    _det.call(this, o);
    const l = findL(o.data.id);
    if (l?.cloud && (!l._cAt || Date.now() - l._cAt > 20000)) cloudLoadComments(l);
  };

  // التحميل الأول + تحديث كل دقيقتين وعند الرجوع للتطبيق
  CLOUD.sb.auth.onAuthStateChange((ev, session) => { setTimeout(() => cloudOnAuth(session), 0); });
  CLOUD.sb.auth.getSession().then(({ data }) => { if (!data.session) cloudLoadListings(); });
  setInterval(() => { if (document.visibilityState === 'visible') cloudLoadListings(); }, 120000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (CLOUD.lastVis || 0) > 30000) { CLOUD.lastVis = Date.now(); cloudLoadListings(); } });
});
