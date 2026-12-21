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
  let frame,closed=false,anchor=null
  const shell=document.body
  function end(){
   if(closed)return
   closed=true;cancelAnimationFrame(frame)
   music.pause()
   music.removeAttribute('src');music.load()
   shell.classList.remove('introActive')
   for(const prop of ['--introHome','--introHead','--introRest','--introLift','--introZoom'])shell.style.removeProperty(prop)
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
 const ink=palette[6],paper=state.dark?'#151519':'#faf9f6'
 const c=ctx
 const w=canvas.width,h=canvas.height,k=Math.min(w/1080,h/1100);c.setTransform(k,0,0,k,w/2,h/2)
 c.clearRect(-w/k,-h/k,2*w/k,2*h/k)
 c.globalAlpha=1-e(5.08,5.76)
 c.fillStyle=paper;c.fillRect(-w/k,-h/k,2*w/k,2*h/k)
 c.globalAlpha=1
 function pill(x,y,w,h,r,col){
  c.fillStyle=col;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill()
 }
 function actor(i,x,y,size,angle,gazeX,gazeY,blink,stretch=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100*stretch,size/100/stretch);c.translate(-50,-50)
  const inverse=i===6&&state.dark
  c.fillStyle=inverse?'#f3efff':palette[i];c.fill(paths[i])
  const [a,b]=centers[i]
  c.translate(a+gazeX,b+gazeY)
  pill(0,0,48,26,14,inverse?'#19191e':'white')
  for(const side of [-1,1])pill(side*8.5+gazeX*.42,gazeY*.4,7,14*(1-blink*.89),4,inverse?'white':ink)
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
 // Juno olha para o destino, ganha impulso e pousa sobre o SVG real do cabeçalho.
 const look=e(4,4.41)*(1-e(5.2,5.65)),wind=pulse(4.61,.155)
 const flight=e(4.62,5.86),arc=4*flight*(1-flight)
 const base=mix(1160,285,focus)+24*pulse(.74,.15)+36*pulse(3.55,.13)+lock*89
 const logo=anchor||{x:0,y:0,size:100}
 const x=logo.x*flight+wind*28+arc*82
 const y=logo.y*flight+wind*36-arc*102-12*pulse(3.98,.24)
 const size=mix(base,logo.size,e(4.63,5.85))*(1+.085*pulse(5.87,.06))
 const angle=(-.14+.1*sin(t*4))*(1-lock)-look*.1+wind*.14-arc*.14
 const glance=sin(e(.43,1.65)*pi*2)*6-4.5*look
 const blink=pulse(.33,.052)+pulse(2.47,.055)+pulse(3.55,.06)+pulse(4.63,.051)
 const stretch=1+.09*pulse(.73,.1)-.12*pulse(3.49,.13)+.09*wind-.055*arc+.08*pulse(5.88,.065)
 actor(6,x,y,size,angle,glance,-4*pulse(.79,.17)-4.2*look,blink,stretch)
 if(t>5&&!still){
  const home=out(5.33,6.33)
  shell.style.setProperty('--introHome',e(5.35,6.04))
  shell.style.setProperty('--introHead',e(5.68,6.14))
  shell.style.setProperty('--introRest',e(5.67,6.32))
  shell.style.setProperty('--introLift',((1-home)*34)+'px')
  shell.style.setProperty('--introZoom',.978+home*.022)
 }
}
  if(!ctx||!ctx.roundRect)return
  skip.append(canvas)
  layer.addEventListener('click',end)
  layer.oncancel=e=>{e.preventDefault();end()}
  document.body.append(layer)
  layer.showModal()
  if(!still)shell.classList.add('introActive')
  const start=performance.now()
  // Se o navegador não permitir autoplay, a animação permanece silenciosa.
  music.play().then(()=>{
   if(closed){music.pause();return}
   const elapsed=(performance.now()-start)/1000
   if(Math.abs(music.currentTime-elapsed)>.08)music.currentTime=Math.min(elapsed,6.39)
  }).catch(()=>{})
  function tick(now){
   const scale=Math.min(window.devicePixelRatio||1,2.5)
   const w=Math.round(layer.clientWidth*scale),h=Math.round(layer.clientHeight*scale)
   if(!w||!h)return end()
   const resized=canvas.width!==w||canvas.height!==h
   if(resized){canvas.width=w;canvas.height=h}
   const t=(now-start)/1000
   if(resized||!anchor||t>=4.45&&t<4.65){
    const rect=$('#logo .face svg')?.getBoundingClientRect(),bounds=canvas.getBoundingClientRect()
    const ratio=(w/bounds.width)/Math.min(w/1080,h/1100)
    if(rect?.width)anchor={x:(rect.left+rect.width/2-bounds.left-bounds.width/2)*ratio,y:(rect.top+rect.height/2-bounds.top-bounds.height/2)*ratio,size:rect.width*ratio}
   }
   if(!still||t===0||resized)draw(still?3.87:t)
   if(still)layer.style.opacity=clamp((6.4-t)/.32)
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
 // Cada aba tem uma sequência curta. O conteúdo já responde durante o movimento.
 function arrive(tab){
  if(reduced())return
  const stagger=(selector,frames,duration=440,step=34)=>{
   const items=main.querySelectorAll(selector)
   items.forEach((el,index)=>{
    if(index>8)return
    el.animate(frames,{duration,delay:Math.min(index,6)*step,easing:'cubic-bezier(.19,.8,.22,1)',fill:'backwards'})
   })
  }
  const lift=[{opacity:.35,translate:'0 14px'},{opacity:1,translate:'0 0'}]
  const settle={translate:'0 0',rotate:'0deg',scale:1,opacity:1}
  if(tab===0){
   stagger('.hero',[{opacity:.6,scale:.975,translate:'0 10px'},settle])
   stagger('.pile .face svg',[{translate:'0 30%',rotate:'-6deg'},{translate:'0 -3%',rotate:'2deg',offset:.72},settle],550,32)
   stagger('.toolbox button,.tile',lift,390,28)
  }else if(tab===1){
   stagger('.areaTile',lift,420,42)
   stagger('.areaTile .face svg',[{scale:.82,rotate:'-10deg'},{scale:1.04,rotate:'4deg',offset:.66},settle],530,40)
  }else if(tab===3){
   stagger('.weekday',[{opacity:.3,translate:'8px 0'},settle],345,27)
   stagger('.planSummary,.list',lift)
   stagger('.planSummary .face svg',[{rotate:'-14deg',scale:.9},settle],520)
  }else if(tab===4||tab===5){
   const family=tab===4
   stagger('.grphero,.showcase',lift)
   stagger('.grpfaces .gp,.crewbtn .face svg',family?[{translate:'0 8px',rotate:'-9deg',scale:.85},settle]:[{opacity:.4,translate:'-8px 0'},settle],420,26)
   stagger('.gw',family?[{opacity:.35,scale:.965,translate:'0 9px'},settle]:lift,445,38)
   if(!family)stagger('.gwnums>div,.showcase li',[{opacity:.4,translate:'0 12px'},settle],400,48)
  }
 }
 return {opening,progress,forget,reduced,arrive}
})()
