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
  // The sign-in must survive a full localStorage (photos and cached ads fill it up). If the refreshed token
  // can't be written there, the server has already rotated it and the old one stops working → the user is
  // signed out on the next visit. So: localStorage first, IndexedDB as the spill-over, never a stale copy.
  const idb = (() => {
    let dbp; const open = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('souq_auth_db', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
    const run = (mode, fn) => open().then(db => new Promise((ok, no) => { const tx = db.transaction('kv', mode), st = tx.objectStore('kv'), q = fn(st); tx.oncomplete = () => ok(q?.result); tx.onerror = () => no(tx.error); }));
    return { get: k => run('readonly', s => s.get(k)).catch(() => null), set: (k, v) => run('readwrite', s => s.put(v, k)).catch(() => { }), del: k => run('readwrite', s => s.delete(k)).catch(() => { }) };
  })();
  const authStore = {
    getItem: async k => { try { const v = localStorage.getItem(k); if (v != null) return v; } catch { } return (await idb.get(k)) ?? null; },
    setItem: async (k, v) => {
      try { localStorage.setItem(k, v); idb.del(k); return; }
      catch { try { localStorage.removeItem(k); } catch { } }   // full: drop the stale copy so it can't be read back
      await idb.set(k, v);
      try { localStorage.setItem('souq_auth_on', '1'); } catch { }
    },
    removeItem: async k => { try { localStorage.removeItem(k); localStorage.removeItem('souq_auth_on'); } catch { } await idb.del(k); },
  };
  CLOUD.sb = supabase.createClient(CLOUD_CFG.url, CLOUD_CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'souq_auth', storage: authStore },
  });
  // قبل ما يرد السيرفر: نعرف من الجلسة المحفوظة إذا هو داخل أو لا
  try { if (S && S.account) S.account.loggedOut = !localStorage.getItem('souq_auth') && !localStorage.getItem('souq_auth_on'); } catch { }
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
/* ── حماية: أي بيانات جاية من مستخدمين ثانين تتنظف قبل ما تنعرض (يمنع حقن كود في الصفحة XSS) ──
   النصوص: نشيل < > ونحوّل علامات التنصيص لشكل مطبعي. الروابط (صور/صوت): لازم تكون من مخزننا بس. */
