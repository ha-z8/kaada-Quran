import fs from 'node:fs';
const extras=JSON.parse(fs.readFileSync('data/reciters-extra.json','utf8')).reciters;
async function audit(entry){
 const key=new URL(entry.server).pathname.split('/')[2];
 const url='https://api.mp3quran.net/v4/recitations/'+key+'/r1';
 try{
  const resp=await fetch(url,{signal:AbortSignal.timeout(12000)});
  const j=await resp.json();
  console.log('CATALOG',key,resp.status,JSON.stringify(j).slice(0,700));
  const r=await fetch(url+'/surahs/1/clip?ayah=2',{signal:AbortSignal.timeout(18000)});
  console.log('CLIP',key,r.status,r.headers.get('content-type'),r.headers.get('access-control-allow-origin'),r.ok?'':(await r.text()).slice(0,150));await r.body?.cancel().catch(()=>{});
 }catch(e){console.log('CLIP',key,e.message)}
}
for(let i=0;i<extras.length;i+=2)await Promise.all(extras.slice(i,i+2).map(audit));
