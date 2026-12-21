;(()=>{
 const {on,form,link,row,panel,value,line,short,change,response}=Desk
 const cards=()=>state.cards||[]
 const due=()=>cards().filter(c=>c.next<=day()).sort((a,b)=>a.next.localeCompare(b.next))
 function summary(){
  const n=due().length
  return n?n+' para revisar hoje':'Biblioteca, pesquisa e revisões'
 }
 function page(tab){
  const studies=state.tasks.filter(x=>x.agent===4&&!x.done).sort((a,b)=>a.date.localeCompare(b.date))
  const library=panel('Biblioteca',line('Encontre trechos nos seus materiais, guarde fontes e consulte artigos.')+
    '<div class="workBtns">'+link('library','',icon('book',18)+'Materiais')+link('papers','',icon('spark',18)+'Artigos','soft')+'</div>'+
    (state.sources||[]).map((x,i)=>row('source',i,x.title,x.credit)).slice(tab===1?0:-3).join(''))
  const flash=
   panel('Cartões de revisão','<div class="paperStack"><small>'+due().length+' para revisar</small><strong>'+esc(due()[0]?.question||(cards().length?'Tudo revisado por hoje!':'Crie perguntas para testar sua memória.'))+'</strong></div>'+
    '<div class="workBtns">'+(due().length?link('reviewCard','','Revisar agora'):'')+link('makeCard','',icon('plus',17)+'Criar cartão','soft')+'</div>'+
    (cards().length?'<details><summary>Todos os cartões</summary>'+cards().map((c,i)=>row('cardInfo',i,c.question,'Próxima revisão · '+short(c.next))).join('')+'</details>':''))
  const prefs=state.profile?.study||{}
  const exam=studies.find(t=>t.exam&&t.date>=day())
  const left=exam?Math.round((Date.parse(exam.date)-Date.parse(day()))/86400000):0
  const exams=(!exam&&tab===3?panel('Provas',line('Cadastre a próxima avaliação para distribuir suas revisões.')+Desk.buttons(link('exam','','Cadastrar prova'))):'')+(exam?panel(esc(exam.name),value(left>1?'Faltam '+left+' dias':left?'Amanhã':'Hoje',fmt(exam.date,{dateStyle:'long'})),link('editT',state.tasks.indexOf(exam),'Editar','soft')):'')+
   (prefs.subject||prefs.goal?panel('Meu estudo',line([prefs.subject,prefs.goal,prefs.minutes+' min por dia'].filter(Boolean).join(' · ')),link('exam','','Planejar','soft')):'')+
   panel('Próximas revisões',studies.filter(x=>!x.exam).map(x=>row('jump',x.date,x.name,short(x.date))).join('')||line('Informe a data da prova para distribuir as revisões na rotina.'),link('exam','','Planejar','soft'))+
   panel('Hora de estudar',line('Reserve um bloco sem conflito na sua agenda ou inicie um período de foco com o Lume.')+'<div class="workBtns">'+link('block',4,'Reservar horário','soft')+Desk.launch(2,'Foco')+'</div>')
  const schedule=panel(due().length?'Hoje com Pipa':'Revisão','<div class="paperStack"><small>Revisão espaçada</small><strong>'+esc(due()[0]?.question||(cards().length?'Tudo revisado por hoje!':'O que você quer memorizar?'))+'</strong></div>'+Desk.buttons(due().length?link('reviewCard','','Começar revisão'):link('makeCard','','Criar cartão'),link('section',2,'Ver cartões','soft')))
  const research=panel('Pesquisa acadêmica',line('Procure um tema no Crossref. Confira o DOI e o texto original antes de usar a referência.')+Desk.buttons(link('papers','','Pesquisar artigos')))
  const session=panel('Hoje com Pipa',line([prefs.subject||studies[0]?.name||'Escolha o que estudar',prefs.minutes?prefs.minutes+' min':''].filter(Boolean).join(' · '))+Desk.buttons(link('block',4,'Reservar horário'),link('library','','Materiais','soft')))
  return [(due().length?'':session)+schedule+(exam?exams:''),library+research,flash,exams][tab]
 }
 on('exam',study)
 on('makeCard',i=>{
  const reference=i!==''?state.sources?.[i]:null
  form('Novo cartão',field('Pergunta','name','','text','required maxlength="150"')+
   '<label>Resposta<textarea name="answer" required maxlength="1200" rows="5"></textarea></label>'+
   field('Matéria opcional','topic',state.profile?.study?.subject||'','text','maxlength="36" placeholder="Ex. História"')+
   (reference?line('Fonte · '+reference.title):'')+line('Cartões são salvos no perfil. Não inclua dados sensíveis.'),'Criar cartão',d=>{
   if(!d.answer.trim())return note('Escreva a resposta.')
   change(()=>{(state.cards??=[]).push({topic:d.topic.trim(),question:d.name.trim(),answer:d.answer.trim(),next:day(),step:0,source:reference?.doi})},'Cartão criado')
  })
 })
 on('cardInfo',i=>{
  const c=cards()[i]
  modal('Cartão','<h3 class="wrapText">'+esc(c.question)+'</h3><div class="reading">'+esc(c.answer)+'</div>'+line((c.topic?c.topic+' · ':'')+'Próxima revisão em '+fmt(c.next,{dateStyle:'short'}))+(c.source?line('DOI · '+c.source):'')+link('editCard',i,'Editar cartão','wide primary')+link('dropCard',i,'Excluir cartão','danger'))
 })
 on('editCard',i=>{
  const c=cards()[i]
  form('Editar cartão',field('Pergunta','name',c.question,'text','required maxlength="150"')+
   '<label>Resposta<textarea required maxlength="1200" rows="5" name="answer">'+esc(c.answer)+'</textarea></label>'+
   field('Matéria','topic',c.topic||'','text','maxlength="60"'),'Salvar',d=>{
   if(!d.answer.trim())return warn('Preencha a resposta.')
   change(()=>Object.assign(c,{question:d.name.trim(),answer:d.answer.trim(),topic:d.topic.trim()}),'Cartão atualizado')
  })
 })
 on('dropCard',i=>Desk.remove('Excluir cartão?',cards()[i].question,()=>state.cards.splice(+i,1)))
 on('reviewCard',(counts)=>{
  if(!Array.isArray(counts))counts=[0,0,0]
  const c=due()[0]
  if(!c)return modal('Tudo revisado por hoje!',Desk.stats(['Errei',counts[0]],['Difícil',counts[1]],['Acertei',counts[2]])+line('A Pipa agendou as próximas revisões.')+link('close',0,'Concluir','primary wide'))
  modal('Revisão · '+due().length+' restantes','<h3 class="wrapText">'+esc(c.question)+'</h3><button class="primary wide" id="reveal">Mostrar resposta</button><div hidden id="grade"><div class="reading">'+esc(c.answer)+'</div>'+line('Quando revisar novamente?')+'</div>')
  const grade=$('#grade')
  $('#reveal').onclick=e=>{e.target.hidden=true;e.target.style.display='none';grade.hidden=false}
  for(const [label,step] of [['Errei',0],['Difícil',Math.max(0,c.step-1)],['Acertei',Math.min(5,c.step+1)]]){
   const days=label==='Difícil'?2:[1,3,7,14,30,60][step]
   const b=document.createElement('button')
   b.className='soft wide';b.textContent=label+' · '+(days===1?'amanhã':days+' dias')
   b.onclick=()=>{
    counts[['Errei','Difícil','Acertei'].indexOf(label)]++
    if(change(()=>{c.step=step;c.next=shift(day(),days)}))Desk.run('reviewCard',counts)
   }
   grade.append(b)
  }
 })
 Desk.register(4,{tabs:['Hoje','Biblioteca','Cartões','Provas'],summary,page,due,query:q=>{
  if(/^(pesquis|buscar artigos|procurar artigos)/.test(q))return [{agent:4,text:'Revise o tema antes de consultar o Crossref. Você pode salvar as fontes na sua biblioteca.',search:q.replace(/^(?:pesquis\w*|buscar artigos|procurar artigos)\s*(?:sobre |por )?/,'').slice(0,140),local:true,ts:Date.now()}]
  if(/cartoes|revisoes|biblioteca|arquivos|tenho prova|plano de estudo/.test(q))return (n=>response(4,n?'Você tem '+n+(n>1?' cartões':' cartão')+' para revisar hoje. Quer começar agora? Tudo fica em Estudos.':'Nada para revisar hoje. Quer planejar a próxima prova ou guardar um material novo?'))(due().length)
 }})
})()

