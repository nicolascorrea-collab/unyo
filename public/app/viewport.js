// iOS moves the visual viewport independently of the layout viewport.
;(()=>{
 const sheet=document.querySelector('dialog')
 const viewport=window.visualViewport
 let frame,settled
 function adjust(){
  if(!sheet.open)return
  const field=document.activeElement
  const editing=sheet.contains(field)&&field.matches('input,select,textarea')
  const height=viewport?.height??innerHeight
  const top=Math.max(0,viewport?.offsetTop||0)
  const covered=Math.max(0,innerHeight-height-top)
  const history=sheet.querySelector('.history')
  const atEnd=history&&history.scrollHeight-history.clientHeight-history.scrollTop<8
  sheet.style.setProperty('--visible-h',height+'px')
  sheet.style.setProperty('--visible-y',top+'px')
  sheet.style.setProperty('--covered',covered+'px')
  sheet.classList.toggle('compact',editing&&(height<530||innerHeight-height>110))
  if(atEnd)history.scrollTop=history.scrollHeight
  if(!editing)return
  const behavior=document.body.classList.contains('quiet')||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  const box=sheet.getBoundingClientRect(),rect=field.getBoundingClientRect()
  const start=Math.max(top,box.top)+16,end=Math.min(top+height,box.bottom)-16
  if(rect.bottom>end)sheet.scrollBy({top:rect.bottom-end,behavior})
  else if(rect.top<start)sheet.scrollBy({top:-(start-rect.top),behavior})
 }
 function schedule(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(adjust)
 }
 function focusChanged(){
  schedule()
  clearTimeout(settled)
  settled=setTimeout(schedule,380)
 }
 sheet.addEventListener('focusin',focusChanged)
 sheet.addEventListener('focusout',focusChanged)
 new MutationObserver(schedule).observe(sheet,{attributes:true,attributeFilter:['open']})
 viewport?.addEventListener('resize',schedule)
 viewport?.addEventListener('scroll',schedule)
 window.addEventListener('resize',schedule)
})()

// Sem zoom no app: bloqueia o gesto de pinça (o iOS ignora user-scalable=no). O toque duplo é barrado pelo touch-action do CSS.
;(()=>{
 for(const g of ['gesturestart','gesturechange','gestureend'])document.addEventListener(g,e=>e.preventDefault(),{passive:false})
 document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false})
})()

// Resistência apenas no conteúdo do Início. Mantém a rolagem e os gestos nativos.
;(()=>{
 let finger=null,offset=0,spring
 const enabled=()=>view===0&&!dlg.open&&!Motion.reduced()&&!document.hidden&&
  !document.body.matches('.gated,.introActive,.arranging')&&main.querySelector('.hero')
 function release(){
  finger=null
  if(!offset)return
  const start=offset
  offset=0
  main.style.removeProperty('translate')
  if(!enabled())return
  spring=main.animate([{translate:'0 '+start+'px'},{translate:'0 '+(-start*.045)+'px',offset:.74},{translate:'0 0'}],
   {id:'edgeReturn',duration:370,easing:'cubic-bezier(.2,.68,.29,1)'})
 }
 function clear(){
  finger=null;offset=0;spring?.cancel();main.style.removeProperty('translate')
 }
 const passive={passive:true}
 main.addEventListener('touchstart',e=>{
  clear()
  if(e.touches.length!==1||!enabled()||e.target.closest('input,textarea,select,.deck,.quickbar,.hlist'))return
  const {clientX:x,clientY:y}=e.touches[0]
  finger={x,y,last:y,pull:0}
 },passive)
 main.addEventListener('touchmove',e=>{
  if(!finger)return
  if(e.touches.length!==1||!enabled())return clear()
  const {clientX:x,clientY:y}=e.touches[0]
  if(!finger.vertical){
   if(Math.hypot(x-finger.x,y-finger.y)<6)return
   if(Math.abs(x-finger.x)>Math.abs(y-finger.y))return clear()
   finger.vertical=true
  }
  const step=y-finger.last
  finger.last=y
  const end=document.documentElement.scrollHeight-innerHeight
  if(scrollY<=1)finger.pull=Math.max(0,finger.pull+step)
  else if(scrollY>=end-1)finger.pull=Math.min(0,finger.pull+step)
  else finger.pull=0
  if(!finger.pull&&!offset)return
  offset=Math.sign(finger.pull)*32*(1-Math.exp(-Math.abs(finger.pull)/92))
  main.style.translate=offset?'0 '+offset+'px':''
 },passive)
 main.addEventListener('touchend',release,passive)
 main.addEventListener('touchcancel',release,passive)
 document.addEventListener('visibilitychange',clear)
 new MutationObserver(()=>{if(finger||offset||spring?.playState==='running')clear()}).observe(main,{childList:true})
})()

// Ao deslizar, o título da tarefa fica legível e os detalhes cedem espaço à ação.
document.addEventListener('scroll',event=>{
 const row=event.target
 if(!row.matches?.('.swipeTrack'))return
 const distance=Math.max(0,row.scrollLeft)
 if(row.classList.contains('notice')){
  row.classList.toggle('revealing',distance>0)
  row.style.setProperty('--reveal',distance+'px')
 }else row.style.setProperty('--detailOpacity',String(Math.max(0,1-distance/36)))
},{capture:true,passive:true})
