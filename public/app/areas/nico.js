;(()=>{
 const {on,panel,row,line,link,banner,stats,buttons,short,moneyField,meter,change,form,response,plain}=Desk
 const palette=categoryColors
 const month=()=>date.slice(0,7)
 function finances(m=month()){
  const items=state.money.filter(x=>x.date.startsWith(m)).sort((a,b)=>b.date.localeCompare(a.date))
  const spent=categories.map(()=>0)
  let income=0
  for(const x of spendingItems(m)){
   if(x.adjustment)continue
   if(x.amount>0)income+=x.amount
   else spent[categories.includes(x.category)?categories.indexOf(x.category):categories.indexOf(category(x.name))]-=x.amount
  }
  const out=spent.reduce((n,x)=>n+x,0)
  const bills=projected(m),pending=bills.reduce((n,x)=>n+(x.income?0:x.amount),0)
  const late=m===day().slice(0,7)?overdueBills():[]
  // Limite do mês; sem limite definido, vale o do último mês que teve (não precisa refazer todo mês).
  const lastMonth=Object.keys(state.limits||{}).filter(k=>k<=m&&Object.values(state.limits[k]||{}).some(Boolean)).sort().at(-1)
  const limits=categories.map((_,i)=>state.limits?.[m]?.[i]??state.limits?.[lastMonth]?.[i]??0)
  const free=balance(m+'-31')-pending-late.reduce((s,b)=>s+b.amount,0)+bills.reduce((s,b)=>s+(b.income?b.amount:0),0)
  return {late,items,income,out,spent,bills,pending,free,limits}
 }
 // Rosca com as fatias da maior para a menor. A lista mostra as cinco primeiras e guarda o resto em "Mais categorias".
 function pie({out,spent}){
  if(!out)return line('Adicione uma despesa para ver a distribuição por categoria.')
  const items=spent.map((n,i)=>({n,i})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)
  // Fatias muito finas ganham uma largura mínima para continuarem visíveis e fáceis de tocar.
  const sum=items.reduce((t,x)=>t+Math.max(x.n/out,.018),0),R=95,r=75,gap=items.length>1?.013:0
  const at=(t,rad)=>(100+rad*Math.sin(t*2*Math.PI)).toFixed(2)+' '+(100-rad*Math.cos(t*2*Math.PI)).toFixed(2)
  let start=0
  const slices=items.map(({n,i})=>{
   const size=Math.max(n/out,.018)/sum,from=start+gap,to=start+size-gap*.2,big=to-from>.5?1:0
   start+=size
   const attrs=' data-act="category" data-v="'+i+'"',title='<title>'+categories[i]+' · '+money(n)+'</title>'
   if(items.length===1)return '<circle cx="100" cy="100" r="85" fill="none" stroke="'+palette[i]+'" stroke-width="24"'+attrs+'>'+title+'</circle>'
   const end=Math.max(to,from+.002)
   return '<path d="M'+at(from,R)+' A'+R+' '+R+' 0 '+big+' 1 '+at(end,R)+' L'+at(end,r)+' A'+r+' '+r+' 0 '+big+' 0 '+at(from,r)+' Z" fill="'+palette[i]+'" stroke="'+palette[i]+'" stroke-width="4" stroke-linejoin="round"'+attrs+'>'+title+'</path>'
  }).join('')
  const top=items[0].n
  const rows=items.map(({n,i})=>{
   const pct=n*100/out
   return link('category',i,'<i></i><span>'+categories[i]+'</span><small>'+(pct<1?'<1':Math.round(pct))+'%</small><b>'+money(n)+'</b><em><u style="width:'+Math.max(2,n*100/top)+'%"></u></em>','legendRow').replace('<button ','<button style="--dot:'+palette[i]+'" ')
  })
  const total=money(out)
  return '<div class="pieBox"><div class="pieRing"><svg class="pie" viewBox="0 0 200 200" aria-hidden="true">'+slices+'</svg><div class="pieTotal"><small>Gastos do mês</small><strong'+(total.length>12?' class="long"':'')+'>'+esc(total)+'</strong></div></div>'+
   '<div class="pieList">'+(rows.length>6?rows.slice(0,5).join('')+'<details><summary>Mais '+(rows.length-5)+' categorias'+icon('right',15)+'</summary>'+rows.slice(5).join('')+'</details>':rows.join(''))+'</div></div>'
 }
 function expenseRows(items,group=false){
  return items.map((x,j)=>(group&&x.date!==items[j-1]?.date?'<h3 class="dateGroup">'+(x.date===day()?'Hoje':fmt(x.date,{day:'numeric',month:'short',year:'numeric'}))+'</h3>':'')+row(x.purchase?'cardPart':'editM',x.purchase?state.bills.indexOf(x.purchase):state.money.indexOf(x.source||x),x.name,(group?'':short(x.date)+' · ')+(x.adjustment?'Ajuste':x.amount>0?isRefund(x)?'Reembolso':x.category||'Receita':x.category||category(x.name))+(x.refunded?' · '+money(x.refunded)+' devolvido':''),'<b class="'+(x.amount>0?'gain':'')+'" style="white-space:nowrap">'+money(x.amount)+'</b>')).join('')||line('Nenhum lançamento neste período.')
 }
 on('category',v=>{
  const f=finances(),i=+v
  modal(categories[i],valueFor(i,f)+expenseRows(spendingItems(month()).filter(x=>x.amount<0&&!x.adjustment&&(x.category||category(x.name))===categories[i]))+link('budget',i,'Ajustar orçamento','wide primary'))
 })
 function valueFor(i,f){
  const n=f.spent[i],max=f.limits[i]
  return Desk.value(money(n),max?(n>max?'Acima do limite em ':'Restam ')+money(Math.abs(max-n)):'Gastos no mês')
 }
 function reminder({bills}){
  return bills.map(x=>row('billSettle',x.i+','+x.when,x.name,fmt(x.when,{dateStyle:'short'})+(x.income?' · A receber':x.when<day()?' · Vencida':'')+(x.cardId?' · Ver fatura':' · Registrar'),'<b>'+money(x.amount)+'</b>')).join('')||line('Sem pagamentos pendentes neste mês.')
 }
 on('billSettle',v=>{const [i,when]=v.split(',');pay(+i,when)})
 on('income',()=>billForm(-1,true))
 on('balanceAdjust',()=>form('Ajustar saldo',line('O ajuste atualiza o saldo de hoje sem alterar receitas e gastos.')+
  field('Saldo atual em reais','amount',Desk.decimal(balance(day())),'text','inputmode="decimal" required'),'Ajustar saldo',d=>{
   const undo=checkpoint(['money'])
   if(!setBalanceBR(d.amount))return warn('Confira o saldo.')
   date=day();if(save()){dlg.close();render(false);note('Saldo atualizado',undo)}
  }))
 on('cancelParts',v=>{
  const id=state.bills[v].purchaseId
  if(!id)return
  Desk.remove('Cancelar compra?','Todas as parcelas em aberto desta compra serão removidas. Os pagamentos já lançados permanecem.',()=>{
   state.bills=state.bills.filter(b=>b.purchaseId!==id||state.money.some(x=>x.ref===b.id+':'+b.date.slice(0,7)))
  })
 })
 on('hideMoney',()=>{state.hideMoney=!state.hideMoney;save();render(false)
  const button=main.querySelector('[data-act=hideMoney]')
  if(!button)return
  button.focus({preventScroll:true})
  if(Motion.reduced())return
  // Só a nova representação é animada. Nunca reter uma cópia visível do saldo.
  const hidden=state.hideMoney
  const fields=button.closest('.workPanel').querySelectorAll('.workBanner strong,.workScale b')
  fields.forEach((el,i)=>el.animate([
   {filter:'blur(6px)',opacity:.12,translate:'0 '+(hidden?-5:5)+'px'},
   {filter:'blur(0px)',opacity:1,translate:'0 0'}
  ],{id:'privacyChange',duration:340,delay:i*32,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'}))
  button.querySelector('svg')?.animate([{scale:'1 1'},{scale:'1 .14',offset:.34},{scale:'1 1'}],
   {id:'eyeBlink',duration:325,easing:'ease-in-out'})
 })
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
  const carry=f.late.length?panel('Vencidas de meses anteriores',reminder({bills:f.late})):''
  const prefs=state.profile?.finance||{}
  const start=!state.money.length?panel('Comece aqui',buttons(link('balanceAdjust',0,'Ajustar saldo'),link('stmt-pick',0,'Importar extrato','soft'),fixed)):''
  if(tab===0)return start+panel('Seu mês',banner(date===day()?'Saldo hoje':(date>day()?'Saldo previsto para ':'Saldo em ')+short(date),money(balance(date)),f.free===balance(date)?'Nada mais previsto para este mês':'No fim do mês deve ficar '+money(f.free),f.free===balance(date)?'':link('monthEnd',0,'Entenda a conta','bannerLink'))+
   stats(['Entradas',money(f.income)],['Gastos por compra',money(f.out)])+line([prefs.payday?'Pagamento dia '+prefs.payday:'',prefs.income?'Renda '+money(prefs.income*100):'',prefs.save?'Reserva desejada '+money(prefs.save*100):''].filter(Boolean).join(' · '))+(state.money.length?buttons(add,link('section',1,'Ver extrato','soft'))+'<details><summary>Contas e ajustes</summary>'+buttons(fixed,split,link('balanceAdjust',0,'Ajustar saldo','soft'))+'</details>':buttons(add))+alerts(f).map(line).join(''),link('hideMoney',0,eyeMarkup(),'soft'))+carry+
   '<div class="overviewPie">'+panel('Gastos por categoria',pie(f),link('section',3,'Limites','soft'))+'</div>'+
   panel('A pagar · '+money(f.pending),reminder(f),link('section',2,'Contas','soft'))+
   panel('Últimos lançamentos',expenseRows(f.items.slice(0,4)),link('section',1,'Ver todos','soft'))
  if(tab===1)return '<div class="widePanel">'+panel('Extrato',stats(['Entradas',money(f.income)],['Saídas',money(-netMoney().filter(x=>x.date.startsWith(month())).reduce((s,x)=>s+(x.amount<0&&!x.adjustment?x.amount:0),0))])+
   '<div class="ledgerTools">'+field('Buscar em todos os meses','find','','search','id="ledgerSearch" placeholder="Descrição, categoria ou valor"')+'<select id="ledgerFilter" aria-label="Filtrar lançamentos"><option value="">Todos os tipos</option><option value="-1">Saídas</option><option value="1">Entradas</option></select></div><div id="entries">'+expenseRows(f.items,true)+'</div>',add)+'</div>'
  if(tab===2)return carry+panel('Vencimentos',Desk.value(money(f.pending),'Em aberto neste mês · selecione para pagar')+reminder(f)+buttons(fixed,link('income',0,'Receita fixa','soft'),split))+
   panel('Contas fixas',(state.bills||[]).map((x,i)=>x.repeat&&!x.stop?row('bill',i,x.name,'Todo dia '+x.date.slice(-2)+' · '+money(x.amount)):'' ).join('')||line('Cadastre o primeiro vencimento e o Nico repete todo mês.'))
  return panel('Limites mensais',line('Toque numa categoria para definir o limite. Ele continua valendo nos próximos meses até você mudar.')+
   categories.map((c,i)=>({c,i,score:f.limits[i]?1+f.spent[i]/f.limits[i]:f.spent[i]?1:0})).sort((a,b)=>b.score-a.score).map(({c,i})=>row('budget',i,c,f.limits[i]?money(f.spent[i])+' de '+money(f.limits[i]):money(f.spent[i])+' gastos',f.limits[i]?'<b>'+Math.round(f.spent[i]*100/f.limits[i])+'%</b>':icon('plus')).replace('class="workRow"',f.limits[i]&&f.spent[i]>f.limits[i]?'class="workRow overLimit"':'class="workRow"')+(f.limits[i]?meter(100*f.spent[i]/f.limits[i]):'')).join(''))+
   ((state.catRules||[]).length?panel('Regras de categoria',line('Criadas quando você corrige a categoria de um lançamento.')+(state.catRules||[]).map((r,k)=>row('dropRule',k,'“'+r.k+'”','Sempre '+r.c,icon('trash',16))).join('')):'')+
   panel('Projeção',banner('Saldo previsto no fim do mês',money(f.free),'Saldo acumulado até o fim do mês menos '+money(f.pending)+' a pagar neste mês.')+alerts(f).map(line).join('')+buttons(link('goalForm','','Criar meta de economia')))
 }
 on('dropRule',k=>Desk.drop(()=>{state.catRules.splice(+k,1)},'Regra excluída'))
 document.addEventListener('input',e=>{
  if(!['ledgerSearch','ledgerFilter'].includes(e.target.id))return
  const q=plain($('#ledgerSearch').value),type=+$('#ledgerFilter').value
  const matches=state.money.filter(x=>(!type||Math.sign(x.amount)===type)&&(!q||Math.abs(x.amount)===amountOf(q)||plain([x.name,x.category,x.amount>0?'receita':'despesa',money(x.amount)].join(' ')).includes(q)))
  $('#entries').innerHTML=expenseRows(q||type?matches.sort((a,b)=>b.date.localeCompare(a.date)):finances().items,true)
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
  chat(1);send('Quero juntar '+Desk.decimal(amountOf(d.amount))+' em '+d.months+' meses')
 }))
 // De onde vem o saldo do fim do mês, linha por linha.
 on('monthEnd',()=>{
  const f=finances(),now=balance(date),end=month()+'-31',ahead=state.money.filter(x=>paidOn(x)>date&&x.date<=end)
  const plus=ahead.filter(x=>x.amount>0).reduce((s,x)=>s+x.amount,0),minus=-ahead.filter(x=>x.amount<0).reduce((s,x)=>s+x.amount,0)
  const income=f.bills.reduce((s,b)=>s+(b.income?b.amount:0),0),bills=f.pending+f.late.reduce((s,b)=>s+b.amount,0)
  const part=(k,v,sign)=>v?'<div class="careLine"><span>'+k+'</span><b>'+(sign||'')+money(v)+'</b></div>':''
  modal('Saldo no fim do mês',part(date===day()?'Você tem hoje':'Saldo em '+short(date),now)+part('Entradas já lançadas para os próximos dias',plus,'+ ')+part('Gastos já lançados para os próximos dias',minus,'− ')+part('Receitas fixas a receber',income,'+ ')+part('Contas a pagar',bills,'− ')+
   '<div class="careLine total"><span>Deve ficar</span><b>'+money(f.free)+'</b></div><p class="fine">'+'Conta só o que já está lançado no app: contas a pagar, receitas fixas e lançamentos com data futura.'+'</p>')
 })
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
    const purchaseId=crypto.randomUUID()
    for(const [j,x] of rows.entries())(state.bills??=[]).push({purchaseId,id:crypto.randomUUID(),name:d.name+' · '+(j+1)+'/'+rows.length,category:d.category||category(d.name),date:x.date,amount:x.cents})
   },'Parcelas criadas')
  })
 }))
 on('period',v=>{
  const d=new Date(month()+'-01T12:00')
  d.setMonth(d.getMonth()+(+v)+1,0)
  if(day(d)>'2200-12-31'||day(d)<'1900-01-01')return
  Continuity.changeDay(+v?day(d):day())
 })
 function query(q){
  const f=finances(day().slice(0,7))
  if(/quanto (eu )?(gastei|gasto)|gastos (do mes|deste mes)|minhas despesas/.test(q)){
   const i=categories.findIndex(c=>q.includes(plain(c))||category(q)===c&&c!=='Outros')
   return response(1,'Neste mês você gastou '+money(i>=0?f.spent[i]:f.out)+(i>=0?' com '+categories[i].toLowerCase():' no total')+'.')
  }
  if(/contas (a pagar|pendentes)|quanto (eu )?(vou pagar|falta pagar)|vencimentos/.test(q))return response(1,f.pending?'Faltam pagar '+money(f.pending)+' neste mês.'+(f.bills.length?' A próxima conta vence '+(f.bills[0].when===day()?'hoje':f.bills[0].when===shift(day(),1)?'amanhã':'em '+short(f.bills[0].when).replace(/\.$/,''))+'.':''):'Nenhuma conta em aberto neste mês. Tudo em dia!')
  if(/orcamento|saldo previsto|conta fixa|parcelar/.test(q))return response(1,'Se tudo correr como previsto, você fecha o mês com '+money(f.free)+'.'+(f.free<0?' Vale rever os limites e as contas fixas.':''))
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
 const payment=b=>!outstanding(b)&&state.money.find(m=>m.ref===b.id+':'+b.date.slice(0,7))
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
  const used=all.reduce((n,b)=>n+outstanding(b),0)
  return {current,open,used,total:sum(current),pending:open.reduce((n,b)=>n+outstanding(b),0)}
 }
 function visual(title,caption,amount,used,limit){
  return '<div class="plastic">'+icon('credit',32)+'<span>'+esc(title)+'</span><small>'+esc(caption)+'</small><strong>'+esc(money(amount))+'</strong>'+
   meter(limit?100*used/limit:0)+'<small>'+esc(limit?(used>limit?'Acima do limite em '+money(used-limit):money(limit-used)+' livres de '+money(limit)):'Fechamento, limite e parcelas')+'</small></div>'
 }
 function page(){
  const m=date.slice(0,7)
  if(!cards().length)return panel('Meu primeiro cartão','<div class="emptyCard">'+icon('credit',30)+'<strong>Organize suas faturas</strong><span>Informe o fechamento e o vencimento.</span></div>'+buttons(link('creditCard',-1,icon('plus',17)+'Adicionar cartão'))+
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
   moneyField('Valor do pagamento','amount',f.pending)+field('Data de pagamento','date',day(),'date','required min="1900-01-01" max="'+day()+'"')+line('O pagamento pode ser parcial. O restante continua pendente. Nenhum dinheiro será transferido.'),'Confirmar pagamento',d=>{
   let remaining=amountOf(d.amount)
   if(!remaining||remaining>f.pending)return warn('Informe um valor até o saldo pendente.')
   change(()=>{
    for(const b of f.open){
     const part=Math.min(remaining,outstanding(b))
     if(part)state.money.push({name:b.name,category:b.category,date:d.date,amount:-part,ref:b.id+':'+m,cardId:c.id})
     remaining-=part
    }
   },'Pagamento registrado')
  })
 })
 on('cardPart',v=>{
  const b=state.bills[v],paid=payment(b)
  const rows=state.bills.filter(x=>x.purchaseId===b.purchaseId&&outstanding(x)===x.amount)
  modal('Detalhes da compra',line(b.name+' · '+b.category)+Desk.value(money(b.amount),'Compra em '+fmt(b.purchaseDate,{dateStyle:'medium'}))+
   (paid?line('Pago em '+fmt(paid.date,{dateStyle:'medium'}))+link('reversePart',v,'Desfazer este lançamento','danger'):
    line('Vence em '+fmt(b.date,{dateStyle:'medium'}))+link('dropCharge',v,'Remover parcelas em aberto ('+rows.length+')','danger')))
 })
 on('reversePart',v=>{
  const b=state.bills[v],x=payment(b)
  if(x)Desk.remove('Desfazer pagamentos?', 'Devolve '+money(b.amount)+' à fatura e remove todos os pagamentos desta parcela.',()=>{state.money=state.money.filter(y=>y.ref!==x.ref)})
 })
 on('dropCharge',v=>{
  const id=state.bills[v].purchaseId
  Desk.remove('Remover compra?','As parcelas em aberto serão removidas de todas as faturas. Pagamentos registrados permanecem.',()=>{
   state.bills=state.bills.filter(b=>b.purchaseId!==id||outstanding(b)<b.amount)
  })
 })
 Desk.addTool(1,{label:'Cartões',page,schedule,invoice,match:/\bfaturas?\b|cartao (de )?credito|cartoes de credito/,describe:()=>{
  const value=cards().reduce((a,c)=>a+invoice(c,day().slice(0,7)).pending,0)
  return cards().length?'Faturas em aberto neste mês · '+money(value)+'. Posso mostrar as compras de cada cartão.':'Cadastre o apelido, limite e datas do cartão para prever as faturas. Não envie dados bancários.'
 }})
})()
