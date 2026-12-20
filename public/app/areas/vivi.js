;(()=>{
 const {panel,value,line,link,row,short,on,form,option,change,stats,banner,buttons,bars,response}=Desk
 const moods=['Muito baixo','Baixo','Regular','Bom','Ótimo']
 const visits=()=>state.tasks.filter(x=>x.visit).sort((a,b)=>a.date.localeCompare(b.date))
 const week=()=>Array.from({length:7},(_,j)=>shift(day(),j-6))
 const entry=d=>state.diary?.[d]
 const average=key=>{
  const data=week().map(d=>entry(d)?.[key]).filter(n=>n!=null)
  return data.length?+(data.reduce((a,b)=>a+b,0)/data.length).toFixed(1):null
 }
 function summary(){
  return entry(day())?'Hoje · '+moods[entry(day()).mood]+' · '+habits(day())+' hábitos feitos':'Sono, humor, movimento e consultas'
 }
 function chart(key,title,unit,color){
  const points=week().map(d=>({label:fmt(d,{weekday:'short'}).slice(0,3),val:entry(d)?.[key]}))
  const count=points.filter(x=>x.val!=null).length
  return panel(title,value((average(key)??'—')+' '+unit,'Média de '+count+' registros nos últimos 7 dias')+bars(points,color)+line('Traço indica dia sem registro.'))
 }
 function history(){
  const dates=Object.keys(state.diary||{}).sort().reverse()
  return dates.map(d=>row('diary',d,fmt(d,{dateStyle:'medium'})+' · '+moods[entry(d).mood],['sleep','water','move'].map((k,i)=>entry(d)[k]==null?'':entry(d)[k]+[' h de sono',' ml',' min'][i]).filter(Boolean).join(' · '))).join('')||line('Nenhum dia registrado ainda.')
 }
 function page(tab){
  const today=entry(day()),list=visits()
  const facesMood='<div class="moodStrip">'+moods.map((m,i)=>{
   const y=[21,26,32,40,46][i]
   const svg='<svg aria-hidden="true" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="'+['#f49187','#ffb580','#ffda6d','#8dddd4','#49d09a'][i]+'"/><path d="M17 17v4 M33 17v4 M15 31Q25 '+y+' 35 31" stroke="#272531" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>'
   return btn('mood',i,svg,today?.mood===i?'chosen':'',m)
  }).join('')+'</div>'
  const add=link('diary',day(),today?'Editar hoje':'Registrar hoje')
  const habitList=state.habits.map((h,i)=>row('wellHabit',i,h.name,week().filter(d=>h.days.includes(d)).length+' de 7 dias',icon(h.days.includes(day())?'circle':'heart'))).join('')
  if(tab===1)return panel('Registros',history(),add)+panel('Meus hábitos',habitList||line('Adicione um hábito para acompanhar a frequência.'),link('editH',-1,'Novo','soft'))
  if(tab===2)return chart('sleep','Sono','h','#7655e0')+chart('water','Hidratação','ml','#2184e8')+chart('move','Movimento','min','#00a680')+panel('Humor na semana',bars(week().map(d=>({label:short(d).split(' ')[0],val:entry(d)?entry(d).mood+1:null})),'#ef821c',5)+line('Escala de 1 (muito baixo) a 5 (ótimo).'))
  const agenda=panel('Consultas',list.map(x=>{
   const b=state.bills?.find(b=>b.id===x.visit)
   const paid=state.money.find(t=>t.ref?.startsWith(x.visit+':'))
   return row('editT',state.tasks.indexOf(x),x.name,[fmt(x.date,{dateStyle:'medium'}),x.time,x.done?'Concluída':'Planejada',paid?'Pago '+money(-paid.amount):b?'Previsto '+money(b.amount):''].filter(Boolean).join(' · '))
  }).join('')||line('Guarde o horário na rotina e escolha se deseja prever o custo.'),link('visit',0,'Planejar','soft'))
  if(tab===3)return agenda+panel('Acompanhamento',line('A confirmação é feita com a clínica. Registre pagamentos nas contas do Nico. A Unyo não faz diagnóstico.')+buttons(Desk.launch(1),Desk.launch(2,'Agenda')))
  return panel('Como você está?',facesMood+line(today?'Hoje · '+moods[today.mood]:'Escolha como foi o seu dia.')+
   stats(['Sono',(today?.sleep??'–')+' h'],['Água',(today?.water??'–')+' ml'],['Atividade',(today?.move??'–')+' min'])+buttons(add,link('section',2,'Evolução','soft')))+
   panel('Hábitos',value(habits(day())+' de '+state.habits.length,'Toque em um hábito para marcar ou desmarcar.')+habitList,link('editH',-1,'Novo','soft'))+agenda
 }
 on('mood',i=>{Desk.run('diary',day());$('[name=mood]').value=i})
 on('wellHabit',i=>{if(toggleRoutine('habit',+i,day())!==null)render(false)})
 on('diary',d=>{
  const x=entry(d)||{}
  const num=(label,k,max,step)=>field(label,k,x[k]??'','number','min="0" max="'+max+'" step="'+step+'" inputmode="decimal"')
  form('Diário da Vivi',line('Versão de teste. Use apenas dados fictícios. Ao entrar na conta, os registros são enviados ao servidor.')+
   field('Dia','date',d,'date','required min="1900-01-01" max="'+day()+'"')+option('Como foi seu dia?','mood',moods,x.mood??2)+num('Sono em horas','sleep',24,0.1)+num('Água em ml','water',99999,1)+num('Movimento em minutos','move',1440,1),'Salvar dia',data=>{
   if(data.date!==d&&entry(data.date))return note('Esse dia já foi registrado. Edite pelo diário.')
   const record={mood:+data.mood}
   for(const k of ['sleep','water','move'])if(data[k]!=='')record[k]=+data[k]
   change(()=>{state.diary??={};delete state.diary[d];state.diary[data.date]=record},'Diário atualizado')
  },entry(d)?link('forgetDay',d,'Excluir registro','danger'):'')
 })
 on('forgetDay',d=>Desk.remove('Excluir registro?',fmt(d,{dateStyle:'long'}),()=>delete state.diary[d]))
 Desk.register(0,{tabs:['Hoje','Diário','Evolução','Consultas'],summary,page,visits,query:q=>{
  if(/sono|dormi|dormindo/.test(q))return response(0,average('sleep')===null?'Anote seu sono no diário para acompanhar a evolução.':'Média de sono nesta semana de registros · '+average('sleep')+' h.')
  if(/diario|meus habitos|minhas consultas|meu humor|hidratacao/.test(q))return response(0,summary()+'. Veja seu histórico em Saúde.')
 }})
})()
