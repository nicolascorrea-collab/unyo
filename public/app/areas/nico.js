;(()=>{
 const {on,panel,row,line,link,banner,stats,buttons,short,moneyField,meter,change,form,response,plain}=Desk
 const palette=['#ff752e','#4067ef','#31b9c2','#00a97e','#ed4386','#f7b21f','#8d54e6','#80879b']
 const month=()=>date.slice(0,7)
 function finances(m=month()){
  const items=state.money.filter(x=>x.date.startsWith(m)).sort((a,b)=>b.date.localeCompare(a.date))
  const spent=categories.map(()=>0)
  let income=0
  for(const x of items){
   if(x.amount>0)income+=x.amount
   else spent[categories.indexOf(x.category||category(x.name))]-=x.amount
  }
  const out=spent.reduce((n,x)=>n+x,0)
  const bills=projected(m),pending=bills.reduce((n,x)=>n+x.amount,0)
  // Limite do mês; sem limite definido, vale o do último mês que teve (não precisa refazer todo mês).
  const lastMonth=Object.keys(state.limits||{}).filter(k=>k<=m&&Object.values(state.limits[k]||{}).some(Boolean)).sort().at(-1)
  const limits=categories.map((_,i)=>state.limits?.[m]?.[i]??state.limits?.[lastMonth]?.[i]??0)
  const free=balance(m+'-31')-pending
  return {items,income,out,spent,bills,pending,free,limits}
 }
 function pie({out,spent}){
  if(!out)return line('Adicione uma despesa para ver a distribuição por categoria.')
  let start=0
  const slices=[],legend=[]
  spent.forEach((n,i)=>{
   if(!n)return
   const pct=n/out
   const pos=t=>[100+98*Math.sin(t*2*Math.PI),100-98*Math.cos(t*2*Math.PI)].join(' ')
   const slice=pct===1?'<circle cx="100" cy="100" r="98"':'<path d="M100 100 L'+pos(start)+' A98 98 0 '+(pct>.5?1:0)+' 1 '+pos(start+pct)+' Z"'
   slices.push(slice+' data-act="category" data-v="'+i+'" fill="'+palette[i]+'" stroke="var(--surface)" stroke-width="2"><title>'+categories[i]+' · '+money(n)+'</title></'+(pct===1?'circle':'path')+'>')
   start+=pct
   legend.push(link('category',i,'<i style="background:'+palette[i]+'"></i><span>'+categories[i]+'<small>'+money(n)+'</small></span><b>'+Math.round(pct*100)+'%</b>','legendRow'))
  })
  return '<div class="pieBox"><svg class="pie" viewBox="0 0 200 200" aria-hidden="true">'+slices.join('')+'</svg><div>'+legend.join('')+'</div></div>'
 }
 function expenseRows(items){
  return items.map(x=>row('editM',state.money.indexOf(x),x.name,short(x.date)+' · '+(x.amount>0?'Receita':x.category||category(x.name)),'<b class="'+(x.amount>0?'gain':'')+'">'+money(x.amount)+'</b>')).join('')||line('Nenhum lançamento neste período.')
 }
 on('category',v=>{
  const f=finances(),i=+v
  modal(categories[i],valueFor(i,f)+expenseRows(f.items.filter(x=>x.amount<0&&(x.category||category(x.name))===categories[i]))+link('budget',i,'Ajustar orçamento','wide primary'))
 })
 function valueFor(i,f){
  const n=f.spent[i],max=f.limits[i]
  return Desk.value(money(n),max?(n>max?'Acima do limite em ':'Restam ')+money(Math.abs(max-n)):'Gastos no mês')
 }
 function reminder({bills}){
  return bills.map(x=>row('pay',x.i,x.name,short(x.when)+(x.when<day()?' · Vencida':'')+(x.cardId?' · Ver fatura':' · Registrar'),'<b>'+money(x.amount)+'</b>')).join('')||line('Sem pagamentos pendentes neste mês.')
 }
 function alerts(f){
  const notes=[]
  f.limits.forEach((n,i)=>{if(n&&f.spent[i]>=n*.8)notes.push(categories[i]+' · '+Math.round(f.spent[i]*100/n)+'% do limite utilizado')})
  const seen=new Set()
  for(const x of f.items){
   const signature=plain(x.name)+x.amount
   if(x.amount<0&&(x.category||category(x.name))==='Assinaturas'&&seen.has(signature))notes.push('Confira uma possível assinatura duplicada · '+x.name)
   seen.add(signature)
  }
  if(f.free<0)notes.push('O saldo previsto está negativo em '+money(-f.free)+'.')
  return notes
 }
 function page(tab){
  const f=finances()
  const add=link('editM',-1,icon('plus',17)+'Lançamento')
  const fixed=link('bill',-1,'Conta fixa','soft')
  const split=link('installments','','Parcelar','soft')
  if(tab===0)return panel('Seu mês',banner('Saldo em '+fmt(date,{dateStyle:'short'}),money(balance(date)),'Após as previsões do mês · '+money(f.free))+
   stats(['Entradas',money(f.income)],['Saídas',money(f.out)])+buttons(fixed,split)+alerts(f).map(line).join(''))+
   '<div class="overviewPie">'+panel('Gastos · '+money(f.out),pie(f)+buttons(link('editM',-1,icon('plus',16)+'Lançamento'),link('section',1,'Ver extrato','soft')),link('section',3,'Limites','soft'))+'</div>'+
   panel('A pagar · '+money(f.pending),reminder(f),link('section',2,'Contas','soft'))+
   panel('Últimos lançamentos',expenseRows(f.items.slice(0,4)),link('section',1,'Ver todos','soft'))
  if(tab===1)return '<div class="widePanel">'+panel('Extrato',stats(['Entradas',money(f.income)],['Saídas',money(f.out)])+
   field('Buscar por descrição ou categoria','find','','search','id="ledgerSearch" placeholder="Ex. mercado"')+'<div id="entries">'+expenseRows(f.items)+'</div>',add)+'</div>'
  if(tab===2)return panel('Vencimentos',Desk.value(money(f.pending),'Em aberto neste mês · selecione para pagar')+reminder(f)+buttons(fixed,split))+
   panel('Contas fixas',(state.bills||[]).map((x,i)=>x.repeat&&!x.stop?row('bill',i,x.name,'Todo dia '+x.date.slice(-2)+' · '+money(x.amount)):'' ).join('')||line('Cadastre o primeiro vencimento e o Nico repete todo mês.'))
  return panel('Limites mensais',line('Toque numa categoria para definir o limite. Ele continua valendo nos próximos meses até você mudar.')+
   categories.map((c,i)=>row('budget',i,c,f.limits[i]?money(f.spent[i])+' de '+money(f.limits[i]):money(f.spent[i])+' gastos',f.limits[i]?'<b>'+Math.round(f.spent[i]*100/f.limits[i])+'%</b>':icon('plus'))+(f.limits[i]?meter(100*f.spent[i]/f.limits[i]):'')).join(''))+
   ((state.catRules||[]).length?panel('Regras de categoria',line('Criadas quando você corrige a categoria de um lançamento.')+(state.catRules||[]).map((r,k)=>row('dropRule',k,'“'+r.k+'”','Sempre '+r.c,icon('trash',16))).join('')):'')+
   panel('Projeção',banner('Saldo previsto no fim do mês',money(f.free),'Saldo acumulado até o fim do mês menos '+money(f.pending)+' a pagar neste mês.')+alerts(f).map(line).join('')+buttons(link('goalForm','','Criar meta de economia')))
 }
 on('dropRule',k=>change(()=>{state.catRules.splice(+k,1)},'Regra removida'))
 document.addEventListener('input',e=>{
  if(e.target.id==='ledgerSearch')$('#entries').innerHTML=expenseRows(finances().items.filter(x=>plain(x.name+' '+(x.amount>0?'receita':x.category||category(x.name))).includes(plain(e.target.value))))
 })
 on('budget',v=>{
  const i=+v,m=month()
  form(categories[i],moneyField('Limite de '+fmt(date,{month:'long'}),'cap',finances().limits[i])+line('Digite zero para remover o limite.'),'Salvar limite',d=>{
   const n=amountOf(d.cap)
   if(!n&&!/^0([,.]00?)?$/.test(d.cap))return note('Confira o valor.')
   change(()=>{state.limits??={};(state.limits[m]??={})[i]=n},'Orçamento atualizado')
  })
 })
 on('goalForm',()=>form('Meta de economia',moneyField('Meta em reais','amount')+field('Quantidade de meses','months',4,'number','min="1" max="120" required'),'Ver plano com Lume',d=>{
  if(amountOf(d.amount)<+d.months)return note('Confira a meta.')
  chat(1);send('Quero juntar '+decimal(amountOf(d.amount))+' em '+d.months+' meses')
 }))
 function shares(total,n){
  return Array.from({length:n},(_,j)=>Math.floor(total/n)+(j<total%n?1:0))
 }
 on('installments',()=>form('Compra parcelada',field('Descrição','name','','text','required maxlength="46"')+moneyField('Valor total em reais','total')+field('Parcelas','parts',3,'number','required min="2" max="60"')+categoryField()+Desk.dateField('Primeiro vencimento',date),'Revisar parcelas',d=>{
  const amount=amountOf(d.total)
  if(amount<+d.parts)return note('Confira o valor total.')
  const rows=payments({amount,months:+d.parts},d.date)
  if(rows.at(-1).date>'2200-12-31')return note('Escolha uma data anterior.')
  form('Previsão de parcelas',line('O saldo muda apenas quando você registra o pagamento.')+rows.map((x,i)=>'<div class="workRow"><span>'+(i+1)+' · '+fmt(x.date,{dateStyle:'short'})+'</span><b>'+money(x.cents)+'</b></div>').join(''),'Criar previsões',()=>{
   change(()=>{
    date=d.date
    for(const [j,x] of rows.entries())(state.bills??=[]).push({id:crypto.randomUUID(),name:d.name+' · '+(j+1)+'/'+rows.length,category:d.category||category(d.name),date:x.date,amount:x.cents})
   },'Parcelas criadas')
  })
 }))
 on('period',v=>{
  const d=new Date(month()+'-01T12:00')
  d.setMonth(d.getMonth()+(+v)+1,0)
  if(day(d)>'2200-12-31'||day(d)<'1900-01-01')return
  date=+v?day(d):day();render(false)
 })
 function query(q){
  const f=finances(day().slice(0,7))
  if(/quanto (eu )?(gastei|gasto)|gastos (do mes|deste mes)|minhas despesas/.test(q)){
   const i=categories.findIndex(c=>q.includes(plain(c))||category(q)===c&&c!=='Outros')
   return response(1,(i>=0?categories[i]:'Despesas')+' neste mês · '+money(i>=0?f.spent[i]:f.out))
  }
  if(/contas (a pagar|pendentes)|quanto (eu )?(vou pagar|falta pagar)|vencimentos/.test(q))return response(1,money(f.pending)+' em aberto neste mês.'+(f.bills.length?' Primeiro vencimento em '+short(f.bills[0].when)+'.':''))
  if(/orcamento|saldo previsto|conta fixa|parcelar/.test(q))return response(1,'Previsão de fechamento deste mês · '+money(f.free)+'. Confira contas e limites.')
 }
 Desk.register(1,{tabs:['Visão geral','Extrato','Contas','Orçamento'],page,finances,alerts,shares,query,
  summary:()=>{const n=finances((view===1&&Desk.index===1?date:day()).slice(0,7)).bills.length;return n?n+(n===1?' conta em aberto':' contas em aberto'):'Nenhuma conta em aberto no mês'},
  before:()=>'<div class="period">'+link('period',-1,icon('left'),'')+link('period',0,fmt(date,{month:'long',year:'numeric'}),'')+link('period',1,icon('right'),'')+'</div>'})
})()

