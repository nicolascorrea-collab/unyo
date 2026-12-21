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
 const summary=()=>plans().length?plans().length+(plans().length===1?' grupo':' grupos')+' · passeios e custos':'Passeios, roteiros e gastos em grupo'
 function planCard(p,i,tab){
  const {cost,remaining,shares}=totals(p)
  const a=stops(p)
  if(p.standalone)return ''
  let body=banner(fmt(p.date,{dateStyle:'medium'}),money(cost),remaining>=0?'Restam '+money(remaining)+' no orçamento':'Acima do orçamento em '+money(-remaining))+
   meter(p.limit?100*cost/p.limit:cost?100:0)
  if(tab===0)body+=line('Orçamento total de '+money(p.limit)+' · '+p.people+(p.people===1?' pessoa':' pessoas'))+buttons(link('addStop',i,'Adicionar parada'),link('section',1,'Ver roteiro','soft'))
  if(tab===1)body+=buttons(link('addStop',i,'Nova parada'),link('section',2,'Ver divisão','soft'))+
    (a.map(x=>'<div class="pathStop">'+row('editT',state.tasks.indexOf(x),x.name,short(x.date)+' · '+x.time+' · '+money(x.cost),icon(x.done?'circle':'edit',17))+(x.place?'<a class="mapLink" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.place)+'" target="_blank" rel="noopener noreferrer">'+esc(x.place)+' · Abrir no Maps</a>':'')+'</div>').join('')||line('Adicione a primeira parada para montar o roteiro na rotina.'))
  return panel(esc(p.name),body,link('trip',i,'Editar','soft'))
 }
 const ideas=[
  ['Fim de tarde ao ar livre','Caminhada no parque','Ver o pôr do sol','16:00','17:30'],
  ['Um dia de cultura','Exposição ou museu','Café e leitura','10:00','11:30'],
  ['Pausa em casa','Preparar um lanche','Sessão de cinema','18:00','19:00']
 ]
 const scene=()=>'<div class="tripScene"><small>Com Sol</small><strong>Tempo pra você.</strong>'+face(5,84)+'<svg class="sea" viewBox="0 0 350 47" preserveAspectRatio="none"><path fill="#62cfff" d="M0 10 Q45 -7 90 10T180 10T270 10T360 10V50H0Z"/><path fill="#3269e9" d="M0 25 Q45 9 90 25T180 25T270 25T360 25V50H0Z"/></svg></div>'
 function page(tab){
  const prefs=state.profile?.leisure||{}
  const intro=tab===0?panel('Planejar com Sol',scene()+line([prefs.likes?.join(' · '),prefs.budget?'Orçamento mensal '+money(prefs.budget*100):''].filter(Boolean).join(' · '))+buttons(link('splitQuick','','Dividir conta','soft'),link('trip',-1,'Novo roteiro'),link('quickOuting','','Simular passeio','soft'))):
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
   field('Total de pessoas','people',current?.people||2,'number','required min="1" max="100" '+(current&&(stops(current).length||current.expenses?.length||current.members)?'readonly':''))+moneyField('Orçamento do grupo','limit',current?.limit??0)+line('O número de pessoas fica fixo quando você adiciona paradas, nomes ou gastos.'),'Salvar roteiro',d=>{
   const limit=amountOf(d.limit)
   if(!limit&&!/^0([,.]00?)?$/.test(d.limit))return note('Confira o orçamento.')
   if(current&&stops(current).some(t=>t.date<d.date))return note('Há paradas anteriores ao início escolhido.')
   const x={sample:false,name:d.name,date:d.date,people:+d.people,limit}
   change(()=>{if(current)Object.assign(current,x);else (state.outings??=[]).push({...x,id:crypto.randomUUID()})})
  },current?link('removeTrip',v,'Excluir roteiro','danger'):'')
 })
 on('removeTrip',v=>Desk.remove('Excluir roteiro?','Remove as paradas, os gastos, os acertos e as previsões vinculadas. Pagamentos registrados permanecem no extrato.',()=>{
  const p=plans()[v]
  for(const t of stops(p))Desk.unlink(t)
  state.tasks=state.tasks.filter(x=>x.trip!==p.id)
  state.outings.splice(+v,1)
 }))
 on('addStop',v=>{
  const p=plans()[v]
  form('Parada em '+esc(p.name),field('Atividade','name','','text','required maxlength="54"')+Desk.dateField('Dia',p.date)+
   field('Local','place','','text','maxlength="100" placeholder="Endereço ou estabelecimento"')+field('Horário','time','','time','required')+moneyField('Custo do grupo','amount',0)+check('budget','Prever minha parte em Finanças')+line('Também reserva 30 minutos na rotina.'),'Adicionar parada',d=>{
   const cost=amountOf(d.amount)
   if(!cost&&!/^0([,.]00?)?$/.test(d.amount))return note('Confira o custo.')
   if(d.date<p.date)return note('A data é anterior ao começo do roteiro.')
   if(Desk.modules[2].busy(d.date,d.time))return note('Há outra atividade nesse horário.')
   const task={name:d.name,place:d.place,cost,trip:p.id,time:d.time,date:d.date,done:false,agent:5}
   change(()=>{
    state.tasks.push(task)
    if(d.budget&&cost)Desk.attachBill(task,Math.ceil(cost/p.people),'Lazer')
   },'Parada adicionada à rotina')
  })
 })
 Desk.register(5,{tabs:['Passeios','Roteiro'],page,summary,plans,totals,
  query:q=>/quero viajar|planejar (um )?passeio|roteiro|dividir gastos/.test(q)?response(5,'Bora planejar! Comece pelas paradas do roteiro: o Lume confere os horários e o Nico calcula quanto fica para cada um.'):null})
})()

