// Local safeguards and reversible records shared by the seven conversations.
const crisisText='Sinto muito que esteja passando por isso. Você está em segurança agora? Se já se machucou ou há risco imediato, ligue para o SAMU (192) ou procure uma emergência agora. Se puder, afaste-se do que possa te machucar e peça a alguém de confiança para ficar com você. No Brasil, o CVV (188) oferece apoio emocional gratuito, 24 horas por dia.'
function crisis(text){
 const s=Desk.plain(text).replace(/[^a-z0-9]+/g,' ')
 return /\b(suicid\w*|automutil\w*|auto mutil\w*|me (machucar|cortar|matar|ferir|mutilar|suicidar)|matar me|tirar (a |minha |a minha )?vida|(?:quero|queria|penso em|vou|desejo|vontade de) (?:muito |mesmo |so )?(morrer|sumir pra sempre)|acabar com (a |a minha |minha |tudo na minha )?vida|nao (quero|aguento|consigo) (mais )?(viver|estar vivo|estar viva|continuar vivendo)|me cortei de proposito)\b/.test(s)
}
const weekdayPattern=/\b(?:(?:na|no|nessa|nesta|proxima|próxima)\s+)?(?:domingo|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado)(?:[- ]feira)?\b|\b(?:no )?dia \d{1,2}\b/i
function relativeDay(s){
 const m=Desk.plain(s).match(weekdayPattern)
 if(!m)return null
 const n=m[0].match(/\d+/)
 if(n&&+n[0]>=1&&+n[0]<=31){
  const t=new Date()
  for(let i=0;i<4;i++){
   const d=new Date(t.getFullYear(),t.getMonth()+i,+n[0],12)
   if(d.getDate()===+n[0]&&day(d)>=day())return day(d)
  }
 }
 const wd=['domingo','segunda','terca','quarta','quinta','sexta','sabado'].findIndex(x=>m[0].includes(x))
 return wd<0?null:shift(day(),(wd-new Date().getDay()+7)%7||7)
}
function aiContext(agent){
 const now=new Date(),mem=state.memory||{},p=state.profile||{}
 const lines=['Nome ou apelido: '+state.name.split(' ')[0],'Data e hora locais: '+day(now)+' · '+fmt(day(now),{weekday:'long'})+' · '+now.toTimeString().slice(0,5)]
 // Grupos da pessoa (para o chat poder mexer na lista, nas tarefas e nas metas quando ela pedir).
 if(typeof Shared!=='undefined')lines.push(...Shared.groupLines())
 if(mem.context){
  const fields={finance:['payday','income','limit','save'],study:['subject','minutes','goal','exam'],leisure:['likes','budget'],business:['name','offer','client'],focus:['start','end','block']}
  for(const k of Object.keys(fields)){
   const data=Object.fromEntries(fields[k].filter(a=>p[k]?.[a]!=null).map(a=>[a,p[k][a]]))
   if(Object.keys(data).length)lines.push(k+' · '+JSON.stringify(data))
  }
  lines.push(...dayContext())
 }
 // A Zuri conversa com os números da empresa (Business): vendas, custos, produtos, funil e divisão das tarefas.
 // Conversa aberta pelo início da Family: a equipe recebe o resumo da casa.
 if(window.chatScope==='family'&&typeof Family!=='undefined'&&dlg.open)return [...lines.slice(0,8),...Family.context()].slice(0,20)
 if(window.chatScope==='business'&&typeof Zuri!=='undefined'&&agent!==3)return [...lines.slice(0,6),...Zuri.context()].slice(0,20)
 if(agent===3&&typeof Zuri!=='undefined'&&Plans.has('zuri'))return [...lines.slice(0,6),...Zuri.context()].slice(0,34)
 return lines.slice(0,20)
}
// An undo expires if the affected collection has since changed or the account switched.
function checkpoint(keys=['tasks','habits','money','bills','diary','meds','doses','measures','vaccines','goals','deals','projects','outings','shelf','moments','cashbook','creditCards','cards','sources','limits','catRules','menu','timer','snoozes','careFor','measureKinds','subjects','questions','digests','essays','drill','sessions']){
 const owner=state,copy=()=>JSON.stringify(keys.map(k=>owner[k]??null))
 const before=copy()
 let after
 queueMicrotask(()=>{after=copy()})
 return ()=>{
  if(owner!==state||after!==copy())return warn('Os dados mudaram. Confira o registro antes de alterar.')
  JSON.parse(before).forEach((v,i)=>{if(v==null)delete state[keys[i]];else state[keys[i]]=v})
  if(save()){
   const inbox=dlg.open&&dlg.classList.contains('inboxSheet')
   if(dlg.open)dlg.close()
   render(false);if(inbox)Inbox.open()
   note('Ação desfeita')
  }
 }
}
const Records=(()=>{
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
 const health=d=>['water','sleep','move','activity'].includes(d.kind)
 const units={water:'ml',sleep:'h',move:'min',activity:'km'}
 function controls(m,j){
  if(m.crisis)return '<div class="recordActions"><a href="tel:192">SAMU 192</a><a href="tel:188">CVV 188</a></div>'
  if(!m.draft&&!m.saved)return ''
  return '<div class="recordActions">'+(m.draft?btn('record-ok',j,'Confirmar','chip')+btn('record-edit',j,'Editar','chip')+btn('record-dismiss',j,'Descartar','chip'):btn('record-undo',j,'Desfazer','chip'))+'</div>'
 }
 function attach(m,x,d){
  x.recordId=crypto.randomUUID()
  m.saved={draft:d,id:x.recordId,at:stable(x)}
 }
 function display(d){
  if(d.kind==='money')return (d.amount>0?'Receita':'Despesa')+' · '+money(Math.abs(d.amount))+' · '+d.name
  if(health(d))return d.name+(d.value!=null?' · '+localNum(d.value)+' '+units[d.kind]:'')
  return d.name+(d.date?' · '+fmt(d.date,{dateStyle:'short'}):'')+(d.time?' · '+d.time:'')
 }
 function record(m){
  const d=m.draft
  if(!d)return
  if(health(d)){
   state.diary??={}
   const prev=state.diary[d.date]||{},x=state.diary[d.date]={...prev,sample:false}
   if(d.kind==='water'){
    x.water=(prev.water||0)+d.value
    x.sips=[...(prev.sips||[]),[Date.now(),d.value]].slice(-40)
   }else if(d.kind==='sleep'){
    x.sleep=d.value
    if(d.bed){x.bed=d.bed;x.wake=d.wake}else{delete x.bed;delete x.wake}
   }else{
    if(d.kind==='move')x.move=(prev.move||0)+d.value
    x.activities=[...(prev.activities||[]),{name:d.name,value:d.value,unit:units[d.kind]}]
   }
   m.saved={draft:d,prev,at:stable(x)}
  }else{
   if(!['money','habits','tasks'].includes(d.kind))return
   const {kind,...x}=d
   if(kind==='tasks')Object.assign(x,{agent:taskAgent(x.name),done:false,time:x.time||''})
   if(kind==='habits')x.days=[]
   state[kind].push(x);attach(m,x,d)
  }
  delete m.draft;m.text='Salvo · '+display(d)
 }
 function undo(m){
  const {draft:d,prev,id,at}=m.saved
  if(health(d)){
   if(stable(state.diary?.[d.date])!==at)return warn('O dia mudou. Revise o registro no diário da Vivi.')
   if(Object.keys(prev).length)state.diary[d.date]=prev;else delete state.diary[d.date]
  }else{
   const a=state[d.kind],i=a.findIndex(x=>x.recordId===id)
   if(i<0||stable(a[i])!==at)return warn('O registro mudou. Confira na área do agente.')
   a.splice(i,1)
  }
  m.draft=d;m.text=display(d);delete m.saved
 }
 function editRecord(m){
  const d=m.draft,i=talk
  if(!health(d))return edit(d.kind,-1,m)
  const limit={sleep:24,water:5000,move:1440,activity:1000}[d.kind]
  Desk.form('Editar registro',field('Atividade','name',d.name,'text','required maxlength="54"')+
   field('Quantidade em '+units[d.kind],'value',d.value??'','number','min="0.01" max="'+limit+'" inputmode="decimal" required')+
   field('Data','date',d.date,'date','required max="'+day()+'"'),'Confirmar e salvar',data=>{
   if(['water','move'].includes(d.kind)&&!Number.isInteger(+data.value))return warn('Informe um número inteiro.')
   if(+data.value!==d.value){delete d.bed;delete d.wake}
   Object.assign(d,{value:+data.value,name:data.name,date:data.date})
   record(m);save();render(false);chat(i)
  },btn('chat',i,'Voltar à conversa','link wide'))
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="record-"]')
  if(!b||talk<0)return
  const m=LOG()[talk]?.[b.dataset.v]
  if(!m)return
  if(b.dataset.act==='record-edit'&&m.draft)return editRecord(m)
  if(b.dataset.act==='record-ok')record(m)
  if(b.dataset.act==='record-undo'&&m.saved)undo(m)
  if(b.dataset.act==='record-dismiss'){delete m.draft;m.text='Rascunho descartado.'}
  save();render(false);messages()
 })
 return {controls,attach,display}
})()

