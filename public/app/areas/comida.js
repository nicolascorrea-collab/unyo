// Alimentação da Vivi: refeições, calorias aproximadas, cardápio e uma referência diária segura.
// As calorias são estimativas. Quem prefere não ver números desliga em "Minha referência".
const Food=(()=>{
 const TYPES=['Café da manhã','Almoço','Lanche','Jantar']
 const settings=()=>Care.health().food||{}
 const meals=d=>state.diary?.[d]?.meals||[]
 const numbers=()=>!settings().hide&&!settings().care&&!(settings().age&&settings().age<18)
 const kcal=d=>{const a=meals(d).filter(m=>m.kcal>0);return a.length?a.reduce((n,m)=>n+Number(m.kcal),0):null}
 // Proteína, carboidrato e gordura, só das refeições que têm o número.
 const MACROS=[['protein','Proteína'],['carbs','Carboidrato'],['fat','Gordura']]
 const macros=d=>{const a=meals(d).filter(m=>MACROS.some(([k])=>m[k]>0));return a.length?MACROS.map(([k,name])=>({name,g:a.reduce((n,m)=>n+(+m[k]||0),0)})):null}
 const macroText=d=>{const m=macros(d);return m?m.map(x=>x.name+' '+localNum(x.g)+' g').join(', ')+(meals(d).some(x=>!MACROS.some(([k])=>x[k]>0))?' (só das refeições com esse dado)':''):''}
 const guess=(t=Care.clock())=>t<'10:30'?0:t<'15:00'?1:t<'18:30'?2:3
 // Faixas de triagem para adultos de 20 a 59 anos. Classificar antes de arredondar.
 function bmi(f=settings(),kg=Care.health().weight){
  if(f.care||f.hide||!(f.age>=20&&f.age<60&&f.height>=100&&f.height<=230&&kg>=20&&kg<=400))return null
  const value=kg*10000/(f.height*f.height)
  const limits=[18.5,25,30,35,40]
  const level=limits.filter(n=>value>=n).length
  const title=['Baixo peso','Peso adequado','Sobrepeso','Obesidade grau I','Obesidade grau II','Obesidade grau III'][level]
  const rounded=Number(value.toFixed(1))
  const display=limits.some(n=>value<n&&rounded>=n)?'abaixo de '+localNum(rounded):localNum(rounded)
  return {level,title,display,value}
 }
 function reading(f,kg){
  const b=bmi(f,kg)
  if(!b)return f.hide?'':Desk.line('Para seu perfil, converse com um profissional sobre como interpretar suas medidas.')
  const help=b.level===5?'Agende uma avaliação médica para entender seus riscos e conversar sobre opções de tratamento.':b.level!==1?'Um médico de família pode avaliar suas medidas e orientar os próximos passos.':''
  return '<div class="vBmi"><small>Índice de massa corporal</small><b>IMC '+esc(b.display)+'</b><strong>'+b.title+'</strong>'+
   Desk.line('O IMC relaciona peso e altura. É uma triagem e não distingue gordura de massa muscular.')+
   (help?Desk.line(help):'')+'</div>'
 }
 // Mifflin-St Jeor com limites de segurança: nada de corte agressivo, nada para menores, gestantes ou quem está abaixo do peso.
 function target(f=settings(),weight=Care.health().weight){
  if(![0,1].includes(f.sex)||!f.height||!weight||f.care||f.hide||!f.age||f.age<18)return null
  const bmi=weight/(f.height/100)**2
  if(bmi<18.5||bmi>=40)return null
  const base=10*weight+6.25*f.height-5*f.age+(f.sex===1?5:-161)
  const total=base*[1.3,1.5,1.7][f.activity||0]
  let n=total
  if(f.goal===1&&bmi>=25&&f.age>=20&&f.age<60)n-=Math.min(500,total*.15)
  if(f.goal===2)n+=total*.1
  return Math.round(Math.max(n,f.sex===1?1600:1300)/50)*50
 }
 // Peso menor que o saudável para a altura não vira meta.
 const lowest=height=>Math.ceil(18.5*(height/100)**2)
 function add(d,m){(Care.write(d).meals??=[]).push({type:m.type??guess(),text:m.text||'',time:m.time||Care.clock(),...(m.kcal>0?{kcal:Math.round(m.kcal)}:{}),...Object.fromEntries(MACROS.filter(([k])=>m[k]>0).map(([k])=>[k,Math.round(m[k])])),...(m.feel!=null?{feel:m.feel}:{}),...(m.place?{place:m.place}:{})})}
 const fromName=s=>{const p=Desk.plain(s||'');return /cafe|manha|desjejum/.test(p)?0:/almoco/.test(p)?1:/jantar|janta|ceia/.test(p)?3:/lanche/.test(p)?2:guess()}
 return {bmi,reading,MACROS,macros,macroText,TYPES,settings,meals,numbers,kcal,guess,target,lowest,add,fromName}
})()

