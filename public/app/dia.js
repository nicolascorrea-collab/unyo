// Fechar o dia: um lugar só para atualizar tudo. Cada assistente faz no máximo uma pergunta, uma por vez,
// e só sobre o que ainda falta. Dá para contar tudo em uma frase, tocar nas respostas ou pular.
const DayClose=(()=>{
 let d,queue=[],at=0,done=0
 const entry=()=>Care.entry(d)||{}
 const chip=(k,v,label,cls='')=>btn('dayAnswer',k+'|'+v,label,'dayPick '+cls)
 const spoke=x=>x&&Object.keys(x).some(k=>!['sample','closed'].includes(k))
 // Só entra o que a pessoa usa e ainda não respondeu neste dia.
 function questions(on){
  const e=Care.entry(on)||{},h=Care.health(),today=on===day(),list=[],f=h.food||{}
  if(e.mood==null)list.push('mood')
  if(e.sleep==null)list.push('sleep')
  const due=Care.dosesOn(on).filter(x=>!x.status&&(!today||x.time<=Care.clock()));if(due.length)list.push('meds')
  if(h.water!==false&&(e.water||0)<(h.goal||2000))list.push('water')
  if(!e.meals?.length&&!f.care)list.push('food')
  if(Care.movement(on)==null)list.push('move')
  const last=Care.measures('weight').at(-1)
  if(today&&h.weightGoal&&!f.care&&!f.hide&&(!last||last.date<=shift(on,-7)))list.push('weight')
  if(!state.money.some(m=>m.date===on&&m.amount<0)&&e.spend==null&&(state.money.length||state.profile?.finance))list.push('money')
  if(state.tasks.some(t=>t.date===on&&!t.done))list.push('tasks')
  if(state.habits.some(x=>dueOn(x,on)&&!x.days.includes(on)&&!habitLink(x)))list.push('habits')
  return list
 }
 const ASK={
  mood:{who:0,say:()=>d===day()?'Como foi seu dia?':'Como foi ontem?',html:()=>'<div class="dayFaces">'+Care.moods.map((m,i)=>btn('dayAnswer','mood|'+i,Care.moodFace(i)+'<span>'+m+'</span>','',m)).join('')+'</div>',save:v=>{Care.write(d).mood=+v}},
  sleep:{who:0,say:()=>'Quantas horas você dormiu?',html:()=>[5,6,7,8,9].map(n=>chip('sleep',n,n+' h')).join('')+btn('logSleep',d,'Outro','dayPick'),save:v=>{const e=Care.write(d);e.sleep=+v;delete e.bed;delete e.wake}},
  meds:{who:0,say:()=>'Tomou os remédios?',hint:()=>Care.dosesOn(d).filter(x=>!x.status&&(d!==day()||x.time<=Care.clock())).map(x=>(Care.whoName(x.m)?Care.whoName(x.m)+': ':'')+x.m.name+' '+x.time).join(' · '),html:()=>chip('meds','all','Tomei todos','main')+chip('meds','some','Marcar um por um'),
   save:v=>{if(v==='some'){Desk.run('daySheet',d);return true}for(const x of Care.dosesOn(d))if(!x.status&&(d!==day()||x.time<=Care.clock()))Care.mark(d,x.m.id,x.time,'taken')}},
  water:{who:0,say:()=>'Quanta água você bebeu?',hint:()=>entry().water?'Já tem '+Setup.liters(entry().water)+' anotados':'',html:()=>{const goal=Care.health().goal||2000,a=[...new Set([500,1000,1500,2000,goal])].filter(n=>n>(entry().water||0)&&n<=goal).sort((x,y)=>x-y).slice(-4);return a.map(n=>chip('water',n,Setup.liters(n)+(n===goal?' · meta':''))).join('')},save:v=>{Care.write(d).water=+v}},
  food:{who:0,say:()=>'O que você comeu?',hint:()=>'Pode escrever tudo junto, do seu jeito.',html:()=>'<form class="dayTell" data-kind="food"><textarea name="text" rows="2" maxlength="600" aria-label="O que você comeu" placeholder="Ex.: pão com ovo, almocei arroz e frango, 1 açaí de 300 ml"></textarea><button class="primary">Contar</button></form>'},
  move:{who:0,say:()=>'Você se mexeu?',html:()=>chip('move',0,'Hoje não')+[15,30,60].map(n=>chip('move',n,n+' min')).join(''),save:v=>{Care.write(d).move=+v}},
  weight:{who:0,say:()=>'Quer se pesar hoje?',hint:()=>'Uma vez por semana já basta. O peso varia de um dia para o outro.',html:()=>'<form class="dayTell" data-kind="weight"><input name="text" type="text" inputmode="decimal" aria-label="Peso em kg" placeholder="Peso em kg"><button class="primary">Salvar</button></form>'},
  money:{who:1,say:()=>'Gastou alguma coisa?',html:()=>'<form class="dayTell" data-kind="money"><input name="text" type="text" maxlength="120" aria-label="O que gastou" placeholder="Ex.: 32,90 no almoço"><button class="primary">Anotar</button></form>'+chip('money','0','Não gastei nada'),save:()=>{Care.write(d).spend=0}},
  tasks:{who:2,say:()=>'O que ficou pronto?',hint:()=>'O que sobrar, eu passo para amanhã.',html:()=>pick('tasks',state.tasks.filter(t=>t.date===d&&!t.done).slice(0,6).map(t=>[state.tasks.indexOf(t),t.name]))+chip('tasks','go','Continuar','main'),
   save:()=>{const on=[...dlg.querySelectorAll('.dayTick[aria-pressed=true]')].map(b=>state.tasks[b.dataset.v.split('|')[1]]),rest=state.tasks.filter(t=>t.date===d&&!t.done&&!on.includes(t)),to=d===day()?shift(d,1):day()
    for(const t of on)toggleRoutine('task',state.tasks.indexOf(t),d)
    for(const t of rest)if(!t.visit&&!t.time){t.date=to;t.modified=true;t.sample=false;Desk.syncLink(t)}}},
  habits:{who:2,say:()=>'Quais hábitos você fez?',html:()=>pick('habits',state.habits.map((x,i)=>[i,x.name,x]).filter(([,,x])=>dueOn(x,d)&&!x.days.includes(d)&&!habitLink(x)).slice(0,6))+chip('habits','go','Continuar','main'),
   save:()=>{for(const b of dlg.querySelectorAll('.dayTick[aria-pressed=true]')){const x=state.habits[b.dataset.v.split('|')[1]];if(!x.days.includes(d))x.days.push(d)}}}
 }
 const pick=(k,list)=>'<div class="dayTicks">'+list.map(([i,name])=>'<button type="button" class="dayTick" data-act="dayTick" data-v="'+k+'|'+i+'" aria-pressed="false"><i>'+icon('check',15)+'</i>'+esc(name)+'</button>').join('')+'</div>'
 function open(on=day()){
  d=on||day();queue=questions(d);at=0;done=0
  if(!queue.length)return finish()
  const quick=queue.length+(queue.length===1?' pergunta':' perguntas')
  modal(d===day()?'Fechar o dia':'Fechar '+fmt(d,{weekday:'long'}),'<div class="dayStart">'+face(6,76)+'<h1>Me conta tudo de uma vez</h1><p>Eu chamo quem precisar e deixo pronto para você confirmar.</p>'+
   '<form class="dayTell" data-kind="all"><textarea name="text" rows="3" maxlength="900" aria-label="Conte seu dia" placeholder="Ex.: dormi 7 horas, almocei arroz e frango, gastei 40 no Uber e caminhei 30 min"></textarea><button class="primary wide">Contar para o Juno</button></form>'+
   btn('dayNext',0,'Prefiro tocar · '+quick,'soft wide')+'</div>')
  dlg.classList.add('daySheet')
 }
 function step(){
  const k=queue[at];if(!k)return finish()
  const q=ASK[k],hint=q.hint?.()
  modal(d===day()?'Fechar o dia':'Fechar '+fmt(d,{weekday:'long'}),'<div class="dayBar" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="'+queue.length+'" aria-valuenow="'+at+'"><i style="width:'+Math.max(4,at*100/queue.length)+'%"></i></div>'+
   '<div class="dayAsk">'+face(q.who,64)+'<small>'+names[q.who]+'</small><h1>'+q.say()+'</h1>'+(hint?'<p>'+esc(hint)+'</p>':'')+'<div class="dayPicks">'+q.html()+'</div></div>'+btn('dayNext',1,'Pular','link wide'))
  dlg.classList.add('daySheet')
 }
 function next(){at++;step()}
 // ---- Incentivo sem culpa: conta os dias da semana, sem zerar quando a pessoa falha.
 const closed=x=>{const e=Care.entry(x);return !!e?.closed}
 const week=()=>Array.from({length:7},(_,i)=>shift(day(),i-6))
 function gift(){
  const n=week().filter(closed).length,found=Care.discoveries(),w=progress()
  if(found.list.length)return ['A Vivi percebeu',found.list[0].text]
  if(w&&w.pct>0)return ['Seu objetivo',w.text]
  if(found.need)return ['Próxima descoberta','Com mais '+found.need+(found.need===1?' dia':' dias')+', a Vivi mostra o que deixa seus dias melhores.']
  return ['Nesta semana',n+(n===1?' dia fechado':' dias fechados')]
 }
 function finish(){
  const fresh=!entry().closed&&(done||spoke(entry()))
  if(fresh){Care.write(d).closed=true;save();render(false)}
  const n=week().filter(closed).length,[head,text]=gift()
  modal('Dia fechado','<div class="dayStart dayDone">'+face(6,88)+'<h1>'+(d===day()?'Pronto por hoje!':'Tudo em dia!')+'</h1><div class="dayWeek" role="img" aria-label="'+n+' de 7 dias fechados">'+week().map(x=>'<span class="'+(closed(x)?'on':'')+'"><i>'+(closed(x)?icon('check',14):'')+'</i>'+fmt(x,{weekday:'narrow'})+'</span>').join('')+'</div>'+
   '<div class="dayGift"><small>'+icon('spark',15)+head+'</small><b>'+esc(text)+'</b></div>'+btn('close',0,'Fechar','primary wide')+(d===day()?btn('daySheet',d,'Ver meu dia','link wide'):'')+'</div>')
  dlg.classList.add('daySheet')
  if(fresh)setTimeout(()=>{const f=dlg.querySelector('.dayDone .face');if(f)celebrate(f)},360)
 }
 // ---- Objetivo de peso: quanto já andou, sem pressa.
 function progress(){
  const h=Care.health(),f=h.food||{},list=Care.measures('weight'),last=list.at(-1)
  if(!h.weightGoal||f.care||f.hide||!last)return null
  const from=h.weightFrom||list[0].v,total=Math.abs(h.weightGoal-from),dir=Math.sign(h.weightGoal-from)||-1
  const walked=(last.v-from)*dir,left=(h.weightGoal-last.v)*dir,n=x=>localNum(+Math.abs(x).toFixed(1))
  if(!total)return null
  const old=list.filter(x=>x.date<=shift(last.date,-14)&&x.date>=shift(last.date,-45)).at(-1)
  const perWeek=old?(old.v-last.v)/((new Date(last.date)-new Date(old.date))/6048e5):0
  return {pct:Math.max(0,Math.min(100,walked*100/total)),fast:perWeek>1,
   text:left<=0?'Você chegou aos '+n(h.weightGoal)+' kg que queria.':walked>0?'Já foram '+n(walked)+' de '+n(total)+' kg. Faltam '+n(left)+'.':'Faltam '+n(left)+' kg para '+n(h.weightGoal)+' kg. Sem pressa.'}
 }
 function tell(kind,text){
  if(kind==='weight'){
   const v=+text.replace(',','.');if(!(v>=20&&v<=400))return warn('Confira o peso em kg.')
   state.measures??=[];state.measures.push({id:Care.uid(),kind:'weight',v,date:d,time:Care.clock()});Care.own().weight=v;done++;if(save()){render(false);next()}return
  }
  if(kind==='money'){
   const m=text.match(/^(?:gastei |paguei )?(?:r\$ ?)?([\d.,]+)(?: ?reais)?(?: (?:no |na |com |em |de |o |a )?(.+))?$/i),amount=m&&amountOf(m[1])
   if(amount){const name=(m[2]||'Despesa').replace(/^./,c=>c.toUpperCase());state.money.push({name,category:category(name),amount:-amount,date:d});done++;if(save()){render(false);note('Anotado · '+money(amount));next()}return}
  }
  // Texto livre: a conversa entende, chama os outros assistentes e traz os cartões prontos.
  const on=d;window.chatScope=null;chat(kind==='money'?1:kind==='food'?0:6)
  resume=on;send((on===day()?'':'Ontem: ')+(kind==='food'&&!/com[ie]|almoc|jant|lanch/i.test(text)?'comi ':'')+text)
 }
 let resume=null
 document.addEventListener('submit',e=>{
  const f=e.target.closest?.('.dayTell');if(!f)return
  e.preventDefault();e.stopImmediatePropagation()
  const text=f.elements.text.value.trim();if(!text)return f.elements.text.focus()
  tell(f.dataset.kind,text)
 },true)
 // Depois de contar na conversa, fechar a janela volta para o que ainda falta.
 document.addEventListener('click',e=>{
  if(!resume||!e.target.closest('dialog.chat [data-act=close]'))return
  const on=resume;resume=null
  setTimeout(()=>{if(dlg.open)return;d=on;queue=questions(on);at=0;done=1;step()},360)
 })
 Desk.on('dayClose',v=>open(v||day()));Desk.on('dayNext',n=>+n?next():step())
 Desk.on('dayTick',()=>{})
 Desk.on('dayAnswer',v=>{
  const [k,x]=v.split('|'),q=ASK[k];if(!q||queue[at]!==k)return
  const stay=q.save(x);if(stay)return
  done++;if(save()){render(false);next()}
 })
 document.addEventListener('click',e=>{const b=e.target.closest('.dayTick');if(b)b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))})
 // Convite do Início: à noite para hoje, de manhã para o dia que ficou em aberto.
 function invite(now=new Date()){
  if(Care.health().checkin===false)return null
  const h=now.getHours(),y=shift(day(),-1),used=Object.keys(state.diary||{}).some(k=>k>=shift(day(),-14)&&k<y&&spoke(state.diary[k])&&!state.diary[k].sample)
  if(h>=18&&!closed(day())){const n=questions(day()).length;if(n)return {title:'Fechar o dia',label:n+(n===1?' pergunta rápida':' perguntas rápidas'),d:day()}}
  if(h>=5&&h<12&&used&&!spoke(Care.entry(y)))return {title:'Como foi ontem?',label:'Ficou em branco · leva 1 minuto',d:y}
  return null
 }
 return {open,questions,invite,progress,closed}
})()
