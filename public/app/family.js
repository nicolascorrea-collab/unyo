// Unyo Família (Premium): casa organizada junto, com tarefas em rodízio, lista de compras, hábitos da família,
// dinheiro da casa (quem pagou, quem deve, metas juntos) e agenda.
const Family=(()=>{
 let G
 const today=()=>day()
 // Casa: tarefas (com responsável fixo ou rodízio) e lista de compras.
 function home(a){
  const g=a.g(),tasks=a.list('tasks').slice().sort((x,y)=>(x.done-y.done)||(x.date||'9').localeCompare(y.date||'9')),shop=a.list('shop')
  const mine=tasks.filter(t=>!t.done&&t.owner===g.me).length
  return '<div class="teamhead"><span>'+(mine?mine+(mine>1?' tarefas suas':' tarefa sua'):'Nenhuma tarefa sua')+'</span>'+btn('fam-task',-1,icon('plus',16)+'Tarefa','soft')+'</div>'+
   (tasks.length?tasks.map(t=>'<div class="trow'+(t.done?' done':'')+'">'+btn('fam-done',t.id,icon('check',15),'check',(t.done?'Reabrir ':'Concluir ')+esc(t.name))+
    btn('fam-task',t.id,'<b>'+esc(t.name)+'</b><small>'+(t.date?(t.date===today()?'Hoje':fmt(t.date,{weekday:'short',day:'numeric'}))+' · ':'')+a.dot(t.owner)+a.who(t.owner)+(t.rotate?.length>1?' · ↻ rodízio':'')+(t.repeat?' · '+({day:'todo dia',week:'toda semana'})[t.repeat]:'')+'</small>','tmain')+'</div>').join('')
   :'<p class="empty">Divida as tarefas da casa. Com rodízio, cada vez é a vez de alguém.</p>')+
   '<div class="teamhead"><span>Lista de compras'+(shop.filter(x=>!x.done).length?' · '+shop.filter(x=>!x.done).length:'')+'</span>'+(shop.some(x=>x.done)?btn('fam-shopclear',0,'Limpar comprados','link'):'')+'</div>'+
   '<form class="shopadd" data-fam="shop"><input name="item" maxlength="50" placeholder="Adicionar item (ex.: leite)" aria-label="Item da lista de compras"><button class="round" aria-label="Adicionar">'+icon('plus',18)+'</button></form>'+
   shop.slice().sort((x,y)=>x.done-y.done).map(x=>'<div class="trow'+(x.done?' done':'')+'">'+btn('fam-shop',x.id,icon('check',15),'check',(x.done?'Desmarcar ':'Comprado: ')+esc(x.name))+'<span class="tmain"><b>'+esc(x.name)+'</b><small>'+a.who(x.by)+'</small></span>'+btn('fam-shopdel',x.id,icon('x',14),'round mini','Tirar '+esc(x.name))+'</div>').join('')
 }
 // Hábitos da família: cada pessoa marca o seu dia.
 function habits(a){
  const g=a.g(),h=a.list('habits'),d=today()
  return '<div class="teamhead"><span>Hábitos da família</span>'+btn('fam-habit',-1,icon('plus',16)+'Hábito','soft')+'</div>'+
   (h.length?h.map(x=>{const who=(x.members?.length?x.members:g.members.map(m=>m.id)),done=who.filter(id=>(x.log?.[d]||[]).includes(id)).length
    return '<div class="trow">'+btn('fam-hmark',x.id,icon('check',15),'check'+((x.log?.[d]||[]).includes(g.me)?' on':''),'Marcar '+esc(x.name))+btn('fam-habit',x.id,'<b>'+esc(x.name)+'</b><small>Hoje: '+done+' de '+who.length+' · '+who.map(id=>a.dot(id)+((x.log?.[d]||[]).includes(id)?'✓':'')).join(' ')+'</small>','tmain')+'</div>'}).join('')
   :'<p class="empty">Ex.: jantar juntos, 10 minutos de leitura, caminhar no fim de semana.</p>')
 }
 // Dinheiro da casa: gastos divididos, quem deve quem, e metas juntos.
 function balances(a){
  const g=a.g(),bal=Object.fromEntries(g.members.map(m=>[m.id,0]))
  for(const x of a.list('expenses')){
   const parts=(x.split?.length?x.split:g.members.map(m=>m.id)).filter(id=>id in bal);if(!parts.length)continue
   const each=Math.floor(x.amount/parts.length);let rest=x.amount-each*parts.length
   if(x.paidBy in bal)bal[x.paidBy]+=x.amount
   for(const id of parts){bal[id]-=each+(rest>0?1:0);rest--}
  }
  // Acerto mínimo: quem deve paga para quem tem a receber.
  const pos=Object.entries(bal).filter(([,v])=>v>0).map(([id,v])=>[id,v]),neg=Object.entries(bal).filter(([,v])=>v<0).map(([id,v])=>[id,-v]),moves=[]
  for(const n of neg)for(const p of pos){if(!n[1])break;const t=Math.min(n[1],p[1]);if(t>0){moves.push({from:n[0],to:p[0],amount:t});n[1]-=t;p[1]-=t}}
  return moves
 }
 function money_(a){
  const m=today().slice(0,7),ex=a.list('expenses'),month=ex.filter(x=>x.date.slice(0,7)===m),total=month.reduce((s,x)=>s+x.amount,0),moves=balances(a),goals=a.list('goals')
  return '<div class="sublines"><div><span>Gastos da casa no mês</span><b>'+money(total)+'</b></div></div>'+
   '<div class="teamhead"><span>Acertos</span></div>'+(moves.length?moves.map(x=>'<div class="trow">'+'<span class="tmain"><b>'+a.who(x.from)+' → '+a.who(x.to)+'</b><small>'+(x.from===a.g().me?'Você paga':'A receber ou entre vocês')+'</small></span><em class="tval">'+money(x.amount)+'</em>'+btn('fam-settle',x.from+'|'+x.to+'|'+x.amount,'Acertado','chip')+'</div>').join(''):'<p class="empty">Tudo acertado entre vocês.</p>')+
   '<div class="teamhead"><span>Gastos da casa</span>'+btn('fam-exp',-1,icon('plus',16)+'Gasto','soft')+'</div>'+
   (ex.length?ex.slice().sort((x,y)=>y.date.localeCompare(x.date)).slice(0,30).map(x=>'<div class="trow">'+btn('fam-exp',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · pago por '+a.who(x.paidBy).toLowerCase().replace('você','você')+(x.split?.length&&x.split.length<a.g().members.length?' · dividido por '+x.split.length:'')+'</small>','tmain')+'<em class="tval">'+(x.settle?'↔ ':'')+money(x.amount)+'</em></div>').join(''):'<p class="empty">Anote as contas da casa e quem pagou: a Unyo calcula quanto cada um deve.</p>')+
   '<div class="teamhead"><span>Metas juntos</span>'+btn('fam-goal',-1,icon('plus',16)+'Meta','soft')+'</div>'+
   (goals.length?goals.map(x=>{const p=Math.min(100,Math.round((x.current||0)*100/x.target));return '<div class="goal"><button type="button" class="grow gopen" data-act="fam-goal" data-v="'+x.id+'"><b>'+esc(x.name)+'</b><span>'+money(x.current||0)+' de '+money(x.target)+'</span></button><div class="gbar"><i style="width:'+p+'%"></i></div><div class="gact"><span>'+p+'%</span>'+(p<100?btn('fam-give',x.id,'Guardei','chip'):'')+'</div></div>'}).join(''):'<p class="empty">Ex.: viagem de férias, reserva da casa, reforma.</p>')+
   '<p class="fine">O dinheiro da casa fica separado das suas finanças pessoais do Nico.</p>'
 }
 function agenda(a){
  const ev=a.list('events').filter(x=>x.date>=today()).sort((x,y)=>(x.date+(x.time||'')).localeCompare(y.date+(y.time||'')))
  return '<div class="teamhead"><span>Próximos compromissos</span>'+btn('fam-event',-1,icon('plus',16)+'Compromisso','soft')+'</div>'+
   (ev.length?ev.slice(0,30).map(x=>'<div class="trow">'+btn('fam-event',x.id,'<b>'+esc(x.name)+'</b><small>'+(x.date===today()?'Hoje':fmt(x.date,{weekday:'short',day:'numeric',month:'short'}))+(x.time?' · '+x.time:'')+(x.who?.length?' · '+x.who.map(id=>a.dot(id)+a.who(id)).join(', '):'')+'</small>','tmain')+'</div>').join('')
   :'<p class="empty">Aniversários, reuniões da escola, consultas, viagens: tudo num lugar só.</p>')
 }
 function forms(e){
  const b=e.target.closest('[data-act^="fam-"]');if(!b||!G?.data)return
  const a=G.api,g=a.g(),v=b.dataset.v
  const find=(k,id)=>a.list(k).find(x=>x.id===id)
  switch(b.dataset.act){
   case 'fam-task':{const t=find('tasks',v)
    a.form(t?'Tarefa da casa':'Nova tarefa da casa',field('Tarefa','name',t?.name||'','text','required maxlength="60" placeholder="Ex.: Lavar a louça"')+field('Data (opcional)','date',t?.date||'','date')+
     '<label>Repetir<select name="repeat"><option value="">Não repete</option><option value="day"'+(t?.repeat==='day'?' selected':'')+'>Todo dia</option><option value="week"'+(t?.repeat==='week'?' selected':'')+'>Toda semana</option></select></label>'+
     a.memberSelect('owner',t?.owner||g.me,'Quem faz (agora)')+'<label class="toggle"><input type="checkbox" name="rot"'+(t?.rotate?.length>1?' checked':'')+'> Rodízio: depois de feita, passa para a próxima pessoa</label>',
     d=>a.change(p=>{const L=p.tasks??=[],x=L.find(q=>q.id===v),val={name:d.name.trim(),date:d.date||'',repeat:d.repeat||'',owner:d.owner,rotate:d.rot?g.members.map(m=>m.id):null};if(x)Object.assign(x,val);else L.push({id:a.uid(),...val,done:false,by:g.me})},t?'Tarefa salva':'Tarefa criada'),t?'tasks|'+v:null);break}
   case 'fam-done':a.change(p=>{const t=(p.tasks||[]).find(x=>x.id===v);if(!t)return
     if(!t.done&&(t.repeat||t.rotate?.length>1)){
      // Repetir e rodízio: em vez de concluir, já agenda a próxima vez (e passa a vez, se for rodízio).
      const nd=t.repeat?shift(t.date||today(),t.repeat==='day'?1:7):t.date
      if(t.rotate?.length>1){const i=t.rotate.indexOf(t.owner);t.owner=t.rotate[(i+1)%t.rotate.length]}
      t.date=nd;t.last={by:g.me,at:today()}
     }else t.done=!t.done},null);break
   case 'fam-shop':a.change(p=>{const x=(p.shop||[]).find(q=>q.id===v);if(x)x.done=!x.done},null);break
   case 'fam-shopdel':a.change(p=>{p.shop=(p.shop||[]).filter(q=>q.id!==v)},null);break
   case 'fam-shopclear':a.change(p=>{p.shop=(p.shop||[]).filter(q=>!q.done)},'Lista limpa');break
   case 'fam-habit':{const h=find('habits',v)
    a.form(h?'Hábito da família':'Novo hábito da família',field('Hábito','name',h?.name||'','text','required maxlength="50" placeholder="Ex.: Jantar juntos"')+a.memberChecks('m',h?.members),
     d=>{const ms=a.picked(d,'m');if(!ms.length){note('Escolha pelo menos uma pessoa.',null,'error');return false}return a.change(p=>{const L=p.habits??=[],x=L.find(q=>q.id===v);if(x)Object.assign(x,{name:d.name.trim(),members:ms});else L.push({id:a.uid(),name:d.name.trim(),members:ms,log:{}})},'Hábito salvo')},h?'habits|'+v:null);break}
   case 'fam-hmark':a.change(p=>{const x=(p.habits||[]).find(q=>q.id===v);if(!x)return;x.log??={};const d=today(),L=x.log[d]??=[];x.log[d]=L.includes(g.me)?L.filter(id=>id!==g.me):[...L,g.me]
     for(const k of Object.keys(x.log))if(k<shift(d,-60))delete x.log[k]},null);break
   case 'fam-exp':{const x=find('expenses',v)
    a.form(x?'Gasto da casa':'Novo gasto da casa',field('O que foi','name',x?.name||'','text','required maxlength="50" placeholder="Ex.: Mercado do mês"')+field('Valor','amount',x?(x.amount/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','required inputmode="decimal" placeholder="0,00"')+field('Data','date',x?.date||today(),'date','required')+
     a.memberSelect('paidBy',x?.paidBy||g.me,'Quem pagou')+a.memberChecks('s',x?.split),
     d=>{const v2=amountOf(d.amount),ms=a.picked(d,'s');if(!v2){note('Confira o valor.',null,'error');return false}if(!ms.length){note('Escolha quem divide.',null,'error');return false}
      return a.change(p=>{const L=p.expenses??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),amount:v2,date:d.date,paidBy:d.paidBy,split:ms.length===g.members.length?null:ms};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:g.me})},'Gasto anotado')},x?'expenses|'+v:null);break}
   case 'fam-settle':{const [from,to,amt]=v.split('|');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirmar';return}
    a.change(p=>{(p.expenses??=[]).push({id:a.uid(),name:'Acerto',amount:+amt,date:today(),paidBy:from,split:[to],settle:true,by:g.me})},'Acerto registrado');break}
   case 'fam-goal':{const x=find('goals',v)
    a.form(x?'Meta juntos':'Nova meta juntos',field('Meta','name',x?.name||'','text','required maxlength="50" placeholder="Ex.: Viagem de férias"')+field('Quanto juntar','target',x?(x.target/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','required inputmode="decimal" placeholder="0,00"'),
     d=>{const t=amountOf(d.target);if(!t){note('Confira o valor.',null,'error');return false}return a.change(p=>{const L=p.goals??=[],y=L.find(q=>q.id===v);if(y)Object.assign(y,{name:d.name.trim(),target:t});else L.push({id:a.uid(),name:d.name.trim(),target:t,current:0,log:[]})},'Meta salva')},x?'goals|'+v:null);break}
   case 'fam-give':{const x=find('goals',v)
    a.form('Guardar para '+esc(x.name),field('Quanto','amount','','text','required inputmode="decimal" placeholder="0,00"'),d=>{const n=amountOf(d.amount);if(!n){note('Confira o valor.',null,'error');return false}
     return a.change(p=>{const y=(p.goals||[]).find(q=>q.id===v);if(y){y.current=(y.current||0)+n;(y.log??=[]).push([today(),n,g.me])}},'+'+money(n)+' na meta')});break}
   case 'fam-event':{const x=find('events',v)
    a.form(x?'Compromisso':'Novo compromisso',field('O quê','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Reunião da escola"')+'<div class="two">'+field('Data','date',x?.date||today(),'date','required')+field('Horário (opcional)','time',x?.time||'','time')+'</div>'+a.memberChecks('w',x?.who),
     d=>a.change(p=>{const L=p.events??=[],y=L.find(q=>q.id===v),val={name:d.name.trim(),date:d.date,time:d.time||'',who:a.picked(d,'w')};if(y)Object.assign(y,val);else L.push({id:a.uid(),...val,by:g.me})},'Compromisso salvo'),x?'events|'+v:null);break}
  }
 }
 document.addEventListener('click',forms)
 document.addEventListener('submit',e=>{
  const f=e.target.closest('form[data-fam="shop"]');if(!f)return
  e.preventDefault();const name=f.item.value.trim();if(!name||!G?.data)return
  const a=G.api;f.item.value=''
  a.change(p=>{(p.shop??=[]).push({id:a.uid(),name:name.slice(0,50),done:false,by:a.g().me})},null)
 })
 G=Group('family',{
  feature:'family',label:'Família',create:'Criar a família',nameLabel:'Nome da família',namePh:'Ex.: Família Correa',ownerLabel:'criou a família',
  wall:'Só o que está aqui é da família. Sua saúde, suas finanças pessoais e seu diário continuam só seus.',
  pitch:{title:'Unyo Família',faces:[6,0,5],lead:'Chame quem mora com você e organizem a casa juntos, cada um com a própria equipe de assistentes.',items:['Tarefas da casa com rodízio','Lista de compras compartilhada','Hábitos da família','Gastos da casa: quem pagou e quem deve','Metas juntos e agenda da família']},
  tabs:[['home','Casa',home],['habits','Hábitos',habits],['money','Dinheiro',money_],['agenda','Agenda',agenda]]
 })
 return {page:()=>G.page(),group:G}
})()
