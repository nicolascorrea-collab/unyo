;(()=>{
 const {on,panel,form,row,link,moneyField,banner,stats,line,short,buttons,change,response}=Desk
 const steps=['Contato','Proposta','Negociação','Ganha','Perdida']
 const deals=()=>state.deals||[]
 const active=()=>deals().filter(x=>x.stage<3)
 const total=a=>a.reduce((n,x)=>n+x.amount,0)
 function summary(){return active().length?active().length+(active().length===1?' oportunidade em andamento':' oportunidades em andamento'):'Vendas, clientes e ponto de equilíbrio'}
 const dealRow=x=>row('deal',deals().indexOf(x),(x.next&&x.next<day()?'Atrasado · ':'')+x.name,steps[x.stage]+(x.next?' · '+short(x.next):''),'<b>'+money(x.amount)+'</b>')
 function page(tab){
  const a=active(),won=deals().filter(x=>x.stage===3),closed=deals().length-a.length
  const late=a.filter(x=>x.next&&x.next<day()),business=state.profile?.business||{}
  const follow=late.length?'<div class="lateTasks">'+panel('Retornos atrasados',late.map(dealRow).join(''))+'</div>':''
  if(tab===1)return follow+panel('Próximos contatos',a.filter(x=>!late.includes(x)).sort((x,y)=>x.next.localeCompare(y.next)).map(dealRow).join('')||line('Crie uma oportunidade para planejar o próximo contato.'),link('deal',-1,'Nova','soft'))+
    panel('Encerradas',deals().filter(x=>x.stage>=3).map(dealRow).join('')||line('Nenhuma venda encerrada.'))
  if(tab===2)return panel('Resultado',banner('Vendas ganhas',money(total(won)),'Total acumulado · separado do saldo pessoal')+
    stats(['Ganhas',won.length],['Perdidas',closed-won.length],['Conversão',closed?Math.round(100*won.length/closed)+'%':'—'])+
    line(closed?'Conversão das oportunidades encerradas.':'A conversão aparece ao encerrar uma oportunidade.'))+
    panel('Ponto de equilíbrio',line('Compare o preço, o custo de cada unidade e os custos fixos mensais.')+buttons(link('breakEven','','Calcular')))
  return follow+panel('Funil de vendas',line([business.name,business.offer,business.client].filter(Boolean).join(' · '))+banner('Em aberto',money(total(a)),'Valor potencial das propostas e contatos')+
   '<div class="pipeline">'+steps.slice(0,3).map((s,j)=>{
    const items=a.filter(x=>x.stage===j)
    return '<div style="--share:'+(a.length?100*items.length/a.length:0)+'%"><b>'+s+' · '+items.length+'</b><span>'+money(total(items))+'</span></div>'
   }).join('')+'</div>')+
   panel('Oportunidades',a.map(dealRow).join('')||line('Registre o primeiro contato. O Lume pode organizar o retorno na sua agenda.'),link('deal',-1,'Adicionar','soft'))
 }
 on('breakEven',business)
 on('deal',v=>{
  const old=deals()[v]
  if(old&&state.cashbook?.some(x=>x.deal===old.id)){
   return modal('Venda recebida',Desk.value(money(old.amount),old.name)+line('Para alterar esta venda, primeiro desfaça o recebimento no caixa.')+link('receivedSale',v,'Ver recebimento','wide primary'))
  }
  form('Oportunidade',field('Cliente ou projeto','name',old?.name||'','text','required maxlength="45"')+moneyField('Valor da venda','amount',old?.amount)+
   field('WhatsApp com DDD','phone',old?.phone||'','tel','maxlength="21" placeholder="(11) 99999-9999"')+
   '<label>Notas<textarea name="notes" rows="3" maxlength="600">'+esc(old?.notes||'')+'</textarea></label>'+
   Desk.option('Etapa','stage',steps,old?.stage||0)+
   '<div id="followFields">'+Desk.dateField('Próximo contato',old?.next||day())+field('Hora opcional','time',old?.time||'','time')+
   line('Aparece na rotina enquanto o negócio estiver aberto. Nenhum contato será enviado.')+'</div>','Salvar',d=>{
   const amount=amountOf(d.amount),stage=+d.stage
   if(!amount)return note('Confira o valor da venda.')
   const id=old?.id||crypto.randomUUID(),task=state.tasks.find(t=>t.deal===id)
   if(stage<3&&Desk.modules[2].busy(d.date,d.time,30,task))return note('Escolha um horário livre na rotina.')
   let phone=d.phone.replace(/\D/g,'')
   if(phone&&!d.phone.startsWith('+')&&[10,11].includes(phone.length))phone='55'+phone
   if(d.phone&&!/^\d{10,15}$/.test(phone))return warn('Confira o número e o DDD.')
   const x={id,sample:false,name:d.name,phone,notes:d.notes,amount,stage,next:stage<3?d.date:'',time:stage<3?d.time:''}
   change(()=>{
    if(old)Object.assign(old,x);else (state.deals??=[]).push(x)
    if(task)state.tasks.splice(state.tasks.indexOf(task),1)
    if(stage<3)state.tasks.push({name:'Retorno · '+d.name,date:d.date,time:d.time,done:false,agent:3,deal:id})
   },'Oportunidade atualizada')
  },(old?.phone?'<a class="mapLink" target="_blank" rel="noopener noreferrer" href="https://wa.me/'+encodeURIComponent(old.phone)+'">Abrir WhatsApp</a>':'')+(old?link('removeDeal',v,'Excluir oportunidade','danger'):''))
  const select=$('[name=stage]')
  select.onchange=()=>{$('#followFields').hidden=Number(select.value)>=3}
  select.onchange()
 })
 on('removeDeal',v=>Desk.remove('Excluir oportunidade?','Também exclui a tarefa de retorno.',()=>{
  state.tasks=state.tasks.filter(t=>t.deal!==deals()[v].id)
  state.deals.splice(+v,1)
 }))
 Desk.register(3,{tabs:['Funil','Contatos','Resultados'],summary,page,active,
  query:q=>/funil|oportunidades|minhas vendas|meus clientes|quero vender/.test(q)?response(3,active().length?'Você tem '+active().length+' oportunidade'+(active().length>1?'s abertas':' aberta')+', somando '+money(total(active()))+'. Vale ver quem está esperando retorno.':'Ainda não tem nenhuma oportunidade anotada. Me conta quem é o primeiro cliente e eu registro no funil.'):null})
})()

