/* =========================================================
   v3.2 — حماية خفيفة بدون تعقيد ولا تخويف
   - نصيحة وحدة قصيرة داخل المحادثة، بس لما يكون لها داعي، ومرة وحدة،
     وتقدر تخفيها. ما فيه تحذيرات عامة.
   - «سعر لقطة» والصور التوضيحية على حالها — ما نعتبرها شي مريب.
   - أسماء مثل «دعم سوق» محجوزة عشان محد ينتحل الدعم.
   - الأرقام ما تنكتب في التعليقات العامة (المحادثة موجودة لهذا).
   ========================================================= */
const SAFE_TIPS = [
  ['otp', /(كود التحقق|رمز التحقق|رقم التحقق|ارسل(ي)? لي الكود|أرسل لي الكود|ارسل(ي)? لي الرمز|أرسل لي الرمز|وش الكود|الكود اللي وصلك|الرمز اللي وصلك)/, '🔒 كود التحقق خاص فيك — لا ترسله لأحد، حتى لو قال إنه من سوق'],
  ['paid', /(حوّلت|حولت|تم التحويل|أرسلت المبلغ|ارسلت المبلغ|هذا الإيصال|هذا ايصال|صورة التحويل)/, '💡 قبل ما تسلّم، تأكد إن المبلغ وصل حسابك — صورة التحويل لحالها ما تكفي'],
  ['pay', /(حوّل|حول لي|تحويل|عربون|آيبان|ايبان|iban|stc ?pay|رقم الحساب|رقم حسابي)/i, '💡 نصيحة سريعة: عاين الغرض قبل أي تحويل أو عربون'],
];
function safetyTip(c, m) {
  if (m.deleted || !m.text || c.support) return '';
  c.tips = c.tips || {};
  for (const [k, re, t] of SAFE_TIPS) {
    if (!re.test(m.text) || (m.from !== 'them' && k === 'paid')) continue; // a deposit or a code is worth a word whoever typed it
    if (c.tips[k] === 'x' || (c.tips[k] && c.tips[k] !== m.id)) return '';
    if (!c.tips[k]) { c.tips[k] = m.id; save(); }
    return `<div class="safe-tip"><span>${t}</span><button data-action="tip-x" data-c="${c.id}" data-k="${k}" aria-label="إخفاء">✕</button></div>`;
  }
  return '';
}
const _msgHTML = msgHTML;
msgHTML = (c, m) => _msgHTML(c, m) + safetyTip(c, m);

