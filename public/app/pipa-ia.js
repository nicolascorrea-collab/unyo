// Pipa com IA: do material ao cartão, questões, dúvida por pista, explicação de cabeça, redação, edital e grade de aulas.
// Regra da área: a IA propõe e mostra de onde tirou. Só entra no estudo o que a pessoa escolher. Foto nunca é guardada.
const PipaIA=(()=>{
 const {on,form,link,row,panel,line,short,change,plain,stats}=Desk
 const {sheet,hero,meter,many,time,same,names,own,study,uid,tag}=Pipa
 const LEVELS=['Escola','ENEM e vestibular','Faculdade','Concurso','Idiomas'],STYLE={'Escola':'Escola','ENEM e vestibular':'ENEM','Faculdade':'Faculdade','Concurso':'Concurso','Idiomas':'Escola'}
 const level=()=>LEVELS[study().level??0]
 const ERRORS={429:'Você usou todos os pedidos à IA de hoje. Amanhã tem mais.',503:'A IA está ocupada agora. Tente de novo em um minuto.',403:'Ative sua conta com o convite para usar a IA.',413:'As fotos ficaram grandes demais. Envie menos páginas por vez.',401:'Sua sessão expirou. Entre de novo na conta.'}
 const failed=e=>ERRORS[e]||(navigator.onLine===false?'Você está sem internet. Tente de novo quando a conexão voltar.':'A IA não respondeu agora. Tente de novo em instantes.')
 const ask=(mode,body)=>call('/functions/v1/estudos',{body:{mode,today:day(),level:level(),...body},timeout:body.images?.length?95000:62000})
 const consentText='O que você enviar aqui (fotos, textos, perguntas, redações) e seus números de estudo vão para a IA do Google (Gemini). No plano atual, o Google pode usar esse conteúdo para melhorar os produtos dele, inclusive com revisão por pessoas. Não envie dados pessoais nem prova em andamento. Se você tem menos de 18 anos, combine antes com um responsável. Dá para desligar em Memória da equipe.'
 const allowed=()=>!!state.memory?.studyChat
 function ready(then){
  if(!user)return sheet('Entre na sua conta','<p>A IA precisa da sua conta. Sem ela, dá para escrever cartões, trazer do Anki ou do Quizlet, planejar a prova e estudar com o relógio.</p>'+btn('access','login','Entrar na conta','primary wide')+Desk.buttons(link('makeCard','','Escrever cartão','soft'),link('cardImport','','Trazer cartões','soft')))
  if(allowed())return then()
  sheet('Usar a IA nos estudos?','<p>'+consentText+'</p><button type="button" class="primary wide" id="pAllow">Permitir</button>'+btn('close',0,'Agora não','link wide'))
  $('#pAllow').onclick=()=>{(state.memory??={notes:[],share:false}).studyChat=day();save();then()}
 }
 const leftLine=r=>r.left!=null&&r.left<=5?line(r.left?'Restam '+many(r.left,'pedido','pedidos')+' à IA hoje.':'Esse foi o último pedido à IA de hoje.'):''
 const chips=(legend,name,list,now)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,t])=>'<label><input type="radio" name="'+name+'" value="'+esc(v)+'" '+(String(v)===String(now)?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>'
 const levelChips=()=>chips('Para','level',LEVELS.map((l,i)=>[i,l]),study().level??0)
 const setLevel=d=>{if(d.level!=null)own().level=+d.level}

 // ---------- Espera: o material continua na tela e a Pipa procura nele.
 // Se a pessoa fechar antes, "late" decide o que guardar do pedido já feito.
 async function working(title,say,look,mode,body,then,again,late){
  const owner=user?.id
  sheet(title,(look?'<div class="viviLook"><img alt="" src="data:image/jpeg;base64,'+look+'"></div>':'<div class="pPage" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>')+'<div class="viviWait" role="status">'+face(4,76)+'<p>'+esc(say)+'</p></div>')
  const anchor=dlg.querySelector('.viviWait'),alive=()=>anchor.isConnected&&dlg.open&&user?.id===owner
  let r
  try{r=await ask(mode,body)}catch(e){
   if(!alive()){if(late&&user?.id===owner)note('A Pipa não conseguiu terminar. Tente de novo.');return}
   sheet('Não deu certo','<p>'+esc(failed(e))+'</p>'+'<button type="button" class="primary wide" id="pRetry">Tentar de novo</button>'+btn('close',0,'Fechar','link wide'));$('#pRetry').onclick=again;return
  }
  if(alive())then(r);else if(user?.id===owner)late?.(r)
 }
 const nothing=(title,text,again)=>{sheet(title,'<p>'+esc(text||'Tente de novo com outra foto ou mais texto.')+'</p><button type="button" class="primary wide" id="pRetry">Tentar de outro jeito</button>');$('#pRetry').onclick=again}

 // ---------- Fotos: até três páginas na ordem, já reduzidas no aparelho.
 async function shrink(file,many){
  if(file.size>30e6)throw Error('size')
  const url=URL.createObjectURL(file)
  try{
   const img=new Image();img.src=url;await img.decode()
   const side=many?1400:1700,k=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k))
   const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height)
   for(const q of [.82,.68,.5]){const s=c.toDataURL('image/jpeg',q).split(',')[1];if(s.length<1.35e6)return s}
   throw 413
  }finally{URL.revokeObjectURL(url)}
 }
 function photos({title,hint,cta,extra='',max=3,then,shots=[],open=sheet,after}){
  const draw=()=>{
   open(title,line(hint)+'<input hidden id="pPick" type="file" accept="image/*" '+(max>1?'multiple':'')+'>'+
    (shots.length?'<div class="pShots">'+shots.map((s,i)=>'<figure><img alt="Página '+(i+1)+'" src="data:image/jpeg;base64,'+s+'"><button type="button" data-i="'+i+'" aria-label="Tirar página '+(i+1)+'">'+icon('x',15)+'</button></figure>').join('')+(shots.length<max?'<button type="button" class="pMore" id="pOpen">'+icon('plus',22)+'<small>Página</small></button>':'')+'</div><form id="pGo">'+extra+submit(cta)+'</form>'
     :'<button type="button" class="pDrop" id="pOpen">'+icon('camera',34)+'<b>Tirar ou escolher foto</b><small>'+(max>1?'Até '+max+' páginas, retas e sem sombra':'Reta e sem sombra')+'</small></button>')+
    '<p class="pFoot">A foto vai para a IA do Google e não fica guardada na Unyo.</p>')
   const input=$('#pPick');if($('#pOpen'))$('#pOpen').onclick=()=>input.click()
   input.onchange=async()=>{
    const files=[...input.files].slice(0,max-shots.length);if(!files.length)return
    try{for(const f of files)shots.push(await shrink(f,max>1));if(input.isConnected)draw()}catch{warn('Não consegui abrir uma das fotos. Tente outra.');if(input.isConnected&&shots.length)draw()}
   }
   for(const b of dlg.querySelectorAll('.pShots [data-i]'))b.onclick=()=>{shots.splice(+b.dataset.i,1);draw()}
   after?.(shots)
   if($('#pGo'))$('#pGo').onsubmit=e=>{e.preventDefault();then(shots,Object.fromEntries(new FormData(e.target)))}
  }
  draw()
 }

 // ---------- Criar: foto, material guardado, texto ou só o tema
 let forTopic=''
 // Chegou depois que a folha fechou: fica esperando a conferência, sem abrir nada sozinho.
 let waiting=null
 on('pipaWaiting',()=>{if(waiting)results(waiting.r,waiting.body,waiting.again)})
 const amounts=()=>'<div class="pAmount">'+chips('Cartões','cards',[[5,'5'],[10,'10'],[15,'15']],10)+chips('Questões','count',[[0,'0'],[3,'3'],[5,'5']],3)+'</div>'+levelChips()
 on('pipaCreate',topic=>{
  forTopic=topic||''
  ready(()=>sheet('Criar com a Pipa','<p class="pLead">'+(forTopic?'Novo material de '+esc(forTopic)+'.':'De onde vem o assunto?')+'</p><div class="pTiles">'+Pipa.tile('pipaFrom','foto','camera','Foto','Caderno, lousa ou livro')+Pipa.tile('pipaFrom','arquivo','book','PDF ou arquivo','Da sua biblioteca')+Pipa.tile('pipaFrom','texto','note','Colar texto','Resumo, artigo, aula')+Pipa.tile('pipaFrom','tema','spark','Só o tema','Confira com seu material')+'</div>'))
 })
 on('pipaFrom',v=>({foto:fromPhoto,arquivo:fromFile,texto:fromText,tema:fromTopic})[v]?.())
 const go=(body,d,look,again)=>{setLevel(d);save();working('Criando',look?'Lendo as páginas e separando as ideias.':'Separando as ideias principais.',look,'material',{...body,cards:+d.cards,count:+d.count},r=>results(r,body,again),again,r=>{if(!r.cartoes?.length&&!r.questoes?.length)return;waiting={r,body,again};if(!dlg.open)render(false);note('Seus cartões ficaram prontos. Estão em Materiais.')})}
 function fromPhoto(shots=[]){photos({title:'Foto do material',hint:'Envie as páginas na ordem. Letra legível ajuda muito.',cta:icon('spark',18)+'Criar cartões',extra:amounts(),shots,then:(s,d)=>go({images:s,topic:forTopic},d,s[0],()=>fromPhoto(s))})}
 function fromText(text=''){
  form('Colar texto','<label>Seu texto<textarea name="text" rows="8" required minlength="60" maxlength="30000" placeholder="Cole o resumo, o capítulo ou a transcrição da aula">'+esc(text)+'</textarea></label>'+amounts(),'Criar cartões',d=>{if(d.text.trim().length<60)return warn('Cole pelo menos um parágrafo.');go({text:d.text,topic:forTopic},d,'',()=>fromText(d.text))})
 }
 function fromTopic(t=forTopic){
  form('Só o tema',field('Tema','name',t,'text','required maxlength="120" placeholder="Ex.: Fases da mitose"')+amounts()+line('Sem material, a Pipa usa o que é consenso no assunto. Confira com seu livro antes de decorar.'),'Criar cartões',d=>go({topic:d.name.trim()},d,'',()=>fromTopic(d.name)))
 }
 const withText=docs=>docs.filter(f=>(f.body||'').trim().length>60)
 async function fromFile(){
  let docs=[];try{docs=withText(await Library.list())}catch{}
  sheet('Escolha o material',docs.map(f=>row('pipaDoc',f.id,f.name,Estudo.pages(f.body).length>1?Estudo.pages(f.body).length+' páginas':'Texto')).join('')+(docs.length?'':'<div class="pEmpty">'+Pipa.stack(0)+'<p>PDF digital, TXT ou MD. O arquivo fica neste aparelho e só o texto escolhido vai para a IA.</p></div>')+'<label class="attach">'+icon('plus')+'Guardar novo arquivo<input type="file" id="pFile" accept=".pdf,.txt,.md"></label><p class="pFound" role="status"></p>')
  $('#pFile').onchange=async e=>{
   const f=e.target.files[0],say=dlg.querySelector('.pFound');if(!f)return
   say.textContent='Lendo o arquivo…'
   try{const doc=await Library.add(f);if(!say.isConnected)return;if((doc.body||'').trim().length<60)return say.textContent='Guardei, mas esse arquivo não tem texto para ler. Se for digitalizado, use a foto das páginas.';Desk.run('pipaDoc',doc.id)}catch(e){if(say.isConnected)say.textContent=e?.message==='format'?'Use PDF, TXT ou MD de até 12 MB.':'Não consegui guardar. Confira o espaço livre.'}
  }
 }
 on('pipaDoc',id=>ready(async()=>{
  const f=await Library.get(id);if(!f)return fromFile()
  const p=Estudo.pages(f.body),top=p.at(-1)?.page||0
  form(esc(f.name),(top>1?'<div class="two">'+field('Da página','a',p[0].page,'number','required min="1" max="'+top+'"')+field('Até a página','b',Math.min(top,p[0].page+9),'number','required min="1" max="'+top+'"')+'</div>':'')+amounts()+'<p class="pFound" role="status"></p>','Criar cartões',d=>{
   const a=+d.a||0,b=+d.b||top;if(b<a)return warn('Confira as páginas.')
   const text=p.filter(x=>!top||top<2||x.page>=a&&x.page<=b).map(x=>(x.page?'[Pág. '+x.page+'] ':'')+x.text).join('\n\n')
   if(text.trim().length<60)return warn('Essas páginas não têm texto suficiente.')
   go({text:text.slice(0,29500),title:f.name,topic:forTopic},d,'',()=>Desk.run('pipaDoc',id))
  })
  const say=dlg.querySelector('.pFound'),check=()=>{const a=+$('[name=a]')?.value||0,b=+$('[name=b]')?.value||top,n=p.filter(x=>top<2||x.page>=a&&x.page<=b).reduce((s,x)=>s+x.text.length,0);say.textContent=n>29500?'É bastante texto: entram só as primeiras páginas. Para melhores cartões, vá de 5 em 5.':''}
  for(const el of dlg.querySelectorAll('[name=a],[name=b]'))el.oninput=check;check()
 }))

 // O que a IA criou chega escolhido, com o trecho de onde saiu. Tirar ou corrigir é na mesma lista.
 function results(r,body,again){
  const cards=r.cartoes||[],qs=r.questoes||[]
  if(!cards.length&&!qs.length)return nothing('Não achei o que estudar',r.aviso,again)
  const known=names().find(n=>same(n,r.materia)),topic=forTopic||known||r.materia||''
  const own=!!(body.text||body.images?.length),on=new Set([...cards.keys()].map(i=>'c'+i).concat([...qs.keys()].map(i=>'q'+i)))
  sheet('Confira e guarde','<div class="arriving">'+hero(r.titulo,'',own?'Abaixo de cada um está o trecho de onde saiu.':'Feito sem o seu material. Confira com uma fonte sua.')+
   (r.aviso?'<div class="pWarn"><p>'+esc(r.aviso)+'</p></div>':'')+
   (r.resumo?.length?'<details class="pSum"><summary><b>Resumo em '+many(r.resumo.length,'ideia','ideias')+'</b>'+icon('down',16)+'</summary><ol>'+r.resumo.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></details>':'')+
   '<form id="pSaveForm">'+Pipa.pick('topic','Matéria',topic)+'<div class="pMade">'+cards.map((c,i)=>item('c'+i,c.q,c.a,c.from?(c.page?'Pág. '+c.page+' · ':'')+'“'+c.from+'”':own?'Sem trecho no material. Confira antes de guardar.':'')).join('')+'</div>'+
   (qs.length?'<h3>Questões</h3><div class="pMade">'+qs.map((q,i)=>item('q'+i,q.q,q.options[q.right],q.from?'“'+q.from+'”':'')).join('')+'</div>':'')+
   '<div class="entrySave"><button class="primary wide" id="pKeep"></button></div></form>'+leftLine(r)+'</div>')
  const label=()=>{const a=[...on].filter(k=>k[0]==='c').length,b=on.size-a,v=[a?many(a,'cartão','cartões'):'',b?many(b,'questão','questões'):''].filter(Boolean).join(' e ');dlg.querySelector('.pHero strong').textContent=v||'Nada escolhido';$('#pKeep').textContent=v?'Guardar '+v:'Escolha pelo menos um';$('#pKeep').disabled=!on.size}
  function item(k,q,a,from){return '<div class="pItem" data-k="'+k+'"><button type="button" class="pTick" aria-pressed="true" aria-label="Guardar este"><i>'+icon('check',17)+'</i></button><div><b>'+esc(q)+'</b><p>'+esc(a)+'</p>'+(from?'<small>'+esc(from)+'</small>':'')+'</div>'+(k[0]==='c'?'<button type="button" class="pEdit" aria-label="Corrigir">'+icon('edit',17)+'</button>':'')+'</div>'}
  for(const el of dlg.querySelectorAll('.pItem')){
   const k=el.dataset.k
   el.querySelector('.pTick').onclick=e=>{const yes=!on.has(k);yes?on.add(k):on.delete(k);e.currentTarget.setAttribute('aria-pressed',String(yes));el.classList.toggle('off',!yes);label()}
   if(el.querySelector('.pEdit'))el.querySelector('.pEdit').onclick=e=>{
    const c=cards[+k.slice(1)],box=el.querySelector('div'),open=box.querySelector('textarea')
    if(open){const [q,a]=[...box.querySelectorAll('textarea')].map(x=>x.value.trim());if(!q||!a)return warn('Preencha a pergunta e a resposta.');c.q=q;c.a=a;box.innerHTML='<b>'+esc(q)+'</b><p>'+esc(a)+'</p>';e.currentTarget.innerHTML=icon('edit',17);return}
    box.innerHTML='<textarea rows="2" maxlength="280" aria-label="Pergunta">'+esc(c.q)+'</textarea><textarea rows="3" maxlength="600" aria-label="Resposta">'+esc(c.a)+'</textarea>';e.currentTarget.innerHTML=icon('check',17)
   }
  }
  label()
  $('#pSaveForm').onsubmit=e=>{
   e.preventDefault();for(const b of dlg.querySelectorAll('.pItem textarea:first-child'))b.closest('.pItem').querySelector('.pEdit').click()
   if(dlg.querySelector('.pItem textarea'))return
   if(Pipa.full()&&[...on].some(k=>k[0]==='c'))return warn(Pipa.FULL)
   const t=e.target.elements.topic.value.trim()
   let made,kept
   if(!Pipa.commit(()=>{made=Pipa.make(cards.filter((c,i)=>on.has('c'+i)).map(c=>({question:c.q,answer:c.a,from:c.from?(c.page?'Pág. '+c.page+' · ':'')+c.from:'',topic:t})))
    kept=bank(qs.filter((q,i)=>on.has('q'+i)),t)
    if(r.resumo?.length)digest(r.titulo,t,r.resumo)
   }))return
   waiting=null;render(false)
   sheet('Guardado','<div class="arriving">'+hero(t||r.titulo,[made.length?many(made.length,'cartão','cartões'):'',kept.length?many(kept.length,'questão','questões'):''].filter(Boolean).join(' e ')||'Você já tinha tudo','A primeira revisão logo depois de estudar é a que mais conta.')+'</div>'+(made.length?'<button type="button" class="primary wide" id="pFirst">Revisar agora</button>':'')+(kept.length?'<button type="button" class="soft wide" id="pTry">Responder as questões</button>':'')+btn('close',0,'Depois','link wide'))
   if($('#pFirst'))$('#pFirst').onclick=()=>Pipa.review(made.map(c=>c.id))
   if($('#pTry'))$('#pTry').onclick=()=>drill(kept,t||r.titulo)
  }
 }
 // Banco de questões próprio: as criadas pela Pipa podem ser refeitas sem gastar a IA.
 function bank(list,topic){
  const got=new Set((state.questions||[]).map(q=>plain(q.q))),out=[]
  for(const q of list){if(got.has(plain(q.q)))continue;got.add(plain(q.q));out.push({id:uid(),topic:topic||'',q:q.q,options:q.options,right:q.right,why:q.why||''})}
  state.questions=[...(state.questions||[]),...out].slice(-250);return out
 }
 function digest(title,topic,points){state.digests=[...(state.digests||[]).filter(x=>x.title!==title),{id:uid(),title,topic,points,date:day()}].slice(-60)}
 on('digest',id=>{const x=state.digests?.find(x=>x.id===id);if(x)sheet('Resumo','<div class="pRead">'+tag(x.topic)+'<h3>'+esc(x.title)+'</h3><ol>'+x.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol></div>'+btn('pipaTeach',esc(x.topic||x.title),'Explicar de cabeça','primary wide')+link('digestDrop',id,'Excluir resumo','danger'))})
 on('digestDrop',id=>Desk.drop(()=>{state.digests=state.digests.filter(x=>x.id!==id)},'Resumo excluído'))

 // ---------- Materiais
 function materials(){
  requestAnimationFrame(shelf)
  const d=state.digests||[],s=state.sources||[]
  return (waiting?'<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="pipaWaiting" data-v="">'+icon('spark',22)+'<span><b>'+esc(waiting.r.titulo||'Cartões prontos')+'</b><small>Pronto para você conferir</small></span>'+icon('right',18)+'</button></section>':'')+'<section class="workPanel pNow"><div><small>Seu material</small><h2>Do caderno para a memória</h2><p>Foto, PDF ou texto viram cartões e questões. Você escolhe o que fica.</p></div>'+Pipa.stack(0)+link('pipaCreate','',icon('spark',18)+'Criar com a Pipa')+'</section>'+
   panel('Arquivos','<div id="pShelf">'+line('Abrindo sua biblioteca…')+'</div>'+Desk.buttons(link('pipaAsk','',icon('search',17)+'Perguntar ao material'),link('library','','Guardar e buscar','soft')))+
   (d.length?panel('Resumos',d.slice(-6).reverse().map(x=>row('digest',x.id,x.title,[x.topic,short(x.date)].filter(Boolean).join(' · '))).join('')):'')+
   panel('Artigos e fontes',s.slice(-4).map(x=>row('source',s.indexOf(x),x.title,x.credit)).join('')||line('Procure trabalhos acadêmicos por tema e guarde a referência com DOI.'),link('papers','','Pesquisar','link'))
 }
 async function shelf(){
  const box=$('#pShelf');if(!box)return
  let docs;try{docs=await Library.list()}catch{docs=null}
  if(!box.isConnected)return
  box.innerHTML=!docs?line('O armazenamento de arquivos não está disponível neste navegador.'):docs.slice(-6).reverse().map(f=>row('document',f.id,f.name,(f.body||'').trim().length>60?'Pronto para virar cartão':'Sem texto para ler')).join('')||line('Nenhum arquivo neste aparelho. PDF digital, TXT e MD podem ser lidos pela Pipa.')
 }
 // Pergunta respondida só com os trechos do arquivo, e a prova vem junto.
 on('pipaAsk',id=>askDoc(id,''))
 const askDoc=(id,before)=>ready(async()=>{
  let docs=[];try{docs=withText(await Library.list())}catch{}
  if(!docs.length)return fromFile()
  form('Perguntar ao material',(docs.length>1?'<label>Onde procurar<select name="doc"><option value="">Em todos os arquivos</option>'+docs.map(f=>'<option value="'+f.id+'" '+(f.id===id?'selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select></label>':line(docs[0].name))+field('Sua pergunta','name',before,'text','required maxlength="190" placeholder="Ex.: Quais são as fases da mitose?"')+line('A resposta usa só o que está no arquivo e mostra a página.'),'Perguntar',d=>{
   const list=docs.filter(f=>!d.doc||f.id===d.doc),hits=list.flatMap(f=>Estudo.find(f.body,d.name,8).map(h=>({...h,name:f.name}))).sort((a,b)=>b.score-a.score).slice(0,8)
   if(!hits.length)return warn('Não achei esse assunto nos arquivos. Use palavras que aparecem no texto.')
   const back=()=>askDoc(d.doc,d.name),next=()=>askDoc(d.doc,'')
   working('Procurando','Lendo os trechos que falam disso.','','perguntar',{topic:d.name.trim(),passages:hits.map(h=>h.text)},r=>{
    const src=(r.achou?r.fontes:[]).map(n=>hits[n-1]).filter(Boolean)
    sheet(r.achou?'No seu material':'O material não responde','<div class="arriving"><div class="pAnswer"><small>'+esc(d.name)+'</small><p>'+esc(r.resposta)+'</p></div>'+(src.length?'<section><h3>De onde saiu</h3>'+src.map(h=>'<blockquote><b>'+esc(h.name)+(h.page?' · pág. '+h.page:'')+'</b>'+esc(h.text.slice(0,420))+(h.text.length>420?'…':'')+'</blockquote>').join('')+'</section>':'')+leftLine(r)+'</div><button type="button" class="primary wide" id="pAgain">Outra pergunta</button>'+(r.achou?'<button type="button" class="soft wide" id="pCardIt">Virar cartão</button>':''))
    $('#pAgain').onclick=next;if($('#pCardIt'))$('#pCardIt').onclick=e=>keepCard(e.currentTarget,d.name.trim(),r.resposta,'')
   },back)
  })
 })
 function keepCard(b,q,a,topic,why){if(Pipa.full())return warn(Pipa.FULL);let made;if(!Pipa.commit(()=>{made=Pipa.make([{question:q,answer:a,topic:topic||'',...(why!=null?{why}:{})}])}))return;render(false);b.disabled=true;b.textContent=made.length?'Cartão criado':'Você já tem esse cartão'}

 // ---------- Tirar dúvida: pista, passos e só então a resposta
 on('pipaDoubt',()=>askDoubt(''))
 const askDoubt=before=>ready(()=>{
  form('Qual é a dúvida?','<button type="button" class="pDrop" id="pShot">'+icon('camera',34)+'<b>Foto do exercício</b><small>Impresso ou escrito à mão</small></button><label>Ou escreva<textarea name="text" rows="4" maxlength="3000" placeholder="Ex.: Por que o gelo flutua na água?">'+esc(before)+'</textarea></label>','Pedir uma pista',d=>{if(!d.text.trim())return warn('Escreva a dúvida ou envie uma foto.');doubt({text:d.text.trim()},'',()=>askDoubt(d.text))})
  $('#pShot').onclick=()=>shotDoubt()
 })
 const shotDoubt=(shots=[])=>photos({title:'Foto do exercício',hint:'Um exercício por vez, com o enunciado inteiro.',cta:'Pedir uma pista',max:2,shots,extra:'<label>Quer dizer onde travou? · opcional<textarea name="text" rows="2" maxlength="400"></textarea></label>',then:(s,d)=>doubt({images:s,text:d.text.trim()},s[0],()=>shotDoubt(s))})
 function doubt(body,look,again){working('Pensando junto',look?'Lendo o enunciado.':'Procurando uma boa pista.',look,'duvida',body,r=>solve(r,again),again)}
 function solve(r,again){
  if(!r.pista||!r.passos?.length)return nothing('Não consegui entender',r.aviso,again)
  let open=0
  sheet(esc(r.assunto||'Sua dúvida'),(r.enunciado?'<p class="pLead">'+esc(r.enunciado)+'</p>':'')+'<div class="arriving"><div class="pHint1"><small>'+icon('spark',17)+'Pista</small><p>'+esc(r.pista)+'</p></div></div><div id="pSteps"></div><button type="button" class="primary wide" id="pNext">Travei, mostre o primeiro passo</button><button type="button" class="soft wide" id="pGot">Consegui sozinho</button>'+leftLine(r))
  const box=$('#pSteps'),next=$('#pNext'),show=html=>{box.insertAdjacentHTML('beforeend',html);const el=box.lastElementChild;Continuity.enter(el,0,9,'pStepIn');el.scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})}
  const end=()=>{
   next.remove();$('#pGot')?.remove()
   show('<div class="pFinal"><small>Resposta</small><p>'+esc(r.resposta)+'</p>'+(r.certeza!=='alta'?'<em>'+(r.certeza==='baixa'?'Tenho pouca certeza aqui. Confira com o gabarito ou o professor.':'Confira com o gabarito, se tiver.')+'</em>':'')+'</div>')
   if(r.erro)show('<div class="viviPoint"><b>Erro comum</b><p>'+esc(r.erro)+'</p></div>')
   show('<div class="pEnd">'+(r.cartao?'<button type="button" class="primary wide" id="pCardIt">Guardar a ideia em um cartão</button>':'')+btn('pipaQuiz',esc(JSON.stringify({topic:r.materia,about:r.assunto,now:1})),'Treinar com parecidas','soft wide')+'</div>')
   if($('#pCardIt'))$('#pCardIt').onclick=e=>keepCard(e.currentTarget,r.cartao.q,r.cartao.a,names().find(n=>same(n,r.materia))||r.materia)
  }
  next.onclick=()=>{
   if(open<r.passos.length){const p=r.passos[open++];show('<div class="pStep1"><i>'+open+'</i><div>'+(p.t?'<b>'+esc(p.t)+'</b>':'')+'<p>'+esc(p.x)+'</p></div></div>');next.textContent=open<r.passos.length?'Próximo passo':'Ver a resposta';return}
   end()
  }
  $('#pGot').onclick=()=>{while(open<r.passos.length){const p=r.passos[open++];box.insertAdjacentHTML('beforeend','<div class="pStep1"><i>'+open+'</i><div>'+(p.t?'<b>'+esc(p.t)+'</b>':'')+'<p>'+esc(p.x)+'</p></div></div>')}end();celebrate(dlg.querySelector('.entryIcon'))}
 }

 // ---------- Explicar um cartão dentro da revisão
 async function explain(id,box,b){
  const c=Pipa.byId(id);if(!c||!box)return
  if(!user||!allowed())return warn(user?'Permita a IA nos estudos em Criar com a Pipa.':'Entre na conta para a Pipa explicar.')
  b.disabled=true;box.innerHTML='<div class="pThink" role="status">'+face(4,34)+'<span>Procurando um jeito mais simples.</span></div>'
  const mine=()=>box.isConnected&&dlg.querySelector('.pCard')?.dataset.id===id&&box.querySelector('.pThink')
  try{const r=await ask('explicar',{topic:c.topic||'',text:'Pergunta: '+c.question+'\nResposta: '+c.answer});if(!mine())return
   box.innerHTML='<div class="pExplain"><p>'+esc(r.simples)+'</p><p><b>Exemplo.</b> '+esc(r.exemplo)+'</p>'+(r.gancho?'<p><b>Para lembrar.</b> '+esc(r.gancho)+'</p>':'')+(r.aviso?'<em>'+esc(r.aviso)+'</em>':'')+'</div>';b.hidden=true
   Continuity.enter(box.firstChild,0,9,'pExplainIn');box.scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})
  }catch(e){if(mine())box.innerHTML='<p class="pFoot">'+esc(failed(e))+'</p>'}
  finally{b.disabled=false}
 }

 // ---------- Explicar de cabeça
 on('pipaTeach',topic=>ready(()=>teach(topic||'')))
 function teach(topic,text=''){
  form('Explique para mim',field('Assunto','name',topic,'text','required maxlength="120" placeholder="Ex.: Revolução Francesa"')+'<label>Feche o material e conte o que lembra<textarea name="text" rows="8" required maxlength="6000" placeholder="Do seu jeito, como se eu nunca tivesse ouvido falar. Pode ditar pelo microfone do teclado.">'+esc(text)+'</textarea></label>'+levelChips(),'Ver o que faltou',d=>{
   if(d.text.trim().length<20)return warn('Escreva pelo menos uma frase.')
   setLevel(d);save();const t=d.name.trim(),lines=Pipa.cards().filter(c=>same(c.topic,t)||plain(c.question).includes(plain(t))).slice(0,25).map(c=>c.question+' → '+c.answer)
   working('Comparando','Vendo o que você lembrou.','','ensinar',{topic:t,text:d.text,lines},r=>taught(r,t,()=>teach(t,'')),()=>teach(t,d.text))
  })
 }
 function taught(r,topic,again){
  const all=r.certo.length+r.faltou.length,list=(t,cls,a)=>a.length?'<section class="'+cls+'"><h3>'+t+'</h3>'+a.join('')+'</section>':''
  sheet(esc(topic),'<div class="arriving">'+hero('De cabeça',r.certo.length+' de '+all+' ideias',r.fala,meter(all?100*r.certo.length/all:0))+
   list('Você lembrou','pRight',r.certo.map(x=>'<p>'+icon('check',17)+'<span>'+esc(x)+'</span></p>'))+
   list('Ajuste','pFix',r.confuso.map(x=>'<div><del>'+esc(x.said)+'</del><p>'+esc(x.better)+'</p></div>'))+
   list('Faltou','pGap',r.faltou.map(x=>'<p>'+icon('plus',17)+'<span>'+esc(x.t)+'</span></p>'))+
   (r.pergunta?'<div class="viviPoint"><b>Um passo além</b><p>'+esc(r.pergunta)+'</p></div>':'')+leftLine(r)+'</div>'+
   (r.faltou.length?'<button type="button" class="primary wide" id="pGaps">Criar '+many(r.faltou.length,'cartão','cartões')+' do que faltou</button>':'')+'<button type="button" class="'+(r.faltou.length?'soft':'primary')+' wide" id="pAgain">Tentar de novo</button>')
  if($('#pGaps'))$('#pGaps').onclick=e=>{const b=e.currentTarget;if(Pipa.full())return warn(Pipa.FULL);let made;if(!Pipa.commit(()=>{made=Pipa.make(r.faltou.map(f=>({question:f.q,answer:f.a,topic:names().find(n=>same(n,topic))||topic.slice(0,36)})))}))return;render(false);b.disabled=true;b.textContent=made.length?many(made.length,'cartão criado','cartões criados'):'Você já tem esses cartões'}
  $('#pAgain').onclick=again;if(all>2&&!r.faltou.length&&!r.confuso.length)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.entryIcon'))},420)
 }

 // ---------- Praticar: questões novas, guardadas ou dos próprios cartões
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const unique=(rows,key)=>[...new Map(rows.map(r=>[plain(r[key]),r])).values()]
 const pct=x=>Math.round(100*x.correct/x.total)
 const saved=()=>state.questions||[]
 function practice(){
  const d=state.drill,res=(state.quizzes||[]).slice(-7),bankN=saved().length,own=unique(unique(Pipa.cards(),'question'),'answer').length,essays=state.essays||[],best=res.length?pct(res.at(-1)):null
  return (d?'<section class="workPanel pNow"><div><small>Simulado aberto</small><h2>'+esc(d.topic||'Questões')+'</h2><p>Você parou na questão '+(d.i+1)+' de '+d.items.length+'.</p></div><div class="pRing" style="--p:'+100*d.i/d.items.length+'" aria-hidden="true"><b>'+d.i+'</b></div>'+link('drillGo','','Continuar')+link('drillDrop','','Descartar','link')+'</section>'
    :'<section class="workPanel pNow"><div><small>Questões</small><h2>Teste antes da prova</h2><p>Novas, no estilo da sua prova, com o porquê de cada resposta.</p></div>'+(best!=null?'<div class="pRing" style="--p:'+best+'" role="img" aria-label="Última nota: '+best+'%"><b>'+best+'%</b></div>':Pipa.stack(0))+link('pipaQuiz','',icon('spark',18)+'Montar simulado')+'</section>')+
   panel('Outros jeitos',row('quizSetup','','Com meus cartões',own>=2?own+' perguntas, sem gastar a IA':'Precisa de dois cartões diferentes')+(bankN?row('quizBank','','Questões guardadas',many(bankN,'questão','questões')+', as erradas primeiro'):'')+row('pipaTeach','','Explicar de cabeça','A Pipa mostra o que faltou')+(own<2&&!bankN?row('quizTrial','','Ver um exemplo','Três questões, sem salvar nota'):''))+
   panel('Redação',essays.length?'<button type="button" class="pEssayRow" data-act="essayOpen" data-v="'+essays.at(-1).id+'"><strong>'+essays.at(-1).total+'</strong><span><b>'+esc(essays.at(-1).theme||'Redação')+'</b><small>'+short(essays.at(-1).date)+(essays.length>1?' · '+diff(essays.at(-1).total-essays.at(-2).total):'')+'</small></span>'+icon('right',17)+'</button>'+(essays.length>1?Pipa.bars(essays.slice(-7).map(x=>({v:x.total,l:dm(x.date),t:short(x.date)+': '+x.total}))):'')+Desk.buttons(link('pipaEssay','','Nova redação'),essays.length>1?link('essayList','','Todas','soft'):''):line('Foto ou texto. Você recebe uma estimativa por competência e as frases que mais valem corrigir.')+Desk.buttons(link('pipaEssay','','Corrigir redação')))+
   (res.length?panel('Seu desempenho',Pipa.bars(res.map(x=>({v:pct(x),l:dm(x.date),t:x.topic+': '+pct(x)+'%'})))+(state.quizzes||[]).slice(-6).reverse().map(x=>row('quizInfo',state.quizzes.indexOf(x),x.topic,short(x.date)+' · '+x.correct+' de '+x.total,'<b class="pNote">'+pct(x)+'%</b>')).join('')):'')
 }
 const dm=d=>+d.slice(8)+'/'+ +d.slice(5,7)
 const diff=n=>n===0?'igual à anterior':(n>0?'mais ':'menos ')+Math.abs(n)+' que a anterior'
 on('pipaQuiz',v=>{
  let o={};try{o=JSON.parse(v||'{}')}catch{}
  const e=o.exam&&PipaProva.examBy(o.exam),weak=e?(e.topics||[]).slice().sort((a,b)=>(a.level??1)-(b.level??1)).reduce((a,x)=>(a?a+', '+x.t:x.t).length<=185?(a?a+', '+x.t:x.t):a,''):''
  ready(()=>setup((o.about||weak||o.topic||'').slice(0,190),o.topic||(e?Pipa.subjectOf(e):'')))
 })
 function setup(about='',topic=''){
  form('Montar simulado','<label>Sobre o quê?<textarea name="name" required maxlength="190" rows="2" placeholder="Ex.: Funções do 2º grau, Era Vargas">'+esc(about)+'</textarea></label>'+Pipa.pick('topic','Matéria',topic)+chips('Questões','count',[[5,'5'],[8,'8'],[10,'10']],5)+levelChips()+chips('Dificuldade','hard',[['fácil','Fácil'],['média','Média'],['difícil','Difícil']],'média'),'Começar',d=>{
   setLevel(d);save();const t=d.topic.trim(),wrong=Pipa.cards().filter(c=>same(c.topic,t)&&(c.why!=null||c.miss)).slice(0,12).map(c=>'Errou: '+c.question.slice(0,200)+' → '+c.answer.slice(0,120)),again=()=>setup(d.name,t)
   working('Montando','Escrevendo questões novas para você.','','questoes',{topic:d.name.trim(),style:STYLE[level()]+', dificuldade '+d.hard,count:+d.count,lines:wrong},r=>{if(!r.questoes?.length)return nothing('Não consegui montar',r.aviso,again);const kept=bank(r.questoes,t);if(!kept.length)return nothing('Você já tem essas questões','Peça um recorte diferente do assunto.',again);drill(kept,t||d.name.trim().slice(0,36))},again)
  })
 }
 on('quizBank',()=>drill(saved().slice().sort((a,b)=>((b.no||0)>(b.ok||0))-((a.no||0)>(a.ok||0))||(a.last||'').localeCompare(b.last||'')).slice(0,10),'Questões guardadas'))
 const fromCards=(pool,n)=>{const ok=pool.filter(c=>pool.some(x=>same(x.topic||'-',c.topic||'-')&&plain(x.answer)!==plain(c.answer)));return shuffle(ok).slice(0,n).map(c=>{const wrong=shuffle(unique(pool.filter(x=>same(x.topic||'-',c.topic||'-')&&plain(x.answer)!==plain(c.answer)),'answer')).slice(0,3),all=shuffle([c,...wrong]);return {q:c.question,options:all.map(x=>x.answer),right:all.indexOf(c),card:c.id,topic:c.topic||''}})}
 on('quizSetup',()=>{
  const all=Pipa.cards(),topics=['Todas as matérias',...new Set(all.map(c=>c.topic).filter(Boolean))]
  if(unique(unique(all,'question'),'answer').length<2)return note('Crie pelo menos dois cartões com respostas diferentes.')
  form('Com meus cartões',Desk.option('Matéria','topic',topics,0)+field('Máximo de questões','count',Math.min(all.length,10),'number','required min="1" max="30"')+line('As outras respostas da mesma matéria viram alternativas. Quem você errar volta na revisão de hoje.'),'Começar',d=>{
   const items=fromCards(unique(all.filter(c=>d.topic==='0'||same(c.topic,topics[d.topic])),'question'),+d.count)
   if(!items.length)return warn('Use pelo menos duas perguntas com respostas diferentes nesta matéria.')
   drill(items,topics[d.topic])
  })
 })
 on('quizTrial',()=>drill([['Quem escreveu Dom Casmurro?','Machado de Assis'],['Quem escreveu A Hora da Estrela?','Clarice Lispector'],['Quem escreveu Capitães da Areia?','Jorge Amado']].map(([q,a],i,l)=>{const o=shuffle(l.map(x=>x[1]));return {q,options:o,right:o.indexOf(a)}}),'Demonstração',true))
 // O simulado fica salvo a cada resposta: dá para sair e voltar.
 function drill(items,topic,trial=false){
  if(!items.length)return note('Nenhuma questão por aqui ainda.')
  const d={items:items.map(({id,q,options,right,why,card,topic})=>({id,q,options,right,why,card,topic})),i:0,picks:[],topic,ms:0,...(trial?{trial:1}:{})}
  if(trial)return play(d)
  if(state.drill&&state.drill.i)return Gestos.ask('Trocar de simulado?','O que está aberto será descartado.','Começar este',()=>{state.drill=d;save();play()})
  state.drill=d;save();play()
 }
 on('drillGo',()=>play());on('drillDrop',()=>Desk.drop(()=>{delete state.drill},'Simulado descartado'))
 function play(trial){
  const get=()=>trial||state.drill;let from=Date.now()
  if(!get())return
  sheet(esc(get().topic||'Simulado'),'<div class="pTop">'+meter(0,'Progresso')+'<span id="pCount"></span></div><div id="pQ"></div><div id="pA" aria-live="polite"></div>',null,'pQuiz')
  const show=first=>{
   const d=get(),x=d?.items[d.i];if(!x||!$('#pQ'))return
   from=Date.now();$('#pCount').textContent=(d.i+1)+' de '+d.items.length;dlg.querySelector('.pTop i').style.width=100*d.i/d.items.length+'%'
   const q=$('#pQ');q.innerHTML='<h3 class="pQuestion">'+esc(x.q)+'</h3><div class="pOptions">'+x.options.map((o,i)=>'<button type="button" data-i="'+i+'"><i>'+'ABCDE'[i]+'</i><span>'+esc(o)+'</span></button>').join('')+'</div>';$('#pA').innerHTML=''
   if(!first)Continuity.enter(q,16,0,'pQ')
   dlg.scrollTop=0
   for(const b of q.querySelectorAll('.pOptions button'))b.onclick=()=>answer(+b.dataset.i)
  }
  const answer=i=>{
   const d=get(),x=d?.items[d.i];if(!x||d.picks[d.i]!=null)return
   d.picks[d.i]=i;d.ms+=Math.min(Date.now()-from,600000);const ok=i===x.right,all=[...dlg.querySelectorAll('.pOptions button')]
   for(const b of all)b.disabled=true
   all[x.right].classList.add('right');all[x.right].querySelector('i').innerHTML=icon('check',16);if(!ok){all[i].classList.add('wrong');all[i].querySelector('i').innerHTML=icon('x',15)}
   $('#pA').innerHTML='<div class="pFeed '+(ok?'ok':'no')+'"><b>'+(ok?'Certo':'A certa é '+'ABCDE'[x.right])+'</b>'+(x.why?'<p>'+esc(x.why)+'</p>':'')+'</div><button type="button" class="primary wide" id="pGoOn">'+(d.i+1<d.items.length?'Próxima':'Ver resultado')+'</button>'
   if(!trial)save()
   dlg.querySelector('.pTop i').style.width=100*(d.i+1)/d.items.length+'%'
   Continuity.enter($('#pA').firstChild,0,9,'pFeed');$('#pGoOn').onclick=()=>{const d=get();if(!d)return;if(++d.i<d.items.length){if(!trial)save();show()}else end(d)};$('#pGoOn').scrollIntoView({block:'nearest',behavior:Motion.reduced()?'instant':'smooth'})
  }
  // Voltou no meio: a questão já respondida não é cobrada de novo.
  const d=get();while(d.picks[d.i]!=null&&d.i<d.items.length)d.i++
  if(d.i>=d.items.length)return end(d)
  show(true)
  function end(d){
   const wrong=d.items.filter((x,i)=>d.picks[i]!==x.right),total=d.items.length,right=total-wrong.length,p=Math.round(100*right/total),each=Math.round(d.ms/1000/total)
   const say=p===100?'Tudo certo. Da próxima, suba a dificuldade.':p>=70?'Boa base. Os erros abaixo são o que mais rende estudar.':'Melhor errar agora do que na prova. Comece pelos motivos abaixo.'
   if(!trial){
    ;(state.quizzes??=[]).push({topic:d.topic||'Simulado',date:day(),total,correct:right,missed:wrong.map(x=>x.q.slice(0,140)),sec:each});state.quizzes=state.quizzes.slice(-300)
    for(const [i,x] of d.items.entries()){const q=x.id&&saved().find(q=>q.id===x.id),ok=d.picks[i]===x.right;if(q){q[ok?'ok':'no']=(q[ok?'ok':'no']||0)+1;q.last=day()}const c=x.card&&Pipa.byId(x.card);if(c&&!ok){const log=(state.reviews??={})[day()]??=[0,0,0,0,0];if(Estudo.grade(c,1,day(),Pipa.examFor(c.topic)))log[4]++;log[0]++}}
    delete state.drill;save();render(false)
   }
   sheet('Resultado','<div class="arriving"><div class="pScore"><div class="pRing" style="--p:'+p+'"><b>'+p+'%</b></div><div><small>'+esc(d.topic||'Simulado')+'</small><strong>'+right+' de '+total+'</strong><p>'+esc(trial?'Exemplo, sem salvar nota.':say)+'</p></div></div>'+stats(['Tempo por questão',each<60?each+' s':Math.floor(each/60)+' min '+pad(each%60)],['Para rever',String(wrong.length)])+
    (wrong.length&&!trial?'<section><h3>Por que você errou?</h3>'+line('O motivo escolhido guarda a questão no caderno de erros e ela volta na revisão.')+wrong.map((x,k)=>miss(x,k)).join('')+'</section>':'')+'</div>'+
    (trial?btn('pipaCreate','','Criar com meu material','primary wide'):btn('pipaQuiz',esc(JSON.stringify({topic:d.topic==='Questões guardadas'?'':d.topic})),'Novo simulado','primary wide'))+btn('close',0,'Concluir','link wide'))
   for(const b of dlg.querySelectorAll('[data-miss]'))b.onclick=()=>{
    const x=wrong[+b.dataset.miss],why=+b.dataset.why,was=b.getAttribute('aria-pressed')==='true',text=x.options[x.right]+(x.why?'. '+x.why:'')
    let c=cardOf(x)
    if(!c){c=Pipa.make([{question:x.q,answer:text.slice(0,1200),topic:x.topic||(names().find(n=>same(n,d.topic))??'')}])[0];if(!c)return warn(Pipa.FULL)}
    if(was)delete c.why;else{c.why=why;if(c.next>day())c.next=day()}
    save();render(false);for(const o of b.parentElement.children)o.setAttribute('aria-pressed',String(!was&&o===b))
   }
   if(p===100&&!trial)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.pRing'))},520)
  }
 }
 const cardOf=x=>x.card&&Pipa.byId(x.card)||Pipa.cards().find(c=>plain(c.question)===plain(x.q))
 const miss=(x,k,now=cardOf(x))=>'<div class="pMiss"><b>'+esc(x.q.length>130?x.q.slice(0,128)+'…':x.q)+'</b><small>'+esc(x.options[x.right])+'</small><div role="group" aria-label="Motivo">'+Pipa.WHY.map((w,i)=>'<button type="button" data-miss="'+k+'" data-why="'+i+'" aria-pressed="'+(now?.why===i)+'">'+w+'</button>').join('')+'</div></div>'
 on('quizInfo',v=>{const x=state.quizzes?.[v];if(x)sheet('Simulado','<div class="pScore"><div class="pRing" style="--p:'+pct(x)+'"><b>'+pct(x)+'%</b></div><div><small>'+fmt(x.date,{dateStyle:'medium'})+'</small><strong>'+x.correct+' de '+x.total+'</strong><p>'+esc(x.topic)+'</p></div></div>'+(x.missed?.length?'<h3>Para rever</h3>'+x.missed.map(q=>'<div class="viviPoint pGapTop"><p>'+esc(q)+'</p></div>').join(''):line('Todas as respostas certas.'))+btn('pipaQuiz',esc(JSON.stringify({topic:x.topic})),'Novo simulado','primary wide'))})

 // ---------- Redação
 const SKILLS=['Norma-padrão','Tema e repertório','Argumentos','Coesão','Intervenção']
 on('pipaEssay',()=>ready(()=>{const d=state.essayDraft;essay(d?.theme,d?.text)}))
 function essay(theme='',text=''){
  form('Corrigir redação',field('Tema','name',theme,'text','maxlength="190" required placeholder="A frase-tema da proposta"')+'<button type="button" class="pDrop small" id="pShot">'+icon('camera',28)+'<b>Foto da folha</b></button><label>Ou cole o texto<textarea name="text" rows="9" maxlength="6000" placeholder="Um parágrafo por linha">'+esc(text)+'</textarea></label><p class="pFound" role="status"></p>','Corrigir',d=>{
   const w=d.text.trim().split(/\s+/).filter(Boolean).length;if(w<50)return warn('O texto ainda está curto para avaliar. Escreva pelo menos dois parágrafos.')
   judge({topic:d.name.trim(),text:d.text},'',()=>essay(d.name,d.text))
  })
  const area=$('[name=text]'),say=dlg.querySelector('.pFound'),count=()=>{const t=area.value.trim(),w=t.split(/\s+/).filter(Boolean).length,l=Math.round(w/11),p=t.split(/\n+/).filter(s=>s.trim()).length;say.textContent=!t?'':w+' palavras, '+many(p,'parágrafo','parágrafos')+', cerca de '+many(l,'linha','linhas')+' à mão'+(l<8?'. Com até 7 linhas a redação zera.':l>30?'. A folha do ENEM tem 30.':'.')}
  area.oninput=count;count()
  $('#pShot').onclick=()=>{const t=$('[name=name]').value.trim();if(!t){$('[name=name]').focus();return warn('Escreva o tema primeiro.')}shotEssay(t)}
 }
 const shotEssay=(theme,shots=[])=>photos({title:'Foto da redação',hint:'A folha inteira, reta e com boa luz. Cubra seu nome.',cta:'Corrigir',max:2,shots,then:s=>judge({topic:theme,images:s},s[0],()=>shotEssay(theme,s))})
 function judge(body,look,again){
  if(body.text){state.essayDraft={theme:body.topic,text:body.text.slice(0,6000)};save()}
  const keep=r=>{
   const x={id:uid(),date:day(),theme:body.topic,text:(body.text||r.texto||'').slice(0,6000),v:r.five.map(c=>c.v),total:r.zero?0:r.five.reduce((a,c)=>a+c.v,0),five:r.five,plan:r.plan,zero:r.zero,fix:r.trechos,good:r.forte,next:r.proximo,warn:r.aviso}
   state.essays=[...(state.essays||[]),x].slice(-25);delete state.essayDraft;save();render(false);return x
  }
  working('Lendo sua redação',look?'Lendo linha por linha.':'Comparando com as cinco competências.',look,'redacao',body,r=>verdict(keep(r),true,leftLine(r)),again,r=>{keep(r);note('Sua redação foi corrigida. Está em Praticar.')})
 }
 function verdict(x,fresh,extra=''){
  const before=(state.essays||[]).filter(e=>e.id!==x.id&&e.date<=x.date).at(-1),low=x.five.reduce((a,c,i)=>c.v<x.five[a].v?i:a,0)
  sheet('Sua redação',(fresh?'<div class="arriving">':'<div class="pStack2">')+'<div class="pHero pEssay"><small>Estimativa de treino</small><strong>'+x.total+'</strong><p>'+esc(x.theme||'Tema livre')+(before?' · '+diff(x.total-before.total):'')+'</p><div class="pFive">'+x.five.map((c,i)=>'<div class="'+(i===low&&c.v<200?'low':'')+'"><i><u style="height:'+c.v/2+'%"></u></i><b>'+c.v+'</b><small>C'+(i+1)+'</small></div>').join('')+'</div></div>'+
   (x.zero?'<div class="pWarn"><b>Risco de nota zero</b><p>'+esc(x.zero)+'</p></div>':'')+(x.warn?'<div class="pWarn soft"><p>'+esc(x.warn)+'</p></div>':'')+
   '<div class="pNextUp"><small>Foco do próximo texto</small><b>'+esc(x.next)+'</b></div>'+
   '<section><h3>Por competência</h3>'+x.five.map((c,i)=>'<details class="pSkill" '+(i===low?'open':'')+'><summary><span>'+SKILLS[i]+'</span><b>'+c.v+'</b>'+icon('down',16)+'</summary><p>'+esc(c.why)+'</p>'+(c.next?'<p><b>Como subir.</b> '+esc(c.next)+'</p>':'')+(i===4?'<div class="pParts">'+x.plan.map(([t,v])=>'<span class="'+(v?'has':'')+'">'+icon(v?'check':'x',14)+t+'</span>').join('')+'</div>':'')+'</details>').join('')+'</section>'+
   (x.fix.length?'<section><h3>Frases que mais valem corrigir</h3>'+x.fix.map(f=>'<div class="pFixLine"><del>'+esc(f.before)+'</del><p>'+esc(f.after)+'</p><small>'+esc(f.why)+'</small></div>').join('')+'</section>':'')+
   (x.good?'<div class="viviPoint"><b>Já funciona</b><p>'+esc(x.good)+'</p></div>':'')+(x.text?'<details class="pSum"><summary><b>Ver o texto</b>'+icon('down',16)+'</summary><p class="pText">'+esc(x.text)+'</p></details>':'')+extra+'</div>'+
   '<p class="pFoot">Feita por IA com a matriz pública do Inep. A nota oficial é dada por dois corretores humanos e pode ser bem diferente.</p>'+
   (x.text?'<button type="button" class="primary wide" id="pRedo">Reescrever e comparar</button>':btn('pipaEssay','','Nova redação','primary wide'))+link('essayDrop',x.id,'Excluir redação','danger'))
  if($('#pRedo'))$('#pRedo').onclick=()=>ready(()=>essay(x.theme,x.text))
 }
 const essayBy=id=>state.essays?.find(x=>x.id===id)
 on('essayOpen',id=>{const x=essayBy(id);if(x)verdict(x)})
 on('essayList',()=>sheet('Redações',(state.essays||[]).slice().reverse().map(x=>row('essayOpen',x.id,x.theme||'Redação',short(x.date),'<b class="pNote">'+x.total+'</b>')).join('')))
 on('essayDrop',id=>Desk.drop(()=>{state.essays=state.essays.filter(x=>x.id!==id)},'Redação excluída'))

 // ---------- Edital, grade de aulas e leitura da evolução
 function syllabus(then,back,before=''){
  ready(()=>{
   form('Ler edital ou ementa','<button type="button" class="pDrop small" id="pShot">'+icon('camera',28)+'<b>Foto ou print</b></button><label>Ou cole o conteúdo programático<textarea name="text" rows="8" maxlength="30000">'+esc(before)+'</textarea></label>'+line('Cole só a parte do conteúdo que cai. Editais inteiros são longos demais.'),'Ler assuntos',d=>{if(d.text.trim().length<15)return warn('Cole o conteúdo ou envie uma foto.');run({text:d.text},'')})
   $('#pShot').onclick=()=>photos({title:'Foto do conteúdo',hint:'A lista do que cai na prova.',cta:'Ler assuntos',then:s=>run({images:s},s[0])})
   const run=(body,look)=>working('Lendo','Separando os assuntos.',look,'edital',body,r=>r.assuntos?.length?then(r):nothing('Não achei os assuntos',r.aviso,()=>syllabus(then,back,body.text)),()=>syllabus(then,back,body.text))
  })
 }
 on('pipaTimetable',()=>ready(()=>timetable()))
 const timetable=(shots=[])=>photos({title:'Grade de aulas',hint:'Print do sistema da faculdade ou foto do horário.',cta:'Ler horários',max:2,shots,then:s=>working('Lendo a grade','Achando matérias, dias e horários.',s[0],'horario',{images:s},r=>{
  if(!r.aulas?.length)return nothing('Não achei os horários',r.aviso,()=>timetable(s))
  const on=new Set(r.aulas.keys())
  sheet('Confira os horários','<div class="arriving">'+hero('Grade lida',many(r.aulas.length,'aula','aulas'),'Toque para tirar o que estiver errado.')+(r.aviso?'<div class="pWarn"><p>'+esc(r.aviso)+'</p></div>':'')+'<div>'+r.aulas.map((a,i)=>'<button type="button" class="pCheck on" data-i="'+i+'" aria-pressed="true"><i>'+icon('check',18)+'</i><span>'+esc(a.s)+'<small>'+esc(PipaProva.WD[a.d]+' '+a.from+(a.to?' às '+a.to:'')+(a.room?' · '+a.room:''))+'</small></span></button>').join('')+'</div></div><button type="button" class="primary wide" id="pKeepGrid">Guardar horários</button>')
  for(const b of dlg.querySelectorAll('.pCheck'))b.onclick=()=>{const i=+b.dataset.i,y=!on.has(i);y?on.add(i):on.delete(i);b.setAttribute('aria-pressed',String(y))}
  $('#pKeepGrid').onclick=()=>{if(!on.size)return warn('Escolha pelo menos uma aula.');for(const [i,a] of r.aulas.entries())if(on.has(i))PipaProva.addSlots(a.s,[{d:a.d,from:a.from,...(a.to>a.from?{to:a.to}:{}),...(a.room?{room:a.room}:{})}]);if(!save())return;dlg.close();render(false);note('Horários guardados')}
 },()=>timetable(s))})
 // Só números e nomes de matéria. Nenhum texto de cartão ou redação vai nesta leitura.
 function lines(){
  const out=[],w=Pipa.last(7),m=Pipa.last(30),seen=Pipa.cards().filter(c=>!Estudo.isNew(c)),h=Pipa.hits()
  out.push('Estudo: '+time(Pipa.minutes(w))+' em 7 dias e '+time(Pipa.minutes(m))+' em 30 dias')
  for(const n of names().slice(0,10)){const a=Pipa.minutes(m,n),b=Pipa.hits(n),c=seen.filter(c=>same(c.topic,n));if(a||b||c.length)out.push(n+': '+[a?time(a)+' em 30 dias':'sem tempo registrado',b?b.pct+'% de acerto em '+b.all+' questões':'',c.length?'chance média de lembrar os cartões: '+Math.round(100*c.reduce((s,x)=>s+Estudo.chance(x,day()),0)/c.length)+'%':''].filter(Boolean).join(', '))}
  if(h)out.push('Questões, 60 dias: '+h.pct+'% de acerto em '+h.all)
  const why=Pipa.WHY.map((t,i)=>[t,Pipa.cards().filter(c=>c.why===i).length]).filter(x=>x[1]);if(why.length)out.push('Motivos dos erros: '+why.map(x=>x[0].toLowerCase()+' '+x[1]).join(', '))
  for(const t of Pipa.nextExams().slice(0,3)){const g=PipaProva.progress(t);out.push('Prova: '+Pipa.examName(t)+' em '+many(Estudo.days(day(),t.date),'dia','dias')+(g.all?', '+g.n+' de '+g.all+' assuntos vistos':''))}
  const due=Pipa.due().length;if(due)out.push('Cartões para revisar hoje: '+due)
  const e=(state.essays||[]).slice(-3);if(e.length)out.push('Redações, estimativas: '+e.map(x=>x.total).join(', '))
  return out
 }
 on('pipaReading',()=>ready(()=>{const again=()=>Desk.run('pipaReading');working('Lendo seus números','Comparando as matérias.','','leitura',{lines:lines()},r=>sheet('Leitura da Pipa','<div class="arriving"><div class="pHero"><small>'+icon('spark',16)+'O principal</small><p class="pBigText">'+esc(r.resumo)+'</p></div><div class="pNextUp"><small>Comece por aqui</small><b>'+esc(r.passo)+'</b></div>'+r.pontos.map(p=>'<div class="viviPoint"><b>'+esc(p.titulo)+'</b><p>'+esc(p.texto)+'</p></div>').join('')+leftLine(r)+'</div>'+link('studyStart','','Estudar agora','primary wide')),again)}))

 // ---------- Conversa: o que a pessoa conta vira registro, sem gastar a IA
 const A=CareAI.ACTIONS,MONTHS=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
 const dateIn=s=>{
  const t=plain(s),real=(y,m,d,fixed)=>{const f=y=>y+'-'+pad(m)+'-'+pad(d),x=!fixed&&f(y)<day()?f(y+1):f(y);return isNaN(Date.parse(x+'T12:00'))||day(x+'T12:00')!==x?'':x},year=+day().slice(0,4)
  let m=t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);if(m)return real(m[3]?+m[3].padStart(4,'20'):year,+m[2],+m[1],!!m[3])
  if((m=t.match(new RegExp('\\b(\\d{1,2}) de ('+MONTHS.join('|')+')(?: de (\\d{4}))?\\b'))))return real(m[3]?+m[3]:year,MONTHS.indexOf(m[2])+1,+m[1],!!m[3])
  return /depois de amanha/.test(t)?shift(day(),2):/\bamanha\b/.test(t)?shift(day(),1):relativeDay(s)||''
 }
 const cap=s=>s.trim().replace(/^./,c=>c.toUpperCase())
 const WHEN=/\s*(?:,\s*)?(?:\bhoje|\bontem|\bagora|\b(?:de|da|à|pela|na|no)\s+(?:manhã|tarde|noite|almoço))(?![a-zà-ú])/ig
 const tidy=s=>cap(String(s).replace(WHEN,' ').replace(/[.,!]+$/,'').replace(/\s+/g,' ')),known=s=>{const x=tidy(s);return names().find(n=>same(n,x))||x.slice(0,36)}
 const WORDS={uma:1,um:1,duas:2,dois:2,tres:3,quatro:4,cinco:5},TIME='(?:(?:\\d+(?:[.,]\\d+)?|uma|duas|tr[eê]s|quatro|cinco)\\s*h(?:oras?)?(?:\\s*e\\s*meia|\\s*(?:e\\s*)?\\d{1,2}(?:\\s*min\\w*)?)?|\\d+\\s*min\\w*|meia hora|hora e meia)'
 function minutesOf(s){
  const t=plain(s);if(t==='meia hora')return 30;if(t==='hora e meia')return 90
  let m=t.match(/^(\d+)\s*min/);if(m)return +m[1]
  m=t.match(/^(\d+(?:[.,]\d+)?|[a-z]+?)\s*h(?:oras?)?(?:\s*e\s*(meia)|\s*(?:e\s*)?(\d{1,2}))?/);return m?Math.round(60*(WORDS[m[1]]??+m[1].replace(',','.'))+(m[2]?30:+(m[3]||0))):0
 }
 const DAY='(?:(?:no|na|em|nest[ae]|ness[ae]|para|pra|pro)\\s+)?(?:\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|(?:dia\\s+)?\\d{1,2} de (?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?: de \\d{4})?|dia \\d{1,2}|depois de amanh[ãa]|amanh[ãa]|(?:pr[óo]xim[ao]\\s+)?(?:segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo)(?:[- ]feira)?(?:\\s+que vem)?)(?![a-zà-ú\\d])'
 Object.assign(A,{
  estudo:{say:x=>x.value>=1&&x.value<=720&&'Estudo · '+(x.text?x.text+' · ':'')+time(x.value)+(x.date===shift(day(),-1)?' · ontem':x.date===day()?'':' · '+short(x.date)),do:x=>Pipa.log(x.text,x.value,x.date),open:['area',4,6]},
  cartao:{say:x=>x.q&&x.a&&'Cartão · '+x.q+'\n'+x.a,do:x=>Pipa.make([{question:x.q,answer:x.a,topic:x.topic||''}]),open:['area',4,2]},
  prova:{say:x=>x.name&&x.date>day()&&'Prova · '+x.name+' · '+fmt(x.date,{weekday:'short',day:'numeric',month:'short'})+(x.time?' às '+x.time:''),ok:'Montar o plano',go:x=>['exam',{name:x.name,subject:x.subject,date:x.date,time:x.time}]},
  falta:{say:x=>x.name&&'Falta em '+x.name,do:x=>{const s=PipaProva.ensure(x.name);s.missed=(s.missed||0)+1},open:['area',4,5]},
  nota:{say:x=>x.name&&x.value>=0&&x.value<=(PipaProva.find(x.name)?.max||10)&&'Nota '+localNum(x.value)+' em '+x.name+(x.what?' · '+x.what:''),do:x=>{(PipaProva.ensure(x.name).grades??=[]).push({id:uid(),n:x.what||'Avaliação',v:x.value,w:1})},open:['area',4,5]}
 })
 // Só entende frases da própria pessoa sobre estudo. Negação, outra pessoa, pergunta e pedido misturado ficam para os outros ou para a IA.
 const OTHER=/(?:,|;|\.| e| mas| depois)\s+(?:eu\s+)?(?:gastei|paguei|comprei|recebi|tomei|comi|almocei|jantei|lanchei|bebi|dormi|acordei|treinei|corri|caminhei|nadei|pesei|me lembr\w*|lembr\w+|marca|marque|agenda|agende|coloca|adiciona|tenho consulta|preciso (?:pagar|comprar|ligar|buscar|tomar|marcar))\b/
 const LIFE=/\b(?:covid|gravidez|glicose|glicemia|esforco|ergometric\w*|sangue|urina|dna|vista|visao|pressao|nutricion\w*|medic\w*|dentista|psic[oó]log\w*|psiquiatr\w*|fisioterap\w*|vestido|roupa|terno|noiva|fantasia|maquiagem|cabelo|som|carro|moto|produto|bolo|credito|debito|banco|nubank)\b/
 function read(text){
  const raw=String(text).trim().replace(/\s+/g,' '),t=plain(raw),mine=[4,6].includes(talk)||talk<0,out=[];let m
  if(raw.length>220||/\?\s*$/.test(raw)&&!/^cri/.test(t)||OTHER.test(t)||LIFE.test(t)||/\bnao\b|\bminh[ao] (?:filh|irm|namorad|espos|mulher|marid|mae|pai|amig|sobrinh|prim|net)|\bmeu (?:filh|irm|namorad|marid|pai|amig|sobrinh|prim|net)/.test(t))return null
  const ours=n=>names().some(x=>same(x,n)),yesterday=/\bontem\b/.test(t),on=yesterday?shift(day(),-1):day(),START='^(?:(?:oi|ei|pipa|juno)[, ]+)*(?:(?:hoje|ontem)[, ]+)?(?:eu )?(?:j[áa] )?'
  const body=raw.replace(/[.!]+$/,'')
  if((m=body.match(new RegExp(START+'(estudei|revisei)\\s+(?:por\\s+)?('+TIME+')(?![a-zà-ú])\\s*(?:(?:de|da|do|para|pra|em)\\s+(.+?))?$','i')))||(m=body.match(new RegExp(START+'(estudei|revisei)\\s+(.+?)\\s+(?:por\\s+)?('+TIME+')(?:\\s+(?:hoje|ontem|agora|de manhã|à tarde|à noite))*$','i')))){
   const first=new RegExp('^'+TIME+'$','i').test(m[2]),n=minutesOf(first?m[2]:m[3]),s=(first?m[3]:m[2])||'',name=tidy(s)&&!/^(?:manhã|tarde|noite)$/i.test(s)?known(s):''
   if(n&&(name||mine||!s)&&!/\se\s.+\s(?:de|em)\s/.test(s))out.push({type:'estudo',value:n,text:name,date:on})
  }
  else if(m=raw.match(/^cri[ae]r?\s+(?:um\s+)?cart[aã]o\s*(?:de\s+([^:?]{2,36}))?[:,]?\s+(.+?\?|.+?(?=\s[-–=:]\s))\s*(?:[-–=:]\s*)?(.+)$/i)){if(mine||m[1]&&ours(m[1]))out.push({type:'cartao',topic:m[1]?known(m[1]):'',q:cap(m[2]),a:cap(m[3])})}
  else if(m=body.match(new RegExp(START+'((?:tenho|vou ter|vou fazer|terei|tem|marc[ae]r?|agend[ae]r?|anot[ae]r?)\\s+)?(?:uma?\\s+|a\\s+|o\\s+)?(prova|teste|simulado|p[1-4]|avalia[cç][aã]o)(?![a-zà-ú\\d])\\s*(.*)$','i'))){
   const date=dateIn(body),h=t.match(/\b(?:as|a) (\d{1,2})(?:(?:h|:)(\d{2})?| horas?)?(?!\d|\/)/),rest=(' '+m[3]+' ').replace(new RegExp('\\s*,?\\s+'+DAY,'ig'),' ').replace(/\s+(?:às|as|à|a) \d{1,2}(?:(?:h|:)\d{0,2}h?| horas?)?(?=\s|,|$)/ig,' ').replace(/\s+(?:e|,)\s+(?:preciso|quero|tenho que|vou)\b.*$/i,' ').trim(),s=rest.match(/^(?:de|do|da|em)\s+(.+)$/i)?.[1]
   const name=s&&tidy(s),sure=/prova|^p\d|simulado/i.test(m[2])
   if(name&&date>day()&&(mine&&(sure||ours(name))||ours(name)||sure&&m[1]))out.push({type:'prova',name:name.slice(0,48),subject:known(name),date,time:h&&+h[1]<24?pad(h[1])+':'+(h[2]||'00'):''})
  }
  else if(m=body.match(new RegExp(START+'faltei\\s+(?:hoje\\s+)?(?:(?:n?a|à) aula de|em|na|no)\\s+(.+)$','i'))){const n=tidy(m[1]);if(ours(n)||mine&&/aula de/i.test(body))out.push({type:'falta',name:known(n)})}
  else if(m=body.match(new RegExp(START+'tirei\\s+(?:nota\\s+)?(\\d{1,3}(?:[.,]\\d{1,2})?)\\s+(?:(?:n[ao]|em)\\s+(?:(prova|p[1-4]|trabalho|teste|semin[áa]rio|simulado)(?![a-zà-ú\\d])\\s*(?:de|do|da)?\\s*)?)(.+)$','i'))){const n=tidy(m[3]);if(ours(n)||mine&&m[2])out.push({type:'nota',value:+m[1].replace(',','.'),what:m[2]?cap(m[2]):'',name:known(n)})}
  const list=CareAI.bubbles(out.map(x=>({...x,agent:4})));return list.length?list:null
 }
 const context=agent=>allowed()&&[4,6].includes(agent)?lines().map(s=>'Estudos · '+s).slice(0,agent===4?12:4):[]

 // A cor da Pipa sai da folha junto com ela.
 dlg.addEventListener('close',()=>{if(!dlg.open){$('#inside').classList.remove('pipaSheet');Pipa.settle()}})

 Desk.addTool(4,{label:'Praticar',page:practice,match:/simulados?|\bquiz\b|testar minha memoria|questoes/,describe:()=>{const l=(state.quizzes||[]).at(-1);return l?'Sua última nota foi '+pct(l)+'%. Quer praticar de novo?':'Posso montar um simulado no estilo da sua prova ou com os seus próprios cartões.'}})
 Desk.modules[4].tabs.push('Matérias','Evolução')
 return {photos,shrink,failed,ready,materials,explain,syllabus,drill,play,read,context,lines,allowed,practice}
})()
