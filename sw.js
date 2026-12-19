importScripts('./errors.js?v=25.0');
const VERSION='wird-shell-v25.0-20261219';
const CORE=['./errors.js?v=25.0','./data/sa/places.js?v=25.0','./data/adhan/adhan.js?v=25.0','./locations.js?v=25.0','./','./index.html','./modern-ui.css?v=25.0','./ui-icons.js?v=25.0','./knowledge.js?v=25.0','./worship-tools.js?v=25.0','./calendar.js?v=25.0','./study-prayer.js?v=25.0','./audio5.js?v=25.0','./reading.js?v=25.0','./v5.js?v=25.0','./manifest.webmanifest?v=25.0','./icon.svg','./assets/brand/color-transparent.webp?v=25.0','./assets/brand/mono.png?v=25.0','./assets/brand/wordmark.png?v=25.0','./assets/brand/icon-192.png?v=25.0','./assets/brand/icon-512.png?v=25.0','./fonts/qcf/QCF2001.ttf','./fonts/kfg-naskh.woff2','./fonts/kfg-hafs.woff2','./fonts/kfg-digital-v2.woff2','./data/quran.json','./data/hisn.json','./data/reciters-extra.json','./data/mushaf/verse-page-index.json','./assets/college-logo.png'];
const OPTIONAL=['./adhkar.html','./audio.html','./og-cover.svg','./fonts/ui/site.woff2','./fonts/ui/site.woff','./fonts/ui/site.ttf','./fonts/ui/site.otf'];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(VERSION);await cache.addAll(CORE.map(url=>new Request(url,{cache:"reload"})));await Promise.all(OPTIONAL.map(async url=>{try{await cache.add(url)}catch{}}));await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==VERSION&&k!=='wird-audio-v5'&&k!=='wird-qcf-v6'&&(k.startsWith('wird-')||k.startsWith('kaada-quran-'))).map(k=>caches.delete(k)));await self.clients.claim()})())});
self.addEventListener('fetch',event=>{const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==location.origin)return;event.respondWith((async()=>{const cache=await caches.open(VERSION),cached=await cache.match(request);
 if(request.mode==='navigate'){
  const errorPage=(code,status)=>new Response(SiteErrors.html(code),{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  const home=url.pathname==='/'||url.pathname==='/index.html'||url.pathname==='/index';
  const shell=home?await cache.match('./index.html'):cached;
  if(self.navigator.onLine===false)return shell||errorPage('offline',503);
  try{
   const response=await fetch(request,{cache:'no-store'});
   if(response.ok){
    if(home&&(await response.clone().text()).includes('v5.js?v=25.0'))try{await cache.put('./index.html',response.clone())}catch{}
    return response;
   }
   if(response.status>=500&&shell)return shell;
   return response.status>=400?errorPage(response.status,response.status):response;
  }catch{return shell||errorPage('offline',503)}
 }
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