;(()=>{
 const {link,on,form,change,buttons,line}=Desk,F=Food
 const chips=(name,list,on)=>'<fieldset class="chipset"><legend>'+name[1]+'</legend>'+list.map((x,i)=>'<label><input type="radio" name="'+name[0]+'" value="'+i+'" '+(i===on?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</fieldset>'
 on('foodSheet',()=>{
  const list=F.meals(day()),sum=F.kcal(day()),goal=F.target(),menu=state.menu?.date===day()?state.menu.items:[]
  const top=F.numbers()&&sum?'<b>'+localNum(sum)+' kcal</b><span>'+(goal?'Sua referência é de cerca de '+localNum(goal):'Valor aproximado de hoje')+'</span>':'<b>'+(list.length?list.length+(list.length===1?' refeição hoje':' refeições hoje'):'O que você comeu hoje?')+'</b><span>'+(list.length?'Toque em uma para corrigir':'Conte para a Vivi ou registre aqui')+'</span>'
  modal('Alimentação','<div class="careBig">'+top+'</div>'+(F.numbers()&&sum&&goal?Desk.meter(sum*100/goal):'')+(F.numbers()&&F.macros(day())?macroTiles(day()):'')+
   list.map((m,i)=>Desk.row('meal',i,F.TYPES[m.type],[m.time,m.text].filter(Boolean).join(' · '),F.numbers()&&m.kcal?'<b>'+localNum(m.kcal)+'</b>':icon('right',17))).join('')+
   (menu.length?'<h3 class="careSub">Sugestão de hoje</h3>'+menu.map((m,i)=>'<div class="careDose'+(m.done?' taken':'')+'">'+btn('menuEat',i,icon('check',17),'careCheck','Comi: '+m.text)+'<span class="careName"><span>'+esc(F.TYPES[m.type])+'<small>'+esc(m.text)+(F.numbers()&&m.kcal?' · '+localNum(m.kcal)+' kcal':'')+'</small></span></span></div>').join(''):'')+
   btn('carePhoto','comida',icon('camera',18)+'Tirar foto do prato','primary wide')+btn('scan','',icon('barcode',18)+'Código de barras','soft wide')+btn('foodChat','Hoje eu comi ',icon('chat',18)+'Contar para a Vivi','soft wide')+btn('meal','',icon('plus',17)+'Registrar à mão','soft wide')+
   '<div class="workBtns">'+btn('foodChat','Monte um cardápio simples para hoje','Pedir cardápio','link')+btn('foodGoal',0,'Peso e IMC','link')+'</div>')
 })
 // Abre a conversa já com o começo da frase, sem enviar.
 on('foodChat',text=>{chat(0);const input=$('.compose input');if(input){input.value=text;input.focus()}})
 on('menuEat',i=>{
  const m=state.menu?.items[i];if(!m||m.done)return
  const undo=checkpoint(['diary','menu']);if(change(()=>{m.done=true;F.add(day(),m)}))note(F.TYPES[m.type]+' registrado',undo)
 })
 // Datas do diário não mudam o dia selecionado na Rotina.
 let picked='',opened=''
 const chosen=()=>opened===day()&&picked?picked:day()
 const select=d=>{opened=day();picked=d}
 const show=d=>d===day()?'Hoje':d===shift(day(),-1)?'Ontem':fmt(d,{dateStyle:'medium'})
 const valid=d=>d>='1900-01-01'&&d<=day()&&day(d+'T12:00')===d
 const feelings=['Caiu bem','Normal','Pesou']
 function repeats(d){
  const recent=new Map()
  for(let j=1;j<=30;j++){
   const date=shift(d,-j)
   F.meals(date).forEach((m,i)=>{
    const k=Desk.plain(m.text||'')
    if(!k)return
    if(!recent.has(k))recent.set(k,{m,i,date,count:0})
    recent.get(k).count++
   })
  }
  return [...recent.values()].sort((a,b)=>b.count-a.count||b.date.localeCompare(a.date)).slice(0,4)
 }
 F.diary=()=>{
  const d=chosen(),items=F.meals(d),sum=F.numbers()?F.kcal(d):null
  const week=Desk.week(d),recent=repeats(d),menu=d===day()&&state.menu?.date===day()?state.menu.items:[]
  const head='<div class="vMealNav">'+btn('foodDay',shift(d,-7),icon('left',18),'round','Semana anterior')+
   btn('foodDate',0,icon('date',17)+esc(show(d)),'link','Escolher data')+
   '<button type="button" class="round" data-act="foodDay" data-v="'+(shift(d,7)>day()?day():shift(d,7))+'" aria-label="Próxima semana" '+(week.includes(day())?'disabled':'')+'>'+icon('right',18)+'</button></div>'
  const strip='<div class="vMealWeek">'+week.map(x=>{
   const n=F.meals(x).length
   return '<button type="button" data-act="foodDay" data-v="'+x+'" aria-label="'+esc(show(x)+' · '+n+(n===1?' refeição':' refeições'))+'" aria-pressed="'+(x===d)+'" '+(x>day()?'disabled':'')+'><small>'+fmt(x,{weekday:'short'}).slice(0,3)+'</small><b>'+Number(x.slice(-2))+'</b><i class="'+(n?'filled':'')+'"></i></button>'
  }).join('')+'</div>'
  const entries=items.map((m,i)=>({m,i})).sort((a,b)=>(a.m.time||'').localeCompare(b.m.time||''))
  const logged=entries.map(({m,i})=>Desk.row('meal',d+'|'+i,m.text||F.TYPES[m.type],[m.time,F.TYPES[m.type],feelings[m.feel],F.numbers()&&m.kcal?localNum(m.kcal)+' kcal':''].filter(Boolean).join(' · '),icon('edit',16))).join('')
  const title=items.length?items.length+(items.length===1?' refeição':' refeições'):'O que você comeu?'
  const days=week.filter(x=>x<=day()&&F.meals(x).length),total=days.reduce((n,x)=>n+F.meals(x).length,0)
  return '<section class="workPanel vMeals">'+head+strip+(d===day()?'':link('foodDay',day(),'Voltar para hoje','link wide'))+
   '<h2>'+title+'</h2>'+(sum?line('Cerca de '+localNum(sum)+' kcal registradas'+(items.some(m=>!m.kcal)?' · total parcial':'')):'')+(F.numbers()&&F.macros(d)?macroTiles(d):'')+
   buttons(link('meal',d+'|',icon('plus',17)+'Registrar refeição'),link('carePhoto','comida|'+d,icon('camera',17)+'Foto','soft'),link('scan',d,icon('barcode',17)+'Código','soft'))+logged+'</section>'+
   (recent.length?Desk.panel('Repetir um prato',line('Confira a porção e o horário antes de salvar.')+recent.map(({m,i,date})=>Desk.row('foodRepeat',date+'|'+i,m.text,show(date),icon('plus',18))).join('')):'')+
   (d===day()?Desk.panel('Cardápio de hoje',menu.map((m,i)=>Desk.row('menuEat',i,m.text,F.TYPES[m.type],icon(m.done?'check':'plus',18))).join('')+buttons(link('foodChat','Monte um cardápio simples para hoje',icon('chat',16)+'Planejar com a Vivi','soft'))):'')+
   (total?Desk.panel('Nesta semana',line(total+(total===1?' refeição anotada em ':' refeições anotadas em ')+days.length+(days.length===1?' dia.':' dias.'))+link('foodGoal',0,'Peso e objetivos','link wide')):'')
 }
 on('foodOpen',()=>{select(day());Desk.select(8)})
 on('foodDay',d=>{
  if(!valid(d)||d===chosen())return
  const direction=d>chosen()?1:-1
  const old=main.querySelector('.vMealWeek [aria-pressed=true]')
  const sameWeek=Desk.week(chosen()).includes(d)
  const fill=old?.parentElement.querySelector('.slidingFill')
  const origin=fill?{x:fill.offsetLeft,y:fill.offsetTop,w:fill.offsetWidth,h:fill.offsetHeight}:old
  select(d);Desk.refreshPeriod(direction)
  if(sameWeek&&old?.isConnected)Continuity.glide(origin,main.querySelector('.vMealWeek [aria-pressed=true]'))
 })
 on('foodDate',()=>form('Dia das refeições',field('Data','date',chosen(),'date','min="1900-01-01" max="'+day()+'" required'),'Ver dia',d=>{
  if(!valid(d.date))return warn('Escolha hoje ou um dia anterior.')
  dlg.close();Desk.run('foodDay',d.date)
 }))
 on('foodRepeat',v=>{
  const [d,i]=v.split('|'),m=F.meals(d)[i]
  if(m)meal(chosen()+'|',{type:m.type,text:m.text,kcal:m.kcal,protein:m.protein,carbs:m.carbs,fat:m.fat})
 })
 on('meal',v=>{const draft=Care.mealDraft;Care.mealDraft=null;meal(v,draft)})
 // Quatro desenhos pequenos, legíveis sem depender de cor ou de emoji.
 const plates=[
  '<path fill="#ffc773" d="M8 15C2 8 10 4 16 5c7-1 14 3 8 10v10H8z"/><path fill="#ffe8af" d="M11 14c-4-5 3-6 5-6s9 1 5 6v8H11z"/><path d="M14 15h.2m4 0h.2m-4 3q2 2 4 0"/>',
  '<path d="m19 14 6-11m-2 12 6-9"/><path fill="#fff7da" d="M5 16c-1-4 2-7 5-7 2-5 9-5 11 0 4 0 7 3 6 7z"/><path fill="#ff9671" d="M4 15h24q-2 11-12 11T4 15Z"/><path d="M12 27h8m-9-15 2-1m4-2 1 1"/>',
  '<path fill="#f78874" d="M16 11C4 4 1 19 10 26q3 2 6 0 3 2 6 0c9-7 6-22-6-15Z"/><path fill="#73d79d" d="M16 10q1-8 9-6-1 6-9 6Z"/><path d="M16 11q0-5-4-7"/><path stroke="white" d="M10 15q-2 2-1 4"/>',
  '<path d="M11 10c3-3-3-3 0-6m6 6c3-3-3-3 0-6m6 6c3-3-3-3 0-6"/><path fill="#96c9ff" d="M6 16h20q0 9-10 10T6 16Z"/><ellipse fill="#ffd37c" cx="16" cy="16" rx="10" ry="3"/><path d="M3 24q13 7 26 0M11 16h1m4-1h1"/>'
 ]
 const mealTypes=selected=>'<fieldset class="mealTypes"><legend>Qual refeição?</legend>'+F.TYPES.map((type,i)=>
  '<label><input type="radio" name="type" aria-label="'+type+'" value="'+i+'" '+(i===selected?'checked':'')+'><span><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="#513833" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+plates[i]+'</svg>'+(i?type:'Café')+'</span></label>').join('')+'</fieldset>'
 function meal(v,draft){
  const [date,index]=String(v??'').includes('|')?v.split('|'):[day(),String(v??'')]
  const saved=index!==''?F.meals(date)[+index]:null
  if(!valid(date)||index!==''&&!saved)return warn('Abra o diário novamente.')
  const x=draft||saved||{},time=x.time||Care.clock()
  const usual=saved||draft?[]:repeats(date).filter(x=>x.count>=2).slice(0,3)
  const shortcuts=usual.length?'<div class="vFrequent" role="group" aria-label="Pratos frequentes">'+usual.map(({m},i)=>'<button type="button" data-dish="'+i+'">'+esc(m.text)+'</button>').join('')+'</div>':''
  form(saved?'Corrigir refeição':'Refeição',field('O que você comeu?','text',x.text||'','text','maxlength="200" required placeholder="Ex. Arroz, feijão e frango"')+shortcuts+
   mealTypes(x.type??F.guess(time))+
   '<div class="two">'+field('Data','date',draft?.date||date,'date','required min="1900-01-01" max="'+day()+'"')+field('Horário','time',time,'time','required')+'</div>'+
   '<details class="foldy mealExtra"'+(x.feel!=null||F.numbers()&&x.kcal||draft?.expanded?' open':'')+'><summary><span>Mais detalhes<small>'+(F.numbers()?'Calorias, nutrientes e como caiu':'Como caiu')+'</small></span>'+icon('right',16)+'</summary>'+
   (F.numbers()?field('Calorias aproximadas (opcional)','kcal',x.kcal||'','number','min="1" max="6000" step="1"')+(user?btn('mealGuess',0,icon('spark',17)+'Estimar com a IA','soft wide'):'')+'<div class="three">'+F.MACROS.map(([k,n])=>field(n+' (g)',k,x[k]||'','number','min="0" max="500" step="any" inputmode="decimal"')).join('')+'</div>':'')+
   chips(['feel','Como você se sentiu?'],feelings,x.feel??-1)+'</details>',saved?'Salvar alterações':'Registrar refeição',d=>{
    if(!d.text.trim())return warn('Escreva o que você comeu.')
    if(!valid(d.date)||d.date===day()&&d.time>Care.clock())return warn('Escolha um horário que já passou.')
    if(saved&&F.meals(date)[index]!==saved)return warn('O registro mudou. Abra a refeição novamente.')
    const undo=checkpoint(['diary'])
    if(change(()=>{
     const m={...saved,type:+d.type,text:d.text.trim(),time:d.time,kcal:F.numbers()?+d.kcal||0:saved?.kcal,...Object.fromEntries(F.MACROS.map(([k])=>[k,F.numbers()?+d[k]||0:saved?.[k]])),...(d.feel!==undefined?{feel:+d.feel}:{})}
     if(saved&&date===d.date){for(const [k] of F.MACROS)if(!m[k])delete m[k];Care.write(date).meals[index]=m}
     else{
      if(saved)removeMeal(date,index)
      F.add(d.date,m)
     }
     if(Desk.index===0&&Desk.tab===8)select(d.date)
    }))note('Refeição salva',undo)
   },saved?link('mealDrop',date+'|'+index,'Excluir refeição','danger wide'):'')
  const editor=dlg.querySelector('form')
  const picks=editor.querySelector('.vFrequent')
  if(picks){
   const text=editor.elements.namedItem('text')
   text.addEventListener('input',()=>{picks.hidden=!!text.value})
   picks.onclick=e=>{
    const button=e.target.closest('[data-dish]')
    if(!button||text.value)return
    text.value=usual[+button.dataset.dish].m.text
    text.dispatchEvent(new Event('input',{bubbles:true}))
    if(!Motion.reduced())text.animate([{scale:'.98'},{scale:'1'}],{duration:240,easing:'ease-out'})
   }
  }
  editor.resumeMeal=data=>meal(v,{...data,expanded:true,type:+data.type,feel:data.feel==null?null:+data.feel})
 }
 // Três números lado a lado, cada um com a sua cor.
 function macroTiles(d){return '<div class="vMacros">'+F.macros(d).map(x=>'<div><b>'+localNum(x.g)+'<small> g</small></b>'+x.name+'</div>').join('')+'</div>'}
 function removeMeal(date,index){
  const e=Care.write(date)
  e.meals.splice(+index,1)
  if(!e.meals.length)delete e.meals
 }
 on('mealDrop',v=>{
  const [date,index]=v.split('|'),saved=F.meals(date)[index]
  if(!saved)return
  Desk.remove('Excluir refeição?',saved.text,()=>{
   if(F.meals(date)[index]!==saved)return warn('O registro mudou.')
   const undo=checkpoint(['diary'])
   if(change(()=>removeMeal(date,index)))note('Refeição excluída',undo)
  })
 })
 on('mealGuess',async()=>{
  const f=dlg.querySelector('form'),b=dlg.querySelector('[data-act=mealGuess]'),text=f?.elements.text.value.trim()
  if(!text)return warn('Escreva o que você comeu.')
  if(!state.memory?.healthChat){const data=Object.fromEntries(new FormData(f));return CareAI.askConsent(()=>f.resumeMeal(data))}
  b.disabled=true;b.textContent='Calculando…'
  try{
   const r=await askAI(0,'Registre esta refeição com as calorias aproximadas, sem plano: '+text,[],[],[]),found=(r.care||[]).filter(x=>x.type==='refeicao'),n=found.reduce((s,x)=>s+(x.kcal||0),0)
   if(f.isConnected&&f.elements.text.value.trim()!==text)warn('A descrição mudou. Tente estimar novamente.')
   else if(f.isConnected&&n){f.elements.kcal.value=n;for(const [k] of F.MACROS){const g=found.reduce((s,x)=>s+(x[k]||0),0);if(g)f.elements[k].value=Math.round(g)}}else if(f.isConnected)warn('Não consegui estimar. Descreva um pouco mais.')
  }catch{warn('A IA não respondeu agora. Você pode salvar sem o número.')}
  if(b.isConnected){b.disabled=false;b.textContent='Estimar de novo'}
 })
 on('foodGoal',()=>{
  const h=Care.health(),x=F.settings(),last=Care.measures('weight').at(-1)
  const draft={...x,weight:last?.v??h.weight,aim:h.weightGoal??h.pausedWeightGoal??''}
  const step=n=>'<div class="vSteps"><small>Etapa '+n+' de 2</small>'+Desk.meter(n*50)+'</div>'
  function measurements(){
   form('Peso e altura',step(1)+line('Use seu peso atual. Se ele mudou, vamos registrar a nova pesagem hoje ao salvar.')+
    field('Peso em kg','weight',draft.weight??'','number','required min="20" max="400" step="any" inputmode="decimal" placeholder="Ex. 82,5"')+
    field('Altura em cm ou metros','height',draft.height??'','text','required maxlength="6" inputmode="decimal" placeholder="Ex. 170 ou 1,70"')+
    field('Idade em anos','age',draft.age??'','number','required min="10" max="110" step="1"')+
    Desk.check('care','Estou grávida, amamentando, tenho uma doença ou já tive transtorno alimentar',!!draft.care)+
    Desk.check('hide','Ocultar IMC, calorias e metas de peso',!!draft.hide),'Continuar',d=>{
     const raw=d.height.trim().replace(',','.')
     const height=+raw<3?Math.round(+raw*1000)/10:+raw
     if(!/^\d{1,3}(?:\.\d{1,3})?$/.test(raw)||!(height>=100&&height<=230))return warn('Informe a altura em cm ou metros, como 170 ou 1,70.')
     Object.assign(draft,{weight:+d.weight,height,age:+d.age,care:!!d.care,hide:!!d.hide})
     review()
    })
  }
  function review(){
   const {weight,height,age}=draft,b=F.bmi(draft,weight)
   const goals=b&&b.level>0
   const nutrition=goals?chips(['goal','Meu objetivo'],['Comer melhor','Emagrecer','Ganhar massa'],draft.goal??0)+
    field('Meta em kg (opcional)','aim',draft.aim,'number','min="20" max="400" step="any" inputmode="decimal"')+
    (b.level===5?line('Se já tem uma meta combinada com seu médico, você pode acompanhá-la aqui. Não vamos sugerir calorias.'):
    '<details class="foldy"><summary>Estimativa de calorias (opcional)'+icon('right',15)+'</summary>'+
    chips(['sex','Sexo usado na estimativa'],['Feminino','Masculino','Não calcular'],draft.sex??2)+
    chips(['activity','Atividade física'],['Pouca','Moderada','Intensa'],draft.activity??0)+'</details>'):
    line(draft.hide?'O histórico das pesagens continua em Medidas.':'Defina objetivos de peso com orientação profissional.')+
    (h.weightGoal?line('Ao salvar, a meta anterior ficará pausada. As pesagens serão mantidas.'):'')
   form('Revisar medidas',step(2)+line(localNum(weight)+' kg · '+localNum(height)+' cm · '+age+' anos')+
    F.reading(draft,weight)+nutrition+'<button id="editBodyData" type="button" class="soft wide">Voltar às medidas</button>','Salvar',d=>{
     const aim=goals&&d.aim?+d.aim:null
     if(aim&&aim*10000/(height*height)<18.5)return warn('Essa meta fica abaixo da faixa de referência. Converse com um nutricionista.')
     if(aim&&((+d.goal===1&&aim>=weight)||(+d.goal===2&&aim<=weight)))return warn('Confira se a meta combina com o objetivo escolhido.')
     const food={...x,height,age,care:draft.care,hide:draft.hide,goal:goals?+d.goal:0,sex:+(d.sex??2),activity:+(d.activity??0)}
     if(!change(()=>{
      const o=Care.own()
      o.food=food
      if(weight!==Care.measures('weight').at(-1)?.v)(state.measures??=[]).push({id:Care.uid(),kind:'weight',v:weight,date:day(),time:Care.clock()})
      o.weight=weight
      if(goals)delete o.pausedWeightGoal
      else if(o.weightGoal)o.pausedWeightGoal=o.weightGoal
      if(aim){
       if(o.weightGoal!==aim||!o.weightFrom)o.weightFrom=weight
       o.weightGoal=aim
      }else{delete o.weightGoal;delete o.weightFrom}
     }))return
     const n=F.target(food,weight)
     if(n)modal('Referência diária',line('Estimativa de '+localNum(n)+' kcal por dia. Um nutricionista pode adaptar essa referência à sua rotina.')+
      btn('foodSheet',0,'Ver alimentação','primary wide')+btn('close',0,'Concluir','soft wide'),null,0)
     else note('Medidas salvas')
    })
   const back=document.getElementById('editBodyData')
   back.onclick=()=>{
    const d=Object.fromEntries(new FormData(back.form))
    if(goals)Object.assign(draft,{goal:+d.goal,sex:+(d.sex??2),activity:+(d.activity??0),aim:d.aim})
    measurements()
   }
  }
  measurements()
 })
})()
