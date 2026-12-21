// O que cada plano libera. O Grátis continua completo para a vida pessoal; os pagos somam extras.
// No beta o pagamento é de teste: quem quiser experimentar assina pelo checkout fictício.
const Plans=(()=>{
 const LEVEL={free:0,premium:1,business:2}
 const NEED={family:1,report:1,themes:1,aiPlus:1,zuri:2,business:2}
 const current=()=>LEVEL[typeof Checkout!=='undefined'?Checkout.current():'free']??0
 // Uma assinatura libera o grupo: quem está numa Family ou num Business de alguém que assina usa sem pagar de novo.
 const groupLevel=f=>{const G=f==='family'?(typeof Family!=='undefined'&&Family.group.data):(f==='business'||f==='zuri')?(typeof Team!=='undefined'&&Team.group.data):null;return G?LEVEL[G.plan]??0:0}
 const has=f=>Math.max(current(),groupLevel(f))>=(NEED[f]??0)
 const need=f=>NEED[f]===2?'business':'premium'
 const AI={0:40,1:150,2:300}
 // Vitrine de um recurso pago: o que ele faz e como liberar.
 function showcase(f,{title,faces,lead,items}){
  const plan=need(f),name=plan==='business'?'Business':'Premium'
  return '<section class="showcase"><div class="planfaces">'+faces.map(i=>face(i,56)).join('')+'</div><h1>'+title+'</h1><p>'+lead+'</p>'+
   '<ul class="subitems">'+items.map(x=>'<li>'+icon('check',15)+x+'</li>').join('')+'</ul>'+
   btn('co-buy',plan,'Liberar com o '+name,'primary wide')+btn('plans',0,'Comparar planos','wide link')+
   '<p class="fine">No beta, o pagamento é de teste e nada é cobrado.</p></section>'
 }
 // Temas de cor (Premium): muda a cor de destaque do app.
 const THEMES=[['lilas','Lilás','#5634b5'],['oceano','Oceano','#1f5fbf'],['floresta','Floresta','#0b7a55'],['por-do-sol','Pôr do sol','#c2410c'],['rosa','Rosa','#b4235a'],['grafite','Grafite','#3f3f46']]
 function applyTheme(){
  const t=has('themes')&&THEMES.find(x=>x[0]===state.theme)
  if(t)document.body.style.setProperty('--accent',state.dark?'color-mix(in srgb,'+t[2]+' 55%,#fff)':t[2]);else document.body.style.removeProperty('--accent')
  document.body.dataset.theme=t?t[0]:''
 }
 function themes(){
  if(!has('themes'))return modal('Temas de cor',showcase('themes',{title:'Temas de cor',faces:[6],lead:'Deixe a Unyo com a sua cara.',items:['Seis cores de destaque','Vale no modo claro e no escuro']}))
  modal('Temas de cor','<div class="themegrid">'+THEMES.map(([k,n,c])=>'<button type="button" class="themeopt'+(state.theme===k||(!state.theme&&k==='lilas')?' on':'')+'" data-act="theme-pick" data-v="'+k+'" style="--c:'+c+'"><i></i>'+n+'</button>').join('')+'</div>')
 }
 // Relatório do mês (Premium): um retrato do mês inteiro, de todas as áreas.
 function report(m=day().slice(0,7)){
  if(!has('report'))return modal('Relatório do mês',showcase('report',{title:'Relatório do mês',faces:[6,0,1],lead:'Todo mês, o Juno junta o que a equipe viu: o que você concluiu, como dormiu, quanto gastou e como andaram as metas.',items:['Tarefas e hábitos do mês','Sono, água e humor','Gastos por categoria e comparação com o mês anterior','Metas e o que avançou']}))
  const inM=d=>d&&d.slice(0,7)===m,prev=(()=>{const t=new Date(m+'-15T12:00');t.setMonth(t.getMonth()-1);return t.toISOString().slice(0,7)})()
  const tasks=state.tasks.filter(t=>inM(t.date)),done=tasks.filter(t=>t.done).length
  const days=Object.entries(state.diary||{}).filter(([d])=>inM(d)).map(([,e])=>e)
  const avg=k=>{const v=days.map(e=>e[k]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
  const goal=state.profile?.health?.goal,waterDays=goal?days.filter(e=>(e.water||0)>=goal).length:null
  const spent=mm=>-state.money.filter(x=>inM2(x.date,mm)&&x.amount<0).reduce((s,x)=>s+x.amount,0),inM2=(d,mm)=>d&&d.slice(0,7)===mm
  const byCat={};for(const x of state.money.filter(x=>inM(x.date)&&x.amount<0))byCat[x.category||'Outros']=(byCat[x.category||'Outros']||0)-x.amount
  const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,4)
  const habitDone=state.habits.reduce((s,h)=>s+h.days.filter(inM).length,0)
  const s1=spent(m),s0=spent(prev),moods=['Muito mal','Mal','Ok','Bem','Ótimo'],mood=avg('mood')
  const line=(l,v)=>'<div><span>'+l+'</span><b>'+v+'</b></div>'
  modal('Relatório de '+fmt(m+'-15',{month:'long'}),'<div class="sublines">'+
   line('Tarefas concluídas',done+' de '+tasks.length)+line('Hábitos marcados',habitDone+'')+
   line('Sono médio',avg('sleep')!=null?Tracker.dur(avg('sleep')):'—')+(waterDays!=null?line('Dias com a meta de água',waterDays+''):'')+
   line('Humor médio',mood!=null?moods[Math.round(mood)]:'—')+
   line('Gastos',money(s1)+(s0?' <small>('+(s1>s0?'+':'−')+Math.abs(Math.round((s1-s0)*100/s0))+'% vs. mês anterior)</small>':''))+'</div>'+
   (top.length?'<h3 class="subh">Onde o dinheiro foi</h3><div class="sublines">'+top.map(([c,v])=>line(esc(c),money(v))).join('')+'</div>':'')+
   ((state.goals||[]).length?'<h3 class="subh">Metas</h3><div class="sublines">'+state.goals.slice(0,6).map(g=>line(esc(g.name),Math.min(100,Math.round(g.current*100/g.target))+'%')).join('')+'</div>':'')+
   '<div class="twobtn">'+btn('report-month',prev,icon('left',16)+'Mês anterior','soft')+(m<day().slice(0,7)?btn('report-month',(()=>{const t=new Date(m+'-15T12:00');t.setMonth(t.getMonth()+1);return t.toISOString().slice(0,7)})(),'Próximo'+icon('right',16),'soft'):'')+'</div>')
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="theme-"],[data-act="report-month"],[data-act="themes"],[data-act="report"]');if(!b)return
  const a=b.dataset.act
  if(a==='theme-pick'){state.theme=b.dataset.v;save();applyTheme();themes();note('Tema aplicado')}
  else if(a==='report-month')report(b.dataset.v)
  else if(a==='themes')themes()
  else if(a==='report')report()
 })
 return {has,need,showcase,themes,report,applyTheme,AI,current}
})()
