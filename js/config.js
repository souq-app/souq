/* إعدادات الاتصال بالسيرفر (Supabase).
   المفتاح هنا «Publishable» — مصمّم يكون عام ومكشوف في المتصفح، والحماية الفعلية من قواعد RLS في السيرفر
   (supabase/schema.sql). لا تحط هنا أبداً مفتاح sb_secret أو service_role. */
const CLOUD_CFG = {
  url: 'https://bpauooicstkgkostrtsm.supabase.co',
  key: 'sb_publishable_TukAeRxgGomNWzk9--VSaA_Z9hKW6dG',
  google: false,     // يتفعّل بعد ربط Google OAuth في لوحة Supabase
  emailCode: false,  // true بعد ربط خدمة إيميل (SMTP) وتعديل القالب ليرسل رمز {{ .Token }} — قبلها يوصل رابط دخول بس
  showDemo: true,    // يعرض الإعلانات التجريبية مع الحقيقية لين يكثر المستخدمين
};