// Practice questions are assembled locally from the user's own question/answer pairs.
;(()=>{
 const {panel,buttons,link,row,form,line,on,option,stats,artStat,change,plain,meter,short}=Desk
 const cards=()=>state.cards||[]
 const scores=()=>state.quizzes||[]
 const unique=(rows,key)=>Array.from(new Map(rows.map(r=>[plain(r[key]),r])).values())
 function shuffle(input){
  const a=input.slice()
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1)),temp=a[i]
   a[i]=a[j];a[j]=temp
  }
  return a
 }
 const percent=x=>Math.round(100*x.correct/x.total)
 function page(){
  const count=unique(unique(cards(),'question'),'answer').length
  const results=scores().slice(-7)
  const sample=results.length?Desk.bars(results.map((x,i)=>({label:'#'+(scores().length-results.length+i+1),val:percent(x)})),'#ea3f85',100):''
  return panel('Simulado',artStat('quiz','Teste sua memória',cards().length+' cartões','A Pipa usa as respostas dos outros cartões como alternativas.')+
   buttons(count>=2?link('quizSetup','','Montar simulado'):link('quizTrial','','Testar com exemplos'),link('makeCard','','Criar cartão','soft'))+
   line(count<2?'Experimente três questões de exemplo ou crie dois cartões diferentes para montar seu simulado.':'Use perguntas com uma única resposta correta. Você escolhe o assunto e a quantidade.')+
   buttons(link('section',1,'Biblioteca','soft'),link('section',2,'Meus cartões','soft')))+
   panel('Seu desempenho',results.length?stats(['Última nota',percent(results.at(-1))+'%'],['Melhor nota',Math.max(...scores().map(percent))+'%'])+sample+
    line('Percentual de acertos nos últimos simulados.')+
    scores().slice(-10).reverse().map(x=>row('quizInfo',scores().indexOf(x),x.topic,short(x.date)+' · '+x.correct+' de '+x.total,'<b>'+percent(x)+'%</b>')).join(''):line('Termine um simulado para comparar as notas.'))
 }
 on('quizInfo',v=>{
  const x=scores()[v]
  modal('Resultado do simulado',Desk.value(percent(x)+'%',x.topic+' · '+fmt(x.date,{dateStyle:'medium'}))+
   line(x.correct+' acertos em '+x.total+' questões.')+
   (x.missed.length?'<h3>Para rever</h3>'+x.missed.map(q=>line(q)).join(''):line('Todas as respostas certas!'))+link('quizSetup','','Novo simulado','primary wide'))
 })
 on('quizSetup',()=>{
  const topics=['Todas as matérias',...new Set(cards().map(c=>c.topic).filter(Boolean))]
  form('Montar simulado',option('Matéria','topic',topics,0)+field('Máximo de questões','count',Math.min(cards().length,10),'number','required min="1" max="30"')+
   Desk.check('retry','Antecipar a revisão dos erros para amanhã',true)+
   line('As questões são sorteadas entre seus cartões. As notas são salvas ao concluir. Fechar antes descarta a tentativa.'),'Começar',d=>{
    const pool=unique(cards().filter(c=>d.topic==='0'||c.topic===topics[d.topic]),'question')
    const eligible=pool.filter(c=>pool.some(x=>plain(x.topic||'')===plain(c.topic||'')&&plain(x.answer)!==plain(c.answer)))
    if(!eligible.length)return note('Use pelo menos duas perguntas e respostas diferentes nesta matéria.')
    runQuiz(shuffle(eligible).slice(0,+d.count),eligible,topics[d.topic],d.retry)
   })
 })
 on('quizTrial',()=>{
  const sample=[
   {question:'Quem escreveu Dom Casmurro?',answer:'Machado de Assis'},
   {question:'Quem escreveu A Hora da Estrela?',answer:'Clarice Lispector'},
   {question:'Quem escreveu Capitães da Areia?',answer:'Jorge Amado'}
  ]
  runQuiz(shuffle(sample),sample,'Demonstração',false,true)
 })
 function runQuiz(items,pool,topic,retry,trial=false){
  const misses=[]
  let index=0
  function present(){
   const card=items[index]
   const wrong=unique(pool.filter(c=>plain(c.topic||'')===plain(card.topic||'')&&plain(c.answer)!==plain(card.answer)),'answer')
   const choices=shuffle([card,...shuffle(wrong).slice(0,3)])
   modal('Questão '+(index+1)+' de '+items.length,meter(100*index/items.length)+'<h3 class="wrapText">'+esc(card.question)+'</h3>'+
    '<div class="answers">'+choices.map((x,i)=>'<button><b>'+String.fromCharCode(65+i)+'</b><span>'+esc(x.answer)+'</span></button>').join('')+'</div><div id="feedback" aria-live="polite"></div>')
   const answers=Array.from(dlg.querySelectorAll('.answers button'))
   answers.forEach((b,i)=>b.onclick=()=>{
    const ok=choices[i]===card
    if(!ok){misses.push(card);b.classList.add('incorrect')}
    for(const a of answers)a.disabled=true
    answers[choices.indexOf(card)].classList.add('correct')
    $('#feedback').innerHTML=line(ok?'Você acertou!':'Resposta correta · '+card.answer)+'<button id="advanceQuiz" class="primary wide">'+(index+1<items.length?'Próxima questão':'Ver resultado')+'</button>'
    $('#advanceQuiz').onclick=()=>{
     if(++index<items.length)return present()
     const result={topic,date:day(),total:items.length,correct:items.length-misses.length,missed:misses.map(x=>x.question)}
     if(trial)return modal('Simulado de exemplo',Desk.value(percent(result)+'%',result.correct+' acertos em 3 questões')+
      line('Este exemplo não altera o seu histórico. Crie cartões para praticar com o seu material.')+link('makeCard','','Criar cartão','primary wide'))
     if(change(()=>{
      ;(state.quizzes??=[]).push(result)
      if(retry)for(const c of misses)if(c.next>shift(day(),1)){c.next=shift(day(),1);c.step=0}
     }))Desk.run('quizInfo',scores().length-1)
    }
    $('#advanceQuiz').scrollIntoView({block:'nearest'})
   })
  }
  present()
 }
 Desk.addTool(4,{label:'Simulado',page,match:/simulados?|\bquiz\b|testar minha memoria/,describe:()=>{
  const last=scores().at(-1)
  return last?'Sua última nota foi '+percent(last)+'%. Quer praticar de novo?':'Posso montar um simulado com seus próprios cartões. Use pelo menos duas perguntas com respostas distintas.'
 }})
})()
