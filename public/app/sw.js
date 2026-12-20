const cache='junto-app-26'
const files=['./areas/core.js', './areas/library.js', './areas/nico.js', './areas/vivi.js', './areas/lume.js', './areas/pipa.js', './areas/sol.js', './areas/zuri.js', './areas/juno.js', './areas/desk.css', './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs','./','./index.html','./style.css','./app.js','./config.js','./privacidade.html','./accounts.js','./features.css','./engines.js','./faces.js','./splash.js','./logo.svg','./icon.svg','./viewport.js','./apple-touch-icon.png','./180.png','./192.png','./512.png','./app.webmanifest',...Array.from({length:7},(_,i)=>'./'+i+'.mp3')]
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('junto-app-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(!u.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
 e.respondWith((async()=>{
 const c=await caches.open(cache)
 const r=await c.match(u.href,{ignoreSearch:true})
 if(!r)return fetch(e.request)
 const range=e.request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return r
 const b=await r.blob(),a=+range[1],z=range[2]?Math.min(+range[2],b.size-1):b.size-1
 if(a>z)return new Response(null,{status:416})
 return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':b.type,'Content-Range':'bytes '+a+'-'+z+'/'+b.size,'Content-Length':z-a+1,'Accept-Ranges':'bytes'}})
 })())
})
