;(()=>{
 const {on,panel,form,row,link,moneyField,banner,stats,line,short,buttons,change,response}=Desk
 const steps=['Contato','Proposta','Negociação','Ganha','Perdida']
 const deals=()=>state.deals||[]
 const active=()=>deals().filter(x=>x.stage<3)
 const total=a=>a.reduce((n,x)=>n+x.amount,0)
 function summary(){return active().length?active().length+' oportunidades em andamento':'Vendas, clientes e ponto de equilíbrio'}
 const dealRow=x=>row('deal',deals().indexOf(x),x.name,steps[x.stage]+(x.next?' · '+short(x.next):''),'<b>'+money(x.amount)+'</b>')
 function page(tab){
  const a=active(),won=deals().filter(x=>x.stage===3),closed=deals().length-a.length
  if(tab===1)return panel('Próximos contatos',a.slice().sort((x,y)=>x.next.localeCompare(y.next)).map(dealRow).join('')||line('Crie uma oportunidade para planejar o próximo contato.'),link('deal',-1,'Nova','soft'))+
    panel('Encerradas',deals().filter(x=>x.stage>=3).map(dealRow).join('')||line('Nenhuma venda encerrada.'))
  if(tab===2)return panel('Resultado',banner('Vendas ganhas',money(total(won)),'Total acumulado · separado do saldo pessoal')+
    stats(['Ganhas',won.length],['Perdidas',closed-won.length],['Conversão',closed?Math.round(100*won.length/closed)+'%':'—'])+
    line('Conversão considera apenas oportunidades encerradas.'))+
    panel('Ponto de equilíbrio',line('Compare o preço, o custo de cada unidade e os custos fixos mensais.')+buttons(link('breakEven','','Calcular')))
  return panel('Funil de vendas',banner('Em aberto',money(total(a)),'Valor potencial das propostas e contatos')+
   '<div class="pipeline">'+steps.slice(0,3).map((s,j)=>{
    const items=a.filter(x=>x.stage===j)
    return '<div style="width:'+(100-12*j)+'%"><b>'+s+' · '+items.length+'</b><span>'+money(total(items))+'</span></div>'
   }).join('')+'</div>')+
   panel('Oportunidades',a.map(dealRow).join('')||line('Registre o primeiro contato. O Lume pode organizar o retorno na sua agenda.'),link('deal',-1,'Adicionar','soft'))
 }
 on('breakEven',business)
 on('deal',v=>{
  const old=deals()[v]
  form('Oportunidade',field('Cliente ou projeto','name',old?.name||'','text','required maxlength="45"')+moneyField('Valor da venda','amount',old?.amount)+
   Desk.option('Etapa','stage',steps,old?.stage||0)+
   '<div id="followFields">'+Desk.dateField('Próximo contato',old?.next||day())+field('Hora opcional','time',old?.time||'','time')+
   line('Aparece na rotina enquanto o negócio estiver aberto. Nenhum contato será enviado.')+'</div>','Salvar',d=>{
   const amount=amountOf(d.amount),stage=+d.stage
   if(!amount)return note('Confira o valor da venda.')
   const id=old?.id||crypto.randomUUID(),task=state.tasks.find(t=>t.deal===id)
   if(stage<3&&Desk.modules[2].busy(d.date,d.time,30,task))return note('Escolha um horário livre na rotina.')
   const x={id,name:d.name,amount,stage,next:stage<3?d.date:'',time:stage<3?d.time:''}
   change(()=>{
    if(old)Object.assign(old,x);else (state.deals??=[]).push(x)
    if(task)state.tasks.splice(state.tasks.indexOf(task),1)
    if(stage<3)state.tasks.push({name:'Retorno · '+d.name,date:d.date,time:d.time,done:false,agent:3,deal:id})
   },'Oportunidade atualizada')
  },old?link('removeDeal',v,'Excluir oportunidade','danger'):'')
  const select=$('[name=stage]')
  select.onchange=()=>{$('#followFields').hidden=Number(select.value)>=3}
  select.onchange()
 })
 on('removeDeal',v=>Desk.remove('Excluir oportunidade?','Também exclui a tarefa de retorno.',()=>{
  state.tasks=state.tasks.filter(t=>t.deal!==deals()[v].id)
  state.deals.splice(+v,1)
 }))
 Desk.register(3,{tabs:['Funil','Contatos','Resultados'],summary,page,active,
  query:q=>/funil|oportunidades|minhas vendas|meus clientes|quero vender/.test(q)?response(3,active().length+' oportunidades abertas, no total de '+money(total(active()))+'.'):null})
})()
