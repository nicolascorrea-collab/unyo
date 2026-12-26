// Central de notificações: avisos gerados da rotina (tarefas, água, como foi o dia, finanças),
// cada um com o rosto do assistente. Lidas e não lidas ficam em state.inbox; "Marcar tudo como lido".
const Inbox=(()=>{
 const now=()=>new Date().toTimeString().slice(0,5)
 function items(){
  const t=day(),list=[]
  const add=(id,agent,title,text,when,act,v,extra='')=>list.push({id,agent,title,text,when,act,v,extra})
  for(const x of state.tasks.filter(x=>!x.done&&x.date<t).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8))
   add('late:'+x.date+':'+x.name,x.agent??2,'Tarefa atrasada',x.name,fmt(x.date,{day:'numeric',month:'short'}),'jump',x.date,btn('inbox-today',state.tasks.indexOf(x),'Mover para hoje','chip'))
  for(const x of state.tasks.filter(x=>!x.done&&x.date===t).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')))
   add('today:'+t+':'+x.name,x.agent??2,x.time?(x.time===now()?'Agora · '+x.time:'Hoje às '+x.time):'Para hoje',x.name,x.time||'Hoje','jump',t,btn('inbox-done',state.tasks.indexOf(x),'Concluir','chip'))
  const h={...state.profile?.health,goal:state.profile?.health?.goal||2000},today=state.diary?.[t]
  if(h?.water!==false&&h?.goal&&now()>='12:00'&&(today?.water||0)<h.goal)add('water:'+t,0,'Água de hoje','Faltam '+Setup.liters(h.goal-(today?.water||0))+' para a sua meta.','Hoje','area',0,btn('inbox-sip',Tracker.cup(),'+ 1 copo · '+Tracker.cup()+' ml','chip'))
  if(state.profile?.health&&h.checkin!==false&&now()>=(h.checkinAt||'21:00')&&today?.mood==null)add('checkin:'+t,0,'Como foi seu dia?','Toque para registrar em poucos segundos.','Hoje','inbox-checkin',0)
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
  const read=state.inbox?.read||{}
  return list.map(x=>({...x,unread:!read[x.id]}))
 }
 const unread=()=>items().filter(x=>x.unread).length
 function mark(ids){const r=(state.inbox??={read:{}}).read??={};const ts=Date.now();for(const id of ids)r[id]=ts
  // Guarda só as marcas dos últimos 30 dias.
  for(const [k,v] of Object.entries(r))if(ts-v>2592000000)delete r[k]}
 function open(){
  const all=items(),fresh=all.filter(x=>x.unread),old=all.filter(x=>!x.unread)
  const card=x=>'<div class="ncard'+(x.unread?' new':'')+'"><button type="button" class="nmain" data-act="inbox-go" data-v="'+esc(x.id)+'">'+face(x.agent,40)+'<span><b>'+esc(x.title)+'</b><span>'+esc(x.text)+'</span><small>'+names[x.agent]+' · '+esc(x.when)+'</small></span>'+(x.unread?'<i class="ndot" aria-label="Não lida"></i>':'')+'</button>'+(x.extra?'<div class="nact">'+x.extra+'</div>':'')+'</div>'
  const sections=[[],[],[]]
  for(const item of fresh){
   const due=item.act==='bill'?item.v.when:item.act==='jump'?item.v:day()
   sections[due<day()?0:due>day()?2:1].push(item)
  }
  const unreadCards=sections.map((list,i)=>list.length?'<h3 class="nsub">'+['Em atraso','Hoje','Em breve'][i]+'</h3><div class="nlist">'+list.map(card).join('')+'</div>':'').join('')
  modal('Notificações',(fresh.length?'<div class="nhead"><span>'+fresh.length+(fresh.length===1?' nova':' novas')+'</span>'+btn('inbox-all',0,icon('check',16)+'Marcar tudo como lido','chip')+'</div>':'')+
   (all.length?unreadCards+(old.length?'<h3 class="nsub">Anteriores</h3><div class="nlist">'+old.map(card).join('')+'</div>':'')
   :'<div class="nempty">'+face(6,72)+'<b>Tudo em dia</b><span>Quando algo precisar de você, a equipe avisa aqui.</span></div>'))
  dlg.classList.add('inboxSheet')
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="inbox-"]');if(!b)return
  const v=b.dataset.v,all=items()
  switch(b.dataset.act){
   case 'inbox-all':mark(all.map(x=>x.id));save();render(false);open();break
   case 'inbox-go':{const x=all.find(y=>y.id===v);if(!x)break;mark([x.id]);save()
    if(x.act==='bill'){Desk.open(1,'pushState',x.v.when,x.v.cardId?Desk.modules[1].tool.tab:2)}else if(x.act==='jump'){date=x.v;dlg.close();go(3)}else if(x.act==='area'){dlg.close();Desk.open(+x.v,'pushState',day(),3)}else if(x.act==='inbox-checkin'){dlg.close();Desk.open(0);setTimeout(()=>Desk.run('diary',day()),300)}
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
