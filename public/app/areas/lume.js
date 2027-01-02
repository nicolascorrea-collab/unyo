;(()=>{
 const {on,row,line,form,change,link,panel,banner,buttons,stats,short,response}=Desk
 const priorities=['Normal','Importante','Urgente']
 const pendingTasks=(withToday=false)=>state.tasks.filter(t=>(!t.done||withToday===true&&t.date===day())&&t.date<=day()).sort((a,b)=>(b.priority??(b.prio?2:0))-(a.priority??(a.prio?2:0))||a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99'))
 const mins=time=>Number(time.slice(0,2))*60+Number(time.slice(-2))
 const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60)
 function busy(d,time,duration=30,except=null){
  if(!time)return false
  const start=mins(time)
  return state.tasks.some(t=>t!==except&&!t.done&&t.date===d&&t.time&&start<mins(t.time)+(t.duration||((t.visit||t.trip||t.deal)?30:1))&&mins(t.time)<start+duration)
 }
 function suggest(d,duration=30,except=null){
  const now=new Date()
  const start=d===day()?Math.max(480,Math.ceil((now.getHours()*60+now.getMinutes())/15)*15):480
  for(let i=start;i+duration<=1200;i+=15)if(!busy(d,clock(i),duration,except))return clock(i)
  return ''
 }
 function summary(){const n=pendingTasks().length;return n?(n===1?'1 pendência':n+' pendências')+' até hoje':'Agenda em dia · escolha um foco'}
 function task(t,agenda=false){
  const i=state.tasks.indexOf(t)
  return '<div class="timelineRow">'+link('finishTask',i,icon('check',18),'finish '+(t.done?'isDone':''))+
   (agenda===true?'<time>'+esc(t.time||'—')+'</time>':'')+row('schedule',i,t.name,[agenda===true?'':short(t.date),agenda===true?'':t.time,t.duration?t.duration+' min':'',(t.priority||t.prio)?priorities[t.priority??2]:''].filter(Boolean).join(' · '))+'</div>'
 }
 const remaining=()=>state.timer?.end?Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)):state.timer?.left??1500
 const minutesToday=()=>state.sessions?.filter(x=>x.date===day()).reduce((a,x)=>a+x.minutes,0)||0
 function page(tab){
  if(tab===1){
   const a=pendingTasks(true)
   return panel('Prioridades',a.map(task).join('')||line('Você está em dia.'),link('editT',-1,'Nova','soft'))+
    panel('Próximos 7 dias',state.tasks.filter(t=>!t.done&&t.date>day()&&t.date<=shift(day(),7)).sort((a,b)=>a.date.localeCompare(b.date)).map(task).join('')||line('Sem pendências na próxima semana.'))
  }
  if(tab===2){
   requestAnimationFrame(tick)
   const t=state.timer
   return panel('Tempo de foco','<div class="timer" id="timerFace"><strong id="countdown">–</strong><small>'+esc(t?.name||'Escolha a duração')+'</small></div>'+
    buttons(t?link('timerToggle','','Pausar','action')+link('timerCancel','','Cancelar','soft'):[15,25,50].map(n=>link('timerStart',n,'Iniciar '+n+' min',n===25?'action':'soft')).join('')+link('timerBreak',0,'Pausa de 5 min','soft'))+line('A sessão é registrada ao terminar, mesmo se você trocar de tela. Se o navegador suspender o app, o aviso aparece ao voltar.'))+
    panel('Seu histórico',banner('Foco de hoje',minutesToday()+' min','Sessões concluídas')+(state.sessions||[]).slice(-8).reverse().map(x=>line(short(x.date)+' · '+x.name+' · '+x.minutes+' min')).join(''))
  }
  const a=tasks(date)
  const next=suggest(date)
  const strip='<div class="dayStrip">'+Array.from({length:7},(_,j)=>{
   const d=shift(date,j-3)
   return link('chooseDay',d,'<small>'+fmt(d,{weekday:'short'}).slice(0,3)+'</small><b>'+d.slice(-2)+'</b><i style="opacity:'+(tasks(d).length?1:0)+'"></i>',j===3?'chosen':'')
  }).join('')+'</div>'
  return panel('Agenda',strip+banner(fmt(date,{weekday:'long',day:'numeric',month:'long'}),next||'Sem janela livre',next?'Próximo bloco livre de 30 min, entre 8h e 20h.':'Consulte outro horário das 8h às 20h.')+
   buttons(link('block',2,'Reservar bloco'),link('editT',-1,'Nova tarefa','soft'))+a.map(x=>task(x,true)).join(''))+
   panel('Seu ritmo',stats(['Tarefas feitas',a.filter(t=>t.done).length+' de '+a.length],['Foco hoje',minutesToday()+' min'])+line('Toque no nome de uma tarefa para priorizar, escolher horário ou iniciar foco. Use a duração para reservar um bloco.')+buttons(link('section',1,'Priorizar','soft'),link('section',2,'Entrar em foco')))
 }
 let audio
 function chime(){
  if(!audio||audio.state!=='running')return
  const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  osc.frequency.value=660;osc.frequency.setValueAtTime(880,now+.15)
  gain.gain.setValueAtTime(.075,now);gain.gain.exponentialRampToValueAtTime(.001,now+.6)
  osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+.61)
 }
 function finish(){
  const t=state.timer
  if(!t||remaining()>0)return
  if(!t.rest&&!(state.sessions||[]).some(x=>x.end===t.end))(state.sessions??=[]).push({date:day(t.end),end:t.end,minutes:t.minutes,name:t.name,...(t.study!=null?{study:t.study,...(t.examId?{examId:t.examId,step:t.step}:{})}:{})})
  const session=state.sessions?.at(-1)
  delete state.timer
  save();render(false);chime()
  const title=t.rest?'Pausa concluída':'Foco concluído · '+t.minutes+' min registrados'
  // Sessão de matéria termina na Pipa, com três perguntas. Só se nada estiver aberto por cima.
  if(t.study!=null&&session&&(!dlg.open||$('#pTimer'))&&!document.body.classList.contains('introActive'))Desk.modules[4].finished(session);else note(title)
  if(document.hidden&&window.Notification?.permission==='granted')navigator.serviceWorker?.getRegistration().then(r=>r?.showNotification(t.study!=null?'Pipa':'Lume',{body:title,tag:'focus',data:{url:t.study!=null?'./#estudos':'./#produtividade/2'}})).catch(()=>{})
 }
 function tick(){
  finish()
  if(!$('#countdown'))return
  const t=state.timer,s=remaining()
  $('#countdown').textContent=clock(s)
  $('#timerFace').style.setProperty('--progress',(t?100*(1-s/(60*t.minutes)):0)+'%')
  if(t)$('[data-act=timerToggle]').textContent=!s?'Registrar sessão':t.end?'Pausar':'Continuar'
 }
 setInterval(tick,500)
 const prime=()=>{try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}}
 function start(n,name='Sessão livre',rest=false){
  prime()
  if(state.timer)return note('Já existe uma sessão de foco.')
  change(()=>{state.timer={name,rest,minutes:n,end:Date.now()+60000*n}})
  if(Desk.index===2)Desk.select(2)
  else Desk.open(2,'pushState',day(),2)
  tick()
 }
 on('timerStart',n=>start(+n))
 on('timerBreak',()=>start(5,'Pausa',true))
 document.addEventListener('visibilitychange',tick)
 on('timerCancel',()=>change(()=>delete state.timer))
 on('timerToggle',()=>change(()=>{
  const t=state.timer,left=remaining()
  if(!left)finish()
  else if(t.end){t.left=left;t.end=0}
  else t.end=Date.now()+1000*left
 }))
 on('finishTask',i=>{const t=state.tasks[i];const done=toggleRoutine('task',+i,t.date);if(done===null)return;render(false);if(done)markComplete(main.querySelector('[data-act=finishTask][data-v="'+i+'"]'))})
 on('schedule',i=>edit('tasks',+i))
 on('focusTask',i=>start(25,state.tasks[i].name))
 on('block',agent=>{
  const d=+agent===4?day():date
  form('Bloco de tempo',field('Atividade','name',+agent===4?'Estudar':'','text','required maxlength="64"')+Desk.dateField('Dia',d)+
   field('Início','time',suggest(d),'time','required')+field('Minutos','duration',30,'number','required min="1" max="720"')+line('Sugestão baseada nos horários já ocupados na rotina.'),'Reservar',d=>{
   if(mins(d.time)+ +d.duration>1440||busy(d.date,d.time,+d.duration))return note('Escolha um horário livre no mesmo dia.')
   change(()=>{date=d.date;state.tasks.push({...d,duration:+d.duration,agent:+agent,done:false})},'Bloco reservado na rotina')
  })
  $('[name=date]').onchange=e=>{if(e.target.value)$('[name=time]').value=suggest(e.target.value,+$('[name=duration]').value)}
 })
 on('chooseDay',d=>Continuity.changeDay(d))
 on('lumeDate',v=>Continuity.changeDay(+v?shift(date,+v):day()))
 Desk.register(2,{tabs:['Agenda','Prioridades','Foco'],page,summary,busy,suggest,pendingTasks,prime,
  before:tab=>tab===0?'<div class="period">'+link('lumeDate',-1,icon('left'),'')+link('lumeDate',0,date===day()?'Hoje':short(date),'')+link('lumeDate',1,icon('right'),'')+'</div>':'',
  query:q=>/horario livre|tempo livre|preciso de foco|prioridades|pendencias/.test(q)?(n=>response(2,(n?'Você tem '+n+(n>1?' pendências':' pendência')+' até hoje. ':'Agenda em dia! ')+(suggest(day())?'Tem um horário livre às '+suggest(day())+' para focar no mais importante.':'Hoje não sobrou janela livre até as 20h. Amanhã cedo é uma boa hora para começar.')))(pendingTasks().length):null})
})()

