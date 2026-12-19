import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
const read=p=>fs.readFileSync(p);
const headers=fs.readFileSync('_headers','utf8'),policy=await import('../security-policy.js');
const expected=policy.default;
for(const [k,v] of Object.entries(expected))assert.ok(headers.includes('  '+k+': '+v),k);
assert.match(expected['Content-Security-Policy'],/script-src 'self' 'sha256-[^']+';/);
assert.match(expected['Content-Security-Policy'],/frame-ancestors 'none'/);
assert.match(expected['Permissions-Policy'],/geolocation=\(self\)/);
const context=vm.createContext({URL,TextEncoder,TextDecoder,crypto:webcrypto,location:{href:'https://quran.example/'},console});
vm.runInContext(read('asset-integrity.js').toString(),context);
const verify=vm.runInContext('AssetIntegrity.verify',context);
for(const path of ['data/quran.json','data/hisn.json','data/reciters-extra.json','data/mushaf/verse-page-index.json',...Array.from({length:604},(_,i)=>'data/mushaf/pages/page-'+String(i+1).padStart(3,'0')+'.json'),...Array.from({length:604},(_,i)=>'fonts/qcf/QCF2'+String(i+1).padStart(3,'0')+'.ttf')]){
 const bytes=read(path);
 const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 assert.equal(await verify('/'+path,buffer),true,path);
 if(path==='data/quran.json'){const corrupt=buffer.slice(0);new Uint8Array(corrupt)[10]^=1;assert.equal(await verify('/'+path,corrupt),false);}
}
for(const html of ['index.html','adhkar.html','audio.html','404.html']){
 const source=read(html).toString();
 for(const m of source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))if(m[1].trim())assert.ok(expected['Content-Security-Policy'].includes('sha256-'+createHash('sha256').update(m[1]).digest('base64')),html);
 assert.doesNotMatch(source,/<(?:script|iframe)\b[^>]*src=["']https?:/i);
}
console.log('PASS: security policy, pinned 604 page layouts + 604 fonts and rejection of modified Quran bytes');
