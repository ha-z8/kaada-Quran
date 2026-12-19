'use strict';
window.AudioEngine=(()=>{
const BASE='https://cdn.islamic.network/quran/audio/';
const STORE='wird-audio-v5';
const RECITERS=[
  {
    "id": "ar.sudais",
    "name": "عبدالرحمن السديس",
    "rate": 192,
    "folder": "Abdurrahmaan_As-Sudais_192kbps",
    "type": "ayah"
  },
  {
    "id": "ar.alafasy",
    "name": "مشاري راشد العفاسي",
    "rate": 128,
    "folder": "Alafasy_128kbps",
    "type": "ayah"
  },
  {
    "id": "ar.shuraim",
    "name": "سعود الشريم",
    "rate": 128,
    "folder": "Saood_ash-Shuraym_128kbps",
    "type": "ayah"
  },
  {
    "id": "ar.ajamy",
    "name": "أحمد العجمي",
    "rate": 128,
    "folder": "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net",
    "type": "ayah"
  },
  {
    "id": "ar.hudhaify",
    "name": "علي الحذيفي",
    "rate": 128,
    "folder": "Hudhaify_128kbps",
    "type": "ayah"
  },
  {
    "id": "ar.muhammadayoub",
    "name": "محمد أيوب",
    "rate": 128,
    "folder": "Muhammad_Ayyoub_128kbps",
    "type": "ayah"
  },
  {
    "id": "ar.muhammadjibreel",
    "name": "محمد جبريل",
    "rate": 128,
    "folder": "Muhammad_Jibreel_128kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-92",
    "name": "ياسر الدوسري",
    "rate": 128,
    "folder": "Yasser_Ad-Dussary_128kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-102",
    "name": "ماهر المعيقلي",
    "rate": 128,
    "folder": "MaherAlMuaiqly128kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-30",
    "name": "سعد الغامدي",
    "rate": 40,
    "folder": "Ghamadi_40kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-86",
    "name": "ناصر القطامي",
    "rate": 128,
    "folder": "Nasser_Alqatami_128kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-62",
    "name": "عبدالله الجهني",
    "rate": 128,
    "folder": "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
    "type": "ayah"
  },
  {
    "id": "mp3quran-76",
    "name": "علي جابر",
    "rate": 64,
    "folder": "Ali_Jaber_64kbps",
    "type": "ayah"
  }
];
const EXTRA_ALLOW=new Set(["mp3quran-20","mp3quran-217","mp3quran-221","mp3quran-107","mp3quran-137","mp3quran-21136","mp3quran-243","mp3quran-254"]);
const CLIP_RECITERS={"mp3quran-107":"muhammad-luhaidan","mp3quran-21136":"abdullah-qarafi","mp3quran-254":"badr-turki","mp3quran-20":"khalid-jalil","mp3quran-137":"ahmad-humaid","mp3quran-217":"bandar-baleela","mp3quran-221":"raad-kurdi","mp3quran-243":"abdullah-mousa"};
const escapeName=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function allowedServer(value){try{const url=new URL(value);return url.origin==='https://cdn.mp3quran.net'&&!url.username&&!url.password&&!url.search&&!url.hash&&/^\/audio\/[a-z0-9-]+\/r\d+\/$/.test(url.pathname)}catch{return false}}
function setExtras(list){
 if(!Array.isArray(list))return;
 for(const raw of list){
  if(!raw||!EXTRA_ALLOW.has(raw.id)||!/^mp3quran-\d+$/.test(raw.id)||!allowedServer(raw.server)||!Array.isArray(raw.chapters))continue;
  if(RECITERS.some(r=>r.id===raw.id))continue;
  RECITERS.push({id:raw.id,name:typeof raw.name==='string'&&raw.name.trim()&&raw.name.length<=100?raw.name.trim():'قارئ',type:CLIP_RECITERS[raw.id]?'clip':'surah',clip:CLIP_RECITERS[raw.id],server:raw.server,chapters:raw.chapters.filter(n=>Number.isInteger(n)&&n>=1&&n<=114)});
 }
}
const surahURL=(r,n)=>r?.type==='surah'&&r.chapters.includes(Number(n))?r.server+String(n).padStart(3,'0')+'.mp3':null;
const readAudio=(name,fallback)=>{try{const raw=localStorage.getItem('wird6:'+name);if(raw===null)return fallback;const n=Number(raw);return Number.isFinite(n)&&n>=0?n:fallback}catch{return fallback}};
let current=-1,mode='one',token=0,blobUrl=null,downloading=false,cancel=false,speed=Math.max(.5,Math.min(2,readAudio('speed',1))),repeat=Math.min(20,Math.trunc(readAudio('repeat',1))),volume=Math.min(1,readAudio('volume',1)),repeatDone=0;
const el=id=>document.getElementById(id);
const settings=()=>window.W;
const original=()=>RECITERS.find(r=>r.id===settings()?.state.reciter)||RECITERS[0];
let fullRecording=false;
function reciter(){
 const r=original();
 return fullRecording&&r.clip?{...r,type:'surah'}:r;
}
function recordingControl(){
 const r=original();
 if(!r.clip)return '';
 return '<label for="recordingType">نوع التسجيل</label><select id="recordingType"><option value="clip">آية بآية</option><option value="surah" '+(fullRecording?'selected':'')+'>تسجيل السورة كاملًا</option></select>';
}
function switchRecording(full){
 if(current>=0)stop();
 fullRecording=full;
 settings().render();
 if(!el('verseDrawer').hidden)settings().updateDrawerAudio();
}
async function clipResponse(url,signal,stale){
 for(let i=0;i<5;i++){
  if(stale?.()||signal?.aborted)throw Error('cancel');
  const timeout=AbortSignal.timeout(18000);
  const r=await fetch(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout});
  if(r.status!==202&&r.status!==503)return r;
  if(i<4)await new Promise(resolve=>setTimeout(resolve,Math.min(5000,Math.max(1200,1000*Number(r.headers.get('Retry-After')||2)))));
 }
 throw Error('pending');
}
function offerWholeSurah(v){
 const b=document.createElement('button');b.className='recording-fallback';b.textContent='تشغيل السورة كاملة من البداية';
 b.onclick=()=>{switchRecording(true);start(v.s,1,'surah')};
 el('dockStatus').append(' ',b);
}
const localFile=(r,v)=>'./offline-audio/'+r.folder+'/'+String(v.s).padStart(3,'0')+String(v.id).padStart(3,'0')+'.mp3';
const fileURL=(r,v,rate=r.rate)=>r.type==='clip'?'https://api.mp3quran.net/v4/recitations/'+r.clip+'/r1/surahs/'+v.s+'/clip?ayah='+v.id:r.folder?'https://everyayah.com/data/'+r.folder+'/'+String(v.s).padStart(3,'0')+String(v.id).padStart(3,'0')+'.mp3':BASE+rate+'/'+r.id+'/'+v.global+'.mp3';
const opts=()=>RECITERS.map(r=>'<option value="'+r.id+'" '+(reciter().id===r.id?'selected':'')+'>'+escapeName(r.name)+(r.type==='surah'?' — سورة كاملة':r.type==='clip'?' — مقاطع الآيات':' — آية بآية')+'</option>').join('');
function revoke(){if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null}}
async function cached(url){if(!('caches'in window))return null;try{const cache=await caches.open(STORE),response=await cache.match(url);if(!response||response.type==='opaque')return null;const b=await response.blob();return b.size>300?URL.createObjectURL(b):null}catch{return null}}
function status(title,desc){el('dockTitle').textContent=title;el('dockStatus').textContent=desc}
async function playAt(index){
 const w=settings(),v=w.state.flat[index];if(!v){stop();return}
 current=index;token++;const request=token,player=el('audioElement');player.pause();player.removeAttribute('src');player.load();revoke();w.followAudio(null);
 el('dock').hidden=false;el('dockReciter').innerHTML=opts();
 status('سورة '+w.state.quran[v.s-1].name+' · الآية '+w.num(v.id),'جارٍ تجهيز التلاوة…');
 const r=reciter();
 if(r.type==='surah'){
  if(mode==='one'||v.id!==1){status('التلاوة المحددة غير متاحة','هذا القارئ متاح بالسورة كاملة فقط');return}
  const url=surahURL(r,v.s);
  if(!url){status('لا توجد هذه السورة بصوت '+r.name,'اختر قارئًا آخر');return}
  const saved=await cached(url);
  if(request!==token){if(saved)URL.revokeObjectURL(saved);return}
  if(saved){blobUrl=saved;player.src=saved;status('سورة '+w.state.quran[v.s-1].name,'السورة محفوظة · متاحة دون إنترنت')}
  else if(!navigator.onLine){status('السورة غير محفوظة','يمكن تنزيلها عند توفر الإنترنت إذا سمح المصدر');return}
  else{player.src=url;status('سورة '+w.state.quran[v.s-1].name,'تلاوة سورة كاملة بصوت '+r.name)}
  player.playbackRate=speed;player.volume=Math.min(1,Math.max(0,volume));
  try{await player.play();if(request===token)iconButton('dockToggle','pause','إيقاف مؤقت')}catch{status('تعذر تشغيل السورة','قد لا يكون هذا التسجيل متاحًا الآن');iconButton('dockToggle','play','تشغيل')}
  return;
 }
 if(r.type==='clip'){
  const url=fileURL(r,v);if(!r.chapters.includes(v.s)){status('السورة غير متاحة','اختر سورة أخرى');return}const saved=await cached(url);if(request!==token){if(saved)URL.revokeObjectURL(saved);return}if(saved){blobUrl=saved;player.src=saved}else{if(!navigator.onLine){
   status('المقطع غير محفوظ','اتصل بالإنترنت لتنزيله');
   try{if(await(await caches.open(STORE)).match(surahURL({...r,type:'surah'},v.s))&&request===token)offerWholeSurah(v)}catch{}
   return
  }try{const res=await clipResponse(url,null,()=>request!==token);if(request!==token)return;if(!res.ok||!/^audio\//i.test(res.headers.get('Content-Type')||''))throw Error('audio');const blob=await res.blob();if(request!==token)return;if(blob.size<300)throw Error('audio');blobUrl=URL.createObjectURL(blob);player.src=blobUrl;try{await (await caches.open(STORE)).put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}))}catch{}}catch{if(request===token){status('تعذر تجهيز الآية','');offerWholeSurah(v)}return}}
  if(request!==token)return;status('سورة '+w.state.quran[v.s-1].name+' · الآية '+w.num(v.id),'مقطع آية · '+r.name);player.playbackRate=speed;player.volume=Math.min(1,Math.max(0,volume));try{await player.play();if(request===token)iconButton('dockToggle','pause','إيقاف مؤقت')}catch{if(request===token)status('اضغط تشغيل','المقطع جاهز')}return;
 }
 const rates=(r.folder?[r.rate]:[r.rate,128,192,64]).filter((x,i,a)=>a.indexOf(x)===i);
 if(window.wirdDesktop&&r.folder&&['ar.sudais','ar.muhammadayoub'].includes(r.id)){
   player.src=localFile(r,v);player.playbackRate=speed;status('سورة '+w.state.quran[v.s-1].name+' · الآية '+w.num(v.id),'حزمة ويندوز المحلية · يعمل دون إنترنت');
   try{await player.play();iconButton('dockToggle','pause','إيقاف مؤقت')}catch{iconButton('dockToggle','play','تشغيل');status('تعذر قراءة التسجيل المحلي','تحقق من اكتمال حزمة الصوت لويندوز')}
   return;
 }

 for(const rate of rates){
  const blob=await cached(fileURL(r,v,rate));
  if(request!==token){if(blob)URL.revokeObjectURL(blob);return}
  if(blob){blobUrl=blob;player.src=blob;status('سورة '+w.state.quran[v.s-1].name+' · الآية '+w.num(v.id),'صوت محفوظ · متاح دون إنترنت');break}
 }
 if(!blobUrl){
  if(!navigator.onLine){status('صوت غير متوفر دون إنترنت','نزّل هذه السورة أولًا بصوت القارئ المحدد');return}
  player.src=fileURL(r,v);status('سورة '+w.state.quran[v.s-1].name+' · الآية '+w.num(v.id),'القارئ '+r.name+' · بث عبر الإنترنت');
 }
 player.playbackRate=speed;player.volume=Math.min(1,Math.max(0,volume));try{await player.play();if(request===token)iconButton('dockToggle','pause','إيقاف مؤقت')}catch{if(request===token){iconButton('dockToggle','play','تشغيل');el('dockStatus').textContent='اضغط ▶ لبدء الاستماع'}}
}
function start(s,a,how){const w=settings();if(!w)return false;const r=reciter();if(r.type==='surah'&&(how==='one'||Number(a)!==1)){w.toast('هذا القارئ لا يدعم تشغيل آية محددة. اختر قارئًا يدعم آية بآية.');return false}if((r.type==='surah'&&!surahURL(r,s))||(r.type==='clip'&&!r.chapters.includes(Number(s)))){w.toast('هذه السورة غير متاحة لهذا القارئ');return false}const index=w.state.flat.findIndex(v=>v.s===Number(s)&&v.id===Number(a));if(index<0)return false;mode=how;repeatDone=0;w.closeDrawer();playAt(index);return true}
function next(delta=1,manual=false){
 if(reciter().type==='surah'){
  const w=settings(),currentTrack=w.state.flat[current];
  if(!currentTrack){stop();return}
  if(!manual&&(repeat===0||repeatDone+1<repeat)){repeatDone++;const player=el('audioElement');player.currentTime=0;player.play().catch(()=>{});return}
  repeatDone=0;
  if(!manual&&mode!=='quran'){stop();return}
  const n=currentTrack.s+delta;
  if(n<1||n>114||!reciter().chapters.includes(n)){stop();return}
  const index=w.state.flat.findIndex(v=>v.s===n&&v.id===1);
  if(index<0){stop();return}
  playAt(index);
  return;
 }
if(!manual&&(repeat===0||repeatDone+1<repeat)){repeatDone++;const a=el('audioElement');a.currentTime=0;a.play().catch(()=>{});return}repeatDone=0;const w=settings(),v=w.state.flat[current],n=w.state.flat[current+delta];if(!n||!v||(!manual&&(mode==='one'||mode==='surah'&&n.s!==v.s))){stop();return}playAt(current+delta);}
function stop(){settings()?.followAudio(null);token++;repeatDone=0;current=-1;el('audioElement').pause();el('audioElement').removeAttribute('src');el('audioElement').load();revoke();el('dock').hidden=true}
function changeReciter(id){if(!RECITERS.some(r=>r.id===id))return;const w=settings();fullRecording=false;w.state.reciter=id;w.save('reciter',id);if(current>=0)stop();w.render();if(!el('verseDrawer').hidden)w.updateDrawerAudio()}
async function download(s){
 if(downloading||bulkJob)return;
 const w=settings(),r=reciter(),tracks=w.state.flat.filter(v=>v.s===Number(s));
 if(r.chapters&&!r.chapters.includes(+s)){w.toast('هذه السورة غير متاحة لهذا القارئ');return}
 if(r.type==='surah'){
  const url=surahURL(r,s),label=el('downloadStatus'),button=el('downloadSurah');
  if(!url){w.toast('التسجيل غير متاح لهذه السورة');return}
  if(!navigator.onLine){w.toast('يتطلب التنزيل الاتصال بالإنترنت');return}
  if(!('caches'in window)){w.toast('المتصفح لا يدعم حفظ الصوت');return}
  try{
   downloading=true;bulkButtons();if(button)button.disabled=true;
   if(label)label.textContent='جارٍ تنزيل سورة '+w.state.quran[Number(s)-1].name+' بصوت '+r.name+'…';
   const cache=await caches.open(STORE);
   if(!(await cache.match(url))){
    const response=await fetch(url,{mode:'cors',signal:AbortSignal.timeout(120000)});
    if(!response.ok||response.type==='opaque'||!/^audio\//i.test(response.headers.get('content-type')||''))throw Error('تعذر حفظ الملف');
    const blob=await response.blob();
    if(blob.size<10000)throw Error('ملف صوتي غير صالح');
    await cache.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));
   }
   if(label)label.textContent='✓ تم حفظ السورة كاملة للاستماع دون إنترنت.';
   const bar=el('downloadProgress');if(bar)bar.style.width='100%';
  }catch(e){if(label)label.textContent='تعذر حفظ الملف من هذا المصدر. يمكن الاستماع عبر الإنترنت، وقد يمنع المصدر التنزيل في المتصفح.'}
  finally{downloading=false;if(button)button.disabled=false;bulkButtons();refreshBulk()}
  return;
 }

 if(!navigator.onLine){w.toast('التنزيل يحتاج إلى اتصال بالإنترنت');return}
 if(!('caches'in window)){w.toast('التخزين الصوتي غير متاح في المتصفح');return}
 downloading=true;cancel=false;bulkButtons();
 const start=el('downloadSurah'),abort=el('cancelDownload'),label=el('downloadStatus'),bar=el('downloadProgress');
 if(start)start.disabled=true;if(abort)abort.disabled=false;
 let ok=0,errors=0;
 try{
  const cache=await caches.open(STORE);
  for(let i=0;i<tracks.length;i++){
   if(cancel)break;
   const url=fileURL(r,tracks[i]);
   if(await cache.match(url))ok++;
   else {
    try{
     const res=r.type==='clip'?await clipResponse(url,null,()=>cancel):await fetch(url,{mode:'cors',signal:AbortSignal.timeout(30000)});
     if(!res.ok||res.type==='opaque'||!/^audio\//i.test(res.headers.get('Content-Type')||'')||(r.type==='clip'&&(res.status===202||!/^audio\//i.test(res.headers.get('Content-Type')||''))))throw Error('لا يمكن حفظ التسجيل');
     const blob=await res.blob();
     if(blob.size<300)throw Error('ملف غير صالح');
     await cache.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));
     ok++;
    }catch(e){errors++;if(errors>=3){if(label)label.textContent='تعذر تنزيل الملفات من مصدر الصوت. جرّب قارئًا آخر.';break}}
   }
   if(bar)bar.style.width=Math.round(100*(i+1)/tracks.length)+'%';
   if(label)label.textContent='تم حفظ '+w.num(ok)+' من '+w.num(tracks.length)+' آية'+(errors?' · تعذر '+w.num(errors):'');
  }
 }catch(e){if(label)label.textContent='فشل التخزين: '+e.message}
 finally{
  downloading=false;if(start)start.disabled=false;if(abort)abort.disabled=true;bulkButtons();refreshBulk();
  if(cancel&&label)label.textContent='توقف التنزيل، والملفات المحفوظة لم تُحذف.';
  else if(ok===tracks.length&&label)label.textContent='✓ اكتمل حفظ السورة بصوت '+r.name+' دون اتصال.';
 }
}
async function check(s){const w=settings(),r=reciter(),tracks=w.state.flat.filter(v=>v.s===Number(s));
 if(r.type==='surah'){
  const url=surahURL(r,s);let saved=false;
  try{saved=Boolean(url&&await(await caches.open(STORE)).match(url))}catch{}
  const label=el('downloadStatus');if(label)label.textContent=saved?'✓ السورة محفوظة بالكامل':'السورة غير محفوظة على هذا الجهاز';
  return;
 }
let count=0;try{const cache=await caches.open(STORE);for(const v of tracks)if(await cache.match(fileURL(r,v)))count++}catch{}const label=el('downloadStatus');if(label)label.textContent='المحفوظ '+w.num(count)+' من '+w.num(tracks.length)+' آية بصوت '+r.name}
let bulkJob=null,bulkReaders=null,bulkSelected=new Set(),bulkStatus='',bulkVersion=0,bulkResults=[],bulkFileProgress={done:0,total:1};
function urlsFor(r,s){if(r.chapters&&!r.chapters.includes(s))return [];if(r.type==='surah'){const u=surahURL(r,s);return u?[u]:[]}return settings().state.flat.filter(v=>v.s===s).map(v=>fileURL(r,v))}
const chosenReaders=()=>RECITERS.filter(r=>bulkReaders?.has(r.id)).map(r=>r.id===reciter().id?reciter():r);
function bulkMessage(t){bulkStatus=t;const node=el('bulkStatus');if(node)node.textContent=t}
function bulkButtons(){const busy=!!bulkJob||downloading;const a=el('bulkStart'),b=el('bulkCancel');if(a)a.disabled=busy||!bulkSelected.size||!chosenReaders().length;if(b)b.disabled=!bulkJob;for(const id of ['bulkReadersAll','bulkReadersNone','bulkAll','bulkNone']){const node=el(id);if(node)node.disabled=!!bulkJob}for(const node of document.querySelectorAll('[data-bulk-reader]'))node.disabled=!!bulkJob;const single=el('downloadSurah');if(single&&bulkJob)single.disabled=true;}
function renderBulkResults(){const root=el('bulkReaderResults');if(!root)return;root.replaceChildren();for(const row of bulkResults){const item=document.createElement('div');item.className='bulk-reader-result';const title=document.createElement('strong');title.textContent=row.name;const detail=document.createElement('small');detail.textContent='محفوظ '+row.ok+' / '+row.total+' ملف · تعذر '+row.failed+(row.unavailable?' · '+row.unavailable+' سورة غير متاحة':'')+(row.finished?' · انتهى':'');const bar=document.createElement('progress');bar.max=Math.max(1,row.total);bar.value=row.ok;item.append(title,detail,bar);root.append(item)}const bar=el('bulkProgress');if(bar){bar.max=Math.max(1,bulkFileProgress.total);bar.value=bulkFileProgress.done}}
function selectionSummary(){const readers=chosenReaders();let pairs=0,missing=0,files=0;for(const r of readers)for(const s of bulkSelected){const u=urlsFor(r,s);if(u.length){pairs++;files+=u.length}else missing++}const node=el('bulkSelection');if(node)node.textContent=readers.length+' قارئ · '+bulkSelected.size+' سورة محددة · '+pairs+' تلاوة سورة متاحة ('+files+' ملف)'+(missing?' · '+missing+' اختيار غير متاح لبعض القراء':'');bulkButtons()}
async function refreshBulk(){const root=el('bulkList');if(!root)return;const revision=++bulkVersion,readers=chosenReaders();let keys=new Set(),cacheAvailable=true;try{keys=new Set((await(await caches.open(STORE)).keys()).map(x=>x.url))}catch{cacheAvailable=false}if(!root.isConnected||revision!==bulkVersion)return;const q=settings().state.quran,filter=el('bulkFilter')?.value.trim()||'';let complete=0,available=0;
 const perReader=new Map(readers.map(r=>[r.id,{complete:0,available:0}]));
 root.innerHTML=q.map(s=>{let possible=0,saved=0,partial=0;for(const r of readers){const urls=urlsFor(r,s.id);if(!urls.length)continue;possible++;const p=perReader.get(r.id);p.available++;const n=urls.filter(u=>keys.has(u)).length;if(n===urls.length){saved++;p.complete++}else if(n)partial++}if(possible){available++;if(saved===possible&&possible===readers.length)complete++}if(filter&&!s.name.includes(filter)&&String(s.id)!==filter)return '';const label=!readers.length?'اختر القراء أولًا':!possible?'غير متاحة':!cacheAvailable?'تعذر فحص التخزين':readers.length===1?(saved?'محفوظة':partial?'محفوظة جزئيًا':'غير محفوظة'):(saved+' / '+readers.length+' قارئ محفوظ'+(partial?' · '+partial+' جزئي':'')+(possible<readers.length?' · '+(readers.length-possible)+' غير متاح':''));return '<label class="bulk-row"><input type="checkbox" data-bulk-sura="'+s.id+'" '+(bulkSelected.has(s.id)?'checked ':'')+(!possible||bulkJob?'disabled':'')+'><span>سورة '+s.name+'</span><small>'+label+'</small></label>'}).join('');
 const counts=el('bulkCounts');if(counts)counts.textContent=cacheAvailable?'السور المحفوظة لجميع القراء المحددين '+complete+' / '+available+' المتاحة':'تعذر قراءة حالة الملفات المحفوظة';
 for(const r of readers){const node=document.querySelector('[data-reader-saved="'+r.id+'"]'),p=perReader.get(r.id);if(node)node.textContent=cacheAvailable?p.complete+' / '+p.available+' سورة':'غير معروف'}
 root.querySelectorAll('[data-bulk-sura]').forEach(node=>node.onchange=()=>{if(bulkJob)return;const id=Number(node.dataset.bulkSura);if(node.checked)bulkSelected.add(id);else bulkSelected.delete(id);selectionSummary()});selectionSummary()}
function syncReaders(){for(const node of document.querySelectorAll('[data-bulk-reader]'))node.checked=bulkReaders.has(node.dataset.bulkReader);for(const node of document.querySelectorAll('[data-reader-saved]'))node.textContent=bulkReaders.has(node.dataset.readerSaved)?'جارٍ الفحص…':'';const rs=chosenReaders();bulkSelected=new Set([...bulkSelected].filter(s=>rs.some(r=>urlsFor(r,s).length)));selectionSummary();refreshBulk()}
async function bulkDownload(){if(bulkJob||downloading||!bulkSelected.size||!chosenReaders().length)return;if(!navigator.onLine){bulkMessage('اتصل بالإنترنت لاستكمال التنزيل.');return}const ids=[...bulkSelected].sort((a,b)=>a-b),readers=chosenReaders(),groups=readers.map(r=>({r,items:[...new Set(ids.flatMap(s=>urlsFor(r,s)))],unavailable:ids.filter(s=>!urlsFor(r,s).length).length}));const total=groups.reduce((n,g)=>n+g.items.length,0);if(!total){bulkMessage('لا توجد تسجيلات متاحة للاختيارات الحالية.');return}
 bulkJob=new AbortController();const signal=bulkJob.signal;bulkResults=groups.map(g=>({name:g.r.name,total:g.items.length,ok:0,failed:0,unavailable:g.unavailable,finished:false}));bulkFileProgress={done:0,total};let ok=0,failed=0;const unavailable=groups.reduce((n,g)=>n+g.unavailable,0);bulkMessage('جارٍ تجهيز التنزيلات…');bulkButtons();refreshBulk();renderBulkResults();
 try{const c=await caches.open(STORE);for(let i=0;i<groups.length;i++){if(signal.aborted)break;const {r,items}=groups[i],row=bulkResults[i];let consecutive=0;for(const url of items){if(signal.aborted)break;try{if(!await c.match(url)){const res=r.type==='clip'?await clipResponse(url,signal):await fetch(url,{mode:'cors',signal:AbortSignal.any([signal,AbortSignal.timeout(120000)])});if(!res.ok||res.status===202||res.type==='opaque'||!String(res.headers.get('Content-Type')||'').toLowerCase().startsWith('audio/'))throw Error('audio');const blob=await res.blob();if(blob.size<(r.type==='surah'?10000:300))throw Error('audio');await c.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}))}ok++;row.ok++;consecutive=0}catch(e){if(signal.aborted)break;failed++;row.failed++;consecutive++}bulkFileProgress.done++;bulkMessage(r.name+' · إجمالي المحفوظ '+ok+' / '+total+' ملف · تعذر '+failed);renderBulkResults();if(consecutive>=10)break}row.finished=!signal.aborted;renderBulkResults()}
 bulkMessage(signal.aborted?'توقف التنزيل؛ تبقى الملفات السابقة محفوظة.':'حُفظ '+ok+' / '+total+' ملف · المتبقي '+(total-ok)+(unavailable?' · '+unavailable+' تلاوة سورة غير متاحة لدى بعض القراء':'')+'. '+(ok===total?'اكتمل التنزيل للملفات المتاحة.':'أعد المحاولة لاستكمال الملفات غير المحفوظة.'))
 }catch{bulkMessage('تعذر الوصول إلى التخزين الصوتي.')}finally{bulkJob=null;const single=el('downloadSurah');if(single)single.disabled=downloading;bulkButtons();refreshBulk();renderBulkResults();OfflineKit.inventory()}}
