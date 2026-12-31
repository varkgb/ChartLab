/* primero la red (para ver las actualizaciones); sin internet usa la copia guardada */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
e.respondWith(fetch(r).then(res=>{if(res.ok){const copia=res.clone();caches.open('chartlab').then(c=>c.put(r,copia))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
