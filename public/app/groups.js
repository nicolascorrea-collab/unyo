// Grupos compartilhados: Família e Empresa (Business). Cada pessoa continua com a própria equipe de assistentes;
// no grupo fica só o que foi colocado nele. Saúde, finanças pessoais e diário nunca vão para o grupo.
const COLORS=['#5634b5','#036853','#204eb8','#a13a11','#af225a','#875100','#0b6e7d','#6b4bd6']
function Group(kind,cfg){
 let g=null,tried=0,loaded=0,loading=null,tab=cfg.home?'home':cfg.tabs[0][0]
 const rpc=(name,body={})=>call('/rest/v1/rpc/'+name,{body:{...body,p_kind:kind}})
 const P=()=>g.payload??={}
 const list=k=>P()[k]??=[]
 // Crianças sem celular (só no Family): aparecem nas tarefas, no rodízio e nos pontos; quem marca são os adultos.
 const kids=()=>kind==='family'?(g?.payload?.kids||[]):[]
 const everyoneHome=()=>[...(g?.members||[]),...kids().map(k=>({...k,kid:true}))]
 const person=id=>g?.members.find(m=>m.id===id)||kids().find(k=>k.id===id)
 const first=n=>esc(String(n||'').split(' ')[0])
 const who=id=>id===g?.me?'Você':first(person(id)?.name||'Alguém')
 const dot=id=>'<i class="tdot" style="background:'+COLORS[(person(id)?.color||0)%8]+'"></i>'
 const uid=()=>crypto.randomUUID().slice(0,12)
 const family=(m,size=22)=>'<span class="tfamily" style="--pc:'+COLORS[m.color%8]+'">'+[6,0,1,2,3,4,5].map(i=>face(i,size)).join('')+'</span>'
 const host=()=>document.getElementById('grp-'+kind)
 const TONES=['#036853','#204eb8','#a13a11','#6535be','#af225a','#875100','#5634b5']
 // Sem internet: o grupo fica guardado neste aparelho e as mudanças entram numa fila que vai quando a conexão volta.
 const CK='unyo.grp.'+kind
 const cacheGet=()=>{try{return JSON.parse(localStorage.getItem(CK)||'null')}catch{return null}}
 const cacheSet=x=>{try{localStorage.setItem(CK,JSON.stringify(x))}catch{}}
 let queue=[],offline=false
 const isNet=e=>typeof e!=='number'
 async function load(force){
  if(!user)return null
  if(!force&&g!==null&&Date.now()-loaded<20000)return g
  loading??=rpc('org_load').then(async r=>{g=r;loaded=Date.now();offline=false;const c=cacheGet()
    if(g&&queue.length){await flush()}
    else if(g&&c?.pending&&c.me===g.me){if(c.pending.base===g.rev){try{g.rev=await rpc('org_save',{p_rev:g.rev,p_payload:c.pending.payload});g.payload=c.pending.payload;note('Mudanças feitas sem internet enviadas.')}catch{}}else note('Algumas mudanças feitas sem internet não puderam ser enviadas: o grupo mudou nesse meio tempo.',null,'error')}
    cacheSet(g?{g,me:g.me,at:Date.now()}:null);return g})
   .catch(e=>{if(isNet(e)){const c=cacheGet();if(c?.g&&(!g||g.id===c.g.id)){g=c.g;offline=true;return g}}throw e}).finally(()=>{loading=null})
  return loading
 }
 // Reenvia a fila: pega a versão mais nova do grupo, refaz as mudanças na ordem e grava uma vez.
 async function flush(){
  if(!queue.length||!g)return
  const fns=queue.slice()
  for(let k=0;k<3;k++){
   try{const r=await rpc('org_load');if(!r)return;g=r;for(const fn of fns)fn(P());g.rev=await rpc('org_save',{p_rev:g.rev,p_payload:g.payload});queue=queue.slice(fns.length);offline=false;cacheSet({g,me:g.me,at:Date.now()});note('Mudanças feitas sem internet enviadas.');redraw();return}
   catch(e){if(isNet(e)){offline=true;return}if(e!==409)break}
  }
 }
 window.addEventListener('online',()=>{if(queue.length||cacheGet()?.pending)load(true).then(redraw).catch(()=>{})})
 // Registro do que acontece no grupo (aparece em "Atividade"). Quem chama api.did(texto) antes de change().
 let nextAct=null
 const did=t=>{nextAct=t}
 function redraw(){
  const h=host()
  if(h?.querySelector(".hlist"))return
  // Fora da página do grupo, atualiza o seu dia (as tarefas do grupo aparecem no Início e na Rotina).
  if(!h){if(typeof view!=='undefined'&&(view===0||view===3))render(false);return}
  // Uma resposta pode chegar enquanto a pessoa já escreve o próximo item.
  const field='form[data-fam="shop"] input[name="item"]'
  const previous=h.querySelector(field)
  const editing=previous&&previous===document.activeElement
  h.innerHTML=body()
  const current=previous&&h.querySelector(field)
  if(current&&current.placeholder===previous.placeholder){
   current.value=previous.value
   if(editing&&!dlg.open){
    current.focus({preventScroll:true})
    current.setSelectionRange(previous.selectionStart,previous.selectionEnd)
   }
  }
  syncTabs()
  Motion.syncScene(h)
 }
 // Salvar com segurança: pega a versão mais nova, aplica a mudança e grava; se outra pessoa salvou no meio, tenta de novo.
 async function change(fn,msg){
  const act=nextAct;nextAct=null
  const run=p=>{fn(p);if(act){const L=p.activity??=[];L.push({id:uid(),by:g.me,text:act,at:new Date().toISOString()});p.activity=L.slice(-80)}}
  for(let k=0;k<3;k++){
   try{await load(true)}catch(e){if(!isNet(e))break}
   if(!g)return
   if(offline)return keepOffline(run,msg)
   run(P())
   try{g.rev=await rpc('org_save',{p_rev:g.rev,p_payload:g.payload});cacheSet({g,me:g.me,at:Date.now()});if(msg)note(msg);redraw();return true}
   catch(e){if(isNet(e))return keepOffline(null,msg,run);if(e!==409)break}
  }
  note('Não foi possível salvar. Confira a conexão.',null,'error');redraw()
 }
 // Exclui um item do grupo. Desfazer devolve só ele, sem mexer no que os outros fizeram enquanto isso.
 async function removeFrom(col,id,msg='Excluído'){
  const L=P()[col]||[],at=L.findIndex(x=>x.id===id);if(at<0)return
  const copy=JSON.stringify(L[at]),group=g?.id
  if(await change(p=>{p[col]=(p[col]||[]).filter(x=>x.id!==id)},null)){
   const restore=()=>{if(g?.id===group)change(p=>{const M=p[col]??=[];if(!M.some(x=>x.id===id))M.splice(Math.min(at,M.length),0,JSON.parse(copy))},'Ação desfeita')}
   note(msg+(offline?'. Sem internet: vai quando a conexão voltar':''),restore)
  }
 }
 // Sem conexão: aplica aqui, guarda na fila e no aparelho (para sobreviver a fechar o app).
 function keepOffline(run,msg,applied){
  offline=true
  if(run)run(P())
  queue.push(run||applied)
  const c=cacheGet()||{}
  cacheSet({g,me:g.me,at:Date.now(),pending:{base:c.pending?.base??g.rev,payload:g.payload}})
  note((msg?msg+'. ':'')+'Sem internet: fica salvo aqui e vai quando a conexão voltar.');redraw();return true
 }
 function art(){
  const family=kind==='family'
  const line=family?'M22 44V98Q22 106 30 106H106Q114 106 114 98V44':'M6 103L38 69L65 86L119 26'
  const detail=family?'M8 54L62 12Q67 8 72 12L128 54':'M90 26H119V55'
  const trace=d=>'<path d="'+d+'" opacity=".24"/><path pathLength="1" class="inkline" d="'+d+'"/>'
  return '<div class="groupArt" data-scene="'+kind+'" aria-hidden="true"><svg viewBox="0 0 136 120" fill="none">'+
   '<g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+
   '<g class="sceneBase">'+trace(line)+'</g><g class="sceneTip">'+trace(detail)+'</g></g>'+
   '<path class="glint" fill="currentColor" d="M20 6Q20 18 30 19Q20 20 20 32Q19 20 9 19Q19 18 20 6Z"/></svg>'+face(family?6:3,78)+'</div>'
 }
 function cover(html){
  return '<div class="groupCover '+kind+'">'+html.replace(/<div class="planfaces">.*?<\/div>/,'').replace('<h1>',art()+'<h1>')+'</div>'
 }
 const redraw_=()=>{if(typeof view!=='undefined'&&view===(kind==='family'?4:5))render(false)}
 function page(){
  // Sem plano próprio: confere se a pessoa já está num grupo de alguém que assina (o grupo libera).
  if(!Plans.has(cfg.feature)){if(user&&g===null&&Date.now()-tried>60000){tried=Date.now();load().then(d=>{if(d&&Plans.has(cfg.feature))redraw_()}).catch(()=>{})}return cover(Plans.showcase(cfg.feature,cfg.pitch))}
  if(!user)return cover('<section class="showcase"><h1>'+cfg.pitch.title+'</h1><p>Entre na sua conta para usar.</p>'+btn('access','login','Entrar','primary wide')+'</section>')
  if(g===null||Date.now()-loaded>20000)load().then(redraw).catch(e=>{const h=host();if(h)h.innerHTML='<p class="empty">'+(e===403?'Ative sua conta com o convite.':'Não foi possível carregar agora. Confira a conexão.')+'</p>'})
  return '<div id="grp-'+kind+'" class="grp">'+(g===null?'<p class="empty">Carregando…</p>':body())+'</div>'
 }
 // Cada grupo é um app à parte: um início próprio (com equipe e widgets) e as seções abrem por cima, com Voltar.
 function body(){
  if(!g)return cover(start())
  const wall='<div class="teamwall">'+icon('team',16)+'<span>'+cfg.wall+'</span></div>'
  if(tab==='home'&&cfg.home)return cfg.home(api)+wall
  const t=cfg.tabs.find(x=>x[0]===tab)||(tab==='activity'?['activity','Atividade',null,6,()=>'O que cada pessoa fez em '+esc(g.name)+'.','']:null)||['people','Pessoas',null,kind==='family'?6:0,()=>g.members.length+(g.members.length>1?' pessoas, cada uma com a própria equipe de assistentes.':' pessoa por enquanto. Convide quem faz parte.'),(kind==='family'||g.owner)?btn('grp-invite',kind,icon('plus',17)+'Convidar','primary'):'']
  const ag=t[3]??6,html=tab==='people'?people():tab==='activity'?activity():t[2](api)
  // Mesmo padrão das áreas: topo na cor do assistente e o conteúdo em cartões; cada título abre um cartão novo.
  const cards=('<section class="workPanel">'+html.replace(/<div class="teamhead"><span>(.*?)<\/span>(.*?)<\/div>/g,'</section><section class="workPanel"><div class="workTitle"><h2>$1</h2>$2</div>')+'</section>').replace(/<section class="workPanel"><\/section>/g,'')
  // O botão principal fica no topo; o mesmo botão não se repete no título do cartão.
  const prim=t[5]?(typeof t[5]==='function'?t[5](api):t[5]):'',pa=prim.match(/data-act="([^"]+)" data-v="([^"]*)"/)
  const body_=pa?cards.replace(new RegExp('<button type="button" data-act="'+pa[1]+'" data-v="'+pa[2].replace(/[-]/g,'\\-')+'" class="soft"[^>]*>.*?</button>','g'),''):cards
  return '<div class="workspace grpsec" style="--tone:'+TONES[ag]+';--tint:'+colors[ag]+'"><div class="workNav">'+btn('grp-tab',kind+':home',icon('left',16)+'Voltar','back')+'<span class="grpname">'+esc(g.name)+'</span></div>'+
   '<section class="workHero"><div><b>'+names[ag]+' · '+cfg.label+'</b><h1>'+t[1]+'</h1><p>'+(t[4]?t[4](api):'')+'</p>'+'<div class="heroActions">'+prim+(pa?.[1]==='zuri-ask'?'':btn('grp-ask',kind+':'+ag,icon('chat',17)+'Falar com '+names[ag],'briefBtn'))+'</div></div><aside>'+face(ag,92)+'</aside></section>'+
   '<div class="workGrid">'+body_+'</div></div>'+wall
 }
 // Topo do início do grupo: data, nome, pessoas e as ações principais.
 function hero(sub,actions,target){
  const hint=target?btn('grp-tab',kind+':'+target,'<span>'+sub+'</span>'+icon('right',16),'groupHint'):'<p>'+sub+'</p>'
  return '<section class="grphero">'+art()+'<div class="date">'+icon('date',15)+fmt(day(),{weekday:'short',day:'numeric',month:'short'})+'</div><small>'+(kind==='family'?'Family':'Business')+'</small><h1>'+esc(g.name)+'</h1>'+hint+
   btn('grp-tab',kind+':people',g.members.slice(0,4).map(m=>'<span class="gp" style="--pc:'+COLORS[m.color%8]+'" title="'+esc(m.name)+'">'+esc((m.name||'?')[0].toUpperCase())+'</span>').join('')+'<span class="gp add">'+(g.members.length>4?'+'+(g.members.length-4):icon('plus',15))+'</span><span class="memberLabel">'+(g.members.length===1?'Convidar':g.members.length+' pessoas')+'</span>','grpfaces','Pessoas e convites')+
   '<div class="heroActions">'+actions+'</div></section>'
 }
 // Fileira da equipe: cada assistente abre a seção que cuida no grupo.
 const crew=L=>'<div class="toolbox grpcrew" style="--crew:'+L.length+'">'+L.map(([i,t,label])=>btn('grp-tab',kind+':'+t,face(i,32)+'<span>'+label+'</span>','crewbtn','Abrir '+label)).join('')+'</div>'
 // Widget do início: abre a seção ao tocar; ações rápidas no rodapé.
 // Cada widget leva a cor do assistente que cuida daquilo, como os cartões do Início.
 const WICON={house:'check',shop:'cart',habits:'heart',money:'wallet',goals:'chart',agenda:'date',notes:'chat',numbers:'spark',tasks:'check',deals:'chart',cash:'wallet',products:'spark',people:'team',standup:'chat',menu:'heart',activity:'bell',clients:'team',receivables:'wallet'}
 const widget=(t,ag,title,body,foot='',wide=false)=>'<section data-area="'+t+'" class="gw'+(wide?' wide':'')+'" style="--tint:'+colors[ag]+';--tone:'+TONES[ag]+'">'+
  btn('grp-tab',kind+':'+t,'<span class="gwt">'+icon(WICON[t]||'spark',16)+title+'</span>'+body,'gwmain')+(foot?'<div class="gwfoot">'+foot+'</div>':'')+'</section>'
 function start(){
  const p=cfg.pitch
  return '<section class="showcase"><div class="planfaces">'+p.faces.map(i=>face(i,56)).join('')+'</div><h1>'+p.title+'</h1><p>'+p.lead+'</p><ul class="subitems">'+p.items.map(x=>'<li>'+icon('check',15)+x+'</li>').join('')+'</ul>'+
   btn('grp-create',kind,cfg.create,'primary wide')+btn('grp-join',kind,'Tenho um código de convite','wide soft')+'</section>'
 }
 function people(){
  const canInvite=kind==='family'||g.owner
  return '<div class="teamhead"><span>'+g.members.length+(g.members.length>1?' pessoas':' pessoa')+'</span>'+(canInvite?btn('grp-invite',kind,icon('plus',16)+'Convidar','soft'):'')+'</div>'+
   everyoneHome().map(m=>'<div class="tperson"><span class="personInitial" aria-hidden="true" style="--pc:'+COLORS[m.color%8]+'">'+esc((m.name||'?').trim().slice(0,1).toUpperCase())+'</span>'+'<div><b>'+(m.id===g.me?'Você':esc(m.name))+'</b><small>'+(m.kid?'Criança · sem celular':m.role==='owner'?cfg.ownerLabel:kind==='business'&&m.role==='manager'?'Gestor':'Membro')+'</small></div>'+
    (kind==='business'&&g.owner&&m.id!==g.me&&m.role!=='owner'?btn('grp-role',kind+':'+m.id+'|'+(m.role==='manager'?'member':'manager'),m.role==='manager'?'Tirar gestor':'Tornar gestor','chip'):'')+
    (m.kid?btn('grp-kiddel',kind+':'+m.id,icon('x',16),'round mini','Tirar '+esc(m.name)):'')+(g.owner&&m.id!==g.me&&!m.kid?btn('grp-remove',kind+':'+m.id,icon('x',16),'round mini','Tirar '+esc(m.name)):'')+'</div>').join('')+
   (kind==='business'?'<div class="permbox"><b>Números da empresa</b><small>Caixa, produtos, meta e contas a receber. '+(g.payload?.perms?.money==='all'?'Toda a equipe vê.':'Só você e os gestores veem.')+'</small>'+((g.owner||g.role==='manager')?btn('grp-perm',kind+':'+(g.payload?.perms?.money==='all'?'managers':'all'),g.payload?.perms?.money==='all'?'Deixar só com gestores':'Liberar para a equipe','chip'):'')+'</div>':'')+
   (kind==='family'?btn('grp-kid',kind,icon('plus',16)+'Adicionar criança sem celular','wide soft'):'')+
   (g.owner?btn('grp-rename',kind,'Mudar o nome','wide link'):'')+btn('grp-leave',kind,'Sair '+(kind==='family'?'da Family':'da empresa'),'danger wide')
 }
 const memberSelect=(name,sel,label='Quem')=>'<label>'+label+'<select name="'+name+'">'+everyoneHome().map(m=>'<option value="'+m.id+'"'+(m.id===sel?' selected':'')+'>'+(m.id===g.me?'Você':esc(m.name))+'</option>').join('')+'</select></label>'
 const memberChecks=(name,sel)=>'<fieldset class="weekpick"><legend>Quem participa</legend><div class="mchecks">'+g.members.map(m=>'<label class="mcheck"><input type="checkbox" name="'+name+'_'+m.id+'"'+(!sel||sel.includes(m.id)?' checked':'')+'><span style="--pc:'+COLORS[m.color%8]+'">'+(m.id===g.me?'Você':first(m.name))+'</span></label>').join('')+'</div></fieldset>'
 const picked=(d,name)=>g.members.filter(m=>d[name+'_'+m.id]).map(m=>m.id)
 // Formulário por cima da página; ao salvar, volta para a aba.
 function form(title,html,onSave,del){
  const area=cfg.tabs.find(t=>t[0]===tab)
  const agent=area?.[3]??(html.includes('name="amount"')?1:kind==='business'?3:6)
  modal(title,'<form data-entry="'+agent+'">'+html+submit('Salvar')+'</form>'+(del?btn('grp-del',kind+':'+del,'Excluir','danger wide'):''),async d=>{const form=document.querySelector('#inside form'),ok=await onSave(d);if(ok!==false&&dlg.open&&document.querySelector('#inside form')===form)dlg.close()})
 }
 async function invite(){
  try{
   const code=await rpc('org_invite'),where=kind==='family'?'Family':'Business'
   const text='Vem para '+(kind==='family'?'a nossa família':'a nossa empresa')+' no Unyo! Abra '+location.origin+location.pathname+' , entre na sua conta e, na aba '+where+', use o código '+code+' (vale 7 dias).'
   modal('Convite','<p>Mande este código. Ele vale por 7 dias e funciona uma vez.</p><div class="invcode">'+code+'</div><a class="primary wide btnlink" href="https://wa.me/?text='+encodeURIComponent(text)+'" target="_blank" rel="noopener">Mandar pelo WhatsApp</a>'+btn('grp-copy',code,'Copiar código','wide soft')+'<p class="fine">A pessoa também precisa ter acesso ao beta da Unyo.</p>')
  }catch(e){note('Não foi possível criar o convite agora.',null,'error')}
 }
 let homeY=0,entryPoint
 function openTab(next){
  const back=next==='home'
  if(tab==='home'){homeY=window.scrollY;entryPoint=Continuity.point()}
  if(next!==tab&&host())Continuity.page(back,back?entryPoint:null)
  tab=next
  redraw()
  window.scrollTo({top:back?homeY:0,behavior:'instant'})
 }
 // Aviso no celular das outras pessoas do grupo, assinado com o seu primeiro nome.
 function notify(to,text,tag){if(!user||!g||typeof Push==='undefined')return;const ids=[...new Set(to)].filter(id=>id&&id!==g.me&&id!=='fund'&&person(id));const mine=String(person(g.me)?.name||'Alguém').split(' ')[0];Push.group(kind,ids,mine+' '+text,tag)}
 const everyone=()=>g?g.members.map(m=>m.id):[]
 // Grade do início: widgets estreitos sempre em dupla; um que sobrar sozinho ocupa a linha inteira.
 function grid(input){
  const cardsInput=typeof input==='string'?input.split(/(?=<section[^>]*class="gw[ "])/):input
  // Mantém a ordem; numa sequência ímpar de widgets estreitos, o último ocupa a linha inteira.
  const L=cardsInput.filter(Boolean),wide=c=>/class="gw[^"]*\bwide\b/.test(c)||/data-area="(shop|money|agenda)"/.test(c);let run=[]
  const close=()=>{if(run.length%2)L[run.at(-1)]=L[run.at(-1)].replace(/class="gw/,'class="gw wide');run=[]}
  L.forEach((c,k)=>{if(wide(c))close();else run.push(k)});close()
  const records={},catalog={},sizes={}
  for(const card of L){
   const area=card.match(/data-area="(\w+)"/)?.[1]
   if(!area)continue
   const key=records[area]?area+'Extra':area
   const tabInfo=cfg.tabs.find(x=>x[0]===area)
   const title=key!==area?'Divisão da casa':area==='activity'?'Atividade':tabInfo?.[1]||'Pessoas'
   catalog[key]={title,agent:tabInfo?.[3]??6,symbol:WICON[area]||'team',hint:cfg.label+' · '+title}
   sizes[key]=wide(card)?'2x1':'1x1'
   records[key]=card.replace('<section ','<section data-widget="'+key+'" ')
  }
  const order=Object.keys(records),defaults={order,on:order,sizes,auto:true},saved=state.dashboards?.[kind]
  const fresh=order.filter(k=>!saved?.order.includes(k))
  const layout=saved?{order:saved.order.filter(k=>order.includes(k)).concat(fresh),on:saved.on.filter(k=>order.includes(k)).concat(fresh),sizes:{...sizes,...saved.sizes}}:defaults
  function cards(h){
   return h.order.filter(k=>h.on.includes(k)).map(k=>{
    const s=h.sizes[k],art=s==='2x2'?'<div class="largeAgent">'+face(catalog[k].agent,80)+'</div>':''
    return records[k].replace('<section ','<section data-size="'+s+'" ').replace('</section>',art+'</section>')
   }).join('')
  }
  dashboard={layout,defaults,catalog,kind,cards}
  const hidden=order.filter(k=>!layout.on.includes(k))
  return '<div class="gwgrid" data-kind="'+kind+'">'+cards(layout)+'</div>'+
   (hidden.length?'<div class="hiddenAreas">'+hidden.map(k=>btn('grp-tab',kind+':'+k.replace(/Extra$/,''),catalog[k].title,'chip')).join('')+'</div>':'')+
   btn('grp-arrange',kind,icon('gear',16)+'Personalizar meu painel','link wide')
 }
 let dashboard
 function arrange(key){if(dashboard)Home.customize(key,dashboard)}
 // Atividade: o que cada pessoa fez no grupo, do mais novo para o mais antigo.
 const actList=()=>(g?.payload?.activity||[]).slice().reverse()
 const unread=()=>{const s=state.seenAct?.[kind]||'';return actList().filter(x=>x.by!==g.me&&x.at>s).length}
 const ago_=iso=>{const m=Math.round((Date.now()-new Date(iso))/60000);return m<1?'agora':m<60?'há '+m+' min':m<1440?'há '+Math.round(m/60)+' h':fmt(iso.slice(0,10),{day:'numeric',month:'short'})}
 const actRow=x=>'<div class="actrow">'+dot(x.by)+'<p><b>'+who(x.by)+'</b> '+esc(x.text)+'<small>'+ago_(x.at)+'</small></p></div>'
 function activity(){
  const L=actList();(state.seenAct??={})[kind]=L[0]?.at||'';save()
  if(!L.length)return '<p class="empty">Quando alguém criar, concluir ou mudar algo, aparece aqui.</p>'
  let last='';return L.map(x=>{const d=x.at.slice(0,10),h=d!==last?'<h3 class="famsub">'+(d===day()?'Hoje':d===shift(day(),-1)?'Ontem':fmt(d,{weekday:'long',day:'numeric',month:'short'}))+'</h3>':'';last=d;return h+actRow(x)}).join('')
 }
 function actWidget(){
  const L=actList().slice(0,3),n=unread()
  return widget('activity',6,'Atividade'+(n?' · '+n+(n>1?' novas':' nova'):''),L.length?L.map(actRow).join(''):'<span class="hint">O que cada pessoa faz aparece aqui.</span>','',true)
 }
 // Comprovantes (foto ou PDF) guardados na pasta do grupo: só quem é do grupo vê.
 async function attach(file){
  if(!file?.size||!g)return null
  file=await Files.shrink(file);if(file.size>Files.MAX)throw 'grande'
  const ext=(file.type==='application/pdf'?'pdf':file.type.split('/')[1]||'jpg').replace('jpeg','jpg'),path=g.id+'/'+uid()+'.'+ext
  await Files.req('object/grupos/'+path,{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','x-upsert':'false'},body:file,timeout:60000})
  return {path,type:file.type}
 }
 async function viewFile(f){
  try{const d=await Files.req('object/sign/grupos/'+f.path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:600})});const u=SUPABASE_URL+'/storage/v1'+d.signedURL
   modal('Comprovante',f.type==='application/pdf'?'<p>Comprovante em PDF.</p><a class="primary wide" href="'+esc(u)+'" target="_blank" rel="noopener">Abrir o PDF</a>':'<img class="receiptimg" src="'+esc(u)+'" alt="Comprovante">')}
  catch{note('Não foi possível abrir o comprovante agora.',null,'error')}
 }
 async function dropFile(f){try{await Files.req('object/grupos',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[f.path]})})}catch{}}
 const api={removeFrom,arrange,attach,viewFile,dropFile,kids,everyoneHome,actWidget,unread,did,isOffline:()=>offline,grid,notify,everyone,g:()=>g,P,list,person,who,dot,first,uid,change,form,memberSelect,memberChecks,picked,redraw,COLORS,family,hero,crew,widget,open:openTab}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act^="grp-"]');if(!b)return
  const [k,...rest]=(b.dataset.v||'').split(':'),v=rest.join(':')
  if(k!==kind)return
  switch(b.dataset.act){
   case 'grp-arrange':arrange();break
   case 'grp-ask':chatIn(kind,+v);break
   case 'grp-tab':openTab(v);break
   case 'grp-invite':invite();break
   case 'grp-copy':break
   case 'grp-del':{const [col,id]=v.split('|');if(dlg.open)dlg.close();await removeFrom(col,id);break}
   case 'grp-create':modal(cfg.create,'<form>'+field(cfg.nameLabel,'org','','text','required maxlength="60" placeholder="'+cfg.namePh+'"')+field('Como te chamam','display',(state.name||'').split(' ')[0],'text','required maxlength="30"')+submit('Criar')+'</form>',async d=>{
     try{g=await rpc('org_create',{p_name:d.org,p_display:d.display});loaded=Date.now();dlg.close();tab='people';redraw();note('Pronto! Agora convide as pessoas.')}catch(e){note(e===409?'Você já faz parte de '+(kind==='family'?'uma família.':'uma empresa.'):'Não foi possível criar agora.',null,'error')}});break
   case 'grp-join':modal('Entrar com convite','<form>'+field('Código de convite','code','','text','required autocapitalize="characters" autocomplete="off" maxlength="12"')+field('Como te chamam','display',(state.name||'').split(' ')[0],'text','required maxlength="30"')+submit('Entrar')+'</form>',async d=>{
     try{g=await rpc('org_join',{p_code:d.code,p_display:d.display});loaded=Date.now();dlg.close();tab=cfg.home?'home':cfg.tabs[0][0];redraw();note('Boas-vindas, '+esc(g.name)+'!')}catch(e){note(e===409?'Você já faz parte de '+(kind==='family'?'uma família.':'uma empresa.'):'Código inválido ou vencido.',null,'error')}});break
   case 'grp-role':{const [id,role]=v.split('|');try{await rpc('org_set_role',{p_user:id,p_role:role});await load(true);redraw();note(role==='manager'?who(id)+' agora é gestor':who(id)+' agora é da equipe')}catch{note('Não foi possível mudar agora.',null,'error')}break}
   case 'grp-perm':{await change(p=>{p.perms={...(p.perms||{}),money:v}},v==='all'?'A equipe agora vê os números':'Números só com você e os gestores');await load(true);redraw();break}
   case 'grp-kid':modal('Criança sem celular','<p>Ela aparece nas tarefas, no rodízio e nos pontos da casa. Quem marca o que ela fez são os adultos, no celular de vocês.</p><form>'+field('Nome','kname','','text','required maxlength="30" placeholder="Ex.: Davi"')+submit('Adicionar')+'</form>',async d=>{const ok=await change(p=>{const L=p.kids??=[];L.push({id:'kid_'+uid(),name:d.kname.trim(),color:(g.members.length+L.length)%8})},d.kname.trim()+' entrou na Family');if(ok&&dlg.open)dlg.close()});break
   case 'grp-kiddel':{Gestos.ask('Tirar '+who(v)+'?','O perfil sai da família. As tarefas que já passaram continuam no histórico.','Tirar',async()=>{await change(p=>{p.kids=(p.kids||[]).filter(k=>k.id!==v)},'Perfil excluído')});break}
   case 'grp-rename':modal('Mudar o nome','<form>'+field('Nome','org',g.name,'text','required maxlength="60"')+submit('Salvar')+'</form>',async d=>{try{await rpc('org_rename',{p_name:d.org});dlg.close();await load(true);redraw();note('Nome salvo')}catch{note('Não foi possível salvar.',null,'error')}});break
   case 'grp-remove':{Gestos.ask('Tirar '+who(v)+'?','A pessoa deixa de ver tudo daqui. Para voltar, precisa de um novo convite.','Tirar',async()=>{try{await rpc('org_remove',{p_user:v});await load(true);redraw();note('Pessoa removida')}catch{note('Não foi possível remover.',null,'error')}});break}
   case 'grp-leave':{const alone=g.owner&&g.members.length===1;Gestos.ask('Sair daqui?',alone?'Só você está aqui: tudo será apagado, sem volta.':'Você deixa de ver tudo daqui. Para voltar, precisa de um novo convite.',alone?'Apagar e sair':'Sair',async()=>{try{await rpc('org_leave');g=null;loaded=Date.now();redraw();note('Você saiu')}catch{note('Não foi possível sair agora.',null,'error')}});break}
  }
 })
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="grp-copy"]');if(b)navigator.clipboard?.writeText(b.dataset.v).then(()=>note('Código copiado'),()=>note('Não foi possível copiar.',null,'error'))})
 return {page,load,api,get inSection(){return !!g&&tab!=='home'&&Plans.has(cfg.feature)},home(){tab=cfg.home?'home':cfg.tabs[0][0]},get data(){return g}}
}
