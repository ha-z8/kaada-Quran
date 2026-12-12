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
 let serial=0,activeDate=null,activePref=null;
 const day=()=>CalendarView.todayKey();
 const getPref=()=>{try{return JSON.parse(localStorage.getItem('wird9:prayer-pref')||'null')}catch{return null}};
 function setPref(p){try{localStorage.setItem('wird9:prayer-pref',JSON.stringify(p))}catch{}}
 function status(t){const el=document.getElementById('prayerStatus');if(el)el.textContent=t}
 const cities=['الرياض','مكة المكرمة','المدينة المنورة','جدة','الدمام','أبها','تبوك','الحريق','الطائف','بريدة','حائل','جازان','نجران','سكاكا','عرعر','الخرج','الأحساء','الخبر','القطيف','ينبع','الجبيل','الباحة','القريات','حفر الباطن'];
 function render(target='content'){
  const mount=document.getElementById(target);if(!mount)return;
  const old=getPref();activeDate=day();activePref=old;
  mount.innerHTML='<section class="prayer-panel '+(target==='homePrayer'?'prayer-compact':'')+'"><div class="panel-heading"><div><span class="overline">تقويم أم القرى</span><h2>مواقيت الصلاة</h2></div><span id="prayerDayLabel" class="date-chip"></span></div><div class="prayer-controls"><input id="prayerCity" class="input" list="saCities" placeholder="اختر مدينة في السعودية" aria-label="المدينة"><datalist id="saCities">'+cities.map(c=>'<option>'+c+'</option>').join('')+'</datalist><button id="prayerManual" class="btn primary">عرض المواقيت</button><button id="prayerGPS" class="btn">⌖ موقعي</button></div><p id="prayerStatus" role="status" class="prayer-meta"></p><div id="prayerTimes" class="prayer-grid"></div><p class="prayer-meta prayer-attribution">أوقات محسوبة بطريقة أم القرى · توقيت السعودية · <a href="https://aladhan.com/prayer-times-api" target="_blank" rel="noopener">المصدر</a></p></section>';
  const city=document.getElementById('prayerCity');if(old?.city)city.value=old.city;label();
  document.getElementById('prayerManual').onclick=()=>{if(!city.value.trim())return status('أدخل اسم المدينة أولًا.');const p={city:city.value.trim().slice(0,80)};setPref(p);load(p)};
  city.onkeydown=e=>{if(e.key==='Enter')document.getElementById('prayerManual').click()};
  function locate(){if(!navigator.geolocation)return status('تحديد الموقع غير متاح، اختر المدينة يدويًا.');const id=++serial;status('يُرسل موقعك التقريبي إلى مزود حساب المواقيت بعد إذنك.');navigator.geolocation.getCurrentPosition(pos=>{if(id!==serial||!mount.isConnected||!document.getElementById('prayerTimes'))return;const p={lat:Number(pos.coords.latitude.toFixed(2)),lon:Number(pos.coords.longitude.toFixed(2))};city.value='';setPref({auto:true});load(p)},()=>{if(id===serial)status('تعذر تحديد الموقع، اختر المدينة يدويًا.')},{timeout:10000,maximumAge:300000})}
  document.getElementById('prayerGPS').onclick=locate;
  if(old?.city)load(old);else if(old?.auto){locate()}else status('اختر مدينتك أو اسمح بتحديد موقعك لعرض المواقيت.');
 }
 function label(){const el=document.getElementById('prayerDayLabel');if(el)el.textContent=activeDate===day()?'اليوم':activeDate.split('-').join('/')}
 function format12(value){const [h,m]=value.slice(0,5).split(':').map(Number);return {time:String(h%12||12)+':'+String(m).padStart(2,'0'),period:h<12?'ص':'م',minutes:h*60+m}}
 function nextPrayer(data,date){if(date!==day())return null;const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const n=Number(parts.find(x=>x.type==='hour').value)*60+Number(parts.find(x=>x.type==='minute').value);return names.find(([k])=>k!=='Sunrise'&&format12(data.timings[k]).minutes>n)?.[0]||null}
 function valid(data,date){return data?.date?.gregorian?.date===date&&names.every(([k])=>/^([01]\d|2[0-3]):[0-5]\d(?:\s|$)/.test(data?.timings?.[k]||''))}
 async function load(p){activePref=p;const id=++serial,date=activeDate||day(),key='wird10:prayer:'+date+':'+JSON.stringify(p);const box=document.getElementById('prayerTimes');if(!box)return;box.replaceChildren();label();status('جارٍ جلب المواقيت…');try{let data;let cached=false;try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(valid(saved,date)){data=saved;cached=true}}catch{}if(!data){const query=new URLSearchParams({method:'4',school:'0',timezonestring:'Asia/Riyadh',calendarMethod:'UAQ'});let endpoint;if(p.city){endpoint='timingsByCity';query.set('city',p.city);query.set('country','Saudi Arabia')}else{endpoint='timings';query.set('latitude',String(p.lat));query.set('longitude',String(p.lon))}const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+date+'?'+query,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('network');const j=await r.json();if(j.code!==200||!valid(j.data,date))throw Error('invalid');data=j.data;try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
 if(id!==serial||!box.isConnected)return;const next=nextPrayer(data,date);for(const [k,title] of names){const row=document.createElement('div');row.className='prayer-row'+(k===next?' next-prayer':'');const l=document.createElement('span'),v=document.createElement('strong'),suffix=document.createElement('small');const t=format12(data.timings[k]);l.textContent=title;v.textContent=t.time;v.dir='ltr';suffix.textContent=t.period;const wrap=document.createElement('div');wrap.className='prayer-hour';wrap.append(v,suffix);row.append(l,wrap);if(k===next){const mark=document.createElement('small');mark.className='next-label';mark.textContent='الصلاة القادمة';row.append(mark)}box.append(row)}status((p.city||'موقعك المحدد')+' · '+date+(cached?' · محفوظ لهذا اليوم':' · طريقة أم القرى')+(date===day()&&!next?' · انتهت صلوات اليوم':''));
 }catch{if(id===serial&&box.isConnected)status('تعذر جلب المواقيت لهذا التاريخ. تحقق من المدينة والاتصال. لا تُعرض مواقيت تاريخ مختلف.')}}
 function selectDate(date){activeDate=date;label();if(activePref&&(activePref.city||Number.isFinite(activePref.lat)))load(activePref);else status('حدد موقعك أو مدينتك أولًا.')}
 return {render,selectDate,format12}
})();
