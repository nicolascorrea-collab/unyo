// Alimentação da Vivi: refeições, calorias aproximadas, cardápio e uma referência diária segura.
// As calorias são estimativas. Quem prefere não ver números desliga em "Minha referência".
const Food=(()=>{
 const TYPES=['Café da manhã','Almoço','Lanche','Jantar']
 const settings=()=>Care.health().food||{}
 const meals=d=>state.diary?.[d]?.meals||[]
 const numbers=()=>!settings().hide&&!settings().care
 const kcal=d=>{const a=meals(d).filter(m=>m.kcal>0);return a.length?a.reduce((n,m)=>n+m.kcal,0):null}
 const guess=(t=Care.clock())=>t<'10:30'?0:t<'15:00'?1:t<'18:30'?2:3
 // Mifflin-St Jeor com limites de segurança: nada de corte agressivo, nada para menores, gestantes ou quem está abaixo do peso.
 function target(f=settings(),weight=Care.health().weight){
  if(f.care||f.hide||!f.age||f.age<18||!f.height||!weight)return null
  const bmi=weight/(f.height/100)**2
  const base=10*weight+6.25*f.height-5*f.age+(f.sex===1?5:-161)
  const total=base*[1.3,1.5,1.7][f.activity||0]
  let n=total
  if(f.goal===1&&bmi>=20)n-=Math.min(500,total*.15)
  if(f.goal===2)n+=total*.1
  return Math.round(Math.max(n,f.sex===1?1600:1300)/50)*50
 }
 // Peso menor que o saudável para a altura não vira meta.
 const lowest=height=>Math.ceil(18.5*(height/100)**2)
 function add(d,m){(Care.write(d).meals??=[]).push({type:m.type??guess(),text:m.text||'',time:m.time||Care.clock(),...(m.kcal>0?{kcal:Math.round(m.kcal)}:{}),...(m.feel!=null?{feel:m.feel}:{}),...(m.place?{place:m.place}:{})})}
 const fromName=s=>{const p=Desk.plain(s||'');return /cafe|manha|desjejum/.test(p)?0:/almoco/.test(p)?1:/jantar|janta|ceia/.test(p)?3:/lanche/.test(p)?2:guess()}
 return {TYPES,settings,meals,numbers,kcal,guess,target,lowest,add,fromName}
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
   '<div class="workBtns">'+btn('foodChat','Monte um cardápio simples para hoje','Pedir cardápio','link')+btn('foodGoal',0,'Minha referência','link')+'</div>')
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
  const x=F.settings(),h=Care.health()
  form('Minha referência',chips(['goal','O que você quer?'],['Comer melhor','Emagrecer com calma','Ganhar massa'],x.goal||0)+chips(['sex','Para a conta do corpo'],['Feminino','Masculino'],x.sex??-1)+
   '<div class="three">'+field('Idade','age',x.age||'','number','required min="10" max="110" step="1"')+field('Altura em cm','height',x.height||'','number','required min="100" max="230" step="1"')+field('Peso em kg','weight',h.weight||'','number','required min="20" max="400" step="any" inputmode="decimal"')+'</div>'+
   chips(['activity','Você se mexe'],['Pouco','Um pouco por semana','Bastante'],x.activity||0)+
   '<details class="foldy"'+(h.weightGoal||x.care||x.hide?' open':'')+'><summary>Mais opções'+icon('right',15)+'</summary>'+field('Peso que quer alcançar · opcional','aim',h.weightGoal||'','number','min="20" max="400" step="any" inputmode="decimal"')+
   Desk.check('care','Estou grávida, amamentando, tenho uma doença ou já tive transtorno alimentar',!!x.care)+Desk.check('hide','Não quero ver calorias',!!x.hide)+'</details>','Calcular',d=>{
    if(d.sex===undefined)return warn('Escolha feminino ou masculino para a conta.')
    const weight=+d.weight,food={goal:+d.goal,sex:+d.sex,age:+d.age,height:+d.height,activity:+d.activity,...(d.care?{care:true}:{}),...(d.hide?{hide:true}:{})}
    const low=F.lowest(food.height)
    if(+d.aim&&+d.aim<low)return warn('Para a sua altura, o peso saudável começa em '+low+' kg. Fale com um nutricionista sobre essa meta.')
    if(!change(()=>{
     const o=Care.own();o.food=food
     if(weight!==o.weight)(state.measures??=[]).push({id:Care.uid(),kind:'weight',v:weight,date:day(),time:Care.clock()})
     o.weight=weight
     if(+d.aim&&!food.care&&food.age>=18){if(o.weightGoal!==+d.aim||!o.weightFrom)o.weightFrom=weight;o.weightGoal=+d.aim}else{delete o.weightGoal;delete o.weightFrom}
    }))return
    const n=F.target(food,weight)
    if(food.care||food.age<18)return modal('Melhor com acompanhamento','<p>No seu caso, um número pronto pode não ser seguro. Um nutricionista ou médico define o melhor para você.</p><p>A Vivi continua ajudando com refeições, água, sono e lembretes.</p>'+btn('close',0,'Entendi','primary wide'))
    if(!n)return note('Preferências salvas')
    const thin=food.goal===1&&weight/(food.height/100)**2<20,gap=+d.aim?Math.abs(weight-d.aim):0
    modal('Sua referência','<div class="careBig"><b>Cerca de '+localNum(n)+' kcal por dia</b><span>'+(thin?'Seu peso já está na faixa saudável, então a conta é para manter.':food.goal===1?'Com um corte leve, sem passar fome.':food.goal===2?'Um pouco acima do que você gasta.':'O que seu corpo gasta em um dia comum.')+'</span></div>'+
     (gap&&!thin?'<p>Com calma, uns '+Math.max(1,Math.round(gap/.5))+' semanas até '+localNum(+d.aim)+' kg. Mudança lenta costuma durar mais.</p>':'')+
     '<p class="fine">É uma estimativa, não uma receita. Passar um pouco em um dia não estraga nada.</p>'+btn('foodChat','Monte um cardápio simples para hoje','Pedir um cardápio','primary wide')+btn('foodSheet',0,'Ver alimentação','soft wide'))
   })
 })
})()
