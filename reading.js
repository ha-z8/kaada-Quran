'use strict';
const Reading=(()=>{
 const themes=[['classic','ذهبي'],['palm','زمردي'],['paper','ورقي'],['night','ليلي']];
 const fonts={Naskh:'نسخ',Hafs:'حفص',Digital:'المدينة الرقمي'};
 const saved=(()=>{try{return JSON.parse(localStorage.getItem('wird5:paper'))}catch{return null}})();
 let theme=themes.some(([k])=>k===saved)?saved:'classic';
 function apply(){
  document.body.dataset.paper=theme;
  document.documentElement.style.setProperty('--qfont','Wird'+state.font+',WirdNaskh,serif');
  document.documentElement.style.setProperty('--qsize',state.size+'px');
 }
 function cover(){
  return '<svg class="mushaf-cover" aria-hidden="true" viewBox="0 0 124 162" fill="none"><path d="M11 5H116V154H11Q4 154 4 146V13Q4 5 11 5" fill="#173b32"/><path d="M9 148L115 148V155H9Q2 152 9 148" fill="#f4e5bb" stroke="#a68a4b"/><rect x="4" y="2" width="114" height="146" rx="5" fill="#164939" stroke="#bda36a" stroke-width="1.5"/><path d="M108 3V147M111 3V147" stroke="#0c3126" stroke-width="2"/><g stroke="#e8ca83"><rect x="10" y="8" width="92" height="134" rx="2"/><rect x="13" y="11" width="86" height="128"/><path d="M13 34Q36 34 36 11M76 11Q76 34 99 34M13 116Q36 116 36 139M76 139Q76 116 99 116"/><path d="M56 22l6 11 11 4 3 11 12 7-1 13 6 7-6 7 1 13-12 7-3 11-11 4-6 11-6-11-11-4-3-11-12-7 1-13-6-7 6-7-1-13 12-7 3-11 11-4Z" fill="#0e362c"/><ellipse cx="56" cy="75" rx="28" ry="33"/><ellipse cx="56" cy="75" rx="25" ry="30" stroke-width=".7"/><path d="M52 52l4-4 4 4-4 4ZM52 98l4-4 4 4-4 4Z" fill="#e8ca83"/></g><text x="56" y="72" font-family="WirdNaskh,serif" font-size="17" text-anchor="middle" fill="#f8e6b4">القرآن</text><text x="56" y="89" font-family="WirdNaskh,serif" font-size="16" text-anchor="middle" fill="#f8e6b4">الكريم</text><path d="M30 149h10v13l-5-4-5 4Z" fill="#963c36"/></svg>';
 }
 function controls(settings=false){
  const size=settings?'settingsSize':'quranFontSize',font=settings?'settingsFont':'fontSelect';
  return '<section class="paper-controls"><div class="paper-selector" role="group" aria-label="تصميم المصحف">'+themes.map(([id,label])=>'<button class="paper-choice" data-skin="'+id+'" aria-pressed="'+(theme===id)+'"><i>۞</i>'+label+'</button>').join('')+'</div>'+
  '<div class="paper-preview"><span>معاينة النص</span><p>'+esc(verse(1,2).text)+'</p></div>'+
  '<label class="row-choice">خط القراءة المتصلة والآيات<select id="'+font+'">'+Object.entries(fonts).map(([k,v])=>'<option value="'+k+'" '+(state.font===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<div class="size-controls"><button class="btn" data-scale="-2" aria-label="تصغير الخط">أ−</button><input type="range" id="'+size+'" min="22" max="46" step="1" value="'+state.size+'" aria-label="حجم الآيات"><button class="btn" data-scale="2" aria-label="تكبير الخط">أ+</button><output id="quranFontSizeValue">'+num(state.size)+'</output></div>'+
  '<small>يحتفظ مصحف المدينة بخطه الأصلي، ويتكيّف الحجم مع عرض الصفحة. اختر القراءة المتصلة لتكبير النص بحرية.</small></section>';
 }
 function settings(){
  const modes=[['mushaf','مصحف المدينة'],['plain','قراءة متصلة'],['verses','آية بآية']];
  $('content').innerHTML='<section class="preferences"><header class="pref-title"><span class="feature-icon">'+uiIcon('settings')+'</span><div><h2>الإعدادات</h2><small>تُحفظ اختياراتك على هذا الجهاز</small></div></header>'+
  '<nav class="pref-links">'+[['readingPrefs','library','القراءة'],['prayerSettings','location','الموقع'],['iqamaPrefs','prayer','الإقامة'],['offlineSettings','download','الحفظ']].map(([key,icon,l])=>'<button data-jump="'+key+'">'+uiIcon(icon)+l+'</button>').join('')+'</nav>'+
  '<div class="preferences-grid"><div><section class="audio-card" id="readingPrefs"><h2>المصحف</h2><label class="row-choice">طريقة العرض<select id="settingsMode">'+modes.map(([id,t])=>'<option value="'+id+'" '+(id===state.mode?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+controls(true)+'</section>'+
  '<section class="audio-card"><h2>مظهر التطبيق</h2><label class="row-choice">ألوان الواجهة<select id="settingsTheme"><option value="light">فاتح</option><option value="dark" '+(state.dark?'selected':'')+'>داكن</option></select></label><p class="muted">يمكنك اختيار تصميم مستقل لصفحات المصحف.</p></section></div>'+
  '<div><div id="prayerSettings"></div><div id="offlineSettings"></div><a class="audio-card pref-storage" href="#storage">'+uiIcon('download')+' إدارة المساحة والتلاوات '+uiIcon('chevron')+'</a></div></div>'+
  '<details class="audio-card audio-advanced"><summary>فحص الملفات والاتصال</summary><button class="btn primary" id="runDiagnostics">بدء الفحص</button><div id="diagResults" role="status"></div></details></section>';
  $('content').querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>$(b.dataset.jump)?.scrollIntoView({block:'start'}));
 }
 function updateSize(value){
  state.size=Math.min(46,Math.max(22,Number(value)));save('size',state.size);apply();
  const input=$('settingsSize')||$('quranFontSize');
  if(input)input.value=state.size;
  if($('quranFontSizeValue'))$('quranFontSizeValue').textContent=num(state.size);
  fitTextLines(document.querySelector('.quran-text'));
 }
 document.addEventListener('input',e=>{if(['settingsSize','quranFontSize'].includes(e.target.id))updateSize(e.target.value)});
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-skin],[data-scale]');if(!el)return;
  if(el.dataset.scale)return updateSize(state.size+Number(el.dataset.scale));
  theme=el.dataset.skin;save('paper',theme);apply();
  document.querySelectorAll('[data-skin]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.skin===theme)));
 });
 // Match the verified Uthmani words with the printed glyphs. Keep an intact
 // Unicode string for accessibility, the clipboard and any missing font.
 async function inkVerse(node,s,a,text){
  node.classList.remove('ink-verse');node.removeAttribute('aria-label');node.textContent=text;
  const job=Symbol();node.inkJob=job;
  const page=printedPage(s,a),path='./data/mushaf/pages/page-'+String(page).padStart(3,'0')+'.json';
  try{
   const r=await OfflineKit.localPage(path)||await fetch(path);
   if(!r.ok)return;
   const layout=await AssetIntegrity.json(path,r);if(layout.page!==page)return;
   const glyphs=layout.lines.flatMap(l=>l.words||[]).filter(w=>w.location.startsWith(s+':'+a+':'));
   const tokens=[];
   for(const word of text.trim().split(/\s+/u)){
    if(/^[\u06d6-\u06ed]+$/u.test(word)&&tokens.length)tokens[tokens.length-1]+=' '+word;
    else tokens.push(word);
   }
   if(glyphs.length!==tokens.length+1||glyphs.at(-1).kind!=='marker'||tokens.some((w,i)=>glyphs[i].location!==s+':'+a+':'+(i+1)||glyphs[i].kind!=='word'||!/^([\uFB50-\uFDFF])+$/u.test(glyphs[i].qpcV2)))return;
   const family=await pageFont(page);
   if(node.inkJob!==job||!node.isConnected)return;
   const fragment=document.createDocumentFragment();
   tokens.forEach((word,i)=>{
    const span=document.createElement('span');span.dataset.ink=glyphs[i].qpcV2;span.textContent=word;
    span.setAttribute('aria-hidden','true');fragment.append(span);if(i<tokens.length-1)fragment.append(' ');
   });
   node.style.setProperty('--verse-font',family);node.classList.add('ink-verse');node.setAttribute('aria-label',text);node.replaceChildren(fragment);
  }catch{} 
 }
 function studyTools(){
  const s=state.last.s;
  return '<details class="quick-study"><summary>'+uiIcon('book')+' التفسير ومعاني الكلمات <small>اختر سورة وآية</small></summary>'+
    '<form id="studyLookup"><label>السورة<select name="chapter">'+state.quran.map(x=>'<option value="'+x.id+'" '+(x.id===s?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>'+
    '<label>الآية<input name="verse" type="number" class="input" required min="1" max="'+surah(s).verses.length+'" value="'+state.last.a+'"></label>'+
    '<label>المرجع<select name="book"><option value="arabic_moyassar">التفسير الميسّر</option><option value="arabic_mokhtasar">المختصر في التفسير</option><option value="arabic_seraj">معاني الكلمات</option><option value="reason">سبب النزول</option></select></label>'+
    '<button class="btn primary">عرض الآية وشرحها</button></form></details>';
 }
 document.addEventListener('change',e=>{
  if(e.target.form?.id!=='studyLookup'||e.target.name!=='chapter')return;
  const field=e.target.form.elements.verse;field.max=surah(+e.target.value).verses.length;field.value=1;
 });
 document.addEventListener('submit',e=>{
  if(e.target.id!=='studyLookup')return;
  e.preventDefault();
  const {chapter,verse:field,book}=e.target.elements;
  if(!verse(+chapter.value,+field.value))return;
  openDrawer(+chapter.value,+field.value);
  if(book.value==='reason')VerseStudy.reason();else VerseStudy.tafsir(book.value);
 });
 function index(){
  const root=$('content');
  root.innerHTML='<header class="index-head">'+cover()+'<div><small>رواية حفص عن عاصم</small><h2>المصحف الشريف</h2><span>١١٤ سورة · ٣٠ جزءًا · ٦٠٤ صفحات</span></div><button class="btn" data-resume>متابعة القراءة '+uiIcon('chevron')+'</button></header>'+
   qSearchBar()+studyTools()+'<section class="library-panel"><div class="section-head"><h3>فهرس المصحف</h3><div class="chips" id="indexTabs"><button class="btn small" data-index="sura" aria-pressed="true">السور</button><button class="btn small" data-index="juz" aria-pressed="false">الأجزاء</button></div></div><div class="surah-grid" id="indexGrid"></div></section>';
  root.querySelector('.library-panel').before(VerseStudy.index());
  function draw(kind){
   $('indexGrid').innerHTML=kind==='sura'?state.quran.map(s=>{
    const first=printedPage(s.id,1),last=printedPage(s.id,s.verses.length),start=s.verses[0].juz,end=s.verses.at(-1).juz;
    return '<button class="surah-card" data-surah="'+s.id+'"><span class="surah-index">'+num(s.id)+'</span><span><strong>سورة '+esc(s.name)+'</strong><small>'+num(s.verses.length)+' آية · '+(start===end?'الجزء '+num(start):'الأجزاء '+num(start)+' إلى '+num(end))+'</small><small>'+(first===last?'صفحة '+num(first):'من صفحة '+num(first)+' إلى '+num(last))+'</small></span>'+uiIcon('chevron')+'</button>';
   }).join(''):Array.from({length:30},(_,i)=>{
    const v=state.flat.find(row=>row.juz===i+1);
    return '<button class="surah-card" data-open="'+v.s+':'+v.id+'"><span class="surah-index">'+num(i+1)+'</span><span><strong>الجزء '+num(i+1)+'</strong><small>'+esc(surah(v.s).name)+' · الآية '+num(v.id)+'</small><small>صفحة '+num(printedPage(v.s,v.id))+'</small></span></button>';
   }).join('');
   $('indexTabs').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(kind===x.dataset.index)));
  }
  draw('sura');$('indexTabs').onclick=e=>{if(e.target.dataset.index)draw(e.target.dataset.index)};
 }
 return {apply,controls,settings,cover,index,inkVerse,studyTools};
})();

const DhikrSession=(()=>{
 let key='',order=[],index=0;
 const books=[['all','حصن المسلم'],['riyadh','رياض الصالحين'],['books','مختارات الصحيحين'],['khatm','أدعية الختم']];
 function mount(){
  const root=$('content'),book=state.devotion||'all';
  const nav=document.createElement('nav');nav.className='book-switch';nav.setAttribute('aria-label','كتب الأذكار');
  nav.innerHTML=books.map(([value,title])=>'<button data-devotion="'+value+'" aria-pressed="'+(value===book)+'">'+uiIcon('book')+title+'</button>').join('');
  root.prepend(nav);
  const section=root.querySelector('.dhikr-layout>section')||root;
  const cards=Array.from(section.querySelectorAll('.dhikr-card'));
  if(!cards.length)return;
  const mode=get('dhikr-mode','list');
  const controls=document.createElement('div');controls.className='session-choices';
  const modes=[['list','قائمة'],['single','ذكرًا ذكرًا']];
  if(book==='all'&&cards.length>1)modes.push(['random','عشوائي في الباب']);
  const active=modes.some(([m])=>m===mode)?mode:mode==='random'?'single':'list';
  controls.innerHTML=modes.map(([m,label])=>'<button data-session="'+m+'" aria-pressed="'+(active===m)+'">'+label+'</button>').join('');
  cards[0].before(controls);
  controls.onclick=e=>{const mode=e.target.dataset.session;if(mode){save('dhikr-mode',mode);key='';render()}};
  if(active==='list')return;
  const id=[dayKey(),book,active,state.chapter,state.hisnSearch,state.hisnFilter,cards.map(c=>c.querySelector('[data-count]')?.dataset.count).join('/')].join('|');
  if(id!==key){
   key=id;index=0;order=cards.map((_,i)=>i);
   if(active==='random')for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  }
  const counted=book==='all';
  if(!counted)cards.forEach((c,i)=>{
   const button=document.createElement('button'),saved='dhikr-read-'+book+'-'+dayKey();
   button.className='btn primary count-button';button.textContent='أتممت الذكر';
   if(get(saved,[]).includes(i)){c.classList.add('done');button.textContent='تمّ · إعادة';}
   button.onclick=()=>{const list=get(saved,[]);save(saved,list.includes(i)?list.filter(n=>n!==i):[...list,i]);render()};
   c.querySelector('.dhikr-text').after(button);
  });
  const done=i=>cards[order[i]].classList.contains('done');
  const all=cards.every(c=>c.classList.contains('done'));
  if(!all&&done(index)){do{index=(index+1)%order.length}while(done(index))}
  const pager=document.createElement('div');pager.className='session-pager';
  controls.after(pager);
  function show(){
   cards.forEach((c,i)=>{c.hidden=i!==order[index];c.classList.add('single-dhikr')});
   pager.innerHTML='<button class="btn small" data-step="-1" '+(index===0?'disabled':'')+'>السابق</button><strong role="status">'+(all?'اكتملت المجموعة':num(index+1)+' من '+num(order.length))+'</strong><button class="btn small" data-step="1" '+(index===order.length-1?'disabled':'')+'>التالي</button><small>'+(all?'يمكنك مراجعة الأذكار أو إعادة العدّ':'اضغط زر العدّ أو مفتاح المسافة · ينتقل العرض عند الإتمام')+'</small>';
  }
  pager.onclick=e=>{if(e.target.dataset.step){index+=Number(e.target.dataset.step);show()}};
  show();
 }
 document.addEventListener('keydown',e=>{
  if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable],a,summary,button:not(.count-button)'))return;
  const b=document.querySelector('.single-dhikr:not([hidden]):not(.done) .count-button:enabled');
  if(!b||!$('verseDrawer').hidden)return;
  e.preventDefault();if(!e.repeat)b.click();
 });
 return {mount};
})();
