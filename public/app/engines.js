// Finance rules work in integer centavos; forecasts never affect the ledger.
const categories=['Alimentação','Moradia','Transporte','Saúde','Educação','Lazer','Assinaturas','Outros','Compras','Pets','Cuidados','Investimentos','Tarifas']
const incomes=['Salário','Freelance','Vendas','Reembolso','Rendimentos','Outras receitas']
// Uma cor por categoria, na mesma ordem: gráfico do Nico e lista do extrato.
const categoryColors=['#ff752e','#4067ef','#31b9c2','#00a97e','#ed4386','#f7b21f','#8d54e6','#80879b','#bc6e45','#008c99','#aa58b2','#27744a','#664ad6']
// Regras da pessoa: "sempre que aparecer X, é categoria Y" (criadas ao corrigir um lançamento).
const ruleKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim()
function category(name){
 const rk=ruleKey(name),rule=(state.catRules||[]).find(r=>r.k&&rk===r.k);if(rule&&categories.includes(rule.c))return rule.c
 const s=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const i=[/almoco|jantar|mercado|restaurante|ifood|padaria|comida|cafe|lanche|pizza/,/aluguel|condominio|energia|luz|agua|internet|iptu/,/uber|gasolina|taxi|transporte|onibus|metro|combustivel/,/medic|farmacia|hospital|consulta|exame|terapia|saude|dentista/,/escola|curso|livro|faculdade/,/cinema|viagem|show|praia/,/netflix|spotify|assinatura|streaming/].findIndex(r=>r.test(s))
 if(i>=0)return categories[i]
 return categories[8+[/shopping|roupa|amazon|loja/,/\bpet|veterinar|racao/,/cabelo|salao|barbear/,/aplicacao|investimento|tesouro/,/tarifa|anuidade|taxa bancaria/].findIndex(r=>r.test(s))]
}
// Dinheiro que voltou (devolução de Pix, estorno) é reembolso, não renda nova.
function incomeCategory(name){return /\b(?:devoluc|devolvid|reembols|estorn)/.test(ruleKey(name))?'Reembolso':'Outras receitas'}
function categoryField(selected){
 return '<label>Categoria<select name="category"><option value="">Identificar pela descrição</option>'+categories.concat(incomes).map(c=>'<option '+(selected===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'
}
function numberBR(raw){
 const s=String(raw??'').replace(/^\s*R\$\s*/i,'').trim()
 if(!/^(?:\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,\d{1,2})?$/.test(s)&&!/^\d{1,9}\.\d{1,2}$/.test(s))return null
 const n=Number(s.replace(/\.(?=\d{3}(?:\.|,|$))/g,'').replace(',','.'))
 return Number.isFinite(n)&&n<=999999999.99?n:null
}
const localNum=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2})
function amountOf(raw){return Math.round((numberBR(raw)||0)*100)}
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
  const amount=b.cardId?outstanding(b):b.amount
  return !amount||!b.cardId&&state.money.some(x=>x.ref===ref)?[]:[{...b,amount,i,when,ref}]
 }).sort((a,b)=>a.when.localeCompare(b.when))
}
function outstanding(b){
 const ref=b.id+':'+b.date.slice(0,7)
 return Math.max(0,b.amount+state.money.reduce((s,x)=>s+(x.ref===ref?x.amount:0),0))
}
function overdueBills(until=day()){
 const paid=new Set(state.money.map(x=>x.ref))
 return (state.bills||[]).flatMap((b,i)=>{
  const entries=[]
  if(!b.date||b.date>=until||b.date<'1900-01-01')return entries
  for(let m=b.date.slice(0,7);m<until.slice(0,7)&&(!b.stop||m<b.stop);m=shift(dueDate('2000-01-31',m),1).slice(0,7)){
   const ref=b.id+':'+m,amount=b.cardId?outstanding(b):b.amount
   if(amount&&!b.income&&(b.cardId||!paid.has(ref)))entries.push({...b,amount,i,ref,when:dueDate(b.date,m)})
   if(!b.repeat)break
  }
  return entries.sort((a,b)=>b.when.localeCompare(a.when))
 }).sort((a,b)=>a.when.localeCompare(b.when))
}
function adjustBalance(target,at=day(),batch){
 const amount=target-balance(at)
 if(amount)state.money.push({name:'Ajuste de saldo',date:at,amount,adjustment:true,batch,category:'Outros'})
}
function finance(section=0){
 if(view===1&&Desk.index===1){dlg.close();render(false);return}
 Desk.open(1,'pushState',date,section)
}
function billForm(i,receipt=false){
 const b=state.bills?.[i],income=b?.income||receipt,f=state.profile?.finance
 modal(income?'Receita fixa':'Despesa fixa','<form>'+field('Descrição','name',b?.name||(income?'Salário':''),'text','required maxlength="64"')+
 field('Valor mensal em reais','amount',b?Desk.decimal(b.amount):income&&f?.income?localNum(f.income):'','text','inputmode="decimal" required')+
 categoryField(b?.category||(income?'Salário':''))+field(income?'Primeiro recebimento':'Primeiro vencimento','date',b?.date||(income&&f?.payday?dueDate('2000-01-'+pad(f.payday),date.slice(0,7)):date),'date','required min="1900-01-01" max="2200-12-31"')+
 '<small>Repete no mesmo dia. Nos meses mais curtos, vence no último dia. Pagamentos já registrados permanecem no extrato.</small>'+submit(income?'Salvar receita fixa':'Salvar despesa fixa')+'</form>'+
 (b?btn('stop',i,'Encerrar a partir deste mês','danger'):''),d=>{
  const amount=amountOf(d.amount)
  if(!amount)return note('Confira o valor mensal.')
  const next={id:b?.id||crypto.randomUUID(),name:d.name.trim(),category:d.category||category(d.name),amount,income,date:d.date,repeat:true}
  if(b)state.bills[i]=next
  else (state.bills??=[]).push(next)
  date=d.date;save();render(false);finance()
 })
}
function pay(i,when=date){
 const b=projected(when.slice(0,7)).find(x=>x.i===i)
 if(!b)return finance()
 if(b.cardId){date=b.when;render(false);return Desk.run('invoice',state.creditCards.findIndex(c=>c.id===b.cardId))}
 modal(b.income?'Registrar recebimento':'Registrar pagamento','<h3>'+esc(b.name)+'</h3><p>Vencimento em '+fmt(b.when,{dateStyle:'short'})+'. Confirme apenas valores já realizados.</p><form>'+
 field(b.income?'Valor recebido':'Valor pago','amount',Desk.decimal(b.amount),'text','inputmode="decimal" required')+
 field(b.income?'Data do recebimento':'Data do pagamento','date',day(),'date','required max="'+day()+'"')+submit(b.income?'Confirmar recebimento':'Confirmar pagamento')+'</form>'+
 (b.repeat?btn('bill',i,b.income?'Editar receita fixa':'Editar despesa fixa','link wide'):btn('cancelBill',i,'Remover previsão','danger')+(b.purchaseId?btn('cancelParts',i,'Cancelar compra parcelada','danger'):'')),d=>{
  const amount=amountOf(d.amount)
  if(!amount)return note('Confira o valor.')
  if(state.money.some(x=>x.ref===b.ref))return
  state.money.push({name:b.name,category:b.category,amount:b.income?amount:-amount,date:d.date,ref:b.ref})
  date=d.date;save();render(false);finance()
 })
}
function careRequest(s){
 if(/^planejar consulta[.!?]?$/i.test(s))return [{agent:0,text:'Escolha o horário e, se quiser, adicione uma previsão de custo ao seu planejamento.',local:true,visit:true,ts:Date.now()}]
 if(!/\b(?:dor forte|dor intensa|falta de ar|dormência|não consigo mexer|mão fria|torci|torção|machuquei|lesionei|quebrei|dor (?:no|na|de)|dói|doendo|desloquei|fratura)/i.test(s))return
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
  if(Desk.modules[2].busy(d.date,d.time))return note('O Lume encontrou outro compromisso nesse horário.')
  const id=crypto.randomUUID()
  state.tasks.push({name:d.name,date:d.date,time:d.time,done:false,agent:0,visit:id})
  if(amount)(state.bills??=[]).push({id,amount,date:d.date,name:d.name,category:'Saúde'})
  date=d.date;if(Desk.index!==0)view=3;update('Adicionado à rotina');scrollTo(0,0)
 })
}

