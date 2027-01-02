const cache='junto-app-148'
const files=['./continuity.js','./gestos.js','./dia.js','./gestos.css','./studio.css','./abertura.m4a','./motion.js','./task-agent.js','./records.js','./revision.css','./areas/core.js', './areas/library.js', './areas/nico.js', './areas/vivi.js','./areas/comida.js','./careai.js','./cuidado.js','./vivi-ia.js','./vivi-mais.js','./treino.js','./codigo.js','./estudo.js','./pipa-prova.js','./pipa-ia.js','./pipa.css','./passeio.js','./ideias.js','./sol-grupo.js','./sol-ia.js','./sol.css','./convite.html','./convite.js','./convite.css','./sorteio.html','./sorteio.js','./vendor/ean.js','./vendor/qrcode.js', './areas/lume.js', './areas/pipa.js', './areas/sol.js', './areas/zuri.js', './areas/juno.js', './areas/desk.css', './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs','./','./index.html','./style.css','./app.js','./checkout.js','./setup.js','./onboard.js','./inbox.js','./goals.js','./files.js','./vivi-history.js','./extrato.js','./home.js','./plans.js','./groups.js','./family.js','./business.js','./consultora.js','./comments.js','./shared.js','./search.js','./tracker.js','./config.js','./privacidade.html','./accounts.js','./features.css','./engines.js','./categorias.js','./faces.js','./logo.svg','./icon.svg','./viewport.js','./apple-touch-icon.png','./180.png','./192.png','./512.png','./app.webmanifest',...Array.from({length:7},(_,i)=>'./'+i+'.mp3')]
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('junto-app-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(!u.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
 e.respondWith((async()=>{
 const c=await caches.open(cache)
 // Código e páginas: rede primeiro, para o app nunca ficar preso numa versão antiga. Sem internet, usa o cache.
 if(!e.request.headers.get('range')&&/\.(html|js|mjs|css|webmanifest)$|\/$/.test(u.pathname)){
  try{const fresh=await fetch(e.request,{cache:'no-cache'});if(fresh.ok)c.put(u.href,fresh.clone());return fresh}
  catch{const old=await c.match(u.href,{ignoreSearch:true});if(old)return old;throw new Error('offline')}
 }
 const r=await c.match(u.href,{ignoreSearch:true})
 if(!r)return fetch(e.request)
 const range=e.request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(!range)return r
 const b=await r.blob(),a=+range[1],z=range[2]?Math.min(+range[2],b.size-1):b.size-1
 if(a>z)return new Response(null,{status:416})
 return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':b.type,'Content-Range':'bytes '+a+'-'+z+'/'+b.size,'Content-Length':z-a+1,'Accept-Ranges':'bytes'}})
 })())
})

// Lembretes: mostra a notificação enviada pela função "lembretes" e abre o app ao tocar.
self.addEventListener('push',e=>{
 let d={};try{d=e.data?.json()||{}}catch{d={body:e.data?.text()}}
 e.waitUntil(self.registration.showNotification(d.title||'Unyo',{body:d.body||'',tag:d.tag,renotify:!!d.tag,icon:'./192.png',badge:'./192.png',data:{url:d.url||'./'}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const url=new URL(e.notification.data?.url||'./',self.registration.scope).href
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  for(const c of list)if(c.url.startsWith(self.registration.scope)){c.navigate(url).catch(()=>{});return c.focus()}
  return self.clients.openWindow(url)
 }))
})
