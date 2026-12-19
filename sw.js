const VERSION='wird-shell-v24.1-20261219';
const CORE=['./','./index.html','./modern-ui.css?v=24.1','./ui-icons.js?v=24.1','./knowledge.js?v=24.1','./worship-tools.js?v=24.1','./calendar.js?v=24.1','./study-prayer.js?v=24.1','./audio5.js?v=24.1','./reading.js?v=24.1','./v5.js?v=24.1','./manifest.webmanifest?v=24.1','./icon.svg','./assets/brand/color-transparent.webp?v=24.1','./assets/brand/mono.png?v=24.1','./assets/brand/wordmark.png?v=24.1','./assets/brand/icon-192.png?v=24.1','./assets/brand/icon-512.png?v=24.1','./fonts/qcf/QCF2001.ttf','./fonts/kfg-naskh.woff2','./fonts/kfg-hafs.woff2','./fonts/kfg-digital-v2.woff2','./data/quran.json','./data/hisn.json','./data/reciters-extra.json','./data/mushaf/verse-page-index.json','./assets/college-logo.png'];
const OPTIONAL=['./adhkar.html','./audio.html','./og-cover.svg','./fonts/ui/site.woff2','./fonts/ui/site.woff','./fonts/ui/site.ttf','./fonts/ui/site.otf'];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(VERSION);await cache.addAll(CORE.map(url=>new Request(url,{cache:"reload"})));await Promise.all(OPTIONAL.map(async url=>{try{await cache.add(url)}catch{}}));await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==VERSION&&k!=='wird-audio-v5'&&k!=='wird-qcf-v6'&&(k.startsWith('wird-')||k.startsWith('kaada-quran-'))).map(k=>caches.delete(k)));await self.clients.claim()})())});
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==location.origin)return;event.respondWith((async()=>{const cache=await caches.open(VERSION),cached=await cache.match(request);
 if(request.mode==='navigate'){const shell=cached||await cache.match('./index.html');if(self.navigator.onLine===false&&shell)return shell;try{const response=await fetch(request,{cache:'no-store'});if(response.ok){const html=await response.clone().text();if(html.includes('v5.js?v=24.1'))await cache.put(request,response.clone());return response}return shell||response}catch{return shell||Response.error()}}
 if(cached)return cached;
 if(/\/fonts\/qcf\/QCF2\d{3}\.ttf$/.test(url.pathname)){
  const fonts=await caches.open('wird-qcf-v6'),saved=await fonts.match(request);
  if(saved)return saved;
  const response=await fetch(request);
  if(request.destination==='font'&&response.ok&&/(font|octet-stream|truetype)/i.test(response.headers.get('content-type')))try{await fonts.put(request,response.clone())}catch{}
  return response;
 }
 if(/\/data\/mushaf\/pages\/page-\d{3}\.json$/.test(url.pathname)){const saved=await (await caches.open('quran-page-layout-v1')).match(request);if(saved)return saved;}
 try{const response=await fetch(request);if(response.ok)try{const target=/\/data\/mushaf\/pages\//.test(url.pathname)?await caches.open('quran-page-layout-v1'):cache;await target.put(request,response.clone())}catch{}return response}catch{return Response.error()}
})())});