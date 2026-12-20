// Finance rules work in integer centavos; forecasts never affect the ledger.
const categories=['Alimentação','Moradia','Transporte','Saúde','Educação','Lazer','Assinaturas','Outros']
function category(name){
 const s=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const i=[/almoco|jantar|mercado|restaurante|ifood|padaria|comida|cafe|lanche|pizza/,/aluguel|condominio|energia|luz|agua|internet|iptu/,/uber|gasolina|taxi|transporte|onibus|metro|combustivel/,/medic|farmacia|hospital|consulta|exame|terapia|saude|dentista/,/escola|curso|livro|faculdade/,/cinema|viagem|show|praia/,/netflix|spotify|assinatura|streaming/].findIndex(r=>r.test(s))
 return categories[i<0?7:i]
}
function categoryField(selected){
 return '<label>Categoria<select name="category"><option value="">Identificar pela descrição</option>'+categories.map(c=>'<option '+(selected===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'
}
function amountOf(raw){
 raw=raw.trim().replace(/\.(?=\d{3}(?:\.|,|$))/g,'')
 return /^\d{1,9}([,.]\d{1,2})?$/.test(raw)?Math.round(Number(raw.replace(',','.'))*100):0
}
function dueDate(first,month){
 const d=new Date(month+'-01T12:00')
 d.setMonth(d.getMonth()+1,0)
 return month+'-'+pad(Math.min(d.getDate(),Number(first.slice(-2))))
}
function projected(month){
 return (state.bills||[]).flatMap((b,i)=>{
  const when=b.repeat?dueDate(b.date,month):b.date
  if(when.slice(0,7)!==month||when<b.date||b.stop&&month>=b.stop)return []
  const ref=b.id+':'+month
  return state.money.some(x=>x.ref===ref)?[]:[{...b,i,when,ref}]
 }).sort((a,b)=>a.when.localeCompare(b.when))
}
function finance(month=date.slice(0,7),filter=''){
 const transactions=state.money.filter(x=>x.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date))
 const gains=transactions.filter(x=>x.amount>0).reduce((n,x)=>n+x.amount,0)
 const expenses=transactions.filter(x=>x.amount<0)
 const spent=-expenses.reduce((n,x)=>n+x.amount,0)
 const bills=projected(month)
 const pendingCost=bills.reduce((n,b)=>n+b.amount,0)
 const totals=categories.map(c=>-expenses.filter(x=>(x.category||category(x.name))===c).reduce((n,x)=>n+x.amount,0))
 const monthName=fmt(month+'-01',{month:'long',year:'numeric'})
 const rows=transactions.filter(x=>!filter||x.amount<0&&(x.category||category(x.name))===filter)
 modal('Finanças','<div class="dailyDate">'+btn('month',-1,icon('left'),'','Mês anterior')+btn('month',0,monthName)+btn('month',1,icon('right'),'','Próximo mês')+'</div>'+
 '<div class="ledger"><small>Saldo até '+fmt(date,{dateStyle:'short'})+'</small><strong>'+money(balance(date))+'</strong><div>Entradas '+money(gains)+' · Saídas '+money(spent)+'</div></div>'+
 btn('editM',-1,icon('plus')+'Novo lançamento','primary wide')+btn('bill',-1,icon('date')+'Despesa fixa mensal','link wide')+
 '<h3>A pagar · '+money(pendingCost)+'</h3>'+
 (bills.map(b=>btn('pay',b.i,'<span>'+esc(b.name)+'<small>'+fmt(b.when,{day:'numeric',month:'short'})+' · '+esc(b.category)+(b.repeat?' · Mensal':'')+'</small></span><b>'+money(b.amount)+'</b>','transaction')).join('')||'<small>Nada previsto neste mês.</small>')+
 ((state.bills||[]).some(b=>b.repeat&&!b.stop)?btn('manage',0,'Gerenciar contas fixas','wide link'):'')+
 (spent?'<h3>Gastos por categoria</h3>'+totals.map((n,i)=>n?btn('filter',i,'<span>'+categories[i]+'</span><b>'+money(n)+'</b><i style="width:'+n/spent*100+'%"></i>','expenseBar'):'').join(''):'')+
 '<h3>Extrato · '+(filter||'Mês')+'</h3>'+(filter?btn('filter',-1,'Limpar filtro','link'):'')+
 (rows.map(x=>btn('editM',state.money.indexOf(x),'<span>'+esc(x.name)+'<small>'+fmt(x.date,{dateStyle:'short'})+' · '+(x.amount>0?'Receita':esc(x.category||category(x.name)))+'</small></span><b>'+money(x.amount)+'</b>','transaction')).join('')||'<small>Sem lançamentos.</small>'))
}
function billForm(i){
 const b=state.bills?.[i]
 modal('Despesa fixa','<form>'+field('Descrição','name',b?.name||'','text','required maxlength="64"')+
 field('Valor mensal em reais','amount',b?(b.amount/100).toFixed(2):'','text','inputmode="decimal" required')+
 categoryField(b?.category)+field('Primeiro vencimento','date',b?.date||date,'date','required min="1900-01-01" max="2200-12-31"')+
 '<small>Repete no mesmo dia. Nos meses mais curtos, vence no último dia. Pagamentos já registrados permanecem no extrato.</small>'+submit('Salvar despesa fixa')+'</form>'+
 (b?btn('stop',i,'Encerrar a partir deste mês','danger'):''),d=>{
  const amount=amountOf(d.amount)
  if(!amount)return note('Confira o valor mensal.')
  const next={id:b?.id||crypto.randomUUID(),name:d.name.trim(),category:d.category||category(d.name),amount,date:d.date,repeat:true}
  if(b)state.bills[i]=next
  else (state.bills??=[]).push(next)
  date=d.date;save();render(false);finance()
 })
}
function pay(i){
 const b=projected(date.slice(0,7)).find(x=>x.i===i)
 if(!b)return finance()
 modal('Registrar pagamento','<h3>'+esc(b.name)+'</h3><p>Vencimento em '+fmt(b.when,{dateStyle:'short'})+'. Registre apenas pagamentos já realizados.</p><form>'+
 field('Valor pago','amount',(b.amount/100).toFixed(2),'text','inputmode="decimal" required')+
 field('Data do pagamento','date',day(),'date','required max="'+day()+'"')+submit('Confirmar pagamento')+'</form>'+
 (b.repeat?btn('bill',i,'Editar despesa fixa','link wide'):btn('cancelBill',i,'Remover previsão','danger')),d=>{
  const amount=amountOf(d.amount)
  if(!amount)return note('Confira o valor.')
  if(state.money.some(x=>x.ref===b.ref))return
  state.money.push({name:b.name,category:b.category,amount:-amount,date:d.date,ref:b.ref})
  date=d.date;save();render(false);finance()
 })
}
function health(){
 const visits=state.tasks.filter(x=>x.visit).sort((a,b)=>a.date.localeCompare(b.date))
 modal('Saúde e bem-estar','<div class="ledger wellness">'+face(0,61)+'<strong>Vivi</strong>Hábitos e consultas</div>'+
 btn('chat',0,icon('chat')+'Conversar com Vivi','primary wide')+btn('visit',0,icon('plus')+'Planejar consulta','wide link')+
 '<h3>Consultas planejadas</h3>'+(visits.map(x=>btn('jump',x.date,'<span>'+esc(x.name)+'<small>'+fmt(x.date,{dateStyle:'medium'})+' · '+esc(x.time)+'</small></span>'+icon(x.done?'check':'right'),'transaction')).join('')||'<small>Ainda não há consultas.</small>')+
 '<h3>Hábitos de hoje</h3>'+state.habits.map(x=>'<div class="transaction">'+esc(x.name)+icon(x.days.includes(day())?'check':'clock')+'</div>').join('')+btn('editH',-1,'Criar hábito','link wide'))
}
function careRequest(s){
 if(!/torci|torção|machuquei|lesionei|quebrei|dor (?:no|na|de)|dói|doendo|desloquei|fratura|planejar consulta/i.test(s))return
 const reply=(agent,text)=>({agent,text,local:true,ts:Date.now()})
 const warning='Se houver dor intensa, deformidade, dormência, mão fria ou pálida, dificuldade de mexer ou ferida aberta, procure urgência agora. Em emergência, ligue 192 no Brasil.'
 if(/deform|dor (forte|intensa)|dor no peito|falta de ar|dormência|não consigo mexer|fratura|quebrei|sangr|mão fria/i.test(s))
  return [reply(0,'Procure atendimento de urgência agora. Em emergência no Brasil, ligue 192. Não espere por um agendamento.')]
 const arm=/braço|punho|cotovelo|ombro/i.test(s)
 return [reply(0,arm?'Não consigo diagnosticar a lesão. Evite forçar ou tentar colocar o braço no lugar. Busque avaliação presencial hoje. '+warning:'Procure avaliação profissional. '+warning),
 reply(1,'Se souber o custo, posso registrá-lo como previsão em Saúde.'),
 {...reply(2,'Posso reservar um horário na rotina. A confirmação com a clínica fica com você.'),visit:true}]
}
function visit(){
 modal('Planejar consulta','<form>'+field('Descrição','name','Consulta médica','text','required maxlength="64"')+
 field('Dia','date',day(),'date','required min="'+day()+'" max="2200-12-31"')+field('Horário','time','','time','required')+
 field('Custo previsto em reais · opcional','amount','','text','inputmode="decimal" placeholder="0,00"')+
 '<small>Cria uma tarefa e uma previsão em Saúde. Não agenda com a clínica nem desconta o saldo.</small>'+submit('Adicionar à rotina')+'</form>',d=>{
  const amount=amountOf(d.amount)
  if(d.amount&&!amount)return note('Confira o valor ou deixe vazio.')
  if(state.tasks.some(x=>x.visit&&x.date===d.date&&x.time===d.time))return note('Já existe uma consulta nesse horário.')
  const id=crypto.randomUUID()
  state.tasks.push({name:d.name,date:d.date,time:d.time,done:false,agent:0,visit:id})
  if(amount)(state.bills??=[]).push({id,amount,date:d.date,name:d.name,category:'Saúde'})
  date=d.date;view=3;update('Adicionado à rotina');scrollTo(0,0)
 })
}

const shortcuts=['Saúde e consultas','Abrir finanças','Organizar meu dia','Calcular ponto de equilíbrio','Montar plano de estudos','Planejar um passeio','']
function specialize(i){
 if(i===0)return health()
 if(i===1)return finance()
 if(i===2)return chat(6,day())
 if(i===3)return business()
 if(i===4)return study()
 if(i===5)return outing()
}
function business(){
 const price=(label,key)=>field(label,key,'','text','inputmode="decimal" required placeholder="0,00"')
 modal('Ponto de equilíbrio','<form>'+price('Custos fixos mensais em reais','fixed')+price('Preço de venda por unidade','price')+price('Custo variável por unidade','cost')+submit('Calcular')+'</form><div id="result"></div>',d=>{
  const [fixed,price,cost]=[d.fixed,d.price,d.cost].map(amountOf)
  if(!price||!fixed||(!cost&&!/^0([,.]00?)?$/.test(d.cost)))return note('Confira os valores em reais.')
  const margin=price-cost
  $('#result').innerHTML=margin<=0?'<p>Com esse preço, cada venda cobre no máximo o custo variável. Revise o preço ou os custos.</p>':
   '<div class="ledger"><small>Para cobrir os custos</small><strong>'+Math.ceil(fixed/margin)+' un./mês</strong>Margem de contribuição de '+money(margin)+' por unidade.</div>'
 })
}
function study(){
 modal('Plano de estudos','<form>'+field('Matéria','name','','text','required maxlength="30"')+field('Dia da prova','exam','','date','required min="'+shift(day(),1)+'"')+
 field('Minutos por sessão','minutes','25','number','required min="5" max="180"')+submit('Prévia do plano')+'</form>',d=>{
  const slots=[['Revisar conceitos',7],['Resolver exercícios',3],['Revisar erros',1]].map(([action,before])=>({
    name:action+' · '+d.name+' · '+d.minutes+' min',date:shift(d.exam,-before),agent:4,time:'',done:false
  })).filter(x=>x.date>=day())
  modal('Revisões da Pipa',slots.map(x=>'<p>'+fmt(x.date,{dateStyle:'short'})+' · '+esc(x.name)+'</p>').join('')+'<form>'+submit('Adicionar à rotina')+'</form>',()=>{
   for(const x of slots)if(!state.tasks.some(t=>t.date===x.date&&t.name===x.name))state.tasks.push(x)
   view=3;date=slots[0].date;update('Revisões na rotina')
  })
 })
}
function outing(){
 modal('Planejar passeio','<form>'+field('Passeio','name','','text','required maxlength="52"')+field('Dia','date',day(),'date','required min="'+day()+'"')+field('Pessoas','people','2','number','required min="1" max="100"')+field('Orçamento total em reais','budget','0','text','inputmode="decimal" required')+submit('Dividir orçamento')+'</form>',d=>{
  const amount=amountOf(d.budget)
  if(!amount&&!/^0([,.]00?)?$/.test(d.budget))return note('Confira o orçamento.')
  modal('Passeio com Sol','<p>'+esc(d.name)+' · '+fmt(d.date,{dateStyle:'short'})+'</p><div class="ledger"><small>Limite por pessoa</small><strong>'+money(Math.floor(amount/Number(d.people)))+'</strong>Sem desconto no saldo.</div><form>'+submit('Adicionar à rotina')+'</form>',()=>{
   date=d.date;view=3
   state.tasks.push({name:d.name+' · '+money(amount),date,time:'',done:false,agent:5})
   update('Passeio adicionado')
  })
 })
}
