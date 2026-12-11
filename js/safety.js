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
  if (m.from !== 'them' || m.deleted || !m.text || c.support) return '';
  c.tips = c.tips || {};
  for (const [k, re, t] of SAFE_TIPS) {
    if (!re.test(m.text)) continue;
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
  const _rc = EXTRA_FORMS.rc;
  if (_rc) EXTRA_FORMS.rc = f => hasPhone(f.c.value) ? toast(PHONE_IN_COMMENT) : _rc(f);
  const _cm = EXTRA_FORMS.comment;
  if (_cm) EXTRA_FORMS.comment = (f, ...a) => hasPhone(f.c?.value || '') ? toast(PHONE_IN_COMMENT) : _cm(f, ...a);
});
