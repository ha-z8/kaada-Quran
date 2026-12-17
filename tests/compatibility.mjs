import { chromium, firefox, webkit } from 'playwright';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const ROOT=process.cwd(),engine=process.env.BROWSER||'chromium';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
let disconnected=false;
const server=http.createServer((req,res)=>{if(disconnected){req.socket.destroy();return}const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(ROOT,'.'+(p==='/'?'/index.html':p));if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data)})});
await new Promise(r=>server.listen(39394,'127.0.0.1',r));
const browser=await ({chromium,firefox,webkit}[engine]).launch({headless:true});
const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{try{localStorage.setItem('quran:auto-save','off')}catch{}});
const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await ctx.route('https://api.aladhan.com/v1/timingsByCity/**',route=>{const date=new URL(route.request().url()).pathname.split('/').pop();return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{code:200,data:{date:{gregorian:{date}},timings:{Fajr:'05:00',Sunrise:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'}}}})});
 await page.goto('http://127.0.0.1:39394/');await page.locator('.home-layout').waitFor();await page.locator('.prayer-hour strong').first().waitFor();assert.equal(await page.locator('#siteHijri').count(),1);
 await page.locator('#nav > a[data-view="fatwa"]').click();await page.locator('.fatwa-answer').first().waitFor();assert.equal(await page.locator('.fatwa-answer').count(),34);
 await page.locator('.fatwa-answer summary').first().click();assert.ok(await page.locator('.fatwa-answer[open] p').isVisible());
 await page.locator('#nav > a[data-view="library"]').click();await page.locator('.surah-card').first().waitFor();assert.equal(await page.locator('.surah-card').count(),114);
 await page.locator('.surah-card').first().click();await page.locator('#modeSelect').selectOption('plain');assert.equal(await page.locator('.plain-verse').count(),7);
 await page.locator('#nav > a[data-view="audio"]').click();await page.locator('#bulkList input').first().waitFor();assert.equal(await page.locator('#bulkList input').count(),114);await page.locator('#bulkReadersAll').click();await page.waitForFunction(()=>document.querySelectorAll('[data-bulk-reader]:checked').length>1);await page.locator('#bulkAll').click();await page.waitForFunction(()=>document.querySelectorAll('#bulkList input:checked').length>0);
 assert.equal(await page.evaluate(()=>typeof AbortSignal.any==='function'&&typeof AbortSignal.timeout==='function'),true);
 // Test supported native audio decoding using a short synthetic WAV fixture, not a recitation.
 const wav=Buffer.alloc(44+16000);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16000,40);
 await page.evaluate(async b=>{const a=document.createElement('audio');const url=URL.createObjectURL(new Blob([new Uint8Array(b)],{type:'audio/wav'}));try{await new Promise((resolve,reject)=>{a.onloadedmetadata=resolve;a.onerror=()=>reject(Error('WAV decode'));a.src=url});if(a.duration<0.9)throw Error('Invalid duration')}finally{URL.revokeObjectURL(url)}},Array.from(wav));
 await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:30000});
 // Stop the origin server's responses for all engines. Firefox's DevTools offline emulation may bypass navigation service workers.
 disconnected=true;await ctx.route('https://api.aladhan.com/**',route=>route.abort());await page.goto('http://127.0.0.1:39394/#audio',{waitUntil:'domcontentloaded'});await page.reload({waitUntil:'domcontentloaded'});await page.locator('#bulkList input').first().waitFor();await page.locator('#nav > a[data-view="library"]').click();await page.locator('.surah-card').first().waitFor();
 assert.deepEqual(errors,[]);console.log('PASS',engine,'responsive navigation, fatwa, audio selection, WAV decoding and offline shell');
}finally{await browser.close();server.close()}
