const VERSION="27";
const CACHE="marco-flow-v"+VERSION;
const scope=new URL(self.registration.scope);
const shell=new URL("index.html",scope).href;
const fresh=new URL("flow-v"+VERSION+".html",scope).href;
async function fetchBounded(url,ms=4500){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 try{const response=await fetch(url,{cache:"no-store",signal:controller.signal});
 if(!response.ok)throw Error("HTTP "+response.status);
 const html=await response.clone().text(),build=Number(html.match(/name="flow-build" content="(\d+)"/)?.[1]||0);
 if(build<Number(VERSION))throw Error("Stale Flow build");
 return response;
 }finally{clearTimeout(timer)}
}
async function freshShell(){try{return await fetchBounded(shell)}catch{return await fetchBounded(fresh)}}
async function cachedShell(){
 const current=await caches.open(CACHE),hit=await current.match(shell);
 if(hit)return hit;
 const keys=(await caches.keys()).filter(k=>k.startsWith("marco-flow-v")&&k!==CACHE).reverse();
 for(const key of keys){const r=await (await caches.open(key)).match(shell);if(r&&r.ok)return r}
 return null;
}
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.put(shell,await freshShell());await self.skipWaiting();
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
 e.respondWith((async()=>{
 try{const res=await freshShell();await (await caches.open(CACHE)).put(shell,res.clone());return res}
 catch{return await cachedShell()||new Response("Flow non disponibile. Riprova quando torna la connessione.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})}
 })());return;
 }
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res}catch{return await c.match(r)||Response.error()}})());
});
