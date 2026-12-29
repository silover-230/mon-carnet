// Réseau d'abord (donc toujours la dernière version), copie locale si le Wi-Fi tombe.
// Les données de Hope gardées ici restent chiffrées.
const C='mon-carnet',F=['./','style.css','app.js','hope.js','icones.js','elsie.woff2','outfit.woff2','hope.png','edt.png','aube.png','manifest.webmanifest','icon-180.png','journal/','journal/journal.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request)).then(r=>r||Response.error())))});
