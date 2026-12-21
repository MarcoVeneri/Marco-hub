const VERSION="87";
const CACHE="marco-hub-v"+VERSION+"-fast-start";
const scope=new URL(self.registration.scope);
const HOME=new URL("index.html",scope).href;
const shellPaths=new Set(["","index.html","apple-home-v72.html","trace-ui.html","trace-ui-v74.html","trace-ui-v75.html","trace-ui-v76.html","trace-ui-v77.html","trace-ui-v78.html","trace-ui-v79.html","trace-ui-v80.html","trace-ui-v81.html","trace-ui-v82.html","trace-ui-v83.html"].map(p=>new URL(p,scope).pathname));
const isHome=html=>html.includes('name="hub-build" content="'+VERSION+'"');
async function freshHome(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
 try{
  const response=await fetch(HOME,{cache:"no-store",signal:controller.signal});
  if(!response.ok||!isHome(await response.clone().text()))throw Error("Hub shell unavailable");
  return response;
 }finally{clearTimeout(timer)}
}
async function cachedHome(){
 try{
  const c=await caches.open(CACHE),hit=await c.match(HOME);if(hit)return hit;
  // Retain a working older shell if the network or an upgrade fails.
  const keys=(await caches.keys()).filter(k=>k.startsWith("marco-hub-v")&&k!==CACHE).reverse();
  for(const key of keys){
   const old=await caches.open(key);
   for(const path of ["index.html","trace-ui-v83.html",""]){
    const hit=await old.match(new URL(path,scope).href);if(hit)return hit;
   }
  }
 }catch(e){}
 return null;
}
let pending=null,lastRefresh=0;
function refreshHome(){
 if(pending)return pending;
 if(Date.now()-lastRefresh<60000)return Promise.resolve(null);
 lastRefresh=Date.now();
 pending=(async()=>{
  try{
   const response=await freshHome();
   try{await (await caches.open(CACHE)).put(HOME,response.clone())}catch(e){}
   return response;
  }catch(e){return null}
 })().finally(()=>{pending=null});
 return pending;
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const response=await freshHome();
 await (await caches.open(CACHE)).put(HOME,response);
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 // Only remove obsolete hub caches after a valid new shell is safely stored.
 if(await (await caches.open(CACHE)).match(HOME)){
  await Promise.all((await caches.keys()).filter(k=>k.startsWith("marco-hub-v")&&k!==CACHE).map(k=>caches.delete(k)));
 }
 await self.clients.claim();
})()));
function offlinePage(){
 return new Response('<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Marco Hub</title><body style="font:16px system-ui;padding:28px;background:#f2f2f7;color:#121216"><h1>Marco Hub</h1><p>Connessione non disponibile. Riprova tra poco.</p><button style="padding:12px" onclick="location.reload()">Riprova</button></body></html>',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
}
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==scope.origin||!shellPaths.has(u.pathname)||req.mode!=="navigate")return;
 // Render from local storage immediately; revalidate only in the background.
 const cached=cachedHome();
 const updated=cached.then(hit=>hit?refreshHome():freshHome().then(async response=>{
  try{await (await caches.open(CACHE)).put(HOME,response.clone())}catch(e){}
  return response;
 }).catch(()=>null));
 event.waitUntil(updated.then(()=>{},()=>{}));
 event.respondWith(cached.then(async hit=>hit||(await updated)?.clone()||offlinePage()));
});
