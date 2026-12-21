// Plano Business: empresa com várias pessoas. Cada pessoa tem a própria família de assistentes;
// a empresa compartilha só o que é dela (tarefas, funil e caixa). Saúde, finanças pessoais e diário nunca vão para a empresa.
const Team=(()=>{
 const COLORS=['#5634b5','#036853','#204eb8','#a13a11','#af225a','#875100','#0b6e7d','#6b4bd6']
 const STAGES=['Contato','Proposta','Negociação','Ganha','Perdida']
 let org=null,loading=false,timer=null,section='tasks'
 const rpc=(name,body={})=>call('/rest/v1/rpc/'+name,{body})
 const P=()=>org.payload??={}
 const list=k=>P()[k]??=[]
 const person=id=>org.members.find(m=>m.id===id)
 const who=id=>person(id)?.name||'Alguém'
 const uid=()=>crypto.randomUUID().slice(0,12)
 const shortName=n=>esc(String(n).split(' ')[0])
 // Família de assistentes de uma pessoa: os sete rostinhos com a cor dela.
 const family=(m,size=22)=>'<span class="tfamily" style="--pc:'+COLORS[m.color%8]+'">'+[6,0,1,2,3,4,5].map(i=>face(i,size)).join('')+'</span>'
 async function load(){
  loading=true
  try{org=await rpc('org_load')}catch(e){org=undefined;throw e}finally{loading=false}
  return org
 }
 // Salvar com segurança: busca a versão mais nova, aplica a mudança e grava. Se outra pessoa salvou no meio, tenta de novo.
 async function change(fn,msg){
  for(let k=0;k<3;k++){
   await load();if(!org)return
   fn(P())
   try{org.rev=await rpc('org_save',{p_rev:org.rev,p_payload:org.payload});if(msg)note(msg);draw();return true}
   catch(e){if(e!==409)break}
  }
  note('Não foi possível salvar na empresa. Confira a conexão.',null,'error');draw()
 }
 function open(s){
  if(s)section=s
  if(!user)return modal('Empresa','<p>O plano Business junta você e sua equipe, cada pessoa com a própria família de assistentes.</p><p class="fine">Entre na sua conta para criar ou entrar numa empresa.</p>'+btn('access','login','Entrar','primary wide'))
  modal('Empresa','<p class="fine">Carregando…</p>')
  dlg.classList.add('teamdlg')
  load().then(draw).catch(e=>{$('#inside .fine').textContent=e===403?'Ative sua conta com o convite para usar a empresa.':'Não foi possível abrir a empresa agora.'})
  clearInterval(timer);timer=setInterval(()=>{if(!dlg.open||!dlg.classList.contains('teamdlg')){clearInterval(timer);return}if(!loading)load().then(draw).catch(()=>{})},30000)
 }
 dlg.addEventListener('close',()=>{dlg.classList.remove('teamdlg');clearInterval(timer)})
 function draw(){
  if(!dlg.open||!dlg.classList.contains('teamdlg'))return
  const inside=$('#inside'),title=inside.querySelector('h2')
  const body=org?home():start()
  if(title)title.textContent=org?org.name:'Empresa'
  inside.querySelector('.teambody')?.remove();inside.querySelector('.fine:not(.keep)')?.remove()
  inside.insertAdjacentHTML('beforeend','<div class="teambody">'+body+'</div>')
 }
 // Sem empresa: criar ou entrar com convite.
 function start(){
  return '<div class="teamhero">'+[3,6,1].map(i=>face(i,52)).join('')+'</div>'+
   '<p><b>Unyo Business</b>: você e sua equipe, cada pessoa com a própria família de assistentes, trabalhando no mesmo funil, caixa e lista de tarefas.</p>'+
   '<ul class="subitems">'+['Até 20 pessoas por empresa','Tarefas com responsável, funil de vendas e caixa compartilhados','Saúde, finanças pessoais e diário nunca vão para a empresa'].map(x=>'<li>'+icon('check',15)+x+'</li>').join('')+'</ul>'+
   btn('team-create',0,'Criar minha empresa','primary wide')+btn('team-join',0,'Tenho um código de convite','wide soft')+
   '<p class="fine keep">No beta, o Business está liberado para teste, sem cobrança.</p>'
 }
 function home(){
  const me=person(org.me)||{color:0}
  const tabs=[['tasks','Tarefas'],['deals','Funil'],['cash','Caixa'],['people','Pessoas']]
  return '<div class="teamtabs" role="tablist">'+tabs.map(([k,l])=>'<button type="button" role="tab" aria-selected="'+(section===k)+'" class="'+(section===k?'on':'')+'" data-act="team-tab" data-v="'+k+'">'+l+'</button>').join('')+'</div>'+
   ({tasks,deals,cash,people})[section]()+
   '<div class="teamwall">'+icon('team',16)+'<span>Só o que está aqui é da empresa. Sua saúde, suas finanças pessoais e seu diário continuam só seus.</span></div>'
 }
 function tasks(){
  const a=list('tasks').slice().sort((x,y)=>(x.done-y.done)||(x.date||'').localeCompare(y.date||''))
  const mine=a.filter(t=>t.owner===org.me&&!t.done).length
  return '<div class="teamhead"><span>'+(mine?mine+(mine>1?' tarefas suas em aberto':' tarefa sua em aberto'):'Nenhuma tarefa sua em aberto')+'</span>'+btn('team-task',-1,icon('plus',16)+'Tarefa','soft')+'</div>'+
   (a.length?a.map(t=>{const m=person(t.owner)||{color:0,name:'?'}
    return '<div class="trow'+(t.done?' done':'')+'">'+btn('team-done',t.id,icon('check',15),'check',(t.done?'Reabrir ':'Concluir ')+esc(t.name))+
     btn('team-task',t.id,'<b>'+esc(t.name)+'</b><small>'+(t.date?fmt(t.date,{day:'numeric',month:'short'})+' · ':'')+'<i class="tdot" style="background:'+COLORS[m.color%8]+'"></i>'+(t.owner===org.me?'Você':shortName(m.name))+(t.by&&t.by!==t.owner?' · pedido por '+(t.by===org.me?'você':shortName(who(t.by))):'')+'</small>','tmain')+'</div>'}).join('')
   :'<p class="empty">Crie a primeira tarefa e escolha quem cuida dela.</p>')
 }
 function deals(){
  const a=list('deals'),open_=a.filter(d=>d.stage<3),won=a.filter(d=>d.stage===3)
  const sum=x=>x.reduce((s,d)=>s+(d.amount||0),0)
  return '<div class="sublines"><div><span>Em aberto</span><b>'+money(sum(open_))+'</b></div><div><span>Ganhas</span><b>'+money(sum(won))+'</b></div></div>'+
   '<div class="teamhead"><span>'+open_.length+(open_.length===1?' oportunidade aberta':' oportunidades abertas')+'</span>'+btn('team-deal',-1,icon('plus',16)+'Oportunidade','soft')+'</div>'+
   (a.length?a.slice().sort((x,y)=>(x.stage>=3)-(y.stage>=3)||y.amount-x.amount).map(d=>{const m=person(d.owner)||{color:0,name:'?'}
    return '<div class="trow'+(d.stage===4?' done':'')+'">'+btn('team-deal',d.id,'<b>'+esc(d.name)+'</b><small><span class="stage s'+d.stage+'">'+STAGES[d.stage]+'</span> · <i class="tdot" style="background:'+COLORS[m.color%8]+'"></i>'+(d.owner===org.me?'Você':shortName(m.name))+'</small>','tmain')+'<em class="tval">'+money(d.amount)+'</em></div>'}).join('')
   :'<p class="empty">Anote o primeiro cliente e quem vai cuidar dele.</p>')
 }
 function cash(){
  const a=list('cash').slice().sort((x,y)=>y.date.localeCompare(x.date)),m=day().slice(0,7)
  const month=a.filter(x=>x.date.slice(0,7)===m),inn=month.filter(x=>x.amount>0).reduce((s,x)=>s+x.amount,0),out=-month.filter(x=>x.amount<0).reduce((s,x)=>s+x.amount,0)
  return '<div class="sublines"><div><span>Entradas no mês</span><b class="pos">'+money(inn)+'</b></div><div><span>Saídas no mês</span><b>'+money(out)+'</b></div><div><span>Resultado</span><b>'+(inn-out<0?'−':'')+money(Math.abs(inn-out))+'</b></div></div>'+
   '<div class="teamhead"><span>Movimentações da empresa</span>'+btn('team-cash',-1,icon('plus',16)+'Lançar','soft')+'</div>'+
   (a.length?a.slice(0,40).map(x=>'<div class="trow">'+btn('team-cash',x.id,'<b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+(x.by===org.me?'você':shortName(who(x.by)))+'</small>','tmain')+'<em class="tval'+(x.amount>0?' pos':'')+'">'+(x.amount>0?'+':'−')+money(Math.abs(x.amount))+'</em></div>').join('')
   :'<p class="empty">Nenhuma movimentação ainda. O caixa pessoal de cada um continua separado.</p>')
 }
 function people(){
  return '<div class="teamhead"><span>'+org.members.length+(org.members.length>1?' pessoas':' pessoa')+'</span>'+(org.owner?btn('team-invite',0,icon('plus',16)+'Convidar','soft'):'')+'</div>'+
   org.members.map(m=>'<div class="tperson">'+family(m)+'<div><b>'+(m.id===org.me?'Você':esc(m.name))+'</b><small>Família '+(m.id===org.me?'sua':'da '+shortName(m.name))+(m.role==='owner'?' · dona ou dono':'')+'</small></div>'+
    (org.owner&&m.id!==org.me?btn('team-remove',m.id,icon('x',16),'round mini','Tirar '+esc(m.name)+' da empresa'):'')+'</div>').join('')+
   (org.owner?btn('team-rename',0,'Mudar o nome da empresa','wide link'):'')+btn('team-leave',0,'Sair da empresa','danger wide')
 }
 const members=sel=>'<label>Responsável<select name="owner">'+org.members.map(m=>'<option value="'+m.id+'"'+(m.id===sel?' selected':'')+'>'+(m.id===org.me?'Você':esc(m.name))+'</option>').join('')+'</select></label>'
 // Formulários abrem por cima e voltam para a empresa ao salvar.
 function sub(title,html,onSave,del){
  modal(title,'<form>'+html+submit('Salvar')+'</form>'+(del?btn('team-del',del,'Excluir','danger wide'):'')+btn('team-back',0,'Voltar','wide link'),async d=>{const ok=await onSave(d);if(ok!==false){open()}})
 }
 function taskForm(id){
  const t=list('tasks').find(x=>x.id===id)
  sub(t?'Tarefa da empresa':'Nova tarefa da empresa',field('Tarefa','name',t?.name||'','text','required maxlength="70" placeholder="Ex.: Enviar orçamento para a Clara"')+field('Data (opcional)','date',t?.date||'','date')+members(t?.owner||org.me),
   d=>change(p=>{const a=p.tasks??=[];const x=a.find(q=>q.id===id);const v={name:d.name.trim(),date:d.date||'',owner:d.owner};if(x)Object.assign(x,v);else a.push({id:uid(),...v,done:false,by:org.me})},t?'Tarefa salva':d.owner===org.me?'Tarefa criada':'Tarefa enviada para '+shortName(who(d.owner))),t?'tasks:'+id:null)
 }
 function dealForm(id){
  const x=list('deals').find(q=>q.id===id)
  sub(x?'Oportunidade':'Nova oportunidade',field('Cliente ou negócio','name',x?.name||'','text','required maxlength="60"')+field('Valor (opcional)','amount',x?.amount?(x.amount/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','inputmode="decimal" placeholder="0,00"')+
   '<label>Etapa<select name="stage">'+STAGES.map((s,i)=>'<option value="'+i+'"'+((x?.stage??0)===i?' selected':'')+'>'+s+'</option>').join('')+'</select></label>'+members(x?.owner||org.me),
   d=>change(p=>{const a=p.deals??=[];const y=a.find(q=>q.id===id);const v={name:d.name.trim(),amount:amountOf(d.amount),stage:+d.stage,owner:d.owner};if(y)Object.assign(y,v);else a.push({id:uid(),...v,by:org.me,created:day()})},'Funil atualizado'),x?'deals:'+id:null)
 }
 function cashForm(id){
  const x=list('cash').find(q=>q.id===id)
  sub(x?'Movimentação':'Lançar no caixa da empresa','<label>Tipo<select name="kind"><option value="1"'+(x?.amount>0?' selected':'')+'>Entrada</option><option value="-1"'+(x&&x.amount<0?' selected':'')+'>Saída</option></select></label>'+
   field('Descrição','name',x?.name||'','text','required maxlength="60" placeholder="Ex.: Venda para a Clara"')+field('Valor','amount',x?(Math.abs(x.amount)/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):'','text','required inputmode="decimal" placeholder="0,00"')+field('Data','date',x?.date||day(),'date','required'),
   d=>{const v=amountOf(d.amount);if(!v){note('Confira o valor.',null,'error');return false}
    return change(p=>{const a=p.cash??=[];const y=a.find(q=>q.id===id);const w={name:d.name.trim(),amount:v*(+d.kind),date:d.date};if(y)Object.assign(y,w);else a.push({id:uid(),...w,by:org.me})},'Caixa atualizado')},x?'cash:'+id:null)
 }
 async function invite(){
  try{
   const code=await rpc('org_invite'),text='Entre na nossa empresa no Unyo! Abra '+location.origin+location.pathname+' , crie sua conta e, em Empresa, use o código '+code+' (vale 7 dias).'
   modal('Convite para a empresa','<p>Mande este código para a pessoa. Ele vale por 7 dias e funciona uma vez.</p><div class="invcode">'+code+'</div>'+
    '<a class="primary wide btnlink" href="https://wa.me/?text='+encodeURIComponent(text)+'" target="_blank" rel="noopener">Mandar pelo WhatsApp</a>'+btn('team-copy',code,'Copiar código','wide soft')+
    '<p class="fine">A pessoa também precisa ter acesso ao beta da Unyo.</p>'+btn('team-back',0,'Voltar','wide link'))
  }catch(e){note(e===429||e===400?'A empresa já tem 20 pessoas.':'Não foi possível criar o convite agora.',null,'error')}
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act^="team-"]');if(!b)return
  const v=b.dataset.v
  switch(b.dataset.act){
   case 'team-open':open();break
   case 'team-tab':section=v;draw();break
   case 'team-back':open();break
   case 'team-task':taskForm(v);break
   case 'team-deal':dealForm(v);break
   case 'team-cash':cashForm(v);break
   case 'team-done':change(p=>{const t=(p.tasks||[]).find(x=>x.id===v);if(t)t.done=!t.done},null);break
   case 'team-del':{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Toque de novo para excluir';return}const [k,id]=v.split(':');await change(p=>{p[k]=(p[k]||[]).filter(x=>x.id!==id)},'Excluído');open();break}
   case 'team-invite':invite();break
   case 'team-copy':navigator.clipboard?.writeText(v).then(()=>note('Código copiado'),()=>note('Não foi possível copiar.',null,'error'));break
   case 'team-create':modal('Criar empresa','<form>'+field('Nome da empresa','org','','text','required maxlength="60" placeholder="Ex.: Doces da Ana"')+field('Como a equipe te chama','display',(state.name||'').split(' ')[0],'text','required maxlength="30"')+submit('Criar')+'</form>'+btn('team-back',0,'Voltar','wide link'),async d=>{
     try{org=await rpc('org_create',{p_name:d.org,p_display:d.display});note('Empresa criada!');open('people')}catch(e){note(e===409?'Você já está numa empresa.':'Não foi possível criar agora.',null,'error')}});break
   case 'team-join':modal('Entrar numa empresa','<form>'+field('Código de convite','code','','text','required autocapitalize="characters" autocomplete="off" maxlength="12"')+field('Como a equipe te chama','display',(state.name||'').split(' ')[0],'text','required maxlength="30"')+submit('Entrar')+'</form>'+btn('team-back',0,'Voltar','wide link'),async d=>{
     try{org=await rpc('org_join',{p_code:d.code,p_display:d.display});note('Boas-vindas à '+org.name+'!');open('tasks')}catch(e){note(e===409?'Você já está numa empresa.':'Código inválido ou vencido.',null,'error')}});break
   case 'team-rename':modal('Nome da empresa','<form>'+field('Nome','org',org.name,'text','required maxlength="60"')+submit('Salvar')+'</form>'+btn('team-back',0,'Voltar','wide link'),async d=>{try{await rpc('org_rename',{p_name:d.org});note('Nome salvo')}catch{note('Não foi possível salvar.',null,'error')}open('people')});break
   case 'team-remove':{if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure');note('Toque de novo para tirar '+who(v)+' da empresa.');return}try{await rpc('org_remove',{p_user:v});note('Pessoa removida')}catch{note('Não foi possível remover.',null,'error')}open('people');break}
   case 'team-leave':{if(!b.dataset.sure){b.dataset.sure=1;b.textContent=org.owner&&org.members.length===1?'Toque de novo: a empresa e os dados dela serão apagados':'Toque de novo para sair';return}try{await rpc('org_leave');org=null;note('Você saiu da empresa');open()}catch{note('Não foi possível sair agora.',null,'error')}break}
  }
 })
 // Cartão de entrada na área do Zuri.
 function panel(){
  return '<section class="workPanel teampanel"><div class="workTitle"><h2>Empresa</h2>'+btn('team-open',0,'Abrir','soft')+'</div><div class="tpanelfaces">'+[3,6,1].map(i=>face(i,30)).join('')+'</div><p class="fine">Business: você e sua equipe, cada um com a própria família de assistentes, no mesmo funil, caixa e tarefas.</p></section>'
 }
 return {open,panel,COLORS}
})()
