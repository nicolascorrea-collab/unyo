// A forecast belongs to one routine item. A recorded payment remains in the ledger.
Desk.attachBill=(t,amount,category)=>{
 t.forecast=crypto.randomUUID()
 ;(state.bills??=[]).push({id:t.forecast,date:t.date,name:t.name,amount,category})
}
Desk.syncLink=t=>{
 const id=t.visit||t.forecast
 if(id){
  const bill=state.bills?.find(b=>b.id===id)
  if(bill&&!state.money.some(m=>m.ref?.startsWith(id+':')))Object.assign(bill,{date:t.date,name:t.name})
 }
 if(t.deal){
  const d=state.deals.find(x=>x.id===t.deal)
  if(d)Object.assign(d,{next:t.date,time:t.time})
 }
}
Desk.unlink=t=>{
 if(t.visit||t.forecast)state.bills=state.bills?.filter(b=>b.id!==(t.visit||t.forecast))
 if(t.deal){
  const d=state.deals.find(x=>x.id===t.deal)
  if(d){d.next='';d.time=''}
 }
}
;(()=>{
 const {modules,on,link,banner,panel,line,short,stats,change,row,buttons,response}=Desk
 function timeline(){
  const today=day(),events=[]
  for(let j=0;j<7;j++){
   const d=shift(today,j)
   const list=tasks(d).filter(x=>!x.done)
   for(const t of list)events.push({agent:t.agent,date:d,label:t.name,time:t.time,action:'jump',v:d})
   for(const b of projected(d.slice(0,7)).filter(b=>b.when===d))
    events.push({agent:1,date:d,label:b.name+' · '+money(b.amount),time:'A pagar',action:'viewBill',v:b.i})
  }
  return events
 }
 on('viewBill',i=>{
  const b=timeline().find(x=>x.action==='viewBill'&&x.v===+i)
  if(!b)return
  date=b.date;pay(+i)
 })
 function summary(){
  const n=modules[2].pendingTasks().length
  return n?n+' tarefas em aberto até hoje':'Veja o que a equipe separou para você'
 }
 function insights(){
  const finance=modules[1].finances(day().slice(0,7))
  const cards=modules[4].due().length
  const arr=[]
  const add=(i,text)=>arr.push(link('area',i,face(i,40)+'<span><b>'+names[i]+'</b><small>'+esc(text)+'</small></span>'+icon('right',16),'workRow recap'))
  if(cards)add(4,cards+' cartões para revisar')
  const alert=modules[1].alerts(finance)[0]
  if(alert||finance.pending)add(1,alert||money(finance.pending)+' a pagar neste mês')
  const visit=modules[0].visits().find(x=>!x.done&&x.date>=day())
  if(visit)add(0,'Consulta em '+short(visit.date)+' · '+visit.time)
  else if(dueCount(day())>habits(day()))add(0,(dueCount(day())-habits(day()))+(dueCount(day())-habits(day())===1?' hábito para concluir':' hábitos para concluir'))
  const returns=modules[3].active().filter(x=>x.next&&x.next<=day()&&state.tasks.some(t=>t.deal===x.id&&!t.done))
  if(returns.length)add(3,returns.length+' retornos pendentes')
  for(const trip of modules[5].plans()){
   if(modules[5].totals(trip).remaining<0)add(5,'O roteiro '+trip.name+' passou do orçamento.')
  }
  const urgent=modules[2].pendingTasks()[0]
  if(urgent)add(2,'Próxima prioridade · '+urgent.name)
  return arr.join('')||line('Nada pendente por aqui. Crie um plano com sua equipe.')
 }
 function page(tab){
  const plans=panel('Planejar em equipe',[
   ['visit','Planejar consulta','Vivi, Lume e Nico · horário e custo'],
   ['goalForm','Juntar dinheiro','Nico e Lume · meta e parcelas'],
   ['exam','Estudar para prova','Pipa e Lume · revisões na rotina'],
   ['startTrip','Organizar passeio','Sol, Nico e Lume · paradas e custos'],
   ['deal','Acompanhar venda','Zuri e Lume · retorno ao cliente']
  ].map(([a,title,hint],j)=>row(a,-1,title,hint,'<span class="planFaces">'+[[0,2,1],[1,2],[4,2],[5,1,2],[3,2]][j].map(i=>face(i,24)).join('')+'</span>')).join(''))
  if(tab===2)return plans+panel('Abrir uma área',[0,1,2,3,4,5].map(i=>Desk.launch(i)).join(''))
  if(tab===1){
   const events=timeline()
   return '<div class="widePanel">'+panel('Próximos 7 dias',events.map((x,j)=>(x.date!==events[j-1]?.date?'<h3 class="dateGroup">'+(x.date===day()?'Hoje':x.date===shift(day(),1)?'Amanhã':fmt(x.date,{weekday:'long',day:'numeric',month:'short'}))+'</h3>':'')+link(x.action,x.v,face(x.agent,36)+'<span>'+esc(x.label)+'<small>'+esc(x.time||'Sem horário')+'</small></span>'+icon('right'),'workRow recap')).join('')||line('Nenhuma tarefa ou conta nos próximos dias.'))+'</div>'
  }
  const tasksToday=tasks(day()),done=tasksToday.filter(x=>x.done).length,free=modules[2].suggest(day())
  const ring=(n,total,label,color)=>'<div class="junoRing"><div style="--angle:'+(total?n/total*360:0)+'deg;--arc:'+color+'">'+(total?n+'/'+total:'—')+'</div><small>'+label+'</small></div>'
  const rings=!tasksToday.length&&!dueCount(day())?line('O que você quer resolver hoje?')+buttons(link('editT',-1,'Nova tarefa'),link('editH',-1,'Novo hábito','soft')):'<div class="junoRings">'+ring(done,tasksToday.length,'Tarefas','#ff762e')+ring(habits(day()),dueCount(day()),'Hábitos','#00b58a')+'</div>'
  return panel('Hoje',banner('Primeiro horário livre para 30 min',free||'Sem horário','Entre 8h e 20h, segundo sua rotina.')+rings+

   buttons(link('todayBrief',0,'Meu resumo'),link('autoPlan','','Distribuir tarefas','soft')))+panel('Recados da equipe',insights())+plans
 }
 on('todayBrief',()=>chat(6,day()))
 on('startTrip',()=>{Desk.open(5);Desk.run('trip','-1')})
 function schedule(){
  const moves=[],skipped=[]
  for(const t of modules[2].pendingTasks().filter(t=>!t.time)){
   let slot
   const duration=t.duration||30
   for(let j=0;j<7&&!slot;j++){
    const d=shift(day(),j)
    if(t.project&&d>state.projects.find(p=>p.id===t.project)?.date)break
    const now=new Date()
    const start=j?480:Math.max(480,Math.ceil((now.getHours()*60+now.getMinutes())/15)*15)
    for(let n=start;n+duration<=1200;n+=15){
     const time=pad(Math.floor(n/60))+':'+pad(n%60)
     if(!modules[2].busy(d,time,duration,t)&&!moves.some(m=>m.date===d&&m.n<n+duration&&n<m.n+m.duration)){
      slot={n,time,duration,t,date:d};break
     }
    }
   }
   if(slot)moves.push(slot);else skipped.push(t)
  }
  return {moves,skipped}
 }
 on('autoPlan',()=>{
  const {moves,skipped}=schedule()
  if(!moves.length)return note(skipped.length?'Sem horários antes do prazo ou nos próximos 7 dias.':'Não há tarefas pendentes sem horário até hoje.')
  Desk.form('Plano de Juno e Lume',line('Tarefas até hoje, por prioridade. Desmarque o que não deseja mover. Sem duração informada, usamos 30 min.')+moves.map((m,i)=>Desk.check('item'+i,short(m.date)+' · '+m.time+' · '+m.t.name,true)).join('')+
   (skipped.length?line(skipped.length+' sem horário disponível.'):''),
   'Aplicar horários',d=>{
    if(!Object.keys(d).length)return note('Escolha ao menos uma tarefa.')
    change(()=>{
     moves.forEach((m,i)=>{
      if(d['item'+i]){Object.assign(m.t,{date:m.date,time:m.time});Desk.syncLink(m.t)}
     })
    },'Rotina organizada')
   })
 })
 Desk.register(6,{tabs:['Hoje','Semana','Planos'],summary,page,schedule,query:q=>/organizar (o |meu )?dia|planejar meu dia|o que tenho essa semana/.test(q)?(n=>response(6,n?'Hoje você tem '+n+(n>1?' tarefas':' tarefa')+' em aberto. Quer que o Lume encontre horários para '+(n>1?'elas':'ela')+'?':'Seu dia está livre por enquanto. Quer que eu monte um plano com a equipe?'))(modules[2].pendingTasks().length):null})
})()

