'use strict';
const SiteErrors=(()=>{
 const titles={
  400:'الطلب غير صالح',401:'يلزم تسجيل الدخول',402:'الخدمة تتطلب اشتراكًا',403:'الوصول غير مسموح',404:'الصفحة غير موجودة',405:'هذه العملية غير متاحة',406:'صيغة المحتوى غير مدعومة',407:'شبكة الاتصال تتطلب تسجيل الدخول',408:'انتهت مهلة الطلب',409:'تعارض في البيانات',410:'أزيل هذا المحتوى',411:'حجم الطلب غير محدد',412:'تغيّرت شروط الطلب',413:'الملف أكبر من الحد المسموح',414:'الرابط طويل جدًا',415:'نوع الملف غير مدعوم',416:'المقطع المطلوب غير متاح',417:'تعذّر تنفيذ الطلب',418:'طلب غير متوقع',421:'الطلب موجّه إلى عنوان آخر',422:'تعذّرت معالجة البيانات',423:'المحتوى مقفل',424:'تعذّر إتمام خطوة سابقة',425:'الطلب سابق لأوانه',426:'يلزم تحديث الاتصال',428:'يلزم التحقق من النسخة',429:'طلبات كثيرة خلال وقت قصير',431:'حجم معلومات الطلب كبير',451:'المحتوى غير متاح لأسباب قانونية',
  500:'خطأ داخلي في الخادم',501:'الخدمة غير مدعومة',502:'ورد رد غير صالح من الخادم',503:'الخدمة متوقفة مؤقتًا',504:'انتهت مهلة الخادم',505:'إصدار الاتصال غير مدعوم',506:'خطأ في اختيار نسخة المحتوى',507:'مساحة الخادم غير كافية',508:'تكررت محاولة الوصول',510:'يلزم دعم إضافي للطلب',511:'سجّل دخولك إلى الشبكة',520:'استجابة الخادم غير متوقعة',521:'الخادم لا يستجيب',522:'تعذّر الاتصال بالخادم في الوقت المحدد',523:'الخادم غير قابل للوصول',524:'تأخر الخادم في الاستجابة',525:'تعذّر إنشاء اتصال آمن',526:'شهادة الاتصال غير صالحة',527:'انقطع اتصال الخوادم',530:'تعذّر تحديد عنوان الخادم',
  offline:'تعذّر الاتصال بالإنترنت',startup:'تعذّر تشغيل المنصة',data:'تعذّر تحميل بيانات القراءة',storage:'تعذّر حفظ البيانات',runtime:'تعذّر عرض الصفحة',location:'تعذّر تحديد موقعك',audio:'تعذّر تشغيل التلاوة'
 };
 const tips={
  404:'قد يكون العنوان غير صحيح أو تغيّر مكان الصفحة. يمكنك متابعة القراءة من الفهرس.',
  429:'انتظر قليلًا قبل إعادة المحاولة.',525:'تحقق من الوقت والتاريخ على جهازك. لا تتجاوز تحذيرات الأمان.',526:'لا تتجاوز تحذير الشهادة. حاول لاحقًا.',
  offline:'يمكنك الرجوع إلى ما حفظته على هذا الجهاز أو إعادة المحاولة عند عودة الاتصال.',
  storage:'تحقق من المساحة المتاحة وإذن التخزين في متصفحك.',location:'فعّل إذن الموقع في النظام والمتصفح أو اختر المدينة يدويًا.',
  data:'تأكد من الاتصال لتكتمل ملفات المصحف والأذكار، ثم أعد المحاولة.',audio:'جرّب تسجيلًا آخر أو افتح التلاوات المحفوظة.'
 };
 function card(input,base=''){
  const code=Object.hasOwn(titles,input)||/^[45][0-9]{2}$/.test(input)?String(input):'404';
  const title=titles[code]||(+code>=500?'تعذّرت استجابة الخادم':'تعذّر تنفيذ الطلب');
  const hint=tips[code]||(+code>=400&&+code<500?'تحقق من العنوان أو ارجع إلى الرئيسية لمتابعة التصفح.':'حدث خلل مؤقت. أعد المحاولة بعد قليل أو ارجع إلى الرئيسية.');
  return '<section class="site-error" data-error="'+code+'"><strong dir="ltr">'+(/^[45]/.test(code)?code:'ورد')+'</strong><h1 tabindex="-1">'+title+'</h1><p>'+hint+'</p><nav><a href="'+base+'#home">الرئيسية</a><a href="'+base+'#library">فهرس السور</a>'+(code==='404'?'':'<button type="button" id="errorRetry">إعادة المحاولة</button>')+'</nav></section>';
 }
 const style='.site-error{max-width:540px;margin:6vh auto;padding:clamp(20px,5vw,46px);background:var(--surface,#fff);color:var(--ink,#19392e);border:1px solid var(--line,#d4e2da);border-radius:26px;text-align:center}.site-error strong{font:700 52px system-ui;color:var(--green,#226747)}.site-error h1{font-size:1.55rem;line-height:1.6;margin:.6em 0}.site-error p{line-height:2;color:var(--muted,#53675c)}.site-error nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.site-error :is(a,button){border:none;background:var(--pale,#e5efe8);color:var(--green,#226747);text-decoration:none;border-radius:12px;font:inherit;cursor:pointer;padding:11px 16px}.site-error a:first-child{background:#215d44;color:white}';
 function html(code){
  return '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+ (titles[code]||'تعذّر عرض الصفحة')+' | منصة القرآن الكريم</title><style>body{background:#f5f5f1;margin:0;padding:5vw;font-family:system-ui,sans-serif}'+style+'</style><main>'+card(code,'/')+'</main><script>document.getElementById("errorRetry")?.addEventListener("click",()=>location.reload())</script></html>';
 }
 function show(code,boot=false){
  const root=document.getElementById('content');if(!root)return;
  document.body.dataset.screen='error';
  root.innerHTML='<style>'+style+'</style>'+card(code,boot?'./index.html':'');
  if(boot)root.querySelectorAll('a').forEach(a=>a.onclick=e=>{e.preventDefault();location.hash=a.hash;location.reload()});
  const retry=document.getElementById('errorRetry');
  if(retry)retry.onclick=()=>location.hash.startsWith('#error/')?location.hash='home':location.reload();
  root.querySelector('h1').focus();
 }
 if(typeof window!=='undefined'){
  window.addEventListener('error',e=>{
   if(e.target?.tagName==='SCRIPT'&&document.querySelector('#content .loading'))show(navigator.onLine?'startup':'offline',true);
  },true);
 }
 return {html,show};
})();
