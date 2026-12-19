'use strict';
async function copyReading(text){
 try{await navigator.clipboard.writeText(text);W.toast('تم النسخ')}
 catch{
  const field=document.createElement('textarea');
  field.value=text;field.style.cssText='position:fixed;top:0;opacity:0';
  document.body.append(field);field.select();
  try{if(!document.execCommand('copy'))throw Error();W.toast('تم النسخ')}
  catch{W.toast('تعذّر النسخ التلقائي. حدّد النص لنسخه يدويًا.')}
  finally{field.remove()}
 }
}
function readingSizeControl(){
 const control=document.createElement('div');
 control.className='reading-scale';
 const size=()=>Number(document.documentElement.style.getPropertyValue('--study-size').replace('px',''))||18;
 for(const delta of [-2,2]){
  const b=document.createElement('button');b.className='btn small';
  b.textContent=delta>0?'أ+':'أ−';b.setAttribute('aria-label',delta>0?'تكبير الشرح':'تصغير الشرح');
  b.onclick=()=>{
   const n=Math.max(16,Math.min(28,size()+delta));
   document.documentElement.style.setProperty('--study-size',n+'px');
   try{localStorage.setItem('wird:reading-size',String(n))}catch{}
  };
  control.append(b);
 }
 return control;
}
try{
 const value=Number(localStorage.getItem('wird:reading-size'));
 if(value>=16&&value<=28)document.documentElement.style.setProperty('--study-size',value+'px');
}catch{}
const VerseStudy=(()=>{
 // Surah, first and last verse of the passage, Bukhari number, editorial account.
 // A report for a passage is not a separate occasion for each verse.
 const reports=[
 [2,125,125,4483,'تمنّى عمر بن الخطاب رضي الله عنه أن يُتخذ مقام إبراهيم موضعًا للصلاة، فوافق ذلك ما نزل في الآية من الأمر باتخاذه مصلّى.'],
 [2,158,158,4496,'ذكر أنس رضي الله عنه أن بعض المسلمين تحرّجوا من السعي بين الصفا والمروة لارتباطه في أذهانهم بما كانوا يفعلونه في الجاهلية، فنزلت الآية تبيّن أنهما من شعائر الله.'],
 [2,187,187,4508,'تعلّقت الرواية بإباحة الرفث ليلة الصيام. كان المسلمون يمتنعون عن قربان أزواجهم في رمضان، ووقع من بعضهم خلاف ذلك، فنزل التخفيف.'],
 [2,189,189,4512,'كان أناس في الجاهلية يدخلون بيوتهم من الخلف إذا أحرموا. فبيّن آخر الآية أن هذا ليس من البر، وأمر بإتيان البيوت من أبوابها.'],
 [2,196,196,4517,'اشتدّ أذى القمل بكعب بن عُجرة رضي الله عنه وهو مُحرم، فنزل حكم الفدية لمن احتاج إلى حلق رأسه بسبب الأذى. وبيّن كعب أن الحكم يشمل غيره أيضًا.'],
 [2,223,223,4528,'نقل جابر رضي الله عنه قولًا لليهود في أثر هيئة الجماع على الولد، فنزلت الآية ردًا على ذلك القول.'],
 [3,188,188,4567,'كان نفر من المنافقين يفرحون بتخلّفهم عن الغزو، ثم يعتذرون ويحلفون عند عودة النبي ﷺ ويرغبون في الثناء على عمل لم يفعلوه. فوردت الآية في شأنهم.'],
 [4,3,3,4573,'ذكرت عائشة رضي الله عنها شأن رجل تزوّج يتيمة كانت في حجره رغبةً في مالها، فنزلت الآية في الخوف من الجور على اليتيمات.'],
 [4,59,59,4584,'روى ابن عباس رضي الله عنهما أن الآية نزلت في عبد الله بن حذافة بن قيس حين بعثه النبي ﷺ في سريّة.'],
 [4,88,88,4589,'لما رجع أناس عن الخروج إلى أُحد اختلف المسلمون في شأنهم، فنزلت الآية تعالج انقسامهم إلى فريقين.'],
 [4,95,95,4592,'بينما كان النبي ﷺ يملي الآية، بيّن ابن أم مكتوم أنه لو استطاع الجهاد لجاهد، وكان أعمى. فنزل استثناء أولي الضرر.'],
 [4,127,127,4600,'شرحت عائشة رضي الله عنها حال وليّ اليتيمة التي تشاركه في المال، يمنعها من الزواج حتى لا يشاركه زوجها فيه. فنزلت الآية في شأن ذلك.'],
 [4,128,128,4601,'بيّنت عائشة رضي الله عنها أن الآية نزلت في المرأة التي يخشى أن يفارقها زوجها، فتراضيا على أن تتنازل عن بعض حقّها لتبقى معه.'],
 [5,6,6,4607,'فقدت عائشة رضي الله عنها عقدًا في سفر فتوقف الركب للبحث عنه. أدركهم الصبح ولم يكن معهم ماء، فنزلت آية التيمم.'],
 [5,101,101,4621,'سأل رجل النبي ﷺ في أثناء خطبته عن أبيه، فأجابه. ونزل النهي عن السؤال عن أمور قد يَسوء السائلَ ظهورُها.'],
 [8,33,34,4648,'دعا أبو جهل على نفسه ومن معه بالعذاب إن كان ما جاء به النبي ﷺ هو الحق. فنزل بيان ما يمنع نزول العذاب، وذُكر صدّهم عن المسجد الحرام.'],
 [9,84,84,4670,'طلب ابن عبد الله بن أُبيّ من النبي ﷺ أن يصلّي على أبيه حين مات، فصلى عليه. ثم نزل النهي عن الصلاة على من مات من المنافقين والقيام على قبره.'],
 [9,113,113,4675,'عند وفاة أبي طالب قال النبي ﷺ إنه سيستغفر له ما لم يُنهَ عن ذلك. فنزل النهي عن الاستغفار للمشركين بعد أن تبيّن أنهم من أصحاب الجحيم.'],
 [9,118,118,4677,'تخلّف كعب بن مالك وصاحباه عن غزوة تبوك وصدقوا في إخبار النبي ﷺ بحالهم. وبعد ما لحقهم من الضيق، نزل خبر قبول توبتهم.'],
 [17,85,85,4721,'سأل نفر من اليهود النبي ﷺ عن الروح، فسكت حينًا ثم تلا عليهم الجواب الذي أوحاه الله إليه، كما يروي ابن مسعود رضي الله عنه.'],
 [17,110,110,4722,'ذكر ابن عباس أن المشركين كانوا يسبّون القرآن إذا سمعوا جهر النبي ﷺ به في مكة. فأُمر بالتوسط في القراءة ليسمعه أصحابه.'],
 [24,6,9,4747,'اتهم هلال بن أمية زوجته ولم يكن معه شهود. وحين طُلبت منه البيّنة نزلت آيات اللعان، وفيها بيان الشهادات التي يؤديها كل من الزوجين.'],
 [24,11,20,4750,'تروي عائشة رضي الله عنها أن أهل الإفك اتّهموها بالباطل بعد عودتها من سفر. فأنزل الله براءتها، وبيّنت الآيات كيف ينبغي للمؤمنين أن يتلقّوا مثل هذا الخبر.'],
 [24,22,22,4750,'حلف أبو بكر رضي الله عنه أن يقطع النفقة عن مِسطح لمشاركته في حديث الإفك. فلما نزلت الآية تحث على العفو والصفح عاد إلى الإنفاق عليه.'],
 [25,68,68,4810,'سأل أناس من المشركين ممن أكثروا من القتل والزنا إن كان لهم سبيل للتكفير عما مضى. فذُكرت هذه الآية في جوابهم مع آية الرجاء من سورة الزمر.'],
 [33,37,37,4787,'روى أنس رضي الله عنه أن هذا الموضع من الآية نزل في شأن زينب بنت جحش وزيد بن حارثة رضي الله عنهما.'],
 [33,53,53,4791,'بعد وليمة زواج النبي ﷺ بزينب بنت جحش بقي بعض الضيوف يتحدثون. فوردت الآية بآداب دخول بيوت النبي ﷺ والانصراف بعد الطعام والحجاب.'],
 [39,53,53,4810,'جاء أناس من المشركين أثقلتهم ذنوب القتل والزنا، وسألوا النبي ﷺ هل لما فعلوه كفارة. فنزل النداء بألّا ييأس المسرفون من رحمة الله.'],
 [49,2,2,4845,'عند قدوم وفد بني تميم اختلف أبو بكر وعمر رضي الله عنهما فيمن يُؤمّر عليهم، فارتفع صوتاهما بحضرة النبي ﷺ. فنزل النهي عن رفع الصوت فوق صوته.'],
 [59,9,9,4889,'استضاف رجل من الأنصار وزوجته ضيف النبي ﷺ، ولم يكن في بيتهما إلا طعام الصبية. فآثرا الضيف على نفسيهما، ونزل الثناء على هذا الإيثار.'],
 [60,1,1,4890,'كتب حاطب بن أبي بلتعة إلى أهل مكة بخبر من أمر النبي ﷺ، فأرسل النبي من استردّ الكتاب. وذُكر في الرواية أن أول السورة نزل في شأنه.'],
 [62,11,11,4899,'وصلت قافلة تجارية إلى المدينة يوم الجمعة فانصرف إليها عدد من الحاضرين ولم يبق مع النبي ﷺ إلا اثنا عشر رجلًا، فنزلت الآية في ذلك.'],
 [63,1,1,4904,'نقل زيد بن أرقم ما سمعه من عبد الله بن أُبيّ، فأنكر القوم وحلفوا أنهم لم يقولوه. فنزل صدر سورة المنافقون تصديقًا لزيد.'],
 [66,5,5,4916,'لما تظاهرت بعض أمهات المؤمنين بدافع الغيرة، خاطبهن عمر رضي الله عنه محذّرًا من أن يبدل الله نبيّه خيرًا منهن. فنزلت الآية موافقةً لقوله.'],
 [74,1,5,4925,'بعد فترة انقطاع الوحي رأى النبي ﷺ الملك الذي جاءه بحراء، فرجع خائفًا وطلب أن يغطّوه. فنزل صدر المدّثّر يأمره بالإنذار وتعظيم ربه.'],
 [75,16,19,5044,'كان النبي ﷺ يحرّك لسانه مسارعًا إلى حفظ ما يلقيه جبريل عليه السلام. فوجّهه الله إلى الاستماع، وتكفّل بجمع القرآن له وبيانه.'],
 [93,1,3,4950,'مرض النبي ﷺ فلم يقم الليل ليلتين أو ثلاثًا. فعيّرته امرأة وزعمت أن صاحبه قد تركه، فنزل مطلع الضحى ينفي أن يكون ربّه قد ودّعه أو أبغضه.'],
 [96,1,5,4953,'في بدء الوحي جاء جبريل عليه السلام إلى النبي ﷺ في غار حراء وأمره بالقراءة، ثم أقرأه الآيات الخمس الأولى من سورة العلق.'],
 [111,1,1,4971,'جمع النبي ﷺ قومه على الصفا لينذرهم، فردّ عليه أبو لهب مستنكرًا دعوته. فنزل مطلع سورة المسد في شأنه.']
 ].map(([s,start,end,id,text])=>({s,start,end,text,source:'صحيح البخاري، حديث '+id,url:'https://sunnah.com/bukhari:'+id}));
 const find=(s,a)=>reports.find(r=>r.s===s&&a>=r.start&&a<=r.end);
 const label=r=>W.state.quran[r.s-1].name+' · '+(r.end===r.start?'الآية '+W.num(r.start):'الآيات من '+W.num(r.start)+' إلى '+W.num(r.end));
 const panel=()=>document.getElementById('studyPanel');
 let selected,request=0;
 function activate(tab){
  ++request;
  for(const id of ['studyTafsir','studyAsbab'])document.getElementById(id).setAttribute('aria-pressed',String(id===tab));
  const p=panel();p.hidden=!tab;p.replaceChildren();return request;
 }
 function element(tag,text,cls){
  const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;
 }
 function reading(title,body,ref,notes=''){
  const root=panel(),header=element('div','','reading-actions'),copy=element('button','','btn small');
  const source=element('small',ref,'reading-ref');
  copy.innerHTML=uiIcon('copy')+' نسخ';
  const verse=document.getElementById('drawerTitle').textContent;
  copy.onclick=()=>copyReading([verse,title,body,notes,ref].filter(Boolean).join('\n\n'));
  header.append(element('strong',title),readingSizeControl(),copy);
  root.replaceChildren(header,element('p',body,'reading-body'));
  if(notes)root.append(element('p',notes,'reading-note'));
  root.append(source);
 }
 function index(){
  const d=document.createElement('details');d.className='reasons-index';
  d.append(element('summary','فهرس أسباب النزول · '+W.num(reports.length)+' رواية'));
  for(const r of reports){
   const b=element('button',label(r),'reason-link');
   b.type='button';b.onclick=()=>{openDrawer(r.s,r.start);reason()};
   d.append(b);
  }
  return d;
 }
 const books={arabic_moyassar:'التفسير الميسّر',arabic_mokhtasar:'المختصر في تفسير القرآن الكريم',arabic_seraj:'معاني الكلمات'};
 function bookControl(book){
  const el=element('select','','study-book');
  el.setAttribute('aria-label','كتاب التفسير');
  for(const [key,title] of Object.entries(books))el.add(new Option(title,key,false,book===key));
  el.onchange=()=>tafsir(el.value);panel().prepend(el);
 }
 async function tafsir(book='arabic_moyassar'){
  if(!selected)return;
  const {s,a}=selected,id=activate('studyTafsir'),key='wird9:tafsir:'+(book==='arabic_moyassar'?'':book+':')+s+':'+a;
  panel().textContent='جارٍ تحميل '+books[book]+'…';bookControl(book);
  const matches=row=>Number(row?.sura)===s&&Number(row?.aya)===a&&typeof row.translation==='string'&&row.translation.trim();
  try{
   let row=book==='arabic_moyassar'?await OfflineKit.tafsir(s,a):null;
   if(!matches(row))try{row=JSON.parse(localStorage.getItem(key))}catch{}
   if(!matches(row)){
    const res=await fetch('https://quranenc.com/api/v1/translation/aya/'+book+'/'+s+'/'+a,{signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error();
    row=(await res.json()).result;
    if(book==='arabic_seraj'&&Number(row?.sura)===s&&Number(row?.aya)===a&&!row.translation?.trim()){
     if(id===request){panel().textContent='لا يوجد شرح مفردات لهذه الآية في هذا المصدر.';bookControl(book)}return;
    }
    if(!matches(row))throw Error();
    try{localStorage.setItem(key,JSON.stringify(row))}catch{}
   }
   if(id===request){
    const version={arabic_moyassar:'1.0.1',arabic_mokhtasar:'1.0.0',arabic_seraj:''}[book];
    reading(books[book],row.translation.trim(),'موسوعة القرآن الكريم · QuranEnc.com · '+books[book]+(version?' · إصدار '+version:''),typeof row.footnotes==='string'?row.footnotes.trim():'');
    bookControl(book);
   }
  }catch{
   if(id!==request)return;
   const retry=element('button','إعادة المحاولة','btn small');retry.onclick=()=>tafsir(book);
   panel().replaceChildren(element('p','تعذّر تحميل تفسير هذه الآية والتحقق من رقمه. تأكد من الاتصال ثم أعد المحاولة.'),retry);bookControl(book);
  }
 }
 function reason(){
  if(!selected)return;
  activate('studyAsbab');
  const r=find(selected.s,selected.a);
  if(r)reading('سبب النزول · '+label(r),r.text,'خلاصة الرواية من '+r.source);
  else panel().append(element('p','لم تُضف رواية موثقة لهذه الآية في الفهرس الحالي. ليست لكل آية حادثة خاصة بنزولها.'));
  panel().append(index());
 }
 document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('studyTafsir').onclick=()=>tafsir();
  document.getElementById('studyAsbab').onclick=reason;
 });
 return {index,tafsir,reason,references:()=>reports.map(r=>[r.s+':'+r.start,r]),reset(s,a){
  selected={s,a};activate(null);
  document.getElementById('studyAsbab').classList.toggle('has-report',!!find(s,a));
 }};
})();
const PrayerView=(()=>{
 const names=[['Fajr','الفجر'],['Sunrise','الشروق'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
 let serial=0,activeDate=null,activePref=null,lastData=null;
 const day=()=>CalendarView.todayKey();
 const getPref=()=>{try{return JSON.parse(localStorage.getItem('wird9:prayer-pref')||'null')}catch{return null}};
 function setPref(p){try{localStorage.setItem('wird9:prayer-pref',JSON.stringify(p))}catch{}OfflineKit.startAuto(true)}
 function status(t){const el=document.getElementById('prayerStatus');if(el)el.textContent=t}
 const cities=['الرياض','مكة المكرمة','المدينة المنورة','جدة','الدمام','أبها','تبوك','الحريق','الطائف','بريدة','حائل','جازان','نجران','سكاكا','عرعر','الخرج','الأحساء','الخبر','القطيف','ينبع','الجبيل','الباحة','القريات','حفر الباطن'];
 function currentPreference(){
  const old=getPref();
  if(old&&!old.default){
   if(typeof old.city==='string'&&old.city.trim())return {city:old.city};
   if(Number.isFinite(old.lat)&&Number.isFinite(old.lon)&&Math.abs(old.lat)<=90&&Math.abs(old.lon)<=180)return old;
  }
  return {city:'الطائف',default:true};
 }
 function settings(id){const mount=document.getElementById(id);if(!mount)return;const p=currentPreference();mount.innerHTML='<section class="audio-card location-settings"><h2>مواقيت الصلاة والموقع</h2><p class="muted">تُعرض المواقيت تلقائيًا في الرئيسية. الافتراضي الطائف. عند التحديد التلقائي نستخدم إحداثيات تقريبية لحساب المواقيت عبر AlAdhan بتوقيت السعودية.</p><label for="prayerCity">المدينة</label><input id="prayerCity" class="input" list="saCities" placeholder="مدينة سعودية"><datalist id="saCities">'+cities.map(c=>'<option>'+c+'</option>').join('')+'</datalist><div class="chips"><button id="prayerManual" class="btn primary">حفظ المدينة</button><button id="prayerGPS" class="btn">'+uiIcon('location')+' استخدام الموقع الحالي</button></div><p id="locationStatus" role="status" class="muted"></p><p class="muted">طريقة الحساب: أم القرى · ١٢ ساعة.</p></section>';
 iqamaSettings(mount);
 const city=document.getElementById('prayerCity'),msg=document.getElementById('locationStatus');city.value=p.city||'';msg.textContent=p.city?(p.default?'الطائف — افتراضي':p.city):'تلقائي · '+(p.label||'الموقع المحفوظ');
 document.getElementById('prayerManual').onclick=()=>{const value=city.value.trim().slice(0,80);if(!value){msg.textContent='أدخل المدينة أولًا.';return}++serial;setPref({city:value});msg.textContent='تم حفظ المدينة؛ تُحدّث المواقيت تلقائيًا عند فتح الرئيسية.'};
 const gps=document.getElementById('prayerGPS');
 gps.onclick=async()=>{
  const request=++serial;gps.disabled=true;msg.textContent='جارٍ تحديد موقعك…';
  try{
   const c=await WorshipTools.locate();if(request!==serial||!mount.isConnected)return;
   const loc=coordinates(c);lastLocationCheck=Date.now();setPref(loc);city.value='';
   msg.textContent='تم تفعيل التحديد التلقائي · '+loc.label+' · الدقة نحو '+num(Math.ceil(c.accuracy))+' م';
  }catch(e){if(request===serial)msg.textContent=e.message}finally{gps.disabled=false}
 };
 }
 function coordinates(c){
  const lat=+c.lat.toFixed(3),lon=+c.lon.toFixed(3);
  const nearest=Object.entries(WorshipTools.cities).map(([name,[a,b]])=>[name,111*Math.hypot(a-lat,(b-lon)*Math.cos(lat*Math.PI/180))]).sort((a,b)=>a[1]-b[1])[0];
  return {lat,lon,auto:true,label:nearest[1]<35?'بالقرب من '+nearest[0]:'موقع الجهاز'};
 }
 let lastLocationCheck=0;
 async function refreshLocation(p,mount){
  if(!p.auto||!navigator.onLine||Date.now()-lastLocationCheck<600000)return;
  lastLocationCheck=Date.now();
  try{
   if((await navigator.permissions?.query({name:'geolocation'}))?.state!=='granted')return;
   const next=coordinates(await WorshipTools.locate());
   if(!mount.isConnected||p!==activePref||Math.hypot(p.lat-next.lat,p.lon-next.lon)<.01)return;
   await schedule(next,day());
   if(mount.isConnected&&p===activePref){setPref(next);load(next)}
  }catch{/* Keep the last confirmed location and offline calendar. */}
 }
 function render(target='content'){
 const mount=document.getElementById(target);if(!mount)return;activeDate=day();activePref=currentPreference();
 mount.innerHTML='<section class="prayer-panel '+(target==='homePrayer'?'prayer-compact':'')+'"><div class="panel-heading"><div><span class="overline">تقويم أم القرى</span><h2>مواقيت الصلاة</h2></div><a href="#settings/prayerSettings" class="prayer-settings-link" aria-label="إعدادات مواقيت الصلاة">'+uiIcon('settings')+' <span>الموقع</span></a><span id="prayerDayLabel" class="date-chip"></span></div><p id="prayerStatus" role="status" class="prayer-meta"></p><div id="nextPrayer" aria-live="off" class="next-prayer-banner" hidden></div><div id="prayerTimes" class="prayer-grid"></div><p class="prayer-meta prayer-attribution">الإقامة تقديرية وتختلف حسب المسجد · <a href="#settings/iqamaPrefs">ضبط المدد</a></p></section>';
 label();load(activePref);refreshLocation(activePref,mount);
 }
 function label(){const el=document.getElementById('prayerDayLabel');if(el){const [d,m,y]=(activeDate||day()).split('-').map(Number),dates=CalendarView.formatBoth(new Date(Date.UTC(y,m-1,d,12)));el.classList.toggle('chosen-date',activeDate!==day());el.textContent=dates.hijri+' · '+dates.gregorian}}
 function format12(value){const [h,m]=value.slice(0,5).split(':').map(Number);return {time:String(h%12||12)+':'+String(m).padStart(2,'0'),period:h<12?'ص':'م',minutes:h*60+m}}
 const defaultDelays={Fajr:25,Dhuhr:15,Asr:15,Maghrib:10,Isha:15};
 const prayerNames=names.filter(([k])=>k!=='Sunrise');
 const delayKey='wird:iqama-minutes';
 function delays(){
  const values={...defaultDelays};
  try{
   const saved=JSON.parse(localStorage.getItem(delayKey));
   for(const [k] of prayerNames)if(Number.isInteger(saved?.[k])&&saved[k]>=0&&saved[k]<=90)values[k]=saved[k];
  }catch{}
  return values;
 }
 function iqamaSettings(mount){
  const form=document.createElement('form'),values=delays();
  form.id='iqamaPrefs';form.className='audio-card iqama-settings';
  form.innerHTML='<h2>'+uiIcon('prayer')+' الإقامة التقديرية</h2><p class="muted">اضبط عدد الدقائق بين الأذان والإقامة حسب مسجدك. القيم الأولية أمثلة، وقد تختلف الإقامة من مسجد لآخر.</p><div class="delay-fields">'+
   prayerNames.map(([k,title])=>'<label>'+title+'<input class="input" type="number" min="0" max="90" step="1" required inputmode="numeric" name="'+k+'" value="'+values[k]+'"></label>').join('')+
   '</div><div class="chips"><button class="btn primary">حفظ المدد</button><button type="button" class="btn" id="resetDelays">استعادة القيم الأولية</button></div><p role="status"></p>';
  form.onsubmit=ev=>{
   ev.preventDefault();
   const data=Object.fromEntries(prayerNames.map(([k])=>[k,form.elements[k].valueAsNumber]));
   try{localStorage.setItem(delayKey,JSON.stringify(data));form.lastElementChild.textContent='حُفظت المدد لهذا الجهاز.'}
   catch{form.lastElementChild.textContent='تعذّر حفظ المدد في المتصفح.'}
  };
  form.querySelector('#resetDelays').onclick=()=>{for(const [k] of prayerNames)form.elements[k].value=defaultDelays[k];form.requestSubmit()};
  mount.append(form);
 }
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function tomorrow(date){
  const [d,m,y]=date.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+1,12));
  return [t.getUTCDate(),t.getUTCMonth()+1,t.getUTCFullYear()].map(v=>String(v).padStart(2,'0')).join('-');
 }
 function readable(minutes){
  const h=Math.floor(minutes/60)%24;
  return (h%12||12)+':'+String(minutes%60).padStart(2,'0')+' '+(h<12?'ص':'م');
 }
 function valid(data,date){return data?.date?.gregorian?.date===date&&names.every(([k])=>/^([01]\d|2[0-3]):[0-5]\d(?:\s|$)/.test(data?.timings?.[k]||''))}
 async function schedule(p,date){
  const key='wird10:prayer:'+date+':'+JSON.stringify(p);
  try{const saved=JSON.parse(localStorage.getItem(key));if(valid(saved,date))return saved}catch{}
  const data=await savedDay(p,date);if(data)return data;
  const query=new URLSearchParams({method:'4',school:'0',timezonestring:'Asia/Riyadh',calendarMethod:'UAQ'});
  let endpoint='timings';
  if(p.city){endpoint='timingsByCity';query.set('city',p.city==='الطائف'?'Taif':p.city);query.set('country','Saudi Arabia')}
  else{query.set('latitude',p.lat);query.set('longitude',p.lon)}
  const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+date+'?'+query,{signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('network');
  const j=await r.json();
  if(j.code!==200||!valid(j.data,date))throw Error('invalid');
  try{localStorage.setItem(key,JSON.stringify(j.data))}catch{}
  return j.data;
 }
 async function load(p){
  activePref=p;
  const id=++serial,date=activeDate||day(),box=document.getElementById('prayerTimes'),banner=document.getElementById('nextPrayer');
  if(!box)return;
  lastData=null;box.replaceChildren();banner.hidden=true;label();status('جارٍ جلب المواقيت…');
  try{
   const data=await schedule(p,date);
   if(id!==serial||!box.isConnected)return;
   const offset=delays(),times={};
   for(const [k,title] of names){
    const t=format12(data.timings[k]);times[k]=t.minutes;
    const row=document.createElement('div');row.className='prayer-row';row.dataset.prayer=k;
    const icon=({Fajr:'dawn',Sunrise:'sunrise',Dhuhr:'sun',Asr:'afternoon',Maghrib:'evening',Isha:'moon'})[k];
    row.innerHTML='<span>'+uiIcon(icon)+title+'</span><div class="prayer-hour" aria-label="'+(k==='Sunrise'?title:'الأذان')+' '+readable(t.minutes)+'"><strong dir="ltr">'+t.time+'</strong><small>'+t.period+'</small></div>'+
      (k==='Sunrise'?'<small class="iqama-hour">بلا إقامة</small>':'<small class="iqama-hour">إقامة <bdi>'+readable(t.minutes+offset[k])+'</bdi></small>');
    box.append(row);
   }
   status((p.city||p.label||'موقعك المحدد')+' · أذان أم القرى');
   lastData={date,box,banner,times,offset,p,live:date===day()};tick();
  }catch{
   if(id!==serial||!box.isConnected)return;
   status('تعذر جلب المواقيت. تحقق من الاتصال أو المدينة.');
   const retry=document.createElement('button');retry.className='btn small';retry.textContent='إعادة المحاولة';retry.onclick=()=>load(p);box.append(retry);
  }
 }
 function selectDate(date){activeDate=date;label();if(activePref)load(activePref)}
 function tick(){
  const x=lastData;if(!x?.box.isConnected)return;
  if(x.date!==day()){if(x.live)selectDate(day());return}
  x.live=true;
  const instant=new Date(),now=format12(clock.format(instant)).minutes;
  const [key,title]=prayerNames.find(([k])=>x.times[k]>now)||['Fajr','الفجر'];
  const tomorrowFajr=now>=x.times.Isha;
  const pending=prayerNames.find(([k])=>x.times[k]<=now&&now<x.times[k]+x.offset[k]);
  if(tomorrowFajr&&!x.future&&!x.loading&&!x.failed){
   x.loading=true;
   schedule(x.p,tomorrow(x.date)).then(v=>{x.future=format12(v.timings.Fajr)}).catch(()=>{x.failed=true}).finally(()=>{x.loading=false;if(lastData===x)tick()});
  }
  for(const row of x.box.children)row.classList.toggle('next-prayer',!tomorrowFajr&&row.dataset.prayer===key);
  const minute=tomorrowFajr?x.future?.minutes:x.times[key],left=minute+(tomorrowFajr?1440:0)-now;
  const label=tomorrowFajr?'فجر الغد':title;
  const remaining=Number.isFinite(left)?'<span class="live-left">متبقّي <bdi dir="ltr" role="timer"></bdi></span>':'';
  const when=Number.isFinite(minute)?'<bdi>'+readable(minute)+'</bdi>':x.failed?'<button class="btn small">إعادة المحاولة</button>':'جارٍ حساب الوقت…';
  const iq=pending?'<small>إقامة '+pending[1]+' التقديرية بعد '+(x.times[pending[0]]+x.offset[pending[0]]-now).toLocaleString('ar-SA')+' د</small>':'';
  const html='<div>'+uiIcon(key==='Isha'?'moon':key==='Fajr'?'morning':'prayer')+'<span>الأذان القادم</span><strong>'+label+'</strong>'+when+remaining+'</div>'+iq;
  if(html!==x.rendered){x.banner.innerHTML=html;x.rendered=html;x.banner.hidden=false;
   if(x.failed)x.banner.querySelector('button').onclick=()=>{x.failed=false;tick()};
  }
  const timer=x.banner.querySelector('[role=timer]');
  if(timer){
   const seconds=Math.max(0,left*60-instant.getSeconds());
   timer.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(i=>String(i).padStart(2,'0')).join(':');
  }
 }
 window.addEventListener('online',()=>{if(lastData?.failed){lastData.failed=false;tick()}else if(!lastData&&document.getElementById('prayerTimes'))load(currentPreference())});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
 function monthKey(p,y,m){return new URL('./data/offline-prayer/'+encodeURIComponent(p.city?'city:'+p.city:'gps:'+p.lat+','+p.lon)+'/'+y+'/'+m,location.href).href}
 async function savedDay(p,date){try{const [,m,y]=date.split('-').map(Number),c=await caches.open('quran-prayer-calendar-v1'),r=await c.match(monthKey(p,y,m));if(!r)return null;const rows=await r.json();return rows.find(v=>valid(v,date))||null}catch{return null}}
 async function saveCalendar(report,signal){const p=currentPreference(),[,m,y]=day().split('-').map(Number),c=await caches.open('quran-prayer-calendar-v1');let done=0;for(let i=0;i<12;i++){if(signal?.aborted)throw Error('توقف الحفظ');const d=new Date(Date.UTC(y,m-1+i,1)),yy=d.getUTCFullYear(),mm=d.getUTCMonth()+1,key=monthKey(p,yy,mm),days=new Date(Date.UTC(yy,mm,0)).getUTCDate();const check=rows=>Array.isArray(rows)&&rows.length===days&&rows.every((r,j)=>valid(r,String(j+1).padStart(2,'0')+'-'+String(mm).padStart(2,'0')+'-'+yy));try{const old=await c.match(key);if(old&&check(await old.json())){report(++done,12);continue}const q=new URLSearchParams({method:'4',school:'0',timezonestring:'Asia/Riyadh',calendarMethod:'UAQ'});let endpoint;if(p.city){endpoint='calendarByCity';q.set('city',p.city==='الطائف'?'Taif':p.city);q.set('country','Saudi Arabia')}else{endpoint='calendar';q.set('latitude',p.lat);q.set('longitude',p.lon)}const r=await fetch('https://api.aladhan.com/v1/'+endpoint+'/'+yy+'/'+mm+'?'+q,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});if(!r.ok)throw Error('calendar');const j=await r.json();if(j.code!==200||!check(j.data))throw Error('calendar');const compact=j.data.map(x=>({date:{gregorian:{date:x.date.gregorian.date}},timings:Object.fromEntries(names.map(([k])=>[k,x.timings[k]]))}));await c.put(key,new Response(JSON.stringify(compact),{headers:{'Content-Type':'application/json'}}));report(++done,12)}catch(e){if(signal?.aborted)throw e;report(done,12)}}return done}
 async function calendarCount(){try{const p=currentPreference(),[,m,y]=day().split('-').map(Number),c=await caches.open('quran-prayer-calendar-v1');let n=0;for(let i=0;i<12;i++){const d=new Date(Date.UTC(y,m-1+i,1));if(await c.match(monthKey(p,d.getUTCFullYear(),d.getUTCMonth()+1)))n++}return n}catch{return 0}}
 setInterval(tick,1000);return {render,settings,selectDate,format12,saveCalendar,currentPreference,savedDay,calendarCount}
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
 const body=node.querySelector('.devotion-text'),match=row.url.match(/^#quran\/(\d+)\/(\d+)$/);
 node.querySelector('.overline').textContent=match?'من القرآن الكريم':row.book||'من أذكار اليوم';
 body.inkJob=null;body.classList.remove('ink-verse');body.removeAttribute('aria-label');body.textContent=row.text;
 if(match){const s=+match[1],a=+match[2],v=verse(s,a);if(v&&basmala({...v,s}).text===row.text)Reading.inkVerse(body,s,a,row.text)}
 const controls=node.querySelector('.devotion-controls');
 if(!controls.querySelector('.devotion-copy')){
  const copy=document.createElement('button');copy.className='devotion-icon devotion-copy';copy.setAttribute('aria-label','نسخ النص');copy.innerHTML=uiIcon('copy');copy.onclick=()=>copyReading(body.textContent);controls.append(copy);
 }
 const ref=node.querySelector('.devotion-ref');ref.textContent=row.ref;ref.href='#sources/rotation/'+index;
 node.querySelector('.devotion-counter').textContent=(index+1).toLocaleString('ar-SA')+' / '+collection.length.toLocaleString('ar-SA');
 const toggle=node.querySelector('#pauseDevotion');toggle.setAttribute('aria-label',paused?'تشغيل التبديل التلقائي':'إيقاف التبديل التلقائي');toggle.setAttribute('aria-pressed',String(paused));toggle.title=toggle.getAttribute('aria-label');toggle.innerHTML=paused?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7Z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="8" y="5" width="3" height="14" rx="1"/><rect x="14" y="5" width="3" height="14" rx="1"/></svg>';
 const bar=node.querySelector('.devotion-progress i');bar.style.animation='none';void bar.offsetWidth;bar.style.animation=paused||document.hidden?'none':'devotion-time 30s linear forwards';node.classList.toggle('rotation-paused',paused);schedule();
 }
 function library(view){const node=document.getElementById('content');const intro=view==='khatm'?'<p class="muted">لا يثبت دعاء مخصوص عن النبي ﷺ لختم القرآن. هذه أدعية عامة يجوز الدعاء بها عند الختم. <a href="#sources/khatm">التوثيق</a></p>':'<p class="muted">مختارات موثقة من القرآن وصحيح البخاري وصحيح مسلم. ليست نسخًا كاملة من الكتب.</p>';node.innerHTML='<div class="section-head"><h2>'+(view==='khatm'?'أدعية ختم القرآن':'مكتبة الأذكار')+'</h2></div>'+intro+entries.map((x,i)=>'<article class="dhikr-card"><span class="tag">'+x.book+'</span><p class="dhikr-text">'+x.text+'</p><a class="dhikr-ref" href="#sources/rotation/'+i+'">التوثيق</a><div class="chips"><button class="btn small" data-library-rotation="'+i+'">إضافة للرئيسية</button></div></article>').join('');node.querySelectorAll('[data-library-rotation]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.libraryRotation);add({...entries[i],key:'library:'+i})})}
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)render()});
 return {render,library,add,manage,references:()=>pool()};
})();

