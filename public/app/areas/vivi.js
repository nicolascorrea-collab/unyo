// Saúde da Vivi. Regra da área: cada tela responde a uma pergunta; o resto só aparece quando a pessoa toca.
// Hoje = o que falta agora · Remédios = o que tomar · Evolução = o que mudou · Consultas = o que levar · Treinos = quanto me mexi.

const Care=(()=>{
 const moods=['Muito mal','Mal','Ok','Bem','Ótimo']
 const moodColors=['#f49187','#ffb580','#ffda6d','#8dddd4','#49d09a']
 const entry=d=>state.diary?.[d]
 const health=()=>state.profile?.health||{}
 const own=()=>{state.profile??={};return state.profile.health??={}}
 // Registro do dia, criado só na hora de gravar.
 const write=d=>{state.diary??={};const x=state.diary[d]??={};delete x.sample;return x}
 const uid=()=>crypto.randomUUID()
 const clock=()=>{const n=new Date();return pad(n.getHours())+':'+pad(n.getMinutes())}
 const minutes=t=>+t.slice(0,2)*60+ +t.slice(3,5)
 const moodFace=i=>{
  const y=[21,26,32,40,46][i]
  return '<svg aria-hidden="true" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" fill="'+moodColors[i]+'"/><path d="M17 17v4 M33 17v4 M15 31Q25 '+y+' 35 31" stroke="#272531" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>'
 }
 // Meta de sono: a que a pessoa escolheu ou, sem escolha, o intervalo entre dormir e acordar. Nunca abaixo de 7 h.
 function sleepGoal(){
  const h=health();if(h.sleepGoal)return h.sleepGoal
  if(!/^\d\d:\d\d$/.test(h.sleep||'')||!/^\d\d:\d\d$/.test(h.wake||''))return 8
  let d=minutes(h.wake)-minutes(h.sleep);if(d<=0)d+=1440
  return Math.min(10,Math.max(7,d/60))
 }
 // CDC e Academia Americana de Medicina do Sono: adultos precisam de 7 horas ou mais.
 const sleepText=h=>h<7?'Menos que as 7 h indicadas para adultos.':h<=9?'Dentro do indicado para adultos.':'Mais que o comum. Tudo bem de vez em quando.'
 // Movimento do dia: o que foi anotado mais os treinos concluídos.
 function movement(d){
  const noted=entry(d)?.move,done=state.tasks.filter(t=>t.workout&&t.done&&t.date===d).reduce((n,t)=>n+(+t.duration||0),0)
  return noted==null&&!done?null:(noted||0)+done
 }

 // ---- Remédios. O app guarda o que está na receita: nunca sugere dose nem horário.
 // Remédio excluído sai das listas, mas o nome continua nas doses já registradas.
 const allMeds=()=>state.meds||[]
 const meds=()=>allMeds().filter(m=>!m.archived)
 // Pessoas de quem eu cuido. Sem "who", o remédio é meu, e só os meus entram em resumo, IA e emergência.
 const cared=()=>state.careFor||[]
 const mine=()=>meds().filter(m=>!m.who)
 // Nomes digitados entram em títulos e rótulos: sem os sinais que viram HTML.
 const clean=s=>String(s??'').replace(/[<>&"]/g,'').trim()
 // 'ex' é a consulta de alguém que saiu da lista: não é minha, e o nome já está no título.
 const whoName=x=>x?.who&&x.who!=='ex'?clean(cared().find(p=>p.id===x.who)?.name)||'Outra pessoa':''
 const slot=(m,time)=>m.id+' '+time
 const doseOf=(d,m,time)=>state.doses?.[d]?.[slot(m,time)]
 // Adiar vale só para hoje, sempre para depois do horário da dose, e some quando ela é marcada. Dias passados são limpos ao gravar.
 const snoozed=(d,m,time)=>{const t=state.snoozes?.[d]?.[slot(m,time)];return typeof t==='string'&&t>time?t:''}
 function snooze(d,m,time,until){
  const all=state.snoozes=Object.fromEntries(Object.entries(state.snoozes||{}).filter(([k])=>k>=day())),list=all[d]??={}
  if(until&&until>time)list[slot(m,time)]=until;else delete list[slot(m,time)]
  if(!Object.keys(list).length)delete all[d]
  if(!Object.keys(all).length)delete state.snoozes
 }
 // Injeção: lugares permitidos pela receita, em rodízio. O sugerido é o que descansou mais.
 const SPOTS=[['barriga','Barriga'],['coxa','Coxa'],['braco','Braço'],['gluteo','Glúteo']]
 const spots=m=>(m?.sites||[]).flatMap(k=>{const x=SPOTS.find(s=>s[0]===k);return x?[[k+'-d',x[1]+(k==='barriga'||k==='coxa'?' direita':' direito')],[k+'-e',x[1]+(k==='barriga'||k==='coxa'?' esquerda':' esquerdo')]]:[]})
 const spotName=k=>{const [a,b]=String(k||'').split('-'),x=SPOTS.find(s=>s[0]===a);return x?x[1]+(b==='d'?' direit':' esquerd')+(a==='barriga'||a==='coxa'?'a':'o'):''}
 function nextSpot(m){
  const log=m.spots||[],last=k=>log.findLastIndex?.(x=>x.s===k)??log.map(x=>x.s).lastIndexOf(k),from=log.at(-1)?.s.split('-')[0]
  return spots(m).map(([k])=>({k,n:last(k),same:k.split('-')[0]===from})).sort((a,b)=>a.n-b.n||a.same-b.same)[0]?.k||''
 }
 // “Dia sim, dia não” e parecidos contam a partir do primeiro dia.
 const onCycle=(m,d)=>!(m.every>1)||!m.start||Math.round((new Date(d+'T12:00')-new Date(m.start+'T12:00'))/864e5)%m.every===0
 // Tratamento que começa no meio do dia: nada antes da primeira dose, e o último dia completa a conta.
 const inCourse=(m,d,time)=>!m.first||!(d===m.start&&time<m.first)&&!(m.wrap&&d===m.end&&time>=m.first)
 const WEEK=['dom','seg','ter','qua','qui','sex','sáb']
 // Um texto só de frequência para a tela, o médico, o farmacêutico e a IA.
 const often=m=>(m.times?.length?m.times.join(', '):'quando precisar')+(m.every>1?', a cada '+m.every+' dias':m.days?.length&&m.days.length<7?', '+m.days.map(d=>WEEK[d]).join(', '):'')
 const active=(m,d)=>!m.paused&&(!m.start||m.start<=d)&&(!m.end||m.end>=d)&&(!m.days?.length||m.days.includes(new Date(d+'T12:00').getDay()))&&onCycle(m,d)
 const dosesOn=d=>meds().filter(m=>active(m,d)).flatMap(m=>(m.times||[]).filter(time=>inCourse(m,d,time)).map(time=>({m,time,status:doseOf(d,m,time)}))).sort((a,b)=>a.time.localeCompare(b.time))
 function mark(d,id,time,status,spot){
  const m=meds().find(x=>x.id===id);if(!m)return
  state.doses??={}
  const list=state.doses[d]??={},k=slot(m,time),was=list[k],per=m.per||1
  if(state.snoozes)snooze(d,m,time,'')
  if(m.spots)m.spots=m.spots.filter(x=>!(x.d===d&&x.t===time))
  if(status==='taken'&&spot&&spotName(spot))(m.spots=[...(m.spots||[]),{d,t:time,s:spot}].sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t))).splice(0,Math.max(0,m.spots.length-40))
  if(was===status)return
  if(m.stock!=null){
   // Registre exceções para desfazer sem criar estoque quando faltava uma dose inteira.
   const key=d+' '+time
   if(was==='taken'){
    m.stock=+(m.stock+(m.debits?.[key]??per)).toFixed(2)
    if(m.debits)delete m.debits[key]
   }
   if(status==='taken'){
    const used=Math.min(m.stock,per)
    if(used!==per||per!==1)(m.debits??={})[key]=used
    m.stock=+(m.stock-used).toFixed(2)
   }
  }
  if(status)list[k]=status;else delete list[k]
  if(!Object.keys(list).length)delete state.doses[d]
 }
 // Estimativa pela média semanal, sem prometer uma data de término.
 function daysLeft(m){
  if(m.stock==null||!m.times?.length)return null
  const perWeek=m.times.length*(m.per||1)*(m.days?.length||7)/(m.every>1?m.every:1)
  return Math.floor(m.stock/(perWeek/7))
 }
 function adherence(days,only){
  let due=0,taken=0
  const t=day(),now=clock()
  for(const d of days)if(d<=t)for(const m of meds()){
   if((typeof only==='function'?!only(m):only?m!==only:m.who)||!m.times?.length)continue
   const plan=dosesOn(d).filter(x=>x.m===m&&(d<t||x.time<=now||x.status)),log=Object.entries(state.doses?.[d]||{}).filter(([k])=>k.startsWith(m.id+' '))
   // Quem mudou o horário não perde o que já marcou no horário antigo.
   due+=Math.max(plan.length,log.length);taken+=log.filter(([,s])=>s==='taken').length
  }
  return {due,taken}
 }

 // ---- Medidas
 const BASE={
  weight:{name:'Peso',unit:'kg',min:20,max:400},
  pressure:{name:'Pressão',unit:'mmHg',min:40,max:300,pair:true},
  glucose:{name:'Glicose',unit:'mg/dL',min:20,max:800},
  temp:{name:'Temperatura',unit:'°C',min:30,max:45},
  pulse:{name:'Batimentos',unit:'bpm',min:20,max:250},
  oxygen:{name:'Oxigenação',unit:'%',min:50,max:100},
  waist:{name:'Cintura',unit:'cm',min:30,max:250}
 }
 // As sete de sempre mais as que a pessoa criou.
 const kinds=()=>({...BASE,...Object.fromEntries(Object.entries(state.measureKinds||{}).map(([k,x])=>[k,{...x,name:clean(x.name)||'Medida',unit:clean(x.unit)}]))})
 const kindOf=k=>kinds()[k]||{name:'Medida',unit:'',min:-1e6,max:1e6}
 const measures=kind=>(state.measures||[]).filter(x=>x.kind===kind).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 const measureText=x=>{const k=kindOf(x.kind);return ((k.pair?x.v+' por '+x.v2:localNum(x.v))+' '+k.unit).trim()}

 // ---- Ciclo menstrual: só aparece para quem liga.
 function cycle(){
  const days=Object.keys(state.diary||{}).filter(d=>state.diary[d].flow&&d<=day()).sort(),starts=[]
  days.forEach((d,i)=>{if(!i||days[i-1]<shift(d,-5))starts.push(d)})
  const intervals=starts.slice(1).map((d,i)=>Math.round((new Date(d+'T12:00')-new Date(starts[i]+'T12:00'))/864e5))
  const gaps=intervals.slice(-6).sort((a,b)=>a-b),n=gaps.length
  const length=n?Math.round((gaps[Math.floor(n/2)]+gaps[Math.floor((n-1)/2)])/2):28
  const last=starts.at(-1),uncertain=n&&(gaps[0]<15||gaps[n-1]>60||gaps[n-1]-gaps[0]>10)
  return {days,starts,intervals,gaps,last,length,measured:n>0,next:last&&!uncertain?shift(last,length):null,
   dayOf:last?Math.round((new Date(day()+'T12:00')-new Date(last+'T12:00'))/864e5)+1:0}

 }

 // ---- Gestação: conta a partir da data provável do parto. 40 semanas são 280 dias.
 function baby(){
  const b=health().baby;if(!/^\d{4}-\d{2}-\d{2}$/.test(b?.due||''))return null
  const left=Math.round((new Date(b.due+'T12:00')-new Date(day()+'T12:00'))/864e5),days=280-left
  if(days<0||days>315)return null
  const week=Math.floor(days/7)
  return {...b,left,days,week,extra:days%7,tri:week<14?1:week<28?2:3}
 }

 // ---- Descobertas: só com dados suficientes, e sempre dizendo quantos dias entraram na conta.
 function discoveries(){
  const days=Object.keys(state.diary||{}).filter(d=>d<=day()&&d>shift(day(),-120)&&state.diary[d].mood!=null&&!state.diary[d].sample)
  const body=symptomLinks()
  if(days.length<14)return {need:14-days.length,list:body}
  const avg=a=>a.reduce((s,d)=>s+state.diary[d].mood,0)/a.length
  const list=[]
  function compare(yes,no,text){
   if(yes.length<5||no.length<5)return
   const diff=avg(yes)-avg(no);if(Math.abs(diff)<.5)return
   list.push({text:text(diff>0),strength:Math.abs(diff),days:yes.length+no.length})
  }
  const slept=days.filter(d=>state.diary[d].sleep!=null)
  compare(slept.filter(d=>state.diary[d].sleep>=7),slept.filter(d=>state.diary[d].sleep<7),up=>'Quando você dorme 7 horas ou mais, seu humor costuma ser '+(up?'melhor':'pior')+'.')
  compare(days.filter(d=>movement(d)>0),days.filter(d=>movement(d)===0),up=>'Nos dias em que você se mexe, seu humor costuma ser '+(up?'melhor':'pior')+'.')
  const tags=[...new Set(days.flatMap(d=>state.diary[d].tags||[]))]
  for(const t of tags)compare(days.filter(d=>state.diary[d].tags?.includes(t)),days.filter(d=>!state.diary[d].tags?.includes(t)),up=>'Dias com “'+t+'” costumam ter humor '+(up?'melhor':'pior')+'.')
  return {need:0,list:list.concat(body).sort((a,b)=>b.strength-a.strength)}
 }

 // ---- Sintomas: quantos dias, quão forte e quando foi a última vez.
 function symptoms(span=30){
  const map=new Map()
  for(let i=0;i<span;i++){
   const d=shift(day(),-i)
   for(const s of entry(d)?.symptoms||[]){
    const k=String(s.name).trim().toLowerCase(),x=map.get(k)||{name:s.name,days:new Set(),levels:[],last:d}
    x.days.add(d);x.levels.push(s.level);map.set(k,x)
   }
  }
  return [...map.values()].map(x=>({name:x.name,n:x.days.size,last:x.last,strong:x.levels.filter(l=>l===2).length})).sort((a,b)=>b.n-a.n||b.last.localeCompare(a.last))
 }
 // Compara dias com e sem o sintoma. Só dias em que a pessoa registrou alguma coisa entram na conta.
 function symptomLinks(){
  const days=Object.keys(state.diary||{}).filter(d=>d<=day()&&d>shift(day(),-120)&&!state.diary[d].sample),out=[]
  const has=(d,name)=>state.diary[d].symptoms?.some(s=>String(s.name).trim().toLowerCase()===name.toLowerCase())
  for(const s of symptoms(120).slice(0,5)){
   if(s.n<4)continue
   const test=(yes,no,text)=>{
    if(yes.length<5||no.length<5)return
    const a=yes.filter(d=>has(d,s.name)).length/yes.length,b=no.filter(d=>has(d,s.name)).length/no.length
    if(a-b>=.25)out.push({text:text(Math.round(a*100),Math.round(b*100)),strength:(a-b)*2,days:yes.length+no.length})
   }
   const slept=days.filter(d=>state.diary[d].sleep!=null)
   test(slept.filter(d=>state.diary[d].sleep<7),slept.filter(d=>state.diary[d].sleep>=7),(a,b)=>s.name+' apareceu em '+a+'% dos dias com menos de 7 h de sono e em '+b+'% dos outros.')
   const goal=health().goal,drank=goal?days.filter(d=>state.diary[d].water!=null):[]
   test(drank.filter(d=>state.diary[d].water<goal*.7),drank.filter(d=>state.diary[d].water>=goal*.7),(a,b)=>s.name+' apareceu em '+a+'% dos dias com pouca água e em '+b+'% dos outros.')
   const tagged=days.filter(d=>state.diary[d].mood!=null)
   for(const t of [...new Set(tagged.flatMap(d=>state.diary[d].tags||[]))])test(tagged.filter(d=>state.diary[d].tags?.includes(t)),tagged.filter(d=>!state.diary[d].tags?.includes(t)),(a,b)=>s.name+' apareceu em '+a+'% dos dias com “'+t+'” e em '+b+'% dos outros.')
  }
  return out.sort((a,b)=>b.strength-a.strength).slice(0,3)
 }

 // ---- Resumo para a consulta: texto simples, que a pessoa lê antes de enviar.
 function report(){
  const days=Array.from({length:30},(_,i)=>shift(day(),i-29)),vals=k=>days.map(d=>k==='move'?movement(d):entry(d)?.[k]).filter(n=>n!=null)
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,out=['Resumo de saúde · '+(state.name||''),fmt(days[0],{dateStyle:'short'})+' a '+fmt(days[29],{dateStyle:'short'}),'']
  const card=health().card||{}
  if(card.allergies)out.push('Alergias: '+card.allergies)
  if(card.conditions)out.push('Condições: '+card.conditions)
  const b=baby();if(b)out.push('Gestação: '+b.week+' semanas'+(b.extra?' e '+b.extra+(b.extra===1?' dia':' dias'):'')+', parto previsto para '+fmt(b.due,{dateStyle:'short'}))
  const list=mine().filter(m=>!m.paused&&(!m.end||m.end>=day()))
  if(list.length){
   out.push('','REMÉDIOS');for(const m of list)out.push('- '+[m.name,m.dose,often(m),m.how].filter(Boolean).join(' · '))
   const a=adherence(days);if(a.due)out.push('Doses marcadas: '+a.taken+' de '+a.due)
  }
  const sleep=vals('sleep'),mood=vals('mood'),move=vals('move'),water=vals('water')
  if(sleep.length||mood.length||move.length||water.length)out.push('','DIA A DIA')
  if(water.length)out.push('- Água registrada: média de '+Setup.liters(avg(water))+' em '+water.length+(water.length===1?' dia':' dias'))
  if(sleep.length)out.push('- Sono: média de '+Tracker.dur(avg(sleep))+' ('+sleep.length+' noites)')
  if(mood.length)out.push('- Humor: '+moods.map((m,i)=>[m,mood.filter(n=>n===i).length]).filter(x=>x[1]).map(([m,n])=>m.toLowerCase()+' '+n+'x').join(', '))
  if(move.length)out.push('- Movimento: '+move.reduce((a,b)=>a+b,0)+' min em '+move.filter(n=>n>0).length+(move.filter(n=>n>0).length===1?' dia':' dias'))
  const measured=Object.keys(kinds()).map(k=>measures(k).filter(x=>x.date>=days[0]&&x.date<=day())).filter(a=>a.length)
  if(measured.length){out.push('','MEDIDAS');for(const a of measured)out.push('- '+kindOf(a[0].kind).name+': '+a.slice(-5).map(x=>measureText(x)+' ('+[fmt(x.date,{day:'numeric',month:'numeric'}),x.time,x.context].filter(Boolean).join(' · ')+')').join('; '))}
  {const eaten=days.filter(d=>entry(d)?.meals?.length).length;if(eaten)out.push('','ALIMENTAÇÃO','- Refeições anotadas em '+eaten+(eaten===1?' dia':' dias'))}
  const symptoms=new Map()
  for(const d of days)for(const s of entry(d)?.symptoms||[])symptoms.set(s.name,[...(symptoms.get(s.name)||[]),fmt(d,{day:'numeric',month:'numeric'})+' '+['leve','média','forte'][s.level]])
  if(symptoms.size){out.push('','SINTOMAS');for(const [n,a] of symptoms)out.push('- '+n+': '+a.join('; '))}
  const next=state.tasks.filter(t=>t.visit&&!t.who&&!t.done&&t.date>=day()&&t.ask).sort((a,b)=>a.date.localeCompare(b.date))[0]
  if(next)out.push('','PERGUNTAS',next.ask)
  out.push('','Registros feitos pela própria pessoa no app Unyo.')
  return out.join('\n')
 }
 return {moods,moodColors,moodFace,entry,health,own,write,uid,clock,minutes,sleepGoal,sleepText,movement,meds,mine,cared,whoName,allMeds,often,active,dosesOn,doseOf,snoozed,snooze,SPOTS,spots,spotName,nextSpot,baby,mark,daysLeft,adherence,get KINDS(){return kinds()},kindOf,measures,measureText,cycle,discoveries,symptoms,report}
})()