const shortcuts=['Saúde e consultas','Abrir finanças','Organizar meu dia','Calcular ponto de equilíbrio','Montar plano de estudos','Planejar um passeio','']
function specialize(i){
 if(i===0)return Desk.open(0)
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
 const p=state.profile?.study||{}
 modal('Plano de estudos','<form>'+field('Matéria','name',p.subject||p.goal||'','text','required maxlength="60"')+
 field('Dia da prova','exam',p.exam>day()?p.exam:'','date','required min="'+shift(day(),1)+'" max="2200-12-31"')+
 field('Minutos por sessão','minutes',p.minutes||25,'number','required min="5" max="240"')+submit('Prévia do plano')+'</form>',d=>{
  const days=Math.round((Date.parse(d.exam)-Date.parse(day()))/86400000)
  const count=Math.min(days,Math.max(3,Math.min(20,Math.ceil(days/5))))
  const slots=Array.from({length:count},(_,i)=>({
   name:(i===count-1?'Revisar erros':i%2?'Resolver exercícios':'Revisar conceitos')+' · '+d.name,
   duration:+d.minutes,date:shift(day(),Math.round(i*(days-1)/Math.max(1,count-1))),agent:4,time:'',done:false
  }))
  slots.push({name:'Prova · '+d.name,exam:true,date:d.exam,time:'',agent:4,done:false})
  modal('Revisões da Pipa',slots.map(x=>'<p>'+fmt(x.date,{dateStyle:'short'})+' · '+esc(x.name)+(x.duration?' · '+x.duration+' min':'')+'</p>').join('')+'<form>'+submit('Adicionar à rotina')+'</form>',()=>{
   const undo=checkpoint(['tasks','profile'])
   for(const x of slots)if(!state.tasks.some(t=>t.date===x.date&&t.name===x.name))state.tasks.push(x)
   ;(state.profile??={}).study={...p,exam:d.exam,subject:d.name,minutes:+d.minutes}
   if(Desk.index!==4)view=3
   date=slots[0].date;update();note('Prova e revisões na rotina',undo)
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

function setBalanceBR(raw){
 const n=numberBR(raw.trim().replace(/^-/,''))
 if(n==null)return false
 adjustBalance(Math.round(n*100)*(raw.trim().startsWith('-')?-1:1))
 return true
}

// Devolução cancela o lançamento original: mesma pessoa ou loja, até o valor que ainda resta dele.
// O saldo não muda; só os totais de gastos e entradas. Sem original encontrado, o lançamento fica como está.
const isRefund=x=>!x.adjustment&&!x.cardId&&(x.amount>0&&x.category==='Reembolso'||
 incomeCategory(x.name)==='Reembolso'&&['','Outras receitas','Outros'].includes(x.category||''))
const refundKey=name=>ruleKey(name).replace(/\b(?:recebimento|recebid[oa]|enviad[oa]|pagamento|compra|cartao|debito|credito|pix|devoluc\w*|devolvid\w*|reembols\w*|estorn\w*|de|do|da|no|na|em)\b/g,' ').replace(/\s+/g,' ').trim()
function netMoney(){
 const list=state.money||[],refunds=list.filter(isRefund)
 if(!refunds.length)return list
 const left=new Map(),gone=new Set(),keys=new Map(list.map(x=>[x,refundKey(x.name)]))
 const rest=x=>left.get(x)??x.amount
 for(const r of refunds.sort((a,b)=>a.date.localeCompare(b.date))){
  const k=keys.get(r);if(!k)continue
  const found=list.filter(x=>x!==r&&!x.adjustment&&!x.cardId&&!isRefund(x)&&x.date<=r.date&&keys.get(x)===k&&Math.sign(x.amount)===-Math.sign(r.amount)&&Math.abs(rest(x))>=Math.abs(r.amount))
   .sort((a,b)=>(rest(b)===-r.amount)-(rest(a)===-r.amount)||b.date.localeCompare(a.date))[0]
  if(found){left.set(found,rest(found)+r.amount);gone.add(r)}
 }
 return list.filter(x=>!gone.has(x)&&rest(x)).map(x=>left.has(x)?{...x,amount:rest(x),refunded:Math.abs(x.amount-rest(x)),source:x}:x)
}
// O extrato segue as datas de pagamento. A distribuição de gastos usa a data da compra.
function spendingItems(month,through=month+'-31'){
 const entries=netMoney().filter(x=>!x.adjustment&&!x.cardId&&x.date.startsWith(month)&&x.date<=through)
 for(const b of state.bills||[]){
  if(!b.cardId)continue
  const d=b.purchaseDate||b.date
  if(d.startsWith(month)&&d<=through)entries.push({name:b.name,category:b.category,date:d,amount:-b.amount,purchase:b})
 }
 return entries
}
function eyeMarkup(hidden=state.hideMoney){
 return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'+(hidden?'<path d="M3 3L21 21"/>':'')+'</svg><span>'+(hidden?'Mostrar':'Ocultar')+'</span>'
}
