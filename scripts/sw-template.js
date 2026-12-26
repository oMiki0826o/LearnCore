// One complete build per cache; activate only after all local assets are available.
const PREFIX='learncore:'+self.registration.scope+':';
const NAME=PREFIX+CACHE;
const allowed=new Set(ASSETS.map(p=>new URL(p,self.registration.scope).href));
const index=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(ASSETS.map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload',integrity:INTEGRITY[url]})))).catch(async err=>{await caches.delete(NAME);throw err;})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'&&new URL(e.request.url).pathname===new URL(self.registration.scope).pathname){
  e.respondWith(caches.open(NAME).then(c=>c.match(index)).then(r=>r||fetch(e.request)));return;
 }
 if(allowed.has(e.request.url))e.respondWith(caches.open(NAME).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});

self.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting());});
