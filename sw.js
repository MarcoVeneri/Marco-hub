const VERSION="73";
const CACHE="marco-hub-v"+VERSION;
const scope=new URL(self.registration.scope);
const HOME=new URL("index.html",scope).href;
const isHome=html=>html.includes('name="hub-build" content="'+VERSION+'"');
async function freshHome(url){const u=new URL(url,scope);u.searchParams.set("_hub_build",VERSION);return fetch(u,{cache:"no-store"})}
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const response=await freshHome(HOME);
 if(!response.ok||!isHome(await response.clone().text()))throw new Error("New shell not deployed yet");
 await c.put(HOME,response);
 await Promise.allSettled(["manifest.webmanifest?v=73","hub-icon-180-v64.png?v=64","hub-icon-192-v64.png","hub-icon-512-v64.png"].map(async path=>{const u=new URL(path,scope);const res=await fetch(u,{cache:"reload"});if(res.ok)await c.put(u,res)}));
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith("marco-hub")&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(req.mode==="navigate"){
 event.respondWith((async()=>{
 const c=await caches.open(CACHE);
 try{const response=await freshHome(req.url);if(!response.ok)throw Error("HTTP "+response.status);if(isHome(await response.clone().text()))await c.put(HOME,response.clone());return response}catch(e){return await c.match(HOME)||Response.error()}
 })());return;
 }
 event.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(req,{cache:"no-cache"});if(res.ok)await c.put(req,res.clone());return res}catch(e){return await c.match(req)||Response.error()}})());
});
