import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT=process.cwd();
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1'),request=decodeURIComponent(u.pathname),file=path.resolve(ROOT,'.'+(request==='/'?'/index.html':request));
 if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return}
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end('Not found');return}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data)});
});
await new Promise(resolve=>server.listen(39393,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1280,height:820}});
await ctx.addInitScript(()=>{if(localStorage.getItem('test-auto-initialized')===null){localStorage.setItem('test-auto-initialized','1');localStorage.setItem('quran:auto-save','off')}});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const BASE='http://127.0.0.1:39393';
const open=async hash=>{await page.goto(BASE+'/'+(hash||''),{waitUntil:'domcontentloaded'});await page.locator('#content:not(:has(.loading))').waitFor({timeout:20000})};
try{
 // Register external fixtures before service worker activation, and verify the requested verse.
 let tafsirRequests=0;
 await ctx.route('https://quranenc.com/api/v1/translation/aya/arabic_moyassar/2/255',route=>{tafsirRequests++;return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{result:{sura:'2',aya:'255',translation:'TEST FIXTURE ONLY',footnotes:''}}})});
 await ctx.route('https://api.aladhan.com/v1/timingsByCity/**',route=>{const date=new URL(route.request().url()).pathname.split('/').pop();return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{code:200,data:{date:{gregorian:{date}},timings:{Fajr:'05:00',Sunrise:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'}}}})});
 await open('');
 await page.locator('.prayer-hour strong').first().waitFor();
 await page.locator('.home-layout').waitFor();
 await page.waitForFunction(()=>document.getElementById('prayerStatus')?.textContent.includes('الطائف'));
 assert.ok((await page.locator('#siteHijri').innerText()).length>4);assert.ok((await page.locator('#siteGregorian').innerText()).length>4);assert.match(await page.locator('#siteClockPeriod').innerText(),/^[صم]$/);
 assert.equal(await page.locator('#nav > a[data-view="fatwa"]').count(),1);
 assert.ok(await page.locator('.brand-emblem').evaluate(el=>el.getBoundingClientRect().width>=70));
 assert.equal(await page.locator('.topbar .settings-link').count(),0);assert.equal(await page.locator('#navExtra [data-view="settings"] svg[data-icon="settings"]').count(),1);
 assert.equal(await page.locator('#theme svg[data-icon="moon"]').count(),1);
 await page.locator('#theme').click();assert.equal(await page.locator('#theme svg[data-icon="sun"]').count(),1);await page.locator('#theme').click();
 for(const [view,icon] of [['home','home'],['library','library'],['adhkar','adhkar'],['audio','audio'],['settings','settings'],['prayer','prayer']])assert.equal(await page.locator('#nav [data-view="'+view+'"] svg[data-icon="'+icon+'"]').count(),1,'Icon for '+view);
 for(const name of ['morning','evening','sleep','prayers'])assert.equal(await page.locator('[data-devotion="'+name+'"] svg[data-icon="'+name+'"]').count(),1);
 assert.equal(await page.locator('.surah-card').count(),0,'Home must not duplicate Quran index');
 await page.locator('#homePrayer #prayerTimes').waitFor();
 assert.equal(await page.locator('#homePrayer #prayerCity').count(),0,'Location controls belong in settings');
 await page.locator('#dailyDevotion .devotion-text').waitFor();
 const originalDhikr=await page.locator('.devotion-text').innerText();
 await page.locator('#nextDevotion').click();
 assert.notEqual(await page.locator('.devotion-text').innerText(),originalDhikr,'Manual next changes devotion');
 await page.locator('#prevDevotion').click();
 assert.equal(await page.locator('.devotion-text').innerText(),originalDhikr,'Previous returns to same text');
 await page.locator('#pauseDevotion').click();
 assert.equal(await page.locator('#pauseDevotion').getAttribute('aria-pressed'),'true');
 await page.locator('#pauseDevotion').click();
 assert.equal(await page.locator('#pauseDevotion').getAttribute('aria-pressed'),'false');
 await page.waitForFunction(()=>{const i=document.querySelector('.brand-emblem');return i?.complete&&i.naturalWidth===1503&&i.naturalHeight===1536});
 const transparent=await page.locator('.brand-emblem').evaluate(img=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,1,1).data[3]});
 assert.equal(transparent,0,'Transparent logo corner');
 for(const [cls,w,h] of [['.brand-emblem',1503,1536],['.brand-footer',1503,1536],['.brand-calligraphy',1536,384]]){
 await page.waitForFunction(({cls,w,h})=>{const i=document.querySelector(cls);return i?.complete&&i.naturalWidth===w&&i.naturalHeight===h},{cls,w,h});
 const alpha=await page.locator(cls).evaluate(img=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,1,1).data[3]});
 assert.equal(alpha,0,'True alpha: '+cls);
 }
 assert.equal(await page.locator('.horizontal-nav').evaluate(el=>getComputedStyle(el).position),'fixed');
 assert.equal(await page.title(),'منصة القرآن الكريم');
 for(const cls of ['.brand-emblem','.brand-calligraphy','.brand-footer']){await page.locator(cls).waitFor();await page.waitForFunction(c=>{const img=document.querySelector(c);return img?.complete&&img.naturalWidth>0},cls)}
 await page.locator('#homeCalendar .calendar-day.is-today').waitFor();
 await page.locator('[data-cal-toggle]').click();
 assert.equal(await page.locator('.annual-grid .calendar-month').count(),12,'Full Gregorian calendar');
 await page.locator('[data-cal-kind="islamic"]').click();
 assert.equal(await page.locator('.annual-grid .calendar-month').count(),12,'Full Hijri calendar');
 await page.locator('[data-cal-toggle]').click();
 assert.match(await page.locator('#siteClock').innerText(),/^\d{1,2}:\d{2}$/,'12 hour clock');
 assert.equal(await page.locator('.home-links .feature').count(),3,'Three home tools');
 await open('#plan');await page.locator('#planAdd').click();assert.match(await page.locator('.tool-card h3').innerText(),/١/);await page.reload();await page.locator('#planUndo').click();
 await open('#qibla');await page.locator('#qiblaGPS').waitFor();assert.ok(await page.evaluate(()=>Math.abs(WorshipTools.bearing(24.7136,46.6753)-243.7)<3));
 await open('#library');
 assert.equal(await page.locator('.surah-card').count(),114,'114 surahs visible in dedicated index');

 await page.locator('#mainSearch').fill('الرحمن');
 await page.locator('.search-suggestions:not([hidden])').waitFor();
 assert.ok((await page.locator('.search-suggestion').count())>0,'Local Quran search suggestions');
 await page.locator('#mainSearch').fill('قل');
 await page.locator('.search-suggestion mark').first().waitFor();
 assert.equal(await page.locator('.search-suggestion mark').evaluateAll(nodes=>nodes.some(n=>/^\p{M}/u.test(n.textContent)||/^\p{M}/u.test(n.nextSibling?.textContent||''))),false,'Never split Arabic marks across search highlights');
 await page.locator('#mainSearch').fill('٢:٢٥٥');
 await page.locator('.search-suggestion[data-open="2:255"]').waitFor();
 await page.locator('#mainSearch').fill('2:255');
 await page.locator('.search-suggestion[data-open="2:255"]').waitFor();

 await page.locator('.search-suggestion[data-open="2:255"]').click();
 await page.locator('#ayah-2-255.verse-found').waitFor();
 await page.evaluate(()=>W.followAudio(W.state.flat.find(v=>v.s===2&&v.id===256)));
 await page.locator('#ayah-2-256.verse-playing').waitFor();
 assert.equal(await page.locator('#ayah-2-255.verse-found').count(),1,'Search highlight stays separate');
 await page.evaluate(()=>W.followAudio(null));
 assert.equal(await page.locator('.verse-playing').count(),0);
 await page.locator('#ayah-2-255').click();
 await page.evaluate(()=>localStorage.removeItem('wird9:tafsir:2:255'));
 assert.equal(await page.evaluate(()=>W.state.selected?.a),255,'Selected verse must be 255');
 await page.locator('#studyTafsir').click();
 await page.locator('#studyPanel').filter({hasText:'TEST FIXTURE ONLY'}).waitFor();
 await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:BASE});
 await page.locator('#studyPanel .reading-actions > button').click();
 await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('TEST FIXTURE ONLY'));
 const copied=await page.evaluate(()=>navigator.clipboard.readText());
 assert.match(copied,/البقرة/);assert.match(copied,/٢٥٥/);assert.match(copied,/التفسير الميسّر/);
 await page.locator('#studyPanel [aria-label="تكبير الشرح"]').click();
 assert.equal(await page.locator('#studyPanel .reading-body').evaluate(el=>getComputedStyle(el).fontSize),'20px');
 assert.equal(tafsirRequests,1,'Tafsir fetched for selected verse');
 await page.locator('#studyAsbab').click();
 assert.match(await page.locator('#studyPanel').innerText(),/لم تُضف رواية موثقة/);
 await page.locator('#drawerHome').click();
 await page.locator('#drawerClose').click();
 await open('#rotation');await page.locator('.rotation-item').first().waitFor();assert.match(await page.locator('.rotation-item').first().innerText(),/٢٥٥/);
 await ctx.unroute('https://quranenc.com/api/v1/translation/aya/arabic_moyassar/2/255');
 await open('#settings');

 await page.locator('#prayerCity').fill('الخرج');
 await page.locator('#prayerManual').click();
 await open('#prayer');
 await page.locator('.prayer-hour strong').first().waitFor();
 assert.equal(await page.locator('.prayer-row').count(),6,'Prayer time fixture rows');
 assert.equal(await page.locator('.prayer-hour strong').nth(3).innerText(),'3:00','12-hour Asr display');
 assert.equal(await page.locator('.prayer-hour small').nth(3).innerText(),'م');
 await ctx.unroute('https://api.aladhan.com/v1/timingsByCity/**');
 await open('#quran/3/1');
 await page.locator('#modeSelect').selectOption('plain');
 await page.locator('.plain-reader').waitFor();
 assert.equal(await page.locator('.plain-verse').count(),200,'Al Imran must contain 200 verses');
 assert.equal(await page.locator('.plain-basmala').count(),1,'Basmala separate and complete');
 assert.equal(await page.locator('.plain-verse-number').count(),200,'End-of-ayah numbers');
 assert.equal(await page.locator('.qcf-glyph').count(),0,'No private Quran font glyphs in Unicode mode');
 assert.doesNotMatch(await page.locator('.plain-reader').innerText(),/[\uE000-\uF8FF]/u,'No PUA private-use characters in user-visible Quran text');
 const second=await page.locator('.plain-verse[data-ayah="3:2"]').innerText();
 assert.ok(second.length>12&&!/[\\uE000-\\uF8FF]/u.test(second),'Al Imran ayah 2 is legible and contains no private-use glyphs');
 await page.locator('.plain-verse[data-ayah="3:2"]').click();
 assert.equal(await page.locator('#verseDrawer').isVisible(),true);
 await page.locator('#drawerClose').click();

 await page.locator('#modeSelect').selectOption('mushaf');
 await page.locator('.quran-page').waitFor();
 await page.waitForFunction(()=>document.querySelector('.quran-text')?.dataset.verifiedLayout==='safe-unicode',{timeout:7000});
 assert.equal(await page.locator('.qcf-glyph').count(),0,'No broken glyph circles in page view');
 assert.doesNotMatch(await page.locator('.quran-text').innerText(),/[\uE000-\uF8FF]/u,'No PUA codes in page reader');
 await page.locator('#modeSelect').selectOption('verses');
 assert.equal(await page.locator('.verse-card').count(),200,'Verse cards complete');
 await open('#quran/1/1');
 await page.locator('#modeSelect').selectOption('mushaf');
 await page.locator('.quran-text[data-line-layout="source-aligned"]').waitFor();
 assert.equal(await page.locator('.printed-marker').count(),7,'Seven canonical verse markers');
 assert.equal(await page.locator('.printed-line').count(),7,'Seven Fatiha text lines from source layout');
 assert.equal(await page.locator('.quran-page img').count(),0,'Reader is actual text, never a page image');
 await page.waitForFunction(()=>document.querySelector('.quran-text')?.dataset.fit==='complete');
 assert.ok(await page.locator('.printed-line').evaluateAll(ls=>ls.every(l=>l.scrollWidth<=l.clientWidth+2)),'All lines fit without wrapping');
 await page.locator('#ayah-1-1').click();await page.locator('#drawerHome').waitFor();await page.locator('#drawerClose').click();
 await page.locator('#modeSelect').selectOption('plain');

 await open('#adhkar');
 await page.locator('.dhikr-card').first().waitFor();
 await page.locator('.count-button').first().click();
 assert.ok((await page.locator('.count-button').first().innerText()).includes('١'),'Hisn count increments');
 await page.locator('#hisnSearch').fill('الصباح');
 await page.waitForTimeout(500);
 assert.ok((await page.locator('.chapter-button').count())>=1,'Hisn search');
 await page.locator('#hisnSearch').fill('zzzzzz-not-found');await page.waitForTimeout(350);assert.equal(await page.locator('.dhikr-card').count(),0,'No unrelated chapter on empty result');

 await open('#tasbih');
 await page.locator('[data-tasbih-add]').click();
 assert.ok((await page.locator('.tasbih-button strong').innerText()).includes('١'),'Tasbih increments');
 assert.ok((await page.locator('.tasbih-today').innerText()).includes('١'),'Daily counter persists');
 await page.locator('#tasbihGoal').selectOption('100');
 assert.equal(await page.locator('#tasbihGoal').inputValue(),'100');
 await page.reload();
 await page.locator('.tasbih-today').waitFor();
 assert.ok((await page.locator('.tasbih-today').innerText()).includes('١'),'Daily counter survives reload');

 await open('#audio');
 await page.locator('#readerSelect').waitFor();
 const readers=await page.locator('#readerSelect option').allTextContents();
 for(const reader of ['ياسر الدوسري','خالد الجليل','بندر بليله'])assert.ok(readers.some(x=>x.includes(reader)),'Missing curated reciter: '+reader);
 assert.equal(readers.length,21,'Exact requested reciter allowlist');
 assert.ok(!readers.some(n=>/الحصري|المنشاوي|عبدالباسط|فارس عباد|إسلام صبحي/.test(n)),'Unrequested reciters excluded');
 assert.equal(await page.locator('#readerSelect').inputValue(),'ar.sudais','Default Sudais reader');
 const extra=await page.locator('#readerSelect option').evaluateAll(nodes=>nodes.find(x=>x.textContent.includes('محمد اللحيدان'))?.value);
 await page.locator('#readerSelect').selectOption(extra);
 await page.reload();await page.locator('#readerSelect').waitFor();assert.equal(await page.locator('#readerSelect').inputValue(),extra,'Saved extra reciter survives reload');
 assert.equal(await page.locator('#audioAyah').count(),1);
 assert.equal(await page.evaluate(()=>AudioEngine.RECITERS.filter(x=>x.type==='surah').length),0);
 await page.locator('#recordingType').selectOption('surah');
 await page.locator('[data-audiomode="surah"]').waitFor();
 assert.equal(await page.locator('[data-audiomode="one"]').count(),0,'Whole-surah recorder must not promise single ayah playback');
 assert.equal(await page.locator('#audioAyah').count(),0,'No impossible seek-to-ayah for full-surah audio');
 assert.equal(await page.evaluate(()=>AudioEngine.start(2,255,'one')),false,'Surah-only reciter must never substitute full-surah audio');
 assert.equal(await page.evaluate(()=>AudioEngine.start(2,255,'surah')),false,'Cannot seek without alignment data');
 assert.equal(await page.evaluate(()=>AudioEngine.start(1,1,'one')),false,'Even first ayah cannot be replaced with full surah');
 // First verify optional surah-level download from the official catalog.
 await page.route('https://cdn.mp3quran.net/audio/**',route=>route.fulfill({status:200,headers:{'Content-Type':'audio/mpeg','Access-Control-Allow-Origin':'*'},body:Buffer.alloc(14000,41)}));
 await page.locator('#audioSurah').selectOption('1');
 await page.locator('#downloadSurah').click();
 await page.waitForFunction(()=>document.getElementById('downloadStatus')?.textContent.includes('تم حفظ'),{timeout:12000});
 const savedFull=await page.evaluate(async()=>{
  const url=AudioEngine.surahURL(AudioEngine.reciter(),1);
  return Boolean(url&&await(await caches.open('wird-audio-v5')).match(url));
 });
 assert.equal(savedFull,true,'Full-surah audio download stored locally');
 await page.unroute('https://cdn.mp3quran.net/audio/**');
 // Verify per-ayah recordings still download independently.
 await page.locator('#readerSelect').selectOption('ar.sudais');
 await page.route('https://everyayah.com/data/**',route=>route.fulfill({status:200,headers:{'Content-Type':'audio/mpeg','Access-Control-Allow-Origin':'*'},body:Buffer.alloc(1200,42)}));
 await page.locator('#audioSurah').selectOption('1');
 await page.locator('#downloadSurah').click();
 await page.waitForFunction(()=>document.getElementById('downloadStatus')?.textContent.includes('اكتمل'),{timeout:20000});
 const savedAya=await page.evaluate(async()=>Boolean(await(await caches.open('wird-audio-v5')).match('https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/001001.mp3')));
 assert.equal(savedAya,true,'Individual ayah audio download stored locally');
 await page.unroute('https://everyayah.com/data/**');
 // Multiple selected chapters must download independently using a fixed reader, skipping existing files.
 await page.route('https://everyayah.com/data/**',route=>route.fulfill({status:200,headers:{'Content-Type':'audio/mpeg','Access-Control-Allow-Origin':'*'},body:Buffer.alloc(1400,42)}));
 await page.locator('#bulkReadersNone').click();await page.locator('[data-bulk-reader="ar.sudais"]').check();await page.locator('[data-bulk-reader="ar.alafasy"]').check();await page.waitForFunction(()=>!document.querySelector('[data-bulk-sura="112"]').disabled);await page.locator('#bulkList [data-bulk-sura="112"]').check();await page.locator('#bulkList [data-bulk-sura="113"]').check();await page.locator('#bulkStart').click();await page.waitForFunction(()=>/اكتمل التنزيل|أعد المحاولة لاستكمال الملفات|تعذر الوصول إلى التخزين/.test(document.querySelector('#bulkStatus')?.textContent||''),null,{timeout:30000});assert.match(await page.locator('#bulkStatus').innerText(),/اكتمل التنزيل/);assert.equal(await page.locator('.bulk-reader-result').count(),2);
 assert.equal(await page.evaluate(async()=>{const c=await caches.open('wird-audio-v5');const rs=AudioEngine.RECITERS.filter(r=>['ar.sudais','ar.alafasy'].includes(r.id));const urls=rs.flatMap(r=>W.state.flat.filter(v=>[112,113].includes(v.s)).map(v=>AudioEngine.fileURL(r,v)));return (await Promise.all(urls.map(u=>c.match(u)))).filter(Boolean).length}),18,'Two chapters saved for two readers');await page.unroute('https://everyayah.com/data/**');


 await open('#settings');await page.locator('#settingsFont').waitFor();await page.locator('#saveOffline').waitFor();
 await page.locator('#settingsMode').selectOption('plain');
 await open('#fatwa');await page.locator('.fatwa-card').first().waitFor();assert.equal(await page.locator('.fatwa-card').count(),34);await page.locator('#fatwaScholar').selectOption('ابن عثيمين');assert.equal(await page.locator('.fatwa-card').count(),9);await page.locator('#fatwaSearch').fill('zzzz-no-result');assert.equal(await page.locator('.fatwa-card').count(),0);
 await open('#adhkar');await page.locator('[data-devotion="riyadh"]').click();assert.equal(await page.locator('[data-extra]').count(),6);
 await open('#sources');await page.locator('.sources-grid a').first().waitFor();await page.locator('#extraSources').waitFor();assert.equal(await page.locator('#studySources').count(),1);assert.equal(await page.locator('#rotationSources').count(),1);assert.match(await page.locator('.footer-credit').innerText(),/هزاع الهزاع/);
 // The end of the year checks that tomorrow is a different calendar date.
 const night=await ctx.newPage();
 await night.clock.setFixedTime(new Date('2026-12-31T16:35:00Z'));
 await night.route('https://api.aladhan.com/v1/timingsByCity/**',route=>{
  const date=new URL(route.request().url()).pathname.split('/').pop();
  return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{code:200,data:{date:{gregorian:{date}},timings:{Fajr:date==='01-01-2027'?'05:17':'05:15',Sunrise:'06:20',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'}}}});
 });
 await night.goto(BASE+'/');
 await night.locator('#nextPrayer').filter({hasText:'5:17'}).waitFor();
 assert.match(await night.locator('#nextPrayer').innerText(),/فجر الغد/);
 assert.match(await night.locator('#nextPrayer').innerText(),/إقامة العشاء/);
 assert.equal(await night.locator('.iqama-hour bdi').count(),5);
 await night.evaluate(()=>location.hash='settings');
 await night.locator('input[name="Fajr"]').fill('19');
 await night.locator('.iqama-settings .primary').click();
 await night.clock.setFixedTime(new Date('2026-12-31T21:05:00Z'));
 await night.evaluate(()=>location.hash='prayer');
 await night.locator('.prayer-hour strong').first().waitFor();
 assert.match(await night.locator('[data-prayer="Fajr"] .iqama-hour').innerText(),/5:36/);
 assert.doesNotMatch(await night.locator('#nextPrayer').innerText(),/الغد/);
 await night.close();
 await open('#library');
 assert.equal(await page.locator('.surah-card[data-surah="55"] strong').innerText(),'سورة الرحمن');
 await page.locator('.reasons-index summary').click();
 await page.locator('.reason-link').filter({hasText:'الضحى'}).click();
 await page.locator('#studyPanel .reading-ref').filter({hasText:'4950'}).waitFor();
 await page.locator('#drawerClose').click();
 await open('#page/531');
 await page.locator('#modeSelect').selectOption('mushaf');
 await page.locator('.madinah-ink #ayah-55-18').waitFor();
 assert.equal(await page.locator('.printed-basmala').count(),1);
 assert.match(await page.locator('.printed-surah').textContent(),/الرحمن/);
 assert.equal(await page.locator('#ayah-55-1').textContent().then(t=>t.trim().split(/\s+/).length),1);
 await page.locator('#ayah-55-1').click();await page.locator('#drawerClose').click();
 await open('#page/187');
 assert.equal(await page.locator('.printed-basmala,.basmala').count(),0);
 await open('#fatwa');
 assert.equal(await page.locator('#fatwaScholar option').count(),6);
 assert.equal(await page.locator('.fatwa-card a[href^="http"]').count(),0);
 assert.equal(await page.locator('[data-copy-fatwa]').count(),34);
 await page.locator('#fatwaScholar').selectOption('عبد الكريم الخضير');
 assert.equal(await page.locator('.fatwa-card').count(),2);
 // Full offline package test: actual local page JSON, explicit external fixtures (not real prayer or tafsir content).
 const q=JSON.parse(fs.readFileSync(path.join(ROOT,'data/quran.json'),'utf8'));
 await ctx.route('https://quranenc.com/api/v1/translation/sura/arabic_moyassar/**',route=>{const s=Number(new URL(route.request().url()).pathname.split('/').pop());return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{result:q[s-1].verses.map(v=>({sura:String(s),aya:String(v.id),translation:'TEST FIXTURE ONLY '+s+':'+v.id,footnotes:''}))}})});
 await ctx.route('https://api.aladhan.com/v1/calendarByCity/**',route=>{const u=new URL(route.request().url()),[y,m]=u.pathname.split('/').slice(-2).map(Number),days=new Date(Date.UTC(y,m,0)).getUTCDate();return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{code:200,data:Array.from({length:days},(_,i)=>({date:{gregorian:{date:String(i+1).padStart(2,'0')+'-'+String(m).padStart(2,'0')+'-'+y}},timings:{Fajr:'05:00',Sunrise:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'}}))}})});
 await open('#settings');await page.locator('#autoSaveContent').check();
 await page.waitForFunction(()=>document.querySelector('#offlineProgressText')?.textContent.includes('اكتمل حفظ هذه البيانات'),null,{timeout:150000});
 const counts=await page.evaluate(async()=>Promise.all(['quran-page-layout-v1','quran-tafsir-moyassar-v1','quran-prayer-calendar-v1','wird-qcf-v6'].map(async n=>(await(await caches.open(n)).keys()).length)));
 assert.deepEqual(counts,[604,114,12,604],'Full offline package cache inventory');
 await page.locator('#settingsMode').selectOption('mushaf');
 await open('#home');await page.evaluate(async()=>navigator.serviceWorker.ready);
 await ctx.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.home-layout').waitFor({timeout:15000});await open('#library');await page.locator('.surah-card').first().waitFor();
 await open('#quran/114/1');await page.locator('.quran-text[data-line-layout="source-aligned"]').waitFor();assert.ok(await page.locator('.printed-line').count()>0,'Previously unvisited page uses saved line data');
 await page.locator('#ayah-114-1').click();await page.locator('#studyTafsir').click();await page.waitForFunction(()=>document.querySelector('#studyPanel')?.textContent.includes('TEST FIXTURE ONLY 114:1'));await page.locator('#drawerClose').click();
 await open('#library');await page.locator('.reasons-index summary').click();
 await page.locator('.reason-link').filter({hasText:'المسد'}).click();
 await page.locator('#studyPanel .reading-ref').filter({hasText:'4971'}).waitFor();
 await page.locator('#drawerClose').click();
 const futureSaved=await page.evaluate(async()=>{const [d,m,y]=CalendarView.todayKey().split('-').map(Number),n=new Date(Date.UTC(y,m,1)),key='01-'+String(n.getUTCMonth()+1).padStart(2,'0')+'-'+n.getUTCFullYear();return Boolean(await PrayerView.savedDay(PrayerView.currentPreference(),key))});assert.equal(futureSaved,true,'Next month prayer schedule available offline');
 await open('#quran/3/1');
 await page.locator('#modeSelect').waitFor();
 await page.locator('#modeSelect').selectOption('plain');
 await page.locator('.plain-reader').waitFor();
 assert.equal(await page.locator('.plain-verse').count(),200,'Offline Quran complete');
 await open('#adhkar');await page.locator('.dhikr-card').first().waitFor();
 await open('#fatwa');assert.equal(await page.locator('.fatwa-card').count(),34,'Fatwa index available offline');
 await open('#storage');await page.locator('.storage-item').first().waitFor();assert.match(await page.locator('#storageInventory').innerText(),/604 \/ 604/);assert.equal(await page.locator('#bulkList [data-bulk-sura]').count(),114);await page.locator('#bulkAll').click();await page.waitForFunction(()=>document.querySelectorAll('#bulkList input:checked').length===114);await page.locator('#bulkNone').click();
 await open('#fatwa');assert.equal(await page.locator('.fatwa-answer').count(),34);await page.locator('.fatwa-answer summary').first().click();assert.ok(await page.locator('.fatwa-answer[open] p').first().isVisible());
 await ctx.setOffline(false);

 for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:840});
  await open('#page/531');
  await page.locator("#modeSelect").selectOption("mushaf");
  await page.locator('.madinah-ink .printed-surah').waitFor();
  assert.ok(await page.locator('.printed-line').evaluateAll(ls=>ls.every(l=>l.scrollWidth<=l.clientWidth+2)),'Fitted calligraphy at width '+width);
  await open('#home');
  const layout=await page.evaluate(()=>({full:document.documentElement.scrollWidth,inner:document.documentElement.clientWidth}));
  assert.ok(layout.full<=layout.inner+3,'Global horizontal overflow at width '+width);
 }
 assert.deepEqual(errors,[],'No uncaught JavaScript errors');
 console.log('PASS: Quran safe Unicode 200 ayahs, PUA blocked, adhkar, daily tasbih, 21 requested reciters, search, offline, responsive');
}finally{await browser.close();server.close()}

try{
 const result=await(await fetch('https://quranenc.com/api/v1/translations/list/arabic?localization=ar',{signal:AbortSignal.timeout(9000)})).json();
 console.log('BOOKS',JSON.stringify(result.translations?.map(x=>[x.key,x.version])||result).slice(0,780));
}catch{}
