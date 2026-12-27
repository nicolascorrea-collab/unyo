// Cartões do Início: além de Tarefas, Hábitos e Saldo, mostra água, sono, gastos, metas, humor e peso.
// A pessoa escolhe quais aparecem e em que ordem em "Personalizar início".
const Home=(()=>{
 const themes=['#036853','#204eb8','#a13a11','#6535be','#af225a','#875100','#5634b5']
 const ALL=[
  ['tasks','Tarefas','circle'],['water','Água','water'],['sleep','Sono','clock'],['habits','Hábitos','heart'],
  ['money','Saldo','wallet'],['spend','Gastos do mês','wallet'],['goals','Metas','spark'],['mood','Humor','heart'],['weight','Peso','activity']]
 const DEFAULT=['tasks','water','sleep','habits','money','spend','goals','mood']
 const conf=()=>{const h=state.home??={};h.order??=ALL.map(a=>a[0]);h.on??=DEFAULT.slice();for(const [k] of ALL)if(!h.order.includes(k))h.order.push(k);return h}
 const order=()=>{const h=conf();return h.order.filter(k=>ALL.some(a=>a[0]===k)&&h.on.includes(k))}
 const entry=()=>state.diary?.[date]||{}
 const tile=(k,tone,title,ic,value,sub,extra='',act='',v='')=>'<section class="metric tile t-'+k+'" style="--tone:'+tone+'">'+
  (act?btn(act,v,'<span class="tlabel">'+icon(ic,17)+title+'</span><strong>'+value+'</strong><span class="hint">'+sub+'</span>','tmain'):'<div class="tmain"><span class="tlabel">'+icon(ic,17)+title+'</span><strong>'+value+'</strong><span class="hint">'+sub+'</span></div>')+extra+'</section>'
 const bar=(p,color)=>'<div class="tbar"><i style="width:'+Math.max(0,Math.min(100,p))+'%;'+(color?'background:'+color:'')+'"></i></div>'
 const moodFace=i=>{const y=[21,26,32,40,46][i];return '<svg aria-hidden="true" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="'+['#f49187','#ffb580','#ffda6d','#8dddd4','#49d09a'][i]+'"/><path d="M17 17v4 M33 17v4 M15 31Q25 '+y+' 35 31" stroke="#272531" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>'}
 // Humor com um toque: grava o dia sem abrir o formulário.
 let pendingMood=null,moodDay
 function setMood(i){const undo=checkpoint(["diary"]);state.diary??={};const d=state.diary[date]??={};delete d.sample;d.mood=i;pendingMood=null;if(save()){render(false);note('Humor · '+['Muito mal','Mal','Ok','Bem','Ótimo'][i],undo)}}
 // Atalhos do topo do Início.
 function upcoming(now=new Date()){
  if(date!==day()||!order().includes('tasks'))return
  const minute=now.getHours()*60+now.getMinutes()
  return tasks().find(t=>{
   if(t.done||!t.time)return false
   const [h,m]=t.time.split(':').map(Number),gap=h*60+m-minute
   return gap>=0&&gap<=90
  })
 }
 function focus(now=new Date(),next=upcoming(now)){
  if(date!==day())return ''
  const visible=order(),e=entry(),hour=now.getHours()
  const prompt=(agent,label,title,act,v)=>btn(act,v,face(agent,38)+'<span><small>'+esc(label)+'</small><b>'+esc(title)+'</b></span>'+icon('right',17),'dayFocus')
  if(next)return prompt(2,'Próxima tarefa · '+next.time,next.name,'editT',state.tasks.indexOf(next))
  const health=state.profile?.health
  if(hour>=5&&hour<12&&visible.includes('sleep')&&e.sleep==null)return prompt(0,'Sono da noite passada','Como você dormiu?','logSleep',date)
  const close=typeof DayClose!=='undefined'&&DayClose.invite(now);if(close&&close.d===day())return prompt(6,close.label,close.title,'dayClose',close.d)
  if(hour>=12&&hour<19&&visible.includes('water')&&health?.water!==false&&!(e.water>0))return prompt(0,'Água de hoje','Registrar o primeiro copo','sip',0)
  if(close)return prompt(6,close.label,close.title,'dayClose',close.d)
  return ''
 }
 function quick(){
  const cup=typeof Tracker!=='undefined'?Tracker.cup():250
  const items=[['dayClose','','spark','Meu dia','#5634b5'],['editT',-1,'circle','Tarefa','#a13a11'],['editH',-1,'heart','Hábito','#036853'],['editM',-1,'wallet','Gasto','#204eb8'],['sip',cup,'water','+ Água','#2184e8'],['logSleep',0,'clock','Sono','#7655e0'],['stmt-pick',0,'download','Extrato','#204eb8'],['area',-1,'team','Equipe','#5634b5']]
  return '<div class="quickbar" role="toolbar" aria-label="Atalhos">'+items.map(([a,v,ic,l,c])=>btn(a,v,'<span class="qi" style="--c:'+c+'">'+icon(ic,20)+'</span>'+l,'qbtn')).join('')+'</div>'
 }
 // Humor: escolhe a carinha e confirma (ou cancela).
 function redrawMood(){
  const el=main.querySelector('.t-mood')
  if(!el)return
  const template=document.createElement('template')
  template.innerHTML=widget('mood',card('mood'))
  Continuity.patch(el,template.content.firstElementChild,1)
 }
 function moodMotion(previous,hadActions){
  const tile=main.querySelector('.t-mood')
  if(!tile||Motion.reduced())return
  const face=tile.querySelector('.tmood.on svg')
  const actions=tile.querySelector('.tconfirm')
  const options={duration:340,easing:'cubic-bezier(.2,.8,.2,1)'}
  const delta=previous-tile.offsetHeight
  if(delta){
   if(delta<0)tile.animate([{clipPath:'inset(0 0 '+(-delta)+'px round 22px)'},{clipPath:'inset(0 0 0px round 22px)'}],{...options,id:'moodReveal'})
   const row=tile.getBoundingClientRect().bottom
   for(const el of [...tile.parentElement.children,...main.children]){
    if(el.getBoundingClientRect().top>=row-1)el.animate([{translate:'0 '+delta+'px'},{translate:'0 0'}],{...options,id:'moodSpace'})
   }
  }
  if(actions&&!hadActions)Continuity.enter(actions,0,8,'moodActions')
  Continuity.enter(tile.querySelector('.tmain strong'),0,4,'moodLabel')
  if(face){
   face.getAnimations().filter(a=>a.id==='moodPick').forEach(a=>a.cancel())
   face.animate([{scale:'.92 .86'},{scale:'1.08',translate:'0 -4px',rotate:'-6deg',offset:.46},
    {scale:'1',translate:'0 0',rotate:'0deg'}],{id:'moodPick',duration:420,easing:'ease-in-out'})
  }
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="quickMood"],[data-act="moodOk"],[data-act="moodCancel"]');if(!b)return
  if(date>day())return warn('Escolha hoje ou um dia anterior.')
  const tile=b.closest('.t-mood'),height=tile?.offsetHeight,hadActions=!!tile?.querySelector('.tconfirm')
  if(b.dataset.act==='quickMood'){moodDay=date;pendingMood=+b.dataset.v;redrawMood()}
  else if(b.dataset.act==='moodOk'&&pendingMood!=null)setMood(pendingMood)
  else{pendingMood=null;redrawMood()}
  if(tile)moodMotion(height,hadActions)
 })
 function card(k){
  if(moodDay!==date)pendingMood=null
  const e=entry(),h={...(state.profile?.health||{}),goal:state.profile?.health?.goal||2000}
  const waterAct=date===day()?'sip':'diary',sleepAct=date===day()?'logSleep':'diary'
  if(date>day()&&['water','sleep','mood'].includes(k)){
   const a=ALL.find(a=>a[0]===k)
   return tile(k,'#7655e0',a[1],a[2],'—','Disponível no dia escolhido')
  }
  if(k==='water'){
   const w=e.water||0,cup=typeof Tracker!=='undefined'?Tracker.cup():250
   return tile(k,'#2184e8','Água','water',Setup.liters(w).replace(' L','')+'<small> de '+Setup.liters(h.goal)+'</small>',w>=h.goal?'Meta cumprida!':'Faltam '+Setup.liters(h.goal-w),bar(w*100/h.goal)+btn(waterAct,date===day()?0:date,icon('plus',15)+'Registrar','tbtn'),waterAct,date===day()?0:date)
  }
  if(k==='sleep'){
   if(e.sleep==null)return tile(k,'#7655e0','Sono','clock','—','Como você dormiu?',btn(sleepAct,date,'Registrar','tbtn'))
   return tile(k,'#7655e0','Sono','clock',Tracker.dur(e.sleep).replace(' min','').replace(' h ','h'),e.bed?e.bed+' → '+e.wake:'Última noite',bar(e.sleep*100/Care.sleepGoal()),sleepAct,date)
  }
  if(k==='spend'){
   const m=date.slice(0,7),spent=Math.max(0,-spendingItems(m,date).filter(x=>x.amount<0).reduce((s,x)=>s+x.amount,0))
   const lim=state.profile?.finance?.limit?Math.round(state.profile.finance.limit*100):0
   return tile(k,'#204eb8','Gastos do mês','wallet',money(spent),lim?(spent>lim?'Passou '+money(spent-lim)+' do limite':'Limite '+money(lim)):'Defina um limite com o Nico',lim?bar(spent*100/lim,spent>lim?'#e0484f':''):'','area',1)
  }
  if(k==='goals'){
   const g=(state.goals||[]).filter(g=>g.current<g.target).sort((a,b)=>b.current/b.target-a.current/a.target)[0]
   if(!g)return tile(k,'#5634b5','Metas','spark','—',(state.goals||[]).length?'Todas concluídas!':'Crie uma meta em qualquer assistente','','area',state.goals?.length?state.goals[0].agent:1)
   const p=Math.round(g.current*100/g.target)
   return tile(k,themes[g.agent]||'#5634b5','Metas','spark',p+'%',esc(g.name),bar(p),'area',g.agent)
  }
  if(k==='mood'){
   const moods=['Muito mal','Mal','Ok','Bem','Ótimo']
   const pick=pendingMood??e.mood
   return tile(k,'#036853','Humor','heart',pendingMood!=null?moods[pendingMood]+'?':e.mood!=null?moods[e.mood]:'—',pendingMood!=null?'Confirme para salvar':e.mood!=null?(date===day()?'Hoje':fmt(date,{dateStyle:'short'})):'Como foi seu dia?','<div class="tmoods">'+[0,1,2,3,4].map(i=>btn('quickMood',i,moodFace(i),'tmood'+(pick===i?' on':''),moods[i]).replace('<button ','<button aria-pressed="'+(pick===i)+'" ')).join('')+'</div>'+
    (pendingMood!=null?'<div class="tconfirm">'+btn('moodOk',0,'Confirmar','tbtn primary')+btn('moodCancel',0,'Cancelar','tbtn')+'</div>':''))
  }
  if(k==='weight'){
   return tile(k,'#036853','Peso','activity',h.weight?String(h.weight).replace('.',',')+'<small> kg</small>':'—','Atualize quando quiser','','setupHealth',0)
  }
  return ''
 }
 // Grade e editor compartilham as mesmas chaves e tamanhos.
 const formats=['1x1','2x1','2x2']
 const catalog=Object.fromEntries(ALL.map(([key,title,symbol],j)=>[key,{title,symbol,agent:[2,0,0,0,1,1,6,0,0][j],hint:['Acompanhe as tarefas do dia.','Registre seus copos de água.','Veja a duração do último sono.','Confira sua semana de hábitos.','Consulte o saldo e o extrato.','Acompanhe seu limite mensal.','Siga o progresso das suas metas.','Registre como foi seu dia.','Veja seu último peso informado.'][j]}]))
 const size=(k,h=conf())=>formats.includes(h.sizes?.[k])?h.sizes[k]:['tasks','habits','money','mood'].includes(k)?'2x1':'1x1'
 const label=s=>s.replace('x','×')
 function detail(k){
  if(['tasks','habits','goals','money','spend'].includes(k)){
   let data
   if(k==='tasks')data=tasks().map(x=>[x.name,x.done?'Concluída':x.time||'Pendente'])
   if(k==='habits')data=state.habits.filter(x=>dueOn(x,date)).map(x=>[x.name,x.days.includes(date)?'Feito':'Pendente'])
   if(k==='goals')data=(state.goals||[]).map(x=>[x.name,Goals.pct(x.current,x.target)+'%'])
   if(k==='money')data=state.money.filter(x=>paidOn(x)<=date).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>[x.name,money(x.amount)])
   if(k==='spend'){
    const by=new Map()
    for(const x of spendingItems(date.slice(0,7),date))if(x.amount<0)by.set(x.category||'Outros',(by.get(x.category||'Outros')||0)-x.amount)
    data=[...by].sort((a,b)=>b[1]-a[1]).map(([name,n])=>[name,money(n)])
   }
   return data.length?'<div class="widgetLines">'+data.slice(0,3).map(([name,value])=>'<div><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>').join('')+'</div>':emptyDetail(k)
  }
  if(k==='weight')return emptyDetail(k)
  const week=Array.from({length:7},(_,j)=>shift(date,j-6))
  const values=week.map(d=>state.diary?.[d]?.[k])
  const max=Math.max(1,...values.filter(n=>n!=null))
  return '<div class="widgetWeek">'+week.map((d,i)=>{
   const n=values[i],v=n==null?'—':k==='mood'?moodFace(n):k==='water'?Setup.liters(n):n.toLocaleString('pt-BR')+' h'
   return '<div><small>'+v+'</small><i style="height:'+(n==null?0:Math.max(3,(k==='mood'?(n+1)/5:n/max)*50))+'px"></i><small>'+fmt(d,{weekday:'short'}).replace('.','')+'</small></div>'
  }).join('')+'</div>'
 }
 function emptyDetail(k){return '<div class="widgetEmpty">'+face(catalog[k].agent,64)+'<span>'+catalog[k].hint+'</span></div>'}
 function widget(k,html,h){
  const s=size(k,h)
  if(k==='mood'&&s==='1x1'&&date<=day()){
   const mood=entry().mood
   html=tile(k,'#036853','Humor','heart',['Muito mal','Mal','Ok','Bem','Ótimo'][mood]||'—','',btn('diary',date,'Registrar','tbtn'),'diary',date)
  }
  let out=html.replace('<section ','<section data-widget="'+k+'" data-size="'+s+'" ')
  if(s==='2x2')out=out.replace('</section>',detail(k)+'</section>')
  if(s==='2x1'&&!['tasks','habits','money','mood'].includes(k))out=out.replace('</section>','<aside aria-hidden="true">'+face(catalog[k].agent,70)+'</aside></section>')
  return out
 }
 let draft,chosen,drag,grid,dock,group,library,fromProfile,observer
 const visible=()=>draft.order.filter(k=>draft.on.includes(k))
 const tint=k=>'--wash:'+colors[library[k].agent]+';--dye:'+themes[library[k].agent]
 function customize(key,scope){
  if(dock)return
  fromProfile=dlg.open&&dlg.classList.contains('profileSheet')
  dlg.close()
  if(!scope&&view!==0)go(0)
  group=scope
  library=scope?.catalog||catalog
  grid=main.querySelector(scope?'.gwgrid':'.stats.home')
  if(!grid)return
  const h=scope?.layout||conf()
  draft={order:h.order.slice(),on:h.on.slice(),sizes:{...h.sizes}}
  chosen=visible().includes(key)?key:visible()[0]
  grid.classList.add('hlist')
  dock=document.createElement('div')
  dock.className='layoutDock'
  dock.innerHTML='<div class="editBar">'+btn('home-cancel',0,'Cancelar','link')+btn('home-gallery',0,icon('plus',16)+'Adicionar','soft')+btn('home-save',0,icon('check',16)+'Concluir','primary')+'</div><div class="inspector"></div><div class="gallery" hidden></div>'
  document.body.append(dock)
  document.body.classList.add('arranging')
  for(let el=grid;el!==document.body;el=el.parentElement){
   for(const node of el.parentElement.children){
    if(node===el||node===dock||node.inert||node.matches('script,dialog'))continue
    node.inert=true;node.dataset.layoutInert=''
   }
  }
  refresh(!key)
  observer=new MutationObserver(()=>{
   if(!dock||!grid.isConnected){observer.disconnect();if(dock)finish(false,false)}
  })
  observer.observe(main,{childList:true,subtree:true})
 }
 function finish(commit,paint=true){
  if(!dock)return
  if(commit){
   const prop=group?'dashboards':'home',before=state[prop]
   if(group)state.dashboards={...before,[group.kind]:draft.auto?undefined:draft}
   else state.home={...before,...draft}
   if(!save()){state[prop]=before;return}
  }
  observer.disconnect()
  dock.remove();dock=null
  document.body.classList.remove('arranging')
  for(const el of document.querySelectorAll('[data-layout-inert]')){el.inert=false;delete el.dataset.layoutInert}
  if(!paint)return
  render(false)
  if(commit)note('Organização salva',null,'success','check')
  else if(fromProfile)profile()
 }
 function positions(list){
  return new Map([...list.children].map(el=>[el.dataset.key,el.getBoundingClientRect()]))
 }
 function settle(old,skip){
  if(Motion.reduced())return
  for(const el of grid.children){
   if(el===skip)continue
   const r=old.get(el.dataset.key)
   if(!r)continue
   el.getAnimations().filter(a=>a.id==='layoutMove').forEach(a=>a.cancel())
   const next=el.getBoundingClientRect()
   if(!next.width||!next.height||Math.max(...['x','y','height','width'].map(k=>Math.abs(next[k]-r[k])))<2)continue
   el.animate([{transform:'translate('+(r.x-next.x)+'px,'+(r.y-next.y)+'px) scale('+r.width/next.width+','+r.height/next.height+')',transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{id:'layoutMove',duration:320,easing:'cubic-bezier(.2,.76,.24,1)'})
  }
 }
 function refresh(reveal=false){
  const keys=visible(),old=positions(grid)
  grid.innerHTML=group?group.cards(draft):stats(Home.upcoming(),draft)
  for(const el of grid.children){
   const k=el.dataset.widget,a=library[k]
   el.dataset.key=k
   el.classList.add('miniWidget')
   for(const child of el.children)child.inert=true
   el.insertAdjacentHTML('beforeend',btn('home-choose',k,'','pickWidget','Ajustar '+a.title)+
    btn('home-remove',k,'−','takeOff','Remover '+a.title)+
    btn('home-grip',k,'<span aria-hidden="true"></span>','grip','Mover '+a.title)+
    btn('home-cycle',k,'','corner','Mudar tamanho de '+a.title))
  }
  if(!keys.length)grid.innerHTML='<div class="blankGrid">'+face(6,60)+btn('home-gallery',0,'Adicionar widget','chip')+'</div>'
  inspect()
  settle(old)
  const selected=grid.querySelector('.chosen')||grid
  const r=selected.getBoundingClientRect()
  if(reveal||r.top<70||r.bottom>innerHeight-148)selected.scrollIntoView({block:'center',behavior:Motion.reduced()?'instant':'smooth'})
 }
 function inspect(){
  const keys=visible(),previous=dock.querySelector('.formats')?.style.getPropertyValue('--choice')
  for(const el of grid.children)el.classList.toggle('chosen',el.dataset.key===chosen)
  const i=keys.indexOf(chosen)
  dock.querySelector('.inspector').classList.remove('resetReady')
  dock.querySelector('.inspector').innerHTML=(i<0?'':'<div class="layoutHead"><strong>'+library[chosen].title+'</strong><div class="moveTools">'+
    btn('home-up',chosen,icon('collapse',18),'','Mover para cima').replace('<button ',i?'<button ':'<button disabled ')+
    btn('home-down',chosen,icon('down',18),'','Mover para baixo').replace('<button ',i<keys.length-1?'<button ':'<button disabled ')+
    btn('home-reset',0,'Restaurar','link')+'</div></div>'+
    '<div class="formats">'+formats.map(s=>btn('home-size',s,'<i></i>'+label(s),'').replace('<button ','<button aria-pressed="'+(size(chosen,draft)===s)+'" ')).join('')+'</div>')+
    (i<0?btn('home-reset',0,'Restaurar padrão','link'):'')
  const pill=dock.querySelector('.formats')
  if(pill){
   const idx=String(formats.indexOf(size(chosen,draft)))
   pill.style.setProperty('--choice',previous||idx)
   if(previous&&previous!==idx){void pill.offsetWidth;pill.style.setProperty('--choice',idx)}
  }
 }
 function move(k,j){
  const keys=visible()
  keys.splice(keys.indexOf(k),1);keys.splice(j,0,k)
  draft.order=keys.concat(draft.order.filter(x=>!keys.includes(x)))
  chosen=k;refresh(true)
 }
 function gallery(){
  const box=dock.querySelector('.gallery')
  box.hidden=false
  dock.querySelector('.inspector').hidden=true
  dock.querySelector('.editBar [data-act=home-gallery]').hidden=true
  const keys=Object.keys(library).sort((a,b)=>Number(draft.on.includes(a))-Number(draft.on.includes(b)))
  box.innerHTML=btn('home-back',0,icon('left',16)+'Meus widgets','link')+'<h3>Galeria de widgets</h3><div class="deck">'+keys.map(k=>{
   const a=library[k]
   return btn('home-add',k,face(a.agent,74)+'<b>'+a.title+'</b><span>'+a.hint+'</span><strong>'+icon(draft.on.includes(k)?'edit':'plus',16)+(draft.on.includes(k)?'Ajustar':'Adicionar')+'</strong>','deckCard').replace('<button ','<button style="'+tint(k)+'" ')
  }).join('')+'</div><div class="widgetIndex">'+keys.map(k=>btn('home-add',k,icon(library[k].symbol,17)+'<span>'+library[k].title+'</span>'+icon(draft.on.includes(k)?'check':'plus',17))).join('')+'</div>'
  const deck=box.querySelector('.deck')
  Motion.softEdges(deck)
  function depth(){
   if(Motion.reduced())return
   const center=deck.scrollLeft+deck.clientWidth/2
   for(const c of deck.children){
    const d=Math.max(-1,Math.min(1,(c.offsetLeft+c.offsetWidth/2-center)/c.offsetWidth))
    c.style.transform='perspective(640px) rotateY('+(-24*d)+'deg) scale('+(1-.12*Math.abs(d))+')'
   }
  }
  deck.onscroll=depth;depth()
 }
 function back(){
  dock.querySelector('.gallery').hidden=true
  dock.querySelector('.inspector').hidden=false
  dock.querySelector('.editBar [data-act=home-gallery]').hidden=false
  refresh(true)
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="home-"]')
  if(!b||!dock||drag)return
  const k=b.dataset.v,i=visible().indexOf(k)
  if(['home-add','home-size','home-cycle','home-up','home-down','home-remove'].includes(b.dataset.act))draft.auto=false
  switch(b.dataset.act){
   case 'home-cancel':return finish(false)
   case 'home-cycle':chosen=k;draft.sizes[k]=formats[(formats.indexOf(size(k,draft))+1)%formats.length];break
   case 'home-back':return back()
   case 'home-gallery':return gallery()
   case 'home-add':
    if(!draft.on.includes(k)){draft.on.push(k);draft.order=[...draft.order.filter(x=>x!==k),k]}
    chosen=k;return back()
   case 'home-grip':case 'home-choose':chosen=k;return inspect()
   case 'home-size':draft.sizes[chosen]=k;break
   case 'home-up':case 'home-down':return move(k,i+(b.dataset.act==='home-up'?-1:1))
   case 'home-remove':{
    const el=b.closest('.miniWidget')
    if(el&&!Motion.reduced()){
     const box=el.getBoundingClientRect(),ghost=el.cloneNode(true)
     ghost.inert=true;ghost.removeAttribute("data-widget")
     Object.assign(ghost.style,{position:'fixed',top:box.top+'px',left:box.left+'px',width:box.width+'px',height:box.height+'px',zIndex:5,overflow:'hidden'})
     grid.after(ghost)
     ghost.animate([{opacity:1},{opacity:0,transform:'scale(.88,.1)'}],{duration:215,easing:'ease-in',fill:'forwards'}).finished.then(()=>ghost.remove())
    }
    const removed=visible().indexOf(k)
    draft.on=draft.on.filter(x=>x!==k)
    chosen=visible()[Math.min(removed,visible().length-1)]
    refresh()
    return
   }
   case 'home-reset':
    if(b.dataset.held){delete b.dataset.held;return}
    if(!b.dataset.armed){
     b.dataset.armed='1'
     const row=b.closest('.layoutHead')||b.parentElement
     const cancel=document.createElement('button')
     cancel.type='button';cancel.className='resetCancel';cancel.textContent='Cancelar'
     cancel.onclick=()=>inspect()
     b.before(cancel);b.textContent='Restaurar padrão'
     row.classList.add('resetReady')
     Continuity.enter(row,0,5,'resetPrompt')
     setTimeout(()=>{if(b.isConnected&&b.dataset.armed)inspect()},6000)
     return
    }
    resetLayout();return
   case 'home-save':return finish(true)
  }
  refresh()
 })
 function resetLayout(){
  draft=group?structuredClone(group.defaults):{on:DEFAULT.slice(),order:ALL.map(x=>x[0]),sizes:{}}
  chosen=draft.on[0];refresh(true)
 }
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-act="home-reset"]')
  if(!b||!e.isPrimary||e.button!==0)return
  delete b.dataset.held
  b.setPointerCapture(e.pointerId)
  b.classList.add('holding')
  const id=setTimeout(()=>{
   if(!b.isConnected||!dock)return
   b.dataset.held=1;b.textContent='Padrão restaurado';resetLayout()
   setTimeout(()=>{b.textContent='Restaurar';delete b.dataset.held},1200)
  },780)
  function stop(){
   clearTimeout(id);b.classList.remove('holding')
   b.removeEventListener('lostpointercapture',stop)
  }
  b.addEventListener('lostpointercapture',stop)
 })
 // Um toque comum continua abrindo o cartão. Uma rolagem cancela a espera.
 // O alvo do toque original pode sair do DOM ao abrir o editor.
 // Acompanhar esse alvo até o fim permite continuar arrastando com o mesmo dedo.
 function beginEdit(card){
  const kind=card.closest('.gwgrid')?.dataset.kind,key=card.dataset.widget
  if(!dock){
   if(kind)(kind==='family'?Family:Team).group.api.arrange(key)
   else customize(key)
  }
  return dock&&[...grid.children].find(c=>c.dataset.key===key)
 }
 document.addEventListener('touchstart',e=>{
  const target=e.target,card=target.closest('.stats.home [data-widget],.gwgrid [data-widget]')
  if(!card||e.touches.length!==1||dlg.open||drag||target.closest('.corner,.grip,.takeOff'))return
  if(dock&&!target.closest('.pickWidget'))return
  const start=e.touches[0]
  let gesture
  const timer=setTimeout(()=>{
   if(!card.isConnected||drag||dlg.open)return end()
   const item=beginEdit(card)
   if(!item)return end()
   gesture=lift(item,start,true)
   suppressUntil=performance.now()+600
  },dock?290:480)
  function move(ev){
   if(ev.touches.length!==1)return end()
   const point=ev.touches[0]
   if(!gesture){
    if(Math.hypot(point.clientX-start.clientX,point.clientY-start.clientY)>8)end()
    return
   }
   if(ev.cancelable)ev.preventDefault()
   gesture.track({clientX:point.clientX,clientY:point.clientY,timeStamp:ev.timeStamp})
  }
  function end(ev){
   clearTimeout(timer)
   target.removeEventListener('touchmove',move)
   target.removeEventListener('touchend',end)
   target.removeEventListener('touchcancel',end)
   if(gesture){
    if(ev?.cancelable)ev.preventDefault()
    gesture.stop({type:ev?.type==='touchend'?'pointerup':'pointercancel'})
   }
  }
  target.addEventListener('touchmove',move,{passive:false})
  target.addEventListener('touchend',end,{passive:false})
  target.addEventListener('touchcancel',end)
 },{capture:true,passive:true})
 let press,suppressUntil=0
 function cancelPress(){clearTimeout(press?.timer);press=null}
 document.addEventListener('pointerdown',e=>{
  cancelPress()
  if(!e.isPrimary||e.button!==0||dlg.open)return
  suppressUntil=0
  const card=e.target.closest('.stats.home [data-widget],.gwgrid [data-widget]')
  if(!card||e.pointerType==='touch'&&!e.target.closest('.grip,.corner'))return
  if(dock){
   if(e.target.closest('.corner'))resizeWidget(card,e)
   else if(e.target.closest('.grip,.pickWidget'))lift(card,e)
   return
  }
  press={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   if(!card.isConnected)return
   suppressUntil=performance.now()+600
   const item=beginEdit(card)
   if(item)lift(item,e,false,true)
   cancelPress()
  },480)}
 })
 document.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)cancelPress()},{passive:true})
 for(const name of ['pointerup','pointercancel','scroll'])document.addEventListener(name,cancelPress,{passive:true})
 document.addEventListener('contextmenu',e=>{if(e.target.closest('.stats.home [data-widget],.gwgrid [data-widget]'))e.preventDefault()})
 document.addEventListener('click',e=>{
  if(performance.now()<suppressUntil&&e.target.closest('.hlist')){e.preventDefault();e.stopImmediatePropagation();suppressUntil=0}
 },true)
 document.addEventListener('keydown',e=>{if(dock&&e.key==='Escape')finish(false)})
 function resizeWidget(el,e){
  if(drag)return
  const handle=e.target.closest('.corner'),k=el.dataset.key,initial=el.dataset.size
  const start=el.getBoundingClientRect(),right=el.offsetLeft>grid.clientWidth*.4
  const small=initial==='1x1',tall=initial==='2x2'
  const width=grid.clientWidth,unit=(width-18)/2
  let active=false,frame,dx=0,dy=0
  drag=el
  handle.setPointerCapture(e.pointerId)
  function paint(){
   frame=0
   if(!dock||!el.isConnected)return
   const threshold=Math.min(55,unit*.3)
   const narrow=small?Math.abs(dx)<threshold:dx < -threshold
   const high=tall?dy > -threshold:dy>threshold
   const next=narrow&&(!high||!small)?'1x1':high?'2x2':'2x1'
   if(next!==el.dataset.size){
    const old=positions(grid)
    el.dataset.size=next
    draft.sizes[k]=next
    inspect();settle(old,el)
   }
   const anchor=grid.getBoundingClientRect()
   const w=Math.min(width,Math.max(unit,start.width+(small?Math.abs(dx):dx)))
   const h=Math.max(96,Math.min(2*start.height,start.height+dy))
   const left=right?start.right-w:start.left
   el.style.translate=(left-anchor.left-el.offsetLeft)+'px '+(start.top-anchor.top-el.offsetTop)+'px'
   el.style.scale=(w/el.offsetWidth)+' '+(h/el.offsetHeight)
  }
  function move(ev){
   dx=ev.clientX-e.clientX;dy=ev.clientY-e.clientY
   if(!active){
    if(Math.hypot(dx,dy)<6)return
    active=true;chosen=k;inspect();el.classList.add('resizing')
    el.getAnimations().filter(a=>a.id==='layoutMove').forEach(a=>a.cancel())
   }
   if(!frame)frame=requestAnimationFrame(paint)
  }
  function stop(ev){
   handle.removeEventListener('pointermove',move)
   for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(type,stop)
   cancelAnimationFrame(frame);drag=null
   if(!active||!dock)return
   if(ev.type==='pointerup'){paint();draft.auto=false}
   else draft.sizes[k]=initial
   suppressUntil=performance.now()+320
   refresh()
  }
  handle.addEventListener('pointermove',move)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,stop)
 }
 function lift(el,e,touch=false,held=false){
  if(drag)return
  const handle=touch||held?grid:e.target.closest('button'),k=el.dataset.key
  const start=el.getBoundingClientRect(),saved=draft.order.slice()
  if(!touch)handle.setPointerCapture(e.pointerId)
  drag=el
  let x=e.clientX,y=e.clientY,frame,active=false,stamp=e.timeStamp||performance.now(),tilt=0,lastX=x,lastY=y,lastSwap=-Infinity
  function tick(){
   if(!el.isConnected||!dock)return stop()
   const speed=Math.max(-10,Math.min(10,y<90?(y-90)/7:y>innerHeight-135?(y-innerHeight+135)/7:0))
   if(speed&&moved)scrollBy({top:speed,behavior:'instant'})
   const base=grid.getBoundingClientRect()
   if(!Motion.reduced()){el.style.setProperty('--tilt',tilt+'deg');tilt*=.92}
   if(moved&&performance.now()-lastSwap>125&&(speed||Math.hypot(x-lastX,y-lastY)>12)){
    const target=[...grid.children].find(c=>{
     if(c===el)return false
     const left=base.left+c.offsetLeft,top=base.top+c.offsetTop
     return x>=left&&x<=left+c.offsetWidth&&y>=top&&y<=top+c.offsetHeight
    })
    if(target){
     const old=positions(grid),keys=visible(),idx=keys.indexOf(target.dataset.key)
     keys.splice(keys.indexOf(k),1);keys.splice(idx,0,k)
     draft.order=keys.concat(draft.order.filter(id=>!keys.includes(id)))
     draft.auto=false
     for(const c of grid.children)c.style.order=keys.indexOf(c.dataset.key)
     settle(old,el);lastX=x;lastY=y;lastSwap=performance.now()
    }
   }
   el.style.translate=(start.x+x-e.clientX-base.left-el.offsetLeft)+'px '+(start.y+y-e.clientY-base.top-el.offsetTop)+'px'
   frame=requestAnimationFrame(tick)
  }
  let moved=false,stopped=false
  function engage(){
   active=true;chosen=k;inspect();el.classList.add('lifted');tick()
  }
  function track(ev){
   tilt=Math.max(-6,Math.min(6,(ev.clientX-x)*5/Math.max(5,ev.timeStamp-stamp)))
   stamp=ev.timeStamp;x=ev.clientX;y=ev.clientY
   if(Math.hypot(x-e.clientX,y-e.clientY)>6)moved=true
   if(!active&&moved)engage()
  }
  function stop(ev){
   if(stopped)return
   stopped=true
   cancelAnimationFrame(frame)
   handle.removeEventListener('pointermove',track)
   for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(type,stop)
   drag=null
   if(!active||!dock)return
   if(ev?.type!=='pointerup')draft.order=saved
   suppressUntil=performance.now()+260
   const old=positions(grid),keys=visible()
   el.classList.remove('lifted')
   el.style.translate=''
   const nodes=[...grid.children].sort((a,b)=>keys.indexOf(a.dataset.key)-keys.indexOf(b.dataset.key))
   for(const c of nodes)c.style.order=''
   grid.append(...nodes);inspect();settle(old)
  }
  if(touch||held)engage()
  if(touch)return {track,stop}
  handle.addEventListener('pointermove',track)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,stop)
 }
 return {order,card,widget,customize,quick,focus,upcoming}
})()
