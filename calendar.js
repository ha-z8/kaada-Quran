'use strict';
const CalendarView=(()=>{
 const zone='Asia/Riyadh', ar='ar-SA-u-nu-arab', en='en-GB-u-ca-gregory-nu-latn';
 const dateFormat=new Intl.DateTimeFormat(en,{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
 const gregFull=new Intl.DateTimeFormat(ar,{calendar:'gregory',timeZone:zone,weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const hijFull=new Intl.DateTimeFormat(ar,{calendar:'islamic-umalqura',timeZone:zone,day:'numeric',month:'long',year:'numeric'});
 const hijParts=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'});
 const hijMonth=new Intl.DateTimeFormat(ar,{calendar:'islamic-umalqura',timeZone:zone,month:'long'});
 const gregMonth=new Intl.DateTimeFormat(ar,{calendar:'gregory',timeZone:zone,month:'long'});
 const todayKey=()=>dateFormat.format(new Date()).replaceAll('/','-');
 const key=d=>dateFormat.format(d).replaceAll('/','-');
 function fromKey(k){const [d,m,y]=k.split('-').map(Number);return new Date(Date.UTC(y,m-1,d,12))}
 function hp(d){const p=hijParts.formatToParts(d);return Object.fromEntries(p.filter(x=>['year','month','day'].includes(x.type)).map(x=>[x.type,Number(x.value)]))}
 const plus=(d,n)=>new Date(d.getTime()+n*86400000);
 const monthStart=d=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12));
 const n=v=>Number(v).toLocaleString('ar-SA');
 let current=null,selected=null,open=false,kind='gregory',year=0,mount=null;
 function formatBoth(d=new Date()){return {hijri:hijFull.format(d),gregorian:gregFull.format(d)}}
 function clock(){const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).formatToParts(new Date());const a=document.getElementById('siteClock'),b=document.getElementById('siteClockPeriod');const dates=formatBoth(),h=document.getElementById('siteHijri'),g=document.getElementById('siteGregorian'),home=document.getElementById('homeDateLine');if(h)h.textContent=dates.hijri;if(g)g.textContent=dates.gregorian;if(home)home.textContent=dates.hijri+' · '+dates.gregorian;if(a)a.textContent=parts.filter(x=>['hour','minute','literal'].includes(x.type)).map(x=>x.value).join('').trim();if(b)b.textContent=(parts.find(x=>x.type==='dayPeriod')?.value==='AM'?'ص':'م');if(current&&todayKey()!==current){const previous=current;current=todayKey();if(selected===previous){selected=current;PrayerView.selectDate(current)}if(mount?.isConnected)draw()}}
 function groupDates(){const start=kind==='gregory'?new Date(Date.UTC(year,0,1,12)):new Date(Date.UTC(Math.round((year-1)*.970224+622)-1,0,1,12));const groups=new Map();const limit=kind==='gregory'?366:1200;for(let i=0;i<limit;i++){const d=plus(start,i),h=hp(d);if(kind==='gregory'&&d.getUTCFullYear()!==year)continue;if(kind==='islamic'&&h.year!==year)continue;const m=kind==='gregory'?d.getUTCMonth()+1:h.month;const label=(kind==='gregory'?gregMonth:hijMonth).format(d);if(!groups.has(m))groups.set(m,{label,dates:[]});groups.get(m).dates.push(d)}return [...groups.values()]}
 function month(group,mini=false){const days=['ح','ن','ث','ر','خ','ج','س'];const first=group.dates[0].getUTCDay();return '<section class="calendar-month"><h4>'+group.label+'</h4><div class="calendar-days">'+days.map(x=>'<span class="week-label">'+x+'</span>').join('')+Array.from({length:first},()=>'<span></span>').join('')+group.dates.map(d=>{const k=key(d),h=hp(d),g=d.getUTCDate();return '<button type="button" data-cal-date="'+k+'" class="calendar-day'+(k===current?' is-today':'')+(k===selected?' is-selected':'')+'" aria-label="'+gregFull.format(d)+'، '+hijFull.format(d)+'" aria-pressed="'+(k===selected)+'"><b>'+n(kind==='islamic'&&!mini?h.day:g)+'</b><small>'+n(kind==='islamic'&&!mini?g:h.day)+'</small></button>'}).join('')+'</div></section>'}
 function draw(){
  if(!mount?.isConnected)return;
  const sel=fromKey(selected),start=plus(sel,-sel.getUTCDay());
  const week=Array.from({length:7},(_,i)=>{
   const d=plus(start,i),k=key(d);
   return '<button class="calendar-day'+(k===current?' is-today':'')+(k===selected?' is-selected':'')+'" data-cal-date="'+k+'" aria-label="'+hijFull.format(d)+'، '+gregFull.format(d)+'" aria-pressed="'+(k===selected)+'"><span>'+['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'][i]+'</span><b>'+n(hp(d).day)+'</b><small>'+n(d.getUTCDate())+'</small></button>';
  }).join('');
  const arrow=(step,unit)=>'<button class="btn small" data-shift="'+step+'" aria-label="'+unit+(step<0?' السابق':' التالي')+(unit==='السنة'?'ة':'')+'">'+(step<0?'→':'←')+'</button>';
  const annual=open?'<div class="calendar-yearbar"><div class="calendar-switch"><button class="btn '+(kind==='gregory'?'primary':'')+'" data-cal-kind="gregory">ميلادي</button><button class="btn '+(kind==='islamic'?'primary':'')+'" data-cal-kind="islamic">هجري</button></div>'+arrow(-1,'السنة')+'<strong>'+n(year)+'</strong>'+arrow(1,'السنة')+'</div><div class="annual-grid">'+groupDates().map(g=>month(g)).join('')+'</div>':'';
  mount.innerHTML='<section class="calendar-panel date-browser"><div class="week-nav"><div><small>'+(selected===current?'اليوم':'مواقيت اليوم المختار')+'</small><h2>'+hijFull.format(sel)+'</h2><span>'+gregFull.format(sel)+'</span></div><div class="chips">'+(selected!==current||open?'<button class="btn small" data-cal-today>اليوم</button>':'')+'<button class="btn small" data-cal-toggle aria-expanded="'+open+'">'+uiIcon('plan')+(open?' الأسبوع':' السنة')+'</button></div></div>'+
  (open?annual:'<div class="week-row">'+week+'</div><div class="week-nav">'+arrow(-1,'الأسبوع')+'<small>الهجري في الأعلى · الميلادي في الأسفل</small>'+arrow(1,'الأسبوع')+'</div>')+
  '<small class="date-help">تقويم أم القرى · قد يختلف التاريخ عند ثبوت رؤية الهلال</small></section>';
 }
 function render(id){
  mount=document.getElementById(id);if(!mount)return;
  current=todayKey();selected=current;kind='gregory';open=false;
  const syncYear=()=>{year=kind==='gregory'?fromKey(selected).getUTCFullYear():hp(fromKey(selected)).year};
  syncYear();draw();
  mount.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-cal-toggle')){open=!open;syncYear()}
   else if(b.dataset.calKind){kind=b.dataset.calKind;syncYear()}
   else if(open&&b.dataset.shift){year+=Number(b.dataset.shift)}
   else{
    selected=b.hasAttribute('data-cal-today')?current:b.dataset.calDate||key(plus(fromKey(selected),7*Number(b.dataset.shift)));
    open=false;syncYear();PrayerView.selectDate(selected);
   }
   draw();
   if(b.dataset.calDate||b.hasAttribute('data-cal-today'))document.getElementById('homePrayer')?.scrollIntoView({block:'nearest'});
  };
 }
 document.addEventListener('DOMContentLoaded',()=>{clock();setInterval(clock,1000)});
 return {render,todayKey,formatBoth}
})();
