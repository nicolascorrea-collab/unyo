// Regras únicas de movimento da Unyo. Valem para o app inteiro, sem cada tela inventar a sua:
// 1. Tocar: tudo que é clicável afunda o mesmo tanto e volta com a mesma mola.
// 2. Listas: o que sai se recolhe, o que entra se abre no lugar e o que muda de ordem desliza.
// 3. Números rolam na direção da mudança. Barras crescem de onde estavam.
// 4. A escolha marcada desliza até a nova opção. Ícones se transformam.
// 5. Apagar: um item some na hora e dá para desfazer. O que leva outras coisas junto, ou não volta, pergunta antes.
// Tudo parte do ponto em que o elemento está agora, então dá para interromper no meio.
const Gestos=(()=>{
 const EASE='cubic-bezier(.2,.8,.2,1)',SPRING='cubic-bezier(.3,1.5,.5,1)',FAST=180,SLOW=320
 const still=()=>Motion.reduced()||document.hidden
 const inside=()=>document.querySelector('#inside')

 // Ao abrir detalhes, mantenha o título visível e os campos acima da ação fixa.
 document.addEventListener('toggle',e=>{
  const panel=e.target
  if(!panel.matches?.('dialog.formSheet form details[open]'))return
  const sheet=panel.closest('dialog')
  const reveal=()=>{
   if(!sheet.open||!panel.isConnected||!panel.open||panel.hasAttribute('data-closing'))return
   const bounds=sheet.getBoundingClientRect(),rect=panel.getBoundingClientRect()
   const footer=panel.closest('form').querySelector('.entrySave')
   const bottom=Math.min(bounds.bottom-12,footer?.getBoundingClientRect().top??Infinity)
   const dy=Math.min(rect.bottom-bottom+8,rect.top-bounds.top-12)
   if(dy>1)sheet.scrollBy({top:dy,behavior:still()?'instant':'smooth'})
  }
  const fold=panel.getAnimations().find(a=>a.id==='detailsFold')
  if(fold)fold.finished.then(reveal,()=>{})
  else requestAnimationFrame(reveal)
 },true)
 document.addEventListener('change',e=>{
  if(!e.isTrusted||!e.target.matches?.('dialog.formSheet form :is(select,input[type=radio],input[type=checkbox])')||still())return
  const badge=inside()?.querySelector('.entryIcon')
  if(badge&&!badge.getAnimations().length)badge.animate([{transform:'none'},{transform:'translateY(-2px) rotate(6deg)'},{transform:'none'}],{duration:390,easing:EASE})
 })

 // ---------- 1. Toque
 const HIT='button,a[href],summary,[role=button],.mcheck,label.toggle'
 const SURFACE='.metric,.miniWidget,.goalCard,.areaTile,.agent,.row,.trow,.zcard,.gwidget,.gw,.ncard,.note,.plancard,.habcard'
 let press=null
 // Quando o botão ocupa quase todo o cartão, quem afunda é o cartão.
 function surface(hit){
  const card=hit.closest(SURFACE)
  if(!card||card===hit)return hit
  const a=hit.getBoundingClientRect(),b=card.getBoundingClientRect()
  return a.width>b.width*.4&&a.height>b.height*.3?card:hit
 }
 function sink(el,to,options){
  const from=getComputedStyle(el).scale
  el.getAnimations().filter(a=>a.id==='press').forEach(a=>a.cancel())
  return el.animate([{scale:from==='none'?'1':from},{scale:to}],{id:'press',...options})
 }
 function release(){
  if(!press)return
  const el=press;press=null
  if(el.isConnected)sink(el,'1',{duration:SLOW,easing:SPRING})
 }
 document.addEventListener('pointerdown',e=>{
  release()
  const hit=e.button===0&&e.target.closest?.(HIT)
  if(!hit||hit.disabled||still()||document.body.classList.contains('arranging')||hit.closest('.opening,header nav'))return
  const el=surface(hit),r=el.getBoundingClientRect()
  if(!r.width)return
  // O mesmo recuo em pontos para tudo: um cartão largo e um botão pequeno parecem afundar igual.
  const to=Math.max(.9,Math.min(.985,1-7/Math.max(r.width,r.height)))
  press=el;sink(el,String(to),{duration:110,easing:'ease-out',fill:'forwards'})
 },{capture:true,passive:true})
 for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release,{capture:true,passive:true})
 document.addEventListener('scroll',release,{capture:true,passive:true})

 // ---------- 2 a 4. Fotografia da tela antes e depois de cada mudança
 const ITEM='.swipeTrack:not(.notice),.workRow,.trow,.careLine,.careDose,.wlog>div,.memlist>div,.cmt,.note,.goalCard,.transaction,.gwrow,.zcard,.prow,.habcard'
 const NUMBER='.workNumber,.careBig b,.measure>strong,.tmain>strong,.goalAmount b,.total b,.bannerValue,.workBanner strong,.groupCover strong,.gwbig'
 const BAR='.workMeter i,.tbar i,.track i,.careTile i i'
 const PICK=':is(.chips,.flowchips,.carePick,.careSpan,.modes,.findFilters,.quickdays,.wchips,.cupChoices)>:is(.on,.active,.selected,[aria-pressed=true])'
 const shown=el=>!el.closest('.stats.home .hlist,.arranging,.pageTrace,.gestureGhost')
 const outer=(root,sel)=>[...root.querySelectorAll(sel)].filter(el=>shown(el)&&!el.parentElement.closest(sel))
 const clean=s=>(s||'').replace(/\s+/g,' ').trim()
 // O nome do item o identifica: as posições mudam quando algo é apagado.
 const title=el=>clean((el.matches('.wlog>div,.careLine,.cmt')?el:el.querySelector('.rowTitle,.tmain b,.gopen b,.careName>span,b,p')||el.querySelector('span')||el).childNodes[0]?.nodeType===3&&!el.matches('.wlog>div,.careLine,.cmt')
  ?(el.querySelector('.rowTitle,.tmain b,.gopen b,.careName>span,b,p')||el.querySelector('span')||el).firstChild.textContent:el.textContent)
 const place=el=>{const p=el.parentElement,all=[...(p.closest('main,#inside')||document).getElementsByClassName(p.className||' ')];return p.className+'#'+all.indexOf(p)}
 const screen=root=>root===main
  ?[view,Desk.index,Desk.tab,date,document.body.classList.contains('gated'),main.querySelector('.groupArt,.grpsec h2')?.textContent].join('|')
  :clean(root.querySelector('#title')?.textContent)+'|'+dlg.open
 function photo(root){
  const base=root.getBoundingClientRect(),seen=new Map(),lists=new Map()
  for(const el of outer(root,ITEM)){
   const r=el.getBoundingClientRect();if(!r.height)continue
   const where=place(el),name=title(el),n=seen.get(where+name)||0;seen.set(where+name,n+1)
   if(!lists.has(where))lists.set(where,[])
   lists.get(where).push({key:name+'#'+n,el,x:r.left-base.left,y:r.top-base.top,h:r.height,on:r.bottom>-200&&r.top<innerHeight+200})
  }
  return {screen:screen(root),lists,
   numbers:[...root.querySelectorAll(NUMBER)].filter(shown).map(el=>clean(el.textContent)),
   bars:[...root.querySelectorAll(BAR)].filter(shown).map(el=>el.style.width),
   picks:[...root.querySelectorAll(PICK)].map(el=>{const p=el.parentElement;return {group:p.className,label:clean(el.textContent),x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight,el}})}
 }
 const album=new Map()
 let touched=null
 const FOLD=['height','marginTop','marginBottom','paddingTop','paddingBottom','borderTopWidth','borderBottomWidth']
 function folded(el){
  const css=getComputedStyle(el),gap=parseFloat(getComputedStyle(el.parentElement).rowGap)||0,open={},closed={}
  for(const k of FOLD){open[k]=k==='height'?el.offsetHeight+'px':css[k];closed[k]='0px'}
  closed.marginBottom=-gap+'px'
  return [{...closed,opacity:0,scale:'.94',overflow:'clip',boxSizing:'border-box'},{...open,opacity:1,scale:'1',overflow:'clip',boxSizing:'border-box'}]
 }
 const columns=el=>{const css=getComputedStyle(el);return css.display.includes('grid')&&css.gridTemplateColumns.split(' ').length>1||css.display.includes('flex')&&!css.flexDirection.startsWith('column')}
 function enter(el){
  if(columns(el.parentElement))return el.animate([{opacity:0,scale:'.94'},{opacity:1,scale:'1'}],{id:'itemIn',duration:SLOW,easing:EASE})
  el.animate(folded(el),{id:'itemIn',duration:SLOW,easing:EASE})
 }
 function leave(el,parent,before){
  if(columns(parent))return
  el.classList.add('gestureGhost');el.inert=true;el.setAttribute('aria-hidden','true');el.scrollLeft=0
  for(const b of [el,...el.querySelectorAll('[data-act],[id]')]){b.removeAttribute('data-act');b.removeAttribute('id')}
  parent.insertBefore(el,before)
  const done=()=>el.remove()
  el.animate(folded(el).reverse(),{id:'itemOut',duration:SLOW,easing:EASE,fill:'forwards'}).finished.then(done,done)
 }
 function lists(root,old,now){
  const base=root.getBoundingClientRect()
  for(const [where,was] of old.lists){
   const is=now.lists.get(where)||[],box=is[0]?.el.parentElement||[...root.getElementsByClassName(where.slice(0,where.lastIndexOf('#'))||' ')][+where.split('#').at(-1)]
   if(!box||!was.some(o=>o.on))continue
   const had=new Set(was.map(o=>o.key)),has=new Set(is.map(o=>o.key))
   const gone=was.filter(o=>!has.has(o.key)),fresh=is.filter(o=>!had.has(o.key))
   // Só o texto mudou, ou a lista virou outra: não é entrada nem saída.
   if(gone.length===fresh.length&&gone.length&&gone.every((o,i)=>was.indexOf(o)===is.indexOf(fresh[i])))continue
   if(gone.length+fresh.length>Math.max(6,(was.length+is.length)*.6))continue
   fresh.forEach(o=>enter(o.el))
   for(const o of gone){
    if(o.el.isConnected)continue
    const next=was.slice(was.indexOf(o)+1).find(n=>has.has(n.key)),at=next&&is.find(n=>n.key===next.key).el
    leave(o.el,box,at||(is.length?is.at(-1).el.nextSibling:box.querySelector(':scope>.empty,:scope>.workHint')))
   }
   if(gone.length||fresh.length)continue
   if(was.every((o,i)=>o.key===is[i]?.key))continue
   for(const o of is){
    const p=was.find(w=>w.key===o.key),dx=p.x-o.x,dy=p.y-o.y
    if(Math.abs(dx)+Math.abs(dy)>1)o.el.animate([{translate:dx+'px '+dy+'px'},{translate:'0 0'}],{id:'itemMove',duration:SLOW+80,easing:EASE})
   }
  }
  // Primeiro item de uma lista que estava vazia.
  for(const [where,is] of now.lists)if(!old.lists.has(where)&&is.length===1&&old.lists.size)enter(is[0].el)
 }
 const digits=s=>+(s.match(/-?[\d.]+(?:,\d+)?/)?.[0].replace(/\./g,'').replace(',','.')??NaN)
 // Só os algarismos que mudaram rolam. O valor certo está na tela desde o primeiro quadro.
 function roll(el,was){
  const text=[...el.childNodes].find(n=>n.nodeType===3&&/\d/.test(n.data));if(!text)return
  const next=text.data,previous=was.slice(0,Math.max(was.length-(clean(el.textContent).length-clean(next).length),0))
  const up=digits(next)>=digits(previous)?1:-1,wrap=document.createElement('span');wrap.className='rolling';let k=0
  const a=next.padStart(Math.max(next.length,previous.length)),b=previous.padStart(a.length)
  for(let i=a.length-next.length;i<a.length;i++){
   const c=document.createElement('span');c.textContent=a[i]
   if(/\d/.test(a[i])&&a[i]!==b[i]){c.className='digit';c.style.setProperty('--from',up*.7+'em');c.style.setProperty('--at',k++*22+'ms')}
   wrap.append(c)
  }
  if(!k)return
  text.replaceWith(wrap)
  setTimeout(()=>{if(wrap.isConnected)wrap.replaceWith(next)},SLOW+k*22+60)
 }
 function slide(p,el){
  if(el.classList.contains('gliding'))return
  Continuity.glide(p,el)
 }
 // O ícone antigo vira o novo, e o botão cresce até caber o texto novo.
 function morph(root){
  const t=touched;if(!t||t.root!==root)return
  const b=t.el.isConnected?t.el:[...root.querySelectorAll('[data-act="'+CSS.escape(t.act)+'"]')].find(x=>x.dataset.v===t.v)
  if(!b||b.matches('.check,.careCheck'))return
  const svg=b.querySelector('svg.ic')
  if(svg&&t.icon&&svg.innerHTML!==t.icon){svg.animate([{scale:'.4',rotate:'-90deg',opacity:0},{scale:'1',rotate:'0deg',opacity:1}],{id:'iconMorph',duration:SLOW,easing:SPRING});touched=null}
  const w=b.offsetWidth
  if(clean(b.textContent)!==t.text&&Math.abs(w-t.w)>3&&w){b.animate([{width:t.w+'px',minWidth:0,whiteSpace:'nowrap',overflow:'clip'},{width:w+'px',minWidth:0,whiteSpace:'nowrap',overflow:'clip'}],{id:'buttonGrow',duration:SLOW,easing:EASE});touched=null}
 }
 function compare(root){
  const old=album.get(root),now=photo(root);album.set(root,now)
  if(!old||old.screen!==now.screen||still())return
  morph(root);lists(root,old,now)
  if(old.numbers.length===now.numbers.length){
   const fields=[...root.querySelectorAll(NUMBER)].filter(shown)
   fields.forEach((el,i)=>{if(old.numbers[i]!==now.numbers[i]&&/\d/.test(old.numbers[i])&&!el.querySelector('.rolling')&&!el.closest('.stats.home'))roll(el,old.numbers[i])})
  }
  if(old.bars.length===now.bars.length)[...root.querySelectorAll(BAR)].filter(shown).forEach((el,i)=>{
   if(old.bars[i]!==el.style.width&&!el.closest('.stats.home'))el.animate([{width:old.bars[i]||'0%'},{width:el.style.width}],{id:'barGrow',duration:SLOW+120,easing:EASE})
  })
  for(const p of now.picks){const o=old.picks.find(q=>q.group===p.group);if(o&&o.label!==p.label&&!p.el.dataset.slid)slide(o,p.el)}
 }
 let busy=false
 function watch(root){
  new MutationObserver(list=>{
   if(busy||list.every(m=>[...m.addedNodes,...m.removedNodes].every(n=>n.nodeType!==1||n.matches('.gestureGhost,.slidingFill,.rolling,.oldReading,#toast'))||m.target.closest?.('.rolling')))return
   // Ao trocar todo o painel, os elementos anteriores já não são comparáveis.
   if(root!==main&&list.some(m=>m.target===root&&m.addedNodes.length)&&
      dlg.matches('.profileSheet,.inboxSheet,.finder')&&!album.has(root))return
   if(document.body.classList.contains('arranging')){album.delete(root);return}
   busy=true
   try{compare(root)}catch(e){album.delete(root)}
   // As próprias animações mexem na lista: descarta esses avisos.
   queueMicrotask(()=>busy=false)
  }).observe(root,{childList:true,subtree:true})
 }
 // Antes de cada toque a foto é refeita: rolagem e painéis abertos mudam as posições.
 function remember(e){
  const root=dlg.open?inside():main
  if(!root||document.body.classList.contains('arranging'))return
  const b=e?.target.closest?.('button[data-act]')
  // Abrir ou fechar um painel não altera as listas da página ao fundo.
  if(b?.matches('#tools [data-act=profile],#tools [data-act=pending],#tools [data-act=s-open],dialog [data-act=close]')){
   touched=null
   return
  }
  touched=b&&root.contains(b)?{root,el:b,act:b.dataset.act,v:b.dataset.v,icon:b.querySelector('svg.ic')?.innerHTML,text:clean(b.textContent),w:b.offsetWidth}:null
  if(still())return
  album.set(main,photo(main));if(root!==main)album.set(root,photo(root))
  // Algumas telas só trocam a marca de lugar, sem redesenhar.
  requestAnimationFrame(()=>{if(root.isConnected)try{compare(root)}catch{album.delete(root)}})
 }
 document.addEventListener('click',remember,true)
 document.addEventListener('submit',remember,true)
 // Capture a opção, não os pixels de um layout que pode mudar entre toques.
 const previousChoice=new WeakMap()
 function rememberChoice(e){
  const set=e.target.closest?.('.chipset')
  if(!set)return
  const on=set.querySelector('input[type=radio]:checked')
  if(on)previousChoice.set(set,on)
  else previousChoice.delete(set)
 }
 document.addEventListener('pointerdown',rememberChoice,true)
 document.addEventListener('keydown',rememberChoice,true)
 document.addEventListener('click',e=>{if(!e.target.matches('input'))rememberChoice(e)},true)
 document.addEventListener('change',e=>{
  const input=e.target
  if(!input.matches?.('.chipset input[type=radio]'))return
  const set=input.closest('.chipset'),old=previousChoice.get(set)
  previousChoice.set(set,input)
  if(!old?.isConnected||old.name!==input.name||old===input||still())return
  const next=input.nextElementSibling
  Continuity.glide(old.nextElementSibling,next,set)
  const fill=set.querySelector(':scope>.slidingFill')
  if(!fill)return
  // A máscara está acima das bordas. Só rótulos de opções ficam na camada visível.
  fill.setAttribute('aria-hidden','true')
  const ink=document.createElement('i')
  ink.className='choiceInk'
  ink.style.color='var(--bg)'
  for(const el of set.querySelectorAll('label>input[type=radio]+span')){
   const copy=document.createElement('b'),css=getComputedStyle(el)
   copy.textContent=el.textContent
   copy.style.cssText='left:'+el.offsetLeft+'px;top:'+el.offsetTop+'px;width:'+el.offsetWidth+'px;height:'+el.offsetHeight+'px;font:'+css.font+';letter-spacing:'+css.letterSpacing
   ink.append(copy)
  }
  fill.append(ink)
  // Mesma linha do tempo, inclusive se uma nova escolha interromper a anterior.
  for(const motion of fill.getAnimations()){
   const frames=motion.effect.getKeyframes(),prop='left' in frames[0]?'left':'top' in frames[0]?'top':null
   if(!prop)continue
   const counter=ink.animate(frames.map(k=>({[prop]:-parseFloat(k[prop])+'px'})),{...motion.effect.getTiming(),fill:'forwards'})
   if(motion.startTime!=null)counter.startTime=motion.startTime
  }
 })

 // ---------- 5. Arrastar para o lado e apagar
 // O que cada linha apaga. Sem botão de apagar próprio, vale o do formulário dela.
 const DROP='[data-act=fam-shopdel],[data-act=sip-undo],[data-act=measureDrop],[data-act=setDrop],[data-act=forget],[data-act=goal-undo],[data-act=dropRule],[data-act=fam-unnote],[data-act=cmt-del]'
 const FORM={editM:v=>['delete','money,'+v],editT:v=>['delete','tasks,'+v],editH:v=>['delete','habits,'+v],med:v=>['medDrop',v],vaccine:v=>['vaccineDrop',v],meal:v=>['mealDrop',v],eraseCost:v=>['eraseCost',v],cashDetail:v=>['dropCash',v],deal:v=>['removeDeal',v],bill:v=>['cancelBill',v],goal:v=>['goal-del',v],
  'fam-task':v=>['grp-del','family:tasks|'+v],'fam-habit':v=>['grp-del','family:habits|'+v],'fam-exp':v=>['grp-del','family:expenses|'+v],'fam-in':v=>['grp-del','family:incomes|'+v],'fam-bill':v=>['grp-del','family:bills|'+v],'fam-event':v=>['grp-del','family:events|'+v],
  'biz-task':v=>['grp-del','business:tasks|'+v],'biz-deal':v=>['grp-del','business:deals|'+v],'biz-client':v=>['grp-del','business:clients|'+v],'biz-prod':v=>['grp-del','business:products|'+v]}
 const ROW='.workRow,.trow,.careLine,.careDose,.wlog>div,.memlist>div,.transaction,.cmt.mine,.note'
 function target(row){
  const own=row.matches(DROP)?row:row.querySelector(DROP)
  if(own)return [own.dataset.act,own.dataset.v]
  for(const b of [row,...row.querySelectorAll('[data-act]')]){
   const f=FORM[b.dataset.act],v=b.dataset.v
   if(f&&v&&v!=='-1'&&b.dataset.act in FORM)return f(v)
  }
 }
 let drag=null,opened=null
 function shut(){
  if(!opened)return
  const {row,button,host}=opened;opened=null
  const end=()=>{button.remove();if(opened?.host!==host)host.classList.remove('swipeHost')}
  const at=getComputedStyle(row).translate;row.style.translate='';row.classList.remove('swiped')
  if(still()||!row.isConnected)return end()
  row.animate([{translate:at},{translate:'0px'}],{id:'swipeBack',duration:SLOW,easing:EASE}).finished.then(end,end)
 }
 document.addEventListener('pointerdown',e=>{
  if(opened&&!opened.row.contains(e.target)&&!opened.button.contains(e.target))shut()
  if(e.pointerType==='mouse'||!e.isPrimary)return
  const row=e.target.closest?.(ROW)
  if(!row||row.closest('.swipeTrack,.hlist,.stats.home')||e.target.closest('input,select,textarea'))return
  const act=target(row);if(act)drag={row,act,x:e.clientX,y:e.clientY,from:opened?.row===row?-80:0,id:e.pointerId}
 },{capture:true,passive:true})
 document.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.on){
   if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){drag=null;return}
   if(Math.abs(dx)<9||dx>0&&!drag.from)return
   release();drag.on=true
   if(opened?.row!==drag.row){
    shut()
    const host=drag.row.parentElement,button=document.createElement('button');host.classList.add('swipeHost')
    button.className='swipeDanger';button.innerHTML=icon('trash',21)+'Excluir'
    button.dataset.act=drag.act[0];button.dataset.v=drag.act[1]
    button.style.top=drag.row.offsetTop+'px';button.style.height=drag.row.offsetHeight+'px'
    drag.row.after(button);opened={row:drag.row,button,host};drag.row.classList.add('swiped')
   }
  }
  drag.at=Math.max(-104,Math.min(0,drag.from+dx));drag.row.style.translate=drag.at+'px'
 },{passive:true})
 const drop=()=>{
  if(!drag)return
  const d=drag;drag=null;if(!d.on)return
  swallow=Date.now()
  if(d.at>-42)return shut()
  d.row.style.translate='-80px'
  if(!still())d.row.animate([{translate:d.at+'px'},{translate:'-80px'}],{id:'swipeOpen',duration:FAST,easing:EASE})
 }
 // Depois de arrastar, soltar o dedo não abre o item.
 let swallow=0
 window.addEventListener('pointerup',drop,{capture:true,passive:true});window.addEventListener('pointercancel',drop,{capture:true,passive:true})
 window.addEventListener('click',e=>{
  if(Date.now()-swallow<350){swallow=0;e.preventDefault();e.stopImmediatePropagation();return}
  if(opened?.row.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();shut()}
  else if(opened?.button.contains(e.target))setTimeout(shut,0)
 },true)

 // Pergunta única para o que não tem volta ou leva outras coisas junto.
 function ask(heading,text,label,then,agent){
  modal(heading,'<div class="removeItem">'+(agent!=null?face(agent,42):'')+'<p>'+esc(text)+'</p></div><div class="removeChoices">'+btn('close',0,'Cancelar','soft')+btn('gestureYes',0,label,'erase')+'</div>')
  dlg.classList.add('confirmSheet')
  dlg.querySelector('[data-act=gestureYes]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;await then();if(b.isConnected&&dlg.open){b.disabled=false;Continuity.dismiss()}}
 }
 dlg.addEventListener('close',()=>{if(!dlg.open)album.delete(inside())})
 watch(main);watch(inside())
 return {ask,photo,shut,FAST,SLOW,EASE}
})()
