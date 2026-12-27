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
 // Outras bebidas sem álcool também hidratam: entram na conta e guardam o nome.
 const DRINKS=['Água','Café ou chá','Suco','Leite']
 function water(ml,drink=0){const d=entryOf();delete d.sample;d.water=Math.max(0,(d.water||0)+ml);(d.sips??=[]).push(drink?[Date.now(),ml,drink]:[Date.now(),ml]);if(d.sips.length>40)d.sips.shift();return d.water}
 // Janela da água: escolhe a quantidade, confirma, e dá para desfazer o que foi registrado hoje.
 function waterSheet(pre){
  const d=state.diary?.[day()]||{},goal=state.profile?.health?.goal||2000,cup=cup_(),w=d.water||0
  const amounts=[...new Set([100,200,cup,300,500])].sort((a,b)=>a-b)
  const sel=pre&&pre>0?pre:cup
  const log=(d.sips||[]).slice().reverse()
  modal('Água de hoje','<div class="waterSummary"><div class="wsum"><b>'+Setup.liters(w)+'</b>'+(goal?'<span> de '+Setup.liters(goal)+'</span>':'')+'</div>'+
   (goal?'<div class="waterbar"><i style="width:'+Math.min(100,Math.round(w*100/goal))+'%"></i></div>':'')+
   '<small class="waterPreview" aria-live="polite"></small></div><p class="wq">Quanto você bebeu agora?</p><div class="flowchips wchips">'+amounts.map(v=>'<button type="button" class="chip'+(v===sel?' on':'')+'" data-ml="'+v+'">'+v+' ml'+(v===cup?' · copo':'')+'</button>').join('')+'</div>'+
   '<form data-entry="0"><fieldset class="chipset drinks"><legend class="srOnly">Bebida</legend>'+DRINKS.map((n,i)=>'<label><input type="radio" name="drink" value="'+i+'" '+(i?'':'checked')+'><span>'+n+'</span></label>').join('')+'</fieldset>'+field('Quantidade em ml','ml',sel,'number','required min="10" max="3000" inputmode="numeric"')+'<button class="primary wide">Confirmar</button></form>'+
   (log.length?'<p class="wq">Registrado hoje</p><div class="wlog">'+log.map(([ts,ml,drink])=>'<div><span>'+new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+(drink?' · '+DRINKS[drink]:'')+'</span><b>'+ml+' ml</b>'+btn('sip-undo',ts,icon('x',16),'round mini','Apagar '+ml+' ml')+'</div>').join('')+'</div>':''),f=>{
   const ml=Math.round(+f.ml);if(!(ml>0))return
   const undo=checkpoint(['diary']);water(ml,+f.drink||0);if(save()){dlg.close();render(false);note('+'+ml+' ml'+(+f.drink?' · '+DRINKS[+f.drink]:' de água'),undo,'info','water')}
  })
  const fieldMl=$('#inside [name=ml]'),confirm=$('#inside .entrySave button')
  function selectAmount(){
   const amount=fieldMl.valueAsNumber
   for(const button of dlg.querySelectorAll('[data-ml]')){
    const selected=Number(button.dataset.ml)===amount
    button.classList.toggle('on',selected)
    button.setAttribute('aria-pressed',String(selected))
   }
   const preview=dlg.querySelector('.waterPreview')
   if(preview)preview.textContent=fieldMl.validity.valid?'Após registrar · '+Setup.liters(w+amount):''
   confirm.textContent=fieldMl.validity.valid?'Registrar '+amount+' ml':'Registrar água'
  }
  $('.wchips').addEventListener('click',e=>{
   const button=e.target.closest('[data-ml]')
   if(button){fieldMl.value=button.dataset.ml;selectAmount()}
  })
  fieldMl.addEventListener('input',selectAmount)
  selectAmount()
 }
 function undoSip(ts){const undo=checkpoint(['diary']),d=entryOf(),k=(d.sips||[]).findIndex(s=>s[0]==ts);if(k<0)return;const [,ml]=d.sips.splice(k,1)[0];d.water=Math.max(0,(d.water||0)-ml);if(save()){render(false);waterSheet();note(ml+' ml excluídos',undo)}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="sip-undo"]');if(b)undoSip(+b.dataset.v)})
 function sleep(h,bed,wake,date=day()){const d=entryOf(date);delete d.sample;d.sleep=h;if(bed!=null){d.bed=hm(bed);d.wake=hm(wake)}else{delete d.bed;delete d.wake};return d}
 function move(min){const d=entryOf();d.move=(d.move||0)+min
  // Metas da Vivi em minutos (ex.: caminhar na semana) andam junto.
  for(const g of (state.goals||[]))if(g.agent===0&&g.unit==='min'){g.current=Math.round((g.current+min)*10)/10;(g.log??=[]).push([day(),min])}
  return d.move}
 // Chat only proposes a record. Confirmation belongs to this exact bubble.
 function read(text){
  const t=Desk.plain(text)
  const date=/\bontem\b/.test(t)?shift(day(),-1):day()
  const out=[]
  function propose(kind,name,value,more={}){
   const draft={kind,name,value,date,...more}
   out.push({agent:0,local:true,text:Records.display(draft)+(date!==day()?' · ontem':''),draft,ts:Date.now()+out.length})
  }
  const drink=t.match(/\b(?:bebi|tomei)\s+(?:(\d+(?:[.,]\d+)?|um|uma|dois|duas|tres)\s*)?(ml|litros?|l|copos?|garrafas?|agua)\b(.*)$/)
  if(drink&&!/\b(nao|refrigerante|cerveja|refri|suco|cafe|vinho|cha|leite|alcool|coca|energetico)\b/.test(t)){
   const [,qty,u,tail]=drink
   if(/^\s*(?:de\s+)?(?:agua\b|agora\b|hoje\b|ontem\b|[.!?,]|$)/.test(tail)){
    const n=({um:1,uma:1,dois:2,duas:2,tres:3})[qty]??num(qty||1)
    const value=Math.round(n*(u==='ml'?1:u.startsWith('l')?1000:u.startsWith('garrafa')?500:cup()))
    if(value>0&&value<=5000)propose('water','Água',value)
   }
  }
  const m=t.match(/(?:dormi|deitei)\D{0,12}?(\d{1,2}(?:\s*(?:h|:)\s*\d{0,2})?)\D{1,25}?(?:acordei|levantei)\D{0,12}?(\d{1,2}(?:\s*(?:h|:)\s*\d{0,2})?)/)
  const duration=t.match(/\bdormi\s*(?:umas?|so|por)?\s*(\d+(?:[.,]\d+)?)\s*(?:h|horas?)(?:\s*(?:e )?(\d{1,2})(?:\s*min)?)?/)
  if(m){
   const b=clock(m[1]),w=clock(m[2])
   if(b!=null&&w!=null&&hours(b,w)<=24)propose('sleep','Sono',hours(b,w),{bed:hm(b),wake:hm(w)})
  }else if(duration){
   const n=num(duration[1])+(+duration[2]||0)/60
   if(n>0&&n<=24)propose('sleep','Sono',Math.round(n*100)/100)
  }
  const mv=t.match(/\b(caminhei|andei|corri|pedalei|treinei|nadei|malhei|fiz (?:yoga|ioga|pilates))\b(?:\s+(?:por )?(\d+(?:[.,]\d+)?)\s*(min|h\b|hora|km))?/)
  if(mv&&!/\bnao\b/.test(t)){
   const name=({corri:'Corrida',caminhei:'Caminhada',andei:'Caminhada',pedalei:'Ciclismo',nadei:'Natação'})[mv[1]]||mv[1].replace('fiz ','')
   const n=num(mv[2])*(/^h/.test(mv[3])?60:1)
   if(mv[3]==='km'&&n>0)propose('activity',name,n)
   else if(n>0&&n<=1440)propose('move',name,Math.round(n))
   else if(!mv[2])propose('activity',name,null)
  }
  return out.length?out:null
 }
 function sleepForm(on=day()){
  const x=state.diary?.[on]||{},nights=[0,1,2].map(n=>shift(day(),-n))
  if(!nights.includes(on))nights.push(on)
  const quality=['Mal','Mais ou menos','Bem']
  modal('Como você dormiu?','<form data-entry="0"><fieldset class="chipset"><legend>Acordei</legend>'+nights.map((n,i)=>'<label><input type="radio" name="on" value="'+n+'" '+(n===on?'checked':'')+'><span>'+(n===day()?'Hoje':n===shift(day(),-1)?'Ontem':fmt(n,{day:'numeric',month:'short'}))+'</span></label>').join('')+'</fieldset><div class="two">'+field('Dormi às','bed',x.bed||state.profile?.health?.sleep||'23:00','time','required')+field('Acordei às','wake',x.wake||state.profile?.health?.wake||'07:00','time','required')+'</div><p class="fine" id="sleepcalc"></p><fieldset class="chipset"><legend>E o descanso? <small>opcional</small></legend>'+quality.map((q,i)=>'<label><input type="radio" name="rest" value="'+i+'" '+(x.rest===i?'checked':'')+'><span>'+q+'</span></label>').join('')+'</fieldset>'+submit('Registrar sono')+'</form>',d=>{
   const b=clock(d.bed),w=clock(d.wake),h=hours(b,w)
   const undo=checkpoint(['diary']);const e=sleep(h,b,w,d.on||on);if(d.rest!==undefined)e.rest=+d.rest;if(save()){dlg.close();render(false);note(dur(h)+' de sono',undo)}
  })
  const f=$('#inside form'),calc=()=>{const b=clock(f.bed.value),w=clock(f.wake.value);$('#sleepcalc').textContent=b!=null&&w!=null?dur(hours(b,w))+' de sono. '+Care.sleepText(hours(b,w)):''}
  f.addEventListener('input',calc);calc()
  // Trocar o dia mostra o que já estava registrado nele.
  f.addEventListener('change',e=>{if(e.target.name!=='on')return;const y=state.diary?.[e.target.value]||{};if(y.bed){f.bed.value=y.bed;f.wake.value=y.wake;for(const i of [f.bed,f.wake])i.dispatchEvent(new Event('input',{bubbles:true}))}calc()})
 }
 function cupForm(){
  const c=cup()
  modal('Tamanho do seu copo','<div class="flowchips cupChoices">'+[200,250,300,350,500].map(v=>'<button type="button" class="chip'+(v===c?' on':'')+'" data-cup="'+v+'">'+v+' ml</button>').join('')+'<button type="button" class="chip" data-other>Outro</button></div><form data-entry="0">'+field('Ou digite em ml','cup',c,'number','required min="50" max="2000" inputmode="numeric"')+submit('Salvar')+'</form>',d=>{
   state.profile??={};state.profile.health??={};state.profile.health.cup=Math.round(+d.cup)
   if(save()){dlg.close();render(false);note('Copo de '+state.profile.health.cup+' ml')}
  })
  const fieldCup=$('#inside form').cup
  function highlight(){
   for(const el of dlg.querySelectorAll('[data-cup]')){
    el.classList.toggle('on',Number(el.dataset.cup)===fieldCup.valueAsNumber)
    el.setAttribute('aria-pressed',String(el.classList.contains('on')))
   }
  }
  $('.cupChoices').addEventListener('click',e=>{
   if(e.target.closest('[data-other]')){fieldCup.focus();fieldCup.select();return}
   const b=e.target.closest('[data-cup]')
   if(b){fieldCup.value=b.dataset.cup;highlight()}
  })
  fieldCup.addEventListener('input',highlight);highlight()
 }
 return {waterSheet,dur,read,cup,sleepForm,cupForm,water}
})()
