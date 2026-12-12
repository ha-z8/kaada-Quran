'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const num=v=>Number(v).toLocaleString('ar-SA');
const dayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function get(k,defaultValue){for(const name of ['wird5:'+k,'wird4:'+k])try{const raw=localStorage.getItem(name);if(raw!==null)return JSON.parse(raw)}catch{}return defaultValue}
function save(k,v){try{localStorage.setItem('wird5:'+k,JSON.stringify(v))}catch{}}
const state={quran:[],hisn:[],flat:[],pages:[],qcfIndex:null,view:'home',surah:1,ayah:1,page:1,chapter:0,hisnFilter:'all',hisnSearch:'',mode:(()=>{const saved=get('mode','mushaf');return saved==='printed'?'mushaf':['mushaf','plain','verses'].includes(saved)?saved:'mushaf'})(),font:(()=>{const f=get('font','Naskh');return f==='Naskh'?f:'Naskh'})(),size:get('size',32),dark:get('dark',false),marks:get('marks',[]),last:get('last',{s:1,a:1}),fav:get('fav',[]),counts:get('counts-day-'+dayKey(),{}),reciter:get('reciter','ar.sudais'),selected:null,search:'',searchTarget:null,playing:null};
// Validate the saved reader only after loading the full catalog.
let countsDate=dayKey();
function refreshCounts(){const d=dayKey();if(countsDate!==d){countsDate=d;state.counts=get('counts-day-'+d,{})}}
let toastTimeout;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,3200)}
const surah=s=>state.quran[Number(s)-1];
const verse=(s,a)=>surah(s)?.verses[Number(a)-1];
const printedPage=(s,a)=>state.qcfIndex?.overrides?.[s+':'+a]||verse(s,a)?.page||1;
function look(){
 document.body.classList.toggle('dark',state.dark);
 $('theme').textContent=state.dark?'☀':'☾';
 document.documentElement.style.setProperty('--qsize',state.size+'px');
 document.documentElement.style.setProperty('--qfont',({Hafs:'WirdHafs',Naskh:'WirdNaskh',Digital:'WirdDigital'}[state.font]||'WirdHafs')+',"Traditional Arabic",serif');
 document.querySelectorAll('[data-view]').forEach(n=>n.classList.toggle('active',(n.dataset.view===state.view||(state.view==='quran'&&n.dataset.view==='library'))));
}
function head(){
 const info={
 home:['منصة القرآن الكريم',''],rotation:['مختارات الرئيسية',''],library:['المصحف الشريف','فهرس السور'],plan:['خطة الختمة',''],qibla:['اتجاه القبلة',''],
 quran:['المصحف الشريف','المصحف الشريف'],
 adhkar:['الأذكار وحصن المسلم','حصن المسلم مع العدادات والمراجع'],
 audio:['التلاوات الصوتية','استماع مباشر وتنزيل للاستماع دون إنترنت'],
 saved:['العلامات المرجعية','آياتك وموضع متابعتك'],
 tasbih:['المسبحة الإلكترونية','تسبيح وذكر بعداد محفوظ على جهازك'],
 prayer:['مواقيت الصلاة','حسب موقعك أو المدينة التي تختارها'],
 settings:['الإعدادات','خصّص تجربة القراءة والصوتيات'],
 sources:['المصادر والاعتمادات','مصادر النصوص والتلاوات والخطوط والتراخيص']
 }[state.view];
 $('pageHeading').textContent=info[0];$('pageSub').textContent=info[1];
}
function closeMoreMenu(){
 const more=$('navMore'),extra=$('navExtra');
 if(more)more.setAttribute('aria-expanded','false');
 if(extra)extra.classList.remove('open');
}
function go(view,s,a){
 let link='#'+view;
 if(view==='quran')link+='/'+(Number(s)||state.surah)+'/'+(Number(a)||1);
 if(location.hash===link)route();else location.hash=link;
 window.scrollTo(0,0);
}
function route(){
 document.body.classList.remove('reading-focus');closeMoreMenu();closeDrawer();
 const integer=(n,fallback,min,max)=>Math.max(min,Math.min(max,Math.trunc(Number(n)||fallback)));
 const parts=location.hash.slice(1).split('/'),v=parts[0];
 if(v==='page'){
  state.view='quran';state.page=integer(parts[1],1,1,604);
  const exact=state.qcfIndex?.firstByPage?.[state.page-1];const first=state.pages[state.page][0];state.surah=exact?.[0]||first?.s||1;state.ayah=exact?.[1]||first?.id||1;
 }else if(v==='quran'){
  state.view='quran';state.surah=integer(parts[1],state.last.s||1,1,114);
  state.ayah=integer(parts[2],1,1,surah(state.surah)?.verses.length||1);
  state.page=printedPage(state.surah,state.ayah);
 }else state.view=['home','library','plan','qibla','adhkar','audio','saved','tasbih','settings','sources','prayer','rotation'].includes(v)?v:'home';
 render();
 if(state.view==='quran'&&v==='quran'){const key='ayah-'+state.surah+'-'+state.ayah;requestAnimationFrame(()=>{const node=$(key);if(node&&state.view==='quran'&&state.ayah>1)node.scrollIntoView({block:'center',behavior:'auto'})})}
}
function render(){
 if(!state.quran.length||!state.hisn.length)return;
 refreshCounts();look();head();document.body.dataset.screen=state.view;
 if(state.view==='home'){renderHome();PrayerView.render('homePrayer');CalendarView.render('homeCalendar');DailyDevotion.render();}
 if(state.view==='library')renderLibrary();
 if(state.view==='rotation')DailyDevotion.manage();
 if(state.view==='plan')WorshipTools.plan();
 if(state.view==='qibla')WorshipTools.qibla();
 if(state.view==='quran')renderQuran();
 if(state.view==='adhkar')renderHisn();
 if(state.view==='audio')renderAudio();
 if(state.view==='saved')renderSaved();
 if(state.view==='tasbih')renderTasbih();
 if(state.view==='settings'){renderSettings();PrayerView.settings('prayerSettings');}
 if(state.view==='sources')renderSources();
 if(state.view==='prayer')PrayerView.render();
 if(state.view==='quran')paintVerses();
}
function surahCards(){
 return state.quran.map(s=>'<button class="surah-card" data-surah="'+s.id+'"><span class="surah-index">'+num(s.id)+'</span><span><strong>سورة '+esc(s.name)+'</strong><small>'+num(s.verses.length)+' آية</small></span></button>').join('');
}

function qSearch(q,max=100){
 const key=norm(q);if(!key)return [];
 const exact=String(q).replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).trim().match(/^([0-9]{1,3})\s*[:：]\s*([0-9]{1,3})$/);
 if(exact){const v=verse(+exact[1],+exact[2]);return v?[{...v,s:+exact[1]}]:[]}
 const terms=key.split(' ').filter(Boolean),found=[];
 for(const c of state.quran){if(norm(c.name).includes(key))found.push({type:'surah',s:c.id,name:c.name,rank:0})}
 for(const v of state.flat){const t=norm(v.text);if(terms.every(w=>t.includes(w)))found.push({...v,type:'ayah',rank:t.startsWith(key)?0:t.includes(key)?1:2})}
 return found.sort((a,b)=>a.rank-b.rank||a.s-b.s||(a.id||0)-(b.id||0)).slice(0,max);
}
function qHighlight(text,q){
 const terms=norm(q).split(' ').filter(Boolean);
 // Do not split Arabic joining letters or combining marks across DOM elements.
 return String(text).split(/(\s+)/u).map(word=>terms.some(term=>norm(word).includes(term))?'<mark>'+esc(word)+'</mark>':esc(word)).join('');
}
function safeSnippet(text,limit=140){const value=String(text);if(value.length<=limit)return value;const end=value.lastIndexOf(' ',limit);return end>0?value.slice(0,end)+'…':value}

