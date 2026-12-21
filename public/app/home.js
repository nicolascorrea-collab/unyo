// Cartões do Início: além de Tarefas, Hábitos e Saldo, mostra água, sono, gastos, metas, humor e peso.
// A pessoa escolhe quais aparecem e em que ordem em "Personalizar início".
const Home=(()=>{
 const themes=['#036853','#204eb8','#a13a11','#6535be','#af225a','#875100','#5634b5']
 const ALL=[
  ['tasks','Tarefas','circle'],['water','Água','water'],['sleep','Sono','clock'],['habits','Hábitos','heart'],
  ['money','Saldo','wallet'],['spend','Gastos do mês','wallet'],['goals','Metas','spark'],['mood','Humor','heart'],['weight','Peso','activity']]
 const DEFAULT=['tasks','water','sleep','habits','money','spend','goals','mood']
 const conf=()=>{const h=state.home??={};h.order??=ALL.map(a=>a[0]);h.on??=DEFAULT.slice();for(const [k] of ALL)if(!h.order.includes(k))h.order.push(k);return h}
 const order=()=>{const h=conf();return h.order.filter(k=>h.on.includes(k))}
 const entry=()=>state.diary?.[date]||{}
 const tile=(k,tone,title,ic,value,sub,extra='',act='',v='')=>'<section class="metric tile t-'+k+'" style="--tone:'+tone+'">'+
  (act?btn(act,v,'<span class="tlabel">'+icon(ic,17)+title+'</span><strong>'+value+'</strong><span class="hint">'+sub+'</span>','tmain'):'<div class="tmain"><span class="tlabel">'+icon(ic,17)+title+'</span><strong>'+value+'</strong><span class="hint">'+sub+'</span></div>')+extra+'</section>'
 const bar=(p,color)=>'<div class="tbar"><i style="width:'+Math.max(0,Math.min(100,p))+'%;'+(color?'background:'+color:'')+'"></i></div>'
 const moodFace=i=>{const y=[21,26,32,40,46][i];return '<svg aria-hidden="true" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="'+['#f49187','#ffb580','#ffda6d','#8dddd4','#49d09a'][i]+'"/><path d="M17 17v4 M33 17v4 M15 31Q25 '+y+' 35 31" stroke="#272531" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>'}
 // Humor com um toque: grava o dia sem abrir o formulário.
 let pendingMood=null,moodDay
 function setMood(i){const undo=checkpoint(["diary"]);state.diary??={};const d=state.diary[date]??={};delete d.sample;d.mood=i;pendingMood=null;if(save()){render(false);note('Humor · '+['Muito mal','Mal','Ok','Bem','Ótimo'][i],undo)}}
 // Atalhos do topo do Início.
 function upcoming(now=new Date()){
  if(date!==day()||!order().includes('tasks'))return
  const minute=now.getHours()*60+now.getMinutes()
  return tasks().find(t=>{
   if(t.done||!t.time)return false
   const [h,m]=t.time.split(':').map(Number),gap=h*60+m-minute
   return gap>=0&&gap<=90
  })
 }
 function focus(now=new Date(),next=upcoming(now)){
  if(date!==day())return ''
  const visible=order(),e=entry(),hour=now.getHours()
  const prompt=(agent,label,title,act,v)=>btn(act,v,face(agent,38)+'<span><small>'+esc(label)+'</small><b>'+esc(title)+'</b></span>'+icon('right',17),'dayFocus')
  if(next)return prompt(2,'Próxima tarefa · '+next.time,next.name,'editT',state.tasks.indexOf(next))
  const health=state.profile?.health
  if(hour>=5&&hour<12&&visible.includes('sleep')&&e.sleep==null)return prompt(0,'Sono da noite passada','Como você dormiu?','logSleep',date)
  if(hour>=19&&visible.includes('mood')&&health?.checkin!==false&&e.mood==null)return prompt(0,'Diário de hoje','Como foi seu dia?','diary',date)
  if(hour>=12&&hour<19&&visible.includes('water')&&health?.water!==false&&!(e.water>0))return prompt(0,'Água de hoje','Registrar o primeiro copo','sip',0)
  return ''
 }
 function quick(){
  const cup=typeof Tracker!=='undefined'?Tracker.cup():250
  const items=[['editT',-1,'circle','Tarefa','#a13a11'],['editH',-1,'heart','Hábito','#036853'],['editM',-1,'wallet','Gasto','#204eb8'],['sip',cup,'water','+ Água','#2184e8'],['logSleep',0,'clock','Sono','#7655e0'],['stmt-pick',0,'download','Extrato','#204eb8'],['area',-1,'team','Equipe','#5634b5']]
  return '<div class="quickbar" role="toolbar" aria-label="Atalhos">'+items.map(([a,v,ic,l,c])=>btn(a,v,'<span class="qi" style="--c:'+c+'">'+icon(ic,20)+'</span>'+l,'qbtn')).join('')+'</div>'
 }
 // Humor: escolhe a carinha e confirma (ou cancela).
 const redrawMood=()=>{const el=document.querySelector('.t-mood');if(el)el.outerHTML=card('mood')}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="quickMood"],[data-act="moodOk"],[data-act="moodCancel"]');if(!b)return
  if(date>day())return warn('Escolha hoje ou um dia anterior.')
  if(b.dataset.act==='quickMood'){moodDay=date;pendingMood=+b.dataset.v;redrawMood()}
  else if(b.dataset.act==='moodOk'&&pendingMood!=null)setMood(pendingMood)
  else{pendingMood=null;redrawMood()}})
 function card(k){
  if(moodDay!==date)pendingMood=null
  const e=entry(),h={...(state.profile?.health||{}),goal:state.profile?.health?.goal||2000}
  const waterAct=date===day()?'sip':'diary',sleepAct=date===day()?'logSleep':'diary'
  if(date>day()&&['water','sleep','mood'].includes(k)){
   const a=ALL.find(a=>a[0]===k)
   return tile(k,'#7655e0',a[1],a[2],'—','Disponível no dia escolhido')
  }
  if(k==='water'){
   const w=e.water||0,cup=typeof Tracker!=='undefined'?Tracker.cup():250
   return tile(k,'#2184e8','Água','water',Setup.liters(w).replace(' L','')+'<small> de '+Setup.liters(h.goal)+'</small>',w>=h.goal?'Meta cumprida!':'Faltam '+Setup.liters(h.goal-w),bar(w*100/h.goal)+btn(waterAct,date===day()?0:date,icon('plus',15)+'Registrar','tbtn'),waterAct,date===day()?0:date)
  }
  if(k==='sleep'){
   if(e.sleep==null)return tile(k,'#7655e0','Sono','clock','—','Como você dormiu?',btn(sleepAct,date,'Registrar','tbtn'))
   return tile(k,'#7655e0','Sono','clock',Tracker.dur(e.sleep).replace(' min','').replace(' h ','h'),e.bed?e.bed+' → '+e.wake:'Última noite',bar(e.sleep*100/8),sleepAct,date)
  }
  if(k==='spend'){
   const m=date.slice(0,7),spent=Math.max(0,-spendingItems(m,date).filter(x=>x.amount<0).reduce((s,x)=>s+x.amount,0))
   const lim=state.profile?.finance?.limit?Math.round(state.profile.finance.limit*100):0
   return tile(k,'#204eb8','Gastos do mês','wallet',money(spent),lim?(spent>lim?'Passou '+money(spent-lim)+' do limite':'Limite '+money(lim)):'Defina um limite com o Nico',lim?bar(spent*100/lim,spent>lim?'#e0484f':''):'','area',1)
  }
  if(k==='goals'){
   const g=(state.goals||[]).filter(g=>g.current<g.target).sort((a,b)=>b.current/b.target-a.current/a.target)[0]
   if(!g)return tile(k,'#5634b5','Metas','spark','—',(state.goals||[]).length?'Todas concluídas!':'Crie uma meta em qualquer assistente','','area',state.goals?.length?state.goals[0].agent:1)
   const p=Math.round(g.current*100/g.target)
   return tile(k,themes[g.agent]||'#5634b5','Metas','spark',p+'%',esc(g.name),bar(p),'area',g.agent)
  }
  if(k==='mood'){
   const moods=['Muito mal','Mal','Ok','Bem','Ótimo']
   const pick=pendingMood??e.mood
   return tile(k,'#036853','Humor','heart',pendingMood!=null?moods[pendingMood]+'?':e.mood!=null?moods[e.mood]:'—',pendingMood!=null?'Confirme para salvar':e.mood!=null?(date===day()?'Hoje':fmt(date,{dateStyle:'short'})):'Como foi seu dia?','<div class="tmoods">'+[0,1,2,3,4].map(i=>btn('quickMood',i,moodFace(i),'tmood'+(pick===i?' on':''),moods[i])).join('')+'</div>'+
    (pendingMood!=null?'<div class="tconfirm">'+btn('moodOk',0,'Confirmar','tbtn primary')+btn('moodCancel',0,'Cancelar','tbtn')+'</div>':''))
  }
  if(k==='weight'){
   return tile(k,'#036853','Peso','activity',h.weight?String(h.weight).replace('.',',')+'<small> kg</small>':'—','Atualize quando quiser','','setupHealth',0)
  }
  return ''
 }
 // Janela de personalizar: liga, desliga e muda a ordem.
 function customize(){
  const h=conf()
  modal('Personalizar início','<p class="fine">Escolha o que aparece no Início e a ordem dos cartões.</p><div class="hlist">'+h.order.map((k,j)=>{const a=ALL.find(x=>x[0]===k);return '<div class="hrow'+(h.on.includes(k)?'':' off')+'">'+icon(a[2],18)+'<b>'+a[1]+'</b>'+
   btn('home-up',k,icon('collapse',16),'round mini'+(j?'':' ghost'),'Subir '+a[1])+btn('home-down',k,icon('down',16),'round mini'+(j<h.order.length-1?'':' ghost'),'Descer '+a[1])+
   '<input type="checkbox" class="switch" aria-label="Mostrar '+a[1]+'" data-home="'+k+'"'+(h.on.includes(k)?' checked':'')+'></div>'}).join('')+'</div>'+btn('home-reset',0,'Voltar ao padrão','link wide'))
 }
 document.addEventListener('change',e=>{const k=e.target.dataset?.home;if(!k)return;const h=conf();h.on=e.target.checked?[...new Set([...h.on,k])]:h.on.filter(x=>x!==k);save();render(false);e.target.closest('.hrow').classList.toggle('off',!e.target.checked)})
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="home-"]');if(!b)return
  const h=conf(),k=b.dataset.v,i=h.order.indexOf(k)
  if(b.dataset.act==='home-up'&&i>0)[h.order[i-1],h.order[i]]=[h.order[i],h.order[i-1]]
  if(b.dataset.act==='home-down'&&i>=0&&i<h.order.length-1)[h.order[i+1],h.order[i]]=[h.order[i],h.order[i+1]]
  if(b.dataset.act==='home-reset')delete state.home
  save();render(false);customize()
 })
 return {order,card,customize,quick,focus,upcoming}
})()
