// Unyo Business: a empresa organizada junto. Cada pessoa tem a própria equipe de assistentes;
// a empresa compartilha só o que é dela (tarefas, funil, caixa e os números do negócio).
const Team=(()=>{
 let G
 const STAGES=['Contato','Proposta','Negociação','Ganha','Perdida']
 const today=()=>day()
 function tasks(a){
  const g=a.g(),L=a.list('tasks').slice().sort((x,y)=>(x.done-y.done)||(x.date||'9').localeCompare(y.date||'9'))
  const mine=L.filter(t=>t.owner===g.me&&!t.done),late=mine.filter(t=>t.date&&t.date<today()).length
  return '<div class="teamhead"><span>'+(mine.length?mine.length+(mine.length>1?' tarefas suas':' tarefa sua')+(late?' · '+late+' atrasada'+(late>1?'s':''):''):'Suas tarefas estão em dia.')+'</span>'+btn('biz-task',-1,icon('plus',16)+'Tarefa','soft')+'</div>'+
   (L.length?L.map(t=>'<div class="trow'+(t.done?' done':'')+'">'+btn('biz-done',t.id,icon('check',15),'check',(t.done?'Reabrir ':'Concluir ')+esc(t.name))+
    btn('biz-task',t.id,'<b>'+esc(t.name)+'</b><small>'+(t.date?'<span class="'+(!t.done&&t.date<today()?'lateTag':'')+'">'+(t.date===today()?'Hoje':'até '+fmt(t.date,{weekday:'short',day:'numeric'}))+'</span> · ':'')+a.dot(t.owner)+a.who(t.owner)+(t.by&&t.by!==t.owner?' · pedido por '+a.who(t.by).toLowerCase():'')+'</small>','tmain')+Comments.badge('business','tasks',t)+'</div>').join('')
   :'<p class="empty">Crie a primeira tarefa e escolha quem cuida dela.</p>')
 }
 function deals(a){
  const L=a.list('deals'),open_=L.filter(d=>d.stage<3),won=L.filter(d=>d.stage===3),sum=x=>x.reduce((s,d)=>s+(d.amount||0),0)
  return '<div class="grpstats"><div><span>Em aberto</span><b>'+money(sum(open_))+'</b></div><div><span>Ganhas</span><b>'+money(sum(won))+'</b></div></div>'+
   '<div class="teamhead"><span>'+open_.length+(open_.length===1?' oportunidade aberta':' oportunidades abertas')+'</span>'+btn('biz-deal',-1,icon('plus',16)+'Oportunidade','soft')+'</div>'+
   (L.length?L.slice().sort((x,y)=>(x.stage>=3)-(y.stage>=3)||y.amount-x.amount).map(d=>'<div class="trow'+(d.stage===4?' done':'')+'">'+btn('biz-deal',d.id,'<b>'+esc(d.name)+'</b><small><span class="stage s'+d.stage+'">'+STAGES[d.stage]+'</span> · '+a.dot(d.owner)+a.who(d.owner)+'</small>','tmain')+Comments.badge('business','deals',d)+'<em class="tval">'+money(d.amount)+'</em></div>').join('')
   :'<p class="empty">Anote o primeiro cliente e quem vai cuidar dele.</p>')
 }
 function cash(a){
  if(a.g().canMoney===false)return '<p class="empty">Os números da empresa ficam com o dono e os gestores.</p>'
  const L=a.list('cash').slice().sort((x,y)=>y.date.localeCompare(x.date))
  const n=Zuri.numbers(a.P(),today().slice(0,7))
  return Desk.banner(a.g().name+' · '+fmt(today(),{month:'long'}),(n.profit<0?'−':'')+money(Math.abs(n.profit)),'Entradas menos custos e outras saídas')+
   Desk.stats(['Entradas',money(n.rev)],['Saídas',money(n.vari+n.fixed+n.other)])+
   '<div class="teamhead"><span>Entradas e saídas da empresa</span>'+btn('biz-cash',-1,icon('plus',16)+'Lançar','soft')+'</div>'+
   (L.length?L.slice(0,40).map(x=>'<div class="trow">'+btn('biz-cash',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+(x.kind==='fixed'?'custo fixo':x.kind==='var'?'custo variável':x.amount>0?'venda':'saída')+' · '+a.who(x.by).toLowerCase()+'</small>','tmain')+'<em class="tval'+(x.amount>0?' pos':'')+'">'+(x.amount>0?'+':'−')+money(Math.abs(x.amount))+'</em></div>').join('')
   :'<p class="empty">Lance vendas e custos: a Zuri usa esses números para calcular o faturamento e o lucro.</p>')
 }
 function products(a){
  if(a.g().canMoney===false)return '<p class="empty">Os números da empresa ficam com o dono e os gestores.</p>'
  const L=a.list('products')
  return '<div class="teamhead"><span>Preço e custo de cada produto ou serviço</span>'+btn('biz-prod',-1,icon('plus',16)+'Produto','soft')+'</div>'+
   (L.length?L.map(p=>{const mg=p.price?(p.price-(p.cost||0))/p.price:0;return '<div class="trow">'+btn('biz-prod',p.id,'<b>'+esc(p.name)+'</b><small>custo '+money(p.cost||0)+' · sobra <span class="'+(mg<.3?'lateTag':'')+'">'+Math.round(mg*100)+'%</span></small>','tmain')+'<em class="tval">'+money(p.price)+'</em></div>'}).join('')
   :'<p class="empty">Cadastre o que você vende com preço e custo. A Zuri usa isso para calcular a margem de cada um.</p>')
 }
 // ---------- Clientes: quem compra, com o histórico de oportunidades, vendas e o que falta receber ----------
 const cents_=n=>n?(n/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):''
 function clientInfo(a,c){const n=c.name.toLowerCase(),deals=a.list('deals').filter(d=>d.client===c.id||(!d.client&&d.name.toLowerCase()===n)),rec=a.list('receivables').filter(r=>r.client===c.id&&!r.paid)
  return {deals,won:deals.filter(d=>d.stage===3).reduce((s,d)=>s+(d.amount||0),0),open:rec.reduce((s,r)=>s+r.amount,0),late:rec.filter(r=>r.due<today()).length}}
 function clients(a){
  const L=a.list('clients').slice().sort((x,y)=>x.name.localeCompare(y.name))
  return head(L.length+(L.length===1?' cliente':' clientes'),btn('biz-client',-1,icon('plus',16)+'Cliente','soft'))+
   (L.length?L.map(c=>{const i=clientInfo(a,c),can=a.g().canMoney!==false;return '<div class="trow">'+btn('biz-client',c.id,'<b>'+esc(c.name)+'</b><small>'+[i.deals.length?i.deals.length+(i.deals.length>1?' oportunidades':' oportunidade'):'',can&&i.won?money(i.won)+' em vendas':'',can&&i.open?'<span class="'+(i.late?'lateTag':'')+'">'+money(i.open)+' a receber</span>':'',c.phone?esc(c.phone):''].filter(Boolean).join(' · ')||'Sem histórico ainda'+'</small>','tmain')+(c.phone?'<a class="chip" href="https://wa.me/'+c.phone.replace(/\D/g,'').replace(/^(?!55)/,'55')+'" target="_blank" rel="noopener">WhatsApp</a>':'')+'</div>'}).join('')
    :'<p class="empty">Cadastre quem compra de vocês. Cada cliente junta oportunidades, vendas e o que falta receber.</p>')
 }
 // ---------- A receber: quem deve à empresa e quando vence ----------
 function receivables(a){
  if(a.g().canMoney===false)return '<p class="empty">Os números da empresa ficam com o dono e os gestores.</p>'
  const L=a.list('receivables'),open=L.filter(r=>!r.paid).sort((x,y)=>x.due.localeCompare(y.due)),paid=L.filter(r=>r.paid).sort((x,y)=>(y.paidAt||'').localeCompare(x.paidAt||'')).slice(0,10)
  const tot=open.reduce((s,r)=>s+r.amount,0),late=open.filter(r=>r.due<today()),cn=id=>esc(a.list('clients').find(c=>c.id===id)?.name||'')
  const row=r=>'<div class="trow'+(r.paid?' done':'')+'">'+btn('biz-rec',r.id,'<b>'+esc(r.name)+(r.client?' · '+cn(r.client):'')+'</b><small><span class="'+(!r.paid&&r.due<today()?'lateTag':'')+'">'+(r.paid?'recebido '+fmt(r.paidAt,{day:'numeric',month:'short'}):(r.due<today()?'venceu ':'vence ')+fmt(r.due,{day:'numeric',month:'short'}))+'</span></small>','tmain')+'<em class="tval">'+money(r.amount)+'</em>'+(r.paid?'':btn('biz-recpay',r.id,'Recebi','chip'))+'</div>'
  return '<div class="grpstats"><div><span>A receber</span><b>'+money(tot)+'</b></div><div><span>Em atraso</span><b class="'+(late.length?'neg':'')+'">'+money(late.reduce((s,r)=>s+r.amount,0))+'</b></div></div>'+
   head('Em aberto',btn('biz-rec',-1,icon('plus',16)+'Lançar','soft'))+(open.length?open.map(row).join(''):'<p class="empty">Nada a receber. Lance vendas a prazo, parcelas e serviços para cobrar.</p>')+
   (paid.length?head('Recebidos')+paid.map(row).join(''):'')
 }
 const clientSelect=(a,sel)=>a.list('clients').length?'<label>Cliente (opcional)<select name="client"><option value="">—</option>'+a.list('clients').slice().sort((x,y)=>x.name.localeCompare(y.name)).map(c=>'<option value="'+c.id+'"'+(c.id===sel?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>':''
 function forms(e){
  const b=e.target.closest('[data-act^="biz-"]');if(!b||!G?.data)return
  const a=G.api,g=a.g(),v=b.dataset.v,find=(k,id)=>a.list(k).find(x=>x.id===id)
  switch(b.dataset.act){
   case 'biz-sd':{const d=today(),r=(SD(a)[d]||{})[g.me]
    const did=a.list('tasks').filter(t=>t.owner===g.me&&t.done&&t.doneAt===shift(d,-1)).map(t=>t.name).join(', ')
    const plan=a.list('tasks').filter(t=>t.owner===g.me&&!t.done&&t.date&&t.date<=d).map(t=>t.name).join(', ')
    a.form('Hoje na equipe','<p>Um minuto para a equipe saber como está o seu dia.</p>'+
     '<label>O que você fez ontem<textarea name="did" maxlength="200" rows="2">'+esc(r?.did??did)+'</textarea></label>'+
     '<label>O que vai fazer hoje<textarea name="plan" maxlength="200" rows="2">'+esc(r?.plan??plan)+'</textarea></label>'+
     '<label>Algo travando? (opcional)<textarea name="block" maxlength="160" rows="2" placeholder="Ex.: Esperando o fornecedor">'+esc(r?.block||'')+'</textarea></label>',
     async x=>{const val={did:(x.did||'').trim(),plan:(x.plan||'').trim(),block:(x.block||'').trim(),at:new Date().toISOString()}
      if(!r)a.did('respondeu o Hoje na equipe'+(val.block?' (com trava)':''));const ok=await a.change(p=>{const S=p.standups??={};(S[d]??={})[g.me]=val;for(const k of Object.keys(S))if(k<shift(d,-14))delete S[k]},'Resposta enviada')
      if(ok&&val.block&&val.block!==r?.block)a.notify(a.everyone(),'está travado: '+val.block,'block');return ok});break}
   case 'biz-task':{const t=find('tasks',v)
    a.form(t?'Tarefa da empresa':'Nova tarefa da empresa',field('Tarefa','name',t?.name||'','text','required maxlength="70" placeholder="Ex.: Enviar orçamento para a Clara"')+'<div class="two">'+field('Prazo (opcional)','date',t?.date||'','date')+field('Horário (opcional)','time',t?.time||'','time')+'</div>'+a.memberSelect('owner',t?.owner||g.me,'Responsável')+
     '<label>Detalhes (opcional)<textarea name="notes" maxlength="300" rows="2">'+esc(t?.notes||'')+'</textarea></label>',
     async d=>{if(!t)a.did('criou a tarefa '+d.name.trim()+(d.owner!==g.me?' para '+a.who(d.owner):''));else if(t.owner!==d.owner)a.did('passou '+d.name.trim()+' para '+a.who(d.owner));const ok=await a.change(p=>{const L=p.tasks??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),date:d.date||'',time:d.time||'',owner:d.owner,notes:(d.notes||'').trim()};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val,done:false,by:g.me})},t?'Tarefa salva':d.owner===g.me?'Tarefa criada':'Tarefa enviada para '+a.who(d.owner));if(ok&&d.owner!==g.me&&(!t||t.owner!==d.owner))a.notify([d.owner],'te passou uma tarefa: '+d.name.trim()+(d.date?' (até '+fmt(d.date,{day:'numeric',month:'short'})+')':''),'task');return ok},t?'tasks|'+v:null);break}
   case 'biz-done':{const t0=find('tasks',v);if(t0&&!t0.done)a.did('concluiu '+t0.name);a.change(p=>{const t=(p.tasks||[]).find(x=>x.id===v);if(t){t.done=!t.done;t.doneAt=t.done?today():null}},null).then(ok=>{if(ok&&t0&&!t0.done&&!a.isOffline()){note('Tarefa concluída',null,'info','check');markComplete(main.querySelector('[data-act=biz-done][data-v="'+CSS.escape(v)+'"]'))}if(ok&&t0&&!t0.done&&t0.by&&t0.by!==g.me)a.notify([t0.by],'concluiu: '+t0.name,'done')});break}
   case 'biz-deal':{const x=find('deals',v)
    a.form(x?'Oportunidade':'Nova oportunidade',field('Cliente ou negócio','name',x?.name||'','text','required maxlength="60"')+field('Valor (opcional)','amount',x?.amount?(x.amount/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','inputmode="decimal" placeholder="0,00"')+
     clientSelect(a,x?.client)+(x?.stage===3?'':'<label class="toggle"><input type="checkbox" name="torec" checked> Ao ganhar, lançar o valor em A receber</label>')+
     '<label>Etapa<select name="stage">'+STAGES.map((s,i)=>'<option value="'+i+'"'+((x?.stage??0)===i?' selected':'')+'>'+s+'</option>').join('')+'</select></label>'+a.memberSelect('owner',x?.owner||g.me,'Responsável'),
     d=>{if(!x)a.did('abriu a oportunidade '+d.name.trim());else if(+d.stage===3&&x.stage!==3)a.did('ganhou '+d.name.trim()+'!');return a.change(p=>{const L=p.deals??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),amount:amountOf(d.amount),stage:+d.stage,owner:d.owner,client:d.client||y?.client||null};const won=val.stage===3&&(!y||y.stage!==3);if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:g.me,created:today()})
      if(won&&d.torec&&val.amount&&a.g().canMoney!==false)(p.receivables??=[]).push({id:a.uid(),name:val.name,amount:val.amount,due:shift(today(),7),client:val.client,paid:false,by:g.me})},'Funil atualizado')},x?'deals|'+v:null);break}
   case 'biz-client':{const x=find('clients',v)
    a.form(x?'Cliente':'Novo cliente',field('Nome','name',x?.name||'','text','required maxlength="60"')+'<div class="two">'+field('WhatsApp (opcional)','phone',x?.phone||'','tel','maxlength="20" inputmode="tel" placeholder="(11) 99999-9999"')+field('E-mail (opcional)','email',x?.email||'','email','maxlength="80"')+'</div>'+
     '<label>Anotações (opcional)<textarea name="notes" maxlength="400" rows="3" placeholder="Ex.: prefere entrega à tarde">'+esc(x?.notes||'')+'</textarea></label>',
     d=>{if(!x)a.did('cadastrou o cliente '+d.name.trim());return a.change(p=>{const L=p.clients??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),phone:(d.phone||'').trim(),email:(d.email||'').trim(),notes:(d.notes||'').trim()};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,created:today(),by:g.me})},'Cliente salvo')},x?'clients|'+v:null);break}
   case 'biz-rec':{const x=find('receivables',v)
    a.form(x?'A receber':'Lançar a receber',field('O que é','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Bolo de aniversário, parcela 1 de 3"')+clientSelect(a,x?.client)+
     '<div class="two">'+field('Valor','amount',cents_(x?.amount),'text','required inputmode="decimal" placeholder="0,00"')+field('Vence em','due',x?.due||today(),'date','required')+'</div>'+
     (x?'':field('Parcelas','parts',1,'number','min="1" max="24" inputmode="numeric"')),
     d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
      const parts=Math.max(1,Math.min(24,+d.parts||1))
      return a.change(p=>{const L=p.receivables??=[],y=L.find(q=>q.id===v)
       if(y)Object.assign(y,{name:d.name.trim(),amount:n,due:d.due,client:d.client||null})
       else for(let i=0;i<parts;i++){const due=new Date(d.due+'T12:00');due.setMonth(due.getMonth()+i);L.push({id:a.uid(),name:d.name.trim()+(parts>1?' · '+(i+1)+'/'+parts:''),amount:i<parts-1?Math.floor(n/parts):n-Math.floor(n/parts)*(parts-1),due:due.toISOString().slice(0,10),client:d.client||null,paid:false,by:g.me})}},parts>1?parts+' parcelas lançadas':'Lançado em A receber')},x?'receivables|'+v:null);break}
   case 'biz-recpay':{const x=find('receivables',v);if(!x)break
    a.change(p=>{const y=(p.receivables||[]).find(q=>q.id===v);if(!y||y.paid)return;y.paid=true;y.paidAt=today();(p.cash??=[]).push({id:a.uid(),name:y.name,amount:y.amount,kind:'sale',date:today(),qty:null,by:g.me,receivable:y.id})},'Recebido: entrou no caixa');break}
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
 // Início da empresa: um app à parte, com a Zuri, a equipe e widgets.
 function inicio(a){
  const g=a.g(),me=g.me,d=today(),m=d.slice(0,7),P=a.P()
  const mine=a.list('tasks').filter(t=>!t.done&&t.owner===me).sort((x,y)=>(x.date||'9999').localeCompare(y.date||'9999')),late=mine.filter(t=>t.date&&t.date<d).length
  const n=typeof Zuri!=='undefined'?Zuri.numbers(P,m):null,tip=typeof Zuri!=='undefined'&&Plans.has('zuri')?Zuri.tips(a).tips[0]:null
  const deals=a.list('deals'),open_=deals.filter(x=>x.stage<3),won=deals.filter(x=>x.stage===3),sum=L=>L.reduce((s,x)=>s+(x.amount||0),0)
  const prods=a.list('products'),low=prods.filter(p=>p.price).map(p=>({...p,mg:(p.price-(p.cost||0))/p.price})).sort((x,y)=>x.mg-y.mg)[0]
  const load=g.members.map(p=>({id:p.id,n:a.list('tasks').filter(t=>!t.done&&t.owner===p.id).length})).sort((x,y)=>y.n-x.n),maxL=Math.max(1,...load.map(x=>x.n))
  const overdue=g.canMoney===false?0:a.list('receivables').filter(r=>!r.paid&&r.due&&r.due<d).length
  const showDebt=overdue&&!late
  const sub=showDebt?overdue+(overdue===1?' cobrança em atraso':' cobranças em atraso'):mine.length?(mine.length===1?'1 tarefa sua':mine.length+' tarefas suas')+(late?', '+late+(late>1?' atrasadas':' atrasada'):'')+'.':'Suas tarefas estão em dia.'
  const numbersCard=(n?a.widget('numbers',3,'Zuri · '+fmt(d,{month:'long'}),'<div class="gwnums"><div><span>Faturamento</span><b>'+money(n.rev)+'</b></div><div><span>Lucro</span><b class="'+(n.profit<0?'neg':'')+'">'+(n.profit<0?'−':'')+money(Math.abs(n.profit))+'</b></div></div>'+(tip?'<span class="gwtip">'+tip[0]+'</span>':'')+(P.goal?bar(Math.min(1,n.rev/P.goal))+'<span class="hint">Meta: '+money(P.goal)+'</span>':''),btn('grp-tab','business:numbers',icon('chart',15)+'Análise','chip')+btn('biz-cash',-1,icon('plus',15)+'Venda','chip'),true):'')
  const tasksCard=a.widget('tasks',2,'Minhas tarefas',mine.length?'<strong>'+mine.length+'<small>'+(mine.length===1?' aberta':' abertas')+'</small></strong><span class="hint">'+(late?'<span class="lateTag">'+late+(late>1?' atrasadas':' atrasada')+'</span> · ':'')+(mine[0].date?(late?'desde ':'próxima ')+(mine[0].date===d?'hoje':fmt(mine[0].date,{day:'numeric',month:'short'})):'toque para concluir')+'</span>':'<strong class="gwsmall">Tudo em dia</strong>',mine.slice(0,4).map(t=>btn('biz-done',t.id,icon('check',14)+'<span>'+esc(t.name)+'</span>','hchip','Concluir '+esc(t.name))).join(''),true)
  return a.hero(sub,btn('zuri-ask',0,icon('chat',18)+'Falar com Zuri','primary')+btn('biz-task',-1,icon('plus',17)+'Tarefa','briefBtn'),showDebt?'receivables':mine.length?'tasks':'')+
   a.crew([[3,'numbers','Números'],[2,'tasks','Tarefas'],[1,'cash','Caixa'],[6,'standup','Hoje'],[4,'products','Produtos']].filter(([,t])=>g.canMoney!==false||!['numbers','cash','products'].includes(t)).concat(g.canMoney===false?[[6,'deals','Funil']]:[]))+
   a.grid(moneyOnly(g,
   (a.unread()?a.actWidget():'')+

   (late?tasksCard+numbersCard:numbersCard+tasksCard)+
   (()=>{const {answered,blocks}=teamDay(a),mine=teamDay(a).S[g.me];return a.widget('standup',6,'Hoje na equipe','<strong>'+answered+'<small> de '+g.members.length+'</small></strong><span class="hint">'+(blocks.length?'<span class="lateTag">'+blocks.length+(blocks.length>1?' travas':' trava')+'</span> · ':'')+(mine?'você já respondeu':'conte o que vai fazer hoje')+'</span>',mine?'':btn('biz-sd',0,icon('chat',15)+'Responder','chip'),true)})()+
   a.widget('deals',6,'Funil','<strong>'+money(sum(open_))+'</strong><span class="hint">'+open_.length+' em aberto · '+money(sum(won))+' ganhos</span>',btn('biz-deal',-1,icon('plus',15)+'Negócio','chip'))+
   (()=>{const o=a.list('receivables').filter(r=>!r.paid),late=o.filter(r=>r.due<d);return a.widget('receivables',1,'A receber','<strong>'+money(o.reduce((s,r)=>s+r.amount,0))+'</strong><span class="hint">'+(late.length?'<span class="lateTag">'+late.length+' em atraso</span> · ':'')+(o.length?o.length+(o.length>1?' cobranças':' cobrança'):'nada em aberto')+'</span>',btn('biz-rec',-1,icon('plus',15)+'Lançar','chip'))})()+
   a.widget('clients',5,'Clientes','<strong>'+a.list('clients').length+'</strong><span class="hint">'+(a.list('clients').length?'com histórico de compras':'cadastre quem compra')+'</span>',btn('biz-client',-1,icon('plus',15)+'Cliente','chip'))+
   a.widget('cash',1,'Saídas do mês',n?'<strong>'+money(n.vari+n.fixed+n.other)+'</strong><span class="hint">Entradas de '+money(n.rev)+'</span>':'',btn('biz-cash',-1,icon('plus',15)+'Lançar','chip'))+
   a.widget('products',4,'Produtos','<strong>'+prods.length+'</strong><span class="hint">'+(low?esc(low.name)+' deixa '+Math.round(low.mg*100)+'%':'preço e custo de cada um')+'</span>',btn('biz-prod',-1,icon('plus',15)+'Produto','chip'))+
   a.widget('people',0,'Equipe',g.members.length>1?'<div class="gwload">'+load.slice(0,4).map(x=>'<div><span>'+a.dot(x.id)+a.who(x.id)+'</span><i><u style="width:'+Math.round(x.n*100/maxL)+'%;background:'+a.COLORS[(a.person(x.id)?.color||0)%8]+'"></u></i><b>'+x.n+'</b></div>').join('')+'</div>'+(load.length>4?'<span class="hint">Ver equipe · '+load.length+' pessoas</span>':''):'<span class="hint">Convide quem trabalha com você.</span>','',false)+(a.unread()?'':a.actWidget())))
 }
 // ---------- Hoje na equipe: cada pessoa conta em 1 minuto o que fez, o que vai fazer e o que está travando ----------
 const head=(t,x='')=>'<div class="teamhead"><span>'+t+'</span>'+x+'</div>'
 const SD=a=>a.P().standups||{}
 function teamDay(a,d=today()){const g=a.g(),S=SD(a)[d]||{};return {S,answered:g.members.filter(m=>S[m.id]).length,blocks:g.members.filter(m=>S[m.id]?.block).map(m=>[m.id,S[m.id].block])}}
 function junoLine(a){const g=a.g(),{answered,blocks}=teamDay(a),n=g.members.length
  if(!answered)return 'Ninguém respondeu ainda hoje.'
  return answered+' de '+n+' '+(answered===1?'respondeu':'responderam')+'. '+(blocks.length?blocks.length+(blocks.length>1?' travas: ':' trava: ')+blocks.map(([id,t])=>a.who(id)+', '+t).join('; ')+'.':'Nenhuma trava.')}
 function standup(a){
  const g=a.g(),d=today(),y=shift(d,-1),{S}=teamDay(a),Y=SD(a)[y]||{}
  const card=(m,R)=>{const r=R[m.id];return '<div class="sdrow">'+'<b>'+a.dot(m.id)+a.who(m.id)+'</b>'+(r?(r.did?'<p><span>Fez</span>'+esc(r.did)+'</p>':'')+(r.plan?'<p><span>Hoje</span>'+esc(r.plan)+'</p>':'')+(r.block?'<p class="block"><span>Travando</span>'+esc(r.block)+'</p>':''):'<p class="empty">Ainda não respondeu.</p>')+'</div>'}
  return head('Hoje · '+fmt(d,{weekday:'long',day:'numeric'}),btn('biz-sd',0,S[g.me]?'Editar o meu':'Responder','soft'))+g.members.map(m=>card(m,S)).join('')+
   (Object.keys(Y).length?head('Ontem')+g.members.filter(m=>Y[m.id]).map(m=>card(m,Y)).join(''):'')
 }
 // Quem não vê os números da empresa não vê os widgets de caixa, produtos e Zuri.
 const moneyOnly=(g,html)=>g.canMoney===false?html.split(/(?=<section[^>]*class="gw[ "])/).filter(c=>!/data-area="(cash|products|numbers|receivables)"/.test(c)).join(''):html
 const bar=(p)=>'<div class="gbar"><i style="width:'+Math.round(Math.max(0,Math.min(1,p))*100)+'%"></i></div>'
 function numbers(a){if(a.g().canMoney===false)return '<p class="empty">Os números da empresa ficam com o dono e os gestores.</p>';return typeof Zuri!=='undefined'&&Plans.has('zuri')?Zuri.card(a):Zuri.locked()}
 document.addEventListener('click',forms)
 G=Group('business',{
  feature:'business',label:'Empresa',create:'Criar minha empresa',nameLabel:'Nome da empresa',namePh:'Ex.: Doces da Ana',ownerLabel:'responsável pela empresa',
  wall:'Só o que está aqui é da empresa. Sua saúde, suas finanças pessoais e seu diário continuam só seus.',
  pitch:{title:'Unyo Business',faces:[3,6,1],lead:'Cada pessoa com seus assistentes. A Zuri acompanha os números da empresa com vocês.',items:['Tarefas com responsável e prazo, na rotina de cada um','Funil de vendas e caixa da empresa','Zuri calcula faturamento e lucro e dá dicas para vender mais','Até 20 pessoas por empresa']},
  home:inicio,
  tabs:[
   ['numbers','Números',numbers,3,a=>'Faturamento, lucro, margem e dicas da Zuri com o que está no Caixa.',btn('zuri-ask',0,icon('chat',17)+'Falar com Zuri','primary')],
   ['tasks','Tarefas',tasks,2,a=>'Tarefas da empresa com responsável e prazo.',btn('biz-task',-1,icon('plus',17)+'Nova tarefa','primary')],
   ['standup','Hoje na equipe',standup,6,a=>esc(junoLine(a)),a=>btn('biz-sd',0,icon('chat',17)+(teamDay(a).S[a.g().me]?'Editar resposta':'Responder'),'primary')],
   ['deals','Funil',deals,6,a=>'Clientes e oportunidades, de contato a venda ganha.',btn('biz-deal',-1,icon('plus',17)+'Nova oportunidade','primary')],
   ['clients','Clientes',clients,5,a=>'Quem compra de vocês, com oportunidades, vendas e o que falta receber.',btn('biz-client',-1,icon('plus',17)+'Novo cliente','primary')],
   ['receivables','A receber',receivables,1,a=>{const o=a.list('receivables').filter(r=>!r.paid);return o.length?o.length+(o.length>1?' cobranças em aberto':' cobrança em aberto')+'.':'Vendas a prazo, parcelas e serviços para cobrar.'},btn('biz-rec',-1,icon('plus',17)+'Lançar','primary')],
   ['cash','Caixa',cash,1,a=>'Vendas e custos da empresa. É daqui que a Zuri tira os números.',btn('biz-cash',-1,icon('plus',17)+'Lançar','primary')],
   ['products','Produtos',products,4,a=>'Preço e custo de cada produto ou serviço, para saber quanto sobra.',btn('biz-prod',-1,icon('plus',17)+'Novo produto','primary')]]
 })
 // Na área da Zuri (Negócios), o resumo da empresa aparece no topo quando ela existe.
 function panel(){
  if(!user||!Plans.has('zuri'))return ''
  if(!G.data){G.load().then(d=>{if(d&&Desk.index===3)render()}).catch(()=>{});return ''}
  return '<div class="zpanel">'+Zuri.card(G.api)+'</div>'
 }
 let preloaded=false
 function preload(){if(preloaded||!user)return;preloaded=true;G.load().then(()=>{if(view===0||view===3)render(false)}).catch(()=>{preloaded=false})}
 return {page:()=>G.page(),open:()=>go(5),group:G,panel,preload}
})()
