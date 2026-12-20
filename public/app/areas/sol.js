;(()=>{
 const {on,panel,form,row,link,moneyField,banner,stats,meter,line,short,buttons,change,response,check}=Desk
 const plans=()=>state.outings||[]
 const stops=p=>state.tasks.filter(x=>x.trip===p.id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 function totals(p){
  const cost=stops(p).reduce((a,x)=>a+x.cost,0)
  const shares=Array(p.people).fill(0)
  for(const x of stops(p)){
   Desk.modules[1].shares(x.cost,p.people).forEach((n,i)=>{shares[i]+=n})
  }
  return {cost,remaining:p.limit-cost,shares}
 }
 const summary=()=>plans().length?plans().length+' roteiros · passeios e custos':'Passeios, roteiros e gastos em grupo'
 function planCard(p,i,tab){
  const {cost,remaining,shares}=totals(p)
  const a=stops(p)
  let body=banner(fmt(p.date,{dateStyle:'medium'}),money(cost),remaining>=0?'Restam '+money(remaining)+' no orçamento':'Acima do orçamento em '+money(-remaining))+
   meter(p.limit?100*cost/p.limit:cost?100:0)
  if(tab===0)body+=line('Orçamento total de '+money(p.limit)+' · '+p.people+' pessoas')+buttons(link('addStop',i,'Adicionar parada'),link('section',1,'Ver roteiro','soft'))
  if(tab===1)body+=buttons(link('addStop',i,'Nova parada'),link('section',2,'Ver divisão','soft'))+
    (a.map(x=>'<div class="pathStop">'+row('editT',state.tasks.indexOf(x),x.name,short(x.date)+' · '+x.time+' · '+money(x.cost),icon(x.done?'circle':'edit',17))+'</div>').join('')||line('Adicione a primeira parada para montar o roteiro na rotina.'))
  if(tab===2){
   body+=stats(['Pessoas',p.people],['Minha parte',money(shares[0])])
   body+=line('Divisão igual por parada. Quando sobram centavos, as primeiras pessoas pagam um centavo a mais.')+
    '<details><summary>Ver divisão completa</summary>'+shares.map((n,j)=>line((j?'Pessoa '+(j+1):'Você')+' · '+money(n))).join('')+'</details>'+
    line('Adicione sua parte como previsão ao criar cada parada. Pagamentos ficam nas contas do Nico.')+Desk.launch(1)
  }
  return panel(esc(p.name),body,link('trip',i,'Editar','soft'))
 }
 const ideas=[
  ['Fim de tarde ao ar livre','Caminhada no parque','Ver o pôr do sol','16:00','17:30'],
  ['Um dia de cultura','Exposição ou museu','Café e leitura','10:00','11:30'],
  ['Pausa em casa','Preparar um lanche','Sessão de cinema','18:00','19:00']
 ]
 const scene=()=>'<div class="tripScene"><small>Com Sol</small><strong>Tempo pra você.</strong>'+face(5,84)+'<svg class="sea" viewBox="0 0 350 47" preserveAspectRatio="none"><path fill="#62cfff" d="M0 10 Q45 -7 90 10T180 10T270 10T360 10V50H0Z"/><path fill="#3269e9" d="M0 25 Q45 9 90 25T180 25T270 25T360 25V50H0Z"/></svg></div>'
 function page(tab){
  const intro=tab===0?panel('Planejar com Sol',scene()+buttons(link('trip',-1,'Novo roteiro'),link('quickOuting','','Simular passeio','soft'))):
   tab===1?panel('Itinerário',line('Cada parada aparece na agenda. Toque no nome para editar os horários.')+buttons(link('trip',-1,'Novo roteiro'))):
   panel('Divisão de gastos',line('Os custos das paradas são divididos pelas pessoas do passeio. Simule um orçamento sem salvar ou crie um roteiro.')+buttons(link('quickOuting','','Simular'),link('trip',-1,'Novo roteiro','soft')))
  const ideasPanel=panel('Ideias para começar',ideas.map(([title,a,b],i)=>row('tripIdea',i,title,a+' · '+b)).join(''))
  return intro+plans().map((p,i)=>planCard(p,i,tab)).join('')+(tab===0||!plans().length?ideasPanel:'')
 }
 on('tripIdea',i=>{
  const [name,first,second,start,end]=ideas[i]
  form(name,Desk.dateField('Data',shift(day(),1))+line(start+' · '+first)+line(end+' · '+second)+
   line('Cria duas atividades na sua rotina, sem reservas ou pagamentos. Confira o funcionamento dos locais.'),'Criar roteiro',d=>{
   if([start,end].some(time=>Desk.modules[2].busy(d.date,time)))return note('Horário ocupado. Escolha outro dia.')
   const id=crypto.randomUUID()
   change(()=>{
    ;(state.outings??=[]).push({id,name,date:d.date,people:1,limit:0})
    for(const [title,time] of [[first,start],[second,end]])state.tasks.push({name:title,date:d.date,time,agent:5,trip:id,cost:0,done:false})
   },'Atividades na agenda')
   Desk.select(1)
  })
 })
 on('quickOuting',outing)
 on('trip',v=>{
  const current=plans()[v]
  form(current?'Editar roteiro':'Novo roteiro',field('Nome','name',current?.name||'','text','required maxlength="46"')+Desk.dateField('Primeiro dia',current?.date)+
   field('Total de pessoas','people',current?.people||2,'number','required min="1" max="100" '+(current&&stops(current).length?'readonly':''))+moneyField('Orçamento do grupo','limit',current?.limit??0)+line('O número de pessoas é fixado ao incluir a primeira parada.'),'Salvar roteiro',d=>{
   const limit=amountOf(d.limit)
   if(!limit&&!/^0([,.]00?)?$/.test(d.limit))return note('Confira o orçamento.')
   if(current&&stops(current).some(t=>t.date<d.date))return note('Há paradas anteriores ao início escolhido.')
   const x={name:d.name,date:d.date,people:+d.people,limit}
   change(()=>{if(current)Object.assign(current,x);else (state.outings??=[]).push({...x,id:crypto.randomUUID()})})
  },current?link('removeTrip',v,'Excluir roteiro','danger'):'')
 })
 on('removeTrip',v=>Desk.remove('Excluir roteiro?','Remove as paradas e as previsões vinculadas. Pagamentos registrados permanecem no extrato.',()=>{
  const p=plans()[v]
  for(const t of stops(p))Desk.unlink(t)
  state.tasks=state.tasks.filter(x=>x.trip!==p.id)
  state.outings.splice(+v,1)
 }))
 on('addStop',v=>{
  const p=plans()[v]
  form('Parada em '+esc(p.name),field('Atividade','name','','text','required maxlength="54"')+Desk.dateField('Dia',p.date)+
   field('Horário','time','','time','required')+moneyField('Custo do grupo','amount',0)+check('budget','Prever minha parte em Finanças')+line('Também reserva 30 minutos na rotina.'),'Adicionar parada',d=>{
   const cost=amountOf(d.amount)
   if(!cost&&!/^0([,.]00?)?$/.test(d.amount))return note('Confira o custo.')
   if(d.date<p.date)return note('A data é anterior ao começo do roteiro.')
   if(Desk.modules[2].busy(d.date,d.time))return note('Há outra atividade nesse horário.')
   const task={name:d.name,cost,trip:p.id,time:d.time,date:d.date,done:false,agent:5}
   change(()=>{
    state.tasks.push(task)
    if(d.budget&&cost)Desk.attachBill(task,Math.ceil(cost/p.people),'Lazer')
   },'Parada adicionada à rotina')
  })
 })
 Desk.register(5,{tabs:['Passeios','Roteiro','Divisão'],page,summary,plans,totals,
  query:q=>/quero viajar|planejar (um )?passeio|roteiro|dividir gastos/.test(q)?response(5,'Monte as paradas do roteiro. Lume verifica os horários e Nico pode prever sua parte.'):null})
})()
