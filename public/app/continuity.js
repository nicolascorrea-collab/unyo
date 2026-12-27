// Regra de navegação: expandir a partir do controle acionado e recolher ao mesmo ponto.
// O estado e o foco mudam no toque. Os efeitos são opcionais, nunca bloqueiam o salvamento.
const Continuity=(()=>{
 const ease='cubic-bezier(.2,.8,.2,1)',still=()=>Motion.reduced()||document.hidden
 let sheets
 let source,root,sheetMotion,sourceBox,previousPage
 const box=el=>el?.getBoundingClientRect()
 function origin(el){
  const b=box(el)
  return b?.width&&b.height?{x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}:null
 }
 document.addEventListener('click',e=>{
  const control=e.target.closest('button,a,summary,label')
  source=control;sourceBox=origin(control)
  if(sourceBox&&e.detail&&sourceBox.w>96){
   sourceBox={x:e.clientX,y:e.clientY,w:54,h:Math.min(54,sourceBox.h)}
  }
  setTimeout(()=>{if(control===source)source=sourceBox=null},0)
 },true)
 function fold(b,o){
  const w=Math.min(b.width,o.w),h=Math.min(b.height,o.h)
  const left=Math.max(0,Math.min(b.width-w,o.x-b.left-w/2))
  const top=Math.max(0,Math.min(b.height-h,o.y-b.top-h/2))
  const inset=[top,b.width-left-w,b.height-top-h,left].map(n=>n+'px').join(' ')
  const dx=o.x-b.left-left-w/2,dy=o.y-b.top-top-h/2
  return {clipPath:'inset('+inset+' round '+Math.min(w,h,48)/2+'px)',transform:'translate('+dx+'px,'+dy+'px)',opacity:.75}
 }
 const expanded={clipPath:'inset(0px 0px 0px 0px round 0px)',transform:'translate(0px,0px)',opacity:1}
 function present(replacing){
  const inside=$('#inside'),target=sourceBox
  inside.getAnimations().filter(a=>a.id==='fadeInside').forEach(a=>a.cancel())
  sheetMotion?.cancel()
  if(!replacing)root={el:source,point:target}
  if(still()||!target)return
  const back=replacing&&['profile','inbox-return','back','onb-back'].includes(source?.dataset.act)
  queueMicrotask(()=>{
   if(!dlg.open||!inside.isConnected||still())return
   const b=box(dlg)
   if(!replacing){
    sheetMotion=dlg.animate([fold(b,target),expanded],{id:'unfold',duration:440,easing:'cubic-bezier(.24,.1,.12,1)'})
    inside.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{delay:65,fill:'backwards',duration:325,easing:ease})
   }else{
    const x=Math.min(b.width,Math.max(0,target.x-b.left)),y=Math.max(0,Math.min(target.y-b.top,b.height))
    inside.animate([{opacity:.45,scale:back?'1.035':'.94',transformOrigin:x+'px '+(y+dlg.scrollTop)+'px'},{opacity:1,scale:'1'}],{id:'sheetStep',duration:300,easing:ease})
   }
  })
 }
 function dismiss(){
  if(!dlg.open)return
  const target=origin(root?.el)||root?.point
  if(!target||still()){dlg.close();return}
  if(sheetMotion?.id==='fold'&&sheetMotion.playState==='running')return
  const css=getComputedStyle(dlg)
  const start={clipPath:css.clipPath==='none'?expanded.clipPath:css.clipPath,transform:css.transform,opacity:css.opacity}
  sheetMotion?.cancel()
  const effect=sheetMotion=dlg.animate([start,fold(box(dlg),target)],{id:'fold',duration:320,easing:'cubic-bezier(.48,0,.28,1)',fill:'forwards'})
  $('#inside').animate([{opacity:1},{opacity:0}],{duration:230,fill:'forwards',id:'fadeInside'})
  effect.onfinish=()=>{if(sheetMotion===effect){dlg.classList.add('folded');dlg.close()}}
 }
 dlg.addEventListener('cancel',e=>{if(dlg.open){e.preventDefault();dismiss()}})
 dlg.addEventListener('close',()=>{if(!dlg.open){sheetMotion?.cancel();root=null}})
 // A tela anterior fica visível até a nova cobrir a região do toque.
 function page(back=false,point=null){
  const from=point||sourceBox
  if(!from||still()||dlg.open||document.body.classList.contains('gated'))return
  previousPage?.remove()
  const old=main.cloneNode(true),r=box(main)
  old.removeAttribute('id')
  old.querySelectorAll('[id],[data-act]').forEach(n=>{n.removeAttribute('id');n.removeAttribute('data-act')})
  const layer=document.createElement('div')
  layer.inert=true;layer.className='pageTrace'
  old.style.cssText='position:absolute;top:'+r.top+'px;left:'+r.left+'px;margin:0;width:'+r.width+'px'
  // Cópia só visual, isolada de seletores, foco, formulários e leitores de tela.
  const shadow=layer.attachShadow({mode:'closed'})
  try{
   sheets??=[...document.styleSheets].filter(s=>s.href?.startsWith(location.origin)).map(s=>{
    const css=new CSSStyleSheet()
    css.replaceSync([...s.cssRules].map(r=>r.cssText).join('\n'))
    return css
   })
   shadow.adoptedStyleSheets=sheets
  }catch{return}
  const shell=document.createElement('div')
  shell.className=document.body.className
  shell.append(old);shadow.append(shell);document.body.append(layer);previousPage=layer
  const x=from.x,y=from.y,reach=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  const circle='circle('+Math.max(17,from.h/2)+'px at '+x+'px '+y+'px)',full='circle('+reach+'px at '+x+'px '+y+'px)'
  const options={duration:430,easing:ease,id:'pageTravel'}
  if(back)layer.animate([{clipPath:full},{clipPath:circle,opacity:0}],options)
  else{
   // A máscara encolhe a parte antiga a partir da borda do botão.
   const path=radius=>'path(evenodd, "M0 0 H'+innerWidth+' V'+innerHeight+' H0 Z M'+(x-radius)+' '+y+' a'+radius+' '+radius+' 0 1 0 '+(radius*2)+' 0 a'+radius+' '+radius+' 0 1 0 '+(-2*radius)+' 0 Z")'
   const mask=CSS.supports('clip-path',path(5))
   layer.animate([{clipPath:mask?path(4):'none',opacity:1},{clipPath:mask?path(reach):'none',opacity:0}],options)
  }
  layer.getAnimations()[0].finished.then(()=>layer.remove(),()=>layer.remove())
 }
 function glide(old,next){
  if(!old||!next||old===next||still())return
  const parent=next.parentElement,a=box(old),b=box(next)
  if(!a.width||!b.width)return
  const pill=document.createElement('i')
  pill.className='slidingFill'
  pill.style.cssText='left:'+next.offsetLeft+'px;top:'+next.offsetTop+'px;width:'+b.width+'px;height:'+b.height+'px;background:'+getComputedStyle(next).backgroundColor+';border-radius:'+getComputedStyle(next).borderRadius
  parent.querySelector('.slidingFill')?.remove()
  parent.append(pill);next.classList.add('gliding')
  const done=()=>{next.classList.remove('gliding');pill.remove()}
  pill.animate([{transform:'translateX('+(a.left-b.left)+'px) scaleX('+a.width/b.width+')'},{transform:'none'}],{duration:355,easing:ease}).finished.then(done,done)
 }
 const active=new WeakMap()
 document.addEventListener('click',e=>{
  const summary=e.target.closest('details>summary')
  if(!summary||e.target.closest('button,input,a')||e.defaultPrevented||still())return
  e.preventDefault()
  const panel=summary.parentElement,previous=active.get(panel)
  const opening=previous?!previous.opening:!panel.open
  const start=panel.getBoundingClientRect().height
  previous?.effect.cancel()
  panel.open=opening
  const end=panel.getBoundingClientRect().height
  panel.open=true
  const effect=panel.animate([{height:start+'px',overflow:'hidden'},{height:end+'px',overflow:'hidden'}],{duration:opening?390:285,easing:ease,id:'detailsFold'})
  active.set(panel,{effect,opening})
  effect.onfinish=()=>{panel.open=opening;active.delete(panel)}
  if(opening){
   const agent=dlg.querySelector('.entryIcon .face')
   agent?.animate([{rotate:'0deg'},{rotate:'-10deg',scale:'1.09'},{rotate:'0deg'}],{duration:470,easing:ease})
   if(dlg.contains(panel)&&box(summary).top>innerHeight*.53)summary.scrollIntoView({behavior:'smooth',block:'center'})
  }
 })
 function submit(form,work){
  if(!work?.then||!form.isConnected)return
  const b=form.querySelector('button.primary:not([type=button])')
  if(!b||b.disabled)return
  form.dataset.saving='1';busy(b,true)
  const done=()=>{delete form.dataset.saving;busy(b,false)}
  work.then(done,()=>{done();if(form.isConnected)warn('Não foi possível concluir. Tente de novo.')})
 }
 return {present,dismiss,page,glide,submit,point:()=>sourceBox}
})()

