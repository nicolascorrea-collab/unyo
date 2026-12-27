// Unyo Family (Premium): a casa organizada junto. Cada pessoa continua com a própria equipe de assistentes;
// aqui fica só o que é da família: o dia da casa, tarefas com divisão justa, compras, hábitos juntos, metas, dinheiro e agenda.
const Family=(()=>{
 let G
 const today=()=>day()
 const ROOMS=['Cozinha','Limpeza','Roupas','Banheiro','Mercado','Pets','Crianças','Jardim','Outros']
 const EFFORT=[[1,'Leve'],[2,'Média'],[3,'Pesada']]
 const CATS=['Mercado','Contas','Moradia','Crianças','Saúde','Lazer','Transporte','Pets','Outros']
 const AISLES=[['Hortifrúti',/banana|maç|laranja|limão|tomate|alface|cebola|alho|batata|cenoura|fruta|verdura|legume|abacate|mamão|uva|morango/],['Padaria',/pão|bisnaguinha|bolo|torrada/],['Frios e laticínios',/leite|queijo|iogurte|manteiga|requeijão|presunto|creme de leite|ovo/],['Carnes',/carne|frango|peixe|linguiça|bacon|patinho|alcatra|salsicha/],['Mercearia',/arroz|feijão|macarrão|açúcar|café|óleo|farinha|sal|molho|biscoito|bolacha|cereal|aveia|azeite|achocolatado/],['Bebidas',/água|suco|refri|cerveja|vinho/],['Limpeza',/sabão|detergente|amaciante|desinfetante|esponja|papel toalha|saco de lixo|água sanitária|multiuso/],['Higiene',/papel higiênico|shampoo|xampu|condicionador|sabonete|pasta de dente|escova|fralda|absorvente|desodorante/],['Pets',/ração|areia|petisco/]]
 const aisle=n=>(AISLES.find(([,r])=>r.test(n.toLowerCase()))||['Outros'])[0]
 const cents=n=>n?(n/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):''
 const days=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)
 const monday=d=>{const t=new Date(d+'T12:00');return shift(d,-((t.getDay()+6)%7))}
 const when=d=>d===today()?'Hoje':d===shift(today(),1)?'Amanhã':d===shift(today(),-1)?'Ontem':fmt(d,{weekday:'short',day:'numeric',month:'short'})
 const ago=d=>{const n=days(d,today());return n<=0?'hoje':n===1?'ontem':'há '+n+' dias'}
 const opts=(L,sel)=>L.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return '<option value="'+v+'"'+(String(sel)===String(v)?' selected':'')+'>'+l+'</option>'}).join('')
 const sel=(label,name,L,v)=>'<label>'+label+'<select name="'+name+'">'+opts(L,v)+'</select></label>'
 const head=(t,b='')=>'<div class="teamhead"><span>'+t+'</span>'+b+'</div>'
 const bar=(p,c)=>'<div class="gbar"><i style="width:'+Math.max(0,Math.min(100,Math.round(p*100)))+'%'+(c?';background:'+c:'')+'"></i></div>'
 const color=(a,id)=>a.COLORS[(a.person(id)?.color||0)%8]
 // Quem pagou: uma pessoa (entra nos acertos) ou o saldo da família.
 const payer=(a,v,label='Quem pagou')=>'<label>'+label+'<select name="paidBy"><option value="fund"'+(v==='fund'?' selected':'')+'>Saldo da família</option>'+a.g().members.map(m=>'<option value="'+m.id+'"'+(m.id===v?' selected':'')+'>'+(m.id===a.g().me?'Você':esc(m.name))+'</option>').join('')+'</select></label>'
 const saldo=a=>a.list('incomes').reduce((s,x)=>s+x.amount,0)-a.list('expenses').filter(x=>x.paidBy==='fund').reduce((s,x)=>s+x.amount,0)
 // Metas em dinheiro são caixinhas dentro do saldo: o que está nelas está guardado; o resto é livre.
 const guardado=a=>a.list('goals').filter(x=>x.type!=='count').reduce((s,x)=>s+Math.max(0,x.current||0),0)
 const livre=a=>saldo(a)-guardado(a)
 const GOALIDEAS=[['Natal','Presentes e ceia',100000,'12-20'],['Casa própria','Entrada do imóvel',8000000,''],['Viagem','Férias da família',800000,''],['Reserva de emergência','6 meses de custo da casa',3000000,''],['Carro','Troca ou entrada',4000000,''],['Reforma','Obras e móveis',1500000,'']]
 // Quanto cada um guarda por mês, pela divisão da família (igual ou proporcional).
 function perPerson(a,monthly){const ids=a.g().members.map(m=>m.id),w=weights(a,ids),tot=w.reduce((s,v)=>s+v,0);return ids.map((id,i)=>[id,Math.round(monthly*w[i]/tot)])}
 // Ritmo dos últimos 90 dias para prever quando a meta chega.
 function forecast(x){const since=shift(today(),-90),n=(x.log||[]).filter(l=>l[0]>=since&&l[1]>0).reduce((s,l)=>s+l[1],0);if(!n)return null;const perMonth=n/3,left=Math.max(0,x.target-(x.current||0));const d=new Date(today()+'T12:00');d.setMonth(d.getMonth()+Math.ceil(left/perMonth));return {perMonth,at:d.toISOString().slice(0,10)}}
 const savedThisMonth=x=>(x.log||[]).some(l=>l[0].slice(0,7)===today().slice(0,7)&&l[1]>0)

 // ---------- Pontos da casa: cada tarefa feita vale o esforço (1 a 3) ----------
 function points(a,from){const out={};for(const t of a.list('tasks'))for(const [d,by,p] of t.hist||[])if(!from||d>=from)out[by]=(out[by]||0)+p;return out}
 function wallet(a,id){return (points(a)[id]||0)-a.list('redeemed').filter(r=>r.by===id).reduce((s,r)=>s+r.cost,0)}
 function fair(a){
  const g=a.g(),pts=points(a,monday(today())),tot=Object.values(pts).reduce((s,v)=>s+v,0)
  return {tot,rows:a.everyoneHome().map(m=>({id:m.id,pts:pts[m.id]||0,share:tot?(pts[m.id]||0)/tot:0}))}
 }
 // ---------- Dinheiro: divisão igual ou proporcional (ex.: 60/40) ----------
 function weights(a,parts){const P=a.P();return parts.map(id=>P.splitMode==='share'&&P.shares?.[id]>0?P.shares[id]:1)}
 function shareOf(a,x,id){
  const g=a.g(),parts=(x.split?.length?x.split:g.members.map(m=>m.id)).filter(p=>a.person(p));if(!parts.includes(id))return 0
  const w=x.settle?parts.map(()=>1):weights(a,parts),tot=w.reduce((s,v)=>s+v,0)
  return Math.round(x.amount*w[parts.indexOf(id)]/tot)
 }
 function balances(a){
  const g=a.g(),bal=Object.fromEntries(g.members.map(m=>[m.id,0]))
  for(const x of a.list('expenses')){if(x.paidBy==='fund')continue;if(x.paidBy in bal)bal[x.paidBy]+=x.amount;for(const id in bal)bal[id]-=shareOf(a,x,id)}
  const pos=Object.entries(bal).filter(([,v])=>v>0).map(([id,v])=>[id,v]),neg=Object.entries(bal).filter(([,v])=>v<0).map(([id,v])=>[id,-v]),moves=[]
  for(const n of neg)for(const p of pos){if(!n[1])break;const t=Math.min(n[1],p[1]);if(t>=1){moves.push({from:n[0],to:p[0],amount:t});n[1]-=t;p[1]-=t}}
  return moves
 }
 // ---------- Hábitos: "cada um" conta por pessoa; "juntos" só conta quando todos marcam ----------
 const hWho=(a,x)=>x.members?.length?x.members.filter(id=>a.person(id)):a.g().members.map(m=>m.id)
 const hDone=(a,x,d)=>{const L=x.log?.[d]||[],w=hWho(a,x);return x.mode==='together'?w.every(id=>L.includes(id)):L.length>0}
 function streak(a,x){let d=today(),n=0;if(!hDone(a,x,d))d=shift(d,-1);while(hDone(a,x,d)&&n<400){n++;d=shift(d,-1)}return n}
 const weekCount=(a,x,id)=>{let n=0;for(let d=monday(today());d<=today();d=shift(d,1))if(id?(x.log?.[d]||[]).includes(id):hDone(a,x,d))n++;return n}
 // ---------- Agenda: aniversários e datas que repetem todo ano ----------
 function nextDate(x){if(!x.yearly)return x.date;let y=+today().slice(0,4),d=y+x.date.slice(4);if(d<today())d=(y+1)+x.date.slice(4);return d}
 function upcoming(a,limit=400){return a.list('events').map(x=>({...x,at:nextDate(x)})).filter(x=>x.at>=today()&&days(today(),x.at)<=limit).sort((x,y)=>(x.at+(x.time||'')).localeCompare(y.at+(y.time||'')))}
 const billDue=(b,m)=>m+'-'+String(Math.min(+b.day||1,new Date(+m.slice(0,4),+m.slice(5),0).getDate())).padStart(2,'0')

 // ---------- Início da Family: um app à parte, com equipe e widgets ----------
 function inicio(a){
  const g=a.g(),d=today(),m=d.slice(0,7),me=g.me
  const mine=a.list('tasks').filter(t=>!t.done&&t.owner===me&&t.date&&t.date<=d).sort((x,y)=>x.date.localeCompare(y.date))
  const hab=a.list('habits').filter(x=>hWho(a,x).includes(me)),hon=hab.filter(x=>(x.log?.[d]||[]).includes(me)).length
  const shop=a.list('shop').filter(x=>!x.done),ev=upcoming(a,60)[0],goal=a.list('goals').filter(x=>(x.current||0)<x.target).sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999'))[0]
  const owe=balances(a).filter(x=>x.from===me||x.to===me),monthTot=a.list('expenses').filter(x=>!x.settle&&x.date.slice(0,7)===m).reduce((s,x)=>s+x.amount,0)
  const bills=a.list('bills').filter(b=>!b.paid?.[m]&&days(d,billDue(b,m))<=5),note_=a.list('notes').slice().sort((x,y)=>(y.pin|0)-(x.pin|0)||y.at.localeCompare(x.at))[0]
  const lateBills=bills.filter(b=>billDue(b,m)<d).length,due=bills.filter(b=>billDue(b,m)===d).length
  const billAlert=lateBills?lateBills+(lateBills===1?' conta vencida':' contas vencidas'):due?due+(due===1?' conta vence hoje':' contas vencem hoje'):''
  const F=fair(a),sub=billAlert|| (ev?.at===d?'Hoje · '+esc(ev.name)+(ev.time?' às '+esc(ev.time):''):mine.length?(mine.length===1?'Você tem 1 tarefa da casa hoje.':'Você tem '+mine.length+' tarefas da casa hoje.'):'Sem tarefas da casa para hoje.')
  const owing=owe.find(x=>x.from===me),getting=owe.filter(x=>x.to===me).reduce((s,x)=>s+x.amount,0)
  const houseCard=a.widget('house',6,'Hoje na casa',mine.length?'<strong>'+mine.length+'<small>'+(mine.length===1?' tarefa sua':' tarefas suas')+'</small></strong><span class="hint">'+(mine.some(t=>t.date<d)?mine.filter(t=>t.date<d).length+' em atraso · ':'')+'toque para concluir</span>':'<strong class="gwsmall">'+(a.list('tasks').some(t=>!t.done)?'Ver tarefas da casa':'Que tal dividir as tarefas?')+'</strong>',
    mine.slice(0,4).map(t=>btn('fam-done',t.id,icon('check',14)+'<span>'+esc(t.name)+'</span>','hchip',(t.date<d?'Atrasada: ':'Concluir ')+esc(t.name))).join('')+btn('fam-task',-1,icon('plus',16)+'Nova tarefa','chip','Nova tarefa da casa'),true)
  // Compras: a lista inteira à vista; tocar no item marca que pegou.
  const shopCard=a.widget('shop',1,'Compras','<strong>'+shop.length+'<small>'+(shop.length===1?' item na lista':' itens na lista')+'</small></strong>'+(shop.length?'':'<span class="hint">Lista vazia</span>'),
    (shop.length?'<div class="shoplist">'+shop.slice(0,6).map(x=>btn('fam-shop',x.id,icon('check',13)+(x.qty>1?x.qty+' × ':'')+esc(x.name),'hchip','Peguei: '+esc(x.name))).join('')+(shop.length>6?btn('grp-tab','family:shop','+'+(shop.length-6)+(shop.length-6>1?' itens':' item'),'hchip more','Ver a lista inteira'):'')+'</div>':'')+
    '<form class="shopadd mini" data-fam="shop"><input name="item" maxlength="50" placeholder="Adicionar" aria-label="Item da lista de compras"><button class="round" aria-label="Adicionar">'+icon('plus',16)+'</button></form>')
  const habitsCard=a.widget('habits',0,'Hábitos','<strong>'+hon+'<small> de '+hab.length+'</small></strong><span class="hint">'+(hab.length?hab.map(x=>{const s=streak(a,x);return s>1?s+' dias: '+esc(x.name):''}).filter(Boolean)[0]||'feitos hoje':'Crie o primeiro')+'</span>',
    hab.length?hab.slice(0,2).map(x=>{const on=(x.log?.[d]||[]).includes(me);return btn('fam-hmark',x.id,icon('check',13)+esc(x.name),'hchip'+(on?' on':''))}).join(''):btn('fam-habit',-1,icon('plus',15)+'Hábito','chip'))
  const moneyCard=a.widget('money',1,'Saldo da família','<strong class="'+(saldo(a)<0?'neg':'')+'">'+(saldo(a)<0?'−':'')+money(Math.abs(saldo(a)))+'</strong>'+(billAlert?'<span class="lateTag">'+billAlert+'</span>':'')+'<span class="hint">'+(owing?'você deve '+money(owing.amount)+' a '+a.who(owing.to):getting?'você tem '+money(getting)+' a receber':money(monthTot)+' de gastos no mês')+(!billAlert&&bills.length?' · '+bills.length+(bills.length>1?' contas nos próximos dias':' conta nos próximos dias'):'')+'</span>',
    btn('fam-in',-1,icon('plus',15)+'Entrada','chip')+btn('fam-exp',-1,icon('plus',15)+'Gasto','chip'))
  const dueGoal=a.list('goals').find(x=>x.type!=='count'&&x.monthly&&!savedThisMonth(x)&&+today().slice(8)>=(x.day||1)&&(x.current||0)<x.target)
  // Metas: com uma só, o destaque dela; com várias, o total guardado e uma linha por meta (a do dia de guardar primeiro).
  const openGoals=a.list('goals').filter(x=>(x.current||0)<x.target).sort((x,y)=>(y===dueGoal)-(x===dueGoal)||(x.deadline||'9').localeCompare(y.deadline||'9'))
  const allGoals=a.list('goals'),gsum=guardado(a)
  const goalRow=x=>{const p=Math.min(1,(x.current||0)/x.target),cash=x.type!=='count';return '<span class="gwgoal'+(x===dueGoal?' due':'')+'"><span><b>'+esc(x.name)+'</b><small>'+(x===dueGoal?'dia de guardar '+money(x.monthly):cash?money(x.current||0)+' de '+money(x.target):(x.current||0)+' de '+x.target)+'</small></span><em>'+Math.round(p*100)+'%</em>'+bar(p)+'</span>'}
  const goalsCard=allGoals.length>1?a.widget('goals',2,'Metas','<strong>'+money(gsum)+'<small> guardado em '+allGoals.length+' metas</small></strong>'+(openGoals.length?openGoals.slice(0,3).map(goalRow).join('')+(openGoals.length>3?'<span class="hint">+'+(openGoals.length-3)+(openGoals.length-3>1?' metas':' meta')+'</span>':''):'<span class="hint">Todas alcançadas!</span>'),
    openGoals.length?btn('fam-give',-1,icon('plus',15)+'Guardar','chip'):btn('fam-goal',-1,icon('plus',15)+'Meta','chip'),true)
   :a.widget('goals',2,'Metas',dueGoal?'<strong class="gwsmall">Dia de guardar</strong><span class="hint">'+money(dueGoal.monthly)+' para '+esc(dueGoal.name)+'</span>'+bar((dueGoal.current||0)/dueGoal.target):goal?'<strong>'+Math.min(99,Math.round((goal.current||0)*100/goal.target))+'%</strong><span class="hint">'+esc(goal.name)+'</span>'+bar((goal.current||0)/goal.target):'<strong class="gwsmall">Criar juntos</strong><span class="hint">Viagem, reserva, reforma</span>',
    (dueGoal||goal)?btn('fam-give',-1,icon('plus',15)+'Guardar','chip'):btn('fam-goal',-1,icon('plus',15)+'Meta','chip'))
  const agendaCard=a.widget('agenda',5,'Agenda',ev?'<strong class="gwsmall">'+esc(ev.name)+'</strong><span class="hint">'+when(ev.at)+(ev.time?' · '+esc(ev.time):'')+'</span>':'<strong class="gwsmall">Nada marcado</strong><span class="hint">Aniversários e compromissos</span>',btn('fam-event',-1,icon('plus',15)+'Marcar','chip'))
  const notesCard=a.widget('notes',6,'Recados',note_?'<span class="gwnote" style="--pc:'+color(a,note_.by)+'">“'+esc(note_.text)+'”<small>'+a.who(note_.by)+' · '+ago(note_.at)+'</small></span>':'<span class="hint">Um recado na geladeira para todos.</span>','',true)
  const fairCard=a.widget('house',6,'Divisão da casa',F.tot?'<div class="fairbar">'+F.rows.filter(r=>r.pts).map(r=>'<i style="flex:'+r.pts+';background:'+color(a,r.id)+'"></i>').join('')+'</div><div class="fairkey">'+F.rows.map(r=>'<span>'+a.dot(r.id)+a.who(r.id)+' · '+r.pts+'</span>').join('')+'</div>':'<span class="hint">Concluam tarefas para acompanhar os pontos da semana.</span>','',true)
  const tm=(a.P().menu||{})[d]||{}
  const menuCard=a.widget('menu',0,'Cardápio de hoje',tm.lunch||tm.dinner?MEALS.filter(([k])=>tm[k]).map(([k,l])=>'<span class="gwrow">'+esc(tm[k].name)+'<small>'+l.toLowerCase()+'</small></span>').join(''):'<strong class="gwsmall">Nada planejado</strong><span class="hint">Monte a semana e mande os ingredientes para a lista</span>',btn('fam-meal',d+'|'+(new Date().getHours()<15?'lunch':'dinner'),icon('plus',15)+'Escolher','chip'))
  // O que vence hoje vem antes dos atalhos de uso diário, inclusive na ordem de leitura.
  const dashboard=[
   [billAlert?0:5,moneyCard],[mine.some(t=>t.date<d)?1:4,houseCard],
   [ev?.at===d?2:9,agendaCard],[note_?.pin?3:10,notesCard],
   [6,shopCard],[7,menuCard],[7,habitsCard],[8,goalsCard],[a.unread()?2.5:10.5,a.actWidget()],[11,fairCard]
  ].sort(([a],[b])=>a-b).map(([,card])=>card)
  return a.hero(sub,btn('fam-ask',6,icon('chat',18)+'Falar com Juno','primary')+btn('fam-note',-1,icon('edit',17)+'Recado','briefBtn'),billAlert?'money':ev?.at===d?'agenda':mine.length?'house':'')+
   a.crew([[6,'house','Casa'],[1,'money','Dinheiro'],[0,'habits','Hábitos'],[5,'agenda','Agenda'],[2,'goals','Metas']])+
   a.grid(dashboard)
 }
 function recados(a){
  const g=a.g(),notes=a.list('notes').slice().sort((x,y)=>(y.pin|0)-(x.pin|0)||y.at.localeCompare(x.at))
  return head('Recados da casa',btn('fam-note',-1,icon('plus',16)+'Recado','soft'))+
   (notes.length?'<div class="notes">'+notes.map(n=>'<div class="note'+(n.pin?' pin':'')+'" style="--pc:'+color(a,n.by)+'"><p>'+esc(n.text)+'</p><small>'+a.who(n.by)+' · '+ago(n.at)+'</small><div>'+btn('fam-pin',n.id,n.pin?'Soltar':'Fixar','link')+(n.by===g.me||g.owner?btn('fam-unnote',n.id,'Apagar','link'):'')+'</div></div>').join('')+'</div>':'<p class="empty">Um recado na geladeira: “acabou o gás”, “chego tarde hoje”.</p>')
 }
 // Resumo da casa para a equipe de assistentes quando a pessoa conversa a partir da Family.
 function context(){
  if(!G?.data)return []
  const a=G.api,g=a.g(),d=today(),m=d.slice(0,7),out=['Família no Unyo: '+g.name+' · '+g.members.length+' pessoas ('+g.members.map(x=>x.id===g.me?'a pessoa':a.first(x.name)).join(', ')+')']
  const open=a.list('tasks').filter(t=>!t.done);if(open.length)out.push('Tarefas da casa abertas: '+open.slice(0,8).map(t=>t.name+' ('+(t.owner===g.me?'com a pessoa':a.who(t.owner))+(t.date?', '+t.date:'')+')').join('; '))
  const F=fair(a);if(F.tot)out.push('Pontos da casa na semana: '+F.rows.map(r=>(r.id===g.me?'a pessoa':a.who(r.id))+' '+r.pts).join(', '))
  const shop=a.list('shop').filter(x=>!x.done);if(shop.length)out.push('Lista de compras: '+shop.slice(0,12).map(x=>x.name).join(', '))
  const H=a.list('habits');if(H.length)out.push('Hábitos da família: '+H.map(x=>x.name+' ('+streak(a,x)+' dias seguidos)').join('; '))
  const goals=a.list('goals');if(goals.length)out.push('Metas da família: '+goals.map(x=>x.name+' '+Math.round((x.current||0)*100/x.target)+'%'+(x.deadline?' até '+x.deadline:'')).join('; '))
  const tot=a.list('expenses').filter(x=>!x.settle&&x.date.slice(0,7)===m).reduce((s,x)=>s+x.amount,0);out.push('Gastos da casa no mês: R$'+(tot/100).toFixed(2)+(a.P().budget?' de um orçamento de R$'+(a.P().budget/100).toFixed(2):''))
  const ev=upcoming(a,14);if(ev.length)out.push('Agenda da família (14 dias): '+ev.slice(0,6).map(x=>x.name+' '+x.at+(x.time?' '+x.time:'')).join('; '))
  return out.slice(0,10)
 }
 // ---------- Casa: tarefas por quando, com esforço, rodízio e quem fez por último ----------
 function taskRow(a,t){
  const late=t.date&&t.date<today()&&!t.done
  return '<div class="trow'+(t.done?' done':'')+'">'+btn('fam-done',t.id,icon('check',15),'check',(t.done?'Reabrir ':'Concluir ')+esc(t.name))+
   btn('fam-task',t.id,'<b>'+esc(t.name)+'</b><small>'+(t.date?'<span class="'+(late?'lateTag':'')+'">'+when(t.date)+'</span> · ':'')+a.dot(t.owner)+a.who(t.owner)+(t.rotate?.length>1?' · rodízio':'')+(t.repeat?' · '+({day:'todo dia',week:'toda semana',month:'todo mês'})[t.repeat]:'')+(t.last?' · feita '+ago(t.last.at)+' por '+a.who(t.last.by).toLowerCase():'')+'</small>','tmain')+
   Comments.badge('family','tasks',t)+'<em class="effort" aria-label="Esforço '+(t.effort||1)+'">'+'●'.repeat(t.effort||1)+'</em></div>'
 }
 function casa(a){
  const g=a.g(),d=today(),L=a.list('tasks'),open=L.filter(t=>!t.done),F=fair(a)
  const groups=[['Atrasadas',open.filter(t=>t.date&&t.date<d)],['Hoje',open.filter(t=>t.date===d)],['Próximos dias',open.filter(t=>t.date>d).sort((x,y)=>x.date.localeCompare(y.date))],['Sem data',open.filter(t=>!t.date)],['Feitas',L.filter(t=>t.done).slice(-5)]]
  const rw=a.list('rewards'),mine=wallet(a,g.me)
  return (F.tot?head('Divisão da casa na semana')+'<div class="fairbar">'+F.rows.filter(r=>r.pts).map(r=>'<i style="flex:'+r.pts+';background:'+color(a,r.id)+'"></i>').join('')+'</div><div class="fairkey">'+F.rows.map(r=>'<span>'+a.dot(r.id)+a.who(r.id)+' · '+r.pts+(r.pts===1?' ponto':' pontos')+' na semana</span>').join('')+'</div>':'')+
   head('Tarefas da casa',btn('fam-task',-1,icon('plus',16)+'Tarefa','soft'))+
   (L.length?groups.filter(([,x])=>x.length).map(([h,x])=>'<h3 class="famsub">'+h+'</h3>'+x.map(t=>taskRow(a,t)).join('')).join('')
    :'<p class="empty">Cadastre as tarefas da casa, o esforço de cada uma e quem faz. Com rodízio, a vez passa sozinha.</p>')+
   head('Pontos e prêmios',btn('fam-reward',-1,icon('plus',16)+'Prêmio','soft'))+
   '<div class="fairkey">'+a.everyoneHome().map(m=>'<span>'+a.dot(m.id)+a.who(m.id)+' · '+wallet(a,m.id)+' pts</span>').join('')+'</div>'+
   (rw.length?rw.map(r=>'<div class="trow">'+btn('fam-reward',r.id,'<b>'+esc(r.name)+'</b><small>'+r.cost+' pontos</small>','tmain')+(()=>{const ok=a.everyoneHome().some(x=>(x.id===g.me||x.kid)&&wallet(a,x.id)>=r.cost);return btn('fam-redeem',r.id,ok?'Trocar':'Faltam '+(r.cost-mine),'chip'+(ok?'':' off'))})()+'</div>').join('')
    :'<p class="empty">Combinem prêmios para quem ajuda: escolher o filme, a sobremesa, um passeio.</p>')
 }
 // ---------- Compras: por corredor, comprar de novo e fechar a compra como gasto da casa ----------
 function compras(a){
  const L=a.list('shop'),open=L.filter(x=>!x.done),got=L.filter(x=>x.done),hist=a.P().shopHist||{}
  const by={};for(const x of open)(by[x.aisle||aisle(x.name)]??=[]).push(x)
  const row=x=>'<div class="trow'+(x.done?' done':'')+'">'+btn('fam-shop',x.id,icon('check',15),'check',(x.done?'Desmarcar ':'Peguei: ')+esc(x.name))+'<span class="tmain"><b>'+(x.qty>1?x.qty+' × ':'')+esc(x.name)+'</b><small>'+a.who(x.by)+'</small></span>'+btn('fam-shopdel',x.id,icon('x',14),'round mini','Tirar '+esc(x.name))+'</div>'
  return '<form class="shopadd" data-fam="shop"><input name="item" maxlength="50" placeholder="Ex.: 2 leite" aria-label="Item da lista de compras"><button class="round" aria-label="Adicionar">'+icon('plus',18)+'</button></form>'+
   (open.length?Object.keys(by).sort((x,y)=>AISLES.findIndex(q=>q[0]===x)-AISLES.findIndex(q=>q[0]===y)).map(k=>'<h3 class="famsub">'+k+'</h3>'+by[k].map(row).join('')).join(''):'<p class="empty">Lista vazia. Quem lembrar, anota; quem for ao mercado, marca o que pegou.</p>')+
   (got.length?'<h3 class="famsub">No carrinho · '+got.length+'</h3>'+got.map(row).join('')+'<div class="twobtn">'+btn('fam-shopclear',0,'Só limpar','soft')+btn('fam-checkout',0,icon('credit',16)+'Fechar compra','primary')+'</div>':'')
 }
 // ---------- Hábitos juntos ----------
 function habitos(a){
  const g=a.g(),d=today(),H=a.list('habits'),wk=[...Array(7)].map((_,i)=>shift(monday(d),i))
  return head('Hábitos da família',btn('fam-habit',-1,icon('plus',16)+'Hábito','soft'))+
   (H.length?H.map(x=>{const who=hWho(a,x),on=(x.log?.[d]||[]).includes(g.me),s=streak(a,x),wc=weekCount(a,x),goal=x.freq&&x.freq<7?x.freq:0
    return '<div class="habcard">'+'<div class="between">'+btn('fam-habit',x.id,'<b>'+esc(x.name)+'</b><small>'+(x.mode==='together'?'Juntos: conta quando todos marcam':'Cada um no seu ritmo')+(goal?' · '+goal+'x por semana':' · todo dia')+'</small>','tmain')+
     Comments.badge('family','habits',x)+(who.includes(g.me)?btn('fam-hmark',x.id,icon('check',16)+(on?'Feito':'Marcar'),'hchip'+(on?' on':''),(on?'Desmarcar ':'Marcar ')+esc(x.name)):'')+'</div>'+
     '<div class="hgrid"><span></span>'+wk.map(w=>'<span class="hday'+(w===d?' now':'')+'">'+'STQQSSD'[days(monday(d),w)]+'</span>').join('')+
     who.map(id=>'<span class="hname">'+a.who(id)+'</span>'+wk.map(w=>'<i class="hdot'+((x.log?.[w]||[]).includes(id)?' on':'')+(w>d?' fut':'')+'" style="--pc:'+color(a,id)+'"></i>').join('')).join('')+'</div>'+
     '<p class="hstat">'+(goal?wc+' de '+goal+' nesta semana'+(wc>=goal?' · meta da semana batida':''):s?s+(s===1?' dia seguido':' dias seguidos')+(x.mode==='together'?' juntos':''):'Comece hoje')+(x.best&&x.best>s?' · recorde '+x.best:'')+'</p></div>'}).join('')
   :'<p class="empty">Hábitos que a família faz junto: jantar sem celular, ler antes de dormir, caminhar no domingo.</p>')
 }
 // ---------- Metas juntos: dinheiro ou vezes, com prazo e quanto falta por mês ----------
 function metas(a){
  const list=a.list('goals')
  const gd=guardado(a),lv=livre(a)
  const title='<div class="goalsFunds"><div><span>Guardado nas metas</span><b>'+money(gd)+'</b></div><div><span>Livre no saldo</span><b class="'+(lv<0?'neg':'')+'">'+(lv<0?'−':'')+money(Math.abs(lv))+'</b></div></div>'+head('Metas da família',btn('fam-goal',-1,icon('plus',16)+'Meta','soft'))
  if(!list.length)return title+'<p class="empty">Juntem dinheiro para o Natal, a casa própria ou uma viagem. O que vocês guardam fica separado no saldo da família.</p>'
  return title+'<div class="goalCards">'+list.map(x=>{
   const cash=x.type!=='count',current=x.current||0,left=Math.max(0,x.target-current),done=left===0
   const value=v=>cash?money(v):v.toLocaleString('pt-BR')
   const withUnit=v=>value(v)+(!cash&&x.unit?' '+esc(x.unit):'')
   const progress=done?1:Math.min(.99,current/x.target)
   let pace=''
   if(!done&&x.deadline){
    const n=days(today(),x.deadline),date=fmt(x.deadline,{day:'numeric',month:'short',year:'numeric'})
    const rate=n<=0?'':cash?money(Math.ceil(left/Math.ceil(n/30)))+' por mês':Math.ceil(left/Math.max(1,n/7))+' por semana'
    pace=n<0?'Prazo encerrado em '+date:n===0?'O prazo termina hoje':(n>(cash?30:7)?rate+' até ':'Até ')+date
   }
   const by={};for(const [,n,id] of x.log||[])by[id]=(by[id]||0)+n
   return '<article class="goal goalCard'+(done?' reached':'')+'">'+
    btn('fam-goal',x.id,'<b>'+esc(x.name)+'</b>'+icon('edit',16),'gopen','Editar meta '+x.name)+
    '<div class="goalAmount"><span><strong>'+value(current)+'</strong> de '+withUnit(x.target)+'</span><b>'+Math.round(progress*100)+'%</b></div>'+bar(progress)+
    (pace?'<small class="goalDate">'+icon('date',15)+pace+'</small>':'')+
    (Object.keys(by).length?'<div class="fairkey">'+Object.entries(by).map(([id,n])=>'<span>'+a.dot(id)+a.who(id)+' · '+withUnit(n)+'</span>').join('')+'</div>':'')+
    (cash&&!done?(()=>{const need=x.deadline&&days(today(),x.deadline)>0?Math.ceil(left/Math.max(1,Math.ceil(days(today(),x.deadline)/30))):(x.monthly||0),fc=forecast(x)
      return (need&&a.g().members.length>1?'<small class="goalPlan">'+icon('team',15)+money(need)+' por mês: '+perPerson(a,need).map(([id,v])=>(id===a.g().me?'você':a.who(id))+' '+money(v)).join(' · ')+'</small>':'')+
       (fc?'<small class="goalPlan">'+icon('chart',15)+'No ritmo atual, chega em '+fmt(fc.at,{month:'short',year:'numeric'})+(x.deadline?(fc.at<=x.deadline?' · dentro do prazo':' · depois do prazo'):'')+'</small>':'')+
       (x.monthly&&!savedThisMonth(x)&&+today().slice(8)>=(x.day||1)?'<small class="goalPlan due">'+icon('date',15)+'Dia de guardar '+money(x.monthly)+' neste mês</small>':'')})():'')+
    '<div class="goalFoot">'+(done?'<b>'+icon('check',17)+' Meta alcançada!</b>':'<span>'+(left===1&&!cash?'Falta ':'Faltam ')+value(left)+'</span>'+(cash&&current>0?btn('fam-take',x.id,'Usar','chip',(('Usar dinheiro de ')+x.name)):'')+btn('fam-give',x.id,icon('plus',15)+(cash?'Guardar':'1'),'chip',(cash?'Guardar valor em ':'Somar um em ')+x.name))+'</div></article>'
  }).join('')+'</div>'
 }
 // ---------- Dinheiro da casa ----------
 function dinheiro(a){
  const g=a.g(),P=a.P(),m=today().slice(0,7),ex=a.list('expenses').filter(x=>!x.settle),month=ex.filter(x=>x.date.slice(0,7)===m),total=month.reduce((s,x)=>s+x.amount,0)
  const mine=month.reduce((s,x)=>s+shareOf(a,x,g.me),0),cats={};for(const x of month)cats[x.cat||'Outros']=(cats[x.cat||'Outros']||0)+x.amount
  const moves=balances(a),bills=a.list('bills').slice().sort((x,y)=>(+x.day)-(+y.day))
  const bal=saldo(a),inc=a.list('incomes').slice().sort((x,y)=>y.date.localeCompare(x.date))
  const monthName=fmt(today(),{month:'long'})
  return '<div class="familyFunds"><div class="fundBalance"><span>'+icon('wallet',19)+'Saldo da família</span>'+
   '<strong>'+(bal<0?'−':'')+money(Math.abs(bal))+'</strong>'+
   '<small class="fundSplit">'+money(Math.max(0,livre(a)))+' livre · '+money(guardado(a))+' guardado nas metas</small>'+
   '<div class="fundActs">'+btn('fam-in',-1,icon('plus',16)+'Entrada','soft')+btn('fam-exp',-1,icon('plus',16)+'Gasto','soft')+'</div>'+'</div>'+
   '<div class="fundMonth"><div><span>Gastos de '+monthName+'</span><b>'+money(total)+'</b></div>'+
   '<div><span>Sua parte</span><b>'+money(mine)+'</b></div></div></div>'+
   (P.budget?'<div class="zbe"><div class="between"><span>Orçamento da casa</span><b>'+money(total)+' de '+money(P.budget)+'</b></div>'+bar(total/P.budget,total>P.budget?'#c2362f':'')+'<small>'+(total>P.budget?'Passou '+money(total-P.budget):'Ainda cabem '+money(P.budget-total))+'</small></div>':'')+
   (Object.keys(cats).length?'<div class="catbars">'+Object.entries(cats).sort((x,y)=>y[1]-x[1]).slice(0,5).map(([c,v])=>'<div><span>'+esc(c)+'</span>'+bar(v/total)+'<b>'+money(v)+'</b></div>').join('')+'</div>':'')+
   head('Metas no saldo',btn('fam-goal',-1,icon('plus',16)+'Meta','soft'))+
   (()=>{const G2=a.list('goals').filter(x=>x.type!=='count');return G2.length?G2.map(x=>{const p=Math.min(1,(x.current||0)/x.target);return '<div class="trow boxrow">'+btn('fam-goal',x.id,'<b>'+esc(x.name)+'</b><small>'+money(x.current||0)+' de '+money(x.target)+(x.deadline?' · até '+fmt(x.deadline,{day:'numeric',month:'short'}):'')+'</small>'+bar(p),'tmain')+((x.current||0)>0?btn('fam-take',x.id,'Usar','chip'):'')+(p<1?btn('fam-give',x.id,icon('plus',14)+'Guardar','chip'):'')+'</div>'}).join(''):'<p class="empty">Separe dinheiro do saldo para o Natal, a casa própria ou uma viagem. O que vai para uma meta fica guardado e sai do livre.</p>'})()+
   head('Acertos',btn('fam-split',0,P.splitMode==='share'?'Divisão proporcional':'Divisão igual','link'))+
   (moves.length?moves.map(x=>'<div class="trow"><span class="tmain"><b>'+(x.from===g.me?'Você':a.who(x.from))+' → '+(x.to===g.me?'você':a.who(x.to))+'</b><small>'+(x.from===g.me?'Você paga':x.to===g.me?'Você recebe':'Entre vocês')+'</small></span><em class="tval">'+money(x.amount)+'</em>'+btn('fam-settle',x.from+'|'+x.to+'|'+x.amount,'Acertado','chip')+'</div>').join(''):'<p class="settledFamily">'+icon('check',18)+'Tudo acertado entre vocês.</p>')+
   head('Contas da casa',btn('fam-bill',-1,icon('plus',16)+'Conta','soft'))+
   (bills.length?bills.map(b=>{const paid=b.paid?.[m],due=billDue(b,m),late=!paid&&due<today();return '<div class="trow'+(paid?' done':'')+'">'+btn('fam-bill',b.id,'<b>'+esc(b.name)+'</b><small><span class="'+(late?'lateTag':'')+'">'+(paid?'Paga':'Vence dia '+(+b.day))+'</span> · '+(b.paidBy==='fund'?'sai do saldo':a.who(b.paidBy).toLowerCase()+' paga')+'</small>','tmain')+'<em class="tval">'+money(b.amount)+'</em>'+(paid?'':btn('fam-billpay',b.id,'Paguei','chip'))+'</div>'}).join('')
    :'<p class="empty">Cadastre contas fixas, como aluguel e luz. Ao marcar o pagamento, o gasto entra no mês.</p>')+
   head('Entradas no saldo')+(inc.length?inc.slice(0,15).map(x=>'<div class="trow">'+btn('fam-in',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+(x.by===g.me?'você':a.who(x.by).toLowerCase())+'</small>','tmain')+'<em class="tval pos">+'+money(x.amount)+'</em></div>').join(''):'<p class="empty">O que entra no dinheiro da família: a parte de cada um, um salário na conta conjunta, um presente.</p>')+
   head('Gastos',btn('fam-exp',-1,icon('plus',16)+'Gasto','soft'))+
   (a.list('expenses').length?a.list('expenses').slice().sort((x,y)=>y.date.localeCompare(x.date)).slice(0,30).map(x=>'<div class="trow">'+btn('fam-exp',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+(x.settle?'acerto':(x.cat||'Outros')+' · '+(x.paidBy==='fund'?'do saldo da família':x.paidBy===g.me?'você pagou':'pago por '+a.who(x.paidBy).toLowerCase()))+(x.split?.length&&x.split.length<g.members.length&&!x.settle?' · só '+x.split.map(id=>a.who(id).toLowerCase()).join(' e '):'')+'</small>','tmain')+(x.receipt?btn('fam-receipt',x.id,icon('file',15),'round mini','Ver o comprovante de '+esc(x.name)):'')+'<em class="tval">'+money(x.amount)+'</em></div>').join('')
    :'<p class="empty">Anote o que é da casa e quem pagou: a Unyo calcula a parte de cada um.</p>')+
   '<p class="fine">O dinheiro da casa fica separado das suas finanças pessoais. Ao anotar um gasto, você pode levar a sua parte para o Nico.</p>'
 }
 // ---------- Agenda ----------
 function agenda(a){
  const ev=upcoming(a),d=today(),wk=shift(d,7)
  const grp=[['Hoje',ev.filter(x=>x.at===d)],['Próximos 7 dias',ev.filter(x=>x.at>d&&x.at<=wk)],['Mais adiante',ev.filter(x=>x.at>wk).slice(0,20)]]
  return head('Agenda da família',btn('fam-event',-1,icon('plus',16)+'Compromisso','soft'))+
   (ev.length?grp.filter(([,x])=>x.length).map(([h,x])=>'<h3 class="famsub">'+h+'</h3>'+x.map(e=>'<div class="trow">'+btn('fam-event',e.id,'<b>'+esc(e.name)+'</b><small>'+(e.at===d?'':when(e.at)+' · ')+(e.time||'dia todo')+(e.place?' · '+esc(e.place):'')+(e.yearly?' · todo ano':'')+(e.who?.length&&e.who.length<a.g().members.length?' · '+e.who.map(id=>a.dot(id)+a.who(id)).join(', '):'')+'</small>','tmain')+'</div>').join('')).join('')
   :'<p class="empty">Aniversários, reunião da escola, consultas, viagens: tudo num lugar só, com quem vai.</p>')
 }

 // ---------- Ações ----------
 async function forms(e){
  const b=e.target.closest('[data-act^="fam-"]');if(!b||!G?.data)return
  const a=G.api,g=a.g(),v=b.dataset.v,find=(k,id)=>a.list(k).find(x=>x.id===id),me=g.me
  const two=(btnEl,label)=>{if(btnEl.dataset.sure)return true;btnEl.dataset.sure=1;btnEl.textContent=label;return false}
  switch(b.dataset.act){
   case 'fam-task':{const t=find('tasks',v)
    a.form(t?'Tarefa da casa':'Nova tarefa da casa',field('Tarefa','name',t?.name||'','text','required maxlength="60" placeholder="Ex.: Lavar a louça"')+
     '<div class="two">'+sel('Cômodo','room',ROOMS,t?.room||'Limpeza')+sel('Esforço','effort',EFFORT,t?.effort||1)+'</div>'+
     '<div class="two">'+field('Quando','date',t?.date??today(),'date')+sel('Repetir','repeat',[['','Não repete'],['day','Todo dia'],['week','Toda semana'],['month','Todo mês']],t?.repeat||'')+'</div>'+
     a.memberSelect('owner',t?.owner||me,'Quem faz')+'<label class="toggle"><input type="checkbox" name="rot"'+(t?.rotate?.length>1?' checked':'')+'> Rodízio: ao terminar, passa a vez para a próxima pessoa</label>',
     async d=>{if(!t)a.did('criou a tarefa '+d.name.trim()+(d.owner!==me?' para '+a.who(d.owner):''));else if(t.owner!==d.owner)a.did('passou '+d.name.trim()+' para '+(d.owner===me?'si':a.who(d.owner)));const ok=await a.change(p=>{const L=p.tasks??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),room:d.room,effort:+d.effort||1,date:d.date||'',repeat:d.repeat||'',owner:d.owner,rotate:d.rot?a.everyoneHome().map(m=>m.id):null};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val,done:false,by:me,hist:[]})},t?'Tarefa salva':'Tarefa criada');if(ok&&d.owner!==me&&(!t||t.owner!==d.owner))a.notify([d.owner],'te passou uma tarefa da casa: '+d.name.trim(),'task');return ok},t?'tasks|'+v:null);break}
   case 'fam-done':{let msg=null,turn=null
    {const t0=find('tasks',v);if(t0&&!t0.done)a.did('fez '+t0.name)}
    const ok=await a.change(p=>{const t=(p.tasks||[]).find(x=>x.id===v);if(!t)return
     if(t.done){
      t.done=false
      const last=t.hist?.at(-1)
      if(last&&last[0]===t.last?.at&&last[1]===t.last.by){t.hist.pop();delete t.last}
      return
     }
     const pts=t.effort||1,doer=a.person(t.owner)&&!a.g().members.some(m=>m.id===t.owner)?t.owner:me;t.hist=[...(t.hist||[]),[today(),doer,pts]].filter(h=>h[0]>=shift(today(),-90));t.last={by:doer,at:today(),owner:t.owner,date:t.date};msg='+'+pts+(pts>1?' pontos':' ponto')
     if(t.repeat||t.rotate?.length>1){
      // Repetir e rodízio: em vez de sumir, já agenda a próxima vez e passa a vez.
      if(t.repeat){const base=t.date&&t.date>today()?t.date:today();t.date=t.repeat==='day'?shift(base,1):t.repeat==='week'?shift(base,7):(()=>{const x=new Date(base+'T12:00');x.setMonth(x.getMonth()+1);return x.toISOString().slice(0,10)})()}
      if(t.rotate?.length>1){const r=t.rotate.filter(id=>p&&a.everyoneHome().some(m=>m.id===id)),i=r.indexOf(t.owner);t.owner=r[(i+1)%r.length]||me;msg+=' · agora é a vez de '+a.who(t.owner).toLowerCase();turn=[t.owner,t.name]}
     }else t.done=true},null)
    if(ok&&msg&&!a.isOffline()){note('Tarefa concluída · '+msg,null,'info','check');markComplete(main.querySelector('[data-finished="'+CSS.escape(v)+'"],[data-act=fam-done][data-v="'+CSS.escape(v)+'"]'))}
    if(turn&&turn[0]!==me)a.notify([turn[0]],'fez '+turn[1]+'. Agora é a sua vez.','turn');break}
   case 'fam-starter':a.change(p=>{const L=p.tasks??=[],ids=g.members.map(m=>m.id),mk=(name,room,effort,repeat)=>({id:a.uid(),name,room,effort,repeat,date:today(),owner:me,rotate:ids.length>1?ids:null,done:false,by:me,hist:[]})
     L.push(mk('Lavar a louça','Cozinha',1,'day'),mk('Tirar o lixo','Limpeza',1,'day'),mk('Lavar roupa','Roupas',2,'week'),mk('Limpar o banheiro','Banheiro',3,'week'),mk('Fazer o mercado','Mercado',2,'week'))},'5 tarefas em rodízio. Edite à vontade.');break
   case 'fam-reward':{const r=find('rewards',v)
    a.form(r?'Prêmio':'Novo prêmio',field('Prêmio','name',r?.name||'','text','required maxlength="50" placeholder="Ex.: Escolher o filme de sexta"')+field('Custa quantos pontos','cost',r?.cost||10,'number','required min="1" max="999" inputmode="numeric"'),
     d=>a.change(p=>{const L=p.rewards??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),cost:Math.max(1,+d.cost||1)};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val})},'Prêmio salvo'),r?'rewards|'+v:null);break}
   case 'fam-redeem':{const r=find('rewards',v);if(!r)break
    const can=a.everyoneHome().filter(m=>(m.id===me||m.kid)&&wallet(a,m.id)>=r.cost)
    if(!can.length){note('Faltam '+(r.cost-wallet(a,me))+' pontos para '+r.name+'.');break}
    a.form('Trocar '+esc(r.name),'<p>Custa '+r.cost+' pontos.</p>'+sel('Para quem','who',can.map(m=>[m.id,(m.id===me?'Você':esc(m.name))+' · '+wallet(a,m.id)+' pts']),can[0].id),
     async d=>{a.did((d.who===me?'trocou':'trocou pontos de '+a.who(d.who)+' por')+' '+r.name);const ok=await a.change(p=>{(p.redeemed??=[]).push({id:a.uid(),reward:r.name,cost:r.cost,by:d.who,date:today()})},'Prêmio trocado: '+r.name)
      if(ok&&typeof celebrate==='function')celebrate($('#toast .ticon')||$('#toast'));return ok});break}
   case 'fam-ask':chatIn('family',+v);break
   case 'fam-meal':{const [d,k]=v.split('|'),x=(a.P().menu||{})[d]?.[k],dishes=a.P().dishes||{}
    a.form((k==='lunch'?'Almoço':'Jantar')+' de '+fmt(d,{weekday:'long'}),field('Prato','name',x?.name||'','text','required maxlength="50" placeholder="Ex.: Lasanha" list="famdishes"')+'<datalist id="famdishes">'+Object.keys(dishes).map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+
     '<label>Ingredientes (separados por vírgula)<textarea name="ing" maxlength="400" rows="2" placeholder="Ex.: massa, carne moída, queijo, molho">'+esc((x?.ing||[]).join(', '))+'</textarea></label>'+
     '<label class="toggle"><input type="checkbox" name="toshop" checked> Colocar na lista o que faltar</label>'+(x?btn('fam-mealdel',v,'Tirar do cardápio','link'):''),
     async q=>{const name=q.name.trim(),ing=splitIng(q.ing).length?splitIng(q.ing):(dishes[name]||[])
      a.did('pôs '+name+' no cardápio de '+fmt(d,{weekday:'long'}));const ok=await a.change(p=>{((p.menu??={})[d]??={})[k]={name,ing};const D=p.dishes??={};D[name]=ing;const ks=Object.keys(D);if(ks.length>40)delete D[ks[0]]
       for(const day_ of Object.keys(p.menu))if(day_<shift(today(),-21))delete p.menu[day_]},'Cardápio salvo')
      if(ok&&q.toshop){const L=menuIngredients(a,[d]);if(L.length)await addItem(a,L)}return ok});
    setTimeout(()=>{const n=document.querySelector('dialog [name=name]'),t=document.querySelector('dialog [name=ing]');if(n&&t)n.addEventListener('change',()=>{if(!t.value.trim()&&dishes[n.value.trim()])t.value=dishes[n.value.trim()].join(', ')})});break}
   case 'fam-mealdel':{const [d,k]=v.split('|');if(dlg.open)dlg.close();a.change(p=>{if(p.menu?.[d])delete p.menu[d][k]},'Tirado do cardápio');break}
   case 'fam-menushop':{const L=menuIngredients(a,[...Array(7)].map((_,i)=>shift(monday(today()),i)));addItem(a,L);note(L.length+(L.length>1?' ingredientes foram':' ingrediente foi')+' para a lista');break}
   case 'fam-menuprev':{const s=monday(today());a.change(p=>{const M=p.menu??={};for(let i=0;i<7;i++){const from=M[shift(s,i-7)];if(from&&!M[shift(s,i)])M[shift(s,i)]=JSON.parse(JSON.stringify(from))}},'Semana anterior repetida onde estava vazio');break}
   case 'fam-note':a.form('Recado',field('Recado','text','','text','required maxlength="140" placeholder="Ex.: Acabou o gás, já liguei"'),async d=>{a.did('deixou um recado: '+d.text.trim().slice(0,60));const ok=await a.change(p=>{(p.notes??=[]).push({id:a.uid(),text:d.text.trim(),by:me,at:today()});p.notes=p.notes.slice(-30)},'Recado deixado');if(ok)a.notify(a.everyone(),'deixou um recado na Family.','note');return ok});break
   case 'fam-pin':a.change(p=>{const n=(p.notes||[]).find(x=>x.id===v);if(n)n.pin=!n.pin},null);break
   case 'fam-unnote':a.change(p=>{p.notes=(p.notes||[]).filter(x=>x.id!==v)},'Recado apagado');break
   case 'fam-shop':a.change(p=>{const x=(p.shop||[]).find(q=>q.id===v);if(x)x.done=!x.done},null);break
   case 'fam-shopdel':a.change(p=>{p.shop=(p.shop||[]).filter(q=>q.id!==v)},null);break
   case 'fam-again':addItem(a,v);break
   case 'fam-shopclear':a.change(p=>{p.shop=(p.shop||[]).filter(q=>!q.done)},'Carrinho limpo');break
   case 'fam-checkout':{const n=a.list('shop').filter(x=>x.done).length
    a.form('Fechar compra','<p>'+n+(n===1?' item no carrinho.':' itens no carrinho.')+' O total vira um gasto da casa e entra nos acertos.</p>'+field('Total pago','amount','','text','required inputmode="decimal" placeholder="0,00"')+payer(a,me)+'<label class="toggle"><input type="checkbox" name="mine" checked> Levar a minha parte para as minhas finanças</label>',
     async d=>{const n2=amountOf(d.amount);if(!n2){note('Confira o valor.',null,'error');return false}
      const exp={id:a.uid(),name:'Mercado',amount:n2,date:today(),paidBy:d.paidBy,split:null,cat:'Mercado',by:me}
      a.did('fechou a compra do mercado ('+money(n2)+')');const ok=await a.change(p=>{(p.expenses??=[]).push(exp);p.shop=(p.shop||[]).filter(q=>!q.done)},'Compra fechada: '+money(n2))
      if(ok&&d.mine)toNico(a,exp);return ok})
    break}
   case 'fam-habit':{const h=find('habits',v)
    a.form(h?'Hábito da família':'Novo hábito da família',field('Hábito','name',h?.name||'','text','required maxlength="50" placeholder="Ex.: Jantar sem celular"')+
     '<div class="two">'+sel('Como conta','mode',[['each','Cada um no seu ritmo'],['together','Juntos: todos marcam']],h?.mode||'each')+sel('Frequência','freq',[[7,'Todo dia'],[5,'5x por semana'],[3,'3x por semana'],[2,'2x por semana'],[1,'1x por semana']],h?.freq||7)+'</div>'+a.memberChecks('m',h?.members),
     d=>{const ms=a.picked(d,'m');if(!ms.length){note('Escolha pelo menos uma pessoa.',null,'error');return false}
      return a.change(p=>{const L=p.habits??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),members:ms.length===g.members.length?null:ms,mode:d.mode,freq:+d.freq||7};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val,log:{}})},'Hábito salvo')},h?'habits|'+v:null);break}
   case 'fam-hstarter':a.change(p=>{const L=p.habits??=[],mk=(name,mode,freq)=>({id:a.uid(),name,mode,freq,members:null,log:{}});L.push(mk('Jantar juntos sem celular','together',5),mk('Ler 10 minutos','each',7),mk('Caminhar juntos','together',2))},'3 hábitos para começar');break
   case 'fam-hmark':{let msg=null
    await a.change(p=>{const x=(p.habits||[]).find(q=>q.id===v);if(!x)return;x.log??={};const d=today(),L=x.log[d]??=[]
     x.log[d]=L.includes(me)?L.filter(id=>id!==me):[...L,me]
     for(const k of Object.keys(x.log))if(k<shift(d,-60))delete x.log[k]
     if(x.log[d].includes(me)){const s=streak(a,x);x.best=Math.max(x.best||0,s);if(x.mode==='together'&&hDone(a,x,d))msg='Todos fizeram hoje!';else if(s>1&&s%7===0)msg=s+' dias seguidos!'}},null)
    if(msg){note(msg);if(typeof celebrate==='function')celebrate($('#toast .ticon')||$('#toast'))}break}
   case 'fam-goal':{const tpl=String(v).startsWith('tpl:')?GOALIDEAS.find(i=>i[0]===v.slice(4)):null,x=tpl?null:find('goals',v),t=x?.type||'money'
    const pre=tpl?{name:tpl[0],target:tpl[2],deadline:tpl[3]?(()=>{let y=+today().slice(0,4),d=y+'-'+tpl[3];if(d<=today())d=(y+1)+'-'+tpl[3];return d})():''}:x
    a.form(x?'Meta da família':'Nova meta da família',field('Meta','name',pre?.name||'','text','required maxlength="50" placeholder="Ex.: Natal, casa própria, viagem"')+
     sel('Tipo','type',[['money','Juntar dinheiro'],['count','Fazer um número de vezes']],t)+
     '<div class="two">'+field('Alvo','target',pre?(t==='money'?cents(pre.target):pre.target):'','text','required inputmode="decimal" placeholder="Ex.: 5.000,00 ou 12"')+field('Até quando (opcional)','deadline',pre?.deadline||'','date')+'</div>'+
     '<div class="two">'+field('Guardar por mês (opcional)','monthly',cents(x?.monthly),'text','inputmode="decimal" placeholder="0,00"')+field('Lembrar no dia','day',x?.day||5,'number','min="1" max="28" inputmode="numeric"')+'</div>'+
     field('Unidade (para vezes, opcional)','unit',x?.unit||'','text','maxlength="20" placeholder="Ex.: passeios"'),
     d=>{const isM=d.type==='money',tg=isM?amountOf(d.target):Math.round(numberBR(d.target)||0);if(!tg){note('Confira o alvo.',null,'error');return false}
      return a.change(p=>{const L=p.goals??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),type:d.type,target:tg,deadline:d.deadline||'',unit:isM?'':d.unit.trim(),monthly:isM?amountOf(d.monthly)||null:null,day:Math.min(28,Math.max(1,+d.day||5))};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,current:0,log:[]})},'Meta salva')},x?'goals|'+v:null);break}
   case 'fam-give':{let x=find('goals',v),gid=v;const open=a.list('goals').filter(q=>(q.current||0)<q.target);if(!x&&v!=='-1')break;if(v==='-1'&&!open.length){note('Crie uma meta primeiro.');break}
    const add=async(n,src)=>{let msg='';const inc=src!=='free'?{id:a.uid(),name:'Para '+x.name,amount:n,date:today(),by:me,goal:x.id}:null
     a.did((x.type==='count'?'somou 1 em ':'guardou '+money(n)+' em ')+x.name);const ok=await a.change(p=>{const y=(p.goals||[]).find(q=>q.id===gid);if(!y)return;const before=(y.current||0)/y.target;y.current=(y.current||0)+n;(y.log??=[]).push([today(),n,me,src]);const after=y.current/y.target
      if(inc)(p.incomes??=[]).push(inc)
      for(const m of [.25,.5,.75,1])if(before<m&&after>=m)msg=m===1?'Meta alcançada! '+y.name:m===.5?'Metade do caminho!':Math.round(m*100)+'% da meta'},null)
     if(!ok)return false
     if(src==='mine'&&inc){state.money??=[];state.money.push({name:'Meta da família · '+x.name,category:'Outros',amount:-n,date:today(),ref:'family-in:'+inc.id});save()}
     note(msg||'+'+(x.type==='count'?n:money(n))+' em '+x.name);if(msg&&typeof celebrate==='function')celebrate($('#toast .ticon')||$('#toast'))
     if(msg)a.notify(a.everyone(),msg.startsWith('Meta')?'viu a meta '+x.name+' ser alcançada!':'levou a meta '+x.name+' a '+msg.toLowerCase(),'goal');return true}
    if(x&&x.type==='count'){add(1,'free');break}
    const lv=livre(a)
    // Pelo widget: a pessoa escolhe em qual meta guarda.
    a.form(x?'Guardar para '+esc(x.name):'Guardar',(x?'':sel('Em qual meta','goal',open.map(q=>[q.id,q.name+' · '+(q.type==='count'?(q.current||0)+' de '+q.target:money(q.current||0)+' de '+money(q.target))]),(open[0]||{}).id))+field('Quanto','amount',x?.monthly?cents(x.monthly):'','text','inputmode="decimal" placeholder="0,00"')+
     sel('De onde vem','src',[...(lv>0?[['free','Do saldo livre da família ('+money(lv)+')']]:[]),['mine','Das minhas finanças (sai como gasto meu)'],['new','Dinheiro novo (entra no saldo e já vai para a meta)']],lv>0?'free':'mine'),
     d=>{if(!x){x=find('goals',d.goal);gid=d.goal;if(!x)return false;if(x.type==='count')return add(1,'free')}
      const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
      if(d.src==='free'&&n>livre(a)){note('O saldo livre tem só '+money(livre(a))+'.',null,'error');return false}
      return add(n,d.src)});break}
   case 'fam-take':{const x=find('goals',v);if(!x)break
    a.form('Usar dinheiro de '+esc(x.name),'<p>Guardado: '+money(x.current||0)+'</p>'+field('Quanto','amount','','text','required inputmode="decimal" placeholder="0,00"')+
     sel('Para quê','how',[['spend','Pagar algo (vira gasto do saldo)'],['free','Devolver para o saldo livre']],'spend')+field('O que foi (para gasto)','what','','text','maxlength="50" placeholder="Ex.: Presentes"')+sel('Categoria','cat',CATS,'Outros'),
     d=>{const n=amountOf(d.amount);if(!n||n>(x.current||0)){note('Use até '+money(x.current||0)+'.',null,'error');return false}
      a.did('usou '+money(n)+' de '+x.name);return a.change(p=>{const y=(p.goals||[]).find(q=>q.id===v);if(!y)return;y.current=(y.current||0)-n;(y.log??=[]).push([today(),-n,me,d.how])
       if(d.how==='spend')(p.expenses??=[]).push({id:a.uid(),name:(d.what||'').trim()||x.name,amount:n,date:today(),paidBy:'fund',cat:d.cat,split:null,by:me,goal:x.id})},d.how==='spend'?'Pago com o dinheiro de '+x.name:'Devolvido ao saldo livre')});break}
   case 'fam-split':{const P=a.P()
    a.form('Como a família divide','<p>Igual: cada um paga a mesma parte. Proporcional: cada um paga conforme a sua parte (por exemplo, pela renda).</p>'+sel('Divisão','mode',[['equal','Igual para todos'],['share','Proporcional']],P.splitMode||'equal')+
     '<fieldset class="weekpick"><legend>Parte de cada um (%) no proporcional</legend>'+g.members.map(m=>field(m.id===me?'Você':esc(m.name),'sh_'+m.id,P.shares?.[m.id]||Math.round(100/g.members.length),'number','min="0" max="100" inputmode="numeric"')).join('')+'</fieldset>'+
     field('Orçamento da casa por mês (opcional)','budget',cents(P.budget),'text','inputmode="decimal" placeholder="0,00"'),
     d=>a.change(p=>{p.splitMode=d.mode;p.shares=Object.fromEntries(g.members.map(m=>[m.id,Math.max(0,+d['sh_'+m.id]||0)]));p.budget=amountOf(d.budget)||null},'Divisão salva'));break}
   case 'fam-exp':{const x=find('expenses',v)
    a.form(x?'Gasto da casa':'Novo gasto da casa',field('O que foi','name',x?.name||'','text','required maxlength="50" placeholder="Ex.: Farmácia"')+
     '<div class="two">'+field('Valor','amount',x?cents(x.amount):'','text','required inputmode="decimal" placeholder="0,00"')+field('Data','date',x?.date||today(),'date','required')+'</div>'+
     sel('Categoria','cat',CATS,x?.cat||'Mercado')+payer(a,x?.paidBy||me)+a.memberChecks('s',x?.split)+'<label>Comprovante (foto ou PDF, opcional)<input type="file" name="receipt" accept="image/*,application/pdf"></label>'+(x?.receipt?btn('fam-receipt',x.id,icon('file',15)+'Ver o comprovante','link'):'')+(x?'':'<label class="toggle"><input type="checkbox" name="mine" checked> Levar a minha parte para as minhas finanças</label>'),
     async d=>{const n=amountOf(d.amount),ms=a.picked(d,'s');if(!n){note('Confira o valor.',null,'error');return false}if(!ms.length){note('Escolha quem divide.',null,'error');return false}
      const val={name:d.name.trim(),amount:n,date:d.date,paidBy:d.paidBy,cat:d.cat,split:ms.length===g.members.length?null:ms}
      if(d.receipt?.size){try{val.receipt=await a.attach(d.receipt)}catch(e){note(e==='grande'?'O comprovante passa de 10 MB.':'Não foi possível enviar o comprovante.',null,'error');return false}}
      const nu=x?null:{id:a.uid(),...val,by:me}
      if(!x)a.did('anotou o gasto '+val.name+' ('+money(n)+')');const ok=await a.change(p=>{const L=p.expenses??=[],y=L.find(q=>q.id===v);if(y)Object.assign(y,val);else L.push(nu)},'Gasto anotado')
      if(ok&&nu&&d.mine)toNico(a,nu);return ok},x?'expenses|'+v:null);break}
   case 'fam-in':{const x=find('incomes',v)
    a.form(x?'Entrada no saldo':'Entrada no saldo da família',field('O que entrou','name',x?.name||'','text','required maxlength="50" placeholder="Ex.: Minha parte do mês"')+'<div class="two">'+field('Valor','amount',x?cents(x.amount):'','text','required inputmode="decimal" placeholder="0,00"')+field('Data','date',x?.date||today(),'date','required')+'</div>'+
     (x?'':'<label class="toggle"><input type="checkbox" name="mine"> Saiu das minhas finanças (vira um gasto meu “Para a família”)</label>'),
     async d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
      const nu=x?null:{id:a.uid(),name:d.name.trim(),amount:n,date:d.date,by:me}
      if(!x)a.did('pôs '+money(n)+' no saldo da família');const ok=await a.change(p=>{const L=p.incomes??=[],y=L.find(q=>q.id===v);if(y)Object.assign(y,{name:d.name.trim(),amount:n,date:d.date});else L.push(nu)},'Saldo da família atualizado')
      if(ok&&nu&&d.mine){state.money??=[];state.money.push({name:'Para a família · '+nu.name,category:'Outros',amount:-n,date:nu.date,ref:'family-in:'+nu.id});save()}
      return ok},x?'incomes|'+v:null);break}
   case 'fam-receipt':{const x=find('expenses',v);if(x?.receipt)a.viewFile(x.receipt);break}
   case 'fam-settle':{const [from,to,amt]=v.split('|');if(!two(b,'Confirmar'))break
    a.did('registrou um acerto de '+money(+amt));a.change(p=>{(p.expenses??=[]).push({id:a.uid(),name:'Acerto',amount:+amt,date:today(),paidBy:from,split:[to],settle:true,by:me})},'Acerto registrado');break}
   case 'fam-bill':{const x=find('bills',v)
    a.form(x?'Conta da casa':'Nova conta da casa',field('Conta','name',x?.name||'','text','required maxlength="40" placeholder="Ex.: Aluguel"')+
     '<div class="two">'+field('Valor','amount',x?cents(x.amount):'','text','required inputmode="decimal" placeholder="0,00"')+field('Vence todo dia','day',x?.day||10,'number','required min="1" max="31" inputmode="numeric"')+'</div>'+
     sel('Categoria','cat',CATS,x?.cat||'Contas')+payer(a,x?.paidBy||me,'Quem costuma pagar'),
     d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
      return a.change(p=>{const L=p.bills??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),amount:n,day:Math.min(31,Math.max(1,+d.day||1)),cat:d.cat,paidBy:d.paidBy};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,paid:{}})},'Conta salva')},x?'bills|'+v:null);break}
   case 'fam-billpay':{const x=find('bills',v);if(!x)break
    a.form('Pagar '+esc(x.name),field('Valor pago','amount',cents(x.amount),'text','required inputmode="decimal"')+payer(a,x.paidBy||me)+'<label>Comprovante (opcional)<input type="file" name="receipt" accept="image/*,application/pdf"></label><label class="toggle"><input type="checkbox" name="mine" checked> Levar a minha parte para as minhas finanças</label>',
     async d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}const m=today().slice(0,7);let rc=null;if(d.receipt?.size){try{rc=await a.attach(d.receipt)}catch{note('Não foi possível enviar o comprovante.',null,'error');return false}}
      const exp={id:a.uid(),name:x.name,amount:n,date:today(),paidBy:d.paidBy,cat:x.cat||'Contas',split:null,by:me,bill:x.id,...(rc?{receipt:rc}:{})}
      a.did('pagou '+x.name+' ('+money(n)+')');const ok=await a.change(p=>{const y=(p.bills||[]).find(q=>q.id===v);if(y){(y.paid??={})[m]=true;(p.expenses??=[]).push(exp)}},x.name+' paga')
      if(ok&&d.mine)toNico(a,exp);return ok});break}
   case 'fam-event':{const x=find('events',v)
    a.form(x?'Compromisso':'Novo compromisso',field('O quê','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Reunião da escola"')+sel('Tipo','kind',[['event','Compromisso'],['bday','Aniversário'],['date','Data especial']],x?.kind||'event')+
     '<div class="two">'+field('Data','date',x?.date||today(),'date','required')+field('Horário (opcional)','time',x?.time||'','time')+'</div>'+field('Local (opcional)','place',x?.place||'','text','maxlength="60"')+
     '<label class="toggle"><input type="checkbox" name="yearly"'+(x?.yearly?' checked':'')+'> Repete todo ano</label>'+a.memberChecks('w',x?.who),
     d=>{if(!x)a.did('marcou '+d.name.trim()+' na agenda');return a.change(p=>{const L=p.events??=[],y=L.find(q=>q.id===v),ms=a.picked(d,'w'),val={name:d.name.trim(),kind:d.kind,date:d.date,time:d.time||'',place:(d.place||'').trim(),yearly:!!d.yearly||d.kind==='bday',who:ms.length===g.members.length?null:ms};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:me})},'Salvo na agenda')},x?'events|'+v:null);break}
  }
 }
 // A minha parte de um gasto da casa vai para as minhas finanças (Nico), uma vez só.
 function toNico(a,x){
  if(x.paidBy==='fund')return
  const part=shareOf(a,x,a.g().me);if(!part)return
  const ref='family:'+x.id;state.money??=[];if(state.money.some(y=>y.ref===ref))return
  const map={Mercado:'Alimentação',Contas:'Moradia',Moradia:'Moradia',Crianças:'Educação',Saúde:'Saúde',Lazer:'Lazer',Transporte:'Transporte',Pets:'Pets'}
  state.money.push({name:'Casa · '+x.name,category:map[x.cat]||'Outros',amount:-part,date:x.date,ref});save()
 }
 // Lançamento feito nas minhas finanças com "Para a família" ou "Para os dois".
 // Família: só no dinheiro da família (gasto sai do saldo; crédito entra no saldo).
 // Os dois: fica nas minhas finanças e também na família (gasto pago por mim entra nos acertos; crédito entra no saldo).
 async function fromPersonal(x,scope){
  if(!G?.data)return false
  const a=G.api,me=a.g().me,debit=x.amount<0,n=Math.abs(x.amount)
  const back={Alimentação:'Mercado',Moradia:'Moradia',Educação:'Crianças',Saúde:'Saúde',Lazer:'Lazer',Transporte:'Transporte',Pets:'Pets'}
  return a.change(p=>{
   if(debit)(p.expenses??=[]).push({id:a.uid(),name:x.name,amount:n,date:x.date,paidBy:scope==='family'?'fund':me,cat:back[x.category]||'Outros',split:null,by:me})
   else (p.incomes??=[]).push({id:a.uid(),name:x.name,amount:n,date:x.date,by:me})
  },scope==='family'?'Lançado no dinheiro da família':'Lançado para você e para a família')
 }
 let preloaded=false
 function preload(){if(preloaded||!user)return;preloaded=true;G.load().then(()=>{if(view===0||view===3)render(false)}).catch(()=>{preloaded=false})}
 const scopeField=()=>{preload();return G?.data?'<label>Para quem<select name="scope"><option value="me">Só pra mim</option><option value="family">Pra família</option><option value="both">Pros dois</option></select></label>':''}
 // ---------- Cardápio da semana: o que a família vai comer e os ingredientes direto na lista ----------
 const MEALS=[['lunch','Almoço'],['dinner','Jantar']]
 const splitIng=s=>String(s||'').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean).slice(0,20)
 function cardapio(a){
  const P=a.P(),M=P.menu||{},start=monday(today()),wk=[...Array(7)].map((_,i)=>shift(start,i))
  const dishes=Object.keys(P.dishes||{}).slice(-10).reverse()
  const missing=menuIngredients(a,wk).length
  return head('Semana de '+fmt(start,{day:'numeric',month:'short'}),btn('fam-menuprev',0,'Repetir a anterior','link'))+
   wk.map(d=>'<div class="menuday'+(d===today()?' now':'')+'"><b>'+fmt(d,{weekday:'short',day:'numeric'})+'</b>'+MEALS.map(([k,l])=>{const x=M[d]?.[k];return btn('fam-meal',d+'|'+k,'<small>'+l+'</small><span>'+(x?esc(x.name):'+ escolher')+'</span>','meal'+(x?' set':''))}).join('')+'</div>').join('')+
   (missing?'<div class="twobtn">'+btn('fam-menushop',0,icon('cart',16)+'Mandar '+missing+(missing>1?' ingredientes':' ingrediente')+' para a lista','primary')+'</div>':'')+
   (dishes.length?head('Pratos da família')+'<div class="habchips">'+dishes.map(n=>'<span class="hchip">'+esc(n)+'</span>').join('')+'</div>':'')
 }
 // Ingredientes da semana que ainda não estão na lista de compras.
 function menuIngredients(a,wk){const M=a.P().menu||{},open=new Set(a.list('shop').filter(x=>!x.done).map(x=>x.name.toLowerCase())),out=[]
  for(const d of wk)for(const [k] of MEALS)for(const i of M[d]?.[k]?.ing||[])if(!open.has(i.toLowerCase())&&!out.some(o=>o.toLowerCase()===i.toLowerCase()))out.push(i)
  return out}
 // Um ou vários itens numa gravação só ("2 leite" vira 2 × leite).
 function addItem(a,raw){
  const items=(Array.isArray(raw)?raw:[raw]).map(r=>{const m=String(r).trim().match(/^(\d+)\s*x?\s+(.+)$/i);return {qty:m?Math.min(99,+m[1]):1,name:(m?m[2]:String(r)).trim().slice(0,50)}}).filter(x=>x.name)
  if(!items.length)return Promise.resolve(false)
  a.did('pôs '+items.map(x=>x.name).slice(0,4).join(', ')+(items.length>4?' e mais '+(items.length-4):'')+' na lista de compras')
  return a.change(p=>{const L=p.shop??=[],h=p.shopHist??={}
   for(const {qty,name} of items){const same=L.find(q=>!q.done&&q.name.toLowerCase()===name.toLowerCase())
    if(same)same.qty=(same.qty||1)+qty;else L.push({id:a.uid(),name,qty,aisle:aisle(name),done:false,by:a.g().me})
    const k=name.toLowerCase();h[k]=(h[k]||0)+1}
   const keys=Object.keys(h);if(keys.length>60)for(const k2 of keys.sort((x,y)=>h[x]-h[y]).slice(0,keys.length-60))delete h[k2]},null)
 }
 document.addEventListener('click',forms)
 document.addEventListener('submit',e=>{
  const f=e.target.closest('form[data-fam="shop"]');if(!f)return
  e.preventDefault();const v=f.item.value.trim();if(!v||!G?.data)return
  f.item.value='';addItem(G.api,v)
 })
 G=Group('family',{
  feature:'family',label:'Family',create:'Criar a Family',nameLabel:'Nome da família',namePh:'Ex.: Família Correa',ownerLabel:'criou a Family',
  wall:'Só o que está aqui é da família. Sua saúde, suas finanças pessoais e seu diário continuam só seus.',
  pitch:{title:'Unyo Family',faces:[6,0,5],lead:'Uma rotina compartilhada, da lista de compras à divisão das tarefas.',items:['Painel da casa e mural de recados','Tarefas com rodízio, pontos e divisão justa','Lista de compras por corredor que vira gasto','Hábitos juntos e metas da família','Contas da casa, divisão igual ou proporcional e acertos']},
  home:inicio,
  tabs:[
   ['house','Casa',casa,6,a=>{const o=a.list('tasks').filter(t=>!t.done);return o.length?o.filter(t=>t.owner===a.g().me).length+' com você e '+o.length+' na casa. Cada tarefa feita soma pontos.':'Divida as tarefas da casa, com rodízio e pontos para quem ajuda.'},btn('fam-task',-1,icon('plus',17)+'Nova tarefa','primary')],
   ['shop','Compras',compras,1,a=>{const n=a.list('shop').filter(x=>!x.done).length;return n?n+(n===1?' item na lista, separado por corredor.':' itens na lista, separados por corredor.'):'Quem lembrar, anota. Quem for ao mercado, marca o que pegou.'},''],
   ['menu','Cardápio',cardapio,0,a=>{const t=(a.P().menu||{})[today()]||{};return t.lunch||t.dinner?'Hoje: '+[t.lunch?.name,t.dinner?.name].filter(Boolean).map(esc).join(' e ')+'.':'Planeje as refeições da semana; os ingredientes vão para a lista de compras.'},''],
   ['habits','Hábitos',habitos,0,a=>'Hábitos que a família faz junto, cada um no seu ritmo ou todos juntos.',btn('fam-habit',-1,icon('plus',17)+'Novo hábito','primary')],
   ['goals','Metas',metas,2,a=>'Sonhos da família, em dinheiro ou em vezes, com prazo e a parte de cada um.',btn('fam-goal',-1,icon('plus',17)+'Nova meta','primary')],
   ['money','Dinheiro',dinheiro,1,a=>{const b=balances(a).find(x=>x.from===a.g().me||x.to===a.g().me);return b?(b.from===a.g().me?'Você deve '+money(b.amount)+' a '+a.who(b.to)+'.':a.who(b.from)+' te deve '+money(b.amount)+'.'):'Gastos, contas e acertos da casa, separados das suas finanças pessoais.'},''],
   ['agenda','Agenda',agenda,5,a=>{const e=upcoming(a,60)[0];return e?'Próximo: '+esc(e.name)+', '+when(e.at).toLowerCase()+'.':'Aniversários, escola, consultas e viagens num lugar só.'},btn('fam-event',-1,icon('plus',17)+'Marcar','primary')],
   ['notes','Recados',recados,6,a=>'Recados na geladeira para todo mundo da casa ver.',btn('fam-note',-1,icon('plus',17)+'Deixar recado','primary')]]
 })
 return {page:()=>G.page(),group:G,balances,shareOf,context,fromPersonal,scopeField,preload,saldo:()=>G?.data?saldo(G.api):null,livre:()=>G?.data?livre(G.api):null}
})()