// Only recorded receipts affect company cash, regardless of the sales stage.
;(()=>{
 const {panel,form,link,buttons,moneyField,row,on,stats,change,line,short,artStat,option}=Desk
 const entries=()=>state.cashbook||[]
 const pending=()=> (state.deals||[]).filter(x=>x.stage===3&&!entries().some(e=>e.deal===x.id))
 function totals(items){
  const income=items.reduce((s,x)=>s+Math.max(0,x.amount),0)
  const out=items.reduce((s,x)=>s+Math.max(0,-x.amount),0)
  return {income,out,net:income-out}
 }
 function page(){
  const m=date.slice(0,7),a=entries().filter(x=>x.date.startsWith(m)).sort((x,y)=>y.date.localeCompare(x.date))
  const {income,out,net}=totals(a),base=Math.max(1,income,out)
  const chart=[['Entradas',income,'#00ae86'],['Saídas',out,'#ed7150']].map(([k,n,color])=>
   '<div class="cashBar"><span>'+k+'</span><div><i style="width:'+100*n/base+'%;background:'+color+'"></i></div></div>').join('')
  return panel('Caixa individual',artStat('wallet','Resultado do mês',money(net),'Saldo acumulado até este mês · '+money(totals(entries().filter(x=>x.date<=m+'-31')).net))+
   stats(['Entradas',money(income)],['Saídas',money(out)])+chart+buttons(link('cashEntry',1,'Entrada'),link('cashEntry',-1,'Saída','soft'))+
   line('O caixa considera valores recebidos ou pagos. Ele fica separado do saldo pessoal do Nico.'))+
   panel('Vendas a receber',Desk.value(money(pending().reduce((s,x)=>s+x.amount,0)),'Vendas ganhas sem recebimento · todos os meses')+
    pending().map(x=>row('receipt',state.deals.indexOf(x),x.name,'Confirmar recebimento','<b>'+money(x.amount)+'</b>')).join('')+
    line('Para uma venda do funil, registre o recebimento aqui uma única vez.'),link('section',0,'Funil','soft'))+
   '<div class="widePanel">'+panel('Movimentações',a.map(x=>row('cashDetail',entries().indexOf(x),x.name,short(x.date)+' · '+x.category,'<b class="'+(x.amount>0?'gain':'')+'">'+money(x.amount)+'</b>')).join('')||line('Nenhum movimento registrado neste mês.'))+'</div>'
 }
 function register(sign,deal,old){
  const categories=sign===1?['Vendas','Serviços','Aporte','Outras entradas']:['Fornecedores','Pessoal','Marketing','Impostos','Operação','Outras saídas']
  const title=old?'Editar movimentação':deal?'Receber venda':sign===1?'Nova entrada':'Nova saída'
  form(title,(deal?Desk.value(money(deal.amount),deal.name):field('Descrição','name',old?.name||'','text','required maxlength="64"')+moneyField('Valor em reais','amount',old?Math.abs(old.amount):null)+option('Categoria','category',categories,Math.max(0,categories.indexOf(old?.category))))+
   field('Data do movimento','date',old?.date||day(),'date','required min="1900-01-01" max="'+day()+'"')+
   line(deal?'Confirme apenas se o valor integral já entrou no caixa.':'Para uma venda do funil, use Vendas a receber.'),'Registrar',d=>{
   if(deal&&!old&&!pending().includes(deal))return note('Esta venda já foi recebida.')
   const amount=deal?deal.amount:amountOf(d.amount)
   if(!amount)return note('Confira o valor.')
   change(()=>{
    date=d.date
    const data={date:d.date,amount:sign*amount,deal:deal?.id,name:deal?.name||d.name,category:deal?'Venda do funil':categories[d.category]}
    if(old)Object.assign(old,data);else (state.cashbook??=[]).push(data)
   },'Caixa atualizado')
  },old?link('dropCash',entries().indexOf(old),'Excluir movimentação','danger'):'')
 }
 on('receivedSale',v=>{
  const item=entries().find(x=>x.deal===state.deals[v].id)
  Desk.open(3,'pushState',item.date,Desk.modules[3].tool.tab)
 })
 on('cashEntry',v=>register(+v))
 on('receipt',v=>register(1,state.deals[v]))
 on('cashDetail',v=>{const x=entries()[v];register(Math.sign(x.amount),state.deals?.find(t=>t.id===x.deal),x)})
 on('dropCash',v=>{
  const x=entries()[v]
  Desk.remove('Excluir movimentação?',x.name+' · '+money(x.amount)+(x.deal?'. A venda voltará para a lista de valores a receber.':''),()=>entries().splice(+v,1))
 })
 Desk.modules[3].before=tab=>tab===Desk.modules[3].tool.tab?Desk.period('period',fmt(date,{month:'long',year:'numeric'})):''
 Desk.addTool(3,{label:'Caixa',page,totals,pending,match:/\bcaixa\b|vendas a receber|receita da empresa/,describe:()=>{
  const f=totals(entries().filter(x=>x.date.startsWith(day().slice(0,7))))
  return 'Caixa da empresa neste mês · entradas de '+money(f.income)+', saídas de '+money(f.out)+' e resultado de '+money(f.net)+'.'
 }})
})()