function renderBulk(id){const root=el(id);if(!root)return;if(!bulkReaders)bulkReaders=new Set([reciter().id]);root.innerHTML='<section class="bulk-download"><h3>تنزيل التلاوات</h3><p class="muted">حدد القراء، ثم اختر السور مرة واحدة لحفظها بأصواتهم جميعًا.</p><div class="bulk-step"><strong>١. القراء</strong><div class="chips"><button class="btn small" id="bulkReadersAll">تحديد جميع القراء</button><button class="btn small" id="bulkReadersNone">إلغاء التحديد</button></div><div class="bulk-list bulk-reader-list" id="bulkReaderList">'+RECITERS.map(r=>'<label class="bulk-row"><input type="checkbox" data-bulk-reader="'+r.id+'" '+(bulkReaders.has(r.id)?'checked':'')+'><span>'+escapeName(r.name)+'<small class="reader-kind">'+((r.id===reciter().id?reciter():r).type==='surah'?'سورة كاملة':'آية بآية')+'</small></span><small data-reader-saved="'+r.id+'"></small></label>').join('')+'</div></div><div class="bulk-step"><strong>٢. السور</strong><input id="bulkFilter" class="input" type="search" placeholder="ابحث عن سورة"><div class="chips"><button class="btn small" id="bulkAll">تحديد كل السور المتاحة</button><button class="btn small" id="bulkNone">إلغاء التحديد</button></div><p class="muted" id="bulkCounts" role="status"></p><div id="bulkList" class="bulk-list"></div></div><div class="bulk-step"><strong>٣. التنزيل</strong><p class="muted" id="bulkSelection" role="status"></p><div class="chips"><button class="btn primary" id="bulkStart">تنزيل المحدد</button><button class="btn" id="bulkCancel">إيقاف التنزيل</button></div><progress id="bulkProgress" max="1" value="0"></progress><p id="bulkStatus" class="muted" role="status"></p><div id="bulkReaderResults"></div></div></section>';
 root.querySelectorAll('[data-bulk-reader]').forEach(node=>node.onchange=()=>{if(bulkJob)return;const key=node.dataset.bulkReader;if(node.checked)bulkReaders.add(key);else bulkReaders.delete(key);syncReaders()});el('bulkReadersAll').onclick=()=>{if(!bulkJob){bulkReaders=new Set(RECITERS.map(r=>r.id));syncReaders()}};el('bulkReadersNone').onclick=()=>{if(!bulkJob){bulkReaders.clear();syncReaders()}};el('bulkFilter').oninput=refreshBulk;el('bulkAll').onclick=()=>{if(bulkJob)return;const readers=chosenReaders();bulkSelected=new Set(settings().state.quran.filter(s=>readers.some(r=>urlsFor(r,s.id).length)).map(s=>s.id));refreshBulk()};el('bulkNone').onclick=()=>{if(!bulkJob){bulkSelected.clear();refreshBulk()}};el('bulkStart').onclick=bulkDownload;el('bulkCancel').onclick=()=>bulkJob?.abort();el('bulkStatus').textContent=bulkStatus;renderBulkResults();syncReaders()}
