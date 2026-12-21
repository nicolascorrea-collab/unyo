// Zuri, consultora do negócio (plano Business). Lê o que a empresa colocou no Unyo (vendas, custos, produtos,
// funil e tarefas), calcula faturamento, lucro, margem, ticket médio e ponto de equilíbrio, e dá dicas.
// As dicas são pontos de partida: a Zuri mostra o número que as motiva e deixa a decisão com a pessoa.
const Zuri=(()=>{
 const pct=n=>isFinite(n)?Math.round(n*100)+'%':'—'
 const monthOf=d=>(d||'').slice(0,7)
 const prevMonth=m=>{const t=new Date(m+'-15T12:00');t.setMonth(t.getMonth()-1);return t.toISOString().slice(0,7)}
 const label=m=>new Date(m+'-15T12:00').toLocaleDateString('pt-BR',{month:'long'})
 function numbers(P,m){
  const L=(P.cash||[]).filter(x=>monthOf(x.date)===m)
  const sum=k=>L.filter(x=>x.kind===k||(!x.kind&&k==='sale'&&x.amount>0)||(!x.kind&&k==='other'&&x.amount<0)).reduce((s,x)=>s+Math.abs(x.amount),0)
  const sales=L.filter(x=>x.kind==='sale'||(!x.kind&&x.amount>0))
  const rev=sum('sale'),vari=sum('var'),fixed=sum('fixed'),other=sum('other')
  const profit=rev-vari-fixed-other,cm=rev?(rev-vari)/rev:NaN
  return {m,rev,vari,fixed,other,profit,margin:rev?profit/rev:NaN,cm,count:sales.length,qty:sales.reduce((s,x)=>s+(x.qty||1),0),
   ticket:sales.length?rev/sales.length:0,breakeven:cm>0?Math.ceil((fixed+other)/cm):NaN,days:new Set(L.map(x=>x.date)).size}
 }
 // Como as tarefas e os clientes estão divididos entre as pessoas.
 function load_(a){
  const g=a.g(),t=a.list('tasks').filter(x=>!x.done),d=a.list('deals').filter(x=>x.stage<3)
  return g.members.map(p=>({id:p.id,name:a.who(p.id),open:t.filter(x=>x.owner===p.id).length,late:t.filter(x=>x.owner===p.id&&x.date&&x.date<day()).length,deals:d.filter(x=>x.owner===p.id).length}))
 }
 function tips(a){
  const P=a.P(),m=day().slice(0,7),n=numbers(P,m),o=numbers(P,prevMonth(m)),out=[]
  const products=(P.products||[]).filter(p=>p.price>0)
  const dayN=+day().slice(8),daysIn=new Date(+m.slice(0,4),+m.slice(5),0).getDate()
  if(!n.count&&!o.count)out.push(['Comece pelos números','Lance as vendas e os custos no Caixa. Com duas semanas de lançamentos já dá para ver o lucro de verdade e onde ele escapa.'])
  if(n.count&&isFinite(n.breakeven)&&n.rev<n.breakeven){
   const gap=n.breakeven-n.rev,k=n.ticket?Math.ceil(gap/n.ticket):0
   out.push(['Faltam '+money(gap)+' para cobrir os custos','Com a margem atual, a empresa empata em '+money(n.breakeven)+' no mês.'+(k?' No seu ticket médio, isso são mais '+k+(k>1?' vendas':' venda')+(daysIn-dayN>0?' até o fim do mês.':'.'):'')])
  }
  if(o.rev&&n.count){
   const pace=n.rev/Math.max(1,dayN)*daysIn,drop=1-pace/o.rev
   if(drop>.15)out.push(['No ritmo atual, '+pct(drop)+' abaixo de '+label(o.m),'Vale olhar quem comprou em '+label(o.m)+' e não voltou: uma mensagem a esses clientes costuma ser o caminho mais barato para vender de novo.'])
  }
  if(isFinite(n.cm)&&n.cm<.3&&n.rev)out.push(['Sobra pouco de cada venda','Depois dos custos variáveis ficam '+pct(n.cm)+' de cada real vendido. Revise o preço ou o custo do que mais sai antes de tentar vender mais.'])
  const low=products.map(p=>({...p,mg:(p.price-(p.cost||0))/p.price})).sort((x,y)=>x.mg-y.mg)[0]
  if(low&&low.mg<.35){const target=Math.ceil((low.cost||0)/(1-.4));out.push([esc(low.name)+' deixa só '+pct(low.mg),'Com custo de '+money(low.cost||0)+', o preço de '+money(target)+' deixaria 40% de margem. Se o preço não puder subir, veja se o custo pode cair.'])}
  if(n.rev&&(n.fixed+n.other)/n.rev>.5)out.push(['Os custos fixos pesam','Eles levam '+pct((n.fixed+n.other)/n.rev)+' do faturamento. Liste-os e veja o que dá para renegociar ou cortar.'])
  const avgPrice=products.length?products.reduce((s,p)=>s+p.price,0)/products.length:0
  if(n.count>=5&&avgPrice&&n.ticket<avgPrice*1.15)out.push(['Cada cliente leva pouco','O ticket médio ('+money(n.ticket)+') está perto do preço de um produto só. Um adicional, uma quantidade maior com desconto ou um kit podem subir o valor de cada venda.'])
  const stale=a.list('deals').filter(x=>x.stage===1||x.stage===2).length
  if(stale>=3)out.push([stale+' propostas esperando resposta','Um retorno curto a quem recebeu proposta costuma destravar vendas que já estão quase fechadas.'])
  const W=load_(a)
  if(W.length>1){
   const tot=W.reduce((s,p)=>s+p.open,0),avg=tot/W.length,hi=W.slice().sort((x,y)=>y.open-x.open)[0],lo=W.slice().sort((x,y)=>x.open-y.open)[0]
   if(hi.open>=4&&hi.open>avg*1.8&&hi.id!==lo.id)out.push([(hi.name==='Você'?'Você está':hi.name+' está')+' com '+hi.open+' tarefas','É '+(hi.open>avg*2.5?'bem ':'')+'mais que o resto da equipe. '+(lo.name==='Você'?'Você tem':lo.name+' tem')+' '+lo.open+(lo.open===1?' tarefa':' tarefas')+': dá para passar algumas'+(hi.late?', começando pelas '+hi.late+' atrasadas':'')+'.'])
   const dTot=W.reduce((s,p)=>s+p.deals,0),dHi=W.slice().sort((x,y)=>y.deals-x.deals)[0]
   if(dTot>=5&&dHi.deals/dTot>.65)out.push(['Os clientes estão com uma pessoa só',(dHi.name==='Você'?'Você cuida':dHi.name+' cuida')+' de '+dHi.deals+' das '+dTot+' oportunidades abertas. Dividir ajuda a responder mais rápido e não perder venda.'])
  }
  if(P.goal&&n.rev<P.goal&&dayN>5){const pace=n.rev/dayN*daysIn;if(pace<P.goal)out.push(['A meta de '+money(P.goal)+' está longe','No ritmo de agora o mês fecha perto de '+money(pace)+'. Faltam '+money(P.goal-n.rev)+'.'])}
  return {n,o,tips:out.slice(0,4)}
 }
 function card(a){
  if(!Plans.has('zuri'))return ''
  const {n,o,tips:T}=tips(a),P=a.P(),up=(x,y)=>y?'<em class="'+(x>=y?'up':'down')+'">'+(x>=y?'+':'')+pct(x/y-1)+'</em>':''
  const bar=isFinite(n.breakeven)&&n.breakeven?Math.min(1,n.rev/n.breakeven):0
  return '<section class="zcard">'+
   '<div class="zhead">'+face(3,40)+'<div><b>Zuri · '+label(n.m)+'</b><small>Calculado com o que está no Caixa</small></div>'+btn('zuri-ask',0,icon('chat',16)+'Perguntar','soft')+'</div>'+
   '<div class="zstats"><div><span>Faturamento</span><b>'+money(n.rev)+'</b>'+up(n.rev,o.rev)+'</div><div><span>Lucro</span><b class="'+(n.profit<0?'neg':'')+'">'+(n.profit<0?'−':'')+money(Math.abs(n.profit))+'</b>'+(o.rev?'<em>'+label(o.m).slice(0,3)+': '+money(o.profit)+'</em>':'')+'</div>'+
   '<div><span>Margem</span><b>'+(n.rev?pct(n.margin):'—')+'</b></div><div><span>Ticket médio</span><b>'+(n.count?money(n.ticket):'—')+'</b><em>'+n.count+(n.count===1?' venda':' vendas')+'</em></div></div>'+
   (isFinite(n.breakeven)&&n.breakeven?'<div class="zbe"><div class="between"><span>Ponto de equilíbrio</span><b>'+money(n.breakeven)+'</b></div><i><u style="width:'+Math.round(bar*100)+'%"></u></i><small>'+(n.rev>=n.breakeven?'Custos cobertos: daqui em diante, cada venda vira lucro.':'Faturamento que paga todos os custos do mês')+'</small></div>':'')+
   (P.goal?'<div class="zbe zgoal"><div class="between"><span>Meta do mês</span><b>'+money(P.goal)+'</b></div><i><u style="width:'+Math.round(Math.min(1,n.rev/P.goal)*100)+'%"></u></i></div>':'')+
   (T.length?'<div class="ztips">'+T.map(([h,t])=>'<div><b>'+h+'</b><p>'+t+'</p></div>').join('')+'</div>':'<p class="empty">Os números estão saudáveis. Quer uma meta para o mês?</p>')+
   '<div class="twobtn">'+btn('zuri-goal',0,icon('chart',16)+(P.goal?'Mudar meta':'Meta do mês'),'soft')+btn('zuri-ask',0,icon('chat',16)+'Pedir um plano à Zuri','primary')+'</div></section>'
 }
 // O que a Zuri recebe ao conversar: números da empresa, sem nada pessoal de ninguém.
 function context(){
  const G=typeof Team!=='undefined'&&Team.group.data;if(!G)return []
  const a=Team.group.api,P=a.P(),m=day().slice(0,7),n=numbers(P,m),o=numbers(P,prevMonth(m)),out=['Empresa: '+G.name+' · '+G.members.length+(G.members.length>1?' pessoas':' pessoa')]
  const r=v=>(v/100).toFixed(2)
  out.push(label(m)+' até hoje: faturamento R$'+r(n.rev)+', '+n.count+' vendas, ticket médio R$'+r(n.ticket)+', custos variáveis R$'+r(n.vari)+', fixos R$'+r(n.fixed)+', outras saídas R$'+r(n.other)+', lucro R$'+r(n.profit)+(n.rev?', margem '+pct(n.margin):''))
  if(isFinite(n.breakeven))out.push('Ponto de equilíbrio do mês: R$'+r(n.breakeven))
  if(o.count||o.fixed)out.push(label(o.m)+': faturamento R$'+r(o.rev)+', '+o.count+' vendas, lucro R$'+r(o.profit))
  if(P.goal)out.push('Meta de faturamento do mês: R$'+r(P.goal))
  const rec=(P.receivables||[]).filter(x=>!x.paid);if(rec.length)out.push('A receber: R$'+r(rec.reduce((s,x)=>s+x.amount,0))+' em '+rec.length+' cobranças, '+rec.filter(x=>x.due<day()).length+' em atraso')
  for(const p of (P.products||[]).slice(0,10))out.push('Produto '+p.name+': preço R$'+r(p.price)+', custo R$'+r(p.cost||0)+(p.price?', margem '+pct((p.price-(p.cost||0))/p.price):''))
  const d=a.list('deals');if(d.length)out.push('Funil: '+[0,1,2,3,4].map(s=>['contato','proposta','negociação','ganhas','perdidas'][s]+' '+d.filter(x=>x.stage===s).length).join(', '))
  const W=load_(a);if(W.length>1)out.push('Divisão da equipe: '+W.map(p=>(p.name==='Você'?'a pessoa':p.name)+' '+p.open+' tarefas abertas'+(p.late?' ('+p.late+' atrasadas)':'')+', '+p.deals+' clientes').join('; '))
  for(const [h] of tips(a).tips)out.push('Alerta calculado: '+h.replace(/<[^>]+>/g,''))
  return out.slice(0,28)
 }
 function locked(){
  return Plans.showcase('zuri',{title:'Zuri, consultora do seu negócio',faces:[3],lead:'Ela lê os números que a empresa coloca no Unyo e mostra onde dá para vender mais e lucrar mais.',
   items:['Faturamento, lucro, margem e ticket médio','Ponto de equilíbrio e comparação com o mês anterior','Dicas de preço, custo, clientes e divisão das tarefas da equipe','Conversa com a Zuri usando os números da empresa']})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="zuri-"]');if(!b)return
  if(b.dataset.act==='zuri-ask'){chatIn(document.querySelector('#grp-business')?'business':null,3)}
  if(b.dataset.act==='zuri-goal'){
   const a=Team.group.api,P=a.P(),m=day().slice(0,7),n=numbers(P,m),o=numbers(P,prevMonth(m))
   const hint=Math.max(isFinite(n.breakeven)?n.breakeven*1.2:0,o.rev*1.1)
   modal('Meta do mês','<form><p>'+(hint?'A Zuri sugere '+money(Math.round(hint/1000)*1000||hint)+': '+(o.rev?'10% acima de '+label(o.m)+(isFinite(n.breakeven)?' e acima do ponto de equilíbrio':''):'20% acima do ponto de equilíbrio')+'.':'Quanto a empresa quer faturar neste mês?')+'</p>'+
    field('Faturamento desejado','goal',P.goal?(P.goal/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):hint?(Math.round(hint/1000)*10).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','inputmode="decimal" placeholder="0,00"')+submit('Salvar meta')+'</form>',
    async d=>{const f=document.querySelector('#inside form');await a.change(p=>{p.goal=amountOf(d.goal)||null},'Meta salva');if(dlg.open&&document.querySelector('#inside form')===f)dlg.close();render()})
  }
 })
 return {card,context,locked,numbers,tips}
})()
