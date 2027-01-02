// Réseau d'abord, en demandant toujours la toute dernière version ; copie locale si le Wi-Fi tombe.
// À chaque mise à jour du carnet : changer V ici ET les « ?v= » de index.html.
// Les données de Hope gardées ici restent chiffrées.
const V=14,C='mon-carnet-'+V,F=['./','style.css','app.js','hope.js','routines.js','icones.js','elsie.woff2','outfit.woff2','hope.png','edt.png','aube.png','manifest.webmanifest','icon-180.png','journal/','journal/journal.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^mon-carnet(-\d+)?$/.test(n)&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const cle=u.origin+u.pathname;
  e.respondWith(fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok&&!r.redirected){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(cle,k)))}return r}).catch(()=>caches.open(C).then(c=>c.match(cle)).then(r=>r||Response.error())))});