// Projects and training plans use the same tasks as the main agenda.
;(()=>{
 const {panel,on,form,line,link,buttons,change,dateField,short,stats,artStat,meter,taskRow,option}=Desk
 const projects=()=>state.projects||[]
 const steps=p=>state.tasks.filter(t=>t.project===p.id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 function page(){
  const list=projects()
  const count=list.filter(p=>steps(p).some(t=>!t.done)).length
  const late=state.tasks.filter(t=>t.project&&!t.done&&t.date<day()).length
  return panel('Meus projetos',artStat('folder','Em andamento',count+(count===1?' projeto':' projetos'),late?late+' etapas em atraso':'Divida uma entrega em etapas com horários próprios.')+
   buttons(link('project',-1,icon('plus',18)+'Novo projeto'),link('section',0,'Agenda','soft'))+
   line('Cada etapa entra na agenda. Toque no círculo para concluir ou no título para alterar o horário.'))+
   list.map((p,i)=>{
    const a=steps(p),done=a.filter(t=>t.done).length
    const remaining=a.filter(t=>!t.done)
    const time=remaining.reduce((s,t)=>s+t.duration,0)
    return panel(esc(p.name),stats(['Etapas',done+' de '+a.length],['Restam',time+' min'])+
     meter(a.length?100*done/a.length:0)+
     line((p.date<day()&&remaining.length?'Prazo vencido · ':'Entrega · ')+fmt(p.date,{dateStyle:'medium'}))+
     buttons(link('step',i,'Adicionar etapa'))+a.map(t=>taskRow(t)).join(''),link('project',i,'Editar','soft'))
   }).join('')
 }
 on('project',v=>{
  const p=projects()[v]
  form(p?'Editar projeto':'Novo projeto',field('Nome','name',p?.name||'','text','required maxlength="48" placeholder="Ex. Lançar minha loja"')+
   dateField('Data de entrega',p?.date||shift(day(),7)),'Salvar projeto',d=>{
    if(p&&steps(p).some(t=>!t.done&&t.date>d.date))return note('Há etapas pendentes após essa entrega.')
    change(()=>{
     if(p)Object.assign(p,d)
     else (state.projects??=[]).unshift({...d,id:crypto.randomUUID()})
    },'Projeto salvo')
   },p?link('removeProject',v,'Excluir projeto','danger'):'')
 })
 on('removeProject',v=>{
  const p=projects()[v]
  form('Excluir projeto?',line('Por padrão, as etapas ficam como tarefas avulsas na rotina.')+
   Desk.check('erase','Também excluir as '+steps(p).length+' etapas da rotina'),'Confirmar exclusão',d=>{
    change(()=>{
     if(d.erase)state.tasks=state.tasks.filter(t=>t.project!==p.id)
     else steps(p).forEach(t=>delete t.project)
     state.projects.splice(+v,1)
    })
   })
 })
 // Check every occurrence before inserting any, then let the user review the dates.
 Desk.series=(kind,project)=>{
  const workout=kind==='training'
  const name=workout?'Treino':'Etapa'
  const start=workout?date:day()
  form(workout?'Planejar treinos':'Etapa do projeto',line(workout?'Escolha sua atividade e a duração.':project.name+' · entrega em '+short(project.date))+
   field(name,'name','','text','required maxlength="60" placeholder="'+(workout?'Ex. Caminhada':'Ex. Preparar apresentação')+'"')+
   dateField('Primeira data',start)+field('Início','time','','time',workout?'required':'')+
   field('Duração em minutos','duration',30,'number','required min="1" max="720"')+
   option('Repetir','interval',['Uma vez','Diariamente','Toda semana','A cada duas semanas'],0)+
   '<div id="seriesCount" hidden>'+field('Número de sessões, incluindo a primeira','count',3,'number','required min="2" max="26"')+'</div>'+
   '<div id="seriesDates" aria-live="polite"></div>','Adicionar à rotina',d=>{
    const list=occurrences(d)
    if(!list.length||list.some(t=>t.date>'2200-12-31'))return note('Confira as datas.')
    if(d.time&&+d.time.slice(0,2)*60+ +d.time.slice(3)+ +d.duration>1440)return note('Cada sessão precisa terminar no mesmo dia.')
    if(project&&list.some(t=>t.date>project.date))return note('A última etapa passa da data de entrega.')
    const clash=list.find(t=>Desk.modules[2].busy(t.date,t.time,t.duration))
    if(clash)return note('Conflito em '+short(clash.date)+'. Ajuste o horário ou a data.')
    change(()=>{
     state.tasks.push(...list)
     if(workout)date=d.date
    },list.length===1?'Adicionado à rotina':list.length+' sessões na rotina')
   })
  function occurrences(d){
   if(!d.date)return []
   const interval=[0,1,7,14][d.interval]
   const n=interval?Math.min(26,Math.max(0,Number(d.count))):1
   return Array.from({length:n},(_,i)=>({
    agent:workout?0:2,name:d.name.trim(),date:shift(d.date,i*interval),time:d.time,duration:+d.duration,done:false,
    ...(workout?{workout:true}:{project:project.id})
   }))
  }
  const f=dlg.querySelector('form')
  f.oninput=f.onchange=()=>{
   const repeat=f.elements.interval.value!=='0'
   $('#seriesCount').hidden=!repeat
   f.elements.count.disabled=!repeat
   const a=occurrences(Object.fromEntries(new FormData(f)))
   $('#seriesDates').innerHTML=repeat&&a.length?line(a.length+' sessões · '+short(a[0].date)+' a '+fmt(a.at(-1).date,{dateStyle:'medium'})):line('O Lume verifica conflitos de horário antes de salvar.')
  }
  f.oninput()
 }
 on('step',i=>Desk.series('project',projects()[i]))
 Desk.addTool(2,{label:'Projetos',page,match:/\bprojetos?\b|subtarefas|etapas do/,describe:()=>{
  const n=state.tasks.filter(t=>t.project&&!t.done).length
  return n?'Você tem '+n+' etapas em aberto. Posso ajudar a reservar tempo para elas.':'Crie um projeto e distribua as etapas na agenda. Vou conferir os horários.'
 }})
})()
