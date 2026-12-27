// Permite jugar sin internet: usa la red si la hay y, si no, la última copia.
const COPIA='tinta-oculta-1',ARCHIVOS=['./','estilo.css','app.webmanifest','iconos/180.png','iconos/512.png',...['colores','dibujos','pagina','guardado','punta','pintura','traslado','juego'].map(n=>`js/${n}.js`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(COPIA).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(COPIA).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