function qSearchBar(){
 return '<div class="smart-search"><div class="smart-search-field"><span class="smart-search-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg></span><input id="mainSearch" type="search" class="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="searchSuggestions" autocomplete="off" placeholder="ابحث عن آية، كلمة، سورة، أو اكتب 2:255" value="'+esc(state.search)+'"><button type="button" id="searchButton" class="btn primary">بحث</button></div><div class="search-suggestions" id="searchSuggestions" role="listbox" hidden></div></div>';
}
function qSuggestions(){
 const field=$('mainSearch'),list=$('searchSuggestions');if(!field||!list)return;
 state.search=field.value;const q=field.value.trim();if(!q){list.hidden=true;field.setAttribute('aria-expanded','false');return}
 const hits=qSearch(q,8);
 list.innerHTML='<div class="search-suggestion-header">نتائج مقترحة <span>'+num(hits.length)+'</span></div>'+hits.map(v=>v.type==='surah'?'<button type="button" class="search-suggestion" role="option" data-surah="'+v.s+'"><span class="result-kind">سورة</span><span><b>'+qHighlight(v.name,q)+'</b><small>الانتقال إلى السورة</small></span><span class="result-arrow">←</span></button>':'<button type="button" class="search-suggestion" role="option" data-open="'+v.s+':'+v.id+'"><span class="result-kind">آية '+num(v.id)+'</span><span><b>سورة '+esc(surah(v.s).name)+'</b><small>'+qHighlight(safeSnippet(basmala(v).text),q)+'</small></span><span class="result-arrow">←</span></button>').join('')+(!hits.length?'<div class="search-empty">لم نجد نتائج، جرّب كلمة أقصر.</div>':'')+'<button id="searchAll" type="button" class="search-all">عرض جميع نتائج البحث ←</button>';
 list.hidden=false;field.setAttribute('aria-expanded','true');
}

const UI_ICONS={"home":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z\"/></svg>","library":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 6C8 3 5 3 2 5v12c4-1 7 0 10 3 3-3 6-4 10-3V5c-3-2-6-2-10 1Zm0 0v14M4 22l8-6 8 6\"/></svg>","adhkar":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 21c-5 0-8-3-8-7V9a1.5 1.5 0 0 1 3 0v3-7a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6l2-2c2-1 3 1 2 3l-3 5c-1 2-3 3-5 3Z\"/></svg>","audio":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 13v-1a9 9 0 0 1 18 0v1M3 13h4v7H5a2 2 0 0 1-2-2Zm18 0h-4v7h2a2 2 0 0 0 2-2Z\"/></svg>","prayer":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 21h18M6 21v-8h12v8M7 13c0-4 3-6 5-8 2 2 5 4 5 8M12 5V2M10 21v-4a2 2 0 0 1 4 0v4M2 21V8l1-2 1 2v13M20 21V8l1-2 1 2v13\"/></svg>","more":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"5\" cy=\"12\" r=\"1.5\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\"/><circle cx=\"19\" cy=\"12\" r=\"1.5\"/></svg>","tasbih":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"10\" r=\"7\" stroke-dasharray=\"1 3\" stroke-width=\"3\"/><path d=\"M12 17v5\"/></svg>","saved":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 3h12v18l-6-4-6 4Z\"/></svg>","settings":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/></svg>","sources":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10v.1\"/></svg>","plan":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"16\" rx=\"2\"/><path d=\"M8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5\"/></svg>","qibla":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2 5-5 2 2-5Z\"/></svg>","sun":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/></svg>","moon":"<svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z\"/></svg>"};
function renderHome(){
 const tile=(id,title,sub,attr='data-go')=>'<button class="feature" '+attr+'="'+id+'"><span class="feature-icon">'+(UI_ICONS[id]||UI_ICONS.adhkar)+'</span><span class="feature-label"><strong>'+title+'</strong><small>'+sub+'</small></span><span class="tile-arrow" aria-hidden="true">‹</span></button>';
 $('content').innerHTML='<div class="home-layout editorial-home"><div class="home-date"><span>اليوم</span><span id="homeDateLine"></span></div><section class="today-dashboard"><div id="homePrayer"></div><div id="homeCalendar"></div></section><div class="editorial-main"><section class="resume-card"><div class="resume-art" aria-hidden="true">'+UI_ICONS.library+'</div><div class="resume-info"><small>المصحف الشريف</small><h2>سورة '+esc(surah(state.last.s).name)+'</h2><p>آخر موضع · الآية '+num(state.last.a)+'</p><div class="resume-buttons"><button class="btn primary" data-resume>متابعة القراءة</button><button class="btn" data-printed="1">فتح صفحات المصحف</button></div></div></section><section id="dailyDevotion" class="daily-devotion"></section></div><section class="home-section"><div class="section-head"><h2>أذكار اليوم</h2><a href="#adhkar">عرض المكتبة</a></div><div class="daily-grid">'+tile('morning','الصباح','أذكار الصباح','data-devotion')+tile('evening','المساء','أذكار المساء','data-devotion')+tile('sleep','النوم','قبل النوم','data-devotion')+tile('prayers','الصلاة','بعد الصلاة','data-devotion')+'</div></section><section class="home-section"><div class="section-head"><h2>خدمات المنصة</h2></div><div class="home-links">'+tile('plan','خطة الختمة','نظّم وردك')+tile('qibla','القبلة','احسب الاتجاه')+tile('tasbih','المسبحة','عداد الذكر')+'</div></section></div>';
 $('homeDateLine').textContent=new Intl.DateTimeFormat('ar-SA',{calendar:'gregory',timeZone:'Asia/Riyadh',weekday:'long',day:'numeric',month:'long'}).format(new Date());
}
function renderLibrary(){
 $('content').innerHTML='<div class="section-head"><div><span class="overline">رواية حفص عن عاصم</span><h2>المصحف الشريف</h2></div><button class="btn primary" data-resume>متابعة القراءة</button></div>'+qSearchBar()+'<section class="library-panel"><div class="section-head"><h3>فهرس السور</h3><span>١١٤ سورة</span></div><div class="surah-grid">'+surahCards()+'</div></section>';
}
function renderSaved(){
 const rows=state.marks.map(key=>{const parts=key.split(':').map(Number),v=verse(parts[0],parts[1]);if(!v)return '';return '<button class="search-result" data-open="'+parts[0]+':'+parts[1]+'"><span class="tag">سورة '+esc(surah(parts[0]).name)+' · الآية '+num(parts[1])+'</span><p>'+esc(basmala({...v,s:parts[0]}).text)+'</p><small>فتح الموضع ←</small></button>'}).join('');
 $('content').innerHTML='<div class="section-head"><h2>آياتك المحفوظة</h2><button class="btn small" data-resume>◉ آخر موضع قراءة</button></div>'+(rows||'<div class="empty">لا توجد علامات مرجعية حتى الآن. افتح آية واضغط حفظ.</div>')
}
function basmala(ayah){
 if(!ayah||ayah.id!==1||ayah.s===1||ayah.s===9)return {text:ayah?.text||'',show:false};
 const words=ayah.text.trim().split(/\s+/);
 if(words.length>=4&&norm(words.slice(0,4).join(' '))==='بسم الله الرحمن الرحيم')
  return {text:words.slice(4).join(' '),show:true};
 return {text:ayah.text,show:true};
}
function ayahHtml(v){
 let header='';
 if(v.id===1){header='<div class="surah-divider">۞ سُورَةُ '+esc(surah(v.s).name)+' ۞</div>';if(v.s!==1&&v.s!==9)header+='<div class="basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>'}
 const info=basmala(v);
 return header+'<span class="ayah" role="button" tabindex="0" id="ayah-'+v.s+'-'+v.id+'" data-ayah="'+v.s+':'+v.id+'">'+esc(info.text)+' <span class="ayah-end-normal">﴿'+num(v.id)+'﴾</span> </span>';
}
function toolbar(){
 const choose=state.quran.map(s=>'<option value="'+s.id+'" '+(state.surah===s.id?'selected':'')+'>'+esc(s.name)+'</option>').join('');
 const chosenMode=state.mode;
 const modes=[['mushaf','المصحف · ترتيب الأسطر'],['plain','قراءة متصلة'],['verses','آية بآية']].map(([id,label])=>'<option value="'+id+'" '+(chosenMode===id?'selected':'')+'>'+label+'</option>').join('');
 return '<div class="reader-controls reader-controls-simple"><div class="reader-main"><label>السورة<select id="surahSelect" aria-label="اختر السورة">'+choose+'</select></label><label>طريقة العرض<select id="modeSelect" aria-label="طريقة عرض القرآن">'+modes+'</select></label></div><details class="reader-extra"><summary>إعدادات الخط والحجم <span aria-hidden="true">⌄</span></summary><div class="reader-extra-body"><div class="font-kind">الخط الافتراضي للقراءة: نسخ عربي واضح، مع الاحتفاظ بالنص العثماني كاملًا دون تعديل.</div><label class="reader-font-control" for="quranFontSize">حجم الآيات<input id="quranFontSize" type="range" min="22" max="46" value="'+state.size+'"><output id="quranFontSizeValue">'+num(state.size)+'</output></label><div class="font-steps"><button class="btn small" data-size="-2" aria-label="تصغير الخط">أ−</button><button class="btn small" data-size="2" aria-label="تكبير الخط">أ+</button></div></div></details></div>';
}
function pageButtons(secondary=false){
 return '<div class="pagenav"><button class="btn small" data-page="-1" '+(state.page===1?'disabled':'')+'>→ السابقة</button><label>صفحة <input class="input" aria-label="رقم صفحة المصحف" id="'+(secondary?'pageInputBottom':'pageInput')+'" type="number" min="1" max="604" value="'+state.page+'"> من ٦٠٤</label><button class="btn small" data-page="1" '+(state.page===604?'disabled':'')+'>التالية ←</button></div>';
}
const QCF_FONT_CACHE=new Map();
function fitMushafLines(){
 const container=document.querySelector('.qcf-lines');
 if(!container||!container.isConnected)return;
 const lines=[...container.querySelectorAll('.qcf-line, .qcf-basmala-words, .qcf-surah')];
 if(!lines.length)return;
 let size=Math.max(14,Math.min(51,Number(state.size)||32));
 container.style.setProperty('--qcf-render-size',size+'px');
 // Re-measure after every font-size adjustment: even long glyph lines must fit.
 for(let pass=0;pass<7;pass++){
  let ratio=1;
  for(const line of lines){
   const width=line.classList.contains('qcf-basmala-words')?line.parentElement.clientWidth:line.clientWidth;
   if(width>0&&line.scrollWidth>width+1)ratio=Math.min(ratio,(width-5)/line.scrollWidth);
  }
  if(ratio>=.992)break;
  size=Math.max(3,size*ratio*.978);
  container.style.setProperty('--qcf-render-size',size.toFixed(2)+'px');
 }
 container.dataset.fontFitted='true';
}
window.addEventListener('resize',()=>requestAnimationFrame(fitMushafLines));