// Read-only rollup. Each destination owns the records it contributes.
;(()=>{
 const {modules,link,panel,line,stats,buttons,artStat,week}=Desk
 const total=(a,k)=>a.reduce((sum,x)=>sum+x[k],0)
 function report(days){
  const within=a=>(a||[]).filter(x=>days.includes(x.date))
  const tasks=within(state.tasks)
  const focus=total(within(state.sessions),'minutes')
  const movements=within(state.money)
  const out=-total(movements.filter(m=>m.amount<0),'amount')
  const income=total(movements.filter(m=>m.amount>0),'amount')
  const quizzes=within(state.quizzes),questions=total(quizzes,'total')
  const training=modules[0].tool.progress(days)
  const business=modules[3].tool.totals(within(state.cashbook))
  const groupSpend=modules[5].plans().reduce((n,p)=>n+total(within(p.expenses).filter(x=>x.to==null),'amount'),0)
  return {tasks,done:tasks.filter(t=>t.done).length,focus,out,income,training,questions,correct:total(quizzes,'correct'),business,groupSpend}
 }
 function page(){
  const days=week(date),r=report(days),prev=report(days.map(d=>shift(d,-7)))
  const diff=r.out-prev.out
  const heads=[r.tasks.filter(t=>t.project&&t.done).length+' etapas concluídas',r.training.completed.length+' de '+r.training.items.length+' treinos',diff===0?'Igual à semana anterior':money(Math.abs(diff))+(diff>0?' a mais':' a menos')+' que na semana anterior']
  const tiles=[
   [2,'Foco',r.focus+' min',heads[0],2],
   [0,'Treinos',r.training.minutes+' min',heads[1],modules[0].tool.tab],
   [1,'Despesas',money(r.out),heads[2],1],
   [4,'Simulados',r.questions?Math.round(100*r.correct/r.questions)+'%':'—',r.correct+' acertos em '+r.questions+' questões',modules[4].tool.tab],
   [5,'Lazer',money(r.groupSpend),'Gastos reais do grupo',modules[5].tool.tab],
   [3,'Empresa',money(r.business.net),'Resultado de caixa',modules[3].tool.tab]
  ]
  const active=days.filter(d=>d<=day())
  const chart=Desk.bars(days.map(d=>({label:fmt(d,{weekday:'short'}).slice(0,3),val:d>day()?null:habits(d)})),'#865aec',Math.max(1,state.habits.length))
  const count=active.reduce((sum,d)=>sum+habits(d),0)
  return panel('Balanço da semana',artStat('chart','Tarefas concluídas',r.done+' de '+r.tasks.length,(r.tasks.length-r.done)+' em aberto na agenda',Desk.meter(100*r.done/(r.tasks.length||1)))+
   stats(['Entradas pessoais',money(r.income)],['Saídas pessoais',money(r.out)])+
   '<h3>Hábitos concluídos</h3>'+chart+line(count+' registros em '+active.length+' dias da semana. As tarefas contam pela data na agenda.')+
   buttons(link('reportLink','2,0','Ver agenda','soft'),link('section',2,'Criar plano')))+
   panel('Por área','<div class="weekResults">'+tiles.map(([i,title,value,caption,n])=>link('reportLink',i+','+n,
    face(i,41)+icon('up',16)+'<span>'+title+'</span><strong>'+esc(value)+'</strong><small>'+esc(caption)+'</small>','weekResult ag'+i)).join('')+'</div>'+
    line('Os valores do grupo e da empresa não entram no saldo pessoal. Toque para abrir a ferramenta.'))
 }
 Desk.on('weeklyReport',d=>Desk.open(6,'pushState',d>day()?day():d,modules[6].tool.tab))
 Desk.on('reportLink',v=>{
  const [i,n]=v.split(',').map(Number)
  Desk.open(i,'pushState',date,n)
 })
 modules[6].before=tab=>tab===modules[6].tool.tab?Desk.weekHeader(true):''
 Desk.addTool(6,{label:'Balanço',page,report,match:/balanco|resumo (da semana|semanal)|relatorio (da semana|semanal)|minha semana/,describe:()=>{
  const r=report(week(day()))
  return 'Nesta semana você concluiu '+r.done+' de '+r.tasks.length+' tarefas, registrou '+r.focus+' minutos de foco e gastou '+money(r.out)+'.'
 }})
})()
