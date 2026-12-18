const VERSION="85";
const CACHE="marco-hub-v"+VERSION+"-no-buoni";
const scope=new URL(self.registration.scope);
const HOME=new URL("trace-ui-v83.html",scope).href;
const shellPaths=new Set(["","index.html","apple-home-v72.html","trace-ui.html","trace-ui-v74.html","trace-ui-v75.html","trace-ui-v76.html","trace-ui-v77.html","trace-ui-v78.html","trace-ui-v79.html","trace-ui-v80.html","trace-ui-v81.html","trace-ui-v82.html","trace-ui-v83.html"].map(p=>new URL(p,scope).pathname));
const isHome=html=>html.includes('name="hub-build" content="'+VERSION+'"');
async function freshHome(){
 const response=await fetch(HOME,{cache:"no-store"});
 if(!response.ok||!isHome(await response.clone().text()))throw Error("Shell v85 unavailable");
 return response;
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.put(HOME,await freshHome());
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith("marco-hub")&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(req.mode==="navigate"&&shellPaths.has(u.pathname)){
   event.respondWith((async()=>{
     const c=await caches.open(CACHE);
     try{const response=await freshHome();await c.put(HOME,response.clone());return response}
     catch(e){return await c.match(HOME)||Response.error()}
   })());return;
 }
 // Only the hub shell is cached. All other requests use the network.
});
