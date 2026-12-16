const VERSION="23";
const CACHE="marco-flow-v"+VERSION;
const scope=new URL(self.registration.scope);
const shell=new URL("index.html",scope).href;
const fresh=new URL("flow-v"+VERSION+".html",scope).href;
const isShell=html=>html.includes('name="flow-build" content="'+VERSION+'"');
async function fetchBounded(url,ms=3000){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),ms);
 try{const response=await fetch(url,{cache:"no-store",signal:controller.signal});
 if(!response.ok)throw Error("HTTP "+response.status);
 const html=await response.clone().text();
 if(!isShell(html))throw Error("Flow build mismatch");
 return response;
 }finally{clearTimeout(timer)}
}
async function freshShell(){
 return Promise.any([fetchBounded(fresh),fetchBounded(shell)]);
}
async function cachedShell(){
 const current=await caches.open(CACHE);
 const hit=await current.match(shell);
 if(hit)return hit;
 const keys=(await caches.keys()).filter(k=>k.startsWith("marco-flow-v")&&k!==CACHE).reverse();
 for(const key of keys){const c=await caches.open(key);const r=await c.match(shell);if(r&&r.ok)return r}
 return null;
}
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const r=await freshShell();
 await c.put(shell,r);
 await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 if(await c.match(shell))await Promise.all((await caches.keys()).filter(k=>k.startsWith("marco-flow-v")&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==="navigate"){
  const update=(async()=>{const res=await freshShell();const c=await caches.open(CACHE);await c.put(shell,res.clone());return res})();
  e.waitUntil(update.then(()=>{},()=>{}));
  e.respondWith((async()=>{const cached=await cachedShell();if(cached)return cached;
   try{return await update}catch{return new Response("Flow non disponibile. Riprova quando torna la connessione.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})}
  })());return;
 }
 // Only cache successful static assets; private cloud requests are outside scope.
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res}catch{return await c.match(r)||Response.error()}})());
});
