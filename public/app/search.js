// Busca local. A consulta e os resultados vivem apenas durante a busca.
const Search=(()=>{
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const tabs=['Tudo','Rotina','Finanças','Metas','Estudos','Conversas','Family','Business','Lazer']
 const short=d=>d===day()?'Hoje':d===shift(day(),1)?'Amanhã':d===shift(day(),-1)?'Ontem':d?fmt(d,{day:'numeric',month:'short'}):''
 const amounts=c=>state.hideMoney||c==null?'':[Math.abs(c)/100,(Math.abs(c)/100).toFixed(2).replace('.',','),money(Math.abs(c))].join(' ')
 function items(){
  const out=[]
  function add(tab,agent,kind,label,sub,act,v,extra='',date=''){
   const text=norm([label,kind,sub,extra,date,short(date),names[agent],tabs[tab]].join(' '))
   out.push({tab,agent,kind,label,sub,act,v,text,date})
  }
  const notes=x=>[x.notes,x.place,...(x.comments||[]).map(c=>c.text),...(x.chat||[]).map(c=>c.text)].join(' ')
  state.tasks.forEach((x,i)=>add(1,x.agent??2,'Tarefa',x.name,[short(x.date),x.time,x.done?'Feita':'Pendente'].filter(Boolean).join(' · '),'s-edit','tasks:'+i,notes(x),x.date))
  state.habits.forEach((x,i)=>add(1,x.agent??0,'Hábito',x.name,x.time||names[x.agent??0],'s-edit','habits:'+i,notes(x)))
  state.money.forEach((x,i)=>add(2,1,x.amount<0?'Gasto':'Entrada',x.name,[money(Math.abs(x.amount)),short(x.date),x.category].filter(Boolean).join(' · '),'s-edit','money:'+i,amounts(x.amount),x.date))
  ;(state.goals||[]).forEach(x=>add(3,x.agent??6,'Meta',x.name,names[x.agent],'goal-edit',x.id))
  ;(state.cards||[]).forEach((x,i)=>add(4,4,'Cartão',x.question,x.topic,'s-card',i,x.answer))
  ;(state.outings||[]).forEach(x=>add(8,5,x.standalone?'Conta dividida':'Roteiro',x.name,short(x.date),'s-trip',x.id,(x.members||[]).join(' ')+' '+(x.books||[]).map(b=>b.t+' '+b.code).join(' '),x.date))
  ;(state.shelf||[]).forEach(x=>add(8,5,'Lista',x.t,[{quero:'Quero',indo:'Curtindo',feito:'Já foi'}[x.st],x.by].filter(Boolean).join(' · '),'s-shelf',x.id,x.note||'',x.date))
  ;(state.moments||[]).forEach(x=>add(8,5,'Memória',x.t,short(x.date),'s-moment',x.id,(x.best||'')+' '+(x.who||''),x.date))
  for(const [key,log] of Object.entries(state.logs||{})){
   if(!names[key])continue
   log.forEach((m,i)=>{
    if(!m.text||m.private||m.crisis||m.agent===undefined)return
    add(5,+key,'Conversa',m.text,names[key],'s-chat',key+':'+i,'',m.ts?day(m.ts):'')
   })
  }
  function group(G,tab,map){
   const g=G?.data
   if(!g)return
   for(const [col,[section,kind,agent]] of Object.entries(map)){
    if(tab===7&&g.canMoney===false&&['cash','products','numbers','receivables'].includes(section))continue
    for(const x of g.payload?.[col]||[]){
     const date=x.date||x.at?.slice?.(0,10)||x.due||''
     const amount=tab===7&&g.canMoney===false?null:x.amount??x.price
     add(tab,agent,tabs[tab]+' · '+kind,x.name||x.text||'',amount!=null?money(Math.abs(amount)):short(date),'s-group',(tab===6?'family':'business')+':'+section,notes(x)+' '+amounts(amount)+' '+(x.cat||''),date)
    }
   }
  }
  group(Family.group,6,{tasks:['house','Tarefa',6],shop:['shop','Compra',1],expenses:['money','Gasto',1],incomes:['money','Entrada',1],bills:['money','Conta',1],goals:['goals','Meta',2],habits:['habits','Hábito',0],events:['agenda','Agenda',5],notes:['notes','Recado',6]})
  group(Team.group,7,{tasks:['tasks','Tarefa',2],deals:['deals','Oportunidade',6],clients:['clients','Cliente',5],receivables:['receivables','A receber',1],cash:['cash','Caixa',1],products:['products','Produto',4]})
  return out
 }
 const words=q=>norm(q).trim().split(/\s+/).filter(Boolean)
 function results(q,filter=0,data=items()){
  const terms=words(q)
  if(!terms.length&&!filter)return []
  return data.filter(x=>(!filter||x.tab===filter)&&terms.every(w=>x.text.includes(w))).sort((a,b)=>
   Number(norm(b.label).startsWith(terms[0]))-Number(norm(a.label).startsWith(terms[0]))||b.date.localeCompare(a.date))
 }
 function snippet(text,q){
  const raw=String(text||''),n=norm(raw)
  const term=words(q).find(w=>n.includes(w)),index=term?n.indexOf(term):0
  const start=Math.max(0,index-32),end=start+105
  return (start?'…':'')+esc(raw.slice(start,index))+(term?'<mark>'+esc(raw.slice(index,index+term.length))+'</mark>':'')+esc(raw.slice(index+(term?.length||0),end))+(raw.length>end?'…':'')
 }
 function open(){
  let filter=0,limit=30
  const data=items()
  const filters=tabs.map((t,j)=>!j||data.some(x=>x.tab===j)?btn('s-filter',j,t,''): '').join('')
  modal('Buscar','<div class="findBox">'+icon('search',21)+'<input type="search" id="searchq" autocorrect="off" spellcheck="false" autocapitalize="none" inputmode="search" placeholder="Nome, valor ou mensagem" aria-label="Buscar" enterkeyhint="search" autocomplete="off" maxlength="140">'+btn('s-clear',0,icon('x',16),'','Limpar busca')+'</div><div class="findFilters">'+filters+'</div><div id="searchres"></div>',null,null,'finder')
  Motion.softEdges(dlg.querySelector('.findFilters'))
  const input=$('#searchq'),area=$('#searchres'),head=dlg.querySelector('.top')
  head.insertAdjacentHTML('afterbegin','<div class="detective">'+face(6,43)+icon('search',22)+'</div>')
  function draw(expand=false){
   const q=input.value.trim(),all=results(q,filter,data),empty=!q&&!filter
   for(const b of dlg.querySelectorAll('.findFilters button'))b.setAttribute('aria-pressed',String(+b.dataset.v===filter))
   dlg.querySelector('[data-act=s-clear]').hidden=!input.value
   const scroll=expand?area.scrollTop:0
   const mode=empty?'shortcuts':all.length?'results':'none'
   const changed=area.dataset.mode&&area.dataset.mode!==mode
   // Uma busca ainda vazia mantém a mesma ilustração enquanto a pessoa digita.
   if(mode==='none'&&!changed){
    const action=area.querySelector('.noMatch button')
    action.dataset.act=filter?'s-filter':'s-clear'
    action.textContent=filter?'Buscar em tudo':'Limpar busca'
    return
   }
   area.dataset.mode=mode
   if(empty){
    area.innerHTML='<h3>Por onde começamos?</h3><div class="findQuick">'+[[2,'Nova tarefa','editT'],[1,'Lançamento','editM'],[0,'Água','s-water'],[6,'Meu dia','summary']].map(([i,title,act])=>btn(act,-1,face(i,36)+'<span>'+title+'</span>','findAction').replace('<button ','<button style="--wash:'+colors[i]+'" ')).join('')+'</div><h3>Abrir uma área</h3><div class="findAreas">'+order.map(i=>btn('area',i,face(i,34)+Desk.titles[i]+icon('right',16))).join('')+'</div>'
   }else if(!all.length){
    area.innerHTML='<div class="noMatch">'+face(4,60)+'<b>Nenhum resultado por aqui</b><span>Tente outra palavra ou um valor.</span>'+btn(filter?'s-filter':'s-clear',0,filter?'Buscar em tudo':'Limpar busca','chip')+'</div>'
   }else{
    area.innerHTML='<h3 role="status">'+all.length+(all.length===1?' resultado':' resultados')+'</h3>'+all.slice(0,limit).map(x=>btn(x.act,esc(String(x.v)),'<i style="--wash:'+colors[x.agent]+'">'+face(x.agent,31)+'</i><span><small>'+esc(x.kind)+'</small><b>'+snippet(x.label,q)+'</b>'+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</span>'+icon('right',16),'srow')).join('')+(all.length>limit?btn('s-more',0,'Mostrar mais','link wide'):'')
   }
   if(changed||!empty)area.scrollTop=scroll
   if(changed)Continuity.enter(area.firstElementChild,0,6,'searchState')
  }
  input.oninput=()=>{
   limit=30;draw()
   if(!Motion.reduced())head.querySelector('.detective').style.rotate=(Math.sin(input.value.length*.8)*7)+'deg'
  }
  input.onkeydown=e=>{
   if(e.isComposing)return
   if(e.key==='Enter'&&input.value.trim()){e.preventDefault();area.querySelector('.srow')?.click()}
   if(e.key==='ArrowDown'){e.preventDefault();area.querySelector('button')?.focus()}
  }
  input.closest('dialog').querySelector('.findBox').parentNode.onclick=e=>{
   if(!input.isConnected)return
   const b=e.target.closest('button')
   if(!b)return
   const v=b.dataset.v
   switch(b.dataset.act){
    case 's-filter':{const old=dlg.querySelector('.findFilters [aria-pressed=true]');filter=+v;limit=30;draw();Continuity.glide(old,dlg.querySelector('.findFilters [aria-pressed=true]'));dlg.querySelector('.findFilters [data-v="'+filter+'"]').scrollIntoView({inline:'center',block:'nearest',behavior:Motion.reduced()?'instant':'smooth'});break}
    case 's-clear':input.value='';input.oninput();input.focus();break
    case 's-more':limit+=30;draw(true);break
   }
  }
  draw()
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="s-"]');if(!b)return
  const v=b.dataset.v
  switch(b.dataset.act){
   case 's-open':open();break
   case 's-water':Tracker.waterSheet();break
   case 's-card':Desk.run('cardInfo',v);break
   case 's-trip':Desk.run('tripOpen',v);break
   case 's-shelf':Desk.run('shelfOpen',v);break
   case 's-moment':Desk.run('momentOpen',v);break
   case 's-edit':{const [key,i]=v.split(':');edit(key,+i);break}
   case 's-chat':{
    const [agent,index]=v.split(':')
    window.chatScope=null;chat(+agent)
    const message=dlg.querySelectorAll('.history .bubble:not(.hello)')[index]
    if(message){message.classList.add('matchBubble');requestAnimationFrame(()=>message.scrollIntoView({block:'center'}))}
    break
   }
   case 's-group':{const [k,sec]=v.split(':'),G=k==='family'?Family.group:Team.group;dlg.close();go(k==='family'?4:5);G.api.open(sec);break}
  }
 })
 return {open,results}
})()
