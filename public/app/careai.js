// Ponte entre as conversas e a Saúde: o que a pessoa conta vira um cartão pronto, que ela confirma com um toque.
// Frases simples são entendidas no aparelho, sem IA. As outras vão para a IA, que devolve os mesmos tipos de cartão.
const CareAI=(()=>{
 const KEYS=['diary','meds','doses','measures','vaccines','tasks','bills','profile','menu']
 const snap=()=>JSON.stringify(KEYS.map(k=>state[k]??null))
 const undos=new WeakMap()
 const num=s=>+String(s).replace(',','.')
 const hhmm=s=>{const m=String(s||'').match(/^(\d{1,2})(?:h|:)?(\d{2})?/);return m&&+m[1]<24&&+(m[2]||0)<60?pad(m[1])+':'+(m[2]||'00'):''}
 const when=x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')?x.date:x.yesterday?shift(day(),-1):day()
 const label=d=>d===day()?'':d===shift(day(),-1)?' · ontem':' · '+fmt(d,{day:'numeric',month:'short'})
 const MEASURE={peso:'weight',pressao:'pressure',glicose:'glucose',temperatura:'temp',batimentos:'pulse'}
 const findMed=name=>{
  const p=Desk.plain(name||''),list=Care.meds().filter(m=>!m.paused)
  return list.find(m=>Desk.plain(m.name)===p)||(p.length>3?list.find(m=>Desk.plain(m.name).includes(p)||p.includes(Desk.plain(m.name))):null)
 }
 // A dose mais próxima que ainda não foi marcada.
 const openDose=m=>Care.dosesOn(day()).filter(x=>x.m===m&&!x.status).sort((a,b)=>Math.abs(Care.minutes(a.time)-Care.minutes(Care.clock()))-Math.abs(Care.minutes(b.time)-Care.minutes(Care.clock())))[0]
 const kc=n=>n&&Food.numbers()?' · cerca de '+localNum(Math.round(n))+' kcal':''

 // Cada tipo sabe se descrever e se aplicar. Sem descrição válida, o cartão não aparece.
 const ACTIONS={
  refeicao:{say:x=>x.text&&Food.TYPES[x.meal??Food.guess()]+' · '+x.text+kc(x.kcal)+label(when(x)),do:x=>Food.add(when(x),{type:x.meal??Food.guess(),text:x.text,kcal:x.kcal,time:hhmm(x.time)||undefined}),
   edit:x=>{Care.mealDraft={type:x.meal,text:x.text,kcal:x.kcal};Desk.run('meal','')}},
  cardapio:{say:x=>x.items?.length&&'Cardápio de hoje\n'+x.items.map(i=>Food.TYPES[i.meal]+': '+i.text+kc(i.kcal)).join('\n'),do:x=>{state.menu={date:day(),items:x.items.map(i=>({type:i.meal,text:i.text,...(i.kcal?{kcal:Math.round(i.kcal)}:{})}))}},ok:'Usar este',open:['foodSheet',0]},
  humor:{say:x=>x.value>=1&&x.value<=5&&'Humor · '+Care.moods[Math.round(x.value)-1]+(x.text?' · '+x.text:'')+label(when(x)),do:x=>{const e=Care.write(when(x));e.mood=Math.round(x.value)-1;if(x.text)e.note=[e.note,x.text].filter(Boolean).join('\n')}},
  sintoma:{say:x=>x.text&&'Sintoma · '+x.text+' · '+['leve','média','forte'][level(x)]+label(when(x)),do:x=>{(Care.write(when(x)).symptoms??=[]).push({name:x.text,level:level(x),time:hhmm(x.time)||Care.clock()})}},
  anotacao:{say:x=>x.text&&'Anotação · '+x.text,do:x=>{const e=Care.write(when(x));e.note=[e.note,x.text].filter(Boolean).join('\n')}},
  remedio_novo:{say:x=>x.name&&'Remédio · '+[x.name,x.dose,times(x).join(', ')||'quando precisar'].filter(Boolean).join(' · ')+(x.value?' · tenho '+x.value:'')+allergy(x.name),
   do:x=>{(state.meds??=[]).push({id:Care.uid(),name:x.name,dose:x.dose||'',times:times(x),start:day(),...(x.value>0?{stock:x.value}:{})})},open:['section',1]},
  remedio_tomado:{say:x=>{const m=findMed(x.name);return m&&'Tomei '+m.name+(x.time?' às '+hhmm(x.time):(d=>d?' das '+d.time:'')(openDose(m)))},do:x=>{const m=findMed(x.name),d=x.time?Care.dosesOn(day()).find(o=>o.m===m&&o.time===hhmm(x.time)):openDose(m);Care.mark(day(),m.id,d?.time||hhmm(x.time)||Care.clock(),'taken')}},
  remedio_parar:{say:x=>{const m=findMed(x.name);return m&&'Pausar os avisos de '+m.name+'. Só pare de tomar se o seu médico orientou.'},do:x=>{findMed(x.name).paused=true}},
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
 const bubbles=(list,now=Date.now())=>list.map((x,i)=>({x,text:describe(x),i})).filter(o=>o.text).map(o=>({agent:o.x.agent??0,local:true,private:true,cact:o.x,text:o.text,ts:now+o.i}))

 // ---- Entendido no aparelho, sem enviar nada
 const urgent=/\b(?:dor (?:muito )?(?:forte )?no peito|dor no peito|falta de ar|desmaiei|convuls|nao consigo respirar|rosto torto|fala enrolada)/
 function read(text){
  const t=Desk.plain(text).replace(/\s+/g,' '),out=[]
  if(urgent.test(t)&&!/\b(?:nao tenho|sem|passou)\b/.test(t))return [{agent:0,local:true,private:true,crisis:true,text:'Isso pode ser grave. Ligue agora para o SAMU, 192, ou vá a um pronto-socorro. Se puder, peça para alguém ficar com você.',ts:Date.now()}]
  const yesterday=/\bontem\b/.test(t)
  let m
  if((m=t.match(/\b(?:pesei|estou pesando|to pesando|peso agora e|meu peso e|meu peso esta|estou com|to com) (\d{2,3}(?:[.,]\d{1,2})?) ?(?:kg|kilos?|quilos?)?\b(.*)$/))&&(/pes/.test(m[0])||/kg|quilo|kilo/.test(m[0])))out.push({type:'peso',value:num(m[1]),yesterday})
  if((m=t.match(/\bpress(?:ao|ão)\D{0,24}(\d{1,3})(?:[.,]\d)? ?(?:por|x|\/) ?(\d{1,3})\b/))){const a=+m[1],b=+m[2];out.push({type:'pressao',value:a<30?a*10:a,value2:b<20?b*10:b,yesterday})}
  if((m=t.match(/\b(?:glicose|glicemia|dextro)\D{0,16}(\d{2,3})\b/)))out.push({type:'glicose',value:+m[1],yesterday})
  if((m=t.match(/\b(?:febre|temperatura)\D{0,14}(3[4-9]|4[0-2])(?:[.,](\d))?\b/)))out.push({type:'temperatura',value:num(m[1]+'.'+(m[2]||0)),yesterday})
  if(/^(?:(?:ja|acabei de) )?(?:tomei|tomar)\b/.test(t)&&!/\?$/.test(text)){
   const known=Care.meds().filter(x=>!x.paused&&t.includes(Desk.plain(x.name)))
   const open=Care.dosesOn(day()).filter(x=>!x.status),any=/\b(?:o|os|meu|meus) (?:remedios?|medicamentos?|comprimidos?)\b/.test(t)
   for(const x of known)out.push({type:'remedio_tomado',name:x.name})
   if(!known.length&&any){const near=open.filter(x=>x.time<=Care.clock()||open.length===1);for(const x of near)out.push({type:'remedio_tomado',name:x.m.name,time:x.time})}
  }
  if((m=text.match(/\b(?:me )?lembr\w*(?: de)? tomar (?:o |a |meu |minha )?(.+?),? (?:todo dia |todos os dias )?(?:às|as|à|a) (\d{1,2}(?:h|:)?\d{0,2}h?(?:(?:,| e|, e) (?:às |as )?\d{1,2}(?:h|:)?\d{0,2}h?)*)\s*$/i))&&!/água|agua/i.test(m[1]))out.push({type:'remedio_novo',name:m[1].trim().replace(/^./,c=>c.toUpperCase()),times:m[2].split(/,| e /).map(s=>s.replace(/às|as/gi,'').trim()).filter(Boolean)})
  // Sem conta não há IA para estimar calorias: a refeição entra só com a descrição.
  if(!user&&(m=text.match(/^(?:hoje |ontem )?(?:eu )?(?:comi|almocei|jantei|lanchei) (.{3,180})$/i)))out.push({type:'refeicao',text:m[1].trim(),meal:/almocei/i.test(text)?1:/jantei/i.test(text)?3:/lanchei/i.test(text)?2:Food.fromName(text),yesterday})
  const list=bubbles(out);return list.length?list:null
 }

 // ---- Autorização: saúde só vai para a IA depois de um sim, dado uma vez e que pode ser desligado.
 const topic=/(?:^|[^a-zà-ú])(?:(?:comi|comer|comendo|dor|dores|peso|pesei|triste|febre|vacina)(?![a-zà-ú])|almoc[eo]|almoç|jantei|jantar|lanchei|calori|dieta|card[aá]pio|emagre|engord|rem[eé]dio|press[aã]o alta|minha press|glicose|diabet|sintoma|menstru|gr[aá]vid|consulta m|m[eé]dico|ansios|ansiedade)/i
 const consentText='Para responder sobre saúde, sua mensagem e seus registros de saúde de hoje vão para a IA do Google (Gemini). No plano atual, o Google pode usar esse conteúdo para melhorar os produtos dele. Você pode desligar em Memória da equipe.'
 function gate(text,log){
  if(state.memory?.healthChat||talk!==0&&!topic.test(text))return true
  log.push({agent:-1,text,ts:Date.now(),private:true},{agent:0,local:true,private:true,consent:text,text:consentText,ts:Date.now()+1})
  save();messages();$('.compose input').value='';return false
 }
 function askConsent(then){
  modal('Usar a IA com saúde?','<p>'+consentText+'</p>'+btn('careConsent',1,'Permitir','primary wide')+btn('close',0,'Agora não','link wide'))
  Desk.on('careConsent',()=>{allow();save();dlg.close();setTimeout(then,60)})
 }
 function allow(){(state.memory??={notes:[],share:false}).healthChat=day()}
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
  const meds=Care.meds().filter(m=>!m.paused)
  if(meds.length)out.push('Remédios: '+meds.map(m=>m.name+(m.times?.length?' '+m.times.join('/'):'')).join('; '))
  const left=Care.dosesOn(d).filter(x=>!x.status);if(left.length)out.push('Doses de hoje sem marcar: '+left.map(x=>x.m.name+' '+x.time).join(', '))
  const p=Care.measures('pressure').at(-1);if(p)out.push('Última pressão: '+p.v+' por '+p.v2+' em '+p.date)
  return out.map(s=>s.slice(0,200)).slice(0,9)
 }

 // ---- Passagem de bastão: quem cuida do próximo passo entra na conversa, só quando há algo a fazer.
 function handoff(x){
  const out=[],d=when(x)
  if(x.type==='consulta'){
   const at=hhmm(x.time),clash=at&&state.tasks.find(t=>t.visit!==x.visit&&!t.done&&t.date===d&&t.time&&Math.abs(Care.minutes(t.time)-Care.minutes(at))<Math.max(30,t.duration||30))
   if(clash)out.push({agent:2,type:'horario',visit:x.visit,text:'Nesse dia você já tem “'+clash.name+'” às '+clash.time+'. Quer mudar o horário?'})
   else if(!at)out.push({agent:2,type:'horario',visit:x.visit,text:'Coloquei na sua rotina sem hora. Quer escolher o horário?'})
   if(!/doa[cç][aã]o|sus\b|posto|ubs/i.test(x.text+' '+(x.place||'')))out.push({agent:1,type:'custo',name:x.text,date:d,visit:x.visit,text:'Isso vai ter algum custo? Me diz o valor que eu já deixo previsto no mês.'})
  }
  if(x.type==='remedio_novo'){
   const m=Care.meds().at(-1),left=m&&Care.daysLeft(m)
   // Sem estoque acabando, ninguém interrompe.
   if(left!=null&&left<=5)out.push({agent:2,type:'comprar',text:'Comprar '+m.name,date:shift(day(),Math.max(0,left-1))},{agent:1,type:'custo',name:m.name,date:shift(day(),Math.max(0,left-1)),text:'Quanto custa '+m.name+'? Eu já deixo previsto no mês.'})
  }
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
 Desk.on('careMove',id=>{
  const t=state.tasks.find(t=>t.visit===id);if(!t)return
  Desk.form('Mudar horário',field('Dia','date',t.date,'date','required min="'+day()+'"')+field('Horário','time',t.time,'time','required'),'Salvar',d=>{
   if(state.tasks.some(o=>o!==t&&!o.done&&o.date===d.date&&o.time===d.time))return warn('Você já tem algo nesse horário.')
   Desk.change(()=>{t.date=d.date;t.time=d.time;const b=state.bills?.find(b=>b.id===id);if(b)b.date=d.date},'Horário atualizado')
  })
 })

 // ---- Cartões na conversa
 function apply(m){
  const a=ACTIONS[m.cact.type];if(!describe(m.cact))return warn('Confira o pedido e tente de novo.')
  const before=snap();a.do(m.cact);undos.set(m,{before,after:snap()})
  m.done=m.cact;delete m.cact;m.text='Salvo · '+m.text.replace(/ · hoje$/,'')
 }
 function mount(){
  const base=Records.controls
  Records.controls=(m,j)=>{
   const log=LOG()[talk]||[]
   if(m.consent)return '<div class="recordActions">'+btn('care-yes',j,'Permitir','chip')+btn('care-later',j,'Agora não','chip')+'</div>'
   if(m.cact){
    const a=ACTIONS[m.cact.type]||{},pending=log.filter(x=>x.cact&&!ACTIONS[x.cact.type]?.go)
    return '<div class="recordActions">'+btn('care-ok',j,a.ok||'Confirmar','chip')+(a.edit?btn('care-edit',j,'Editar','chip'):'')+btn('care-no',j,'Descartar','chip')+'</div>'+
     (pending.length>1&&pending.at(-1)===m?'<div class="recordActions">'+btn('care-all',j,'Confirmar os '+pending.length,'chip careAll')+'</div>':'')
   }
   if(m.done)return '<div class="recordActions">'+(undos.has(m)?btn('care-undo',j,'Desfazer','chip'):'')+(ACTIONS[m.done.type]?.open?btn('care-see',j,'Ver','chip'):'')+'</div>'
   return base(m,j)
  }
  document.addEventListener('click',e=>{
   const b=e.target.closest('[data-act^="care-"]');if(!b||talk<0)return
   const log=LOG()[talk],m=log?.[b.dataset.v];if(!m)return
   const act=b.dataset.act,a=ACTIONS[(m.cact||m.done)?.type]
   if(act==='care-yes'){const text=m.consent;allow();log.splice(log.indexOf(m)-1,2);save();return send(text)}
   if(act==='care-later'){delete m.consent;m.text='Tudo bem. Você ainda pode registrar tudo em Saúde ou com frases simples, como “pesei 78 kg”.'}
   if(act==='care-no'){delete m.cact;m.text='Descartado.'}
   if(act==='care-edit'){const x=m.cact;delete m.cact;m.text='Aberto para editar.';save();return a.edit(x)}
   const join=list=>{const now=Date.now();for(const x of list)if(x.done&&!x.passed){x.passed=true;log.push(...bubbles(handoff(x.done),now))}}
   if(act==='care-ok'&&m.cact){if(a.go){const go=typeof a.go==='function'?a.go(m.cact):a.go;delete m.cact;save();messages();return Desk.run(...go)}apply(m);join([m])}
   if(act==='care-all'){const list=log.filter(x=>x.cact&&!ACTIONS[x.cact.type]?.go);list.forEach(apply);join(list)}
   if(act==='care-see'){if(a.open[0]==='section')return Desk.open(0,'pushState',day(),a.open[1]);return Desk.run(...a.open)}
   if(act==='care-undo'){
    const u=undos.get(m);if(!u||u.after!==snap())return warn('Os dados mudaram. Confira em Saúde antes de alterar.')
    JSON.parse(u.before).forEach((v,i)=>{if(v==null)delete state[KEYS[i]];else state[KEYS[i]]=v})
    undos.delete(m);m.cact=m.done;delete m.done;m.text=describe(m.cact)
   }
   save();render(false);messages()
  })
 }
 return {read,bubbles,handoff,gate,askConsent,context,mount,describe,ACTIONS}
})()
CareAI.mount()
