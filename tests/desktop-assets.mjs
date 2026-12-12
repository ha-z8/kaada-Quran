import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const pkg=JSON.parse(read('package.json'));
const html=read('index.html');
const worker=read('sw.js');
const assets=[...html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)].map(m=>m[1]);
for(const asset of new Set(assets)){
 const path=asset.slice(2).split('?')[0];
 assert.ok(existsSync(fileURLToPath(new URL(path,root))), 'Missing local asset: '+path);
 assert.ok(pkg.build.files.some(entry=>entry===path||(entry.endsWith('/**')&&path.startsWith(entry.slice(0,-2)))), 'Desktop package excludes: '+path);
 assert.ok(worker.includes("'"+asset+"'"), 'Offline shell excludes: '+asset);
}
console.log('PASS: local HTML assets exist and are included in desktop packaging and offline shell');
