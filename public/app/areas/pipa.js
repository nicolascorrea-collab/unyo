// Pipa: estudo do dia, cartões com memória espaçada, sessão de foco e evolução. As contas ficam em estudo.js.
const Pipa=(()=>{
 const {on,form,link,row,panel,line,short,change,response,plain,stats}=Desk
 const MAX=3000,WHY=['Não sabia','Confundi','Li rápido','Faltou tempo']
 const INKS=['#ec3981','#2464fa','#00a680','#e07a2f','#7655e0','#0e93b8','#c0392b','#8a7a1f']
 const MAXBYTES=1100000
 const uid=()=>crypto.randomUUID().slice(0,8)
 const study=()=>state.profile?.study||{}
 const own=()=>(state.profile??={}).study??={}
 // Cartões antigos não tinham identidade. Ela é criada na leitura e salva no próximo registro.
 const cards=()=>{for(const c of state.cards||[])c.id??=uid();return state.cards||[]}
 const byId=id=>cards().find(c=>c.id===id)
 // Grava ou volta tudo: um armazenamento cheio nunca deixa metade da mudança na memória.
 function commit(fn){const before=JSON.stringify(state);fn();if(save())return true;state=JSON.parse(before);render(false);return false}
 const many=(n,one,more)=>localNum(n)+' '+(n===1?one:more)
 const time=m=>m<60?Math.round(m)+' min':Math.floor(m/60)+' h'+(Math.round(m)%60?' '+pad(Math.round(m)%60):'')
 const counts=(d=day())=>state.reviews?.[d]||[0,0,0,0,0]
 const freshLimit=()=>study().fresh??15
 const exams=()=>state.tasks.filter(t=>t.exam&&t.agent===4)
 const nextExams=()=>exams().filter(t=>!t.done&&t.date>=day()).sort((a,b)=>a.date.localeCompare(b.date))
 const same=(a,b)=>{const x=plain(a||''),y=plain(b||'');return !!x&&x===y}
 const examName=t=>t.name.replace(/^Prova · /,'')
 const subjectOf=t=>t.subject||examName(t)
 const examFor=topic=>nextExams().find(t=>same(subjectOf(t),topic))?.date
 const due=()=>Estudo.queue(cards(),day(),freshLimit()-(counts()[4]||0))
 const subjects=()=>state.subjects||[]
 const names=()=>{const out=new Map();for(const n of [...subjects().map(s=>s.name),...nextExams().map(t=>t.subject),study().subject,...cards().map(c=>c.topic)])if(n&&!out.has(plain(n)))out.set(plain(n),n);return [...out.values()]}
 const ink=name=>{const s=subjects().find(s=>same(s.name,name)),i=s?.c??[...plain(name||'')].reduce((a,c)=>a+c.charCodeAt(0),0);return INKS[i%INKS.length]}
 const tag=name=>name?'<span class="pTag" style="--c:'+ink(name)+'">'+esc(name)+'</span>':''
 const pick=(name,label='Matéria',now='')=>{const all=names().slice(0,7);return field(label,name,now,'text','maxlength="36" list="pTopics" autocomplete="off" placeholder="Ex.: História"')+'<datalist id="pTopics">'+names().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+(all.length>1?'<div class="pPick" data-for="'+name+'">'+all.map(n=>'<button type="button" class="chip" data-v="'+esc(n)+'" aria-pressed="'+same(n,now)+'">'+esc(n)+'</button>').join('')+'</div>':'')}
 document.addEventListener('click',e=>{
  const b=e.target.closest('.pPick button');if(!b)return
  const input=b.closest('form,#inside').querySelector('[name="'+b.parentElement.dataset.for+'"]');input.value=input.value===b.dataset.v?'':b.dataset.v
  for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x.dataset.v===input.value))
  input.dispatchEvent(new Event('input',{bubbles:true}))
 })

 // ---------- Folhas da Pipa: mesmo cabeçalho e cor em todas.
 function sheet(title,html,submit,cls=''){
  modal(title,html,submit||null,4,1)
  const inside=$('#inside');dlg.classList.add('formSheet')
  if(!inside.classList.contains('entrySheet')){inside.classList.add('entrySheet');$('#title').insertAdjacentHTML('beforebegin','<span class="entryIcon"></span>');paintEntry(4)}
  inside.classList.remove('viviSheet');inside.classList.add('pipaSheet');if(cls)inside.classList.add(...cls.split(' '))
 }
 const hero=(label,value,hint,extra='')=>'<div class="pHero"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong>'+(hint?'<p>'+esc(hint)+'</p>':'')+extra+'</div>'
 const meter=(p,name='')=>'<div class="workMeter" '+(name?'role="img" aria-label="'+esc(name)+'"':'')+'><i style="width:'+Math.max(0,Math.min(100,p||0))+'%"></i></div>'

 // ---------- Tempo de estudo: as sessões do Lume com matéria.
 const sessions=()=>(state.sessions||[]).filter(s=>s.study!=null)
 const minutes=(days,topic)=>sessions().filter(s=>days.includes(s.date)&&(topic==null||same(s.study,topic))).reduce((a,s)=>a+s.minutes,0)
 const last=n=>Array.from({length:n},(_,i)=>shift(day(),i-n+1))
 const hits=topic=>{let ok=0,all=0;for(const q of state.quizzes||[])if(q.date>shift(day(),-60)&&(topic==null||same(q.topic,topic))){ok+=q.correct;all+=q.total}return all?{ok,all,pct:Math.round(100*ok/all)}:null}

 // ---------- O que fazer agora: uma coisa só, com o motivo.
 let slot=25
 const session=(m,topic='',exam='',step='')=>JSON.stringify({m,topic,exam,step})
 function suggest(min=slot){
  const q=due(),t=day(),exam=nextExams()[0],left=exam?Estudo.days(t,exam.date):99,room=Math.max(5,Math.round(min*2.5)),n=Math.min(q.length,room)
  const reviewNow=why=>({kind:'cards',n,label:'Para agora',big:'Revisar '+many(n,'cartão','cartões'),why,act:'reviewCard',v:n,cta:'Começar revisão'})
  if(q.length&&left<=1)return reviewNow(left?'A prova é amanhã. Lembrar sem olhar vale mais que reler.':'A prova é hoje. Uma passada rápida pelos mais frágeis.')
  const coming=nextExams(),task=state.tasks.filter(x=>x.examId&&!x.exam&&!x.done&&x.date<=t&&coming.some(e=>e.examId===x.examId)).sort((a,b)=>b.date.localeCompare(a.date))[0],step=task&&(task.subs||[]).find(s=>!s.done)
  if(q.length>=8||q.length&&min<=10)return reviewNow(q[0]&&!Estudo.isNew(q[0])?'São os que você está mais perto de esquecer.':'Cartões novos entram melhor em sessões curtas.')
  if(step){const e=exams().find(x=>x.examId===task.examId);return {kind:'plan',label:task.date<t?'Do seu plano, atrasado':'Do seu plano de hoje',big:step.t,why:e?examName(e)+' em '+many(Estudo.days(t,e.date),'dia','dias')+'.':'',act:'studyStart',v:session(min,e?subjectOf(e):'',task.examId,step.t),cta:'Estudar '+min+' min'}}
  if(q.length)return reviewNow('Poucos e rápidos. Depois sobra tempo para assunto novo.')
  // Ciclo de estudos: a matéria que recebeu menos tempo para o peso que tem.
  const range=last(14),list=names().map(name=>({name,w:subjects().find(s=>same(s.name,name))?.w||2,m:minutes(range,name),exam:examFor(name)})).sort((a,b)=>(a.exam||'9').localeCompare(b.exam||'9')*(a.exam||b.exam?1:0)||a.m/a.w-b.m/b.w)
  if(list.length){const x=list[0];return {kind:'focus',label:'Para agora',big:'Estudar '+x.name,why:x.m?'Recebeu '+time(x.m)+' em 14 dias'+(list.length>1?', menos que as outras para o peso que tem.':'.'):'Sem tempo registrado nas últimas duas semanas.',act:'studyStart',v:session(min,x.name),cta:'Estudar '+min+' min'}}
  return null
 }
 on('studySlot',v=>{slot=+v;Desk.refreshPeriod(0)})
 const stack=n=>'<div class="pStack" aria-hidden="true"><i></i><i></i><i>'+(n?'<b>'+(n>99?'99+':n)+'</b>':icon('book',26))+'</i></div>'
 const clockArt=()=>'<div class="pClock" aria-hidden="true"><i style="--p:'+Math.min(100,slot*100/60)+'"></i><b>'+slot+'</b></div>'
 function now(){
  const live=state.timer
  if(live?.study!=null)return '<section class="workPanel pNow" id="pipaNow"><div><small>Sessão aberta</small><h2>'+esc(live.study||'Estudo livre')+'</h2><p>'+(live.end?'O tempo está contando, mesmo se você sair.':'Em pausa.')+'</p></div>'+clockArt()+link('studyLive','','Voltar para a sessão')+'</section>'
  const x=suggest()
  if(!x)return '<section class="workPanel pNow" id="pipaNow"><div><small>Vamos começar</small><h2>O que você está estudando?</h2><p>Mande uma foto do caderno, um PDF ou só o tema. Eu monto os cartões e as perguntas.</p></div>'+stack(0)+link('pipaCreate','',icon('spark',18)+'Criar com a Pipa')+'</section>'
  return '<section class="workPanel pNow" id="pipaNow"><div><small>'+esc(x.label)+'</small><h2>'+esc(x.big)+'</h2><p>'+esc(x.why)+'</p></div>'+(x.kind==='cards'?stack(x.n):clockArt())+
   link(x.act,x.v,esc(x.cta))+'<div class="pSlots" role="group" aria-label="Quanto tempo você tem">'+'<span>Tenho</span>'+[10,25,50].map(n=>'<button type="button" data-act="studySlot" data-v="'+n+'" aria-pressed="'+(n===slot)+'">'+n+' min</button>').join('')+'</div></section>'
 }
 const tile=(act,v,ic,title,hint)=>'<button type="button" class="pTile" data-act="'+act+'" data-v="'+v+'">'+icon(ic,24)+'<b>'+title+'</b><small>'+hint+'</small></button>'
 const tools=()=>'<section class="workPanel pTools"><div class="workTitle"><h2>Com a Pipa</h2></div><div class="pTiles">'+
  tile('pipaCreate','','spark','Criar cartões','Foto, PDF, texto ou tema')+tile('pipaDoubt','','camera','Tirar dúvida','Pista antes da resposta')+
  tile('pipaTeach','','chat','Explicar de cabeça','Descubra o que faltou')+tile('pipaEssay','','edit','Corrigir redação','As 5 competências')+'</div></section>'
 function week(){
  const d=last(7),m=d.map(x=>minutes([x])),sum=m.reduce((a,b)=>a+b,0);if(!sum)return ''
  return panel('Sua semana','<div class="pWeek"><strong>'+time(sum)+'</strong><small>em '+many(m.filter(Boolean).length,'dia','dias')+'</small>'+bars(m.map((v,i)=>({v,l:fmt(d[i],{weekday:'narrow'}),t:fmt(d[i],{weekday:'long'})+': '+time(v)})))+'</div>',link('section',6,'Ver tudo','link'))
 }
 const bars=list=>{const top=Math.max(1,...list.map(x=>x.v));return '<div class="pBars">'+list.map((x,i)=>'<span role="img" aria-label="'+esc(x.t||x.l+': '+x.v)+'"><i style="height:'+(x.v?Math.max(7,100*x.v/top):3)+'%;--i:'+i+'" class="'+(x.v?'':'none')+'"></i><small>'+esc(x.l)+'</small></span>').join('')+'</div>'}

 function summary(){
  const n=due().length,e=nextExams()[0],left=e?Estudo.days(day(),e.date):-1
  return [n?n+' para revisar hoje':'',e&&left<=60?examName(e)+(left?' em '+many(left,'dia','dias'):' é hoje'):''].filter(Boolean).join(' · ')||'Lembrar mais, estudando menos tempo'
 }

 // ---------- Cartões
 let filter=''
 function cardsPage(){
  if(filter&&!(filter==='?'?cards().some(c=>c.why!=null):cards().some(c=>same(c.topic,filter))))filter=''
  const all=cards(),q=due(),fore=Estudo.forecast(all,day(),7),shown=all.filter(c=>!filter||(filter==='?'?c.why!=null:same(c.topic,filter)))
  if(!all.length)return '<section class="workPanel pEmpty">'+stack(0)+'<h2>Lembrar sem olhar</h2><p>Cartões perguntam na hora em que você está quase esquecendo. É o jeito de estudar com mais prova a favor.</p>'+link('pipaCreate','',icon('spark',18)+'Criar com a Pipa')+Desk.buttons(link('makeCard','','Escrever um','soft'),link('cardImport','','Trazer do Anki ou Quizlet','soft'))+'</section>'
  const topics=[...new Set(all.map(c=>c.topic).filter(Boolean))],wrong=all.filter(c=>c.why!=null).length
  return '<section class="workPanel pNow"><div><small>Hoje</small><h2>'+(q.length?'Revisar '+many(q.length,'cartão','cartões'):'Tudo em dia')+'</h2><p>'+(q.length?'Cerca de '+time(Math.max(1,q.length*.35))+'.':'Próxima revisão '+(w=>w===1?'amanhã':w>1?'em '+w+' dias':'em breve')(Estudo.days(day(),all.map(c=>c.next).sort()[0]))+'.')+'</p></div>'+stack(q.length)+(q.length?link('reviewCard','','Começar revisão'):link('reviewCard','extra','Praticar mesmo assim','soft'))+'</section>'+
   panel('Próximos dias',bars(fore.map((v,i)=>({v,l:i?fmt(shift(day(),i),{weekday:'narrow'}):'Hoje',t:fmt(shift(day(),i),{weekday:'long'})+': '+v}))))+
   '<section class="workPanel pCards"><div class="workTitle"><h2>'+many(all.length,'cartão','cartões')+'</h2>'+link('cardMenu','','Opções','link')+'</div>'+
   (topics.length>1||wrong?'<div class="pFilter">'+[['','Todos'],...(wrong?[['?','Erros · '+wrong]]:[]),...topics.slice(0,12).map(t=>[t,t])].map(([v,t])=>'<button type="button" data-act="cardFilter" data-v="'+esc(v)+'" aria-pressed="'+(v===filter)+'">'+esc(t)+'</button>').join('')+'</div>':'')+
   shown.slice(0,60).map(c=>row('cardOpen',c.id,c.question,[c.topic,Estudo.isNew(c)?'Novo':c.next<=day()?'Revisar hoje':'Volta '+short(c.next)].filter(Boolean).join(' · '))).join('')+
   (shown.length>60?line('Mostrando 60 de '+shown.length+'. Use a busca do app para achar os outros.'):'')+
   Desk.buttons(link('pipaCreate','',icon('spark',17)+'Criar com a Pipa'),link('makeCard','','Escrever um','soft'))+'</section>'
 }
 on('cardFilter',v=>{filter=v;Desk.refreshPeriod(0)})
 on('cardMenu',()=>sheet('Seus cartões',row('cardImport','','Trazer cartões','Do Anki, Quizlet ou planilha')+row('cardExport','','Levar cartões','Arquivo que abre no Anki, Quizlet e Excel')+row('cardPace','','Cartões novos por dia',freshLimit()+' por dia')))
 on('cardPace',()=>form('Ritmo de cartões novos',field('Novos por dia','fresh',freshLimit(),'number','required min="0" max="100" inputmode="numeric"')+line('Cada cartão novo volta umas 4 vezes no primeiro mês. Se a fila crescer demais, diminua por alguns dias.'),'Salvar',d=>change(()=>{own().fresh=+d.fresh},'Ritmo atualizado')))
 const full=()=>cards().length>=MAX||JSON.stringify(state.cards||[]).length>MAXBYTES
 const FULL='Seus cartões chegaram ao limite. Apague os que não usa mais para guardar novos.'
 function make(list){
  const t=day(),room=full()?0:MAX-cards().length,got=new Set(cards().map(c=>plain(c.question))),out=[]
  for(const c of list){const k=plain(c.question);if(!k||!c.answer||got.has(k)||out.length>=room)continue;got.add(k);out.push({id:uid(),topic:(c.topic||'').slice(0,36),question:c.question.slice(0,1400),answer:c.answer.slice(0,1200),next:t,step:0,...(c.from?{from:c.from.slice(0,200)}:{}),...(c.why!=null?{why:c.why}:{}),...(c.source?{source:c.source}:{})})}
  ;(state.cards??=[]).push(...out);return out
 }
 on('makeCard',i=>{
  const ref=i!==''&&i!=null?state.sources?.[i]:null
  form('Novo cartão','<label>Pergunta<textarea name="name" required maxlength="300" rows="2" placeholder="Uma ideia por cartão"></textarea></label><label>Resposta<textarea name="answer" required maxlength="1200" rows="4" placeholder="Curta, do jeito que você diria"></textarea></label>'+pick('topic','Matéria · opcional')+(ref?line('Fonte · '+ref.title):''),'Criar cartão',d=>{
   if(!d.answer.trim())return warn('Escreva a resposta.')
   if(full())return warn(FULL)
   if(cards().some(c=>plain(c.question)===plain(d.name)))return warn('Você já tem um cartão com essa pergunta.')
   change(()=>make([{question:d.name.trim(),answer:d.answer.trim(),topic:d.topic.trim(),source:ref?.doi}]),'Cartão criado')
  })
 })
 // A busca do app ainda chama pelo número da lista.
 on('cardInfo',i=>cards()[i]&&Desk.run('cardOpen',cards()[i].id))
 on('cardOpen',id=>{
  const c=byId(id);if(!c)return
  const r=Estudo.chance(c,day())
  sheet('Cartão','<div class="pRead">'+tag(c.topic)+'<h3>'+esc(c.question)+'</h3><p>'+esc(c.answer)+'</p>'+(c.from?'<blockquote>'+esc(c.from)+'</blockquote>':'')+'</div>'+
   stats(['Chance de lembrar',r==null?'Novo':Math.round(r*100)+'%'],['Volta',c.next<=day()?'Hoje':short(c.next)],['Erros',String(c.miss||0)])+(c.why!=null?line('No caderno de erros · '+WHY[c.why]):'')+(c.source?line('DOI · '+c.source):'')+
   link('editCard',id,'Editar','primary wide')+link('dropCard',id,'Excluir cartão','danger'))
 })
 on('editCard',id=>{
  const c=byId(id);if(!c)return
  form('Editar cartão','<label>Pergunta<textarea name="name" required maxlength="1400" rows="3">'+esc(c.question)+'</textarea></label><label>Resposta<textarea required maxlength="1200" rows="5" name="answer">'+esc(c.answer)+'</textarea></label>'+field('Matéria','topic',c.topic||'','text','maxlength="36" list="pTopics"')+'<datalist id="pTopics">'+names().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+(c.why!=null?Desk.check('solved','Tirar do caderno de erros'):''),'Salvar',d=>{
   if(!d.answer.trim())return warn('Preencha a resposta.')
   const x=byId(id);if(!x)return
   change(()=>{Object.assign(x,{question:d.name.trim(),answer:d.answer.trim(),topic:d.topic.trim()});if(d.solved)delete x.why},'Cartão atualizado')
  })
 })
 on('dropCard',id=>{if(byId(id))Desk.drop(()=>{state.cards=cards().filter(c=>c.id!==id)},'Cartão excluído')})
 on('cardImport',()=>{
  form('Trazer cartões',line('No Quizlet: Exportar e copiar. No Anki: Exportar como “Notas em texto simples”. Cada linha vira um cartão, com pergunta e resposta.')+
   '<label class="attach">'+icon('plus')+'Escolher arquivo<input type="file" id="cardFile" accept=".txt,.csv,.tsv,text/*"></label><label>Ou cole aqui<textarea name="list" rows="5" maxlength="400000" placeholder="mitose - divisão em duas células iguais"></textarea></label>'+pick('topic','Matéria · opcional')+'<p class="pFound" role="status"></p>','Trazer',d=>{
   const found=Estudo.parse(d.list||'');if(!found.length)return warn('Não achei pergunta e resposta. Separe com tabulação, ponto e vírgula ou hífen.')
   if(full())return warn(FULL)
   let n=0;const had=new Set(cards().map(c=>plain(c.question))),unique=new Set(found.map(c=>plain(c.question)).filter(q=>!had.has(q))).size
   if(change(()=>{n=make(found.map(c=>({...c,topic:c.topic||d.topic.trim()}))).length}))note(n<unique?many(n,'cartão novo','cartões novos')+'. '+(unique-n)+' ficaram de fora: você chegou ao limite':n?many(n,'cartão novo','cartões novos')+(n<found.length?'. '+(found.length-n)+(found.length-n===1?' era repetido':' eram repetidos'):''):'Você já tinha todos esses cartões')
  })
  const area=$('[name=list]'),say=dlg.querySelector('.pFound'),count=()=>{const n=area.value.trim()?Estudo.parse(area.value).length:0;say.textContent=area.value.trim()?n?many(n,'cartão encontrado','cartões encontrados'):'Ainda não reconheci pergunta e resposta.':''}
  area.oninput=count
  $('#cardFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>2e6)return warn('O arquivo passa de 2 MB.');area.value=(await f.text()).slice(0,400000);count()}
 })
 on('cardExport',()=>{
  if(!cards().length)return note('Você ainda não tem cartões.')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Estudo.csv(cards())],{type:'text/csv'}));a.download='cartoes-unyo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);note('Arquivo criado')
 })

 // ---------- Revisão: uma folha só, do primeiro ao último cartão.
 const gapText=n=>n===0?'hoje':n===1?'amanhã':n<30?n+' dias':n<365?Math.round(n/30)+(Math.round(n/30)===1?' mês':' meses'):localNum(Math.round(n/36.5)/10)+(n<548?' ano':' anos')
 let run=null
 function review(ids,title='Revisão'){
  if(!ids.length)return note('Nada para revisar agora.')
  run={ids:[...ids],all:ids.length,done:0,tally:[0,0,0,0],missed:[],back:[],title,free:title==='Prática'}
  save()
  sheet(title,'<div class="pTop">'+meter(0,'Progresso')+'<span id="pCount"></span></div><div class="pDeck" id="pDeck"></div><div class="pGrade" id="pGrade" role="group" aria-label="Como foi?"></div><div class="pUnder"><button type="button" class="link" id="pUndo" hidden>'+icon('left',16)+'Desfazer</button><button type="button" class="link" id="pWhy" hidden>'+icon('spark',16)+'Não entendi</button></div><div id="pExplain" aria-live="polite"></div>',null,'pReview')
  $('#pUndo').onclick=undo;$('#pWhy').onclick=()=>PipaIA.explain(run.ids[0],$('#pExplain'),$('#pWhy'));draw()
 }
 // Cada resposta vale na hora. O envio à conta é agrupado: a cada 12 s, ao terminar, ao fechar ou ao sair do app.
 let sending
 function soon(){if(!user)return save();pending=true;syncStatus();sending??=setTimeout(settle,12000);return true}
 function settle(){if(!sending)return;clearTimeout(sending);sending=null;save()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()})
 const here=()=>run&&dlg.open&&$('#pDeck')
 function draw(from=''){
  if(!here())return
  while(run.ids.length&&!byId(run.ids[0]))run.ids.shift()
  const c=byId(run.ids[0]);if(!c)return finish()
  const deck=$('#pDeck'),grade=$('#pGrade'),shown=Estudo.preview(c,day(),examFor(c.topic))
  dlg.querySelector('.pTop .workMeter i').style.width=100*run.done/(run.done+run.ids.length)+'%'
  $('#pCount').textContent=many(run.ids.length,'restante','restantes')
  $('#pExplain').innerHTML='';$('#pWhy').hidden=true;$('#pUndo').hidden=!run.back.length
  deck.innerHTML='<div class="pCard" data-id="'+c.id+'"><button type="button" class="pFront">'+tag(c.topic)+'<strong>'+esc(c.question)+'</strong><small>'+icon('eye',16)+'Responda de cabeça e toque</small></button><div class="pBack" aria-hidden="true">'+tag(c.topic)+'<small>'+esc(c.question)+'</small><strong>'+esc(c.answer)+'</strong>'+(c.from?'<blockquote>'+esc(c.from)+'</blockquote>':'')+'</div></div>'
  grade.className='pGrade wait'
  grade.innerHTML=[['Errei',1],['Difícil',2],['Acertei',3],['Fácil',4]].map(([t,g])=>'<button type="button" data-g="'+g+'" disabled><b>'+t+'</b><small>'+(run.free?'só treino':gapText(shown[g-1].gap))+'</small></button>').join('')
  const card=deck.firstChild
  card.querySelector('.pFront').onclick=()=>{
   if(card.classList.contains('open'))return
   card.classList.add('open');card.querySelector('.pFront').setAttribute('aria-hidden','true');card.querySelector('.pFront').tabIndex=-1;card.querySelector('.pBack').removeAttribute('aria-hidden')
   grade.classList.remove('wait');for(const b of grade.children)b.disabled=false
   $('#pWhy').hidden=typeof PipaIA==='undefined'
  }
  for(const b of grade.children)b.onclick=()=>mark(+b.dataset.g)
  if(from&&!Motion.reduced())card.animate([{transform:'translateX('+(from==='back'?-22:22)+'px)',opacity:.2},{transform:'none',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'})
  dlg.scrollTop=0
 }
 function mark(g){
  const c=byId(run.ids[0]);if(!c||$('#pGrade').classList.contains('wait'))return
  const d=day(),log=(state.reviews??={})[d]??=[0,0,0,0,0]
  run.back.push({id:c.id,card:JSON.stringify(c),log:JSON.stringify(log),d,ids:[...run.ids],done:run.done,tally:[...run.tally],missed:[...run.missed]})
  if(!run.free){if(Estudo.grade(c,g,d,examFor(c.topic)))log[4]++;log[g-1]++}
  run.tally[g-1]++;run.ids.shift()
  // Errou: volta ainda nesta sessão, alguns cartões depois.
  if(g===1){if(!run.missed.includes(c.id))run.missed.push(c.id);run.ids.splice(Math.min(run.ids.length,4),0,c.id)}
  else{run.done++;if(c.why!=null&&c.s>21&&!run.free)delete c.why}
  trim();if(soon())draw('next')
 }
 function undo(){
  const b=run?.back.pop();if(!b)return
  const i=cards().findIndex(c=>c.id===b.id);if(i<0)return warn('Esse cartão não existe mais.')
  state.cards[i]=JSON.parse(b.card);if(!run.free)state.reviews[b.d]=JSON.parse(b.log)
  Object.assign(run,{ids:b.ids,done:b.done,tally:b.tally,missed:b.missed});soon();draw('back')
 }
 // Guarda 400 dias de contagem. O detalhe de cada cartão fica no próprio cartão.
 function trim(){const k=Object.keys(state.reviews||{}).sort();while(k.length>400)delete state.reviews[k.shift()]}
 function finish(){
  settle()
  const [no,hard,ok,easy]=run.tally,n=run.done,missed=run.missed.map(byId).filter(Boolean),t=Estudo.forecast(cards(),day(),2)[1]
  sheet(run.title,'<div class="arriving">'+hero('Revisão concluída',many(n,'cartão','cartões'),n?(missed.length?many(n-missed.length,'lembrado','lembrados')+' de primeira.':'Todos lembrados de primeira.'):'')+
   stats(['Errei',no],['Difícil',hard],['Acertei',ok+easy])+
   (missed.length&&!run.free?'<section><h3>Por que você errou?</h3>'+line('Um toque. Isso vai para o caderno de erros e muda o que eu sugiro.')+missed.slice(0,8).map(whyRow).join('')+'</section>':'')+
   '<p class="pFoot">'+(t?'Amanhã: '+many(t,'cartão','cartões')+'.':'Nada marcado para amanhã.')+'</p></div>'+btn('close',0,'Concluir','primary wide'))
  render(false)
  if(n&&!run.free)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.entryIcon'))},420)
  run=null
 }
 const whyRow=c=>'<div class="pMiss"><b>'+esc(c.question.length>110?c.question.slice(0,108)+'…':c.question)+'</b><div role="group" aria-label="Motivo">'+WHY.map((w,i)=>'<button type="button" data-act="cardWhy" data-v="'+c.id+'|'+i+'" aria-pressed="'+(c.why===i)+'">'+w+'</button>').join('')+'</div></div>'
 on('cardWhy',v=>{
  const [id,i]=v.split('|'),c=byId(id);if(!c)return
  if(c.why===+i)delete c.why;else c.why=+i
  save();render(false)
  for(const b of dlg.querySelectorAll('[data-act=cardWhy]'))if(b.dataset.v.startsWith(id+'|'))b.setAttribute('aria-pressed',String(c.why===+b.dataset.v.split('|')[1]))
 })
 on('reviewCard',v=>{
  if(v==='extra')return review([...cards()].sort((a,b)=>(Estudo.chance(a,day())??0)-(Estudo.chance(b,day())??0)).slice(0,10).map(c=>c.id),'Prática')
  if(v==='erros')return review(cards().filter(c=>c.why!=null).slice(0,20).map(c=>c.id),due().some(c=>c.why!=null)?'Caderno de erros':'Prática')
  const q=due();if(!q.length)return note('Tudo revisado por hoje!')
  review((+v>0?q.slice(0,+v):q).map(c=>c.id))
 })

 // ---------- Sessão de estudo: o mesmo relógio do Lume, com matéria.
 const left=t=>t.end?Math.max(0,Math.ceil((t.end-Date.now())/1000)):t.left??60*t.minutes
 const clock=s=>pad(Math.floor(s/60))+':'+pad(s%60)
 let ticking
 on('studyStart',v=>{
  let o={};try{o=JSON.parse(v||'{}')}catch{}
  const {m:n,topic='',exam='',step=''}=o
  if(state.timer)return state.timer.study!=null?live():note('Já existe uma sessão de foco no Lume.')
  if(!n)return form('Estudar agora',pick('topic','Matéria')+field('Minutos','minutes',study().minutes||25,'number','required min="5" max="180"'),'Começar',d=>begin(+d.minutes,d.topic.trim()))
  begin(+n,topic,exam,step)
 })
 function begin(n,topic,exam='',step=''){
  Desk.modules[2].prime?.()
  state.timer={name:'Estudo'+(topic?' · '+topic:''),study:topic,minutes:n,end:Date.now()+60000*n,...(exam?{examId:exam,step}:{})}
  save();render(false);live()
 }
 function live(){
  const t=state.timer;if(t?.study==null)return
  sheet(esc(t.step||t.study||'Estudo livre'),'<div class="pTimer" id="pTimer"><div><strong>'+clock(left(t))+'</strong><small></small></div>'+face(4,64)+'</div><p class="pHint">Guarde o celular virado. No fim eu pergunto o que ficou.</p><button type="button" class="primary wide" id="pPause"></button><div class="workBtns"><button type="button" class="soft" id="pEnd">Terminar agora</button><button type="button" class="link" id="pDrop">Descartar</button></div>',null,'pLive')
  const tick=()=>{
   const x=state.timer,box=$('#pTimer');if(!box||!dlg.open){clearInterval(ticking);return}
   if(x?.study==null){clearInterval(ticking);return}
   const s=left(x);box.querySelector('strong').textContent=clock(s);box.querySelector('small').textContent=x.end?'até '+new Date(x.end).toTimeString().slice(0,5):'em pausa';box.style.setProperty('--p',100*(1-s/(60*x.minutes)));box.classList.toggle('paused',!x.end);$('#pPause').textContent=x.end?'Pausar':'Continuar'
  }
  clearInterval(ticking);ticking=setInterval(tick,500);tick()
  $('#pPause').onclick=()=>{const x=state.timer;if(x?.study==null)return;if(x.end){x.left=left(x);x.end=0}else x.end=Date.now()+1000*left(x);save();render(false);tick()}
  $('#pDrop').onclick=()=>Gestos.ask('Descartar sessão?','O tempo estudado não será registrado.','Descartar',()=>{delete state.timer;save();render(false);if(dlg.open)dlg.close()})
  $('#pEnd').onclick=()=>{
   const x=state.timer;if(x?.study==null)return
   const m=Math.round(x.minutes-left(x)/60);if(m<1){delete state.timer;save();render(false);dlg.close();return note('Menos de um minuto não entra no registro.')}
   delete state.timer;const s={date:day(),end:Date.now(),minutes:m,name:x.name,study:x.study,...(x.examId?{examId:x.examId,step:x.step}:{})};(state.sessions??=[]).push(s);save();render(false);ended(s)
  }
 }
 on('studyLive',live)
 // O fim da sessão é a melhor hora para lembrar: três perguntas do assunto ou uma explicação de cabeça.
 function ended(s){
  clearInterval(ticking)
  const mine=cards().filter(c=>same(c.topic,s.study)),q=(mine.length?mine:[]).sort((a,b)=>(Estudo.chance(a,day())??0)-(Estudo.chance(b,day())??0)).slice(0,3)
  const task=s.examId&&state.tasks.find(t=>t.examId===s.examId&&!t.exam&&t.subs?.some(x=>x.t===s.step&&!x.done)),again=!!task
  sheet('Sessão concluída','<div class="arriving">'+hero(s.study||'Estudo livre',time(s.minutes),'Registrado em '+(s.study||'estudo livre')+'. Nesta semana: '+time(minutes(last(7),s.study))+'.')+
   (again?'<button type="button" class="pCheck" id="pStep" aria-pressed="false"><i>'+icon('check',18)+'</i><span>'+esc(s.step)+'<small>Marcar como feito no plano</small></span></button>':'')+
   '<section class="pAsk"><h3>Agora feche o material</h3><p>'+(q.length?'Responder sem olhar fixa mais do que reler. São '+many(q.length,'pergunta','perguntas')+'.':'Conte de cabeça o que você lembra. Eu mostro o que faltou.')+'</p></section></div>'+
   (q.length?'<button type="button" class="primary wide" id="pQuick">Responder '+many(q.length,'pergunta','perguntas')+'</button>':btn('pipaTeach',esc(s.study||''),'Explicar de cabeça','primary wide'))+btn('close',0,'Agora não','link wide'))
  if($('#pQuick'))$('#pQuick').onclick=()=>review(q.map(c=>c.id),q.every(c=>c.next<=day())?'Revisão':'Prática')
  if($('#pStep'))$('#pStep').onclick=e=>{
   const b=e.currentTarget,t=state.tasks.find(t=>t.examId===s.examId&&!t.exam&&t.subs?.some(x=>x.t===s.step)),sub=t?.subs.find(x=>x.t===s.step);if(!sub)return
   sub.done=!sub.done;t.done=t.subs.every(x=>x.done);t.modified=true;save();render(false);b.setAttribute('aria-pressed',String(sub.done));b.classList.toggle('justChecked',sub.done)
  }
 }
 on('studyLog',v=>form('Anotar estudo',pick('topic','Matéria')+field('Minutos','minutes',v||30,'number','required min="1" max="720"')+field('Dia','date',day(),'date','required max="'+day()+'"'),'Anotar',d=>change(()=>log(d.topic.trim(),+d.minutes,d.date),'Estudo anotado')))
 function log(topic,n,d=day()){(state.sessions??=[]).push({date:d,end:Date.now(),minutes:n,name:'Estudo'+(topic?' · '+topic:''),study:topic})}

 // ---------- Evolução
 function evolution(){
  const w=last(7),before=Array.from({length:7},(_,i)=>shift(day(),i-13)),m=w.map(d=>minutes([d])),sum=m.reduce((a,b)=>a+b,0),prev=minutes(before),seen=cards().filter(c=>!Estudo.isNew(c)),keep=seen.length?seen.reduce((a,c)=>a+Estudo.chance(c,day()),0)/seen.length:null,month=last(30),r=month.map(d=>counts(d)).reduce((a,x)=>a.map((v,i)=>v+(x[i]||0)),[0,0,0,0,0]),tries=r[0]+r[1]+r[2]+r[3],h=hits()
  if(!sum&&!seen.length&&!h&&!sessions().length)return '<section class="workPanel pEmpty">'+stack(0)+'<h2>Sua evolução aparece aqui</h2><p>Estude uma vez com o relógio, revise um cartão ou faça um simulado. A partir daí eu mostro o que está firme e o que está escapando.</p>'+link('studyStart','','Estudar agora')+link('studyLog','','Anotar o que já estudei','soft wide')+'</section>'
  const by=names().map(n=>({n,m:minutes(month,n),h:hits(n),c:seen.filter(c=>same(c.topic,n))})).filter(x=>x.m||x.h||x.c.length).sort((a,b)=>b.m-a.m),top=Math.max(1,...by.map(x=>x.m))
  return '<section class="workPanel pWeekHero"><small>Últimos 7 dias</small><strong>'+time(sum)+'</strong><p>'+(prev?(sum>=prev?time(sum-prev)+' a mais':time(prev-sum)+' a menos')+' que nos 7 anteriores':'Primeira semana com registro')+'</p>'+bars(m.map((v,i)=>({v,l:fmt(w[i],{weekday:'narrow'}),t:fmt(w[i],{weekday:'long'})+': '+time(v)})))+'</section>'+
   (keep!=null||h?panel('O que ficou','<div class="pPair">'+(keep!=null?'<div><strong>'+Math.round(keep*100)+'%</strong><small>chance de lembrar agora, em '+many(seen.length,'cartão','cartões')+'</small></div>':'')+(tries?'<div><strong>'+Math.round(100*(tries-r[0])/tries)+'%</strong><small>lembrados nas revisões do mês</small></div>':'')+(h?'<div><strong>'+h.pct+'%</strong><small>de acerto em '+many(h.all,'questão','questões')+'</small></div>':'')+'</div>'+(keep!=null?line('Estimativa da memória pelo método FSRS, a partir das suas respostas.'):'')):'')+
   (by.length?panel('Por matéria',by.slice(0,10).map(x=>'<button type="button" class="pSub" data-act="subject" data-v="'+esc(x.n)+'" style="--c:'+ink(x.n)+'"><span><b>'+esc(x.n)+'</b><small>'+[x.m?time(x.m):'sem tempo registrado',x.h?x.h.pct+'% nas questões':''].filter(Boolean).join(' · ')+'</small></span><i><u style="width:'+100*x.m/top+'%"></u></i></button>').join('')+line('Tempo dos últimos 30 dias.')):'')+
   errorsPanel()+
   panel('Leitura da Pipa',line('Eu olho seus números e digo o que mudar primeiro.')+Desk.buttons(link('pipaReading','',icon('spark',18)+'Ler minha evolução'),link('studyLog','','Anotar estudo','soft')))
 }
 function errorsPanel(){
  const e=cards().filter(c=>c.why!=null);if(!e.length)return ''
  const by=WHY.map((w,i)=>[w,e.filter(c=>c.why===i).length]),max=by.reduce((a,b)=>b[1]>a[1]?b:a),tip=['Falta base: volte ao material antes de fazer mais questões.','Faça cartões de contraste: “qual a diferença entre A e B?”','Sublinhe o que o enunciado pede antes de ler as alternativas.','Treine com tempo marcado e pule o que travar.'][WHY.indexOf(max[0])]
  return panel('Caderno de erros','<div class="pWhy">'+by.map(([w,n])=>'<div class="'+(w===max[0]?'top':'')+'"><b>'+n+'</b><small>'+w+'</small></div>').join('')+'</div>'+line(tip)+Desk.buttons(link('reviewCard','erros','Refazer erros'),link('pipaErrors','','Ver erros','soft')))
 }
 on('pipaErrors',()=>{filter='?';Desk.index===4?(dlg.open&&dlg.close(),Desk.tab===2?render(false):Desk.select(2)):Desk.open(4,'pushState',day(),2)})

 function page(tab){
  if(tab===0)return now()+tools()+PipaProva.today()+PipaProva.examCard()+week()
  if(tab===1)return PipaIA.materials()
  if(tab===2)return cardsPage()
  if(tab===3)return PipaProva.examsPage()
  if(tab===5)return PipaProva.subjectsPage()
  return evolution()
 }
 Desk.register(4,{tabs:['Hoje','Materiais','Cartões','Provas'],summary,page,due,finished:ended,query:q=>{
  if(/^(pesquis|buscar artigos|procurar artigos)/.test(q))return [{agent:4,text:'Revise o tema antes de consultar o Crossref. Você pode salvar as fontes na sua biblioteca.',search:q.replace(/^(?:pesquis\w*|buscar artigos|procurar artigos)\s*(?:sobre |por )?/,'').slice(0,140),local:true,ts:Date.now()}]
  if(/\b(?:cartoes|revisoes|biblioteca|plano de estudo)\b|tenho prova/.test(q))return (n=>response(4,n?'Você tem '+n+(n>1?' cartões':' cartão')+' para revisar hoje. Quer começar agora? Tudo fica em Estudos.':'Nada para revisar hoje. Quer planejar a próxima prova ou guardar um material novo?'))(due().length)
 }})
 return {cards,byId,due,make,full,FULL,commit,session,settle,review,suggest,names,same,subjects,ink,tag,pick,sheet,hero,meter,bars,many,time,minutes,hits,last,exams,nextExams,examName,subjectOf,examFor,log,counts,own,study,uid,tile,stack,whyRow,WHY,INKS,MAX,get slot(){return slot}}
})()
