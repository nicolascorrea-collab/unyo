// Perfil e busca mantêm a origem do toque. Formulários entram pela base.
// O estado e o foco mudam no toque. Os efeitos são opcionais, nunca bloqueiam o salvamento.
const Continuity=(()=>{
 const ease='cubic-bezier(.2,.8,.2,1)',still=()=>Motion.reduced()||document.hidden
 let sheets,revision=0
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
 // O painel inteiro se aproxima do plano da tela. A posição do toque orienta
 // o pequeno deslocamento, sem uma máscara passando por cima das palavras.
 function nearControl(b,o){
  const x=Math.max(-1,Math.min(1,(o.x-b.left)*2/b.width-1))
  const y=Math.max(-1,Math.min(1,(o.y-b.top)*2/b.height-1))
  return {transform:'translate('+x*8+'px,'+y*12+'px) scale(.958)',borderBottomLeftRadius:'24px',borderBottomRightRadius:'24px',opacity:0}
 }
 function liftPanel(b,target){
  const start=nearControl(b,target)
  sheetMotion=dlg.animate([
   start,{opacity:1,offset:.65},{transform:'translate(0px,0px) scale(1)',opacity:1}
  ],{id:'unfold',duration:320,easing:'cubic-bezier(.26,.62,.21,1)'})
  const detail=dlg.querySelector('.detective,.pavatar,.noticeTop .face')
  detail?.animate([{scale:'.92',rotate:'-4deg'},{scale:'1',rotate:'0deg'}],
   {id:'panelDetail',duration:350,easing:ease})
 }
 function formMotion(opening,from){
  // A altura do painel define o trajeto, inclusive com o teclado aberto.
  const height=box(dlg).height
  const distance=Math.max(height,innerHeight-dlg.offsetTop)+14
  const below={transform:'translateY('+distance+'px)'}
  const frames=opening?[below,{transform:'translateY(0px)'}]:[{transform:from},below]
  return dlg.animate(frames,{
   id:opening?'formRise':'fold',fill:opening?'backwards':'forwards',
   duration:opening?Math.min(360,235+height*.16):225,
   easing:opening?'cubic-bezier(.19,.78,.23,1)':'cubic-bezier(.42,0,.77,.36)'
  })
 }
 function present(replacing){
  const inside=$('#inside'),target=sourceBox,version=++revision
  inside.getAnimations().filter(a=>['fadeInside','sheetStep','sheetContent'].includes(a.id)).forEach(a=>a.cancel())
  sheetMotion?.cancel()
  sheetMotion=null
  if(!replacing||!root)root={el:source,point:target}
  if(still())return
  const back=replacing&&['profile','inbox-return','back','onb-back'].includes(source?.dataset.act)
  queueMicrotask(()=>{
   // Um segundo pedido no mesmo quadro invalida a abertura anterior.
   if(version!==revision||!dlg.open||!inside.isConnected||still())return
   if(dlg.classList.contains('confirmSheet')){
    sheetMotion=dlg.animate([{opacity:0,translate:'0 22px'},{opacity:1,translate:'0 0'}],
     {id:'confirmIn',duration:295,easing:'cubic-bezier(.18,.82,.24,1)'})
    return
   }
   if(dlg.matches('.formSheet:not(.authSheet)')){
    sheetMotion=formMotion(true)
    return
   }
   if(!target)return
   const b=box(dlg)
   if(!replacing){
    root.soft=dlg.matches('.finder,.profileSheet,.inboxSheet')
    if(root.soft)return liftPanel(b,target)
    sheetMotion=dlg.animate([fold(b,target),expanded],{id:'unfold',duration:420,easing:'cubic-bezier(.27,.08,.17,1)'})
    inside.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{id:'sheetContent',delay:65,fill:'backwards',duration:325,easing:ease})
   }else{
    const x=Math.min(b.width,Math.max(0,target.x-b.left)),y=Math.max(0,Math.min(target.y-b.top,b.height))
    inside.animate([{opacity:.45,scale:back?'1.035':'.94',transformOrigin:x+'px '+(y+dlg.scrollTop)+'px'},{opacity:1,scale:'1'}],{id:'sheetStep',duration:300,easing:ease})
   }
  })
 }
 function dismiss(){
  if(!dlg.open)return
  if(sheetMotion?.id==='fold'&&sheetMotion.playState==='running')return
  ++revision
  const target=origin(root?.el)||root?.point
  const form=dlg.matches('.formSheet:not(.authSheet,.confirmSheet)')
  if((!form&&!target)||still()){dlg.close();return}
  const css=getComputedStyle(dlg)
  const start={clipPath:css.clipPath==='none'?expanded.clipPath:css.clipPath,transform:css.transform,opacity:css.opacity}
  sheetMotion?.cancel()
  const confirm=dlg.classList.contains('confirmSheet')
  if(form){
   dlg.classList.add('receding')
   finishDismiss(formMotion(false,start.transform))
   return
  }
  const soft=root.soft&&!confirm
  const frames=confirm?[{opacity:start.opacity,translate:'0 0'},{opacity:0,translate:'0 20px'}]:
   soft?[{opacity:start.opacity,transform:start.transform},nearControl(box(dlg),target)]:
   [start,fold(box(dlg),target)]
  if(soft)dlg.classList.add('receding')
  const effect=sheetMotion=dlg.animate(frames,{id:'fold',duration:confirm?195:soft?215:320,
   easing:soft?'cubic-bezier(.36,0,.45,1)':'cubic-bezier(.48,0,.28,1)',fill:'forwards'})
  if(!confirm&&!soft)$('#inside').animate([{opacity:1},{opacity:0}],{duration:230,fill:'forwards',id:'fadeInside'})
  finishDismiss(effect)
 }
 function finishDismiss(effect){
  sheetMotion=effect
  effect.onfinish=()=>{if(sheetMotion===effect){dlg.classList.add('folded');dlg.close()}}
 }
 dlg.addEventListener('cancel',e=>{if(dlg.open){e.preventDefault();dismiss()}})
 dlg.addEventListener('close',()=>{if(!dlg.open){++revision;sheetMotion?.cancel();sheetMotion=null;root=null}})
 // Só o conteúdo acompanha a direção da navegação. As barras permanecem no lugar.
 function page(back=false,point=null){
  if(still()||dlg.open||document.body.classList.contains('gated'))return
  const was=view,from=point||sourceBox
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
  queueMicrotask(()=>{
   if(previousPage!==layer||!layer.isConnected)return
   const tabs=[0,1,4,5,3]
   const direction=was!==view&&tabs.includes(was)&&tabs.includes(view)
    ?Math.sign(tabs.indexOf(view)-tabs.indexOf(was)):back?-1:1
   const x=direction*14,y=from&&from.y<innerHeight*.45?3:7
   const exit=layer.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:-x+'px 0'}],{id:'pageTravel',duration:220,easing:'ease-out'})
   const remove=()=>{layer.remove();if(previousPage===layer)previousPage=null}
   exit.finished.then(remove,remove)
   if(still())return
   enter(main,x,y,'pageIn')
   if(view===1)main.querySelectorAll('.areaTile .face').forEach((el,i)=>{
    if(box(el).top<innerHeight)el.animate([{rotate:(i%2?4:-4)+'deg',scale:'.95'},{rotate:'0deg',scale:'1'}],{duration:390,delay:i*24,fill:'backwards',easing:ease})
   })
  })
 }
 function enter(el,x,y,id,delay=0){
  if(!el||still())return
  el.getAnimations().filter(a=>a.id===id).forEach(a=>a.cancel())
  el.animate([{translate:x+'px '+y+'px',opacity:.48},{translate:'0 0',opacity:1}],
   {id,duration:340,delay,easing:ease,fill:'backwards'})
 }
 // Atualizações locais da agenda. Preserva o foco, as listas abertas e os
 // elementos que não mudaram. Os painéis extras ficam após o marcador.
 function pulse(el,direction){
  if(!el||still()||el.closest('.stats.home'))return
  const label=el.matches('.dateText,.dates button,.dailyDate button,.period button,.month')
  const id=label?'dateLabel':'dateStep'
  el.getAnimations().filter(a=>a.id===id).forEach(a=>a.cancel())
  el.animate([{translate:direction*(label?7:5)+'px 0',opacity:.5},{translate:'0 0',opacity:1}],
   {duration:260,easing:ease,id})
 }
 function patchChildren(parent,fresh,direction){
  let node=parent.firstChild
  const end=()=>!node||(node.nodeType===8&&node.data==='end-period')
  for(const next of [...fresh.childNodes]){
   if(end()){
    parent.insertBefore(next,node)
    if(next.nodeType===1)pulse(next,direction)
   }else{
    const current=node
    node=node.nextSibling
    patch(current,next,direction)
   }
  }
  while(!end()){const old=node;node=node.nextSibling;old.remove()}
 }
 function patch(el,next,direction){
  if(!el||!next||el.isEqualNode(next))return
  if(el.nodeName!==next.nodeName){
   el.replaceWith(next)
   if(next.nodeType===1)pulse(next,direction)
   return
  }
  if(el.nodeType===3){
   el.data=next.data
   const host=el.parentElement
   if(host&&!host.closest('svg,select,.weekday,.dayStrip'))pulse(host,direction)
   return
  }
  if(el.nodeType!==1)return
  if(el.matches('.swipeTrack'))el.scrollLeft=0
  for(const attr of [...el.attributes]){
   if(attr.name==='open'&&el.matches('details'))continue
   if(!next.hasAttribute(attr.name))el.removeAttribute(attr.name)
  }
  for(const attr of next.attributes){
   if(el.getAttribute(attr.name)!==attr.value)el.setAttribute(attr.name,attr.value)
  }
  patchChildren(el,next,direction)
 }
 function fragment(html){
  const template=document.createElement('template')
  template.innerHTML=html
  return template.content
 }
 // Troca apenas os valores visíveis. A leitura antiga sai antes de a nova
 // se acomodar, sem movimentar os controles ou inventar números intermediários.
 function readings(grid,direction){
  grid.querySelectorAll('.oldReading').forEach(el=>el.remove())
  for(const a of grid.getAnimations({subtree:true}))if(a.id==='readingIn')a.cancel()
  if(still())return ()=>{}
  const visible=[]
  for(const card of grid.querySelectorAll('[data-widget]')){
   const r=box(card)
   if(r.bottom<0||r.top>innerHeight)continue
   const fields=['strong','.hint'].map(selector=>{
    const find=()=>card.querySelector(':is(.measure,.tmain) > '+selector)
    const el=find(),rect=box(el)
    if(!rect?.height)return {find}
    const css=getComputedStyle(el)
    const ghost=document.createElement('span')
    ghost.className='oldReading'
    ghost.setAttribute('aria-hidden','true')
    ghost.dataset.value=el.textContent
    // Preserva a tipografia do complemento, como o "de 2 L" da água.
    for(const node of el.childNodes){
     const piece=document.createElement('span')
     piece.dataset.value=node.textContent
     if(node.nodeType===1){
      const child=getComputedStyle(node)
      for(const key of ['fontSize','fontWeight','letterSpacing','lineHeight','color','opacity'])piece.style[key]=child[key]
     }
     ghost.append(piece)
    }
    Object.assign(ghost.style,{left:rect.left-r.left+'px',top:rect.top-r.top+'px',
     width:rect.width+'px',height:rect.height+'px',fontSize:css.fontSize,fontWeight:css.fontWeight,
     letterSpacing:css.letterSpacing,lineHeight:css.lineHeight,color:css.color,opacity:css.opacity})
    return {find,ghost}
   })
   visible.push({card,fields})
  }
  return ()=>{
   for(const {card,fields} of visible){
    fields.forEach(({find,ghost},i)=>{
     const current=find()
     if(ghost?.dataset.value===current?.textContent)return
     const travel=direction*(i?6:11)
     if(ghost){
      card.append(ghost)
      const out=ghost.animate([{transform:'none'},{transform:'translateY('+(-travel)+'px)',opacity:0}],
       {id:'readingOut',duration:150,easing:'ease-in',fill:'forwards'})
      out.onfinish=()=>ghost.remove()
     }
     current?.animate([{transform:'translateY('+travel+'px)',opacity:0},{transform:'translateY(0)'}],
      {id:'readingIn',duration:245,delay:ghost?92+i*18:25,fill:'backwards',easing:'cubic-bezier(.19,.74,.2,1)'})
    })
   }
  }
 }
 function changeDay(next){
  const before=date
  if(next===before||next<'1900-01-01'||next>'2200-12-31')return
  const direction=next>before?1:-1
  date=next
  if(view===1)return Desk.refreshPeriod(direction)
  const nav=main.querySelector('.dates')
  if(!nav)return
  patch(nav,fragment(dateNav()).querySelector('.dates'),direction)
  const home=view===0,highlight=home?Home.upcoming():null
  const current=main.querySelector(home?'.stats.home':'.planner')
  const prev=box(current.querySelector('.weekday.current'))
  const sameWeek=prev&&current.querySelector('[data-act=jump][data-v="'+date+'"]')
  const first=box(current)
  const settle=home?readings(current,direction):null
  if(home){
   const focus=main.querySelector('.dayFocus'),html=Home.focus(new Date(),highlight)
   if(focus&&!html)focus.remove()
   if(!focus&&html)main.querySelector('.day').insertAdjacentHTML('afterend',html)
  }
  patch(current,fragment(stats(highlight)).firstElementChild,direction)
  settle?.()
  patch(main.querySelector('.dayLists'),fragment(agenda(home)).firstElementChild,direction)
  if(still())return
  const dy=first.top-box(current).top
  if(Math.abs(dy)>1&&Math.abs(dy)<160)current.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:300,easing:ease})
  if(!prev)return
  if(!sameWeek)return pulse(current.querySelector('.weekdays'),direction)
  const active=current.querySelector('.weekday.current')
  const offset=prev.left-box(active).left
  active.style.setProperty('--week-from',offset+'px')
  active.classList.add('movingDay')
 }
 // A exclusão já foi salva. Fecha o espaço na lista sem atrasar a ação ou o Desfazer.
 function removing(value){
  const row=[...main.querySelectorAll('.swipeDanger')].find(b=>b.dataset.v===value)?.closest('.swipeTrack')
  if(!row||still())return ()=>{}
  const list=row.closest('.list'),index=[...list.children].indexOf(row)
  const target=list.id==='habits'?'#habits':'.dayLists>.list'
  const height=row.offsetHeight
  return ()=>{
   const next=main.querySelector(target)
   if(!next||row.isConnected||still())return
   const ghost=document.createElement('div')
   ghost.inert=true
   ghost.style.overflow='hidden'
   ghost.className='removedRow'
   row.querySelectorAll('[data-act]').forEach(b=>b.removeAttribute('data-act'))
   row.classList.replace('swipeTrack','retired')
   row.lastElementChild.remove()
   ghost.append(row)
   next.insertBefore(ghost,next.children[index]||null)
   const effect=ghost.animate([{height:height+'px',opacity:.8},{height:'0px',opacity:0}],
    {duration:280,easing:'cubic-bezier(.32,0,.18,1)'})
   effect.onfinish=()=>ghost.remove()
  }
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
 return {present,dismiss,page,enter,removing,patch,patchChildren,changeDay,glide,submit,point:()=>sourceBox}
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
