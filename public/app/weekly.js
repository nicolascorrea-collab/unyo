// Revisão da semana com o Juno: no domingo ou na segunda, um resumo honesto da semana que passou,
// as atrasadas remarcadas de uma vez e 3 prioridades para a semana que começa.
const Weekly=(()=>{
 const monday=d=>{const t=new Date(d+'T12:00');return shift(d,-((t.getDay()+6)%7))}
 // Semana a planejar: no domingo, a próxima; nos outros dias, a atual.
 const planStart=()=>{const d=day();return new Date(d+'T12:00').getDay()===0?shift(d,1):monday(d)}
 const range=()=>{const s=shift(planStart(),-7);return [s,shift(s,6)]}
 const inR=(d,[a,b])=>d>=a&&d<=b
 function numbers(){
  const R=range(),T=state.tasks.filter(t=>t.date&&inR(t.date,R)),done=T.filter(t=>t.done).length
  let due=0,hit=0;for(let d=R[0];d<=R[1];d=shift(d,1))for(const h of state.habits)if(dueOn(h,d)){due++;if(h.days?.includes(d))hit++}
  const spend=R2=>(state.money||[]).filter(m=>m.amount<0&&inR(m.date,R2)).reduce((s,m)=>s-m.amount,0)
  const prev=[shift(R[0],-7),shift(R[1],-7)],sp=spend(R),pp=spend(prev)
  const focus=state.weekFocus&&state.weekFocus.week===R[0]?state.weekFocus.items:[]
  return {R,tasks:T.length,done,habits:due?hit/due:null,spend:sp,prevSpend:pp,focus,focusDone:focus.filter(f=>f.done).length}
 }
 const late=()=>state.tasks.map((t,i)=>({t,i})).filter(({t})=>!t.done&&t.date&&t.date<day())
 const pending=()=>{const d=new Date(day()+'T12:00').getDay();return (d===0||d===1)&&state.reviewed!==planStart()&&(state.tasks.length||state.habits.length)}
 // Cartão do Início: convida para a revisão ou mostra as 3 prioridades da semana.
 function card(){
  const wf=state.weekFocus
  if(pending())return '<section class="card weekly">'+face(6,44)+'<div><small>Juno · Revisão da semana</small><b>Como foi a sua semana?</b><span>2 minutos para fechar a semana e escolher 3 prioridades.</span></div>'+btn('wk-open',0,'Começar','primary')+'</section>'
  if(wf&&wf.week===planStart()&&wf.items.length)return '<section class="card weekly focus"><div class="between"><h2>Prioridades da semana</h2>'+btn('wk-open',0,'Revisar','link')+'</div>'+wf.items.map((f,i)=>btn('wk-check',i,icon('check',15)+'<span>'+esc(f.name)+'</span>','wkitem'+(f.done?' on':''),(f.done?'Desmarcar ':'Concluir ')+esc(f.name))).join('')+'</section>'
  return ''
 }
 function open(){
  const n=numbers(),L=late(),pct=n.tasks?Math.round(n.done*100/n.tasks):null
  const fmtR=fmt(n.R[0],{day:'numeric',month:'short'})+' a '+fmt(n.R[1],{day:'numeric',month:'short'})
  const diff=n.prevSpend?Math.round((n.spend/n.prevSpend-1)*100):null
  const next=state.tasks.filter(t=>!t.done&&t.date&&t.date>=planStart()&&t.date<shift(planStart(),7)).sort((a,b)=>(b.prio||0)-(a.prio||0)).slice(0,3).map(t=>t.name)
  const cur=state.weekFocus?.week===planStart()?state.weekFocus.items.map(f=>f.name):[]
  const pre=[0,1,2].map(i=>cur[i]??next[i]??'')
  const line=(l,v,s='')=>'<div class="wkstat"><span>'+l+'</span><b>'+v+'</b>'+(s?'<small>'+s+'</small>':'')+'</div>'
  modal(face(6,34)+'Revisão da semana','<form><p class="wkrange">'+fmtR+'</p><div class="wkstats">'+
   line('Tarefas feitas',n.tasks?n.done+' de '+n.tasks:'—',pct!=null?pct+'%':'')+
   line('Hábitos',n.habits!=null?Math.round(n.habits*100)+'%':'—','dos dias marcados')+
   line('Gastos',money(n.spend),diff!=null?(diff>0?'+':'')+diff+'% que a semana anterior':'')+
   (n.focus.length?line('Prioridades',n.focusDone+' de '+n.focus.length,'da semana passada'):'')+'</div>'+
   '<p class="wkjuno">'+esc(verdict(n,pct))+'</p>'+
   (L.length?'<h3>Atrasadas · '+L.length+'</h3><div class="wklate">'+L.slice(0,6).map(({t})=>'<span>'+esc(t.name)+'<small>'+fmt(t.date,{day:'numeric',month:'short'})+'</small></span>').join('')+'</div><label>O que fazer com elas<select name="late"><option value="monday">Passar para '+fmt(planStart(),{weekday:'long'})+'</option><option value="spread">Espalhar pela semana, uma por dia</option><option value="keep">Deixar como estão</option></select></label>':'')+
   '<h3>3 prioridades da semana</h3>'+pre.map((v,i)=>field('Prioridade '+(i+1),'f'+i,v,'text','maxlength="60"'+(i?'':' required')+' placeholder="'+['Ex.: Entregar o relatório','Ex.: Ir à academia 3 vezes','Ex.: Ligar para a vó'][i]+'"')).join('')+
   '<button class="primary wide">Fechar a semana</button></form>',d=>{
    const items=[d.f0,d.f1,d.f2].map(x=>(x||'').trim()).filter(Boolean).map(name=>({name,done:false}))
    if(d.late==='monday')for(const {t} of L)t.date=planStart()<day()?day():planStart()
    if(d.late==='spread')L.forEach(({t},k)=>{t.date=shift(planStart()<day()?day():planStart(),Math.min(k,6))})
    state.weekFocus={week:planStart(),items};state.reviewed=planStart()
    ;(state.weekHistory??=[]).push({week:n.R[0],tasks:n.tasks,done:n.done,habits:n.habits,spend:n.spend});state.weekHistory=state.weekHistory.slice(-26)
    save();if(dlg.open)dlg.close();render();note('Semana fechada. Bom começo!');if(typeof celebrate==='function')celebrate()
   })
 }
 // Uma frase do Juno, direta e sem cobrança.
 function verdict(n,pct){
  if(!n.tasks&&n.habits==null)return 'Semana tranquila por aqui. Que tal escolher só uma coisa importante para esta?'
  if(pct!=null&&pct>=80)return 'Semana forte: você fez quase tudo o que planejou. Mantenha o ritmo sem lotar a agenda.'
  if(pct!=null&&pct<40)return 'Foi uma semana pesada. Planeje menos e proteja as 3 prioridades: o resto pode esperar.'
  if(n.habits!=null&&n.habits<.5)return 'Os hábitos ficaram para trás. Escolha um só para segurar esta semana.'
  return 'Semana equilibrada. Feche as pendências e comece pelas prioridades.'
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="wk-"]');if(!b)return
  if(b.dataset.act==='wk-open')open()
  if(b.dataset.act==='wk-check'){const f=state.weekFocus?.items[+b.dataset.v];if(f){f.done=!f.done;save();render();if(f.done&&state.weekFocus.items.every(x=>x.done)){note('As 3 prioridades da semana estão feitas!');if(typeof celebrate==='function')celebrate()}}}
 })
 return {card,open,numbers,pending}
})()
