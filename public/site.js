const $=s=>document.querySelector(s),names='Juno Vivi Nico Lume Pipa Sol Zuri'.split(' ')
const agents=[
['Coordenação','Conte o que você quer fazer. Juno reúne os agentes certos para montar um plano com você.','#e8e2ff',6],
['Saúde e bem-estar','Vivi ajuda a encaixar pequenos hábitos no seu dia, de uma pausa para alongar a uma caminhada curta.','#d7f9eb',0],
['Finanças','Nico ajuda a entender seus gastos e a dividir uma meta de economia em parcelas mensais.','#deebff',1],
['Produtividade','Lume organiza as prioridades e propõe blocos de foco para você começar uma tarefa por vez.','#ffe4d1',2],
['Estudos','Pipa propõe exercícios curtos e perguntas para você revisar uma matéria ou praticar um idioma.','#ffe3ef',4],
['Lazer','Sol encontra espaço na agenda para um disco novo, um passeio gratuito ou uma pausa.','#fff0c4',5],
['Negócios · Premium e Business','Zuri ajuda a investigar uma ideia de negócio, conversar com clientes e planejar um primeiro teste.','#eee6ff',3]]
const img=i=>'<img alt="" src="marca/vetores/'+names[i]+'.svg">'
const positions=[[6,41,34,17,-6,31,37,40],[0,20,6,18,-14,8,23,34],[1,63,5,18,13,61,24,34],[3,4,-16,19,-11,-2,-6,29],[2,32,-18,20,6,22,-9,30],[4,50,-15,18,-5,47,-7,30],[5,77,-16,19,11,72,-5,30]]
let active=0
for(const [i,x,y,w,r,mx,my,ms] of positions){
 const b=document.createElement('button')
 b.className='doll';b.setAttribute('aria-label',names[i])
 b.style.cssText='--x:'+x+'%;--y:'+y+'%;--size:'+w+'%;--r:'+r+'deg;--mx:'+mx+'%;--my:'+my+'%;--ms:'+ms+'%;--speed:'+(2+i*.21)+'s;--delay:'+i*.064+'s'
 b.onclick=()=>{choose(i);location.hash='equipe'}
 $('#cast').append(b)
}
const svg=["<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#18181c\" d=\"M4 49C4 23 26 7 56 7S96 28 96 51C96 78 81 91 58 91H47L28 99Q21 102 22 86Q4 76 4 49Z\"/><g transform=\"translate(50 49)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#00b68c\" d=\"M5 59C5 22 44 6 79 8Q95 9 95 26C95 72 76 96 44 96C21 96 5 82 5 59Z\"/><g transform=\"translate(51 52)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#2464fa\" d=\"M4 65V48Q4 34 20 27L63 9Q94 -2 96 33V62Q96 86 72 90L34 96Q4 99 4 65Z\"/><g transform=\"translate(51 54)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#ff6024\" d=\"M4 59C2 40 16 30 32 30C42 -3 84 1 84 33C110 47 95 83 72 81C52 110 9 96 14 72Q5 69 4 59Z\"/><g transform=\"translate(51 55)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#ec3981\" d=\"M5 44C5 17 30 3 50 21C74 1 95 22 95 44Q95 75 64 93Q50 101 36 93Q5 76 5 44Z\"/><g transform=\"translate(50 53)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#ffa916\" d=\"M3 61C3 35 24 11 50 11S97 35 97 61Q97 90 72 90H28Q3 90 3 61Z\"/><g transform=\"translate(50 57)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>", "<svg class=\"face\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><path fill=\"#8054ed\" d=\"M7 38Q7 10 36 10H43Q54 10 60 21L65 30Q69 37 79 38Q95 40 95 60V71Q95 94 71 94H35Q7 94 7 68Z\"/><g transform=\"translate(46 59)\"><rect x=\"-24\" y=\"-13\" width=\"48\" height=\"26\" rx=\"13\" fill=\"white\"/><rect x=\"-12\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/><rect x=\"5\" y=\"-7.0\" width=\"7\" height=\"14\" rx=\"3.5\" fill=\"#161619\"/></g></svg>"]
document.querySelectorAll('.doll').forEach((el,j)=>el.innerHTML=svg[positions[j][0]])
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
 document.addEventListener('pointermove',e=>{
  $('.hero').style.setProperty('--dx',6*(e.clientX/innerWidth-.5)+'px')
  $('.hero').style.setProperty('--dy',5*(e.clientY/innerHeight-1)+'px')
 })
}
const audio=new Audio(),listen=$('#listen')
function stop(){audio.pause();audio.currentTime=0;listen.textContent='Ouvir voz'}
audio.onended=stop
listen.onclick=async()=>{
 if(!audio.paused)return stop()
 listen.textContent='Pausar voz'
 try{await audio.play()}catch{stop();$('#notice').textContent='Toque de novo para ouvir.'}
}
names.forEach((n,i)=>{
 const b=document.createElement('button')
 b.innerHTML=img(i)+n;b.onclick=()=>choose(i);$('#choices').append(b)
})
function choose(i){
 active=i;stop()
 const [role,txt,color,id]=agents[i]
 audio.src='app/'+id+'.mp3'
 $('#art').innerHTML=svg[i];$('#special').textContent=role;$('#name').textContent=names[i];$('#description').textContent=txt;$('#notice').textContent=''
 $('#equipe').style.background=color
 Array.from($('#choices').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
}
choose(0)
$('#zuri').onclick=()=>choose(6)
const modal=$('dialog'),video=$('video')
let request,url
async function film(src,poster){
 stop();modal.showModal();video.poster=poster
 $('#status').textContent='Carregando filme…'
 request=new AbortController()
 const signal=request.signal
 try{
  let res=await fetch(src,{signal})
  if(!res.ok)throw Error()
  const blob=await res.blob()
  if(signal.aborted)return
  url=URL.createObjectURL(blob.slice(0,blob.size,'video/mp4'));video.src=url
 }catch{if(signal.aborted)return;video.src=src}
 $('#status').textContent=''
 video.play().catch(()=>{})
}
$('#watch').onclick=()=>film('unyo/Equipe.mp4','unyo/instagram/Capa-Equipe.jpg')
$('#short').onclick=()=>film('unyo/'+names[active]+'.mp4','unyo/'+names[active]+'.jpg')
// O filme do Business ainda não está no repositório: o botão leva aos planos.
$('#bizfilm').onclick=()=>$('#planos').scrollIntoView()
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>{request.abort();video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url)}
const scenarios=[
 ['Viajar','Quero viajar em julho.',[5,'Escolher dois destinos para comparar.'],[2,'Calcular transporte e hospedagem.'],[3,'Reservar uma noite para decidir o roteiro.']],
 ['Estudar','Tenho prova amanhã.',[4,'Listar três dúvidas sobre a matéria.'],[3,'Estudar por 25 minutos sem distrações.'],[1,'Fazer uma pausa para alongar.']],
 ['Economizar','Quero gastar menos este mês.',[2,'Somar os gastos da última semana.'],[3,'Reservar 15 minutos para revisar o orçamento.'],[5,'Escolher um passeio gratuito para sábado.']]]