// Keep the actual Uthmani text in the DOM. Source positions determine the lines;
// never substitute presentation-form glyphs, and never discard a word or mark.
let mushafObserver;
function fitTextLines(target){
 if(!target?.isConnected||target.dataset.lineLayout!=='source-aligned')return;
 const lines=[...target.querySelectorAll('.printed-line')];if(!lines.length)return;
 const width=target.clientWidth;if(width<1)return;
 const base=Math.min(46,Math.max(22,Number(state.size)||32));
 let size=base*width/520;size=Math.max(12,Math.min(base,size));
 target.style.setProperty('--mushaf-size',size+'px');
 for(let pass=0;pass<6;pass++){
  const ratio=Math.min(...lines.map(l=>l.scrollWidth>l.clientWidth+1?Math.max(.25,(l.clientWidth-2)/l.scrollWidth):1));if(ratio>=1)break;
  size*=Math.min(.98,ratio);target.style.setProperty('--mushaf-size',size.toFixed(3)+'px');
 }
 target.dataset.fit='complete';
}
async function upgradeMushaf(page){
 const target=document.querySelector('.quran-text'),status=$('mushafLayoutStatus');
 if(!target||state.mode!=='mushaf'||state.page!==page)return;
 target.dataset.verifiedLayout='safe-unicode';target.lang='ar';
 const fallback=()=>{if(status?.isConnected)status.textContent='عرض عثماني متصل؛ تعذر مطابقة بيانات أسطر هذه الصفحة.'};
 try{
 const res=await fetch('./data/mushaf/pages/page-'+String(page).padStart(3,'0')+'.json');if(!res.ok){fallback();return}
 const layout=await res.json();if(!target.isConnected||state.page!==page||state.mode!=='mushaf'||layout.page!==page)return;
 const canonical=new Map(state.pages[page].map(v=>[v.s+':'+v.id,basmala(v).text.trim().split(/\s+/)]));
 // A standalone Quranic stop symbol is visually attached to the previous
 // orthographic word but its original code points remain unchanged.
 const tokens=new Map([...canonical].map(([key,words])=>{const out=[];for(const word of words){if(/^[\u06d6-\u06ed]+$/u.test(word)&&out.length)out[out.length-1]+=' '+word;else out.push(word)}return [key,out]}));
 const seen=new Map(),markers=new Set(),ids=new Set(),lines=[];
 for(const line of layout.lines){
 if(line.type==='blank')continue;
 if(line.type==='surah_name'){const s=surah(line.decor?.surah);if(!s){fallback();return}lines.push('<div class="printed-surah"><span>سُورَةُ '+esc(s.name)+'</span></div>');continue}
 if(line.type==='basmallah'){lines.push('<div class="printed-basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>');continue}
 if(line.type!=='text'){fallback();return}
 let html='';
 for(const w of line.words){const [s,a,i]=w.location.split(':').map(Number),key=s+':'+a,words=tokens.get(key);
 if(!words||!Number.isInteger(i)||i!==(seen.get(key)||0)+1||markers.has(key)){fallback();return}seen.set(key,i);
 if(w.kind==='marker'){if(i!==words.length+1){fallback();return}markers.add(key)}
 else if(w.kind!=='word'||i>words.length){fallback();return}
 const first=!ids.has(key),id=first?' id="ayah-'+s+'-'+a+'"':'';ids.add(key);
 html+='<span class="printed-word'+(w.kind==='marker'?' printed-marker':'')+'"'+id+' data-ayah="'+key+'" role="button" tabindex="'+(first?'0':'-1')+'" aria-label="سورة '+esc(surah(s).name)+'، الآية '+num(a)+'">'+(w.kind==='marker'?'<span>'+num(a)+'</span>':esc(words[i-1]))+'</span> ';
 }
 lines.push('<div class="printed-line'+(line.centered?' centered':'')+'">'+html+'</div>');
 }
 if(markers.size!==canonical.size||[...canonical.keys()].some(k=>!markers.has(k))){fallback();return}
 target.innerHTML=lines.join('');target.dataset.lineLayout='source-aligned';
 if(status?.isConnected)status.textContent='نص عثماني قابل للتفاعل · ترتيب الأسطر من بيانات مصحف المدينة';
 mushafObserver?.disconnect();if(typeof ResizeObserver==='function'){mushafObserver=new ResizeObserver(()=>fitTextLines(target));mushafObserver.observe(target)}
 fitTextLines(target);document.fonts?.ready.then(()=>fitTextLines(target));
 paintVerses();if(state.ayah>1&&state.page===page)$('ayah-'+state.surah+'-'+state.ayah)?.scrollIntoView({block:'center',behavior:'auto'});
 }catch{fallback()}
}
function plainVerseHtml(v,s){
 const text=basmala({...v,s}).text;
 return '<span class="plain-verse" data-ayah="'+s+':'+v.id+'" role="button" tabindex="0" id="ayah-'+s+'-'+v.id+'" aria-label="سورة '+esc(surah(s).name)+'، الآية '+num(v.id)+'">'+esc(text)+' <span class="plain-verse-number" aria-label="نهاية الآية '+num(v.id)+'">﴿'+num(v.id)+'﴾</span></span> ';
}
function renderPlainSurah(s){
 const sur=surah(s);
 const opening=s!==1&&s!==9?'<div class="plain-basmala" lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>':'';
 return '<div class="plain-reader"><div class="plain-surah-heading">۞ سُورَةُ '+esc(sur.name)+' ۞</div>'+opening+'<div class="plain-verses" lang="ar">'+sur.verses.map(v=>plainVerseHtml(v,s)).join('')+'</div></div>';
}
function renderQuran(){
 const s=surah(state.surah);
 let html='<div class="reader-head"><a class="btn small" href="#library">→ الفهرس</a><h2>سورة '+esc(s.name)+'</h2><button class="btn small" id="focusReader" aria-pressed="false">تركيز</button></div>'+toolbar();
 if(state.mode==='plain'){
  html+=renderPlainSurah(state.surah);
 }else if(state.mode==='verses'){
  html+=s.verses.map(v=>{
   const item={...v,s:state.surah},clean=basmala(item);
   const prefix=(v.id===1&&state.surah!==1&&state.surah!==9?'<div class="basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>':'');
   return '<article class="verse-card" id="ayah-'+state.surah+'-'+v.id+'"><span class="tag">سورة '+esc(s.name)+' · '+num(v.id)+'</span><div class="verse-text">'+prefix+esc(clean.text)+'</div><div class="verse-buttons"><button class="btn primary small" data-ayah="'+state.surah+':'+v.id+'">▶ الاستماع وخيارات الآية</button><button class="btn small" data-mark="'+state.surah+':'+v.id+'">'+(state.marks.includes(state.surah+':'+v.id)?'★ محفوظة':'☆ حفظ')+'</button></div></article>'
  }).join('');
 }else{
  const page=state.pages[state.page],first=page?.[0];
  if(!first){$('content').innerHTML='<div class="empty">صفحة المصحف غير متاحة</div>';return}
  html+=pageButtons()+'<article class="quran-page '+(state.page<=2?'opening-page':'')+'" data-page-number="'+state.page+'"><div class="qpage-header"><span>الجزء '+num(first.juz)+'</span><span>سورة '+esc(surah(first.s).name)+'</span></div><div class="quran-text">'+page.map(ayahHtml).join('')+'</div><div class="qpage-footer"><span>'+num(state.page)+'</span></div></article><p class="mushaf-layout-status" id="mushafLayoutStatus" role="status">جارٍ ضبط أسطر الصفحة…</p>'+pageButtons(true)+'';
 }
 $('content').innerHTML=html;
 if(state.mode==='mushaf')upgradeMushaf(state.page);

 $('focusReader').onclick=()=>{const on=document.body.classList.toggle('reading-focus');$('focusReader').setAttribute('aria-pressed',String(on));$('focusReader').textContent=on?'إنهاء التركيز':'تركيز'};
}
function dhikrGoal(v){return Math.max(1,Number.parseInt(v.count,10)||1)}
function renderHisn(){
 if(state.devotion==='khatm'||state.devotion==='books'){DailyDevotion.library(state.devotion);return;}
 const completedToday=Object.entries(state.counts).filter(([key,n])=>{const [g,i]=key.split(':').map(Number),v=state.hisn[g]?.items[i];return v&&Number(n)>=dhikrGoal(v)}).length;
 const progressCard='<div class="hisn-today"><span class="hisn-today-icon">✺</span><span><b>أذكار اليوم</b><small>العدّاد يبدأ من جديد كل يوم، والتقدم محفوظ على جهازك.</small></span><strong>'+num(completedToday)+' ذكرًا</strong></div>';
 const filters=[['all','جميع الأبواب'],['الصباح','الصباح'],['المساء','المساء'],['النوم','النوم'],['الصلاة','الصلاة'],['fav','المفضلة']];
 const tabs='<div class="chips">'+filters.map(f=>'<button class="btn small '+(state.hisnFilter===f[0]?'flat':'')+'" data-filter="'+f[0]+'" aria-pressed="'+(state.hisnFilter===f[0])+'">'+f[1]+'</button>').join('')+'</div>';
 const found=state.hisn.map((c,i)=>({...c,i})).filter(c=>(state.hisnFilter==='all'||(state.hisnFilter==='fav'?c.items.some((_,i)=>state.fav.includes(c.i+':'+i)):norm(c.title).includes(norm(state.hisnFilter))))&&(!state.hisnSearch||norm(c.title).includes(norm(state.hisnSearch))||c.items.some(v=>norm(v.text).includes(norm(state.hisnSearch)))));
 if(found.length&&!found.some(c=>c.i===state.chapter))state.chapter=found[0].i;
 const list=found.map(c=>'<button class="chapter-button '+(c.i===state.chapter?'active':'')+'" data-chapter="'+c.i+'">'+esc(c.title)+' <small class="muted">('+num(c.items.length)+')</small></button>').join('');
 const c=state.hisn[state.chapter];
 const chapterDone=c.items.filter((v,i)=>(Number(state.counts[state.chapter+':'+i])||0)>=dhikrGoal(v)).length;
 const items=(found.length?c.items:[]).map((v,i)=>({...v,i})).filter(v=>(state.hisnFilter!=='fav'||state.fav.includes(state.chapter+':'+v.i))&&(!state.hisnSearch||norm(c.title).includes(norm(state.hisnSearch))||norm(v.text).includes(norm(state.hisnSearch))));
 const cards=items.map(v=>{
  const id=state.chapter+':'+v.i,goal=dhikrGoal(v),count=Math.min(goal,Number(state.counts[id])||0),complete=count>=goal;
  return '<article class="dhikr-card '+(complete?'done':'')+'"><div class="tag">الذكر '+num(v.i+1)+' <span class="pill">'+(complete?'✓ مكتمل':'المطلوب '+num(goal))+'</span></div><div class="dhikr-text">'+esc(v.text)+'</div><p class="dhikr-ref">'+esc(v.reference||'لا يوجد مرجع مذكور')+'</p><div class="count-row"><button class="btn primary count-button" data-count="'+id+'" '+(complete?'disabled':'')+'>'+(complete?'✓ أُكمل الذكر':'اضغط للعدّ')+' <strong>'+num(count)+' / '+num(goal)+'</strong></button><button class="btn small" data-reset="'+id+'">إعادة</button><button class="btn small" data-fav="'+id+'">'+(state.fav.includes(id)?'★ محفوظ':'☆ حفظ')+'</button><button class="btn small" data-copydhikr="'+id+'">نسخ</button><button class="btn small" data-homedhikr="'+id+'">إضافة للرئيسية</button></div></article>';
 }).join('');
 $('content').innerHTML='<div class="section-head"><h2>حصن المسلم</h2><div class="chips"><button class="btn small" data-devotion="books">مكتبة الأذكار</button><button class="btn small" data-devotion="khatm">أدعية الختم</button></div><span>'+num(state.hisn.length)+' بابًا · '+num(state.hisn.reduce((a,c)=>a+c.items.length,0))+' ذكرًا</span></div>'+progressCard+tabs+'<div class="two-col"><aside class="panel"><input id="hisnSearch" class="input" placeholder="ابحث في الأذكار…" value="'+esc(state.hisnSearch)+'"><div class="chapter-list">'+(list||'<div class="empty">لا توجد نتائج</div>')+'</div></aside><section><div class="section-head"><h2>'+(found.length?esc(c.title):'لا توجد نتائج')+'</h2><span>'+(found.length?num(chapterDone)+' / '+num(c.items.length)+' مكتمل':'')+'</span></div>'+(cards||'<div class="empty">لا توجد أذكار مطابقة</div>')+'</section></div>';
}
function renderAudio(){
 const r=AudioEngine.reciter(),prefs=AudioEngine.getPreferences(),chapterOnly=r.type==='surah';
 const surahs=state.quran.map(s=>'<option value="'+s.id+'" '+(s.id===state.surah?'selected':'')+'>'+esc(s.name)+'</option>').join('');
 const playButtons=chapterOnly?'<button class="btn primary" data-audiomode="surah">▶ تشغيل السورة</button><button class="btn" data-audiomode="quran">▶ متابعة السور</button>':'<button class="btn primary" data-audiomode="one">▶ الآية فقط</button><button class="btn" data-audiomode="surah">▶ نهاية السورة</button><button class="btn" data-audiomode="quran">▶ نهاية القرآن</button>';
 const verseField=chapterOnly?'':'<label for="audioAyah">الآية</label><input class="input" id="audioAyah" type="number" min="1" max="'+surah(state.surah).verses.length+'" value="'+state.ayah+'">';
 $('content').innerHTML='<div class="section-head"><h2>التلاوات</h2><span>'+AudioEngine.RECITERS.length+' قارئًا</span></div><section class="audio-card"><div class="audio-fields"><label for="readerSelect">القارئ</label><select id="readerSelect">'+AudioEngine.opts()+'</select><label for="audioSurah">السورة</label><select id="audioSurah">'+surahs+'</select>'+verseField+'</div><p class="muted">'+(chapterOnly?'التسجيل بصوت '+esc(r.name)+' متاح كسورة كاملة فقط، ولا يدعم الانتقال إلى آية محددة. عدد السور المتاحة: '+num(r.chapters.length)+'.':(r.type==='clip'?'مقاطع آيات من تسجيلات MP3Quran ذات التوقيتات المنشورة. قد يتطلب تجهيز المقطع إعادة المحاولة.':'تسجيلات مستقلة لكل آية بصوت '+esc(r.name)+'.'))+'</p><div class="chips">'+playButtons+'</div></section><section class="audio-card"><h2>الاستماع دون إنترنت</h2><div class="chips"><button class="btn primary" id="downloadSurah">↓ تنزيل السورة</button><button class="btn" id="cancelDownload" disabled>إيقاف</button><button class="btn" id="checkAudio">الملفات المحفوظة</button></div><div class="progressbar"><div id="downloadProgress"></div></div><p class="download-status" id="downloadStatus">'+(chapterOnly?'قد يمنع مصدر بعض التسجيلات التخزين في المتصفح.':'اختر السورة لتنزيل آياتها على جهازك.')+'</p></section><details class="audio-card audio-advanced"><summary>خيارات التشغيل</summary><div class="audio-fields"><label for="playbackSpeed">السرعة</label><select id="playbackSpeed">'+[[.75,'0.75×'],[1,'1×'],[1.25,'1.25×'],[1.5,'1.5×'],[2,'2×']].map(([v,label])=>'<option value="'+v+'" '+(prefs.speed===v?'selected':'')+'>'+label+'</option>').join('')+'</select><label for="repeatCount">التكرار</label><select id="repeatCount">'+[[1,'مرة'],[3,'3 مرات'],[5,'5 مرات'],[0,'دائمًا']].map(([v,label])=>'<option value="'+v+'" '+(prefs.repeat===v?'selected':'')+'>'+label+'</option>').join('')+'</select><label for="playbackVolume">الصوت</label><input id="playbackVolume" type="range" min="0" max="1" step=".05" value="'+prefs.volume+'"></div></details>';
}

