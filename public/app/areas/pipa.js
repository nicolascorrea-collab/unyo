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
    '<div class="workBtns">'+link('library','',icon('book',18)+'Meus arquivos')+link('papers','',icon('spark',18)+'Pesquisar','soft')+'</div>'+
    (state.sources||[]).map((x,i)=>row('source',i,x.title,x.credit)).slice(tab===1?0:-3).join(''))
  const flash=
   panel('Cartões de revisão','<div class="paperStack"><small>'+due().length+' para revisar</small><strong>'+esc(due()[0]?.question||'Crie perguntas para testar sua memória.')+'</strong></div>'+
    '<div class="workBtns">'+(due().length?link('reviewCard','','Revisar agora'):'')+link('makeCard','',icon('plus',17)+'Criar cartão','soft')+'</div>'+
    (cards().length?'<details><summary>Todos os cartões</summary>'+cards().map((c,i)=>row('cardInfo',i,c.question,'Próxima revisão · '+short(c.next))).join('')+'</details>':''))
  const exams=
   panel('Próximas revisões',studies.map(x=>row('jump',x.date,x.name,short(x.date))).join('')||line('Informe a data da prova para distribuir as revisões na rotina.'),link('exam','','Planejar','soft'))+
   panel('Hora de estudar',line('Reserve um bloco sem conflito na sua agenda ou inicie um período de foco com o Lume.')+'<div class="workBtns">'+link('block',4,'Reservar horário','soft')+Desk.launch(2,'Foco')+'</div>')
  const schedule=panel('Hoje com Pipa','<div class="paperStack"><small>Revisão espaçada</small><strong>'+esc(due()[0]?.question||(cards().length?'Tudo revisado por hoje!':'O que você quer memorizar?'))+'</strong></div>'+Desk.buttons(due().length?link('reviewCard','','Começar revisão'):link('makeCard','','Criar cartão'),link('section',2,'Ver cartões','soft')))
  const research=panel('Pesquisa acadêmica',line('Procure um tema no Crossref. Confira o DOI e o texto original antes de usar a referência.')+Desk.buttons(link('papers','','Pesquisar artigos')))
  return [schedule+library+exams,library+research,flash+research,exams][tab]
 }
 on('exam',study)
 on('makeCard',i=>{
  const reference=i!==''?state.sources?.[i]:null
  form('Novo cartão',field('Pergunta','name','','text','required maxlength="150"')+
   '<label>Resposta<textarea name="answer" required maxlength="1200" rows="5"></textarea></label>'+
   (reference?line('Fonte · '+reference.title):'')+line('Cartões são salvos no perfil. Não inclua dados sensíveis.'),'Criar cartão',d=>{
   if(!d.answer.trim())return note('Escreva a resposta.')
   change(()=>{(state.cards??=[]).push({question:d.name.trim(),answer:d.answer.trim(),next:day(),step:0,source:reference?.doi})},'Cartão criado')
  })
 })
 on('cardInfo',i=>{
  const c=cards()[i]
  modal('Cartão','<h3 class="wrapText">'+esc(c.question)+'</h3><div class="reading">'+esc(c.answer)+'</div>'+line('Próxima revisão em '+fmt(c.next,{dateStyle:'short'}))+(c.source?line('DOI · '+c.source):'')+link('dropCard',i,'Excluir cartão','danger'))
 })
 on('dropCard',i=>Desk.remove('Excluir cartão?',cards()[i].question,()=>state.cards.splice(+i,1)))
 on('reviewCard',()=>{
  const c=due()[0]
  if(!c)return note('Revisões de hoje concluídas!')
  modal('Revisão · '+due().length+' restantes','<h3 class="wrapText">'+esc(c.question)+'</h3><button class="primary wide" id="reveal">Mostrar resposta</button><div hidden id="grade"><div class="reading">'+esc(c.answer)+'</div>'+line('Quando revisar novamente?')+'</div>')
  const grade=$('#grade')
  $('#reveal').onclick=e=>{e.target.hidden=true;e.target.style.display='none';grade.hidden=false}
  for(const [label,step] of [['Errei',0],['Difícil',Math.max(0,c.step-1)],['Acertei',Math.min(5,c.step+1)]]){
   const days=[1,3,7,14,30,60][step]
   const b=document.createElement('button')
   b.className='soft wide';b.textContent=label+' · '+(days===1?'amanhã':days+' dias')
   b.onclick=()=>{
    if(change(()=>{c.step=step;c.next=shift(day(),days)}))Desk.run('reviewCard')
   }
   grade.append(b)
  }
 })
 Desk.register(4,{tabs:['Hoje','Biblioteca','Cartões','Provas'],summary,page,due,query:q=>{
  if(/^(pesquis|buscar artigos|procurar artigos)/.test(q))return [{agent:4,text:'Revise o tema antes de consultar o Crossref. Você pode salvar as fontes na sua biblioteca.',search:q.replace(/^(?:pesquis\w*|buscar artigos|procurar artigos)\s*(?:sobre |por )?/,'').slice(0,140),local:true,ts:Date.now()}]
  if(/cartoes|revisoes|biblioteca|arquivos|tenho prova|plano de estudo/.test(q))return response(4,summary()+'. Abra Estudos para organizar seu material e planejar uma prova.')
 }})
})()
