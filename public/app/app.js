const $=s=>document.querySelector(s),dlg=$('dialog'),main=$('main')
const paths={eye:'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6',barcode:'M4 5V19M8 5V15M11 5V19M15 5V15M18 5V19M21 5V15',camera:'M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM12 9.5a3.7 3.7 0 100 7.4 3.7 3.7 0 000-7.4z',thermometer:'M9 13V5a3 3 0 016 0v8a5 5 0 11-6 0M12 8v11M10 17a2 2 0 104 0a2 2 0 10-4 0',gear:'M10.1 5.0L10.4 2.3L13.6 2.3L13.9 5.0L15.6 5.8L17.7 4.0L20.0 6.3L18.2 8.4L19.0 10.1L21.7 10.4L21.7 13.6L19.0 13.9L18.2 15.6L20.0 17.7L17.7 20.0L15.6 18.2L13.9 19.0L13.6 21.7L10.4 21.7L10.1 19.0L8.4 18.2L6.3 20.0L4.0 17.7L5.8 15.6L5.0 13.9L2.3 13.6L2.3 10.4L5.0 10.1L5.8 8.4L4.0 6.3L6.3 4.0L8.4 5.8ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',pill:'M10.5 20.5L20.5 10.5a5 5 0 0 0-7-7L3.5 13.5a5 5 0 0 0 7 7ZM8.5 8.5l7 7',scale:'M4 4H20V20H4ZM8 9Q12 5 16 9L13.5 11H10.5Z',food:'M7 3V21M4 3V8Q4 11 7 11Q10 11 10 8V3M17 21V3Q13 6 13 12H17',pulse:'M3 12H7L10 5L14 19L17 12H21',note:'M5 3H19V21H5ZM9 8H15M9 12H15M9 16H12',wind:'M3 9H14Q18 9 18 6Q18 4 16 4M3 13H19Q22 13 22 16Q22 18 20 18M3 17H12Q15 17 15 19',drop:'M12 3Q6 11 6 15A6 6 0 0 0 18 15Q18 11 12 3Z',card:'M4 5H20V19H4ZM12 8V16M8 12H16',shield:'M12 3L20 6V12Q20 18 12 21Q4 18 4 12V6ZM8.5 12l2.5 2.5 4.5-5',
file:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',search:'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4.2-4.2',cart:'M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1',
chart:'M4 19V9M12 19V4M20 19v-6',list:'M4 6h1M4 12h1M4 18h1M9 6h11M9 12h11M9 18h11',
activity:'M2 12h5l3-9 4 18 3-9h5',credit:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM2 10h20M6 15h3',
folder:'M2 7q0-2 2-2h5l3 3h8q2 0 2 2v8q0 2-2 2H4q-2 0-2-2Z',funnel:'M3 5h18l-7 9v5l-4 2v-7Z',
stack:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',quiz:'M9 5H5v16h14V5h-4M9 3h6v4H9ZM9 14l2 2 4-5',
pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
arrows:'M3 7h17l-4-4M21 17H4l4 4',
home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
team:'M10 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8M3 21v-2q0-5 7-5t7 5v2M17 4q6 4 0 7M19 15q3 1 3 6',
chat:'M21 11a9 8 0 0 1-12 8L3 21l1-6a9 8 0 1 1 17-4Z',
date:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M7 3V7M17 3V7M3 10H21M8 15l3 3 5-5',
arrow:'M5 12H19M12 5L19 12L12 19',up:'M5 19L19 5M6 5H19V18',plus:'M5 12H19M12 5V19',x:'M5 5L19 19M5 19L19 5',check:'M4 12L10 18L20 6',
sun:'M12 7a5 5 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
moon:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',
bell:'M3 17Q6 15 6 10A6 6 0 0 1 18 10Q18 15 21 17ZM10 20q2 3 4 0',
wallet:'M19 8V4L5 6Q3 6 3 9V18Q3 20 5 20H21V9H4M21 13H16V16H21',
heart:'M12 20L4 12C-2 5 7 0 12 7C17 0 26 5 20 12Z',circle:'M21 12A9 9 0 1 1 15 3.5M9 11l3 3L21 5',
left:'M15 5L8 12L15 19',down:'M6 9L12 15L18 9',collapse:'M6 15L12 9L18 15',right:'M9 5L16 12L9 19',sound:'M3 10H7L12 5V19L7 14H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
trash:'M3 6H21M9 3H15M6 6L7 21H17L18 6M10 10V17M14 10V17',download:'M12 3V15M6 9L12 15L18 9M3 16V21H21V16',
water:'M12 2Q4 12 5 15a7 7 0 0 0 14 0Q20 12 12 2Z',clock:'M12 3a9 9 0 1 0 .1 0M12 7v5l3 2',book:'M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q18 3 12 6V20',
spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM19 2V8M16 5H22',
edit:'M4 16L17 3L21 7L8 20L3 21Z',pause:'M8 5V19M16 5V19',send:'M12 20V4M5 11L12 4L19 11'}
Object.assign(paths,SOL_ICONS)
function icon(i,w=20){return '<svg class="ic" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'}
const names='Vivi Nico Lume Zuri Pipa Sol Juno'.split(' '),roles=['Saúde e bem-estar','Finanças','Produtividade','Negócios','Estudos','Lazer','Coordenação'],colors=['#d6f7e9','#dceaff','#ffe3cf','#eee3ff','#ffdfef','#fff0cb','#e6e0ff'],order=[6,0,1,2,4,5,3]
const greetings=['Como você está se sentindo? Vamos começar com algo leve.','Vamos olhar os números juntos?','Vamos tirar uma coisa da frente?','Qual ideia você quer testar?','O que desperta sua curiosidade hoje?','Bora abrir espaço pra diversão?','Sou Juno. Conte seu objetivo e eu reúno a equipe.']
function face(i,w=40){return '<span class="face f'+i+'" style="width:'+w+'px;--i:'+i+';--t:'+(2.1+.24*i)+'s" aria-hidden="true">'+faces[i]+'</span>'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function btn(action,v,content,cls='',title=''){return '<button type="button" data-act="'+action+'" data-v="'+v+'" class="'+cls+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+content+'</button>'}
const pad=n=>String(n).padStart(2,'0')
function day(d=new Date(),n=0){let a=new Date(d);a.setDate(a.getDate()+n);return a.getFullYear()+'-'+pad(a.getMonth()+1)+'-'+pad(a.getDate())}
const shift=(s,n)=>day(s+'T12:00',n),fmt=(s,options)=>new Date(s+'T12:00').toLocaleDateString('pt-BR',options),money=n=>state.hideMoney?'R$ ••••':((n||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:n%100?2:0})
// Preserve the original installation and all existing offline data.
const key='junto.app.v1'
let date=day(),view=0,install,toastTimer,play=new Audio(),talk=-1,midnight=date
function fresh(name=''){return {name,seed:false,tasks:[],habits:[],money:[],logs:{},dark:false,quiet:false}}
function seed(){
 const s=fresh('Alex');s.seed=true
 s.tasks=['Revisar prioridades','Responder e-mails','Reunião de projeto','Praticar inglês','Caminhar no parque'].map((name,i)=>({name,date,time:['08:00','09:30','11:00','15:00','18:00'][i],agent:[2,2,2,4,0][i],done:i<2}))
 s.habits=['Beber água','Ler 10 páginas','Meditar','Dormir cedo'].map((name,i)=>({name,days:[2,3,1,4,2,4,3].flatMap((v,k)=>i<v?[shift(date,k-6)]:[])}))
 s.money=[320000,-42300,54000,-67000,88000,-50000,11000].map((amount,k)=>({name:['Salário','Mercado','Projeto','Aluguel','Freelance','Cartão','Reembolso'][k],date:shift(date,k-6),amount}))
 s.diary={[date]:{sleep:7.25,water:1250,mood:3,move:25,sample:true}}
 s.goals=[{id:'demo-reserva',name:'Reserva de emergência',agent:1,target:3000,current:1200,step:100,unit:'money',sample:true}]
 s.outings=[{id:'demo-passeio',name:'Sábado no parque',date:shift(date,2),limit:15000,people:3,members:[s.name,'Ana','Bia'],sample:true}]
 s.tasks.push({name:'Piquenique',date:shift(date,2),agent:5,time:'10:00',place:'Parque Ibirapuera',cost:7500,trip:'demo-passeio',done:false})
 s.deals=[{id:'demo-negocio',name:'Projeto de identidade visual',amount:250000,stage:1,next:shift(date,1),time:'14:30',sample:true}]
 s.tasks.push({name:'Retorno · Projeto de identidade visual',agent:3,time:'14:30',date:shift(date,1),deal:'demo-negocio',done:false})
 for(const x of [...s.tasks,...s.habits,...s.money])x.sample=true
 return s
}
let state=JSON.parse(localStorage.getItem(key)||'null')||seed()
// Cada conversa guarda as últimas 300 mensagens; as mais antigas saem para o salvamento continuar leve.
function trimLogs(){for(const k in state.logs||{}){const l=state.logs[k];if(Array.isArray(l)&&l.length>300)l.splice(0,l.length-300)}}
// Fuso do aparelho: o servidor usa para mandar cada aviso na hora certa de quem viaja ou mora fora.
const ZONE=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{return ''}})()
function save(){if(ZONE&&state.profile)state.profile.tz=ZONE;Goals.sync();syncHabits();trimLogs();if(user){pending=true;flush();return true}try{localStorage.setItem(key,JSON.stringify(state))}catch{note('Armazenamento cheio. Não foi possível salvar.');return false}return true}
function note(msg,undo=null,status="info",effect=''){let t=$('#toast');(dlg.open?dlg:document.body).append(t)
 // Aviso no topo: ícone de ok, ou de atenção quando algo não deu certo.
 const bad=status==='error'
 t.className=bad?'bad':msg.includes('outro aparelho')?'synced':'';t.innerHTML=(msg.startsWith('Tudo feito')?face(6,30):'<span class="ticon">'+(bad?'!':status==='info'&&!undo?'i':'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>')+'</span>')+'<span class="tmsg"></span>';t.querySelector('.tmsg').textContent=msg
 if(typeof undo==='function'){
  const owner=state,b=document.createElement('button')
  b.textContent='Desfazer'
  b.onclick=()=>{if(state===owner){t.classList.remove('on');undo()}}
  t.append(b);t.classList.add('canUndo')
 }
 if(effect==='check'&&!bad){
  t.classList.add('taskNotice')
  t.insertAdjacentHTML('afterbegin',face(2,38))
 }
 if(effect&&!bad){
  const mark=t.querySelector('.ticon')
  if(mark){mark.classList.add('mark-'+effect);mark.innerHTML=icon(effect,16)}
 }
 void t.offsetWidth;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),undo?7000:2800)}
