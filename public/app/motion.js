// Abertura original de 6,4 s. Os contornos, centros e cores vêm dos SVGs do próprio app.
const Motion=(()=>{
 const reduced=()=>state.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches
 let initialized=false
 window.addEventListener('pageshow',event=>{if(event.persisted)opening()})
 document.addEventListener('visibilitychange',()=>{
  if(!initialized)return
  if(document.hidden)$('.opening .skipIntro')?.click()
  else if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)opening()
 })
 function opening(){
  initialized=true
  if($('.opening')||document.hidden)return
  const still=reduced()
  const layer=document.createElement('dialog')
  layer.className='opening'
  layer.setAttribute('aria-label','Abertura da Unyo')
  const skip=document.createElement('button')
  skip.className='skipIntro'
  skip.setAttribute('aria-label','Pular abertura')
  layer.append(skip)
  const music=new Audio('abertura.m4a')
  const enable=document.createElement('button')
  enable.className='introSound'
  enable.innerHTML=icon('sound',17)+'Ativar som'
  enable.hidden=true
  layer.append(enable)
  let frame,closed=false
  function end(){
   if(closed)return
   closed=true;cancelAnimationFrame(frame)
   music.pause()
   music.removeAttribute('src');music.load()
   layer.close();layer.remove()
  }
  const paths=[],palette=[],centers=[]
  for(const svg of faces){
   const temp=document.createElement('template')
   temp.innerHTML=svg
   const path=temp.content.querySelector('path'),g=temp.content.querySelector('g')
   paths.push(new Path2D(path.getAttribute('d')))
   palette.push(path.getAttribute('fill'))
   centers.push(g.getAttribute('transform').match(/[\d.]+/g).map(Number))
  }
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
const pi=Math.PI, sin=Math.sin,cos=Math.cos
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x),mix=(a,b,x)=>a+(b-a)*x
function draw(t){
 const u=(a,b)=>clamp((t-a)/(b-a)), e=(a,b)=>ease(u(a,b)),out=(a,b)=>1-(1-u(a,b))**4
 const ink=palette[6],paper=state.dark?'#252334':'#faf9f6'
 const c=ctx
 const w=canvas.width,h=canvas.height,k=Math.min(w/1080,h/1100);c.setTransform(k,0,0,k,w/2,h/2)
 c.fillStyle=paper;c.fillRect(-w/k,-h/k,2*w/k,2*h/k)
 function pill(x,y,w,h,r,col){
  c.fillStyle=col;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill()
 }
 function actor(i,x,y,size,angle,gazeX,gazeY,blink,stretch=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100*stretch,size/100/stretch);c.translate(-50,-50)
  if(i===6&&state.dark){c.strokeStyle='#ada2dc';c.lineWidth=1.5;c.stroke(paths[i])}
  c.fillStyle=palette[i];c.fill(paths[i])
  const [a,b]=centers[i]
  c.translate(a+gazeX,b+gazeY)
  pill(0,0,48,26,14,'white')
  for(const side of [-1,1])pill(side*8.5+gazeX*.42,gazeY*.4,7,14*(1-blink*.89),4,ink)
  c.restore()
 }
 const pulse=(at,w)=>Math.exp(-(((t-at)/w)**2))
 const lock=e(3.62,4.38)
 const focus=out(.18,.85)
 const burst=out(3.48,4.35)
 if(t>3.48){
  c.save();c.globalAlpha=(1-burst)*.5
  c.lineWidth=3+24*(1-burst)
  c.strokeStyle='#b8b2ee';c.beginPath();c.arc(0,0,burst*545,0,pi*2);c.stroke();c.restore()
 }
 for(let k=0;k<6;k++){
  const i=[3,0,5,4,2,1][k]
  const start=.72+[0,3,1,4,2,5][k]*.105
  const v=out(start,start+.98),collapse=e(2.65+.055*k,3.46+.055*k)
  if(!v||collapse===1)continue
  const theta=k*pi/3-pi/2-1.05*(1-v)+.24*sin(2.7*(t-2.13))+collapse*1.25
  const radius=(mix(1390,306,v)+10*sin(5*t+k)-14*pulse(start+.59,.14)+35*pulse(2.69+.05*k,.15))*(1-collapse)
  const x=cos(theta)*radius,y=sin(theta)*radius
  const z=(219+9*sin(t*4+k))*(1-.62*collapse)
  actor(i,x,y,z, (1-v)*2+.18*sin(t*3+k*2)+collapse*.8,-cos(theta)*5,-sin(theta)*5,pulse(1.89+.098*k,.046),1+.08*sin(6*t+k)*(1-v))
 }
 // Depois de reunir a equipe, a viseira de Juno se abre sobre a tela já renderizada.
 const size=mix(1160,285,focus)+24*pulse(.74,.15)+36*pulse(3.55,.13)+lock*112-25*pulse(4.81,.15)
 const glance=sin(e(.43,1.65)*pi*2)*6+5*pulse(4.26,.21)
 const blink=pulse(.33,.052)+pulse(2.47,.055)+pulse(3.55,.06)+pulse(4.84,.055)
 const angle=(-.14+.1*sin(t*4))*(1-lock)
 const y=-15*pulse(4.02,.29)+10*pulse(4.79,.13)
 actor(6,0,y,size,angle,glance,-4*pulse(.79,.17),blink,1+.09*pulse(.73,.1)-.12*pulse(3.49,.13))
 if(t>4.88){
  const open=e(4.88,6.36),iris=e(4.88,5.34)
  const x0=(centers[6][0]-50)*size/100,y0=(centers[6][1]-50)*size/100+y
  const rw=mix(size*.48,w/k+12,open),rh=mix(size*.26,h/k+12,open)
  const cx=x0*(1-open),cy=y0*(1-open),radius=Math.min(rw/2,rh/2,65+open*170)*(1-e(5.76,6.36))
  c.save()
  c.fillStyle=ink
  const rim=24*(1-e(5.28,6.27))
  pill(cx,cy,rw+rim*2,rh+rim*2,radius+rim,ink)
  pill(cx,cy,rw,rh,radius,'#fff')
  const eyes=1-e(4.88,5.14)
  if(eyes>0)for(const side of [-1,1])pill(cx+side*size*.085,cy,size*.07*eyes,size*.14*eyes*(1-blink*.89),size*.035*eyes,ink)
  c.globalCompositeOperation='destination-out'
  c.globalAlpha=iris
  pill(cx,cy,rw,rh,radius,'#fff')
  c.restore()
 }
}
  if(!ctx||!ctx.roundRect)return
  skip.append(canvas)
  layer.addEventListener('click',event=>{if(!enable.contains(event.target))end()})
  layer.oncancel=e=>{e.preventDefault();end()}
  document.body.append(layer)
  layer.showModal()
  const start=performance.now()
  // Safari pode exigir interação direta para o áudio. Mantemos o gesto de pular no restante da tela.
  function soundtrack(){
   if(closed)return
   enable.hidden=true
   music.play().then(()=>{
    if(closed){music.pause();return}
    const elapsed=(performance.now()-start)/1000
    if(Math.abs(music.currentTime-elapsed)>.08)music.currentTime=Math.min(elapsed,6.39)
   }).catch(e=>{
    if(!closed&&e.name==='NotAllowedError')enable.hidden=false
   })
  }
  enable.onclick=soundtrack
  soundtrack()
  function tick(now){
   const scale=Math.min(window.devicePixelRatio||1,2.5)
   const w=Math.round(layer.clientWidth*scale),h=Math.round(layer.clientHeight*scale)
   if(!w||!h)return end()
   const resized=canvas.width!==w||canvas.height!==h
   if(resized){canvas.width=w;canvas.height=h}
   const t=(now-start)/1000
   if(!still||t===0||resized)draw(still?4.53:t)
   if(still)layer.style.opacity=clamp((6.4-t)/.32)
   if(t>=5.7)enable.hidden=true
   if(t<6.4)frame=requestAnimationFrame(tick)
   else end()
  }
  tick(start)
 }
 function progress(id,before,after){
  const g=Array.from(document.querySelectorAll('.goal')).find(el=>el.querySelector('.gopen').dataset.v===String(id))
  if(!g||reduced())return
  const bar=g.querySelector('.gbar i')
  bar.animate([{width:before+'%'},{width:Math.min(100,after+3)+'%',offset:.8},{width:after+'%'}],{duration:460,easing:'ease-out'})
  if(after===100&&before<100)setTimeout(()=>{if(g.isConnected&&!reduced())celebrate(bar)},460)
 }
 function forget(i){
  const el=document.querySelectorAll('.memlist>div')[i],m=state.memory
  if(!el||el.inert)return
  el.inert=true
  const value=m.notes[i]
  el.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'}).onfinish=()=>{
   if(!el.isConnected||m!==state.memory||value!==m.notes[i])return
   const undo=checkpoint(['memory'])
   m.notes.splice(i,1);save();memory();note('Lembrança apagada',undo)
  }
 }
 return {opening,progress,forget,reduced}
})()
