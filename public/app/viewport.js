// iOS moves the visual viewport independently of the layout viewport.
;(()=>{
 const sheet=document.querySelector('dialog')
 const viewport=window.visualViewport
 // A barra translúcida do teclado mostra o que está abaixo da janela visível.
 // Prolongue só a pintura, sem aumentar a área de rolagem do diálogo.
 new ResizeObserver(([entry])=>{
  const height=entry.borderBoxSize?.[0]?.blockSize??sheet.offsetHeight
  sheet.style.setProperty('--panel-height',height+'px')
 }).observe(sheet)
 let frame,settled
 function adjust(){
  if(!sheet.open)return
  const field=document.activeElement
  const editing=sheet.contains(field)&&field.matches('input,select,textarea')
  const height=viewport?.height??innerHeight
  const top=Math.max(0,viewport?.offsetTop||0)
  const covered=Math.max(0,innerHeight-height-top)
  sheet.toggleAttribute('data-keyboard',covered>0)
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
