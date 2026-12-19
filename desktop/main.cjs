'use strict';
const {app,BrowserWindow,protocol,net,session}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
protocol.registerSchemesAsPrivileged([{scheme:'wird',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const root=path.resolve(__dirname,'..');
const securityHeaders=require('../security-policy.js');
app.enableSandbox();
const isApp=url=>{try{const u=new URL(url);return u.protocol==='wird:'&&u.hostname==='app'&&!u.username&&!u.password&&!u.port}catch{return false}};
const appPermissions=new Set(['geolocation','sensors','clipboard-sanitized-write']);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const publicFile=/^(?:index\.html|404\.html|adhkar\.html|audio\.html|[a-z0-9-]+\.(?:js|css|svg|webmanifest)|(?:data|assets|fonts)\/[a-zA-Z0-9_./-]+)$/;

function resolveWithin(base,pathname){
 let rel;try{rel=decodeURIComponent(pathname).replace(/^\/+/, '')||'index.html'}catch{return null}
 if(rel.includes('\\')||rel.includes('\0'))return null;
 const full=path.resolve(base,rel);
 return full.startsWith(path.resolve(base)+path.sep)?full:null;
}
function makeWindow(){
 const w=new BrowserWindow({width:1320,height:900,minWidth:820,minHeight:590,show:false,autoHideMenuBar:true,backgroundColor:'#f7f8f5',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 w.once('ready-to-show',()=>w.show());
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 w.webContents.on('will-navigate',(event,url)=>{if(!isApp(url))event.preventDefault()});
 w.webContents.on('will-redirect',(event,url)=>{if(!isApp(url))event.preventDefault()});
 w.webContents.on('will-attach-webview',event=>event.preventDefault());
 w.loadURL('wird://app/index.html');
}
app.whenReady().then(()=>{
 session.defaultSession.setPermissionCheckHandler((contents,permission,origin)=>!!contents&&isApp(contents.getURL())&&isApp(origin)&&appPermissions.has(permission));
 session.defaultSession.setPermissionRequestHandler((contents,permission,callback,details)=>callback(isApp(contents.getURL())&&isApp(details.requestingUrl||contents.getURL())&&appPermissions.has(permission)));
 protocol.handle('wird',async request=>{
  const u=new URL(request.url);
  if(u.hostname!=='app')return new Response('Not found',{status:404});
  const isAudio=u.pathname.startsWith('/offline-audio/');
  const rel=isAudio?u.pathname.slice('/offline-audio/'.length):u.pathname;
  const base=isAudio?path.join(process.resourcesPath,'offline-audio'):root;
  const file=resolveWithin(base,rel);
  if(!file||!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response('Not found',{status:404});
  const relative=path.relative(base,file).split(path.sep).join('/');
  if(isAudio?!/^[\w.-]+\/\d{6}\.mp3$/.test(relative):!publicFile.test(relative))return new Response('Not found',{status:404});
  const response=await net.fetch(pathToFileURL(file).href),headers=new Headers(response.headers);
  for(const [key,value] of Object.entries(securityHeaders))headers.set(key,value);
  if(mime[path.extname(file)])headers.set('Content-Type',mime[path.extname(file)]);
  return new Response(response.body,{status:response.status,headers});

 });
 makeWindow();
 app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)makeWindow()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});

