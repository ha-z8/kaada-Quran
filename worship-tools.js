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
 function bearing(lat,lon){
  const r=Math.PI/180,p=lat*r,k=21.422487*r,d=(39.826206-lon)*r;
  return (Math.atan2(Math.sin(d),Math.cos(p)*Math.tan(k)-Math.sin(p)*Math.cos(d))/r+360)%360;
 }
 const delta=(a,b)=>((a-b+540)%360)-180;
 let stopCompass=()=>{};
 function qibla(){
  stopCompass();
  const el=id=>document.getElementById(id),p=PrayerView.currentPreference();
  el('content').innerHTML='<section class="tool-card qibla-card"><div class="section-head"><h2>اتجاه القبلة</h2><span class="tag">من الشمال الجغرافي</span></div>'+
   '<div class="qibla-view"><div><div class="direction-ring" aria-hidden="true"><div id="northDial"><b>شمال</b><b>شرق</b><b>جنوب</b><b>غرب</b><div id="qiblaNeedle" hidden><i></i></div></div></div><h3 id="qiblaResult"></h3><p id="placeName"></p><p id="qiblaRange" class="muted"></p>'+
   '<button id="liveNorth" class="btn">'+uiIcon('qibla')+' بوصلة الجهاز</button><p id="headingInfo" class="muted" role="status"></p></div>'+
   '<div class="qibla-fields"><div class="geo-bar"><button class="btn primary" id="qiblaGPS">'+uiIcon('location')+' موقعي الحالي</button><button class="btn small" id="stopQibla" hidden>إيقاف التحديث</button><small id="qiblaStatus" role="status"></small></div>'+
   '<p class="muted">يحدّث موقعك القبلة والمواقيت مع تنقّلك ما دامت الصفحة مفتوحة. لتجربة مكان آخر هنا فقط، اختره من الدليل.</p>'+
   SaudiLocation.picker('qiblaCity')+'<button class="btn" id="cityBearing">عرض اتجاه المدينة</button>'+
   '<details><summary>تحديد نقطة بالإحداثيات</summary><form id="coords"><label>خط العرض<input class="input" name="lat" id="qiblaLat" type="number" required min="-90" max="90" step="any"></label><label>خط الطول<input class="input" type="number" name="lon" required min="-180" max="180" step="any"></label><button id="qiblaManual" class="btn">حساب الاتجاه</button></form></details>'+
   '<details open><summary>كيف أحدد الاتجاه؟</summary><p class="muted">في الرسم الثابت، طابق أعلى الدائرة مع الشمال الجغرافي. الزاوية مع عقارب الساعة. على الهاتف ضع الجهاز أفقيًا بعيدًا عن المعادن وحرّكه على شكل ٨ للمعايرة.</p>'+
   '<label><input type="checkbox" id="magnetic" checked> تصحيح الشمال المغناطيسي</label><p id="magNote" class="muted"></p></details></div></div></section>';
  const needle=el('qiblaNeedle'),dial=el('northDial'),status=el('qiblaStatus'),info=el('headingInfo'),live=el('liveNorth'),mag=el('magnetic');
  let preview=false,active=false,timer,headingValue=null,angle,offset=null;
  const picker=SaudiLocation.bind('qiblaCity',manual);
  function show(lat,lon,label,accuracy=0,cityOnly=false){
   angle=bearing(lat,lon);
   const metres=SaudiLocation.distance(lat,lon,21.422487,39.826206);
   const blocked=metres<30||accuracy>metres*.17||cityOnly&&metres<10000;
   needle.hidden=blocked;live.disabled=blocked;if(blocked)stopCompass();
   needle.style.transform='rotate('+angle+'deg)';
   const point=['الشمال','الشمال الشرقي','الشرق','الجنوب الشرقي','الجنوب','الجنوب الغربي','الغرب','الشمال الغربي'][Math.round(angle/45)%8];
   el('qiblaResult').textContent=blocked?(metres<30?'بجوار الكعبة · اتّبع العلامات المحلية':'يلزم تحديد موقع أدق'):(angle%360).toLocaleString('ar-SA',{maximumFractionDigits:1})+'° · '+point;
   el('placeName').textContent=label;
   el('qiblaRange').textContent=blocked?'لا تكفي نقطة المدينة أو دقة الموقع لتحديد الاتجاه هنا.':(metres>=1000?n(Math.round(metres/1000))+' كم':n(Math.round(metres))+' م')+' تقريبًا إلى الكعبة'+(accuracy>500?' · دقة الموقع منخفضة':'');
   el('coords').elements.lat.value=lat;el('coords').elements.lon.value=lon;
   offset=SaudiLocation.declination(lat,lon);
   mag.disabled=offset===null;
   el('magNote').textContent=offset===null?'التصحيح غير متاح لهذا المكان أو التاريخ. استخدم الشمال الجغرافي.':'الانحراف المحلي '+Math.abs(offset).toFixed(1)+'° '+(offset>=0?'شرقًا':'غربًا')+' وفق WMM2025. ألغِ التصحيح إذا كان الحساس يعطي الشمال الجغرافي.';
  }
  function manual(place){
   if(!place){status.textContent='اختر موقعًا من نتائج البحث.';return}
   preview=true;picker.set(place);show(place.lat,place.lon,place.name+' · تقدير من مركز المدينة',0,true);
   status.textContent='معاينة للقبلة فقط. للعودة اضغط «موقعي الحالي».';
  }
  el('cityBearing').onclick=()=>manual(picker.get());
  el('coords').onsubmit=e=>{e.preventDefault();preview=true;picker.set(null);show(e.target.elements.lat.valueAsNumber,e.target.elements.lon.valueAsNumber,'الإحداثيات المحددة');status.textContent='معاينة بالإحداثيات'};
  const place=PrayerView.placeFor(p);picker.set(place);
  if(p.city&&place)show(place.lat,place.lon,place.name+' · تقدير من مركز المدينة',0,true);
  else if(Number.isFinite(p.lat))show(p.lat,p.lon,(p.label||'')+' · آخر موقع محفوظ',80);
  el('qiblaGPS').onclick=()=>{preview=false;picker.set(null);SaudiLocation.start()};
  el('stopQibla').onclick=()=>{PrayerView.stopTracking();status.textContent='تم إيقاف التحديث التلقائي.'};
  SaudiLocation.listen((fix,message,running)=>{
   el('stopQibla').hidden=!running&&!PrayerView.currentPreference().auto;
   if(preview)return;
   status.textContent=message;
   if(fix){
    if(!picker.editing())picker.set(fix.place);
    show(fix.lat,fix.lon,'موقع الجهاز'+(fix.place?' · '+fix.place.name:''),fix.accuracy);
   }
  });
  function heading(e){
   if(!active)return;
   const apple=Number.isFinite(e.webkitCompassHeading);
   if(!apple&&(!(e.absolute||e.type==='deviceorientationabsolute')||!Number.isFinite(e.alpha)))return;
   if(Math.abs(e.beta)>40||Math.abs(e.gamma)>40||apple&&(e.webkitCompassAccuracy<0||e.webkitCompassAccuracy>25)){
    dial.style.transform='';headingValue=null;info.textContent='رسم ثابت · ضع الجهاز أفقيًا وأعد معايرة البوصلة.';return;
   }
   clearTimeout(timer);
   const rotation=screen.orientation?.angle??window.orientation??0;
   const dir=((apple?e.webkitCompassHeading:360-e.alpha)+rotation+(mag.checked&&offset!==null?offset:0)+360)%360;
   headingValue=headingValue===null?dir:(headingValue+.32*delta(dir,headingValue)+360)%360;
   dial.style.transform='rotate('+(-headingValue)+'deg)';
   const diff=delta(angle,headingValue);
   info.textContent=Math.abs(diff)<4?'أعلى الجهاز باتجاه القبلة تقريبًا':('استدر '+(diff>0?'يمينًا':'يسارًا')+' نحو '+n(Math.round(Math.abs(diff)))+'°');
   timer=setTimeout(fallback,6500);
  }
  const fallback=()=>{stopCompass();info.textContent='لم تصل قراءة مستقرة. استخدم الرسم الثابت من الشمال.'};
  stopCompass=()=>{
   active=false;headingValue=null;clearTimeout(timer);
   for(const k of ['deviceorientationabsolute','deviceorientation'])window.removeEventListener(k,heading);
   dial.style.transform='';info.textContent='';live.textContent='بوصلة الجهاز';
  };
  mag.onchange=()=>{headingValue=null};
  live.onclick=async()=>{
   if(active){stopCompass();return}
   try{
    if(!window.DeviceOrientationEvent)throw Error();
    if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission(true)!=='granted')throw Error();
    if(!live.isConnected||live.disabled)return;
    active=true;live.textContent='العودة للرسم الثابت';info.textContent='بانتظار قراءة البوصلة…';
    for(const k of ['deviceorientationabsolute','deviceorientation'])window.addEventListener(k,heading);
    timer=setTimeout(fallback,6000);
   }catch{fallback()}
  };
 }
 return {plan,inline,advance,qibla,bearing,leave:()=>stopCompass()};
})();
