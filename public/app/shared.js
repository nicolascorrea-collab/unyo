// Tarefas que alguém do Family ou do Business deixou com você aparecem no seu dia (Início e Rotina).
// Concluir aqui conclui no grupo: o rodízio e a repetição do Family continuam valendo.
const Shared=(()=>{
 const today=()=>day()
 function mine(d,includeDone=false){
  const out=[]
  for(const [kind,G,label,act] of [['family',typeof Family!=='undefined'&&Family.group,'Family','fam-done'],['business',typeof Team!=='undefined'&&Team.group,'Business','biz-done']]){
   const g=G&&G.data;if(!g)continue
   for(const t of g.payload?.tasks||[]){
    // A ocorrência de hoje continua visível mesmo se a próxima já mudou de data ou de pessoa.
    if(includeDone&&kind==='family'&&t.last?.owner===g.me&&t.last.date===d&&d===today()&&(t.owner!==g.me||t.date!==d)){
     out.push({kind,label,t:{...t,done:true},finished:true})
    }
    if(t.owner!==g.me||!t.date||(t.done&&(!includeDone||t.date!==d)))continue
    if(t.date===d||(d===today()&&t.date<d))out.push({kind,label,act,t,group:g.name,late:t.date<today(),by:t.by&&t.by!==g.me?G.api.who(t.by):''})
   }
  }
  return out.sort((x,y)=>(x.t.time||'99').localeCompare(y.t.time||'99'))
 }
 function section(d,short){
  let pending=0;const L=mine(d,true);if(!L.length)return ''
  return '<section class="card list shared"><div class="between"><h2>Do Family e do Business</h2></div>'+
   L.filter(x=>x.t.done||++pending<=(short?5:40)).map(x=>'<div class="task sharedTask'+(x.t.done?' done':'')+'">'+(x.finished?'<span class="check" data-finished="'+esc(x.t.id)+'" aria-label="Concluída">'+icon('check',15)+'</span>':btn(x.act,x.t.id,icon('check',15),'check',(x.t.done?'Reabrir ':'Concluir ')+x.t.name))+
    btn('go',x.kind==='family'?4:5,'<b>'+esc(x.t.name)+'</b><small><span class="sharedTag '+x.kind+'">'+x.label+'</span>'+(x.late&&!x.t.done?' '+lateBadge(x.t.date):'')+(x.t.time?' · '+x.t.time:'')+(x.by?' · pedido por '+esc(x.by.toLowerCase()==='você'?'você':x.by):'')+'</small>','tmain')+'</div>').join('')+'</section>'
 }
 const count=d=>mine(d).length
 // ---------- O chat mexendo no grupo: a IA propõe, a pessoa confirma ----------
 const G=to=>to==='business'?(typeof Team!=='undefined'&&Team.group):(typeof Family!=='undefined'&&Family.group)
 function groupLines(){
  const out=[]
  for(const [to,label] of [['family','Família'],['business','Empresa']]){const gr=G(to),g=gr&&gr.data;if(!g)continue
   const people=(to==='family'?gr.api.everyoneHome():g.members).map(m=>m.id===g.me?'a pessoa ('+m.name.split(' ')[0]+')':m.name.split(' ')[0]).join(', ')
   const goals=to==='family'?(g.payload?.goals||[]).filter(x=>(x.current||0)<x.target).map(x=>x.name).slice(0,8):[]
   out.push(label+' no Unyo ('+(to==='family'?'Family':'Business')+' "'+g.name+'"): pessoas '+people+(goals.length?'; metas: '+goals.join(', '):''))}
  return out
 }
 const agentFor=x=>({compra:6,tarefa:x.to==='business'?2:6,guardar:1,gasto:1,recado:6,agenda:5})[x.kind]??6
 // Quem é a pessoa pelo nome falado ("Yasmin", "eu", "mim").
 function person(g,name){const n=String(name||'').toLowerCase().trim();if(!n||/^(eu|mim|me|comigo|você|voce)$/.test(n))return g.me
  const L=g.kind==='family'&&typeof Family!=='undefined'?Family.group.api.everyoneHome():g.members
  const m=L.find(x=>x.name.toLowerCase()===n)||L.find(x=>x.name.toLowerCase().split(' ')[0]===n.split(' ')[0]);return m?.id||null}
 function goalOf(g,name){const n=String(name||'').toLowerCase();return (g.payload?.goals||[]).find(x=>x.name.toLowerCase()===n)||(g.payload?.goals||[]).find(x=>n&&(x.name.toLowerCase().includes(n)||n.includes(x.name.toLowerCase())))}
 const dateOf=x=>x.date||(x.when!=null?shift(day(),x.when):'')
 function describe(x){
  const gr=G(x.to),g=gr&&gr.data;if(!g)return ''
  const where=x.to==='business'?'na empresa':'na Family'
  switch(x.kind){
   case 'compra':return 'Pôr na lista de compras: '+x.text+'.'
   case 'tarefa':{const id=person(g,x.who);return 'Criar a tarefa “'+x.text+'” '+where+(id&&id!==g.me?' para '+gr.api.who(id):'')+(dateOf(x)?', '+fmt(dateOf(x),{weekday:'long',day:'numeric'}):'')+(x.time?' às '+x.time:'')+'.'}
   case 'guardar':{const m=goalOf(g,x.goal);return m&&x.value?'Guardar '+money(Math.round(x.value*100))+' na meta '+m.name+'.':''}
   case 'gasto':return x.value?'Anotar o gasto da casa “'+x.text+'” de '+money(Math.round(x.value*100))+', pago por você.':''
   case 'recado':return 'Deixar o recado: “'+x.text+'”.'
   case 'agenda':return dateOf(x)?'Marcar na agenda da Family: '+x.text+', '+fmt(dateOf(x),{weekday:'long',day:'numeric'})+(x.time?' às '+x.time:'')+'.':''
  }
  return ''
 }
 async function run(x){
  const gr=G(x.to),g=gr&&gr.data;if(!g){note('Abra o '+(x.to==='business'?'Business':'Family')+' para eu achar o grupo.');return false}
  const a=gr.api,me=g.me,uid=()=>crypto.randomUUID().slice(0,12)
  switch(x.kind){
   case 'compra':{const items=x.text.split(/,| e /).map(s=>s.trim()).filter(Boolean).slice(0,15);if(x.to!=='family'||!items.length)return false
    a.did('pôs '+items.slice(0,4).join(', ')+' na lista de compras');return a.change(p=>{const L=p.shop??=[];for(const name of items)if(!L.some(q=>!q.done&&q.name.toLowerCase()===name.toLowerCase()))L.push({id:uid(),name:name.slice(0,50),qty:1,done:false,by:me})},'Na lista de compras')}
   case 'tarefa':{const owner=person(g,x.who)??me,name=x.text.slice(0,70),date=dateOf(x)
    a.did('criou a tarefa '+name+(owner!==me?' para '+a.who(owner):''))
    const ok=await a.change(p=>{(p.tasks??=[]).push(x.to==='family'?{id:uid(),name,room:'Outros',effort:1,date,repeat:'',owner,rotate:null,done:false,by:me,hist:[]}:{id:uid(),name,date,time:x.time||'',owner,notes:'',done:false,by:me})},'Tarefa criada')
    if(ok&&owner!==me)a.notify([owner],(x.to==='family'?'te passou uma tarefa da casa: ':'te passou uma tarefa: ')+name,'task');return ok}
   case 'guardar':{const m=goalOf(g,x.goal),n=Math.round(x.value*100);if(!m||!n)return false
    a.did('guardou '+money(n)+' em '+m.name);return a.change(p=>{const y=(p.goals||[]).find(q=>q.id===m.id);if(!y)return;y.current=(y.current||0)+n;(y.log??=[]).push([day(),n,me,'new']);(p.incomes??=[]).push({id:uid(),name:'Para '+m.name,amount:n,date:day(),by:me,goal:m.id})},'Guardado em '+m.name)}
   case 'gasto':{const n=Math.round(x.value*100);if(!n)return false
    a.did('anotou o gasto '+x.text+' ('+money(n)+')');return a.change(p=>{(p.expenses??=[]).push({id:uid(),name:x.text.slice(0,50),amount:n,date:day(),paidBy:me,cat:'Outros',split:null,by:me})},'Gasto anotado')}
   case 'recado':{a.did('deixou um recado: '+x.text.slice(0,60));const ok=await a.change(p=>{(p.notes??=[]).push({id:uid(),text:x.text.slice(0,140),by:me,at:day()});p.notes=p.notes.slice(-30)},'Recado deixado');if(ok)a.notify(a.everyone(),'deixou um recado na Family.','note');return ok}
   case 'agenda':{const date=dateOf(x);if(!date)return false;a.did('marcou '+x.text+' na agenda');return a.change(p=>{(p.events??=[]).push({id:uid(),name:x.text.slice(0,60),kind:'event',date,time:x.time||'',place:'',yearly:false,who:null,by:me})},'Salvo na agenda')}
  }
  return false
 }
 // Botões nas mensagens do chat: Confirmar e Descartar.
 if(typeof Records!=='undefined'){const base=Records.controls;Records.controls=(m,j)=>m.gact?'<div class="recordActions">'+btn('gact-ok',j,'Confirmar','chip')+btn('gact-no',j,'Descartar','chip')+'</div>':base(m,j)}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="gact-ok"],[data-act="gact-no"]');if(!b||talk<0)return
  const m=LOG()[talk]?.[b.dataset.v];if(!m?.gact)return
  if(b.dataset.act==='gact-no'){delete m.gact;m.text='Ação descartada.';save();messages();return}
  b.disabled=true;const ok=await run(m.gact)
  if(ok){delete m.gact;m.text='Feito: '+m.text.replace(/^./,c=>c.toLowerCase());save();messages()}else{b.disabled=false;note('Não consegui fazer isso no grupo. Confira e tente de novo.',null,'error')}
 })
 return {mine,section,count,groupLines,describe,agentFor,run}
})()