const QCF_OFFLINE_CACHE='wird-qcf-v6';
let qcfDownloading=false,qcfStop=false;
async function downloadQCFOffline(){
 if(qcfDownloading)return;
 if(!('caches'in window)){toast('متصفحك لا يدعم حفظ الصفحات محليًا');return}
 qcfDownloading=true;qcfStop=false;
 let done=0,errors=0,cache;const total=1208;
 const status=$('qcfProgress');
 if(status)status.textContent='جاري حفظ 604 صفحة و604 خط…';
 try{
  if(navigator.storage?.persist)await navigator.storage.persist();
  cache=await caches.open(QCF_OFFLINE_CACHE);
  for(let page=1;page<=604;page++){
   if(qcfStop)break;
   const id=String(page).padStart(3,'0');
   for(const u of ['./data/mushaf/pages/page-'+id+'.json','./fonts/qcf/QCF2'+id+'.ttf']){
    if(qcfStop)break;
    try{if(!(await cache.match(u)))await cache.add(u);done++}
    catch(e){errors++;if(errors>5)throw new Error('الملفات غير متاحة أو المساحة غير كافية')}
   }
   if(page%5===0&&status)status.textContent='تم حفظ '+num(done)+' / '+num(total)+' ملفًا';
  }
  if(status)status.textContent=qcfStop?'توقف التنزيل، ويمكنك الاستكمال لاحقًا.':errors?'اكتمل جزء من الملفات وتعذّر تنزيل '+num(errors):'✓ أصبح مصحف المدينة بالخطوط والصفحات متاحًا دون إنترنت.';
 }catch(e){if(status)status.textContent='تعذر استكمال الحفظ: '+e.message}
 finally{qcfDownloading=false}
}
const TASBIH_ITEMS=['سُبْحَانَ اللَّهِ','الْحَمْدُ لِلَّهِ','اللَّهُ أَكْبَرُ','لَا إِلَهَ إِلَّا اللَّهُ','أَسْتَغْفِرُ اللَّهَ','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'];
function renderTasbih(){
 const selection=get('tasbih-selection',0),counts=get('tasbih-counts',{}),goal=get('tasbih-goal',33),n=Number(counts[selection])||0;
 const today=new Date().toLocaleDateString('en-CA'),daily=get('tasbih-daily',{date:today,total:0});
 const totalToday=daily.date===today?daily.total:0;
 $('content').innerHTML='<div class="section-head"><h2>المسبحة</h2><span>محفوظة على جهازك</span></div><section class="tasbih-panel"><div class="tasbih-options"><label>الذكر <select id="tasbihSelect">'+TASBIH_ITEMS.map((t,i)=>'<option value="'+i+'" '+(i===selection?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><label>الهدف <select id="tasbihGoal">'+[33,100,300,1000].map(x=>'<option value="'+x+'" '+(x===goal?'selected':'')+'>'+num(x)+'</option>').join('')+'</select></label></div><div class="tasbih-word">'+esc(TASBIH_ITEMS[selection])+'</div><button class="tasbih-button" data-tasbih-add aria-label="تسبيح، اضغط للزيادة"><small>اضغط للتسبيح</small><strong>'+num(n)+'</strong><span>الهدف '+num(goal)+'</span></button><div class="progressbar"><div style="width:'+Math.min(100,n/goal*100)+'%"></div></div><p class="tasbih-today">أذكار اليوم: <strong>'+num(totalToday)+'</strong></p><div class="chips tasbih-actions"><button class="btn" data-tasbih-minus>تراجع</button><button class="btn" data-tasbih-reset>تصفير</button><button class="btn primary" data-tasbih-next>الذكر التالي ←</button></div><small class="muted">يمكنك استخدام مفتاح المسافة في الكمبيوتر للعدّ.</small></section>';
}
function renderSettings(){
 $('content').innerHTML='<div class="section-head"><h2>الإعدادات</h2></div><div id="prayerSettings"></div><section class="settings-grid"><div class="audio-card"><h2>القراءة</h2><label>طريقة العرض <select id="settingsMode"><option value="plain" '+(state.mode==='plain'?'selected':'')+'>قراءة متصلة</option><option value="mushaf" '+(state.mode==='mushaf'?'selected':'')+'>المصحف · ترتيب الأسطر</option><option value="verses" '+(state.mode==='verses'?'selected':'')+'>آية بآية</option></select></label><label>الخط <select id="settingsFont">'+[['Naskh','نسخ واضح — الخط المعتمد']].map(([v,n])=>'<option value="'+v+'" '+(state.font===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>حجم الآيات <input id="settingsSize" type="range" min="22" max="46" value="'+state.size+'"></label></div><div class="audio-card"><h2>التطبيق</h2><label>المظهر <select id="settingsTheme"><option value="light" '+(!state.dark?'selected':'')+'>فاتح</option><option value="dark" '+(state.dark?'selected':'')+'>داكن</option></select></label><p class="muted">القرآن والأذكار محفوظان على الجهاز بعد التثبيت. التلاوات تُنزّل عند اختيارك من قسم الصوتيات.</p></div></section><details class="audio-card audio-advanced"><summary>فحص سلامة الملفات</summary><p class="muted">فحص النص والخطوط والتخزين المحلي.</p><button class="btn primary" id="runDiagnostics">بدء الفحص</button><div id="diagResults" role="status" aria-live="polite"></div></details>';
}
async function runDiagnostics(){
 const el=$('diagResults');if(!el)return;el.textContent='جارٍ فحص الملفات والاتصال…';
 const items=[];const add=(name,status,details)=>items.push({name,status,details});
 const all=state.quran.reduce((sum,x)=>sum+x.verses.length,0);
 add('ملف القرآن',state.quran.length===114&&all===6236?'ok':'error',state.quran.length+' سورة / '+all+' آية');
 add('حصن المسلم',state.hisn.length>=100?'ok':'error',state.hisn.length+' بابًا');
 for(const [name,url] of [['صفحة المصحف الأولى','./data/mushaf/pages/page-001.json'],['آخر صفحة من المصحف','./data/mushaf/pages/page-604.json'],['خط الصفحة الأولى','./fonts/qcf/QCF2001.ttf']]){
  try{const res=await fetch(url,{method:'HEAD',cache:'no-store'});add(name,res.ok?'ok':'error',res.ok?'موجود على هذا الجهاز أو الخادم':'رمز '+res.status)}catch(e){add(name,'error','غير متاح، قد يلزم تنزيل الملفات أولًا')}
 }
 try{const cache=await caches.open('wird-audio-v5');const keys=await cache.keys();add('التلاوات المحلية','info',keys.length+' ملفًا صوتيًا محفوظًا')}catch{add('التلاوات المحلية','warn','التخزين الصوتي غير متاح')}
 if(window.wirdDesktop){for(const [name,folder] of [['السديس','Abdurrahmaan_As-Sudais_192kbps'],['محمد أيوب','Muhammad_Ayyoub_128kbps']]){
  try{const res=await fetch('./offline-audio/'+folder+'/001001.mp3',{method:'HEAD'});add('نسخة ويندوز: '+name,res.ok?'ok':'error',res.ok?'ملفات الصوت المحلية متاحة':'تسجيل غير موجود')}catch{add('نسخة ويندوز: '+name,'error','تعذر الوصول لملف التلاوة')}
 }}else if(navigator.onLine){
  try{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);let response;try{response=await fetch('https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/001001.mp3',{method:'HEAD',signal:controller.signal})}finally{clearTimeout(timer)}add('مصدر السديس',response.ok?'ok':'warn','HTTP '+response.status)}catch{add('مصدر السديس','warn','تعذر فحص المصدر حاليًا')}
 }else add('مصدر السديس','info','الاختبار الشبكي متجاوز لأن الجهاز دون اتصال');
 try{const found=await Promise.all(['site.woff2','site.woff','site.ttf','site.otf'].map(async name=>{try{return (await fetch('./fonts/ui/'+name,{method:'HEAD'})).ok?name:null}catch{return null}}));const uploaded=found.find(Boolean);add('خط واجهة الموقع',uploaded?'ok':'info',uploaded?'مرفوع: '+uploaded:'لم يُرفع خط الواجهة بعد؛ يستخدم الموقع الخط الاحتياطي')}catch{}
 try{const estimate=await navigator.storage.estimate();add('مساحة تخزين الموقع','info',Math.round((estimate.usage||0)/1048576)+' ميجابايت مستخدمة')}catch{}
 el.innerHTML='<div class="diag-list">'+items.map(x=>'<div class="diag-item '+x.status+'"><b>'+esc(x.name)+'</b><span>'+esc(x.details)+'</span></div>').join('')+'</div>';
}
function renderSources(){
 const sources=[['مجمع الملك فهد لطباعة المصحف الشريف','الخطوط والنصوص والموارد القرآنية الرسمية، بما فيها بيانات بداية ونهاية السطر.','https://qurancomplex.gov.sa/quran-dev/'],['مجموعة خطوط مجمع الملك فهد','خطوط رسم المصحف الرسمي وخصائصها.','https://fonts.qurancomplex.gov.sa/'],['Quran Foundation','توثيق تخطيط المصحف وواجهات البيانات والتفسير، تحتاج بعض الواجهات بيانات اعتماد.','https://quran.foundation/'],['Quran.com للمطورين','وثائق وموارد المطورين المرتبطة بالمصحف.','https://quran.com/ar/developers'],['Al Quran Cloud','المصدر المستخدم لملف النص العثماني الأساسي في الموقع.','https://alquran.cloud/api'],['EveryAyah','مصدر ملفات التلاوة الصوتية آيةً آية؛ يخضع استخدامها لشروط الناشر.','https://everyayah.com/'],['خطوط مصحف المدينة QCF V2 / QUL','تنضيد الأسطر وعددها وخط كل صفحة، من مرآة بيانات مجمع الملك فهد وQUL. حقوقها محفوظة لأصحابها.','https://github.com/manaf/KFGQPC-Madinah-Mushaf'],['HisnElMuslim (MIT)','بيانات حصن المسلم ومراجع الأذكار، الكتاب لسعيد بن علي بن وهف القحطاني.','https://github.com/asellam/HisnElMuslim']];
 $('content').innerHTML='<div class="section-head"><h2>المصادر والتراخيص</h2><span>شفافية المصدر وحقوق الاستخدام</span></div><p class="muted">وجود رابط لمصدر لا يعني أن جميع محتوياته مدمجة حاليًا في التطبيق أو أن كل التسجيلات من إنتاج ذلك المصدر.</p><div class="sources-grid">'+sources.map(([n,d,u])=>'<article class="audio-card"><h2>'+esc(n)+'</h2><p>'+esc(d)+'</p><a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'" class="btn small">فتح المصدر</a></article>').join('')+'</div><div class="notice">تعتمد النسخة الحالية للنص على Al Quran Cloud. يستخدم العرض النصي ترتيب الأسطر من QUL متى تطابقت الكلمات؛ ولا يعرض صور صفحات. المطابقة البصرية الكاملة تحتاج تدقيقًا إضافيًا.</div>';
}
function paintVerses(scroll=false){
 document.querySelectorAll('.verse-playing,.verse-found').forEach(n=>n.classList.remove('verse-playing','verse-found'));
 if(state.view!=='quran')return;
 for(const [key,cls] of [[state.searchTarget,'verse-found'],[state.playing,'verse-playing']]){if(!key)continue;const node=$('ayah-'+key.replace(':','-'));if(node){node.classList.add(cls);document.querySelectorAll('.printed-word[data-ayah="'+key+'"]').forEach(n=>n.classList.add(cls));if(scroll&&((state.playing&&key===state.playing)||(!state.playing&&key===state.searchTarget)))node.scrollIntoView({block:'center',behavior:'auto'})}}
}
function followAudio(v){state.playing=v?v.s+':'+v.id:null;if(state.view!=='quran'){return}if(v){const page=printedPage(v.s,v.id);if(state.surah!==v.s||(state.mode==='mushaf'&&state.page!==page)){state.surah=v.s;state.page=page;state.ayah=v.id;history.replaceState(null,'','#quran/'+v.s+'/'+v.id);render()}}paintVerses(Boolean(v))}
function closeDrawer(){state.selected=null;$('verseDrawer').hidden=true;$('overlay').hidden=true}
function openDrawer(s,a){const v=verse(s,a);if(!v)return;state.selected={s,a};$('drawerTitle').textContent='سورة '+surah(s).name+' · الآية '+num(a);$('drawerText').textContent=basmala({...v,s}).text;$('drawerBookmark').textContent=state.marks.includes(s+':'+a)?'★ إزالة العلامة':'☆ حفظ العلامة';$('verseDrawer').hidden=false;$('overlay').hidden=false;VerseStudy.reset(s,a);updateDrawerAudio()}
function mark(s,a){const key=s+':'+a;state.marks=state.marks.includes(key)?state.marks.filter(v=>v!==key):[...state.marks,key];save('marks',state.marks);toast('تم تحديث العلامة المرجعية');closeDrawer();render()}
function pair(text){const [s,a]=String(text).split(':').map(Number);return verse(s,a)?{s,a}:null}
function searchView(value){
 state.search=String(value||'').trim();
 const matches=qSearch(state.search,120);
 $('content').innerHTML='<div class="section-head"><h2>البحث في القرآن الكريم</h2><span>'+num(matches.length)+(matches.length===120?' نتيجة أولى':' نتيجة')+'</span></div>'+qSearchBar()+matches.map(v=>v.type==='surah'?'<button class="search-result" data-surah="'+v.s+'"><span class="tag">سورة</span><p>'+qHighlight(v.name,state.search)+'</p><small>فتح السورة ←</small></button>':'<button class="search-result" data-open="'+v.s+':'+v.id+'"><span class="tag">سورة '+esc(surah(v.s).name)+' · الآية '+num(v.id)+'</span><p>'+qHighlight(basmala(v).text,state.search)+'</p><small>فتح موضع الآية ←</small></button>').join('')+(matches.length?'':'<div class="empty">ما ظهرت نتائج. جرّب البحث بكلمة أقصر أو رقم السورة والآية.</div>');
}
function handleClick(e){
 const t=e.target.closest('button,[data-ayah]');if(!t)return;
 if(t.dataset.printed){state.searchTarget=null;state.mode='mushaf';save('mode',state.mode);go('quran',state.last.s,state.last.a);return}
 if(t.dataset.homedhikr){const [g,i]=t.dataset.homedhikr.split(':').map(Number),v=state.hisn[g]?.items[i];if(v)DailyDevotion.add({key:'hisn:'+g+':'+i,text:v.text,ref:'حصن المسلم · '+state.hisn[g].title+(v.reference?' · '+v.reference:''),book:'حصن المسلم',url:'#adhkar'});return}
 if(t.dataset.devotion){const v=t.dataset.devotion;state.devotion=['khatm','books'].includes(v)?v:null;state.hisnSearch='';state.hisnFilter=({morning:'الصباح',evening:'المساء',sleep:'النوم',prayers:'الصلاة'})[v]||'all';go('adhkar');return}
 if(t.dataset.go){state.devotion=null;go(t.dataset.go);return}
 if(t.hasAttribute('data-tasbih-add')||t.hasAttribute('data-tasbih-minus')||t.hasAttribute('data-tasbih-reset')||t.hasAttribute('data-tasbih-next')){const selected=get('tasbih-selection',0),counts=get('tasbih-counts',{});if(t.hasAttribute('data-tasbih-next'))save('tasbih-selection',(selected+1)%TASBIH_ITEMS.length);else if(t.hasAttribute('data-tasbih-reset'))counts[selected]=0;else if(t.hasAttribute('data-tasbih-minus'))counts[selected]=Math.max(0,(counts[selected]||0)-1);else{counts[selected]=(counts[selected]||0)+1;const today=new Date().toLocaleDateString('en-CA'),daily=get('tasbih-daily',{date:today,total:0});save('tasbih-daily',{date:today,total:(daily.date===today?daily.total:0)+1});if(navigator.vibrate)navigator.vibrate(15)}save('tasbih-counts',counts);render();return}
 if(t.dataset.surah){state.searchTarget=null;go('quran',Number(t.dataset.surah),1);return}
 if(t.hasAttribute('data-resume')){state.searchTarget=null;go('quran',state.last.s,state.last.a);return}
 if(t.dataset.open){const v=pair(t.dataset.open);if(v){state.searchTarget=t.dataset.open;go('quran',v.s,v.a);requestAnimationFrame(()=>requestAnimationFrame(()=>paintVerses(true)))}return}
 if(t.dataset.ayah){if(window.getSelection()?.toString().trim())return;const v=pair(t.dataset.ayah);if(v)openDrawer(v.s,v.a);return}
 if(t.dataset.mark){const v=pair(t.dataset.mark);if(v)mark(v.s,v.a);return}
 if(t.dataset.page){location.hash='#page/'+Math.max(1,Math.min(604,state.page+Number(t.dataset.page)));return}
 if(t.dataset.size){state.size=Math.max(22,Math.min(46,state.size+Number(t.dataset.size)));save('size',state.size);render();return}
 if(t.dataset.filter){state.hisnFilter=t.dataset.filter;state.hisnSearch='';render();return}
 if(t.dataset.chapter){state.chapter=Number(t.dataset.chapter);render();return}
 if(t.dataset.count){refreshCounts();const k=t.dataset.count,[g,i]=k.split(':').map(Number),v=state.hisn[g].items[i];state.counts[k]=Math.min(dhikrGoal(v),(Number(state.counts[k])||0)+1);save('counts-day-'+dayKey(),state.counts);render();return}
 if(t.dataset.reset){refreshCounts();state.counts[t.dataset.reset]=0;save('counts-day-'+dayKey(),state.counts);render();return}
 if(t.dataset.fav){const k=t.dataset.fav;state.fav=state.fav.includes(k)?state.fav.filter(x=>x!==k):[...state.fav,k];save('fav',state.fav);render();return}
 if(t.dataset.copydhikr){const [g,i]=t.dataset.copydhikr.split(':').map(Number);navigator.clipboard.writeText(state.hisn[g].items[i].text).then(()=>toast('تم نسخ الذكر')).catch(()=>toast('تعذر النسخ'));return}
 if(t.dataset.playmode){if(state.selected)AudioEngine.start(state.selected.s,state.selected.a,t.dataset.playmode);return}
 if(t.dataset.audiomode){AudioEngine.start(state.surah,AudioEngine.reciter().type==='surah'?1:state.ayah,t.dataset.audiomode);return}
 if(t.id==='searchButton'||t.id==='searchAll'){searchView($('mainSearch')?.value||state.search);return}
 if(t.id==='clearSearch'){state.search='';render();return}
 if(t.id==='downloadSurah'){AudioEngine.download(state.surah);return}
 if(t.id==='downloadQCF'){downloadQCFOffline();return}
 if(t.id==='runDiagnostics'){runDiagnostics();return}
 if(t.id==='stopQCF'){qcfStop=true;return}
 if(t.id==='cancelDownload'){AudioEngine.abort();return}
 if(t.id==='checkAudio'){AudioEngine.check(state.surah);return}
}
function events(){
 document.addEventListener('click',handleClick);
 document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='surahSelect')go('quran',Number(t.value),1);
  else if(t.id==='modeSelect'){state.mode=t.value;save('mode',state.mode);if(t.value==='plain'&&state.font==='Hafs'){state.font='Naskh';save('font',state.font)}render()}
  else if(t.id==='fontSelect'){state.font='Naskh';save('font',state.font);render()}
  else if(t.id==='pageInput'||t.id==='pageInputBottom')location.hash='#page/'+Math.max(1,Math.min(604,Number(t.value)||1));
  else if(t.id==='readerSelect')AudioEngine.changeReciter(t.value);
  else if(t.id==='audioSurah'){state.surah=Number(t.value);state.ayah=1;render()}
  else if(t.id==='tasbihSelect'){save('tasbih-selection',Number(t.value));render()}
  else if(t.id==='tasbihGoal'){save('tasbih-goal',Number(t.value));render()}
  else if(t.id==='settingsMode'){state.mode=t.value;save('mode',state.mode);if(t.value==='plain'&&state.font==='Hafs'){state.font='Naskh';save('font',state.font)}render()}
  else if(t.id==='settingsFont'){state.font='Naskh';save('font',state.font);render()}
  else if(t.id==='settingsTheme'){state.dark=t.value==='dark';save('dark',state.dark);render()}
  else if(t.id==='settingsSize'){state.size=Number(t.value);save('size',state.size);render()}
  else if(t.id==='quranFontSize'){state.size=Number(t.value);save('size',state.size);render()}
  else if(t.id==='playbackSpeed'){AudioEngine.setSpeed(Number(t.value))}
  else if(t.id==='repeatCount'){AudioEngine.setRepeat(Number(t.value))}
  else if(t.id==='playbackVolume'){AudioEngine.setVolume(Number(t.value))}
  else if(t.id==='audioAyah'){state.ayah=Math.max(1,Math.min(surah(state.surah).verses.length,Math.trunc(Number(t.value)||1)));t.value=state.ayah}
 });
 let pending;
 document.addEventListener('input',e=>{
  if(e.target.id==='mainSearch'){state.search=e.target.value;clearTimeout(pending);pending=setTimeout(qSuggestions,90)}
  if(e.target.id==='hisnSearch'){state.hisnSearch=e.target.value;const pos=e.target.selectionStart;clearTimeout(pending);pending=setTimeout(()=>{if(state.view!=='adhkar')return;render();const input=$('hisnSearch');input?.focus();input?.setSelectionRange(pos,pos)},240)}
 });
 $('navMore').onclick=()=>{const more=$('navMore'),extra=$('navExtra');const isOpen=extra.classList.toggle('open');more.setAttribute('aria-expanded',String(isOpen))};
 $('theme').onclick=()=>{state.dark=!state.dark;save('dark',state.dark);look()};
 $('drawerClose').onclick=closeDrawer;$('overlay').onclick=closeDrawer;
 $('drawerBookmark').onclick=()=>{if(state.selected)mark(state.selected.s,state.selected.a)};
 $('drawerLast').onclick=()=>{if(!state.selected)return;state.last=state.selected;save('last',state.last);toast('تم حفظ موضع القراءة');closeDrawer()};
 $('drawerHome').onclick=()=>{if(!state.selected)return;const {s,a}=state.selected,v=verse(s,a);if(v)DailyDevotion.add({key:'ayah:'+s+':'+a,text:v.text,ref:'سورة '+surah(s).name+' · الآية '+num(a),book:'القرآن الكريم',url:'#quran/'+s+'/'+a})};
 $('drawerCopy').onclick=()=>{if(!state.selected)return;navigator.clipboard.writeText(basmala({...verse(state.selected.s,state.selected.a),s:state.selected.s}).text).then(()=>{toast('تم نسخ الآية');closeDrawer()}).catch(()=>toast('تعذر النسخ'))};
 // Verse action buttons are handled once by the delegated document click listener.
 document.addEventListener('click',e=>{if(!e.target.closest('.smart-search')){const list=$('searchSuggestions');if(list)list.hidden=true;$('mainSearch')?.setAttribute('aria-expanded','false')}if(!e.target.closest('.horizontal-nav'))closeMoreMenu()});
 document.addEventListener('focusin',e=>{if(e.target.id==='mainSearch')qSuggestions()});
 document.addEventListener('keydown',e=>{if(state.view==='tasbih'&&e.code==='Space'&&!e.repeat&&!e.target.closest('button,input,select,textarea')){e.preventDefault();document.querySelector('[data-tasbih-add]')?.click();return}if(e.target.id==='mainSearch'&&e.key==='Enter'){e.preventDefault();searchView(e.target.value);return}if(e.target.id==='mainSearch'&&e.key==='ArrowDown'){const option=document.querySelector('.search-suggestion');if(option){e.preventDefault();option.focus()}return}if(e.key==='Escape'){const list=$('searchSuggestions');if(list)list.hidden=true}if(e.key==='Escape'){closeDrawer();closeMoreMenu();document.body.classList.remove('reading-focus');const b=$('focusReader');if(b){b.textContent='تركيز';b.setAttribute('aria-pressed','false')}}if((e.key==='Enter'||e.key===' ')&&e.target.matches('.ayah,.plain-verse,.printed-word')){e.preventDefault();e.target.click()}});
 window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#adhkar'))state.devotion=null;route()});
}
window.W={state,render,closeDrawer,save,toast,num,printedPage,followAudio,updateDrawerAudio};
async function init(){
 events();AudioEngine.init();look();
 try{
  const [qr,hr]=await Promise.all([fetch('./data/quran.json'),fetch('./data/hisn.json')]);
  if(!qr.ok||!hr.ok)throw Error('تعذّر جلب ملفات البيانات');
  const [q,h]=await Promise.all([qr.json(),hr.json()]);
  if(!Array.isArray(q)||q.length!==114||q.reduce((n,s)=>n+s.verses.length,0)!==6236)throw Error('بيانات المصحف غير مكتملة');
  if(!Array.isArray(h)||h.length<100)throw Error('بيانات الأذكار غير مكتملة');
  state.quran=q;state.hisn=h;state.pages=Array.from({length:605},()=>[]);
  let global=0;
  for(const s of q)for(const v of s.verses){
   const item={...v,s:s.id,global:++global};
   if(!Number.isInteger(item.page)||item.page<1||item.page>604)throw Error('خطأ في ترقيم صفحات المصحف');
   state.flat.push(item);state.pages[v.page].push(item);
  }
  if(state.pages.slice(1).some(p=>!p.length))throw Error('بيانات إحدى الصفحات ناقصة');
  try{
   const res=await fetch('./data/reciters-extra.json');
   if(res.ok){const catalog=await res.json();AudioEngine.setExtras(catalog.reciters)}
  }catch{}
  if(!AudioEngine.RECITERS.some(r=>r.id===state.reciter)){state.reciter='ar.sudais';save('reciter',state.reciter)}
  if(!Array.isArray(state.marks))state.marks=[];if(!Array.isArray(state.fav))state.fav=[];if(!state.counts||typeof state.counts!=='object')state.counts={};state.size=Math.max(22,Math.min(46,Number(state.size)||32));
  if(!verse(state.last?.s,state.last?.a))state.last={s:1,a:1};
  try{
   const res=await fetch('./data/mushaf/verse-page-index.json');
   if(res.ok){const idx=await res.json();if(idx.version===1&&idx.firstByPage?.length===604&&idx.overrides)state.qcfIndex=idx;}
  }catch{}
  route();
 }catch(e){$('content').innerHTML='<div class="empty">تعذر تشغيل الموقع: '+esc(e.message)+'<p>افتح الموقع أثناء الاتصال بالإنترنت ثم أعد المحاولة.</p></div>'}
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
function updateDrawerAudio(){const select=$('drawerReciter'),notice=$('drawerAudioNotice');if(!select||!notice||!state.selected)return;select.innerHTML=AudioEngine.opts();select.onchange=()=>AudioEngine.changeReciter(select.value);const r=AudioEngine.reciter(),limited=r.type==='surah',a=state.selected.a;for(const btn of document.querySelectorAll('[data-playmode]'))btn.disabled=limited&&(btn.dataset.playmode==='one'||a!==1||!AudioEngine.surahURL(r,state.selected.s));notice.textContent=limited?'هذا التسجيل سورة كاملة؛ لتشغيل الآية المحددة اختر قارئًا يدعم آية بآية.':'يبدأ التشغيل من الآية المحددة بصوت '+r.name;}
