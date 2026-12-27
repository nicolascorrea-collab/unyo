// Abertura original de 6,4 s. Os contornos, centros e cores vêm dos SVGs do próprio app.
const Motion=(()=>{
 const reduced=()=>state.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches
 // A sessão pertence à janela do PWA. Retomar, recarregar ou voltar não reinicia a trilha.
 const introKey='unyo.intro.played'
 let pendingIntro=false
 function start(){
  try{
   if(sessionStorage.getItem(introKey))return
   sessionStorage.setItem(introKey,'1')
  }catch{
   if(['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type))return
  }
  if(document.hidden)pendingIntro=true
  else opening()
 }
 function stopIntro(){document.querySelector('.opening .skipIntro')?.click()}
 window.addEventListener('pagehide',stopIntro)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopIntro()
  else if(pendingIntro){pendingIntro=false;opening()}
 })
 function opening(){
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
 const ink=palette[6],paper=state.dark?'#151519':'#fafaf8'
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
 // Comemorar apenas a passagem para 100%, inclusive nas metas automáticas.
 const goalSnapshots=new WeakMap()
 function goalChanges(){
  const current=new Map(),percentages=goalSnapshots.get(state)
  for(const goal of state.goals||[]){
   const after=Goals.pct(goal.current,goal.target),before=percentages?.get(goal.id)
   current.set(goal.id,after)
   if(before==null||before===after||reduced())continue
   const button=[...document.querySelectorAll('.goals .gopen')].find(b=>b.dataset.v===String(goal.id))
   const card=button?.closest('.goalCard')
   if(!card)continue
   const bar=card.querySelector('.gbar i')
   bar.animate([{width:before+'%'},{width:after+'%'}],{duration:460,easing:'ease-out'})
   if(after!==100)continue
   const actor=card.querySelector('.goalWin .face')
   if(!actor)continue
   actor.animate([{transform:'scale(1)'},{transform:'scale(1.07,.91)',offset:.18},{transform:'translateY(-7px) rotate(-9deg)',offset:.5},{transform:'rotate(4deg)',offset:.8},{transform:'none'}],{delay:300,duration:660,easing:'ease-in-out'})
   setTimeout(()=>{if(actor.isConnected&&!reduced())celebrate(actor)},520)
  }
  goalSnapshots.set(state,current)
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
 // Os ciclos dos personagens e do mar usam o mesmo relógio mesmo após um redesenho.
 let sceneKey='',sceneStart=0
 function syncScene(root){
  const key=root.querySelector('.groupArt')?.dataset.scene||''
  if(key!==sceneKey){
   sceneKey=key
   sceneStart=document.timeline?.currentTime??0
  }
  if(reduced()||!root.getAnimations)return
  for(const animation of root.getAnimations({subtree:true})){
   // O desenho acompanha a entrada na aba, sem recomeçar quando chegam dados.
   if(animation.animationName==='traceScene')animation.startTime=sceneStart
   if(animation.effect?.getTiming().iterations===Infinity && animation.animationName &&
      animation.effect.target?.closest?.('.face,.tide,.groupArt,.agentProp'))animation.startTime=0
  }
 }
 // Cada ícone tem partes articuladas, preservadas entre renderizações.
 const tabArt={
  0:'<path class="houseBase" d="M4 10v10q0 1 1 1h14q1 0 1-1V10"/><path class="roof" d="M2 11 11 3.5Q12 2.7 13 3.5L22 11"/><g class="homeEyes"><path d="M10 13v3m4-3v3"/></g>',
  1:'<g class="partner"><path d="M16 4a3.6 3.6 0 0 1 0 7.2M17 14q5 .6 5 6"/></g><g class="lead"><circle cx="9" cy="7.5" r="4"/><path d="M2 21v-1.5Q2 14 9 14t7 5.5V21"/></g>',
  4:'<g class="pulse"><path class="heartFill" d="'+paths.heart+'"/><path class="heartShine" d="M5 9Q5 6 8 6"/></g>',
  5:'<g class="chartBars"><path d="M4 20V13"/><path d="M12 20V9"/><path d="M20 20V5"/></g>',
  3:'<g class="plannerFrame"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7 3v4m10-4v4M3 10h18"/></g><path class="plannerTick" pathLength="1" d="M8 15l3 3 5-5"/>'
 }
 const tabIcon=id=>'<svg class="ic tabArt" aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+tabArt[id]+'</svg>'
 // O quadro anterior já contém os valores desenhados, inclusive ao desfazer.
 function updateMeters(previous,current){
  if(!previous||!current||previous.dataset.day!==current.dataset.day||reduced())return
  const timing={duration:520,easing:'cubic-bezier(.22,.8,.24,1)'}
  function animatePair(selector,frames){
   const old=previous.querySelectorAll(selector)
   current.querySelectorAll(selector).forEach((el,i)=>{
    if(!old[i])return
    const from=frames(old[i]),to=frames(el)
    if(Object.keys(to).some(k=>from[k]!==to[k]))el.animate([from,to],timing)
   })
  }
  animatePair('.dial circle+circle',el=>({strokeDasharray:el.getAttribute('stroke-dasharray'),opacity:el.getAttribute('opacity')}))
  animatePair('.columns i',el=>({height:el.style.height}))
  animatePair('.t-water .tbar i',el=>({width:el.style.width}))
 }
 // Só a mudança de tela inicia a chegada. A área de toque permanece no lugar.
 let lastPage
 function homeArrival(page){
  const returning=page===0&&lastPage!=null&&lastPage!==0
  lastPage=page
  if(!returning||reduced()||document.hidden)return
  const pile=main.querySelector('.pile')
  if(!pile){
   // O topo compacto já traz a equipe na fileira de atalhos.
   main.querySelectorAll('.hero.slim~.toolbox .face').forEach((actor,j)=>{
    actor.animate([
     {transform:'translateY(9px) rotate(-10deg) scale(.8)',easing:'cubic-bezier(.2,.74,.3,1)'},
     {transform:'translateY(-4px) rotate(6deg) scale(1.04)',offset:.48,easing:'ease-in-out'},
     {transform:'translateY(1px) rotate(-2deg) scale(1.04,.93)',offset:.77,easing:'ease-out'},
     {transform:'none'}
    ],{id:'teamArrival',delay:75*j,duration:550,fill:'backwards'})
   })
   return
  }
  // A turma de trás se ergue primeiro. Os da frente entram dos lados, em arcos.
  // Atraso, deslocamento lateral, altura inicial, inclinação e altura do salto.
  const cues=[
   [96,45,128,19,6],[174,-10,112,-14,9],[130,-66,92,-23,7],
   [0,0,135,-9,4],[210,8,108,13,8],[152,62,95,25,7],[40,-38,130,-18,6]
  ]
  for(const button of pile.querySelectorAll('button')){
   const [delay,x,y,r,lift]=cues[+button.dataset.v]
   const actor=button.querySelector('.face')
   // A respiração usa transform. Os canais abaixo se somam a ela.
   actor.animate([
    {translate:x+'% '+y+'%',rotate:r+'deg',scale:'.93 1.04',easing:'cubic-bezier(.18,.64,.33,1)'},
    {translate:(-x*.07)+'% -'+lift+'%',rotate:(-r*.29)+'deg',scale:'.99 1.02',offset:.54,easing:'cubic-bezier(.4,0,.64,1)'},
    {translate:'0% 2%',rotate:(r*.08)+'deg',scale:'1.045 .954',offset:.77,easing:'cubic-bezier(.2,.78,.35,1)'},
    {translate:'0% 0%',rotate:'0deg',scale:'1 1'}
   ],{id:'teamArrival',duration:710+lift*10,delay,fill:'backwards'})
  }
  pile.querySelectorAll('.deco path').forEach((path,j)=>{
   path.animate([{opacity:0},{opacity:1,offset:.7},{opacity:1}],{duration:370,delay:j?405:265,fill:'backwards'})
  })
 }
 // A tinta revela o próprio tema novo. O recorte nasce no controle usado e
 // cresce para os lados antes de escorrer, com pontas de larguras diferentes.
 function paintFrames(x,y,w,h){
  const drops=[.42,.86,.31,.65,1,.48,.8,.37,.93,.56,.74]
  const count=Math.max(5,Math.min(drops.length,Math.round(w/80)))
  const round=Math.round
  const path=t=>{
   const spread=1-Math.pow(1-Math.min(1,t/.62),2)
   const left=x-(x+30)*spread,right=x+(w-x+30)*spread
   const top=y-(y+48)*(1-Math.pow(1-t,2))
   const fall=t*t*(3-2*t)
   const base=y+(h+46-y)*fall
   const radius=Math.min((right-left)/3,(base-top)/2,68)
   const width=(right-left)/count
   const depth=Math.min(h*.21,180)*Math.sin(Math.PI*t)
   let d='M'+round(left)+' '+round(base)
   // Cada gota se arredonda na ponta e se une à vizinha com tangente horizontal.
   for(let j=0;j<count;j++){
    const start=left+j*width,end=start+width,mid=start+width*.5
    const tip=base+depth*(drops[j]+.09*Math.sin(j+5*t))
    d+=' C'+[start+.24*width,base,start+.07*width,tip,mid,tip].map(round).join(' ')
    d+=' C'+[end-.07*width,tip,end-.24*width,base,end,base].map(round).join(' ')
   }
   d+=' L'+round(right)+' '+round(top+radius)+' Q'+[right,top,right-radius,top].map(round).join(' ')
   const crest=Math.sin(Math.PI*t)*Math.min(y*.25,110)
   const span=(right-left-radius*2)/3
   for(let j=0;j<3;j++){
    const start=right-radius-j*span,peak=top-crest*[.56,1,.7][j]
    d+=' C'+[start-span*.24,top,start-span*.2,peak,start-span*.5,peak].map(round).join(' ')
    d+=' C'+[start-span*.8,peak,start-span*.76,top,start-span,top].map(round).join(' ')
   }
   d+=' Q'+[left,top,left,top+radius].map(round).join(' ')+' Z'
   return 'path("'+d+'")'
  }
  return '@keyframes pourTheme{'+Array.from({length:21},(_,i)=>i*5+'%{clip-path:'+path(i/20)+'}').join('')+'}'
 }
 let painting
 function paintTheme(source,apply){
  if(painting||reduced()||document.hidden||!document.startViewTransition||!CSS.supports('clip-path','path("M0 0H1V1Z")')){
   painting?.skipTransition()
   apply()
   return
  }
  const box=source.getBoundingClientRect(),root=document.documentElement
  const style=document.createElement('style')
  style.textContent=paintFrames(box.left+box.width/2,box.top+box.height/2,innerWidth,innerHeight)
  document.head.append(style)
  root.classList.add('painting')
  const clear=()=>{
   root.classList.remove('painting')
   style.remove()
   painting=null
  }
  try{
   painting=document.startViewTransition(apply)
  }catch{
   clear();apply();return
  }
  painting.ready.catch(()=>{})
  painting.finished.then(clear,clear)
 }
 // Acumula deslocamento para ignorar pequenos tremores e o rebote do iOS.
 let previousY=0,travel=0
 window.addEventListener('scroll',()=>{
  const y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight))
  const delta=y-previousY
  previousY=y
  const nav=document.querySelector('header nav')
  if(!nav||dlg.open)return
  const header=nav.closest('header')
  if(y>28||y<6)header.classList.toggle('pageScrolled',y>28)
  if(!reduced())header.style.setProperty('--progress',String(y/Math.max(1,document.documentElement.scrollHeight-innerHeight)))
  travel=delta*travel<0?delta:travel+delta
  if(y<24||travel<-18||reduced())nav.classList.remove('cruise')
  else if(y>72&&travel>36)nav.classList.add('cruise')
 },{passive:true})
 // Mostra a borda esmaecida só no lado com conteúdo fora de vista.
 function softEdges(strip){
  if(!strip)return
  function sync(){
   const end=strip.scrollWidth-strip.clientWidth
   strip.classList.toggle('fadeStart',strip.scrollLeft>1)
   strip.classList.toggle('fadeEnd',end-strip.scrollLeft>1)
  }
  strip.addEventListener('scroll',sync,{passive:true})
  const observer=new ResizeObserver(sync)
  observer.observe(strip)
  for(const child of strip.children)observer.observe(child)
 }
 function swapIcon(button){
  if(reduced())return
  button?.querySelector('svg')?.animate([
   {filter:'blur(2px)',opacity:.32,scale:'.8'},
   {filter:'blur(0px)',opacity:1,scale:'1'}
  ],{id:'iconSwap',duration:235,easing:'cubic-bezier(.18,.74,.2,1)'})
 }
 return {softEdges,swapIcon,paintTheme,start,opening,homeArrival,goalChanges,forget,reduced,syncScene,tabIcon,updateMeters}
})()