// Atalhos dos formulários. Cada botão modifica só o campo correspondente.
const FriendlyForms=(()=>{
 const quick={
  duration:[[15,'15 min'],[30,'30 min'],[60,'1 hora']],
  months:[[3,'3 meses'],[6,'6 meses'],[12,'1 ano']],
  parts:[[2,'2×'],[3,'3×'],[6,'6×'],[12,'12×']],
  people:[[2,'2'],[3,'3'],[4,'4'],[6,'6']],
  count:[[5,'5'],[10,'10'],[15,'15']],
  move:[[10,'10 min'],[20,'20 min'],[30,'30 min']],
  sleep:[[6,'6 h'],[7,'7 h'],[8,'8 h']]
 }
 function enhance(form){
  if(!form)return
  for(const el of form.querySelectorAll('input')){
   if(el.readOnly||el.disabled||el.closest('.two'))continue
   const choices=el.type==='number'||el.hasAttribute('data-decimal')?quick[el.name]:null
   const label=el.closest('label')
   if(!choices||!label)continue
   const options=choices.filter(([v])=>(!el.min||+v>=+el.min)&&(!el.max||+v<=+el.max))
   if(options.length<2)continue
   const chips=document.createElement('div')
   chips.className='fieldSteps'
   chips.innerHTML=options.map(([v,t])=>btn('set-field',v,t,'chip')).join('')
   const update=()=>{for(const b of chips.children)b.setAttribute('aria-pressed',String(el.value===b.dataset.v))}
   chips.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    el.value=b.dataset.v
    for(const event of ['input','change'])el.dispatchEvent(new Event(event,{bubbles:true}))
   }
   el.addEventListener('input',update);update();label.after(chips)
  }
  if(form.querySelector('.sublist')&&user){
   form.querySelector('.subs').insertAdjacentHTML('beforeend',btn('planSteps',0,icon('spark',16)+'Sugerir passos com Lume','soft wide')+
    '<small class="stepHelp" role="status">Ao tocar, você envia só a descrição à IA. Revise antes de salvar.</small>')
  }
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act=planSteps]')
  if(!b||b.disabled||!user)return
  const form=b.form,name=form.elements.namedItem('name'),title=name.value.trim(),status=b.nextElementSibling
  if(!title){name.focus();status.textContent='Escreva a tarefa primeiro.';return}
  if(crisis(title)){status.textContent=crisisText;return}
  busy(b,true)
  try{
   const r=await askAI(2,'Divida esta tarefa em até quatro passos curtos no campo plano. Use o tipo tarefa, sem horários nem registros. Tarefa: '+title,[],[],[])
   if(!b.isConnected||!dlg.open)return
   if(name.value.trim()!==title){status.textContent='A descrição mudou. Peça novos passos.';return}
   const list=form.querySelector('.sublist'),existing=new Set([...list.querySelectorAll('input[type=text]')].map(x=>x.value.trim().toLowerCase()))
   let n=0
   for(const step of r.plan||[]){
    const text=step.name?.trim()
    if(!text||existing.has(text.toLowerCase())||step.kind!=='task'||list.children.length>=40||n===4)continue
    list.insertAdjacentHTML('beforeend',subRow(list.children.length,{t:text}))
    existing.add(text.toLowerCase());n++
   }
   status.textContent=n?'Confira os passos. Apague o texto dos que quiser descartar.':'Sem novos passos. Tente uma descrição mais específica.'
   if(n)list.scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})
  }catch{status.textContent='Não consegui sugerir agora. Seus itens continuam aqui.'}
  finally{busy(b,false)}
 })
 return {enhance}
})()
