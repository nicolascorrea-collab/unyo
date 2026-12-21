// Primeiros passos: na conta nova, a Unyo pergunta o que a pessoa quer organizar e configura o app
// (meta de água escolhida por ela, horários, finanças, cartões do Início). Dá para refazer em Meu perfil.
const Onboard=(()=>{
 const AREAS=[
  ['tasks','Tarefas e rotina',2],['habits','Hábitos',0],['health','Saúde e água',0],['finance','Finanças',1],
  ['study','Estudos',4],['business','Meu negócio ou ideia',3],['leisure','Lazer',5],['family','Family: casa e família',6],['team','Business: minha equipe',3]]
 const HABITS=['Beber água','Ler 10 minutos','Caminhar','Meditar','Alongar','Dormir no horário']
 const WATER=[['0','Não acompanhar'],['1500','1,5 L'],['2000','2 L'],['2500','2,5 L'],['3000','3 L'],['kg','Calcular pelo meu peso']]
 const CUPS=[200,250,300,350,500]
 let a=null,step=0
 const P=()=>state.profile??={}
 const has=k=>a.areas.includes(k)
 const chips=(legend,name,opts,type='checkbox',on=()=>false)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+opts.map(([v,t])=>'<label><input type="'+type+'" name="'+name+(type==='checkbox'?'_'+v:'')+'" value="'+esc(v)+'" '+(on(v)?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>'
 const time=(label,name,v)=>field(label,name,v,'time','')
 const num=(label,name,v,extra)=>field(label,name,v??'','number','inputmode="decimal" '+extra)
 // Quais passos aparecem depende das áreas escolhidas no primeiro.
 const steps=()=>['start',has('health')&&'health',has('finance')&&'finance',(has('tasks')||has('habits'))&&'routine',has('study')&&'study',has('business')&&'business','end'].filter(Boolean)
 const head=(i,text)=>{const s=steps(),n=s.indexOf(s[step])
  return '<div class="stepName">Passo '+(n+1)+' de '+s.length+'</div><div class="onbProgress" aria-label="Passo '+(n+1)+' de '+s.length+'">'+s.map((_,j)=>'<i class="'+(j<=n?'on':'')+'"></i>').join('')+'</div><div class="tourhead">'+face(i,72)+'<p>'+text+'</p></div>'}
 const nav=(label='Continuar')=>submit(label)+(step?btn('onb-back',0,'Voltar','wide link'):btn('onb-skip',0,'Configurar depois','wide link'))
 const forms={
  start:()=>['Boas-vindas à Unyo',head(6,'Vamos deixar o app do seu jeito. Leva um minuto e dá para mudar tudo depois.')+'<form>'+
   field('Seu nome ou apelido','name',a.name||state.name||'','text','required maxlength="16" autocomplete="given-name"')+
   chips('O que você quer organizar?','area',AREAS.map(x=>[x[0],x[1]]),'checkbox',v=>a.areas.includes(v))+nav()+'</form>',d=>{
    a.name=d.name.trim().slice(0,16);a.areas=AREAS.map(x=>x[0]).filter(k=>d['area_'+k])
    if(!a.areas.length)return warn('Escolha pelo menos uma área.')
    next()}],
  health:()=>{const h=a.health
   return ['Saúde e água',head(0,'Eu sou a Vivi. Escolha sua meta de água, ou deixe sem acompanhar.')+'<form>'+
    chips('Meta de água por dia','water',WATER,'radio',v=>v===h.water)+
    '<div class="onbKg"'+(h.water==='kg'?'':' hidden')+'>'+num('Peso em kg','weight',h.weight,'min="20" max="400" step="any"')+'<p class="fine">Usamos a estimativa geral de 35 ml por kg, entre 1,5 L e 4 L. Se você tem orientação médica sobre líquidos, siga a dela.</p></div>'+
    '<div class="onbCup"'+(h.water==='0'?' hidden':'')+'>'+chips('Tamanho do seu copo','cup',CUPS.map(c=>[String(c),c+' ml']),'radio',v=>+v===h.cup)+'</div>'+
    '<div class="two">'+time('Acordo às','wake',h.wake)+time('Durmo às','sleep',h.sleep)+'</div>'+
    '<label class="toggle"><input name="checkin" type="checkbox" '+(h.checkin?'checked':'')+'> Perguntar como foi meu dia, às 21h</label>'+nav()+'</form>',d=>{
     const kg=numberBR(d.weight||'')
     if(!d.water)return warn('Escolha sua meta de água, ou “Não acompanhar”.')
     if(d.water==='kg'&&!(kg>=20&&kg<=400))return warn('Informe seu peso em kg.')
     a.health={water:d.water||'0',weight:kg||null,cup:+d.cup||250,wake:d.wake||'07:00',sleep:d.sleep||'23:00',checkin:!!d.checkin}
     next()}]},
  finance:()=>{const f=a.finance
   return ['Finanças',head(1,'Eu sou o Nico. Valores aproximados bastam, e pode pular o que não quiser contar.')+'<form>'+
    field('Saldo atual (R$)','balance',f.balance||'','text','inputmode="decimal" placeholder="Ex.: 1.250,50"')+
    '<div class="two">'+num('Dia em que recebe','payday',f.payday,'min="1" max="31" step="1"')+num('Renda por mês (R$)','income',f.income,'min="0" step="0.01"')+'</div>'+
    num('Limite de gastos do mês (R$)','limit',f.limit,'min="0" step="0.01"')+
    '<p class="fine">Não informe dados de banco ou cartão.</p>'+nav()+'</form>',d=>{
     if(d.balance&&numberBR(d.balance.trim().replace(/^-/,''))==null)return warn('Confira o saldo atual.')
     const n=v=>v===''||v==null?null:Math.max(0,+v)
     a.finance={balance:d.balance?.trim()||'',payday:n(d.payday),income:n(d.income),limit:n(d.limit)}
     next()}]},
  routine:()=>{const r=a.routine
   return ['Seu dia',head(2,'Eu sou o Lume. Com seu horário eu encaixo as tarefas nas janelas livres.')+'<form>'+
    '<div class="two">'+time('Começo a trabalhar ou estudar','start',r.start)+time('Termino às','end',r.end)+'</div>'+
    (has('tasks')?field('Uma tarefa para hoje (opcional)','task',r.task||'','text','maxlength="80" placeholder="Ex.: Pagar a conta de luz"'):'')+
    (has('habits')?chips('Hábitos para começar (opcional)','habit',HABITS.map(x=>[x,x]),'checkbox',v=>r.habits.includes(v)):'')+nav()+'</form>',d=>{
     a.routine={start:d.start||'09:00',end:d.end||'18:00',task:(d.task||'').trim(),habits:HABITS.filter(x=>d['habit_'+x])}
     next()}]},
  study:()=>['Estudos',head(4,'Eu sou a Pipa. O que você está estudando agora?')+'<form>'+
   field('Matéria ou assunto','subject',a.study.subject||'','text','maxlength="60"')+num('Minutos por dia','minutes',a.study.minutes??25,'min="5" max="240" step="5"')+nav()+'</form>',d=>{
    a.study={subject:(d.subject||'').trim(),minutes:+d.minutes||25};next()}],
  business:()=>['Seu negócio',head(3,'Eu sou a Zuri. Me conta da sua ideia ou do seu negócio.')+'<form>'+
   field('Nome do negócio ou da ideia','bname',a.business.name||'','text','maxlength="60"')+field('O que você vende ou quer vender','offer',a.business.offer||'','text','maxlength="80"')+nav()+'</form>',d=>{
    a.business={name:(d.bname||'').trim(),offer:(d.offer||'').trim()};next()}],
  end:()=>{const push=typeof Push!=='undefined'&&user&&!Push.on()
   return ['Tudo pronto',head(6,'Seu Início vai mostrar só o que você escolheu. Em Meu perfil você refaz esta configuração quando quiser.')+
    (push?'<button type="button" class="wide" data-act="onb-push">'+icon('bell',18)+' Ligar lembretes neste aparelho</button>':'')+
    (has('family')?btn('onb-group',4,icon('team',18)+'Criar ou entrar na Family','wide'):'')+
    (has('team')?btn('onb-group',5,icon('team',18)+'Criar ou entrar no Business','wide'):'')+
    '<form>'+submit('Começar a usar')+(btn('onb-back',0,'Voltar','wide link'))+'</form>',()=>finish()]}
 }
 function show(){
  const [title,html,fn]=forms[steps()[step]]()
  modal(title,html,fn);dlg.classList.add('onboard')
 }
 function next(){step=Math.min(step+1,steps().length-1);show()}
 function apply(){
  const p=P(),areas=a.areas
  if(a.name){state.name=a.name}
  const setup=state.setup??={}
  if(has('health')){const h=a.health,track=h.water!=='0'
   const goal=h.water==='kg'?Setup.waterGoal(h.weight):track?+h.water:null
   p.health={...(p.health||{}),weight:h.weight,wake:h.wake,sleep:h.sleep,water:track,track,checkin:h.checkin,checkinAt:'21:00',goal,cup:h.cup}
   setup.health=true}
  if(has('finance')){const f=a.finance
   if(f.balance)setBalanceBR(f.balance)
   p.finance={...(p.finance||{}),payday:f.payday,income:f.income,limit:f.limit}
   setup.finance=true}
  if(has('tasks')||has('habits')){const r=a.routine
   p.focus={...(p.focus||{}),start:r.start,end:r.end,block:p.focus?.block||25};setup.focus=true
   if(r.task&&!state.tasks.some(x=>x.name===r.task&&x.date===day()))state.tasks.push({name:r.task,time:'',agent:2,date:day(),done:false})
   for(const n of r.habits)if(!state.habits.some(x=>x.name===n))state.habits.push({name:n,days:[]})}
  if(has('study')&&a.study.subject){p.study={...(p.study||{}),subject:a.study.subject,minutes:a.study.minutes};setup.study=true}
  if(has('business')&&(a.business.name||a.business.offer)){p.business={...(p.business||{}),name:a.business.name,offer:a.business.offer};setup.business=true}
  // Cartões do Início conforme as áreas.
  const on=[]
  if(has('tasks'))on.push('tasks')
  if(has('health')){if(p.health.track)on.push('water');on.push('sleep')}
  if(has('habits'))on.push('habits')
  if(has('finance'))on.push('money','spend','goals')
  if(has('health'))on.push('mood')
  const home=state.home??={};home.on=on.length?on:['tasks','habits','money']
  state.onboarded=true;state.areas=areas
 }
 function finish(){apply();if(save()){dlg.close();render(false);note('Pronto, '+(state.name||'')+'! Seu app está configurado')}}
 function start(){
  const h=P().health||{},f=P().finance||{},fo=P().focus||{}
  a={name:state.name,areas:state.areas||['tasks','habits','health','finance'],
   health:{water:state.onboarded!==true?'':h.track===false?'0':h.goal&&WATER.some(w=>+w[0]===h.goal)?String(h.goal):h.weight?'kg':'',weight:h.weight||null,cup:h.cup||250,wake:h.wake||'07:00',sleep:h.sleep||'23:00',checkin:h.checkin!==false},
   finance:{balance:'',payday:f.payday??null,income:f.income??null,limit:f.limit??null},
   routine:{start:fo.start||'09:00',end:fo.end||'18:00',task:'',habits:[]},
   study:{...(P().study||{})},business:{...(P().business||{})}}
  step=0;show()
 }
 // Conta nova (ou conta sem nada ainda) abre a configuração uma vez.
 function fresh_(){
  if(state.onboarded!==undefined)return state.onboarded===false
  const real=state.money.filter(x=>!String(x.ref||'').startsWith('unyo-plan:'))
  return !state.tasks.length&&!state.habits.length&&!real.length
 }
 function maybe(){
  if(!user||state.seed||!fresh_())return
  setTimeout(()=>{if(!dlg.open&&user&&fresh_())start()},500)
 }
 function skip(){state.onboarded=true;save();dlg.close();note('Quando quiser, configure em Meu perfil')}
 document.addEventListener('change',e=>{
  if(!dlg.classList.contains('onboard'))return
  if(e.target.name==='water'){const v=e.target.value
   const kg=$('#inside .onbKg'),cup=$('#inside .onbCup')
   if(kg)kg.hidden=v!=='kg';if(cup)cup.hidden=v==='0'
   if(v==='kg')$('#inside [name="weight"]')?.focus()}
 })
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act^="onb-"]');if(!b)return
  const act=b.dataset.act
  if(act==='onb-back'){step=Math.max(0,step-1);show()}
  else if(act==='onb-skip')skip()
  else if(act==='onb-push'){try{await Push.enable();b.outerHTML='<p class="fine">Lembretes ligados neste aparelho.</p>'}catch(err){note(err==='instalar'?'No iPhone, adicione a Unyo à Tela de Início para receber lembretes.':err==='negado'?'Permissão negada. Ative nos ajustes do aparelho.':'Não foi possível ligar agora.')}}
  else if(act==='onb-group'){const i=+b.dataset.v;apply();save();dlg.close();date=day()
   if(i===4&&typeof Family!=='undefined')Family.group.home();if(i===5&&typeof Team!=='undefined')Team.group.home();go(i)}
 })
 // Fechar no X ou fora da janela conta como "configurar depois".
 dlg.addEventListener('close',()=>{if(!dlg.open&&dlg.classList.contains('onboard')){dlg.classList.remove('onboard');if(state.onboarded!==true){state.onboarded=true;save()}}})
 return {start,maybe}
})()
