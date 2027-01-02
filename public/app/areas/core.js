// The seven workspaces share navigation and presentation, not their calculation rules.
const Desk=(()=>{
 const ids=['saude','financas','produtividade','negocios','estudos','lazer','juno']
 const titles=['Saúde','Finanças','Produtividade','Negócios','Estudos','Lazer','Meu plano']
 const themes=['#036853','#204eb8','#a13a11','#6535be','#af225a','#875100','#5634b5']
 const modules=[],actions=new Map()
 const symbols=[
  ['heart','pill','chart','date','activity','drop','pulse','folder','food'],['chart','list','date','wallet','credit'],
  ['date','list','clock','folder'],['funnel','team','chart','wallet'],
  ['date','book','stack','circle','quiz','folder','chart'],['sun','pin','arrows','list','heart'],
  ['home','date','list','chart']
 ]
 function addTool(i,tool){
  const m=modules[i]
  m.tool=tool
  tool.tab=m.tabs.push(tool.label)-1
 }
 function nav(m,i){
  // Saúde, Estudos e Lazer têm mais abas do que cabem: a barra rola e a aba escolhida fica à vista.
  if([0,4,5].includes(i))requestAnimationFrame(()=>{
   const active=document.querySelector('.workspace:is([data-id="0"],[data-id="4"],[data-id="5"]) .subnav .active')
   if(!active)return
   const bar=active.parentElement
   if(active.offsetLeft<bar.scrollLeft||active.offsetLeft+active.offsetWidth>bar.scrollLeft+bar.clientWidth)
    bar.scrollTo({left:active.offsetLeft+(active.offsetWidth-bar.clientWidth)/2,behavior:Motion.reduced()?'instant':'smooth'})
  })
  return '<div class="subnav" aria-label="Ferramentas">'+m.tabs.map((t,j)=>{
   const label=({ 'Visão geral':'Resumo',Orçamento:'Limites' })[t]||t
   return '<button type="button" data-act="section" data-v="'+j+'" aria-label="'+esc(t===label?t:label+' · '+t)+'" aria-pressed="'+(j===tab)+'" class="'+(j===tab?'active':'')+'">'+icon(symbols[i][j],19)+esc(label)+'</button>'
  }).join('')+'</div>'
 }
 let current=-1,tab=0
 const register=(i,engine)=>{modules[i]=engine}
 const on=(action,handler)=>actions.set(action,handler)
 const run=(action,v)=>actions.get(action)?.(v)
 const link=(act,v,label,cls='action')=>btn(act,esc(v),label,cls)
 const launch=(i,label=titles[i])=>link('area',i,face(i,26)+esc(label),'miniAgent')
 const panel=(title,body,extra='')=>'<section class="workPanel"><div class="workTitle"><h2>'+title+'</h2>'+extra+'</div>'+body+'</section>'
 const row=(act,v,title,hint='',end=icon('right',17))=>link(act,v,'<span>'+esc(title)+'<small>'+esc(hint)+'</small></span>'+end,'workRow')
 const line=text=>'<div class="workHint">'+esc(text)+'</div>'
 const value=(main,desc)=>'<div class="workNumber">'+esc(main)+'</div>'+line(desc)
 const meter=pct=>'<div class="workMeter"><i style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></i></div>'
 const short=d=>fmt(d,{day:'numeric',month:'short'})
 const decimal=n=>(n/100).toFixed(2).replace('.',',')
 const moneyField=(label,key,amount)=>field(label,key,amount==null?'':decimal(amount),'text','required data-brl inputmode="decimal" maxlength="14" placeholder="0,00"')
 const dateField=(label,d=day())=>field(label,'date',d,'date','required min="1900-01-01" max="2200-12-31"')
 const plain=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const option=(title,key,options,v)=>'<label>'+title+'<select name="'+key+'">'+options.map((s,j)=>'<option value="'+j+'" '+(j===v?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'
 const check=(key,label,checked=false)=>'<label class="toggle"><input type="checkbox" name="'+key+'" '+(checked?'checked':'')+'>'+esc(label)+'</label>'
 function form(title,fields,label,submitter,extra=''){
  modal(title,'<form>'+fields+submit(label)+'</form>'+extra,submitter,current>=0?current:undefined)
 }
 function change(fn,message){
  const before=JSON.stringify(state)
  fn()
  if(!save()){state=JSON.parse(before);return false}
  dlg.close();render(false)
  if(message)note(message)
  return true
 }
 function remove(title,text,fn){
  Gestos.ask(title,text,/^Desfazer/.test(title)?'Desfazer':/^Cancelar/.test(title)?'Cancelar compra':'Excluir',()=>drop(fn))
 }
 // Um item só: sai na hora e a pessoa pode desfazer.
 function drop(fn,message='Excluído'){
  const undo=checkpoint();if(change(fn))note(message,undo)
 }
 function open(i,historyMode='pushState',when=day(),section=0){
  if(dlg.open)dlg.close()
  // Conta as visitas para o Início mostrar as áreas mais usadas.
  if(i>=0&&i<7){state.usage??={};state.usage[i]=(state.usage[i]||0)+1}
  // Sem histórico do navegador: o gesto de arrastar para voltar fica desligado e o botão Voltar do app usa esta trilha.
  if(historyMode==='pushState'&&typeof Back!=='undefined'){Back.push();Continuity.page()}
  current=i;tab=section;view=1;date=when
  if(historyMode)history.replaceState(null,'','#'+(ids[i]||'equipe')+(tab?'/'+tab:''))
  render();window.scrollTo(0,0)
  if(typeof Setup!=='undefined')Setup.maybe(i)
 }
 function leave(){
  current=-1
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 }
 function restore(){
  const [id,n]=location.hash.slice(1).split('/'),idx=ids.indexOf(id)
  if(idx>=0||id==='equipe'){
   current=idx;tab=modules[idx]?.tabs?.[+n]?+n:0;view=1;render()
  }else if(view===1){current=-1;view=0;render()}
 }
 window.addEventListener('popstate',()=>{dlg.close();restore()})
 function select(n){
  if(tab===n||!modules[current]?.tabs[n])return
  const old=tab
  tab=n
  history.replaceState(null,'','#'+ids[current]+'/'+n)
  const area=main.querySelector('.workspace')
  if(!area||!area.querySelector('.subnav'))return render(false)
  const controls=area.querySelector('.subnav')
  const next=asElement(teamPage())
  for(const b of controls.querySelectorAll('[data-act=section]')){
   const selected=+b.dataset.v===tab
   b.classList.toggle('active',selected)
   b.setAttribute('aria-pressed',String(selected))
  }
  // Capa, barra de abas e seletor continuam montados: só o conteúdo muda.
  const said=area.querySelector('.workHero p'),says=next.querySelector('.workHero p')
  if(said&&says&&said.textContent!==says.textContent)said.textContent=says.textContent
  while(controls.nextSibling)controls.nextSibling.remove()
  const content=next.querySelector('.subnav')
  while(content.nextSibling)area.append(content.nextSibling)
  // Quem já rolou volta ao começo do conteúdo, com as abas presas no topo, sem subir até a capa.
  const start=area.querySelector('.workGrid').getBoundingClientRect().top+scrollY-controls.offsetHeight-(parseFloat(getComputedStyle(controls).top)||0)-14
  if(scrollY>start)scrollTo({top:start,behavior:'instant'})
  Continuity.enter(main.querySelector('.workGrid'),Math.sign(n-old)*16,3,'sectionIn')
  Continuity.glide($('.subnav')?.children[old],$('.subnav .active'))

 }
 // Deslizar no conteúdo troca a área. Controles, carrosséis e gestos de exclusão são independentes.
 let swipeStart
 document.addEventListener('touchstart',e=>{
  swipeStart=null
  if(![0,4,5].includes(current)||e.touches.length!==1||!e.target.closest('.workspace .workGrid')||e.target.closest('button,input,select,a,textarea,.swipeTrack,.carePick,.careLine,.careDose,.workRow'))return
  const t=e.touches[0]
  if(t.clientX<28||innerWidth-t.clientX<28)return
  for(let el=e.target;el&&!el.matches('.workGrid');el=el.parentElement){
   if(el.scrollWidth>el.clientWidth+2&&/auto|scroll/.test(getComputedStyle(el).overflowX))return
  }
  swipeStart={x:t.clientX,y:t.clientY,tab}
 },{passive:true})
 document.addEventListener('touchcancel',()=>{swipeStart=null})
 document.addEventListener('touchend',e=>{
  const start=swipeStart
  swipeStart=null
  if(!start||![0,4,5].includes(current)||start.tab!==tab||dlg.open||e.touches.length)return
  const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y
  if(Math.abs(dx)>68&&Math.abs(dx)>Math.abs(dy)*2.5)select(tab-Math.sign(dx))
 },{passive:true})
 on('section',v=>select(+v))
 on('tool',v=>{
  const i=+v
  if(modules[i]?.tool)open(i,'pushState',day(),modules[i].tool.tab)
 })
 function asElement(html){
  const t=document.createElement('template')
  t.innerHTML=html
  return t.content.firstElementChild
 }
 function sectionContent(m){
  return m.tool.tab===tab?m.tool.page():m.page(tab)
 }
 function refreshPeriod(direction){
  const area=main.querySelector('.workspace'),m=modules[current]
  if(!area||!m)return
  const grid=area.querySelector('.workGrid')
  if(!grid)return
  const period=area.querySelector(':scope > .period')
  if(period&&m.before)Continuity.patch(period,asElement(m.before(tab)),direction)
  const summary=area.querySelector('.workHero p')
  if(summary){const text=m.summary();if(summary.textContent!==text)summary.textContent=text}
  const fragment=document.createElement('template')
  fragment.innerHTML=sectionContent(m)
  // O filtro do extrato vale para todos os meses.
  const search=grid.querySelector('#ledgerSearch')
  if(search&&(search.value||grid.querySelector('#ledgerFilter').value)){
   fragment.content.querySelector('#entries').replaceWith(grid.querySelector('#entries').cloneNode(true))
  }
  // Uma linha em retirada não pode ser reaproveitada pelo próximo período.
  grid.querySelectorAll('.gestureGhost').forEach(el=>el.remove())
  const finishWeek=Continuity.calendar(grid,direction)
  Continuity.patchChildren(grid,fragment.content,direction)
  finishWeek()
 }
 function teamPage(){
  const plan=Checkout.current(),badge=plan==='business'?' · Business':plan==='premium'?' · Premium':' · Demonstração'
  // As áreas ficam no Início. Aqui é onde se fala com cada um.
  if(current===-1)return team(true)
  const i=current,m=modules[i]
  // Zuri vem com o Business: sem o plano, a área mostra o que ela faz e como liberar.
  if(i===3&&typeof Plans!=='undefined'&&!Plans.has('zuri'))return '<div class="workspace" data-id="3" style="--tone:'+themes[3]+';--tint:'+colors[3]+'"><div class="workNav"><button type="button" class="back" data-act="back">'+icon('left',16)+'Voltar</button></div>'+Zuri.locked()+'</div>'
  return '<div class="workspace'+''+'" data-id="'+i+'" style="--tone:'+themes[i]+';--tint:'+colors[i]+'">'+
   '<div class="workNav">'+'<button type="button" class="back" data-act="back">'+icon('left',16)+'Voltar</button>'+
    '<div class="swap"><button type="button" class="swapBtn" data-act="swap-open" aria-haspopup="true" aria-expanded="false">'+face(i,26)+'<span>'+titles[i]+'</span>'+icon('down',14)+'</button>'+
    '<div class="swapMenu" role="menu" hidden>'+order.map(n=>'<button type="button" role="menuitem" class="swapItem ag'+n+(n===i?' on':'')+'" data-act="swap-go" data-v="'+n+'" style="--tint:'+colors[n]+';--tone:'+themes[n]+'">'+face(n,30)+'<span><b>'+titles[n]+'</b><small>'+names[n]+'</small></span>'+(n===i?icon('check',16):'')+'</button>').join('')+'</div></div>'+'</div>'+
   // A capa do assistente acompanha todas as abas da área.
   '<section class="workHero"><div><b>'+names[i]+(i===3?badge:'')+'</b><h1>'+titles[i]+'</h1><p>'+esc(m.summary())+'</p>'+btn('chat',i,icon('chat',17)+'Falar com '+names[i],'primary')+'</div>'+Desk.art(i)+'<aside>'+face(i,162)+icon('spark',36)+Desk.prop(i)+'</aside></section>'+
   nav(m,i)+(m.before?.(tab)||'')+'<div class="workGrid">'+
   sectionContent(m)+'<!--end-period-->'+
   // Depois do conteúdo da área: progresso, extrato (Nico) e arquivos.
   (tab===0&&m.tool.tab!==tab&&typeof Goals!=='undefined'?Goals.panel(i):'')+(i===1&&tab===0&&m.tool.tab!==tab&&typeof Statement!=='undefined'?Statement.panel():'')+(i===3&&tab===0&&typeof Team!=='undefined'?Team.panel():'')+(i!==4&&tab===(i===0?7:0)&&m.tool.tab!==tab&&typeof Files!=='undefined'?Files.panel(i):'')+'</div></div>'
 }
 // Seletor de assistente com o visual da Unyo (no lugar do menu do sistema).
 function toggleMenu(show){
  const menu=$('.swapMenu'),button=$('.swapBtn')
  if(!menu||!button)return
  button.setAttribute('aria-expanded',String(show))
  for(const a of menu.getAnimations())a.cancel()
  menu.hidden=false
  const source=button.getBoundingClientRect()
  if(show){
   const bottom=document.querySelector('nav')?.getBoundingClientRect()
   const edge=bottom&&bottom.top>source.bottom?Math.min(innerHeight,bottom.top):innerHeight
   menu.style.maxHeight=Math.max(112,Math.min(470,edge-source.bottom-20))+'px'
  }
  const panel=menu.getBoundingClientRect()
  menu.style.transformOrigin=Math.max(18,Math.min(panel.width-18,source.left+source.width/2-panel.left))+'px top'
  if(show){
   const active=menu.querySelector('.on')
   menu.scrollTop=active?active.offsetTop-(menu.clientHeight-active.offsetHeight)/2:0
  }
  if(Motion.reduced()){menu.hidden=!show;return}
  const motion=menu.animate([{transform:'scale(.68,.18)',opacity:0},{transform:'scale(1)',opacity:1}],
   {direction:show?'normal':'reverse',duration:show?340:240,easing:'cubic-bezier(.2,.8,.2,1)'})
  motion.onfinish=()=>{if(button.getAttribute('aria-expanded')==='false')menu.hidden=true}
 }
 document.addEventListener('click',e=>{
  const menu=$('.swapMenu'),button=e.target.closest('[data-act="swap-open"]'),item=e.target.closest('[data-act="swap-go"]')
  if(item){const n=+item.dataset.v;if(n!==current)open(n);else toggleMenu(false);return}
  if(button){toggleMenu(button.getAttribute('aria-expanded')!=='true');return}
  if(menu&&!menu.hidden&&!e.target.closest('.swapMenu'))toggleMenu(false)
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dlg.open&&$('.swapMenu:not([hidden])')){toggleMenu(false);$('.swapBtn').focus()}
 })
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b)return
  if(b.dataset.act==='area')open(+b.dataset.v)
  else run(b.dataset.act,b.dataset.v)
 })
 function response(agent,text,destination=agent){
  return [{agent,text,workspace:destination,ts:Date.now(),local:true}]
 }
 function interpretArea(text,i){
  const q=plain(text).replace(/^(juno|vivi|nico|lume|sol|pipa|zuri)[, ]+/,'')
  for(const j of new Set([i,...order])){
   const tool=modules[j].tool
   if(tool.match.test(q))return [{agent:j,text:tool.describe(),tool:j,ts:Date.now(),local:true}]
  }
  for(const j of new Set([i,...order])){
   const answer=modules[j].query?.(q,text)
   if(answer)return answer
  }
 }
 return {addTool,select,refreshPeriod,get tab(){return tab},register,on,run,link,launch,panel,row,line,value,meter,short,decimal,moneyField,dateField,plain,option,check,form,change,remove,drop,open,leave,restore,teamPage,response,interpretArea,modules,titles,get index(){return current}}
})()
Desk.buttons=(...items)=>'<div class="workBtns">'+items.join('')+'</div>'
Desk.banner=(title,number,text,extra='')=>'<div class="workBanner"><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong>'+Desk.line(text)+extra+'</div>'
Desk.stats=(...pairs)=>'<div class="workScale">'+pairs.map(([k,v])=>'<div>'+esc(k)+'<b>'+esc(v)+'</b></div>').join('')+'</div>'
Desk.bars=(items,color,maxValue=Math.max(1,...items.map(x=>+x.val||0)))=>'<div class="trendBars" style="--bar:'+color+'">'+items.map(x=>'<div><b>'+(x.val==null?'–':localNum(x.val))+'</b><span><i style="height:'+Math.min(100,100*(x.val||0)/maxValue)+'%"></i></span>'+esc(x.label)+'</div>').join('')+'</div>'
// Independent line drawings follow the mascot without intercepting touch events.
// Dois períodos idênticos mantêm os reflexos contínuos na emenda da onda.
Desk.sea=()=>['far','near'].map(layer=>
 '<svg aria-hidden="true" class="tide '+layer+'" viewBox="0 0 360 60" preserveAspectRatio="none"><path d="M0 18 C30 8 60 8 90 18 S150 28 180 18 S240 8 270 18 S330 28 360 18 V62 H0 Z"/>'+
 (layer==='near'?'<g class="seaLight" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round">'+[0,180].map(x=>'<g transform="translate('+x+' 0)"><path d="M17 22Q33 17 49 18M53 18l4 .3"/><path d="M105 35q14 4 25 3m6 0h3"/></g>').join('')+'</g>':'')+'</svg>'
).join('')
Desk.art=i=>{
 if(i===5)return Desk.sea()
 if(i!==3)return ''
 return '<svg aria-hidden="true" viewBox="0 0 440 235" class="scenery" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M8 207L110 128L160 159L266 94L305 127L404 24M363 29L409 18L403 60"/><path d="M22 219L98 188L124 201L147 167L232 217L345 174L389 186L434 126" stroke-dasharray="4 12"/><circle cx="110" cy="128" r="10" fill="white"/><circle cx="305" cy="127" r="10" fill="white"/></svg>'
}
// Objetos junto ao personagem, no mesmo sistema de coordenadas em telas pequenas e grandes.
Desk.prop=i=>{
 const pulse='M4 35H24L32 25L42 50L54 14L65 43L74 30L80 35H97'
 const props={
  0:'<path d="'+pulse+'" stroke="white" stroke-width="10"/><path d="'+pulse+'" stroke="#008a70"/><path class="ecg" d="'+pulse+'" stroke="#69ffd0" pathLength="1" stroke-dasharray=".17 1" stroke-dashoffset=".17"/>',
  1:'<path d="M9 34Q9 26 16 25L77 15Q82 15 82 21V45H9Z" fill="#99c2ff"/>'+
   '<g class="coin" stroke="#9c5808"><circle cx="49" cy="15" r="13" fill="#ffbd37"/><path d="M49 10v10" stroke-width="4"/></g>'+
   '<path class="pocket" fill="#fff" d="M9 33H84Q91 33 91 40V69Q91 76 84 76H16Q9 76 9 69Z"/><path d="M91 46H70Q61 46 61 54T70 62H91Z" fill="#9dc2ff"/><circle cx="71" cy="54" r="2" fill="currentColor"/>',
  2:'<circle cx="50" cy="40" r="36" fill="white"/><path d="M50 11v3m29 26h-3M50 69v-3M21 40h3"/><path class="hourHand" d="M50 40L36 32"/><path class="minuteHand" d="M50 40V17" stroke="#ff6728"/><circle cx="50" cy="40" r="3" fill="currentColor"/>',
  4:'<path fill="#ff9fc8" d="M4 16H96V72H4Z"/><path fill="white" d="M50 17Q31 5 8 10V62Q32 58 50 69Q68 58 92 62V10Q69 5 50 17ZM50 17V69"/><path d="M18 24l21 3M18 36l16 2M61 27l21-3M61 39l16-2" opacity=".45"/><path class="leaf" fill="#ffe5ef" d="M50 17Q70 2 91 8V60Q70 55 50 69Z"/>',
  6:'<path d="M12 20Q0 56 42 64T89 19" stroke="currentColor" opacity=".4"/><path class="relay" d="M12 20Q0 56 42 64T89 19" pathLength="1" stroke-dasharray=".2 1" stroke-dashoffset=".2"/><g stroke="white" stroke-width="3"><circle cx="12" cy="20" r="9" fill="#00af90"/><circle cx="48" cy="65" r="9" fill="#2864fa"/><circle cx="89" cy="19" r="9" fill="#ef3885"/></g>'
 }
 return props[i]?'<svg class="agentProp" viewBox="0 0 100 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.5">'+props[i]+'</svg>':''
}
Desk.artStat=(symbol,title,value,hint,extra='')=>'<div class="toolArt">'+icon(symbol,32)+'<small>'+esc(title)+'</small><strong>'+esc(value)+'</strong><p>'+esc(hint)+'</p>'+extra+'</div>'
Desk.week=d=>{
 const monday=shift(d,-((new Date(d+'T12:00').getDay()+6)%7))
 return Array.from({length:7},(_,i)=>shift(monday,i))
}
Desk.period=(act,label,canNext=true)=>'<div class="period">'+btn(act,-1,icon('left'),'','Anterior')+Desk.link(act,0,esc(label),'')+
 '<button type="button" data-act="'+act+'" data-v="1" aria-label="Próximo" '+(canNext?'':'disabled')+'>'+icon('right')+'</button></div>'
Desk.on('weekShift',v=>{
 const next=+v?shift(date,7*Number(v)):day()
 if(next<'1900-01-01'||next>'2200-12-31')return
 Continuity.changeDay(next)
})
Desk.weekHeader=(pastOnly=false)=>{
 const days=Desk.week(date)
 const label=days[0].slice(0,7)===days[6].slice(0,7)?String(+days[0].slice(-2))+' a '+fmt(days[6],{dateStyle:'medium'}):fmt(days[0],{dateStyle:'short'}).slice(0,5)+' – '+fmt(days[6],{dateStyle:'short'})
 return Desk.period('weekShift',label,!pastOnly||days[6]<day())
}
Desk.taskRow=(t,act='schedule')=>{
 const i=state.tasks.indexOf(t)
 return '<div class="toolTask"><button class="taskCheck" data-act="finishTask" data-v="'+i+'" aria-pressed="'+!!t.done+'" aria-label="'+esc((t.done?'Reabrir ':'Concluir ')+t.name)+'">'+
 icon(t.done?'check':'circle',19)+'</button>'+Desk.row(act,i,t.name,[Desk.short(t.date),t.time,t.duration+' min'].filter(Boolean).join(' · '))+'</div>'
}