;(()=>{
 const {panel,line,link,row,short,on,form,change,buttons}=Desk
 const C=Care
 const visitName=x=>(C.whoName(x)?C.whoName(x)+' · ':'')+x.name
 const visits=()=>state.tasks.filter(x=>x.visit).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
 let metric='sleep',metricChosen=false,span=7,month=''
 const chips=(name,list,on,type='checkbox')=>list.map((x,i)=>'<label><input type="'+type+'" name="'+(type==='radio'?name:name+i)+'" value="'+i+'" '+(on(x,i)?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')
 const set=(title,body)=>'<fieldset class="chipset"><legend>'+title+'</legend>'+body+'</fieldset>'
 const area=(title,name,v='',hint='')=>'<label>'+title+'<textarea name="'+name+'" rows="3" maxlength="1500" placeholder="'+esc(hint)+'">'+esc(v)+'</textarea></label>'
 const say=text=>'<p class="fine">'+text+'</p>'
 const fold=(title,body,open=false)=>'<details class="foldy"'+(open?' open':'')+'><summary>'+title+icon('right',15)+'</summary>'+body+'</details>'

 function summary(){
  const e=C.entry(day()),due=C.dosesOn(day()).filter(x=>!x.status).length
  if(due)return due===1?'1 dose pendente':due+' doses pendentes'
  if(e?.sleep!=null&&e?.mood!=null)return 'Sono e humor em dia'
  return 'Um passo por vez'
 }

 // ---------- Hoje
 // Um único convite por vez: o mais importante para este horário.
 function nextStep(doses,visit){
  const now=C.clock(),e=C.entry(day())||{}
  const card=(small,title,body,featured)=>({featured,html:'<section class="workPanel careNext"><small>'+small+'</small><h2>'+title+'</h2>'+body+'</section>'})
  const due=x=>C.snoozed(day(),x.m,x.time)||x.time,dose=doses.find(x=>!x.status&&due(x)<=now)
  const openVisit=()=>card('Consulta hoje'+(visit.time?' às '+visit.time:''),esc(visitName(visit)),buttons(link('visitSheet',state.tasks.indexOf(visit),'Ver consulta')),visit)
  if(dose){const who=C.whoName(dose.m);return card((who?who+' · ':'')+(dose.time<now?'Era às ':'Às ')+dose.time,esc(dose.m.name)+(dose.m.dose?' <span>'+esc(dose.m.dose)+'</span>':''),buttons(link('dose',dose.m.id+'|'+dose.time+'|taken',icon('check',17)+(who?'Dei':'Tomei')),link('snoozeSheet',dose.m.id+'|'+dose.time,icon('clock',17)+'Adiar','soft'),link('dose',dose.m.id+'|'+dose.time+'|skip','Pular','link')))}
  if(visit)return openVisit()
  if(e.sleep==null&&now<'15:00')return card('Bom começo','Como você dormiu?',buttons(link('logSleep',0,'Registrar sono')))
  if(e.mood==null&&(now>='17:00'||e.sleep!=null))return card('Um toque basta','Como você está?',facesRow(null))
  if(!e.water&&C.health().water!==false)return card('Hidratação','Já bebeu água hoje?',buttons(link('sip',0,icon('plus',16)+'Registrar água')))
  const close=DayClose.invite();if(close&&close.d===day())return card(close.label,'Vamos fechar o dia?',buttons(link('dayClose',close.d,'Começar')))
  const next=doses.find(x=>!x.status)
  if(next)return card((C.whoName(next.m)?C.whoName(next.m)+' · ':'')+(C.snoozed(day(),next.m,next.time)?'Adiada para ':'Próxima dose · ')+due(next),esc(next.m.name),buttons(link('section',1,'Ver horários')),next)
  return card('Seu dia','Como está indo?',buttons(link('daySheet',day(),'Ver registros de hoje')))
 }
 const facesRow=chosen=>'<div class="moodStrip">'+C.moods.map((m,i)=>btn('mood',i,C.moodFace(i),chosen===i?'chosen':'',m)).join('')+'</div>'
 // Alimentação ocupa a largura toda: uma linha, sem tabela.
 function foodTile(){
  const n=Food.meals(day()).length,sum=Food.numbers()?Food.kcal(day()):null,goal=Food.target()
  return link('foodOpen',0,'<span class="careTop">'+icon('food',17)+'Alimentação</span><b>'+(sum?localNum(sum)+(goal?' <small>de cerca de '+localNum(goal)+' kcal</small>':' <small>kcal</small>'):n?n+(n===1?' refeição':' refeições'):'O que você comeu?')+'</b>'+(sum&&goal?'<i class="careBar"><u style="width:'+Math.min(100,sum*100/goal)+'%"></u></i>':''),'careTile full').replace('<button ','<button style="--c:#e07a2f" ')
 }
 // Mesmo sem uma meta, a pessoa pode começar pela pesagem ou pelo IMC.
 function weightTile(){
  const h=C.health(),f=h.food||{},last=C.measures('weight').at(-1),kg=last?.v??h.weight
  const bmi=Food.bmi(f,kg),p=bmi&&DayClose.progress()
  const text=f.hide?'Preferências de peso':bmi?localNum(kg)+' kg · IMC '+bmi.display:!kg?'Começar acompanhamento':!f.height||!f.age?'Completar altura e idade':'Acompanhar pesagens'
  const hint=f.hide?'Alterar exibição':bmi?bmi.title:!f.care&&!f.age?'Emagrecimento, ganho ou manutenção':'Ver medidas e histórico'
  return link('careWeight',0,'<span class="careTop">'+icon('scale',17)+'Peso e IMC</span><b>'+esc(text)+'</b><span class="vWeightHint">'+esc(hint)+icon('right',16)+'</span>'+
   (p?'<i class="careBar"><u style="width:'+p.pct+'%"></u></i>':''),'careTile full vWeight')
 }
 on('careWeight',()=>{
  const f=C.health().food||{}
  if(!C.measures('weight').length||!f.age||!f.height||f.hide)return Desk.run('foodGoal')
  measureKind='weight';windowDays=30;mealFilter=''
  Desk.tab===6?Desk.refreshPeriod(0):Desk.select(6)
 })
 function tiles(){
  const e=C.entry(day())||{},h=C.health(),goal=h.goal||2000,move=C.movement(day())
  const tile=(act,v,ic,color,label,value,pct)=>link(act,v,'<span class="careTop">'+icon(ic,17)+label+'</span><b>'+value+'</b><i class="careBar"><u style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></u></i>','careTile').replace('<button ','<button style="--c:'+color+'" ')
  return '<div class="careTiles">'+
   tile('logSleep',0,'moon','#7655e0','Sono',e.sleep!=null?Tracker.dur(e.sleep):'Registrar',e.sleep*100/C.sleepGoal())+
   tile('sip',0,'water','#2184e8','Água',e.water?Setup.liters(e.water):'Registrar',(e.water||0)*100/goal)+
   tile('moodSheet',day(),'heart','#e2557f','Humor',e.mood!=null?C.moods[e.mood]:'Registrar',e.mood!=null?(e.mood+1)*20:0)+
   tile('logMove',0,'activity','#00a680','Movimento',move!=null?move+' min':'Registrar',(move||0)*100/30)+foodTile()+weightTile()+'</div>'
 }
 // Doses avulsas e horários anteriores continuam visíveis após editar a rotina.
 function recordedExtras(d){
  const scheduled=new Set(C.dosesOn(d).map(x=>x.m.id+' '+x.time))
  return Object.entries(state.doses?.[d]||{}).filter(([key])=>!scheduled.has(key)).map(([key,status])=>{
   const [id,time]=key.split(' ')
   return {m:C.allMeds().find(m=>m.id===id),time,status}
  }).filter(x=>x.m)
 }
 const doseRow=(x,d=day())=>'<div class="careDose'+(x.status?' '+x.status:'')+'">'+btn('dose',x.m.id+'|'+x.time+'|'+(x.status==='taken'?'':'taken')+'|'+d,icon('check',17),'careCheck',(x.status==='taken'?'Desmarcar ':'Marcar como tomado: ')+x.m.name)+
  link('doseMenu',x.m.id+'|'+x.time+'|'+d,'<span>'+esc(x.m.name)+'<small>'+esc([C.whoName(x.m),x.time,x.m.dose,x.m.how,x.status==='skip'?'pulado':!x.status&&C.snoozed(d,x.m,x.time)?'adiado para '+C.snoozed(d,x.m,x.time):'',x.status==='taken'?C.spotName(x.m.spots?.find(s=>s.d===d&&s.t===x.time)?.s).toLowerCase():'']
   .filter(Boolean).join(' · '))+'</small></span>','careName')+'</div>'
 // A meta é uma referência pessoal. Dias sem dados não contam como zero.
 function targets(){
  const h=C.health(),days=Array.from({length:7},(_,i)=>shift(day(),i-6)),week=Desk.week(day())
  const rowGoal=(title,action,read,target,format)=>{
   const values=days.map(read),n=values.filter(v=>v!=null).length,hits=values.filter(v=>v!=null&&v>=target).length
   return '<div class="vTarget"><b>'+title+'</b><small>'+format(target)+' por dia</small>'+
    '<div class="vDots" aria-hidden="true">'+values.map(v=>'<i class="'+(v==null?'':v>=target?'met':'logged')+'"></i>').join('')+'</div>'+
    '<span>'+(n?'Meta em '+hits+' de '+n+(n===1?' dia registrado':' dias registrados'):'Sem registros nos últimos 7 dias')+'</span>'+
    btn(action,0,icon('plus',17),'round','Registrar '+title.toLowerCase())+'</div>'
  }
  const training=Desk.modules[0].tool.progress(week).minutes,goal=state.exerciseGoal||150
  const p=DayClose.progress()
  return line('Últimos 7 dias · '+short(days[0])+' a hoje')+
   rowGoal('Água','sip',d=>C.entry(d)?.water,h.goal||2000,Setup.liters)+
   rowGoal('Sono','logSleep',d=>C.entry(d)?.sleep,C.sleepGoal(),Tracker.dur)+
   '<div class="vTarget"><b>Treinos</b><small>'+training+' de '+goal+' min nesta semana</small>'+Desk.meter(training*100/goal)+
   '<span>'+short(week[0])+' a '+short(week[6])+'</span>'+btn('quickWorkout',0,icon('plus',17),'round','Registrar treino')+'</div>'+
   row('foodGoal',0,'Peso e IMC',p?p.text:'Revisar medidas e objetivo')
 }
 on('vGoals',()=>modal('Minhas metas',targets()+link('vGoalEdit',0,'Ajustar metas','action wide'),null,0))
 on('vGoalEdit',()=>{
  const h=C.health()
  form('Ajustar metas',line('Use as referências combinadas com seu profissional de saúde.')+
   field('Água por dia (ml)','waterMl',h.goal||2000,'number','required min="500" max="6000" step="1"')+
   field('Sono por noite (horas)','hours',+C.sleepGoal().toFixed(2),'number','required min="1" max="24" step="any" inputmode="decimal"')+
   field('Treinos por semana (minutos)','training',state.exerciseGoal||150,'number','required min="1" max="10080" step="1"')+
   line('Os horários e lembretes continuam iguais.'),'Salvar metas',d=>{
    const undo=checkpoint(['profile','exerciseGoal'])
    if(change(()=>{Object.assign(C.own(),{goal:+d.waterMl,sleepGoal:+d.hours});state.exerciseGoal=+d.training}))note('Metas atualizadas',undo)
   })
 })
 function highlights(doses){
  const upcoming=visits().filter(x=>!x.done&&x.date>=day()&&x.date<=shift(day(),7))
  const visitsToday=upcoming.filter(x=>x.date===day())
  const visit=visitsToday.find(x=>x.time>=C.clock())||visitsToday[0]
  const priority=nextStep(doses,visit)
  const pending=doses.find(x=>!x.status)
  const soon=(priority.featured===visit?null:visit)||upcoming.find(x=>x!==priority.featured)
  const extra=(soon?row('visitSheet',state.tasks.indexOf(soon),visitName(soon),(soon.date===day()?'Hoje':short(soon.date))+(soon.time?' às '+soon.time:'')):'')+
   (pending&&pending.time>C.clock()&&pending!==priority.featured?row('section',1,(C.whoName(pending.m)?C.whoName(pending.m)+' · ':'')+pending.m.name,'Próxima dose às '+(C.snoozed(day(),pending.m,pending.time)||pending.time)):'')
  return {card:priority.html,extra}
 }
 // Atualize só os compromissos quando o horário mudar, sem remontar os registros.
 function refreshToday(){
  const card=document.querySelector('.workspace[data-id="0"] .careNext')
  if(!card||document.hidden||dlg.open||card.matches(':focus-within,:active')||card.dataset.minute===C.clock())return
  const next=highlights(C.dosesOn(day()))
  const temp=document.createElement('template')
  temp.innerHTML=next.card
  if(card.innerHTML!==temp.content.firstElementChild.innerHTML){
   card.innerHTML=temp.content.firstElementChild.innerHTML
   Continuity.enter(card,0,4,'careNow')
  }
  card.dataset.minute=C.clock()
  const near=document.querySelector('.vAppointments')
  if(near){
   temp.innerHTML=next.extra
   if(temp.innerHTML!==near.innerHTML)near.replaceChildren(temp.content)
  }
 }
 function today(){
  const doses=C.dosesOn(day()),{card,extra}=highlights(doses)
  const b=C.baby(),c=!b&&C.health().cycle?C.cycle():null
  return card+
   '<div class="vShortcuts">'+link('careMore',0,icon('plus',17)+'Registrar','soft')+link('careAreas',0,icon('list',17)+'Ver áreas','soft')+'</div>'+
   '<section class="workPanel careSoon vAppointments">'+extra+'</section>'+
   '<div class="vTodayTitle"><h2>Hoje</h2>'+link('vGoals',0,icon('chart',16)+'Minhas metas','link')+'</div>'+tiles()+
   (doses.length?'<section class="workPanel">'+fold('Remédios <small>'+doses.filter(x=>x.status==='taken').length+' de '+doses.length+'</small>',doses.map(x=>doseRow(x)).join(''))+'</section>':'')+
   (b?'<section class="workPanel careSoon">'+row('section',5,'Gestação · '+b.week+' semanas',b.left>0?'Faltam cerca de '+Math.ceil(b.left/7)+(Math.ceil(b.left/7)===1?' semana':' semanas'):'A data prevista chegou')+'</section>':'')+
   (c?.next?'<section class="workPanel careSoon">'+row('section',5,'Ciclo · dia '+c.dayOf,c.next<day()?'Previsão já passou':'Próxima por volta de '+short(c.next))+'</section>':'')+
   (typeof ViviAI!=='undefined'?ViviAI.todayTrial():'')+habitCard(day())
 }
 on('careArea',v=>{dlg.close();Desk.select(+v)})
 on('careAreas',()=>modal('Áreas da saúde',[
  [1,'Remédios','Doses, horários e estoque'],[3,'Consultas','Agenda, vacinas e resumo para o médico'],
  [6,'Medidas','Peso, pressão, glicose, oxigenação e mais'],[7,'Exames','Adicionar e comparar resultados'],
  [8,'Alimentação','Refeições e metas'],[4,'Treinos','Planejamento e minutos por semana'],
  [5,C.baby()?'Gestação':'Ciclo',C.baby()?'Semanas, pré-natal e sinais de alerta':'Menstruação, sintomas, previsão e gestação'],[2,'Evolução','Histórico e diário']
 ].map(([id,name,hint])=>row('careArea',id,name,hint)).join('')+row('emergency',0,'Ficha de emergência','Alergias e contato de confiança')))
 on('careCycle',()=>{dlg.close();Desk.select(5)})
 on('careMore',()=>{
  const item=(act,v,ic,label)=>btn(act,v,'<i>'+icon(ic,21)+'</i>'+label,'careItem')
  modal('O que você quer registrar?',btn('carePhoto','',icon('camera',19)+'Foto para a Vivi ler','primary wide')+'<div class="careItems">'+
   item('sip',0,'water','Água')+item('meal','','food','Refeição')+item('logSleep',0,'moon','Sono')+
   item('moodSheet',day(),'heart','Humor')+item('quickWorkout','','activity','Treino')+item('symptom',0,'shield','Sintoma')+
   item('measureMenu',0,'pulse','Medidas')+item('historyAdd','','folder','Exame')+item('careCycle',5,C.baby()?'heart':'drop',C.baby()?'Gestação':'Ciclo')+
   item('visit',0,'date','Consulta')+item('med','','pill','Remédio')+item('dayNote',day(),'note','Anotação')+
   '</div>'+row('breathe',0,'Pausa guiada','Um minuto para respirar')+row('setupHealth',0,'Metas e lembretes'))
 })

 // ---------- Humor, com o porquê
 const TAGS=['Trabalho','Família','Amigos','Amor','Descanso','Exercício','Dinheiro','Estudo','Saúde','Lazer','Sono ruim','Estresse']
 function moodSheet(d,preset){
  const x=C.entry(d)||{},chosen=preset??x.mood
  form(d===day()?'Como você está hoje?':fmt(d,{day:'numeric',month:'long'}),
   '<div class="moodStrip pick">'+C.moods.map((m,i)=>'<label title="'+m+'"><input type="radio" name="mood" value="'+i+'" '+(chosen===i?'checked':'')+' required>'+C.moodFace(i)+'<span>'+m+'</span></label>').join('')+'</div>'+
   set('O que influenciou? <small>opcional</small>',chips('t',TAGS,t=>x.tags?.includes(t)))+
   fold('Escrever algo',area('Anotação','note',x.note||'','Só você vê'),!!x.note),'Salvar',data=>{
    const undo=checkpoint(['diary'])
    if(change(()=>{
     const e=C.write(d);e.mood=+data.mood
     const tags=TAGS.filter((_,i)=>data['t'+i]!=null);if(tags.length)e.tags=tags;else delete e.tags
     if(data.note?.trim())e.note=data.note.trim();else delete e.note
    }))note('Humor · '+C.moods[+data.mood],undo)
   })
 }
 on('mood',i=>moodSheet(day(),+i))
 on('moodSheet',d=>moodSheet(d||day()))
 on('dayNote',d=>form('Anotação do dia',area('O que você quer lembrar?','note',C.entry(d)?.note||'','Só você vê'),'Salvar',data=>change(()=>{const e=C.write(d);if(data.note.trim())e.note=data.note.trim();else delete e.note;if(!Object.keys(e).length)delete state.diary[d]},'Anotação salva')))

 // ---------- Movimento rápido
 on('logMove',()=>Desk.run('quickWorkout'))

 // ---------- Medidas
 on('measureMenu',()=>modal('Qual medida?',Object.entries(C.KINDS).map(([k,x])=>row('measure',k,x.name,(a=>a?'Última: '+C.measureText(a):'Ainda sem registro')(C.measures(k).at(-1)))).join('')+row('kindNew','','Criar uma medida','Ex.: ferritina, fluxo expiratório, quadril',icon('plus',18))))
 on('measure',kind=>measureForm(kind))
 function measureForm(kind,current){
  const k=C.KINDS[kind];if(!k)return
  const limits='required inputmode="decimal" min="'+k.min+'" max="'+k.max+'" step="any"'
  form((current?'Editar ':'Registrar ')+k.name.toLowerCase(),
   (k.pair?'<div class="two">'+field('Maior · sistólica','v',current?.v??'','number',limits+' placeholder="120"')+field('Menor · diastólica','v2',current?.v2??'','number',limits+' placeholder="80"')+'</div>'+say('Em mmHg. Para 12 por 8, escreva 120 e 80.'):field(k.name+(k.unit?' em '+k.unit:''),'v',current?.v??'','number',limits))+
   (kind==='glucose'?Desk.option('Momento da medição','context',contexts,Math.max(0,contexts.indexOf(current?.context))):'')+
   '<div class="two">'+field('Data da medição','date',current?.date||day(),'date','required max="'+day()+'"')+
   field('Hora','time',current?.time||C.clock(),'time','required')+'</div>'+
   fold('Adicionar observação',field('Anotação','metricNote',current?.note||'','text','maxlength="100"'),!!current?.note),current?'Salvar alterações':'Salvar medição',d=>{
    if(k.pair&&+d.v2>=+d.v)return warn('O primeiro número deve ser o maior.')
    if(d.date>day()||d.date===day()&&d.time>C.clock())return warn('A medição precisa ser de agora ou de um horário anterior.')
    const undo=checkpoint(['measures','profile'])
    if(change(()=>{
     const item={id:current?.id||C.uid(),kind,note:d.metricNote?.trim()||undefined,context:kind==='glucose'&&+d.context?contexts[+d.context]:undefined,v:+d.v,...(k.pair?{v2:+d.v2}:{}),date:d.date,time:d.time}
     if(current)Object.assign(current,item)
     else (state.measures??=[]).push(item)
     if(kind==='weight')C.own().weight=C.measures('weight').at(-1).v
     measureKind=kind;mealFilter='';windowDays=30
    })){note((current?'Atualizado':'Salvo')+' · '+measuredAt(d),undo);if(kind==='pressure'&&d.date===day())ViviMais.later(()=>ViviMais.pressure(+d.v,+d.v2))}
   },current?link('measureDrop',current.id,'Excluir registro','danger wide'):C.measures(kind).length?link('measureList',kind,'Ver registros','link wide'):'')
 }
 on('measureList',kind=>modal(C.KINDS[kind].name,C.measures(kind).slice().reverse().map(x=>row('measureReview',x.id,C.measureText(x),[measuredAt(x),x.context,x.note].filter(Boolean).join(' · '))).join('')))
 on('measureDrop',id=>{
  const x=state.measures.find(item=>String(item.id)===String(id))
  if(!x)return
  const undo=checkpoint(['measures','profile'])
  if(change(()=>{
   state.measures=state.measures.filter(item=>item!==x)
   if(x.kind==='weight'&&C.health().weight===x.v){
    const last=C.measures('weight').at(-1)
    if(last)C.own().weight=last.v
    else delete C.own().weight
   }
  }))note('Medida excluída',undo)
 })

 // ---------- Sintomas
 const SYMPTOMS=['Dor de cabeça','Enxaqueca','Febre','Tosse','Garganta','Enjoo','Dor de barriga','Dor nas costas','Cansaço','Tontura','Alergia','Ansiedade']
 const urgent=/dor (?:forte )?no peito|falta de ar|desmai|convuls|paralis|rosto torto|fala enrolada|sangramento intenso/
 const LEVELS=['Leve','Média','Forte']
 on('symptom',v=>{
  const [from,index]=String(v||'').includes('|')?v.split('|'):['',''],saved=from?C.entry(from)?.symptoms?.[index]:null
  if(from&&!saved)return warn('O registro mudou. Abra de novo.')
  // Os que a pessoa mais registra vêm primeiro.
  const usual=C.symptoms(90).map(s=>s.name).slice(0,4),names=[...new Set([...usual,...SYMPTOMS])].slice(0,14),known=saved?names.indexOf(saved.name):-1
  form(saved?'Corrigir sintoma':'O que você sentiu?',set('Escolha um',chips('pick',names,(_,i)=>i===known,'radio'))+field('Ou escreva','other',saved&&known<0?saved.name:'','text','maxlength="60"')+
  set('Intensidade',chips('level',LEVELS,(_,i)=>i===(saved?.level??1),'radio'))+
  fold('Outro dia ou horário','<div class="two">'+field('Dia','date',from||day(),'date','required max="'+day()+'"')+field('Hora','time',saved?.time||C.clock(),'time','required')+'</div>'),'Salvar',d=>{
   const name=d.other.trim()||names[d.pick];if(!name)return warn('Escolha ou escreva um sintoma.')
   if(d.date>day()||d.date===day()&&d.time>C.clock())return warn('Escolha um horário que já passou.')
   const undo=checkpoint(['diary'])
   if(!change(()=>{
    if(saved)dropSymptom(from,index)
    const e=C.write(d.date);(e.symptoms??=[]).push({name,level:+d.level,time:d.time})
   }))return
   if(urgent.test(Desk.plain(name)))modal('Isso pode ser urgente','<p>'+esc(name)+' pode precisar de atendimento agora. A Unyo não faz diagnóstico.</p><a class="primary wide careCall" href="tel:192">Ligar para o SAMU 192</a>')
   else if(!ViviMais.warnBaby(name,+d.level,d.date))note('Sintoma salvo',undo)
  },saved?link('symptomDrop',v,'Excluir sintoma','danger wide'):'')
 })
 function dropSymptom(d,i){const e=C.write(d);e.symptoms.splice(+i,1);if(!e.symptoms.length)delete e.symptoms}
 on('symptomDrop',v=>{const [d,i]=v.split('|');if(!C.entry(d)?.symptoms?.[i])return;const undo=checkpoint(['diary']);if(change(()=>{dropSymptom(d,i);if(!Object.keys(C.entry(d)).length)delete state.diary[d]}))note('Sintoma excluído',undo)})
 on('symptomList',name=>{
  const rows=Object.keys(state.diary||{}).filter(d=>d<=day()).sort().reverse().flatMap(d=>(state.diary[d].symptoms||[]).map((s,i)=>({d,s,i}))).filter(x=>!name||String(x.s.name).trim().toLowerCase()===name.trim().toLowerCase()).slice(0,60)
  modal(name?esc(name):'Sintomas',rows.map(({d,s,i})=>row('symptom',d+'|'+i,name?fmt(d,{weekday:'short',day:'numeric',month:'short'}):s.name,[name?'':short(d),s.time,LEVELS[s.level]?.toLowerCase()].filter(Boolean).join(' · '),icon('edit',16))).join('')||line('Nenhum sintoma anotado.'))
 })
 function symptomPanel(){
  const list=C.symptoms(30)
  return panel('Sintomas',list.length?line('Dias em que cada um apareceu nos últimos 30.')+list.slice(0,6).map(s=>row('symptomList',s.name,s.name,s.n+(s.n===1?' dia':' dias')+(s.strong?', '+s.strong+(s.strong===1?' vez forte':' vezes forte'):'')+', último em '+short(s.last))).join(''):line('Anote o que sentir, mesmo que pareça pequeno. Com alguns dias, dá para ver o que costuma vir junto.'),link('symptom',0,'Anotar','soft'))
 }

 // ---------- Respirar: um minuto
 on('breathe',()=>{
  modal('Pausa para respirar',line('Tire um minuto para desacelerar. Inspire por 4 segundos enquanto o círculo cresce e solte o ar por 6 enquanto ele diminui. Siga seu ritmo e pare se sentir desconforto.')+
   '<div class="breathe waiting"><i></i><b aria-live="polite">1 minuto</b><small>6 respirações</small></div>'+
   '<button type="button" id="airStart" class="action wide">Começar</button>',null,0)
  const box=$('.breathe'),word=box.querySelector('b'),left=box.querySelector('small'),control=$('#airStart')
  control.onclick=()=>{
   if(box.classList.contains('done'))box.classList.remove('done')
   else if(!box.classList.contains('waiting'))return dlg.close()
   box.classList.remove('waiting')
   control.textContent='Parar'
   const start=performance.now()
   const tick=()=>{
    if(!box.isConnected||!dlg.open)return clearInterval(timer)
    const s=(performance.now()-start)/1000
    if(s>=60){clearInterval(timer);box.classList.add('done');word.textContent='Pausa feita';left.textContent='1 minuto';control.textContent='Repetir';return}
    const text=s%10<4?'Inspire':'Solte o ar'
    if(word.textContent!==text)word.textContent=text
    left.textContent=Math.ceil((s%10<4?4:10)-s%10)+' s · '+(1+Math.floor(s/10))+' de 6'
   }
   const timer=setInterval(tick,150)
   tick()
  }
 })

 // ---------- Ciclo
 on('cycleSheet',()=>{
  if(!C.health().cycle)return modal('Ciclo menstrual','<p>Marque os dias de menstruação e a Vivi estima a próxima. Só você vê.</p>'+btn('cycleOn',1,'Ligar acompanhamento','primary wide'))
  const c=C.cycle(),flow=C.entry(day())?.flow||0
  form('Ciclo menstrual',(c.last?'<div class="careBig"><b>Dia '+c.dayOf+'</b><span>'+(!c.next?'Sem previsão por enquanto':c.next<day()?'A previsão era '+short(c.next):'Próxima por volta de '+short(c.next))+'</span></div>':'')+
   set('Fluxo de hoje',chips('flow',['Sem fluxo','Leve','Médio','Intenso','Sem intensidade informada'],(_,i)=>i===flow,'radio'))+
   fold('Marcar outro dia',field('Dia','date',day(),'date','required max="'+day()+'"'))+
   say((c.measured?'Seu ciclo médio é de '+c.length+' dias.':'Por enquanto a conta usa 28 dias. Ela se ajusta com seus registros.')+' É uma estimativa: não serve para evitar gravidez.'),'Salvar',d=>change(()=>{
    const e=C.write(d.date);if(+d.flow)e.flow=+d.flow;else delete e.flow
    if(!Object.keys(e).length)delete state.diary[d.date]
   },'Ciclo atualizado'),btn('cycleOn',0,'Desligar e esconder','link wide'))
 })
 on('cycleOn',v=>{if(change(()=>{C.own().cycle=!!+v})&&+v&&Desk.tab!==5)Desk.run('cycleSheet')})

 // ---------- Ficha de emergência
 on('emergency',()=>{
  const c=C.health().card
  if(!c)return Desk.run('emergencyEdit')
  const item=(k,v)=>v?'<div class="careLine tall"><span>'+k+'</span><b>'+esc(v)+'</b></div>':''
  const list=C.mine().filter(m=>!m.paused&&(!m.end||m.end>=day())).map(m=>[m.name,m.dose].filter(Boolean).join(' ')).join(', ')
  const tel=(c.phone||'').replace(/[^\d+]/g,'')
  modal('Ficha de emergência','<div class="careCard"><h3>'+esc(state.name||'')+'</h3>'+item('Tipo sanguíneo',c.blood)+item('Alergias',c.allergies)+item('Condições',c.conditions)+item('Gestação',C.baby()?C.baby().week+' semanas':'')+item('Remédios',list)+item('Avisar',c.contact)+'</div>'+
   (tel?'<a class="primary wide careCall" href="tel:'+tel+'">Ligar para '+esc(c.contact||'o contato')+'</a>':'')+'<a class="soft wide careCall" href="tel:192">SAMU 192</a>'+btn('emergencyEdit',0,'Editar ficha','link wide'))
 })
 on('emergencyEdit',()=>{
  const c=C.health().card||{},types=['Não sei','A+','A-','B+','B-','AB+','AB-','O+','O-']
  form('Ficha de emergência',say('Para mostrar a quem for ajudar você. Preencha só o que souber.')+field('Alergias','allergies',c.allergies||'','text','maxlength="200" placeholder="Ex.: dipirona, amendoim"')+field('Condições de saúde','conditions',c.conditions||'','text','maxlength="200" placeholder="Ex.: asma, diabetes"')+
   Desk.option('Tipo sanguíneo','blood',types,Math.max(0,types.indexOf(c.blood)))+'<div class="two">'+field('Quem avisar','contact',c.contact||'','text','maxlength="60"')+field('Telefone','phone',c.phone||'','tel','maxlength="24"')+'</div>','Salvar ficha',d=>change(()=>{
    C.own().card={allergies:d.allergies.trim(),conditions:d.conditions.trim(),blood:+d.blood?types[d.blood]:'',contact:d.contact.trim(),phone:d.phone.trim()}
   },'Ficha salva'))
 })

 // ---------- Remédios
 let whose=''
 on('careWho',v=>{whose=v||'';Desk.refreshPeriod(0)})
 // Para quem é a foto: o que está marcado no formulário ou, na tela de Remédios, a pessoa escolhida no topo.
 C.photoWho=()=>{
  const f=dlg.open&&dlg.querySelector('form'),r=f?f.elements.who?.value:null
  if(r==='new'){const n=f.elements.whoName?.value.trim();if(!n)return undefined;const id=ViviMais.addPerson(n);save();return id}
  if(r!=null)return r
  return Desk.index===0&&Desk.tab===1&&whose?whose==='me'?'':whose:undefined
 }
 function medicines(){
  const everyone=C.meds(),people=C.cared()
  if(whose&&whose!=='me'&&!people.some(p=>p.id===whose))whose=''
  const list=everyone.filter(m=>!whose||(m.who||'me')===whose),belongs=x=>!whose||(x.m.who||'me')===whose
  const tabs=people.length?'<div class="carePick whoPick" role="group" aria-label="De quem">'+[['','Todos'],['me','Eu'],...people.map(p=>[p.id,p.name])].map(([k,n])=>btn('careWho',k,esc(n),k===whose?'on':'')).join('')+'</div>':''
  if(everyone.length&&!list.length)return tabs+panel(whose==='me'?'Nenhum remédio seu':C.whoName({who:whose})+' · nenhum remédio',line('Cadastre como está na receita. Cada pessoa tem os próprios horários e estoque.')+buttons(link('med','',icon('plus',17)+'Adicionar remédio')))+'<section class="workPanel">'+row('people',0,'Pessoas de quem cuido',people.map(p=>p.name).join(', '))+'</section>'
  if(!list.length)return '<section class="workPanel careEmpty">'+icon('pill',34)+'<h2>Qual remédio você toma?</h2><p>Informe o nome e os horários da receita para acompanhar as doses.</p>'+buttons(link('med','',icon('plus',17)+'Adicionar remédio','action'),btn('carePhoto','receita',icon('camera',17)+'Foto da receita','soft'))+'</section>'+'<section class="workPanel">'+row('people',0,'Cuido de outra pessoa','Pais, filhos ou pets, cada um com seus horários')+'</section>'
  const doses=C.dosesOn(day()).filter(belongs),free=list.filter(m=>C.active(m,day())&&!m.times?.length)
  const low=list.filter(m=>!m.paused&&(!m.end||m.end>=day())&&C.daysLeft(m)!=null&&C.daysLeft(m)<=5&&!state.tasks.some(t=>t.med===m.id&&!t.done))
  const logged=recordedExtras(day()).filter(belongs)
  const week=C.adherence(Array.from({length:7},(_,i)=>shift(day(),i-6)),m=>list.includes(m))
  return tabs+low.map(m=>{const n=C.daysLeft(m);return '<section class="workPanel careLow"><h2>'+esc(m.name)+(m.stock===0?' · sem estoque':n<1?' · menos de um dia de estoque':n===1?' · estoque para cerca de 1 dia':' · estoque para cerca de '+n+' dias')+'</h2>'+buttons(link('refill',m.id,'Lembrar de comprar'),link('restock',m.id,'Já comprei','soft'))+'</section>'}).join('')+
   panel('Doses de hoje',([...doses,...logged].sort((a,b)=>a.time.localeCompare(b.time)).map(x=>doseRow(x)).join('')||line(free.length?'Nenhum horário fixo hoje.':'Nenhum remédio hoje.'))+
    free.map(m=>'<div class="careDose">'+btn('medNow',m.id,icon('plus',17),'careCheck','Registrar dose de '+m.name)+link('med',m.id,'<span>'+esc(m.name)+'<small>'+esc([C.whoName(m),m.dose,'quando precisar'].filter(Boolean).join(' · '))+'</small></span>','careName')+'</div>').join('')+
    (week.due>=3&&(whose||!people.length)?line('Últimos 7 dias: '+week.taken+' de '+week.due+' doses.'):''))+
   panel(whose&&whose!=='me'?'Remédios · '+C.whoName({who:whose}):people.length?'Todos os remédios':'Meus remédios',list.map(m=>row('med',m.id,m.name,[whose?'':C.whoName(m),m.paused?'Pausado':m.end&&m.end<day()?'Terminou':C.often(m).replace(/^q/,'Q'),C.daysLeft(m)!=null?'estoque: '+localNum(m.stock):''].filter(Boolean).join(' · '))).join(''),link('med','','Novo','soft'))+
   '<section class="workPanel">'+row('medHistory',0,'Histórico das doses','Quanto de cada remédio foi marcado em 30 dias')+(list.filter(m=>!m.paused).length>1?row('pharmacist',whose==='me'?'':whose,'Lista para o farmacêutico','Mostre antes de somar um remédio novo'):'')+(typeof CareBuddy!=='undefined'?CareBuddy.row():'')+row('people',0,'Pessoas de quem cuido',people.length?people.map(p=>p.name).join(', '):'Pais, filhos ou pets, cada um com seus horários')+'</section>'+
   '<p class="careFoot">Os avisos ajudam, mas podem atrasar ou falhar. Siga sempre a sua receita.</p>'
 }
 const TIMES={0:[],1:['08:00'],2:['08:00','20:00'],3:['08:00','14:00','20:00'],4:['08:00','12:00','16:00','20:00']}
 on('med',id=>{
  const saved=C.meds().find(x=>x.id===id),draft=saved?null:C.medDraft;C.medDraft=null
  const m=saved||draft,count=m?m.times?.length||0:1,slots=Array.from({length:Math.max(6,count)},(_,i)=>i),week=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
  form(saved?'Editar remédio':'Novo remédio','<fieldset data-stage="Remédio" data-entry="0">'+field('Qual é o remédio?','name',m?.name||'','text','required maxlength="60" placeholder="Como está na caixa"')+field('Dose da receita · opcional','dose',m?.dose||'','text','maxlength="60" placeholder="Ex.: 1 comprimido de 50 mg"')+
   field('Como tomar · opcional','how',m?.how||'','text','maxlength="60" list="howTake" placeholder="Ex.: em jejum"')+'<datalist id="howTake"><option value="em jejum"><option value="com comida"><option value="depois de comer"><option value="antes de dormir"></datalist>'+
   (C.cared().length?whoSet(m):'')+
   (m?'':btn('carePhoto','receita',icon('camera',17)+'Ler da caixa ou da receita','soft wide'))+
   '</fieldset><fieldset data-stage="Rotina"><p class="medReview"></p>'+
   set('Horários por dia',[...slots.map(i=>i+1),0].map(n=>'<label><input type="radio" name="count" value="'+n+'" '+(n===count?'checked':'')+'><span>'+(n||'Quando precisar')+'</span></label>').join(''))+
   set('Ou de quanto em quanto tempo <small>a partir da 1ª dose</small>',[4,6,8,12].map(h=>'<label><input type="radio" name="gap" value="'+h+'"><span>'+h+' em '+h+' h</span></label>').join(''))+
   say('Confira os horários com a receita antes de salvar.')+'<div class="medTimes">'+slots.map(i=>'<div'+(i<count?'':' hidden')+'>'+field((i+1)+'ª dose','time'+i,m?.times?.[i]||'','time','required')+'</div>').join('')+'</div>'+
   fold('Dias, estoque e duração',set('Só em alguns dias',chips('d',week,(_,i)=>m?.days?.includes(i)))+field('Ou a cada quantos dias · opcional','every',m?.every||'','number','min="2" max="90" step="1" placeholder="Ex.: 2 para dia sim, dia não"')+field('Primeiro dia','start',m?.start||day(),'date','required')+'<div class="two">'+field('Quantos você tem','stock',m?.stock??'','number','min="0" max="9999" step="any" inputmode="decimal"')+field('Usa por dose','per',m?.per||1,'number','min="0.25" max="20" step="any" inputmode="decimal"')+'</div>'+field('Tomar até · opcional','end',m?.end||'','date')+(saved?Desk.check('paused','Pausar este remédio',!!m.paused):''))+
   fold(C.cared().length?'É injeção?':'Para outra pessoa ou injeção',(C.cared().length?'':whoSet(m))+set('Se for injeção, onde a receita permite aplicar',chips('sp',C.SPOTS.map(x=>x[1]),(_,i)=>m?.sites?.includes(C.SPOTS[i][0])))+say('A Vivi guarda o último lugar e sugere o próximo, para a pele descansar.'),!!m?.sites?.length)+'</fieldset>',saved?'Salvar alterações':'Adicionar remédio',d=>{
    if(!d.name.trim())return warn('Informe o nome do remédio.')
    if(d.who==='new'&&!d.whoName?.trim())return warn('Escreva o nome da pessoa.')
    const n=+d.count,times=slots.slice(0,n).map(i=>d['time'+i]).filter(Boolean).sort()
    if(new Set(times).size<n)return warn('Escolha horários diferentes.')
    const days=week.map((_,i)=>i).filter(i=>d['d'+i]!=null)
    const next={...m,id:m?.id||C.uid(),name:d.name.trim(),dose:d.dose.trim(),times,start:d.start||m?.start||day()}
    if(d.how?.trim())next.how=d.how.trim();else delete next.how
    if(+d.every>1&&days.length&&days.length<7)return warn('Escolha os dias da semana ou a cada quantos dias, não os dois.')
    if(+d.every>1)next.every=Math.round(+d.every);else delete next.every
    if(d.end&&d.end<next.start)return warn('A data final precisa vir depois do primeiro dia.')
    if(days.length&&days.length<7)next.days=days;else delete next.days
    if(d.stock!=='')next.stock=+d.stock;else delete next.stock
    if(+d.per&&+d.per!==1)next.per=+d.per;else delete next.per
    if(d.end)next.end=d.end;else delete next.end
    if(d.paused)next.paused=true;else delete next.paused
    const sites=C.SPOTS.filter((_,i)=>d['sp'+i]!=null).map(x=>x[0]);if(sites.length)next.sites=sites;else delete next.sites
    if(d.who&&d.who!=='new')next.who=d.who;else delete next.who
    if(saved&&(saved.start!==next.start||saved.end!==next.end||saved.times.join()!==times.join())){delete next.first;delete next.wrap}
    const upcoming=times.length&&Array.from({length:91},(_,i)=>shift(day(),i)).find(x=>C.active(next,x))
    if(change(()=>{if(d.who==='new')next.who=ViviMais.addPerson(d.whoName);state.meds??=[];if(saved)state.meds[state.meds.indexOf(saved)]=next;else state.meds.push(next)},upcoming&&upcoming>day()?'Salvo. Próxima dose em '+short(upcoming):'Remédio salvo')&&!allergyAlert(next)&&!saved&&times.length)remindNudge()
   },saved?link('medDrop',m.id,'Excluir remédio','danger'):'')
  const f=dlg.querySelector('form')
  const review=()=>{f.querySelector('.medReview').textContent=[f.elements.namedItem('name').value.trim(),f.elements.dose.value.trim()].filter(Boolean).join(' · ')}
  f.addEventListener('input',review);review()
  const touched=new Set()
  f.addEventListener('change',e=>{
   if(e.target.name==='gap'||e.target.name==='time0'&&f.elements.gap?.value){
    const gap=+f.elements.gap.value,n=24/gap,first=C.minutes(f.elements.time0.value||'08:00')
    const pick=f.querySelector('[name=count][value="'+n+'"]');if(pick){pick.checked=true;showTimes(n)}
    for(let i=0;i<n;i++){const t=(first+i*gap*60)%1440,input=f.elements['time'+i];input.value=pad(Math.floor(t/60))+':'+pad(t%60);input.dispatchEvent(new Event('input',{bubbles:true}));touched.add(input.name)}
    return
   }
   if(e.target.name?.startsWith('time')){touched.add(e.target.name);return f.querySelectorAll('[name=gap]').forEach(x=>{x.checked=false})}
   if(e.target.name!=='count')return
   f.querySelectorAll('[name=gap]').forEach(x=>{x.checked=false})
   showTimes(+e.target.value)
  })
  function showTimes(n){
   dlg.querySelectorAll('.medTimes>div').forEach((box,i)=>{
    box.hidden=i>=n
    const input=box.querySelector('input');input.disabled=i>=n
    if(i<n&&!m&&!touched.has(input.name)){input.value=TIMES[n]?.[i]||'';input.dispatchEvent(new Event('input',{bubbles:true}))}
   })
  }
  dlg.querySelectorAll('.medTimes>div').forEach((box,i)=>{box.querySelector('input').disabled=i>=count;if(!m&&i<count){const input=box.querySelector('input');input.value=TIMES[count][i];input.dispatchEvent(new Event('input',{bubbles:true}))}})
 })
 function whoSet(m){
  const now=m?m.who||'':whose==='me'?'':whose
  return set('Para quem é?',[['','Eu'],...C.cared().map(p=>[p.id,p.name]),['new','Outra pessoa']].map(([v,n])=>'<label><input type="radio" name="who" value="'+esc(v)+'" '+(v===now?'checked':'')+'><span>'+esc(n)+'</span></label>').join(''))+'<div class="whoNew" hidden>'+field('Nome da pessoa ou do pet','whoName','','text','maxlength="30"')+'</div>'
 }
 document.addEventListener('change',e=>{if(e.target.name==='who'){const box=dlg.querySelector('.whoNew');if(box){box.hidden=e.target.value!=='new';if(!box.hidden)box.querySelector('input').focus()}}})
 // Compara só o nome com as alergias da ficha. Não é checagem de interação.
 function allergyAlert(m){
  if(m.who)return false
  const words=Desk.plain(C.health().card?.allergies||'').split(/[^a-z0-9]+/).filter(w=>w.length>3),hit=words.find(w=>Desk.plain(m.name).includes(w))
  if(!hit)return false
  setTimeout(()=>modal('Confira antes de tomar','<p>Sua ficha diz que você tem alergia a <b>'+esc(hit)+'</b>, e este remédio é <b>'+esc(m.name)+'</b>. Fale com seu médico ou farmacêutico.</p>'+btn('close',0,'Entendi','primary wide')),420)
  return true
 }
 // Sem conta ou sem permissão, o aviso não chega com o app fechado: melhor dizer na hora.
 function remindNudge(){
  if(typeof Notification!=='undefined'&&Notification.permission==='granted'&&user)return
  setTimeout(()=>{if(!dlg.open)modal('Quer ser avisado na hora?','<p>Ligue os lembretes para a Vivi avisar mesmo com o app fechado.</p>'+(user?btn('careRemind',0,'Ligar lembretes','primary wide'):btn('access','login','Entrar na conta','primary wide'))+btn('close',0,'Agora não','link wide'))},420)
 }
 on('careRemind',()=>reminders())
 on('medHistory',()=>{
  const days=Array.from({length:30},(_,i)=>shift(day(),-i)),list=C.meds().filter(m=>m.times?.length).map(m=>({m,a:C.adherence(days,m)})).filter(x=>x.a.due)
  const due=list.reduce((n,x)=>n+x.a.due,0),taken=list.reduce((n,x)=>n+x.a.taken,0)
  ViviAI.sheet('Histórico das doses',(due?ViviAI.hero('Últimos 30 dias',taken+' de '+due,taken===1?'dose marcada como tomada':'doses marcadas como tomadas',Desk.meter(taken*100/due)):'')+(list.map(({m,a})=>'<div class="vTarget"><b>'+esc(m.name+(C.whoName(m)?' · '+C.whoName(m):''))+'</b><small>'+a.taken+' de '+a.due+' doses marcadas como tomadas</small>'+Desk.meter(a.taken*100/a.due)+'</div>').join('')||line('Ainda não há doses para mostrar.'))+btn('section',2,'Ver dia a dia no calendário','soft wide')+'<p class="careFoot">Dose sem marcação aparece como não marcada, mesmo que você tenha tomado.</p>')
 })
 // Checar interação exige um profissional: o app só monta a lista completa.
 on('pharmacist',who=>{
  const name=who&&+who!==0?C.whoName({who}):'',c=name?{}:C.health().card||{},list=C.meds().filter(m=>(name?m.who===who:!m.who)&&!m.paused&&(!m.end||m.end>=day()))
  const text=[name?'Remédios · '+name:'Remédios que eu uso','',...list.map(m=>'- '+[m.name,m.dose,C.often(m),m.how].filter(Boolean).join(' · ')),...(c.allergies?['','Alergias: '+c.allergies]:[]),...(c.conditions?['Condições: '+c.conditions]:[]),'','Algum deles não combina com outro, com comida ou com álcool?'].join('\n')
  ViviAI.sheet('Lista para o farmacêutico','<pre class="careReport">'+esc(text)+'</pre>'+say('A Unyo não confere interações entre remédios. Mostre esta lista na farmácia ou na consulta.')+buttons(navigator.share?btn('doctorShare',0,'Compartilhar','action'):'',btn('doctorCopy',0,'Copiar texto','soft')),null,0)
 })
 on('medDrop',id=>Desk.remove('Excluir remédio?','Ele sai da lista e os avisos param. As doses que você já marcou continuam no histórico.',()=>{
  const used=Object.values(state.doses||{}).some(list=>Object.keys(list).some(k=>k.startsWith(id+' ')))
  if(used)Object.assign(state.meds.find(m=>m.id===id)||{},{archived:true,paused:true})
  else state.meds=state.meds.filter(m=>m.id!==id)
 }))
 on('dose',v=>{
  const [id,time,status,d=day(),spot]=v.split('|'),m=C.meds().find(x=>x.id===id)
  // Injeção pergunta o lugar antes de marcar. “-” marca sem anotar.
  if(status==='taken'&&m?.sites?.length&&!spot)return Desk.run('spotSheet',[id,time,d].join('|'))
  const undo=checkpoint(['meds','doses','snoozes'])
  if(!change(()=>C.mark(d,id,time,status,spot)))return
  note(status==='taken'?'Marcado como tomado'+(spot&&spot!=='-'?' · '+C.spotName(spot).toLowerCase():''):status==='skip'?'Dose pulada':'Desmarcado',undo)
  if(status!=='taken')return
  // O selo assenta na linha. A última dose do dia ganha a comemoração.
  const b=[...main.querySelectorAll('.careDose [data-act=dose]')].find(b=>b.dataset.v.startsWith(id+'|'+time+'|'))
  b?.closest('.careDose').classList.add('justChecked')
  const all=C.dosesOn(d).filter(x=>(x.m.who||'')===(m?.who||''));if(b&&d===day()&&all.length>1&&all.every(x=>x.status==='taken'))celebrate(b)
 })
 on('doseMenu',v=>{
  const [id,time,d]=v.split('|'),m=C.meds().find(x=>x.id===id);if(!m)return
  const status=C.doseOf(d,m,time),opt=(s,label,cls)=>status===s?'':btn('dose',[id,time,s,d].join('|'),label,cls)
  modal(esc(m.name),'<p>'+esc([C.whoName(m),time,m.dose].filter(Boolean).join(' · '))+'</p>'+opt('taken','Tomei','primary wide')+(status||d!==day()?'':btn('snoozeSheet',id+'|'+time,icon('clock',17)+(C.snoozed(d,m,time)?'Adiada para '+C.snoozed(d,m,time)+'. Mudar':'Adiar'),'soft wide'))+opt('skip','Pular desta vez','soft wide')+(status?btn('dose',[id,time,'',d].join('|'),'Desmarcar','soft wide'):'')+btn('med',id,'Editar remédio','link wide'))
 })
 on('medNow',id=>{
  const time=C.clock(),m=C.meds().find(x=>x.id===id),undo=checkpoint(['meds','doses','snoozes']);if(!m)return
  if(C.doseOf(day(),m,time))return note('Já marcado neste minuto.')
  if(m.sites?.length)return Desk.run('spotSheet',[id,time,day()].join('|'))
  if(change(()=>C.mark(day(),id,time,'taken')))note(m.name+' às '+time,undo)
 })
 on('restock',id=>{const m=C.meds().find(x=>x.id===id);if(m)form('Comprei '+esc(m.name),field('Quantos vieram','n','','number','required min="1" max="9999" inputmode="decimal"'),'Somar ao estoque',d=>change(()=>{m.stock=(m.stock||0)+ +d.n},'Estoque atualizado'))})
 // Remédio acabando vira tarefa do Lume e, se a pessoa quiser, previsão de gasto do Nico.
 on('refill',id=>{
  const m=C.meds().find(x=>x.id===id);if(!m)return
  const by=shift(day(),Math.max(0,C.daysLeft(m)-1))
  form('Lembrar de comprar',Desk.dateField('Comprar até',by)+field('Quanto deve custar em reais · opcional','amount','','text','inputmode="decimal" placeholder="0,00"')+say('O Lume coloca na sua rotina. Com o valor, o Nico já prevê o gasto.'),'Adicionar',d=>{
   const amount=amountOf(d.amount);if(d.amount&&!amount)return warn('Confira o valor ou deixe vazio.')
   change(()=>{
    const bill=amount?C.uid():null
    state.tasks.push({name:'Comprar '+m.name,date:d.date,time:'',done:false,agent:2,med:m.id,...(bill?{forecast:bill}:{})})
    if(bill)(state.bills??=[]).push({id:bill,amount,date:d.date,name:m.name,category:'Saúde'})
   },'Na sua rotina de '+short(d.date))
  })
 })

 // ---------- Evolução: uma medida por vez, com uma frase
 const METRICS={
  sleep:{name:'Sono',color:'#7655e0',get:d=>C.entry(d)?.sleep,say:v=>Tracker.dur(v)+' por noite',diff:v=>Tracker.dur(Math.abs(v)).replace(/^0 h (?=\d)/,''),min:.25},
  mood:{name:'Humor',color:'#ef9a2c',get:d=>C.entry(d)?.mood==null?null:C.entry(d).mood+1,say:v=>localNum(+v.toFixed(1))+' de 5 em média',diff:v=>localNum(+Math.abs(v).toFixed(1))+' ponto',min:.3,max:5},
  water:{name:'Água',color:'#2184e8',get:d=>C.entry(d)?.water,say:v=>Setup.liters(v)+' por dia',diff:v=>Setup.liters(Math.abs(v)),min:100},
  move:{name:'Movimento',color:'#00a680',get:C.movement,say:v=>Math.round(v)+' min nos dias marcados',diff:v=>Math.round(Math.abs(v))+' min',min:3},
  food:{name:'Calorias',color:'#e07a2f',get:d=>Food.kcal(d),say:v=>'cerca de '+localNum(Math.round(v/10)*10)+' por dia',diff:v=>localNum(Math.round(Math.abs(v)))+' kcal',min:60}
 }
 const nums=a=>a.filter(n=>n!=null)
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
 function bars(m){
  const all=Array.from({length:span},(_,i)=>shift(day(),i-span+1)),size=span===90?7:1,groups=[]
  for(let i=all.length;i>0;i-=size)groups.unshift(all.slice(Math.max(0,i-size),i))
  const vals=groups.map(g=>{const a=nums(g.map(m.get));return a.length?mean(a):null}),top=m.max||Math.max(1,...nums(vals))
  return '<div class="careChart n'+span+'" style="--bar:'+m.color+'" role="img" aria-label="'+m.name+' nos últimos '+span+' dias">'+vals.map((v,i)=>'<div title="'+short(groups[i][0])+'"><span><i style="height:'+(v==null?0:Math.max(4,v*100/top))+'%"></i></span>'+(span===7?'<small>'+fmt(groups[i][0],{weekday:'short'}).slice(0,3)+'</small>':'')+'</div>').join('')+'</div>'+
   (span===7?'':'<div class="careAxis"><span>'+short(all[0])+'</span><span>'+(span===90?'média por semana':'')+'</span><span>hoje</span></div>')
 }
 // Uma média por dia evita que várias pesagens em um dia dominem a comparação.
 function weightWeeks(){
  const f=C.health().food||{}
  if(!Food.numbers()||f.care||!Food.bmi(f,C.measures('weight').at(-1)?.v))return ''
  const readings=new Map(C.measures('weight').map(x=>[x.date,+x.v]))
  const periods=[7,0].map(offset=>{
   const end=shift(day(),-offset),start=shift(end,-6)
   const a=Array.from({length:7},(_,j)=>readings.get(shift(start,j))).filter(Number.isFinite)
   return {start,end,n:a.length,avg:mean(a)}
  })
  if(periods.some(x=>x.n<2))return ''
  const delta=+(periods[1].avg-periods[0].avg).toFixed(1)
  return '<section class="workPanel vAverages"><h2>Média de peso</h2>'+
   periods.map(x=>'<div class="vCount"><span>'+short(x.start)+' a '+short(x.end)+'<small>'+x.n+' dias com registro</small></span><b>'+localNum(+x.avg.toFixed(1))+' kg</b></div>').join('')+
   line((delta?(delta>0?'+':'')+localNum(delta)+' kg em relação à semana anterior.':'Médias iguais na primeira casa decimal.')+' Usamos a última pesagem de cada dia.')+'</section>'
 }
 function goal(){
  const f=C.health().food||{},kg=C.measures('weight').at(-1)?.v
  const bmi=Food.bmi(f,kg),p=bmi&&DayClose.progress()
  return (f.height&&f.age?Food.reading(f,kg):line('Informe altura e idade para conferir o IMC.'))+
   (p?'<div class="careGoal">'+Desk.meter(p.pct)+'<p>'+esc(p.text)+'</p>'+(p.fast?'<p class="careSlow">Vale conversar com um nutricionista ou médico sobre o ritmo da mudança.</p>':'')+'</div>':'')+
   link('foodGoal',0,f.height&&f.age?'Editar medidas e objetivo':'Calcular IMC','soft wide')+
   (bmi&&bmi.level!==1?link('visit',0,'Planejar consulta','link wide'):'')
 }
 function curve(kind,list){
  const k=C.KINDS[kind],all=list.flatMap(x=>k.pair?[x.v,x.v2]:[x.v]),lo=Math.min(...all),hi=Math.max(...all),room=hi-lo
  const stamps=list.map(x=>Date.parse(x.date+'T'+x.time)),duration=stamps.at(-1)-stamps[0]
  const px=i=>8+284*(duration?(stamps[i]-stamps[0])/duration:i/(list.length-1)),py=v=>room?12+(hi-v)*76/room:50
  const path=key=>'<polyline '+(key==='v'?'pathLength="1" ':'')+'points="'+list.map((x,i)=>px(i).toFixed(1)+','+py(x[key]).toFixed(1)).join(' ')+'"/>'+list.map((x,i)=>'<circle cx="'+px(i).toFixed(1)+'" cy="'+py(x[key]).toFixed(1)+'" r="3.5"/>').join('')
  return '<svg class="careCurve" viewBox="0 0 300 100" role="img" aria-label="'+k.name+' · '+list.length+' registros">'+path('v')+(k.pair?'<g class="second">'+path('v2')+'</g>':'')+'</svg>'
 }
 function calendar(){
  month||=day().slice(0,7)
  const activity=new Set([...Object.keys(state.doses||{}),...(state.measures||[]).map(x=>x.date),
   ...state.tasks.filter(t=>t.workout&&t.done).map(t=>t.date)])
  const [y,mo]=month.split('-').map(Number),last=new Date(y,mo,0).getDate(),lead=new Date(y,mo-1,1).getDay()
  const cells=Array.from({length:last},(_,i)=>{
   const d=month+'-'+pad(i+1),e=C.entry(d),has=activity.has(d)||e&&Object.keys(e).some(k=>k!=='sample'&&(C.health().cycle||!['flow','cycleSymptoms'].includes(k)))
   return d>day()?'<span class="off">'+(i+1)+'</span>':btn('daySheet',d,String(i+1),(e?.mood!=null?'m':has?'has':'')+(d===day()?' now':''),fmt(d,{day:'numeric',month:'long'})+(e?.mood!=null?' · '+C.moods[e.mood]:'')).replace('<button ','<button style="--m:'+(C.moodColors[e?.mood]||'transparent')+'" ')
  }).join('')
  return '<section class="workPanel"><div class="careMonth">'+btn('careMonth',-1,icon('left',18),'round','Mês anterior')+'<h2>'+fmt(month+'-15',{month:'long',year:'numeric'})+'</h2>'+'<button type="button" class="round" data-act="careMonth" data-v="1" aria-label="Próximo mês"'+(month>=day().slice(0,7)?' disabled':'')+'>'+icon('right',18)+'</button></div>'+
   '<div class="careCal"><small>D</small><small>S</small><small>T</small><small>Q</small><small>Q</small><small>S</small><small>S</small>'+'<span></span>'.repeat(lead)+cells+'</div>'+line('A cor é o seu humor. Toque em um dia para ver ou corrigir.')+'</section>'
 }
 // Quanto faltou para a meta nos últimos 7 dias, só nas noites anotadas.
 function sleepGap(){
  const goal=C.sleepGoal(),nights=nums(Array.from({length:7},(_,i)=>C.entry(shift(day(),-i))?.sleep))
  if(nights.length<3)return ''
  const miss=nights.reduce((n,h)=>n+Math.max(0,goal-h),0)
  return line(miss<.5?'Nas '+nights.length+' noites anotadas desta semana, você ficou perto da sua meta.':'Nas '+nights.length+' noites anotadas desta semana faltaram '+Tracker.dur(miss).replace(/^0 h (?=\d)/,'')+' para a sua meta de '+Tracker.dur(goal)+'. Deitar um pouco mais cedo por alguns dias ajuda mais do que compensar em um só.')
 }
 function evolution(){
  const tabs=[...Object.entries(METRICS).filter(([k])=>k!=='food'||Food.numbers()&&Object.values(state.diary||{}).some(e=>e.meals?.some(m=>m.kcal))).map(([k,m])=>[k,m.name])]
  const recorded=tabs.filter(([key])=>Object.keys(state.diary||{}).some(d=>METRICS[key].get(d)!=null)||key==='move'&&state.tasks.some(t=>t.workout&&t.done))
  if(!recorded.length&&!state.measures?.length&&!Object.keys(state.doses||{}).length&&!Object.values(state.diary||{}).some(e=>Object.keys(e).some(k=>!['sample','flow','cycleSymptoms'].includes(k))))return panel('Como foi seu dia?',line('Registre como você está para acompanhar as mudanças ao longo da semana.')+facesRow(null)+buttons(link('section',0,'Ver registros de hoje','soft')))+panel('Minhas metas',targets()+link('vGoalEdit',0,'Ajustar metas','soft wide'))
  if(!tabs.some(x=>x[0]===metric)||(!metricChosen&&recorded.length&&!recorded.some(([key])=>key===metric)))metric=recorded[0]?.[0]||'sleep'
  const pick='<div class="carePick" role="group" aria-label="O que ver">'+tabs.map(([k,n])=>btn('careMetric',k,n,k===metric?'on':'')).join('')+'</div>'
  const time='<div class="careSpan" role="group" aria-label="Período">'+[[7,'7 dias'],[30,'30 dias'],[90,'90 dias']].map(([n,t])=>btn('careSpan',n,t,n===span?'on':'')).join('')+'</div>'
  let body
  const actions={sleep:['logSleep',0,'Registrar sono'],water:['sip',0,'Registrar água'],move:['logMove',0,'Registrar movimento'],mood:['moodSheet',day(),'Registrar humor'],food:['meal','','Registrar refeição']}
  if(METRICS[metric]){
   const m=METRICS[metric],now=nums(Array.from({length:span},(_,i)=>m.get(shift(day(),-i)))),before=nums(Array.from({length:span},(_,i)=>m.get(shift(day(),-i-span))))
   const enough=now.length>=3&&before.length>=3,delta=enough?mean(now)-mean(before):0
   body=now.length?'<div class="careBig"><b>'+m.say(mean(now))+'</b><span>'+(enough?(Math.abs(delta)<m.min?'Quase igual ao período anterior':m.diff(delta)+' '+(delta>0?'a mais':'a menos')+' que no período anterior'):now.length+(now.length===1?' registro':' registros')+' até agora')+'</span></div>'+bars(m)+(metric==='sleep'?sleepGap():''):line('Sem registros de '+m.name.toLowerCase()+' neste período.')+buttons(link(...actions[metric]))
  }
  const found=C.discoveries()
  const insight=found.list.length?'<section class="workPanel careFound"><small>'+icon('spark',16)+'A Vivi percebeu</small><h2>'+esc(found.list[0].text)+'</h2><p>'+found.list[0].days+' dias comparados. Pode haver outros motivos.</p>'+(found.list[1]?fold('Ver mais',found.list.slice(1,4).map(x=>line(x.text)).join('')):'')+'</section>':
   found.need?'<p class="careFoot">Com mais '+found.need+(found.need===1?' dia':' dias')+' de humor marcado, a Vivi começa a mostrar o que faz bem a você.</p>':''
  return '<section class="workPanel careMain">'+pick+line('Últimos '+span+' dias · '+short(shift(day(),1-span))+' a hoje')+body+(recorded.some(([key])=>key===metric)?time:'')+'</section>'+insight+(typeof ViviAI!=='undefined'?ViviAI.evolution():'')+symptomPanel()+panel('Minhas metas',targets()+link('vGoalEdit',0,'Ajustar metas','soft wide'))+calendar()
 }
 on('careMetric',k=>{metric=k;metricChosen=true;Desk.refreshPeriod(0);const box=main.querySelector('.carePick'),on=box?.querySelector('.on');if(on)box.scrollTo({left:on.offsetLeft-box.offsetLeft-30,behavior:Motion.reduced()?'instant':'smooth'})})
 on('careSpan',n=>{span=+n;Desk.refreshPeriod(0)})
 on('careMonth',n=>{const d=new Date(month+'-15T12:00');d.setMonth(d.getMonth()+ +n);const next=day(d).slice(0,7);if(next>day().slice(0,7)||next<'1900-01')return;month=next;Desk.refreshPeriod(+n)})
 // Um dia inteiro em uma folha: ler primeiro, corrigir se precisar.
 on('daySheet',d=>{
  const e=C.entry(d)||{},items=[],add=(k,v)=>{if(v)items.push('<div class="careLine tall"><span>'+k+'</span><b>'+esc(v)+'</b></div>')}
  add('Humor',e.mood!=null?C.moods[e.mood]+(e.tags?.length?' · '+e.tags.join(', '):''):'');add('Sono',e.sleep!=null?Tracker.dur(e.sleep)+(e.bed?' · '+e.bed+' às '+e.wake:''):'')
  add('Água',e.water?Setup.liters(e.water):'');const mv=C.movement(d);add('Movimento',mv?mv+' min':'')
  add('Sintomas',(e.symptoms||[]).map(s=>s.name+' ('+['leve','média','forte'][s.level]+')').join(', '))
  add('Refeições',(e.meals||[]).map(m=>Food.TYPES[m.type]+(m.text?': '+m.text:'')+(m.kcal&&Food.numbers()?' ('+localNum(m.kcal)+' kcal)':'')).join(' · '));
  for(const x of state.measures||[])if(x.date===d)add(C.kindOf(x.kind).name,C.measureText(x))
  if(C.health().cycle)add('Ciclo',[e.flow?flows[e.flow]:'',...(e.cycleSymptoms||[])].filter(Boolean).join(' · '))
  add('Anotação',e.note)
  const doses=[...C.dosesOn(d),...recordedExtras(d)].sort((a,b)=>a.time.localeCompare(b.time))
  modal(fmt(d,{day:'numeric',month:'long'}),(items.join('')||'<p>Nada registrado neste dia.</p>')+(doses.length?'<h3 class="careSub">Remédios</h3>'+doses.map(x=>doseRow(x,d)).join(''):'')+btn('moodSheet',d,e.mood!=null?'Mudar humor':'Marcar humor','primary wide')+btn('diary',d,'Corrigir sono, água e movimento','soft wide'))
 })
 on('diary',d=>{
  const x=C.entry(d)||{}
  const num=(label,k,max,step)=>field(label,k,x[k]??'','number','min="0" max="'+max+'" step="'+step+'" inputmode="decimal"')
  form(d===day()?'Seu dia':fmt(d,{day:'numeric',month:'long'}),(C.entry(d)?'<input type="hidden" name="date" value="'+esc(d)+'">'+line('Registros de '+calendarDate(d)):field('Dia','date',d,'date','required min="1900-01-01" max="'+day()+'"'))+Desk.option('Humor','mood',C.moods,x.mood??-1).replace('<select name="mood">','<select name="mood"><option value="">Não informar</option>')+
   num('Sono em horas','sleep',24,'any')+num('Água em ml','water',99999,1)+num('Movimento além dos treinos (min)','move',1440,1)+say('Os treinos já são somados à parte.'+(x.sips?.length?' Alterar o total de água substitui a lista de copos.':'')),'Salvar dia',data=>{
    if(data.date!==d&&C.entry(data.date))return note('Esse dia já tem registro. Toque nele no calendário.')
    const record={...x};delete record.sample
    for(const k of ['sleep','water','move','mood'])if(data[k]==='')delete record[k];else record[k]=+data[k]
    if(record.sleep!==x.sleep){delete record.bed;delete record.wake}
    if(record.water!==x.water)delete record.sips
    if(record.mood==null)delete record.tags
    if(!Object.keys(record).length&&!C.entry(d))return warn('Escolha ao menos um registro.')
    const undo=checkpoint(['diary'])
    if(change(()=>{state.diary??={};delete state.diary[d];if(Object.keys(record).length)state.diary[data.date]=record}))note('Diário atualizado',undo)
   },C.entry(d)?link('forgetDay',d,'Excluir registro','danger'):'')
 })
 on('forgetDay',d=>Desk.remove('Apagar o diário deste dia?', 'Inclui sono, água, alimentação, humor, sintomas e ciclo. Medidas, treinos e doses ficam no histórico.',()=>delete state.diary[d]))

 // ---------- Consultas
 function appointments(){
  const list=visits(),next=list.filter(x=>!x.done&&x.date>=day()),past=list.filter(x=>x.done||x.date<day()).reverse()
  const item=x=>row('visitSheet',state.tasks.indexOf(x),visitName(x),[fmt(x.date,{day:'numeric',month:'short'}),x.time,x.place].filter(Boolean).join(' · '))
  const shots=(state.vaccines||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))
  return (next.length?panel('Próximas consultas',next.map(item).join(''),link('visit',0,'Nova','soft')):
   panel('Tem consulta marcada?',line('Guarde a data e anote o que quer perguntar.')+buttons(link('visit',0,'Adicionar consulta'))))+
   '<section class="workPanel vReport">'+row('doctor',0,'Resumo para a consulta','Remédios, sintomas e medidas dos últimos 30 dias')+'</section>'+
   (past.length?'<section class="workPanel">'+fold('Consultas passadas <small>'+past.length+'</small>',past.slice(0,30).map(item).join(''))+'</section>':'')+
   '<section class="workPanel">'+fold('Vacinas'+(shots.length?' <small>'+shots.length+'</small>':''),shots.map(x=>row('vaccine',x.id,x.name,fmt(x.date,{dateStyle:'medium'})+(x.next?' · próxima '+short(x.next):''))).join('')+line('As vacinas do SUS aparecem no app Meu SUS Digital.')+buttons(link('vaccine','','Adicionar vacina','soft')))+'</section>'+
   '<section class="workPanel">'+row('emergency',0,'Ficha de emergência',C.health().card?'Pronta para mostrar':'Alergias, tipo sanguíneo e quem avisar')+'</section>'
 }
 on('visitSheet',i=>{
  const x=state.tasks[i];if(!x)return
  const b=state.bills?.find(b=>b.id===x.visit),paid=state.money.find(t=>t.ref?.startsWith(x.visit+':')),after=x.done||x.date<=day()
  form(esc(x.name),'<p class="careWhen">'+icon('date',17)+esc([fmt(x.date,{weekday:'long',day:'numeric',month:'long'}),x.time].filter(Boolean).join(' · '))+(paid?' · pago '+money(-paid.amount):b?' · previsto '+money(b.amount):'')+'</p>'+
   (C.cared().length?set('De quem é a consulta?',[['','Minha'],...C.cared().map(p=>[p.id,p.name])].map(([v,n])=>'<label><input type="radio" name="who" value="'+esc(v)+'" '+(v===(x.who||'')?'checked':'')+'><span>'+esc(n)+'</span></label>').join('')):'')+
   field('Médico ou local','place',x.place||'','text','maxlength="80"')+area('O que perguntar','ask',x.ask||'','Anote aqui para não esquecer na hora')+(after&&x.done?'':btn('visitAsk',x.visit,icon('spark',17)+'Sugerir perguntas com a Vivi','soft wide'))+
   (after?area('O que foi dito','said',x.said||'','Orientações, remédios novos, exames pedidos')+btn('visitSort',x.visit,icon('spark',17)+'Transformar em remédios e tarefas','soft wide')+field('Data do retorno · opcional','back','','date','min="'+day()+'"')+Desk.check('done','Consulta feita',!!x.done||x.date<day()):''),'Salvar',d=>{
    change(()=>{
     for(const k of ['place','ask','said'])if(d[k]!==undefined){if(d[k].trim())x[k]=d[k].trim();else delete x[k]}
     if(d.who!==undefined){if(d.who)x.who=d.who;else delete x.who}
     if(after)x.done=!!d.done
     if(d.back)state.tasks.push({name:'Retorno · '+x.name.replace(/^Retorno · /,''),date:d.back,time:'',done:false,agent:0,visit:C.uid(),...(x.place?{place:x.place}:{}),...(x.who?{who:x.who}:{})})
    },d.back?'Salvo, com retorno em '+short(d.back):'Consulta salva')
   },link('editT',i,'Mudar data ou excluir','link wide'))
 })
 // O texto que pode sair do app é exatamente a prévia. Laudos só ficam na tela.
 on('doctor',()=>{
  const text=C.report()
  modal('Resumo para a consulta','<pre class="careReport">'+esc(text)+'</pre>'+
   say('Revise o texto acima. Só ele será copiado ou compartilhado.')+
   buttons(btn('doctorPrint',0,'Salvar em PDF','action'),navigator.share?btn('doctorShare',0,'Compartilhar','soft'):btn('doctorCopy',0,'Copiar texto','soft'))+btn('doctorLink',0,icon('shield',17)+'Link temporário para o médico','soft wide')+
   '<div id="localVisit">'+link('vVisitLabs',0,'Ver exames neste aparelho','link wide')+'</div>',null,0)
 })
 on('vVisitLabs',async()=>{
  const root=dlg.querySelector('#localVisit')
  if(!root)return
  root.textContent='Abrindo histórico local…'
  try{
   const html=await ViviHistory.visit()
   if(root.isConnected&&dlg.open)root.innerHTML='<h3>Exames · só nesta tela</h3>'+html
  }catch{root.textContent='Histórico local indisponível. Confira o navegador.'}
 })
 const preview=()=>dlg.querySelector('.careReport')?.textContent
 on('doctorShare',()=>{const text=preview();if(text)navigator.share({title:'Resumo de saúde',text}).catch(e=>{if(e.name!=='AbortError')warn('Não foi possível compartilhar.')})})
 // O mesmo texto da prévia, em uma folha limpa. Impressora ou PDF, quem escolhe é o aparelho.
 on('doctorPrint',()=>{
  const text=preview();if(!text)return
  document.querySelector('.printSheet')?.remove()
  const sheet=document.createElement('article');sheet.className='printSheet'
  sheet.innerHTML=text.split('\n').map((s,i)=>!s.trim()?'':!i?'<h1>'+esc(s)+'</h1>':/^[A-ZÀ-Ú ]{4,}$/.test(s)?'<h2>'+esc(s[0]+s.slice(1).toLowerCase())+'</h2>':s.startsWith('- ')?'<li>'+esc(s.slice(2))+'</li>':'<p>'+esc(s)+'</p>').join('')
  document.body.append(sheet);document.documentElement.classList.add('printing')
  const end=()=>{document.documentElement.classList.remove('printing');sheet.remove()}
  addEventListener('afterprint',end,{once:true})
  try{window.print()}catch{end();warn('Este aparelho não abriu a impressão. Use Copiar ou Compartilhar.')}
 })
 on('doctorCopy',()=>{
  const text=preview()
  if(!text||!navigator.clipboard)return warn('Selecione o texto para copiar.')
  navigator.clipboard.writeText(text).then(()=>note('Resumo copiado')).catch(()=>warn('Não foi possível copiar. Selecione o texto.'))
 })

 on('vaccine',id=>{
  const x=(state.vaccines||[]).find(v=>v.id===id)
  form(x?'Vacina':'Nova vacina',field('Nome','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: gripe"')+field('Tomada em','date',x?.date||day(),'date','required max="'+day()+'"')+field('Próxima dose · opcional','next',x?.next||'','date'),'Salvar',d=>change(()=>{
   const v={id:x?.id||C.uid(),name:d.name.trim(),date:d.date,...(d.next?{next:d.next}:{})}
   state.vaccines??=[];if(x)state.vaccines[state.vaccines.indexOf(x)]=v;else state.vaccines.push(v)
   // A próxima dose entra na rotina uma vez só.
   if(d.next&&d.next!==x?.next){state.tasks=state.tasks.filter(t=>t.vaccine!==v.id||t.done);state.tasks.push({name:'Vacina · '+v.name,date:d.next,time:'',done:false,agent:0,vaccine:v.id})}
  },'Vacina salva'),x?link('vaccineDrop',x.id,'Excluir','danger'):'')
 })
 on('vaccineDrop',id=>Desk.drop(()=>{state.vaccines=state.vaccines.filter(v=>v.id!==id);state.tasks=state.tasks.filter(t=>t.vaccine!==id||t.done)}))

 on('sip',ml=>Tracker.waterSheet(+ml))
 on('setupHealth',()=>Setup.run(0))
 on('logSleep',d=>Tracker.sleepForm(/^\d{4}-/.test(d||'')?d:day()))
 on('cupSize',()=>Tracker.cupForm())
 let cycleMonth='',measureKind='',windowDays=30,mealFilter=''
 const cycleSymptoms=['Cólica','Dor de cabeça','Inchaço','Cansaço','Sensibilidade','Alteração de humor','Dor nas costas','Enjoo','Espinhas','Insônia','Ansiedade','Mais fome']
 const flows=['Sem fluxo','Leve','Médio','Intenso','Sem intensidade informada']
 const calendarDate=d=>fmt(d,{dateStyle:'medium'})
 function cyclePage(){
  if(C.baby())return ViviMais.babyPage()
  if(!C.health().cycle)return panel('Seu ciclo, no seu ritmo',line('Marque os dias de menstruação e os sintomas. A Vivi estima o próximo início conforme você registra.')+buttons(link('cycleOn',1,'Ativar acompanhamento'),link('babyNew',0,'Estou grávida','soft')))
  const c=C.cycle(),today=day(),first=(cycleMonth||today.slice(0,7))+'-01',start=new Date(first+'T12:00')
  const heading=c.last?'Dia '+c.dayOf+' do ciclo':'Quando começou?'
  const range=c.gaps.length>=2&&c.next?shift(c.last,Math.min(...c.gaps))+'|'+shift(c.last,Math.max(...c.gaps)):''
  const copy=!c.last?'Marque a última menstruação ou toque em um dia no calendário.':!c.next?'Os intervalos variaram ou faltam registros. Sem previsão por enquanto.':(c.next<today?'A estimativa era ':'Próximo início por volta de ')+calendarDate(c.next)+'.'
  let board=['D','S','T','Q','Q','S','S'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(start.getDay())
  for(let j=0;j<31;j++){
   const d=shift(first,j)
   if(!d.startsWith(first.slice(0,7)))break
   const f=C.entry(d)?.flow||0,sym=C.entry(d)?.cycleSymptoms||[],pred=d===c.next
   board+='<button type="button" data-act="cycleLog" data-v="'+d+'" class="'+(f?'bleed ':pred?'estimate ':'')+(sym.length?'symptom':'')+'" '+(d>today?'disabled ':'')+(d===today?'aria-current="date" ':'')+'aria-label="'+esc([calendarDate(d),f?flows[f]:'',pred?'Estimativa':'',...sym].filter(Boolean).join(' · '))+'">'+(j+1)+'</button>'
  }
  const symptomDays=Object.entries(state.diary||{}).filter(([d,e])=>d<=today&&d>shift(today,-90)&&e.cycleSymptoms?.length)
  const counts=cycleSymptoms.map(name=>({name,n:symptomDays.filter(([,e])=>e.cycleSymptoms.includes(name)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)
  const patterns=counts.length?panel('Sintomas nos últimos 90 dias',line('Dias em que você marcou cada sintoma.')+
   counts.map(({name,n})=>'<div class="vCount"><span>'+esc(name)+'</span><b>'+n+(n===1?' dia':' dias')+'</b></div>').join('')):''
  const history=c.starts.map((d,i)=>{
   const days=c.days.filter(x=>x>=d&&(!c.starts[i+1]||x<c.starts[i+1]))
   return row('cycleLog',d,calendarDate(d),days.length+(days.length===1?' dia de fluxo':' dias de fluxo')+(c.starts[i+1]?' · Ciclo de '+c.intervals[i]+' dias':' · Atual'))
  }).reverse()
  return panel(heading,line(copy)+buttons(c.last?link('cycleLog',today,'Registrar hoje'):link('periodLog',0,'Marcar menstruação'))+
   '<div class="careMonth">'+btn('cycleMove',-1,icon('left',18),'round','Mês anterior')+'<h2>'+fmt(first,{month:'long',year:'numeric'})+'</h2>'+btn('cycleMove',1,icon('right',18),'round','Próximo mês')+'</div><div class="cycleBoard">'+board+'</div>'+
   '<div class="cycleKey"><span>Fluxo</span><span>Sintomas</span><span>Estimativa</span></div>'+
   line('A previsão pode variar. Não use para evitar gravidez ou prever ovulação.'))+
   (first.slice(0,7)!==today.slice(0,7)?link('cycleToday',0,'Voltar ao mês atual','soft wide'):'')+patterns+
   (history.length?panel('Histórico do ciclo',line(c.measured?'Duração mediana de '+c.length+' dias.':c.next?'A primeira estimativa usa 28 dias.':'Ainda sem previsão.')+
   (range&&c.gaps[0]!==c.gaps.at(-1)?line('Possível início entre '+range.split('|').map(short).join(' e ')+'.'):'')+
   history.slice(0,12).join('')+buttons(link('periodLog',0,'Marcar outro período','soft'))):'')+
   '<div class="careMore">'+link('babyNew',0,'Estou grávida','soft wide')+link('cycleOn',0,'Desativar sem apagar registros','link wide')+'</div>'
 }
 on('periodLog',()=>{
  form('Marcar menstruação',field('Primeiro dia','start',day(),'date','required max="'+day()+'"')+
   field('Último dia (opcional)','end','','date','max="'+day()+'"')+
   line('Sem data final, só o primeiro dia será marcado. Você pode detalhar o fluxo em cada dia.'),'Salvar período',d=>{
    const end=d.end||d.start
    if(end<d.start||end>day()||end>shift(d.start,60))return warn('Confira as datas do período.')
    const undo=checkpoint(['diary'])
    if(change(()=>{
     for(let date=d.start;date<=end;date=shift(date,1)){
      const e=C.write(date)
      if(!e.flow)e.flow=4
     }
     cycleMonth=d.start.slice(0,7)
    }))note('Período registrado',undo)
   })
 })
 on('cycleToday',()=>{const direction=cycleMonth<day().slice(0,7)?1:-1;cycleMonth='';Desk.refreshPeriod(direction)})
 on('cycleMove',n=>{
  const d=new Date((cycleMonth||day().slice(0,7))+'-15T12:00')
  d.setMonth(d.getMonth()+Number(n))
  if(day(d)>shift(day(),100)||day(d)<'1900-01-01')return
  cycleMonth=day(d).slice(0,7);Desk.refreshPeriod(+n)
 })
 on('cycleLog',d=>{
  if(!C.health().cycle||d>day())return
  const record=C.entry(d)||{}
  form(calendarDate(d),set('Fluxo',chips('flow',flows,(_,i)=>i===(record.flow||0),'radio'))+
   set('Como você se sentiu?',chips('sx',cycleSymptoms,x=>record.cycleSymptoms?.includes(x)))+
   line('Para limpar o dia, escolha Sem fluxo e desmarque os sintomas.'),'Salvar dia',data=>{
    const selected=cycleSymptoms.filter((_,i)=>data['sx'+i]!=null)
    const undo=checkpoint(['diary'])
    if(change(()=>{
     const e=C.write(d)
     if(+data.flow)e.flow=+data.flow;else delete e.flow
     if(selected.length)e.cycleSymptoms=selected;else delete e.cycleSymptoms
     if(!Object.keys(e).length)delete state.diary[d]
    }))note('Ciclo atualizado',undo)
   })
 })
 const contexts=['Não informado','Em jejum','Antes de comer','Após comer','Outro momento']
 const metricIcon=k=>metricIcons[k]||'chart',metricIcons={weight:'scale',pressure:'pulse',glucose:'drop',temp:'thermometer',pulse:'heart',oxygen:'activity',waist:'scale'}
 function measuredAt(x){
  return (x.date===day()?'Hoje':x.date===shift(day(),-1)?'Ontem':calendarDate(x.date))+' · '+x.time
 }
 function metricPage(){
  const groups=Object.entries(C.KINDS).map(([id,k])=>({id,k,last:C.measures(id).at(-1)}))
  const filled=groups.filter(x=>x.last)
  if(!measureKind||!C.measures(measureKind).length){
   measureKind='';mealFilter=''
   const cards=groups.map(({id,k,last})=>{
    const name=last?'measureKind':'measure'
    const bmi=id==='weight'&&last&&Food.bmi(C.health().food||{},last.v)
    const detail=last?esc(C.measureText(last))+(bmi?' · IMC '+esc(bmi.display):'')+' · '+measuredAt(last):k.unit?'Registrar em '+k.unit:'Registrar'
    const body='<i>'+icon(metricIcon(id),22)+'</i><span><b>'+k.name+'</b><small>'+detail+'</small></span>'
    return '<div class="vMeasure '+id+'">'+link(name,id,body+(last?icon('right',16):icon('plus',20)),'vMetric')+
      (last?btn('measure',id,icon('plus',18),'vAdd','Registrar '+k.name.toLowerCase()):'')+'</div>'
   })
   return '<section class="workPanel vMeasures"><h2>'+(filled.length?'Últimas medições':'O que você mediu?')+'</h2>'+
    line(filled.length?'Use o + para registrar outra medição. Toque no valor para ver o histórico.':'Registre uma medição de hoje ou de outro dia. Você pode anotar várias no mesmo dia.')+cards.join('')+link('kindNew','',icon('plus',17)+'Criar uma medida','soft wide')+'</section>'+
    (filled.length?'<section class="workPanel vReport">'+row('doctor',0,'Resumo para a consulta','Veja seus últimos 30 dias')+'</section>':'')
  }
  const k=C.KINDS[measureKind],all=C.measures(measureKind)
  const list=all.filter(x=>x.date>shift(day(),-windowDays)&&x.date<=day()&&(!mealFilter||x.context===mealFilter))
  const time=all.length>1||all[0].date<=shift(day(),-7)?'<div class="careSpan" role="group" aria-label="Período">'+[7,30,90].map(v=>btn('measureSpan',v,v+' dias',windowDays===v?'on':'')).join('')+'</div>':''
  const filter=measureKind==='glucose'&&all.length>1&&all.some(x=>x.context)?'<label class="vMoment">Momento<select id="vMeal">'+['Todos',...contexts.slice(1)].map((x,i)=>'<option value="'+i+'" '+((mealFilter||'Todos')===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>':''
  const value=fn=>(k.pair?['v','v2']:['v']).map(key=>localNum(+fn(list.map(x=>+x[key])).toFixed(1))).join(' / ')
  const recent=list.at(-1)||all.at(-1)
  const periodLabel=windowDays+' dias · '+short(shift(day(),1-windowDays))+' a hoje'
  const missing=!list.length
  const details=list.length>1?curve(measureKind,list)+
   '<div class="careAxis"><span>'+(list[0].date===list.at(-1).date?list[0].time:short(list[0].date))+'</span><span>'+(list[0].date===list.at(-1).date?list.at(-1).time:short(list.at(-1).date))+'</span></div>'+
   (k.pair?line('Linha contínua · sistólica. Tracejada · diastólica.'):'')+
   fold('Média e extremos',Desk.stats(['Média',value(a=>mean(a))],['Mínimo',value(a=>Math.min(...a))],['Máximo',value(a=>Math.max(...a))])+line('Valores em '+k.unit+(k.pair?', calculados separadamente.':'.'))):
   (missing?line('Sem medições para este filtro. Tente outro período ou veja todos os registros.'):all.length===1?'':line('Uma medição neste período. O gráfico aparece a partir da segunda.'))
  const history=list
  const mixed=measureKind==='glucose'&&new Set(list.map(x=>x.context||'')).size>1
  const difference=key=>{
   const n=+(recent[key]-list[0][key]).toFixed(2)
   return (n>0?'+':'')+localNum(n)
  }
  const trend=list.length<2?'':mixed?line('Há medições de momentos diferentes. Filtre por momento para comparar.'):
    '<div class="vDelta"><small>Da primeira à última medição do período</small><b>'+difference('v')+(k.pair?' / '+difference('v2'):'')+' '+esc(k.unit)+'</b></div>'
  return '<section class="workPanel vDetail">'+link('measureBack',0,icon('left',16)+'Todas as medidas','link')+
   '<div class="vReading '+measureKind+'"><small>'+icon(metricIcon(measureKind),19)+k.name+(missing?' · Última geral':' · Última medição')+'</small><b>'+esc(C.measureText(recent))+'</b><span>'+esc([measuredAt(recent),recent.context].filter(Boolean).join(' · '))+'</span></div>'+
   buttons(link('measure',measureKind,icon('plus',17)+'Nova medição'))+
   line('A data e a hora podem ser ajustadas antes de salvar.')+(measureKind==='weight'?goal():'')+'</section>'+
   (measureKind==='weight'?weightWeeks():'')+panel('Histórico',(time?line('Últimos '+periodLabel)+time:'')+filter+trend+details+
    history.slice(-20).reverse().map(x=>row('measureReview',x.id,C.measureText(x),[measuredAt(x),x.context,x.note].filter(Boolean).join(' · '),icon('edit',16))).join('')+
    (all.length>history.length||history.length>20?link('measureList',measureKind,'Ver todas as datas','link wide'):'')+
    link('doctor',0,'Resumo dos últimos 30 dias','soft wide')+(state.measureKinds?.[measureKind]?link('kindNew',measureKind,'Editar ou excluir esta medida','link wide'):''))

 }
 Care.forgetKind=k=>{if(measureKind===k)measureKind=''}
 on('measureBack',()=>{measureKind='';Desk.refreshPeriod(-1)})
 on('measureKind',k=>{measureKind=k;windowDays=30;mealFilter='';Desk.refreshPeriod(1)})
 on('measureSpan',v=>{const old=windowDays;windowDays=+v;Desk.refreshPeriod(Math.sign(windowDays-old))})
 document.addEventListener('change',e=>{if(e.target.id==='vMeal'){mealFilter=contexts[+e.target.value]&&+e.target.value?contexts[+e.target.value]:'';Desk.refreshPeriod(0)}})
 on('measureReview',id=>{
  const x=state.measures.find(x=>String(x.id)===String(id))
  if(x)measureForm(x.kind,x)
 })
 function examsPage(){
  if(typeof ViviHistory!=='undefined')return ViviHistory.page()
  return panel('Meus exames',line(user?'Escolha dois laudos de datas diferentes. A Vivi compara os valores e as faixas de referência.':'Digite o mesmo indicador de duas coletas para ver o que mudou.')+
   buttons(user?link('labCompare','','Comparar dois PDFs'):'',link('labManual','','Digitar resultados',user?'soft':'action'))+line(user?'A leitura é feita no aparelho. Para fotos e PDFs escaneados, digite os valores.':'Entre na sua conta para comparar PDFs com texto.')+line('Uma mudança no valor não confirma melhora ou piora clínica.'))
 }
 const page=tab=>tab===8?Food.diary():tab===5?cyclePage():tab===6?metricPage():tab===7?examsPage():tab===1?medicines():tab===2?evolution():tab===3?appointments():today()
 const weekAverage=k=>{const a=nums(Array.from({length:7},(_,i)=>C.entry(shift(day(),-i))?.[k]));return a.length?mean(a):null}
 Desk.register(0,{tabs:['Hoje','Remédios','Evolução','Consultas'],summary,page,visits,refreshToday,query:q=>{
  if(/\bremedios?\b|medicament|comprimido/.test(q)&&!/comprar|gastei|paguei/.test(q)){
   const all=C.dosesOn(day()).filter(x=>!x.status),left=all.filter(x=>!x.m.who),others=all.filter(x=>x.m.who),also=others.length?' De quem você cuida: '+others.map(x=>C.whoName(x.m)+', '+x.m.name+' às '+x.time).join('; ')+'.':''
   return Desk.response(0,!C.meds().length?'Você ainda não cadastrou remédios. Coloque como está na receita, em Saúde, e eu lembro a hora.':left.length?'Hoje ainda falta: '+left.map(x=>x.m.name+' às '+x.time).join(', ')+'.'+also:'Nenhum remédio seu pendente por hoje.'+also)
  }
  if(/calori|quanto (?:eu )?(?:ja )?comi|o que (?:eu )?comi/.test(q)){
   const list=Food.meals(day()),sum=Food.numbers()?Food.kcal(day()):null,goal=Food.target()
   return Desk.response(0,!list.length?'Ainda não anotei nada que você comeu hoje. Me conta, por exemplo, “almocei arroz, feijão e frango”.':'Hoje: '+list.map(m=>Food.TYPES[m.type].toLowerCase()+' ('+m.text+')').join(', ')+'.'+(sum?' Dá cerca de '+localNum(sum)+' kcal'+(goal?', de uma referência de '+localNum(goal):'')+'.':''))
  }
  for(const [kind,r] of [['weight',/\bpeso\b/],['pressure',/pressao/],['glucose',/glicose/]])if(r.test(q)&&!/perder|emagrec|ganhar|meta/.test(q)){const x=C.measures(kind).at(-1);if(x)return Desk.response(0,'Sua última medida: '+C.measureText(x)+', em '+short(x.date)+'.')}
  if(/sono|dormi|dormindo/.test(q)){const a=weekAverage('sleep');return Desk.response(0,a===null?'Ainda não tenho seu sono desta semana. Me conta, por exemplo, “dormi 23h e acordei 7h”, que eu anoto.':'Nesta semana você dormiu em média '+Tracker.dur(a)+' por noite. '+C.sleepText(a))}
  if(/diario|meus habitos|minhas consultas|meu humor|hidratacao/.test(q)){
   const e=C.entry(day()),n=habits(day())
   return Desk.response(0,e?'Hoje você registrou '+([e.mood!=null?'humor '+C.moods[e.mood].toLowerCase():'',e.water?Setup.liters(e.water)+' de água':'',e.sleep!=null?Tracker.dur(e.sleep)+' de sono':'',n?n+(n>1?' hábitos':' hábito'):''].filter(Boolean).join(', ')||'algumas anotações')+'. O histórico completo fica em Saúde.':'Ainda não registrou nada hoje. Quer me contar como foi o dia?')
  }
 }})
})()

;(()=>{
 const {panel,link,line,buttons,on,form,change,taskRow}=Desk
 const sessions=days=>state.tasks.filter(t=>t.workout&&days.includes(t.date)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 const KINDS=['Caminhada','Corrida','Musculação','Bike','Natação','Yoga','Dança','Futebol']
 const strength=t=>t.strength||/muscula|academia|forca|crossfit|funcional|pilates/.test(Desk.plain(t.name))
 function progress(days){
  const items=sessions(days),completed=items.filter(t=>t.done)
  return {items,completed,minutes:completed.reduce((n,t)=>n+(Number(t.duration)||0),0)}
 }
 function recentTraining(days){
  if(days[0]>day())return ''
  const weeks=[-3,-2,-1,0].map(n=>{
   const span=days.map(d=>shift(d,n*7)),p=progress(span)
   return {start:span[0],minutes:p.minutes,done:p.completed.length}
  })
  const max=Math.max(...weeks.map(w=>w.minutes))
  if(!max||!weeks.slice(0,3).some(w=>w.done))return ''
  const weekLabel=w=>w.start===Desk.week(day())[0]?'Atual':Desk.short(w.start)
  return panel('Ritmo de treino',line('Minutos registrados por semana. A semana atual ainda está em andamento.')+
   weeks.map(w=>'<div class="vTraining"><span>'+weekLabel(w)+'</span><i><b style="width:'+w.minutes*100/max+'%"></b></i><strong>'+(w.done?w.minutes+' min':'0 min')+'</strong></div>').join(''))
 }
 function page(){
  const days=Desk.week(date),{items,completed,minutes}=progress(days),goal=state.exerciseGoal||150
  const force=new Set(completed.filter(strength).map(t=>t.date)).size
  const pct=Math.min(100,minutes*100/goal),left=items.filter(t=>!t.done)
  if(!items.length)return panel('Vamos nos movimentar?',line('Registre um treino que já fez ou planeje o próximo.')+
   buttons(link('quickWorkout','','Já treinei'),link('workout','','Planejar treino','soft'))+
   link('exerciseGoal','','Meta semanal · '+goal+' min','link wide'))+Treino.cards()+recentTraining(days)
  return '<section class="workPanel careMain"><div class="careBig"><b>'+minutes+' min</b><span>'+(minutes>=goal?'Meta da semana cumprida':'Faltam '+(goal-minutes)+' min para a meta da semana')+'</span></div>'+Desk.meter(pct)+
   '<p class="careForce">'+icon(force>=2?'check':'circle',17)+'Força em '+force+(force===1?' dia':' dias')+' · meta de 2</p>'+
   buttons(link('quickWorkout','',icon('plus',17)+'Já treinei'),link('workout','','Planejar','soft'))+'</section>'+
   (left.length?panel('Marcados',left.map(t=>taskRow(t)).join('')):'')+
   (completed.length?panel('Feitos',completed.slice().reverse().map(t=>Desk.row('workoutSheet',state.tasks.indexOf(t),t.name,[Desk.short(t.date),t.duration+' min',t.sets?.length?t.sets.length+(t.sets.length===1?' exercício':' exercícios'):''].filter(Boolean).join(' · '))).join('')):'')+
   Treino.cards()+recentTraining(days)+'<p class="careFoot">A OMS indica de 150 a 300 minutos por semana e força em 2 dias. Qualquer quantidade já ajuda. '+btn('exerciseGoal','','Mudar meta','inlineLink')+'</p>'
 }
 // Último registro de cada exercício, para a pessoa saber de onde partir.
 const lastSet=(name,current)=>state.tasks.filter(t=>t!==current&&t.sets&&t.done&&t.date<=current.date)
  .sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||''))).flatMap(t=>t.sets).find(s=>Desk.plain(s.name)===Desk.plain(name))
 const best=name=>Math.max(0,...state.tasks.filter(t=>t.sets&&t.done).flatMap(t=>t.sets).filter(s=>Desk.plain(s.name)===Desk.plain(name)).map(s=>s.load||0))
 const setText=s=>s.name+' · '+(s.done?.length>1&&new Set(s.done.map(x=>x[0])).size>1?s.done.map(x=>x[0]).join(', ')+' rep.':s.sets+'x'+s.reps)+(s.load?' · '+localNum(s.load)+' kg':'')
 on('quickWorkout',()=>form('O que você fez?','<fieldset class="chipset"><legend>Atividade</legend>'+KINDS.map((k,i)=>'<label><input type="radio" name="kind" value="'+i+'" '+(i?'':'checked')+'><span>'+k+'</span></label>').join('')+'<label><input type="radio" name="kind" value="-1"><span>Outra</span></label></fieldset>'+
  '<div class="otherKind" hidden>'+field('Qual?','other','','text','maxlength="60"')+'</div>'+
  '<fieldset class="chipset"><legend>Quanto tempo?</legend>'+[15,30,45,60].map(n=>'<label><input type="radio" name="fast" value="'+n+'" '+(n===30?'checked':'')+'><span>'+n+' min</span></label>').join('')+'</fieldset>'+
  field('Dia do treino','date',Desk.index===0&&Desk.tab===4&&date<day()?date:day(),'date','required max="'+day()+'"')+
  '<details class="foldy"><summary>Outra duração'+icon('right',15)+'</summary>'+field('Minutos','duration','','number','min="1" max="720" step="1" data-training-minutes')+'</details>','Salvar treino',d=>{
   const name=+d.kind<0?d.other.trim():KINDS[d.kind];if(!name)return warn('Escreva a atividade.')
   if(!+d.duration&&!+d.fast)return warn('Escolha uma duração ou informe os minutos.')
   const item={agent:0,name,date:d.date,time:'',duration:+d.duration||+d.fast,done:true,workout:true}
   const undo=checkpoint(['tasks'])
   if(!change(()=>{state.tasks.push(item);if(Desk.index===0&&Desk.tab===4)date=item.date}))return
   if(strength(item))Desk.run('workoutSheet',state.tasks.indexOf(item));else note(name+' · '+item.duration+' min',undo)
  }))
 document.addEventListener('input',e=>{
  if(e.target.matches('[data-training-minutes]')&&e.target.value)dlg.querySelectorAll('[name=fast]').forEach(el=>el.checked=false)
 })
 document.addEventListener('change',e=>{
  if(e.target.name==='fast'&&dlg.querySelector('[data-training-minutes]'))dlg.querySelector('[data-training-minutes]').value=''
  const box=dlg.querySelector('.otherKind');if(box&&e.target.name==='kind')box.hidden=e.target.value!=='-1'})
 on('workoutSheet',i=>{
  const t=state.tasks[i];if(!t)return
  const known=[...new Set(state.tasks.flatMap(x=>x.sets||[]).map(s=>s.name))].slice(-30)
  form(esc(t.name),'<p>'+Desk.short(t.date)+' · '+t.duration+' min</p>'+(t.sets||[]).map((s,j)=>'<div class="careLine"><span>'+esc(setText(s))+'</span>'+btn('setDrop',i+'|'+j,icon('x',16),'round mini','Apagar')+'</div>').join('')+
   (t.sets?.length?'<div class="workBtns">'+btn('rest',90,icon('clock',17)+'Descansar 90 s','soft')+(t.date<day()||!t.done?btn('liveStart',i,'Treinar com a Vivi','soft'):'')+'</div>':'')+
   field('Exercício','name','','text','required maxlength="50" list="knownSets" placeholder="Ex.: agachamento"')+'<datalist id="knownSets">'+known.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><p class="fine lastSet"></p>'+
   '<div class="three">'+field('Séries','sets',3,'number','required min="1" max="20" step="1"')+field('Repetições','reps',12,'number','required min="1" max="200" step="1"')+field('Carga em kg','load','','number','min="0" max="999" step="any" inputmode="decimal"')+'</div>','Adicionar exercício',d=>{
    if(change(()=>{t.strength=true;(t.sets??=[]).push({name:d.name.trim(),sets:+d.sets,reps:+d.reps,...(+d.load?{load:+d.load}:{})})}))Desk.run('workoutSheet',i)
   },btn('close',0,'Pronto','soft wide')+(t.sets?.length&&t.done&&t.date<day()?btn('workoutAgain',i,'Já fiz este treino hoje','link wide'):'')+Desk.link('editT',i,'Editar ou excluir treino','link wide'))
  const f=dlg.querySelector('form')
  f.elements.name.addEventListener('input',e=>{const s=lastSet(e.target.value,t);const top=best(e.target.value);dlg.querySelector('.lastSet').textContent=s?'Da última vez: '+s.sets+'x'+s.reps+(s.load?' com '+localNum(s.load)+' kg':'')+(top?'. Seu recorde: '+localNum(top)+' kg':''):''})
 })
 // Mesmo treino de outro dia, com as últimas cargas, pronto para ajustar.
 on('workoutAgain',i=>{
  const t=state.tasks[i];if(!t)return
  const item={agent:0,name:t.name,date:day(),time:'',duration:t.duration,done:true,workout:true,strength:true,sets:structuredClone(t.sets||[])}
  if(change(()=>state.tasks.push(item)))Desk.run('workoutSheet',state.tasks.indexOf(item))
 })
 let resting=0
 on('rest',n=>{
  const b=dlg.querySelector('[data-act=rest]');if(!b)return
  clearInterval(resting)
  const row=b.closest('.workBtns'),old=dlg.querySelector('.timer.rest')
  if(b.dataset.on){delete b.dataset.on;b.textContent='Descansar 90 s';old?.remove();return}
  old?.remove();b.dataset.on=1;b.textContent='Parar descanso'
  row.insertAdjacentHTML('beforebegin','<div class="timer rest" role="timer"><strong></strong><small>até a próxima série</small></div>')
  const ring=row.previousElementSibling,number=ring.querySelector('strong'),end=Date.now()+n*1000
  Continuity.enter(ring,0,9,'rest');ring.scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})
  const tick=()=>{
   if(!b.isConnected)return clearInterval(resting)
   const left=(end-Date.now())/1000,s=Math.ceil(left)
   ring.style.setProperty('--progress',Math.min(100,100-left*100/n)+'%')
   if(s>0){if(number.textContent!==String(s))number.textContent=s;return}
   clearInterval(resting);delete b.dataset.on;b.textContent='Descansar de novo';number.textContent='Vai!';ring.querySelector('small').textContent='próxima série';ring.classList.add('over');navigator.vibrate?.([180,90,180])
  }
  resting=setInterval(tick,100);tick()
 })
 on('setDrop',v=>{const [i,j]=v.split('|').map(Number);const undo=checkpoint(['tasks']);if(change(()=>state.tasks[i].sets.splice(j,1))){Desk.run('workoutSheet',i);note('Exercício excluído',undo)}})
 on('workout',()=>Desk.series('training'))
 on('exerciseGoal',()=>form('Minha meta semanal',field('Minutos por semana','goal',state.exerciseGoal||150,'number','required min="0" max="10080"')+'<p class="fine">Zero volta para a meta sugerida, de 150 minutos.</p>','Salvar meta',d=>change(()=>{state.exerciseGoal=+d.goal})))
 Desk.modules[0].before=tab=>{
  if(tab!==Desk.modules[0].tool.tab)return ''
  const days=Desk.week(date),first=days[0],last=days[6],today=day()
  const title=days.includes(today)?'Esta semana':days.includes(shift(today,-7))?'Semana passada':days.includes(shift(today,7))?'Próxima semana':'Semana de treino'
  const brief=d=>fmt(d,{day:'numeric',month:'short'}).replace(' de ',' ').replace('.','')
  const range=(first.slice(0,7)===last.slice(0,7)?Number(first.slice(-2)):brief(first))+' – '+brief(last)+(last.slice(0,4)!==today.slice(0,4)||first.slice(0,4)!==last.slice(0,4)?' '+last.slice(0,4):'')
  return '<div class="period careWeek">'+btn('weekShift',-1,icon('left',18),'','Semana anterior')+
   btn('weekShift',0,'<b>'+title+'</b><small>'+esc(range)+'</small>','','Voltar à semana atual')+btn('weekShift',1,icon('right',18),'','Próxima semana')+'</div>'
 }
 Desk.addTool(0,{label:'Treinos',page,progress,match:/\btreinos?\b|\btreinar\b|atividade fisica|exercicios/,describe:()=>{
  const {minutes,items,completed}=progress(Desk.week(day()))
  return items.length?'Nesta semana você completou '+completed.length+' de '+items.length+' treinos, com '+minutes+' minutos.':'Me conta o que você treinou ou deixa marcado na agenda, e eu acompanho os minutos da semana.'
 }})
})()

Desk.modules[0].tabs.push('Ciclo','Medidas','Exames','Alimentação')
// Na gestação, a mesma aba muda de nome.
Object.defineProperty(Desk.modules[0].tabs,5,{get:()=>Care.baby()?'Gestação':'Ciclo',enumerable:true,configurable:true})
