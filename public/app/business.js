// Unyo Business: a empresa organizada junto. Cada pessoa tem a própria equipe de assistentes;
// a empresa compartilha só o que é dela (tarefas, funil, caixa e os números do negócio).
const Team=(()=>{
 let G
 const STAGES=['Contato','Proposta','Negociação','Ganha','Perdida']
 const today=()=>day()
 function tasks(a){
  const g=a.g(),L=a.list('tasks').slice().sort((x,y)=>(x.done-y.done)||(x.date||'9').localeCompare(y.date||'9'))
  const mine=L.filter(t=>t.owner===g.me&&!t.done),late=mine.filter(t=>t.date&&t.date<today()).length
  return '<div class="teamhead"><span>'+(mine.length?mine.length+(mine.length>1?' tarefas suas':' tarefa sua')+(late?' · '+late+' atrasada'+(late>1?'s':''):''):'Nenhuma tarefa sua em aberto')+'</span>'+btn('biz-task',-1,icon('plus',16)+'Tarefa','soft')+'</div>'+
   (L.length?L.map(t=>'<div class="trow'+(t.done?' done':'')+'">'+btn('biz-done',t.id,icon('check',15),'check',(t.done?'Reabrir ':'Concluir ')+esc(t.name))+
    btn('biz-task',t.id,'<b>'+esc(t.name)+'</b><small>'+(t.date?'<span class="'+(!t.done&&t.date<today()?'lateTag':'')+'">'+(t.date===today()?'Hoje':'até '+fmt(t.date,{weekday:'short',day:'numeric'}))+'</span> · ':'')+a.dot(t.owner)+a.who(t.owner)+(t.by&&t.by!==t.owner?' · pedido por '+a.who(t.by).toLowerCase():'')+'</small>','tmain')+'</div>').join('')
   :'<p class="empty">Crie a primeira tarefa e escolha quem cuida dela.</p>')
 }
 function deals(a){
  const L=a.list('deals'),open_=L.filter(d=>d.stage<3),won=L.filter(d=>d.stage===3),sum=x=>x.reduce((s,d)=>s+(d.amount||0),0)
  return '<div class="sublines"><div><span>Em aberto</span><b>'+money(sum(open_))+'</b></div><div><span>Ganhas</span><b>'+money(sum(won))+'</b></div></div>'+
   '<div class="teamhead"><span>'+open_.length+(open_.length===1?' oportunidade aberta':' oportunidades abertas')+'</span>'+btn('biz-deal',-1,icon('plus',16)+'Oportunidade','soft')+'</div>'+
   (L.length?L.slice().sort((x,y)=>(x.stage>=3)-(y.stage>=3)||y.amount-x.amount).map(d=>'<div class="trow'+(d.stage===4?' done':'')+'">'+btn('biz-deal',d.id,'<b>'+esc(d.name)+'</b><small><span class="stage s'+d.stage+'">'+STAGES[d.stage]+'</span> · '+a.dot(d.owner)+a.who(d.owner)+'</small>','tmain')+'<em class="tval">'+money(d.amount)+'</em></div>').join('')
   :'<p class="empty">Anote o primeiro cliente e quem vai cuidar dele.</p>')
 }
 function cash(a){
  const L=a.list('cash').slice().sort((x,y)=>y.date.localeCompare(x.date))
  return '<div class="teamhead"><span>Entradas e saídas da empresa</span>'+btn('biz-cash',-1,icon('plus',16)+'Lançar','soft')+'</div>'+
   (L.length?L.slice(0,40).map(x=>'<div class="trow">'+btn('biz-cash',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+(x.kind==='fixed'?'custo fixo':x.kind==='var'?'custo variável':x.amount>0?'venda':'saída')+' · '+a.who(x.by).toLowerCase()+'</small>','tmain')+'<em class="tval'+(x.amount>0?' pos':'')+'">'+(x.amount>0?'+':'−')+money(Math.abs(x.amount))+'</em></div>').join('')
   :'<p class="empty">Lance vendas e custos: a Zuri usa esses números para calcular o faturamento e o lucro.</p>')
 }
 function products(a){
  const L=a.list('products')
  return '<div class="teamhead"><span>Preço e custo de cada produto ou serviço</span>'+btn('biz-prod',-1,icon('plus',16)+'Produto','soft')+'</div>'+
   (L.length?L.map(p=>{const mg=p.price?(p.price-(p.cost||0))/p.price:0;return '<div class="trow">'+btn('biz-prod',p.id,'<b>'+esc(p.name)+'</b><small>custo '+money(p.cost||0)+' · sobra <span class="'+(mg<.3?'lateTag':'')+'">'+Math.round(mg*100)+'%</span></small>','tmain')+'<em class="tval">'+money(p.price)+'</em></div>'}).join('')
   :'<p class="empty">Cadastre o que você vende com preço e custo. A Zuri usa isso para calcular a margem de cada um.</p>')
 }
 function forms(e){
  const b=e.target.closest('[data-act^="biz-"]');if(!b||!G?.data)return
  const a=G.api,g=a.g(),v=b.dataset.v,find=(k,id)=>a.list(k).find(x=>x.id===id)
  switch(b.dataset.act){
   case 'biz-task':{const t=find('tasks',v)
    a.form(t?'Tarefa da empresa':'Nova tarefa da empresa',field('Tarefa','name',t?.name||'','text','required maxlength="70" placeholder="Ex.: Enviar orçamento para a Clara"')+'<div class="two">'+field('Prazo (opcional)','date',t?.date||'','date')+field('Horário (opcional)','time',t?.time||'','time')+'</div>'+a.memberSelect('owner',t?.owner||g.me,'Responsável')+
     '<label>Detalhes (opcional)<textarea name="notes" maxlength="300" rows="2">'+esc(t?.notes||'')+'</textarea></label>',
     d=>a.change(p=>{const L=p.tasks??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),date:d.date||'',time:d.time||'',owner:d.owner,notes:(d.notes||'').trim()};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val,done:false,by:g.me})},t?'Tarefa salva':d.owner===g.me?'Tarefa criada':'Tarefa enviada para '+a.who(d.owner)),t?'tasks|'+v:null);break}
   case 'biz-done':a.change(p=>{const t=(p.tasks||[]).find(x=>x.id===v);if(t){t.done=!t.done;t.doneAt=t.done?today():null}},null);break
   case 'biz-deal':{const x=find('deals',v)
    a.form(x?'Oportunidade':'Nova oportunidade',field('Cliente ou negócio','name',x?.name||'','text','required maxlength="60"')+field('Valor (opcional)','amount',x?.amount?(x.amount/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','inputmode="decimal" placeholder="0,00"')+
     '<label>Etapa<select name="stage">'+STAGES.map((s,i)=>'<option value="'+i+'"'+((x?.stage??0)===i?' selected':'')+'>'+s+'</option>').join('')+'</select></label>'+a.memberSelect('owner',x?.owner||g.me,'Responsável'),
     d=>a.change(p=>{const L=p.deals??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),amount:amountOf(d.amount),stage:+d.stage,owner:d.owner};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:g.me,created:today()})},'Funil atualizado'),x?'deals|'+v:null);break}
   case 'biz-prod':{const x=find('products',v),val=n=>n?(n/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):''
    a.form(x?'Produto':'Novo produto ou serviço',field('Nome','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Bolo de pote"')+'<div class="two">'+field('Preço de venda','price',val(x?.price),'text','required inputmode="decimal" placeholder="0,00"')+field('Custo por unidade','cost',val(x?.cost),'text','inputmode="decimal" placeholder="0,00"')+'</div>',
     d=>{const price=amountOf(d.price);if(!price){note('Confira o preço.',null,'error');return false}
      return a.change(p=>{const L=p.products??=[],y=L.find(q=>q.id===v),nv={name:d.name.trim(),price,cost:amountOf(d.cost)};if(y)Object.assign(y,nv);else L.push({id:a.uid(),...nv})},'Produto salvo')},x?'products|'+v:null);break}
   case 'biz-cash':{const x=find('cash',v),k=x?.kind||(x&&x.amount>0?'sale':'sale')
    a.form(x?'Movimentação':'Lançar no caixa da empresa','<label>Tipo<select name="kind"><option value="sale"'+(k==='sale'?' selected':'')+'>Venda (entrada)</option><option value="var"'+(k==='var'?' selected':'')+'>Custo variável (produto, material, taxa)</option><option value="fixed"'+(k==='fixed'?' selected':'')+'>Custo fixo (aluguel, salários, internet)</option><option value="other"'+(k==='other'?' selected':'')+'>Outra saída</option></select></label>'+
     field('Descrição','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Venda para a Clara"')+'<div class="two">'+field('Valor','amount',x?(Math.abs(x.amount)/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','required inputmode="decimal" placeholder="0,00"')+field('Data','date',x?.date||today(),'date','required')+'</div>'+
     (a.list('products').length?'<label>Produto (opcional)<select name="product"><option value="">—</option>'+a.list('products').map(p=>'<option value="'+p.id+'"'+(x?.product===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>':'')+
     field('Quantidade vendida (opcional)','qty',x?.qty||'','number','min="1" max="100000" inputmode="numeric"'),
     d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
      return a.change(p=>{const L=p.cash??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),amount:d.kind==='sale'?n:-n,kind:d.kind,date:d.date,qty:+d.qty||null,product:d.product||null};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:g.me})},'Caixa atualizado')},x?'cash|'+v:null);break}
  }
 }
 document.addEventListener('click',forms)
 G=Group('business',{
  feature:'business',label:'Empresa',create:'Criar minha empresa',nameLabel:'Nome da empresa',namePh:'Ex.: Doces da Ana',ownerLabel:'responsável pela empresa',
  wall:'Só o que está aqui é da empresa. Sua saúde, suas finanças pessoais e seu diário continuam só seus.',
  pitch:{title:'Unyo Business',faces:[3,6,1],lead:'Você e sua equipe, cada pessoa com a própria equipe de assistentes, e a Zuri cuidando dos números do negócio.',items:['Tarefas com responsável e prazo, na rotina de cada um','Funil de vendas e caixa da empresa','Zuri calcula faturamento e lucro e dá dicas para vender mais','Até 20 pessoas por empresa']},
  top:a=>typeof Zuri!=='undefined'?Zuri.card(a):'',
  tabs:[['tasks','Tarefas',tasks],['deals','Funil',deals],['cash','Caixa',cash],['products','Produtos',products]]
 })
 // Na área da Zuri (Negócios), o resumo da empresa aparece no topo quando ela existe.
 function panel(){
  if(!user||!Plans.has('zuri'))return ''
  if(!G.data){G.load().then(d=>{if(d&&Desk.index===3)render()}).catch(()=>{});return ''}
  return '<div class="zpanel">'+Zuri.card(G.api)+'</div>'
 }
 return {page:()=>G.page(),open:()=>go(5),group:G,panel}
})()
