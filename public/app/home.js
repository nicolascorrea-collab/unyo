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
  if(hour>=19&&visible.includes('mood')&&health?.checkin!==false&&e.mood==null)return prompt(0,'Diário de hoje','Como foi seu dia?','diary',date)
  if(hour>=12&&hour<19&&visible.includes('water')&&health?.water!==false&&!(e.water>0))return prompt(0,'Água de hoje','Registrar o primeiro copo','sip',0)
  return ''
 }
 function quick(){
  const cup=typeof Tracker!=='undefined'?Tracker.cup():250
  const items=[['editT',-1,'circle','Tarefa','#a13a11'],['editH',-1,'heart','Hábito','#036853'],['editM',-1,'wallet','Gasto','#204eb8'],['sip',cup,'water','+ Água','#2184e8'],['logSleep',0,'clock','Sono','#7655e0'],['stmt-pick',0,'download','Extrato','#204eb8'],['area',-1,'team','Equipe','#5634b5']]
  return '<div class="quickbar" role="toolbar" aria-label="Atalhos">'+items.map(([a,v,ic,l,c])=>btn(a,v,'<span class="qi" style="--c:'+c+'">'+icon(ic,20)+'</span>'+l,'qbtn')).join('')+'</div>'
 }
 // Humor: escolhe a carinha e confirma (ou cancela).
 const redrawMood=()=>{const el=document.querySelector('.t-mood');if(el)el.outerHTML=widget('mood',card('mood'))}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="quickMood"],[data-act="moodOk"],[data-act="moodCancel"]');if(!b)return
  if(date>day())return warn('Escolha hoje ou um dia anterior.')
  if(b.dataset.act==='quickMood'){moodDay=date;pendingMood=+b.dataset.v;redrawMood()}
  else if(b.dataset.act==='moodOk'&&pendingMood!=null)setMood(pendingMood)
  else{pendingMood=null;redrawMood()}})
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
   return tile(k,'#7655e0','Sono','clock',Tracker.dur(e.sleep).replace(' min','').replace(' h ','h'),e.bed?e.bed+' → '+e.wake:'Última noite',bar(e.sleep*100/8),sleepAct,date)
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
   return tile(k,'#036853','Humor','heart',pendingMood!=null?moods[pendingMood]+'?':e.mood!=null?moods[e.mood]:'—',pendingMood!=null?'Confirme para salvar':e.mood!=null?(date===day()?'Hoje':fmt(date,{dateStyle:'short'})):'Como foi seu dia?','<div class="tmoods">'+[0,1,2,3,4].map(i=>btn('quickMood',i,moodFace(i),'tmood'+(pick===i?' on':''),moods[i])).join('')+'</div>'+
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
   if(k==='money')data=state.money.filter(x=>x.date<=date).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>[x.name,money(x.amount)])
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
 function widget(k,html){
  const s=size(k)
  if(k==='mood'&&s==='1x1'&&date<=day()){
   const mood=entry().mood
   html=tile(k,'#036853','Humor','heart',['Muito mal','Mal','Ok','Bem','Ótimo'][mood]||'—','',btn('diary',date,'Registrar','tbtn'),'diary',date)
  }
  let out=html.replace('<section ','<section data-widget="'+k+'" data-size="'+s+'" ')
  if(s==='2x2')out=out.replace('</section>',detail(k)+'</section>')
  if(s==='2x1'&&!['tasks','habits','money','mood'].includes(k))out=out.replace('</section>','<aside aria-hidden="true">'+face(catalog[k].agent,70)+'</aside></section>')
  return out
 }
 let draft,chosen,drag
 const visible=()=>draft.order.filter(k=>draft.on.includes(k))
 const tint=k=>'--wash:'+colors[catalog[k].agent]+';--dye:'+themes[catalog[k].agent]
 function customize(){
  const h=conf()
  draft={order:h.order.slice(),on:h.on.slice(),sizes:{...h.sizes}}
  chosen=visible()[0]
  modal('Personalizar início','<div class="studio"><div class="layoutHead">'+btn('home-gallery',0,icon('plus',17)+'Adicionar','chip')+btn('home-reset',0,'Restaurar padrão','link')+'</div><p class="layoutHelp">Toque para ajustar ou arraste pela alça para mover.</p><div class="hlist" role="group" aria-label="Ordem dos widgets"></div></div><div class="inspector"></div><div class="gallery" hidden></div>')
  dlg.classList.add('homeStudio')
  refresh()
 }
 function refresh(reveal=false){
  const list=dlg.querySelector('.hlist'),keys=visible()
  const previous=dlg.querySelector('.formats')?.style.getPropertyValue('--choice')
  const old=new Map([...list.children].map(el=>[el.dataset.key,el.getBoundingClientRect()]))
  list.innerHTML=keys.map(k=>{
   const a=catalog[k]
   return '<div data-key="'+k+'" data-size="'+size(k,draft)+'" style="'+tint(k)+'" class="miniWidget'+(k===chosen?' chosen':'')+'">'+
    btn('home-choose',k,'<b>'+a.title+'</b><small>'+label(size(k,draft))+'</small>'+face(a.agent,44),'pickWidget','Ajustar '+a.title)+
    btn('home-grip',k,'<span aria-hidden="true"></span>','grip','Mover '+a.title)+'</div>'
  }).join('')||'<div class="blankGrid">'+face(6,60)+'<b>Escolha seu primeiro widget</b>'+btn('home-gallery',0,'Abrir galeria','chip')+'</div>'
  const i=keys.indexOf(chosen)
  dlg.querySelector('.inspector').innerHTML=(i<0?'':'<div class="layoutHead"><strong>'+catalog[chosen].title+'</strong><div class="moveTools">'+
    btn('home-up',chosen,icon('collapse',18),'','Mover para cima').replace('<button ',i?'<button ':'<button disabled ')+
    btn('home-down',chosen,icon('down',18),'','Mover para baixo').replace('<button ',i<keys.length-1?'<button ':'<button disabled ')+
    btn('home-remove',chosen,icon('trash',18),'','Remover do Início')+'</div></div>'+
    '<div class="formats">'+formats.map(s=>btn('home-size',s,'<i></i>'+label(s),'').replace('<button ','<button aria-pressed="'+(size(chosen,draft)===s)+'" ')).join('')+'</div>')+
    btn('home-save',0,'Salvar alterações','primary wide')
  const pill=dlg.querySelector('.formats')
  if(pill){
   const idx=String(formats.indexOf(size(chosen,draft)))
   pill.style.setProperty('--choice',previous||idx)
   if(previous&&previous!==idx){void pill.offsetWidth;pill.style.setProperty('--choice',idx)}
  }
  for(const el of list.children){
   const r=old.get(el.dataset.key),next=el.getBoundingClientRect()
   if(r&&!Motion.reduced()&&(r.x!==next.x||r.y!==next.y))el.animate([{transform:'translate('+(r.x-next.x)+'px,'+(r.y-next.y)+'px)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.76,.24,1)'})
  }
  if(reveal)list.querySelector('.chosen')?.scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})
 }
 function move(k,j){
  const keys=visible()
  keys.splice(keys.indexOf(k),1);keys.splice(j,0,k)
  draft.order=keys.concat(draft.order.filter(x=>!keys.includes(x)))
  chosen=k;refresh(true)
 }
 function gallery(){
  const box=dlg.querySelector('.gallery')
  box.hidden=false
  dlg.querySelector('.studio').hidden=dlg.querySelector('.inspector').hidden=true
  const keys=Object.keys(catalog).sort((a,b)=>Number(draft.on.includes(a))-Number(draft.on.includes(b)))
  box.innerHTML=btn('home-back',0,icon('left',16)+'Meus widgets','link')+'<h3>Galeria de widgets</h3><div class="deck">'+keys.map(k=>{
   const a=catalog[k]
   return btn('home-add',k,face(a.agent,74)+'<b>'+a.title+'</b><span>'+a.hint+'</span><strong>'+icon(draft.on.includes(k)?'edit':'plus',16)+(draft.on.includes(k)?'Ajustar':'Adicionar')+'</strong>','deckCard').replace('<button ','<button style="'+tint(k)+'" ')
  }).join('')+'</div><div class="widgetIndex">'+keys.map(k=>btn('home-add',k,icon(catalog[k].symbol,17)+'<span>'+catalog[k].title+'</span>'+icon(draft.on.includes(k)?'check':'plus',17))).join('')+'</div>'
  const deck=box.querySelector('.deck')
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
  dlg.querySelector('.gallery').hidden=true
  dlg.querySelector('.studio').hidden=dlg.querySelector('.inspector').hidden=false
  refresh(true)
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="home-"]')
  if(!b||!dlg.classList.contains('homeStudio')||drag)return
  const k=b.dataset.v,i=visible().indexOf(k)
  switch(b.dataset.act){
   case 'home-back':return back()
   case 'home-gallery':return gallery()
   case 'home-add':
    if(!draft.on.includes(k)){draft.on.push(k);draft.order=[...draft.order.filter(x=>x!==k),k]}
    chosen=k;return back()
   case 'home-grip':case 'home-choose':chosen=k;break
   case 'home-size':draft.sizes[chosen]=k;break
   case 'home-up':case 'home-down':return move(k,i+(b.dataset.act==='home-up'?-1:1))
   case 'home-remove':{
    const el=dlg.querySelector('.miniWidget.chosen')
    if(el&&!Motion.reduced()){
     const box=el.getBoundingClientRect(),ghost=el.cloneNode(true)
     ghost.inert=true
     Object.assign(ghost.style,{position:'fixed',top:box.top+'px',left:box.left+'px',width:box.width+'px',height:box.height+'px',zIndex:5,overflow:'hidden'})
     dlg.append(ghost)
     ghost.animate([{opacity:1},{opacity:0,transform:'scale(.88,.1)'}],{duration:215,easing:'ease-in',fill:'forwards'}).finished.then(()=>ghost.remove())
    }
    draft.on=draft.on.filter(x=>x!==k)
    chosen=visible()[Math.min(i,visible().length-1)]
    refresh()
    return
   }
   case 'home-reset':
    if(b.dataset.held){delete b.dataset.held;return}
    if(!b.dataset.armed){
     b.dataset.armed='1';b.textContent='Confirmar padrão?'
     setTimeout(()=>{delete b.dataset.armed;b.textContent='Restaurar padrão'},3500)
     return
    }
    resetLayout();return
   case 'home-save':{
    const previous=state.home
    state.home={...previous,...draft}
    if(!save()){state.home=previous;return}
    dlg.close();render(false);note('Início personalizado',null,'success','check');return
   }
  }
  refresh(true)
 })
 function resetLayout(){
  draft={on:DEFAULT.slice(),order:ALL.map(x=>x[0]),sizes:{}};chosen=draft.on[0];refresh(true)
 }
 document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-act="home-reset"]')
  if(!b||!e.isPrimary||e.button!==0)return
  delete b.dataset.held
  b.setPointerCapture(e.pointerId)
  b.classList.add('holding')
  const id=setTimeout(()=>{
   if(!b.isConnected||!dlg.open)return
   b.dataset.held=1;b.textContent='Padrão restaurado';resetLayout()
   setTimeout(()=>{b.textContent='Restaurar padrão';delete b.dataset.held},1200)
  },780)
  function stop(){
   clearTimeout(id);b.classList.remove('holding')
   b.removeEventListener('lostpointercapture',stop)
  }
  b.addEventListener('lostpointercapture',stop)
 })
 // A alça captura só o gesto de mover. Fora dela, o painel rola normalmente.
 document.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.miniWidget .grip')
  if(!handle||drag||!e.isPrimary||e.button!==0)return
  const el=handle.parentElement,list=el.parentElement,scroller=dlg.querySelector('.studio')
  const start=el.getBoundingClientRect(),top=scroller.scrollTop
  handle.setPointerCapture(e.pointerId)
  drag={el}
  let x=e.clientX,y=e.clientY,frame,target,active=false,stamp=e.timeStamp,tilt=0
  function tick(){
   if(!el.isConnected||!dlg.open)return stop()
   const bounds=scroller.getBoundingClientRect()
   const speed=y<bounds.top+32?-7:y>bounds.bottom-32?7:0
   scroller.scrollTop+=speed
   if(!Motion.reduced()){el.style.setProperty('--tilt',tilt+'deg');tilt*=.92}
   el.style.translate=(x-e.clientX)+'px '+(y-e.clientY+scroller.scrollTop-top)+'px'
   const next=[...list.children].find(c=>{
    const r=c===el?{left:start.left,right:start.right,top:start.top+top-scroller.scrollTop,bottom:start.bottom+top-scroller.scrollTop}:c.getBoundingClientRect()
    return x>=r.left-5&&x<=r.right+5&&y>=r.top-5&&y<=r.bottom+5
   })
   if(next&&target!==next){
    target?.classList.remove('dropHere')
    target=next;target.classList.add('dropHere')
   }
   frame=requestAnimationFrame(tick)
  }
  function track(event){
   tilt=Math.max(-7,Math.min(7,(event.clientX-x)*5/Math.max(5,event.timeStamp-stamp)))
   stamp=event.timeStamp
   x=event.clientX;y=event.clientY
   if(!active&&Math.hypot(x-e.clientX,y-e.clientY)>5){
    active=true;el.classList.add('lifted');tick()
   }
  }
  function stop(event){
   cancelAnimationFrame(frame)
   handle.removeEventListener('pointermove',track)
   for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(type,stop)
   target?.classList.remove('dropHere')
   el.classList.remove('lifted');el.style.translate=''
   drag=null
   if(active&&event?.type==='pointerup'&&target)move(el.dataset.key,visible().indexOf(target.dataset.key))
  }
  handle.addEventListener('pointermove',track)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,stop)
 })
 return {order,card,widget,customize,quick,focus,upcoming}
})()