function init(){
 document.addEventListener('change',e=>{if(e.target.id==='recordingType')switchRecording(e.target.value==='surah')});
 el('dockReciter').innerHTML=opts();
 el('audioElement').volume=Math.min(1,Math.max(0,volume));
 el('dockReciter').onchange=e=>changeReciter(e.target.value);
 el('audioElement').onended=()=>next(1,false);
 el('audioElement').onplaying=()=>{const w=settings();if(current>=0&&reciter().type!=='surah')w.followAudio(w.state.flat[current]);else w.followAudio(null)};
 el('audioElement').onerror=()=>{if(current>=0){settings().followAudio(null);status('تعذر تشغيل الملف الصوتي','هذا التسجيل غير متاح أو تعذر الوصول إليه. جرّب قارئًا آخر.');iconButton('dockToggle','play','تشغيل')}};
 el('dockToggle').onclick=()=>{const player=el('audioElement');if(!player.getAttribute('src')&&current>=0){playAt(current);return}if(player.paused)player.play().then(()=>iconButton('dockToggle','pause','إيقاف مؤقت')).catch(()=>settings().toast('تعذر تشغيل التسجيل'));else{player.pause();iconButton('dockToggle','play','تشغيل')}};
 el('dockStop').onclick=stop;el('dockNext').onclick=()=>next(1,true);el('dockPrevious').onclick=()=>next(-1,true);
}
return {RECITERS,recordingControl,switchRecording,setExtras,renderBulk,refreshBulk,surahURL,reciter,opts,start,stop,changeReciter,download,check,init,setSpeed:(v)=>{if(!Number.isFinite(v)||v<.5||v>2)return;speed=v;el('audioElement').playbackRate=v;try{localStorage.setItem('wird6:speed',String(v))}catch{}},setRepeat:(v)=>{if(!Number.isInteger(v)||v<0||v>20)return;repeat=v;repeatDone=0;try{localStorage.setItem('wird6:repeat',String(v))}catch{}},setVolume:(v)=>{if(!Number.isFinite(v)||v<0||v>1)return;volume=v;el('audioElement').volume=v;try{localStorage.setItem('wird6:volume',String(v))}catch{}},getPreferences:()=>({speed,repeat,volume}),abort:()=>{cancel=true},fileURL};
})();