const SAFE_MEDIA = new RegExp("^" + CLOUD_CFG.url.replace(/[.]/g, "\\.") + "/storage/v1/object/public/photos/[A-Za-z0-9_./-]+$");
const MEDIA_KEYS = new Set(["img", "audio", "photo", "photos", "src", "avatar"]);
function cln(v, k) {
  if (typeof v === "string") {
    if (MEDIA_KEYS.has(k)) return SAFE_MEDIA.test(v) && !v.includes("..") ? v : null;
    return v.replace(/[<>]/g, "").replace(/"/g, "”").replace(/'/g, "’").replace(/`/g, "ʼ");
  }
  if (Array.isArray(v)) return v.map(x => cln(x, k)).filter(x => x != null);
  if (v && typeof v === "object") { const o = {}; for (const [kk, vv] of Object.entries(v)) o[kk] = cln(vv, kk); return o; }
  return v;
}
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o && o[k] != null).map(k => [k, o[k]]));
const L_DATA_KEYS = ['priceType', 'minOffer', 'condition', 'emoji', 'origPrice', 'brand', 'model', 'year', 'market', 'confirmed', 'archive', 'acceptedOffer', 'exactLoc', 'bumpedAt'];
function cloudFromRow(r, old) {
  r = cln(r); const d = pick(r.data || {}, L_DATA_KEYS);
  return {
    ...(old || {}), ...d,
    id: r.id, cat: r.cat, title: r.title, desc: r.description || r.title, price: +r.price, market: d.market || +r.price,
    hood: r.hood || '', lat: r.lat ?? HOODS[r.hood]?.lat, lng: r.lng ?? HOODS[r.hood]?.lng,
    photos: r.photos || [], status: r.status, showPhone: !!r.contact_phone,
    seller: { name: r.profiles?.name || 'مستخدم سوق', phone: r.contact_phone ? '0' + r.contact_phone.slice(4) : null, rating: old?.seller?.rating || 0, uid: r.owner },
    mine: !!CLOUD.user && CLOUD.user.id === r.owner, confirmed: d.confirmed || null,
    postedAt: Math.max(Date.parse(r.created_at), Math.min(Date.now(), +d.bumpedAt || 0)), createdAt: Date.parse(r.created_at), views: Number.isFinite(r.views) ? Math.max(r.views, old?.views || 0) : (old?.views || 0),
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
// host = إعلان (listing_id) أو طلب (request_id). التعليقات اللي ما انرفعت للحين تبقى مكانها
const cHostKey = h => h.sid ? ['request_id', h.sid] : ['listing_id', h.id];
async function cloudLoadComments(h) {
  if (!CLOUD.on() || !h?.cloud || h._cLoading) return;
  h._cLoading = true;
  try {
    const [col, id] = cHostKey(h);
    const res = await CLOUD.sb.from('comments').select('id, text, data, reply_to, created_at, owner, profiles(name), comment_likes(owner)').eq(col, id).order('created_at');
    const error = res.error, data = cln(res.data || []);
    if (error) throw error;
    const byId = new Map(data.map(c => [c.id, c]));
    const old = new Map((h.comments || []).filter(c => c.cloudId).map(c => [c.cloudId, c]));
    const local = (h.comments || []).filter(c => !c.cloudId);
    h.comments = [...data.map(c => {
      const o = old.get(c.id) || {}, likers = (c.comment_likes || []).map(x => x.owner);
      return {
        ...o, id: 's' + c.id, cloudId: c.id, by: c.profiles?.name || 'مستخدم سوق', text: c.text, _srvText: c.text, t: Date.parse(c.created_at), ...(c.data?.audio ? { audio: c.data.audio, dur: c.data.dur || 0 } : {}),
        likes: likers.length, liked: !!CLOUD.user && likers.includes(CLOUD.user.id), mineCloud: CLOUD.user?.id === c.owner, owner: c.owner,
        ...(c.reply_to && byId.get(c.reply_to) ? { replyTo: { id: 's' + c.reply_to, by: byId.get(c.reply_to).profiles?.name || '' } } : {}),
      };
    }), ...local];
    h._cIds = new Set(h.comments.map(c => c.cloudId).filter(Boolean));
    h._cAt = Date.now();
    if (h.sid) { if (typeof rqRerender === 'function') rqRerender(h.id); }
    else { const o = curOv('details'); if (o && +o.data.id === +h.id) OVR.details.render(o); }
  } catch (e) { console.warn('cloud comments', e); }
  finally { h._cLoading = false; }
}
async function cloudSetLike(c, on) {
  if (!CLOUD.user || !c?.cloudId) return;
  const q = on ? CLOUD.sb.from('comment_likes').insert({ comment_id: c.cloudId })
    : CLOUD.sb.from('comment_likes').delete().eq('comment_id', c.cloudId).eq('owner', CLOUD.user.id);
  const { error } = await q;
  if (error && !/duplicate/i.test(error.message)) toast('☁️ ' + cloudErr(error));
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
    // ad that failed before: retried automatically (even after the app was closed) up to CLOUD_TRIES times, then «أعد المحاولة» in «إعلاناتي»
    for (const l of S.listings.filter(x => x.mine && !x.cloud && !x.cloudBanned && (x.cloudFail ? (x.cloudTries || 0) < CLOUD_TRIES : x.createdAt > (CLOUD.since || 0)))) await cloudPublish(l, { quiet: !!l.cloudFail });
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
    // 5) الطلبات (قسم مطلوب): الجديدة والتعديلات والمحذوفة
    await cloudSyncRequests();
    // 6) التعليقات على الإعلانات والطلبات: الجديدة تنرفع، والمعدّلة تتحدث، والمحذوفة تنحذف
    const hosts = [...S.listings.filter(x => x.cloud), ...(S.buyerRadars || []).filter(x => x.cloud)];
    for (const h of hosts) {
      const [col, hid] = cHostKey(h);
      for (const c of (h.comments || [])) {
        if (c.cloudId) {
          if (c.mineCloud && c._srvText != null && c.text && c.text !== c._srvText) {
            const t = String(c.text).slice(0, 1000);
            const { error } = await CLOUD.sb.from('comments').update({ text: t }).eq('id', c.cloudId);
            if (!error) c._srvText = t; else toast('☁️ ' + cloudErr(error));
          }
          continue;
        }
        if (c.by !== USER.name || c.pushing || !(c.t > (CLOUD.since || 0))) continue;
        c.pushing = true;
        const reply = c.replyTo?.id && /^s\d+$/.test(c.replyTo.id) ? +c.replyTo.id.slice(1) : null;
        let audio = c.audio;
        if (audio && /^(data|blob):/.test(audio)) { try { audio = await cloudUploadAudio(audio); } catch (e) { c.pushing = false; toast('☁️ ما انرفع تعليقك الصوتي: ' + cloudErr(e)); continue; } }
        const { data, error } = await CLOUD.sb.from('comments').insert({ [col]: hid, text: audio ? '🎙️ تعليق صوتي' : String(c.text || '').slice(0, 1000), reply_to: reply, data: audio ? { audio, dur: Math.round((c.dur || 0) * 10) / 10 } : {} }).select('id').single();
        if (!error && audio) c.audio = audio;
        c.pushing = false;
        if (error) { toast('☁️ ' + cloudErr(error)); continue; }
        c.cloudId = data.id; c.mineCloud = true; c._srvText = c.text; c.owner = CLOUD.user.id;
      }
      const now = new Set((h.comments || []).map(c => c.cloudId).filter(Boolean));
      for (const cid of (h._cIds || [])) {
        if (now.has(cid)) continue;
        await CLOUD.sb.from('comments').delete().eq('id', cid);
      }
      h._cIds = now;
    }
    // 7) البلاغات
    const reps = S.reports || [];
    for (const r of reps.slice(CLOUD.snap.reports)) {
      const target = r.id ? 'listing' : 'user';
      const l = r.id ? findL(r.id) : null;
      if (target === 'listing' && !l?.cloud) continue;
      await CLOUD.sb.from('reports').insert({ target, target_id: String(r.id || l?.owner || r.seller || '').slice(0, 60), reason: String(r.reason || 'بلاغ').slice(0, 80), note: (r.note || '').slice(0, 500) || null });
    }
    CLOUD.snap.reports = reps.length;
    for (const l of [...S.listings, ...(S.buyerRadars || [])].filter(x => x.cloud)) for (const c of (l.comments || [])) {
      if (c.reported && c.cloudId && !c._repSent) { c._repSent = true; await CLOUD.sb.from('reports').insert({ target: 'comment', target_id: String(c.cloudId), reason: String(c.reported).slice(0, 80) }); }
    }
    save(true);
  } catch (e) { console.warn('cloud sync', e); }
  finally { cloudSyncing = false; }
}
const CLOUD_TRIES = 3;
async function cloudPublish(l, { quiet = false } = {}) {
  if (l.cloudPending) return;
  l.cloudPending = true;
  const oldId = l.id;
  try {
    const photos = await cloudUploadPhotos(l.photos);
    const row = { ...cloudToRow({ ...l, photos }) };
    const { data, error } = await CLOUD.sb.from('listings').insert(row).select('*, profiles(name)').single();
    if (error) throw error;
    const nl = cloudFromRow(data, { ...l, photos });
    Object.assign(l, nl); delete l.cloudPending; delete l.cloudFail; delete l.cloudTries;
    (S.movedIds ||= {})[oldId] = l.id; // the page that is open still holds the first number
    (S.convos || []).forEach(c => { if (+c.listingId === oldId) c.listingId = l.id; });
    // نحدّث كل مكان يشير للرقم القديم
    S.favorites = (S.favorites || []).map(x => x === oldId ? l.id : x);
    (S.notifications || []).forEach(n => { if (+n.listingId === oldId) n.listingId = l.id; });
    stack.forEach(o => { if (o.type === 'details' && +o.data.id === oldId) o.data.id = l.id; });
    CLOUD.snap.listings.set(l.id, lHash(l));
    save(true);
    $$(`.ref-no[data-id="${oldId}"] b, .d-ref[data-id="${oldId}"] b`).forEach(b => { b.textContent = refOf(l.id); });
  } catch (e) {
    delete l.cloudPending; l.cloudFail = true; l.cloudTries = (l.cloudTries || 0) + 1;
    const m = cloudErr(e);
    if (/BANNED/.test(String(e?.message))) { l.status = 'sold'; l.cloudBanned = true; }
    if (!quiet || l.cloudBanned) toast(l.cloudBanned ? '☁️ ما انرفع إعلانك للسيرفر: ' + m : '☁️ ما انرفع إعلانك — بنعيد المحاولة تلقائياً، وتقدر تعيدها من «إعلاناتي»');
    save(true);
    if (typeof refreshAll === 'function' && ui.tab === 'profile') refreshAll();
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
    ${CLOUD_CFG.emailCode ? `<form data-form="auth-code" autocomplete="on"><div class="au-otp au-otp1" dir="ltr"><input class="au-code" id="auCode" name="one-time-code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="······" aria-label="رمز الدخول من 6 أرقام"></div>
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
      if (ins.length === 1) { inp.value = v.slice(0, 6); if (inp.value.length === 6) inp.form.requestSubmit(); return; }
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
  openSheet(`<div class="auth-sh"><div class="lg-logo" data-raw>${souqLogo()}</div><h3>${title}</h3><p class="sub">${sub}</p><div id="authSlot">${authBoxHTML('sheet')}</div>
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
  if (S.listings.some(x => x.mine && x.cloudFail && !x.cloud)) cloudScheduleSync(); // app opened: retry ads that didn't upload
  if (fresh) {
    const after = ui.afterLink; ui.afterLink = null;
    if ($('#onboard')) {
      closeSheet(true); // the code window never stays over the name step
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

  // إعلان ما انرفع: نعيد المحاولة لما يرجع النت، ونوضح له في «إعلاناتي» مع زر «أعد المحاولة»
  window.addEventListener('online', () => { if (S.listings.some(x => x.mine && x.cloudFail && !x.cloud)) cloudScheduleSync(); });
  const _mineH = mineHTML;
  mineHTML = l => {
    const h = _mineH(l);
    if (!(l.mine && l.cloudFail && !l.cloud && !l.cloudBanned && l.status === 'active')) return h;
    return h.replace('<div class="mine-actions">', `<p class="f-note" style="margin:8px 0 0;color:var(--hot)">${icon('shield', 'xs')} إعلانك ما انرفع للسيرفر — المشترين ما يشوفونه للحين</p>
      <div class="mine-actions" style="grid-template-columns:1fr"><button class="btn lime" data-action="cloud-retry" data-id="${l.id}">↻ أعد المحاولة</button></div><div class="mine-actions">`);
  };
  ACTIONS['cloud-retry'] = async (d, el) => {
    const l = findL(+d.id); if (!l || l.cloud) return refreshAll();
    if (!CLOUD.user) return requireLogin('عشان نرفع إعلانك');
    if (!navigator.onLine) return toast('ما فيه نت — نرفعه تلقائياً أول ما يرجع');
    if (el) { el.disabled = true; el.textContent = 'جاري الرفع…'; }
    l.cloudTries = 0;
    await cloudPublish(l);
    if (l.cloud) toast('✅ انرفع إعلانك — صار يظهر للمشترين');
    refreshAll();
  };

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
  loginPromptHTML = (title, sub) => `<div class="login-card"><div class="lg-logo" data-raw>${souqLogo()}</div><h2>${title}</h2><p>${sub}</p>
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
    (S.buyerRadars || []).forEach(r => { if (r.cloud) r.mine = false; });
    if (typeof cloudStopRealtime === "function") cloudStopRealtime();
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

/* =========================================================
   المرحلة 2 — الرسائل الخاصة (لحظية)، قسم «مطلوب»، الإعجابات، التقييمات
   ========================================================= */
CLOUD.names = new Map();
CLOUD.snap.requests = new Map();
async function cloudNames(ids) {
  const need = [...new Set(ids)].filter(x => x && !CLOUD.names.has(x));
  if (!need.length) return;
  const { data } = await CLOUD.sb.from('profiles').select('id, name').in('id', need);
  cln(data || []).forEach(p => CLOUD.names.set(p.id, p.name));
}
async function cloudUploadAudio(dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const type = (blob.type || 'audio/webm').split(';')[0];
  const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : type.includes('mpeg') ? 'mp3' : 'webm';
  const path = `${CLOUD.user.id}/a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await CLOUD.sb.storage.from('photos').upload(path, blob, { contentType: type });
  if (error) throw error;
  return CLOUD.sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

/* ── الطلبات (مطلوب) ── */
const RQ_DATA_KEYS = ['type', 'scat', 'note', 'cond', 'urgency', 'hoodName', 'call', 'wa', 'days', 'photo', 'specs', 'keywords'];
function reqFromRow(row, old) {
  row = cln(row); const d = pick(row.data || {}, RQ_DATA_KEYS), name = row.profiles?.name || CLOUD.names.get(row.owner) || 'مستخدم سوق';
  return {
    ...(old || {}), ...d, id: 'sq' + row.id, sid: row.id, cloud: true, owner: row.owner,
    item: row.item, cat: row.cat || '', maxPrice: +row.max_price || 0, lat: row.lat, lng: row.lng,
    name, buyer: `${name} في حي ${d.hoodName || row.hood || ''}`, hood: 'أي حي',
    mine: !!CLOUD.user && CLOUD.user.id === row.owner, done: row.status === 'done', createdAt: Date.parse(row.created_at),
    offers: old?.offers || 0, responses: old?.responses || [], comments: old?.comments || [], rating: old?.rating || 'جديد', sentBy: old?.sentBy || [],
  };
}
function reqToRow(r) {
  const data = {}; RQ_DATA_KEYS.forEach(k => { if (r[k] != null && r[k] !== '') data[k] = r[k]; });
  if (data.photo && !/^https:\/\//.test(data.photo)) delete data.photo;
  return {
    cat: r.cat || null, item: String(r.item || '').slice(0, 120), max_price: r.maxPrice > 0 ? r.maxPrice : null, hood: r.hoodName || null,
    lat: Number.isFinite(r.lat) ? r.lat : null, lng: Number.isFinite(r.lng) ? r.lng : null, status: r.done ? 'done' : 'active', data,
  };
}
const rHash = r => JSON.stringify(reqToRow(r));
async function cloudLoadRequests() {
  if (!CLOUD.on()) return;
  try {
    const { data, error } = await CLOUD.sb.from('requests').select('*, profiles(name)').order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    S.buyerRadars = S.buyerRadars || [];
    const old = new Map(S.buyerRadars.filter(r => r.cloud).map(r => [r.sid, r]));
    const rows = data.filter(r => r.status !== 'paused' || (CLOUD.user && r.owner === CLOUD.user.id));
    const fresh = rows.map(r => reqFromRow(r, old.get(r.id)));
    S.buyerRadars = [...S.buyerRadars.filter(r => !r.cloud), ...fresh].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    CLOUD.snap.requests = new Map(fresh.filter(r => r.mine).map(r => [r.sid, rHash(r)]));
    save(true);
  } catch (e) { console.warn('cloud requests', e); }
}
async function cloudSyncRequests() {
  const all = S.buyerRadars || [];
  // جديدة
  for (const r of all.filter(x => x.mine && !x.cloud && !x.cloudFail && !x.pushing && x.createdAt > (CLOUD.since || 0))) {
    r.pushing = true; const oldId = r.id;
    try {
      if (r.photo && /^data:/.test(r.photo)) r.photo = (await cloudUploadPhotos([r.photo]))[0];
      const { data, error } = await CLOUD.sb.from('requests').insert(reqToRow(r)).select('*, profiles(name)').single();
      if (error) throw error;
      Object.assign(r, reqFromRow(data, r)); delete r.pushing; (S.movedIds ||= {})[oldId] = r.id;
      (S.myRadars || []).forEach(x => { if (x.reqId === oldId) x.reqId = r.id; });
      S.convos.forEach(c => { if (c.reqId === oldId) c.reqId = r.id; });
      stack.forEach(o => { if ((o.type === 'wanted' || o.type === 'reqnew') && o.data.id === oldId) o.data.id = r.id; if (o.data.edit === oldId) o.data.edit = r.id; });
      CLOUD.snap.requests.set(r.sid, rHash(r));
    } catch (e) {
      delete r.pushing; r.cloudFail = true;
      toast('☁️ ما انرفع طلبك للسيرفر: ' + cloudErr(e));
    }
  }
  // تعديلات (والإغلاق «تم»)
  const mine = all.filter(x => x.mine && x.cloud);
  for (const r of mine) {
    if (CLOUD.snap.requests.get(r.sid) === rHash(r) && !(r.photo && /^data:/.test(r.photo))) continue;
    try {
      if (r.photo && /^data:/.test(r.photo)) r.photo = (await cloudUploadPhotos([r.photo]))[0];
      const { error } = await CLOUD.sb.from('requests').update(reqToRow(r)).eq('id', r.sid);
      if (error) throw error;
      CLOUD.snap.requests.set(r.sid, rHash(r));
    } catch (e) { toast('☁️ ' + cloudErr(e)); }
  }
  // محذوفة
  const ids = new Set(mine.map(r => r.sid));
  for (const sid of [...CLOUD.snap.requests.keys()]) {
    if (ids.has(sid)) continue;
    const { error } = await CLOUD.sb.from('requests').delete().eq('id', sid);
    if (!error) CLOUD.snap.requests.delete(sid);
  }
}

/* ── الرسائل الخاصة ── */
function cloudConvo(peer, listingId, reqSid) {
  const reqId = reqSid ? 'sq' + reqSid : null, lid = +listingId || 0;
  let c = S.convos.find(x => x.peer === peer && (reqId ? x.reqId === reqId : !x.reqId && (+x.listingId || 0) === lid));
  if (!c) {
    c = { id: 'c' + uid(), listingId: reqId ? 0 : lid, ...(reqId ? { reqId } : {}), with: CLOUD.names.get(peer) || 'مستخدم سوق', peer, acct: CLOUD.user?.id, unread: 0, messages: [] };
    S.convos.unshift(c);
  } else if (CLOUD.names.get(peer)) c.with = CLOUD.names.get(peer);
  return c;
}
function msgFromRow(row) {
  row = cln(row); const d = pick(row.data || {}, ["img", "audio", "dur", "replyTo", "req", "edited", "deleted"]), me = row.sender === CLOUD.user?.id;
  if (d.dur != null) d.dur = +d.dur || 0;
  if (d.replyTo) d.replyTo = pick(d.replyTo, ["id", "from", "text"]);
  if (d.req) d.req = { id: d.req.id, item: d.req.item, price: +d.req.price || 0, listingId: +d.req.listingId || null };
  const m = { id: 's' + row.id, sid: row.id, from: me ? 'me' : 'them', t: Date.parse(row.created_at), ...d };
  if (row.text != null) m.text = row.text;
  if (d.deleted) { m.deleted = true; delete m.text; delete m.audio; delete m.img; }
  if (me && row.read_at) m.seen = true;
  if (!me && row.read_at) m.readByMe = true;
  return m;
}
function cloudAddMsg(row) {
  const peer = row.sender === CLOUD.user.id ? row.recipient : row.sender;
  const c = cloudConvo(peer, row.listing_id, row.request_id);
  const ex = c.messages.find(m => m.sid === row.id);
  const m = msgFromRow(row);
  if (ex) { Object.keys(ex).forEach(k => { if (!(k in m) && k !== 'id') delete ex[k]; }); Object.assign(ex, m, { id: ex.id }); return { c, isNew: false }; }
  c.messages.push(m); c.messages.sort((a, b) => a.t - b.t);
  return { c, isNew: true };
}
async function cloudLoadMessages() {
  if (!CLOUD.user) return;
  try {
    const { data, error } = await CLOUD.sb.from('messages').select('*').order('created_at').limit(2000);
    if (error) throw error;
    await cloudNames(data.flatMap(r => [r.sender, r.recipient]));
    for (const row of data) {
      const { c, isNew } = cloudAddMsg(row);
      if (isNew && row.recipient === CLOUD.user.id && !row.read_at) c.unread = (c.unread || 0) + 1;
    }
    save(true);
    if (!$('#sheet-root')?.children.length) { const o = curOv('chat'); if (o) OVR.chat.renderMsgs(o, false); else if (!stack.length) renderTab?.(); }
  } catch (e) { console.warn('cloud messages', e); }
}
function msgData(m) {
  const d = {};
  if (m.img) d.img = m.img;
  if (m.audio) { d.audio = m.audio; if (m.dur) d.dur = m.dur; }
  if (m.replyTo) d.replyTo = { id: m.replyTo.id, from: m.replyTo.from, text: String(m.replyTo.text || '').slice(0, 160) };
  if (m.req) d.req = m.req;
  if (m.edited) d.edited = true;
  return d;
}
async function cloudSendMsg(c, m) {
  try {
    if (m.img && /^data:/.test(m.img)) m.img = (await cloudUploadPhotos([m.img]))[0];
    if (m.audio && /^data:/.test(m.audio)) m.audio = await cloudUploadAudio(m.audio);
    const listing = c.listingId && findL(c.listingId)?.cloud ? +c.listingId : null;
    const reqSid = c.reqId && /^sq\d+$/.test(c.reqId) ? +c.reqId.slice(2) : null;
    const { data: row, error } = await CLOUD.sb.from('messages').insert({ recipient: c.peer, listing_id: listing, request_id: reqSid, text: m.text ? String(m.text).slice(0, 2000) : null, data: msgData(m) }).select('*').single();
    if (error) throw error;
    m.sid = row.id; delete m.pending; delete m.failed;
  } catch (e) {
    delete m.pending; m.failed = true;
    toast('☁️ ما وصلت رسالتك: ' + cloudErr(e));
  }
  save(true);
  const o = stack.find(x => x.type === 'chat' && x.data.id === c.id); if (o) OVR.chat.renderMsgs(o, false);
}
async function cloudMarkRead(c) {
  if (!CLOUD.user || !c?.peer) return;
  const ids = c.messages.filter(m => m.from === 'them' && m.sid && !m.readByMe).map(m => m.sid);
  if (!ids.length) return;
  c.messages.forEach(m => { if (ids.includes(m.sid)) m.readByMe = true; });
  await CLOUD.sb.from('messages').update({ read_at: new Date().toISOString() }).in('id', ids);
}

/* ── التقييمات ── */
async function cloudLoadReviews() {
  const owners = [...new Set(S.listings.filter(l => l.cloud).map(l => l.owner).filter(Boolean))];
  if (!owners.length) return;
  try {
    const res = await CLOUD.sb.from('reviews').select('id, seller, rater, stars, text, created_at').in('seller', owners).order('created_at', { ascending: false });
    const error = res.error, data = cln(res.data || []);
    if (error) throw error;
    await cloudNames(data.flatMap(r => [r.seller, r.rater]).concat(owners));
    S.reviews = S.reviews || {};
    for (const o of owners) {
      const name = CLOUD.names.get(o); if (!name) continue;
      const mine = data.filter(r => r.seller === o);
      S.reviews[name] = [...(S.reviews[name] || []).filter(r => !r.cloud && !r.pendingCloud), ...mine.map(r => ({
        id: 'sr' + r.id, cloud: true, by: CLOUD.names.get(r.rater) || 'مستخدم سوق', stars: r.stars, text: r.text || '', t: Date.parse(r.created_at),
        verified: S.convos.some(c => c.peer === r.rater || c.peer === o),
      }))];
      const avgS = mine.length ? Math.round(mine.reduce((a, r) => a + r.stars, 0) / mine.length * 10) / 10 : null;
      if (avgS) S.listings.forEach(l => { if (l.owner === o) l.seller.rating = avgS; });
    }
    save(true);
  } catch (e) { console.warn('cloud reviews', e); }
}

/* ── التحديث اللحظي ── */
function cloudRealtime() {
  if (!CLOUD.user || CLOUD.chan) return;
  const me = CLOUD.user.id;
  const onMsg = async p => {
    const row = p.new; if (!row?.id) return;
    await cloudNames([row.sender, row.recipient]);
    const { c, isNew } = cloudAddMsg(row);
    const o = stack.find(x => x.type === 'chat' && x.data.id === c.id);
    if (isNew && row.recipient === me) {
      paintIncoming(c);
      if (o && stack.at(-1) === o) cloudMarkRead(c);
      else toast(`💬 رسالة جديدة من ${c.with}`);
    } else { save(true); if (o) OVR.chat.renderMsgs(o, false); }
  };
  let cT = null;
  const onComment = p => {
    const row = p.new || {}; clearTimeout(cT);
    cT = setTimeout(() => {
      const h = row.listing_id ? findL(row.listing_id) : row.request_id ? reqById('sq' + row.request_id) : null;
      if (h?.cloud) cloudLoadComments(h);
    }, 400);
  };
  CLOUD.chan = CLOUD.sb.channel('souq-' + me)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${me}` }, onMsg)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `recipient=eq.${me}` }, onMsg)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `sender=eq.${me}` }, onMsg)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments' }, onComment)
    .subscribe();
  // batch 1 (013): your listing's view count, and every comment / reply / like / review / favourite that concerns you.
  // Its own channel, so if 013 isn't run yet the messages channel above keeps working.
  CLOUD.chan2 = CLOUD.sb.channel('souq-b1-' + me)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'listings', filter: `owner=eq.${me}` }, p => {
      const r = p.new || {}, l = findL(r.id); if (!l || !Number.isFinite(r.views)) return;
      if (r.views !== l.views) { l.views = r.views; save(true); paintViews(l); }
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient=eq.${me}` }, p => cloudAddNotif(p.new, true))
    .subscribe();
  cloudLoadNotifs();
}
async function cloudBumpView(l) {
  try {
    const { data, error } = await CLOUD.sb.rpc('bump_view', { p_id: l.id });
    if (!error && Number.isFinite(data) && data > 0) { l.views = data; save(true); paintViews(l); }
  } catch { }
}
// صف من جدول notifications → تنبيه داخل التطبيق (والجرس يتلوّن فوراً)
async function cloudAddNotif(row, live) {
  if (!row?.id) return;
  const id = 'sn' + row.id; S.notifications = S.notifications || [];
  if (S.notifications.some(n => n.id === id)) return;
  if (row.actor) await cloudNames([row.actor]);
  const who = CLOUD.names.get(row.actor) || 'شخص', t = row.text ? `«${String(row.text).slice(0, 60)}»` : '';
  const k = {
    comment: ['💬', `${who} علّق على ${row.request_id ? 'طلبك' : 'إعلانك'}: ${t}`],
    reply: ['↩️', `${who} رد على تعليقك: ${t}`],
    like: ['❤️', `${who} أعجبه تعليقك ${t}`],
    review: ['⭐', `${who} قيّمك: ${t}`],
    fav: ['🤍', `${who} أضاف إعلانك ${t} للمفضلة`],
  }[row.kind]; if (!k) return;
  S.notifications.unshift({ id, icon: k[0], text: k[1], t: Date.parse(row.created_at) || Date.now(), read: !!row.read_at, listingId: row.listing_id || undefined });
  S.notifications.sort((a, b) => (b.t || 0) - (a.t || 0));
  save(true);
  $$('[data-action="notifs"]').forEach(b => { if (!b.querySelector('.dot')) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>'); });
  if (live) { toast(`${k[0]} ${k[1]}`); haptic?.(8); if (row.kind === 'review') cloudLoadReviews?.(); }
}
async function cloudLoadNotifs() {
  try {
    const { data, error } = await CLOUD.sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40);
    if (error || !Array.isArray(data)) return; // 013 not run yet: nothing changes
    for (const r of data.reverse()) await cloudAddNotif(r, false);
  } catch { }
}
// فتح الجرس يعلّم التنبيهات «مقروءة» على السيرفر بعد (عشان ما ترجع كجديدة في جهاز ثاني)
window.addEventListener('DOMContentLoaded', () => {
  if (typeof openNotifs !== 'function') return;
  const _open = openNotifs;
  openNotifs = function () {
    const r = _open.apply(this, arguments);
    if (CLOUD.user) CLOUD.sb.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).then(() => { }, () => { });
    return r;
  };
});
function cloudStopRealtime() { if (CLOUD.chan) { CLOUD.sb.removeChannel(CLOUD.chan); CLOUD.chan = null; } if (CLOUD.chan2) { CLOUD.sb.removeChannel(CLOUD.chan2); CLOUD.chan2 = null; } }

/* ── ربط المرحلة 2 بالتطبيق ── */
window.addEventListener('DOMContentLoaded', () => {
  if (!CLOUD.on()) return;

  // بعد الدخول وكل تحديث: الطلبات والرسائل والتقييمات
  const _onAuth = cloudOnAuth;
  cloudOnAuth = async function (session) {
    await _onAuth(session);
    if (CLOUD.user) {
      // المحادثات تبقى محفوظة بعد الخروج، بس كل حساب يشوف محادثاته هو بس لو دخل غيره من نفس الجهاز
      S.convos = S.convos.filter(c => !c.peer || !c.acct || c.acct === CLOUD.user.id);
      S.convos.forEach(c => { if (c.peer && !c.acct) c.acct = CLOUD.user.id; });
      await cloudLoadMessages(); cloudRealtime(); if (typeof refreshVisible === "function") refreshVisible(); }
    else cloudStopRealtime();
  };
  const _load = cloudLoadListings;
  cloudLoadListings = async function () { await _load(); await Promise.all([cloudLoadRequests(), cloudLoadReviews()]); };

  // التجربة الوهمية (ردود تلقائية) تتوقف لما تكون داخل بحساب حقيقي
  const _sim = simulateReqResponse;
  simulateReqResponse = r => { if (CLOUD.user) return; return _sim(r); };

  // بدء محادثة مع صاحب إعلان أو طلب حقيقي
  const _sc = startChat;
  startChat = function (listingId, withName) {
    const l = findL(listingId);
    if (CLOUD.user && l?.cloud && l.owner && l.owner !== CLOUD.user.id && !withName) {
      CLOUD.names.set(l.owner, l.seller?.name || CLOUD.names.get(l.owner));
      const c = cloudConvo(l.owner, l.id, null); save(true); push('chat', { id: c.id }); return c;
    }
    return _sc.apply(this, arguments);
  };
  const _rc = reqConvo;
  reqConvo = function (r, name) {
    if (CLOUD.user && r?.cloud && r.owner && r.owner !== CLOUD.user.id) { CLOUD.names.set(r.owner, r.name); return cloudConvo(r.owner, 0, r.sid); }
    return _rc(r, name);
  };

  // إرسال وتعديل الرسائل في المحادثات الحقيقية — بدون ردود وهمية
  const _send = OVR.chat.send;
  OVR.chat.send = function (o, text, extra) {
    const c = S.convos.find(x => x.id === o.data.id);
    if (!c?.peer || !CLOUD.user) return _send.call(this, o, text, extra);
    text = (text || '').trim(); if (!text && !extra?.audio && !extra?.img) return;
    if (c.blocked) return toast('ألغِ الحظر أولاً عشان تراسله');
    if (o.editing) {
      const em = c.messages.find(x => x.id === o.editing);
      if (em && text && text !== em.text) {
        em.text = text; em.edited = true; save(true); toast('تم تعديل الرسالة ✓');
        if (em.sid) CLOUD.sb.from('messages').update({ text, data: msgData(em) }).eq('id', em.sid).then(({ error }) => error && toast('☁️ ' + cloudErr(error)));
      }
      o.editing = null; chatBar(o); this.renderMsgs(o, false); return;
    }
    const m = { id: 'm' + uid(), from: 'me', t: Date.now(), pending: true, ...(extra?.audio ? { audio: extra.audio, dur: extra.dur } : extra?.img ? { img: extra.img } : { text }) };
    if (o.replyTo) { const r = c.messages.find(x => x.id === o.replyTo); if (r) m.replyTo = { id: r.id, from: r.from, text: r.audio ? '🎙️ رسالة صوتية' : r.img ? '📷 صورة' : r.text || '' }; o.replyTo = null; chatBar(o); }
    c.messages.push(m); save(true); haptic(6); this.renderMsgs(o);
    cloudSendMsg(c, m);
  };
  const _chatR = OVR.chat.render;
  OVR.chat.render = function (o) { _chatR.call(this, o); const c = S.convos.find(x => x.id === o.data.id); if (c?.peer) cloudMarkRead(c); };

  // حذف رسالة: تختفي عند الطرف الثاني بعد
  const _mdo = ACTIONS['msg-do'];
  ACTIONS['msg-do'] = d => {
    const o = curOv('chat'), c = o && S.convos.find(x => x.id === o.data.id), m = c?.messages.find(x => x.id === d.m);
    const r = _mdo(d);
    if (d.op === 'del' && c?.peer && m?.sid && m.from === 'me') CLOUD.sb.from('messages').update({ text: null, data: { deleted: true } }).eq('id', m.sid).then(({ error }) => error && toast('☁️ ' + cloudErr(error)));
    return r;
  };

  // عرض على طلب حقيقي: يوصل لصاحب الطلب فعلاً
  const _ro = EXTRA_FORMS['req-offer'];
  EXTRA_FORMS['req-offer'] = f => {
    const r = reqById(f.dataset.id);
    if (!r?.cloud || !CLOUD.user) return _ro(f);
    const price = +f.price.value || 0, note = f.note.value.trim(), lid = +(f.lid?.value || 0) || null;
    if (!price && !note && !lid) return toast('اكتب سعرك أو وصف بسيط');
    const c = reqConvo(r, r.name);
    const m1 = { id: 'm' + uid(), from: 'me', t: Date.now(), pending: true, req: { id: r.id, item: r.item, price, listingId: lid }, text: note || (price ? `أقدر أوفره لك بـ ${fmt(price)} ر.س` : '') };
    c.messages.push(m1); cloudSendMsg(c, m1);
    if (ui.roPhoto) { const m2 = { id: 'm' + uid(), from: 'me', t: Date.now() + 1, pending: true, img: ui.roPhoto }; c.messages.push(m2); cloudSendMsg(c, m2); }
    r.sentBy = [...new Set([...(r.sentBy || []), USER.name])];
    save(true); closeSheet(true); haptic(14); ui.roPhoto = null;
    toast('📨 وصل عرضك لصاحب الطلب');
    push('chat', { id: c.id });
  };

  // تعليقات الطلبات الحقيقية: بدون رد وهمي
  const _rcf = EXTRA_FORMS.rc;
  EXTRA_FORMS.rc = f => {
    const r = reqById(f.dataset.id);
    if (!r?.cloud) return _rcf(f);
    if (requireLogin('عشان تعلّق')) return;
    const txt = f.c.value.trim(); if (!txt) return;
    r.comments = r.comments || [];
    r.comments.push({ id: 'rc' + uid(), by: USER.name, text: txt, t: Date.now(), likes: 0 });
    save(); haptic(8); toast('تم نشر تعليقك 💬'); rqRerender(r.id);
  };
  const _wr = OVR_WANTED.render;
  OVR_WANTED.render = function (o) {
    _wr.call(this, o);
    const r = reqById(o.data.id);
    if (r?.cloud && (!r._cAt || Date.now() - r._cAt > 20000)) { r._cAt = Date.now(); cloudLoadComments(r); }
  };

  // الإعجاب بالتعليقات
  const likeAfter = (key, find) => {
    const fn = ACTIONS[key]; if (!fn) return;
    ACTIONS[key] = d => { const r = fn(d); const c = find(d); if (c?.cloudId) cloudSetLike(c, !!c.liked); return r; };
  };
  likeAfter('cmt-like', d => findL(d.l)?.comments?.find(x => x.id === d.c));
  likeAfter('rc-like', d => reqById(d.id)?.comments?.find(x => x.id === d.c));

  // التقييم: يوصل للسيرفر (تقييم واحد لكل شخص)
  const _rate = EXTRA_FORMS.rate;
  EXTRA_FORMS.rate = f => {
    const name = f.dataset.name, stars = +f.stars.value, text = f.text.value.trim();
    _rate(f);
    const owner = S.listings.find(l => l.cloud && l.seller?.name === name)?.owner;
    if (!CLOUD.user || !stars || !owner || owner === CLOUD.user.id) return;
    const rv = (S.reviews[name] || []).find(r => r.by === USER.name && !r.cloud); if (rv) rv.pendingCloud = true;
    CLOUD.sb.from('reviews').insert({ seller: owner, stars, text: text || null }).then(({ error }) => {
      if (error) return toast(/duplicate/i.test(error.message) ? 'قيّمت هذا البائع من قبل' : '☁️ ' + cloudErr(error));
      if (rv) { rv.cloud = true; delete rv.pendingCloud; save(true); }
    });
  };
});
