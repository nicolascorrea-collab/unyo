;(()=>{
 const {panel,value,line,link,row,short,on,form,option,change,stats,banner,buttons,bars,response}=Desk
 const moods=['Muito baixo','Baixo','Regular','Bom','Ótimo']
 const visits=()=>state.tasks.filter(x=>x.visit).sort((a,b)=>a.date.localeCompare(b.date))
 let offset=0,month=''
 const week=()=>Array.from({length:7},(_,j)=>shift(day(),j-6+(Desk.index===0&&Desk.tab===2?offset*7:0)))
 const entry=d=>state.diary?.[d]
 const average=key=>{
  const data=week().map(d=>entry(d)?.[key]).filter(n=>n!=null)
  return data.length?+(data.reduce((a,b)=>a+b,0)/data.length).toFixed(1):null
 }
 function summary(){
  return entry(day())?'Hoje · '+(moods[entry(day()).mood]??'Diário atualizado')+' · '+habits(day())+(habits(day())===1?' hábito feito':' hábitos feitos'):'Sono, humor, movimento e consultas'
 }
 function chart(key,title,unit,color){
  const points=week().map(d=>({label:fmt(d,{weekday:'short'}).slice(0,3),val:entry(d)?.[key]}))
  const count=points.filter(x=>x.val!=null).length
  return panel(title,value((average(key)==null?'—':localNum(average(key)))+' '+unit,'Média de '+count+(count===1?' registro':' registros')+' no período')+bars(points,color)+line('Traço indica dia sem registro.'))
 }
 function history(){
  const dates=Object.keys(state.diary||{}).sort().reverse()
  return dates.filter(d=>!month||d.startsWith(month)).map(d=>row('diary',d,fmt(d,{dateStyle:'medium'})+' · '+(moods[entry(d).mood]??'Sem humor'),['sleep','water','move'].map((k,i)=>entry(d)[k]==null?'':localNum(entry(d)[k])+[' h de sono',' ml',' min'][i]).filter(Boolean).join(' · '))).join('')||line('Nenhum dia registrado ainda.')
 }
 function page(tab){
  const today=entry(day()),list=visits()
  const facesMood='<div class="moodStrip">'+moods.map((m,i)=>{
   const y=[21,26,32,40,46][i]
   const svg='<svg aria-hidden="true" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="'+['#f49187','#ffb580','#ffda6d','#8dddd4','#49d09a'][i]+'"/><path d="M17 17v4 M33 17v4 M15 31Q25 '+y+' 35 31" stroke="#272531" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>'
   return btn('mood',i,svg,today?.mood===i?'chosen':'',m)
  }).join('')+'</div>'
  const add=link('diary',day(),today?'Editar hoje':'Registrar hoje')
  const habitList=state.habits.map((h,i)=>!dueOn(h,day())?'':row('wellHabit',i,h.name,week().filter(d=>dueOn(h,d)&&h.days.includes(d)).length+' de '+week().filter(d=>dueOn(h,d)).length+' dias',icon(h.days.includes(day())?'circle':'heart'))).join('')
  if(tab===1)return panel('Registros',field('Filtrar por mês','wellMonth',month,'month','id="wellMonth"')+history(),add)+panel('Meus hábitos',habitList||line('Adicione um hábito para acompanhar a frequência.'),link('editH',-1,'Novo','soft'))
  if(tab===2)return panel('Período',line(short(week()[0])+' a '+short(week()[6]))+buttons(link('wellWeek',-1,'Anterior','soft'),offset?link('wellWeek',1,'Próxima','soft'):''))+chart('sleep','Sono','h','#7655e0')+chart('water','Hidratação','ml','#2184e8')+chart('move','Movimento','min','#00a680')+panel('Humor na semana',bars(week().map(d=>({label:short(d).split(' ')[0],val:entry(d)?.mood!=null?entry(d).mood+1:null})),'#ef821c',5)+line('Escala de 1 (muito baixo) a 5 (ótimo).'))
  const agenda=panel('Consultas',list.map(x=>{
   const b=state.bills?.find(b=>b.id===x.visit)
   const paid=state.money.find(t=>t.ref?.startsWith(x.visit+':'))
   return row('editT',state.tasks.indexOf(x),x.name,[fmt(x.date,{dateStyle:'medium'}),x.time,x.done?'Concluída':'Planejada',paid?'Pago '+money(-paid.amount):b?'Previsto '+money(b.amount):''].filter(Boolean).join(' · '))
  }).join('')||line('Reserve o horário e inclua uma previsão de custo se quiser.')+buttons(link('visit',0,'Planejar consulta')),list.length?link('visit',0,'Planejar','soft'):'')
  if(tab===3)return agenda+panel('Acompanhamento',line('A confirmação é feita com a clínica. Registre pagamentos nas contas do Nico. A Unyo não faz diagnóstico.')+buttons(Desk.launch(1),Desk.launch(2,'Agenda')))
  const h=state.profile?.health,goal=h?.goal||2000,drunk=today?.water||0
  const water=goal?panel('Água de hoje',value(Setup.liters(drunk)+' de '+Setup.liters(goal),drunk>=goal?'Meta do dia cumprida!':'Faltam '+Setup.liters(goal-drunk)+'. Um copo de cada vez.')+
   '<div class="waterbar"><i style="width:'+Math.min(100,Math.round(drunk*100/goal))+'%"></i></div>'+buttons(link('sip',0,icon('plus',16)+'Registrar água'),link('cupSize',0,'Meu copo','soft')),link('setupHealth',0,'Ajustar','soft'))
   :panel('Água de hoje',line('Conte seu peso para a Vivi calcular sua meta de água.'),link('setupHealth',0,'Configurar','soft'))
  const sl=today?.sleep,sleepCard=panel('Sono',sl!=null?value(Tracker.dur(sl),(today.bed?'Dormiu às '+today.bed+' e acordou às '+today.wake+'. ':'')+(sl<6?'Noite curta.':sl<=9?'Bom descanso.':'Bastante descanso.'))+'<div class="waterbar sleepbar"><i style="width:'+Math.min(100,Math.round(sl*100/8))+'%"></i></div>':line('Conte a que horas dormiu e acordou. Também dá para escrever no chat: “dormi 23h e acordei 7h”.'),link('logSleep',0,sl!=null?'Corrigir':'Registrar','soft'))
  const overview='<div class="wellToday">'+[['logSleep','Sono',sl!=null?Tracker.dur(sl):'Registrar'],['diary','Humor',moods[today?.mood]||'Registrar'],['diary','Movimento',today?.move!=null?today.move+' min':'Registrar']].map(([act,label,v])=>link(act,day(),'<small>'+label+'</small><b>'+v+'</b>','wellItem')).join('')+'</div>'
  return overview+water+sleepCard+panel('Como você está?',facesMood+line(today?.mood!=null?'Hoje · '+moods[today.mood]:'Escolha como foi o seu dia.')+
   buttons(add,link('section',2,'Evolução','soft')))+
   panel('Hábitos',value(habits(day())+' de '+dueCount(day()),'Toque em um hábito para marcar ou desmarcar.')+habitList,link('editH',-1,'Novo','soft'))+agenda
 }
 on('wellWeek',n=>{const prev=offset;offset=Math.min(0,offset+ +n);if(prev!==offset)Desk.refreshPeriod(Math.sign(offset-prev))})
 document.addEventListener('change',e=>{if(e.target.id==='wellMonth'){const prev=month;month=e.target.value;Desk.refreshPeriod(month>prev?1:-1)}})
 on('sip',ml=>Tracker.waterSheet(+ml))
 on('setupHealth',()=>Setup.run(0))
 on('logSleep',()=>Tracker.sleepForm())
 on('cupSize',()=>Tracker.cupForm())
 on('mood',i=>{Desk.run('diary',day());$('[name=mood]').value=i})
 on('wellHabit',i=>{if(toggleRoutine('habit',+i,day())!==null)render(false)})
 on('diary',d=>{
  const x=entry(d)||{}
  const num=(label,k,max,step)=>field(label,k,x[k]??'','number','min="0" max="'+max+'" step="'+step+'" inputmode="decimal"')
  form('Diário da Vivi',line(user?'Os registros serão salvos na sua conta. Preencha somente o que quiser.':'Os registros ficam neste navegador. Preencha somente o que quiser.')+
   field('Dia','date',d,'date','required min="1900-01-01" max="'+day()+'"')+option('Como foi seu dia?','mood',moods,x.mood??-1).replace('<select name="mood">','<select name="mood"><option value="">Não informar</option>')+num('Sono em horas','sleep',24,'any')+num('Água em ml','water',99999,1)+num('Movimento em minutos','move',1440,1),'Salvar dia',data=>{
   if(data.date!==d&&entry(data.date))return note('Esse dia já foi registrado. Edite pelo diário.')
   const record={...x};delete record.sample
   for(const k of ['sleep','water','move','mood']){
    if(data[k]==='')delete record[k];else record[k]=+data[k]
   }
   if(record.sleep!==x.sleep){delete record.bed;delete record.wake}
   if(!Object.keys(record).length&&!entry(d))return warn('Escolha ao menos um registro.')
   change(()=>{state.diary??={};delete state.diary[d];state.diary[data.date]=record},'Diário atualizado')
  },entry(d)?link('forgetDay',d,'Excluir registro','danger'):'')
 })
 on('forgetDay',d=>Desk.remove('Excluir registro?',fmt(d,{dateStyle:'long'}),()=>delete state.diary[d]))
 Desk.register(0,{tabs:['Hoje','Diário','Evolução','Consultas'],summary,page,visits,query:q=>{
  if(/sono|dormi|dormindo/.test(q))return response(0,average('sleep')===null?'Ainda não tenho seu sono desta semana. Me conta, por exemplo, “dormi 23h e acordei 7h”, que eu anoto.':'Nesta semana você dormiu em média '+localNum(average('sleep'))+' h por noite.'+(average('sleep')<7?' Deitar meia hora mais cedo pode ajudar.':' Está num bom ritmo!'))
  if(/diario|meus habitos|minhas consultas|meu humor|hidratacao/.test(q))return (e=>response(0,e?'Hoje você registrou '+[e.mood!=null&&moods[e.mood]?'humor '+moods[e.mood].toLowerCase():'',e.water?Setup.liters(e.water)+' de água':'',e.sleep!=null?Tracker.dur(e.sleep)+' de sono':'',habits(day())?habits(day())+(habits(day())>1?' hábitos':' hábito'):''].filter(Boolean).join(', ')+'. O histórico completo fica em Saúde.':'Ainda não registrou nada hoje. Quer me contar como foi o dia?'))(entry(day()))
 }})
})()

