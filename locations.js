// NOAA/BGS WMM2025, 1 degree spacing from 15 N, 34 E. Hundredths of degrees east, 2025 and 2030.
const MAGNETIC_GRID=[[346,338,330,319,308,295,281,266,251,235,219,202,185,169,153,137,121,106,92,78,65,53,41,354,347,339,329,318,306,292,278,263,248,232,216,199,183,167,152,137,122,108,94,82,70,58,362,356,348,338,328,316,303,289,275,260,245,229,213,197,182,167,152,137,124,110,98,86,75,370,364,357,348,337,326,314,301,287,272,257,242,227,211,196,181,167,153,139,126,114,103,92,378,373,365,357,347,336,324,312,298,284,270,255,240,225,211,196,182,168,155,142,130,119,108,386,381,374,366,357,346,335,323,310,296,282,268,253,239,225,211,197,184,171,158,147,135,125,394,389,383,375,366,356,345,334,321,308,295,281,267,253,239,225,212,199,187,175,163,152,142,402,397,391,384,376,366,356,345,333,320,307,294,281,267,254,240,227,215,203,191,180,169,159,410,406,400,393,385,377,367,356,344,333,320,307,294,281,268,256,243,231,219,208,197,186,176,418,414,409,403,395,387,378,367,357,345,333,321,309,296,284,271,259,247,236,225,214,204,194,427,423,418,413,406,398,389,379,369,358,347,335,323,311,299,287,276,264,253,242,232,222,213,435,432,428,423,416,409,401,391,382,371,361,350,338,327,315,304,293,282,271,261,251,241,232,444,442,438,433,427,420,413,404,395,385,375,365,354,343,332,321,310,300,290,280,270,261,252,454,452,448,444,439,432,425,417,409,400,390,380,370,360,349,339,329,319,309,299,290,281,272,464,462,459,455,450,445,438,431,423,415,406,397,387,377,368,358,348,338,329,320,311,302,294,474,473,470,467,463,458,452,445,438,430,422,414,405,396,387,377,368,359,350,341,333,325,317,485,484,482,480,476,472,467,461,454,447,440,432,423,415,406,398,389,381,372,364,356,348,340,497,496,495,493,490,486,482,477,471,464,458,450,443,435,427,419,411,403,395,388,380,372,365,509,509,508,507,505,502,498,494,488,483,477,470,464,457,449,442,435,427,420,413,405,398,391],[345,336,326,314,301,287,272,256,240,224,207,191,174,158,142,127,112,98,85,72,60,49,39,354,346,336,324,312,298,284,269,253,237,221,205,189,173,158,143,128,115,102,89,78,67,56,363,355,345,334,322,309,296,281,266,251,235,219,204,188,173,158,144,131,118,106,94,84,74,372,364,355,344,333,320,307,293,278,263,248,233,218,203,188,174,160,147,134,122,111,101,91,380,373,364,354,343,331,318,305,291,276,261,247,232,217,203,189,176,163,151,139,128,118,108,389,382,374,364,353,342,329,316,303,289,275,260,246,232,218,204,191,179,167,155,145,134,125,397,391,383,374,364,353,341,328,315,302,288,274,260,246,233,220,207,195,183,172,162,152,142,406,400,392,384,374,363,352,340,327,314,301,288,274,261,248,235,223,211,200,189,179,169,160,415,409,402,394,384,374,363,352,340,327,315,302,289,276,263,251,239,228,217,206,196,187,178,423,418,411,404,395,385,375,364,353,341,328,316,304,291,279,267,256,245,234,224,214,205,196,432,427,421,414,406,397,387,377,366,354,343,331,319,307,295,284,273,262,252,242,232,223,215,442,437,431,425,417,409,399,390,379,368,357,346,335,323,312,301,290,280,270,260,251,243,234,451,447,442,436,429,421,412,403,393,383,372,362,351,340,329,319,309,299,289,280,271,263,255,461,458,453,447,441,433,425,417,408,398,388,378,368,358,347,337,328,318,309,300,292,283,276,472,469,464,459,453,447,439,431,423,414,404,395,385,376,366,357,347,338,330,321,313,305,298,483,480,476,472,467,461,454,446,439,430,422,413,404,395,386,377,368,360,351,343,335,328,320,494,492,489,485,481,475,469,462,455,448,440,431,423,415,406,398,390,382,374,366,359,352,345,506,505,503,499,495,490,485,479,473,466,459,451,443,436,428,420,413,405,398,390,383,376,370,519,518,517,514,511,507,502,497,491,485,478,472,465,458,451,444,436,429,423,416,409,403,396]];
const SaudiLocation=(()=>{
 const {regions,rows}=SaudiData,rad=Math.PI/180;
 const key=s=>s.trim().replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ـً-ْ\s]/g,'');
 const places=rows.map(([id,region,name,lat,lon,level=0,alias=''])=>({id,region,name,lat,lon,level,alias,keys:[key(name),key(alias)].filter(Boolean)}));
 function distance(lat,lon,a,b){
  const h=Math.sin((lat-a)*rad/2)**2+Math.cos(lat*rad)*Math.cos(a*rad)*Math.sin((lon-b)*rad/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)));
 }
 function nearest(lat,lon){
  let best=null,metres=30000;
  for(const p of places){
   if(Math.abs(p.lat-lat)>.28||Math.abs(p.lon-lon)>.34)continue;
   const d=distance(lat,lon,p.lat,p.lon);
   if(d<metres){best=p;metres=d}
  }
  // Directory points can be neighbourhoods inside a large city. Prefer the urban
  // centre there, but never displace another administrative centre or an exact fix.
  if(best&&!best.level&&metres>250){
   const city=places.find(p=>p.region===best.region&&p.level===2);
   if(city&&[3,6,14].includes(city.id)&&distance(lat,lon,city.lat,city.lon)<8500)return city;
  }
  return best;
 }
 function declination(lat,lon,date=new Date()){
  const y=date.getUTCFullYear(),t=(y-2025+(date-Date.UTC(y,0,1))/(Date.UTC(y+1,0,1)-Date.UTC(y,0,1)))/5;
  if(t<0||t>1||lat<15||lat>33||lon<34||lon>56)return null;
  const row=Math.min(32,Math.floor(lat)),col=Math.min(55,Math.floor(lon)),i=(row-15)*23+col-34,x=lon-col,f=lat-row;
  const value=g=>(g[i]*(1-x)+g[i+1]*x)*(1-f)+(g[i+23]*(1-x)+g[i+24]*x)*f;
  return (value(MAGNETIC_GRID[0])*(1-t)+value(MAGNETIC_GRID[1])*t)/100;
 }
 function find(name,region=0){
  const k=key(name||''),matches=places.filter(p=>(!region||p.region===region)&&p.keys.includes(k));
  return matches.length===1||matches[0]?.level&&!matches[1]?.level?matches[0]:null;
 }
 function picker(id){
  return '<div class="place-picker"><label>المنطقة<select class="input" id="'+id+'Region"><option value="">كل المناطق</option>'+regions.slice(1).map((r,i)=>'<option value="'+(i+1)+'">'+r+'</option>').join('')+'</select></label><label>المدينة أو المحافظة<input type="search" class="input" autocomplete="off" id="'+id+'" placeholder="ابحث بالاسم" maxlength="80"></label><div class="place-results" hidden></div></div>';
 }
 function bind(id,onSelect){
  const input=document.getElementById(id),reg=document.getElementById(id+'Region'),list=input.parentNode.nextElementSibling;
  let selected,limit=24,editing=false,filtered=false;
  function set(p){
   selected=p;input.value=p?.name||'';if(!p)filtered=false;reg.value=p?.region||'';list.hidden=true;editing=false;
  }
  function draw(){
   const term=key(input.value),all=places.filter(p=>(!reg.value||p.region===+reg.value)&&p.keys.some(k=>k.includes(term)));
   if(term)all.sort((a,b)=>Number(b.keys.includes(term))-Number(a.keys.includes(term))||Number(b.keys.some(k=>k.startsWith(term)))-Number(a.keys.some(k=>k.startsWith(term))));
   list.replaceChildren();list.hidden=false;
   if(!all.length)list.textContent='لا توجد نتائج. جرّب البحث في كل المناطق.';
   for(const p of all.slice(0,limit)){
    const btn=document.createElement('button'),hint=document.createElement('small');btn.type='button';
    btn.textContent=p.name+(p.alias?' · '+p.alias:'');
    hint.textContent=regions[p.region]+(p.level===2?' · مقر المنطقة':p.level?' · محافظة':' · '+p.lat.toFixed(3)+'° / '+p.lon.toFixed(3)+'°');
    btn.append(hint);btn.onclick=()=>{set(p);onSelect?.(p)};list.append(btn);
   }
   if(all.length>limit){const more=document.createElement('button');more.type='button';more.textContent='عرض المزيد';more.onclick=()=>{const top=list.scrollTop;limit+=24;draw();list.scrollTop=top};list.append(more)}
  }
  input.oninput=()=>{if(!filtered)reg.value='';editing=true;selected=null;limit=24;draw()};
  input.onfocus=()=>{input.select();draw()};
  reg.onchange=()=>{filtered=Boolean(reg.value);input.value='';input.oninput()};
  input.onkeydown=e=>{if(e.key==='Escape')list.hidden=true;if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus()}};
  input.closest('.place-picker').onfocusout=e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))list.hidden=true};
  return {set,get:()=>selected||find(input.value,+reg.value),editing:()=>editing};
 }
 let watch=null,seq=0,fix=null,listener=null,message='';
 function notify(s){message=s;listener?.(fix,s,watch!==null)}
 function clear(){++seq;if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null}
 function stop(){clear();fix=null;notify('')}
 function start(){
  clear();fix=null;
  if(!window.isSecureContext||!navigator.geolocation){notify('خدمة الموقع غير متاحة. اختر المدينة يدويًا.');return}
  const token=seq;
  try{
   watch=navigator.geolocation.watchPosition(({coords:c})=>{
    if(token!==seq||!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude))return;
    const lat=c.latitude,lon=c.longitude,accuracy=c.accuracy,place=nearest(lat,lon);
    fix={lat,lon,accuracy,place};
    PrayerView.onFix(fix);
    notify('تلقائي · '+(place?'بالقرب من '+place.name+' · '+regions[place.region]:'موقع الجهاز')+' · دقة الموقع نحو '+Math.ceil(accuracy).toLocaleString('ar-SA')+' م');
   },e=>{
    if(token!==seq)return;
    if(e.code===1){clear();fix=null;notify('إذن الموقع مغلق. اسمح به في المتصفح والنظام أو اختر المدينة يدويًا.')}
    else notify('تعذّر تحديث الموقع. نعرض آخر اختيار حتى تصل قراءة جديدة. تحقق من خدمات الموقع أو اختر المدينة يدويًا.');
   },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
   notify('جارٍ تحديد موقعك…');
  }catch{clear();notify('تعذّر تشغيل خدمات الموقع. اختر المدينة يدويًا.')}
 }
 async function resume(){
  const id=seq;
  if(watch!==null||!PrayerView.currentPreference().auto)return;
  try{const permission=await navigator.permissions?.query({name:'geolocation'});
   if(seq===id&&permission?.state==='granted'&&!document.hidden)start();
  }catch{}
 }
 window.addEventListener('pagehide',clear);
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
 function listen(fn){listener=fn;if(fn)notify(message)}
 return {picker,bind,find,nearest,distance,declination,regions,start,stop,resume,listen,byId:id=>places.find(p=>p.id===id)};
})();
