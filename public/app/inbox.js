// Central de notificações: avisos gerados da rotina (tarefas, água, como foi o dia, finanças),
// cada um com o rosto do assistente. Lidas e não lidas ficam em state.inbox; "Marcar tudo como lido".
const Inbox=(()=>{
 const now=()=>new Date().toTimeString().slice(0,5)
 const topics={task:'Tarefas',finance:'Finanças',health:'Água e diário',habit:'Hábitos',study:'Revisões da Pipa',guide:'Plano do dia com Juno'}
 const modes={low:'Essencial',normal:'Equilibrado',more:'Mais ajuda'}
 const tones={direct:'Direto',warm:'Gentil',fun:'Divertido'}
 const prefs=()=>({mode:'normal',tone:'warm',...state.inbox?.prefs})
 function settings(from){
  const p=prefs()
  const options=(name,labels)=>'<div class="prefOptions">'+Object.entries(labels).map(([k,title])=>'<label><input type="radio" name="'+name+'" value="'+k+'" '+(p[name]===k?'checked':'')+'><span>'+title+'</span></label>').join('')+'</div>'
  const toggles=Object.entries(topics).map(([k,title])=>'<label class="alertSwitch">'+title+'<input type="checkbox" class="switch" name="'+k+'" '+(p[k]!==false?'checked':'')+'></label>').join('')
  modal('Meus avisos','<form class="bellPrefs">'+
   '<h3>No sino</h3>'+options('mode',modes)+'<p class="fine" id="modeHint"></p><h3>Tom da equipe</h3>'+options('tone',tones)+
   '<div class="alertSample">'+face(0,42)+'<span id="toneHint"></span></div>'+
   '<details class="moreTask"><summary><span>Escolher assuntos<small>Rotina, saúde, contas, estudos e Juno</small></span></summary>'+toggles+'</details>'+
   '<p class="fine">No celular, os avisos de tarefas, hábitos, saúde e finanças seguem os assuntos ligados. Family e Business têm avisos próprios.</p>'+submit('Salvar preferências')+'</form>',d=>{
    const prev=state.inbox
    state.inbox={...prev,prefs:{mode:d.mode,tone:d.tone,...Object.fromEntries(Object.keys(topics).map(k=>[k,!!d[k]]))}}
    if(!save()){state.inbox=prev;return}
    refresh()
    if(from==='bell')open();else profile()
   })
  if(from==='bell')dlg.querySelector('.top').insertAdjacentHTML('afterbegin',btn('inbox-return',0,icon('left',18),'round','Voltar às notificações'))
  const form=dlg.querySelector('.bellPrefs')
  function preview(){
   const data=new FormData(form)
   form.querySelector('#modeHint').textContent={low:'Tarefas com hora, atrasos e contas até hoje.',normal:'Inclui água, diário, contas próximas e hábitos com hora.',more:'Inclui também revisões, hábitos sem hora e um plano para hoje.'}[data.get('mode')]
   form.querySelector('#toneHint').textContent={direct:'Hora de beber água.',warm:'Que tal uma pausa para beber água?',fun:'Seu copo pediu um reencontro 💧'}[data.get('tone')]
  }
  form.onchange=preview;preview()
 }
 function items(){
  const t=day(),list=[]
  const add=(id,agent,title,text,when,act,v,extra='')=>list.push({id,agent,title,text,when,act,v,extra})
  for(const x of state.tasks.filter(x=>!x.done&&x.date<t).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8))
   add('late:'+x.date+':'+x.name,x.agent??2,'Tarefa atrasada',x.name,fmt(x.date,{day:'numeric',month:'short'}),'jump',x.date,btn('inbox-today',state.tasks.indexOf(x),'Mover para hoje','chip'))
  for(const x of state.tasks.filter(x=>!x.done&&x.date===t).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')))
   add('today:'+t+':'+x.name,x.agent??2,x.time?(x.time===now()?'Agora · '+x.time:'Hoje às '+x.time):'Para hoje',x.name,x.time||'Hoje','jump',t,btn('inbox-done',state.tasks.indexOf(x),'Concluir','chip'))
  const h={...state.profile?.health,goal:state.profile?.health?.goal||2000},today=state.diary?.[t]
  if(h?.water!==false&&h?.goal&&now()>='12:00'&&(today?.water||0)<h.goal)add('water:'+t,0,'Água de hoje','Faltam '+Setup.liters(h.goal-(today?.water||0))+' para a sua meta.','Hoje','area',0,btn('inbox-sip',Tracker.cup(),'+ 1 copo · '+Tracker.cup()+' ml','chip'))
  if(state.profile?.health&&h.checkin!==false&&now()>=(h.checkinAt||'21:00')&&!today?.closed&&DayClose.questions(t).length)add('checkin:'+t,0,'Como foi seu dia?','Atualize tudo em um lugar só, em 1 minuto.','Hoje','inbox-checkin',0)
  try{
   const f=Desk.modules[1].finances(t.slice(0,7))
   const inThree=shift(t,3).slice(0,7)
   for(const b of f.late.concat(f.bills,inThree===t.slice(0,7)?[]:projected(inThree))){
    if(b.income||b.when>shift(t,3)||b.when>t&&b.when!==shift(t,3))continue
    const due=b.when<t?'Vencida':b.when===t?'Vence hoje':'Vence em 3 dias'
    add('due:'+b.ref+':'+due,1,(b.cardId?'Fatura · ':'Conta · ')+due,b.name+' · '+money(b.amount),fmt(b.when,{dateStyle:'short'}),'bill',b)
   }
   Desk.modules[1].alerts(f).slice(0,3).forEach((a,k)=>add('money:'+t.slice(0,7)+':'+a,1,'Finanças',a,'Este mês','area',1))
  }catch{}
  const p=prefs(),more=p.mode==='more',low=p.mode==='low'
  const groups={late:'task',today:'task',water:'health',checkin:'health',due:'finance',money:'finance',habit:'habit',study:'study',guide:'guide'}
  for(const x of state.habits){
   if(!dueOn(x,t)||x.days.includes(t)||!(x.time?x.time<=now():more))continue
   add('habit:'+t+':'+x.name,x.agent??0,'Hábito de hoje',x.name,x.time||'Hoje','jump',t)
  }
  const count=state.cards?.filter(c=>c.next<=t).length
  if(more&&count)add('study:'+t,4,'Hora de revisar',count+(count===1?' cartão esperando você':' cartões esperando você'),'Hoje','review',4)
  const shown=list.filter(x=>{
   const k=x.id.split(':')[0]
   if(p[groups[k]]===false)return false
   return !low||k==='late'||k==='today'&&x.when!=='Hoje'||k==='due'&&x.v.when<=t
  })
  if(more&&p.guide!==false&&shown.length>=2)shown.unshift({id:'guide:'+t,agent:6,title:'Por onde começar?',text:user?'Toque para pedir à IA um plano no chat do Juno.':'Abra seu resumo do dia.',when:'Hoje',act:'guide',extra:''})
  const read=state.inbox?.read||{}
  const titles={water:['Hora de beber água','Que tal uma pausa para beber água?','Seu copo pediu um reencontro 💧'],checkin:['Registrar o dia','Como foi seu dia?','Qual foi o clima do seu dia?'],habit:['Hábito de hoje','Um passo de cada vez','Bora manter o ritmo?'],study:['Revisão de hoje','Vamos revisar juntos?','Desafio relâmpago da Pipa'],guide:['Planejar o dia','Por onde começar?','Vamos destravar o dia?']}
  return shown.map(x=>({...x,topic:groups[x.id.split(':')[0]],title:titles[x.id.split(':')[0]]?.[Object.keys(tones).indexOf(p.tone)]||x.title,unread:!read[x.id]}))
 }
 const unread=()=>items().filter(x=>x.unread).length
 function mark(ids){const r=(state.inbox??={read:{}}).read??={};const ts=Date.now();for(const id of ids)r[id]=ts
  // Guarda só as marcas dos últimos 30 dias.
  for(const [k,v] of Object.entries(r))if(ts-v>2592000000)delete r[k]}
 function open(){
  const all=items(),fresh=all.filter(x=>x.unread),old=all.filter(x=>!x.unread)
  const card=x=>{
   const toggle=btn('inbox-read',esc(x.id),icon(x.unread?'check':'bell',21)+(x.unread?'Lida':'Reabrir'),'readToggle',x.unread?'Marcar como lida':'Marcar como nova')
   return '<div class="swipeTrack notice" style="--wash:'+colors[x.agent]+'"><div class="ncard'+(x.unread?' new':'')+'">'+
    '<button type="button" class="nmain" data-act="inbox-go" data-v="'+esc(x.id)+'"><span class="agentDot">'+face(x.agent,37)+'</span><span><small>'+names[x.agent]+' · '+esc(x.when)+'</small><b>'+esc(x.title)+'</b><span>'+esc(x.text)+'</span></span>'+icon('right',16)+'</button>'+
    '<div class="nact">'+x.extra+btn('inbox-read',esc(x.id),icon(x.unread?'check':'bell',15)+(x.unread?'Lida':'Reabrir'),'chip readChip',x.unread?'Marcar como lida':'Marcar como nova')+'</div></div>'+toggle+'</div>'
  }
  const sections=[[],[],[]]
  for(const item of fresh){
   const due=item.act==='bill'?item.v.when:item.act==='jump'?item.v:day()
   sections[due<day()?0:due>day()?2:1].push(item)
  }
  const unreadCards=sections.map((list,i)=>list.length?'<h3 class="nsub">'+['Em atraso','Hoje','Em breve'][i]+'<span>'+list.length+'</span></h3><div class="nlist">'+list.map(card).join('')+'</div>':'').join('')
  const y=dlg.querySelector('.noticeScroll')?.scrollTop||0
  modal('Notificações','<div class="noticeScroll">'+(fresh.length?'<div class="noticeTop"><div><b>'+fresh.length+(fresh.length===1?' nova':' novas')+'</b><span>Deslize para marcar como lida</span></div>'+btn('inbox-all',0,icon('check',16)+'Ler todas','chip','Marcar tudo como lido')+'</div>':
   '<div class="nempty">'+face(6,60)+'<b>Tudo em dia</b><span>Quando algo precisar de você, a equipe avisa aqui.</span></div>')+
   unreadCards+(old.length?'<h3 class="nsub">Anteriores<span>'+old.length+'</span></h3><div class="nlist">'+old.map(card).join('')+'</div>':'')+'</div>')
  dlg.classList.add('inboxSheet')
  dlg.querySelector('#title').insertAdjacentHTML('beforeend',btn('inbox-settings','bell',icon('gear',18),'titleTool','Personalizar notificações'))
  dlg.querySelector('.noticeScroll').scrollTop=y
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="inbox-"]');if(!b)return
  const v=b.dataset.v,all=items()
  switch(b.dataset.act){
   case 'inbox-settings':settings(v);break
   case 'inbox-return':open();break
   case 'inbox-read':{
    const item=all.find(x=>x.id===v)
    if(!item)break
    if(item.unread)mark([v]);else delete state.inbox.read[v]
    if(!save())break
    refresh()
    const row=b.closest('.notice')
    if(!row||Motion.reduced()){open();break}
    row.inert=true
    row.animate([{height:row.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:235,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>{
     if(row.isConnected&&dlg.open)open()
    })
    break
   }
   case 'inbox-all':mark(all.map(x=>x.id));save();render(false);open();break
   case 'inbox-go':{const x=all.find(y=>y.id===v);if(!x)break;mark([x.id]);save()
    if(x.act==='guide'){
     dlg.close();window.chatScope=null
     chat(6,user?null:day())
     if(user){
      const totals=Object.keys(topics).filter(k=>k!=='guide').map(k=>[topics[k],all.filter(a=>a.topic===k).length]).filter(a=>a[1]).map(a=>a.join(' ')).join(', ')
      send('Sugira por onde começar em três passos curtos, em tom '+tones[prefs().tone]+', sem inventar detalhes. Quantidade de avisos por assunto: '+totals)
     }
    }else if(x.act==='review'){dlg.close();Desk.open(4,'pushState',day(),2)}
    else if(x.act==='bill'){Desk.open(1,'pushState',x.v.when,x.v.cardId?Desk.modules[1].tool.tab:2)}else if(x.act==='jump'){dlg.close();if(view===3)Continuity.changeDay(x.v);else{date=x.v;go(3)}}else if(x.act==='area'){dlg.close();Desk.open(+x.v,'pushState',day(),3)}else if(x.act==='inbox-checkin'){dlg.close();setTimeout(()=>DayClose.open(day()),60)}
    break}
   case 'inbox-done':case 'inbox-today':quickTask(+v,b.dataset.act==='inbox-done');break
   case 'inbox-sip':{const undo=checkpoint(['diary']),n=Tracker.cup();Tracker.water(n);if(save()){render(false);open();note('+'+n+' ml de água',undo)}}
  }
 })
 // Compara os avisos, não a contagem. Trocar de aba não deve tocar o sino.
 const snapshots=new WeakMap()
 function refresh(){
  const bell=document.querySelector('#tools [data-act=pending]')
  if(!bell||document.hidden||document.body.classList.contains('gated'))return
  const current=new Set(items().filter(x=>x.unread).map(x=>x.id))
  const previous=snapshots.get(state)
  const arrived=previous&&[...current].some(id=>!previous.has(id))
  snapshots.set(state,current)
  bell.classList.toggle('red',current.size>0)
  if(arrived&&!Motion.reduced()){
   const svg=bell.querySelector('svg')
   svg.animate([0,-21,17,-12,8,-4,0].map(angle=>({transform:'rotate('+angle+'deg)'})),{duration:780,easing:'ease-out'})
  }
 }
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,60000)
 return {open,unread,refresh}
})()