;(()=>{
 const {panel,link,line,buttons,on,form,change,stats,artStat,taskRow}=Desk
 const sessions=days=>state.tasks.filter(t=>t.workout&&days.includes(t.date)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 function progress(days){
  const items=sessions(days),completed=items.filter(t=>t.done)
  const minutes=completed.reduce((n,t)=>n+t.duration,0)
  return {items,completed,minutes}
 }
 function page(){
  const days=Desk.week(date),{items,completed,minutes}=progress(days)
  const goal=state.exerciseGoal
  const series=days.map(d=>({label:fmt(d,{weekday:'short'}).slice(0,3),val:completed.filter(t=>t.date===d).reduce((s,t)=>s+t.duration,0)}))
  const remaining=items.reduce((s,t)=>s+t.duration,0)-minutes
  if(!items.length)return panel('Treinos da semana',line(goal?'Sua meta é de '+goal+' min por semana.':'Escolha o primeiro horário da semana.')+buttons(link('workout','','Planejar treino'),link('exerciseGoal','',goal?'Editar meta':'Definir meta','soft')))+panel('Na agenda',Desk.launch(2,'Lume'))
  return panel('Treinos da semana',artStat('activity','Minutos concluídos',minutes+' min',goal?(minutes>=goal?'Meta alcançada':'Faltam '+(goal-minutes)+' min para a sua meta'):'Defina uma meta pessoal se quiser.',goal?Desk.meter(minutes*100/goal):'')+
   stats(['Sessões',completed.length+' de '+items.length],['A fazer',remaining+' min'])+
   buttons(link('workout','','Planejar treino'),link('exerciseGoal','',goal?'Editar meta':'Definir meta','soft'))+
   Desk.bars(series,'#00a680')+line('O gráfico soma a duração dos treinos marcados como concluídos. O movimento anotado no diário fica separado.'))+
   panel('Na agenda',items.map(t=>taskRow(t)).join('')||line('Nenhum treino nesta semana. Combine horários com o Lume para reservar os próximos dias.'),
    Desk.launch(2,'Lume'))
 }
 on('workout',()=>Desk.series('training'))
 on('exerciseGoal',()=>form('Minha meta semanal',field('Minutos por semana','goal',state.exerciseGoal||'','number','required min="0" max="10080"')+line('A meta é a mesma em todas as semanas. Use zero para remover.'),'Salvar meta',d=>change(()=>{state.exerciseGoal=+d.goal})))
 Desk.modules[0].before=tab=>tab===Desk.modules[0].tool.tab?Desk.weekHeader():''
 Desk.addTool(0,{label:'Treinos',page,progress,match:/\btreinos?\b|\btreinar\b|atividade fisica|exercicios/,describe:()=>{
  const {minutes,items,completed}=progress(Desk.week(day()))
  return items.length?'Nesta semana você completou '+completed.length+' de '+items.length+' treinos, com '+minutes+' minutos.':'Posso colocar treinos na agenda com o Lume e acompanhar os minutos da semana.'
 }})
})()
