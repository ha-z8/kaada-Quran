'use strict';
// Images are displayed unchanged as image resources; never inject remote SVG markup.
const PrintedReader=(()=>{
 const base='https://raw.githubusercontent.com/batoulapps/quran-svg/78d97544bfdc57e9f04bc97ace3f857ed972d772/svg/';
 const cacheName='quran-printed-v1';
 async function load(page){
  const mount=document.getElementById('printedImageMount');if(!mount)return;
  const url=base+String(page).padStart(3,'0')+'.svg';
  try{
   let cache=null,res=null;try{cache=await caches.open(cacheName);res=await cache.match(url)}catch{}
   if(!res){res=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('image');if(cache)try{await cache.put(url,res.clone())}catch{}}
   const blob=await res.blob();if(blob.size<500||blob.size>12000000)throw Error('image');
   if(!mount.isConnected)return;const src=URL.createObjectURL(new Blob([blob],{type:'image/svg+xml'}));const img=document.createElement('img');img.alt='صورة صفحة '+page+' من مصحف المدينة';img.className='printed-image';img.onload=()=>URL.revokeObjectURL(src);img.onerror=()=>{URL.revokeObjectURL(src);fallback(mount,page)};mount.replaceChildren(img);img.src=src;
  }catch{fallback(mount,page)}
 }
 function fallback(mount,page){if(!mount.isConnected)return;mount.replaceChildren();const p=document.createElement('p');p.textContent='تعذر تحميل صورة الصفحة. يمكنك قراءة النص المحفوظ دون إنترنت.';const b=document.createElement('button');b.className='btn primary';b.textContent='عرض الصفحة النصية';b.onclick=()=>{W.state.mode='mushaf';W.save('mode','mushaf');W.render()};const retry=document.createElement('button');retry.className='btn';retry.textContent='إعادة المحاولة';retry.onclick=()=>load(page);mount.append(p,b,retry)}
 return {load};
})();
