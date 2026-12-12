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
 function show(text,label,url){const p=panel();p.hidden=false;p.replaceChildren();const b=document.createElement('p');b.textContent=text;p.append(b);if(url){const a=link('التوثيق','#sources/study/'+selected.s+':'+selected.a);a.removeAttribute('target');p.append(a)}}
 async function tafsir(){if(!selected)return;const {s,a}=selected,id=++request;show('جارٍ جلب التفسير الميسر…');const key='wird9:tafsir:'+s+':'+a;
 try{let row;try{row=JSON.parse(localStorage.getItem(key)||'null')}catch{}if(!row||Number(row.sura)!==s||Number(row.aya)!==a||typeof row.translation!=='string'||!row.translation.trim()){const res=await fetch('https://quranenc.com/api/v1/translation/aya/arabic_moyassar/'+s+'/'+a,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('source');row=(await res.json()).result;if(Number(row?.sura)!==s||Number(row?.aya)!==a||typeof row.translation!=='string'||!row.translation.trim())throw Error('invalid');try{localStorage.setItem(key,JSON.stringify(row))}catch{}}if(id===request)show(row.translation+(row.footnotes?'\n'+row.footnotes:''),'التفسير الميسر — مجمع الملك فهد، عبر موسوعة القرآن الكريم','https://quranenc.com/ar/browse/arabic_moyassar/'+s);
 }catch{if(id===request)show('تعذر جلب التفسير الموثق لهذه الآية. يلزم الاتصال بالإنترنت أول مرة.','فتح مصدر التفسير الميسر','https://quranenc.com/ar/browse/arabic_moyassar/'+s)}}
 function reason(){if(!selected)return;++request;const row=asbab[selected.s+':'+selected.a];if(row)show('خلاصة الرواية: '+row.summary,row.source,row.url);else show('لم تُضف رواية موثقة لسبب نزول هذه الآية إلى قاعدة المنصة حتى الآن. لا يعني ذلك عدم وجود سبب نزول ثابت.','مراجعة روايات أسباب النزول في الدرر السنية','https://dorar.net/hadith-category/cat/c76854900d138eaf53cbc4b9a30bdc3a')}
 document.addEventListener('DOMContentLoaded',()=>{document.getElementById('studyTafsir').onclick=tafsir;document.getElementById('studyAsbab').onclick=reason});
 return {references:()=>Object.entries(asbab),reset(s,a){selected={s,a};++request;panel().hidden=true;panel().replaceChildren()}}
})();
const PrayerView=(()=>{
 const names=[['Fajr','الفجر'],['Sunrise','الشروق'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
 let serial=0,activeDate=null,activePref=null,lastData=null;
 const day=()=>CalendarView.todayKey();
 const getPref=()=>{try{return JSON.parse(localStorage.getItem('wird9:prayer-pref')||'null')}catch{return null}};
 function setPref(p){try{localStorage.setItem('wird9:prayer-pref',JSON.stringify(p))}catch{}}
 function status(t){const el=document.getElementById('prayerStatus');if(el)el.textContent=t}
 const cities=['الرياض','مكة المكرمة','المدينة المنورة','جدة','الدمام','أبها','تبوك','الحريق','الطائف','بريدة','حائل','جازان','نجران','سكاكا','عرعر','الخرج','الأحساء','الخبر','القطيف','ينبع','الجبيل','الباحة','القريات','حفر الباطن'];
 function currentPreference(){const old=getPref();return old?.city||Number.isFinite(old?.lat)?old:{city:'الرياض',default:true}}
 function settings(id){const mount=document.getElementById(id);if(!mount)return;const p=currentPreference();mount.innerHTML='<section class="audio-card location-settings"><h2>مواقيت الصلاة والموقع</h2><p class="muted">تُعرض المواقيت تلقائيًا في الرئيسية. المدينة الابتدائية الرياض حتى تغيّرها.</p><label for="prayerCity">المدينة</label><input id="prayerCity" class="input" list="saCities" placeholder="مدينة سعودية"><datalist id="saCities">'+cities.map(c=>'<option>'+c+'</option>').join('')+'</datalist><div class="chips"><button id="prayerManual" class="btn primary">حفظ المدينة</button><button id="prayerGPS" class="btn">'+uiIcon('location')+' استخدام الموقع الحالي</button></div><p id="locationStatus" role="status" class="muted"></p><p class="muted">طريقة الحساب: أم القرى · توقيت السعودية · ١٢ ساعة.</p></section>';
 const city=document.getElementById('prayerCity'),msg=document.getElementById('locationStatus');city.value=p.city||'';msg.textContent=p.city?(p.default?'الرياض — افتراضي':p.city):'الموقع المحفوظ';
 document.getElementById('prayerManual').onclick=()=>{const value=city.value.trim().slice(0,80);if(!value){msg.textContent='أدخل المدينة أولًا.';return}++serial;setPref({city:value});msg.textContent='تم حفظ المدينة؛ تُحدّث المواقيت تلقائيًا عند فتح الرئيسية.'};
 document.getElementById('prayerGPS').onclick=()=>{if(!navigator.geolocation){msg.textContent='تحديد الموقع غير متاح.';return}const id=++serial;msg.textContent='يُرسل موقعك التقريبي لمزود حساب المواقيت بعد إذنك.';navigator.geolocation.getCurrentPosition(pos=>{if(id!==serial||!mount.isConnected)return;const p={lat:Number(pos.coords.latitude.toFixed(2)),lon:Number(pos.coords.longitude.toFixed(2))};setPref(p);city.value='';msg.textContent='تم حفظ الموقع التقريبي؛ تُعرض المواقيت تلقائيًا.'},()=>{if(id===serial)msg.textContent='تعذر تحديد الموقع، اختر المدينة يدويًا.'},{timeout:10000,maximumAge:300000})};
 }
 function render(target='content'){
 const mount=document.getElementById(target);if(!mount)return;activeDate=day();activePref=currentPreference();
 mount.innerHTML='<section class="prayer-panel '+(target==='homePrayer'?'prayer-compact':'')+'"><div class="panel-heading"><div><span class="overline">تقويم أم القرى</span><h2>مواقيت الصلاة</h2></div><a href="#settings" class="prayer-settings-link" aria-label="إعدادات مواقيت الصلاة">'+uiIcon('settings')+' <span>الموقع</span></a><span id="prayerDayLabel" class="date-chip"></span></div><p id="prayerStatus" role="status" class="prayer-meta"></p><div id="prayerTimes" class="prayer-grid"></div><p class="prayer-meta prayer-attribution">أوقات محسوبة بطريقة أم القرى · توقيت السعودية</p></section>';
 label();load(activePref);
 }
 function label(){const el=document.getElementById('prayerDayLabel');if(el)el.textContent=activeDate===day()?'اليوم':activeDate.split('-').join('/')}
 function format12(value){const [h,m]=value.slice(0,5).split(':').map(Number);return {time:String(h%12||12)+':'+String(m).padStart(2,'0'),period:h<12?'ص':'م',minutes:h*60+m}}
 function nextPrayer(data,date){if(date!==day())return null;const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const n=Number(parts.find(x=>x.type==='hour').value)*60+Number(parts.find(x=>x.type==='minute').value);return names.find(([k])=>k!=='Sunrise'&&format12(data.timings[k]).minutes>n)?.[0]||null}
 function valid(data,date){return data?.date?.gregorian?.date===date&&names.every(([k])=>/^([01]\d|2[0-3]):[0-5]\d(?:\s|$)/.test(data?.timings?.[k]||''))}
 async function load(p){activePref=p;const id=++serial,date=activeDate||day(),key='wird10:prayer:'+date+':'+JSON.stringify(p);const box=document.getElementById('prayerTimes');if(!box)return;lastData=null;box.replaceChildren();for(const [k,title] of names){const row=document.createElement('div');row.className='prayer-row';const label=document.createElement('span'),time=document.createElement('strong');label.textContent=title;time.textContent='—';row.append(label,time);box.append(row)}label();status('جارٍ جلب المواقيت…');try{let data;let cached=false;try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(valid(saved,date)){data=saved;cached=true}}catch{}if(!data){const query=new URLSearchParams({method:'4',school:'0',timezonestring:'Asia/Riyadh',calendarMethod:'UAQ'});let endpoint;if(p.city){endpoint='timingsByCity';query.set('city',p.city);query.set('country','Saudi Arabia')}else{endpoint='timings';query.set('latitude',String(p.lat));query.set('longitude',String(p.lon))}const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+date+'?'+query,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('network');const j=await r.json();if(j.code!==200||!valid(j.data,date))throw Error('invalid');data=j.data;try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
 if(id!==serial||!box.isConnected)return;box.replaceChildren();lastData={data,date,box};const next=nextPrayer(data,date);for(const [k,title] of names){const row=document.createElement('div');row.className='prayer-row'+(k===next?' next-prayer':'');row.dataset.prayer=k;const l=document.createElement('span'),v=document.createElement('strong'),suffix=document.createElement('small');const t=format12(data.timings[k]);l.textContent=title;v.textContent=t.time;v.dir='ltr';suffix.textContent=t.period;const wrap=document.createElement('div');wrap.className='prayer-hour';wrap.append(v,suffix);row.append(l,wrap);if(k===next){const mark=document.createElement('small');mark.className='next-label';mark.textContent='الصلاة القادمة';row.append(mark)}box.append(row)}status((p.city||'موقعك المحدد')+(p.default?' (افتراضي)':'')+' · '+date+(cached?' · محفوظ لهذا اليوم':' · طريقة أم القرى')+(date===day()&&!next?' · انتهت صلوات اليوم':''));
 }catch{if(id===serial&&box.isConnected){status('تعذر جلب المواقيت. تحقق من الاتصال أو المدينة.');const retry=document.createElement('button');retry.className='btn small';retry.textContent='إعادة المحاولة';retry.onclick=()=>load(p);box.append(retry)}}}
 function selectDate(date){activeDate=date;label();if(activePref&&(activePref.city||Number.isFinite(activePref.lat)))load(activePref);else status('حدد موقعك أو مدينتك أولًا.')}
 function tick(){const x=lastData;if(!x?.box.isConnected)return;const next=nextPrayer(x.data,x.date);for(const row of x.box.querySelectorAll('[data-prayer]')){const on=row.dataset.prayer===next;row.classList.toggle('next-prayer',on);const old=row.querySelector('.next-label');if(!on)old?.remove();else if(!old){const s=document.createElement('small');s.className='next-label';s.textContent='الصلاة القادمة';row.append(s)}}}
 setInterval(tick,30000);return {render,settings,selectDate,format12}
})();

const DailyDevotion=(()=>{
 const entries=[
 {text:'سُبْحَانَ اللَّهِ الْعَظِيمِ، سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',ref:'صحيح البخاري 6406',url:'https://sunnah.com/bukhari:6406',book:'البخاري'},
 {text:'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',ref:'صحيح مسلم 2721',url:'https://sunnah.com/muslim:2721a',book:'مسلم'},
 {text:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',ref:'البقرة: 201 (جزء من الآية)',url:'#quran/2/201',book:'القرآن'}
 ];
 const defaults=entries.slice(),storage='quran-home-rotation-v2';
 function read(){try{const x=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(x)?x.filter(v=>v&&typeof v.key==='string'&&typeof v.text==='string'&&typeof v.ref==='string'&&typeof v.url==='string'&&(v.url.startsWith('#')||v.url.startsWith('https://sunnah.com/'))).slice(0,200):[]}catch{return []}}
 let custom=read();
 function pool(){return [...defaults,...custom.filter(v=>!defaults.some(d=>d.text===v.text))]}
 function add(row){if(custom.some(v=>v.key===row.key)){W.toast('موجود بالفعل في مختاراتك');return}if(custom.length>=200){W.toast('وصلت إلى الحد الأقصى للمختارات');return}custom.push(row);persist();W.toast('تمت الإضافة إلى مختارات الرئيسية')}
 function persist(){try{localStorage.setItem(storage,JSON.stringify(custom))}catch{W.toast('تعذر حفظ المختارات على هذا الجهاز')}}
 function manage(){const root=document.getElementById('content');root.innerHTML='<div class="section-head"><h2>مختارات الرئيسية</h2><a class="btn" href="#home">العودة للرئيسية</a></div><section class="tool-card"><p>تُعرض الآيات والأذكار التي تختارها بالتناوب مع المختارات الأساسية. أضف من نافذة الآية أو من مكتبة الأذكار.</p><div class="chips"><a class="btn primary" href="#library">اختيار آية</a><a class="btn" href="#adhkar">اختيار ذكر أو دعاء</a></div><div id="rotationItems"></div></section>';const list=root.querySelector('#rotationItems');if(!custom.length){list.textContent='لم تضف مختارات شخصية بعد.';return}for(const item of custom){const card=document.createElement('article');card.className='rotation-item';const p=document.createElement('p');p.textContent=item.text;const ref=document.createElement('small');ref.textContent=item.ref;const b=document.createElement('button');b.className='btn small';b.textContent='إزالة';b.onclick=()=>{custom=custom.filter(v=>v.key!==item.key);index=0;persist();manage()};card.append(p,ref,b);list.append(card)}}
 let index=0,paused=false,timer=null;
 const interval=30000;
 // Use a stable selection and reset the timer on manual interaction.
 function schedule(){clearTimeout(timer);if(paused||document.hidden||!document.getElementById('dailyDevotion'))return;timer=setTimeout(()=>{if(!document.hidden&&!paused&&document.getElementById('dailyDevotion')){index=(index+1)%pool().length;render()}},interval)}
 function render(){
 const node=document.getElementById('dailyDevotion');if(!node)return;
 const collection=pool();index=index%collection.length;const row=collection[index];
 if(!node.querySelector('.devotion-text')){
 node.innerHTML='<div class="devotion-heading"><span class="overline">مختاراتك اليومية</span><a class="rotation-link" href="#rotation">تخصيص</a><span class="devotion-counter"></span></div><p class="devotion-text"></p><div class="devotion-source"><a class="devotion-ref"></a></div><div class="devotion-controls"><button class="devotion-icon" id="prevDevotion" aria-label="الذكر السابق" title="السابق"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 5 7 7-7 7"/></svg></button><button class="devotion-icon" id="pauseDevotion" aria-label="إيقاف التبديل التلقائي"></button><button class="devotion-icon" id="nextDevotion" aria-label="الذكر التالي" title="التالي"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m15 5-7 7 7 7"/></svg></button></div><div class="devotion-progress" aria-hidden="true"><i></i></div>';
 node.querySelector('#prevDevotion').onclick=()=>{index=(index+pool().length-1)%pool().length;render()};
 node.querySelector('#nextDevotion').onclick=()=>{index=(index+1)%pool().length;render()};
 node.querySelector('#pauseDevotion').onclick=()=>{paused=!paused;render()};
 }
 node.querySelector('.devotion-text').textContent=row.text;
 const ref=node.querySelector('.devotion-ref');ref.textContent='التوثيق';ref.href='#sources/rotation/'+index;
 node.querySelector('.devotion-counter').textContent=(index+1).toLocaleString('ar-SA')+' / '+collection.length.toLocaleString('ar-SA');
 const toggle=node.querySelector('#pauseDevotion');toggle.setAttribute('aria-label',paused?'تشغيل التبديل التلقائي':'إيقاف التبديل التلقائي');toggle.setAttribute('aria-pressed',String(paused));toggle.title=toggle.getAttribute('aria-label');toggle.innerHTML=paused?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7Z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="8" y="5" width="3" height="14" rx="1"/><rect x="14" y="5" width="3" height="14" rx="1"/></svg>';
 const bar=node.querySelector('.devotion-progress i');bar.style.animation='none';void bar.offsetWidth;bar.style.animation=paused||document.hidden?'none':'devotion-time 30s linear forwards';node.classList.toggle('rotation-paused',paused);schedule();
 }
 function library(view){const node=document.getElementById('content');const intro=view==='khatm'?'<p class="muted">لا يثبت دعاء مخصوص عن النبي ﷺ لختم القرآن. هذه أدعية عامة يجوز الدعاء بها عند الختم. <a href="#sources/khatm">التوثيق</a></p>':'<p class="muted">مختارات موثقة من القرآن وصحيح البخاري وصحيح مسلم. ليست نسخًا كاملة من الكتب.</p>';node.innerHTML='<div class="section-head"><h2>'+(view==='khatm'?'أدعية ختم القرآن':'مكتبة الأذكار')+'</h2><button class="btn" data-devotion="all">حصن المسلم</button></div>'+intro+entries.map((x,i)=>'<article class="dhikr-card"><span class="tag">'+x.book+'</span><p class="dhikr-text">'+x.text+'</p><a class="dhikr-ref" href="#sources/rotation/'+i+'">التوثيق</a><div class="chips"><button class="btn small" data-library-rotation="'+i+'">إضافة للرئيسية</button></div></article>').join('');node.querySelectorAll('[data-library-rotation]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.libraryRotation);add({...entries[i],key:'library:'+i})})}
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)render()});
 return {render,library,add,manage,references:()=>pool()};
})();
