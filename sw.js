importScripts('./asset-integrity.js?v=25.1','./security-policy.js?v=25.1','./errors.js?v=25.1');
const VERSION='wird-shell-v25.1-20261219';
const CORE=['./asset-integrity.js?v=25.1','./security-policy.js?v=25.1','./errors.js?v=25.1','./data/sa/places.js?v=25.1','./data/adhan/adhan.js?v=25.1','./locations.js?v=25.1','./','./index.html','./modern-ui.css?v=25.1','./ui-icons.js?v=25.1','./knowledge.js?v=25.1','./worship-tools.js?v=25.1','./calendar.js?v=25.1','./study-prayer.js?v=25.1','./audio5.js?v=25.1','./reading.js?v=25.1','./v5.js?v=25.1','./manifest.webmanifest?v=25.1','./icon.svg','./assets/brand/color-transparent.webp?v=25.1','./assets/brand/mono.png?v=25.1','./assets/brand/wordmark.png?v=25.1','./assets/brand/icon-192.png?v=25.1','./assets/brand/icon-512.png?v=25.1','./fonts/qcf/QCF2001.ttf','./fonts/kfg-naskh.woff2','./fonts/kfg-hafs.woff2','./fonts/kfg-digital-v2.woff2','./data/quran.json','./data/hisn.json','./data/reciters-extra.json','./data/mushaf/verse-page-index.json','./assets/college-logo.png'];
const OPTIONAL=['./adhkar.html','./audio.html','./og-cover.svg','./fonts/ui/site.woff2','./fonts/ui/site.woff','./fonts/ui/site.ttf','./fonts/ui/site.otf'];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(VERSION);await cache.addAll(CORE.map(url=>new Request(url,{cache:"reload"})));await Promise.all(OPTIONAL.map(async url=>{try{await cache.add(url)}catch{}}));await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==VERSION&&k!=='wird-audio-v5'&&k!=='wird-qcf-v6'&&(k.startsWith('wird-')||k.startsWith('kaada-quran-'))).map(k=>caches.delete(k)));await self.clients.claim()})())});
const absolute=path=>new URL(path,self.location.href).href;
const known=new Set([...CORE,...OPTIONAL].map(absolute));
const permittedPage=/^\/data\/mushaf\/pages\/page-\d{3}\.json$/;
const permittedFont=/^\/fonts\/qcf\/QCF2\d{3}\.ttf$/;
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin||request.headers.has('range'))return;
 const font=permittedFont.test(url.pathname)&&!url.search&&AssetIntegrity.expected(url.pathname);
 const page=permittedPage.test(url.pathname)&&!url.search&&AssetIntegrity.expected(url.pathname);
 if(request.mode!=='navigate'&&!known.has(url.href)&&!font&&!page)return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  if(request.mode==='navigate'){
   const errorPage=(code,status)=>new Response(SiteErrors.html(code),{status,headers:{...WIRD_SECURITY_HEADERS,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
   const home=['/','/index.html','/index'].includes(url.pathname);
   const shell=home?await cache.match('./index.html'):known.has(url.href)?await cache.match(request):null;
   if(self.navigator.onLine===false)return shell||errorPage('offline',503);
   try{
    const response=await fetch(request,{cache:'no-store'});
    if(response.ok){
     if(home&&!response.redirected&&(await response.clone().text()).includes('v5.js?v=25.1'))try{await cache.put('./index.html',response.clone())}catch{}
     return response;
    }
    if(response.status>=500&&shell)return shell;
    return response.status>=400?errorPage(response.status,response.status):response;
   }catch{return shell||errorPage('offline',503)}
  }
  const target=font?await caches.open('wird-qcf-v6'):page?await caches.open('quran-page-layout-v1'):cache;
  const protectedAsset=AssetIntegrity.expected(url.pathname);
  async function valid(response){
   if(!response?.ok||response.redirected||response.type==='opaque'||response.status!==200)return false;
   if(!protectedAsset)return true;
   try{return await AssetIntegrity.verify(url.pathname,await response.clone().arrayBuffer())}catch{return false}
  }
  const saved=await target.match(request);
  const savedValid=await valid(saved);
  if(saved&&!savedValid)await target.delete(request);
  if(savedValid&&(request.cache!=='reload'||self.navigator.onLine===false))return saved;
  try{
   const response=await fetch(request);
   if(await valid(response)){try{await target.put(request,response.clone())}catch{}return response}
   if(protectedAsset&&response.ok)return new Response('Invalid content',{status:502});
   return response;
  }catch{return savedValid?saved:Response.error()}
 })());
});
