// Provas com plano que se refaz e matérias com nota, falta e horário. As contas ficam em estudo.js.
const PipaProva=(()=>{
 const {on,form,link,row,panel,line,short,change,plain}=Desk
 const {sheet,hero,meter,many,time,same,names,subjects,ink,exams,nextExams,examName,subjectOf,own,study,uid}=Pipa
 const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],LEVELS=['Difícil','Médio','Tranquilo','Já sei']
 const left=d=>Estudo.days(day(),d)
 const inDays=d=>{const n=left(d);return n<0?'Já passou':n===0?'Hoje':n===1?'Amanhã':'Faltam '+n+' dias'}
 const examBy=id=>exams().find(t=>t.examId===id)
 const plan=t=>t.examId?state.tasks.filter(x=>x.examId===t.examId&&!x.exam).sort((a,b)=>a.date.localeCompare(b.date)):[]
 const chipBoxes=(legend,name,list,on)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,t])=>'<label><input type="checkbox" name="'+name+v+'" value="1" '+(on.includes(v)?'checked':'')+'><span>'+t+'</span></label>').join('')+'</fieldset>'
 const chips=(legend,name,list,now)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,t])=>'<label><input type="radio" name="'+name+'" value="'+esc(v)+'" '+(String(v)===String(now)?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>'

 // Um assunto conta como visto quando a pessoa marcou aqui ou concluiu o “Estudar” dele na rotina.
 function seen(t,x){return !!x.done||plan(t).some(p=>(p.subs||[]).some(s=>s.t==='Estudar '+x.t&&(s.done||p.done)))}
 const progress=t=>{const all=t.topics||[],n=all.filter(x=>seen(t,x)).length;return {n,all:all.length,pct:all.length?100*n/all.length:0}}
 const lateOf=t=>plan(t).filter(x=>!x.done&&x.date<day())

 // ---------- Prova: o que é, o que cai, prévia do plano
 const ENEM=[['Linguagens',['Interpretação de textos','Gêneros e funções da linguagem','Literatura brasileira','Artes e cultura','Língua estrangeira']],['Humanas',['Brasil Colônia e Império','Brasil República','História geral','Geografia do Brasil','Geopolítica e globalização','Meio ambiente','Filosofia','Sociologia']],['Natureza',['Ecologia','Citologia e genética','Corpo humano e saúde','Mecânica e energia','Eletricidade e ondas','Química geral e estequiometria','Química orgânica','Físico-química']],['Matemática',['Razão, proporção e porcentagem','Estatística e gráficos','Funções','Geometria plana','Geometria espacial','Probabilidade e contagem']],['Redação',['Estrutura da redação','Proposta de intervenção']]]
 let draft=null
 on('exam',id=>{
  const t=id&&examBy(id),p=study()
  draft=t?{id,name:examName(t),subject:t.subject||'',date:t.date,time:t.time||'',minutes:t.daily||p.minutes||40,week:t.week||[1,2,3,4,5],topics:(t.topics||[]).map(x=>({...x,...(seen(t,x)?{done:true}:{})}))}
   :{name:typeof id==='object'&&id?.name||'',subject:typeof id==='object'&&id?.subject||p.subject||'',date:typeof id==='object'&&id?.date||(p.exam>day()?p.exam:''),time:typeof id==='object'&&id?.time||'',minutes:p.minutes||40,week:[1,2,3,4,5],topics:typeof id==='object'&&id?.topics||[]}
  basics()
 })
 function basics(){
  const x=draft
  form(x.id?'Editar prova':'Nova prova',field('Qual prova?','name',x.name,'text','required maxlength="48" placeholder="Ex.: P1 de Cálculo, ENEM"')+Pipa.pick('subject','Matéria · opcional',x.subject)+
   '<div class="two">'+field('Dia','date',x.date,'date','required min="'+shift(day(),x.id?0:1)+'" max="2200-12-31"')+field('Hora · opcional','time',x.time,'time')+'</div>'+
   field('Minutos por dia','minutes',x.minutes,'number','required min="10" max="600" inputmode="numeric"')+chipBoxes('Dias de estudo','w',[1,2,3,4,5,6,0].map(i=>[i,WD[i]]),x.week),'Escolher o que cai',d=>{
   const week=[0,1,2,3,4,5,6].filter(i=>d['w'+i]);if(!week.length)return warn('Escolha pelo menos um dia para estudar.')
   Object.assign(x,{name:d.name.trim(),subject:d.subject.trim(),date:d.date,time:d.time||'',minutes:+d.minutes,week});topics()
  })
 }
 function topics(){
  const x=draft,enem=/enem/i.test(x.name)
  form('O que cai?','<label>Um assunto por linha<textarea name="list" rows="8" maxlength="6000" placeholder="Limites&#10;Derivadas&#10;Regra da cadeia">'+esc(x.topics.map(t=>t.t).join('\n'))+'</textarea></label>'+
   '<div class="workBtns pFill"><button type="button" class="soft" id="pRead">'+icon('camera',17)+'Ler edital ou ementa</button>'+(enem?'<button type="button" class="soft" id="pEnem">Assuntos do ENEM</button>':'')+'</div>'+
   line(enem?'A lista do ENEM é um ponto de partida pelas áreas da prova. Confira a data no site do Inep.':'Pode deixar vazio: eu guardo só a prova e as revisões dos cartões dessa matéria.'),'Ver o plano',d=>{
   const old=new Map(x.topics.map(t=>[plain(t.t),t])),seen=new Set(),list=(d.list||'').split('\n').map(s=>s.replace(/^\s*(?:[•*–-]\s*|\d{1,3}(?:\.\d+)*[.)]\s+|\d+(?:\.\d+)+\s+)/,'').trim().slice(0,90)).filter(s=>s&&!seen.has(plain(s))&&seen.add(plain(s))).slice(0,80)
   x.topics=list.map(t=>old.get(plain(t))||{t,level:1});x.topics.length?preview():store([])
  })
  const keep=()=>{const m=new Map(x.topics.map(t=>[plain(t.t),t]));x.topics=$('[name=list]').value.split('\n').map(s=>s.trim()).filter(Boolean).map(t=>m.get(plain(t))||{t:t.slice(0,90),level:1})}
  $('#pRead').onclick=()=>{keep();PipaIA.syllabus(r=>{const have=new Set(x.topics.map(t=>plain(t.t)));x.topics.push(...r.assuntos.filter(a=>!have.has(plain(a.t))).map(a=>({t:a.t,level:1})));if(r.data>day()&&!x.date)x.date=r.data;topics();note(many(r.assuntos.length,'assunto lido','assuntos lidos')+'. Confira antes de seguir.')},topics)}
  if($('#pEnem'))$('#pEnem').onclick=()=>{$('[name=list]').value=ENEM.flatMap(([,l])=>l).join('\n')}
 }
 const build=x=>Estudo.plan({topics:x.topics.map(t=>({...t,level:t.level===3?2:t.level,done:t.done||t.level===3})),from:day(),exam:x.date,week:x.week,minutes:x.minutes})
 // Prévia viva: a pessoa diz o que é difícil e o plano muda na mesma folha.
 function preview(){
  const x=draft
  sheet('Seu plano','<div id="pPlanHero"></div><p class="pHint">Toque no assunto para dizer o quanto ele pesa para você.</p><div class="pTopics">'+x.topics.map((t,i)=>'<button type="button" data-i="'+i+'"><span>'+esc(t.t)+'</span><em></em></button>').join('')+'</div><div id="pPlanDays"></div><button type="button" class="primary wide" id="pStore">Colocar na rotina</button><button type="button" class="link wide" id="pBackTopics">Mudar assuntos</button>')
  const paint=b=>{const t=x.topics[b.dataset.i],l=t.done?3:t.level??1;b.className='l'+l;b.querySelector('em').textContent=LEVELS[l];b.setAttribute('aria-label',t.t+', '+LEVELS[l]+'. Toque para mudar')}
  const draw=first=>{
   const p=build(x),sum=p.days.reduce((a,d)=>a+d.minutes,0)
   const box=$('#pPlanHero'),value=many(p.days.length,'dia de estudo','dias de estudo'),kinds=p.days.flatMap(d=>d.items.map(i=>i.kind)),rev=kinds.filter(k=>k==='review').length,hint=!p.days.length?'A prova é hoje. Guarde a data e faça uma passada pelos cartões.':time(sum)+' até '+fmt(x.date,{day:'numeric',month:'long'})+(rev?', com '+many(rev,'revisão','revisões'):'')+(kinds.includes('final')?' e um dia para os erros':'')+'.'
   if(first)box.innerHTML=hero(x.name,value,hint);else{box.querySelector('strong').textContent=value;box.querySelector('p').textContent=hint}
   $('#pPlanDays').innerHTML=(p.left.length?'<div class="pWarn"><b>'+many(p.left.length,'assunto não coube','assuntos não couberam')+'</b><p>'+esc(p.left.slice(0,4).join(', '))+(p.left.length>4?' e mais '+(p.left.length-4):'')+'. Aumente os minutos, inclua mais dias ou marque como “Já sei” o que dá para pular.</p></div>':'')+
    (p.days.length?'<h3>Primeiros dias</h3>':'')+p.days.slice(0,4).map(d=>'<div class="pDay"><b>'+(d.date===day()?'Hoje':fmt(d.date,{weekday:'short',day:'numeric'}))+'</b><span>'+d.items.map(i=>esc(Estudo.label(i))).join('<br>')+'</span><small>'+d.minutes+' min</small></div>').join('')
  }
  for(const b of dlg.querySelectorAll('.pTopics button')){paint(b);b.onclick=()=>{const t=x.topics[b.dataset.i],l=t.done?3:t.level??1,n={1:0,0:2,2:3,3:1}[l];delete t.done;t.level=n;paint(b);draw()}}
  draw(true);$('#pStore').onclick=()=>store(build(x).days);$('#pBackTopics').onclick=topics
 }
 function store(list){
  const x=draft,id=x.id||uid()
  const undo=checkpoint(['tasks','profile'])
  // O que já foi feito fica. Só o que estava em aberto é refeito.
  if(!Pipa.commit(()=>{
   const old=x.id&&examBy(x.id)
   state.tasks=state.tasks.filter(t=>t===old||t.examId!==id||t.done||t.exam)
   const base=old||{done:false};Object.assign(base,{name:'Prova · '+x.name,exam:true,examId:id,date:x.date,time:x.time,agent:4,subject:x.subject,daily:x.minutes,week:x.week,topics:x.topics.map(t=>({t:t.t,level:t.level===3?2:t.level??1,...(t.done||t.level===3?{done:true}:{})}))})
   if(!old)state.tasks.push(base)
   place(id,x.name,list)
   Object.assign(own(),{exam:x.date,subject:own().subject||x.subject,minutes:x.minutes})
  }))return
  dlg.close();if(Desk.index===4)render(false);else Desk.open(4,'pushState',day(),3)
  note(list.length?'Prova e '+many(list.length,'dia','dias')+' na rotina':'Prova guardada',undo);draft=null
 }
 const place=(id,name,list)=>{for(const d of list)state.tasks.push({name:'Estudar para '+name,date:d.date,time:'',duration:d.minutes,agent:4,done:false,examId:id,subs:d.items.map(i=>({t:Estudo.label(i),done:false}))})}
 // Refazer: o passado não vira dívida. O que falta é espalhado de hoje até a prova.
 on('examReplan',id=>{
  const t=examBy(id);if(!t)return
  const undo=checkpoint(['tasks']),topics=(t.topics||[]).map(x=>({...x,done:seen(t,x)}))
  const p=Estudo.plan({topics,from:day(),exam:t.date,week:t.week||[],minutes:t.daily||40})
  if(!Pipa.commit(()=>{
   t.topics=topics.map(x=>({t:x.t,level:x.level,...(x.done?{done:true}:{})}))
   state.tasks=state.tasks.filter(x=>x.examId!==id||x.exam||x.done);place(id,examName(t),p.days)
  }))return
  if(dlg.open)dlg.close();render(false);note(p.left.length?'Plano refeito. '+many(p.left.length,'assunto não coube','assuntos não couberam')+' no tempo que falta':'Plano refeito a partir de hoje',undo)
 })
 on('examOpen',id=>{
  const t=examBy(id);if(!t)return
  const g=progress(t),late=lateOf(t).length,next=plan(t).filter(x=>!x.done&&x.date>=day()).slice(0,3)
  sheet(esc(examName(t)),hero(t.subject||'Prova',inDays(t.date),fmt(t.date,{weekday:'long',day:'numeric',month:'long'})+(t.time?', '+t.time:''),g.all?meter(g.pct,'Assuntos vistos')+'<p id="pSeen">'+g.n+' de '+g.all+' assuntos vistos</p>':'')+
   (late?'<div class="pWarn"><b>'+many(late,'dia ficou','dias ficaram')+' para trás</b><p>Acontece. Eu redistribuo o que falta até a prova.</p>'+link('examReplan',id,'Refazer o plano','soft')+'</div>':'')+
   (g.all?'<h3>O que cai</h3><div class="pSeenList">'+t.topics.map((x,i)=>'<button type="button" class="pCheck" data-i="'+i+'" aria-pressed="'+seen(t,x)+'"><i>'+icon('check',18)+'</i><span>'+esc(x.t)+'<small>'+LEVELS[x.level??1]+'</small></span></button>').join('')+'</div>':line('Diga o que cai e eu monto o plano até o dia.'))+
   (next.length?'<h3>Próximos dias</h3>'+next.map(x=>'<div class="pDay"><b>'+(x.date===day()?'Hoje':fmt(x.date,{weekday:'short',day:'numeric'}))+'</b><span>'+(x.subs||[]).map(s=>esc(s.t)).join('<br>')+'</span><small>'+(x.duration||'')+' min</small></div>').join(''):'')+
   (g.all?link('studyStart',Pipa.session(25,subjectOf(t)),'Estudar 25 min','primary wide'):link('exam',id,'Montar o plano','primary wide'))+Desk.buttons(link('pipaQuiz',JSON.stringify({exam:id}),'Questões','soft'),link('exam',id,'Editar','soft'))+link('examDrop',id,'Excluir prova','danger'))
  for(const b of dlg.querySelectorAll('.pSeenList .pCheck'))b.onclick=()=>{
   const now=examBy(id),x=now?.topics[b.dataset.i];if(!x)return
   const was=seen(now,x);if(was){delete x.done;for(const p of plan(now))for(const s of p.subs||[])if(s.t==='Estudar '+x.t&&(s.done||p.done)){s.done=false;p.done=false}}else{x.done=true;for(const p of plan(now))for(const s of p.subs||[])if(s.t==='Estudar '+x.t){s.done=true;if(p.subs.every(y=>y.done))p.done=true}}
   save();render(false);b.setAttribute('aria-pressed',String(!was));b.classList.toggle('justChecked',!was)
   const g=progress(now);$('#pSeen').textContent=g.n+' de '+g.all+' assuntos vistos';dlg.querySelector('.pHero .workMeter i').style.width=g.pct+'%'
   if(!was&&g.n===g.all)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.entryIcon'))},460)
  }
 })
 on('examDrop',id=>{const t=examBy(id);if(t)Desk.remove('Excluir prova?','O plano em aberto sai da rotina. O que você já fez continua lá.',()=>{state.tasks=state.tasks.filter(x=>x!==t&&(x.examId!==id||x.done));if(own().exam===t.date)delete own().exam})})
 // Prova antiga, criada antes do plano: ganha identidade ao abrir.
 const ident=t=>t.examId??=uid()
 function examsPage(){
  const list=nextExams(),past=exams().filter(t=>t.done||t.date<day()).sort((a,b)=>b.date.localeCompare(a.date))
  if(!list.length&&!past.length)return '<section class="workPanel pEmpty"><div class="pCal" aria-hidden="true"><i></i><b>?</b></div><h2>Qual é a próxima prova?</h2><p>Diga o dia e o que cai. Eu espalho os assuntos até lá, com revisões no meio, e refaço tudo se você perder um dia.</p>'+link('exam','','Marcar prova')+link('pipaQuiz','','Fazer questões agora','soft wide')+'</section>'
  return list.map((t,i)=>card(t,i===0)).join('')+'<section class="workPanel pSlim">'+'<button type="button" class="pAdd" data-act="exam" data-v="">'+icon('date',22)+'<span><b>Marcar outra prova</b></span>'+icon('plus',18)+'</button></section>'+
   (past.length?panel('Já passaram',past.slice(0,8).map(t=>row('examDone',ident(t),examName(t),short(t.date)+(t.score!=null?' · nota '+localNum(t.score):' · como foi?'))).join('')):'')
 }
 function card(t,big){
  const g=progress(t),late=lateOf(t).length,n=left(t.date),id=ident(t),next=plan(t).find(x=>!x.done&&x.date>=day())
  return '<section class="workPanel pExam'+(big?' big':'')+'"><button type="button" class="pExamTop" data-act="examOpen" data-v="'+id+'"><span class="pCal" aria-hidden="true"><i>'+fmt(t.date,{month:'short'}).replace('.','')+'</i><b>'+(+t.date.slice(8))+'</b></span><span><small>'+esc(t.subject||'Prova')+'</small><b>'+esc(examName(t))+'</b><em>'+(n===0?'É hoje':n===1?'É amanhã':'Faltam '+n+' dias')+'</em></span>'+icon('right',18)+'</button>'+
   (g.all?meter(g.pct,g.n+' de '+g.all+' assuntos vistos')+'<p class="pHint">'+g.n+' de '+g.all+' assuntos vistos'+(next?' · próximo: '+(next.date===day()?'hoje':short(next.date)):'')+'</p>':'')+
   (late?'<div class="pWarn"><b>'+many(late,'dia ficou','dias ficaram')+' para trás</b>'+link('examReplan',id,'Refazer o plano','soft')+'</div>':!g.all?link('exam',id,'Montar o plano','soft wide'):'')+'</section>'
 }
 on('examDone',id=>{
  const t=examBy(id);if(!t)return
  const old=find(t.subject)?.grades?.find(g=>g.exam===id),top=t.subject?max(find(t.subject)||{}):1000
  form(esc(examName(t)),line('Como foi? '+(t.subject?'A nota entra em '+t.subject+', de 0 a '+localNum(top)+'.':'Guarde a nota para acompanhar sua evolução.')+' O que ainda estava em aberto no plano sai da rotina.')+field('Nota · opcional','score',t.score??'','number','min="0" max="'+top+'" step="any" inputmode="decimal"')+(t.subject?field('Peso na média','weight',old?.w??1,'number','required min="0.1" max="100" step="any" inputmode="decimal"'):''),'Guardar',d=>change(()=>{
   const t=examBy(id);if(!t)return
   t.done=true;state.tasks=state.tasks.filter(x=>x.examId!==id||x.exam||x.done)
   if(d.score===''){delete t.score;const s=find(t.subject);if(s?.grades)s.grades=s.grades.filter(g=>g.exam!==id);return}
   t.score=+d.score
   if(t.subject){const s=ensure(t.subject),g=(s.grades??=[]).find(g=>g.exam===id);if(g)Object.assign(g,{v:t.score,w:+d.weight||1});else s.grades.push({id:uid(),exam:id,n:examName(t).slice(0,40),v:t.score,w:+d.weight||1})}
  },'Prova registrada'),link('examDrop',id,'Excluir prova','danger'))
 })
 // Peças da tela Hoje
 const examCard=()=>{const t=nextExams()[0];return t?card(t,true):'<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="exam" data-v="">'+icon('date',22)+'<span><b>Tem prova chegando?</b><small>Eu monto o plano até o dia</small></span>'+icon('plus',18)+'</button></section>'}

 // ---------- Matérias
 const find=name=>subjects().find(s=>same(s.name,name))
 function ensure(name){const s=find(name);if(s)return s;const x={id:uid(),name:name.slice(0,36),c:subjects().length%Pipa.INKS.length};(state.subjects??=[]).push(x);return x}
 const max=s=>s.max||10
 const gradesOf=s=>Estudo.grades(s?.grades||[],s?.pass??6,max(s||{}))
 const say=s=>{
  const g=gradesOf(s),n=v=>localNum((g.status==='failed'?Math.floor:Math.round)(v*100+(g.status==='failed'?1e-7:0))/100)
  return {empty:['Sem notas','Lance a primeira nota ou as provas que faltam.'],passed:['Média '+n(g.avg??0),'Passou. A média mínima é '+n(s?.pass??6)+'.'],failed:['Média '+n(g.avg??0),'Abaixo de '+n(s?.pass??6)+'. Veja se há recuperação ou prova final.'],
   safe:['Já passou','Mesmo com zero no que falta, a média fica acima de '+n(s?.pass??6)+'.'],hard:['Precisa de '+n(g.need??0),'É mais que o máximo nas avaliações que faltam. Fale com o professor sobre recuperação.'],open:['Precisa de '+n(g.need??0),(g.avg!=null?'Média até agora: '+n(g.avg)+'. ':'')+'É o que falta tirar, em média, no que resta.']}[g.status]
 }
 const away=s=>Estudo.absences(s?.classes,s?.limit??25,s?.missed||0)
 const slotText=x=>WD[x.d]+' '+x.from+(x.to?' às '+x.to:'')+(x.room?' · '+x.room:'')
 function subjectsPage(){
  const list=names()
  if(!list.length)return '<section class="workPanel pEmpty">'+Pipa.stack(0)+'<h2>Suas matérias</h2><p>Notas, faltas e horários em um lugar. Eu digo quanto falta tirar e quantas aulas ainda dá para perder.</p>'+link('subjectNew','','Adicionar matéria')+link('pipaTimetable','',icon('camera',18)+'Ler a grade por foto','soft wide')+'</section>'
  const days=[1,2,3,4,5,6,0].map(d=>[d,subjects().flatMap(s=>(s.slots||[]).filter(x=>x.d===d).map(x=>({...x,s}))).sort((a,b)=>a.from.localeCompare(b.from))]).filter(x=>x[1].length)
  return panel('Matérias',list.map(name=>{
   const s=find(name),g=s&&s.grades?.length?gradesOf(s):null,a=away(s),t=s?say(s):null
   return '<button type="button" class="pSub" data-act="subject" data-v="'+esc(name)+'" style="--c:'+ink(name)+'"><span><b>'+esc(name)+'</b><small>'+esc([g?t[0]+(g.status==='hard'?', e o máximo é '+localNum(max(s)):''):'',a?(a.left<0?'Passou do limite de faltas':'Pode faltar '+many(a.left,'aula','aulas')):''].filter(Boolean).join(' · ')||'Toque para lançar notas e faltas')+'</small></span>'+icon('right',17)+'</button>'}).join('')+Desk.buttons(link('subjectNew','',icon('plus',17)+'Matéria'),link('pipaTimetable','',icon('camera',17)+'Grade por foto','soft')))+
   (days.length?panel('Semana de aulas','<div class="pGrid">'+days.map(([d,l])=>'<div class="'+(d===new Date().getDay()?'now':'')+'"><b>'+WD[d]+'</b>'+l.map(x=>'<button type="button" data-act="subject" data-v="'+esc(x.s.name)+'" style="--c:'+ink(x.s.name)+'"><small>'+x.from+'</small>'+esc(x.s.name)+'</button>').join('')+'</div>').join('')+'</div>'):'')
 }
 on('subjectNew',name=>subjectForm(name||''))
 on('subjectEdit',name=>subjectForm(name,find(name)||{name}))
 function subjectForm(name,s){
  form(s?'Editar matéria':'Nova matéria',field('Nome','name',s?.name||name||'','text','required maxlength="36" placeholder="Ex.: Cálculo 1"')+'<div class="two">'+field('Média para passar','pass',s?.pass??6,'number','required min="0" max="1000" step="any" inputmode="decimal"')+field('Nota máxima','max',s?.max??10,'number','required min="1" max="1000" step="any" inputmode="decimal"')+'</div>'+
   '<div class="two">'+field('Aulas no período','classes',s?.classes??'','number','min="1" max="1000" inputmode="numeric" placeholder="Ex.: 60"')+field('Limite de faltas (%)','limit',s?.limit??25,'number','required min="0" max="100" inputmode="numeric"')+'</div>'+
   chips('Peso no seu estudo','w',[[1,'Leve'],[2,'Normal'],[3,'Pesada']],s?.w||2)+line('25% de faltas é o costume no Brasil, mas cada instituição tem a sua regra. Confira a média e o limite da sua.'),'Salvar',d=>{
   const n=d.name.trim(),now=s?.id&&subjects().find(x=>x.id===s.id),clash=find(n);if(clash&&clash!==now)return warn('Essa matéria já existe.')
   if(+d.pass>+d.max)return warn('A média para passar não pode ser maior que a nota máxima.')
   change(()=>{const x=now||ensure(n),old=now?.name||s?.name;if(old&&!same(old,n))rename(old,n);Object.assign(x,{name:n,pass:+d.pass,max:+d.max,limit:+d.limit,w:+d.w});if(d.classes)x.classes=+d.classes;else delete x.classes},s?'Matéria atualizada':'Matéria criada')
  })
 }
 // O nome liga cartões, tempo, provas e simulados. Trocar o nome troca em todos.
 function rename(a,b){
  for(const c of state.cards||[])if(same(c.topic,a))c.topic=b
  for(const x of state.sessions||[])if(x.study!=null&&same(x.study,a))x.study=b
  for(const q of state.quizzes||[])if(same(q.topic,a))q.topic=b
  for(const t of state.tasks)if(t.exam&&same(t.subject,a))t.subject=b
  for(const k of ['questions','digests'])for(const q of state[k]||[])if(same(q.topic,a))q.topic=b
  if(state.drill){if(same(state.drill.topic,a))state.drill.topic=b;for(const q of state.drill.items)if(same(q.topic,a))q.topic=b}
  if(state.timer?.study!=null&&same(state.timer.study,a)){state.timer.study=b;state.timer.name='Estudo · '+b}
  if(same(own().subject,a))own().subject=b
 }
 on('subject',name=>{
  const s=find(name)||{name},[big,small]=say(s),a=away(s),cards=Pipa.cards().filter(c=>same(c.topic,name)),h=Pipa.hits(name),m=Pipa.minutes(Pipa.last(30),name)
  sheet(esc(name),hero('Nota',big,small)+
   '<div class="pBlock"><div class="workTitle"><h3>Avaliações</h3>'+link('gradeNew',name,'Adicionar','link')+'</div>'+((s.grades||[]).map(g=>row('gradeEdit',s.id+'|'+g.id,g.n,'Peso '+localNum(g.w),'<b class="pNote">'+(g.v==null?'?':localNum(g.v))+'</b>')).join('')||line('Inclua também as que ainda não aconteceram, sem nota. É assim que eu calculo quanto falta.'))+'</div>'+
   '<div class="pBlock"><div class="pStep"><span><b>Faltas</b><small id="pAway"></small></span><button type="button" data-n="-1" aria-label="Tirar uma falta">−</button><strong id="pMissed"></strong><button type="button" data-n="1" aria-label="Somar uma falta">+</button></div></div>'+
   '<div class="pBlock"><div class="workTitle"><h3>Aulas</h3>'+link('slotNew',name,'Adicionar','link')+'</div>'+((s.slots||[]).map((x,i)=>row('slotDrop',s.id+'|'+i,slotText(x),'Toque para remover',icon('x',16))).join('')||line('Com o horário, a aula de hoje aparece na primeira tela.'))+'</div>'+
   Desk.stats(['Estudo em 30 dias',m?time(m):'0 min'],['Cartões',String(cards.length)],['Nas questões',h?h.pct+'%':'Sem dados'])+
   link('studyStart',Pipa.session(25,name),'Estudar 25 min','primary wide')+Desk.buttons(link('pipaCreate',name,'Criar cartões','soft'),link('pipaQuiz',JSON.stringify({topic:name}),'Questões','soft'))+Desk.buttons(link('subjectEdit',name,'Editar matéria','link'),find(name)?link('subjectDrop',name,'Excluir','link'):''))
  const draw=()=>{const x=find(name),a=away(x);$('#pMissed').textContent=x?.missed||0;$('#pAway').textContent=!a?'Informe quantas aulas há em Editar matéria':a.left<0?'Passou do limite de '+a.allowed:a.left===0?'Você está no limite':'Ainda dá para faltar '+a.left+' de '+a.allowed;dlg.querySelector('.pStep').classList.toggle('over',!!a&&a.left<=0)}
  for(const b of dlg.querySelectorAll('.pStep button'))b.onclick=()=>{const x=ensure(name),n=Math.max(0,Math.min(999,(x.missed||0)+ +b.dataset.n));if(n===(x.missed||0))return;x.missed=n;save();render(false);draw()}
  draw()
 })
 on('subjectDrop',name=>Desk.remove('Excluir '+esc(name)+'?','Saem as notas, as faltas e os horários. Cartões e tempo de estudo continuam.',()=>{state.subjects=subjects().filter(s=>!same(s.name,name));if(same(own().subject,name))delete own().subject}))
 on('gradeNew',name=>gradeForm(name))
 on('gradeEdit',v=>{const [sid,gid]=v.split('|'),s=subjects().find(s=>s.id===sid),g=s?.grades?.find(g=>g.id===gid);if(g)gradeForm(s.name,g)})
 function gradeForm(name,g){
  const s=find(name),top=max(s||{})
  form(g?'Editar avaliação':'Nova avaliação',field('Nome','name',g?.n||'','text','required maxlength="40" placeholder="Ex.: P1, trabalho, seminário"')+'<div class="two">'+field('Nota · vazio se não fez','v',g?.v??'','number','min="0" max="'+top+'" step="any" inputmode="decimal"')+field('Peso','w',g?.w??1,'number','required min="0.1" max="100" step="any" inputmode="decimal"')+'</div>'+line('De 0 a '+localNum(top)+'. Se a média é simples, deixe todos os pesos iguais a 1.'),'Salvar',d=>{
   const id=g?.id,data={n:d.name.trim(),v:d.v===''?null:+d.v,w:+d.w}
   if(Pipa.commit(()=>{const x=ensure(name),old=id&&(x.grades??=[]).find(y=>y.id===id);if(old)Object.assign(old,data);else(x.grades??=[]).push({id:uid(),...data})})){render(false);Desk.run('subject',name)}
  },g?link('gradeDrop',s.id+'|'+g.id,'Excluir avaliação','danger'):'')
 }
 on('gradeDrop',v=>{const [sid,gid]=v.split('|'),name=subjects().find(s=>s.id===sid)?.name;if(!name)return;const undo=checkpoint(['subjects']);if(Pipa.commit(()=>{const s=find(name);s.grades=s.grades.filter(g=>g.id!==gid)})){render(false);Desk.run('subject',name);note('Avaliação excluída',undo)}})
 on('slotNew',name=>form('Horário da aula',chipBoxes('Dias','w',[1,2,3,4,5,6,0].map(i=>[i,WD[i]]),[])+'<div class="two">'+field('Começa','from','08:00','time','required')+field('Termina','to','','time')+'</div>'+field('Sala · opcional','room','','text','maxlength="30"'),'Salvar',d=>{
  const list=[0,1,2,3,4,5,6].filter(i=>d['w'+i]);if(!list.length)return warn('Escolha o dia da aula.')
  if(d.to&&d.to<=d.from)return warn('A aula precisa terminar depois de começar.')
  if(Pipa.commit(()=>addSlots(name,list.map(x=>({d:x,from:d.from,...(d.to?{to:d.to}:{}),...(d.room.trim()?{room:d.room.trim()}:{})}))))){render(false);Desk.run('subject',name)}
 }))
 function addSlots(name,list){const s=ensure(name);s.slots??=[];for(const x of list)if(!s.slots.some(y=>y.d===x.d&&y.from===x.from))s.slots.push(x);s.slots.sort((a,b)=>(a.d+6)%7-(b.d+6)%7||a.from.localeCompare(b.from))}
 on('slotDrop',v=>{const [sid,i]=v.split('|'),name=subjects().find(s=>s.id===sid)?.name;if(!name)return;const undo=checkpoint(['subjects']);if(Pipa.commit(()=>find(name).slots.splice(+i,1))){render(false);Desk.run('subject',name);note('Aula removida',undo)}})
 // Aulas de hoje: uma falta é um toque.
 function today(){
  const d=new Date().getDay(),list=subjects().flatMap(s=>(s.slots||[]).filter(x=>x.d===d).map(x=>({...x,s}))).sort((a,b)=>a.from.localeCompare(b.from));if(!list.length)return ''
  return panel('Aulas de hoje',list.map(x=>{const k=day()+' '+x.from,off=x.s.off?.includes(k);return '<div class="pClass'+(off?' off':'')+'" style="--c:'+ink(x.s.name)+'"><button type="button" data-act="subject" data-v="'+esc(x.s.name)+'"><b>'+esc(x.s.name)+'</b><small>'+esc([x.from+(x.to?' às '+x.to:''),x.room].filter(Boolean).join(' · '))+'</small></button><button type="button" class="pOff" data-act="classOff" data-v="'+x.s.id+'|'+x.from+'" aria-pressed="'+!!off+'">'+(off?'Faltei':'Faltar')+'</button></div>'}).join(''))
 }
 on('classOff',v=>{
  const [sid,from]=v.split('|'),s=subjects().find(s=>s.id===sid);if(!s)return
  const k=day()+' '+from,was=s.off?.includes(k);s.off=(s.off||[]).filter(x=>x!==k&&x>=shift(day(),-7));if(!was)s.off.push(k);s.missed=Math.max(0,(s.missed||0)+(was?-1:1))
  if(!save())return
  render(false);const a=away(s);note(was?'Falta desfeita':a?a.left<0?'Falta anotada. Você passou do limite de '+a.allowed:'Falta anotada. Ainda dá para faltar '+a.left:'Falta anotada')
 })
 return {today,examCard,examsPage,subjectsPage,ensure,find,addSlots,progress,plan,seen,away,say,examBy,WD}
})()
