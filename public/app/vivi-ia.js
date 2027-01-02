// Vivi com IA além da conversa: fotos, leitura do mês, perguntas da consulta, explicação de exame e teste de 14 dias.
// Regra da área: a IA propõe, a pessoa confere. Nada é salvo sem um toque e a foto nunca é guardada.
const ViviAI=(()=>{
 const {on,line,panel,row,form,change,option,plain}=Desk
 // Mesmo cabeçalho de Água e Sono nas folhas sem formulário.
 const openSheet=window.modal
 function modal(title,html,submit,agent,vivi){
  openSheet(title,html,submit,agent)
  const inside=$('#inside')
  if(!vivi)return
  dlg.classList.add('formSheet')
  if(inside.classList.contains('entrySheet'))return inside.classList.add('viviSheet')
  inside.classList.add('entrySheet','viviSheet')
  $('#title').insertAdjacentHTML('beforebegin','<span class="entryIcon"></span>');paintEntry(0)
 }
 const hero=(label,value,hint,extra='')=>'<div class="viviHero"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><p>'+esc(hint)+'</p>'+extra+'</div>'
 const ERRORS={429:'Você usou todos os pedidos à IA de hoje. Amanhã tem mais.',503:'A IA está ocupada agora. Tente de novo em um minuto.',403:'Ative sua conta com o convite para usar a IA.',413:'A foto ficou grande demais. Tente uma mais de perto.'}
 const failed=e=>ERRORS[e]||(navigator.onLine===false?'Você está sem internet. Tente de novo quando a conexão voltar.':'A IA não respondeu agora. Tente de novo em instantes.')
 const ask=(mode,body)=>call('/functions/v1/saude',{body:{mode,today:day(),...body},timeout:mode==='foto'?60000:40000})
 const quiet=()=>{const f=Food.settings();return !!(f.care||f.hide||f.age&&f.age<18)}
 // Conta e permissão primeiro. Sem elas, diz o caminho em vez de falhar.
 function ready(then){
  if(!user)return modal('Entre na sua conta','<p>Para a Vivi ler fotos e registros, a IA precisa da sua conta. Sem conta, dá para anotar tudo à mão.</p>'+btn('access','login','Entrar na conta','primary wide')+btn('close',0,'Agora não','link wide'))
  if(!CareAI.wide())return CareAI.askConsent(then)
  then()
 }
 const left=r=>r.left!=null&&r.left<=5?line(r.left?'Restam '+r.left+(r.left===1?' pedido':' pedidos')+' à IA hoje.':'Esse foi o último pedido à IA de hoje.'):''
 const bullets=a=>'<ul class="viviList">'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'
 const waiting=text=>'<div class="viviWait" role="status">'+face(0,76)+'<p>'+text+'</p></div>'

 // ---------- Foto
 const PHOTO={
  '':['Foto para a Vivi','Prato, caixa de remédio, receita, exame, vacina ou o visor do aparelho. Ela descobre o que é.'],
  comida:['Foto do prato','Tire de cima, com o prato inteiro e boa luz. As calorias são uma estimativa.'],
  receita:['Foto do remédio ou da receita','Pode ser a caixa ou a receita. Confira tudo antes de salvar: letra de médico engana.'],
  exame:['Foto do laudo','Uma página por vez, reta e sem sombra. Os resultados ficam só neste aparelho.']
 }
 let meal='',whoFor
 on('carePhoto',v=>{
  const [kind,when='']=String(v||'').split('|');meal=when;whoFor=Care.photoWho?.()
  ready(()=>pick(PHOTO[kind]?kind:''))
 })
 function pick(kind){
  const [title,text]=PHOTO[kind]
  modal(title,line(text)+'<input hidden id="viviPick" type="file" accept="image/*"><button type="button" class="viviDrop" id="viviOpen">'+icon('camera',34)+'<b>Tirar ou escolher foto</b></button>'+
   (kind==='comida'?'':line('Antes de enviar, você pode cobrir nome, CPF e outros dados com o dedo.')),null,0,1)
  const input=document.getElementById('viviPick')
  document.getElementById('viviOpen').onclick=()=>input.click()
  input.onchange=async()=>{
   const file=input.files[0];if(!file)return
   try{const image=await open(file);if(input.isConnected)cover(image,kind)}catch{warn('Não consegui abrir essa foto. Tente outra.')}
  }
 }
 async function open(file){
  if(file.size>30e6)throw Error('size')
  const url=URL.createObjectURL(file)
  try{
   const img=new Image();img.src=url;await img.decode()
   const scale=Math.min(1,1700/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale))
   const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height)
   return c
  }finally{URL.revokeObjectURL(url)}
 }
 // Cobrir dados: o dedo pinta por cima e é essa imagem, já pintada, que sai do aparelho.
 function cover(image,kind){
  modal(kind==='comida'?'Ficou boa?':'Cubra seus dados',(kind==='comida'?'':line('Passe o dedo sobre nome, CPF, endereço e carteirinha. Deixe os remédios e os resultados à mostra.'))+
   '<div class="viviPhoto"><canvas aria-label="Foto escolhida"></canvas></div>'+
   '<button type="button" class="primary wide" id="viviSend">'+icon('spark',18)+'Ler com a Vivi</button><div class="workBtns"><button type="button" class="link" id="viviClean" hidden>Tirar a pintura</button><button type="button" class="link" id="viviAgain">Trocar foto</button></div>'+
   line('A foto vai para a IA do Google e não fica guardada na Unyo.'),null,0,1)
  const c=dlg.querySelector('.viviPhoto canvas'),x=c.getContext('2d'),clean=document.getElementById('viviClean')
  c.width=image.width;c.height=image.height;x.drawImage(image,0,0)
  let last=null
  const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
  const paint=(a,b)=>{x.strokeStyle='#19191e';x.lineCap='round';x.lineWidth=Math.max(c.width,c.height)*.035;x.beginPath();x.moveTo(...a);x.lineTo(b[0]+.1,b[1]);x.stroke();clean.hidden=false}
  if(kind!=='comida'){
   c.classList.add('paint')
   c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{};last=at(e);paint(last,last)}
   c.onpointermove=e=>{if(last){const p=at(e);paint(last,p);last=p}}
   c.onpointerup=c.onpointercancel=()=>{last=null}
  }
  clean.onclick=()=>{x.drawImage(image,0,0);clean.hidden=true}
  document.getElementById('viviAgain').onclick=()=>pick(kind)
  document.getElementById('viviSend').onclick=()=>read(c,image,kind)
 }
 function encode(c){
  for(const q of [.84,.7,.55]){const s=c.toDataURL('image/jpeg',q).split(',')[1];if(s.length<3.6e6)return s}
  throw 413
 }
 async function read(c,original,kind){
  const owner=user?.id,when=meal
  let image
  try{image=encode(c)}catch(e){return warn(failed(e))}
  // A foto continua na tela: a Vivi aparece na borda, procurando.
  modal('Lendo a foto','<div class="viviLook"><img alt="" src="data:image/jpeg;base64,'+image+'"></div>'+waiting({comida:'Procurando os alimentos.',receita:'Lendo nomes, doses e horários.',exame:'Procurando os resultados e as faixas.'}[kind]||'Vendo o que tem na foto.'),null,0,1)
  const anchor=dlg.querySelector('.viviWait'),alive=()=>anchor?.isConnected&&dlg.open&&user?.id===owner
  let r
  try{r=await ask('foto',{image,kind:kind==='receita'?'receita':kind,hide:quiet()})}
  catch(e){
   if(!alive())return
   modal('Não deu certo','<p>'+esc(failed(e))+'</p><button type="button" class="primary wide" id="viviRetry">Tentar de novo</button>'+btn('careMore',0,'Registrar à mão','soft wide'),null,0,1)
   document.getElementById('viviRetry').onclick=()=>cover(c,kind)
   return
  }
  if(!alive())return
  // Cada item recebe a data da foto só quando ela estava escrita. Refeição usa o dia aberto no diário.
  const cards=(r.care||[]).map(x=>({...x,...(x.type!=='consulta'&&x.date>day()?{date:''}:{}),...(x.type==='refeicao'?{date:when||''}:{}),...(quiet()?{kcal:0,protein:0,carbs:0,fat:0}:{}),...(x.type==='remedio_novo'&&whoFor!==undefined?{who:whoFor}:{})})).filter(x=>CareAI.describe(x)||x.type==='consulta'&&x.text)
  if(r.labs?.length)return labs(r,anchor)
  if(!cards.length){
   modal(r.legivel===false?'A foto não ficou legível':'Não achei o que registrar','<p>'+esc(r.fala||'Tente outra foto, mais de perto e com boa luz.')+'</p><button type="button" class="primary wide" id="viviRetry">'+icon('camera',18)+'Tirar outra</button>'+btn('careMore',0,'Registrar à mão','soft wide'),null,0,1)
   document.getElementById('viviRetry').onclick=()=>pick(kind)
   return
  }
  // Na conversa a pessoa confirma, corrige ou responde o que faltou, como em qualquer outro registro.
  window.chatScope=null
  const log=state.logs[0]??=[],now=Date.now()
  const pending=cards.filter(x=>x.type==='consulta'&&!(x.date>=day())),rest=cards.filter(x=>!pending.includes(x))
  log.push({agent:-1,text:'Foto enviada',ts:now,private:true},{agent:0,local:true,private:true,text:(r.fala||'Li a foto.')+' Confira antes de confirmar.',ts:now+1},...CareAI.bubbles(rest,now+2))
  for(const x of pending)log.push({agent:0,local:true,private:true,cact:{type:'marcar',text:x.text},text:CareAI.describe({type:'marcar',text:x.text}),ts:now+30})
  save();chat(0)
  const fresh=[...document.querySelectorAll('.history .bubble')].slice(-cards.length-1)
  fresh.forEach((b,j)=>{b.style.animationDelay=(.12+j*.18)+'s';b.classList.add('reply')})
 }
 // Pedido de exame ou encaminhamento ainda sem data: abre a consulta já com o nome.
 CareAI.ACTIONS.marcar={say:x=>x.text&&'Pedido · '+x.text+'. Quer marcar a data?',ok:'Marcar',go:x=>['visitFrom',x.text]}
 on('visitFrom',text=>form('Marcar',field('O que é','name',text,'text','required maxlength="80"')+'<div class="two">'+field('Dia','date',shift(day(),7),'date','required min="'+day()+'"')+field('Hora · opcional','time','','time')+'</div>'+field('Local · opcional','place','','text','maxlength="80"'),'Marcar',d=>
  change(()=>state.tasks.push({name:d.name.trim(),date:d.date,time:d.time||'',done:false,agent:0,visit:Care.uid(),...(d.place.trim()?{place:d.place.trim()}:{})}),'Na sua agenda')))
 function labs(r,anchor){
  const go=(date,at)=>ViviHistory.fromPhoto(r.labs.map(x=>({...x,date,origin:'Foto'})),at,r.fala)
  if(r.data&&r.data<=day())return go(r.data,anchor)
  modal('Quando foi a coleta?','<form id="viviDate">'+line('Não achei a data na foto. Ela fica perto do seu nome ou no fim do laudo.')+field('Data da coleta','date','','date','required max="'+day()+'"')+submit('Conferir resultados')+'</form>',d=>{go(d.date,document.getElementById('viviDate'))},0)
 }

 const point=(title,text)=>'<div class="viviPoint"><b>'+esc(title)+'</b><p>'+esc(text)+'</p></div>'

 // ---------- Explicar um exame
 // Onde o valor cai em relação à faixa impressa no laudo. Sem faixa, só o número.
 function scale(x){
  if(x?.low==null)return ''
  const span=x.high-x.low,lo=x.low-span*.55,hi=x.high+span*.55,at=Math.max(3,Math.min(97,(x.value-lo)*100/(hi-lo))),a=(x.low-lo)*100/(hi-lo),b=(x.high-lo)*100/(hi-lo)
  return '<div class="viviScale" role="img" aria-label="Faixa do laudo de '+localNum(x.low)+' a '+localNum(x.high)+'"><i style="left:'+a+'%;right:'+(100-b)+'%"></i><b style="left:'+at+'%"></b><span style="left:'+a+'%">'+localNum(x.low)+'</span><span style="left:'+b+'%">'+localNum(x.high)+'</span></div>'
 }
 const position=x=>x?.low==null?'Sem faixa informada no laudo':x.value<x.low?'Abaixo da faixa do laudo':x.value>x.high?'Acima da faixa do laudo':'Dentro da faixa do laudo'
 function explain(lines,name,x){
  ready(()=>{
   modal('Entender '+esc(name),line('Só estas linhas vão para a IA. Seu nome não vai.')+'<pre class="careReport">'+esc(lines.join('\n'))+'</pre><button type="button" class="primary wide" id="viviExplain">'+icon('spark',18)+'Explicar</button>'+btn('close',0,'Agora não','link wide'),null,0,1)
   document.getElementById('viviExplain').onclick=async()=>{
    modal('Entender '+esc(name),waiting('Preparando uma explicação simples.'),null,0,1)
    const anchor=dlg.querySelector('.viviWait')
    try{
     const r=await ask('exame',{lines})
     if(!anchor.isConnected||!dlg.open)return
     modal(esc(name),'<div class="arriving">'+(x?hero('Seu resultado',localNum(x.value)+(x.unit==='sem unidade'?'':' '+x.unit),position(x),scale(x)):'')+point('O que ele mostra',r.oque)+point('O que dá para dizer',r.leitura)+(r.influencia?.length?point('O que pode mexer nesse número',r.influencia.join('. ').replace(/\.\./g,'.')+'.'):'')+'</div>'+(r.perguntas?.length?'<h3 class="careSub">Pergunte a quem pediu o exame</h3>'+r.perguntas.map(q=>'<div class="viviAsk">'+icon('chat',17)+'<span>'+esc(q)+'</span></div>').join(''):'')+
      btn('visit',0,'Planejar consulta','primary wide')+left(r)+'<p class="careFoot">A IA pode errar. Só um profissional interpreta o exame com a sua história.</p>',null,0,1)
    }catch(e){if(anchor.isConnected&&dlg.open)modal('Não deu certo','<p>'+esc(failed(e))+'</p>'+btn('close',0,'Fechar','primary wide'))}
   }
  })
 }

 // ---------- Leitura do mês
 // O mesmo resumo da consulta, sem o nome, e sem peso para quem pediu para não ver.
 function lines(){
  const out=Care.report().split('\n').slice(1).filter(s=>s.trim()&&!/^Registros feitos/.test(s)&&!(quiet()&&/^- Peso/.test(s)))
  for(const x of Care.discoveries().list.slice(0,3))out.push('Padrão calculado pelo app: '+x.text+' ('+x.days+' dias)')
  const t=trial();if(t&&result(t).text)out.push('Teste em andamento: '+t.name+'. '+result(t).text)
  if(quiet())out.unshift('Não fale de comida, calorias, peso ou exercício com esta pessoa. Ela precisa de acompanhamento profissional ou pediu para não ver.')
  return out.map(s=>s.slice(0,400)).slice(0,70)
 }
 const recorded=()=>Array.from({length:30},(_,i)=>shift(day(),-i)).filter(d=>{const e=Care.entry(d);return e&&!e.sample&&Object.keys(e).length||state.doses?.[d]}).length
 on('healthRead',again=>{
  const saved=state.healthRead
  if(saved&&!+again)return showRead(saved)
  const n=recorded()
  if(n<5)return modal('Ainda é cedo','<p>A Vivi precisa de pelo menos 5 dias com registros para dizer algo útil. Você tem '+n+'.</p>'+btn('careMore',0,'Registrar agora','primary wide'))
  ready(()=>{
   const data=lines()
   modal('Leitura da Vivi',line('Ela lê os últimos 30 dias e conta o que mudou, com os números.')+'<details class="foldy"><summary>Ver o que vai para a IA'+icon('right',15)+'</summary><pre class="careReport">'+esc(data.join('\n'))+'</pre></details><button type="button" class="primary wide" id="viviGo">'+icon('spark',18)+'Ler meu mês</button>',null,0,1)
   document.getElementById('viviGo').onclick=async()=>{
    const owner=user?.id
    modal('Leitura da Vivi',waiting('Olhando seus últimos 30 dias.'),null,0,1)
    const anchor=dlg.querySelector('.viviWait')
    try{
     const r=await ask('leitura',{lines:data})
     if(user?.id!==owner)return
     state.healthRead={date:day(),days:n,top:headline(),resumo:r.resumo,pontos:r.pontos,passo:r.passo,teste:r.teste,perguntas:r.perguntas};save()
     if(anchor.isConnected&&dlg.open){render(false);showRead(state.healthRead,r)}
    }catch(e){if(anchor.isConnected&&dlg.open)modal('Não deu certo','<p>'+esc(failed(e))+'</p>'+btn('healthRead',1,'Tentar de novo','primary wide'))}
   }
  })
 })
 // O número grande vem dos registros, não da IA.
 function headline(){
  const days=Array.from({length:30},(_,i)=>shift(day(),-i)),vals=f=>days.map(f).filter(n=>n!=null),avg=a=>a.reduce((x,y)=>x+y,0)/a.length
  const sleep=vals(d=>Care.entry(d)?.sleep),mood=vals(d=>Care.entry(d)?.mood)
  if(sleep.length>=5)return ['Seu sono em 30 dias',Tracker.dur(avg(sleep)),'por noite, em '+sleep.length+' noites anotadas']
  if(mood.length>=5)return ['Seu humor em 30 dias',Care.moods[Math.round(avg(mood))],'na média de '+mood.length+' dias']
  return ['Seus últimos 30 dias',recorded()+' dias','com algum registro']
 }
 function showRead(r,fresh={}){
  const next=nextVisit()
  const top=r.top||headline()
  modal('Leitura da Vivi','<div class="arriving">'+hero(...top)+'<p class="viviLead">'+esc(r.resumo)+'</p>'+r.pontos.map(p=>point(p.titulo,p.texto)).join('')+
   '<div class="viviStep"><small>Um passo para esta semana</small><b>'+esc(r.passo)+'</b></div></div>'+(r.perguntas?.length?'<h3 class="careSub">Para levar ao médico</h3>'+r.perguntas.map(q=>'<div class="viviAsk">'+icon('chat',17)+'<span>'+esc(q)+'</span></div>').join(''):'')+
   (r.teste&&!trial()?btn('trialNew','sugerido',icon('check',17)+'Testar por 14 dias','primary wide'):'')+
   (r.perguntas?.length?btn('readToVisit',0,next?'Guardar perguntas na consulta':'Marcar consulta com as perguntas','soft wide'):'')+
   (r.date<day()?btn('healthRead',1,'Ler de novo','link wide'):'')+left(fresh)+'<p class="careFoot">Leitura de '+fmt(r.date,{day:'numeric',month:'long'})+', com '+r.days+' dias de registros. A IA pode errar e não faz diagnóstico.</p>',null,0,1)
 }
 const nextVisit=()=>state.tasks.filter(t=>t.visit&&!t.who&&!t.done&&t.date>=day()).sort((a,b)=>a.date.localeCompare(b.date))[0]
 const addAsk=(t,list)=>{t.ask=[t.ask,...list.filter(q=>!(t.ask||'').includes(q))].filter(Boolean).join('\n').slice(0,1500)}
 on('readToVisit',()=>{
  const list=state.healthRead?.perguntas||[],t=nextVisit()
  if(t)return change(()=>addAsk(t,list),'Perguntas guardadas em '+t.name)
  form('Marcar consulta',field('Médico ou especialidade','name','','text','required maxlength="80" placeholder="Ex.: clínico geral"')+field('Dia','date',shift(day(),7),'date','required min="'+day()+'"'),'Marcar com as perguntas',d=>change(()=>{const v={name:d.name.trim(),date:d.date,time:'',done:false,agent:0,visit:Care.uid()};addAsk(v,list);state.tasks.push(v)},'Consulta marcada, com as perguntas'))
 })

 // ---------- Consulta: antes e depois. O que já foi escrito na folha é guardado antes de sair dela.
 const typed=id=>{const t=state.tasks.find(t=>t.visit===id);if(!t)return null;for(const k of ['place','ask','said']){const v=dlg.querySelector('[name="'+k+'"]')?.value.trim();if(v)t[k]=v}return t}
 on('visitAsk',id=>{
  const t=typed(id);if(!t)return;save()
  ready(async()=>{
   modal('Perguntas para a consulta',waiting('Montando perguntas a partir dos seus registros.'),null,0,1)
   const anchor=dlg.querySelector('.viviWait')
   try{
    const r=await ask('consulta',{lines:['Consulta: '+t.name,...(t.ask?['Ela já anotou: '+t.ask]:[]),...(t.who?['A consulta é de outra pessoa, de quem ela cuida. Não use registros dela.',...Care.meds().filter(m=>m.who===t.who&&!m.paused).map(m=>'Remédio de quem vai à consulta: '+[m.name,m.dose,Care.often(m)].filter(Boolean).join(', '))]:lines())]})
    if(!anchor.isConnected||!dlg.open)return
    modal('Escolha as perguntas','<form>'+r.perguntas.map((q,i)=>Desk.check('q'+i,q,true)).join('')+(r.levar?.length?'<h3 class="careSub">O que levar</h3>'+bullets(r.levar):'')+left(r)+submit('Guardar na consulta')+'</form>',d=>{
     const list=r.perguntas.filter((_,i)=>d['q'+i]);if(!list.length)return warn('Marque pelo menos uma.')
     const now=state.tasks.find(t=>t.visit===id);if(!now)return warn('A consulta mudou. Abra de novo.')
     change(()=>addAsk(now,list),'Perguntas guardadas')
    },0)
   }catch(e){if(anchor.isConnected&&dlg.open)modal('Não deu certo','<p>'+esc(failed(e))+'</p>'+btn('visitSheet',state.tasks.indexOf(t),'Voltar à consulta','primary wide'))}
  })
 })
 // O que o médico disse vira cartões para confirmar: remédio novo, retorno, exame, tarefa.
 on('visitSort',id=>{
  const t=typed(id);if(!t?.said)return warn('Escreva o que foi dito na consulta.')
  // Cortar no meio de uma dose seria pior do que não enviar.
  if(t.said.length>1300)return warn('O texto ficou longo para a IA. Deixe até 1.300 letras, só com o que precisa virar registro.')
  save()
  ready(()=>{
   window.chatScope=null;chat(0)
   aiReply(('Organize o que foi dito na consulta "'+t.name+'" em remédios, retorno, exames e tarefas para eu confirmar: '+t.said),LOG()[0]??=[])
  })
 })

 // ---------- Teste de 14 dias: uma mudança, uma medida, antes e durante
 const MEASURES=[['mood','Humor',d=>Care.entry(d)?.mood==null?null:Care.entry(d).mood+1,v=>localNum(+v.toFixed(1))+' de 5',.3,1],['sleep','Sono',d=>Care.entry(d)?.sleep,v=>Tracker.dur(v),.25,1],['move','Movimento',Care.movement,v=>Math.round(v)+' min',5,1]]
 const SHORT={humor:'mood',sono:'sleep',movimento:'move'}
 const trial=()=>state.trial||null
 const ends=t=>shift(t.start,t.days-1)
 function measure(t){
  if(!t.measure.startsWith('symptom:'))return MEASURES.find(m=>m[0]===t.measure)||MEASURES[0]
  const name=t.measure.slice(8)
  return [t.measure,name,d=>{const e=Care.entry(d);return e&&Object.keys(e).length?+!!e.symptoms?.some(s=>plain(s.name)===plain(name)):null},v=>Math.round(v*100)+'% dos dias',.1,-1]
 }
 function result(t){
  const m=measure(t),avg=a=>a.reduce((x,y)=>x+y,0)/a.length
  const before=Array.from({length:14},(_,i)=>m[2](shift(t.start,-i-1))).filter(n=>n!=null),during=Object.keys(t.log||{}).filter(d=>d>=t.start&&d<=ends(t)).map(m[2]).filter(n=>n!=null)
  if(before.length<4||during.length<4)return {before:before.length,during:during.length,text:''}
  const a=avg(before),b=avg(during),diff=b-a
  return {before:before.length,during:during.length,pair:[[a,m[3](a)],[b,m[3](b)]],name:m[1],text:m[1]+': '+m[3](a)+' antes e '+m[3](b)+' nos dias em que você fez.',verdict:Math.abs(diff)<m[4]?'Quase não mudou.':diff*m[5]>0?'Parece ter melhorado.':'Não parece ter ajudado.'}
 }
 const DRUG=/\b(?:parar|suspender|cortar|reduzir|diminuir|dobrar|aumentar|tomar)\b.*\b(?!cafeina|rotina|proteina|alcool|piscina|cortina)\w{3,}(?:ina|pam|lam|azol|sartana|pril|olol|statina)\b/
 const risky=s=>/remedio|medicament|comprimid|\bdose|insulin|jejum|antidepress|ansiolit|parar de tomar|sem comer|caloria|dieta|so (?:com )?agua|pular (?:o |a )?(?:cafe|almoco|lanche|jantar|refeic)|melatonina|suplement|laxante|vomit|emagrec/.test(plain(s))||DRUG.test(plain(s))||quiet()&&/comer|comida|peso|treino|exercici/.test(plain(s))||Care.meds().some(m=>m.name.length>3&&plain(s).includes(plain(m.name)))
 on('trialNew',v=>{
  const s=v==='sugerido'?state.healthRead?.teste:null,body=Care.symptoms(30).slice(0,3)
  const options=[...MEASURES.map(m=>[m[0],m[1]]),...body.map(x=>['symptom:'+x.name,x.name])],picked=Math.max(0,options.findIndex(o=>o[0]===SHORT[s?.medida]))
  form('Teste de 14 dias',line('Mude uma coisa só e veja se faz diferença para você. A Vivi compara com os 14 dias anteriores.')+
   field('O que você vai fazer?','name',s?.nome||'','text','required maxlength="60" placeholder="Ex.: desligar o celular às 22h"')+option('O que observar','measure',options.map(o=>o[1]),picked)+
   line('Mudança em remédio, dose ou jejum só com o seu médico.'),'Começar hoje',d=>{
    if(risky(d.name))return warn('Isso precisa ser combinado com seu médico. Escolha um hábito do dia a dia.')
    change(()=>{state.trial={id:Care.uid(),name:d.name.trim(),measure:options[+d.measure][0],start:day(),days:14,log:{}}},'Teste começou. Marque quando fizer.')
   })
 })
 on('trialMark',d=>{
  const t=trial();if(!t)return
  const was=t.log?.[d],cell=dlg.open&&dlg.querySelector('.viviDays [data-v="'+d+'"]')
  t.log??={};if(was)delete t.log[d];else t.log[d]=1
  if(!save())return
  // Na folha, só o dia tocado reage. Na tela de Hoje, a linha recebe o selo.
  if(cell){
   cell.classList.toggle('on',!was);cell.classList.toggle('justChecked',!was);cell.innerHTML=was?String(1+Math.round((new Date(d+'T12:00')-new Date(t.start+'T12:00'))/864e5)):icon('check',17)
   const box=dlg.querySelector('.viviResult'),widths=[...box.querySelectorAll('.vTraining b')].map(b=>b.style.width);box.classList.add('calm');box.innerHTML=outcome(t)
   if(!Motion.reduced())box.querySelectorAll('.vTraining b').forEach((b,i)=>widths[i]&&b.animate([{width:widths[i]},{width:b.style.width}],{duration:440,easing:Gestos.EASE}))
   render(false);return
  }
  render(false)
  if(!was)document.querySelector('[data-act=trialMark]')?.closest('.careDose')?.classList.add('justChecked')
 })
 // Duas barras na mesma escala. A de agora chega depois.
 function outcome(t){
  const r=result(t),did=Object.keys(t.log||{}).length
  if(!r.text)return hero(t.name,did+' de '+t.days,did===1?'dia feito':'dias feitos')+line('Para comparar, falta '+measure(t)[1].toLowerCase()+' anotado: '+Math.min(4,r.before)+' de 4 dias antes e '+Math.min(4,r.during)+' de 4 no teste.')
  const top=Math.max(...r.pair.map(p=>p[0]),.01)
  return hero(t.name,r.verdict.replace(/\.$/,''),did+' de '+t.days+' dias feitos')+'<div class="viviCompare"><b>'+esc(r.name)+'</b>'+r.pair.map(([v,text],i)=>'<div class="vTraining"><span>'+(i?'No teste':'Antes')+'</span><i><b style="width:'+Math.max(3,v*100/top)+'%"></b></i><strong>'+esc(text)+'</strong></div>').join('')+'</div>'
 }
 on('trialSheet',()=>{
  const t=trial();if(!t)return Desk.run('trialNew','')
  const r=result(t),over=day()>ends(t),days=Array.from({length:t.days},(_,i)=>shift(t.start,i))
  modal('Teste de 14 dias','<div class="viviResult">'+outcome(t)+'</div><h3 class="careSub">Em que dias você fez?</h3>'+
   '<div class="viviDays">'+days.map((d,i)=>d>day()?'<span>'+(i+1)+'</span>':btn('trialMark',d,t.log?.[d]?icon('check',17):String(i+1),(t.log?.[d]?'on':'')+(d===day()?' now':''),fmt(d,{day:'numeric',month:'long'})+(t.log?.[d]?', feito':', marcar como feito'))).join('')+'</div>'+
   btn('trialEnd',0,over?'Guardar resultado e encerrar':'Encerrar teste',over?'primary wide':'link wide')+(r.text?'<p class="careFoot">É só um sinal seu, não uma prova. Outras coisas também mudam.</p>':''),null,0,1)
 })
 on('trialEnd',()=>{
  const undo=checkpoint(['trial','trials'])
  if(change(()=>{const t=trial(),r=result(t);if(r.text)(state.trials??=[]).push({name:t.name,start:t.start,end:day()<ends(t)?day():ends(t),text:r.text,verdict:r.verdict});state.trials=(state.trials||[]).slice(-20);delete state.trial}))note('Teste encerrado',undo)
 })
 function todayTrial(){
  const t=trial();if(!t)return ''
  const n=Math.round((new Date(day()+'T12:00')-new Date(t.start+'T12:00'))/864e5)+1,did=!!t.log?.[day()]
  if(n>t.days)return '<section class="workPanel careSoon">'+row('trialSheet',0,'Seu teste terminou','Veja se fez diferença')+'</section>'
  return '<section class="workPanel"><div class="careDose'+(did?' taken':'')+'">'+btn('trialMark',day(),icon('check',17),'careCheck',(did?'Desmarcar ':'Marcar como feito: ')+esc(t.name))+Desk.link('trialSheet',0,'<span>'+esc(t.name)+'<small>Teste, dia '+n+' de '+t.days+'</small></span>','careName')+'</div></section>'
 }
 function evolution(){
  const r=state.healthRead,t=trial(),done=(state.trials||[]).slice(-3).reverse()
  return '<section class="workPanel viviRead">'+face(0,88)+(r?'<small>'+icon('spark',16)+'Leitura de '+fmt(r.date,{day:'numeric',month:'short'})+'</small><h2>'+esc(r.resumo.split(/(?<=[.!?])\s/)[0])+'</h2>'+Desk.buttons(btn('healthRead',0,'Ver leitura','action'),r.date<day()?btn('healthRead',1,'Atualizar','soft'):''):
   '<small>'+icon('spark',16)+'Leitura da Vivi</small><h2>O que seus últimos 30 dias dizem?</h2>'+line('Sono, humor, sintomas, remédios e medidas em um texto curto, com os números.')+Desk.buttons(btn('healthRead',0,'Ler meu mês','action')))+'</section>'+
   panel('Teste de 14 dias',t?row('trialSheet',0,t.name,day()>ends(t)?'Terminou. Veja o resultado':'Feito em '+Object.keys(t.log||{}).length+' dias'):line('Escolha um hábito e descubra se ele muda seu humor, seu sono ou um sintoma.')+Desk.buttons(btn('trialNew','','Começar um teste','soft'))+
   done.map(x=>'<div class="careLine tall"><span>'+esc(x.name)+'</span><b>'+esc(x.verdict)+'</b></div>').join(''))
 }
 const sheet=(title,html)=>modal(title,html,null,0,1)
 return {sheet,hero,explain,evolution,todayTrial,lines,result}
})()