// A card installment is a single forecast. Its reference connects the invoice and ledger.
;(()=>{
 const {panel,link,buttons,row,on,line,form,change,moneyField,dateField,stats,short,meter}=Desk
 const cards=()=>state.creditCards||[]
 const parts=card=>(state.bills||[]).filter(b=>b.cardId===card.id)
 const payment=b=>state.money.find(m=>m.ref===b.id+':'+b.date.slice(0,7))
 const sum=a=>a.reduce((n,b)=>n+b.amount,0)
 const monthOf=(d,offset)=>{
  const first=new Date(d.slice(0,7)+'-01T12:00')
  first.setMonth(first.getMonth()+offset)
  return day(first).slice(0,7)
 }
 function schedule(card,purchase,total,count){
  const at=(n,m)=>dueDate('2000-01-'+pad(n),m)
  const closing=monthOf(purchase,purchase>at(card.close,purchase.slice(0,7))?1:0)
  const cents=Desk.modules[1].shares(total,count)
  return cents.map((amount,j)=>({date:at(card.due,monthOf(closing,j+(card.due<=card.close?1:0))),amount}))
 }
 function invoice(card,m){
  const all=parts(card)
  const current=all.filter(b=>b.date.startsWith(m))
  const open=current.filter(b=>!payment(b))
  const used=sum(all.filter(b=>!payment(b)))
  return {current,open,used,total:sum(current),pending:sum(open)}
 }
 function visual(title,caption,amount,used,limit){
  return '<div class="plastic">'+icon('credit',32)+'<span>'+esc(title)+'</span><small>'+esc(caption)+'</small><strong>'+esc(money(amount))+'</strong>'+
   meter(limit?100*used/limit:0)+'<small>'+esc(limit?(used>limit?'Acima do limite em '+money(used-limit):money(limit-used)+' livres de '+money(limit)):'Fechamento, limite e parcelas')+'</small></div>'
 }
 function page(){
  const m=date.slice(0,7)
  if(!cards().length)return panel('Meu primeiro cartão',visual('Nico','Fatura do mês',0,0,0)+buttons(link('creditCard',-1,icon('plus',17)+'Adicionar cartão'))+
   line('Informe um apelido e as datas da fatura. Nunca digite número do cartão, código ou senha.'))+
   panel('Como funciona',line('O Nico prevê cada parcela em Contas. Quando você registra o pagamento, as compras aparecem no extrato nas suas categorias.')+line('Você controla os registros. Nenhum banco é acessado.'))
  return cards().map((c,i)=>{
   const f=invoice(c,m)
   return panel('Fatura · '+fmt(date,{month:'long'}),visual(c.name,'A pagar até '+short(dueDate('2000-01-'+pad(c.due),m)),f.pending,f.used,c.limit)+
    buttons(link('charge',i,'Nova compra'),f.pending?link('invoice',i,'Pagar fatura','soft'):'')+
    stats(['Total',money(f.total)],['Pago',money(f.total-f.pending)])+
    (f.current.map(b=>row('cardPart',state.bills.indexOf(b),b.name,b.category+' · '+(payment(b)?'Pago':'Em aberto'),'<b>'+money(b.amount)+'</b>')).join('')||line('Sem compras para esta fatura.'))+
    line('Fecha dia '+c.close+' · vence dia '+c.due+' · o limite considera todas as parcelas em aberto.'),link('creditCard',i,'Editar','soft'))
  }).join('')+panel('Mais cartões',buttons(link('creditCard',-1,'Adicionar cartão'))+line('Só os pagamentos registrados alteram o saldo.'))
 }
 on('creditCard',v=>{
  const old=cards()[v]
  const dayField=(title,k,n)=>field(title,k,old?.[k]||n,'number','required min="1" max="31"')
  form(old?'Editar cartão':'Novo cartão',line('Use só um apelido. Não informe dados bancários.')+
   field('Apelido','name',old?.name||'','text','required maxlength="28" placeholder="Ex. Cartão pessoal"')+
   moneyField('Limite em reais','limit',old?.limit)+dayField('Dia de fechamento','close',25)+dayField('Dia de vencimento','due',5)+
   line('Compras no fechamento entram na fatura atual. Se o vencimento for no mesmo dia ou antes, ele fica para o mês seguinte. As datas valem para novas compras.'),'Salvar cartão',d=>{
   const limit=amountOf(d.limit)
   if(!limit)return note('Confira o limite.')
   if(/\d{12,}/.test(d.name.replace(/\D/g,'')))return note('Use um apelido sem o número do cartão.')
   const data={name:d.name.trim(),limit,close:+d.close,due:+d.due}
   change(()=>{if(old)Object.assign(old,data);else (state.creditCards??=[]).push({...data,id:crypto.randomUUID()})})
  },old&&!parts(old).length?link('eraseCredit',v,'Excluir cartão','danger'):'')
 })
 on('eraseCredit',v=>Desk.remove('Excluir cartão?',cards()[v].name,()=>state.creditCards.splice(+v,1)))
 on('charge',v=>{
  const c=cards()[v]
  form('Compra no crédito',line(c.name)+field('Descrição','name','','text','required maxlength="46"')+moneyField('Total em reais','total')+
   dateField('Data da compra')+field('Parcelas','count',1,'number','required min="1" max="60"')+categoryField(),'Revisar faturas',d=>{
   const total=amountOf(d.total)
   if(total<+d.count)return note('Confira o total e a quantidade de parcelas.')
   const rows=schedule(c,d.date,total,+d.count)
   if(rows.at(-1).date>'2200-12-31')return note('Escolha uma data anterior.')
   const used=invoice(c,date.slice(0,7)).used
   form('Previsão de faturas',line(c.name+' · '+d.name+' · '+money(total))+
    (used+total>c.limit?line('Atenção, esta compra supera o limite cadastrado em '+money(used+total-c.limit)+'.'):'')+
    rows.map((x,j)=>'<div class="workRow"><span>'+(j+1)+' · '+fmt(x.date,{dateStyle:'short'})+'</span><b>'+money(x.amount)+'</b></div>').join('')+
    line('As parcelas entram em Contas. Você confirma cada fatura quando pagar.'),'Confirmar compra',()=>{
    change(()=>{
     const purchaseId=crypto.randomUUID()
     for(const [j,x] of rows.entries())(state.bills??=[]).push({...x,id:crypto.randomUUID(),cardId:c.id,purchaseId,purchaseDate:d.date,
      name:d.name.trim()+(rows.length>1?' · '+(j+1)+'/'+rows.length:''),category:d.category||category(d.name)})
     date=rows[0].date
    },'Compra incluída nas faturas')
   })
  })
 })
 on('invoice',v=>{
  const c=cards()[v],m=date.slice(0,7),f=invoice(c,m)
  if(!f.pending)return note('Fatura já paga.')
  form('Registrar pagamento',line(c.name+' · '+fmt(date,{month:'long',year:'numeric'}))+Desk.value(money(f.pending),f.open.length+' lançamentos no extrato pessoal')+
   field('Data de pagamento','date',day(),'date','required min="1900-01-01" max="'+day()+'"')+line('Registre quando já tiver pago a fatura integral. Nenhum dinheiro será transferido.'),'Confirmar pagamento',d=>{
   change(()=>{
    for(const b of f.open)if(!payment(b))state.money.push({name:b.name,category:b.category,date:d.date,amount:-b.amount,ref:b.id+':'+m,cardId:c.id})
   },'Pagamento registrado')
  })
 })
 on('cardPart',v=>{
  const b=state.bills[v],paid=payment(b)
  const rows=state.bills.filter(x=>x.purchaseId===b.purchaseId&&!payment(x))
  modal('Detalhes da compra',line(b.name+' · '+b.category)+Desk.value(money(b.amount),'Compra em '+fmt(b.purchaseDate,{dateStyle:'medium'}))+
   (paid?line('Pago em '+fmt(paid.date,{dateStyle:'medium'}))+link('reversePart',v,'Desfazer este lançamento','danger'):
    line('Vence em '+fmt(b.date,{dateStyle:'medium'}))+link('dropCharge',v,'Remover parcelas em aberto ('+rows.length+')','danger')))
 })
 on('reversePart',v=>{
  const b=state.bills[v],x=payment(b)
  if(x)Desk.remove('Desfazer lançamento?','Devolve '+money(b.amount)+' à fatura em aberto e remove este pagamento do extrato.',()=>state.money.splice(state.money.indexOf(x),1))
 })
 on('dropCharge',v=>{
  const id=state.bills[v].purchaseId
  Desk.remove('Remover compra?','As parcelas em aberto serão removidas de todas as faturas. Pagamentos registrados permanecem.',()=>{
   state.bills=state.bills.filter(b=>b.purchaseId!==id||payment(b))
  })
 })
 Desk.addTool(1,{label:'Cartões',page,schedule,invoice,match:/\bfaturas?\b|cartao (de )?credito|cartoes de credito/,describe:()=>{
  const value=cards().reduce((a,c)=>a+invoice(c,day().slice(0,7)).pending,0)
  return cards().length?'Faturas em aberto neste mês · '+money(value)+'. Posso mostrar as compras de cada cartão.':'Cadastre o apelido, limite e datas do cartão para prever as faturas. Não envie dados bancários.'
 }})
})()
