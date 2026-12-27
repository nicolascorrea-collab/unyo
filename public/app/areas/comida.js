// Alimentação da Vivi: refeições, calorias aproximadas, cardápio e uma referência diária segura.
// As calorias são estimativas. Quem prefere não ver números desliga em "Minha referência".
const Food=(()=>{
 const TYPES=['Café da manhã','Almoço','Lanche','Jantar']
 const settings=()=>Care.health().food||{}
 const meals=d=>state.diary?.[d]?.meals||[]
 const numbers=()=>!settings().hide&&!settings().care
 const kcal=d=>{const a=meals(d).filter(m=>m.kcal>0);return a.length?a.reduce((n,m)=>n+m.kcal,0):null}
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
 function add(d,m){(Care.write(d).meals??=[]).push({type:m.type??guess(),text:m.text||'',time:m.time||Care.clock(),...(m.kcal>0?{kcal:Math.round(m.kcal)}:{}),...(m.feel!=null?{feel:m.feel}:{}),...(m.place?{place:m.place}:{})})}
 const fromName=s=>{const p=Desk.plain(s||'');return /cafe|manha|desjejum/.test(p)?0:/almoco/.test(p)?1:/jantar|janta|ceia/.test(p)?3:/lanche/.test(p)?2:guess()}
 return {bmi,reading,TYPES,settings,meals,numbers,kcal,guess,target,lowest,add,fromName}
})()

;(()=>{
 const {link,on,form,change,buttons,line}=Desk,F=Food
 const chips=(name,list,on)=>'<fieldset class="chipset"><legend>'+name[1]+'</legend>'+list.map((x,i)=>'<label><input type="radio" name="'+name[0]+'" value="'+i+'" '+(i===on?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</fieldset>'
 on('foodSheet',()=>{
  const list=F.meals(day()),sum=F.kcal(day()),goal=F.target(),menu=state.menu?.date===day()?state.menu.items:[]
  const top=F.numbers()&&sum?'<b>'+localNum(sum)+' kcal</b><span>'+(goal?'Sua referência é de cerca de '+localNum(goal):'Valor aproximado de hoje')+'</span>':'<b>'+(list.length?list.length+(list.length===1?' refeição hoje':' refeições hoje'):'O que você comeu hoje?')+'</b><span>'+(list.length?'Toque em uma para corrigir':'Conte para a Vivi ou registre aqui')+'</span>'
  modal('Alimentação','<div class="careBig">'+top+'</div>'+(F.numbers()&&sum&&goal?Desk.meter(sum*100/goal):'')+
   list.map((m,i)=>Desk.row('meal',i,F.TYPES[m.type],[m.time,m.text].filter(Boolean).join(' · '),F.numbers()&&m.kcal?'<b>'+localNum(m.kcal)+'</b>':icon('right',17))).join('')+
   (menu.length?'<h3 class="careSub">Sugestão de hoje</h3>'+menu.map((m,i)=>'<div class="careDose'+(m.done?' taken':'')+'">'+btn('menuEat',i,icon('check',17),'careCheck','Comi: '+m.text)+'<span class="careName"><span>'+esc(F.TYPES[m.type])+'<small>'+esc(m.text)+(F.numbers()&&m.kcal?' · '+localNum(m.kcal)+' kcal':'')+'</small></span></span></div>').join(''):'')+
   btn('foodChat','Hoje eu comi ',icon('chat',18)+'Contar para a Vivi','primary wide')+btn('meal','',icon('plus',17)+'Registrar à mão','soft wide')+
   '<div class="workBtns">'+btn('foodChat','Monte um cardápio simples para hoje','Pedir cardápio','link')+btn('foodGoal',0,'Peso e IMC','link')+'</div>')
 })
 // Abre a conversa já com o começo da frase, sem enviar.
 on('foodChat',text=>{chat(0);const input=$('.compose input');if(input){input.value=text;input.focus()}})
 on('menuEat',i=>{
  const m=state.menu?.items[i];if(!m||m.done)return
  const undo=checkpoint(['diary','menu']);if(change(()=>{m.done=true;F.add(day(),m)}))note(F.TYPES[m.type]+' registrado',undo)
 })
 on('meal',i=>{
  const saved=i!==''&&i!=null?F.meals(day())[+i]:null,x=saved||Care.mealDraft||{};Care.mealDraft=null
  form(saved?'Corrigir refeição':'Refeição',chips(['type','Qual?'],F.TYPES,x.type??F.guess())+field('O que foi?','text',x.text||'','text','maxlength="200" required placeholder="Ex.: arroz, feijão e frango"')+
   (F.numbers()?field('Calorias aproximadas · opcional','kcal',x.kcal||'','number','min="1" max="6000" step="1"')+(user?btn('mealGuess',0,icon('spark',17)+'Estimar com a IA','soft wide'):''):'')+
   '<details class="foldy"><summary>Como caiu?'+icon('right',15)+'</summary>'+chips(['feel','Depois de comer'],['Bem','Normal','Pesou'],x.feel??-1)+'</details>','Salvar',d=>{
    const undo=checkpoint(['diary'])
    if(change(()=>{
     const m={type:+d.type,text:d.text.trim(),time:x.time,kcal:+d.kcal||(F.numbers()?0:x.kcal),...(d.feel!==undefined?{feel:+d.feel}:{})}
     if(saved){const e=Care.write(day()),k=e.meals.indexOf(saved);F.add(day(),m);e.meals[k]=e.meals.pop()}else F.add(day(),m)
    }))note('Refeição salva',undo)
   },saved?link('mealDrop',i,'Excluir refeição','danger'):'')
 })
 on('mealDrop',i=>{const undo=checkpoint(['diary']);if(change(()=>{const e=Care.write(day());e.meals.splice(+i,1);if(!e.meals.length)delete e.meals}))note('Refeição excluída',undo)})
 on('mealGuess',async()=>{
  const f=dlg.querySelector('form'),b=dlg.querySelector('[data-act=mealGuess]'),text=f?.elements.text.value.trim()
  if(!text)return warn('Escreva o que você comeu.')
  if(!state.memory?.healthChat)return CareAI.askConsent(()=>{Care.mealDraft={type:+f.elements.type.value,text};Desk.run('meal','')})
  b.disabled=true;b.textContent='Calculando…'
  try{
   const r=await askAI(0,'Registre esta refeição com as calorias aproximadas, sem plano: '+text,[],[],[]),n=(r.care||[]).filter(x=>x.type==='refeicao').reduce((s,x)=>s+(x.kcal||0),0)
   if(f.isConnected&&n)f.elements.kcal.value=n;else if(f.isConnected)warn('Não consegui estimar. Descreva um pouco mais.')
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
    line(draft.hide?'O histórico das pesagens continua em Métricas.':'Defina objetivos de peso com orientação profissional.')+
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
