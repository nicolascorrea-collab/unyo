// Sol: o que fazer agora, roteiros com mala e reservas, folgas do ano e orçamento. As contas ficam em passeio.js.
// Ícones que só o lazer usa.
const SOL_ICONS={ticket:'M4 6.5h16a1 1 0 011 1V10a2 2 0 000 4v2.5a1 1 0 01-1 1H4a1 1 0 01-1-1V14a2 2 0 000-4V7.5a1 1 0 011-1zM14 6.5v2M14 11v2M14 15.5v2',play:'M12 3a9 9 0 100 18 9 9 0 000-18M10 8.5l5.5 3.5L10 15.5z',dice:'M6 3.5h12A2.5 2.5 0 0120.5 6v12a2.5 2.5 0 01-2.5 2.5H6A2.5 2.5 0 013.5 18V6A2.5 2.5 0 016 3.5zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',music:'M9 18V5.5l11-2V16M9 18a2.8 2.8 0 11-5.6 0A2.8 2.8 0 019 18zM20 16a2.8 2.8 0 11-5.6 0 2.8 2.8 0 015.6 0zM9 9.5l11-2'}
const Sol=(()=>{
 const {on,link,row,panel,line,short,change,response,plain,check,moneyField}=Desk
 const uid=()=>crypto.randomUUID().slice(0,8)
 const many=(n,one,more)=>localNum(n)+' '+(n===1?one:more)
 const time=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'')
 const fun=()=>state.profile?.leisure||{}
 const own=()=>(state.profile??={}).leisure??={}
 const commit=fn=>Pipa.commit(fn)
 const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5),clock=n=>pad(Math.floor(n/60)%24)+':'+pad(n%60),nowAt=()=>new Date().toTimeString().slice(0,5)
 const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)
 const out=(url,html,cls='mapLink')=>'<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+html+'</a>'
 const zeroOk=s=>/^0?([,.]0{0,2})?$/.test(String(s||'').trim())

 // ---------- Folhas da Sol: o mesmo cabeçalho e as mesmas peças da Pipa, em amarelo.
 function sheet(title,html,submit,cls=''){
  modal(title,html,submit||null,5,1)
  const inside=$('#inside');dlg.classList.add('formSheet')
  if(!inside.classList.contains('entrySheet')){inside.classList.add('entrySheet');$('#title').insertAdjacentHTML('beforebegin','<span class="entryIcon"></span>');paintEntry(5)}
  inside.classList.add('solSheet');if(cls)inside.classList.add(...cls.split(' '))
 }
 // Formulário da área, com as cores da Sol mesmo quando aberto do Início ou da busca.
 const form=(title,fields,label,submitter,extra='')=>sheet(title,'<form>'+fields+submit(label)+'</form>'+extra,submitter)
 const hero=(label,value,hint,extra='')=>Pipa.hero(label,value,hint,extra)
 const tile=(act,v,ic,title,hint)=>Pipa.tile(act,v,ic,title,hint)
 const chips=(legend,name,list,now)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,t])=>'<label><input type="radio" name="'+name+'" value="'+esc(v)+'" '+(String(v)===String(now)?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>'
 const spent=()=>state.money.filter(x=>x.category==='Lazer'&&x.amount<0&&x.date?.slice(0,7)===day().slice(0,7)&&x.date<=day()).reduce((sum,x)=>sum-x.amount,0)
 const left=()=>fun().budget==null||state.hideMoney?null:Math.max(0,Math.round(fun().budget*100)-spent())

 // ---------- Roteiros: o passeio guarda datas, mala e reservas. As paradas são tarefas da rotina.
 const plans=()=>state.outings||[]
 const byId=id=>plans().find(p=>p.id===id)
 const stops=p=>state.tasks.filter(x=>x.trip===p.id).sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')))
 const until=p=>[p.until,stops(p).at(-1)?.date,p.date].filter(Boolean).sort().at(-1)
 const trips=()=>plans().filter(p=>!p.standalone).sort((a,b)=>a.date.localeCompare(b.date))
 const coming=()=>trips().filter(p=>until(p)>=day()),past=()=>trips().filter(p=>until(p)<day()).reverse()
 function totals(p){
  const list=stops(p),cost=list.reduce((a,x)=>a+(x.cost||0),0)+(p.books||[]).reduce((a,b)=>a+(b.v||0),0)
  return {cost,remaining:p.limit?p.limit-cost:0,shares:Passeio.share(cost,Array(p.people).fill(1))}
 }
 // A previsão é da cidade da pessoa: só entra no roteiro quando o passeio é lá.
 const near=p=>{const c=place()&&plain(place().name);return !!c&&(plain(p.name).includes(c)||stops(p).some(x=>plain(x.place||'').includes(c)))}
 const inDays=d=>{const n=Passeio.days(day(),d);return n<0?'Já foi':n===0?'Hoje':n===1?'Amanhã':'Faltam '+n+' dias'}
 const span=(a,b)=>(a.slice(0,7)===b.slice(0,7)?+a.slice(8):fmt(a,{day:'numeric',month:'short'}))+' a '+fmt(b,{day:'numeric',month:'short'})
 const range=p=>until(p)===p.date?fmt(p.date,{weekday:'short',day:'numeric',month:'short'}):span(p.date,until(p))
 const bagCount=p=>{const all=(p.bag||[]).flatMap(g=>g.items);return {n:all.filter(x=>x.done).length,all:all.length}}

 // ---------- Tempo lá fora: pela cidade que a pessoa escolheu. Fica guardado por 3 horas neste aparelho.
 const SKY='unyo.weather'
 const place=()=>fun().city
 function sky(){try{const w=JSON.parse(localStorage.getItem(SKY)||'null');return w&&place()&&w.key===place().lat+','+place().lon&&Date.now()-w.at<216e5?w:null}catch{return null}}
 const skyOn=d=>sky()?.dias.find(x=>x.date===d)
 const part=(h=new Date().getHours())=>h<5?'n':h<12?'m':h<18?'t':'n'
 const skyText=w=>w?w.min+'° a '+w.max+'°'+(w.mm>=1?', chuva':''):''
 const wetAt=(d,k)=>{const w=skyOn(d);return !!(w&&(k&&w.parts[k]?w.parts[k].wet:w.mm>=2))}
 let asking=false
 async function refreshSky(){
  const c=place(),w=sky();if(!user||!c||asking||w&&Date.now()-w.at<108e5)return
  asking=true
  try{const r=await call('/functions/v1/lazer',{body:{mode:'tempo',lat:c.lat,lon:c.lon,zone:Intl.DateTimeFormat().resolvedOptions().timeZone},timeout:14000});if(place()!==c&&place()?.lat!==c.lat)return
   try{localStorage.setItem(SKY,JSON.stringify({key:c.lat+','+c.lon,at:Date.now(),dias:r.dias}))}catch{}
   if(Desk.index===5&&!dlg.open)Desk.refreshPeriod(0)
  }catch{}finally{setTimeout(()=>{asking=false},60000)}
 }
 on('solCity',()=>{
  if(!user)return note('Entre na sua conta para a Sol ver o tempo.')
  form('Sua cidade',field('Cidade','name',place()?.name||'','text','required maxlength="60" placeholder="Ex.: Niterói"')+line('Só o nome da cidade é usado, para ver a previsão e achar lugares. Seu GPS não é pedido.')+'<div id="solCities" aria-live="polite"></div><p class="pFoot">Previsão do <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (CC BY 4.0). Busca do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>.</p>','Procurar',async d=>{
   const box=$('#solCities'),b=dlg.querySelector('form .primary');b.disabled=true;box.innerHTML=line('Procurando…')
   try{
    const r=await call('/functions/v1/lazer',{body:{mode:'cidade',topic:d.name},timeout:14000});if(!box.isConnected)return
    box.innerHTML=r.cidades.length?r.cidades.map((c,i)=>'<button type="button" class="pSub" data-i="'+i+'" style="--c:var(--pFace)"><span><b>'+esc(c.name)+'</b><small>'+esc(c.where)+'</small></span>'+icon('right',17)+'</button>').join(''):line('Não achei essa cidade. Confira o nome.')
    for(const el of box.querySelectorAll('[data-i]'))el.onclick=()=>{const c=r.cidades[el.dataset.i];if(change(()=>{own().city={name:c.name,lat:c.lat,lon:c.lon}},'Cidade salva'))setTimeout(()=>{asking=false;refreshSky()},50)}
   }catch{if(box.isConnected)box.innerHTML=line('Não consegui procurar agora. Tente de novo.')}
   finally{b.disabled=false}
  },place()?link('solCityOff','','Tirar cidade','link wide'):'')
 })
 on('solCityOff',()=>change(()=>{delete own().city},'Cidade removida'))

 // ---------- O que fazer agora
 let minutes=60,who='',where='',free=false,at=0
 const WHO=[['','Qualquer'],['1','Só eu'],['2','A dois'],['3','Amigos'],['4','Com criança']]
 const mine=()=>state.solIdeas||[]
 const favorites=()=>state.solFavorites||[]
 const kept=()=>state.solKept||[]
 const idea=id=>/^\d+$/.test(String(id))?IDEIAS[+id]:mine().find(x=>x.id===id)||kept().find(x=>x.id===id)
 const isKept=id=>/^\d+$/.test(String(id))?favorites().includes(+id):kept().some(x=>x.id===id)
 // O gosto sai do que a pessoa salvou e viveu, sem perguntar de novo.
 function taste(){const t={};for(const i of favorites())if(IDEIAS[i])t[IDEIAS[i].tag]=(t[IDEIAS[i].tag]||0)+.6;for(const k of kept())t[k.tag]=(t[k.tag]||0)+.6;for(const m of (state.moments||[]).slice(-40))if(m.tag)t[m.tag]=(t[m.tag]||0)+(m.r>=4?.8:m.r&&m.r<=2?-.8:.2);for(const k in t)t[k]=Math.max(-3,Math.min(3,t[k]));return t}
 const context=()=>({minutes:minutes||undefined,cents:free?0:left(),who,place:where,hour:new Date().getHours(),wet:wetAt(day(),part()),likes:fun().likes||[],taste:taste(),done:state.solDone||[]})
 function deck(){
  const c=context(),own=Passeio.rank(mine().map(x=>({...x,rain:0})),{...c,hour:null}),lib=Passeio.rank(IDEIAS,c)
  // As da IA abrem a fila, intercaladas com as prontas.
  const list=[];for(let i=0;i<Math.max(own.length,lib.length);i++){if(own[i])list.push(own[i]);if(lib[i])list.push(lib[i])}return list
 }
 const available=()=>({options:Passeio.rank(IDEIAS,{minutes:minutes||undefined,cents:free?0:left(),likes:fun().likes||[]}),left:left()})
 function why(x){
  if(x.why)return x.why
  const r=[],w=skyOn(day())
  if(fun().likes?.includes(x.tag))r.push('você gosta de '+x.tag.toLowerCase())
  if(w&&!x.out&&wetAt(day(),part()))r.push('está com cara de chuva')
  else if(w&&x.out&&!wetAt(day(),part()))r.push('o tempo ajuda')
  if(!x.cost)r.push('não gasta nada')
  return r.length?r.slice(0,2).join(' e ').replace(/^./,c=>c.toUpperCase())+'.':'Cabe em '+time(x.min)+'.'
 }
 const art={Natureza:'sun','Música':'music','Comer fora':'food','Filmes e séries':'play','Leitura':'book','Jogos':'dice','Esporte':'activity','Viagens':'pin','Cultura':'home','Mão na massa':'edit','Descanso':'moon','Amigos':'team'}
 const KINDS=Object.keys(art)
 function deckCard(){
  const list=deck(),x=list.length?list[((at%list.length)+list.length)%list.length]:null,w=skyOn(day())
  const pills=(act,items,now)=>'<div class="sPills" role="group" aria-label="'+({solTime:'Quanto tempo',solWho:'Com quem'})[act]+'">'+items.map(([v,t])=>'<button type="button" data-act="'+act+'" data-v="'+v+'" aria-pressed="'+(String(v)===String(now))+'">'+t+'</button>').join('')+'</div>'
  return '<section class="workPanel sDeck" id="solDeck"><div class="sTop"><h2>O que cabe agora?</h2>'+(place()?link('solCity','',(w?icon(wetAt(day(),part())?'drop':'sun',16)+(w.parts[part()]?.temp??w.max)+'°':icon('pin',16))+' <span>'+esc(place().name)+'</span>','sSky'):link('solCity','',icon('pin',16)+'Minha cidade','sSky'))+'</div>'+
   (x?'<article class="sIdea'+(x.out?' out':'')+'" data-id="'+x.id+'"><div class="sIdeaTop"><small>'+(x.why?icon('spark',15)+'Feita para você':esc(x.tag))+'</small>'+btn('solStar',x.id,icon('heart',20),'sHeart'+(isKept(x.id)?' on':''),isKept(x.id)?'Tirar das salvas':'Salvar ideia')+'</div><i class="sArt" aria-hidden="true">'+icon(art[x.tag]||'sun',92)+'</i><h3>'+esc(x.t)+'</h3><p>'+esc(why(x))+'</p><div class="sFacts"><span>'+time(x.min)+'</span><span>'+(x.cost?'até '+money(x.cost):'grátis')+'</span><span>'+(x.out?'na rua':'em casa')+'</span></div></article>'+
    '<div class="sGo">'+link('tripIdea',x.id,'Vamos')+'<button type="button" class="soft" data-act="solNext" data-v="">Outra</button></div>'
    :'<div class="sNone"><p>Nada cabe nesses filtros'+(left()===0&&!free?', e o orçamento de lazer do mês já foi':'')+'.</p>'+link('solReset','','Limpar filtros','soft')+'</div>')+
   '<div class="sFilters">'+pills('solTime',[[30,'30 min'],[60,'1 h'],[120,'2 h'],[240,'Meio dia'],[0,'Sem pressa']],minutes)+pills('solWho',WHO,who)+'</div><div class="sMore">'+link('solWhere',where==='casa'?'':'casa',(where==='casa'?icon('check',15):'')+'Em casa','sMini'+(where==='casa'?' on':''))+link('solWhere',where==='fora'?'':'fora',(where==='fora'?icon('check',15):'')+'Na rua','sMini'+(where==='fora'?' on':''))+link('solFree','',(free?icon('check',15):'')+'Grátis','sMini'+(free?' on':''))+'</div></section>'
 }
 // Só o cartão muda: filtros e botões continuam no lugar.
 function redraw(dir=0){
  const el=$('#solDeck');if(!el)return
  const pos=[...el.querySelectorAll('.sPills')].map(x=>x.scrollLeft),t=document.createElement('template');t.innerHTML=deckCard();const next=t.content.firstElementChild
  const f=document.activeElement?.closest?.('#solDeck [data-act]')?.dataset
  el.replaceChildren(...next.childNodes);if(f)el.querySelector('[data-act="'+f.act+'"]'+(['solTime','solWho'].includes(f.act)?'[data-v="'+f.v+'"]':''))?.focus({preventScroll:true});
  [...el.querySelectorAll('.sPills')].forEach((x,i)=>{x.scrollLeft=pos[i]})
  const c=el.querySelector('.sIdea');if(c&&dir&&!Motion.reduced())c.animate([{transform:'translateX('+dir*26+'px) rotate('+dir*1.6+'deg)',opacity:.2},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'})
 }
 on('solNext',()=>{at++;redraw(1)})
 on('solTime',v=>{minutes=+v;at=0;redraw(1)});on('solWho',v=>{who=v;at=0;redraw(1)});on('solWhere',v=>{where=v;at=0;redraw(1)})
 on('solFree',()=>{free=!free;at=0;redraw(1)});on('solReset',()=>{minutes=0;who='';where='';free=false;at=0;redraw(1)})
 function keep(id){
  if(/^\d+$/.test(String(id))){const n=+id;state.solFavorites=favorites().includes(n)?favorites().filter(x=>x!==n):[n,...favorites()].slice(0,80)}
  else{const x=idea(id);if(!x)return;state.solKept=kept().some(k=>k.id===id)?kept().filter(k=>k.id!==id):[x,...kept()].slice(0,40)}
 }
 on('solStar',id=>{
  if(!commit(()=>keep(id)))return
  const b=main.querySelector('.sHeart'),yes=isKept(id);if(b?.dataset.v===String(id)){b.classList.toggle('on',yes);b.classList.toggle('justKept',yes);b.setAttribute('aria-label',yes?'Tirar das salvas':'Salvar ideia')}
  const box=$('#solSaved');if(box)box.innerHTML=saved()
 })
 function saved(){const l=[...kept(),...favorites().map(i=>IDEIAS[i]).filter(Boolean)];return l.slice(0,8).map(x=>row('tripIdea',x.id,x.t,x.tag+' · '+time(x.min))).join('')||line('Toque no coração para guardar uma ideia aqui.')}

 // ---------- Do plano à agenda
 function slot(duration,from=day()){
  for(let n=0;n<7;n++){const date=shift(from,n),time=Desk.modules[2].suggest(date,Math.min(duration,720));if(time)return {date,time}}
  return {date:shift(from,1),time:''}
 }
 on('tripIdea',id=>{
  const x=idea(id);if(!x)return
  const start=Math.ceil((mins(nowAt())+5)/5)*5,canNow=start+x.min<=1439&&!Desk.modules[2].busy(day(),clock(start),x.min),when=canNow?{date:day(),time:clock(start)}:slot(x.min),price=Math.min(x.cost,left()??x.cost)
  form(esc(x.t),'<ol class="sSteps">'+x.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+(x.find?out(maps(x.find+(place()&&!plain(x.find).includes(plain(place().name))?' em '+place().name:'')),icon('pin',16)+'Procurar '+esc(x.find)):'')+
   '<div class="two">'+Desk.dateField('Dia',when.date)+field('Começa','time',when.time,'time','required')+'</div><label class="toggle"><input type="checkbox" name="loose"> Sem hora marcada</label><p class="pFound" id="solWhen"></p><div class="two">'+field('Pessoas','people',who==='2'?2:who==='3'?4:1,'number','required min="1" max="100" inputmode="numeric"')+field('Por pessoa, em reais','amount',(price/100).toFixed(2).replace('.',','),'text','data-brl inputmode="decimal" maxlength="14"')+'</div>'+
   field('Onde? · opcional','place','','text','maxlength="100"')+(x.cost?check('budget','Prever minha parte em Finanças'):''),'Colocar na agenda',d=>{
   const s=mins(d.time||'00:00'),price=amountOf(d.amount)||0,loose=!!d.loose
   if(d.date<day()||!loose&&d.date===day()&&d.time<nowAt())return warn('Escolha um horário que ainda não passou.')
   if(!loose&&s+x.min>1440)return warn('Não cabe antes da meia-noite. Comece mais cedo.')
   if(!loose&&Desk.modules[2].busy(d.date,d.time,x.min))return warn('Você já tem algo nesse horário.')
   if(!price&&!zeroOk(d.amount))return warn('Confira o valor por pessoa.')
   const trip=crypto.randomUUID(),n=+d.people
   if(change(()=>{
    ;(state.outings??=[]).push({id:trip,name:x.t.slice(0,46),date:d.date,people:n,limit:price*n,tag:x.tag,idea:x.id})
    const t={name:x.t.slice(0,54),date:d.date,time:loose?'':d.time,duration:x.min,place:d.place.trim(),cost:price*n,agent:5,trip,done:false,subs:x.steps.map(s=>({t:s.slice(0,80),done:false}))};state.tasks.push(t)
    if(d.budget&&price)Desk.attachBill(t,price,'Lazer')
    state.solDone=[x.id,...(state.solDone||[]).filter(i=>i!==x.id)].slice(0,15)
   },'Combinado! Está na sua agenda')&&Desk.index!==5)Desk.open(5)
  })
  const f=dlg.querySelector('form');f.elements.loose.onchange=()=>{const yes=f.elements.loose.checked;f.elements.time.required=!yes;f.elements.time.closest('label').classList.toggle('sOff',yes);$('#solWhen').textContent=yes?'Fica no dia, sem horário. Mais leve, mas é mais fácil deixar passar.':'';if(!yes)say()}
  const say=()=>{const w=skyOn(f.elements.date.value),k=part(+f.elements.time.value.slice(0,2));$('#solWhen').textContent=w?'Previsão: '+skyText(w)+(w.parts[k]?.storm?'. Pode ter temporal nesse horário':w.parts[k]?.wet&&x.out?'. Deve chover nesse horário':'')+'.':''}
  f.elements.date.addEventListener('change',()=>{f.elements.time.value=Desk.modules[2].suggest(f.elements.date.value,x.min)||f.elements.time.value;f.elements.time.dispatchEvent(new Event('input',{bubbles:true}));say()});f.elements.time.addEventListener('change',say);say()
 })
 on('quickOuting',()=>Desk.run('trip','-1'))

 // ---------- Roteiro: criar, abrir, paradas
 const STYLE=[['cidade','Cidade'],['praia','Praia'],['trilha','Natureza'],['frio','Frio'],['trabalho','Trabalho e lazer']]
 on('trip',v=>{
  const t=typeof v==='object'?null:/^-?\d+$/.test(String(v))?plans()[+v]:byId(v),o=typeof v==='object'&&v||{}
  if(t?.standalone)return Desk.run('groupOpen',t.id)
  const locked=t&&(t.expenses?.length||t.members)
  form(t?'Editar roteiro':'Novo roteiro',field('Para onde, ou que passeio?','name',t?.name||o.name||'','text','required maxlength="46" placeholder="Ex.: Paraty, aniversário da Bia"')+'<div class="two">'+Desk.dateField('Começa',t?.date||o.date||shift(day(),1))+field('Termina','until',t?until(t):o.until||'','date','min="1900-01-01" max="2200-12-31"')+'</div>'+
   '<div class="two">'+field('Pessoas','people',t?.people||o.people||2,'number','required min="1" max="100" inputmode="numeric" '+(locked?'readonly':''))+field('Orçamento, em reais','limit',t?.limit?(t.limit/100).toFixed(2).replace('.',','):'','text','data-brl inputmode="decimal" maxlength="14" placeholder="Opcional"')+'</div>'+chips('Como vai ser?','style',STYLE,t?.style||o.style||'cidade')+(locked?line('Para mudar o número de pessoas, abra os gastos do grupo e toque em Pessoas.'):''),t?'Salvar':'Criar roteiro',d=>{
   const limit=amountOf(d.limit)||0;if(!limit&&d.limit&&!zeroOk(d.limit))return warn('Confira o orçamento.')
   const end=d.until||d.date;if(end<d.date)return warn('O fim não pode vir antes do começo.')
   if(Passeio.days(d.date,end)>60)return warn('Um roteiro tem até 60 dias. Divida a viagem em partes.')
   if(t&&stops(t).some(x=>x.date<d.date||x.date>end))return warn('Há paradas fora dessas datas. Mude as paradas primeiro.')
   const id=t?.id||crypto.randomUUID(),x={sample:false,name:d.name.trim(),date:d.date,until:end===d.date?undefined:end,people:+d.people,limit,style:d.style}
   if(!commit(()=>{const now=byId(id);if(now)Object.assign(now,x);else (state.outings??=[]).push({...x,id})}))return
   render(false);if(!t&&Desk.index!==5)Desk.open(5,'pushState',day(),1);open(id)
  },t?link('removeTrip',t.id,'Excluir roteiro','danger'):'')
 })
 on('removeTrip',v=>{
  const p=/^\d+$/.test(String(v))&&!byId(v)?plans()[+v]:byId(v);if(!p)return
  Desk.remove('Excluir '+(p.standalone?'conta?':'roteiro?'),p.standalone?'Os gastos e os acertos deste grupo saem. Pagamentos já lançados em Finanças continuam lá.':'Saem as paradas, a mala, as reservas, os gastos e os acertos. Pagamentos já lançados em Finanças continuam lá.',()=>{
   for(const t of stops(p))Desk.unlink(t)
   state.tasks=state.tasks.filter(x=>x.trip!==p.id);state.outings=plans().filter(x=>x.id!==p.id)
  })
 })
 const BOOK={passagem:['Passagem','arrows'],hospedagem:['Hospedagem','home'],ingresso:['Ingresso','ticket'],restaurante:['Restaurante','food'],carro:['Carro','pin'],outro:['Outra','file']}
 on('tripOpen',open)
 function open(id){
  const p=byId(id);if(!p)return
  if(p.standalone)return Desk.run('groupOpen',id)
  // Cada parada tem um número próprio: a posição na lista muda quando outro aparelho sincroniza.
  if(stops(p).some(x=>!x.stop)){for(const x of stops(p))x.stop??=uid();save()}
  const list=stops(p),home=near(p),t=totals(p),days=Passeio.days(p.date,until(p))+1,bag=bagCount(p),books=p.books||[],done=until(p)<day()
  const dates=[...new Set([...(days<=14?Array.from({length:days},(_,i)=>shift(p.date,i)):[p.date]),...list.map(x=>x.date)])].sort()
  const item=x=>'<div class="sStop'+(x.done?' done':'')+'"><time>'+esc(x.time||'')+'</time><button type="button" data-act="stopOpen" data-v="'+esc(x.stop)+'"><b>'+esc(x.name)+'</b><small>'+esc([x.duration?time(x.duration):'',x.place,x.cost?money(x.cost):''].filter(Boolean).join(' · '))+'</small></button>'+(x.place?out(maps(x.place),icon('pin',18),'sPin').replace('<a ','<a aria-label="Abrir '+esc(x.place)+' no mapa" '):'')+'</div>'
  sheet(esc(p.name),hero(range(p),done?'Como foi?':inDays(p.date),[many(p.people,'pessoa','pessoas'),p.limit?(t.remaining>=0?money(t.cost)+' de '+money(p.limit):'passou '+money(-t.remaining)+' do orçamento'):t.cost?money(t.cost)+' previstos':''].filter(Boolean).join(' · '),p.limit?Pipa.meter(100*t.cost/p.limit,'Orçamento usado'):'')+
   (done?link('momentNew',JSON.stringify({trip:id}),'Guardar como memória','primary wide'):'')+
   dates.map((d,i)=>{const w=home&&skyOn(d),l=list.filter(x=>x.date===d);return '<section class="sDay"><div class="sDayTop"><h3>'+(d<p.date||d>until(p)?'Fora das datas · ':days>1?'Dia '+(Passeio.days(p.date,d)+1)+' · ':'')+fmt(d,{weekday:'short',day:'numeric',month:'short'})+'</h3>'+(w?'<small>'+icon(w.mm>=1?'drop':'sun',15)+w.min+'° a '+w.max+'°</small>':'')+link('addStop',id+'|'+d,icon('plus',16)+'Parada','link')+'</div>'+(l.map(item).join('')||(p.themes?.[i]?'':'<p class="sEmptyDay">Dia livre</p>'))+'</section>'}).join('')+
   (list.length?'':'<div class="sHelp"><p>Comece pela primeira parada ou deixe a Sol montar um rascunho para você mudar.</p>'+link('solRoute',id,icon('spark',18)+'Montar com a Sol','primary wide')+'</div>')+
   '<div class="sRows">'+
    row('bagOpen',id,'Mala',bag.all?bag.n+' de '+bag.all+' separados':'Lista pronta para '+many(days,'dia','dias'),bag.all&&bag.n===bag.all?icon('check',18):icon('right',17))+
    row('booksOpen',id,'Reservas e ingressos',books.length?books.slice(0,2).map(b=>b.t).join(', ')+(books.length>2?' e mais '+(books.length-2):''):'Foto ou texto, e eu organizo')+
    row('groupOpen',id,'Gastos do grupo',p.expenses?.length?money(Passeio.settle(p.people,p.expenses).total)+' divididos':'Quem pagou e quem deve')+
    (CONVITES?row('inviteTrip',id,'Mandar para os amigos',p.share?'Link ativo':'Link com o roteiro e confirmação de presença'):'')+'</div>'+
   (p.check?.length?'<section><h3>Confira antes de ir</h3>'+p.check.map((c,i)=>'<button type="button" class="pCheck" data-act="tripCheck" data-v="'+id+'|'+i+'" aria-pressed="'+!!c.done+'"><i>'+icon('check',18)+'</i><span>'+esc(c.t)+'</span></button>').join('')+'</section>':'')+
   Desk.buttons(link('trip',id,'Editar','soft'),list.length?link('solRoute',id,icon('spark',17)+'Completar com a Sol','soft'):''),null,'sTrip')
 }
 on('tripCheck',v=>{const [id,i]=v.split('|'),c=byId(id)?.check?.[i];if(!c)return;c.done=!c.done;save();const b=dlg.querySelector('[data-act=tripCheck][data-v="'+v+'"]');b?.setAttribute('aria-pressed',String(c.done));b?.classList.toggle('justChecked',c.done)})
 on('addStop',v=>{
  const [id,d]=/^\d+$/.test(String(v))?[plans()[+v]?.id]:String(v).split('|'),p=byId(id);if(!p)return
  stopForm(p,null,d||(p.date<day()&&until(p)>=day()?day():p.date))
 })
 on('stopOpen',k=>{const t=state.tasks.find(x=>x.stop===k),p=t&&byId(t.trip);p?stopForm(p,t):warn('Essa parada mudou. Abra o roteiro de novo.')})
 function stopForm(p,t,d){
  const last=stops(p).filter(x=>x.date===(t?.date||d)&&x!==t).at(-1),next=last?.time?clock(Math.min(1410,mins(last.time)+(last.duration||60)+30)):'10:00'
  form(t?'Editar parada':'Nova parada',field('O quê?','name',t?.name||'','text','required maxlength="54" placeholder="Ex.: Almoço no cais"')+'<div class="two">'+field('Dia','date',t?.date||d,'date','required min="'+p.date+'" max="'+(p.until||shift(p.date,60))+'"')+field('Hora','time',t?.time??next,'time')+'</div><div class="two">'+field('Duração em minutos','duration',t?.duration||60,'number','required min="5" max="1440" inputmode="numeric"')+field('Custo do grupo, em reais','amount',t?.cost?(t.cost/100).toFixed(2).replace('.',','):'','text','data-brl inputmode="decimal" maxlength="14" placeholder="0,00"')+'</div>'+field('Lugar · opcional','place',t?.place||'','text','maxlength="100" placeholder="Nome ou endereço"')+(t?.forecast?'':check('budget','Prever minha parte em Finanças')),t?'Salvar':'Adicionar',x=>{
   const cost=amountOf(x.amount)||0;if(!cost&&x.amount&&!zeroOk(x.amount))return warn('Confira o custo.')
   if(x.time&&mins(x.time)+ +x.duration>1440)return warn('A parada precisa terminar no mesmo dia.')
   const old=t&&state.tasks.find(x=>x.stop===t.stop)
   if(t&&!old)return warn('Essa parada mudou. Abra o roteiro de novo.')
   if(x.time&&Desk.modules[2].busy(x.date,x.time,+x.duration,old))return warn('Você já tem algo nesse horário.')
   if(!commit(()=>{
    const data={name:x.name.trim(),date:x.date,time:x.time||'',duration:+x.duration,cost,place:x.place.trim()},now=old||{agent:5,trip:p.id,done:false,stop:uid()};Object.assign(now,data,t?{modified:true}:{})
    if(!t)state.tasks.push(now);else{Desk.syncLink(now);const bill=now.forecast&&state.bills?.find(b=>b.id===now.forecast);if(bill&&!state.money.some(m=>m.ref?.startsWith(now.forecast+':')))bill.amount=Math.ceil(cost/p.people)||bill.amount}
    if(x.budget&&cost&&!now.forecast)Desk.attachBill(now,Math.ceil(cost/p.people),'Lazer')
   }))return
   render(false);open(p.id)
  },(t?'<button type="button" class="danger" id="stopDrop">Excluir parada</button>':''))
  if($('#stopDrop'))$('#stopDrop').onclick=()=>{const undo=checkpoint(['tasks','bills']);const now=state.tasks.find(x=>x.stop===t.stop);if(!now)return warn('Essa parada mudou. Abra o roteiro de novo.');if(commit(()=>{Desk.unlink(now);state.tasks=state.tasks.filter(x=>x!==now)})){render(false);open(p.id);note('Parada excluída',undo)}}
 }

 // ---------- Mala: pronta pelo destino, pelos dias e pelo tempo. Marcar não fecha a folha.
 on('bagOpen',bagSheet)
 function bagSheet(id){
  const p=byId(id);if(!p)return
  if(!p.bag){
   const days=Passeio.days(p.date,until(p))+1,w=Array.from({length:days},(_,i)=>skyOn(shift(p.date,i))).filter(Boolean),here=near(p)
   form('Montar a mala',chips('O que combina mais?','kind',STYLE,p.style||'cidade')+check('kids','Vão crianças')+check('abroad','É fora do Brasil')+line(here&&w.length?'A previsão da sua cidade já entra na lista.':'Você pode tirar e acrescentar o que quiser.'),'Ver lista',d=>{
    const q=here&&w.length?{min:Math.min(...w.map(x=>x.min)),max:Math.max(...w.map(x=>x.max)),rain:w.some(x=>x.mm>=1)}:{}
    if(commit(()=>{const now=byId(id);now.style=d.kind;now.bag=Passeio.packing({nights:days-1,kind:d.kind,kids:!!d.kids,abroad:!!d.abroad,...q}).map(g=>({n:g.name,items:g.items.map(t=>({t,done:false}))}))})){render(false);bagSheet(id)}
   });return
  }
  const c=bagCount(p)
  sheet('Mala',hero(p.name,c.n===c.all&&c.all?'Tudo separado':many(c.all-c.n,'item falta','itens faltam'),c.n+' de '+c.all+' na mala',Pipa.meter(100*c.n/(c.all||1),'Mala'))+p.bag.map((g,i)=>'<section class="sBag"><h3>'+esc(g.n)+'</h3>'+g.items.map((x,j)=>'<button type="button" class="pCheck" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+!!x.done+'"><i>'+icon('check',18)+'</i><span>'+esc(x.t)+'</span></button>').join('')+'</section>').join('')+
   '<form class="sAdd"><input name="item" aria-label="Novo item" maxlength="60" placeholder="Lembrar de…" required><button class="primary" aria-label="Acrescentar">'+icon('plus',20)+'</button></form>'+Desk.buttons('<button type="button" class="link" id="bagNew">Refazer a lista</button>',link('tripOpen',id,'Voltar ao roteiro','link')))
  for(const b of dlg.querySelectorAll('.sBag .pCheck'))b.onclick=()=>{
   const now=byId(id),x=now?.bag?.[b.dataset.i]?.items[b.dataset.j];if(!x)return
   x.done=!x.done;save();b.setAttribute('aria-pressed',String(x.done));b.classList.toggle('justChecked',x.done)
   const c=bagCount(now),h=dlg.querySelector('.pHero');h.querySelector('strong').textContent=c.n===c.all?'Tudo separado':many(c.all-c.n,'item falta','itens faltam');h.querySelector('p').textContent=c.n+' de '+c.all+' na mala';h.querySelector('.workMeter i').style.width=100*c.n/c.all+'%'
   if(x.done&&c.n===c.all)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.entryIcon'))},460)
  }
  dlg.querySelector('.sAdd').onsubmit=e=>{e.preventDefault();const t=e.target.item.value.trim();if(!t)return;if(commit(()=>{const b=byId(id).bag,g=b.find(g=>g.n==='Meus itens')||(b.push({n:'Meus itens',items:[]}),b.at(-1));g.items.push({t,done:false})}))bagSheet(id)}
  $('#bagNew').onclick=()=>Gestos.ask('Refazer a lista?','O que você marcou e acrescentou nesta mala sai.','Refazer',()=>{if(commit(()=>{delete byId(id).bag}))setTimeout(()=>bagSheet(id),260)})
 }

 // ---------- Reservas: o código à mão, e o horário na agenda.
 on('booksOpen',booksSheet)
 function booksSheet(id){
  const p=byId(id);if(!p)return
  const l=(p.books||[]).slice().sort((a,b)=>((a.date||'9')+(a.h||'')).localeCompare((b.date||'9')+(b.h||'')))
  sheet('Reservas',l.length?l.map(b=>'<article class="sBook"><div><small>'+icon(BOOK[b.kind]?.[1]||'file',16)+(BOOK[b.kind]?.[0]||'Reserva')+'</small><b>'+esc(b.t)+'</b><p>'+esc([b.date?fmt(b.date,{weekday:'short',day:'numeric',month:'short'})+(b.h?' às '+b.h:''):'',b.end&&b.end!==b.date?'até '+short(b.end)+(b.endH?' às '+b.endH:''):'',b.place].filter(Boolean).join(' · '))+'</p>'+(b.note?'<p>'+esc(b.note)+'</p>':'')+'</div>'+(b.code?'<button type="button" class="sCode" data-code="'+esc(b.code)+'"><small>Código</small>'+esc(b.code)+'</button>':'')+'<div class="sBookEnd">'+(b.place?out(maps(b.place),'Mapa','link'):'')+link('bookEdit',id+'|'+b.id,'Editar','link')+'</div></article>').join(''):'<div class="pEmpty"><i class="sTicket" aria-hidden="true">'+icon('ticket',40)+'</i><h2>Tudo em um lugar</h2><p>Passagem, hotel, ingresso. Tire um print e eu leio data, lugar e código.</p></div>',null)
  $('#inside').insertAdjacentHTML('beforeend',link('solBooking',id,icon('camera',18)+'Ler foto ou texto','primary wide')+Desk.buttons(link('bookEdit',id+'|','Digitar','soft'),link('tripOpen',id,'Voltar ao roteiro','soft'))+'<p class="pFoot">Não guarde aqui documento nem dado de cartão.</p>')
  for(const b of dlg.querySelectorAll('.sCode'))b.onclick=()=>copy(b.dataset.code,'Código copiado')
 }
 const copy=(text,ok)=>navigator.clipboard?.writeText(text).then(()=>note(ok)).catch(()=>warn('Não consegui copiar. Segure o texto para copiar.'))
 on('bookEdit',v=>{
  const [id,bid]=v.split('|'),p=byId(id),b=p?.books?.find(b=>b.id===bid);if(!p)return
  form(b?'Editar reserva':'Nova reserva',chips('Tipo','kind',Object.entries(BOOK).map(([k,x])=>[k,x[0]]),b?.kind||'ingresso')+field('Nome','name',b?.t||'','text','required maxlength="60" placeholder="Ex.: Pousada do Cais"')+'<div class="two">'+field('Dia','date',b?.date||p.date,'date')+field('Hora','h',b?.h||'','time')+'</div><div class="two">'+field('Até','end',b?.end||'','date')+field('Código','code',b?.code||'','text','maxlength="24" autocapitalize="characters" autocomplete="off"')+'</div>'+field('Lugar','place',b?.place||'','text','maxlength="100"')+field('Valor do grupo, em reais','v',b?.v?(b.v/100).toFixed(2).replace('.',','):'','text','data-brl inputmode="decimal" maxlength="14"')+field('Lembrar','note',b?.note||'','text','maxlength="160" placeholder="Ex.: check-in às 14h"')+(b?'':check('agenda','Colocar na agenda',true)),'Guardar',d=>{
   if(d.end&&d.date&&d.end<d.date)return warn('O fim não pode vir antes do começo.')
   if(d.v&&!amountOf(d.v)&&!zeroOk(d.v))return warn('Confira o valor.')
   if(addBooks(id,[{...b,...d,endH:b?.endH&&b.end===d.end?b.endH:'',t:d.name.trim(),v:amountOf(d.v)||0,id:b?.id}],!!d.agenda)){render(false);booksSheet(id)}
  },b?'<button type="button" class="danger" id="bookDrop">Excluir reserva</button>':'')
  if($('#bookDrop'))$('#bookDrop').onclick=()=>{const undo=checkpoint(['outings','tasks']);if(commit(()=>{const now=byId(id);now.books=now.books.filter(x=>x.id!==bid);state.tasks=state.tasks.filter(t=>t.book!==bid||t.done)})){render(false);booksSheet(id);note('Reserva excluída',undo)}}
 })
 function addBooks(id,list,agenda){
  return commit(()=>{
   const p=byId(id);p.books??=[]
   for(const b of list){
    const x={id:b.id||uid(),kind:BOOK[b.kind]?b.kind:'outro',t:String(b.t).slice(0,60),date:b.date||'',h:b.h||'',end:b.end||'',endH:b.endH||'',place:(b.place||'').slice(0,100),code:(b.code||'').slice(0,24),note:(b.note||'').slice(0,160),...(b.v?{v:b.v}:{})},old=p.books.findIndex(y=>y.id===x.id)
    if(old>=0)p.books[old]=x;else p.books.push(x)
    const t=state.tasks.find(t=>t.book===x.id);if(t)Object.assign(t,{name:x.t.slice(0,54),date:x.date||t.date,time:x.h,place:x.place})
    else if(agenda&&x.date)state.tasks.push({name:x.t.slice(0,54),date:x.date,time:x.h,duration:x.kind==='ingresso'?120:60,place:x.place,cost:0,agent:5,trip:id,book:x.id,done:false})
    if(x.date&&x.date<p.date)p.date=x.date
    const e=x.end||x.date;if(e&&e>until(p))p.until=e
   }
  })
 }

 // ---------- Direitos: o que está na lei, com a fonte e a data da conferência.
 const LAW='https://www.planalto.gov.br/ccivil_03/'
 const RIGHTS=[
  ['Meia-entrada',['Estudante com a carteira CIE, pessoa com deficiência e acompanhante quando precisar, e jovem de 15 a 29 anos de baixa renda com ID Jovem.','Vale para até 40% dos ingressos de cada evento. Não soma com outra promoção.','Quem tem 60 anos ou mais paga no máximo a metade.','Seu estado ou sua cidade pode ter regras a mais.'],LAW+'_ato2011-2014/2013/lei/l12933.htm','Lei 12.933'],
  ['ID Jovem',['Para quem tem de 15 a 29 anos, renda familiar de até 2 salários mínimos e CadÚnico em dia. É de graça e não precisa estudar.','Em ônibus interestadual convencional há 2 vagas grátis e 2 com metade do preço por viagem.'],'https://www.gov.br/pt-br/servicos/obter-a-carteira-de-identidade-jovem','gov.br'],
  ['Desistir da compra',['Passagem aérea: sem custo em até 24 horas do comprovante, se você comprou com 7 dias ou mais de antecedência do voo. É a regra da ANAC (Resolução 400, artigo 11). Passou disso, ainda vale perguntar pelo Código do Consumidor.','Ingresso comprado pela internet: o Código do Consumidor dá 7 dias para desistir. Perto do evento pode haver discussão, então peça logo e por escrito.','Evento cancelado: você pode pedir o dinheiro de volta.'],LAW+'leis/l8078compilado.htm','Código de Defesa do Consumidor'],
  ['Viajar com menor de idade',['No Brasil, menor de 16 anos sozinho ou com quem não é da família próxima precisa de autorização.','Para fora do país, até 17 anos: com só um dos pais, leva a autorização do outro.','Para hotel, o menor precisa estar com responsável ou ter autorização.'],LAW+'leis/l8069.htm','Estatuto da Criança e do Adolescente']
 ]
 on('solRights',()=>sheet('Seus direitos',RIGHTS.map(([t,l,url,src],i)=>'<details class="pSum" '+(i?'':'open')+'><summary><b>'+t+'</b>'+icon('down',16)+'</summary><ul class="sList">'+l.map(x=>'<li>'+x+'</li>').join('')+'</ul>'+out(url,src,'link')+'</details>').join('')+'<p class="pFoot">Conferido em janeiro de 2027. É um resumo, não orientação jurídica. Para uma briga de verdade, procure o Procon.</p>'))

 // ---------- Telas
 const calendar=d=>'<span class="pCal" aria-hidden="true"><i>'+fmt(d,{month:'short'}).replace('.','')+'</i><b>'+(+d.slice(8))+'</b></span>'
 function tripCard(p,big){
  const t=totals(p),n=Passeio.days(day(),p.date),live=p.date<=day()&&until(p)>=day(),next=stops(p).find(x=>!x.done&&(x.date>day()||x.date===day()&&(!x.time||x.time>=nowAt()))),bag=bagCount(p)
  return '<section class="workPanel pExam'+(big?' big':'')+'"><button type="button" class="pExamTop" data-act="tripOpen" data-v="'+p.id+'">'+calendar(p.date)+'<span><small>'+esc(range(p))+'</small><b>'+esc(p.name)+'</b><em>'+(live&&n<0?'Acontecendo agora':inDays(p.date))+'</em></span>'+icon('right',18)+'</button>'+
   (big&&next?'<div class="sNext"><small>'+(next.date===day()?'Hoje':short(next.date))+(next.time?' às '+next.time:'')+'</small><b>'+esc(next.name)+'</b>'+(next.place?out(maps(next.place),icon('pin',17)+'Como chegar','link'):'')+'</div>':'')+
   '<div class="sFoot">'+[p.limit?money(t.cost)+' de '+money(p.limit):t.cost?money(t.cost)+' previstos':many(stops(p).length,'parada','paradas'),bag.all?'mala '+bag.n+'/'+bag.all:n>=0&&n<=5?'mala por fazer':'',p.people>1?many(p.people,'pessoa','pessoas'):''].filter(Boolean).map(x=>'<span>'+x+'</span>').join('')+'</div>'+(t.remaining<0&&p.limit?'<div class="pWarn"><b>Passou '+money(-t.remaining)+' do orçamento</b></div>':'')+'</section>'
 }
 function breakCard(){
  const b=Passeio.breaks(day(),1)[0];if(!b||Passeio.days(day(),b.from)>75)return ''
  const taken=coming().some(p=>p.date<=b.to&&until(p)>=b.from)
  return '<section class="workPanel sBreak"><div><small>Próxima folga</small><h2>'+esc(b.name)+'</h2><p>'+many(b.total,'dia','dias')+' seguidos, '+span(b.from,b.to).replace(/\.$/,'')+(b.bridge.length?', emendando '+b.bridge.map(d=>fmt(d,{weekday:'long'}).split('-')[0]).join(' e '):'')+'.'+(b.optional?' É ponto facultativo: confirme no trabalho.':'')+'</p></div><b class="sCount"><strong>'+Passeio.days(day(),b.from)+'</strong><small>dias</small></b>'+(taken?'<p class="sTaken">'+icon('check',16)+'Você já tem planos</p>':link('breakPlan',b.from+'|'+b.to+'|'+b.name,'Planejar','soft'))+'</section>'
 }
 on('breakPlan',v=>{const [date,to,name]=v.split('|');Desk.run('trip',{date,until:to,name:''});const el=dlg.querySelector('[name=name]');if(el)el.placeholder=name+': para onde?'})
 on('breaksOpen',()=>sheet('Folgas até o ano que vem',Passeio.breaks(day(),12).map(b=>'<div class="sBreakRow">'+calendar(b.from)+'<span><b>'+esc(b.name)+'</b><small>'+b.total+' dias, '+fmt(b.from,{weekday:'short'}).replace('.','')+' a '+fmt(b.to,{weekday:'short'}).replace('.','')+(b.bridge.length?' · pede '+many(b.bridge.length,'dia','dias')+' de ponte':'')+(b.optional?' · facultativo':'')+'</small></span>'+link('breakPlan',b.from+'|'+b.to+'|'+b.name,'Planejar','soft')+'</div>').join('')+'<p class="pFoot">Feriados nacionais e os pontos facultativos de Carnaval e Corpus Christi. Feriados da sua cidade e do seu estado não entram.</p>'))
 function purse(){
  const b=fun().budget;if(state.hideMoney)return ''
  if(b==null)return '<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="solBudget" data-v="">'+icon('wallet',22)+'<span><b>Quanto cabe em lazer por mês?</b><small>Eu só sugiro o que couber</small></span>'+icon('plus',18)+'</button></section>'
  const used=spent(),rest=Math.round(b*100)-used,w=Math.max(1,Math.ceil((new Date(+day().slice(0,4),+day().slice(5,7),0).getDate()-+day().slice(8)+1)/7))
  return panel('Dinheiro para se divertir','<div class="sPurse"><strong>'+(rest>=0?money(rest):money(-rest)+' a mais')+'</strong><small>'+(rest>=0?'livres de '+money(Math.round(b*100))+(w>1?', cerca de '+money(Math.floor(rest/w/100)*100)+' por semana':''):'que os '+money(Math.round(b*100))+' do mês')+'</small></div>'+Pipa.meter(b?100*used/(b*100):100,'Usado do orçamento de lazer'),link('solBudget','','Mudar','link'))
 }
 on('solBudget',()=>form('Orçamento de lazer',field('Por mês, em reais','budget',fun().budget==null?'':String(fun().budget).replace('.',','),'text','data-brl inputmode="decimal" maxlength="12" placeholder="Ex.: 300,00"')+line('O Nico conta os gastos da categoria Lazer. Deixe vazio para não usar limite.'),'Salvar',d=>{const c=amountOf(d.budget);if(!c&&d.budget.trim()&&!zeroOk(d.budget))return warn('Confira o valor.');change(()=>{own().budget=d.budget.trim()?(c||0)/100:null},'Orçamento atualizado')}))
 const tools=()=>'<section class="workPanel"><div class="workTitle"><h2>Com a Sol</h2></div><div class="pTiles">'+tile('solMine','','spark','Ideias só minhas','Pelo seu gosto, tempo e bolso')+(CONVITES?tile('inviteNew','','team','Combinar com amigos','Link para votar o dia'):tile('solTable','','team','Jogos de mesa','Conversa, mímica e quiz'))+tile('solReceipt','','camera','Dividir pela foto','A conta do restaurante, por item')+tile('pickNow','','play','O que eu vejo hoje?','Escolho da sua lista')+'</div></section>'
 function ask(){
  const p=past().find(p=>until(p)>=shift(day(),-10)&&!p.felt&&!(state.moments||[]).some(m=>m.trip===p.id));if(!p)return ''
  return '<section class="workPanel sAsk"><div>'+face(5,58)+'</div><div><small>'+esc(p.name)+'</small><h2>Como foi?</h2><p>Relembrar faz o passeio durar mais.</p></div>'+Desk.buttons(link('momentNew',JSON.stringify({trip:p.id}),'Guardar memória'),link('feltSkip',p.id,'Agora não','soft'))+'</section>'
 }
 on('feltSkip',id=>{if(commit(()=>{const p=byId(id);if(p)p.felt=1}))render(false)})
 function page(tab){
  if(tab===0){requestAnimationFrame(refreshSky);const n=coming()[0];return ask()+deckCard()+(n?tripCard(n,true):'')+tools()+breakCard()+purse()+panel('Ideias salvas','<div id="solSaved">'+saved()+'</div>')}
  if(tab===1){
   const c=coming(),o=past()
   const rights='<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="solRights" data-v="">'+icon('shield',22)+'<span><b>Meus direitos no passeio</b><small>Meia-entrada, cancelamento e documentos</small></span>'+icon('right',18)+'</button></section>'
   return (c.length?c.map((p,i)=>tripCard(p,i===0)).join('')+'<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="trip" data-v="-1">'+icon('pin',22)+'<span><b>Novo roteiro</b></span>'+icon('plus',18)+'</button></section>'
     :'<section class="workPanel pEmpty"><i class="sTicket" aria-hidden="true">'+icon('pin',44)+'</i><h2>Para onde você quer ir?</h2><p>Dias, paradas, mala, reservas e a conta do grupo no mesmo lugar. Esperar por uma viagem já é parte dela.</p>'+link('trip','-1','Criar roteiro')+link('solRoute','',icon('spark',18)+'Montar com a Sol','soft wide')+'</section>')+
    panel('Folgas do ano',Passeio.breaks(day(),3).map(b=>'<div class="sBreakRow">'+calendar(b.from)+'<span><b>'+esc(b.name)+'</b><small>'+b.total+' dias'+(b.bridge.length?' · '+many(b.bridge.length,'dia','dias')+' de ponte':'')+'</small></span></div>').join(''),link('breaksOpen','','Ver todas','link'))+
    rights+(o.length?panel('Já fui',o.slice(0,8).map(p=>row('tripOpen',p.id,p.name,range(p))).join('')):'')
  }
  return tab===3?SolListas.page():SolListas.moments()
 }
 const summary=()=>{const n=coming()[0];return n?n.name+' · '+inDays(n.date).toLowerCase():left()!=null?money(left())+' livres para se divertir neste mês':'Passeios, listas e contas em dia'}
 Desk.register(5,{tabs:['Passeios','Roteiros'],page,summary,plans,totals,available,slot,
  query:q=>{
   if(/o que fazer|ideia de passeio|tempo livre|sugira um passeio|quero sair|estou entediad|to entediad/.test(q)){
    const m=q.match(/(\d+)\s*(min|h)/),limit=m?+m[1]*(m[2]==='h'?60:1):undefined,c={...context(),minutes:limit,cents:/gratis|sem gastar|de graca/.test(q)?0:left()}
    const x=Passeio.rank(IDEIAS,c)[0];if(!x)return response(5,'Com esse tempo, que tal uma música inteira sem fazer mais nada? Em Lazer você muda o tempo e a companhia.')
    return response(5,x.t+', '+time(x.min)+'. '+x.steps.join('. ')+'. '+why(x)+' Em Lazer você coloca na agenda ou pede outra.')
   }
   return /quero viajar|planejar (um )?passeio|roteiro|dividir gastos/.test(q)?response(5,'Bora planejar! Crie o roteiro com as datas e eu ajudo com as paradas, a mala e a conta do grupo.'):null}})
 const fresh=n=>{minutes=[30,60,120,240].includes(n)?n:0;who='';where='';at=0}
 return {form,fresh,uid,many,time,fun,own,commit,sheet,hero,tile,chips,plans,byId,stops,until,trips,coming,past,totals,inDays,range,sky,skyOn,skyText,wetAt,part,place,maps,out,copy,idea,keep,deck,taste,context,left,spent,addBooks,open,tripCard,slot,mins,clock,zeroOk,KINDS,BOOK,STYLE,IDEIAS:()=>IDEIAS,redraw,art,nowAt}
})()
