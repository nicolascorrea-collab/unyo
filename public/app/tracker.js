// Registros rápidos pelo chat ou por botão: água, sono e movimento.
// "bebi 300 ml", "bebi 2 copos", "dormi 23h e acordei 7h", "dormi 7 horas", "caminhei 30 min".
const Tracker=(()=>{
 const num=s=>+String(s).replace(',','.')
 const cup=()=>state.profile?.health?.cup||250,cup_=cup
 function entryOf(d=day()){state.diary??={};return state.diary[d]??={}}
 // "23h", "23:30", "23h30", "7" -> minutos do dia
 function clock(s){const m=String(s).match(/(\d{1,2})(?:\s*(?:h|:)\s*(\d{2})?)?/i);if(!m)return null;const h=+m[1],mi=+(m[2]||0);return h<24&&mi<60?h*60+mi:null}
 function hours(bed,wake){let d=wake-bed;if(d<=0)d+=1440;return Math.round(d/60*100)/100}
 const dur=h=>{const m=Math.round(h*60);return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0')+' min':'')}
 const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 function water(ml){const d=entryOf();d.water=Math.max(0,(d.water||0)+ml);(d.sips??=[]).push([Date.now(),ml]);if(d.sips.length>40)d.sips.shift();return d.water}
 // Janela da água: escolhe a quantidade, confirma, e dá para desfazer o que foi registrado hoje.
 function waterSheet(pre){
  const d=entryOf(),goal=state.profile?.health?.goal,cup=cup_(),w=d.water||0
  const amounts=[...new Set([100,200,cup,300,500])].sort((a,b)=>a-b)
  const sel=pre&&pre>0?pre:cup
  const log=(d.sips||[]).slice().reverse()
  modal('Água de hoje','<div class="wsum"><b>'+(w/1000).toFixed(w%1000?2:1).replace('.',',').replace(/0$/,'')+' L</b>'+(goal?'<span> de '+Setup.liters(goal)+'</span>':'')+'</div>'+
   (goal?'<div class="waterbar"><i style="width:'+Math.min(100,Math.round(w*100/goal))+'%"></i></div>':'')+
   '<p class="wq">Quanto você bebeu agora?</p><div class="flowchips wchips">'+amounts.map(v=>'<button type="button" class="chip'+(v===sel?' on':'')+'" data-ml="'+v+'">'+v+' ml'+(v===cup?' · copo':'')+'</button>').join('')+'</div>'+
   '<form>'+field('Ou digite (ml)','ml',sel,'number','required min="10" max="3000" inputmode="numeric"')+'<button class="primary wide">Confirmar</button></form>'+
   (log.length?'<p class="wq">Registrado hoje</p><div class="wlog">'+log.map(([ts,ml])=>'<div><span>'+new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</span><b>'+ml+' ml</b>'+btn('sip-undo',ts,icon('x',16),'round mini','Apagar '+ml+' ml')+'</div>').join('')+'</div>':''),f=>{
   const ml=Math.round(+f.ml);if(!(ml>0))return
   water(ml);if(save()){dlg.close();render(false);note('+'+ml+' ml de água')}
  })
  $('#inside').addEventListener('click',e=>{const b=e.target.closest('[data-ml]');if(!b)return;$('#inside form').ml.value=b.dataset.ml;$('#inside .wchips .on')?.classList.remove('on');b.classList.add('on')})
 }
 function undoSip(ts){const d=entryOf(),k=(d.sips||[]).findIndex(s=>s[0]==ts);if(k<0)return;const [,ml]=d.sips.splice(k,1)[0];d.water=Math.max(0,(d.water||0)-ml);if(save()){render(false);waterSheet();note('Apagado: '+ml+' ml')}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="sip-undo"]');if(b)undoSip(+b.dataset.v)})
 function sleep(h,bed,wake,date=day()){const d=entryOf(date);d.sleep=h;if(bed!=null){d.bed=hm(bed);d.wake=hm(wake)}else{delete d.bed;delete d.wake};return d}
 function move(min){const d=entryOf();d.move=(d.move||0)+min
  // Metas da Vivi em minutos (ex.: caminhar na semana) andam junto.
  for(const g of (state.goals||[]))if(g.agent===0&&g.unit==='min'){g.current=Math.round((g.current+min)*10)/10;(g.log??=[]).push([day(),min])}
  return d.move}
 function waterReply(total){const goal=state.profile?.health?.goal
  return goal?(total>=goal?'Meta de água cumprida hoje! '+Setup.liters(total)+' no total. 💧':'Anotado! Você está em '+Setup.liters(total)+' de '+Setup.liters(goal)+'. Faltam '+Setup.liters(goal-total)+'.'):'Anotado: '+Setup.liters(total)+' hoje. Conte seu peso nos ajustes da saúde para eu calcular sua meta.'}
 function sleepReply(h){return 'Registrei '+dur(h)+' de sono. '+(h<6?'Foi pouco. Tente deitar um pouco mais cedo hoje.':h<=9?'Boa noite de descanso!':'Dormiu bastante! Se o cansaço continuar, vale conversar com um médico.')}
 // Lê a mensagem do chat. Devolve as respostas ou null quando não é um registro.
 function read(text){
  const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const out=[],say=(agent,txt)=>out.push({agent,text:txt,ts:Date.now()+out.length})
  // Água
  if(/\b(bebi|tomei)\b/.test(t)&&/(agua|ml|copo|garrafa|litro|\bl\b)/.test(t)){
   let ml=null,m
   if(m=t.match(/(\d+(?:[.,]\d+)?)\s*ml/))ml=num(m[1])
   else if(m=t.match(/(\d+(?:[.,]\d+)?)\s*(?:l\b|litro)/))ml=num(m[1])*1000
   else{const n=(m=t.match(/(\d+|um|uma|dois|duas|tres)\s*(copo|garrafa)/))?({um:1,uma:1,dois:2,duas:2,tres:3})[m[1]]??num(m[1]):1;ml=n*(/garrafa/.test(t)?500:cup())}
   if(ml>0&&ml<=5000)say(0,waterReply(water(Math.round(ml))))
  }
  // Sono: horário de deitar e acordar, ou só as horas
  if(/\b(dormi|deitei)\b/.test(t)){
   const m=t.match(/(?:dormi|deitei)\D{0,12}?(\d{1,2}(?:\s*(?:h|:)\s*\d{0,2})?)\D{1,25}?(?:acordei|levantei)\D{0,12}?(\d{1,2}(?:\s*(?:h|:)\s*\d{0,2})?)/)
   const only=t.match(/dormi\s*(?:umas?|so|por)?\s*(\d+(?:[.,]\d+)?)\s*(?:h\b|hora)/)
   if(m&&!/hora/.test(t.slice(m.index,m.index+m[0].length))){const b=clock(m[1]),w=clock(m[2]);if(b!=null&&w!=null){const h=hours(b,w);if(h<=16){sleep(h,b,w);say(0,sleepReply(h))}}}
   else if(only){const h=num(only[1]);if(h>0&&h<=16){sleep(h);say(0,sleepReply(h))}}
  }
  // Movimento
  const mv=t.match(/\b(caminhei|andei|corri|pedalei|treinei|nadei|malhei)\b[^\d]{0,20}(\d+)\s*(min|h\b|hora)/)
  if(mv){const min=+mv[2]*(/h|hora/.test(mv[3])?60:1);if(min>0&&min<=600){const total=move(min);say(0,'Boa! '+min+' min de movimento'+(total>min?', '+total+' min no total hoje.':' hoje.'))}}
  return out.length?out:null
 }
 // Formulário de sono com horário de deitar e de acordar.
 function sleepForm(){
  const x=entryOf()
  modal('Como você dormiu?','<form><div class="two">'+field('Dormi às','bed',x.bed||state.profile?.health?.sleep||'23:00','time','required')+field('Acordei às','wake',x.wake||state.profile?.health?.wake||'07:00','time','required')+'</div><p class="fine" id="sleepcalc"></p>'+submit('Registrar sono')+'</form>',d=>{
   const b=clock(d.bed),w=clock(d.wake),h=hours(b,w)
   if(save(sleep(h,b,w))){dlg.close();render(false);note(dur(h)+' de sono')}
  })
  const f=$('#inside form'),calc=()=>{const b=clock(f.bed.value),w=clock(f.wake.value);$('#sleepcalc').textContent=b!=null&&w!=null?'Total: '+dur(hours(b,w)):''}
  f.addEventListener('input',calc);calc()
 }
 function cupForm(){
  const c=cup()
  modal('Tamanho do seu copo','<div class="flowchips">'+[200,250,300,350,500].map(v=>'<button type="button" class="chip'+(v===c?' on':'')+'" data-cup="'+v+'">'+v+' ml</button>').join('')+'</div><form>'+field('Ou digite em ml','cup',c,'number','required min="50" max="2000" inputmode="numeric"')+submit('Salvar')+'</form>',d=>{
   state.profile??={};state.profile.health??={};state.profile.health.cup=Math.round(+d.cup)
   if(save()){dlg.close();render(false);note('Copo de '+state.profile.health.cup+' ml')}
  })
  $('#inside').addEventListener('click',e=>{const b=e.target.closest('[data-cup]');if(b){$('#inside form').cup.value=b.dataset.cup;$('#inside form').requestSubmit()}})
 }
 return {waterSheet,dur,read,cup,sleepForm,cupForm,water}
})()