// The settlement uses actual expenses and transfers, independent from planned stops.
;(()=>{
 const {on,form,option,line,buttons,link,panel,row,stats,change,moneyField,short,artStat}=Desk
 const plans=Desk.modules[5].plans
 const names=p=>Array.from({length:p.people},(_,j)=>p.members?.[j]||(j?'Pessoa '+(j+1):'Você'))
 const records=p=>p.expenses||[]
 function split(p){
  const balances=Array(p.people).fill(0),paid=balances.slice(),share=balances.slice()
  let total=0
  for(const x of records(p)){
   balances[x.from]+=x.amount
   if(x.to!=null){balances[x.to]-=x.amount;continue}
   paid[x.from]+=x.amount
   total+=x.amount
   Desk.modules[1].shares(x.amount,p.people).forEach((n,i)=>{balances[i]-=n;share[i]+=n})
  }
  const rest=balances.slice(),moves=[]
  let to=0
  for(let from=0;from<rest.length;from++){
   while(rest[from]<0){
    while(rest[to]<=0)to++
    const amount=Math.min(-rest[from],rest[to])
    moves.push({from,to,amount})
    rest[from]+=amount;rest[to]-=amount
   }
  }
  return {balances,share,paid,total,moves}
 }
 function page(){
  const info=line('Informe quem pagou cada gasto. O Sol divide igualmente e sugere como acertar. As paradas planejadas e o saldo do Nico ficam separados.')
  if(!plans().length)return panel('Acertos em grupo',artStat('arrows','Depois do passeio','Quem paga quem?','Registre os gastos e divida os centavos entre amigos.')+buttons(link('splitQuick','','Dividir conta'),link('trip',-1,'Criar roteiro','soft'))+info)
  return panel('Divisão e acertos',buttons(link('splitQuick','','Dividir outra conta')))+plans().map((p,i)=>{
   const group=names(p),f=split(p),my=f.balances[0]
   const plan=Desk.modules[5].totals(p)
   const message=[p.name,...f.moves.map(m=>group[m.from]+' deve '+money(m.amount)+' a '+group[m.to])].join('\n')
   const wa=f.moves.length&&!state.hideMoney?'<a class="mapLink" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text='+encodeURIComponent(message)+'">Compartilhar no WhatsApp</a>':''
   return panel(esc(p.name),artStat('arrows','Gastos do grupo',money(f.total),my?(my<0?'Falta você pagar ':'Você tem a receber ')+money(Math.abs(my)):'Sua parte está em dia')+
    stats(['Você pagou',money(f.paid[0])],['Sua parte',money(f.share[0])])+
    buttons(link('groupCost',i,'Novo gasto'),link('members',i,'Pessoas','soft'))+
    (f.moves.length?'<h3>Quem paga quem</h3>'+f.moves.map((m,j)=>row('settle',i+','+j,group[m.from]+' → '+group[m.to],'Registrar acerto','<b>'+money(m.amount)+'</b>')).join(''):line(records(p).length?'Todos os acertos em dia.':'Insira o primeiro gasto para ver os acertos.'))+
    wa+(plan.cost?'<details><summary>Divisão das paradas previstas</summary>'+group.map((n,j)=>line(n+' · '+money(plan.shares[j]))).join('')+'</details>':'')+
    '<details><summary>Por pessoa</summary>'+group.map((n,j)=>line(n+' · pagou '+money(f.paid[j])+' · parte '+money(f.share[j]))).join('')+'</details>'+
    '<details><summary>Histórico · '+records(p).length+'</summary>'+records(p).map((x,j)=>row('eraseCost',i+','+j,x.to==null?x.name:'Acerto',group[x.from]+(x.to==null?'':' → '+group[x.to])+' · '+short(x.date),'<b>'+money(x.amount)+'</b>')).reverse().join('')+'</details>'+info,p.standalone?link('removeTrip',i,'Excluir','soft'):link('trip',i,'Editar','soft'))
  }).join('')+panel('Outro grupo',buttons(link('trip',-1,'Novo roteiro')))
 }
 on('splitQuick',()=>{
  form('Dividir conta',field('Descrição','name','','text','required maxlength="52" placeholder="Jantar"')+
   moneyField('Total em reais','amount')+field('Participantes, separados por vírgula','people',state.name+', ','text','required maxlength="500"')+line('Coloque seu nome primeiro. No próximo passo, escolha quem pagou.'),'Continuar',d=>{
    const members=d.people.split(',').map(s=>s.trim()).filter(Boolean),amount=amountOf(d.amount)
    if(members.length<2||members.length>100||new Set(members.map(Desk.plain)).size!==members.length||members.some(n=>n.length>22))return warn('Informe de 2 a 100 nomes distintos de até 22 caracteres.')
    if(!amount)return warn('Confira o total da conta.')
    form('Quem pagou?',option('Pessoa','from',members,0)+line('Divisão igual de '+money(amount)+' entre '+members.length+' pessoas.'),'Confirmar divisão',data=>{
     const undo=checkpoint(['outings'])
     ;(state.outings??=[]).push({id:crypto.randomUUID(),standalone:true,name:d.name,limit:amount,date:day(),members,people:members.length,expenses:[{name:d.name,date:day(),amount,from:+data.from}]})
     if(save()){dlg.close();Desk.select(Desk.modules[5].tool.tab);note('Conta dividida',undo)}
    })
  })
 })
 on('members',i=>{
  const p=plans()[i]
  form('Quem participou?',line('Você é a primeira pessoa do grupo.')+names(p).map((n,j)=>field(j?'Pessoa '+(j+1):'Seu nome','person'+j,n,'text','required maxlength="22"')).join(''),'Salvar nomes',d=>{
   const a=Object.values(d).map(s=>s.trim())
   if(a.some(s=>!s)||new Set(a.map(Desk.plain)).size!==a.length)return note('Use nomes diferentes e preencha todos os campos.')
   change(()=>{p.members=a})
  })
 })
 on('groupCost',i=>{
  const p=plans()[i]
  form('Gasto do grupo',field('Descrição','name','','text','required maxlength="52"')+moneyField('Total em reais','amount')+
   option('Quem pagou?','from',names(p),0)+field('Data','date',day(),'date','min="1900-01-01" required max="'+day()+'"')+
   line('Divisão entre '+p.people+(p.people===1?' pessoa':' pessoas')+'. Os primeiros pagam um centavo a mais quando há sobra.'),'Dividir gasto',d=>{
   const amount=amountOf(d.amount)
   if(!amount)return note('Confira o valor.')
   change(()=>{(p.expenses??=[]).push({name:d.name,date:d.date,amount,from:+d.from})})
  })
 })
 on('settle',v=>{
  const [i,j]=v.split(','),p=plans()[i],m=split(p).moves[j],group=names(p)
  form('Registrar acerto',line(group[m.from]+' → '+group[m.to])+moneyField('Valor transferido em reais','amount',m.amount)+line('Registre uma transferência já feita, parcial ou total. A Unyo não envia dinheiro.'),'Registrar',d=>{
   const amount=amountOf(d.amount)
   if(!amount||amount>m.amount)return note('Use um valor de até '+money(m.amount)+'.')
   change(()=>p.expenses.push({...m,date:day(),amount}))
  })
 })
 on('eraseCost',v=>{
  const [i,j]=v.split(','),p=plans()[i],x=records(p)[j]
  Desk.remove('Excluir registro?',(x.name||'Acerto')+' · '+money(x.amount)+'. Os valores serão recalculados.',()=>p.expenses.splice(+j,1))
 })
 Desk.addTool(5,{label:'Divisão e acertos',page,split,match:/quem (deve|paga)|acerto[s]?\b|dividir (a )?conta/,describe:()=>{
  const n=plans().reduce((s,p)=>s+split(p).moves.length,0)
  return n?'Há '+n+' acertos pendentes nos seus roteiros. Confira os valores por pessoa.':'Informe quem pagou cada despesa do passeio e eu calculo a divisão.'
 }})
})()
