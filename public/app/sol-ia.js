// Sol com IA, listas, memórias e conversa. A IA propõe e a pessoa escolhe o que entra.
// Foto enviada para leitura não é guardada. Foto de memória fica só neste aparelho.
const SolListas=(()=>{
 const {on,link,row,panel,line,short,change,plain}=Desk
 const {form,uid,many,time,sheet,hero,chips,tile,commit,byId,own,fun,KINDS}=Sol
 const LEFT=r=>r.left!=null&&r.left<=5?line(r.left?'Restam '+many(r.left,'pedido','pedidos')+' à IA hoje.':'Esse foi o último pedido à IA de hoje.'):''
 const ask=(mode,body)=>call('/functions/v1/lazer',{body:{mode,today:day(),...body},timeout:body.images?.length?95000:62000})
 const consentText='O que você enviar aqui (fotos de contas e reservas, textos, destinos) e seus gostos, listas, memórias escritas e orçamento de lazer vão para a IA do Google (Gemini). No plano atual, o Google pode usar esse conteúdo para melhorar os produtos dele, inclusive com revisão por pessoas. A lista dos seus amigos, sua chave Pix, quem deve a quem e as fotos das memórias não vão. Um nome que você escrever no título de um passeio ou em uma memória vai junto. Tape documento e cartão antes de fotografar. Se você tem menos de 18 anos, combine antes com um responsável. Dá para desligar em Memória da equipe.'
 const allowed=()=>!!state.memory?.leisureChat
 function ready(then){
  if(!user)return sheet('Entre na sua conta','<p>A IA precisa da sua conta. Sem ela, as ideias prontas, os roteiros, a mala, as listas e a divisão da conta funcionam do mesmo jeito.</p>'+btn('access','login','Entrar na conta','primary wide'))
  if(allowed())return then()
  sheet('Usar a IA no lazer?','<p>'+consentText+'</p><button type="button" class="primary wide" id="sAllow">Permitir</button>'+btn('close',0,'Agora não','link wide'))
  $('#sAllow').onclick=()=>{(state.memory??={notes:[],share:false}).leisureChat=day();save();then()}
 }
 async function working(title,say,look,mode,body,then,again){
  const owner=user?.id
  sheet(title,(look?'<div class="viviLook"><img alt="" src="data:image/jpeg;base64,'+look+'"></div>':'<div class="sHunt" aria-hidden="true"><i>'+icon('sun',30)+'</i><i>'+icon('pin',30)+'</i><i>'+icon('play',30)+'</i></div>')+'<div class="viviWait" role="status">'+face(5,76)+'<p>'+esc(say)+'</p></div>')
  const anchor=dlg.querySelector('.viviWait'),alive=()=>anchor.isConnected&&dlg.open&&user?.id===owner
  let r
  try{r=await ask(mode,body)}catch(e){
   if(!alive())return
   sheet('Não deu certo','<p>'+esc(PipaIA.failed(e))+'</p><button type="button" class="primary wide" id="sRetry">Tentar de novo</button>'+btn('close',0,'Fechar','link wide'));$('#sRetry').onclick=again;return
  }
  if(alive())then(r)
 }
 const nothing=(title,text,again)=>{sheet(title,'<p>'+esc(text||'Tente de novo com outra foto ou mais detalhes.')+'</p><button type="button" class="primary wide" id="sRetry">Tentar de outro jeito</button>');$('#sRetry').onclick=again}
 const photos=o=>PipaIA.photos({...o,open:sheet})
 // Lista de escolhas: tudo chega marcado, um toque tira.
 const tick=(k,title,sub)=>'<button type="button" class="pCheck on" data-k="'+k+'" aria-pressed="true"><i>'+icon('check',18)+'</i><span>'+esc(title)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></button>'
 function picks(all,label){
  const on=new Set(all.map(String)),b=$('#sKeep'),say=()=>{b.textContent=on.size?label(on.size):'Escolha pelo menos um';b.disabled=!on.size}
  for(const el of dlg.querySelectorAll('.pCheck[data-k]'))el.onclick=()=>{const k=el.dataset.k,y=!on.has(k);y?on.add(k):on.delete(k);el.setAttribute('aria-pressed',String(y));say()}
  say();return on
 }

 // ---------- Ideias só minhas
 function tasteLines(){
  const l=fun().likes||[],t=Sol.taste(),m=state.moments||[],out=[]
  if(l.length)out.push('Gosta de: '+l.join(', '))
  const top=Object.entries(t).filter(x=>x[1]>=.6).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]),low=Object.entries(t).filter(x=>x[1]<=-.5).map(x=>x[0])
  if(top.length)out.push('Costuma curtir mais: '+top.join(', '));if(low.length)out.push('Curtiu menos: '+low.join(', '))
  const liked=m.filter(x=>x.r>=4).slice(-6).map(x=>x.t),bad=m.filter(x=>x.r&&x.r<=2).slice(-3).map(x=>x.t)
  if(liked.length)out.push('Momentos de que gostou: '+liked.join('; '));if(bad.length)out.push('Não gostou tanto: '+bad.join('; '))
  return out
 }
 on('solMine',()=>ready(()=>{
  const left=Sol.left()
  form('Ideias só minhas',chips('Quanto tempo?','time',[[30,'30 min'],[60,'1 h'],[120,'2 h'],[240,'Meio dia'],[600,'O dia todo']],120)+chips('Com quem?','who',[['Sozinho(a)','Só eu'],['A dois','A dois'],['Com amigos','Amigos'],['Em família, com criança','Com criança']],'Sozinho(a)')+chips('Que clima?','mood',[['Qualquer clima','Qualquer'],['Descansar','Descansar'],['Animar','Animar'],['Aprender algo','Aprender'],['Sair da rotina','Sair da rotina']],'Qualquer clima')+field('Algum detalhe? · opcional','detail','','text','maxlength="160" placeholder="Ex.: está frio e quero ficar perto do mar"'),'Ver ideias',d=>{
   const w=Sol.skyOn(day()),lines=['Tempo livre: '+time(+d.time),'Companhia: '+d.who,'Clima desejado: '+d.mood,...(left!=null?['Orçamento que resta no mês para lazer: '+money(left)]:[]),...(Sol.place()?['Cidade: '+Sol.place().name]:[]),...(w?['Tempo lá fora hoje: '+Sol.skyText(w)]:[]),'Agora são '+Sol.nowAt()+' de '+fmt(day(),{weekday:'long'}),...tasteLines()]
   const had=[...(state.solDone||[]),...(state.solIdeas||[]).map(x=>x.id)].map(i=>Sol.idea(i)?.t).filter(Boolean).slice(0,20);if(had.length)lines.push('Já fez ou já viu: '+had.join('; '))
   if(d.detail.trim())lines.push('Detalhe: '+d.detail.trim())
   working('Procurando','Juntando seu gosto, o tempo e o bolso.','','ideias',{lines,count:5},r=>{
    if(!r.ideias?.length)return nothing('Não achei boas ideias',r.aviso,()=>Desk.run('solMine'))
    const list=r.ideias.map(x=>({...x,id:'s'+uid(),rain:0,who:''}))
    if(!commit(()=>{state.solIdeas=list}))return
    Sol.fresh(+d.time);render(false)
    sheet('Ideias só suas','<div class="arriving">'+(r.aviso?line(r.aviso):'')+list.map((x,i)=>'<button type="button" class="sMine'+(i?'':' big')+'" data-act="tripIdea" data-v="'+x.id+'"><i aria-hidden="true">'+icon(Sol.art[x.tag]||'sun',i?26:54)+'</i><b>'+esc(x.t)+'</b><p>'+esc(x.why)+'</p><small>'+time(x.min)+' · '+(x.cost?'até '+money(x.cost):'grátis')+'</small></button>').join('')+LEFT(r)+'</div><p class="pFoot">Valores são estimativas. Confirme horário e preço antes de sair.</p>'+link('solMine','','Pedir outras','soft wide'))
   },()=>Desk.run('solMine'))
  })
 }))

 // ---------- Roteiro com a Sol: um rascunho por dia, e só entra a parada que a pessoa deixar.
 on('solRoute',id=>ready(()=>route(byId(id))))
 function route(p,old={}){
  const days=p?Math.min(14,Passeio.days(p.date,Sol.until(p))+1):0
  form(p?'Montar '+esc(p.name):'Montar roteiro',field('Destino','to',old.to||p?.name||'','text','required maxlength="80" placeholder="Ex.: Ouro Preto"')+(p?'':'<div class="two">'+Desk.dateField('Começa',old.date||shift(day(),14))+field('Termina','until',old.until||shift(day(),16),'date','required')+'</div><div class="two">'+field('Pessoas','people',old.people||2,'number','required min="1" max="30" inputmode="numeric"')+field('Orçamento do grupo, em reais','limit',old.limit||'','text','data-brl inputmode="decimal" maxlength="14" placeholder="Opcional"')+'</div>')+
   chips('Ritmo','pace',[['Leve','Leve'],['Equilibrado','Equilibrado'],['Cheio','Cheio']],old.pace||'Leve')+'<label>O que não pode faltar?<textarea name="wish" rows="3" maxlength="400" placeholder="Ex.: comida local, trilha curta, vou com minha mãe de 70 anos">'+esc(old.wish||'')+'</textarea></label>'+(p?'':line('Viagem de até 14 dias.')),'Montar rascunho',d=>{
   const a=p?.date||d.date,b=p?Sol.until(p):d.until,n=Passeio.days(a,b)+1,people=p?.people||+d.people,limit=p?p.limit:(amountOf(d.limit)||0)
   if(n<1)return warn('O fim não pode vir antes do começo.');if(!p&&n>14)return warn('Monte até 14 dias por vez.')
   const had=p?Sol.stops(p):[],lines=['Pessoas: '+people,'De '+a+' a '+b,...(limit&&!state.hideMoney?['Orçamento do grupo: '+money(limit)]:['Sem orçamento informado, prefira opções econômicas']),...(fun().likes?.length?['Gosta de: '+fun().likes.join(', ')]:[]),...(had.length?['Já está no roteiro, não repita e respeite os horários: '+had.slice(0,20).map(x=>x.date+' '+(x.time||'')+' '+x.name).join('; ')]:[]),...(d.wish.trim()?['Pedido: '+d.wish.trim()]:[])]
   working('Montando','Juntando o que fica perto e deixando folga.','','roteiro',{topic:d.to.trim(),days:Math.min(n,14),style:'Ritmo '+d.pace.toLowerCase(),lines},r=>{
    if(!r.dias?.some(x=>x.stops.length))return nothing('Não consegui montar',r.aviso,()=>route(p,d))
    draft(r,{p,a,b,people,limit,to:d.to.trim(),again:()=>route(p,d)})
   },()=>route(p,d))
  })
 }
 function draft(r,o){
  const keys=[],cost=()=>r.dias.reduce((s,x,i)=>s+x.stops.reduce((s,y,j)=>s+(on?.has(i+'-'+j)??true?y.cost:0),0),0);let on
  const body=r.dias.map((x,i)=>'<section class="sDay"><div class="sDayTop"><h3>Dia '+(i+1)+' · '+esc(x.t)+'</h3><small>'+fmt(shift(o.a,i),{weekday:'short',day:'numeric',month:'short'})+'</small></div>'+(x.stops.length?'':'<p class="sEmptyDay">Dia livre</p>')+x.stops.map((y,j)=>{keys.push(i+'-'+j);return tick(i+'-'+j,y.h+' · '+y.t,[time(y.min),y.place,y.cost?money(y.cost):'',y.tip].filter(Boolean).join(' · '))}).join('')+'</section>').join('')
  sheet('Rascunho','<div class="arriving">'+hero(o.to,'',r.aviso||'Tire o que não combina. Depois você ajusta horários e lugares.')+(r.avisos?.length?'<div class="pWarn">'+r.avisos.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>':'')+body+(r.conferir?.length?'<section><h3>Confira antes de ir</h3><ol class="sSteps">'+r.conferir.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></section>':'')+LEFT(r)+'</div><div class="entrySave"><button type="button" class="primary wide" id="sKeep"></button></div><button type="button" class="link wide" id="sRedo">Pedir outro</button><p class="pFoot">A Sol não vê horário de funcionamento nem preço de hoje.</p>')
  const head=dlg.querySelector('.pHero strong'),label=n=>{head.textContent=many(r.dias.length,'dia','dias')+(cost()?', cerca de '+money(cost()):'');return 'Guardar '+many(n,'parada','paradas')}
  on=picks(keys,label);label(on.size)
  $('#sRedo').onclick=o.again
  $('#sKeep').onclick=()=>{
   const id=o.p?.id||crypto.randomUUID()
   if(o.p&&!byId(id))return warn('Esse roteiro foi apagado.')
   if(!commit(()=>{
    let p=byId(id);if(!p){p={id,name:o.to.slice(0,46),date:o.a,until:o.b>o.a?o.b:undefined,people:o.people,limit:o.limit,style:'cidade'};(state.outings??=[]).push(p)}
    p.themes=r.dias.map(x=>x.t)
    const had=new Set((p.check||[]).map(c=>plain(c.t)));p.check=[...(p.check||[]),...(r.conferir||[]).filter(t=>!had.has(plain(t))).map(t=>({t,done:false}))].slice(0,12)
    r.dias.forEach((x,i)=>x.stops.forEach((y,j)=>{if(on.has(i+'-'+j))state.tasks.push({name:y.t,date:shift(o.a,i),time:y.h,duration:y.min,place:y.place,cost:y.cost,note:y.tip||undefined,agent:5,trip:id,done:false})}))
   }))return
   render(false);if(!o.p&&Desk.index!==5)Desk.open(5,'pushState',day(),1);Sol.open(id);note('Roteiro guardado')
  }
 }

 // ---------- Ler a conta: cada um toca no que consumiu. Serviço e desconto seguem a mesma proporção.
 on('solReceipt',id=>ready(()=>receipt(byId(id))))
 const receipt=(p,shots=[],old='')=>photos({title:'Ler a conta',hint:'A conta inteira, reta e com boa luz. Conta comprida pode ir em partes.',cta:icon('spark',18)+'Ler itens',max:3,shots,
  extra:p?'':'<label>Com quem, além de você?<input name="people" required maxlength="300" autocomplete="off" placeholder="Ana, Bia, Caio" value="'+esc(old)+'"></label><div class="pPick">'+SolGrupo.friends().slice(0,8).map(n=>'<button type="button" class="chip" data-friend="'+esc(n)+'" aria-pressed="false">'+esc(n)+'</button>').join('')+'</div>',
  after:()=>{for(const b of dlg.querySelectorAll('[data-friend]'))b.onclick=()=>{const i=$('[name=people]'),l=i.value.split(',').map(s=>s.trim()).filter(Boolean),k=l.findIndex(n=>plain(n)===plain(b.dataset.friend));k<0?l.push(b.dataset.friend):l.splice(k,1);i.value=l.join(', ');b.setAttribute('aria-pressed',String(k<0))}},
  then:(s,d)=>{
   const me=state.name||'Você',members=p?SolGrupo.names(p):[me,...new Map((d.people||'').split(/[,;]+/).map(x=>x.trim().slice(0,22)).filter(x=>x&&plain(x)!==plain(me)).map(x=>[plain(x),x])).values()]
   if(members.length<2)return p?warn('Coloque mais alguém em Pessoas antes de dividir.'):warn('Escreva o nome de pelo menos uma pessoa.')
   const back=()=>receipt(p,s,d.people)
   working('Lendo a conta','Separando item por item.',s[0],'conta',{images:s},r=>r.items?.length?assign(r,p,members,back):nothing('Não consegui ler',r.aviso,back),back)
  }})
 function assign(r,p,members,back){
  const items=r.items.map(x=>({...x,who:new Set()})),n=members.length,tags=members.map((m,i)=>members.some((o,j)=>j!==i&&plain(o)[0]===plain(m)[0])?m.slice(0,2):m[0].toUpperCase());let service=r.service>0,active=0
  const extra=()=>(service?r.service:0)-r.off,total=()=>Math.max(0,items.reduce((a,x)=>a+x.v,0)+extra()),parts=()=>Passeio.byItems(items.map(x=>({v:x.v,who:[...x.who]})),total(),n)
  sheet('Quem consumiu?','<div class="arriving"><p class="pHint">Escolha uma pessoa e toque nos itens dela. Item sem ninguém é dividido por todos.</p>'+(r.diff&&Math.abs(r.diff)>1||r.aviso?'<div class="pWarn"><p>'+esc(r.aviso||'Os itens lidos somam '+money(r.total-r.diff)+' e a conta diz '+money(r.total)+'. Toque no valor para corrigir.')+'</p></div>':'')+
   '<div class="sWho" role="group" aria-label="Pessoas">'+members.map((m,i)=>'<button type="button" data-p="'+i+'" aria-pressed="'+(i===0)+'"><i>'+esc(tags[i])+'</i><b>'+esc(i?m.split(' ')[0]:'Eu')+'</b><small></small></button>').join('')+'</div>'+
   '<div class="sItems">'+items.map((x,i)=>'<div class="sItem" data-i="'+i+'"><button type="button" class="sTake"><b>'+esc(x.n)+'</b><small>'+(x.q>1?localNum(x.q)+' un.':'')+'</small><span class="sWhoOf"></span></button><button type="button" class="sVal" aria-label="Corrigir valor de '+esc(x.n)+'">'+money(x.v)+'</button></div>').join('')+'</div>'+
   (r.service?'<label class="toggle"><input type="checkbox" id="sServ" checked> Incluir serviço, '+money(r.service)+'</label>':'')+(r.off?line('Desconto de '+money(r.off)+' já entra na conta.'):'')+LEFT(r)+'</div><div class="sSum"><small>Total</small><strong></strong></div>'+(p?chips('Quem pagou?','from',members.map((m,i)=>[i,i?m:'Eu']),0):chips('Quem pagou?','from',members.map((m,i)=>[i,i?m:'Eu']),0))+'<div class="entrySave"><button type="button" class="primary wide" id="sKeep">Guardar divisão</button></div>')
  const draw=()=>{
   const s=parts();dlg.querySelectorAll('.sWho button').forEach((b,i)=>{b.querySelector('small').textContent=money(s[i]);b.setAttribute('aria-pressed',String(i===active))})
   dlg.querySelectorAll('.sItem').forEach((el,i)=>{const w=[...items[i].who].sort((a,b)=>a-b);el.classList.toggle('mine',w.includes(active));el.querySelector('.sTake').setAttribute('aria-pressed',String(w.includes(active)));el.querySelector('.sWhoOf').innerHTML=w.length?w.map(k=>'<i>'+esc(tags[k])+'</i>').join(''):'<em>todos</em>'})
   dlg.querySelector('.sSum strong').textContent=money(total())
  };draw()
  for(const b of dlg.querySelectorAll('.sWho button'))b.onclick=()=>{active=+b.dataset.p;draw()}
  for(const el of dlg.querySelectorAll('.sItem')){
   const i=+el.dataset.i
   el.querySelector('.sTake').onclick=()=>{const w=items[i].who;w.has(active)?w.delete(active):w.add(active);draw()}
   el.querySelector('.sVal').onclick=e=>{
    const b=e.currentTarget,box=document.createElement('input');box.className='sValIn';box.inputMode='decimal';box.maxLength=12;box.setAttribute('aria-label','Valor de '+items[i].n);box.value=(items[i].v/100).toFixed(2).replace('.',',');b.replaceWith(box);box.focus();box.select()
    box.onblur=()=>{const v=amountOf(box.value);if(v)items[i].v=v;b.textContent=money(items[i].v);box.replaceWith(b);draw()};box.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();box.blur()}}
   }
  }
  if($('#sServ'))$('#sServ').onchange=e=>{service=e.target.checked;draw()}
  $('#sKeep').onclick=()=>{
   if(!total())return warn('Confira os valores.')
   const id=p?.id||crypto.randomUUID(),s=parts(),from=+(dlg.querySelector('[name=from]:checked')?.value||0),name=(r.place||'Conta dividida').slice(0,46),date=r.date&&r.date<=day()?r.date:day()
   if(p&&!byId(id))return warn('Esse grupo foi apagado.')
   if(p&&byId(id).people!==n)return warn('As pessoas do grupo mudaram. Leia a conta de novo.')
   if(!commit(()=>{
    let g=byId(id);if(!g){g={id,standalone:true,name,limit:0,date,members,people:n,expenses:[]};(state.outings??=[]).push(g)}
    g.members??=members;(g.expenses??=[]).push({id:uid(),name,date,amount:total(),from,mode:'valor',parts:s,items:items.slice(0,40).map(x=>({n:x.n,v:x.v,w:[...x.who]}))})
   }))return
   render(false);if(!p&&Desk.index===5&&Desk.tab!==2)Desk.select(2);SolGrupo.open(id);note('Conta dividida')
  }
 }

 // ---------- Ler reserva
 on('solBooking',id=>ready(()=>booking(id)))
 function booking(id,before=''){
  form('Ler reserva','<button type="button" class="pDrop" id="sShot">'+icon('camera',34)+'<b>Foto ou print</b><small>Passagem, hotel, ingresso</small></button><label>Ou cole o e-mail<textarea name="text" rows="5" maxlength="12000">'+esc(before)+'</textarea></label>'+line('Tape nome completo, documento e código de barras antes de enviar.'),'Ler',d=>{if(d.text.trim().length<15)return warn('Cole o texto ou envie uma foto.');run({text:d.text},'')})
  $('#sShot').onclick=()=>photos({title:'Foto da reserva',hint:'Mostre data, horário, lugar e código.',cta:'Ler reserva',then:s=>run({images:s},s[0])})
  const run=(body,look)=>working('Lendo','Procurando data, lugar e código.',look,'reserva',body,r=>{
   if(!r.itens?.length)return nothing('Não achei a reserva',r.aviso,()=>booking(id,body.text))
   sheet('Confira','<div class="arriving">'+hero('Encontrei',many(r.itens.length,'reserva','reservas'),'Compare com o original antes de guardar.')+(r.aviso?'<div class="pWarn"><p>'+esc(r.aviso)+'</p></div>':'')+r.itens.map((b,i)=>tick(i,b.t,[b.date?fmt(b.date,{weekday:'short',day:'numeric',month:'short'})+(b.h?' às '+b.h:''):'sem data',b.place,b.code?'código '+b.code:'',b.v?money(b.v):'',b.note].filter(Boolean).join(' · '))).join('')+'<label class="toggle"><input type="checkbox" id="sAgenda" checked> Colocar na agenda</label>'+LEFT(r)+'</div><div class="entrySave"><button type="button" class="primary wide" id="sKeep"></button></div>')
   const on=picks(r.itens.keys().toArray?r.itens.keys().toArray():[...r.itens.keys()],n=>'Guardar '+many(n,'reserva','reservas'))
   $('#sKeep').onclick=()=>{if(!byId(id))return warn('Esse roteiro foi apagado.');if(Sol.addBooks(id,r.itens.filter((_,i)=>on.has(String(i))),$('#sAgenda').checked)){render(false);Desk.run('booksOpen',id);note('Reservas guardadas')}}
  },()=>booking(id,body.text))
 }

 // ---------- Listas: quero, curtindo e já foi
 const SHELF=[['filme','Filmes','play'],['serie','Séries','stack'],['livro','Livros','book'],['jogo','Jogos','dice'],['lugar','Lugares','pin'],['musica','Música','music'],['outro','Outros','heart']],ONE={filme:'Filme',serie:'Série',livro:'Livro',jogo:'Jogo',lugar:'Lugar',musica:'Música',outro:'Outro'}
 const TAG={filme:'Filmes e séries',serie:'Filmes e séries',livro:'Leitura',jogo:'Jogos',lugar:'Viagens',musica:'Música'}
 const ST=[['quero','Quero'],['indo','Curtindo'],['feito','Já foi']],items=()=>state.shelf||[],find=id=>items().find(x=>x.id===id),same=(a,b)=>plain(a)===plain(b)
 let kind='',st='quero'
 const stars=n=>'<span class="sStars" aria-label="'+n+' de 5">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=n?'on':'')+'">★</i>').join('')+'</span>'
 const HUE={filme:'#8054ed',serie:'#2464fa',livro:'#ec3981',jogo:'#00b68c',lugar:'#ffa916',musica:'#e5573f',outro:'#7b7b86'}
 const cover=(x,big)=>'<i class="sCover'+(big?' big':'')+'" style="--h:'+HUE[x.kind]+'" aria-hidden="true">'+icon(SHELF.find(s=>s[0]===x.kind)?.[2]||'heart',big?44:22)+'</i>'
 const sub=x=>[ONE[x.kind],x.y||'',x.by,x.min?time(x.min):'',x.st==='indo'&&x.at?x.at:''].filter(Boolean).join(' · ')
 function page(){
  const l=items(),kinds=SHELF.filter(([k])=>l.some(x=>x.kind===k)),doing=l.filter(x=>x.st==='indo'&&(!kind||x.kind===kind)),list=l.filter(x=>x.st===st&&(!kind||x.kind===kind)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
  if(!l.length)return '<section class="workPanel pEmpty"><i class="sCovers" aria-hidden="true">'+['filme','livro','jogo'].map(k=>cover({kind:k},1)).join('')+'</i><h2>Nunca mais “o que a gente vê?”</h2><p>Guarde o que indicarem. Quando sobrar tempo, eu escolho por você.</p>'+link('shelfNew','',icon('plus',18)+'Guardar o primeiro')+Desk.buttons(link('solImport','',icon('camera',17)+'Ler um print','soft'),link('solRecs','',icon('spark',17)+'Me indique','soft'))+'</section>'
  return '<section class="workPanel pNow"><div><small>'+(l.filter(x=>x.st==='quero').length?many(l.filter(x=>x.st==='quero').length,'coisa esperando','coisas esperando'):'Lista em dia')+'</small><h2>O que vai ser hoje?</h2><p>Eu escolho uma da sua lista que cabe no seu tempo.</p></div><i class="sCovers" aria-hidden="true">'+(l.filter(x=>x.st==='quero').slice(0,3).map(x=>cover(x)).join('')||cover({kind:'filme'}))+'</i>'+link('pickNow','',icon('dice',18)+'Escolha por mim')+'</section>'+
   (doing.length?panel('Curtindo agora',doing.map(x=>'<div class="sNowRow">'+cover(x)+'<button type="button" data-act="shelfOpen" data-v="'+x.id+'"><b>'+esc(x.t)+'</b><small>'+esc(x.at||ONE[x.kind])+'</small></button>'+(x.kind==='serie'?link('shelfNext',x.id,'+1','soft sPlus'):link('shelfEnd',x.id,'Terminei','soft'))+'</div>').join('')):'')+
   '<section class="workPanel"><div class="workTitle"><h2>Minha lista</h2>'+link('shelfNew','',icon('plus',17)+'Guardar','link')+'</div><div class="sPills" role="group" aria-label="Tipo">'+[['','Tudo'],...kinds.map(([k,t])=>[k,t])].map(([k,t])=>'<button type="button" data-act="shelfKind" data-v="'+k+'" aria-pressed="'+(k===kind)+'">'+t+'</button>').join('')+'</div><div class="sSeg" role="group" aria-label="Situação">'+ST.map(([k,t])=>'<button type="button" data-act="shelfSt" data-v="'+k+'" aria-pressed="'+(k===st)+'">'+t+' <small>'+l.filter(x=>x.st===k&&(!kind||x.kind===kind)).length+'</small></button>').join('')+'</div>'+
   (list.slice(0,60).map(x=>'<button type="button" class="sShelf" data-act="shelfOpen" data-v="'+x.id+'">'+cover(x)+'<span><b>'+esc(x.t)+'</b><small>'+esc(sub(x)||'')+'</small></span>'+(x.r?stars(x.r):icon('right',16))+'</button>').join('')||line(st==='quero'?'Nada esperando aqui.':st==='indo'?'Nada em andamento.':'O que você terminar aparece aqui, com sua nota.'))+'</section>'+
   panel('Mais para a lista',Desk.buttons(link('solRecs','',icon('spark',17)+'Me indique','soft'),link('solImport','',icon('camera',17)+'Ler um print','soft'))+link('shelfCsv','','Exportar lista','link'))
 }
 const keepScroll=fn=>{const pos=main.querySelectorAll('.sPills')[0]?.scrollLeft||0;const f=document.activeElement?.dataset;fn();render(false);if(f?.act)main.querySelector('[data-act="'+f.act+'"][data-v="'+f.v+'"]')?.focus({preventScroll:true});const p=main.querySelector('.sPills');if(p)p.scrollLeft=pos}
 on('shelfKind',v=>keepScroll(()=>{kind=v}));on('shelfSt',v=>keepScroll(()=>{st=v}))
 on('shelfCsv',()=>{const q=s=>'"'+String(s??'').replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"',csv='\uFEFF'+[['Título','Tipo','Situação','Nota','Comentário','Ano','Autor','Data'],...items().map(x=>[x.t,ONE[x.kind],ST.find(s=>s[0]===x.st)?.[1],x.r||'',x.note,x.y||'',x.by,x.date])].map(r=>r.map(q).join(';')).join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='listas-unyo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);note('Arquivo criado')})
 const FULL='Sua lista chegou a 1.500 itens. Apague alguns para guardar novos.'
 function add(list){
  const out=[];state.shelf??=[]
  for(const x of list){const t=String(x.t).trim().slice(0,90);if(!t||state.shelf.length>=1500||state.shelf.some(y=>y.kind===x.kind&&same(y.t,t)))continue;const y={id:uid(),t,kind:ONE[x.kind]?x.kind:'outro',st:x.st||'quero',date:day(),...(x.note?{note:String(x.note).slice(0,200)}:{}),...(x.y?{y:x.y}:{}),...(x.by?{by:String(x.by).slice(0,60)}:{}),...(x.min?{min:x.min}:{}),...(x.r?{r:x.r}:{})};state.shelf.push(y);out.push(y)}
  return out
 }
 on('shelfNew',v=>{
  form('Guardar na lista',field('Nome','name',v||'','text','required maxlength="90" placeholder="Ex.: O Auto da Compadecida"')+chips('É o quê?','kind',SHELF.map(s=>[s[0],ONE[s[0]]]),kind||'filme')+chips('Onde está?','st',ST,'quero')+field('Quem indicou, ou por quê · opcional','note','','text','maxlength="200"')+'<div id="sFound" aria-live="polite"></div>','Guardar',d=>{
   if(items().length>=1500)return warn(FULL)
   let made;if(!commit(()=>{made=add([{t:d.name,kind:d.kind,st:d.st,note:d.note.trim(),...(pick&&same(pick.t,d.name)?pick:{})}])}))return
   if(!made.length)return warn('Você já tem esse na lista.')
   dlg.close();st=d.st;render(false);note('Guardado na lista')
  })
  let pick=null;const b=document.createElement('button');b.type='button';b.className='link wide';b.innerHTML=icon('search',17)+'Completar com ano e autor';$('#sFound').before(b)
  b.onclick=async()=>{
   const f=dlg.querySelector('form'),q=f.elements.name.value.trim(),k=f.elements.kind.value,box=$('#sFound');if(q.length<2)return warn('Escreva o nome primeiro.')
   b.disabled=true;box.innerHTML=line('Procurando…')
   try{const l=await wiki(q,k);if(!box.isConnected)return
    box.innerHTML=l.length?l.map((x,i)=>'<button type="button" class="pSub" data-i="'+i+'" style="--c:'+HUE[k]+'"><span><b>'+esc(x.t)+'</b><small>'+esc(x.d)+'</small></span>'+icon('plus',17)+'</button>').join('')+'<p class="pFoot">Dados da Wikidata, de domínio público.</p>':line('Não achei. Pode guardar só com o nome.')
    for(const el of box.querySelectorAll('[data-i]'))el.onclick=async()=>{const x=l[el.dataset.i];el.disabled=true;pick={t:x.t,...await details(x.q,x.d).catch(()=>({}))};if(!box.isConnected)return;f.elements.name.value=x.t;box.innerHTML='<p class="sTaken">'+icon('check',16)+esc([x.t,pick.y,pick.by,pick.min?time(pick.min):''].filter(Boolean).join(' · '))+'</p>'}
   }catch{if(box.isConnected)box.innerHTML=line('A busca não respondeu. Pode guardar só com o nome.')}
   finally{b.disabled=false}
  }
 })
 // Wikidata é aberta e sem chave. Só o título digitado sai, e só quando a pessoa pede.
 const WIKI='https://www.wikidata.org/w/api.php?format=json&origin=*&',wget=async q=>{const r=await fetch(WIKI+q,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});if(!r.ok)throw r.status;return r.json()}
 const LIKE={filme:/film|longa|curta|document[aá]rio/i,serie:/s[ée]rie|series|novela|anime|miniss/i,livro:/livro|romance|novel|book|obra|conto|poem|manga|mang[aá]|quadrinho/i,jogo:/jogo|game/i,musica:/can[cç][aã]o|song|[aá]lbum|single|m[uú]sica|cantor|banda|singer|band/i,lugar:/./,outro:/./}
 async function wiki(q,k){const r=await wget('action=wbsearchentities&type=item&limit=20&language=pt&uselang=pt-br&search='+encodeURIComponent(q.slice(0,90)));return (r.search||[]).map(x=>({q:x.id,t:x.display?.label?.value||x.label||'',d:x.display?.description?.value||x.description||''})).filter(x=>x.t&&x.d&&LIKE[k].test(x.d)).slice(0,5)}
 async function details(q,d){
  const c=(await wget('action=wbgetentities&props=claims&ids='+encodeURIComponent(q))).entities?.[q]?.claims||{},first=p=>c[p]?.find(x=>x.mainsnak?.datavalue)?.mainsnak.datavalue.value,len=first('P2047'),date=first('P577')||first('P580'),who=first('P57')||first('P50')||first('P170')||first('P175')
  const out={},y=+String(date?.time||'').slice(1,5)||+(d.match(/\b(1[5-9]\d\d|20\d\d)\b/)?.[1]||0);if(y)out.y=y
  if(len?.unit?.endsWith('Q7727')&&+len.amount>0)out.min=Math.round(+len.amount)
  if(who?.id){const e=(await wget('action=wbgetentities&props=labels&languages=pt|pt-br|en&languagefallback=1&ids='+who.id)).entities?.[who.id]?.labels,n=(e?.['pt-br']||e?.pt||e?.en)?.value;if(n)out.by=n}
  return out
 }
 on('shelfOpen',id=>{
  const x=find(id);if(!x)return
  sheet(esc(x.t),'<div class="sTop1">'+cover(x,1)+'<div><small>'+esc(sub(x))+'</small>'+(x.note?'<p>'+esc(x.note)+'</p>':'')+'</div></div><div class="sSeg" role="group" aria-label="Situação">'+ST.map(([k,t])=>'<button type="button" data-s="'+k+'" aria-pressed="'+(k===x.st)+'">'+t+'</button>').join('')+'</div>'+
   '<fieldset class="sRate"><legend>Sua nota</legend>'+[1,2,3,4,5].map(n=>'<button type="button" data-n="'+n+'" aria-pressed="'+((x.r||0)>=n)+'" aria-label="'+many(n,'estrela','estrelas')+'">★</button>').join('')+'</fieldset>'+
   '<form id="sEdit">'+(x.kind==='serie'||x.kind==='livro'||x.kind==='jogo'?field(x.kind==='serie'?'Onde parei':x.kind==='livro'?'Página ou capítulo':'Onde parei','at',x.at||'','text','maxlength="30" placeholder="'+(x.kind==='serie'?'T1 E3':'Página 120')+'"'):'')+field('O que achei','note',x.note||'','text','maxlength="200"')+'<button class="primary wide">Salvar</button></form>'+
   (x.st!=='feito'?link('shelfPlan',id,icon('date',17)+'Separar um horário','soft wide'):link('momentNew',JSON.stringify({shelf:id}),'Guardar como memória','soft wide'))+(x.kind==='lugar'?Sol.out(Sol.maps(x.t),icon('pin',17)+'Abrir no mapa','soft wide sLink'):x.kind==='filme'||x.kind==='serie'?Sol.out('https://www.justwatch.com/br/busca?q='+encodeURIComponent(x.t),icon('play',17)+'Onde assistir','soft wide sLink'):'')+link('shelfDrop',id,'Tirar da lista','danger'))
  for(const b of dlg.querySelectorAll('[data-s]'))b.onclick=()=>{if(!commit(()=>{const y=find(id);y.st=b.dataset.s;y.date=day()}))return;for(const o of dlg.querySelectorAll('[data-s]'))o.setAttribute('aria-pressed',String(o===b));render(false)}
  for(const b of dlg.querySelectorAll('[data-n]'))b.onclick=()=>{const n=+b.dataset.n,y=find(id),v=y.r===n?0:n;if(!commit(()=>{const y=find(id);if(v){y.r=v;if(y.st!=='feito'){y.st='feito';y.date=day()}}else delete y.r}))return;for(const o of dlg.querySelectorAll('[data-n]')){const yes=+o.dataset.n<=v;o.setAttribute('aria-pressed',String(yes));if(yes&&!Motion.reduced())o.animate([{transform:'scale(1)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],{duration:300,delay:(+o.dataset.n-1)*40,easing:'cubic-bezier(.3,1.5,.5,1)'})}for(const o of dlg.querySelectorAll('[data-s]'))o.setAttribute('aria-pressed',String(o.dataset.s===find(id).st));render(false)}
  $('#sEdit').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(commit(()=>{const y=find(id);for(const k of ['at','note'])if(k in d){if(d[k].trim())y[k]=d[k].trim();else delete y[k]}})){dlg.close();render(false);note('Salvo')}}
 })
 on('shelfDrop',id=>{const undo=checkpoint(['shelf']);if(commit(()=>{state.shelf=items().filter(x=>x.id!==id)})){dlg.close();render(false);note('Tirado da lista',undo)}})
 on('shelfEnd',id=>{if(!commit(()=>{const x=find(id);x.st='feito';x.date=day()}))return;render(false);Desk.run('shelfOpen',id)})
 on('shelfNext',id=>{const x=find(id),m=String(x?.at||'').match(/^(.*?)(\d+)(\D*)$/);if(!x)return;if(commit(()=>{find(id).at=m?m[1]+(+m[2]+1)+m[3]:'T1 E1'})){const b=main.querySelector('.sNowRow [data-act=shelfNext][data-v="'+id+'"]')?.closest('.sNowRow').querySelector('small');if(b){b.textContent=find(id).at;Continuity.enter(b,0,5,'sTick')}else render(false)}})
 on('shelfPlan',id=>{
  const x=find(id);if(!x)return
  const n=x.min||(x.kind==='serie'?50:x.kind==='livro'||x.kind==='musica'?45:x.kind==='lugar'?150:120),w=Sol.slot(n,new Date().getHours()>=21?shift(day(),1):day())
  form('Separar um horário','<div class="sTop1">'+cover(x)+'<div><b>'+esc(x.t)+'</b><small>Primeira folga que achei</small></div></div><div class="two">'+Desk.dateField('Dia',w.date)+field('Começa','time',w.time||'20:00','time','required')+'</div>'+field('Duração em minutos','min',n,'number','required min="10" max="720" inputmode="numeric"'),'Colocar na agenda',d=>{
   if(d.date<day())return warn('Escolha de hoje em diante.');if(Sol.mins(d.time)+ +d.min>1440)return warn('Não cabe antes da meia-noite.')
   if(Desk.modules[2].busy(d.date,d.time,+d.min))return warn('Você já tem algo nesse horário.')
   change(()=>{state.tasks.push({name:({filme:'Ver ',serie:'Ver ',livro:'Ler ',jogo:'Jogar ',musica:'Ouvir ',lugar:'Ir a '}[x.kind]||'')+x.t.slice(0,46),date:d.date,time:d.time,duration:+d.min,agent:5,shelf:id,done:false})},'Está na sua agenda')
  })
 })
 // "Escolha por mim": a fileira passa e para em uma. A escolha já está feita antes de a animação começar.
 let lastPick=''
 on('pickNow',()=>{
  const all=items().filter(x=>x.st==='quero');if(!all.length)return sheet('Sua lista está vazia','<p>Guarde alguns filmes, séries, livros ou lugares e eu escolho por você.</p>'+link('shelfNew','',icon('plus',18)+'Guardar o primeiro','primary wide')+link('solRecs','',icon('spark',17)+'Me indique','soft wide'))
  const kinds=SHELF.filter(([k])=>all.some(x=>x.kind===k));let k=kinds.some(s=>s[0]===kind)?kind:'',lim=0
  const spin=()=>{
   const l=all.filter(x=>(!k||x.kind===k)&&(!lim||!x.min||x.min<=lim)),box=$('#sReel');if(!l.length){box.innerHTML='<p class="pHint">Nada da lista cabe nesse tempo.</p>';$('#sPickGo').hidden=true;return}
   const pool=l.length>1?l.filter(x=>x.id!==lastPick):l,x=pool[Math.floor(Math.random()*pool.length)];lastPick=x.id
   const reel=Motion.reduced()?[x]:[...Array.from({length:7},(_,i)=>l[(i*3+1)%l.length]),x]
   box.innerHTML='<div class="sReel"><div>'+reel.map(y=>'<figure>'+cover(y,1)+'</figure>').join('')+'</div></div><div class="sPicked"><small>'+esc(ONE[x.kind])+'</small><b>'+esc(x.t)+'</b><p>'+esc([x.y,x.by,x.min?time(x.min):'',x.note].filter(Boolean).join(' · '))+'</p></div>'
   const strip=box.querySelector('.sReel>div');if(reel.length>1)strip.animate([{transform:'translateX(0)'},{transform:'translateX(-'+(reel.length-1)*100+'%)'}],{duration:900,easing:'cubic-bezier(.12,.7,.15,1)',fill:'forwards'})
   if(reel.length>1)box.querySelector('.sPicked').animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:300,delay:640,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});$('#sPickGo').hidden=false;$('#sPickGo').onclick=()=>{if(commit(()=>{const y=find(x.id);y.st='indo';y.date=day()})){dlg.close();st='indo';render(false);note('Boa escolha. Está em Curtindo')}};$('#sPickLater').onclick=()=>Desk.run('shelfPlan',x.id)
  }
  sheet('Hoje vai ser',(kinds.length>1?'<div class="sPills" role="group" aria-label="Tipo">'+[['','Tudo'],...kinds].map(s=>'<button type="button" data-k="'+s[0]+'" aria-pressed="'+(s[0]===k)+'">'+s[1]+'</button>').join('')+'</div>':'')+'<div class="sPills" role="group" aria-label="Quanto tempo">'+[[0,'Sem pressa'],[60,'Até 1 h'],[120,'Até 2 h']].map(([v,t])=>'<button type="button" data-l="'+v+'" aria-pressed="'+(v===0)+'">'+t+'</button>').join('')+'</div><div id="sReel" aria-live="polite"></div><button type="button" class="primary wide" id="sPickGo">Vai ser esse</button>'+Desk.buttons('<button type="button" class="soft" id="sAgain">'+icon('dice',17)+'Outro</button>','<button type="button" class="soft" id="sPickLater">Marcar horário</button>'))
  for(const b of dlg.querySelectorAll('[data-k]'))b.onclick=()=>{k=b.dataset.k;for(const o of dlg.querySelectorAll('[data-k]'))o.setAttribute('aria-pressed',String(o===b));spin()}
  for(const b of dlg.querySelectorAll('[data-l]'))b.onclick=()=>{lim=+b.dataset.l;for(const o of dlg.querySelectorAll('[data-l]'))o.setAttribute('aria-pressed',String(o===b));spin()}
  $('#sAgain').onclick=spin;spin()
 })
 on('solRecs',()=>ready(()=>{
  form('Me indique',chips('O quê?','kind',SHELF.slice(0,4).concat([SHELF[5]]).map(s=>[s[0],s[1]]),['filme','serie','livro','jogo','musica'].includes(kind)?kind:'filme')+field('Com que cara? · opcional','mood','','text','maxlength="100" placeholder="Ex.: leve, nacional, para ver com a família"')+line('Uso as notas que você deu. Quanto mais notas, melhor.'),'Indicar',d=>{
   const l=items().filter(x=>x.kind===d.kind),lines=[...l.filter(x=>x.r>=4).slice(-15).map(x=>'Gostou: '+x.t+' ('+x.r+' de 5)'),...l.filter(x=>x.r&&x.r<=2).slice(-8).map(x=>'Não gostou: '+x.t),...(l.length?['Já está na lista: '+l.slice(-40).map(x=>x.t).join('; ').slice(0,280)]:[]),...(d.mood.trim()?['Quer algo: '+d.mood.trim()]:[]),...(fun().likes?.length?['Gosta de: '+fun().likes.join(', ')]:[])]
   working('Procurando','Ligando o que você gostou com o que falta ver.','','recomendar',{topic:SHELF.find(s=>s[0]===d.kind)[1],lines,count:5},r=>{
    const list=(r.itens||[]).filter(x=>!l.some(y=>same(y.t,x.t)));if(!list.length)return nothing('Não achei boas indicações',r.aviso,()=>Desk.run('solRecs'))
    sheet('Indicações','<div class="arriving">'+list.map((x,i)=>'<div class="sRec">'+cover({kind:d.kind})+'<div><b>'+esc(x.t)+'</b><small>'+esc([x.y||'',x.by,x.min?time(x.min):''].filter(Boolean).join(' · '))+'</small><p>'+esc(x.why)+'</p></div><button type="button" class="soft" data-i="'+i+'" aria-label="Guardar '+esc(x.t)+'">'+icon('plus',19)+'</button></div>').join('')+LEFT(r)+'</div><p class="pFoot">Indicado por IA. Ano e autor podem ter erro.</p>'+link('solRecs','','Pedir outras','soft wide'))
    for(const b of dlg.querySelectorAll('[data-i]'))b.onclick=()=>{const x=list[+b.dataset.i];if(items().length>=1500)return warn(FULL);if(commit(()=>add([{...x,kind:d.kind,note:x.why}]))){b.innerHTML=icon('check',19);b.disabled=true;b.classList.add('got');render(false)}}
   },()=>Desk.run('solRecs'))
  })
 }))
 on('solImport',()=>ready(()=>bring()))
 function bring(before=''){
  form('Trazer indicações','<button type="button" class="pDrop" id="sShot">'+icon('camera',34)+'<b>Print ou foto</b><small>Conversa, lista, legenda</small></button><label>Ou cole<textarea name="text" rows="5" maxlength="12000" placeholder="Os filmes que o pessoal indicou no grupo">'+esc(before)+'</textarea></label>','Separar',d=>{if(d.text.trim().length<4)return warn('Cole o texto ou envie um print.');run({text:d.text},'')})
  $('#sShot').onclick=()=>photos({title:'Print da lista',hint:'Nomes de outras pessoas não são guardados.',cta:'Separar',then:s=>run({images:s},s[0])})
  const run=(body,look)=>working('Lendo','Separando filmes, livros e lugares.',look,'lista',body,r=>{
   const l=(r.itens||[]).filter(x=>!items().some(y=>y.kind===x.kind&&same(y.t,x.t)));if(!l.length)return nothing(r.itens?.length?'Você já tem todos':'Não achei indicações',r.aviso,()=>bring(body.text))
   sheet('Confira','<div class="arriving">'+hero('Encontrei',many(l.length,'indicação','indicações'),'Toque para tirar o que não quiser.')+l.map((x,i)=>tick(i,x.t,[ONE[x.kind],x.note].filter(Boolean).join(' · '))).join('')+LEFT(r)+'</div><div class="entrySave"><button type="button" class="primary wide" id="sKeep"></button></div>')
   const on=picks([...l.keys()],n=>'Guardar '+n+' na lista')
   $('#sKeep').onclick=()=>{let made;if(items().length+on.size>1500)return warn(FULL);if(commit(()=>{made=add(l.filter((_,i)=>on.has(String(i))))})){dlg.close();st='quero';kind='';Desk.index===5&&Desk.tab!==3?Desk.select(3):render(false);note(many(made.length,'item guardado','itens guardados'))}}
  },()=>bring(body.text))
 }

 // ---------- Memórias: uma frase, uma nota e, se quiser, uma foto que fica só neste aparelho.
 const moments0=()=>state.moments||[],moment=id=>moments0().find(m=>m.id===id)
 let base;const shop=()=>base??=new Promise((ok,no)=>{const r=indexedDB.open('unyo-momentos',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onerror=()=>{base=null;no(r.error)};r.onsuccess=()=>ok(r.result)})
 const box=async(op,mode='readonly')=>{const db=await shop();return new Promise((ok,no)=>{const t=db.transaction('fotos',mode),q=op(t.objectStore('fotos'));t.oncomplete=()=>ok(q?.result);t.onabort=t.onerror=()=>no(t.error)})}
 const keyOf=id=>(user?'account-'+user.id:'guest')+':'+id
 const Photos={get:id=>box(s=>s.get(keyOf(id))).catch(()=>null),put:(id,b)=>box(s=>s.put(b,keyOf(id)),'readwrite'),drop:id=>box(s=>s.delete(keyOf(id)),'readwrite').catch(()=>{}),
  clear:who=>window.indexedDB?box(s=>s.delete(IDBKeyRange.bound(who+':',who+':\uffff')),'readwrite').catch(()=>{}):null}
 const urls=new Map()
 async function paint(root){for(const el of root.querySelectorAll('[data-photo]')){const id=el.dataset.photo;if(!urls.has(keyOf(id))){const b=await Photos.get(id);if(!b){el.classList.add('gone');continue}urls.set(keyOf(id),URL.createObjectURL(b))}if(el.isConnected){el.style.backgroundImage='url("'+urls.get(keyOf(id))+'")';el.classList.add('ready')}}}
 const FACES=['','Não foi bom','Mais ou menos','Foi bom','Muito bom','Inesquecível']
 const back=(m,n=day())=>{const d=Passeio.days(m.date,n),y=+n.slice(0,4)-+m.date.slice(0,4);return y>0&&m.date.slice(5)===n.slice(5)?'Há '+many(y,'ano','anos'):d===30?'Há um mês':d===182?'Há seis meses':''}
 function moments(){
  requestAnimationFrame(()=>paint(main))
  const l=moments0().slice().sort((a,b)=>b.date.localeCompare(a.date)),again=l.find(m=>back(m)),year=l.filter(m=>m.date.slice(0,4)===day().slice(0,4)),table='<section class="workPanel pSlim"><button type="button" class="pAdd" data-act="solTable" data-v="">'+icon('chat',22)+'<span><b>Jogos de mesa</b><small>Conversa, mímica e quiz para a turma</small></span>'+icon('right',18)+'</button></section>'
  if(!l.length)return '<section class="workPanel pEmpty"><i class="sPolaroid" aria-hidden="true"><u>'+icon('sun',40)+'</u></i><h2>O que valeu a pena?</h2><p>Uma frase por momento bom. Um dia eu trago de volta, e costuma ser melhor do que a gente espera.</p>'+link('momentNew','',icon('plus',18)+'Guardar o primeiro')+'</section>'+table
  return (again?'<section class="workPanel sBack"><small>'+back(again)+'</small>'+card(again)+'</section>':'')+
   '<section class="workPanel pNow"><div><small>'+(year.length?'Em '+day().slice(0,4):'Sua coleção')+'</small><h2>'+many((year.length?year:l).length,'momento guardado','momentos guardados')+'</h2><p>'+(l.length>=5?'Já dá para contar a sua história.':'Com cinco, eu monto sua retrospectiva.')+'</p></div><i class="sPolaroid small" aria-hidden="true"><u>'+icon('sun',26)+'</u></i>'+link('momentNew','',icon('plus',18)+'Guardar um momento')+(l.length>=5?link('solRetro','',icon('spark',17)+'Ver retrospectiva','soft'):'')+'</section>'+
   wall(l.slice(0,40))+(l.length>40?link('momentAll','','Ver todos os '+l.length,'soft wide'):'')+table
 }
 const card=m=>'<button type="button" class="sMoment" data-act="momentOpen" data-v="'+m.id+'">'+(m.photo?'<i class="sPhoto" data-photo="'+m.id+'"></i>':'')+'<span><small>'+fmt(m.date,{day:'numeric',month:'short',year:m.date.slice(0,4)===day().slice(0,4)?undefined:'numeric'})+(m.who?' · '+esc(m.who):'')+'</small><b>'+esc(m.t)+'</b>'+(m.best?'<p>'+esc(m.best)+'</p>':'')+(m.r?stars(m.r):'')+'</span></button>'
 // Duas colunas que se completam, na ordem em que se lê.
 const wall=l=>'<div class="sWall"><div>'+l.filter((_,i)=>i%2===0).map(card).join('')+'</div><div>'+l.filter((_,i)=>i%2).map(card).join('')+'</div></div>'
 on('momentAll',()=>{sheet('Todos os momentos',wall(moments0().slice().sort((a,b)=>b.date.localeCompare(a.date))));paint(dlg)})
 on('momentOpen',id=>{const m=moment(id);if(!m)return;sheet(esc(m.t),(m.photo?'<i class="sPhoto big" data-photo="'+id+'"></i>':'')+'<div class="sMemo"><small>'+fmt(m.date,{dateStyle:'long'})+(m.who?' · '+esc(m.who):'')+'</small>'+(m.best?'<p>'+esc(m.best)+'</p>':'')+(m.r?'<div>'+stars(m.r)+' '+FACES[m.r]+'</div>':'')+'</div>'+link('momentNew',JSON.stringify({id}),'Editar','soft wide')+link('momentDrop',id,'Apagar momento','danger'));paint(dlg)})
 on('momentDrop',id=>Gestos.ask('Apagar este momento?','O texto e a foto somem. Não dá para desfazer.','Apagar',()=>{if(commit(()=>{state.moments=moments0().filter(m=>m.id!==id)})){Photos.drop(id);urls.delete(keyOf(id));render(false);note('Momento apagado')}}))
 on('momentNew',v=>{
  let o={};try{o=JSON.parse(v||'{}')}catch{}
  const m=moment(o.id),p=byId(o.trip),x=find(o.shelf),id=m?.id||uid();let r=m?.r||x?.r||0,photo=null,drop=false
  const idea=p?.idea!=null&&Sol.idea(p.idea),tag=m?.tag||p?.tag||idea?.tag||TAG[x?.kind]||'',who=m?.who||(p?.members||[]).slice(1,6).join(', ')
  form(m?'Editar momento':'Guardar momento',field('O que foi?','name',m?.t||p?.name||x?.t||'','text','required maxlength="60" placeholder="Ex.: Pôr do sol no Arpoador"')+'<fieldset class="sRate"><legend>Como foi?</legend>'+[1,2,3,4,5].map(n=>'<button type="button" data-n="'+n+'" aria-pressed="'+(r>=n)+'" aria-label="'+FACES[n]+'">★</button>').join('')+'<small>'+(FACES[r]||'Toque para dar uma nota')+'</small></fieldset><label>Qual foi a melhor parte?<textarea name="best" rows="3" maxlength="400" placeholder="Uma frase já basta">'+esc(m?.best||'')+'</textarea></label><div class="two">'+field('Dia','date',m?.date||(p?Sol.until(p):day()),'date','required max="'+day()+'"')+field('Com quem?','who',who,'text','maxlength="60"')+'</div><input hidden type="file" accept="image/*" id="sPic"><button type="button" class="pDrop small" id="sAddPic">'+icon('camera',28)+'<b>'+(m?.photo?'Trocar foto':'Pôr uma foto')+'</b><small>Fica só neste aparelho</small></button>'+(m?.photo?'<button type="button" class="link wide" id="sNoPic">Tirar foto</button>':''),'Guardar',async d=>{
   if(d.date>day())return warn('Escolha até hoje.')
   if(moments0().length>=2000&&!m)return warn('Você chegou a 2.000 momentos. Apague alguns para guardar novos.')
   if(photo)try{await Photos.put(id,photo);const k=keyOf(id);if(urls.has(k))URL.revokeObjectURL(urls.get(k));urls.delete(k)}catch{photo=null;warn('A foto não coube neste aparelho. Guardei o resto.')}
   if(drop&&!photo){Photos.drop(id);urls.delete(keyOf(id))}
   if(!commit(()=>{
    const y={id,t:d.name.trim(),date:d.date,...(r?{r}:{}),...(d.best.trim()?{best:d.best.trim()}:{}),...(d.who.trim()?{who:d.who.trim()}:{}),...(tag?{tag}:{}),...(p||m?.trip?{trip:p?.id||m.trip}:{}),...(photo||m?.photo&&!drop?{photo:1}:{})},k=moments0().findIndex(z=>z.id===id)
    state.moments??=[];if(k>=0)state.moments[k]=y;else state.moments.push(y);if(p){const q=byId(p.id);if(q)q.felt=1}
    if(x&&r){const s=find(x.id);if(s)s.r=r}
   }))return
   if(dlg.open)dlg.close();render(false);note('Momento guardado')
  })
  for(const b of dlg.querySelectorAll('.sRate [data-n]'))b.onclick=()=>{const n=+b.dataset.n;r=r===n?0:n;for(const o of dlg.querySelectorAll('.sRate [data-n]')){const y=+o.dataset.n<=r;o.setAttribute('aria-pressed',String(y));if(y&&!Motion.reduced())o.animate([{transform:'scale(1)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],{duration:300,delay:(+o.dataset.n-1)*40,easing:'cubic-bezier(.3,1.5,.5,1)'})}dlg.querySelector('.sRate small').textContent=FACES[r]||'Toque para dar uma nota'}
  const pic=$('#sPic'),b=$('#sAddPic');b.onclick=()=>pic.click()
  pic.onchange=async()=>{const f=pic.files[0];if(!f)return;try{const s=await PipaIA.shrink(f,true);photo=await (await fetch('data:image/jpeg;base64,'+s)).blob();if(b.isConnected){b.classList.add('has');b.style.backgroundImage='url("data:image/jpeg;base64,'+s+'")';b.querySelector('b').textContent='Trocar foto'}}catch{warn('Não consegui abrir essa foto. Tente outra.')}}
  if($('#sNoPic'))$('#sNoPic').onclick=e=>{drop=true;e.currentTarget.textContent='A foto sai quando você guardar'}
 })
 on('solRetro',()=>ready(()=>{
  const l=moments0().slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-40),seen=items().filter(x=>x.st==='feito'&&x.date?.slice(0,4)===day().slice(0,4))
  const lines=[...l.map(m=>m.date+': '+m.t+(m.r?', nota '+m.r+' de 5':'')+(m.best?'. Melhor parte: '+m.best:'')),...(seen.length?['Terminou no ano: '+seen.slice(-15).map(x=>x.t).join('; ')]:[]),'Passeios e viagens: '+Sol.past().length]
  working('Relembrando','Passando pelos seus momentos.','','retro',{lines},r=>{
   const top=l.filter(m=>m.photo).sort((a,b)=>(b.r||0)-(a.r||0))[0]
   sheet('Sua retrospectiva','<div class="arriving"><div class="sRetro">'+(top?'<i class="sPhoto big" data-photo="'+top.id+'"></i>':'')+'<h2>'+esc(r.titulo)+'</h2><p>'+esc(r.texto)+'</p></div>'+(r.destaques||[]).map(x=>'<div class="viviPoint"><b>'+esc(x.t)+'</b><p>'+esc(x.why)+'</p></div>').join('')+(r.proximo?'<div class="pNextUp"><small>Para repetir a sensação</small><b>'+esc(r.proximo)+'</b></div>':'')+LEFT(r)+'</div>'+btn('close',0,'Fechar','soft wide'));paint(dlg)
  },()=>Desk.run('solRetro'))
 }))

 // ---------- Mesa: cartas que funcionam sem internet, e a Sol inventa outras.
 const TABLE={
  Conversa:['Qual foi a melhor risada que você deu este ano?','Que comida te leva direto para a infância?','Se você pudesse repetir um dia, qual seria?','Qual é o seu talento mais inútil?','Que música você nunca pula?','Qual foi o presente mais estranho que já ganhou?','Se a sua vida fosse um filme, quem faria o seu papel?','O que você aprendeu tarde, mas aprendeu bem?','Que lugar perto de casa todo mundo devia conhecer?','Qual é a sua opinião polêmica sobre comida?','O que você faria com uma semana livre e sem celular?','Quem aqui daria o melhor guia de viagem? Por quê?','Que profissão você teria em um universo paralelo?','Qual foi o maior mico que hoje é engraçado?','O que te deixa de bom humor em cinco minutos?','Que filme você vê sempre como se fosse a primeira vez?','Qual é o cheiro de um dia perfeito?','Conte uma coincidência que ninguém acredita.','Que regra da casa você criaria para todo mundo?','O que você quer fazer antes do fim do ano?'],
  Casal:['Qual foi a primeira coisa que você reparou em mim?','Que dia nosso você repetiria inteiro?','O que eu faço sem perceber e você adora?','Qual viagem ainda falta para a gente?','Que música é a nossa cara?','Em que a gente melhorou como dupla?','Qual é o nosso jantar perfeito?','O que você quer que a gente faça mais?','Que história nossa você mais gosta de contar?','O que te faz sentir em casa comigo?','Qual seria o nome do nosso restaurante?','Por qual coisa pequena você quer me agradecer?'],
  'Mímica':['Gato com medo de pepino','Esperar o ônibus na chuva','Montar móvel sem manual','Fila de banco','Nadar contra a correnteza','Dançar forró','Tirar selfie em grupo','Abrir pote difícil','Passar no detector de metal','Goleiro defendendo pênalti','Comer manga sem faca','Acordar atrasado','Pescar uma bota','Levar cachorro teimoso','Trocar pneu','Cantar no chuveiro','Andar de patins','Assoprar vela teimosa','Procurar sinal de celular','Matar mosquito no escuro'],
  Quiz:[]
 }
 on('solTable',()=>{
  sheet('Jogos de mesa','<p class="pHint">Passe o celular. Uma carta por pessoa.</p><div class="pTiles">'+tile('tablePlay','Conversa','chat','Conversa','Perguntas que puxam história')+tile('tablePlay','Casal','heart','A dois','Para um jantar sem pressa')+tile('tablePlay','Mímica','team','Mímica','Sem falar, 60 segundos')+tile('tableAsk','Quiz','quiz','Quiz','A Sol cria no seu tema')+'</div>'+link('tableAsk','Conversa',icon('spark',17)+'Criar cartas de um tema','soft wide'))
 })
 on('tableAsk',type=>ready(()=>form('Cartas da Sol',chips('Que jogo?','type',[['Conversa','Conversa'],['Casal','A dois'],['Mímica','Mímica'],['Quiz','Quiz'],['Desafio','Desafio']],type)+field('Tema · opcional','theme','','text','maxlength="60" placeholder="Ex.: anos 90, futebol, Nordeste"'),'Criar 12 cartas',d=>working('Embaralhando','Escrevendo cartas novas.','','mesa',{topic:d.type,style:d.theme.trim(),count:12},r=>r.cartas?.length?play(d.type,r.cartas):nothing('Não deu certo','',()=>Desk.run('tableAsk',type)),()=>Desk.run('tableAsk',type)))))
 on('tablePlay',type=>play(type,TABLE[type].map(t=>({t}))))
 function play(type,list){
  const deck=list.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);let i=0,timer=0
  sheet(esc(type),'<div class="sDeckUp"><i></i><i></i><article></article></div><p class="sCount2"></p><button type="button" class="primary wide" id="sNext">Próxima carta</button>'+(type==='Mímica'?'<button type="button" class="soft wide" id="sClock">Contar 60 segundos</button>':''),null,'sPlay')
  const card=dlg.querySelector('article'),show=dir=>{const x=deck[i];clearInterval(timer);if($('#sClock')){$('#sClock').disabled=false;$('#sClock').textContent='Contar 60 segundos'}card.innerHTML='<p>'+esc(x.t)+'</p>'+(x.a?'<button type="button" class="soft">Ver resposta</button>':'');if(x.a)card.querySelector('button').onclick=e=>{const b=document.createElement('strong');b.textContent=x.a;e.currentTarget.replaceWith(b);Continuity.enter(b,0,6,'sAns')}
   dlg.querySelector('.sCount2').textContent=(i+1)+' de '+deck.length;$('#sNext').textContent=i+1<deck.length?'Próxima carta':'Embaralhar e recomeçar';if(dir&&!Motion.reduced())card.animate([{transform:'translate(10px,-10px) rotate(4deg)',opacity:.4},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  $('#sNext').onclick=()=>{i=(i+1)%deck.length;if(!i)deck.sort(()=>Math.random()-.5);show(1)}
  if($('#sClock'))$('#sClock').onclick=e=>{const b=e.currentTarget,end=Date.now()+60000;b.disabled=true;const tick=()=>{if(!b.isConnected)return clearInterval(timer);const s=Math.ceil((end-Date.now())/1000);b.textContent=s>0?s+' segundos':'Acabou o tempo';if(s<=0){clearInterval(timer);navigator.vibrate?.(200)}};tick();timer=setInterval(tick,250)}
  show(0)
 }

 // ---------- Conversa: o que a pessoa conta vira registro, sem gastar a IA. Na dúvida, não entende e passa adiante.
 const cap=s=>s.trim().replace(/^./,c=>c.toUpperCase()),clean=s=>cap(String(s).replace(/\s*(?:,\s*)?\b(?:hoje|ontem|agora|de novo|finalmente)\b/ig,' ').replace(/^(?:[oa]\s+)?(?:filme|s[ée]rie|livro|jogo|m[úu]sica|anime|[áa]lbum|disco)\s+(?!d[aoe]s?\s)/i,'').replace(/^["“']|["”']$/g,'').replace(/[.!,]+$/,'').replace(/\s+/g,' '))
 const typeOf=(verb,t)=>/\bserie\b|\banime\b|\bnovela\b/.test(t)?'serie':/\bfilme\b/.test(t)?'filme':/^(?:ler|li)\b/.test(verb)?'livro':/^(?:jogar|joguei|zerei|zerar)/.test(verb)?'jogo':/^(?:ouvir|escutar|ouvi|escutei)/.test(verb)?'musica':/^(?:conhecer|visitar|conheci|visitei)/.test(verb)?'lugar':'filme'
 Object.assign(CareAI.ACTIONS,{
  lista:{say:x=>x.name&&'Lista · '+x.name+'\n'+ONE[x.kind]+', '+(x.st==='feito'?'já foi'+(x.value?' · nota '+x.value+' de 5':''):'quero'),do:x=>{const had=items().find(y=>y.kind===x.kind&&same(y.t,x.name));if(had){had.st=x.st;had.date=day();if(x.value)had.r=x.value}else add([{t:x.name,kind:x.kind,st:x.st,r:x.value||0}])},open:['area',5,3]},
  racha:{say:x=>x.value>0&&x.people?.length>1&&'Dividir · '+x.name+'\n'+money(x.value)+' entre '+x.people.length+': '+x.people.join(', '),do:x=>{(state.outings??=[]).push({id:crypto.randomUUID(),standalone:true,name:x.name.slice(0,46),limit:0,date:x.date,members:x.people,people:x.people.length,expenses:[{id:uid(),name:x.name.slice(0,52),amount:x.value,from:0,date:x.date,mode:'igual',participants:x.people.map((_,i)=>i)}]})},open:['area',5,2]}
 })
 const START='^(?:(?:oi|ei|sol|juno)[, ]+)*(?:(?:hoje|ontem)[, ]+)?(?:eu )?(?:j[áa] )?',BAD=/\bnao\b|\bpreciso\b|\blembr\w*|\bminha (?:filh|irm|namorad|espos|mulher|mae|amig)|\bmeu (?:filh|irm|namorad|marid|pai|amig|chefe)|\b(?:medic\w*|remedio\w*|pressao|glicemia|peso|psicolog\w*|psiquiatr\w*|terapeut\w*|dentista|nutri\w*|fisio\w*|hospital|clinica|mamografia|ultrassom|exame\w*|consulta\w*|resultado\w*|receita\w*|bula|treino\w*|exercicio\w*|contrato\w*|saldo|extrato|fatura|boleto\w*|gasto\w*|caixa|nubank|cartao|banco|pix|salario|relatorio\w*|cliente\w*|empresa|venda\w*|reuniao|reunioes|edital|chefe|trabalho|planilha\w*|historica|email|mensagem|mensagens|whatsapp|aula\w*|prova\w*|apostila|capitulo|materia|tcc|monografia|agenda|tarefa\w*|lixo|ideias?|voce|voces|ela|ele|eles|elas|meu sono)\b/
 function read(text){
  const raw=String(text).trim().replace(/\s+/g,' '),t=plain(raw),mine=[5,6].includes(talk)||talk<0,out=[];let m
  if(raw.length>180||/\?\s*$/.test(raw)||BAD.test(t))return null
  const body=raw.replace(/[.!]+$/,'')
  // "quero ver Duna", só na conversa da Sol ou da Juno, ou quando diz que é filme, série, livro ou jogo.
  if((m=body.match(new RegExp(START+'(?:quero|queria|vou querer)\\s+(ver|assistir|ler|jogar|ouvir|escutar|conhecer|visitar)\\s+(?:a[o]?\\s+)?(.+)$','i')))){
   // Fora da conversa da Sol, precisa dizer o tipo e vir um nome próprio: "o filme Duna", "a série Dark".
   const proper=/\b(?:filme|s[ée]rie|livro|jogo|anime|disco|[áa]lbum)\s+["“']?(?:(?:[oa]s?|um|uma)\s+)?[A-ZÀ-Ú0-9]/i.test(body)&&/(?:filme|érie|erie|livro|jogo|anime|disco|lbum)\s+["“']?[A-ZÀ-Ú0-9]/.test(body),name=clean(m[2])
   if((talk===5||proper)&&!/\b(?:amanha|as \d|no cinema|sabado|domingo|segunda|terca|quarta|quinta|sexta)\b/.test(t)&&name.length>1&&name.length<=70&&!/,|;|\s(?:mas|depois|porque|com|e (?:depois|ir|comer|sair|tomar))\s/i.test(name)&&!/^(?:um|uma|algo|alguma?|o que|qualquer|meu|minha|meus|minhas|tudo|isso|mais|como|quanto|quem|onde|se)\b/i.test(name))out.push({type:'lista',name,kind:typeOf(plain(m[1]),t),st:'quero'})
  }
  else if((m=body.match(new RegExp(START+'(assisti|vi|li|zerei|joguei|ouvi|terminei de (?:ver|ler|assistir|jogar))\\s+(?:a[o]?\\s+)?(.+?)\\s*,?\\s*(?:(?:e\\s+)?(?:eu\\s+)?(?:dou|dei)\\s+)?nota\\s+(\\d(?:[.,]5)?|10)(?:\\s+de\\s+(5|10))?$','i')))){
   const n=+m[3].replace(',','.'),top=+(m[4]||(n>5?10:0)),v=top===10?n/2:n
   // Nota sem escala de 0 a 5 é ambígua: só aceita quando já diz "de 10" ou passa de 5.
   if(talk===5||/(?:filme|érie|erie|livro|jogo|anime)\s+["“']?[A-ZÀ-Ú0-9]/.test(body)){const name=clean(m[2]);if(name&&name.length<=80&&v>=.5)out.push({type:'lista',name,kind:typeOf(plain(m[1]).replace(/^terminei de /,''),t),st:'feito',value:Math.max(1,Math.min(5,Math.round(v)))})}
  }
  // "paguei 180 no jantar com Ana e Bia, divide": precisa dizer que é para dividir.
  else if(/\b(?:divid\w+|rach\w+)\b/.test(t)&&(m=body.match(new RegExp(START+'(?:paguei|gastei|divid[ae]|dividir|racha|rachar|deu)\\s+(?:r\\$\\s*)?(\\d[\\d.]*(?:,\\d{1,2})?)(?:\\s*reais)?\\s+(?:d?[oae]s?|n[oa]|num|numa|em)\\s+(.+?)\\s+(?:com|entre mim e|entre eu e)\\s+(.+?)(?:\\s*,?\\s*(?:e\\s+)?(?:quero\\s+)?(?:divid\\w+|rach\\w+)(?:\\s+(?:por igual|igual|a conta|entre n[óo]s))?)?$','i')))){
   const value=amountOf(m[1]),name=clean(m[2]),me=state.name||'Você',others=m[3].split(/\s*,\s*|\s+e\s+/).map(s=>s.trim()).filter(Boolean)
   if(value&&name&&others.length&&others.length<20&&others.every(n=>/^[A-ZÀ-Ú][\wÀ-ú'.-]{0,20}(?: [A-ZÀ-Ú][\wÀ-ú'.-]{0,12})?$/.test(n))){const people=[me];for(const n of others)if(!people.some(p=>same(p,n)))people.push(n);out.push({type:'racha',name:name.slice(0,46),value,people,date:/\bontem\b/.test(t)?shift(day(),-1):day()})}
  }
  const list=CareAI.bubbles(out.map(x=>({...x,agent:5})));return list.length?list:null
 }
 // O que a Sol sabe na conversa com IA. Nomes de amigos e valores devidos ficam de fora.
 function context(agent){
  if(!allowed()||![5,6].includes(agent))return []
  const out=[...tasteLines()],n=Sol.coming()[0],l=Sol.left(),want=items().filter(x=>x.st==='quero').slice(-8).map(x=>x.t),b=Passeio.breaks(day(),1)[0],w=Sol.skyOn(day())
  if(n)out.unshift('Próximo passeio: '+n.name+', '+fmt(n.date,{day:'numeric',month:'long'}));if(l!=null)out.push('Resta para lazer no mês: '+money(l));if(want.length)out.push('Na lista para ver ou fazer: '+want.join('; '))
  if(b)out.push('Próxima folga: '+b.name+', de '+b.from+' a '+b.to);if(w)out.push('Tempo hoje em '+Sol.place().name+': '+Sol.skyText(w))
  return out.map(s=>'Lazer · '+s).slice(0,agent===5?10:3)
 }
 dlg.addEventListener('close',()=>{if(!dlg.open)$('#inside').classList.remove('solSheet','sTrip','sPlay')})
 Desk.modules[5].tabs.push('Listas','Memórias')
 return {page,moments,ready,allowed,read,context,add,items,Photos,TABLE,paint,assign}
})()
