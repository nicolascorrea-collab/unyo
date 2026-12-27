// Metas e progresso de cada assistente: o andamento das tarefas da semana e metas próprias
// (dinheiro guardado, minutos de caminhada, horas de estudo...). Cada registro enche a barra.
const Goals=(()=>{
 const UNITS={money:'R$',min:'min',h:'h',x:'vezes',pg:'páginas',km:'km'}
 const PRESETS={
  0:[['Caminhar na semana',150,'min',10],['Dormir 7 h por noite na semana',7,'x',1],['Dias com a meta de água',7,'x',1]],
  1:[['Reserva de emergência',3000,'money',100],['Juntar para uma viagem',1500,'money',50],['Quitar o cartão',1000,'money',100]],
  2:[['Concluir tarefas no mês',20,'x',1],['Blocos de foco na semana',10,'x',1]],
  3:[['Conversas com clientes',10,'x',1],['Primeiras vendas',5,'x',1]],
  4:[['Horas de estudo no mês',10,'h',1],['Páginas lidas',200,'pg',10]],
  5:[['Passeios no mês',4,'x',1],['Guardar para o lazer',300,'money',20]],
  6:[['Dias com o plano em dia',7,'x',1]]}
 const fmtVal=(g,n)=>g.unit==='money'?money(Math.round(n*100)):(Math.round(n*10)/10).toLocaleString('pt-BR')+' '+(g.unit==='x'&&n===1?'vez':UNITS[g.unit])
 const pct=(a,b)=>b>0?(a>=b?100:Math.min(99,Math.round(a*100/b))):0
 const cheers=['Um passo pelo seu bem-estar!','Seu plano deu resultado!','Mais uma conquista na rotina!','Seu negócio avançou!','Seu estudo deu resultado!','Hora de comemorar!','Você conseguiu!']
 const counters=['Manual','Tarefas concluídas','Sessões de foco','Dias com hábito']
 function sync(){
  for(const g of state.goals||[]){
   if(!g.auto)continue
   const valid=d=>d>=g.since&&d<=(g.until||day())&&d<=day()
   if(g.auto===1)g.current=state.tasks.filter(t=>t.done&&valid(t.date)).length
   if(g.auto===2)g.current=(state.sessions||[]).filter(t=>valid(t.date)).length
   if(g.auto===3)g.current=new Set(state.habits.flatMap(h=>h.days.filter(d=>valid(d)&&dueOn(h,d)))).size
  }
 }
 const list=i=>(state.goals||[]).filter(g=>g.agent===i)
 function week(){const t=new Date(day()+'T12:00'),start=shift(day(),-((t.getDay()+6)%7));return [start,shift(start,6)]}
 function bar(p,color){return '<div class="gbar"><i style="width:'+p+'%;'+(color?'background:'+color:'')+'"></i></div>'}
 // Painel que aparece no início da página de cada assistente.
 function panel(i){
  const [a,b]=week(),mine=state.tasks.filter(x=>(x.agent??2)===i&&x.date>=a&&x.date<=b),done=mine.filter(x=>x.done).length
  const goals=list(i)
  const tasks=mine.length?'<div class="gtask"><div class="grow"><b>Tarefas da semana</b><span>'+done+' de '+mine.length+'</span></div>'+bar(pct(done,mine.length))+'</div>':''
  const items=goals.map(g=>{
   const p=pct(g.current,g.target),complete=p===100
   const deadline=g.until?'<small class="goalDate">'+icon('date',15)+(g.until<day()?'Prazo encerrado em ':'Até ')+fmt(g.until,{day:'numeric',month:'short',year:'numeric'})+'</small>':''
   const action=complete?'<div class="goalWin">'+face(i,42)+'<span><b>Meta concluída!</b><small>'+names[i]+' · '+cheers[i]+'</small></span></div>':g.auto?'<small>'+counters[g.auto]+'</small>':
    btn('goal-add',g.id,'+ '+fmtVal(g,g.step),'chip')+btn('goal-log',g.id,'Outro valor','chip')
   return '<article class="goal goalCard'+(complete?' reached':'')+'">'+
    btn('goal-edit',g.id,'<b>'+esc(g.name)+'</b>'+icon('edit',16),'gopen','Editar meta '+g.name)+
    '<div class="goalAmount"><span><strong>'+fmtVal(g,g.current)+'</strong> de '+fmtVal(g,g.target)+'</span><b>'+p+'%</b></div>'+bar(p)+
    (complete?'':deadline+'<small class="goalDate">'+(g.target-g.current===1&&g.unit!=='money'?'Falta ':'Faltam ')+fmtVal(g,Math.max(0,g.target-g.current))+'</small>')+
    '<div class="goalFoot">'+action+'</div></article>'
  }).join('')
  return '<section class="workPanel goals"><div class="workTitle"><h2>Progresso</h2>'+btn('goal-new',i,icon('plus',16)+'Meta','soft')+'</div>'+tasks+(items?'<div class="goalCards">'+items+'</div>':'<p class="fine">Crie uma meta e acompanhe a barra encher a cada registro.</p>')+'</section>'
 }
 // Histórico da meta: gráfico do acumulado, previsão de quando termina e desfazer registros.
 function history(g){
  const log=g.log||[];if(!log.length)return '<p class="fine">Ainda sem registros. Cada registro aparece aqui.</p>'
  let acc=g.current-log.reduce((s,[,n])=>s+n,0);const pts=log.map(([d,n])=>[d,acc+=n])
  const max=Math.max(g.target,...pts.map(p=>p[1])),W=300,H=90
  const xy=pts.map((p,k)=>[(pts.length>1?k/(pts.length-1):1)*W,H-Math.max(0,p[1])/max*H])
  const path='M'+xy.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')
  const goalY=(H-g.target/max*H).toFixed(1)
  // ritmo: quanto anda por dia desde o primeiro registro
  const first=log[0][0],days=Math.max(1,(new Date(day()+'T12:00')-new Date(first+'T12:00'))/864e5+1),rate=log.reduce((s,[,n])=>s+n,0)/days
  const left=g.target-g.current,eta=rate>0&&left>0?shift(day(),Math.ceil(left/rate)):null
  return '<svg class="gchart" viewBox="-4 -6 308 102" role="img" aria-label="Evolução da meta"><line x1="0" x2="300" y1="'+goalY+'" y2="'+goalY+'" class="ggoal"/><path d="'+path+'" class="gline"/>'+(xy.length?'<circle cx="'+xy.at(-1)[0]+'" cy="'+xy.at(-1)[1]+'" r="4.5" class="gdot"/>':'')+'</svg>'+
   (left>0?'<p class="fine">'+(eta?'No ritmo atual, você chega lá por volta de '+fmt(eta,{day:'numeric',month:'long',year:eta.slice(0,4)!==day().slice(0,4)?'numeric':undefined})+'.':'Registre mais para eu calcular quando você chega lá.')+(g.until&&eta&&eta>g.until?' Isso passa do prazo: tente um pouco mais por semana.':'')+'</p>':'<p class="fine">Meta concluída! 🎉</p>')+
   '<p class="wq">Registros</p><div class="wlog">'+log.map((r,k)=>[r,k]).reverse().slice(0,12).map(([[d,n],k])=>'<div><span>'+fmt(d,{day:'numeric',month:'short'})+'</span><b>'+(n>0?'+':'')+fmtVal(g,n)+'</b>'+btn('goal-undo',g.id+'|'+k,icon('x',16),'round mini','Apagar registro')+'</div>').join('')+'</div>'
 }
 function form(i,g){
  const presets=''
  modal(g?'Editar meta':'Nova meta',presets+'<form data-entry="'+i+'">'+field('Meta','name',g?.name||'','text','required maxlength="50"')+
   '<div class="two">'+field('Objetivo','target',g?.target??'','number','required min="0.1" step="any" inputmode="decimal"')+
   '<label>Unidade<select name="unit">'+Object.entries(UNITS).map(([k,v])=>'<option value="'+k+'"'+((g?.unit||(i===1?'money':'x'))===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
   '<div class="two">'+field('Cada registro soma','step',g?.step??1,'number','required min="0.1" step="any" inputmode="decimal"')+field('Prazo (opcional)','until',g?.until||'','date',g?'':'min="'+day()+'"')+'</div>'+
   Desk.option('Como contar','auto',counters,g?.auto||0)+'<p class="fine">A contagem automática considera a rotina toda a partir de hoje. Cada dia com um ou mais hábitos concluídos vale uma vez.</p>'+
   (g&&!g.auto?field('Já feito','current',g.current,'number','min="0" step="any" inputmode="decimal"'):'')+
   (i===1?'<p class="fine">Metas de dinheiro acompanham quanto você guardou. Elas não mexem no seu saldo.</p>':'')+submit(g?'Salvar':'Criar meta')+'</form>'+(g?'<div class="ghist">'+history(g)+'</div>'+btn('goal-del',g.id,'Excluir meta','danger'):''),d=>{
   const undo=checkpoint(['goals'])
   const n=v=>Math.max(0,+String(v).replace(',','.')||0)
   const mode={auto:+d.auto,since:g?.auto===+d.auto?g.since:day(),unit:+d.auto?'x':d.unit}
   if(g){Object.assign(g,{sample:false,name:d.name.trim(),target:n(d.target),...mode,step:n(d.step)||1,until:d.until||null,current:n(d.current??g.current)})}
   else (state.goals??=[]).push({id:Date.now().toString(36),agent:i,name:d.name.trim(),target:n(d.target),...mode,step:n(d.step)||1,until:d.until||null,current:0,log:[]})
   if(save()){dlg.close();render(false);note(g?'Meta salva':'Meta criada',undo)}
  })
  dlg.dataset.agent=i
 }
 function add(g,n){
  const undo=checkpoint(['goals']),before=pct(g.current,g.target)
  g.current=Math.round((g.current+n)*100)/100;(g.log??=[]).push([day(),n]);if(g.log.length>60)g.log.shift()
  if(save()){render(false);note(pct(g.current,g.target)>=100&&before<100?'Meta concluída! 🎉':'+'+fmtVal(g,n),undo)}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="goal-"]');if(!b)return
  const v=b.dataset.v,g=(state.goals||[]).find(x=>x.id===v)
  switch(b.dataset.act){
   case 'goal-new':form(+v);break
   case 'goal-edit':if(g)form(g.agent,g);break
   case 'goal-add':if(g)add(g,g.step);break
   case 'goal-log':if(g)modal('Registrar progresso','<form>'+field('Quanto? ('+UNITS[g.unit]+')','amount','','number','required min="0.01" step="any" inputmode="decimal"')+submit('Somar')+'</form>',d=>{dlg.close();add(g,+String(d.amount).replace(',','.'))});break
   case 'goal-undo':{const [id,k]=v.split('|'),x=(state.goals||[]).find(q=>q.id===id);if(!x?.log?.[+k])break;const undo=checkpoint(['goals']),n=x.log[+k][1];x.log.splice(+k,1);x.current=Math.max(0,Math.round((x.current-n)*100)/100);if(save()){render(false);form(x.agent,x);note('Registro excluído',undo)}break}
   case 'goal-del':if(g)Desk.remove('Excluir meta?',g.name+' e o histórico de registros serão removidos.',()=>{state.goals=state.goals.filter(x=>x!==g)});break
   case 'goal-preset':{const [i,k]=v.split(':').map(Number),[n,t,u,s]=PRESETS[i][k],f=$('#inside form');f.name.value=n;f.target.value=t;f.unit.value=u;f.step.value=s;break}
  }
 })
 return {panel,sync,pct}
})()
