'use strict';
const WorshipTools=(()=>{
 const key='quran-plan-v1',n=v=>Number(v).toLocaleString('ar-SA'),today=()=>CalendarView.todayKey();
 function read(){
  let p={};
  try{p=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const legacy=Number.isInteger(p.pages)?Math.min(604,Math.max(0,p.pages)):0;
  const pages=Array.isArray(p.completed)?p.completed:Array.from({length:legacy},(_,i)=>i+1);
  return {completed:[...new Set(pages.filter(v=>Number.isInteger(v)&&v>0&&v<=604))],days:[7,14,30,45,60,90,120].includes(p.days)?p.days:30,start:p.start||today(),auto:p.auto===true};
 }
 function write(p){
  try{localStorage.setItem(key,JSON.stringify({...p,pages:p.completed.length}));return true}
  catch{W.toast('تعذّر حفظ الختمة على جهازك');return false}
 }
 function first(p){let i=1;const set=new Set(p.completed);while(set.has(i))i++;return i}
 function toggle(page,undo=false){
  const p=read();
  if(undo)p.completed=p.completed.filter(i=>i!==page);
  else if(page>=1&&page<=604&&!p.completed.includes(page))p.completed.push(page);
  return write(p);
 }
 function progress(p){
  return '<div class="plan-line"><strong>'+n(p.completed.length)+' من ٦٠٤</strong><progress max="604" value="'+p.completed.length+'"></progress><span>'+n(Math.floor(p.completed.length/604*100))+'٪</span></div>';
 }
 function plan(){
  const p=read(),target=Math.ceil(604/p.days),remain=604-p.completed.length;
  const root=document.getElementById('content');
  root.innerHTML='<div class="section-head"><h2>خطة ختم القرآن</h2></div><section class="tool-card plan-card"><span class="overline">ختمتك الشخصية</span><h3>'+n(p.completed.length)+' صفحة مكتملة</h3>'+progress(p)+
   '<p>المتبقي '+n(remain)+' صفحة</p><label>مدة الختمة<select id="planDays">'+[7,14,30,45,60,90,120].map(d=>'<option value="'+d+'" '+(d===p.days?'selected':'')+'>'+n(d)+' يومًا</option>').join('')+'</select></label><p>وردك اليومي نحو <strong>'+n(target)+' صفحة</strong></p>'+
   '<label class="auto-save-switch"><input id="planAuto" type="checkbox" '+(p.auto?'checked':'')+'> تسجيل الصفحة عند الضغط على «التالية»</label><p class="muted">تُسجّل كل صفحة مرة واحدة. البحث والقفز بين الصفحات لا يغيّران التقدم.</p>'+
   '<div class="chips">'+(remain?'<button class="btn primary" id="planResume">متابعة من صفحة '+n(first(p))+'</button>':'<strong>أتممت الختمة، تقبّل الله منك.</strong>')+
   '<button class="btn" id="planAdd" '+(!remain?'disabled':'')+'>تسجيل صفحة '+(remain?n(first(p)):'')+'</button><button class="btn" id="planUndo" '+(!p.completed.length?'disabled':'')+'>تراجع عن آخر تسجيل</button></div><button class="btn small" id="planReset">بدء ختمة جديدة</button></section>';
  root.querySelector('#planDays').onchange=e=>{p.days=Number(e.target.value);write(p);plan()};
  root.querySelector('#planAuto').onchange=e=>{p.auto=e.target.checked;write(p)};
  root.querySelector('#planAdd').onclick=()=>{toggle(first(p));plan()};
  root.querySelector('#planUndo').onclick=()=>{toggle(p.completed.at(-1),true);plan()};
  root.querySelector('#planReset').onclick=()=>{if(confirm('هل تريد تصفير تقدم الختمة الحالية؟')){p.completed=[];p.start=today();write(p);plan()}};
  if(remain)root.querySelector('#planResume').onclick=()=>{W.state.mode='mushaf';W.save('mode','mushaf');location.hash='#page/'+first(p)};
 }
 function inline(page,host,showAuto=true){
  const p=read(),done=p.completed.includes(page);
  host.innerHTML='<div class="plan-inline"><a href="#plan">'+uiIcon('plan')+' ختمتي</a>'+progress(p)+'<button class="btn small '+(done?'':'primary')+'" data-finish-page aria-pressed="'+done+'">'+(done?'تمّت '+n(page)+' · تراجع':'أتممت صفحة '+n(page))+'</button><label><input type="checkbox" data-auto-page '+(p.auto?'checked':'')+'> تسجيل عند الانتقال للتالية</label></div>';
  host.querySelector('[data-finish-page]').onclick=()=>{toggle(page,done);inline(page,host,showAuto)};
  if(!showAuto)host.querySelector('label').hidden=true;
  host.querySelector('[data-auto-page]').onchange=e=>{const x=read();x.auto=e.target.checked;write(x)};
 }
 function advance(page){
  const p=read();
  if(p.auto&&page<604&&!p.completed.includes(page)&&toggle(page))W.toast('سُجّلت صفحة '+n(page)+' في ختمتك');
  const [s,a]=W.state.qcfIndex?.firstByPage?.[page]||[];
  if(s&&a){W.state.last={s,a};W.save('last',{s,a})}
 }
 // Approximate city centres are used only for manual direction calculations.
 const cities={'الطائف':[21.2703,40.4158],'الرياض':[24.7136,46.6753],'مكة المكرمة':[21.39,39.86],'المدينة المنورة':[24.5247,39.5692],'جدة':[21.5433,39.1728],'الدمام':[26.4207,50.0888],'أبها':[18.22,42.5],'تبوك':[28.38,36.57],'الحريق':[23.63,46.51],'بريدة':[26.36,43.97],'حائل':[27.52,41.69],'جازان':[16.89,42.55],'نجران':[17.49,44.13],'سكاكا':[29.97,40.21],'عرعر':[30.98,41.04],'الخرج':[24.15,47.31],'الأحساء':[25.38,49.59],'الخبر':[26.28,50.21],'القطيف':[26.52,50.01],'ينبع':[24.09,38.06],'الجبيل':[27.01,49.66],'الباحة':[20.01,41.47],'القريات':[31.33,37.34],'حفر الباطن':[28.43,45.96]};
 function bearing(lat,lon){const r=Math.PI/180,p=lat*r,k=21.422487*r,d=(39.826206-lon)*r;return (Math.atan2(Math.sin(d),Math.cos(p)*Math.tan(k)-Math.sin(p)*Math.cos(d))/r+360)%360}
 async function locate(){
  if(!window.isSecureContext||!navigator.geolocation)throw Error('خدمة الموقع غير متاحة. افتح الموقع باتصال آمن أو اختر مدينتك.');
  const attempt=precise=>new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(p=>resolve(p.coords),reject,{timeout:precise?14000:8000,maximumAge:precise?0:300000,enableHighAccuracy:precise}));
  try{
   const c=await attempt(false).catch(e=>{if(e.code===1)throw e;return attempt(true)});
   if(!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude))throw Error();
   return {lat:c.latitude,lon:c.longitude,accuracy:c.accuracy};
  }catch(e){
   throw Error(e.code===1?'إذن الموقع مغلق. اسمح للموقع من إعدادات المتصفح وفعّل خدمات الموقع في خصوصية النظام، أو اختر المدينة.':'تعذّر الحصول على الموقع. فعّل خدمات الموقع وشبكة Wi-Fi أو اختر المدينة يدويًا.');
  }
 }
 let stopCompass=()=>{};
 function qibla(){
  stopCompass();
  const root=document.getElementById('content'),p=PrayerView.currentPreference();
  root.innerHTML='<section class="tool-card qibla-card"><div class="section-head"><h2>اتجاه القبلة</h2><span class="tag">نحو الكعبة</span></div>'+
   '<div class="qibla-view"><div><div class="direction-ring" aria-hidden="true"><div id="northDial"><b>شمال</b><b>شرق</b><b>جنوب</b><b>غرب</b><div id="qiblaNeedle"><i></i></div></div></div><h3 id="qiblaResult"></h3><p id="placeName"></p></div>'+
   '<div class="qibla-fields"><label>المدينة<select id="qiblaCity"><option value="">اختر المدينة</option>'+Object.keys(cities).map(c=>'<option>'+c+'</option>').join('')+'</select></label>'+
   '<button class="btn primary" id="qiblaGPS">'+uiIcon('location')+' تحديد موقعي</button><p class="muted" id="qiblaStatus" role="status"></p>'+
   '<details><summary>إدخال إحداثيات مكان آخر</summary><form id="coords"><label>خط العرض<input class="input" name="lat" id="qiblaLat" type="number" required min="-90" max="90" step="any"></label><label>خط الطول<input class="input" type="number" name="lon" required min="-180" max="180" step="any"></label><button id="qiblaManual" class="btn">حساب الاتجاه</button></form></details>'+
   '<p class="muted">على الكمبيوتر، وجّه أعلى الرسم نحو الشمال الجغرافي بمساعدة خريطة، واتبع السهم. الزاوية مع عقارب الساعة. داخل مكة استخدم إحداثيات مكانك.</p>'+
   '<button id="liveNorth" class="btn">'+uiIcon('qibla')+' بوصلة الجهاز</button><p id="headingInfo" class="muted" role="status"></p></div></div></section>';
  const city=document.getElementById('qiblaCity'),status=document.getElementById('qiblaStatus'),needle=document.getElementById('qiblaNeedle'),dial=document.getElementById('northDial'),info=document.getElementById('headingInfo'),live=document.getElementById('liveNorth'),gps=document.getElementById('qiblaGPS');
  let serial=0,active=false,timer;
  function show(lat,lon,label){
   ++serial;gps.disabled=false;status.textContent='';
   const angle=bearing(lat,lon),near=Math.hypot(lat-21.422487,lon-39.826206)<.001;
   const point=['الشمال','الشمال الشرقي','الشرق','الجنوب الشرقي','الجنوب','الجنوب الغربي','الغرب','الشمال الغربي'][Math.round(angle/45)%8];
   needle.hidden=near;needle.style.transform='rotate('+angle+'deg)';
   document.getElementById('qiblaResult').textContent=near?'أنت بجوار الكعبة، اتبع الاتجاه الموضعي':n(Math.round(angle*10)/10%360)+'° · '+point;
   document.getElementById('placeName').textContent=label;
   document.querySelector('#coords [name=lat]').value=lat;document.querySelector('#coords [name=lon]').value=lon;
  }
  city.onchange=()=>{if(Object.hasOwn(cities,city.value))show(...cities[city.value],city.value+' · اتجاه تقريبي من وسط المدينة')};
  if(Number.isFinite(p.lat)&&Number.isFinite(p.lon))show(p.lat,p.lon,'الموقع المحفوظ للمواقيت');
  else if(Object.hasOwn(cities,p.city)){city.value=p.city;city.onchange()}
  else{needle.hidden=true;status.textContent='اختر مدينة أو حدّد موقعك لحساب القبلة.'}
  document.getElementById('coords').onsubmit=e=>{e.preventDefault();city.value='';show(e.target.elements.lat.valueAsNumber,e.target.elements.lon.valueAsNumber,'الإحداثيات المحددة')};
  gps.onclick=async()=>{
   const request=++serial;gps.disabled=true;status.textContent='جارٍ تحديد موقعك…';
   try{const c=await locate();if(request!==serial||!gps.isConnected)return;city.value='';show(c.lat,c.lon,'موقع الجهاز · دقة تقريبية '+n(Math.ceil(c.accuracy))+' م')}
   catch(e){if(request===serial)status.textContent=e.message}finally{if(request===serial)gps.disabled=false}
  };
  function heading(e){
   const dir=Number.isFinite(e.webkitCompassHeading)?e.webkitCompassHeading:e.absolute&&Number.isFinite(e.alpha)?360-e.alpha:null;
   if(dir===null||!active)return;
   clearTimeout(timer);dial.style.transform='rotate('+(-dir+(screen.orientation?.angle||0))+'deg)';
   info.textContent='ضع الجهاز أفقيًا بعيدًا عن المعادن. اتجاه المستشعر تقريبي وقد يعتمد على الشمال المغناطيسي.';
  }
  stopCompass=()=>{active=false;clearTimeout(timer);for(const k of ['deviceorientationabsolute','deviceorientation'])window.removeEventListener(k,heading);dial.style.transform='';info.textContent='';live.textContent='بوصلة الجهاز'};
  live.onclick=async()=>{
   if(active){stopCompass();return}
   const fallback='لم تصل قراءة موثوقة من الحساس. استخدم الرسم الثابت من الشمال.';
   try{
    if(!window.DeviceOrientationEvent)throw Error();
    if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
    if(!live.isConnected)return;
    active=true;live.textContent='العودة للرسم الثابت';info.textContent='بانتظار قراءة البوصلة…';
    for(const k of ['deviceorientationabsolute','deviceorientation'])window.addEventListener(k,heading);
    timer=setTimeout(()=>{stopCompass();info.textContent=fallback},4500);
   }catch{info.textContent=fallback}
  };
 }
 return {plan,inline,advance,qibla,bearing,locate,cities,leave:()=>stopCompass()};
})();
