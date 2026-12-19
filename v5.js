'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const num=v=>Number(v).toLocaleString('ar-SA');
const dayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function get(k,defaultValue){for(const name of ['wird5:'+k,'wird4:'+k])try{const raw=localStorage.getItem(name);if(raw!==null){
 const value=JSON.parse(raw);
 if(Array.isArray(defaultValue)){if(Array.isArray(value))return value}
 else if(defaultValue&&typeof defaultValue==='object'){if(value&&typeof value==='object'&&!Array.isArray(value))return value}
 else if(typeof value===typeof defaultValue&&(typeof value!=='number'||Number.isFinite(value)))return value
 }}catch{}return defaultValue}
function save(k,v){try{localStorage.setItem('wird5:'+k,JSON.stringify(v))}catch{}}
const state={quran:[],hisn:[],flat:[],pages:[],qcfIndex:null,view:'home',surah:1,ayah:1,page:1,chapter:0,hisnFilter:'all',hisnSearch:'',mode:(()=>{const saved=get('mode','mushaf');return saved==='printed'?'mushaf':['mushaf','plain','verses'].includes(saved)?saved:'mushaf'})(),font:(()=>{const f=get('font','Hafs');return ['Naskh','Hafs','Digital'].includes(f)?f:'Hafs'})(),size:get('size',32),dark:get('dark',false),marks:get('marks',[]),last:get('last',{s:1,a:1}),fav:get('fav',[]),counts:get('counts-day-'+dayKey(),{}),reciter:get('reciter','ar.sudais'),selected:null,search:'',searchTarget:null,playing:null};
// Validate the saved reader only after loading the full catalog.
let countsDate=dayKey();
function refreshCounts(){const d=dayKey();if(countsDate!==d){countsDate=d;state.counts=get('counts-day-'+d,{})}}
let toastTimeout;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,3200)}
// Plain Arabic labels keep Quranic combining signs out of UI fonts. Verse text stays intact.
const surahLabels='الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس'.split('|');
const surah=s=>state.quran[Number(s)-1];
const verse=(s,a)=>surah(s)?.verses[Number(a)-1];
const printedPage=(s,a)=>state.qcfIndex?.overrides?.[s+':'+a]||verse(s,a)?.page||1;
function look(){
 document.body.classList.toggle('dark',state.dark);
 iconButton('theme',state.dark?'sun':'moon',state.dark?'تفعيل الوضع الفاتح':'تفعيل الوضع الداكن');
 document.documentElement.style.setProperty('--qsize',state.size+'px');
 document.documentElement.style.setProperty('--qfont',({Hafs:'WirdHafs',Naskh:'WirdNaskh',Digital:'WirdDigital'}[state.font]||'WirdHafs')+',"Traditional Arabic",serif');
 Reading.apply();
 document.querySelectorAll('[data-view]').forEach(n=>{const active=n.dataset.view===state.view||(state.view==='quran'&&n.dataset.view==='library');n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')});
}
function head(){
 const info={
 error:['تعذّر عرض الصفحة',''],
 home:['منصة القرآن الكريم',''],rotation:['مختارات الرئيسية',''],library:['المصحف الشريف','فهرس السور'],plan:['خطة الختمة',''],qibla:['اتجاه القبلة',''],
 quran:['المصحف الشريف','المصحف الشريف'],
 adhkar:['الأذكار وحصن المسلم','حصن المسلم مع العدادات والمراجع'],
 audio:['التلاوات الصوتية','استماع مباشر وتنزيل للاستماع دون إنترنت'],
 saved:['العلامات المرجعية','آياتك وموضع متابعتك'],
 tasbih:['المسبحة الإلكترونية','تسبيح وذكر بعداد محفوظ على جهازك'],
 prayer:['مواقيت الصلاة','حسب موقعك أو المدينة التي تختارها'],
 settings:['الإعدادات','خصّص تجربة القراءة والصوتيات'],
 storage:['مركز التخزين',''],fatwa:['الفتاوى الشرعية',''],sources:['المصادر الشرعية','القرآن والتفسير والحديث والفتاوى']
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
 try{routeView()}catch(e){console.error(e);state.view='error';SiteErrors.show('runtime')}
}
function routeView(){
 WorshipTools.leave();SaudiLocation.listen(null);
 window.scrollTo(0,0);
 document.body.classList.remove('reading-focus');closeMoreMenu();closeDrawer();
 const integer=(n,fallback,min,max)=>Math.max(min,Math.min(max,Math.trunc(Number(n)||fallback)));
 const parts=location.hash.slice(1).split('/'),v=parts[0];
 const valid=(value,limit)=>/^\d+$/.test(value)&&+value>=1&&+value<=limit;
 const missing=(v==='page'&&(parts.length!==2||!valid(parts[1],604)))||
  (v==='quran'&&(parts.length>3||parts.length>1&&!valid(parts[1],114)||parts.length>2&&!valid(parts[2],surah(+parts[1])?.verses.length)))||
  (v==='settings'&&parts.length>1&&(parts.length>2||!['prayerSettings','iqamaPrefs','offlineSettings'].includes(parts[1])))||
  (parts.length>1&&!['page','quran','settings','sources','error'].includes(v));
 if(missing||v==='error'){
  state.view='error';state.errorCode=missing?'404':parts[1];render();return;
 }
 if(v==='page'){
  state.view='quran';state.page=integer(parts[1],1,1,604);
  const exact=state.qcfIndex?.firstByPage?.[state.page-1];const first=state.pages[state.page][0];state.surah=exact?.[0]||first?.s||1;state.ayah=exact?.[1]||first?.id||1;
 }else if(v==='quran'){
  state.view='quran';state.surah=integer(parts[1],state.last.s||1,1,114);
  state.ayah=integer(parts[2],1,1,surah(state.surah)?.verses.length||1);
  state.page=printedPage(state.surah,state.ayah);
 }else state.view=['home','library','plan','qibla','adhkar','audio','saved','tasbih','settings','sources','prayer','rotation','fatwa','storage'].includes(v)?v:v?'error':'home';
 if(state.view==='error')state.errorCode='404';
 render();
 if(v==='settings'&&['prayerSettings','iqamaPrefs','offlineSettings'].includes(parts[1]))requestAnimationFrame(()=>$(parts[1])?.scrollIntoView({block:'start'}));
 if(state.view==='quran'&&v==='quran'){const key='ayah-'+state.surah+'-'+state.ayah;requestAnimationFrame(()=>{const node=$(key);if(node&&state.view==='quran'&&state.ayah>1)node.scrollIntoView({block:'center',behavior:'auto'})})}
}
function render(){
 if(!state.quran.length||!state.hisn.length)return;
 refreshCounts();look();head();document.body.dataset.screen=state.view;
 if(state.view==='error')return SiteErrors.show(state.errorCode);
 if(state.view==='home'){renderHome();PrayerView.render('homePrayer');CalendarView.render('homeCalendar');DailyDevotion.render();}
 if(state.view==='library')Reading.index();
 if(state.view==='rotation')DailyDevotion.manage();
 if(state.view==='plan')WorshipTools.plan();
 if(state.view==='qibla')WorshipTools.qibla();
 if(state.view==='quran')renderQuran();
 if(state.view==='adhkar'){renderHisn();DhikrSession.mount()}
 if(state.view==='audio'){renderAudio();AudioEngine.renderBulk('bulkAudio');}
 if(state.view==='saved')renderSaved();
 if(state.view==='tasbih')renderTasbih();
 if(state.view==='settings'){Reading.settings();PrayerView.settings('prayerSettings');OfflineKit.render('offlineSettings');}
 if(state.view==='sources'){renderSources();Knowledge.sources();}
 if(state.view==='fatwa')Knowledge.fatwa();
 if(state.view==='storage'){ $('content').innerHTML='<div class="page-intro"><h2>مركز التخزين</h2><p>إدارة المحتوى المحفوظ على هذا الجهاز.</p></div><div id="offlineSettings"></div><div id="storageInventory"></div><div id="bulkAudio"></div>';OfflineKit.render('offlineSettings');OfflineKit.inventory();AudioEngine.renderBulk('bulkAudio');}
 if(state.view==='prayer')PrayerView.render();
 if(state.view==='quran')paintVerses();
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
 return '<div class="smart-search"><div class="smart-search-field"><span class="smart-search-symbol" aria-hidden="true">'+uiIcon('search')+'</span><input id="mainSearch" type="search" class="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="searchSuggestions" autocomplete="off" placeholder="ابحث عن آية، كلمة، سورة، أو اكتب 2:255" value="'+esc(state.search)+'"><button type="button" id="searchButton" class="btn primary">بحث</button></div><div class="search-suggestions" id="searchSuggestions" role="listbox" hidden></div></div>';
}
function qSuggestions(){
 const field=$('mainSearch'),list=$('searchSuggestions');if(!field||!list)return;
 state.search=field.value;const q=field.value.trim();if(!q){list.hidden=true;field.setAttribute('aria-expanded','false');return}
 const hits=qSearch(q,8);
 list.innerHTML='<div class="search-suggestion-header">نتائج مقترحة <span>'+num(hits.length)+'</span></div>'+hits.map(v=>v.type==='surah'?'<button type="button" class="search-suggestion" role="option" data-surah="'+v.s+'"><span class="result-kind">سورة</span><span><b>'+qHighlight(v.name,q)+'</b><small>الانتقال إلى السورة</small></span><span class="result-arrow">←</span></button>':'<button type="button" class="search-suggestion" role="option" data-open="'+v.s+':'+v.id+'"><span class="result-kind">آية '+num(v.id)+'</span><span><b>سورة '+esc(surah(v.s).name)+'</b><small>'+qHighlight(safeSnippet(basmala(v).text),q)+'</small></span><span class="result-arrow">←</span></button>').join('')+(!hits.length?'<div class="search-empty">لم نجد نتائج، جرّب كلمة أقصر.</div>':'')+'<button id="searchAll" type="button" class="search-all">عرض جميع نتائج البحث ←</button>';
 list.hidden=false;field.setAttribute('aria-expanded','true');
}

function renderHome(){
 const tile=(id,title,sub,attr='data-go')=>'<button class="feature" '+attr+'="'+id+'"><span class="feature-icon">'+uiIcon(id)+'</span><span class="feature-label"><strong>'+title+'</strong><small>'+sub+'</small></span><span class="tile-arrow">'+uiIcon('chevron')+'</span></button>';
 $('content').innerHTML='<div class="home-layout new-home"><section class="home-masthead"><div class="masthead-heading"><div><span class="overline">منصة القرآن الكريم</span><h1>وردك اليومي</h1></div><div class="masthead-date" id="homeDateLine"></div></div><div id="homePrayer"></div></section><section class="home-calendar-wrap" id="homeCalendar"></section><div class="home-featured"><section class="resume-card"><div class="resume-info"><span class="overline">المصحف الشريف</span><h2>سورة '+esc(surah(state.last.s).name)+'</h2><p>آخر موضع محفوظ · الآية '+num(state.last.a)+'</p><div class="resume-buttons"><button class="btn primary" data-resume>'+uiIcon('book')+' متابعة القراءة</button><a class="btn" href="#library">'+uiIcon('list')+' الفهرس</a></div></div><div class="resume-art">'+Reading.cover()+'</div></section><section id="dailyDevotion" class="daily-devotion"></section></div><section class="home-section"><div class="section-head"><h2>الأذكار اليومية</h2><a href="#adhkar">جميع الأذكار '+uiIcon('chevron')+'</a></div><div class="daily-grid">'+tile('morning','أذكار الصباح','ورد الصباح','data-devotion')+tile('evening','أذكار المساء','ورد المساء','data-devotion')+tile('sleep','أذكار النوم','قبل النوم','data-devotion')+tile('prayers','أذكار الصلاة','بعد الصلاة','data-devotion')+'</div></section><section class="home-section"><div class="section-head"><h2>الخدمات</h2></div><div class="home-links">'+tile('plan','خطة الختمة','تنظيم القراءة')+tile('qibla','القبلة','اتجاه الكعبة')+tile('tasbih','المسبحة','عداد الذكر')+'</div></section>'+Reading.studyTools()+'</div>';
 const dates=CalendarView.formatBoth();$('homeDateLine').textContent=dates.hijri+' · '+dates.gregorian;
}
function renderSaved(){
 const rows=state.marks.map(key=>{const parts=key.split(':').map(Number),v=verse(parts[0],parts[1]);if(!v)return '';return '<button class="search-result" data-open="'+parts[0]+':'+parts[1]+'"><span class="tag">سورة '+esc(surah(parts[0]).name)+' · الآية '+num(parts[1])+'</span><p>'+esc(basmala({...v,s:parts[0]}).text)+'</p><small>فتح الموضع ←</small></button>'}).join('');
 $('content').innerHTML='<div class="section-head"><h2>آياتك المحفوظة</h2><button class="btn small" data-resume>'+uiIcon('saved')+' آخر موضع قراءة</button></div>'+(rows||'<div class="empty">لا توجد علامات مرجعية حتى الآن. افتح آية واضغط حفظ.</div>')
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
 if(v.id===1){header='<div class="surah-divider">سورة '+esc(surah(v.s).name)+'</div>';if(v.s!==1&&v.s!==9)header+='<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>'}
 const info=basmala(v);
 return header+'<span class="ayah" role="button" tabindex="0" id="ayah-'+v.s+'-'+v.id+'" data-ayah="'+v.s+':'+v.id+'">'+esc(info.text)+' <span class="ayah-end-normal">﴿'+num(v.id)+'﴾</span> </span>';
}
function toolbar(){
 const choose=state.quran.map(s=>'<option value="'+s.id+'" '+(state.surah===s.id?'selected':'')+'>'+esc(s.name)+'</option>').join('');
 const chosenMode=state.mode;
 const modes=[['mushaf','مصحف المدينة'],['plain','قراءة متصلة'],['verses','آية بآية']].map(([id,label])=>'<option value="'+id+'" '+(chosenMode===id?'selected':'')+'>'+label+'</option>').join('');
 return '<div class="reader-controls reader-controls-simple"><div class="reader-main"><label>السورة<select id="surahSelect" aria-label="اختر السورة">'+choose+'</select></label><label>طريقة العرض<select id="modeSelect" aria-label="طريقة عرض القرآن">'+modes+'</select></label></div><details class="reader-extra"><summary>تصميم الصفحة وحجم الخط</summary>'+Reading.controls()+'</details></div>';
}
function pageButtons(secondary=false){
 return '<div class="pagenav"><button class="btn small" data-page="-1" '+(state.page===1?'disabled':'')+'>→ السابقة</button><label>صفحة <input class="input" aria-label="رقم صفحة المصحف" id="'+(secondary?'pageInputBottom':'pageInput')+'" type="number" min="1" max="604" value="'+state.page+'"> من ٦٠٤</label><button class="btn small" data-page="1" '+(state.page===604?'disabled':'')+'>التالية ←</button></div>';
}
// Only paint a page's calligraphy after its own bundled font loads.
 // Unicode beneath the ink remains selectable, searchable and accessible.
async function pageFont(page){
 const family='Madinah'+page;
 if([...document.fonts].some(f=>f.family===family&&f.status==='loaded'))return family;
 const url='./fonts/qcf/QCF2'+String(page).padStart(3,'0')+'.ttf';
 const bytes=await AssetIntegrity.fetchBytes(url);
 const face=await new FontFace(family,bytes).load();
 document.fonts.add(face);
 return family;
}
async function paintCalligraphy(target,page,layout){
 if(!window.FontFace||!document.fonts)return;
 const words=[...target.querySelectorAll('.printed-word')],glyphs=layout.lines.flatMap(l=>l.words||[]);
 if(words.length!==glyphs.length||glyphs.some(w=>!w.qpcV2||!/^[\uFB50-\uFDFF]+$/u.test(w.qpcV2)))return;
 try{
  const family=await pageFont(page);
  if(!target.isConnected)return;
  words.forEach((word,i)=>word.dataset.ink=glyphs[i].qpcV2);
  target.style.setProperty('--page-font',family);
  target.classList.add('madinah-ink');
  fitTextLines(target);
 }catch{} // A page without its font still has the complete Uthmani text.
}
async function paintBasmala(){
 if(!document.querySelector('.printed-basmala,.plain-basmala,.basmala'))return;
 try{await pageFont(1);document.documentElement.classList.add('opening-ink')}catch{}
}
window.addEventListener('resize',()=>requestAnimationFrame(()=>fitTextLines(document.querySelector('.quran-text'))));

// The underlying text and copy actions always use Unicode, even with Madinah ink.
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
 const url='./data/mushaf/pages/page-'+String(page).padStart(3,'0')+'.json';const res=await OfflineKit.localPage(url)||await fetch(url);if(!res.ok){fallback();return}
 const layout=await AssetIntegrity.json(url,res);if(!target.isConnected||state.page!==page||state.mode!=='mushaf'||layout.page!==page)return;
 const canonical=new Map(state.pages[page].map(v=>[v.s+':'+v.id,basmala(v).text.trim().split(/\s+/)]));
 // A standalone Quranic stop symbol is visually attached to the previous
 // orthographic word but its original code points remain unchanged.
 const tokens=new Map([...canonical].map(([key,words])=>{const out=[];for(const word of words){if(/^[\u06d6-\u06ed]+$/u.test(word)&&out.length)out[out.length-1]+=' '+word;else out.push(word)}return [key,out]}));
 const seen=new Map(),markers=new Set(),ids=new Set(),lines=[];
 for(const line of layout.lines){
 if(line.type==='blank')continue;
 if(line.type==='surah_name'){const s=surah(line.decor?.surah);if(!s){fallback();return}lines.push('<div class="printed-surah"><span>سورة '+esc(s.name)+'</span></div>');continue}
 if(line.type==='basmallah'){lines.push('<div class="printed-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>');continue}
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
 paintBasmala();paintCalligraphy(target,page,layout);
 if(status?.isConnected)status.textContent='نص عثماني قابل للتفاعل · ترتيب الأسطر من بيانات مصحف المدينة';
 mushafObserver?.disconnect();if(typeof ResizeObserver==='function'){mushafObserver=new ResizeObserver(()=>fitTextLines(target));mushafObserver.observe(target)}
 fitTextLines(target);document.fonts?.ready.then(()=>fitTextLines(target));
 paintVerses();if((state.ayah>1||state.surah!==state.pages[page][0]?.s)&&state.page===page)$('ayah-'+state.surah+'-'+state.ayah)?.scrollIntoView({block:'center',behavior:'auto'});
 }catch{fallback()}
}
function plainVerseHtml(v,s){
 const text=basmala({...v,s}).text;
 return '<span class="plain-verse" data-ayah="'+s+':'+v.id+'" role="button" tabindex="0" id="ayah-'+s+'-'+v.id+'" aria-label="سورة '+esc(surah(s).name)+'، الآية '+num(v.id)+'">'+esc(text)+' <span class="plain-verse-number" aria-label="نهاية الآية '+num(v.id)+'">﴿'+num(v.id)+'﴾</span></span> ';
}
function renderPlainSurah(s){
 const sur=surah(s);
 const opening=s!==1&&s!==9?'<div class="plain-basmala" lang="ar">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':'';
 return '<div class="plain-reader"><div class="plain-surah-heading">سورة '+esc(sur.name)+'</div>'+opening+'<div class="plain-verses" lang="ar">'+sur.verses.map(v=>plainVerseHtml(v,s)).join('')+'</div></div>';
}
function renderQuran(){
 const s=surah(state.surah);
 let html='<div class="reader-head"><a class="btn small" href="#library">→ الفهرس</a><h2>سورة '+esc(s.name)+'</h2><button class="btn small" id="focusReader" aria-pressed="false" >'+uiIcon('focus')+' تركيز</button></div>'+toolbar();
 if(state.mode==='plain'){
  html+=renderPlainSurah(state.surah);
 }else if(state.mode==='verses'){
  html+=s.verses.map(v=>{
   const item={...v,s:state.surah},clean=basmala(item);
   const prefix=(v.id===1&&state.surah!==1&&state.surah!==9?'<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':'');
   return '<article class="verse-card" id="ayah-'+state.surah+'-'+v.id+'"><span class="tag">سورة '+esc(s.name)+' · '+num(v.id)+'</span><div class="verse-text">'+prefix+esc(clean.text)+'</div><div class="verse-buttons"><button class="btn primary small" data-ayah="'+state.surah+':'+v.id+'">'+uiIcon('play')+' استماع وخيارات</button><button class="btn small" data-study="'+state.surah+':'+v.id+'">'+uiIcon('book')+' التفسير</button><button class="btn small" data-mark="'+state.surah+':'+v.id+'">'+(state.marks.includes(state.surah+':'+v.id)?'★ محفوظة':'☆ حفظ')+'</button></div></article>'
  }).join('');
 }else{
  const page=state.pages[state.page],first=page?.[0];
  if(!first){$('content').innerHTML='<div class="empty">صفحة المصحف غير متاحة</div>';return}
  html+=pageButtons()+'<article class="quran-page '+(state.page<=2?'opening-page':'')+'" data-page-number="'+state.page+'"><div class="qpage-header"><span>الجزء '+num(first.juz)+'</span><span>سورة '+esc(surah(first.s).name)+'</span></div><div class="quran-text">'+page.map(ayahHtml).join('')+'</div><div class="qpage-footer"><span>'+num(state.page)+'</span></div></article><p class="mushaf-layout-status" id="mushafLayoutStatus" role="status">جارٍ ضبط أسطر الصفحة…</p>'+pageButtons(true)+'';
 }
 $('content').innerHTML=html;
 if(state.mode==='mushaf'){
  const host=document.createElement('div');host.id='readerPlan';
  document.querySelector('.quran-page').after(host);WorshipTools.inline(state.page,host);
  upgradeMushaf(state.page);
 }else paintBasmala();

 $('focusReader').onclick=()=>{const on=document.body.classList.toggle('reading-focus');$('focusReader').setAttribute('aria-pressed',String(on));$('focusReader').innerHTML=uiIcon('focus')+(on?' إنهاء التركيز':' تركيز')};
}
function dhikrGoal(v){return Math.max(1,Number.parseInt(v.count,10)||1)}
function renderHisn(){
 if(state.devotion==='riyadh'){Knowledge.dhikr();return;}
 if(state.devotion==='khatm'||state.devotion==='books'){DailyDevotion.library(state.devotion);return;}
 const completedToday=Object.entries(state.counts).filter(([key,n])=>{const [g,i]=key.split(':').map(Number),v=state.hisn[g]?.items[i];return v&&Number(n)>=dhikrGoal(v)}).length;
 const progressCard='<div class="hisn-today"><span class="hisn-today-icon">'+uiIcon('adhkar')+'</span><span><b>أذكار اليوم</b><small>العدّاد يبدأ من جديد كل يوم، والتقدم محفوظ على جهازك.</small></span><strong>'+num(completedToday)+' ذكرًا</strong></div>';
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
  return '<article class="dhikr-card '+(complete?'done':'')+'"><div class="tag">الذكر '+num(v.i+1)+' <span class="pill">'+(complete?'✓ مكتمل':'المطلوب '+num(goal))+'</span></div><div class="dhikr-text">'+esc(v.text)+'</div><details class="dhikr-ref"><summary>المرجع</summary>'+esc(v.reference||'حصن المسلم')+'</details><div class="count-row"><button class="btn primary count-button" data-count="'+id+'" '+(complete?'disabled':'')+'>'+(complete?'✓ أُكمل الذكر':'اضغط للعدّ')+' <strong>'+num(count)+' / '+num(goal)+'</strong></button><button class="btn small" data-reset="'+id+'">'+uiIcon('reset')+' إعادة</button><button class="btn small" data-fav="'+id+'">'+(uiIcon('saved')+(state.fav.includes(id)?' محفوظ':' حفظ'))+'</button><button class="btn small" data-copydhikr="'+id+'">'+uiIcon('copy')+' نسخ</button><button class="btn small" data-homedhikr="'+id+'">'+uiIcon('add')+' إضافة للرئيسية</button></div></article>';
 }).join('');
 $('content').innerHTML='<div class="page-intro"><span class="overline">المكتبة</span><h2>الأذكار والأدعية</h2><p>اختر مجموعة، ثم اقرأ الذكر وسجّل تقدّمك.</p></div><div class="section-head"><h3>حصن المسلم</h3><span>'+num(state.hisn.length)+' بابًا · '+num(state.hisn.reduce((a,c)=>a+c.items.length,0))+' ذكرًا</span></div>'+progressCard+tabs+'<div class="two-col dhikr-layout"><aside class="panel"><h3>فهرس الأبواب</h3><input id="hisnSearch" class="input" placeholder="ابحث في الأذكار…" value="'+esc(state.hisnSearch)+'"><div class="chapter-list">'+(list||'<div class="empty">لا توجد نتائج</div>')+'</div></aside><section><div class="section-head"><h2>'+(found.length?esc(c.title):'لا توجد نتائج')+'</h2><span>'+(found.length?num(chapterDone)+' / '+num(c.items.length)+' مكتمل':'')+'</span></div>'+(cards||'<div class="empty">لا توجد أذكار مطابقة</div>')+'</section></div>';
}
function renderAudio(){
 const r=AudioEngine.reciter(),prefs=AudioEngine.getPreferences(),chapterOnly=r.type==='surah';
 if(r.chapters?.length&&!r.chapters.includes(state.surah)){state.surah=r.chapters[0];state.ayah=1;toast('السورة السابقة غير متاحة لهذا القارئ. اختر من السور المتاحة.')}
 const surahs=state.quran.map(s=>'<option value="'+s.id+'" '+(r.chapters&&!r.chapters.includes(s.id)?'disabled ':'')+(s.id===state.surah?'selected':'')+'>'+esc(s.name)+'</option>').join('');
 const playButtons=chapterOnly?'<button class="btn primary" data-audiomode="surah">'+uiIcon('play')+' تشغيل السورة</button><button class="btn" data-audiomode="quran">'+uiIcon('play')+' متابعة السور</button>':'<button class="btn primary" data-audiomode="one">'+uiIcon('play')+' الآية فقط</button><button class="btn" data-audiomode="surah">'+uiIcon('play')+' نهاية السورة</button><button class="btn" data-audiomode="quran">'+uiIcon('play')+' نهاية القرآن</button>';
 const verseField=chapterOnly?'':'<label for="audioAyah">الآية</label><input class="input" id="audioAyah" type="number" min="1" max="'+surah(state.surah).verses.length+'" value="'+state.ayah+'">';
 $('content').innerHTML='<div class="page-intro"><span class="overline">المكتبة الصوتية</span><h2>التلاوات</h2><p>اختر القارئ والسورة، ثم طريقة الاستماع.</p></div><div class="audio-layout"><section class="audio-card audio-selection"><div class="audio-reader-heading"><span class="feature-icon">'+uiIcon('audio')+'</span><div><h3>'+esc(r.name)+'</h3><small class="muted">'+(chapterOnly?'سورة كاملة':'يدعم الآيات')+' · '+num(AudioEngine.RECITERS.length)+' قارئًا</small></div></div><div class="audio-fields"><label for="readerSelect">القارئ</label><select id="readerSelect">'+AudioEngine.opts()+'</select>'+AudioEngine.recordingControl()+'<label for="audioSurah">السورة</label><select id="audioSurah">'+surahs+'</select>'+verseField+'</div><p class="muted">'+(chapterOnly?'اخترت تسجيل السورة من بدايتها بصوت '+esc(r.name)+'. لاستماع آية محددة غيّر نوع التسجيل إلى آية بآية. عدد السور المتاحة: '+num(r.chapters.length)+'.':(r.type==='clip'?'مقاطع صوتية محددة للآيات. قد يتطلب تجهيز المقطع إعادة المحاولة.':'تسجيلات مستقلة لكل آية بصوت '+esc(r.name)+'.'))+'</p><div class="chips">'+playButtons+'</div></section><section class="audio-card audio-download"><h2>الاستماع دون إنترنت</h2><div id="bulkAudio"></div><div class="chips"><button class="btn primary" id="downloadSurah">'+uiIcon('download')+' تنزيل السورة</button><button class="btn" id="cancelDownload" disabled>إيقاف</button><button class="btn" id="checkAudio">الملفات المحفوظة</button></div><div class="progressbar"><div id="downloadProgress"></div></div><p class="download-status" id="downloadStatus">'+(chapterOnly?'قد يمنع مصدر بعض التسجيلات التخزين في المتصفح.':'اختر السورة لتنزيل آياتها على جهازك.')+'</p></section><details class="audio-card audio-advanced"><summary>خيارات التشغيل</summary><div class="audio-fields"><label for="playbackSpeed">السرعة</label><select id="playbackSpeed">'+[[.75,'0.75×'],[1,'1×'],[1.25,'1.25×'],[1.5,'1.5×'],[2,'2×']].map(([v,label])=>'<option value="'+v+'" '+(prefs.speed===v?'selected':'')+'>'+label+'</option>').join('')+'</select><label for="repeatCount">التكرار</label><select id="repeatCount">'+[[1,'مرة'],[3,'3 مرات'],[5,'5 مرات'],[0,'دائمًا']].map(([v,label])=>'<option value="'+v+'" '+(prefs.repeat===v?'selected':'')+'>'+label+'</option>').join('')+'</select><label for="playbackVolume">الصوت</label><input id="playbackVolume" type="range" min="0" max="1" step=".05" value="'+prefs.volume+'"></div></details></div>';
}

