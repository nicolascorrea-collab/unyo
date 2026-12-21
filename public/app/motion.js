// Abertura original de 6,4 s. Os contornos, centros e cores vêm dos SVGs do próprio app.
const Motion=(()=>{
 const reduced=()=>state.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches
 const seen='unyo.intro.1'
 function opening(replay=false){
  if(!replay&&localStorage.getItem(seen)&&!new URLSearchParams(location.search).has('abertura'))return
  if($('.opening'))return
  const still=reduced()
  const layer=document.createElement('dialog')
  layer.className='opening'
  layer.setAttribute('aria-label','Unyo. Sua vida, uma equipe.')
  const skip=document.createElement('button')
  skip.setAttribute('aria-label','Pular abertura')
  layer.append(skip)
  let frame,timer
  function end(){
   cancelAnimationFrame(frame);clearTimeout(timer)
   layer.close();layer.remove()
   try{localStorage.setItem(seen,'1')}catch{}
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
 const ink=palette[6],paper='#faf9f6'
 const c=ctx
 const w=canvas.width,h=canvas.height,k=Math.min(w/1080,h/1100);c.setTransform(k,0,0,k,w/2,h/2)
 c.fillStyle=paper;c.fillRect(-w/k,-h/k,2*w/k,2*h/k)
 function pill(x,y,w,h,r,col){
  c.fillStyle=col;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill()
 }
 function actor(i,x,y,size,angle,gazeX,gazeY,blink,stretch=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100*stretch,size/100/stretch);c.translate(-50,-50)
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
 const size= (mix(1160,285,focus)+24*pulse(.74,.15)+36*pulse(3.55,.13))*(1-.36*lock)
 const glance=sin(e(.43,1.65)*pi*2)*6
 actor(6,-257*lock,-38*lock,size,-.14+.14*lock+.1*sin(t*4)*(1-lock),glance+4*pulse(4.37,.28),-4*pulse(.79,.17),pulse(.33,.052)+pulse(2.47,.055)+pulse(3.55,.06)+pulse(5.42,.055),1+.09*pulse(.73,.1)-.12*pulse(3.49,.13))
 c.fillStyle=ink;c.font='900 206px Arial';c.letterSpacing='-13px'
 let x=-135
 for(const [k,ch] of [...'unyo.'].entries()){
  const a=3.94+k*.078,f=out(a,a+.55)
  c.save();c.globalAlpha=f;c.translate(x,23+100*(1-f)-6*pulse(a+.34,.105))
  c.fillText(ch,0,0);c.restore();x+=c.measureText(ch).width
 }
 c.save();c.textAlign='center';c.font='500 43px Arial';c.letterSpacing='0px'
 c.globalAlpha=e(4.58,5.12);c.fillText('Sua vida, uma equipe.',0,151+27*(1-out(4.58,5.2)));c.restore()
}
  if(!ctx||!ctx.roundRect)return
  skip.append(canvas)
  skip.onclick=end
  layer.oncancel=e=>{e.preventDefault();end()}
  document.body.append(layer)
  layer.showModal()
  const start=performance.now()
  function tick(now){
   const scale=Math.min(window.devicePixelRatio||1,2.5)
   const w=Math.round(layer.clientWidth*scale),h=Math.round(layer.clientHeight*scale)
   if(!w||!h)return end()
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   const t=(now-start)/1000
   draw(still?6.4:t)
   if(still)timer=setTimeout(end,550)
   else if(t<6.4)frame=requestAnimationFrame(tick)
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
