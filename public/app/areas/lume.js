;(()=>{
 const {on,row,line,form,change,link,panel,banner,buttons,stats,short,response}=Desk
 const priorities=['Normal','Importante','Urgente']
 const pendingTasks=()=>state.tasks.filter(t=>!t.done&&t.date<=day()).sort((a,b)=>(b.priority||0)-(a.priority||0)||a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99'))
 const mins=time=>Number(time.slice(0,2))*60+Number(time.slice(-2))
 const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60)
 function busy(d,time,duration=30,except=null){
  if(!time)return false
  const start=mins(time)
  return state.tasks.some(t=>t!==except&&!t.done&&t.date===d&&t.time&&start<mins(t.time)+(t.duration||30)&&mins(t.time)<start+duration)
 }
 function suggest(d,duration=30,except=null){
  const now=new Date()
  const start=d===day()?Math.max(480,Math.ceil((now.getHours()*60+now.getMinutes())/15)*15):480
  for(let i=start;i+duration<=1200;i+=15)if(!busy(d,clock(i),duration,except))return clock(i)
  return ''
 }
 function summary(){const n=pendingTasks().length;return n?(n===1?'1 pendência':n+' pendências')+' até hoje':'Agenda em dia · escolha um foco'}
 function task(t){
  const i=state.tasks.indexOf(t)
  return '<div class="timelineRow">'+link('finishTask',i,icon(t.done?'circle':'check',18),'finish '+(t.done?'isDone':''))+
   row('schedule',i,t.name,[short(t.date),t.time,(t.duration||30)+' min',t.priority?priorities[t.priority]:''].filter(Boolean).join(' · '))+'</div>'
 }
 const remaining=()=>state.timer?.end?Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)):state.timer?.left??1500
 const minutesToday=()=>state.sessions?.filter(x=>x.date===day()).reduce((a,x)=>a+x.minutes,0)||0
 function page(tab){
  if(tab===1){
   const a=pendingTasks()
   return panel('Prioridades',a.map(task).join('')||line('Você está em dia.'),link('editT',-1,'Nova','soft'))+
    panel('Próximos 7 dias',state.tasks.filter(t=>!t.done&&t.date>day()&&t.date<=shift(day(),7)).sort((a,b)=>a.date.localeCompare(b.date)).map(task).join('')||line('Sem pendências na próxima semana.'))
  }
  if(tab===2){
   requestAnimationFrame(tick)
   const t=state.timer
   return panel('Tempo de foco','<div class="timer" id="timerFace"><strong id="countdown">–</strong><small>'+esc(t?.name||'Escolha a duração')+'</small></div>'+
    buttons(t?link('timerToggle','','Pausar','action')+link('timerCancel','','Cancelar','soft'):[15,25,50].map(n=>link('timerStart',n,n+' min')).join(''))+line('O relógio continua ao trocar de tela. Registre a sessão ao terminar.'))+
    panel('Seu histórico',banner('Foco de hoje',minutesToday()+' min','Sessões concluídas')+(state.sessions||[]).slice(-8).reverse().map(x=>line(short(x.date)+' · '+x.name+' · '+x.minutes+' min')).join(''))
  }
  const a=tasks(date)
  const next=suggest(date)
  const strip='<div class="dayStrip">'+Array.from({length:7},(_,j)=>{
   const d=shift(date,j-3)
   return link('chooseDay',d,'<small>'+fmt(d,{weekday:'short'}).slice(0,3)+'</small><b>'+d.slice(-2)+'</b><i style="opacity:'+(tasks(d).length?1:0)+'"></i>',j===3?'chosen':'')
  }).join('')+'</div>'
  return panel('Agenda',strip+banner(fmt(date,{weekday:'long',day:'numeric',month:'long'}),next||'Sem janela livre',next?'Próximo bloco livre de 30 min, entre 8h e 20h.':'Consulte outro horário das 8h às 20h.')+
   buttons(link('block',2,'Reservar bloco'),link('editT',-1,'Nova tarefa','soft'))+a.map(task).join(''))+
   panel('Seu ritmo',stats(['Tarefas feitas',a.filter(t=>t.done).length+' de '+a.length],['Foco hoje',minutesToday()+' min'])+line('Toque no nome de uma tarefa para priorizar, escolher horário ou iniciar foco. Tarefas sem duração ocupam 30 min quando têm horário.')+buttons(link('section',1,'Priorizar','soft'),link('section',2,'Entrar em foco')))
 }
 function tick(){
  if(!$('#countdown'))return
  const t=state.timer,s=remaining()
  $('#countdown').textContent=clock(s)
  $('#timerFace').style.setProperty('--progress',(t?100*(1-s/(60*t.minutes)):0)+'%')
  if(t)$('[data-act=timerToggle]').textContent=!s?'Registrar sessão':t.end?'Pausar':'Continuar'
 }
 setInterval(tick,500)
 function start(n,name='Sessão livre'){
  if(state.timer)return note('Já existe uma sessão de foco.')
  change(()=>{state.timer={name,minutes:n,end:Date.now()+60000*n}})
  Desk.select(2);tick()
 }
 on('timerStart',n=>start(+n))
 on('timerCancel',()=>change(()=>delete state.timer))
 on('timerToggle',()=>change(()=>{
  const t=state.timer,left=remaining()
  if(!left){(state.sessions??=[]).push({date:day(),minutes:t.minutes,name:t.name});delete state.timer}
  else if(t.end){t.left=left;t.end=0}
  else t.end=Date.now()+1000*left
 }))
 on('finishTask',i=>{const t=state.tasks[i];if(toggleRoutine('task',+i,t.date)!==null)render(false)})
 on('schedule',i=>{
  const t=state.tasks[i]
  form('Organizar tarefa',line(t.name)+Desk.dateField('Dia',t.date)+field('Horário','time',t.time||'','time')+field('Duração em minutos','duration',t.duration||30,'number','min="1" max="720" required')+
   Desk.option('Prioridade','priority',priorities,t.priority||0),'Salvar na agenda',d=>{
   if(t.trip&&d.date<state.outings.find(p=>p.id===t.trip)?.date)return note('A parada não pode vir antes do roteiro.')
   if(d.time&&mins(d.time)+ +d.duration>1440)return note('O bloco precisa terminar no mesmo dia.')
   if(busy(d.date,d.time,+d.duration,t))return note('Este horário coincide com outra tarefa.')
   change(()=>{date=d.date;Object.assign(t,{date,time:d.time,duration:+d.duration,priority:+d.priority});Desk.syncLink(t)})
  },buttons(link('focusTask',i,'Focar 25 min'),link('editT',i,'Editar tarefa','soft')))
 })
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
 on('chooseDay',d=>{date=d;render(false)})
 on('lumeDate',v=>{date=+v?shift(date,+v):day();render(false)})
 Desk.register(2,{tabs:['Agenda','Prioridades','Foco'],page,summary,busy,suggest,pendingTasks,
  before:tab=>tab===0?'<div class="period">'+link('lumeDate',-1,icon('left'),'')+link('lumeDate',0,date===day()?'Hoje':short(date),'')+link('lumeDate',1,icon('right'),'')+'</div>':'',
  query:q=>/horario livre|tempo livre|preciso de foco|prioridades|pendencias/.test(q)?response(2,summary()+'. '+(suggest(day())?'Bloco livre às '+suggest(day())+'.':'Nenhuma janela livre até 20h.')):null})
})()