const QCF_OFFLINE_CACHE='wird-qcf-v6';
let qcfDownloading=null,qcfStop=false;
function downloadQCFOffline(signal,progress=()=>{}){
 if(qcfDownloading)return qcfDownloading;
 qcfStop=false;
 const buttons=busy=>{if($('downloadQCF')){$('downloadQCF').disabled=busy;$('stopQCF').disabled=!busy}};
 const show=t=>{if($('qcfProgress'))$('qcfProgress').textContent=t};
 buttons(true);
 qcfDownloading=(async()=>{
  let done=0,quota=false;
  const stopped=()=>qcfStop||signal?.aborted||quota||!navigator.onLine;
  const wait=async delay=>{for(let ms=0;ms<delay&&!stopped();ms+=250)await new Promise(resolve=>setTimeout(resolve,Math.min(250,delay-ms)))};
  try{
   const cache=await caches.open(QCF_OFFLINE_CACHE);
   const all=Array.from({length:604},(_,i)=>new URL('./fonts/qcf/QCF2'+String(i+1).padStart(3,'0')+'.ttf',location.href).href);
   const notify=()=>{progress(done,604);show('حُفظ '+num(done)+' من ٦٠٤')};
   // Each pass re-reads the inventory, including pages saved while reading.
   for(let pass=0;pass<3;pass++){
    const saved=new Set((await cache.keys()).map(r=>r.url));
    const urls=all.filter(u=>!saved.has(u));
    done=604-urls.length;notify();
    if(!urls.length||stopped())break;
    if(pass)await wait(2000*pass);
    let next=0,backoff=null,failures=0;
    function slowDown(delay){
     // Share one pause across workers. Changing the device clock must not delay every remaining file.
     if(!backoff)backoff=wait(delay).finally(()=>{backoff=null});
    }
    async function worker(){
     while(next<urls.length&&!stopped()){
      if(backoff)await backoff;
      if(stopped()||next>=urls.length)break;
      const url=urls[next++];
      try{
       const timeout=AbortSignal.timeout(30000);
       const response=await fetch(url,{cache:pass?'reload':'default',signal:signal?AbortSignal.any([signal,timeout]):timeout});
       if(response.status===429||response.status===503){
        const retry=Number(response.headers.get('Retry-After'))||3;
        slowDown(Math.min(30000,Math.max(1000,retry*1000)));
       }
       if(!response.ok)throw Error('font');
       const bytes=await response.arrayBuffer();
       if(bytes.byteLength<10000||new DataView(bytes).getUint32(0)!==65536)throw Error('ttf');
       if(!await AssetIntegrity.verify(url,bytes))throw Error('font integrity');
       await cache.put(url,new Response(bytes,{headers:{'Content-Type':'font/ttf'}}));
       failures=0;
       if(++done%5===0||done===604)notify();
      }catch(e){
       if(e.name==='QuotaExceededError'){quota=true;break}
       if(++failures%5===0)slowDown(Math.min(failures*200,8000));
      }
     }
    }
    await Promise.all(Array.from({length:pass?2:3},worker));
   }
   const keys=new Set((await cache.keys()).map(r=>r.url));
   done=all.filter(u=>keys.has(u)).length;notify();
   show(done===604?'حُفظت جميع خطوط الصفحات.':quota?'مساحة الجهاز المتاحة غير كافية.':'حُفظ '+num(done)+' من ٦٠٤. يمكنك استكمال الملفات الناقصة.');
  }catch{show('تعذّر الوصول إلى مساحة التخزين.')}
  return done;
 })().finally(()=>{buttons(false);qcfDownloading=null;OfflineKit.inspect()});
 return qcfDownloading;
}
const TASBIH_ITEMS=['سُبْحَانَ اللَّهِ','الْحَمْدُ لِلَّهِ','اللَّهُ أَكْبَرُ','لَا إِلَهَ إِلَّا اللَّهُ','أَسْتَغْفِرُ اللَّهَ','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'];
function renderTasbih(){
 const raw=get('tasbih-selection',0),selection=Number.isInteger(raw)&&raw>=0&&raw<TASBIH_ITEMS.length?raw:0,counts=get('tasbih-counts',{}),goal=[33,100,300,1000].includes(get('tasbih-goal',33))?get('tasbih-goal',33):33,n=Math.max(0,Number(counts[selection])||0);
 const today=new Date().toLocaleDateString('en-CA'),daily=get('tasbih-daily',{date:today,total:0});
 const totalToday=daily.date===today?daily.total:0;
 $('content').innerHTML='<div class="section-head"><h2>المسبحة</h2><span>محفوظة على جهازك</span></div><section class="tasbih-panel"><div class="tasbih-options"><label>الذكر <select id="tasbihSelect">'+TASBIH_ITEMS.map((t,i)=>'<option value="'+i+'" '+(i===selection?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><label>الهدف <select id="tasbihGoal">'+[33,100,300,1000].map(x=>'<option value="'+x+'" '+(x===goal?'selected':'')+'>'+num(x)+'</option>').join('')+'</select></label></div><div class="tasbih-word">'+esc(TASBIH_ITEMS[selection])+'</div><button class="tasbih-button" data-tasbih-add aria-label="تسبيح، اضغط للزيادة"><small>اضغط للتسبيح</small><strong>'+num(n)+'</strong><span>الهدف '+num(goal)+'</span></button><div class="progressbar"><div style="width:'+Math.min(100,n/goal*100)+'%"></div></div><p class="tasbih-today">أذكار اليوم: <strong>'+num(totalToday)+'</strong></p><div class="chips tasbih-actions"><button class="btn" data-tasbih-minus>تراجع</button><button class="btn" data-tasbih-reset>تصفير</button><button class="btn primary" data-tasbih-next>الذكر التالي ←</button></div><small class="muted">يمكنك استخدام مفتاح المسافة في الكمبيوتر للعدّ.</small></section>';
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
 const sources=[['مجمع الملك فهد لطباعة المصحف الشريف','الخطوط والنصوص والموارد القرآنية الرسمية، بما فيها بيانات بداية ونهاية السطر.'],['مجموعة خطوط مجمع الملك فهد','خطوط رسم المصحف الرسمي وخصائصها.'],['Al Quran Cloud','المصدر المستخدم لملف النص العثماني الأساسي في الموقع.'],['EveryAyah','مصدر ملفات التلاوة الصوتية آيةً آية؛ يخضع استخدامها لشروط الناشر.'],['خطوط مصحف المدينة QCF V2 / QUL','تنضيد الأسطر وعددها وخط كل صفحة، من مرآة بيانات مجمع الملك فهد وQUL. حقوقها محفوظة لأصحابها.'],['موسوعة القرآن الكريم','التفسير الميسر.'],['المختصر في تفسير القرآن الكريم','مركز تفسير للدراسات القرآنية.'],['معاني الكلمات','موسوعة القرآن الكريم.'],['الدرر السنية','مرجع التحقق من الأحاديث وأسباب النزول.'],['MP3Quran','التلاوات الكاملة ومقاطع الآيات.'],['تقويم أم القرى','حساب محلي لمواقيت الصلاة بطريقة أم القرى، باستخدام مكتبة أذان من بتول.'],['صحيح البخاري','مختارات من كتاب الحديث.'],['صحيح مسلم','مختارات من كتاب الحديث.'],['رياض الصالحين','مختارات من كتاب الأذكار والدعوات للإمام النووي.'],['موقع الشيخ ابن باز','الفتاوى الرسمية.'],['موقع الشيخ ابن عثيمين','فتاوى الشيخ من الموقع الرسمي.'],['الرئاسة العامة للبحوث العلمية والإفتاء','اللجنة الدائمة للفتوى.'],['HisnElMuslim (MIT)','بيانات حصن المسلم ومراجع الأذكار، الكتاب لسعيد بن علي بن وهف القحطاني.']];
 $('content').innerHTML='<div class="section-head"><h2>المصادر الشرعية</h2><span>مراجع النصوص والتلاوات والمواقيت</span></div><div class="sources-grid">'+sources.map(([n,d])=>'<article class="audio-card"><h2>'+esc(n)+'</h2><p>'+esc(d)+'</p></article>').join('')+'</div>';
}
function paintVerses(scroll=false){
 document.querySelectorAll('.verse-playing,.verse-found').forEach(n=>n.classList.remove('verse-playing','verse-found'));
 if(state.view!=='quran')return;
 for(const [key,cls] of [[state.searchTarget,'verse-found'],[state.playing,'verse-playing']]){if(!key)continue;const node=$('ayah-'+key.replace(':','-'));if(node){node.classList.add(cls);document.querySelectorAll('.printed-word[data-ayah="'+key+'"]').forEach(n=>n.classList.add(cls));if(scroll&&((state.playing&&key===state.playing)||(!state.playing&&key===state.searchTarget)))node.scrollIntoView({block:'center',behavior:'auto'})}}
}
function followAudio(v){state.playing=v?v.s+':'+v.id:null;if(state.view!=='quran'){return}if(v){const page=printedPage(v.s,v.id);if(state.surah!==v.s||(state.mode==='mushaf'&&state.page!==page)){state.surah=v.s;state.page=page;state.ayah=v.id;history.replaceState(null,'','#quran/'+v.s+'/'+v.id);render()}}paintVerses(Boolean(v))}
function closeDrawer(){state.selected=null;document.body.classList.remove('verse-open');$('verseDrawer').hidden=true;$('overlay').hidden=true}
function openDrawer(s,a){const v=verse(s,a);if(!v)return;state.selected={s,a};$('drawerTitle').textContent='سورة '+surah(s).name+' · الآية '+num(a);Reading.inkVerse($('drawerText'),s,a,basmala({...v,s}).text);$('drawerBookmark').innerHTML=uiIcon('saved')+(state.marks.includes(s+':'+a)?' إزالة العلامة':' حفظ العلامة');document.body.classList.add('verse-open');$('verseDrawer').hidden=false;$('overlay').hidden=false;$('verseDrawer').scrollTop=0;VerseStudy.reset(s,a);updateDrawerAudio();
 const drawer=$('verseDrawer');
 let plan=$('versePlan');
 if(!plan){plan=document.createElement('div');plan.id='versePlan';drawer.append(plan)}
 plan.hidden=state.view!=='quran'||state.mode==='mushaf';
 if(!plan.hidden)WorshipTools.inline(printedPage(s,a),plan,false);else plan.replaceChildren();
}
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
 if(t.dataset.devotion){const v=t.dataset.devotion;state.devotion=['khatm','books','riyadh'].includes(v)?v:null;state.hisnSearch='';state.chapter=({morning:26,evening:27,sleep:28,prayers:24})[v]??state.chapter;state.hisnFilter=({morning:'الصباح',evening:'المساء',sleep:'النوم',prayers:'الصلاة'})[v]||'all';go('adhkar');return}
 if(t.dataset.go){state.devotion=null;go(t.dataset.go);return}
 if(t.hasAttribute('data-tasbih-add')||t.hasAttribute('data-tasbih-minus')||t.hasAttribute('data-tasbih-reset')||t.hasAttribute('data-tasbih-next')){const selected=get('tasbih-selection',0),counts=get('tasbih-counts',{});if(t.hasAttribute('data-tasbih-next'))save('tasbih-selection',(selected+1)%TASBIH_ITEMS.length);else if(t.hasAttribute('data-tasbih-reset'))counts[selected]=0;else if(t.hasAttribute('data-tasbih-minus'))counts[selected]=Math.max(0,(counts[selected]||0)-1);else{counts[selected]=(counts[selected]||0)+1;const today=new Date().toLocaleDateString('en-CA'),daily=get('tasbih-daily',{date:today,total:0});save('tasbih-daily',{date:today,total:(daily.date===today?daily.total:0)+1});if(navigator.vibrate)navigator.vibrate(15)}save('tasbih-counts',counts);render();return}
 if(t.dataset.surah){state.searchTarget=null;go('quran',Number(t.dataset.surah),1);return}
 if(t.hasAttribute('data-resume')){state.searchTarget=null;go('quran',state.last.s,state.last.a);return}
 if(t.dataset.open){const v=pair(t.dataset.open);if(v){state.searchTarget=t.dataset.open;go('quran',v.s,v.a);requestAnimationFrame(()=>requestAnimationFrame(()=>paintVerses(true)))}return}
 if(t.dataset.study){const v=pair(t.dataset.study);if(v){openDrawer(v.s,v.a);$('studyTafsir').click()}return}
 if(t.dataset.ayah){if(window.getSelection()?.toString().trim())return;const v=pair(t.dataset.ayah);if(v)openDrawer(v.s,v.a);return}
 if(t.dataset.mark){const v=pair(t.dataset.mark);if(v)mark(v.s,v.a);return}
 if(t.dataset.page){if(t.dataset.page==='1'&&state.mode==='mushaf')WorshipTools.advance(state.page);location.hash='#page/'+Math.max(1,Math.min(604,state.page+Number(t.dataset.page)));return}
 if(t.dataset.size){state.size=Math.max(22,Math.min(46,state.size+Number(t.dataset.size)));save('size',state.size);render();return}
 if(t.dataset.filter){state.chapter=({'الصباح':26,'المساء':27,'النوم':28,'الصلاة':24})[t.dataset.filter]??state.chapter;state.hisnFilter=t.dataset.filter;state.hisnSearch='';render();return}
 if(t.dataset.chapter){state.chapter=Number(t.dataset.chapter);render();return}
 if(t.dataset.count){refreshCounts();const k=t.dataset.count,[g,i]=k.split(':').map(Number),v=state.hisn[g].items[i];state.counts[k]=Math.min(dhikrGoal(v),(Number(state.counts[k])||0)+1);save('counts-day-'+dayKey(),state.counts);render();return}
 if(t.dataset.reset){refreshCounts();state.counts[t.dataset.reset]=0;save('counts-day-'+dayKey(),state.counts);render();return}
 if(t.dataset.fav){const k=t.dataset.fav;state.fav=state.fav.includes(k)?state.fav.filter(x=>x!==k):[...state.fav,k];save('fav',state.fav);render();return}
 if(t.dataset.copydhikr){const [g,i]=t.dataset.copydhikr.split(':').map(Number);navigator.clipboard.writeText(state.hisn[g].items[i].text).then(()=>toast('تم نسخ الذكر')).catch(()=>toast('تعذر النسخ'));return}
 if(t.dataset.playmode){if(state.selected)AudioEngine.start(state.selected.s,AudioEngine.reciter().type==='surah'?1:state.selected.a,t.dataset.playmode);return}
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
  else if(t.id==='modeSelect'){state.mode=t.value;save('mode',state.mode);render()}
  else if(t.id==='fontSelect'){state.font=t.value;save('font',state.font);Reading.apply()}
  else if(t.id==='pageInput'||t.id==='pageInputBottom')location.hash='#page/'+Math.max(1,Math.min(604,Number(t.value)||1));
  else if(t.id==='readerSelect')AudioEngine.changeReciter(t.value);
  else if(t.id==='audioSurah'){state.surah=Number(t.value);state.ayah=1;render()}
  else if(t.id==='tasbihSelect'){save('tasbih-selection',Number(t.value));render()}
  else if(t.id==='tasbihGoal'){save('tasbih-goal',Number(t.value));render()}
  else if(t.id==='settingsMode'){state.mode=t.value;save('mode',state.mode)}
  else if(t.id==='settingsFont'){state.font=t.value;save('font',state.font);Reading.apply()}
  else if(t.id==='settingsTheme'){state.dark=t.value==='dark';save('dark',state.dark);look()}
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
 $('theme').onclick=()=>{state.dark=!state.dark;save('dark',state.dark);look();if($('settingsTheme'))$('settingsTheme').value=state.dark?'dark':'light'};
 $('drawerClose').onclick=closeDrawer;$('overlay').onclick=closeDrawer;
 $('drawerBookmark').onclick=()=>{if(state.selected)mark(state.selected.s,state.selected.a)};
 $('drawerLast').onclick=()=>{if(!state.selected)return;state.last=state.selected;save('last',state.last);toast('تم حفظ موضع القراءة');closeDrawer()};
 $('drawerHome').onclick=()=>{if(!state.selected)return;const {s,a}=state.selected,v=verse(s,a);if(v)DailyDevotion.add({key:'ayah:'+s+':'+a,text:basmala({...v,s}).text,ref:'سورة '+surah(s).name+' · الآية '+num(a),book:'القرآن الكريم',url:'#quran/'+s+'/'+a})};
 $('drawerCopy').onclick=()=>{if(!state.selected)return;copyReading(basmala({...verse(state.selected.s,state.selected.a),s:state.selected.s}).text)};
 // Verse action buttons are handled once by the delegated document click listener.
 document.addEventListener('click',e=>{if(!e.target.closest('.smart-search')){const list=$('searchSuggestions');if(list)list.hidden=true;$('mainSearch')?.setAttribute('aria-expanded','false')}if(!e.target.closest('.horizontal-nav'))closeMoreMenu()});
 document.addEventListener('focusin',e=>{if(e.target.id==='mainSearch')qSuggestions()});
 document.addEventListener('keydown',e=>{if(state.view==='tasbih'&&e.code==='Space'&&!e.repeat&&!e.target.closest('button,input,select,textarea')){e.preventDefault();document.querySelector('[data-tasbih-add]')?.click();return}if(e.target.id==='mainSearch'&&e.key==='Enter'){e.preventDefault();searchView(e.target.value);return}if(e.target.id==='mainSearch'&&e.key==='ArrowDown'){const option=document.querySelector('.search-suggestion');if(option){e.preventDefault();option.focus()}return}if(e.key==='Escape'){const list=$('searchSuggestions');if(list)list.hidden=true}if(e.key==='Escape'){closeDrawer();closeMoreMenu();document.body.classList.remove('reading-focus');const b=$('focusReader');if(b){b.innerHTML=uiIcon('focus')+' تركيز';b.setAttribute('aria-pressed','false')}}if((e.key==='Enter'||e.key===' ')&&e.target.matches('.ayah,.plain-verse,.printed-word')){e.preventDefault();e.target.click()}});
 window.addEventListener('hashchange',()=>{if(!location.hash.startsWith('#adhkar'))state.devotion=null;route()});
}
window.W={state,render,closeDrawer,save,toast,num,printedPage,followAudio,updateDrawerAudio};
async function init(){
 try{
  events();AudioEngine.init();look();
  const [qr,hr]=await Promise.all([fetch('./data/quran.json'),fetch('./data/hisn.json')]);
  if(!qr.ok||!hr.ok){const status=(!qr.ok?qr:hr).status;SiteErrors.show(status===404?'data':status,true);return}
  const [q,h]=await Promise.all([AssetIntegrity.json('./data/quran.json',qr),AssetIntegrity.json('./data/hisn.json',hr)]);
  if(!Array.isArray(q)||q.length!==114||q.reduce((n,s)=>n+s.verses.length,0)!==6236)throw Error('بيانات المصحف غير مكتملة');
  if(!Array.isArray(h)||h.length<100)throw Error('بيانات الأذكار غير مكتملة');
  state.quran=q.map(s=>({...s,name:surahLabels[s.id-1]}));state.hisn=h;state.pages=Array.from({length:605},()=>[]);
  let global=0;
  for(const s of q)for(const v of s.verses){
   const item={...v,s:s.id,global:++global};
   if(!Number.isInteger(item.page)||item.page<1||item.page>604)throw Error('خطأ في ترقيم صفحات المصحف');
   state.flat.push(item);state.pages[v.page].push(item);
  }
  if(state.pages.slice(1).some(p=>!p.length))throw Error('بيانات إحدى الصفحات ناقصة');
  try{
   const res=await fetch('./data/reciters-extra.json');
   if(res.ok){const catalog=await AssetIntegrity.json('./data/reciters-extra.json',res);AudioEngine.setExtras(catalog.reciters)}
  }catch{}
  if(!AudioEngine.RECITERS.some(r=>r.id===state.reciter)){state.reciter='ar.sudais';save('reciter',state.reciter)}
  state.marks=Array.isArray(state.marks)?state.marks.filter(k=>typeof k==='string'&&/^\d{1,3}:\d{1,3}$/.test(k)&&verse(...k.split(':').map(Number))):[];state.fav=Array.isArray(state.fav)?state.fav.filter(k=>typeof k==='string'&&/^\d{1,3}:\d{1,3}$/.test(k)):[];if(!state.counts||typeof state.counts!=='object'||Array.isArray(state.counts))state.counts={};state.size=Math.max(22,Math.min(46,Number(state.size)||32));
  if(!verse(state.last?.s,state.last?.a))state.last={s:1,a:1};else state.last={s:Number(state.last.s),a:Number(state.last.a)};
  try{
   const res=await fetch('./data/mushaf/verse-page-index.json');
   if(res.ok){const idx=await AssetIntegrity.json('./data/mushaf/verse-page-index.json',res);if(idx.version===1&&idx.firstByPage?.length===604&&idx.overrides)state.qcfIndex=idx;}
  }catch{}
  // Align the Unicode fallback and the interactive page with the same verified page index.
  if(state.qcfIndex){
   const pages=Array.from({length:605},()=>[]);
   for(const v of state.flat)pages[printedPage(v.s,v.id)].push(v);
   if(pages.slice(1).every(row=>row.length))state.pages=pages;
  }
  route();SaudiLocation.resume();OfflineKit.startAuto();
 }catch(e){console.error(e);SiteErrors.show(navigator.onLine?'data':'offline',true)}
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
function updateDrawerAudio(){
 const select=$('drawerReciter'),notice=$('drawerAudioNotice');
 if(!select||!notice||!state.selected)return;
 select.innerHTML=AudioEngine.opts();select.onchange=()=>AudioEngine.changeReciter(select.value);
 const r=AudioEngine.reciter(),limited=r.type==='surah',unavailable=r.chapters&&!r.chapters.includes(state.selected.s);
 for(const btn of document.querySelectorAll('[data-playmode]')){
  btn.hidden=limited&&btn.dataset.playmode==='one';
  btn.disabled=!!unavailable||btn.hidden;
  if(btn.dataset.playmode==='surah')btn.innerHTML=uiIcon('play')+(limited?' السورة من بدايتها':' أكمل إلى آخر السورة');
  if(btn.dataset.playmode==='quran')btn.innerHTML=uiIcon('play')+(limited?' السور من بداية هذه السورة':' أكمل إلى آخر القرآن');
 }
 notice.textContent=unavailable?'هذه السورة غير متاحة لهذا القارئ.':limited?'سيبدأ التسجيل من أول السورة.':'يبدأ من الآية المحددة بصوت '+r.name;
 if(r.clip&&!unavailable){
  const b=document.createElement('button');b.className='btn small';b.textContent=limited?'العودة إلى آية بآية':'استخدام تسجيل السورة الكاملة';
  b.onclick=()=>AudioEngine.switchRecording(!limited);notice.append(' ',b);
 }
}
