// Ponte entre as conversas e a Saúde: o que a pessoa conta vira um cartão pronto, que ela confirma com um toque.
// Frases simples são entendidas no aparelho, sem IA. As outras vão para a IA, que devolve os mesmos tipos de cartão.
const CareAI=(()=>{
 const KEYS=['diary','meds','doses','measures','vaccines','tasks','bills','profile','menu','snoozes','cards','sessions','subjects','shelf','outings']
 const snap=()=>JSON.stringify(KEYS.map(k=>state[k]??null))
 const undos=new WeakMap()
 const num=s=>+String(s).replace(',','.')
 const hhmm=s=>{const m=String(s||'').match(/^(\d{1,2})(?:h|:)?(\d{2})?/);return m&&+m[1]<24&&+(m[2]||0)<60?pad(m[1])+':'+(m[2]||'00'):''}
 const when=x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')?x.date:x.yesterday?shift(day(),-1):day()
 const label=d=>d===day()?'':d===shift(day(),-1)?' · ontem':' · '+fmt(d,{day:'numeric',month:'short',...(d.slice(0,4)===day().slice(0,4)?{}:{year:'numeric'})})
 const MEASURE={peso:'weight',pressao:'pressure',glicose:'glucose',temperatura:'temp',batimentos:'pulse'}
 const findMed=name=>{
  // Os meus primeiro. Remédio de quem eu cuido só entra quando nenhum meu combina.
  // Dois meus com nome parecido: a pessoa escolhe, nunca cai no de outra.
  const all=Care.meds().filter(m=>!m.paused),a=matchMed(name,all.filter(m=>!m.who)),pick=a.length?a:matchMed(name,all.filter(m=>m.who))
  return pick.length===1?pick[0]:null
 }
 const matchMed=(name,list)=>{
  const p=Desk.plain(name||'')
  const exact=list.filter(m=>Desk.plain(m.name)===p)
  return exact.length?exact:p.length>3?list.filter(m=>Desk.plain(m.name).includes(p)||p.includes(Desk.plain(m.name))):[]
 }
 // Vincule a confirmação à dose mostrada, mesmo se o relógio mudar ou outro cartão for salvo.
 function lockDose(x){
  const m=findMed(x.name),date=when(x),time=hhmm(x.time)
  if(!m||!Care.active(m,date)||date<'1900-01-01'||date>day()||day(date+'T12:00')!==date||x.time&&!time)return null
  if(time&&date===day()&&time>Care.clock())return null
  if(!m.times?.length){
   if(!time&&date!==day())return null
   const at=time||Care.clock()
   return Care.doseOf(date,m,at)?null:{...x,date,time:at,medId:m.id,asNeeded:true}
  }
  const choices=Care.dosesOn(date).filter(o=>o.m===m&&!o.status&&(date<day()||o.time<=Care.clock())&&(!time||o.time===time))
  return choices.length===1?{...x,date,time:choices[0].time,medId:m.id}:null
 }
 function prepare(x){
  if(x?.type!=='remedio_tomado')return x
  return lockDose(x)||{type:'reviewDose',date:when(x)}
 }
 const kc=n=>n&&Food.numbers()?' · cerca de '+localNum(Math.round(n))+' kcal':''

 const grams=x=>{const a=Food.numbers()?Food.MACROS.filter(([k])=>x[k]>0).map(([k,n])=>n.toLowerCase()+' '+Math.round(x[k])+' g'):[];return a.length?', '+a.join(', '):''}
 // Tratamento com prazo termina sozinho. “De 8 em 8 horas” vira horários a partir da primeira dose.
 const lasts=x=>x.days>=1&&x.days<=365?Math.round(x.days):0
 const gap=x=>[4,6,8,12,24].includes(+x.every)?+x.every:0
 const skips=x=>x.everyDays>1&&x.everyDays<=90?Math.round(x.everyDays):0
 // Frequência que o cartão não sabe guardar com segurança vai para o formulário, nunca vira “todo dia”.
 const unsure=x=>!skips(x)&&/seman|quinzen|\bmes(es)?\b|mensal|dia sim|dias? alternad|\b(?:36|48|72) ?h|a cada \d+ dias/.test(Desk.plain([x.dose,x.how].join(' ')))
 const onDemand=x=>!gap(x)&&/\bse\b|quando|dor|febre|necess|crise|sos\b/.test(Desk.plain(x.how||''))
 const courseEnd=(x,start,wrap)=>lasts(x)?shift(start,lasts(x)-1+(wrap?1:0)):''
 function newMed(x){
  const list=times(x),first=gap(x)&&hhmm(x.first)||'',start=first&&first<=Care.clock()?shift(day(),1):day(),wrap=!!first&&list.some(t=>t<first)
  return {id:Care.uid(),name:x.name,...(x.who&&Care.cared().some(p=>p.id===x.who)?{who:x.who}:{}),dose:x.dose||'',times:list,start,...(first?{first}:{}),...(x.how?{how:x.how}:{}),...(skips(x)?{every:skips(x)}:{}),...(lasts(x)?{end:courseEnd(x,start,wrap),...(wrap?{wrap}:{})}:{}),...(x.value>0?{stock:x.value}:{})}
 }
 const spread=(first,every)=>Array.from({length:24/every},(_,i)=>{const t=(Care.minutes(first)+i*every*60)%1440;return pad(Math.floor(t/60))+':'+pad(t%60)}).sort()

 // Cada tipo sabe se descrever e se aplicar. Sem descrição válida, o cartão não aparece.
 const ACTIONS={
  refeicao:{say:x=>x.text&&Food.TYPES[x.meal??Food.guess()]+' · '+x.text+kc(x.kcal)+grams(x)+label(when(x)),do:x=>Food.add(when(x),{type:x.meal??Food.guess(),text:x.text,kcal:x.kcal,protein:x.protein,carbs:x.carbs,fat:x.fat,place:x.place,time:hhmm(x.time)||undefined}),
   edit:x=>{Care.mealDraft={type:x.meal,text:x.text,kcal:x.kcal,protein:x.protein,carbs:x.carbs,fat:x.fat,date:when(x),expanded:!!x.kcal};Desk.run('meal','')}},
  cardapio:{say:x=>x.items?.length&&'Cardápio de hoje\n'+x.items.map(i=>Food.TYPES[i.meal]+': '+i.text+kc(i.kcal)).join('\n'),do:x=>{state.menu={date:day(),items:x.items.map(i=>({type:i.meal,text:i.text,...(i.kcal?{kcal:Math.round(i.kcal)}:{})}))}},ok:'Usar este',open:['foodSheet',0]},
  humor:{say:x=>x.value>=1&&x.value<=5&&'Humor · '+Care.moods[Math.round(x.value)-1]+(x.text?' · '+x.text:'')+label(when(x)),do:x=>{const e=Care.write(when(x));e.mood=Math.round(x.value)-1;if(x.text)e.note=[e.note,x.text].filter(Boolean).join('\n')}},
  sintoma:{say:x=>x.text&&'Sintoma · '+x.text+' · '+['leve','média','forte'][level(x)]+label(when(x)),do:x=>{(Care.write(when(x)).symptoms??=[]).push({name:x.text,level:level(x),time:hhmm(x.time)||Care.clock()})}},
  anotacao:{say:x=>x.text&&'Anotação · '+x.text,do:x=>{const e=Care.write(when(x));e.note=[e.note,x.text].filter(Boolean).join('\n')}},
  remedio_novo:{say:x=>x.name&&(Care.whoName(x)?Care.whoName(x)+' · ':'')+'Remédio · '+[x.name,x.dose,times(x).join(', ')||(gap(x)?'a cada '+gap(x)+' h':'quando precisar'),skips(x)?'a cada '+skips(x)+' dias':'',x.how].filter(Boolean).join(' · ')+(lasts(x)?', por '+lasts(x)+(lasts(x)===1?' dia':' dias'):'')+(x.value?' · tenho '+x.value:'')+(x.who?'':allergy(x.name)),
   do:x=>{(state.meds??=[]).push(newMed(x))},edit:x=>{const {id,...draft}=newMed(x);Care.medDraft=draft;Desk.run('med','')},
   stop:x=>x.who===undefined&&Care.cared().length&&!(x.asked||[]).includes('who')?'Diga para quem é o remédio antes de confirmar.':gap(x)&&!times(x).length?'Diga a hora da próxima dose antes de confirmar.':unsure(x)?'Esse remédio não é de todo dia. Toque em Editar e confira os dias com a receita.':findMed(x.name)&&!x.again?(x.again=true,'Você já tem '+x.name+' na lista. Toque de novo só se for outro remédio.'):'',open:['section',1]},
  reviewDose:{say:()=> 'Confira o remédio e o horário antes de registrar. Nenhuma dose foi marcada.',ok:'Conferir doses',go:x=>['reviewDose',x.date]},
  remedio_tomado:{say:x=>{
   const dose=lockDose(x)
   if(!dose||!x.medId||dose.medId!==x.medId||!!dose.asNeeded!==!!x.asNeeded)return ''
   const who=Care.whoName(Care.meds().find(m=>m.id===x.medId))
   return (who?who+' · dose de ':'Tomei ')+x.name+(x.asNeeded?' às ':' das ')+x.time+label(x.date)
  },do:x=>Care.mark(x.date,x.medId,x.time,'taken')},
  adiar:{say:x=>{const m=Care.meds().find(m=>m.id===x.medId);return m&&!Care.doseOf(day(),m,x.time)&&x.until>Care.clock()&&x.until>x.time&&'Adiar '+(Care.whoName(m)?Care.whoName(m)+', ':'')+m.name+' das '+x.time+' para '+x.until},do:x=>Care.snooze(day(),Care.meds().find(m=>m.id===x.medId),x.time,x.until)},
  remedio_parar:{say:x=>{const m=findMed(x.name);return m&&'Pausar os avisos de '+m.name+(Care.whoName(m)?', de '+Care.whoName(m):'')+'. Só pare de tomar se o seu médico orientou.'},do:x=>{findMed(x.name).paused=true}},
  consulta:{say:x=>x.text&&when(x)>=day()&&'Marcar · '+[x.text,fmt(when(x),{weekday:'short',day:'numeric',month:'short'}),hhmm(x.time),x.place].filter(Boolean).join(' · '),
   do:x=>state.tasks.push({name:x.text,date:when(x),time:hhmm(x.time),done:false,agent:0,visit:x.visit=Care.uid(),...(x.place?{place:x.place}:{})})},
  vacina:{say:x=>x.name&&when(x)<=day()&&'Vacina · '+x.name+(label(when(x))||' · hoje'),do:x=>(state.vaccines??=[]).push({id:Care.uid(),name:x.name,date:when(x)})},
  ciclo:{say:x=>Care.health().cycle!==false||x?'Menstruação · '+['leve','médio','intenso'][level(x)]+(label(when(x))||' · hoje'):'',do:x=>{Care.own().cycle=true;Care.write(when(x)).flow=level(x)+1}},
  alergia:{say:x=>x.text&&'Alergia na ficha de emergência · '+x.text,do:x=>{const c=Care.own().card??={};c.allergies=[c.allergies,x.text].filter(Boolean).join(', ').slice(0,200)}},
  meta_agua:{say:x=>x.value>=500&&x.value<=6000&&'Meta de água · '+Setup.liters(x.value)+' por dia',do:x=>{const h=Care.own();h.goal=Math.round(x.value/50)*50;h.water??=true}},
  meta_sono:{say:x=>x.value>=6&&x.value<=11&&'Meta de sono · '+Tracker.dur(x.value)+' por noite',do:x=>{Care.own().sleepGoal=x.value}},
  meta_treino:{say:x=>x.value>=10&&x.value<=1500&&'Meta de treino · '+Math.round(x.value)+' min por semana',do:x=>{state.exerciseGoal=Math.round(x.value)}},
  meta_alimentacao:{say:()=>'Calcular sua referência de calorias com segurança',ok:'Calcular',go:['foodGoal',0]},
  resumo_medico:{say:()=>'Resumo dos últimos 30 dias para a consulta',ok:'Abrir',go:['doctor',0]},
  // Um gasto com comida vira convite para registrar a refeição. A resposta transforma o cartão na refeição.
  comeu:{say:x=>x.place&&'Vi o gasto em “'+x.place+'”. Quer me contar o que você comeu? Pode ser do seu jeito.'},
  repor:{say:x=>findMed(x.name)&&'Comprou '+x.name+'? Me diz quantos vieram e eu atualizo o estoque.',ok:'Atualizar',go:x=>['restock',x.id]},
  gastou:{say:x=>x.text,ok:'Anotar gasto',go:x=>['careSpent',JSON.stringify({name:x.name,date:when(x)})]},
  // Tarefa e custo que outro assistente assume depois de um registro de saúde.
  comprar:{say:x=>x.text&&'Tarefa · '+x.text+label(when(x)),do:x=>state.tasks.push({name:x.text,date:when(x),time:'',done:false,agent:2})},
  custo:{say:x=>x.text,ok:'Informar valor',go:x=>['careCost',JSON.stringify({name:x.name,date:when(x),visit:x.visit||''})]},
  horario:{say:x=>x.text,ok:'Mudar horário',go:x=>['careMove',x.visit]},
  treinar:{say:x=>x.text,ok:'Escolher horários',go:['workout','']},
  emergencia:{say:()=>'Ficha de emergência',ok:'Abrir',go:['emergency',0]},
  respirar:{say:()=>'Respirar por 1 minuto',ok:'Começar',go:['breathe',0]}
 }
 for(const [type,kind] of Object.entries(MEASURE)){
  const k=Care.KINDS[kind],fits=v=>v>=k.min&&v<=k.max
  ACTIONS[type]={say:x=>fits(x.value)&&(!k.pair||fits(x.value2)&&x.value>x.value2)&&k.name+' · '+Care.measureText({kind,v:x.value,v2:x.value2})+label(when(x)),
   do:x=>{(state.measures??=[]).push({id:Care.uid(),kind,v:x.value,...(k.pair?{v2:x.value2}:{}),date:when(x),time:hhmm(x.time)||Care.clock()});if(kind==='weight')Care.own().weight=Care.measures('weight').at(-1).v}}
 }
 function level(x){return [0,1,2].includes(+x.level)?+x.level:1}
 function times(x){return [...new Set((x.times||[]).map(hhmm).filter(Boolean))].sort().slice(0,6)}
 function allergy(name){
  const hit=Desk.plain(Care.health().card?.allergies||'').split(/[^a-z0-9]+/).filter(w=>w.length>3).find(w=>Desk.plain(name).includes(w))
  return hit?'. Atenção: sua ficha diz alergia a '+hit+'. Confirme com o médico.':''
 }
 const describe=x=>{try{return ACTIONS[x?.type]?.say(x)||''}catch{return ''}}
 const bubbles=(list,now=Date.now())=>list.map(prepare).map((x,i)=>({x,text:describe(x),i})).filter(o=>o.text).map(o=>({agent:o.x.agent??0,local:true,private:true,cact:o.x,text:o.text,ts:now+o.i}))

 // ---- Perguntas que mudam o registro: uma por vez, com resposta de um toque, e sempre dá para pular.
 // A IA manda as dela (tamanho e acompanhamentos da comida). As de horário, local e intensidade saem daqui.
 const nextHours=()=>{const h=+Care.clock().slice(0,2),later=[1,2].map(n=>h+n).filter(n=>n<24).map(n=>pad(n)+':00');return [...new Set([...later,'08:00'])].map(t=>t<=Care.clock()?t+' de amanhã':t)}
 const ASK={
  consulta:x=>!hhmm(x.time)&&{key:'time',text:'Que horas é?',free:'time',options:[]}||
   !x.place&&{key:'place',text:'Onde vai ser?',free:'place',options:[...new Set(state.tasks.filter(t=>t.visit&&t.place).map(t=>t.place).reverse())].slice(0,2).map(p=>({text:p}))},
  remedio_novo:x=>x.who===undefined&&Care.cared().length&&{key:'who',text:'Para quem é?',options:[{text:'Para mim',who:''},...Care.cared().slice(0,5).map(p=>({text:p.name,who:p.id}))]}||
   !times(x).length&&gap(x)&&{key:'first',text:'É a cada '+gap(x)+' h. Que horas é a próxima dose?',free:'first',options:nextHours().map(text=>({text}))}||
   !times(x).length&&!onDemand(x)&&!unsure(x)&&{key:'times',text:'Que horas você toma?',free:'times',options:[['De manhã, 8h',['08:00']],['À noite, 20h',['20:00']],['8h e 20h',['08:00','20:00']],['Só quando precisar',[]]].map(([text,times])=>({text,times}))}||
   !x.dose&&{key:'dose',text:'Quanto você toma por vez?',free:'dose',options:['1 comprimido','2 comprimidos','10 gotas'].map(text=>({text}))},
  comeu:x=>{const p=Desk.plain(x.place),usual=Object.keys(state.diary||{}).sort().slice(-60).flatMap(d=>Food.meals(d)).filter(m=>m.place&&Desk.plain(m.place)===p&&m.text).at(-1)
   return {key:'ate',text:usual?'Foi o de sempre?':'O que teve?',free:'meal',options:usual?[{text:usual.text,kcal:usual.kcal}]:[]}},
  sintoma:x=>x.level==null&&{key:'level',text:'Está leve, médio ou forte?',options:['Leve','Médio','Forte'].map((text,level)=>({text,level}))},
  refeicao:x=>{
   // Sem calorias (conversa sem IA) o tamanho vira só parte da descrição.
   if(x.kcal||!Food.numbers())return null
   const t=Desk.plain(x.text||'')
   if(/\b(?:acai|milk ?shake|vitamina|suco|refrigerante)\b/.test(t)&&!/\d ?ml|pequen|medi|grande/.test(t))return {key:'size',text:'Qual tamanho?',free:'text',options:['300 ml','500 ml','700 ml'].map(text=>({text}))}
   if(/\bacai\b/.test(t)&&!/puro|com |granola|banana|leite/.test(t))return {key:'extra',text:'Foi puro ou com acompanhamento?',free:'text',options:['puro','com banana e granola','com leite em pó'].map(text=>({text}))}
   if(/\bpizza\b/.test(t)&&!/\d|fatia|inteira/.test(t))return {key:'size',text:'Quantas fatias?',free:'text',options:['1 fatia','2 fatias','3 fatias'].map(text=>({text}))}
  }
 }
 function question(x){
  if(!x||(x.asked||[]).length>=2)return null
  const done=x.asked||[]
  // Números de comida escondidos: nada de perguntar tamanho ou porção.
  const ai=x.type==='refeicao'&&!Food.numbers()?null:(x.ask||[]).map((q,i)=>({...q,key:'ai'+i,free:'text'})).find(q=>q.text&&!done.includes(q.key))
  const q=ai||ASK[x.type]?.(x)
  return q&&!done.includes(q.key)?q:null
 }
 function answer(x,q,o){
  x.asked=[...(x.asked||[]),q.key]
  if(!o){if(q.key==='ate')x.gone=true;return}
  if(q.key==='time')x.time=hhmm(o.text)
  else if(q.key==='first'){const t=hhmm(o.text);if(t){x.first=t;x.times=spread(t,gap(x))}}
  else if(q.key==='place')x.place=o.text.slice(0,80)
  else if(q.key==='times')x.times=o.times
  else if(q.key==='who')x.who=o.who
  else if(q.key==='dose')x.dose=o.text.slice(0,60)
  else if(q.key==='level')x.level=o.level
  else if(q.key==='ate')Object.assign(x,{type:'refeicao',text:o.text.slice(0,200),kcal:o.kcal||0,yesterday:x.date===shift(day(),-1)})
  else if(o.text){
   x.text=((x.text||'')+(/^(?:com|sem) /i.test(o.text)?' ':', ')+o.text.replace(/^./,c=>c.toLowerCase())).slice(0,200)
   if(x.kcal&&o.add)x.kcal=Math.min(5000,Math.max(10,x.kcal+o.add))
  }
 }
 // A pergunta aberta mais recente da conversa também aceita resposta escrita.
 const asking=log=>{const last=log.findLastIndex(m=>m.agent===-1);return log.slice(last+1).filter(m=>m.cact&&question(m.cact)).at(0)}
 const clocks=s=>[...String(s).matchAll(/\b(\d{1,2})(?:(?:h|:)(\d{2})?| horas?)?\b/g)].map(m=>hhmm(m[1]+':'+(m[2]||'00'))).filter(Boolean)
 // Resposta escrita. As curtas e óbvias o app resolve; qualquer outra, do jeito que vier, vai para a IA com o cartão aberto.
 function typed(text,log){
  const m=asking(log),q=m&&question(m.cact),t=Desk.plain(text).replace(/[.!]+$/,''),words=t.split(/\s+/).length
  if(!q||/\?$/.test(text)||/^(?:oi|ola|obrigad|quero|quanto|como |gastei|paguei|recebi|pesei|dormi|me lembr|marc|agend|cria|tarefa|cancel)/.test(t))return false
  const match=q.options.filter(o=>{const p=Desk.plain(o.text);return p===t||words<=3&&(p.startsWith(t+' ')||t.length>3&&p.includes(t)||t.includes(p))})
  if(words<=3&&/^(?:nao sei|nao lembro|depois|sei la|tanto faz|pula|pular|ainda nao|nao)$/.test(t))answer(m.cact,q)
  else if(match.length===1)answer(m.cact,q,match[0])
  else{
   const h=clocks(t).map(x=>/noite|tarde/.test(t)&&+x.slice(0,2)<12?pad(+x.slice(0,2)+12)+x.slice(2):x)
   if((q.free==='time'||q.free==='first')&&h.length&&words<=4)answer(m.cact,q,{text:h[0]})
   else if(q.free==='times'&&h.length&&words<=6)answer(m.cact,q,{times:h})
   else if((q.free==='place'||q.free==='dose')&&words<=6&&!/,/.test(text))answer(m.cact,q,{text})
   else if(user)return 'ai'
   else if(q.free==='text'||q.free==='meal')answer(m.cact,q,{text})
   else return false
  }
  if(m.cact.gone){log.splice(log.indexOf(m),1);log.push({agent:-1,text,ts:Date.now(),private:true})}
  else{m.text=describe(m.cact);log.push({agent:-1,text,ts:Date.now(),private:true},...log.splice(log.indexOf(m),1).map(x=>({...x,ts:Date.now()+1})))}
  save();messages();$('.compose input').value='';return true
 }
 // Cartões ainda não confirmados: a IA recebe a lista e pode corrigir qualquer um deles.
 const openCards=log=>log.slice(-14).filter(m=>m.cact&&!ACTIONS[m.cact.type]?.go||m.draft&&!m.saved)
 const cardLines=log=>openCards(log).slice(-6).map((m,i)=>{
  const q=m.cact&&question(m.cact),x=m.cact
  return ('Cartão aberto '+(i+1)+': '+(x?.type==='comeu'?'gasto em '+x.place+', esperando a pessoa contar o que comeu lá':(x?.type||'gasto ou registro')+' · '+m.text)+(q?'. Você perguntou: '+q.text:'')).replace(/\s+/g,' ').slice(0,200)})
 // A IA devolveu um cartão corrigido: o antigo sai.
 function replaced(log,cards,list){for(const x of list||[]){const m=x.card&&cards[x.card-1];if(m&&log.includes(m))log.splice(log.indexOf(m),1)}}

 // Gasto com comida chama a Vivi; farmácia lembra do estoque. Só um convite por gasto, fácil de ignorar.
 const GROCER=/mercado|supermerc|mercearia|feira|acougue|hortifruti|atacad|sacolao/
 function invite(replies,care=[]){
  const f=Care.health().food||{},out=[]
  for(const m of replies){
   const x=m.draft;if(x?.kind!=='money'||x.amount>=0||x.date<shift(day(),-1)||x.date>day())continue
   const name=Desk.plain(x.name||'')
   if(x.category==='Alimentação'&&!GROCER.test(name)&&!f.care&&!care.some(c=>c.type==='refeicao'))out.push({type:'comeu',place:x.name,date:x.date})
   if(/farmac|drogaria|drogasil|droga raia|remedio/.test(name)){const low=Care.meds().filter(k=>k.stock!=null&&!k.paused).sort((a,b)=>Care.daysLeft(a)-Care.daysLeft(b))[0];if(low)out.push({type:'repor',id:low.id,name:low.name})}
  }
  return bubbles(out.slice(0,2),Date.now()+40)
 }

 // ---- Entendido no aparelho, sem enviar nada
 const urgent=/\b(?:dor (?:muito )?(?:forte )?no peito|dor no peito|falta de ar|desmaiei|convuls|nao consigo respirar|rosto torto|fala enrolada)/
 function read(text){
  const t=Desk.plain(text).replace(/\s+/g,' '),out=[]
  if(urgent.test(t)&&!/\b(?:nao tenho|sem|passou)\b/.test(t))return [{agent:0,local:true,private:true,crisis:true,text:'Isso pode ser grave. Ligue agora para o SAMU, 192, ou vá a um pronto-socorro. Se puder, peça para alguém ficar com você.',ts:Date.now()}]
  const yesterday=/\bontem\b/.test(t)
  let m
  if((m=t.match(/\b(?:pesei|estou pesando|to pesando|peso agora e|meu peso e|meu peso esta|estou com|to com) (\d{2,3}(?:[.,]\d{1,2})?) ?(?:kg|kilos?|quilos?)?\b(.*)$/))&&(/pes/.test(m[0])||/kg|quilo|kilo/.test(m[0])))out.push({type:'peso',value:num(m[1]),yesterday})
  if((m=t.match(/\bpressao\D{0,24}(\d{1,3}(?:[.,]\d)?) ?(?:por|x|\/) ?(\d{1,3}(?:[.,]\d)?)\b/))){
   const a=num(m[1]),b=num(m[2])
   out.push({type:'pressao',value:a<30?Math.round(a*10):a,value2:b<20?Math.round(b*10):b,yesterday})
  }
  if((m=t.match(/\b(?:glicose|glicemia|dextro)\D{0,16}(\d{2,3})\b/)))out.push({type:'glicose',value:+m[1],yesterday})
  if((m=t.match(/\b(?:febre|temperatura)\D{0,14}(3[4-9]|4[0-2])(?:[.,](\d))?\b/)))out.push({type:'temperatura',value:num(m[1]+'.'+(m[2]||0)),yesterday})
  // “Adia o remédio 30 minutos”, “me lembra da losartana daqui a 1 hora”.
  if((m=t.match(/\b(?:adi[ae]r?|me lembr\w+|lembr\w+)\b.*?\b(\d{1,3}) ?(min\w*|h\b|horas?)/))&&!/\btomar\b.*\bas \d|\b(?:compr|busc|peg|pag|ped|receita|farmac)/.test(t)){
   const n=+m[1]*(m[2][0]==='h'?60:1),left=Care.dosesOn(day()).filter(o=>!o.status&&o.time<=Care.clock()).sort((a,b)=>!!a.m.who-!!b.m.who),named=left.filter(o=>t.includes(Desk.plain(o.m.name))),pick=(named.length?named:/remedio|dose|comprimido|medicament/.test(t)?left:[])[0]
   const at=Care.minutes(Care.clock())+n
   if(pick&&n>=5&&n<=720&&at<1440)out.push({type:'adiar',medId:pick.m.id,time:pick.time,until:pad(Math.floor(at/60))+':'+pad(at%60)})
  }
  if(/^(?:(?:ontem|hoje) )?(?:eu )?(?:(?:ja|acabei de) )?tomei\b/.test(t)&&!/[?]$/.test(text)){
   const known=Care.meds().filter(x=>!x.paused&&t.includes(Desk.plain(x.name)))
   const any=/\b(?:o|os|meu|meus) (?:remedios?|medicamentos?|comprimidos?)\b/.test(t)
   if(known.length||any){
    const date=yesterday?shift(day(),-1):day()
    const timing=t.match(/\b(?:as?|das?) (\d{1,2}(?:h|:)?\d{0,2})h?\b|\b(\d{1,2}(?:h|:)\d{0,2})\b/)
    const time=timing?.[1]||timing?.[2]
    const due=Care.dosesOn(date).filter(o=>!o.status&&(date<day()||o.time<=Care.clock())&&(!time||o.time===hhmm(time)))
    const explicitOnly=/\b(?:amanha|anteontem|noite|tarde|manha|madrugada)\b/.test(t)||/\d{1,2}(?:h|:)\d{0,2}.*\d{1,2}(?:h|:)/.test(t)
    const med=explicitOnly?null:known.length===1?known[0]:!known.length&&due.length===1?due[0].m:null
    out.push(med?{type:'remedio_tomado',name:med.name,date,time}:{type:'reviewDose',date})
   }
  }
  if((m=text.match(/\b(?:me )?lembr\w*(?: de)? tomar (?:o |a |meu |minha )?(.+?),? (?:todo dia |todos os dias )?(?:às|as|à|a) (\d{1,2}(?:h|:)?\d{0,2}h?(?:(?:,| e|, e) (?:às |as )?\d{1,2}(?:h|:)?\d{0,2}h?)*)\s*$/i))&&!/água|agua/i.test(m[1]))out.push({type:'remedio_novo',name:m[1].trim().replace(/^./,c=>c.toUpperCase()),times:m[2].split(/,| e /).map(s=>s.replace(/às|as/gi,'').trim()).filter(Boolean)})
  // Sem conta não há IA para estimar calorias: a refeição entra só com a descrição.
  if(!user&&(m=text.match(/^(?:hoje |ontem )?(?:eu )?(?:comi|almocei|jantei|lanchei) (.{3,180})$/i)))out.push({type:'refeicao',text:m[1].trim(),meal:/almocei/i.test(text)?1:/jantei/i.test(text)?3:/lanchei/i.test(text)?2:Food.fromName(text),yesterday})
  const list=bubbles(out);return list.length?list:null
 }

 // ---- Autorização: saúde só vai para a IA depois de um sim, dado uma vez e que pode ser desligado.
 const topic=/(?:^|[^a-zà-ú])(?:(?:comi|comer|comendo|dor|dores|peso|pesei|triste|febre|vacina)(?![a-zà-ú])|almoc[eo]|almoç|jantei|jantar|lanchei|calori|dieta|card[aá]pio|emagre|engord|rem[eé]dio|press[aã]o alta|minha press|glicose|diabet|sintoma|menstru|gr[aá]vid|consulta m|m[eé]dico|ansios|ansiedade)/i
 const consentText='Para responder sobre saúde, sua mensagem, as fotos que você enviar e seus registros de saúde dos últimos 30 dias vão para a IA do Google (Gemini). No plano atual, o Google pode usar esse conteúdo para melhorar os produtos dele, inclusive com revisão por pessoas. Você pode desligar em Memória da equipe.'
 function gate(text,log){
  if(state.memory?.healthChat||talk!==0&&!topic.test(text))return true
  log.push({agent:-1,text,ts:Date.now(),private:true},{agent:0,local:true,private:true,consent:text,text:consentText,ts:Date.now()+1})
  save();messages();$('.compose input').value='';return false
 }
 function askConsent(then){
  modal('Usar a IA com saúde?','<p>'+consentText+'</p>'+btn('careConsent',1,'Permitir','primary wide')+btn('close',0,'Agora não','link wide'))
  Desk.on('careConsent',()=>{allow();save();dlg.close();setTimeout(then,60)})
 }
 function allow(){const m=state.memory??={notes:[],share:false};m.healthChat=day();m.healthScope=2}
 // Quem permitiu antes das fotos e do histórico só envia o dia de hoje até permitir de novo.
 const wide=()=>!!state.memory?.healthChat&&state.memory.healthScope>=2
 // Só o necessário para a Vivi ajudar bem, e só com a autorização acima.
 function context(agent){
  if(!state.memory?.healthChat||![0,6].includes(agent))return []
  const h=Care.health(),f=h.food||{},out=[],d=day(),meals=Food.meals(d)
  if(f.care||f.age&&f.age<18)out.push('Não fale em calorias, dieta ou meta de peso com esta pessoa: ela precisa de acompanhamento profissional')
  else if(f.hide)out.push('A pessoa pediu para não ver calorias nem números de comida')
  else if(Food.target())out.push('Referência diária calculada pelo app: '+Food.target()+' kcal (não proponha menos que isso)')
  if(meals.length)out.push('Comeu hoje: '+meals.map(m=>Food.TYPES[m.type]+': '+m.text+(m.kcal&&Food.numbers()?' ('+m.kcal+' kcal)':'')).join('; '))
  if(h.card?.allergies)out.push('Alergias: '+h.card.allergies)
  if(h.card?.conditions)out.push('Condições: '+h.card.conditions)
  if(h.weight&&!f.care&&!f.hide)out.push('Peso: '+h.weight+' kg'+(h.weightGoal?', quer chegar a '+h.weightGoal+' kg':''))
  const b=Care.baby();if(b)out.unshift('Está grávida de '+b.week+' semanas. Não sugira remédio, chá, suplemento, dieta nem exercício novo','Na gestação, sangramento, perda de líquido, dor forte, visão embaçada, inchaço súbito ou bebê mexendo menos: mande procurar atendimento agora')
  const meds=Care.mine().filter(m=>!m.paused)
  if(meds.length)out.push('Remédios: '+meds.map(m=>m.name+' '+Care.often(m)).join('; '))
  const left=Care.dosesOn(d).filter(x=>!x.status&&!x.m.who);if(left.length)out.push('Doses de hoje sem marcar: '+left.map(x=>x.m.name+' '+x.time).join(', '))
  const p=Care.measures('pressure').at(-1);if(p)out.push('Última pressão: '+p.v+' por '+p.v2+' em '+p.date)
  if(wide())out.push(...month())
  return out.map(s=>s.slice(0,200)).slice(0,17)
 }

 // Um mês em poucas linhas, para responder “por que ando cansado?” com números de verdade.
 function month(){
  const days=Array.from({length:30},(_,i)=>shift(day(),-i)),vals=f=>days.map(f).filter(n=>n!=null),avg=a=>a.reduce((x,y)=>x+y,0)/a.length,out=[]
  const sleep=vals(d=>Care.entry(d)?.sleep),mood=vals(d=>Care.entry(d)?.mood),move=vals(Care.movement),water=vals(d=>Care.entry(d)?.water)
  if(sleep.length)out.push('Últimos 30 dias · sono: média de '+Tracker.dur(avg(sleep))+' em '+sleep.length+' noites, '+sleep.filter(n=>n<7).length+' com menos de 7 h')
  if(mood.length)out.push('Últimos 30 dias · humor: média '+localNum(+(avg(mood)+1).toFixed(1))+' de 5 em '+mood.length+' dias')
  if(move.length||water.length)out.push('Últimos 30 dias · '+[move.length?'movimento: '+move.reduce((a,b)=>a+b,0)+' min em '+move.filter(n=>n>0).length+' dias':'',water.length?'água: média de '+Setup.liters(avg(water))+' em '+water.length+' dias':''].filter(Boolean).join('; '))
  const s=Care.symptoms(30);if(s.length)out.push('Últimos 30 dias · sintomas: '+s.slice(0,5).map(x=>x.name+' '+x.n+(x.n===1?' dia':' dias')).join(', '))
  const a=Care.adherence(days);if(a.due)out.push('Últimos 30 dias · doses marcadas: '+a.taken+' de '+a.due)
  const found=Care.discoveries().list[0];if(found)out.push('Padrão que o app calculou em até 120 dias: '+found.text)
  return out
 }

 // ---- Passagem de bastão: quem cuida do próximo passo entra na conversa, só quando há algo a fazer.
 function handoff(x){
  const out=[],d=when(x)
  if(x.type==='consulta'){
   const at=hhmm(x.time),clash=at&&state.tasks.find(t=>t.visit!==x.visit&&!t.done&&t.date===d&&t.time&&Math.abs(Care.minutes(t.time)-Care.minutes(at))<Math.max(30,t.duration||30))
   if(clash)out.push({agent:2,type:'horario',visit:x.visit,text:'Nesse dia você já tem “'+clash.name+'” às '+clash.time+'. Quer mudar o horário?'})
   else if(!at&&!(x.asked||[]).includes('time'))out.push({agent:2,type:'horario',visit:x.visit,text:'Coloquei na sua rotina sem hora. Quer escolher o horário?'})
   if(!/doa[cç][aã]o|sus\b|posto|ubs/i.test(x.text+' '+(x.place||'')))out.push({agent:1,type:'custo',name:x.text,date:d,visit:x.visit,text:'Isso vai ter algum custo? Me diz o valor que eu já deixo previsto no mês.'})
  }
  if(x.type==='remedio_novo'){
   const m=Care.meds().at(-1),left=m&&Care.daysLeft(m)
   // Sem estoque acabando, ninguém interrompe.
   if(left!=null&&left<=5)out.push({agent:2,type:'comprar',text:'Comprar '+m.name,date:shift(day(),Math.max(0,left-1))},{agent:1,type:'custo',name:m.name,date:shift(day(),Math.max(0,left-1)),text:'Quanto custa '+m.name+'? Eu já deixo previsto no mês.'})
  }
  // Comeu fora e nenhum gasto apareceu: o Nico oferece anotar.
  if(x.type==='refeicao'&&!x.place&&/\b(?:restaurante|ifood|delivery|rodizio|lanchonete|padaria|mc ?donald|burger king|bk|subway|outback|pizzaria|bar)\b/.test(Desk.plain(x.text))&&!state.money.some(k=>k.date===d&&k.category==='Alimentação'&&k.amount<0))out.push({agent:1,type:'gastou',name:x.text.slice(0,60),date:d,text:'Quanto deu? Eu anoto o gasto para você.'})
  if(x.type==='cardapio')out.push({agent:2,type:'comprar',text:'Comprar o que falta para o cardápio'})
  if(x.type==='meta_treino')out.push({agent:2,type:'treinar',text:'Quer que eu reserve horários na sua semana para chegar nessa meta?'})
  return out
 }
 Desk.on('careCost',v=>{
  const x=JSON.parse(v)
  Desk.form('Custo previsto',field('Valor em reais','amount','','text','required inputmode="decimal" placeholder="0,00"')+field('Quando','date',x.date,'date','required')+Desk.check('monthly','Repete todo mês'),'Prever gasto',d=>{
   const amount=amountOf(d.amount);if(!amount)return warn('Confira o valor.')
   Desk.change(()=>{state.bills??=[];if(x.visit)state.bills=state.bills.filter(b=>b.id!==x.visit);state.bills.push({id:x.visit||Care.uid(),amount,date:d.date,name:x.name,category:'Saúde',...(d.monthly?{repeat:true}:{})})},'O Nico já conta com esse gasto')
  })
 })
 Desk.on('careSpent',v=>{
  const x=JSON.parse(v)
  Desk.form('Quanto deu?',field('Valor em reais','amount','','text','required inputmode="decimal" placeholder="0,00"'),'Anotar gasto',d=>{
   const amount=amountOf(d.amount);if(!amount)return warn('Confira o valor.')
   const undo=checkpoint(['money']);if(Desk.change(()=>state.money.push({name:x.name,category:'Alimentação',amount:-amount,date:x.date})))note('Gasto anotado',undo)
  })
 })
 Desk.on('reviewDose',d=>{
  if(d&&d>='1900-01-01'&&d<day()&&day(d+'T12:00')===d)return Desk.run('daySheet',d)
  dlg.close();Desk.open(0,'pushState',day(),1)
 })
 Desk.on('careMove',id=>{
  const t=state.tasks.find(t=>t.visit===id);if(!t)return
  Desk.form('Mudar horário',field('Dia','date',t.date,'date','required min="'+day()+'"')+field('Horário','time',t.time,'time','required'),'Salvar',d=>{
   if(state.tasks.some(o=>o!==t&&!o.done&&o.date===d.date&&o.time===d.time))return warn('Você já tem algo nesse horário.')
   Desk.change(()=>{t.date=d.date;t.time=d.time;const b=state.bills?.find(b=>b.id===id);if(b)b.date=d.date},'Horário atualizado')
  })
 })

 // ---- Cartões na conversa
 function apply(m){
  const a=ACTIONS[m.cact.type];if(!describe(m.cact))return warn(m.cact.type==='remedio_tomado'?'A dose mudou ou já foi marcada. Confira em Remédios.':'Confira o pedido e tente de novo.')
  const stop=a.stop?.(m.cact);if(stop)return warn(stop)
  const before=snap();a.do(m.cact);undos.set(m,{before,after:snap()})
  m.done=m.cact;delete m.cact;m.text='Salvo · '+m.text.replace(/ · hoje$/,'')
  // Os mesmos alertas do formulário valem para o que chega pela conversa ou pela foto.
  const x=m.done,now=when(x)===day()
  if(now&&x.type==='pressao')setTimeout(()=>ViviMais.pressure(x.value,x.value2),500)
  if(now&&x.type==='sintoma')setTimeout(()=>ViviMais.warnBaby(x.text,level(x),day()),500)
 }
 function mount(){
  const base=Records.controls
  Records.controls=(m,j)=>{
   const log=LOG()[talk]||[]
   if(m.consent)return '<div class="recordActions">'+btn('care-yes',j,'Permitir','chip')+btn('care-later',j,'Agora não','chip')+'</div>'
   if(m.cact){
    const a=ACTIONS[m.cact.type]||{},pending=log.filter(x=>x.cact&&x.cact.type!=='comeu'&&!ACTIONS[x.cact.type]?.go)
    const q=asking(log)===m&&question(m.cact)
    return (q?'<div class="careAsk"><p>'+esc(q.text)+'</p><div>'+q.options.map((o,k)=>btn('care-pick',j+'|'+k,esc(o.text),'chip')).join('')+(q.free?btn('care-type',j,q.options.length?'Outro':'Escrever','chip'):'')+btn('care-skip',j,m.cact.type==='comeu'?'Agora não':'Pular','link')+'</div></div>':'')+
     (m.cact.type==='comeu'?'':'<div class="recordActions">'+btn('care-ok',j,a.ok||'Confirmar','chip')+(a.edit?btn('care-edit',j,'Editar','chip'):'')+btn('care-no',j,'Descartar','chip')+'</div>')+
     (pending.length>1&&pending.at(-1)===m?'<div class="recordActions">'+btn('care-all',j,'Confirmar os '+pending.length,'chip careAll')+'</div>':'')
   }
   if(m.done)return '<div class="recordActions">'+(undos.has(m)?btn('care-undo',j,'Desfazer','chip'):'')+(ACTIONS[m.done.type]?.open?btn('care-see',j,'Ver','chip'):'')+'</div>'
   return base(m,j)
  }
  document.addEventListener('click',e=>{
   const b=e.target.closest('[data-act^="care-"]');if(!b||talk<0)return
   const log=LOG()[talk],[row,pick]=b.dataset.v.split('|'),m=log?.[row];if(!m)return
   const act=b.dataset.act,a=ACTIONS[(m.cact||m.done)?.type]
   if(act==='care-yes'){const text=m.consent;allow();log.splice(log.indexOf(m)-1,2);save();return send(text)}
   if(act==='care-type'){const input=$('.compose input');input.placeholder='Escreva do seu jeito';input.focus();return}
   if(act==='care-pick'||act==='care-skip'){const q=question(m.cact);if(!q)return;answer(m.cact,q,q.options[pick]);if(m.cact.gone)log.splice(log.indexOf(m),1);else m.text=describe(m.cact)}
   if(act==='care-later'){delete m.consent;m.text='Tudo bem. Você ainda pode registrar tudo em Saúde ou com frases simples, como “pesei 78 kg”.'}
   if(act==='care-no'){delete m.cact;m.text='Descartado.'}
   if(act==='care-edit'){const x=m.cact;delete m.cact;m.text='Aberto para editar.';save();return a.edit(x)}
   const join=list=>{const now=Date.now();for(const x of list)if(x.done&&!x.passed){x.passed=true;log.push(...bubbles(handoff(x.done),now))}}
   if(act==='care-ok'&&m.cact){if(a.go){const go=typeof a.go==='function'?a.go(m.cact):a.go;delete m.cact;save();messages();return Desk.run(...go)}apply(m);join([m])}
   if(act==='care-all'){const list=log.filter(x=>x.cact&&x.cact.type!=='comeu'&&!ACTIONS[x.cact.type]?.go);list.forEach(apply);join(list)}
   if(act==='care-see'){if(a.open[0]==='area')return Desk.open(a.open[1],'pushState',day(),a.open[2]);if(a.open[0]==='section')return Desk.open(0,'pushState',day(),a.open[1]);return Desk.run(...a.open)}
   if(act==='care-undo'){
    const u=undos.get(m);if(!u||u.after!==snap())return warn('Os dados mudaram. Confira na área antes de alterar.')
    JSON.parse(u.before).forEach((v,i)=>{if(v==null)delete state[KEYS[i]];else state[KEYS[i]]=v})
    undos.delete(m);m.cact=m.done;delete m.done;m.text=describe(m.cact)
   }
   save();render(false);messages()
  })
 }
 return {read,typed,question,cardLines,openCards,replaced,invite,bubbles,handoff,gate,askConsent,wide,context,mount,describe,ACTIONS}
})()
CareAI.mount()
