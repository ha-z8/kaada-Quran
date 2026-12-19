import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import headers from '../security-policy.js';

const origin = process.env.WIRD_DEPLOYED_ORIGIN;
assert.ok(/^https:\/\/(quran\.kaada\.website|[a-z0-9-]+\.kaada-quran\.pages\.dev)$/.test(origin||''), 'Only approved WIRD deployment hosts');
const expectedIndex = await readFile(new URL('../index.html', import.meta.url),'utf8');
const version = expectedIndex.match(/v5\.js\?v=([\d.]+)/)?.[1];
assert.ok(version);
const read = path => fetch(new URL(path,origin),{redirect:'follow',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
let response;
for(let attempt=0;attempt<24;attempt++){
 try{
  const candidate=await read('/');
  if(candidate.ok&&(await candidate.clone().text()).includes('v5.js?v='+version)&&candidate.headers.get('content-security-policy')?.includes("default-src 'none'")){
   response=candidate;break;
  }
 }catch{}
 await new Promise(resolve=>setTimeout(resolve,5000));
}
assert.ok(response,'Expected secured release did not appear on '+origin);
assert.equal(new URL(response.url).protocol,'https:');
function checkHeaders(res){
 for(const [name,value] of Object.entries(headers)){
  const actual=res.headers.get(name);
  assert.ok(actual,'Missing '+name+' on '+res.url);
  if(name==='Content-Security-Policy'){
   for(const directive of value.split('; '))assert.ok(actual.includes(directive),'Missing CSP directive: '+directive);
  }else if(name==='Strict-Transport-Security')assert.ok(Number(actual.match(/max-age=(\d+)/i)?.[1])>=31536000,'Insufficient HSTS max-age');
  else assert.ok(actual.toLowerCase().includes(value.toLowerCase()),'Unexpected '+name+': '+actual);
 }
}
checkHeaders(response);
assert.match(response.headers.get('content-type')||'',/text\/html/i);
const worker=await read('/sw.js');
assert.equal(worker.status,200);checkHeaders(worker);
assert.match(worker.headers.get('cache-control')||'',/no-cache|no-store|max-age=0/);
const workerLocal=await readFile(new URL('../sw.js',import.meta.url));
const digest=b=>createHash('sha256').update(b).digest('hex');
assert.equal(digest(Buffer.from(await worker.arrayBuffer())),digest(workerLocal),'Published service worker differs from tested release');
for(const file of ['data/quran.json','data/hisn.json','data/reciters-extra.json','data/mushaf/verse-page-index.json','data/mushaf/pages/page-531.json','fonts/qcf/QCF2531.ttf']){
 const res=await read('/'+file);
 assert.equal(res.status,200,file);checkHeaders(res);
 assert.equal(digest(Buffer.from(await res.arrayBuffer())),digest(await readFile(new URL('../'+file,import.meta.url))),file+' deployed hash');
}
const missing=await read('/wird-integrity-test-nonexistent-page');
assert.equal(missing.status,404,'Unknown page must have actual 404 status');
checkHeaders(missing);
console.log('Verified HTTPS, security headers, service worker, selected Quran resources and HTTP 404: '+origin);