const hasPhone = t => /(05\d{8}|9665\d{8}|\d{9,})/.test(String(t).replace(/[\s\-+]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const PHONE_IN_COMMENT = 'التعليقات يشوفها الكل — الرقم أرسله بالمحادثة 🙏';
const RESERVED_NAME = /(دعم|سوق|ادار[ةه]|إدار[ةه]|مشرف|رسمي|admin|support|souq|official|moderator)/i;
const RESERVED_MSG = 'هذا الاسم محجوز — اختر اسم ثاني 🙏';

Object.assign(EXTRA_ACTIONS, {
  'tip-x': d => {
    const c = S.convos.find(x => x.id === d.c); if (!c) return;
    c.tips = c.tips || {}; c.tips[d.k] = 'x'; save();
    const o = stack.find(x => x.type === 'chat' && x.data.id === c.id); if (o) OVR.chat.renderMsgs(o);
  },
});
window.addEventListener('DOMContentLoaded', () => {
  const _save = saveProfile;
  window.saveProfile = fd => RESERVED_NAME.test(String(fd.get('name') || '')) ? toast(RESERVED_MSG) : _save(fd);
  const _ob = EXTRA_FORMS['ob-name'];
  if (_ob) EXTRA_FORMS['ob-name'] = f => RESERVED_NAME.test(f.n.value) ? toast(RESERVED_MSG) : _ob(f);
  const _rc = EXTRA_FORMS.rc, _cm = EXTRA_FORMS.comment;
  EXTRA_FORMS.rc = f => hasPhone(f.c.value) && !f.dataset.vis ? askPhoneVis(f, reqById(f.dataset.id)?.mine, 'صاحب الطلب') : (_rc(f), markPrivate(f, () => reqById(f.dataset.id)?.comments, () => rqRerender(f.dataset.id)));
  EXTRA_FORMS.comment = f => hasPhone(f.c?.value || "") && !f.dataset.vis ? askPhoneVis(f, findL(f.dataset.id)?.mine) : (_cm(f), markPrivate(f, () => findL(f.dataset.id)?.comments, () => { const o = curOv("details"); if (o) OVR.details.render(o); }));
});

/* رقم الجوال في التعليق: التعليق يظهر للكل، والرقم بس يختار المعلّق يظهر لصاحب الإعلان فقط أو للكل */
let PHONE_FORM = null;
function askPhoneVis(f, ownerIsMe, who = 'صاحب الإعلان') {
  if (ownerIsMe) { f.dataset.vis = 'all'; f.requestSubmit(); return; }
  PHONE_FORM = f;
  openSheet(`<h3>📞 تعليقك فيه رقم جوال</h3><p class="sub">تعليقك يظهر للكل — بس الرقم مين يشوفه؟</p>
    <div class="vis-opts">
      <button class="vis-opt" data-action="phone-vis" data-v="owner"><span>🔒</span><b>الرقم لـ${who} بس</b><small>الباقين يشوفون تعليقك بدون الرقم</small></button>
      <button class="vis-opt" data-action="phone-vis" data-v="all"><span>🌐</span><b>الرقم للكل</b><small>أي أحد يفتح الصفحة يشوف رقمك</small></button>
    </div>`);
}
EXTRA_ACTIONS['phone-vis'] = d => {
  const f = PHONE_FORM; PHONE_FORM = null; closeSheet(true);
  if (!f?.isConnected) return;
  f.dataset.vis = d.v; f.requestSubmit();
};
function markPrivate(f, getList, rerender) {
  const vis = f.dataset.vis; delete f.dataset.vis;
  if (vis !== 'owner') return;
  const c = (getList() || []).filter(x => x.by === USER.name).sort((a, b) => b.t - a.t)[0];
  if (c) { c.phonePrivate = true; save(); rerender(); toast('🔒 نشرنا تعليقك — رقمك ما يشوفه غير صاحبها'); }
}
/* يخفي الرقم بس (عربي أو إنجليزي) ويخلّي باقي الكلام */
const PHONE_MASK = '🔒 رقم خاص';
const maskPhones = t => String(t).replace(/[+\d٠-٩][\d٠-٩\s-]{7,}[\d٠-٩]/g, m => m.replace(/[^\d٠-٩]/g, '').length >= 9 ? PHONE_MASK : m);
const canSeePhone = (ownerMine, c) => ownerMine || c.by === USER.name || !c.phonePrivate;

/* ── التحكم بالتعليقات: صاحب التعليق يعدّل ويحذف، وصاحب الإعلان يحذف ويثبّت ── */
const _commentHTML = commentHTML;
commentHTML = (l, c, n) => {
  const shown = canSeePhone(l.mine, c) ? c : { ...c, text: maskPhones(c.text || '') };
  let h = _commentHTML(l, shown, n);
  const tags = (c.pinned ? '<span class="s-tag pin">📌 مثبّت</span>' : '') + (c.phonePrivate && canSeePhone(l.mine, c) ? '<span class="s-tag priv">🔒 الرقم لك بس</span>' : '') + (c.edited ? '<span class="ed">(معدّل)</span>' : '');
  if (tags) h = h.replace('<span class="ct">', tags + '<span class="ct">');
  h = h.split(PHONE_MASK).join('<span class="ph-mask">' + PHONE_MASK + '</span>');
  return h.replace('<div class="cmt-acts">', `<div class="cmt-acts"><button class="cmt-more" data-action="cm-menu" data-k="l" data-p="${l.id}" data-c="${c.id}" aria-label="خيارات التعليق">⋯</button>`);
};

const cmCtx = d => {
  if (d.k === 'r') { const r = reqById(d.p); return r && { list: r.comments || [], mine: r.mine, ownerWord: 'الطلب', redraw: () => rqRerender(r.id) }; }
  const l = findL(d.p); return l && { list: l.comments || [], mine: l.mine, ownerWord: 'الإعلان', redraw: () => { const o = curOv('details'); if (o) OVR.details.render(o); } };
};
Object.assign(EXTRA_ACTIONS, {
  'cm-menu': d => {
    const x = cmCtx(d); const c = x?.list.find(y => y.id === d.c); if (!c) return;
    const me = c.by === USER.name;
    const opt = (act, ico, t, sub, cls = '') => `<button class="opt ${cls}" data-action="${act}" data-k="${d.k}" data-p="${d.p}" data-c="${c.id}"><span class="e">${ico}</span><span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
    openSheet(`<h3>${me ? 'تعليقك' : `تعليق ${esc(c.by)}`}</h3>
      ${me && !c.audio ? opt('cm-edit', '✏️', 'تعديل التعليق', '') : ''}
      ${me && c.phonePrivate != null && hasPhone(c.text) ? opt('cm-phone', c.phonePrivate ? '🌐' : '🔒', c.phonePrivate ? 'خلّ الرقم يظهر للكل' : `خلّ الرقم لصاحب ${x.ownerWord} بس`, '') : me && hasPhone(c.text) ? opt('cm-phone', '🔒', `خلّ الرقم لصاحب ${x.ownerWord} بس`, '') : ''}
      ${x.mine ? opt('cm-pin', '📌', c.pinned ? 'إلغاء التثبيت' : 'تثبيت أعلى التعليقات', c.pinned ? '' : 'مثلاً لرد مهم يشوفه الكل أول') : ''}
      ${me || x.mine ? opt('cm-del', '🗑️', 'حذف التعليق', me ? '' : `بصفتك صاحب ${x.ownerWord}`, 'danger') : ''}
      ${opt('cm-reply', '↩️', 'رد على التعليق', '')}
      ${c.audio ? '' : opt('cm-copy', '📋', 'نسخ نص التعليق', '')}
      ${!me ? opt('cm-report', '🚩', 'بلاغ عن التعليق', 'مسيء أو احتيال أو إزعاج') : ''}`);
  },
  'cm-edit': d => {
    const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return;
    openSheet(`<h3>تعديل التعليق</h3><form data-form="cm-edit" data-k="${d.k}" data-p="${d.p}" data-c="${c.id}"><textarea class="input" name="t" rows="4" maxlength="1000">${esc(c.text)}</textarea><button class="btn lime block big" style="margin-top:12px">حفظ</button></form>`,
      { onMount: s => { const t = $('textarea', s); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
  },
  'cm-phone': d => { const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return; c.phonePrivate = !c.phonePrivate; save(); closeSheet(true); x.redraw(); toast(c.phonePrivate ? '🔒 رقمك صار خاص' : '🌐 رقمك صار يظهر للكل'); },
  'cm-pin': d => { const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return; const on = !c.pinned; x.list.forEach(y => { y.pinned = false; }); c.pinned = on; save(); closeSheet(true); x.redraw(); toast(on ? '📌 ثبّتنا التعليق' : 'ألغينا التثبيت'); },
  'cm-del': d => {
    const x = cmCtx(d), i = x?.list.findIndex(y => y.id === d.c); if (i == null || i < 0) return;
    x.list.splice(i, 1); save(); closeSheet(true); haptic(10); x.redraw(); toast('تم حذف التعليق');
  },
  'cm-report': () => { closeSheet(true); toast('وصلنا بلاغك 🙏 بنراجعه'); },
  'cm-reply': d => { closeSheet(true); const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return; if (d.k === 'r') EXTRA_ACTIONS['rc-reply']({ name: c.by }); else EXTRA_ACTIONS['cmt-reply']({ c: c.id }); },
  'cm-copy': d => { closeSheet(true); const x = cmCtx(d), c = x?.list.find(y => y.id === d.c); if (!c) return; const t = canSeePhone(x.mine, c) ? c.text : maskPhones(c.text); navigator.clipboard?.writeText(t).then(() => toast('📋 نسخنا التعليق'), () => toast('تعذّر النسخ')); },
});
EXTRA_FORMS['cm-edit'] = f => {
  const x = cmCtx(f.dataset), c = x?.list.find(y => y.id === f.dataset.c), t = f.t.value.trim(); if (!c || !t) return;
  if (t !== c.text) { c.text = t; c.edited = true; if (hasPhone(t) && c.phonePrivate == null) c.phonePrivate = true; }
  save(); closeSheet(true); x.redraw(); toast('✅ تم تعديل تعليقك');
};