let index=0
const done=scenarios.map(()=>[false,false,false])
function change(k){
 index=k
 Array.from($('#goals').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
 let [_,question,...steps]=scenarios[k]
 $('#chat').innerHTML='<div class="msg mine">'+question+'</div>'+steps.map(([i,task],j)=>'<div class="msg" style="background:'+agents[i][2]+';animation-delay:'+(.18+j*.28)+'s"><b>'+img(i)+names[i]+'</b>'+task+'</div>').join('')
 $('#items').innerHTML=steps.map(([,task],j)=>'<label><input type="checkbox" '+(done[k][j]?'checked':'')+'><span>'+task+'</span></label>').join('')
 $('#tasks').hidden=true;$('#save').style.display='flex';$('#chat').hidden=false
}
scenarios.forEach(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>change(i);$('#goals').append(b)})
change(0)
function progress(){
 done[index]=Array.from(document.querySelectorAll('#items input'),el=>el.checked)
 $('#progress').textContent='Minha rotina · '+done[index].filter(Boolean).length+' de 3 concluídas'
}
$('#items').onchange=progress
$('#save').onclick=()=>{$('#chat').hidden=true;$('#save').style.display='none';$('#tasks').hidden=false;progress()}
$('#back').onclick=()=>change(index)
$('#trio').innerHTML=img(6)+img(2)+img(1)
for(let k=0;k<3;k++){
 const ring=document.createElement('div')
 ring.className='orbit';ring.style.cssText='left:'+k*28+'%;top:'+(k===1?0:37)+'%;animation-delay:-'+k*4+'s'
 ring.innerHTML='<b>'+'ABC'[k]+'</b>'+names.map((n,j)=>{let angle=j*2*Math.PI/7;return '<img alt="" style="left:'+(37.5+50*Math.cos(angle))+'%;top:'+(37.5+50*Math.sin(angle))+'%" src="marca/vetores/'+n+'.svg">'}).join('')
 $('#network').append(ring)
}
function menu(open){
 const bar=$('#menu'),hamb=$('#hamb')
 if(open===(hamb.getAttribute('aria-expanded')==='true'))return
 hamb.setAttribute('aria-expanded',open)
 bar.getAnimations().forEach(a=>a.cancel())
 bar.classList.add('open')
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){bar.classList.toggle('open',open);return}
 const motion=bar.animate([{transform:'scale(.32,.15)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:open?350:225,direction:open?'normal':'reverse',easing:'cubic-bezier(.22,.8,.24,1)'})
 motion.onfinish=()=>bar.classList.toggle('open',hamb.getAttribute('aria-expanded')==='true')
}
$('#hamb').onclick=()=>menu($('#hamb').getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!e.target.closest('#hamb'))menu(false)})
document.onkeydown=e=>{if(e.key==='Escape')menu(false)}
$('#inviteForm').addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.currentTarget,button=form.querySelector('button'),status=$('#inviteStatus')
 const data=new FormData(form)
 button.disabled=true;status.textContent='Enviando…'
 try{
  const res=await fetch(SUPABASE_URL+'/rest/v1/rpc/unyo_invite_request',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_email:data.get('email').trim(),p_kind:data.get('kind')}),signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw new Error()
  form.reset();status.textContent='Pedido recebido. Vamos avisar quando houver uma vaga.'
 }catch{status.textContent='Não foi possível confirmar seu pedido. Tente de novo mais tarde.'}
 finally{button.disabled=false}
})