function warn(msg){note(msg,null,'error')}
const tasks=(d=date)=>state.tasks.filter(x=>x.date===d).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))
// O banco data compras de fim de semana e feriado no próximo dia útil, mas elas já saíram da conta.
// O que veio do extrato com data dos próximos dias conta no saldo de hoje, igual ao app do banco.
const paidOn=x=>x.imp&&x.date>day()&&x.date<=shift(day(),5)?day():x.date
const balance=d=>state.money.reduce((s,x)=>s+(paidOn(x)<=d?x.amount:0),0)
const habits=d=>state.habits.filter(x=>dueOn(x,d)&&x.days.includes(d)).length
// Hábitos com dias da semana: só contam nos dias em que estão marcados (sem dias = todo dia).
const dueOn=(x,d)=>!x.freq?.length||x.freq.includes(new Date(d+'T12:00').getDay())
const dueCount=d=>state.habits.filter(x=>dueOn(x,d)).length
const WEEK=['D','S','T','Q','Q','S','S'],WEEKN=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
const UNITS={vezes:'vezes',min:'min',copos:'copos',ml:'ml',paginas:'páginas',km:'km',h:'h'}
// Hábitos ligados aos registros: "Beber 2 litros de água" se marca sozinho quando a água do dia chega lá,
// "Dormir 8 horas" com o sono registrado, "Caminhar 30 min" com o movimento. Quem marca à mão continua marcando.
const NUMW={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,doze:12,meia:.5}
function habitLink(x){
 const n=(x.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const num=re=>{const m=n.match(re);if(!m)return null;const v=m[1].replace(',','.');return NUMW[v]??(+v||null)}
 const word='(\\d+(?:[.,]\\d+)?|'+Object.keys(NUMW).join('|')+')'
 const unit=x.unit,t=+x.target||0
 if(/agua/.test(n)||(/beb/.test(n)&&/litro|copo|ml/.test(n))||unit==='copos'||unit==='ml'){
  // Meta definida no hábito > número escrito no nome > meta de água da pessoa (tour da Vivi).
  let ml=unit==='ml'&&t?t:unit==='copos'&&t?t*(typeof Tracker!=='undefined'?Tracker.cup():250):null
  if(!ml){const l=num(new RegExp(word+'\\s*(?:l\\b|litro)'));const m=num(new RegExp(word+'\\s*ml'));const c=num(new RegExp(word+'\\s*copo'))
   ml=l?l*1000:m||(c?c*(typeof Tracker!=='undefined'?Tracker.cup():250):null)}
  if(!ml)ml=state.profile?.health?.goal||2000
  return {kind:'water',goal:ml}
 }
 if(/dorm|sono/.test(n)){const h=(unit==='h'&&t)||num(new RegExp(word+'\\s*(?:h\\b|hora)'))||8;return {kind:'sleep',goal:h}}
 if(/caminh|corr|exercic|trein|pedal|nad|alongar|yoga|academia|movimento/.test(n)){const m=(unit==='min'&&t)||(unit==='h'&&t*60)||num(new RegExp(word+'\\s*min'))||(num(new RegExp(word+'\\s*(?:h\\b|hora)'))||0)*60;return m?{kind:'move',goal:m}:null}
 return null
}
function habitProgress(x,d){const l=habitLink(x);if(!l)return null;const e=state.diary?.[d]||{},v=l.kind==='water'?e.water||0:l.kind==='sleep'?e.sleep||0:e.move||0;return {...l,value:v,met:v>=l.goal}}
function syncHabits(){
 const today=day()
 for(const x of state.habits||[]){
  if(!habitLink(x))continue
  for(let k=0;k<7;k++){const d=shift(today,-k),p=habitProgress(x,d);if(!p)continue
   x.auto??=[];const has=x.days.includes(d),auto=x.auto.includes(d)
   if(p.met&&!has){x.days.push(d);x.auto.push(d)}
   else if(!p.met&&has&&auto){x.days=x.days.filter(s=>s!==d);x.auto=x.auto.filter(s=>s!==d)}
  }
  if(x.auto?.length>30)x.auto=x.auto.slice(-30)
 }
}
function progressLabel(p){if(!p)return '';return p.kind==='water'?(p.value/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' de '+(p.goal/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' L':p.kind==='sleep'?(typeof Tracker!=='undefined'&&p.value?Tracker.dur(p.value):'0 h')+' de '+p.goal+' h':p.value+' de '+p.goal+' min'}
function habitMeta(x){const f=!x.freq?.length||x.freq.length===7?'Todo dia':x.freq.length===5&&!x.freq.includes(0)&&!x.freq.includes(6)?'Seg a sex':x.freq.slice().sort().map(i=>WEEKN[i]).join(', ')
 return [f,x.time,x.target?localNum(x.target)+' '+(x.unit==='vezes'&&x.target===1?'vez':UNITS[x.unit]||x.unit||''):''].filter(Boolean).join(' · ')}
// As 3 áreas mais abertas (no começo: Finanças, Saúde e Estudos).
function topAreas(){const u=state.usage||{},base=[1,0,4,2,5,3,6];return base.slice().sort((x,y)=>(u[y]||0)-(u[x]||0)||base.indexOf(x)-base.indexOf(y))}
function toggleHero(){
 const old=main.querySelector('.hero')
 if(!old||old.parentElement!==main)return
 const from=old.getBoundingClientRect(),color=getComputedStyle(old).backgroundColor
 const parts=['h1','.date','.primary','.briefBtn','.heroToggle']
 const positions=parts.map(sel=>old.querySelector(sel).getBoundingClientRect())
 const pile=old.querySelector('.pile'),pileBox=pile?.getBoundingClientRect()
 const caption=old.querySelector('p'),captionBox=caption?.getBoundingClientRect()
 state.heroCompact=!state.heroCompact;save()
 old.insertAdjacentHTML('afterend',hero())
 const next=old.nextElementSibling
 old.remove()
 next.querySelector('.heroToggle').focus({preventScroll:true})
 if(Motion.reduced())return
 const to=next.getBoundingClientRect(),options={duration:540,easing:'cubic-bezier(.28,.04,.12,1)'}
 // Os textos viajam entre as duas composições e a altura move o restante da página.
 const layout=document.createElement('div')
 layout.style.cssText='position:relative;overflow:hidden;overflow-anchor:none'
 next.before(layout);layout.append(next)
 const motion=layout.animate([{height:from.height+'px'},{height:to.height+'px'}],options)
 next.style.height=to.height+'px'
 next.style.overflow='visible'
 layout.style.borderRadius=getComputedStyle(next).borderRadius
 layout.animate([{backgroundColor:color},{backgroundColor:getComputedStyle(next).backgroundColor}],options)
 next.animate([{backgroundColor:'transparent'},{backgroundColor:'transparent'}],options)
 parts.forEach((sel,i)=>{
  const el=next.querySelector(sel),r=el.getBoundingClientRect(),a=positions[i]
  const x=a.left+a.width/2-r.left-r.width/2,y=a.top+a.height/2-r.top-r.height/2
  el.animate([{translate:x+'px '+y+'px',scale:String(a.height/r.height)},{translate:'0px 0px',scale:'1'}],options)
 })
 if(caption){
  Object.assign(caption.style,{position:'absolute',left:captionBox.left-from.left+'px',top:captionBox.top-from.top+'px',width:captionBox.width+'px',margin:'0',pointerEvents:'none'})
  caption.style.textAlign=innerWidth<=800?'center':'left'
  next.append(caption)
  caption.animate([{opacity:1},{opacity:0,translate:'0 -8px'}],{duration:145,fill:'forwards'})
 }else next.querySelector('p').animate([{opacity:0},{opacity:1}],{duration:240,delay:190,fill:'backwards'})
 if(pile){
  layout.append(pile);pile.inert=true
  Object.assign(pile.style,{position:'absolute',left:pileBox.left-from.left+'px',top:pileBox.top-from.top+'px',width:pileBox.width+'px',height:pileBox.height+'px',margin:'0'})
 }
 const cast=pile||next.querySelector('.pile')
 cast.animate([{translate:'0 0',opacity:1,scale:'1'},{translate:'0 28%',opacity:0,scale:'.87'}],{duration:pile?315:440,delay:pile?0:85,fill:'both',direction:pile?'normal':'reverse',easing:'ease-in-out'})
 motion.onfinish=()=>{
  if(!layout.isConnected)return
  caption?.remove()
  next.style.height=next.style.overflow=''
  if(!pile)cast.getAnimations().forEach(a=>a.cancel())
  const focused=next.contains(document.activeElement)
  layout.replaceWith(next)
  if(focused)next.querySelector('.heroToggle').focus({preventScroll:true})
 }
}
function hero(){
 const pos=[[3,35,1,30,9],[6,10,24,32,-13],[0,61,15,31,12],[2,0,56,29,-10],[1,23,49,31,6],[4,48,55,28,-6],[5,71,53,28,9]]
 if(state.heroCompact)return '<section class="hero slim"><div><div class="date">'+icon('date',15)+fmt(day(),{weekday:'long',day:'numeric',month:'long'})+'</div><h1>Olá, '+esc(state.name)+'!</h1></div><div class="heroActions">'+btn('chat',6,icon('chat',18)+'Juno','primary')+btn('summary',0,'Resumo','briefBtn briefLabel','Meu resumo')+btn('heroToggle',0,icon('down',18),'round heroToggle','Expandir topo')+'</div></section>'
 return '<section class="hero">'+btn('heroToggle',0,icon('collapse',18),'round heroToggle','Compactar topo')+'<div class="intro"><div class="date">'+icon('date',17)+fmt(day(),{weekday:'long',day:'numeric',month:'long'})+'</div><h1>Olá, '+esc(state.name)+'!</h1><p>Como sua equipe pode ajudar hoje?</p>'+'<div class="heroActions">'+btn('chat',6,icon('chat',18)+'Falar com Juno','primary')+btn('summary',0,icon('spark',18)+'Meu resumo','briefBtn')+'</div>'+'</div><div class="pile"><svg viewBox="0 0 500 270" class="deco"><path d="M42 52Q44 76 62 77Q43 79 42 102Q40 79 22 77Q40 76 42 52M455 14Q457 32 470 33Q457 35 455 53Q453 35 440 33Q453 32 455 14"/><path d="M142 52L126 33M160 39L153 18M126 69L105 62" fill="none" stroke="#18181c" stroke-width="5" stroke-linecap="round"/></svg>'+pos.map(([i,x,y,w,r])=>'<button aria-label="Conversar com '+names[i]+'" data-act="chat" data-v="'+i+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;--r:'+r+'deg">'+face(i)+'</button>').join('')+'</div></section>'
}
function planner(){
 const index=(new Date(date+'T12:00').getDay()+6)%7,first=shift(date,-index)
 const days=Array.from({length:7},(_,i)=>{
  const d=shift(first,i),selected=d===date
  const weekday=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]
  const has=state.tasks.some(x=>x.date===d&&!x.done)
  return btn('jump',d,'<span>'+weekday+'</span><b>'+Number(d.slice(-2))+'</b><i></i>','weekday'+(selected?' current':'')+(has?' planned':'')+(d===day()?' today':''),fmt(d,{dateStyle:'full'})).replace('<button ','<button aria-pressed="'+selected+'" ')
 }).join('')
 const a=tasks(),total=a.length+dueCount(date),done=a.filter(x=>x.done).length+habits(date)
 const pct=total?Math.round(100*done/total):0
 const msg=total?(done===total?'Tudo feito!':done+' de '+total+' concluídos'):'Dia livre'
 const summary=total?'Tarefas '+a.filter(x=>x.done).length+'/'+a.length+' · Hábitos '+habits(date)+'/'+dueCount(date):'Tarefas e hábitos'
 const sub=total?'<div class="track"><i style="width:'+pct+'%"></i></div>':'<span>Planeje sua primeira atividade.</span>'
 return '<div class="planner"><div class="week card"><div class="between">'+btn('shift',-7,icon('left',18),'round','Semana anterior')+btn('date',0,fmt(date,{month:'long',year:'numeric'}),'month')+btn('shift',7,icon('right',18),'round','Próxima semana')+'</div><div class="weekdays" style="--day-index:'+index+'">'+days+'</div></div>'+
 '<div class="planSummary">'+face(2,78)+'<div><small>'+summary+'</small><strong>'+msg+'</strong>'+sub+'</div>'+btn('editT',-1,icon('plus',23),'round','Nova tarefa')+'</div></div>'
}
function stats(highlight,layout){
 if(view===3)return planner()
 const a=tasks(),n=a.filter(x=>x.done).length,h=dueCount(date),k=habits(date)
 const week=Array.from({length:7},(_,j)=>shift(date,j-6)),vals=week.map(balance)
 const low=Math.min(...vals),range=Math.max(...vals)-low
 const path='M'+vals.map((v,i)=>i*20+','+(range?52-44*(v-low)/range:31)).join(' L')
 const cash=money(vals[6])
 const empty=[!a.length,!h,!state.money.some(x=>x.date<=date)]
 const pct=a.length?Math.round(n/a.length*100):0
 const bars=week.map((d,j)=>{
  const count=habits(d)
  return '<span><i style="--j:'+j+';height:'+Math.round(count*100/Math.max(1,dueCount(d)))+'%"></i><small>'+['D','S','T','Q','Q','S','S'][new Date(d+'T12:00').getDay()]+'</small></span>'
 }).join('')
 const plots=[
  '<span class="dial"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" stroke-dasharray="'+(pct*2.702)+' 271" opacity="'+(n?1:0)+'"/></svg>'+face(2,63)+'</span>',
  '<span class="columns" role="img" aria-label="Hábitos nos últimos sete dias: '+week.map(habits).join(', ')+'">'+bars+'</span>',
  '<svg class="trend" viewBox="-5 0 130 70" aria-label="Saldo nos últimos sete dias"><defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="balanceFill"><stop stop-color="#347dff" stop-opacity=".35"/><stop offset="1" stop-color="#347dff" stop-opacity="0"/></linearGradient></defs><path d="'+path+' L120 70H0Z" fill="url(#balanceFill)"/><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="120" cy="'+(range?52-44*(vals[6]-low)/range:31)+'" r="4" fill="currentColor"/></svg>'
 ]
 const pending=a.find(x=>!x.done),nextHabit=state.habits.find(x=>dueOn(x,date)&&!x.days.includes(date))
 const info=[highlight?pct+'% das tarefas concluídas':pending?((pending.time?pending.time+' · ':'')+pending.name):'Tudo feito!',nextHabit?nextHabit.name:'Hábitos em dia!',range?'Últimos 7 dias':'Sem variação em 7 dias']
 const values=[n+' <small>de '+a.length+'</small>',k+' <small>de '+h+'</small>',cash]
 const base=['Tarefas','Hábitos',date>day()?'Saldo previsto':'Saldo'].map((s,i)=>{
  const add=['editT','editH','editM'][i],id=[2,0,1][i]
  const title='<span class="metricLabel">'+icon(['circle','heart','wallet'][i],21)+s+'</span>'
  const scene='<span class="artwork" aria-hidden="true">'+face(id,87)+icon(['clock','heart','wallet'][i],25)+icon('spark',24)+'</span>'
  // No saldo, o Nico no lugar do gráfico.
  const visual=empty[i]||i===2?scene:plots[i]
  const body=empty[i]?'<strong>'+['Organize seu dia','Crie uma rotina','Cuide das contas'][i]+'</strong>':
    '<strong class="'+(i===2&&cash.length>10?'longSum':'')+'">'+values[i]+'</strong><span class="hint">'+esc(info[i])+'</span>'
  const primary=btn(empty[i]?add:'stat',empty[i]?-1:i,'<span class="measure">'+title+body+'</span>'+visual,'overview')
  const foot=empty[i]?btn(add,-1,icon('plus',17)+['Nova tarefa','Novo hábito','Novo lançamento'][i],'newItem'):
    '<div class="controls">'+btn('stat',i,['Ver rotina','Ver hábitos','Ver extrato'][i]+icon('arrow',17),'detail')+btn(add,-1,icon('plus',19),'quick',['Nova tarefa','Novo hábito','Novo lançamento'][i])+'</div>'
  return '<section class="metric s'+i+(empty[i]?' vacant':'')+'" style="--seq:'+i+'">'+primary+foot+'</section>'
 })
 // No Início a pessoa escolhe os cartões e a ordem (Personalizar início).
 if(view!==0||typeof Home==='undefined')return '<div class="stats">'+base.join('')+'</div>'
 const map={tasks:base[0],habits:base[1],money:base[2]}
 if(layout)return layout.order.filter(k=>layout.on.includes(k)).map(k=>Home.widget(k,map[k]??Home.card(k),layout)).join('')
 return '<div class="stats home" data-day="'+esc(date)+'">'+Home.order().map(k=>Home.widget(k,map[k]??Home.card(k))).join('')+'</div>'+btn('homeEdit',0,icon('gear',16)+'Personalizar início','link wide homeEdit')
}
function dropItem(v){
 const [k,n,series]=v.split(','),undo=checkpoint(),x=state[k]?.[n];if(!x)return
 if(x.series&&!series&&!x.done)spawnNext(x)
 state[k]=state[k].filter(t=>{
  if(t!==x&&!(series&&x.series&&t.series===x.series&&t.date>=x.date))return true
  if(k==='tasks')Desk.unlink(t)
  return false
 })
 const money=k==='money'&&dlg.open&&!dlg.classList.contains('formSheet')
 if(!save())return
 dlg.close();render(false);if(money)finance();note('Excluído',undo)
}
function heading(title,action,v,label){return '<div class="between"><h2>'+title+'</h2>'+btn(action,v,icon('plus',17)+label,'link')+'</div>'}
function rows(h=false,short=false,when=date){
 let a=h?state.habits.filter(x=>dueOn(x,when)):tasks()
 if(short){let pending=0;a=a.filter(x=>x.done||++pending<=3)}
 if(!a.length)return '<p class="empty">'+(short&&tasks().length?'Tudo feito por aqui!':h?'Adicione seu primeiro hábito.':'Nenhuma tarefa para este dia.')+'</p>'
 return a.map((x,j)=>{
 let id=h?state.habits.indexOf(x):state.tasks.indexOf(x),done=h?x.days.includes(when):x.done
 const swipe=btn('delete',(h?'habits':'tasks')+','+id,icon('trash',21)+'Excluir','swipeDanger','Excluir '+x.name)
 return '<div class="swipeTrack"><div class="row '+(done?'done':'')+'" style="--j:'+j+'">'+btn(h?'habit':'task',id,icon('check',16),'check',done?'Desmarcar '+x.name:'Concluir '+x.name)+btn(h?'editH':'editT',id,(!h&&(x.priority||x.prio)?'<i class="prioDot" aria-label="Prioridade alta"></i>':'')+esc(x.name)+(!h&&(x.place||x.subs||x.repeat)?'<em class="rowPlace">'+esc([x.subs?x.subs.filter(s=>s.done).length+'/'+x.subs.length+' itens':'',x.repeat?'↻ '+REPEAT[x.repeat]:'',x.place||''].filter(Boolean).join(' · '))+'</em>':'')+(h&&habitLink(x)?'<em class="rowPlace">'+esc(progressLabel(habitProgress(x,when)))+'</em>':h&&(x.freq||x.time||x.target)?'<em class="rowPlace">'+esc(habitMeta(x)+(x.target?'':' · '+habitDetail(x,when)).replace(/ · $/,''))+'</em>':''),'rowTitle')+(h?'<span class="days">'+Array.from({length:7},(_,k)=>'<i class="'+(x.days.includes(shift(when,k-6))?'hit':'')+'"></i>').join('')+'</span>':'<small>'+esc(x.time||'')+'</small>'+face(x.agent??2,34))+'</div>'+swipe+'</div>'+rowExtras(x,h,id,when)
 }).join('')
}
// No Início as tarefas e os hábitos aparecem sempre, mesmo vazios: é por aqui que a conta nova começa.
function agenda(short){return '<div class="panels dayLists"><section class="card list">'+heading(short?'Tarefas do dia':'Tarefas','editT',-1,'Tarefa')+rows(false,short)+(short&&tasks().filter(x=>!x.done).length>3?btn('stat',0,'Ver rotina completa'+icon('right',16),'link wide'):'')+'</section>'+(typeof Shared!=='undefined'?Shared.section(date,short):'')+habitCard(date)+'</div>'}
function habitCard(when){return '<section class="card list" id="habits" data-habit-day="'+when+'">'+heading('Meus hábitos','editH',-1,'Hábito')+rows(true,false,when)+'</section>'}
function dateNav(){return '<div class="between day"><h2>'+(view===0?'Meu dia'+btn('homeEdit',0,icon('gear',17),'editGrid','Personalizar início'):'Minha rotina')+'</h2><div class="dates">'+btn('shift',-1,icon('left',16),'','Dia anterior')+btn('date',0,icon('date',17)+'<span class="dateText">'+(date===day()?'Hoje':fmt(date,{day:'numeric',month:'short'}))+'</span>')+btn('shift',1,icon('right',16),'','Próximo dia')+'</div></div>'}
function team(logs=false){
 if(!logs)return Desk.teamPage()
 const ids=[...order].sort((a,b)=>(state.logs[b]?.at(-1)?.ts||0)-(state.logs[a]?.at(-1)?.ts||0))
 return '<section class="inbox"><div class="teamTitle"><h1>Equipe</h1></div><div class="logs card">'+ids.map((i,k)=>{
  const last=state.logs[i]?.at(-1)
  const stamp=last?.ts?new Date(last.ts):null
  const time=stamp?(day(stamp)===day()?stamp.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):fmt(day(stamp),{day:'numeric',month:'short'})):''
  const text=(last&&last.agent!==i?(last.agent===-1?'Você':names[last.agent])+ ' · ':'')+(last?.text||Desk.modules[i]?.summary()||roles[i])
  const label=k===0||!!last!==!!state.logs[ids[k-1]]?.length?'<h2 class="threadLabel">'+(last?'Recentes':'Começar conversa')+'</h2>':''
  return label+btn('chat',i,'<span class="portrait ag'+i+'">'+face(i,43)+'</span><span class="preview"><span class="between"><b>'+names[i]+'<i>'+Desk.titles[i]+'</i></b><time>'+esc(time)+'</time></span><small>'+esc(text)+'</small></span>'+icon('right',17),'thread')
 }).join('')+'</div></section>'
}
// Mantém os botões montados para preservar a posição do indicador entre telas.
function syncTabs(){
 const nav=$('nav')
 if(!nav.children.length){
  nav.setAttribute('aria-label','Navegação principal')
  nav.innerHTML=[[0,'Início'],[1,'Equipe'],[4,'Family'],[5,'Business'],[3,'Rotina']].map(([v,s])=>btn('go',v,Motion.tabIcon(v)+s)).join('')
 }
 const last=nav.querySelector('.selected')
 const nested=Desk.index!==-1 || (view===4&&typeof Family!=='undefined'&&Family.group.inSection) || (view===5&&typeof Team!=='undefined'&&Team.group.inSection)
 for(const [j,b] of [...nav.children].entries()){
  const active=+b.dataset.v===view
  b.classList.toggle('selected',active)
  b.disabled=active&&!nested
  if(active){
   if(last!==b){
    nav.classList.toggle('reverse',j<Number(nav.style.getPropertyValue('--tab')))
    if(last&&!Motion.reduced()){
     const direction=nav.classList.contains('reverse')?-1:1
     b.querySelector('.tabArt')?.animate([
      {rotate:-9*direction+'deg',translate:-3*direction+'px 0'},
      {rotate:3*direction+'deg',translate:'0 -3px',offset:.4},
      {rotate:'0deg',translate:'0 0'}
     ],{duration:480,easing:'cubic-bezier(.22,.7,.24,1)'})
    }
    nav.style.setProperty('--tab',j)
   }
   b.setAttribute('aria-current','page')
  }else b.removeAttribute('aria-current')
 }
 nav.classList.toggle('noTab',!nav.querySelector('.selected'))
}
function switchTheme(source,dark){
 state.dark=dark
 save()
 Motion.paintTheme(source,()=>render(false))
}
function render(motion=true){Categorize.upgrade();syncHabits();if(typeof Checkout!=='undefined'&&Checkout.tick())save();
 Goals.sync()
 document.body.classList.toggle('dark',state.dark);document.body.classList.toggle('quiet',state.quiet)
 const systemTheme=state.dark?'dark':'light'
 if(document.documentElement.dataset.theme!==systemTheme)applySystemTheme(state.dark)
 try{if(localStorage.getItem('unyo.theme')!==systemTheme)localStorage.setItem('unyo.theme',systemTheme)}catch{}
 if(!$('#logo').children.length)$('#logo').innerHTML=face(6,42)+'<img alt="" src="logo.svg">'
 syncTabs()
 if(typeof Plans!=='undefined')Plans.applyTheme()
  $('#tools').innerHTML=btn('s-open',0,icon('search',22),'round','Buscar')+btn('theme',0,icon(state.dark?'sun':'moon',22),'round','Alternar tema')+btn('pending',0,icon('bell',22),'round','Notificações')+btn('profile',0,avatarHTML(),'avatar','Meu perfil')
 // Sem conta: só a tela de entrar ou criar conta (nada de dados de exemplo).
 const gated=!user&&!session&&!sessionStorage.guest
 document.body.classList.toggle('gated',gated)
 if(gated){Motion.homeArrival(null);main.innerHTML=gate();return}
 Inbox.refresh()
 const previousMeters=view===0?main.querySelector('.stats.home'):null
 const highlight=view===0?Home.upcoming():null
 const old=view===0&&!motion?$('.hero'):null
 const strips=Object.fromEntries(['.toolbox','.quickbar'].map(k=>[k,view===0&&main.querySelector(k)?.scrollLeft||0]))
 main.innerHTML=view===4?(typeof Family!=='undefined'?Family.page():''):view===5?(typeof Team!=='undefined'?Team.page():''):(view===1||view===2?team(view===2):(view===0?hero()+welcome()+'<div class="toolbox" role="group" aria-label="Áreas">'+topAreas().map(i=>i===3?btn('go',5,face(i,32)+'Business'):btn('area',i,face(i,32)+Desk.titles[i])).join('')+'</div>':'')+dateNav()+(view===0?Home.focus(new Date(),highlight):'')+overdueTasks()+stats(highlight)+agenda(view===0)+(view===3?btn('stat',2,icon('wallet')+'Ver finanças'+icon('right',16),'card financeLink'):''))+(!user&&state.seed?'<div class="foot">'+btn('examples',0,'Remover dados de exemplo')+'</div>':'')
 syncStatus()
 for(const k of ['.toolbox','.quickbar']){const el=main.querySelector(k);if(el&&strips[k])el.scrollLeft=strips[k];Motion.softEdges(el)}
 Motion.homeArrival(view)
 Motion.syncScene(main)
 Motion.goalChanges()
 if(previousMeters)Motion.updateMeters(previousMeters,main.querySelector('.stats.home'))
 if(typeof Family!=='undefined')Family.preload()
 if(typeof Team!=='undefined')Team.preload()
 if(old&&old.classList.contains("slim")===!!state.heroCompact&&old.querySelector("h1").textContent==="Olá, "+state.name+"!")$('.hero').replaceWith(old)
}
// Tela de quem ainda não entrou: criar conta ou entrar. O modo de exemplos fica só para testes automáticos (?exemplos=1).
const introductions=[
 ['Vivi','Vamos cuidar dos seus hábitos?','Registre água, sono e movimento.'],
 ['Nico','Quanto sobrou este mês?','Veja gastos, contas e metas em um só lugar.'],
 ['Lume','Qual é a prioridade de hoje?','Transforme uma tarefa em passos pequenos.'],
 ['Zuri','Vamos cuidar do negócio?','Acompanhe clientes e vendas no Business.'],
 ['Pipa','Bora revisar em cinco minutos?','Estude com perguntas e revisões.'],
 ['Sol','Qual é o próximo passeio?','Monte roteiros e divida a conta.'],
 ['Juno','Oi! Eu sou o Juno.','Eu ajudo você a organizar o dia.']
]
function gate(){
 return '<section class="gate"><div class="meet" style="--wash:'+colors[6]+'"><div class="greeting" aria-live="polite"><b>'+introductions[6][1]+'</b><span>'+introductions[6][2]+'</span></div>'+
  '<div class="cast">'+[3,4,2,6,0,1,5].map(i=>btn('meet',i,face(i,90),'','Conhecer '+names[i]).replace('<button ','<button aria-pressed="'+(i===6)+'" ')).join('')+'</div>'+
  '<span class="meetHint">'+icon('spark',16)+'Toque para conhecer a equipe</span></div>'+
  '<h1>Seu dia, em boa companhia.</h1><p>Sete assistentes para organizar sua rotina, suas finanças e seus planos.</p>'+
  btn('access','register','Criar minha conta'+icon('arrow',18),'primary wide')+btn('access','login','Já tenho conta','soft wide')+
  (new URLSearchParams(location.search).has('exemplos')?btn('guest',0,'Explorar com exemplos','link'):'')+'<small>Beta fechado · Cadastro com convite</small></section>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act=meet]')
 if(!b||b.ariaPressed==='true')return
 const i=+b.dataset.v,stage=b.closest('.meet'),voice=stage.querySelector('.greeting')
 stage.style.setProperty('--wash',colors[i])
 for(const el of stage.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b))
 voice.innerHTML='<b>'+(i===6?'':names[i]+' · ')+introductions[i][1]+'</b><span>'+introductions[i][2]+'</span>'
 if(!Motion.reduced())voice.animate([{scale:'.94',opacity:.55},{scale:'1',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'})
})
// Um mesmo cabeçalho para os registros, sem alterar login, chat ou checkout.
// As etapas mantêm um único formulário e só gravam no último passo.
function prepareSteps(form){
 const steps=[...form.querySelectorAll(':scope > fieldset[data-stage]')]
 const save=form.querySelector('.entrySave button.primary')
 if(steps.length<2||!save)return
 const end=save.textContent
 const head=document.createElement('div')
 head.className='formJourney'
 head.innerHTML='<button type="button" class="round" aria-label="Etapa anterior">'+icon('left',17)+'</button><span aria-live="polite" tabindex="-1"></span><i><b></b></i>'
 form.prepend(head)
 let index=0
 const show=next=>{
  const initial=next===index
  const direction=Math.sign(next-index)
  index=next
  steps.forEach((step,i)=>{step.hidden=i!==next;step.disabled=i>next})
  const current=steps[next]
  head.firstElementChild.hidden=!index
  head.querySelector('span').textContent=current.dataset.stage+' · '+(next+1)+' de '+steps.length
  head.querySelector('b').style.width=(next+1)*100/steps.length+'%'
  save.textContent=next===steps.length-1?end:'Continuar'
  if(initial)return
  dlg.scrollTop=0
  head.querySelector('span').focus({preventScroll:true})
  if(!Motion.reduced())current.animate([{opacity:.4,translate:direction*8+'px 0'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'})
 }
 head.firstElementChild.onclick=()=>{if(index)show(index-1)}
 form.addEventListener('submit',event=>{
  if(index===steps.length-1)return
  event.preventDefault()
  event.stopImmediatePropagation()
  const blank=[...steps[index].querySelectorAll('input[type=text][required]')].find(el=>!el.value.trim())
  if(blank){blank.focus();warn('Preencha este campo para continuar.');return}
  show(index+1)
 },true)
 show(0)
}
function prepareEntry(agent){
 const form=$('#inside form')
 if(!form||!names[agent])return
 const inside=$('#inside')
 inside.classList.add('entrySheet')
 $('#title').insertAdjacentHTML('beforebegin','<span class="entryIcon"></span>')
 paintEntry(agent)
 const saveButton=form.querySelector(':scope > button.primary.wide:not([type="button"])')
 if(saveButton){
  const footer=document.createElement('div')
  footer.className='entrySave'
  saveButton.before(footer)
  footer.append(saveButton)
  prepareSteps(form)
 }
}
function paintEntry(agent){
 const inside=$('#inside'),badge=inside.querySelector('.entryIcon')
 if(!badge||badge.dataset.agent===String(agent))return
 badge.dataset.agent=agent
 badge.setAttribute('role','img')
 badge.setAttribute('aria-label',names[agent])
 badge.innerHTML=face(agent,43)+icon('spark',16)
 inside.style.setProperty('--entryTint',colors[agent])
 inside.style.setProperty('--entryInk',['#06654f','#214fb2','#9b3811','#6132b4','#a62455','#835100','#5335a6'][agent])

}
function modal(title,html,submit,agent,panelClass=''){
 delete dlg.dataset.tour
 const backToProfile=dlg.open&&(dlg.classList.contains('profileSheet')||dlg.hasAttribute('data-from-profile'))&&title!=='Meu perfil'
 dlg.toggleAttribute('data-from-profile',backToProfile)
 const replacing=dlg.open
 $('#inside').classList.remove('entrySheet','viviSheet','pipaSheet','pReview','pLive','pQuiz','solSheet','sTrip','sPlay')
 play.pause();talk=-1;summaryDay=null;dlg.className=panelClass
 $('#inside').onchange=null;$('#inside').onclick=null
 $('#inside').innerHTML='<div class="between top">'+(backToProfile?btn('profile',0,icon('left',18),'round','Voltar ao perfil'):'')+'<h2 id="title">'+title+'</h2>'+btn('close',0,icon('x'),'round','Fechar')+'</div>'+html
 const form=$('#inside form')
 if(form&&submit)dlg.classList.add('formSheet')
 const marker=form?.dataset.entry??form?.querySelector(':scope > fieldset[data-stage][data-entry]')?.dataset.entry
 if(marker!==undefined)agent=Number(marker)
 if(agent==null&&submit&&form?.querySelector('[name="amount"],[name="price"]'))agent=1
 if(agent==null&&submit&&view===1&&Desk.index>=0&&!panelClass&&!form?.closest('.tour')&&!form?.matches('.compose'))agent=Desk.index
 prepareEntry(agent)
 if(form&&$('#inside').classList.contains('entrySheet'))FriendlyForms.enhance(form)
 // Janela aberta dentro de uma área usa a cor dela, igual aos formulários.
 const areaSheet=view===1&&Desk.index>=0&&main.querySelector('.workspace')
 dlg.classList.toggle('areaSheet',!!areaSheet)
 if(areaSheet)for(const k of ['--tone','--tint'])dlg.style.setProperty(k,getComputedStyle(areaSheet).getPropertyValue(k))
 Continuity.present(replacing)
 dlg.setAttribute('aria-labelledby','title')
 if(!dlg.open)dlg.showModal()
 // O teclado só abre quando a pessoa toca num campo.
 // (o navegador foca o primeiro botão ou campo; tiramos o foco para não abrir teclado nem mostrar contorno)
 if(dlg.contains(document.activeElement))document.activeElement.blur()
 dlg.scrollTop=0
 if(submit)$('#inside form').onsubmit=e=>{e.preventDefault();if(e.target.dataset.saving)return;const data=Object.fromEntries(new FormData(e.target))
  for(const el of e.target.querySelectorAll('[data-decimal]:enabled')){
   if(!el.value&&!el.required)continue
   const n=numberBR(el.value)
   if(n==null||el.min&&n<+el.min||el.max&&n>+el.max||el.step==='1'&&!Number.isInteger(n)){
    el.focus();return warn('Confira '+el.parentElement.textContent.trim()+'. Use vírgula para decimais.')
   }
   data[el.name]=String(n)
  }
  if(data.name!==undefined&&!data.name.trim()){e.target.elements.name.focus();return}Continuity.submit(e.target,submit(data))}
}
dlg.onclose=()=>{if(!dlg.open){dlg.removeAttribute('data-from-profile');play.pause();window.speechSynthesis?.cancel();talk=-1;summaryDay=null;document.body.append($('#toast'));rollover()}}
dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)Continuity.dismiss()}}
function pickerText(type,value){
 if(type==='time')return value||'Escolher'
 if(!value)return 'Selecionar data'
 const relative=value===day()?'Hoje':value===shift(day(),-1)?'Ontem':value===shift(day(),1)?'Amanhã':''
 return relative?relative+' · '+fmt(value,{day:'2-digit',month:'2-digit'}):fmt(value,{dateStyle:'short'})
}
function field(title,name,value='',type='text',extra=''){
 if(type==='number'&&extra.includes('inputmode="decimal"')){
  type='text';extra+=' data-decimal'
  if(value!=null)value=String(value).replace('.',',')
 }
 if(!extra.includes('data-brl')&&extra.includes('inputmode="decimal"')&&(/R\$|em reais/i.test(title)||
   (!extra.includes('data-decimal')&&['amount','price','cost','budget','monthly','balance'].includes(name))))extra+=' data-brl'
 const input='<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'>'
 const picker=type==='date'||type==='time'
 return '<label>'+title+(picker?'<span class="nativePicker">'+input+'<span aria-hidden="true"><span>'+esc(pickerText(type,value))+'</span>'+icon(type==='date'?'date':'clock',19)+'</span></span>':input)+'</label>'
}
for(const eventName of ['input','change'])document.addEventListener(eventName,e=>{
 const input=e.target
 if(input.matches('.nativePicker input'))input.nextElementSibling.firstElementChild.textContent=pickerText(input.type,input.value)
})
const submit=(s='Salvar')=>'<button class="primary wide">'+s+'</button>'
function update(msg,effect){if(save()){if(view!==1&&location.hash)Desk.leave();dlg.close();render(false);if(msg)note(msg,null,'info',effect)}}
// Detalhes da tarefa: repetir, aviso, prioridade e checklist.
const REPEAT={'':'Não repete',day:'Todo dia',weekdays:'Seg a sex',week:'Toda semana',month:'Todo mês'}
const REMIND={'':'Na hora',5:'5 min antes',10:'10 min antes',30:'30 min antes',60:'1 hora antes',1440:'1 dia antes',off:'Sem aviso'}
function taskFields(x){
 x=x||{};const subs=x.subs||[]
 return '<div class="two"><label>Repetir<select name="repeat">'+Object.entries(REPEAT).map(([k,v])=>'<option value="'+k+'"'+((x.repeat||'')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label>Aviso<select name="remind">'+Object.entries(REMIND).map(([k,v])=>'<option value="'+k+'"'+(String(x.remind??'')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
  '<div class="two">'+Desk.option('Prioridade','priority',['Normal','Importante','Urgente'],x.priority??(x.prio?2:0))+field('Minutos (opcional)','duration',x.duration||'','number','min="1" max="720" placeholder="Sem duração"')+'</div>'+
  '<fieldset class="subs"><legend>Checklist</legend><div class="sublist">'+subs.map((s,k)=>subRow(k,s)).join('')+'</div>'+btn('sub-add',0,icon('plus',16)+'Adicionar item','link')+'</fieldset>'
}
function subRow(k,s={}){return '<div class="subrow"><input type="checkbox" name="sd'+k+'"'+(s.done?' checked':'')+' aria-label="Feito"><input type="text" name="st'+k+'" value="'+esc(s.t||'')+'" maxlength="80" placeholder="Item"></div>'}
function taskExtras(d,obj){
 const subs=[];for(let k=0;k<40;k++){if(d['st'+k]===undefined)continue;const t=d['st'+k].trim();if(t)subs.push({t,done:!!d['sd'+k]})}
 return {repeat:d.repeat||undefined,remind:d.remind===''?undefined:d.remind==='off'?'off':+d.remind,prio:undefined,priority:+d.priority,duration:+d.duration||undefined,agent:taskAgent(d.name,obj),subs:subs.length?subs:undefined,series:d.repeat?(obj?.series||Date.now().toString(36)):undefined}
}
// Ao concluir uma tarefa que repete, a próxima já entra na rotina.
function nextDate(d,rule){const t=new Date(d+'T12:00');if(rule==='day')t.setDate(t.getDate()+1);else if(rule==='weekdays'){do t.setDate(t.getDate()+1);while([0,6].includes(t.getDay()))}else if(rule==='week')t.setDate(t.getDate()+7);else if(rule==='month'){const dd=t.getDate();t.setDate(1);t.setMonth(t.getMonth()+1);t.setDate(Math.min(dd,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()))}return t.toISOString().slice(0,10)}
function spawnNext(item){
 if(!item.repeat)return
 const nd=nextDate(item.date,item.repeat)
 if(state.tasks.some(t=>t.series===item.series&&t.date>=nd))return
 item.uid??=crypto.randomUUID()
 state.tasks.push({...item,uid:crypto.randomUUID(),generatedBy:item.uid,modified:false,recordId:undefined,date:nd,done:false,subs:item.subs?.map(s=>({t:s.t,done:false})),sample:false})
}
function habitFields(x={}){
 x=x||{};const freq=x.freq?.length?x.freq:[0,1,2,3,4,5,6]
 return '<fieldset class="weekpick"><legend>Em quais dias?</legend><div>'+WEEK.map((l,i)=>'<label class="wday"><input type="checkbox" name="f'+i+'"'+(freq.includes(i)?' checked':'')+'><span aria-label="'+WEEKN[i]+'">'+WEEKN[i]+'</span></label>').join('')+'</div>'+
  '<div class="flowchips quickdays">'+btn('wd-all',0,'Todo dia','chip')+btn('wd-week',0,'Seg a sex','chip')+btn('wd-end',0,'Fim de semana','chip')+'</div></fieldset>'+
  '<details class="moreTask"'+(x.name?' open':'')+'><summary><span>Mais opções<small>Horário, meta diária e assistente</small></span></summary><div class="two">'+field('Horário (opcional)','time',x.time||'','time')+'<label>Assistente<select name="agent">'+[0,1,2,4,5,3].map(i=>'<option value="'+i+'"'+((x.agent??0)===i?' selected':'')+'>'+names[i]+'</option>').join('')+'</select></label></div>'+
  '<div class="two">'+field('Meta por dia (opcional)','target',x.target||'','number','min="0" max="100000" step="any" inputmode="decimal" placeholder="Ex.: 30"')+'<label>Unidade<select name="unit">'+Object.entries(UNITS).map(([k,v])=>'<option value="'+k+'"'+((x.unit||'vezes')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
  '<label>Detalhes (opcional)<textarea name="notes" maxlength="500" rows="2" placeholder="Ex.: depois do café, no parque">'+esc(x.notes||'')+'</textarea></label>'+
  '<p class="fine">Com horário, o hábito também aparece nas notificações e na agenda do celular nos dias escolhidos.</p></details>'
}
function edit(kind,id,message,fromDay){
 const draft=message?.draft, origin=talk
 let h=kind==='habits',f=kind==='money',list=state[kind],obj=list[id],title=h?'hábito':f?'lançamento':'tarefa'
 if(f&&obj?.cardId)return Desk.run('cardPart',state.bills.findIndex(b=>b.id+':'+b.date.slice(0,7)===obj.ref))
 const initial=obj||draft
 const description=field(h?'O que quer praticar?':f?'O que foi?':'O que você precisa fazer?','name',initial?.name||'','text','required maxlength="64" placeholder="'+(h?'Ex.: Caminhar, ler, beber água':f?'Ex.: Mercado, aluguel, salário':'Ex.: Buscar a encomenda')+'"')
 const dateInput=field('Data','date',initial?.date||fromDay||date,'date','required min="1900-01-01" max="2200-12-31"')
 let fields
 if(f){
  const scope=!obj&&!draft&&typeof Family!=='undefined'?Family.scopeField():''
  const amount=initial?(Math.abs(initial.amount)/100).toFixed(2).replace('.',','):''
  const type='<fieldset class="moneyKind"><legend>Tipo</legend>'+['Despesa','Receita'].map((label,n)=>'<label><input type="radio" name="type" value="'+(n?1:-1)+'"'+(Number(initial?.amount>0)===n?' checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset>'
  fields='<label class="entryMoney">Valor<span><b aria-hidden="true">R$</b><input aria-label="Valor em reais" name="amount" data-brl value="'+amount+'" type="text" inputmode="decimal" placeholder="0,00" required maxlength="20"></span></label>'+
   type+description+dateInput+categoryField(initial?.category)+scope+
   (obj?'<label class="toggle"><input type="checkbox" name="rule"> Usar esta categoria sempre que aparecer “'+esc(ruleKey(obj.name)||obj.name)+'” (inclusive nos lançamentos antigos)</label>':'')
 }else if(h)fields=description+habitFields(initial)
 else fields=description+dateInput+field('Horário opcional','time',initial?.time||'','time')+(kind==='tasks'?'<details class="moreTask"'+(initial?' open':'')+'><summary><span>Mais opções<small>Repetição, aviso, prioridade e checklist</small></span></summary>'+taskFields(initial)+(obj?.trip?Desk.moneyField('Custo do grupo','cost',obj.cost||0):'')+field('Local (opcional)','place',initial?.place||'','text','maxlength="100" placeholder="Ex.: Terminal Cambuci"')+'<label>Detalhes (opcional)<textarea name="notes" maxlength="500" rows="3" placeholder="Ex.: Plataforma 3, levar o RG">'+esc(initial?.notes||'')+'</textarea></label></details>':'')
 modal((obj?'Editar ':h||f?'Novo ':'Nova ')+title,'<form data-entry="'+(f?1:h?0:2)+'">'+fields+submit(draft?'Confirmar e salvar':obj?'Salvar alterações':f?'Registrar lançamento':h?'Criar hábito':'Criar tarefa')+'</form>'+(draft?btn('chat',origin,'Voltar à conversa','link'):'')+(obj&&kind==='tasks'?btn('focusTask',id,'Focar 25 min','soft wide'):'')+(obj?btn('delete',kind+','+id,icon('trash')+'Excluir','danger'):''),
 d=>{
 const x={...obj,name:d.name.trim(),sample:false,modified:!!obj}
 if(h){x.days=obj?.days||[];const fq=[0,1,2,3,4,5,6].filter(i=>d['f'+i]);if(!fq.length)return note('Escolha pelo menos um dia da semana.')
  Object.assign(x,{freq:fq.length===7?undefined:fq,time:d.time||undefined,agent:+d.agent,target:+String(d.target||'').replace(',','.')||undefined,unit:d.target?d.unit:undefined,notes:(d.notes||'').trim()||undefined})}
 else{
  if(f){
   x.category=d.category||(Number(d.type)>0?incomeCategory(x.name):category(x.name))
   x.amount=Number(d.type)*amountOf(d.amount)
   if(!x.amount)return warn('Digite um valor positivo, como 24,90.')
   if(d.rule&&d.category){
    const k=ruleKey(x.name)
    if(k){
     const same=Categorize.key(x.name)
     Categorize.teach(x.name,d.category)
     for(const m of state.money)if(m!==obj&&(ruleKey(m.name)===k||same&&Categorize.key(m.name)===same)&&m.amount<0===x.amount<0)m.category=d.category
    }
   }
  }else Object.assign(x,{agent:obj?.agent??2,time:d.time,done:obj?.done||false},kind==='tasks'?{place:(d.place||'').trim()||undefined,notes:(d.notes||'').trim()||undefined,...taskExtras(d,obj)}:{})
  x.date=d.date
 }
 // Lançamento para a família ou para os dois (só em lançamentos novos).
 if(f&&!obj&&!draft&&d.scope&&d.scope!=='me'&&typeof Family!=='undefined'){Family.fromPersonal(x,d.scope);if(d.scope==='family'){if(dlg.open)dlg.close();render();return}}
 if(kind==='tasks'){
  if(x.project&&x.date>state.projects.find(p=>p.id===x.project)?.date)return note('Confira a data de entrega do projeto.')
  if(x.time&&x.duration&&+x.time.slice(0,2)*60+ +x.time.slice(3)+x.duration>1440)return note('O bloco precisa terminar no mesmo dia.')
  if(x.trip&&x.date<state.outings.find(p=>p.id===x.trip)?.date)return note('A parada não pode vir antes do roteiro.')
  if(x.time&&x.duration&&Desk.modules[2].busy(x.date,x.time,x.duration,obj)&&(!obj||x.time!==obj.time||x.date!==obj.date||x.duration!==obj.duration))return note('Já existe uma tarefa neste horário.')
  if(x.trip){
   if(numberBR(d.cost)==null)return warn('Confira o custo.')
   x.cost=amountOf(d.cost)
   const forecast=state.bills?.find(b=>b.id===x.forecast)
   if(forecast&&!state.money.some(y=>y.ref?.startsWith(x.forecast+':')))forecast.amount=Math.ceil(x.cost/state.outings.find(p=>p.id===x.trip).people)
  }
  Desk.syncLink(x)
 }
 if(!h)date=x.date
 if(obj)list[id]=x;else list.push(x)
 if(draft){
  const old=message.text
  message.text='Salvo · '+[x.name,f?money(x.amount):'',h?'Diariamente':fmt(x.date,{dateStyle:'short'}),x.time].filter(Boolean).join(' · ')
  Records.attach(message,x,draft)
  delete message.draft
  if(!save()){list.pop();message.text=old;message.draft=draft;return}
  date=x.date||day()
  render(false);chat(origin);note((user?'Salvando na conta…':'Salvo no dispositivo'))
  return
 }
 if(fromDay){
  if(!save()){list.pop();return}
  date=x.date||fromDay
  render(false);chat(6,date);return
 }
 update((user?'Salvando na conta…':'Salvo no dispositivo'),f?'wallet':'')
 if(f)finance()
 })
 if(kind==='tasks'){
  const form=$('#inside form'),input=form.elements.namedItem('name')
  const refresh=()=>{
   if(!form.isConnected)return
   const agent=form.currentTaskAgent()
   form.dataset.entry=agent
   paintEntry(agent)
  }
  let timer
  input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(refresh,230)})
  form.currentTaskAgent=()=>taskAgent(input.value,obj)
  input.addEventListener('change',refresh)
  refresh()
 }
 // Comentários só seus, embaixo da tarefa ou do hábito.
 if(obj&&(h||kind==='tasks')&&typeof Comments!=='undefined')Comments.attach(kind,id)
}
const prompts=[['Hoje eu comi ','Me lembre de tomar vitamina D às 8h','Monte um cardápio simples para hoje','Planejar consulta'],['Meu saldo','Quero juntar R$ 1.200 em 4 meses','Gastei 24,90 no almoço','Recebi 150 de um cliente','Economizar','Revisar gastos'],['Tarefas de hoje','Tarefa: ligar para Ana amanhã às 14h','Preciso de foco','Organizar o dia'],['Testar uma ideia','Quero vender mais'],['Tenho prova','Praticar inglês'],['Quero viajar','Quero relaxar'],['Tarefas de hoje','Quero juntar R$ 1.200 em 4 meses','Meu saldo','Tarefa: ligar para Ana amanhã às 14h','Hábito: ler 10 minutos','Gastei 24,90 no almoço','Planejar meu dia','Economizar','Quero viajar','Estudar']]
const ideas=['Caminhar por 15 minutos','Revisar os gastos desta semana','Focar por 25 minutos na prioridade do dia','Entrevistar um possível cliente','Revisar a última aula','Ouvir um álbum novo']
// Money only moves through the ledger. A savings plan creates dated tasks.
function savingsRequest(text){
 const match=text.match(/\b(?:juntar|guardar|economizar|poupar)\s+(?:r\$\s*)?([\d.,]+)\s*(?:reais\s+)?(?:em|nos pr[oó]ximos|dentro de)\s+(\d+|um|dois|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)\s+(?:m[eê]s|meses)\b/i)
 if(!match)return
 const months=Number(match[2])||'zero um dois tres quatro cinco seis sete oito nove dez onze doze'.split(' ').indexOf(match[2].toLowerCase().replace('ê','e'))
 const raw=match[1]
 if(!/^(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2})(?:,\d{1,2})?$/.test(raw)&&!/^\d{1,9}\.\d{1,2}$/.test(raw))
  return [{agent:1,text:'Confira o valor da meta. Tente “Quero juntar R$ 1.200 em 4 meses”.',local:true,ts:Date.now()}]
 const amount=Math.round(100*Number(raw.replace(/\.(?=\d{3}(?:\.|,|$))/g,'').replace(',','.')))
 if(!months||months>120||amount<months)
  return [{agent:1,text:'Escolha de 1 a 120 meses e pelo menos um centavo por mês.',local:true,ts:Date.now()}]
 const goal={amount,months}
 const share=Math.floor(amount/months)
 const message=months===1?'Separe '+money(amount)+' em uma única vez.':
  'Para juntar '+money(amount)+' em '+months+' meses, guarde '+(amount%months?'cerca de ':'')+money(share)+' por mês.'
 return [{agent:1,text:message,local:true,ts:Date.now()},
  {agent:2,text:'Escolha a primeira data e confira o plano antes de adicionar à rotina.',goal,local:true,ts:Date.now()}]
}
function payments(goal,first){
 const {amount,months}=goal
 const start=new Date(first+'T12:00')
 return Array.from({length:months},(_,i)=>{
  // Always anchor to the original day, even after February or a 30-day month.
  const d=new Date(start)
  d.setMonth(d.getMonth()+i+1,0)
  d.setDate(Math.min(start.getDate(),d.getDate()))
  const cents=Math.floor(amount/months)+(i<amount%months?1:0)
  return {date:day(d),cents,name:'Guardar '+money(cents)+' · '+(i+1)+' de '+months,agent:1,done:false,time:''}
 })
}
function previewGoal(){
 const origin=talk,last=LOG()[origin].at(-1),goal=last.goal
 if(!goal)return
 const label=goal.months===1?'Adicionar 1 tarefa':'Adicionar '+goal.months+' tarefas'
 modal('Plano de economia','<div class="goalBanner"><div><small>Meta em '+goal.months+(goal.months===1?' mês':' meses')+'</small><strong>'+money(goal.amount)+'</strong></div>'+face(1,79)+'</div>'+
  '<form>'+field('Primeira data','start',day(),'date','required min="'+day()+'" max="2190-12-31"')+
  '<div class="payments" aria-live="polite"></div><small class="planNote">Só serão criadas tarefas. Seu saldo continua igual.</small>'+
  submit(label)+'</form>'+btn('chat',origin,'Voltar à conversa','link wide'),d=>{
   if(!last.goal)return
   const items=payments(goal,d.start)
   if(items.some(item=>state.tasks.some(x=>x.name===item.name&&x.date===item.date)))
    return warn('Já existe uma tarefa igual nessa data. Confira a rotina.')
   const prior=last.text
   last.text='Plano de '+money(goal.amount)+' salvo na rotina. Início em '+fmt(items[0].date,{dateStyle:'short'})+'.'
   delete last.goal
   for(const x of items){delete x.cents;state.tasks.push(x)}
   if(!save()){state.tasks.splice(-items.length);last.goal=goal;last.text=prior;return}
   date=items[0].date
   dlg.close();go(3);note('Plano adicionado à rotina')
  })
 const input=$('[name=start]')
 input.oninput=()=>{
  $('.payments').innerHTML=input.validity.valid?payments(goal,input.value).map((x,i)=>
   '<div><span>'+(i+1)+'</span><time>'+fmt(x.date,{day:'numeric',month:'short',year:'numeric'})+'</time><b>'+money(x.cents)+'</b></div>').join(''):''
  $('.payments').scrollTop=0
 }
 input.oninput()
}

function interpret(message){
 const text=message.replace(/^(?:juno|nico|vivi|lume)[, ]+/i,'').replace(/[.!?]+$/,'').trim()
 const when=/\bdepois de amanh[ãa](?=\s|$)/i.test(text)?2:/\bamanh[ãa](?=\s|$)/i.test(text)?1:/\bontem\b/i.test(text)?-1:0
 const target=relativeDay(text)||day(new Date(),when)
 const answer=(agent,text,draft)=>[{agent,text,draft,local:true,ts:Date.now()}]
 const label=target===day()?'hoje':target===shift(day(),1)?'amanhã':fmt(target,{day:'numeric',month:'short'})
 if(/^(?:qual (?:é )?(?:o )?(?:meu )?|meu |ver )?saldo\b/i.test(text))
  return answer(1,'Saldo até '+label+' · '+money(balance(target)))
 if(/^(?:minhas |ver )?tarefas(?: de)?(?: hoje| amanhã| ontem)?$/i.test(text)){
  const pending=state.tasks.filter(x=>x.date===target&&!x.done)
  return answer(2,label+' · '+(pending.map(x=>[x.time,x.name].filter(Boolean).join(' ')).join(' • ')||'Nenhuma tarefa pendente.'))
 }
 const clean=s=>s.replace(weekdayPattern,' ').replace(/\b(?:hoje|ontem|(?:depois de )?amanh[ãa])(?=\s|$)/ig,'').trim().replace(/^(?:com|no|na|de|em|para|por)\s+/i,'').replace(/\s+/g,' ')
 // Avoid posting a credit purchase or business receipt directly to personal cash.
 const subject=Desk.plain(text)
 if(/^(gastei|paguei|recebi|ganhei|despesa|receita)\b/.test(subject)){
  if(/\b(credito|fatura|parcelad[oa]|cartao de credito)\b/.test(subject))return [{agent:1,tool:1,local:true,ts:Date.now(),text:'Confira o cartão e registre a compra ou o pagamento da fatura. Assim você evita lançar o mesmo valor duas vezes.'}]
  if(/\b(da empresa|pela empresa|no caixa da empresa)\b/.test(subject))return [{agent:3,tool:3,local:true,ts:Date.now(),text:'Vamos revisar essa movimentação no caixa da empresa, separado do seu saldo pessoal.'}]
 }
 const cost=text.match(/^(gastei|paguei|recebi|ganhei|despesa|receita)\s*:?\s*(?:r\$\s*)?([\d.,]+)(?:\s*reais)?(?:\s+(.+))?$/i)
 if(cost){
  const income=/^(recebi|ganhei|receita)$/i.test(cost[1])
  const type=income?'Receita':'Despesa'
  const raw=cost[2].replace(/\.(?=\d{3}(?:\.|,|$))/g,'')
  if(!/^\d{1,9}([,.]\d{1,2})?$/.test(raw)||!Number(raw.replace(',','.'))||/\d+\s*reais|r\$|\b(?:gastei|recebi|paguei)\b/i.test(cost[3]||''))return answer(1,'Envie um valor por vez, como “Gastei 24,90 no almoço”.')
  const amount=Math.round(Number(raw.replace(',','.'))*100)*(income?1:-1)
  const name=clean(cost[3]||'')||type
  return answer(1,[type,money(Math.abs(amount)),name===type?'':name,income?'':category(name),label].filter(Boolean).join(' · '),{kind:'money',name,amount,category:income?incomeCategory(name):category(name),date:target})
 }
 const habit=text.match(/^(?:(?:criar|adicionar|novo|crie)\s+(?:um )?)?h[áa]bito(?: de)?[: ]+(.+)$/i)||text.match(/^(?:quero )?(.+?) (?:todos os dias|todo dia|diariamente)$/i)
 if(habit){
  const name=habit[1].trim()
  return answer(0,'Hábito diário · '+name,{kind:'habits',name})
 }
 const task=text.match(/^(?:me lembre(?: de)?|lembrar de|(?:criar |nova |adicionar )?tarefa|agendar|agende)[: ]+(.+)$/i)
 if(task){
  const clock=task[1].match(/(?:^|\s)(?:[àa]s?\s+([01]?\d|2[0-3])(?:[h:](\d\d)?)?|([01]?\d|2[0-3])[h:](\d\d)?)(?=\s|$)/i)
  const time=clock?pad(clock[1]||clock[3])+':'+(clock[2]||clock[4]||'00'):''
  const name=clean(clock?task[1].replace(clock[0],' '):task[1])
  if(!name||time.slice(3)>'59')return answer(2,'Tente “Tarefa: ligar para Ana amanhã às 14h”.')
  return answer(taskAgent(name),[name,label,time].filter(Boolean).join(' · '),{kind:'tasks',name,date:target,time})
 }
}
function plan(text,i){
 let t=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let a=/viaj|viag|ferias/.test(t)?[[5,'Escolher dois destinos'],[1,'Comparar preços de transporte e hospedagem'],[2,'Reservar uma data para montar o roteiro']]:
 /prova|estud|ingles|aprender/.test(t)?[[4,t.includes('ingles')?'Praticar cinco frases em inglês':'Listar três dúvidas sobre a matéria'],[2,'Reservar 25 minutos para estudar'],[0,'Fazer uma pausa para alongar']]:
 /econom|gasto|dinheiro|poupar|finan/.test(t)?[[1,ideas[1]],[2,'Agendar uma revisão do orçamento'],[5,'Escolher um passeio gratuito']]:
 /ideia|negocio|vend|empresa/.test(t)?[[3,ideas[3]],[1,'Estimar o custo por venda'],[2,'Marcar um teste com um cliente']]:
 /sono|dormir|relax/.test(t)?[[0,'Desligar as telas meia hora antes de dormir'],[5,'Ouvir uma música tranquila']]:
 /exerc|saude|moviment|trein/.test(t)?[[0,ideas[0]],[2,'Separar um horário para se movimentar']]:
 [[2,ideas[2]],[0,'Reservar dez minutos de descanso'],[1,'Verificar as próximas contas a pagar']]
 return i===6?a:[a.find(([j])=>j===i)||[i,ideas[i]]]
}
// The daily view stays separate from messages so a pending draft survives tab changes.
let summaryDay=null
function summaryRequest(text){
 const s=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^juno[, ]+/,'').replace(/[?.!]+$/,'').trim()
 if(!/^(?:(?:me |pode |pode me )?(?:mostra|mostre|mostrar|ver|abrir) )?(?:o )?(?:meu )?(?:resumo|dia|como (?:esta|ta|vai ser) (?:o )?meu dia|o que (?:eu )?tenho)(?: do dia| do meu dia)?(?: de| para| pra)?(?: hoje| amanha| ontem)?$/.test(s))return null
 return day(new Date(),s.endsWith('amanha')?1:s.endsWith('ontem')?-1:0)
}
function summaryControls(){
 return '<div class="modes" role="group" aria-label="Visualização do Juno">'+
  btn('mode','chat',icon('chat',17)+'Conversa')+btn('mode','day',icon('spark',18)+'Resumo do dia')+'</div>'+
  '<div id="brief" hidden></div>'
}
function showMode(d){
 const before=summaryDay
 summaryDay=d
 dlg.classList.toggle('summary',!!d)
 $('.sim').textContent=d?(state.seed?'Neste dispositivo · Inclui dados de exemplo':(user?'Dados da conta':'Dados neste dispositivo')):(user?(talk===0?'Saúde só vai para a IA se você permitir':'Não envie dados sensíveis'):'Simulação local · Use exemplos fictícios')
 const oldMode=dlg.querySelector('.modes [aria-pressed=true]')
 for(const b of dlg.querySelectorAll('.modes button')) b.setAttribute('aria-pressed',String((b.dataset.v==='day')===!!d))
 Continuity.glide(oldMode,dlg.querySelector('.modes [aria-pressed=true]'))
 const box=$('#brief')
 box.hidden=!d
 if(d){
  if(before&&before!==d){
   const template=document.createElement('template')
   template.innerHTML=summaryHTML(d)
   Continuity.patchChildren(box,template.content,d>before?1:-1)
  }else{
   box.innerHTML=summaryHTML(d)
   box.scrollTop=0
  }
 }else{
  box.replaceChildren()
  const area=$('.history')
  scrollReplies(area)
 }
 dlg.scrollTop=0
}
function dayStatus(total,done){
 const remaining=total-done
 if(!total)return 'Que tal começar com uma tarefa?'
 if(!remaining)return 'Tudo em dia! Que tal uma pausa?'
 return remaining===1?'Só falta um item.':'Você tem '+remaining+' itens em aberto.'
}
function summaryHTML(d){
 const list=tasks(d),completed=list.filter(x=>x.done).length
 const h=state.habits.filter(x=>dueOn(x,d)),k=habits(d)
 const when=d===day()?'Hoje':d===shift(day(),1)?'Amanhã':d===shift(day(),-1)?'Ontem':fmt(d,{weekday:'short'})
 const title=when+' · '+fmt(d,{day:'numeric',month:'short',...(d.slice(0,4)!==day().slice(0,4)?{year:'numeric'}:{})})
 const head='<div class="dailyDate">'+btn('browse',-1,icon('left'),'','Dia anterior')+btn('browse',0,title,'',title+' · Voltar para hoje')+btn('browse',1,icon('right'),'','Próximo dia')+'</div>'
 const lead=dayStatus(list.length+h.length,completed+k)
 const agent=(i,title)=>face(i,39)+'<b>'+title+'</b>'
 function group(isHabit,items,count){
  const kind=isHabit?'habit':'task', label=isHabit?'Hábito':'Tarefa',all=state[kind+'s']
  const rows=items.map(x=>{
   const done=isHabit?x.days.includes(d):x.done
   return '<button type="button" class="dailyLine" '+(done&&isHabit?'hidden ':'')+'data-act="mark" data-v="'+kind+','+all.indexOf(x)+'" aria-pressed="'+done+'">'+
    '<span class="dailyCheck">'+icon('check',15)+'</span><span>'+esc(x.name)+'</span>'+(x.comments?.length?'<em class="cmtcount">'+icon('chat',13)+x.comments.length+'</em>':'')+(x.time?'<time>'+esc(x.time)+'</time>':'')+'</button>'
  }).join('')
  return '<section class="dailyBlock '+kind+'"><div class="dailyTitle">'+agent(isHabit?0:2,label+'s')+
   '<button type="button" class="fold" data-act="fold" aria-expanded="'+(!isHabit&&count>0)+'" '+(count?'':'disabled')+'><strong>'+count+' de '+items.length+'</strong>'+icon('right',15)+'</button>'+btn('newDayItem',kind,icon('plus',19),'','Adicionar '+label.toLowerCase())+'</div>'+
   (items.length?'<div class="dayTrack"><i style="width:'+count*100/items.length+'%"></i></div>'+rows:
    btn('newDayItem',kind,icon('plus',17)+(isHabit?'Criar hábito diário':'Adicionar tarefa'),'emptyDay'))+'</section>'
 }
 const amounts=state.money.filter(x=>x.date===d).map(x=>x.amount)
 const total=amounts.reduce((sum,n)=>sum+n,0)
 const funds=summaryExtras(d)+'<section class="dailyBlock cash">'+btn('dayFunds',0,agent(1,'Saldo')+'<strong>'+money(balance(d))+'</strong>'+icon('right',18),'dailyTitle')+
  '<div class="dailyNet">'+(amounts.length?'Movimento do dia · '+(total>0?'+':'')+money(total):'Sem lançamentos no dia')+'</div></section>'
 return head+'<div class="dailyLead" role="status">'+lead+'</div>'+group(false,list,completed)+group(true,h,k)+funds+
  btn('weeklyReport',d,icon('chart')+'Balanço da semana'+icon('right',16),'soft wide')
}
function toggleRoutine(kind,index,d){
 const item=state[kind+'s'][index]
 const task=kind==='task'
 if(!item||(task&&item.date!==d))return null
 if(!task&&(!dueOn(item,d)||d>day())){warn('Registre o hábito apenas nos dias previstos até hoje.');return null}
 // Hábito ligado a água, sono ou movimento não fecha sem o número: pergunta e fecha sozinho na meta.
 if(!task){const p=habitProgress(item,d);if(p&&(p.met||!item.days.includes(d))){habitAsk(item,d,p);return null}}
 const undo=checkpoint([task?'tasks':'habits']),oldTasks=state.tasks.slice()
 const prop=task?'done':'days',before=item[prop]
 const done=task?!before:!before.includes(d)
 item.sample=false
 item[prop]=task?done:done?[...before,d]:before.filter(s=>s!==d)
 if(!task&&item.progress)delete item.progress[d]
 if(task&&done)spawnNext(item)
 if(task&&!done&&item.series)state.tasks=state.tasks.filter(t=>t.generatedBy!==item.uid||!item.uid||t.done||t.modified)
 if(!save()){state.tasks=oldTasks;item[prop]=before;return null}
 note(done?(task?'Tarefa concluída':'Hábito concluído'):'Marcação removida',undo,'info',done?(task?'check':'heart'):'')
 return done
}
const HABIT_ASK={
 water:{q:'Quanta água você bebeu?',field:'Total em litros',say:v=>Setup.liters(v),steps:g=>[.25,.5,.75].map(k=>Math.round(g*k/250)*250),read:v=>v*1000,max:15000},
 sleep:{q:'Quantas horas você dormiu?',field:'Horas de sono',say:v=>Tracker.dur(v),steps:g=>[g-3,g-2,g-1],read:v=>v,max:16},
 move:{q:'Quanto você se mexeu?',field:'Total em minutos',say:v=>v+' min',steps:g=>[.25,.5,.75].map(k=>Math.max(5,Math.round(g*k/5)*5)),read:v=>v,max:1440}
}
function habitAsk(x,d,p){
 const a=HABIT_ASK[p.kind],steps=[...new Set(a.steps(p.goal))].filter(v=>v>0&&v<p.goal)
 modal(a.q,'<div class="habitNow"><p>'+(p.value?'Anotado até agora: <b>'+a.say(p.value)+'</b>. ':'')+'“'+esc(x.name)+'” se marca sozinho quando chegar a '+a.say(p.goal)+'.</p>'+(p.value?Desk.meter(p.value*100/p.goal):'')+'</div>'+
  btn('habitSet',p.goal,icon('check',18)+'Bati a meta · '+a.say(p.goal),'primary wide')+
  '<div class="dayPicks">'+steps.map(v=>btn('habitSet',v,a.say(v),'dayPick'+(v===p.value?' on':''))).join('')+'</div>'+
  '<form class="habitOther">'+field(a.field+' · outro valor','v','','text','inputmode="decimal" maxlength="6" placeholder="Ex.: '+(p.kind==='water'?'1,8':p.kind==='sleep'?'6,5':'25')+'"')+'<button class="soft">Salvar</button></form>')
 const save_=v=>{
  if(!(v>=0&&v<=a.max))return warn('Confira o valor.')
  const undo=checkpoint(['diary','habits']),e=Care.write(d),was=x.days.includes(d)
  if(p.kind==='water'){if(d===day()&&v>(e.water||0))Tracker.water(v-(e.water||0));else{e.water=v;delete e.sips}}
  else if(p.kind==='sleep'){e.sleep=v;delete e.bed;delete e.wake}
  else e.move=v
  // Quem marcou à mão antes e agora corrige para menos também tem a marca refeita.
  if(v<p.goal&&was){x.days=x.days.filter(s=>s!==d);x.auto=(x.auto||[]).filter(s=>s!==d)}
  x.sample=false
  if(!save())return
  dlg.close();render(false)
  const met=v>=p.goal;note(met?'Hábito concluído':a.say(v)+' de '+a.say(p.goal)+' anotados',undo,'info',met?'heart':'')
 }
 $('#inside').onclick=e=>{const b=e.target.closest('[data-act=habitSet]');if(b)save_(+b.dataset.v)}
 $('#inside form').onsubmit=e=>{e.preventDefault();e.stopPropagation();const n=parseFloat(e.target.elements.v.value.replace(',','.'));if(isNaN(n))return e.target.elements.v.focus();save_(Math.round(a.read(n)*100)/100)}
}
function markInSummary(button){
 const [kind,id]=button.dataset.v.split(',')
 const done=toggleRoutine(kind,Number(id),summaryDay)
 if(done===null)return
 const block=button.closest('.dailyBlock')
 button.setAttribute('aria-pressed',String(done))
 const total=block.querySelectorAll('.dailyLine').length
 const count=block.querySelectorAll('.dailyLine[aria-pressed=true]').length
 const fold=block.querySelector('.fold')
 fold.disabled=!count
 fold.setAttribute('aria-expanded',String(count>0&&!block.querySelector('.dailyLine[hidden]')))
 block.querySelector('strong').textContent=count+' de '+total
 block.querySelector('.dayTrack i').style.width=(count/total*100)+'%'
 $('.dailyLead').textContent=dayStatus($('#brief').querySelectorAll('.dailyLine').length,$('#brief').querySelectorAll('.dailyLine[aria-pressed=true]').length)
 if(done)celebrate(button.querySelector('.dailyCheck'))
 render(false)
}

// Conversas separadas por lugar: as suas, as do Family e as do Business não se misturam.
function LOG(){if(!window.chatScope)return state.logs;const s=state.scopedLogs??={};return s[window.chatScope]??={}}
dlg.addEventListener('close',()=>setTimeout(()=>{if(!dlg.open)window.chatScope=null}))
function chatIn(scope,i){window.chatScope=scope;chat(i)}
function chat(i,briefDate=null){
 if(i===3&&typeof Plans!=='undefined'&&!Plans.has('zuri'))return Desk.open(3)
 modal(face(i,34)+names[i]+' · '+(window.chatScope==='family'?'Family':window.chatScope==='business'?'Business':i===6?'Equipe':roles[i]),'<div class="stage">'+btn('sound',i,icon('sound',18)+'Ouvir','listen','Ouvir resposta')+'</div><small class="sim">'+(user?i===0&&CareAI.wide()?'A IA pode errar e não faz diagnóstico':'Não envie dados sensíveis':'Simulação local · '+(i===3?Checkout.current()==='free'?'Premium em demonstração':Checkout.PLANS[Checkout.current()].name+' ativo':'Use exemplos fictícios'))+'</small>'+(i===6?summaryControls():'')+'<div class="history" aria-live="polite"></div><div id="suggest"></div><div class="chips">'+btn('area',i,icon('up',16)+Desk.titles[i],'special')+btn('tool',i,Desk.modules[i].tool.label,'special')+(i===6?'':btn('special',i,icon('spark',16)+shortcuts[i],'special'))+''+'</div><form class="compose"><input name="name" aria-label="Mensagem" placeholder="Mensagem…" required maxlength="200">'+(i===0&&user?'<button type="button" class="mic" data-act="carePhoto" data-v="" aria-label="Enviar foto">'+icon('camera',21)+'</button>':'')+(i===4&&user?'<button type="button" class="mic" data-act="pipaDoubt" data-v="" aria-label="Foto do exercício">'+icon('camera',21)+'</button>':'')+(Voice.can?'<button type="button" class="mic" data-act="mic" data-v="0" aria-label="Falar">'+Voice.icon+'</button>':'')+'<button class="primary" aria-label="Enviar">'+icon('send')+'</button></form>',d=>send(d.name))
 talk=i;dlg.className=i===6?'chat juno':'chat'
 const top=dlg.querySelector('.top')
 top.insertBefore(dlg.querySelector('.stage'),top.lastElementChild)
 messages()
 if(i===6)showMode(briefDate)
}
function scrollReplies(area){
 const log=LOG()[talk]||[]
 const last=log.at(-1)
 if(!last){area.scrollTop=0;return}
 const first=last?.visit?area.children[log.length-2]:null
 area.scrollTop=first?first.offsetTop:area.scrollHeight
}
function messages(){
 const log=LOG()[talk]||[],area=$('.history')
 area.innerHTML='<div class="bubble hello">'+greetings[talk]+' '+['Me conta o que comeu, como dormiu ou o remédio que precisa lembrar.','Tente “gastei 50 no mercado”.','Peça “me lembre de ligar sexta às 14h”.','Podemos estimar seu ponto de equilíbrio.','Vamos planejar as revisões da sua próxima prova?','Posso dividir uma conta entre amigos.','Posso mostrar seu resumo de hoje.'][talk]+'</div>'+log.map((m,j)=>{const {agent,text,plan}=m;return agent===-1?'<div class="mine bubble">'+esc(text)+'</div>':'<div class="bubble ag'+agent+'"><b>'+face(agent,27)+names[agent]+'</b>'+esc(text)+Records.controls(m,j)+'</div>'+(plan?'<div class="aiplan"><strong>Plano da equipe</strong>'+plan.map((p,k)=>'<div style="--step:'+k+'">'+face(p.agent,22)+'<span>'+esc(p.name)+'</span><small>'+(p.kind==='habit'?'Todo dia':(p.when?'Amanhã':'Hoje')+(p.time?' · '+p.time:''))+'</small></div>').join('')+'</div>':'')}).join('')
 const last=log.at(-1)
 // Exemplos ficam na conversa inicial. Tocá-los apenas preenche o campo.
 if(!log.length&&!window.chatScope){
  area.insertAdjacentHTML('beforeend','<div class="promptList"><small>Toque para editar uma sugestão</small>'+prompts[talk].slice(0,3).map((s,j)=>btn('ask',j,esc(s)+icon('edit',15))).join('')+'</div>')
 }
 $('#suggest').innerHTML=last?.flow?Flow.chips(last.flow):last?.login?btn('access','login',icon('team')+'Entrar para conversar com a IA','primary wide'):last?.tool!==undefined?btn('tool',last.tool,icon('up')+'Abrir '+Desk.modules[last.tool].tool.label,'primary wide'):last?.search!==undefined?btn('papers',esc(last.search),icon('book')+'Pesquisar artigos','primary wide'):last?.workspace!==undefined?btn('area',last.workspace,icon('up')+'Abrir '+Desk.titles[last.workspace],'primary wide'):last?.visit?btn('visit',0,icon('date')+'Planejar consulta','primary wide'):last?.goal?btn('reviewGoal',0,icon('date',18)+'Revisar plano de economia','primary wide'):last?.draft||last?.cact||last?.consent?'':last?.plan?btn('flow-start',0,icon('team',17)+'Montar o plano com a equipe','primary wide'):last?.suggestTask?btn('accept',0,icon('plus',17)+(talk===6?'Adicionar plano':'Adicionar tarefa')+' · '+(date===day()?'Hoje':fmt(date,{day:'numeric',month:'short'})),'primary wide'):''
 scrollReplies(area)
}
function send(s){
 let text=s.trim();if(!text)return
 if(crisis(text)){
  if(summaryDay)showMode(null)
  const log=LOG()[talk]??=[]
  log.push({agent:-1,text,ts:Date.now(),private:true},{agent:talk,local:true,private:true,crisis:true,text:crisisText,ts:Date.now()})
  messages();$('.compose input').value='';save();return
 }
 const requested=summaryRequest(text)
 if(requested){
  if(talk!==6)chat(6,requested)
  else showMode(requested)
  $('.compose input').value=''
  $('.compose input').blur()
  return
 }
 if(summaryDay)showMode(null)
 let log=LOG()[talk]??=[]
 // Resposta a uma pergunta que a Vivi acabou de fazer (onde é, que horas, qual tamanho).
 const detail=CareAI.typed(text,log);if(detail===true)return;if(detail)return aiReply(text,log,Voice.spoken)
 // Frase longa ou com vários pedidos, com conta: a IA entende tudo de uma vez e devolve os registros para confirmar.
 // Pedidos para a família ou a empresa ("coloca leite na lista da família") vão para a IA mesmo curtos.
 const toGroup=typeof Shared!=='undefined'&&Shared.groupLines().length&&/fam[ií]lia|family|casa|lista de compra|empresa|equipe|business|pra (a |o )?[A-ZÁÉÍÓÚ]/i.test(text)
 // Estudo dito em uma frase (“estudei 40 min de história”, “prova de química dia 20”) vira cartão sem gastar a IA.
 const school=!window.chatScope&&(typeof PipaIA!=='undefined'&&PipaIA.read(text)||typeof SolListas!=='undefined'&&SolListas.read(text))
 if(!school&&user&&typeof askAI==='function'&&(toGroup||text.split(/\s+/).length>=10)&&!/^planejar consulta/i.test(text))return aiReply(text,log,Voice.spoken)
 const known=school||(!user||/^planejar consulta|dor forte|dor intensa|falta de ar|mão fria|não consigo mexer/i.test(text)?careRequest(text):null)||CareAI.read(text)||Tracker.read(text)||savingsRequest(text)||interpret(text)||
  ((!user||/^(?:minh[ao]s? |meu[s]? |quanto |ver |abrir |pesquis|buscar artigos|procurar artigos|como esta (?:a minha |meu ))/i.test(Desk.plain(text))||text.split(' ').length<3)&&Desk.interpretArea(text,talk))||
  (!user&&/viaj|viag|ferias|férias|prova|estud|ingl[eê]s|aprender|econom|gasto|dinheiro|poupar|finan|ideia|neg[oó]cio|vend|empresa|sono|dormir|relax|exerc|sa[uú]de|moviment|trein/i.test(text)
   ?plan(text,talk).map(([agent,text])=>({agent,text,suggestTask:true,ts:Date.now()})):null)
 // Pedido que as regras do app não reconhecem: com conta, a IA responde; sem conta, a mensagem de sempre.
 if(!known&&user&&typeof askAI==='function')return aiReply(text,log,Voice.spoken)
 const replies=known||(user?Desk.response(talk,'Ainda não reconheci esse pedido. Escolha uma das ferramentas ou use um exemplo da conversa.'):[{agent:talk,login:true,ts:Date.now(),text:'Para eu responder qualquer pergunta, como “o que fazer amanhã”, entre na sua conta. Sem conta, eu só entendo os atalhos desta conversa.'}])
 if(known)replies.push(...CareAI.invite(replies))
 const privateEntry=replies.some(m=>m.draft||m.cact||m.visit||m.goal||m.workspace!=null||m.tool!=null)
 if(privateEntry)for(const m of replies)m.private=true
 log.push({agent:-1,text,ts:Date.now(),private:privateEntry},...replies)
 save();messages();$('.compose input').value=''
 if(Voice.spoken)Voice.say(replies)
 ;[...document.querySelectorAll('.history .bubble')].slice(-replies.length).forEach((b,j)=>{b.style.animationDelay=(.18+j*.30)+'s';b.classList.add('reply')})
 $('#inside .stage').classList.add('hop');setTimeout(()=>$('#inside .stage')?.classList.remove('hop'),700)
}
async function aiReply(text,log,voice=false){
 if(!CareAI.gate(text,log))return
 const agent=talk,history=log.filter((m,i)=>!m.private&&!m.draft&&!m.saved&&!m.local&&!log[i+1]?.draft&&!log[i+1]?.saved).slice(-6).map(m=>({mine:m.agent===-1,text:m.text}))
 const question={agent:-1,text,ts:Date.now()};log.push(question);save();messages();$('.compose input').value=''
 const open=CareAI.openCards(log).slice(-6),cards=state.memory?.healthChat?CareAI.cardLines(log):[]
 const area=$('.history');area.insertAdjacentHTML('beforeend','<div class="bubble ag'+agent+' typing"><b>'+face(agent,40)+names[agent]+'</b><span>Pensando…</span></div>');area.scrollTop=area.scrollHeight
 let replies
 try{
  const r=await askAI(agent,text,history,state.memory?.share?state.memory.notes:[],[...cards,...CareAI.context(agent),...PipaIA.context(agent),...SolListas.context(agent),...aiContext(agent)].slice(0,28)),now=Date.now()
  replies=r.replies.filter(m=>m.agent!==3||agent===3||typeof Plans==='undefined'||Plans.has('zuri')).map((m,j)=>({agent:m.agent,text:m.text,ts:now+j}))
  // O plano proposto fica na última fala: o botão "Adicionar plano" usa estes itens.
  // Registros que a IA entendeu (gasto, água, sono, movimento) chegam como rascunho com Confirmar, Editar e Descartar.
  for(const [k,x] of (r.records||[]).entries()){
   const date=x.yesterday?shift(day(),-1):day()
   const d=x.kind==='money'?{kind:'money',name:x.name||'Lançamento',amount:x.sign*Math.round(x.value*100),date,category:x.sign>0?'Receita':category(x.name||'')}
    :x.kind==='water'?{kind:'water',name:'Água',value:Math.round(x.value),date}
    :x.kind==='sleep'?{kind:'sleep',name:'Sono',value:x.value,date}
    :{kind:'move',name:x.name||'Movimento',value:Math.round(x.value),date}
   replies.push({agent:x.kind==='money'?1:0,local:true,draft:d,text:Records.display(d),ts:now+replies.length+k})
  }
  // Saúde: refeições, remédios, medidas, consultas e metas viram cartões para confirmar.
  if(cards.length)CareAI.replaced(log,open,[...(r.care||[]),...(r.records||[])])
  replies.push(...CareAI.bubbles((r.care||[]),now+replies.length+5),...CareAI.invite(replies,r.care))
  // Ações no Family/Business que a IA entendeu: chegam prontas para confirmar.
  for(const [k,x] of (r.group||[]).entries()){const t=typeof Shared!=='undefined'&&Shared.describe(x);if(t)replies.push({agent:Shared.agentFor(x),local:true,gact:x,text:t,ts:now+replies.length+k+10})}
  if(r.plan?.length)(replies.findLast(m=>!m.cact&&!m.draft&&!m.gact)||replies.at(-1)).plan=r.plan
  else replies.forEach(m=>{if(!m.draft)m.local=true})
  // Aviso quando restam poucas conversas com a IA hoje.
  if(r.left!=null&&r.left<=5)replies[0].text+=r.left?' (Restam '+r.left+' conversa'+(r.left>1?'s':'')+' com a IA hoje.)':' (Essa foi a última conversa com a IA por hoje.)'
 }catch(e){replies=[{agent,local:true,ts:Date.now(),text:({429:'Por hoje chegamos ao limite de conversas com a IA. Amanhã eu volto com tudo!',503:'A IA está muito ocupada agora. Tente de novo em um minuto (essa não contou no seu limite).',403:'Ative sua conta com o convite para conversar com a IA.'})[e]||'Não consegui responder agora. Tente de novo em instantes.'}]}
 if(LOG()[agent]!==log||!log.includes(question))return
 log.splice(log.indexOf(question)+1,0,...replies);save()
 if(voice)Voice.say(replies)
 if(talk===agent&&dlg.open){messages();[...document.querySelectorAll('.history .bubble')].slice(-replies.length).forEach((b,j)=>{b.style.animationDelay=(.18+j*.35)+'s';b.classList.add('reply')})}
}
// Voz nas conversas: o microfone escreve pelo reconhecimento de fala do navegador e,
// quando a mensagem veio por voz, a equipe responde falando (voz do sistema, em português).
const Voice=(()=>{
 const R=window.SpeechRecognition||window.webkitSpeechRecognition,synth=window.speechSynthesis
 const tone=[[1.15,1],[1,1.05],[1.1,1.15],[.9,1],[1.25,1],[1.05,.95],[.95,1]]
 let rec=null
 const api={can:!!R,spoken:false,icon:'<svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  listen(b){
   if(rec){rec.stop();return}
   synth?.cancel()
   rec=new R();rec.lang='pt-BR';rec.interimResults=true;rec.maxAlternatives=1
   const input=$('.compose input');let final=''
   b.classList.add('on');b.setAttribute('aria-label','Parar')
   rec.onresult=e=>{let t='';for(const r of e.results){t+=r[0].transcript;if(r.isFinal)final=t}input.value=t}
   rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')note('Permita o microfone para falar com a equipe.');else if(e.error!=='no-speech'&&e.error!=='aborted')note('Não consegui ouvir. Tente de novo.')}
   rec.onend=()=>{b.classList.remove('on');b.setAttribute('aria-label','Falar');rec=null;const t=(final||input.value).trim();if(t&&input.isConnected){input.value=t;input.focus()}}
   // Se o reconhecimento não responder (comum no app instalado do iPhone), desiste sem travar a tela.
   let heard=false;const dog=setTimeout(()=>{if(rec&&!heard){try{rec.abort()}catch{};note('O microfone não respondeu. Use o ditado do teclado (o microfone do teclado).')}},7000)
   rec.onstart=()=>{heard=true};rec.addEventListener?.('end',()=>clearTimeout(dog))
   try{rec.start()}catch{clearTimeout(dog);rec=null;b.classList.remove('on');note('O microfone não está disponível aqui. Use o ditado do teclado.')}
  },
  say(replies){
   if(!synth)return
   synth.cancel()
   const pt=synth.getVoices().find(v=>/^pt(-|_)BR/i.test(v.lang))
   for(const m of replies){if(m.agent<0||!m.text)continue
    const u=new SpeechSynthesisUtterance(m.text);u.lang='pt-BR';if(pt)u.voice=pt;[u.pitch,u.rate]=tone[m.agent]||[1,1];u.onstart=()=>$('#inside .stage')?.classList.add('speaking');u.onend=u.onerror=readyVoice;try{synth.speak(u)}catch{}}
  }}
 return api
})()
// Plano em etapas: cada assistente chega na sua vez, pergunta, sugere e combina o dia com a pessoa.
const Flow=(()=>{
 const WD=['dom','seg','ter','qua','qui','sex','sáb']
 const say=(agent,text,flow)=>{const m={agent,text,ts:Date.now(),local:true};if(flow)m.flow=flow;LOG()[talk].push(m);return m}
 const me=text=>LOG()[talk].push({agent:-1,text,ts:Date.now()})
 function ask(plan,idx,added){
  const p=plan[idx]
  if(!p){
   say(6,added?'Plano montado! '+added+(added===1?' item entrou':' itens entraram')+' na sua rotina.':'Tudo bem, não adicionei nada agora. Quando quiser, é só pedir.',{plan,idx,step:'end',added})
   return
  }
  say(p.agent,p.ask||(p.kind==='habit'?'Que tal virar hábito: '+p.name+'?':'Posso colocar “'+p.name+'” na sua rotina?'),{plan,idx,step:'ask',added})
 }
 function start(){
  const log=LOG()[talk],last=log.at(-1)
  if(!last?.plan)return
  const plan=last.plan;delete last.plan
  ask(plan,0,0);save();messages();$('.history .bubble:last-child')?.classList.add('reply')
 }
 function chips(f){
  const c=(v,label,cls='chip')=>btn('flow',v,label,cls)
  if(f.step==='ask')return '<div class="flowchips">'+(f.plan[f.idx].ask?c('sim','Sim')+c('nao','Não'):c('sim','Pode colocar')+c('nao','Agora não'))+c('pular','Pular')+'</div>'
  if(f.step==='day'){const t=new Date();return '<div class="flowchips">'+[0,1,2,3].map(n=>{const d=day(t,n);return c('d:'+d,n===0?'Hoje':n===1?'Amanhã':WD[new Date(d+'T12:00').getDay()]+' '+d.slice(8))}).join('')+'<label class="chip datechip">Outro dia<input type="date" min="'+day()+'" data-flowdate></label></div>'}
  if(f.step==='time')return '<div class="flowchips">'+c('t:09:00','Manhã · 9h')+c('t:14:00','Tarde · 14h')+c('t:19:00','Noite · 19h')+c('t:','Sem horário')+'</div>'
  if(f.step==='habit')return '<div class="flowchips">'+c('h:sim','Combinado')+c('pular','Pular')+'</div>'
  if(f.step==='end')return btn('flow-routine',0,icon('date',17)+'Ver minha rotina','primary wide')
  return ''
 }
 function answer(v,label){
  const log=LOG()[talk],last=log.at(-1),f=last?.flow;if(!f)return
  delete last.flow
  const p=f.plan[f.idx],next=added=>ask(f.plan,f.idx+1,added)
  if(label)me(label)
  if(v==='pular'){next(f.added)}
  else if(f.step==='ask'){
   if(v==='nao'&&!p.ask){next(f.added)}
   else{
    const title=v==='nao'&&p.altName?p.altName:p.name
    if(v==='nao'&&p.ifNo)say(p.agent,p.ifNo)
    if(p.kind==='habit')say(p.agent,'Vou colocar “'+title+'” como hábito de todo dia. Combinado?',{...f,step:'habit',title})
    else say(p.agent,'Qual é o melhor dia para “'+title+'”?',{...f,step:'day',title})
   }
  }
  else if(f.step==='habit'){
   if(!state.habits.some(h=>h.name===f.title))state.habits.push({name:f.title,days:[]})
   say(p.agent,'Pronto! “'+f.title+'” está nos seus hábitos.');next(f.added+1)
  }
  else if(f.step==='day'){say(p.agent,'E o horário?',{...f,step:'time',date:v.slice(2)})}
  else if(f.step==='time'){
   const time=v.slice(2)
   if(!state.tasks.some(x=>x.name===f.title&&x.date===f.date))state.tasks.push({name:f.title,agent:p.agent,date:f.date,time,done:false})
   say(p.agent,'Combinado: '+f.title+', '+fmt(f.date,{weekday:'long',day:'numeric',month:'long'})+(time?' às '+time:'')+'.');next(f.added+1)
  }
  save();messages()
  if(f.step==='time'||f.step==='habit')$('.history .bubble:nth-last-child(2) .face')?.classList.add('approvedHop')
  ;[...document.querySelectorAll('.history .bubble')].slice(-3).forEach((b,j)=>{b.style.animationDelay=(.12+j*.30)+'s';b.classList.add('reply')})
 }
 document.addEventListener('change',e=>{if(e.target.matches('[data-flowdate]')&&e.target.value)answer('d:'+e.target.value,fmt(e.target.value,{weekday:'long',day:'numeric',month:'short'}))})
 return {start,chips,answer}
})()
function readyVoice(){if($('.listen')){$('.listen').setAttribute('aria-label','Ouvir resposta');$('.listen').innerHTML=icon('sound',18)+'Ouvir';$('#inside .stage').classList.remove('speaking')}}
play.onended=readyVoice
async function sound(i){
 const last=state.logs[i]?.findLast(m=>m.agent>=0&&m.text)
 if(last&&window.speechSynthesis){if(speechSynthesis.speaking){speechSynthesis.cancel();readyVoice()}else Voice.say([last]);return}
 if(!play.paused){play.pause();return readyVoice()}
 play.src=i+'.mp3'
 $('.listen').setAttribute('aria-label','Pausar áudio');$('.listen').innerHTML=icon('pause',18)+'Pausar'
 $('#inside .stage').classList.add('speaking')
 try{await play.play()}catch{readyVoice();note('Não foi possível reproduzir esta voz.')}
}
function markComplete(b){
 if(!b)return
 const row=b.closest('.row,.timelineRow,.sharedTask,.trow')
 row?.classList.add('justChecked')
 celebrate(b)
}
function celebrate(b){
 if(state.quiet||matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const box=b.getBoundingClientRect()
 for(let j=0;j<10;j++){
  const dot=document.createElement('i');dot.className='confetti'
  dot.style.cssText='left:'+(box.left+box.width/2)+'px;top:'+(box.top+box.height/2)+'px;background:'+['#8054ed','#00b68c','#ffa916','#ec3981','#2464fa'][j%5]
  ;(dlg.open?dlg:document.body).append(dot)
  const x=Math.cos(j*2.4)*(26+Math.random()*35),y=Math.sin(j*2.4)*36-36
  dot.animate([{transform:'scale(.3)'},{transform:'translate('+x+'px,'+y+'px) rotate(140deg)',offset:.52},{transform:'translate('+x*1.35+'px,'+(y+60)+'px) rotate(330deg)',opacity:0}],{duration:840,easing:'ease-out'}).onfinish=()=>dot.remove()
 }
}
function go(i,back){
 if(i===2)i=1
 const entering=view!==i||Desk.index!==-1
 if(!back&&entering){Back.push();Continuity.page()}
 Desk.leave();view=i;render(false);window.scrollTo({top:0,behavior:'instant'})
}
// Trilha das telas: o botão Voltar no topo leva para a tela anterior.
const Back={trail:[],
 push(){const s={view,area:Desk.index,tab:Desk.tab,date,point:Continuity.point(),y:scrollY};const l=this.trail.at(-1);if(!l||l.view!==s.view||l.area!==s.area||l.tab!==s.tab)this.trail.push(s);if(this.trail.length>30)this.trail.shift()},
 go(){const s=this.trail.pop();if(!s)return go(0,true)
  Continuity.page(true,s.point)
  if(s.area>=0)Desk.open(s.area,null,s.date||day(),s.tab||0);else go(s.view,true)
  scrollTo({top:s.y||0,behavior:'instant'})},
 show(){return this.trail.length>0&&!(view===0&&Desk.index===-1)}}
function avatarHTML(size=40){return state.avatar?'<img class="avatarImg" src="'+state.avatar+'" alt="" width="'+size+'" height="'+size+'">':esc(state.name.slice(0,2).toUpperCase())}
// Perfil organizado em seções: conta, assinatura, notificações, equipe, ajustes e privacidade.
function profile(){
 const plan=Checkout.PLANS[Checkout.current()],h=state.profile?.health
 const row=(act,v,ic,label,val='')=>'<button type="button" class="prow" data-act="'+act+'" data-v="'+v+'"><span class="pic">'+ic+'</span><span class="plabel">'+label+'</span>'+(val?'<span class="pval">'+val+'</span>':'')+icon('right',16)+'</button>'
 const sections={'Conta':['team','Nome e acesso'],'Assinatura':['credit','Plano e cobrança'],'Notificações':['bell','Avisos e lembretes'],'Premium e Business':['spark','Family, empresa e temas'],'Integrações':['date','Agenda do celular'],'Equipe':['heart','Assistentes e memória'],'Ajustes':['moon','Tema e movimento'],'Suporte':['chat','Ajuda e sugestões'],'Privacidade e dados':['folder','Exportar ou apagar dados']}
 const group=(title,rows)=>{
  const [symbol,hint]=sections[title]
  return '<details class="pgroup" '+(title==='Ajustes'?'open':'')+'><summary>'+icon(symbol,20)+'<span><h3>'+title+'</h3><small>'+hint+'</small></span>'+icon('down',16)+'</summary><div>'+rows+'</div></details>'
 }
 modal('Meu perfil','<div class="phead"><label class="pavatar" aria-label="Trocar foto">'+(state.avatar?'<img src="'+state.avatar+'" alt="">':'<span>'+esc(state.name.slice(0,2).toUpperCase())+'</span>')+'<i>'+icon('edit',14)+'</i><input type="file" accept="image/*" id="avatarFile" hidden></label>'+
  '<div><b>'+esc(state.name)+'</b><small>'+(user?esc(user.email):'Modo visitante')+'</small><em class="pplan">'+plan.name+'</em></div><span class="profileFriend">'+face(6,58)+icon('spark',17)+'</span></div>'+
  '<label class="prefSearch">'+icon('search',19)+'<input type="search" placeholder="Buscar no perfil" aria-label="Buscar no perfil" autocomplete="off"></label>'+
  '<div class="prefShortcuts">'+btn('homeEdit',0,face(2,34)+'Início')+btn('setupTeam',0,face(0,34)+'Equipe')+btn('help',0,face(5,34)+'Ajuda')+'</div>'+
  '<p class="noPrefs" role="status" hidden>Nenhum ajuste encontrado. Tente “senha” ou “tema”.</p>'+
  group('Ajustes','<label class="prow"><span class="pic">'+icon('activity',18)+'</span><span class="plabel">Reduzir animações</span><input type="checkbox" class="switch" data-pref="quiet" '+(state.quiet?'checked':'')+'></label>'+
   '<label class="prow"><span class="pic">'+icon('moon',18)+'</span><span class="plabel">Tema escuro</span><input type="checkbox" class="switch" data-pref="dark" '+(state.dark?'checked':'')+'></label>'+row('opening',0,icon('spark',18),'Rever abertura')+row('install',0,icon('download',18),'Instalar Unyo'))+
  group('Conta',row('editName',0,icon('edit',18),'Nome',esc(state.name))+(user?row('password',0,icon('edit',18),'Trocar senha')+row('emailChange',0,icon('edit',18),'Trocar e-mail'):'')+(state.avatar?row('dropAvatar',0,icon('trash',18),'Remover foto'):'')+(user?'':row('access','login',icon('team',18),'Entrar ou criar conta')))+
  group('Assinatura',row('co-manage',0,icon('credit',18),'Plano',plan.name+(state.planCancel?' · até '+fmt(state.planCancel,{day:'numeric',month:'short'}):'')))+
  group('Notificações',row('inbox-settings','profile',icon('bell',18),'Meus avisos','Personalizar')+(user?row('reminders',0,icon('bell',18),'No celular',Push.on()?'Ligados':'Desligados'):'')+row('setupHealth',0,icon('water',18),'Água e "Como foi seu dia?"',h?.goal?Setup.liters(h.goal)+' por dia':'Configurar'))+
  group('Premium e Business',row('go',4,icon('heart',18),'Family','Casa organizada junto')+row('go',5,icon('chart',18),'Empresa','Equipe, tarefas e números')+row('report',0,icon('chart',18),'Relatório do mês',Plans.has('report')?'':'Premium')+row('themes',0,icon('spark',18),'Temas de cor',Plans.has('themes')?'':'Premium'))+
  (user?group('Integrações',row('calendar',0,icon('date',18),'Agenda do celular','iPhone, Google Agenda, Outlook')):'')+
  group('Equipe',row('memory',0,icon('spark',18),'Memória da equipe',(state.memory?.notes.length||0)+'')+row('onboard',0,icon('spark',18),'Configurar meu app')+row('setupTeam',0,icon('team',18),'Configurar assistentes'))+
  group('Suporte',row('help',0,icon('book',18),'Ajuda','Versão 0.55')+row('feedback',0,icon('chat',18),'Enviar sugestão'))+
  group('Privacidade e dados',row('export',0,icon('download',18),'Exportar meus dados')+'<a class="prow" href="privacidade.html" target="_blank" rel="noopener"><span class="pic">'+icon('book',18)+'</span><span class="plabel">Política de privacidade</span>'+icon('right',16)+'</a>'+
   (state.seed?row('examples',0,icon('trash',18),'Remover dados de exemplo'):'')+(user?row('erase',0,icon('trash',18),'Excluir minha conta'):row('reset',0,icon('trash',18),'Apagar dados locais')))+
  (user?btn('logout',0,'Sair da conta','wide link'):''),null,null,'profileSheet')
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const search=dlg.querySelector('.prefSearch input')
 search.oninput=()=>{
  const query=clean(search.value.trim()).split(/\s+/)
  let found=false
  for(const group of dlg.querySelectorAll('.pgroup')){
   const title=group.querySelector('h3').textContent
   for(const row of group.querySelectorAll('.prow')){
    const content=clean(title+' '+row.textContent)
    row.hidden=!query.every(word=>content.includes(word))
   }
   group.hidden=!group.querySelector('.prow:not([hidden])')
   if(search.value.trim()){
    group.dataset.wasOpen??=String(group.open)
    group.open=!group.hidden
   }else if(group.dataset.wasOpen!=null){group.open=group.dataset.wasOpen==='true';delete group.dataset.wasOpen}
   if(!group.hidden)found=true
  }
  dlg.classList.toggle('filtering',!!search.value.trim())
  dlg.querySelector('.prefShortcuts').hidden=!!search.value.trim()
  const logout=dlg.querySelector('[data-act=logout]')
  if(logout)logout.hidden=!query.every(word=>clean(logout.textContent).includes(word))
  dlg.querySelector('.noPrefs').hidden=found||!!(logout&&!logout.hidden)
 }
}
function editName(){
 modal('Seu nome','<form>'+field('Seu nome ou apelido','name',state.name,'text','required maxlength="16"')+submit()+'</form>',d=>{state.name=d.name.trim();if(save()){profile();render(false);note('Nome salvo')}})
}
function setupTeam(){
 const hints=['Água, sono e bem-estar','Renda, gastos e reserva','Horários e foco','Negócio, oferta e clientes','Matérias e tempo de estudo','Interesses e orçamento']
 modal('Configurar assistentes','<p class="settingsHint">Escolha quem você quer ajustar.</p><div class="agentSettings">'+[0,1,2,4,5,3].map(i=>btn('setupAgent',i,face(i,48)+'<span><b>'+names[i]+'</b><small>'+hints[i]+'</small></span>'+icon('right',17),'agentSetting ag'+i)).join('')+'</div>')
 dlg.classList.add('agentSheet')
}
// Foto de perfil: reduzida no aparelho para 256 px e guardada com os dados da conta.
document.addEventListener('change',e=>{
 if(e.target.id==='avatarFile'){
  const file=e.target.files?.[0];if(!file)return
  if(!/^image\//.test(file.type))return note('Escolha uma imagem.')
  const img=new Image(),url=URL.createObjectURL(file)
  img.onload=()=>{const c=document.createElement('canvas'),s=256,k=Math.min(img.width,img.height);c.width=c.height=s
   c.getContext('2d').drawImage(img,(img.width-k)/2,(img.height-k)/2,k,k,0,0,s,s);URL.revokeObjectURL(url)
   state.avatar=c.toDataURL('image/jpeg',.82);if(save()){profile();render(false);note('Foto atualizada')}}
  img.onerror=()=>{URL.revokeObjectURL(url);note('Não consegui abrir essa imagem.')}
  img.src=url
 }
 const pref=e.target.dataset?.pref
 if(pref==='dark')switchTheme(e.target,e.target.checked)
 else if(pref){state[pref]=e.target.checked;save();render(false)}
})
// Memória da equipe: o que a pessoa quer que os assistentes lembrem. Ela escreve, apaga e decide se vai para a IA.
// Resumo do dia que a pessoa escolheu mostrar à IA (Memória da equipe). Só fatos curtos de hoje.
function dayContext(){
 const d=day(),e=state.diary?.[d]||{},h=state.profile?.health||{},out=[]
 const tasks=state.tasks.filter(t=>t.date===d&&(t.agent!==0||state.memory?.health)).slice(0,10)
 if(tasks.length)out.push('Tarefas de hoje: '+tasks.map(t=>t.name+(t.time?' às '+t.time:'')+(t.done?' (feita)':'')).join('; '))
 const late=state.tasks.filter(t=>!t.done&&t.date<d).length;if(late)out.push(late+' tarefa(s) atrasada(s)')
 if(state.habits.length)out.push('Hábitos: '+state.habits.filter(h=>dueOn(h,d)&&(h.agent!==0||state.memory?.health)).map(x=>x.name).slice(0,8).join(', '))
 if(state.memory?.health&&(h.goal||e.water))out.push('Água hoje: '+(e.water||0)+' ml'+(h.goal?' de '+h.goal+' ml':''))
 if(state.memory?.health&&e.sleep!=null)out.push('Sono da última noite: '+e.sleep+' h'+(e.bed?' (deitou '+e.bed+', acordou '+e.wake+')':''))
 if(state.memory?.health&&e.move)out.push('Movimento hoje: '+e.move+' min')
 if(state.memory?.health&&e.mood!=null)out.push('Humor de hoje: '+['muito ruim','ruim','ok','bom','ótimo'][e.mood])
 for(const g of (state.goals||[]).slice(0,8))if(g.agent!==0||state.memory?.health)out.push('Meta de '+names[g.agent]+': '+g.name+', '+g.current+' de '+g.target+(g.unit==='money'?' reais':' '+g.unit))
 if(state.memory?.health&&h.wake)out.push('Acorda '+h.wake+', dorme '+(h.sleep||'?'))
 return out.map(s=>s.slice(0,200)).slice(0,20)
}
// Agenda do celular: um link secreto que o calendário assina e atualiza sozinho.
async function calendarLink(fresh=false){
 modal('Agenda do celular','<p class="fine">Gerando seu link…</p>')
 let t;try{t=await call('/rest/v1/rpc/cal_token',{body:{p_new:fresh}})}catch(e){$('#inside .fine').textContent=e===403?'Ative sua conta com o convite para usar a agenda.':'Não foi possível gerar o link agora.';return}
 const https=SUPABASE_URL+'/functions/v1/agenda?t='+t,webcal=https.replace(/^https:/,'webcal:')
 const google='https://calendar.google.com/calendar/r?cid='+encodeURIComponent(webcal)
 $('#inside').innerHTML=$('#inside').innerHTML.replace(/<p class="fine">Gerando seu link…<\/p>/,'')+
  '<p>Suas tarefas da Unyo aparecem no calendário do celular e se atualizam sozinhas, mais ou menos a cada hora. Tarefas com horário avisam 10 minutos antes.</p>'+
  '<a class="primary wide btnlink" href="'+webcal+'">Adicionar no calendário do iPhone</a>'+
  '<a class="wide btnlink soft" href="'+google+'" target="_blank" rel="noopener">Adicionar no Google Agenda</a>'+
  btn('calCopy',0,'Copiar link','wide link')+
  '<p class="fine">É uma agenda só de leitura: o que você muda na Unyo aparece lá, mas o que muda lá não volta para cá. O link é pessoal: quem tiver ele vê suas tarefas. Se ele vazar, troque o link.</p>'+
  btn('calNew',0,'Trocar o link (o antigo para de funcionar)','danger')
 $('#inside').dataset.cal=https
}
function memory(){
 const m=state.memory??={notes:[],share:false}
 modal('Memória da equipe','<p>Conte o que a equipe deve lembrar sobre você, como “Prefiro treinar de manhã” ou “Recebo no dia 5”. Você pode apagar a qualquer momento.</p>'+
  (m.notes.length?'<div class="memlist">'+m.notes.map((n,i)=>'<div><span>'+esc(n)+'</span>'+btn('forget',i,icon('x',16),'round','Apagar lembrança')+'</div>').join('')+'</div>':'<p class="fine">Nada guardado ainda.</p>')+
  '<form>'+field('Nova lembrança','note','','text','maxlength="120" placeholder="Ex.: Trabalho das 9h às 18h"')+
  '<label class="toggle"><input name="share" type="checkbox" '+(m.share?'checked':'')+'> Usar nas conversas com a IA</label>'+
  '<label class="toggle"><input name="context" type="checkbox" '+(m.context?'checked':'')+'> Compartilhar tarefas, metas e preferências dos assistentes com a IA</label>'+
  '<label class="toggle"><input name="health" type="checkbox" '+(m.health?'checked':'')+'> Incluir água, sono, humor e movimento no resumo</label>'+
  '<label class="toggle"><input name="healthChat" type="checkbox" '+(m.healthChat?'checked':'')+'> Usar a IA na saúde, com '+(m.healthChat&&!CareAI.wide()?'meus registros de hoje':'fotos que eu enviar e meus registros dos últimos 30 dias')+'</label>'+
  '<label class="toggle"><input name="studyChat" type="checkbox" '+(m.studyChat?'checked':'')+'> Usar a IA nos estudos, com o material que eu enviar e meus números de estudo</label>'+
  '<label class="toggle"><input name="leisureChat" type="checkbox" '+(m.leisureChat?'checked':'')+'> Usar a IA no lazer, com fotos que eu enviar, meus gostos, listas e memórias escritas</label><p class="fine">Ao conversar, o Gemini recebe primeiro nome, data, hora, mensagem e histórico recente. Com o resumo, também recebe suas preferências, incluindo renda e orçamento se preenchidos. Os indicadores de saúde exigem a opção adicional. O Google pode usar essas informações no plano gratuito. Evite documentos e senhas.</p>'+submit()+'</form>',d=>{
  const n=(d.note||'').trim().replace(/\s+/g,' ')
  if(n&&!m.notes.includes(n)){if(m.notes.length>=20)return note('A memória guarda até 20 lembranças.');m.notes.push(n)}
  m.share=!!d.share;m.context=!!d.context;m.health=!!d.health;if(d.studyChat)m.studyChat??=day();else delete m.studyChat;if(d.leisureChat)m.leisureChat??=day();else delete m.leisureChat;if(d.healthChat){if(!m.healthChat){m.healthChat=day();m.healthScope=2}}else{delete m.healthChat;delete m.healthScope}if(save())memory();if(n)document.querySelector('.memlist>div:last-child')?.classList.add('arrive');note(n?'Lembrança guardada':'Memória salva')
 })
}
async function installApp(){
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return note('A Unyo já está instalada.')
 if(install){const ev=install;install=null;await ev.prompt();return}
 modal('Instalar Unyo','<p><b>iPhone ou iPad</b><br>Abra no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.</p><p><b>Android</b><br>Abra no Chrome, toque no menu ⋮ e escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.</p><p>Se a opção não aparecer, abra o link no navegador externo. Faça o primeiro acesso com internet.</p>')
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const act=b.dataset.act,v=b.dataset.v,i=Number(v)
 switch(act){
 case 'access':access(v);break
 case 'guest':if(new URLSearchParams(location.search).has('exemplos')){sessionStorage.guest='1';dlg.close();render(false)}break
 case 'logout':signOut();break
 case 'export':exportData();break
 case 'erase':deleteAccount();break
 case 'sync':syncNow();break
 case 'reload':location.reload();break
 case 'special':specialize(i);break
 case 'visit':visit();break
 case 'bill':billForm(i);break
 case 'pay':pay(i);break
 case 'manage':modal('Contas fixas',state.bills.map((x,j)=>x.repeat&&!x.stop?btn('bill',j,esc(x.name)+' · dia '+x.date.slice(-2)+icon('edit'),'transaction'):'').join(''));break
 case 'stop':modal('Encerrar previsão?',btn('endBill',i,'Encerrar a partir de '+fmt(date,{month:'long',year:'numeric'}),'wide primary'));break
 case 'endBill':state.bills[i].stop=date.slice(0,7);save();finance();break
 case 'cancelBill':{const undo=checkpoint(['bills']);state.bills.splice(i,1);if(save()){dlg.close();render(false);note('Previsão excluída',undo)}break}
 case 'finance':finance();break
 case 'health':Desk.open(0);break
 case 'close':Setup.dismiss();Continuity.dismiss();break
 case 'go':if(b.disabled)break;date=day();if(i===4&&typeof Family!=='undefined')Family.group.home();if(i===5&&typeof Team!=='undefined')Team.group.home();go(i);break
 case 'back':Back.go();break
 case 'sub-add':{const l=$('#inside .sublist'),k=l.querySelectorAll('.subrow').length;if(k>=40)break;l.insertAdjacentHTML('beforeend',subRow(k));l.lastElementChild.querySelector('[type=text]').focus();break}
 case 'wd-all':case 'wd-week':case 'wd-end':{const set={'wd-all':[0,1,2,3,4,5,6],'wd-week':[1,2,3,4,5],'wd-end':[0,6]}[act];for(let k=0;k<7;k++)$('#inside [name=f'+k+']').checked=set.includes(k);break}
 case 'heroToggle':toggleHero();break
 case 'homeEdit':Home.customize();break
 case 'calendar':calendarLink();break
 case 'calNew':calendarLink(true);note('Link novo gerado. Assine de novo no calendário.');break
 case 'calCopy':navigator.clipboard?.writeText($('#inside').dataset.cal).then(()=>note('Link copiado'),()=>note('Não foi possível copiar.'));break
 case 'profile':if(!dlg.open||!dlg.classList.contains('profileSheet'))profile();break
 case 'showPass':{
  const input=$('[name=password]');input.type=input.type==='text'?'password':'text'
  b.setAttribute('aria-label',input.type==='password'?'Mostrar senha':'Ocultar senha');b.innerHTML=eyeMarkup(input.type==='password')+' senha';Motion.swapIcon(b);break}
 case 'password':newPassword();break
 case 'emailChange':changeEmail();break
 case 'help':helpPage();break
 case 'feedback':feedback();break
 case 'install':installApp();break
 case 'memory':memory();break
 case 'flow-start':Flow.start();break
 case 'flow':Flow.answer(v,b.textContent.trim());break
 case 'flow-routine':date=day();dlg.close();go(3);break
 case 'editName':editName();break
 case 'dropAvatar':delete state.avatar;save();profile();render(false);break
 case 'setupTeam':setupTeam();break
 case 'setupAgent':Setup.run(i);break
 case 'setupHealth':Setup.run(0);break
 case 'onboard':Onboard.start();break
 case 'reminders':reminders();break
 case 'plans':Checkout.plans();break
 case 'mic':Voice.listen(b);break
 case 'forget':Motion.forget(i);break
 case 'opening':dlg.close();go(0);Motion.opening();break
 case 'theme':switchTheme(b,!state.dark);break
 case 'pending':Inbox.open();break
 case 'jump':if(dlg.open)dlg.close();if(view===3)Continuity.changeDay(v);else{date=v;go(3)}break
 case 'shift':Continuity.changeDay(shift(date,i));break
 case 'date':modal('Escolher dia','<form>'+field('Data','date',date,'date','required min="1900-01-01" max="2200-12-31"')+submit('Ver rotina')+'</form>'+btn('today',0,'Voltar para hoje','link'),d=>{dlg.close();Continuity.changeDay(d.date)});break
 case 'today':dlg.close();Continuity.changeDay(day());break
 case 'stat':if(i===2)finance(b.classList.contains('detail')?1:0);else{go(3);$(i?'#habits':'.panels').scrollIntoView({block:'nearest'})}break
 case 'editM':edit('money',i);break
 case 'editT':edit('tasks',i);break
 case 'editH':edit('habits',i);break
 case 'delete':{
 const [key,k]=v.split(','),x=state[key]?.[k]
 if(!x)break
 // Item simples sai na hora, com Desfazer. Só o que se repete pergunta até onde apagar.
 if(!x.series){dropItem(v);break}
 const title={tasks:'Excluir tarefa?',habits:'Excluir hábito?',money:'Excluir lançamento?'}[key]
 const agent=key==='habits'?0:key==='money'?1:2
 modal(title,'<div class="removeItem">'+face(agent,42)+'<strong>'+esc(x.name)+'</strong></div>'+
  '<div class="removeChoices">'+btn('close',0,'Cancelar','soft')+btn('remove',v,'Só esta','erase')+'</div>'+
  btn('remove',v+',series','Esta e as próximas','danger'))
 dlg.classList.add('confirmSheet')
 b.closest('.swipeTrack')?.scrollTo({left:0,behavior:Motion.reduced()?'instant':'smooth'})
 break}
 case 'remove':dropItem(v);break
 case 'task':case 'habit':{
 const done=toggleRoutine(act,i,b.closest('[data-habit-day]')?.dataset.habitDay||date)
 if(done===null)break
 const y=scrollY;render(false);scrollTo(0,y)
 if(done)markComplete(main.querySelector('[data-act="'+act+'"][data-v="'+i+'"]'))
 break}
 case 'examples':modal('Remover exemplos?','<p>Seus lançamentos, tarefas, hábitos e conversas serão mantidos. Os itens de exemplo que você editou também ficam.</p>'+btn('drop',0,'Remover só os exemplos','primary wide'));break
 case 'drop':for(const k of ['money','tasks','habits','goals','deals','outings'])state[k]=(state[k]||[]).filter(x=>!x.sample||x.expenses?.length||x.log?.length||k==='outings'&&state.tasks.some(t=>t.trip===x.id)||k==='deals'&&state.cashbook?.some(y=>y.deal===x.id))
 for(const [d,x] of Object.entries(state.diary||{}))if(x.sample)delete state.diary[d]
 state.seed=false;update('Exemplos removidos');break
 case 'reset':modal('Começar do zero?','<p>Isso apaga tarefas, hábitos, lançamentos e conversas deste app, inclusive os que você adicionou.</p>'+btn('clean',0,'Apagar e recomeçar','primary wide'));break
 case 'clean':SolListas.Photos.clear('guest');Library.clearGuest().catch(()=>note('Verifique a biblioteca local.'));state={...fresh(state.name),dark:state.dark,quiet:state.quiet};view=0;date=day();update('Dados apagados');profile();break
 case 'summary':chat(6,date);break
 case 'mode':showMode(v==='day'?(summaryDay||day()):null);break
 case 'browse':{
  const d=i?shift(summaryDay,i):day()
  if(d>='1900-01-01'&&d<='2200-12-31')showMode(d)
  break}
 case 'fold':{
  const expand=b.getAttribute('aria-expanded')!=='true'
  b.setAttribute('aria-expanded',String(expand))
  for(const item of b.closest('.dailyBlock').querySelectorAll('.dailyLine[aria-pressed=true]'))item.hidden=!expand
  break}
 case 'mark':markInSummary(b);break
 case 'newDayItem':edit(v+'s',-1,null,summaryDay);break
 case 'dayFunds':date=summaryDay;render(false);finance();break
 case 'chat':chat(i);break
 case 'ask':{
  const input=dlg.querySelector('.compose input')
  if(!input||talk<0)break
  if(!input.value.trim()||input.value===input.dataset.example){
   input.value=prompts[talk][i]
   input.dataset.example=input.value
  }else note('Seu rascunho foi mantido. Limpe o campo para usar uma sugestão.')
  input.focus();input.setSelectionRange(input.value.length,input.value.length)
  break
 }
 case 'sound':sound(i);break
 case 'reviewGoal':previewGoal();break
 case 'review':{
 const message=LOG()[talk].at(-1)
 if(message.draft)edit(message.draft.kind,-1,message)
 break}
 case 'accept':{
 let log=LOG()[talk],last=log.slice(log.map(m=>m.agent).lastIndexOf(-1)+1),k=0
 const items=last.flatMap(m=>m.plan||[])
 if(items.length){
  // Plano da IA: tarefas na data (hoje ou amanhã) e hábitos diários, cada um com seu assistente.
  for(const p of items){
   if(p.kind==='habit'){if(!state.habits.some(h=>h.name===p.name)){state.habits.push({name:p.name,days:[]});k++}}
   else{const d=day(new Date(),p.when?1:0);if(!state.tasks.some(x=>x.name===p.name&&x.date===d)){state.tasks.push({name:p.name,agent:p.agent,date:d,time:p.time||'',done:false});k++}}
  }
 }else for(const m of last)if(!tasks().some(x=>x.name===m.text)){state.tasks.push({name:m.text,agent:m.agent,date,time:'',done:false});k++}
 view=3;update(k?'Rotina atualizada':'Já está na rotina');scrollTo(0,0);break}
 }
})
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.addEventListener('pointermove',e=>{
 if(state.quiet)return
 document.body.style.setProperty('--gx',((e.clientX/innerWidth-.5)*7)+'px')
 document.body.style.setProperty('--gy',((e.clientY/innerHeight-.5)*6)+'px')
})
function rollover(){
 if(view===1&&Desk.index===0&&Desk.tab===0&&midnight===day())Desk.modules[0].refreshToday()
 if(midnight===day()||(dlg.open&&!summaryDay))return
 if(date===midnight)date=day()
 if(summaryDay)showMode(summaryDay===midnight?day():summaryDay)
 midnight=day()
 render(false)
}
setInterval(rollover,30000);document.addEventListener('visibilitychange',rollover)
// Começa depois que todos os scripts (planos, tour, notificações) carregaram.
async function initApp(){
 await boot()
 if(state.heroCompact==null&&localStorage.getItem('unyo.home.visited')){state.heroCompact=true;render(false)}
 localStorage.setItem('unyo.home.visited','1')
 if(location.hash)Desk.restore()
 Motion.start()
}
document.readyState==='loading'?addEventListener('DOMContentLoaded',initApp):initApp()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>note('Modo offline indisponível neste navegador.'))
// Mantém o cursor junto ao dígito editado mesmo quando a máscara muda de tamanho.
function maskedValue(input,value,meaningful){
 if(input.value===value)return
 const before=input.value.slice(0,input.selectionStart)
 let count=[...before].filter(c=>meaningful.test(c)).length,at=0
 while(count&&at<value.length)if(meaningful.test(value[at++]))count--
 input.value=value
 if(document.activeElement===input&&input.selectionStart!==null)input.setSelectionRange(at,at)
}
function moneyInput(input){
 if(!(input instanceof HTMLInputElement))return false
 if(input.hasAttribute('data-brl'))return true
 if(!['target','step','current'].includes(input.name))return false
 const form=input.form?.elements
 return form?.namedItem('unit')?.value==='money'||form?.namedItem('type')?.value==='money'
}
const brlFormat=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const groupedEdit=new WeakSet()
document.addEventListener('beforeinput',e=>{
 const el=e.target
 if(!moneyInput(el))return
 groupedEdit.delete(el)
 // Pontos de milhar já presentes são decorativos, inclusive ao apagar um dígito.
 if(/^-?\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(el.value)&&
    (e.inputType.startsWith('delete')||e.inputType==='insertText'&&/^[\d,]$/.test(e.data)))groupedEdit.add(el)
})
function formatMoney(e){
 const el=e.target
 if(e.isComposing||!moneyInput(el))return
 let raw=el.value.trim().replace(/^R\$\s*/i,'')
 const negative=raw.startsWith('-')?'-':''
 raw=raw.slice(negative.length)
 // Teclados com ponto decimal: aceita o último ponto após os milhares.
 if(/^\d{1,3}(\.\d{3})+\.\d{0,2}$/.test(raw))raw=raw.replace(/\.(\d{0,2})$/,',$1')
 if(groupedEdit.has(el)||/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(raw))raw=raw.replaceAll('.','')
 groupedEdit.delete(el)
 if(/^,\d{0,2}$/.test(raw))raw='0'+raw
 let value
 if(e.type==='focusout'){
  const n=numberBR(raw.replace(/,$/,''))
  if(n!==null)value=brlFormat.format(n)
 }else if(/^\d{1,9}(,\d{0,2})?$/.test(raw)){
  value=raw.replace(/^\d+/,digits=>digits.replace(/\B(?=(\d{3})+(?!\d))/g,'.'))
 }
 if(value!=null)maskedValue(el,negative+value,/[\d,-]/)
 el.classList.toggle('longValue',el.value.length>10)
}
document.addEventListener('input',formatMoney)
document.addEventListener('focusout',formatMoney)

document.addEventListener('input',e=>{
 const form=e.target.form
 if(!form?.querySelector('.entryMoney')||!['name','type'].includes(e.target.name))return
 const auto=form.querySelector('select[name=category] option[value=""]')
 if(!auto)return
 const text=form.elements.namedItem('name').value.trim()
 auto.textContent=text?'Automática · '+(Number(form.elements.namedItem('type').value)>0?incomeCategory(text):category(text)):'Identificar pela descrição'
})
