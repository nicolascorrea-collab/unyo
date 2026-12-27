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
    (a.map(x=>'<div class="pathStop">'+row('editT',state.tasks.indexOf(x),x.name,[x.time,short(x.date),money(x.cost)].filter(Boolean).join(' · '),icon(x.done?'circle':'edit',17))+(x.place?'<a class="mapLink" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.place)+'" target="_blank" rel="noopener noreferrer">'+esc(x.place)+' · Abrir no Maps</a>':'')+'</div>').join('')||line('Adicione a primeira parada para montar o roteiro na rotina.'))
  if(tab===1&&a.length){
   const invite=[p.name,...a.map(x=>[short(x.date),x.time,x.name,x.place].filter(Boolean).join(' · '))].join('\n')
   body+='<a class="mapLink" href="https://wa.me/?text='+encodeURIComponent(invite)+'" target="_blank" rel="noopener noreferrer">Convidar pelo WhatsApp ↗</a>'
  }
  return panel(esc(p.name),body,link('trip',i,'Editar','soft'))
 }
 // Sugestões locais. Os valores são tetos de planejamento, nunca cotações.
 const ideas=[
  ['Natureza','Safari de bolso','Caminhe e fotografe três cores','Escolha sua foto favorita',30,0,'parques'],
  ['Música','Um disco inteiro','Escolha um álbum que nunca ouviu','Monte uma playlist com as favoritas',60,0],
  ['Comer fora','Café sem pressa','Explore uma rua diferente','Pare numa cafeteria',60,2500,'cafeterias'],
  ['Filmes e séries','Cinema no sofá','Prepare a sala e escolha um filme','Dê o play',120,0],
  ['Leitura','Entre estantes','Descubra uma biblioteca','Leia o primeiro capítulo',60,0,'bibliotecas públicas'],
  ['Jogos','Campeonato em casa','Escolha um jogo de cartas','Jogue uma melhor de três',60,0],
  ['Esporte','Uma volta diferente','Faça uma caminhada leve','Pare para descansar e beber água',30,0,'praças'],
  ['Viagens','Turista na sua cidade','Explore o centro histórico','Faça uma pausa para um lanche',120,3000,'centro histórico'],
  ['Leitura','Pausa de leitura','Separe um conto','Leia longe das telas',30,0],
  ['Música','Palco aberto','Explore um centro cultural','Veja uma apresentação gratuita',120,0,'centros culturais'],
  ['Comer fora','Um sabor novo','Visite a feira do bairro','Prove uma fruta da estação',30,1500,'feiras livres'],
  ['Natureza','Piquenique no parque','Monte o piquenique','Explore uma trilha curta',120,2000,'parques']
 ]
 let minutes=0,free=false,position=0
 const favorites=()=>state.solFavorites||[]
 function available(){
  const pref=state.profile?.leisure||{}
  const spent=state.money.filter(x=>x.category==='Lazer'&&x.amount<0&&x.date?.slice(0,7)===day().slice(0,7)&&x.date<=day()).reduce((sum,x)=>sum-x.amount,0)
  const left=pref.budget==null||state.hideMoney?null:Math.max(0,Math.round(pref.budget*100)-spent)
  const options=ideas.map(([tag,title,,,duration,cost],id)=>({id,tag,title,duration,cost,liked:pref.likes?.includes(tag)}))
   .filter(x=>(!minutes||x.duration<=minutes)&&(!free||!x.cost)&&(left==null||x.cost<=left))
   .sort((a,b)=>Number(!!b.liked)-Number(!!a.liked))
  return {options,left}
 }
 function slot(duration){
  for(let n=0;n<7;n++){
   const date=shift(day(),n),time=Desk.modules[2].suggest(date,duration)
   if(time)return {date,time}
  }
  return {date:shift(day(),1),time:''}
 }
 const maps=q=>'<a class="mapLink" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)+'">Buscar '+esc(q)+' no Maps ↗</a>'
 function discover(){
  const {options,left}=available(),pick=options[position%options.length]
  const {id,title,tag,duration,cost,liked}=pick
  const when=slot(duration),saved=favorites().includes(id)
  const chips=[0,30,60,120].map((v,i)=>'<button type="button" data-act="solTime" data-v="'+v+'" aria-pressed="'+(v===minutes)+'">'+['Tudo','30 min','1 h','2 h'][i]+'</button>').join('')
  return '<div class="workTitle"><h2>O que cabe no seu dia?</h2></div><div class="solFilters">'+chips+'<button type="button" data-act="solFree" aria-pressed="'+free+'">Grátis</button></div>'+
   '<div class="solTicket"><small>'+esc(tag)+(liked?' · Do seu jeito':'')+'</small>'+btn('solStar',id,icon('heart',20),'solHeart'+(saved?' kept':''),saved?'Remover dos salvos':'Salvar ideia')+
   '<h3>'+esc(title)+'</h3><b>'+duration+' min · '+(cost?'Até '+money(cost)+' por pessoa':'Sem gasto previsto')+'</b>'+
   '<p>'+esc(ideas[id][2])+'</p></div>'+
   line(when.time?'Lume encontrou espaço '+(when.date===day()?'hoje':'em '+short(when.date))+' às '+when.time+'.':'Escolha um horário ao planejar.')+
   (left!=null?line('Nico · '+money(left)+' livres da meta mensal de lazer, pelo extrato.'):'')+
   buttons(link('tripIdea',id,'Planejar'),link('solNext','','Outra ideia','soft'))
 }
 function redraw(){
  const el=document.getElementById('solDiscover')
  if(!el)return
  el.innerHTML=discover()
  if(!Motion.reduced())el.querySelector('.solTicket').animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
 }
 on('solNext',()=>{position++;redraw()})
 on('solTime',v=>{minutes=+v;position=0;redraw()})
 on('solFree',()=>{free=!free;position=0;redraw()})
 on('solStar',v=>{
  const old=favorites(),id=+v
  state.solFavorites=old.includes(id)?old.filter(n=>n!==id):[id,...old]
  if(!save()){state.solFavorites=old;return}
  redraw()
  document.getElementById('solSaved').innerHTML=savedList()
 })
 function savedList(){
  return favorites().filter(i=>ideas[i]).map(i=>row('tripIdea',i,ideas[i][1],ideas[i][0]+' · '+ideas[i][4]+' min',icon('right',18))).join('')||line('Toque no coração para guardar uma ideia aqui.')
 }
 function page(tab){
  const routes=plans().map((p,i)=>({p,i})).filter(({p})=>!p.standalone).sort((a,b)=>Number(a.p.date<day())-Number(b.p.date<day())||a.p.date.localeCompare(b.p.date))
  if(tab===1)return panel('Meus roteiros',line('As paradas entram na sua rotina.')+buttons(link('trip',-1,'Novo roteiro')))+routes.map(({p,i})=>planCard(p,i,tab)).join('')
  const next=routes.find(x=>x.p.date>=day())
  return '<section class="workPanel" id="solDiscover">'+discover()+'</section>'+
   panel('Já tem planos?',buttons(link('trip',-1,'Novo roteiro'),link('splitQuick','','Dividir conta','soft'))+link('quickOuting','','Simular orçamento','link')+
    '<h3>Ideias salvas</h3><div id="solSaved">'+savedList()+'</div>')+
   (next?planCard(next.p,next.i,0):'')
 }
 on('tripIdea',i=>{
  const [tag,name,first,second,duration,cost,search]=ideas[i],when=slot(duration)
  const firstMinutes=duration===120?30:duration/2
  form(esc(name),line(first+' · '+second)+(search?maps(search):'')+
   Desk.dateField('Dia',when.date)+field('Início','time',when.time,'time','required')+
   field('Pessoas','people',1,'number','required min="1" max="100"')+
   field('Onde? (opcional)','place','','text','maxlength="100"')+
   moneyField('Previsão por pessoa', 'amount',cost)+check('budget','Prever minha parte em Finanças')+
   line(duration+' minutos na rotina. Valor sugerido, sem reserva ou pagamento. Confira preços e horários.'),'Criar roteiro',d=>{
   const start=+d.time.slice(0,2)*60+ +d.time.slice(3),mid=start+firstMinutes,price=amountOf(d.amount)
   if(d.date<day()||d.date===day()&&d.time<new Date().toTimeString().slice(0,5))return warn('Escolha um horário futuro.')
   if(start+duration>1440||Desk.modules[2].busy(d.date,d.time,duration))return warn('Esse passeio não cabe nesse horário. Tente outro.')
   if(!price&&!/^0([,.]00?)?$/.test(d.amount.trim()))return warn('Confira o valor por pessoa.')
   const id=crypto.randomUUID(),limit=price*Number(d.people)
   const task={date:d.date,place:d.place,agent:5,trip:id,done:false}
   const last={...task,name:second,time:pad(Math.floor(mid/60))+':'+pad(mid%60),duration:duration-firstMinutes,cost:limit}
   if(change(()=>{
    ;(state.outings??=[]).push({id,name,date:d.date,people:+d.people,limit})
    state.tasks.push({...task,name:first,time:d.time,duration:firstMinutes,cost:0},last)
    if(d.budget&&price)Desk.attachBill(last,price,'Lazer')
   },'Roteiro na agenda'))Desk.select(1)
  },favorites().includes(+i)?link('solUnsave',i,'Remover dos salvos','link'):'')
  const formEl=dlg.querySelector('form')
  formEl.elements.date.onchange=()=>{formEl.elements.time.value=Desk.modules[2].suggest(formEl.elements.date.value,duration)}
 })
 on('solUnsave',i=>{dlg.close();if(favorites().includes(+i))Desk.run('solStar',i)})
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
 Desk.register(5,{tabs:['Passeios','Roteiro'],page,summary,plans,totals,available,slot,
  query:q=>{
   if(/o que fazer|ideia de passeio|tempo livre|sugira um passeio|quero sair/.test(q)){
    const m=q.match(/(\d+)\s*(min|h)/),limit=m?+m[1]*(m[2]==='h'?60:1):Infinity
    const pick=available().options.find(x=>x.duration<=limit&&(!/gratis|sem gastar/.test(q)||!x.cost))
    if(!pick)return response(5,'Que tal uma pausa para ouvir uma música? Meus roteiros começam em 30 minutos.')
    const when=slot(pick.duration)
    return response(5,pick.title+' · '+pick.duration+' min. '+ideas[pick.id][2]+'. '+(when.time?'O Lume encontrou espaço em '+short(when.date)+' às '+when.time+'. ':'')+'Abra Lazer para planejar.')
   }
   return /quero viajar|planejar (um )?passeio|roteiro|dividir gastos/.test(q)?response(5,'Bora planejar! Comece pelas paradas do roteiro: o Lume confere os horários e o Nico calcula quanto fica para cada um.'):null}})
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
   const participants=x.participants?.length?x.participants:Array.from({length:p.people},(_,i)=>i)
   Desk.modules[1].shares(x.amount,participants.length).forEach((n,j)=>{
    const i=participants[j];balances[i]-=n;share[i]+=n
   })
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
  const info=line('Informe quem pagou cada gasto. O Sol divide entre quem participou e sugere os acertos. As paradas planejadas e o saldo do Nico ficam separados.')
  if(!plans().length)return panel('Acertos em grupo',artStat('arrows','Depois do passeio','Quem paga quem?','Registre os gastos e divida os centavos entre amigos.')+buttons(link('splitQuick','','Dividir conta'),link('trip',-1,'Criar roteiro','soft'))+info)
  return plans().map((p,i)=>{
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
    '<details><summary>Histórico · '+records(p).length+'</summary>'+records(p).map((x,j)=>row('eraseCost',i+','+j,x.to==null?x.name:'Acerto',group[x.from]+(x.to==null?(x.participants?.length?' · Para '+x.participants.map(j=>group[j]).join(', '):''):' → '+group[x.to])+' · '+short(x.date),'<b>'+money(x.amount)+'</b>')).reverse().join('')+'</details>'+info,p.standalone?link('removeTrip',i,'Excluir','soft'):link('trip',i,'Editar','soft'))
  }).join('')+panel('Outro grupo',buttons(link('splitQuick','','Dividir outra conta'),link('trip',-1,'Novo roteiro','soft')))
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
   '<details class="moreTask"><summary>Quem divide? · Todos por padrão</summary>'+names(p).map((name,j)=>Desk.check('part'+j,name,true)).join('')+'</details>','Dividir gasto',d=>{
   const amount=amountOf(d.amount)
   if(!amount)return note('Confira o valor.')
   const participants=names(p).map((_,j)=>j).filter(j=>d['part'+j])
   if(!participants.length)return warn('Selecione quem participou deste gasto.')
   change(()=>{(p.expenses??=[]).push({name:d.name,date:d.date,amount,from:+d.from,participants})})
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
  if(x)Desk.drop(()=>p.expenses.splice(+j,1),(x.name||'Acerto')+' excluído')
 })
 Desk.addTool(5,{label:'Divisão e acertos',page,split,match:/quem (deve|paga)|acerto[s]?\b|dividir (a )?conta/,describe:()=>{
  const n=plans().reduce((s,p)=>s+split(p).moves.length,0)
  return n?'Há '+n+' acertos pendentes nos seus roteiros. Confira os valores por pessoa.':'Informe quem pagou cada despesa do passeio e eu calculo a divisão.'
 }})
})()