function lateBadge(d){
 return '<span class="pastDue">'+icon('clock',14)+'Atrasada · '+fmt(d,{day:'numeric',month:'short'})+'</span>'
}
function overdueTasks(){
 const late=state.tasks.filter(x=>!x.done&&x.date<day()).sort((a,b)=>a.date.localeCompare(b.date))
 if(!late.length)return ''
 return '<section class="card list lateTasks"><h2>Atrasadas · '+late.length+'</h2>'+late.map(x=>{
  const i=state.tasks.indexOf(x)
  return '<div class="late">'+btn('editT',i,face(x.agent??2,32)+'<span><b>'+esc(x.name)+'</b>'+lateBadge(x.date)+'</span>')+
   '<div>'+btn('late-move',i,'Mover para hoje','chip')+btn('late-done',i,'Concluir','chip')+'</div></div>'
 }).join('')+'</section>'
}
function quickTask(i,complete){
 const item=state.tasks[i]
 if(!item||item.done)return
 if(complete){const button=main.querySelector('[data-act=late-done][data-v="'+i+'"]');if(toggleRoutine('task',i,item.date)&&button)celebrate(button)}
 else{
  const undo=checkpoint(['tasks','bills','deals'])
  item.date=day();item.modified=true;item.sample=false;Desk.syncLink(item)
  if(save())note('Movida para hoje',undo)
 }
 render(false)
 if(dlg.open&&dlg.classList.contains('inboxSheet'))Inbox.open()
}
function summaryExtras(d){
 const e=state.diary?.[d]||{},moods=Care.moods
 const metrics=[e.water!=null?Setup.liters(e.water)+' de água':'Água pendente',e.sleep!=null?Tracker.dur(e.sleep)+' de sono':'Sono pendente',moods[e.mood]?'Humor · '+moods[e.mood]:'Humor pendente',e.move?e.move+' min de movimento':'',...(e.activities||[]).map(a=>a.name+(a.value?' · '+localNum(a.value)+' '+a.unit:''))]
 const late=state.tasks.filter(x=>x.date<d&&x.date<day()&&!x.done)
 const bills=projected(d.slice(0,7)).filter(x=>x.when===d)
 const goals=(state.goals||[]).filter(g=>g.current<g.target)
 const group=(title,items,tint='',extra='')=>items.length?'<div class="dailyBlock dailyExtra '+tint+'"><b>'+title+'</b><p>'+items.map(esc).join(' · ')+'</p>'+extra+'</div>':''
 const open=d===day()&&DayClose.questions(d).length
 return group('Bem-estar',metrics.filter(Boolean),'habit',open?btn('dayClose',d,'Completar o dia','chip'):'')+group('Atrasadas',late.map(x=>x.name))+group('Contas do dia',bills.map(b=>b.name+' '+money(b.amount)),'cash')+group('Metas em andamento',goals.map(g=>g.name+' '+Math.round(100*g.current/g.target)+'%'))
}
function habitDetail(h,when=date){
 const n=h.days.includes(when)?h.target:h.progress?.[when]||0
 let d=when>day()?day():when,k=0
 if(!h.days.includes(d))d=shift(d,-1)
 for(let i=0;i<=7*(h.days.length+1);i++,d=shift(d,-1)){
  if(!dueOn(h,d))continue
  if(!h.days.includes(d))break
  k++
 }
 return [h.target?localNum(n)+'/'+localNum(h.target)+' '+(UNITS[h.unit]||''):'',k?k+(k===1?' dia seguido':' dias seguidos'):''].filter(Boolean).join(' · ')
}
function rowExtras(x,h,i,when=date){
 if(!h)return (x.subs||[]).map((s,j)=>btn('sub-toggle',i+','+j,icon(s.done?'circle':'check',16)+esc(s.t),'subCheck'+(s.done?' done':''))).join('')
 return when<=day()&&x.target?btn('progress-habit',i,habitDetail(x,when)+' · Atualizar','subCheck'):''
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const a=b.dataset.act,[i,j]=b.dataset.v?.split(',').map(Number)||[]
 if(a==='late-done'||a==='late-move')quickTask(i,a==='late-done')
 if(a==='sub-toggle'){
  const undo=checkpoint(['tasks']),t=state.tasks[i],s=t.subs[j]
  s.done=!s.done;t.modified=true
  if(save()){render(false);note('Checklist atualizado',undo)}
 }
 if(a==='progress-habit'){
  const h=state.habits[i],d=b.closest('[data-habit-day]')?.dataset.habitDay||date
  Desk.form('Andamento de hoje',field(esc(h.name)+' · '+(UNITS[h.unit]||''),'n',h.days.includes(d)?h.target:h.progress?.[d]||0,'number','min="0" max="100000" inputmode="decimal" required'),'Salvar',data=>{
   const undo=checkpoint(['habits'])
   ;(h.progress??={})[d]=+data.n
   h.days=h.days.filter(v=>v!==d)
   if(+data.n>=h.target)h.days.push(d)
   if(save()){dlg.close();render(false);note('Andamento atualizado',undo)}
  })
 }
})
