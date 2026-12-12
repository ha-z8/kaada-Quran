'use strict';
const VerseStudy=(()=>{
 let selected=null,request=0;
 const panel=()=>document.getElementById('studyPanel');
 const asbab={
 '111:1':{summary:'نزلت في أبي لهب بعدما رد على دعوة النبي صلى الله عليه وسلم عند إنذاره قومه على الصفا.',source:'صحيح البخاري، كتاب التفسير، حديث 4971',url:'https://sunnah.com/bukhari:4971'},
 '96:1':{summary:'في بدء الوحي، جاء جبريل عليه السلام إلى النبي صلى الله عليه وسلم في غار حراء وأمره بالقراءة.',source:'صحيح البخاري، كتاب التفسير، حديث 4953',url:'https://sunnah.com/bukhari:4953'},
 '24:11':{summary:'نزلت آيات الإفك في براءة أم المؤمنين عائشة رضي الله عنها مما اتهمها به أهل الإفك.',source:'صحيح البخاري، كتاب التفسير، حديث 4750',url:'https://sunnah.com/bukhari:4750'}
 };
 function link(label,url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 function show(text,label,url){const p=panel();p.hidden=false;p.replaceChildren();const b=document.createElement('p');b.textContent=text;p.append(b);if(url)p.append(link(label,url))}
 async function tafsir(){if(!selected)return;const {s,a}=selected,id=++request;show('جارٍ جلب التفسير الميسر…');const key='wird9:tafsir:'+s+':'+a;
 try{let row;try{row=JSON.parse(localStorage.getItem(key)||'null')}catch{}if(!row||Number(row.sura)!==s||Number(row.aya)!==a||typeof row.translation!=='string'||!row.translation.trim()){const res=await fetch('https://quranenc.com/api/v1/translation/aya/arabic_moyassar/'+s+'/'+a,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('source');row=(await res.json()).result;if(Number(row?.sura)!==s||Number(row?.aya)!==a||typeof row.translation!=='string'||!row.translation.trim())throw Error('invalid');try{localStorage.setItem(key,JSON.stringify(row))}catch{}}if(id===request)show(row.translation+(row.footnotes?'\n'+row.footnotes:''),'التفسير الميسر — مجمع الملك فهد، عبر موسوعة القرآن الكريم','https://quranenc.com/ar/browse/arabic_moyassar/'+s);
 }catch{if(id===request)show('تعذر جلب التفسير الموثق لهذه الآية. يلزم الاتصال بالإنترنت أول مرة.','فتح مصدر التفسير الميسر','https://quranenc.com/ar/browse/arabic_moyassar/'+s)}}
 function reason(){if(!selected)return;++request;const row=asbab[selected.s+':'+selected.a];if(row)show('خلاصة الرواية: '+row.summary,row.source,row.url);else show('لم تُضف رواية موثقة لسبب نزول هذه الآية إلى قاعدة المنصة حتى الآن. لا يعني ذلك عدم وجود سبب نزول ثابت.','مراجعة روايات أسباب النزول في الدرر السنية','https://dorar.net/hadith-category/cat/c76854900d138eaf53cbc4b9a30bdc3a')}
 document.addEventListener('DOMContentLoaded',()=>{document.getElementById('studyTafsir').onclick=tafsir;document.getElementById('studyAsbab').onclick=reason});
 return {reset(s,a){selected={s,a};++request;panel().hidden=true;panel().replaceChildren()}}
})();
const PrayerView=(()=>{
 const names=[['Fajr','الفجر'],['Sunrise','الشروق'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
 let serial=0;
 const day=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date()).replaceAll('/','-');
 const getPref=()=>{try{return JSON.parse(localStorage.getItem('wird9:prayer-pref')||'null')}catch{return null}};
 function setPref(p){try{localStorage.setItem('wird9:prayer-pref',JSON.stringify(p))}catch{}}
 function status(t){const el=document.getElementById('prayerStatus');if(el)el.textContent=t}
 function render(){const old=getPref();document.getElementById('content').innerHTML='<section class="prayer-panel"><h2>مواقيت الصلاة</h2><p class="prayer-meta">توقيت المملكة العربية السعودية · طريقة حساب أم القرى · أوقات محسوبة وليست بثًا رسميًا من المسجد.</p><div class="prayer-controls"><input id="prayerCity" class="input" list="saCities" placeholder="اكتب مدينة في السعودية" aria-label="المدينة"><datalist id="saCities"><option>الرياض</option><option>مكة المكرمة</option><option>المدينة المنورة</option><option>جدة</option><option>الدمام</option><option>أبها</option><option>تبوك</option><option>الحريق</option><option>الطائف</option><option>بريدة</option><option>حائل</option><option>جازان</option><option>نجران</option><option>سكاكا</option><option>عرعر</option></datalist><button id="prayerManual" class="btn primary">عرض المواقيت</button><button id="prayerGPS" class="btn">استخدام موقعي</button></div><p id="prayerStatus" role="status" class="prayer-meta"></p><div id="prayerTimes"></div><p class="prayer-meta"><a href="https://aladhan.com/prayer-times-api" target="_blank" rel="noopener">مصدر الحساب: AlAdhan، الطريقة 4</a></p></section>';
 const city=document.getElementById('prayerCity');if(old?.city)city.value=old.city;
 document.getElementById('prayerManual').onclick=()=>{if(!city.value.trim())return status('أدخل اسم المدينة أولًا.');const p={city:city.value.trim().slice(0,80)};setPref(p);load(p)};
 city.onkeydown=e=>{if(e.key==='Enter')document.getElementById('prayerManual').click()};
 document.getElementById('prayerGPS').onclick=()=>{if(!navigator.geolocation)return status('الموقع غير متاح، اختر المدينة يدويًا.');const id=++serial;status('سيُرسل موقعك التقريبي إلى مزود حساب المواقيت بعد إذنك.');navigator.geolocation.getCurrentPosition(pos=>{if(id!==serial||!document.getElementById('prayerTimes'))return;const p={lat:Number(pos.coords.latitude.toFixed(3)),lon:Number(pos.coords.longitude.toFixed(3))};load(p)},()=>status('تعذر تحديد الموقع، اختر المدينة يدويًا.'),{timeout:10000,maximumAge:300000})};
 if(old?.city)load(old);else status('اختر المدينة أو استخدم موقعك.');}
 async function load(p){const id=++serial, date=day(),key='wird9:prayer:'+date+':'+JSON.stringify(p);const box=document.getElementById('prayerTimes');if(!box)return;box.replaceChildren();status('جارٍ جلب المواقيت…');try{let data;let cached=false;try{data=JSON.parse(localStorage.getItem(key)||'null');cached=Boolean(data)}catch{}if(!data){const query=new URLSearchParams({method:'4',school:'0',timezonestring:'Asia/Riyadh',calendarMethod:'UAQ'});let endpoint;if(p.city){endpoint='timingsByCity';query.set('city',p.city);query.set('country','Saudi Arabia')}else{endpoint='timings';query.set('latitude',String(p.lat));query.set('longitude',String(p.lon))}const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+date+'?'+query,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('network');const j=await r.json();if(j.code!==200||j.data?.date?.gregorian?.date!==date||!names.every(([k])=>/^\d{2}:\d{2}/.test(j.data?.timings?.[k]||'')))throw Error('invalid');data=j.data;try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
 if(id!==serial||!box.isConnected)return;for(const [k,label] of names){const row=document.createElement('div');row.className='prayer-row';const l=document.createElement('span'),v=document.createElement('strong');l.textContent=label;v.textContent=data.timings[k].slice(0,5);v.dir='ltr';row.append(l,v);box.append(row)}status((p.city||'موقعك المحدد')+' · '+date+(cached?' · نسخة محفوظة لليوم':' · طريقة أم القرى'));
 }catch{if(id===serial&&box.isConnected)status('تعذر جلب مواقيت هذا اليوم. تأكد من المدينة والاتصال بالإنترنت. لا نعرض مواقيت قديمة على أنها مواقيت اليوم.')}}
 return {render}
})();