const OfflineKit=(()=>{
 const PAGE='quran-page-layout-v1',TAFSIR='quran-tafsir-moyassar-v1';
 let job=null,summary='',autoTimer=null,rerun=false;
 const autoEnabled=()=>{try{return localStorage.getItem('quran:auto-save')!=='off'}catch{return true}};
 function setAuto(on){try{localStorage.setItem('quran:auto-save',on?'on':'off')}catch{}if(on)startAuto(true);else{clearTimeout(autoTimer);job?.abort()}}
 function startAuto(force=false){clearTimeout(autoTimer);if(!autoEnabled()||!navigator.onLine||!window.W?.state.quran.length)return;if(job){if(force)rerun=true;return}autoTimer=setTimeout(()=>{if(navigator.onLine&&autoEnabled())prepare().then(inventory)},force?500:1500)}
 const pageUrl=i=>'./data/mushaf/pages/page-'+String(i).padStart(3,'0')+'.json';
 const suraUrl=s=>'https://quranenc.com/api/v1/translation/sura/arabic_moyassar/'+s;
 async function localPage(url){try{return await (await caches.open(PAGE)).match(new URL(url,location.href).href)}catch{return null}}
 function verified(j,s){const expected=W.state.quran[s-1]?.verses?.length;return Array.isArray(j?.result)&&j.result.length===expected&&j.result.every((x,i)=>Number(x.sura)===s&&Number(x.aya)===i+1&&typeof x.translation==='string'&&x.translation.trim())}
 async function tafsir(s,a){try{const r=await (await caches.open(TAFSIR)).match(suraUrl(s));if(!r)return null;const j=await r.json();return verified(j,s)?j.result[a-1]:null}catch{return null}}
 function report(s){summary=s;const el=document.getElementById('offlineProgressText');if(el)el.textContent=s}
 function progress(task,n,total){if(n===total||(n>0&&n%50===0))inspect();report(task+' — '+n+' / '+total);const el=document.getElementById('offlineProgress');if(el){el.max=total;el.value=n}}
 async function pool(count,concurrency,fn,signal,onProgress){let next=1,done=0;await Promise.all(Array.from({length:concurrency},async()=>{while(!signal.aborted){const i=next++;if(i>count)return;try{await fn(i);done++}catch(e){if(signal.aborted)return}onProgress(done,count)}}));return done}
 async function prepare(){if(job)return;clearTimeout(autoTimer);job=new AbortController();buttons();const signal=job.signal;try{if(!('caches'in window))throw Error('التخزين المحلي غير مدعوم');if(navigator.storage?.persist)try{await navigator.storage.persist()}catch{}if('serviceWorker'in navigator&&!window.wirdDesktop){report('التحقق من حفظ التطبيق الأساسي…');await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('لم يكتمل حفظ التطبيق الأساسي؛ أعد فتح الموقع أثناء الاتصال')),12000))])}
 const pageCache=await caches.open(PAGE);const pages=await pool(604,5,async i=>{const url=new URL(pageUrl(i),location.href).href;let r=await pageCache.match(url);if(r){const j=await r.json();if(j.page===i&&Array.isArray(j.lines)&&j.lines.length)return}r=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});if(!r.ok)throw Error('page');const j=await r.clone().json();if(j.page!==i||!Array.isArray(j.lines)||!j.lines.length)throw Error('page');await pageCache.put(url,r)},signal,(n,t)=>progress('حفظ صفحات المصحف',n,t));
 if(signal.aborted)throw Error('توقف الحفظ، يمكنك استكماله لاحقًا.');
 const fonts=await downloadQCFOffline(signal,(n,t)=>progress('حفظ الخطوط الأصلية للمصحف',n,t));
 inspect();inventory();
 if(signal.aborted)throw Error('توقف الحفظ، يمكنك استكماله لاحقًا.');
 const months=await PrayerView.saveCalendar((n,t)=>progress('حفظ المواقيت للأشهر القادمة',n,t),signal);
 if(signal.aborted)throw Error('توقف الحفظ، يمكنك استكماله لاحقًا.');
 const c=await caches.open(TAFSIR);const interpretations=await pool(114,2,async s=>{const url=suraUrl(s);let r=await c.match(url);if(r){try{if(verified(await r.json(),s))return}catch{}}r=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});if(!r.ok)throw Error('tafsir');const data=await r.clone().json();if(!verified(data,s))throw Error('tafsir');await c.put(url,r)},signal,(n,t)=>progress('حفظ التفسير الميسر',n,t));
 if(signal.aborted)throw Error('توقف الحفظ، يمكنك استكماله لاحقًا.');
 try{localStorage.setItem('quran:last-preparation',JSON.stringify({pages,fonts,interpretations,months,date:CalendarView.todayKey(),location:PrayerView.currentPreference()}))}catch{}
 report('المصحف '+pages+'/604 · الخطوط '+fonts+'/604 · التفسير '+interpretations+'/114 سورة · المواقيت '+months+'/12 شهرًا. '+(pages===604&&fonts===604&&interpretations===114&&months===12?'اكتمل حفظ هذه البيانات.':'بعض الملفات لم تُحفظ؛ أعد المحاولة لاستكمالها.'));
 }catch(e){report(e.message||'تعذر الحفظ')}finally{job=null;buttons();inspect();inventory();if(rerun){rerun=false;startAuto(true)}}}
 function buttons(){const a=document.getElementById('saveOffline'),b=document.getElementById('cancelOffline');if(a)a.disabled=!!job;if(b)b.disabled=!job}
 async function inspect(){const el=document.getElementById('offlineSavedStatus');if(!el)return;try{const p=await caches.open(PAGE),t=await caches.open(TAFSIR);const fonts=(await(await caches.open(QCF_OFFLINE_CACHE)).keys()).length,pages=(await p.keys()).length,tafsirs=(await t.keys()).length;if(el.isConnected)el.textContent='المحفوظ على هذا الجهاز: '+pages+' صفحة مصحف · '+fonts+' خطًا · '+tafsirs+' سورة تفسير.'}catch{el.textContent='التخزين المحلي غير متاح.'}}
 function render(id){const root=document.getElementById(id);if(!root)return;root.innerHTML='<section class="audio-card offline-panel"><div class="section-head"><h2>الحفظ دون إنترنت</h2></div><label class="auto-save-switch"><input type="checkbox" id="autoSaveContent"> الحفظ التلقائي عند الاتصال</label><p class="muted">يبدأ حفظ صفحات المصحف الـ604 وخطوطها الأصلية والتفسير الميسر ومواقيت 12 شهرًا للمدينة المختارة تلقائيًا. الأذكار وروايات النزول وخلاصات الفتاوى ضمن التطبيق الأساسي. يمكنك اختيار التسجيلات من التلاوات.</p><div class="chips"><button class="btn primary" id="saveOffline">'+uiIcon('download')+' حفظ المحتوى</button><button class="btn" id="cancelOffline">إيقاف الحفظ</button></div><progress id="offlineProgress" max="604" value="0"></progress><p id="offlineProgressText" role="status" class="muted"></p><p id="offlineSavedStatus" class="muted"></p><details class="ink-download"><summary>خطوط مصحف المدينة دون إنترنت</summary><p>تُحفظ الخطوط تلقائيًا. يمكنك أيضًا استكمالها هنا. قد تحتاج إلى مئات الميغابايت. يبقى النص العثماني متاحًا عند غياب الخط.</p><div class="chips"><button class="btn" id="downloadQCF" '+(qcfDownloading?'disabled':'')+'>'+uiIcon('download')+' حفظ الخطوط</button><button class="btn" id="stopQCF" '+(qcfDownloading?'':'disabled')+'>إيقاف</button></div><p id="qcfProgress" role="status"></p></details><p class="muted">قد يحذف النظام بيانات المواقع عند نفاد مساحة الجهاز أو حذف بيانات المتصفح. البيانات لا تنتقل تلقائيًا بين نطاقات مختلفة.</p></section>';root.querySelector('#autoSaveContent').checked=autoEnabled();root.querySelector('#autoSaveContent').onchange=e=>setAuto(e.target.checked);root.querySelector('#saveOffline').onclick=()=>{const promise=prepare();buttons();promise.finally(inspect)};root.querySelector('#cancelOffline').onclick=()=>{setAuto(false);root.querySelector('#autoSaveContent').checked=false};root.querySelector('#offlineProgressText').textContent=summary;buttons();inspect()}
 const size=n=>!Number.isFinite(n)?'غير متاح':n>=1073741824?(n/1073741824).toFixed(2)+' GB':(n/1048576).toFixed(1)+' MB';
 async function inventory(){const root=document.getElementById('storageInventory');if(!root)return;root.innerHTML='<section class="audio-card"><h2>حالة التخزين</h2><p class="muted">جارٍ فحص الملفات المحفوظة فعليًا…</p></section>';try{
 const [p,t,a]=await Promise.all([caches.open(PAGE),caches.open(TAFSIR),caches.open('wird-audio-v5')]);const [pages,tafsirs,audio,months,estimate]=await Promise.all([p.keys(),t.keys(),a.keys(),PrayerView.calendarCount(),navigator.storage?.estimate?.().catch(()=>null)||null]);if(!root.isConnected)return;
 const rows=[['خطوط مصحف المدينة',(await(await caches.open(QCF_OFFLINE_CACHE)).keys()).length,604,'خطًا'],['تنسيق المصحف',pages.length,604,'صفحة'],['التفسير الميسر',tafsirs.length,114,'سورة'],['مواقيت '+(PrayerView.currentPreference().city||'الموقع'),months,12,'شهرًا'],['أسباب النزول',VerseStudy.references().length,VerseStudy.references().length,'رواية'],['خلاصات الفتاوى',Knowledge.answerCount(),Knowledge.totalCount(),'فتوى']];
 root.innerHTML='<section class="audio-card"><div class="section-head"><h2>حالة التخزين</h2><button id="storageRefresh" class="btn small">تحديث</button></div><div class="storage-stats"><div><small>المستخدم من حصة الموقع</small><strong>'+size(estimate?.usage)+'</strong></div><div><small>المتاح تقديريًا ضمن الحصة</small><strong>'+size(estimate?Math.max(0,estimate.quota-estimate.usage):NaN)+'</strong></div></div><p class="muted">هذه تقديرات المتصفح وليست مساحة الجهاز الإجمالية.</p>'+rows.map(([title,n,total,unit])=>'<div class="storage-item"><div><strong>'+esc(title)+'</strong><small>'+n+' / '+total+' '+unit+' · المتبقي '+Math.max(0,total-n)+'</small></div><progress max="'+total+'" value="'+Math.min(total,n)+'"></progress></div>').join('')+'<div class="storage-item"><strong>التلاوات المحفوظة</strong><small>'+audio.length+' ملف صوتي · اختر قارئًا بالأسفل لرؤية تفاصيل سوره.</small></div><p class="muted">الأذكار والفهرس والإعدادات ضمن التطبيق. لا تحذف بيانات المتصفح إذا أردت استمرار الوصول دون اتصال.</p></section>';root.querySelector('#storageRefresh').onclick=()=>{inspect();inventory();AudioEngine.refreshBulk()};
 }catch{if(root.isConnected)root.textContent='لم يتمكن المتصفح من قراءة مساحة التخزين.'}}
 window.addEventListener('online',()=>startAuto(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)startAuto()});
 return {render,prepare,inspect,localPage,tafsir,startAuto,setAuto,inventory};
})();
