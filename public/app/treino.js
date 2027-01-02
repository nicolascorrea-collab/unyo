// Treino passo a passo: um exercício por vez, série por série, com descanso e a última carga à mão.
// O treino em andamento fica em state.live e sobrevive a fechar o app. No fim vira um treino comum da agenda.
const Treino=(()=>{
 const {on,line,panel,row,form,change,buttons,link}=Desk
 const same=(a,b)=>Desk.plain(a)===Desk.plain(b)
 const done=()=>state.tasks.filter(t=>t.workout&&t.done&&t.sets?.length).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')))
 const kg=n=>n?localNum(n)+' kg':'sem carga'
 const sets=name=>done().flatMap(t=>t.sets.filter(s=>same(s.name,name)).map(s=>({...s,date:t.date})))
 // Um ponto por dia: a maior carga usada.
 function history(name){
  const map=new Map();for(const s of sets(name))if(s.load>0)map.set(s.date,Math.max(map.get(s.date)||0,s.load))
  return [...map].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,v])=>({date,v}))
 }
 const names=()=>{const a=new Map();for(const t of done())for(const s of t.sets)if(!a.has(Desk.plain(s.name)))a.set(Desk.plain(s.name),s.name);return [...a.values()]}
 const fresh=s=>({name:s.name,sets:s.done?.length||s.sets||3,reps:s.reps||12,load:s.load||0,done:[]})

 function cards(){
  const live=state.live,past=[],seen=new Set()
  for(const t of done()){const k=Desk.plain(t.name);if(!seen.has(k)&&past.length<3){seen.add(k);past.push(t)}}
  const loads=names().map(n=>({n,h:history(n)})).filter(x=>x.h.length>1).slice(0,5)
  return (live?'<section class="workPanel liveCard"><small>Treino em andamento</small><h2>'+esc(live.name)+'</h2>'+line(live.sets.filter(s=>s.done.length>=s.sets).length+' de '+live.sets.length+' exercícios feitos')+buttons(link('live',0,'Continuar'),link('liveDrop',0,'Descartar','soft'))+'</section>':
   panel('Treinar com a Vivi',line('Ela mostra um exercício por vez, conta o descanso e lembra a sua última carga.')+past.map(t=>row('liveStart',state.tasks.indexOf(t),t.name,t.sets.length+(t.sets.length===1?' exercício':' exercícios')+' · último em '+Desk.short(t.date))).join('')+buttons(link('liveNew',0,icon('plus',17)+'Montar um treino',past.length?'soft':'action'))))+
   (loads.length?panel('Evolução de carga',loads.map(({n,h})=>{const d=+(h.at(-1).v-h[0].v).toFixed(2);return row('loadSheet',n,n,kg(h.at(-1).v)+(d?' · '+(d>0?'+':'')+localNum(d)+' kg desde '+Desk.short(h[0].date):' · igual ao começo'))}).join('')):'')
 }

 function begin(name,list,from){
  if(state.live)return Desk.run('live')
  if(change(()=>{state.live={id:Care.uid(),name,start:Date.now(),last:Date.now(),active:0,i:0,rest:90,sets:list.map(fresh),...(from?{from}:{})}}))Desk.run('live')
 }
 on('liveStart',i=>{
  const t=state.tasks[i];if(!t?.sets?.length)return
  // Treino marcado para hoje é concluído no lugar. De outro dia, vira um novo.
  begin(t.name,t.sets,!t.done&&t.date===day()?{name:t.name,date:t.date,time:t.time||''}:null)
 })
 on('liveNew',()=>form('Montar um treino',field('Nome do treino','name','','text','required maxlength="40" placeholder="Ex.: Treino A, pernas"')+exercise(),'Começar',d=>{
  const s=parse(d);if(!d.name.trim()||!s)return warn('Dê um nome ao treino e ao primeiro exercício.')
  begin(d.name.trim(),[s])
 }))
 const exercise=()=>field('Exercício','ex','','text','required maxlength="50" list="liveNames" placeholder="Ex.: agachamento"')+'<datalist id="liveNames">'+names().slice(0,40).map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><div class="three">'+field('Séries','sets',3,'number','required min="1" max="20" step="1"')+field('Repetições','reps',12,'number','required min="1" max="200" step="1"')+field('Carga em kg','load','','number','min="0" max="999" step="any" inputmode="decimal"')+'</div>'
 function parse(d){
  const name=d.ex?.trim();if(!name)return null
  const last=sets(name)[0]
  return {name,sets:+d.sets,reps:+d.reps,load:+d.load||(d.load===''?last?.load||0:0)}
 }
 on('liveAdd',()=>form('Próximo exercício',exercise(),'Adicionar',d=>{
  const s=parse(d);if(!s||!state.live)return
  if(change(()=>{state.live.sets.push(fresh(s));if(state.live.sets[state.live.i]?.done.length>=state.live.sets[state.live.i]?.sets)state.live.i=state.live.sets.length-1}))Desk.run('live')
 },btn('live',0,'Voltar ao treino','link wide')))
 on('liveDrop',()=>{const undo=checkpoint(['live']);if(change(()=>{delete state.live}))note('Treino descartado',undo)})

 // ---------- A folha do treino
 let timer=0,lock=null,sound=null
 const beep=()=>{try{const t=sound.currentTime;for(const [at,f] of [[0,660],[.18,880]]){const o=sound.createOscillator(),g=sound.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(.12,t+at+.02);g.gain.exponentialRampToValueAtTime(.0001,t+at+.16);o.connect(g).connect(sound.destination);o.start(t+at);o.stop(t+at+.18)}}catch{}}
 async function awake(){try{if(!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}catch{}}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dlg.open&&dlg.querySelector('.liveBox'))awake()})
 dlg.addEventListener('close',()=>{lock?.release?.();lock=null;clearInterval(timer)})
 on('live',()=>{
  let live=state.live;if(!live)return
  // A sincronização troca o estado por baixo da folha aberta: leia sempre o treino atual.
  const sync=()=>{live=state.live;if(live){live.last??=Date.now();live.active??=0}return live}
  sync()
  ViviAI.sheet(esc(live.name),'<div class="liveBox"></div>')
  const box=dlg.querySelector('.liveBox');awake()
  const now=()=>live.sets[live.i],over=s=>s.done.length>=s.sets
  const step=(k,label,value,unit)=>'<div class="liveStep"><small>'+label+'</small><div><button type="button" data-step="'+k+'|-1" aria-label="Diminuir '+label.toLowerCase()+'">−</button><b>'+value+(unit?'<small>'+unit+'</small>':'')+'</b><button type="button" data-step="'+k+'|1" aria-label="Aumentar '+label.toLowerCase()+'">+</button></div></div>'
  const bars=()=>'<div class="liveBars" role="img" aria-label="Exercício '+(live.i+1)+' de '+live.sets.length+'">'+live.sets.map((s,i)=>'<i class="'+(i===live.i?'now':'')+'"><u style="width:'+Math.min(100,s.done.length*100/s.sets)+'%"></u></i>').join('')+'</div>'
  function draw(how){
   clearInterval(timer);if(!sync())return dlg.close()
   const s=now(),last=sets(s.name)[0],best=Math.max(0,...sets(s.name).map(x=>x.load||0)),all=live.sets.every(over),next=live.sets.findIndex((x,i)=>i>live.i&&!over(x))
   const old=[...box.querySelectorAll('.liveBars u')].map(u=>u.style.width)
   box.innerHTML=bars()+'<div class="liveMain">'+(all?'<div class="viviHero"><small>Tudo feito</small><strong>'+live.sets.length+(live.sets.length===1?' exercício':' exercícios')+'</strong><p>'+minutes()+' min até aqui. Quer somar mais um ou encerrar?</p></div>':
     '<div class="viviHero liveHero"><small>Exercício '+(live.i+1)+' de '+live.sets.length+'</small><strong>'+esc(s.name)+'</strong><p>'+(last?'Da última vez: '+last.sets+'x'+last.reps+(last.load?' com '+kg(last.load):'')+(best>(last.load||0)?'. Recorde: '+kg(best):''):'Primeira vez aqui. Comece leve.')+'</p></div>'+
     '<div class="liveSets" aria-label="Séries">'+Array.from({length:s.sets},(_,i)=>'<span class="'+(s.done[i]?'on'+(how==='done'&&i===s.done.length-1?' justChecked':''):i===s.done.length?'now':'')+'">'+(s.done[i]?icon('check',16):i+1)+'</span>').join('')+'</div>'+
     '<div class="liveSteps">'+step('reps','Repetições',s.reps)+step('load','Carga',localNum(s.load||0),' kg')+'</div>'+
     '<div class="liveRest"></div>'+
     '<button type="button" class="primary wide" data-do="set">'+icon('check',18)+'Série '+(s.done.length+1)+' feita</button>')+'</div>'+
    (all?'<button type="button" class="primary wide" data-do="end">'+icon('check',18)+'Encerrar treino</button>':'')+
    '<div class="workBtns">'+(all||next<0?'':'<button type="button" class="soft" data-do="skip">Ir para '+esc(live.sets[next].name)+'</button>')+btn('liveAdd',0,icon('plus',16)+'Exercício','soft')+'</div>'+
    (all?'':'<button type="button" class="link wide" data-do="end">Encerrar agora</button>')
   if(!Motion.reduced())box.querySelectorAll('.liveBars u').forEach((u,i)=>old[i]&&old[i]!==u.style.width&&u.animate([{width:old[i]},{width:u.style.width}],{duration:440,easing:Gestos.EASE}))
   if(how==='next')Continuity.enter(box.querySelector('.liveMain'),16,3,'liveNext')
   if(live.restEnd>Date.now())resting();else idle()
  }
  // Pausa longa não vira treino: entre uma série e outra contam no máximo 10 minutos.
  const minutes=()=>Math.max(1,Math.round((live.active+Math.min(6e5,Date.now()-live.last))/6e4))
  // O anel fica sempre no lugar: marcar a série não empurra os botões. Parado, ele mostra e ajusta o tempo.
  function idle(){
   const slot=box.querySelector('.liveRest');if(!slot)return
   slot.innerHTML='<div class="timer rest"><strong>'+live.rest+'</strong><small>s de descanso</small></div><div class="workBtns"><button type="button" class="soft" data-rest="-15" aria-label="Diminuir o descanso">−15 s</button><button type="button" class="soft" data-rest="15" aria-label="Aumentar o descanso">+15 s</button></div>'
  }
  function resting(){
   const slot=box.querySelector('.liveRest');if(!slot)return
   slot.innerHTML='<div class="timer rest" role="timer"><strong></strong><small>descanso</small></div><div class="workBtns"><button type="button" class="soft" data-do="more">+15 s</button><button type="button" class="soft" data-do="go">Pular descanso</button></div>'
   const ring=slot.firstElementChild,number=ring.querySelector('strong');
   const tick=()=>{
    if(!ring.isConnected||!sync())return clearInterval(timer)
    if(!live.restEnd)return draw()
    const left=(live.restEnd-Date.now())/1000,n=Math.ceil(left)
    ring.style.setProperty('--progress',Math.max(0,Math.min(100,100-left*100/live.rest))+'%')
    if(n>0){if(number.textContent!==String(n))number.textContent=n;return}
    clearInterval(timer);number.textContent='Vai!';ring.querySelector('small').textContent='próxima série';ring.classList.add('over');delete live.restEnd;save();slot.querySelector('.workBtns').innerHTML='<button type="button" class="soft" data-do="go">Mudar o descanso</button>'
    navigator.vibrate?.([180,90,180]);beep()
   }
   timer=setInterval(tick,100);tick()
  }
  box.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(!sync())return dlg.close()
   try{sound??=new AudioContext();sound.resume()}catch{}
   if(b.dataset.step){
    const [k,n]=b.dataset.step.split('|'),s=now(),size=k==='load'?(s.load>=20?2.5:1):1
    s[k]=k==='load'?Math.min(999,Math.max(0,+(s.load+n*size).toFixed(2))):Math.min(200,Math.max(1,s.reps+ +n));save()
    b.parentElement.querySelector('b').firstChild.data=k==='load'?localNum(s.load):String(s.reps);return
   }
   if(b.dataset.rest){live.rest=Math.min(300,Math.max(15,live.rest+ +b.dataset.rest));save();box.querySelector('.timer strong').textContent=live.rest;return}
   if(b.dataset.do==='set'){
    const s=now();if(!s||over(s))return draw()
    live.active+=Math.min(6e5,Date.now()-live.last);live.last=Date.now()
    s.done.push([s.reps,s.load||0]);navigator.vibrate?.(20)
    const last=over(s),next=live.sets.findIndex((x,i)=>i>live.i&&!over(x)),first=live.sets.findIndex(x=>!over(x)),to=next<0?first:next
    if(!live.sets.every(over))live.restEnd=Date.now()+live.rest*1000;else delete live.restEnd
    if(last&&to>=0)live.i=to
    save();return draw(last?'next':'done')
   }
   if(b.dataset.do==='more'){live.restEnd+=15000;live.rest=Math.min(300,Math.max(live.rest,Math.ceil((live.restEnd-Date.now())/1000)));save()}
   if(b.dataset.do==='go'){delete live.restEnd;save();draw()}
   if(b.dataset.do==='skip'){const s=live.sets.findIndex((x,i)=>i>live.i&&!over(x));if(s>=0){live.i=s;delete live.restEnd;save();draw('next')}}
   if(b.dataset.do==='end')finish(minutes())
  }
  draw()
 })
 function finish(mins){
  const live=state.live,list=live.sets.filter(s=>s.done.length);if(!list.length)return Desk.remove('Descartar o treino?','Nenhuma série foi marcada.',()=>{delete state.live})
  // Recorde só vale contra treinos anteriores.
  const records=list.filter(s=>{const top=Math.max(...s.done.map(x=>x[1])),old=sets(s.name).map(x=>x.load||0);return old.length&&top>Math.max(...old)}).map(s=>s.name)
  const tidy=list.map(s=>({name:s.name,sets:s.done.length,reps:s.done.at(-1)[0],done:s.done,...(Math.max(...s.done.map(x=>x[1]))?{load:Math.max(...s.done.map(x=>x[1]))}:{})}))
  const total=Math.round(list.flatMap(s=>s.done).reduce((n,[r,l])=>n+r*l,0)),time=Math.min(720,mins),undo=checkpoint(['tasks','live'])
  if(!change(()=>{
   const f=live.from,plan=f&&state.tasks.find(t=>t.workout&&!t.done&&t.name===f.name&&t.date===f.date&&(t.time||'')===f.time)
   const t=plan||{agent:0,name:live.name,date:day(),time:'',workout:true};Object.assign(t,{done:true,strength:true,duration:time,sets:tidy});if(!plan)state.tasks.push(t)
   delete state.live
  }))return
  ViviAI.sheet('Treino feito',ViviAI.hero(live.name,time+' min',list.length+(list.length===1?' exercício':' exercícios')+(total?', '+localNum(total)+' kg somando tudo':''))+(records.length?'<div class="viviStep"><small>Recorde de carga</small><b>'+esc(records.join(', '))+'</b></div>':'')+tidy.map(s=>'<div class="careLine"><span>'+esc(s.name)+'</span><b>'+s.sets+'x'+s.reps+(s.load?' · '+kg(s.load):'')+'</b></div>').join('')+'<button type="button" class="primary wide" data-act="close" data-v="0">Concluir</button><button type="button" class="link wide" id="liveUndo">Desfazer</button>')
  dlg.querySelector('#liveUndo').onclick=()=>undo()
  if(records.length)setTimeout(()=>{const f=dlg.open&&dlg.querySelector('.entryIcon');if(f)celebrate(f)},420)
 }

 on('loadSheet',name=>{
  const h=history(name);if(!h.length)return
  const lo=Math.min(...h.map(x=>x.v)),hi=Math.max(...h.map(x=>x.v)),t0=Date.parse(h[0].date),span=Date.parse(h.at(-1).date)-t0,x=p=>8+284*(span?(Date.parse(p.date)-t0)/span:.5),y=v=>hi>lo?12+(hi-v)*76/(hi-lo):50
  ViviAI.sheet(esc(name),ViviAI.hero('Maior carga',kg(hi),'em '+Desk.short(h.find(p=>p.v===hi).date))+(h.length>1?'<svg class="careCurve" viewBox="0 0 300 100" role="img" aria-label="Carga em '+h.length+' dias"><polyline pathLength="1" points="'+h.map(p=>x(p).toFixed(1)+','+y(p.v).toFixed(1)).join(' ')+'"/>'+h.map(p=>'<circle cx="'+x(p).toFixed(1)+'" cy="'+y(p.v).toFixed(1)+'" r="3.5"/>').join('')+'</svg><div class="careAxis"><span>'+Desk.short(h[0].date)+'</span><span>'+Desk.short(h.at(-1).date)+'</span></div>':'')+
   h.slice(-10).reverse().map(p=>'<div class="careLine"><span>'+Desk.short(p.date)+'</span><b>'+kg(p.v)+'</b></div>').join('')+'<p class="careFoot">Cada ponto é a maior carga do dia. Técnica e descanso valem mais que recorde.</p>')
 })
 return {cards,history}
})()
