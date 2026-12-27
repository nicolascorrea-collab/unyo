// Tour de boas-vindas de cada assistente: na primeira vez que a pessoa abre a página de um agente,
// ele faz as perguntas básicas da sua área. Tudo fica em state.profile e pode ser ajustado depois.
const Setup=(()=>{
 const keys=['health','finance','focus','business','study','leisure']
 // Meta de água: estimativa geral de 35 ml por kg, arredondada a 50 ml e limitada entre 1,5 e 4 litros.
 const waterGoal=kg=>kg>0?Math.min(4000,Math.max(1500,Math.round(kg*35/50)*50)):2000
 const liters=ml=>(ml/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})+' L'
 const time=(label,name,v)=>field(label,name,v||'','time','')
 const num=(label,name,v,extra)=>field(label,name,v??'','number','inputmode="decimal" '+extra)
 const check=(name,on,text)=>'<label class="toggle"><input name="'+name+'" type="checkbox" '+(on?'checked':'')+'> '+text+'</label>'
 const intro=(i,text)=>'<div class="tourhead">'+face(i,72)+'<p>'+text+'</p></div>'
 const later=i=>btn('setup-later',i,'Agora não','wide link')
 const P=()=>state.profile??={}
 const forms={
  0:()=>{const h=P().health||{}
   return ['Oi, eu sou a Vivi',intro(0,'Vamos acertar o básico do seu cuidado. Comece com 2 L de água ou informe seu peso para estimar a meta. Você pode mudar tudo depois.')+'<form>'+
    num('Peso em kg (opcional)','weight',h.weight,'min="20" max="400" step="any"')+
    '<div class="two">'+time('Acordo às','wake',h.wake||'07:00')+time('Durmo às','sleep',h.sleep||'23:00')+'</div>'+
    num('Meta de água em ml · vazio calcula sozinho','goal',h.goal&&h.goal!==waterGoal(h.weight)?h.goal:'','min="500" max="6000" step="50"')+
    check('water',h.water!==false,'Lembrar de beber água a cada 2 horas')+
    check('checkin',h.checkin!==false,'Perguntar como foi meu dia')+time('Horário da pergunta','checkinAt',h.checkinAt||'21:00')+
    '<p class="fine">A meta calculada é uma estimativa de 35 ml por kg e conta outras bebidas. Comida também hidrata, então não precisa forçar. Se você tem orientação médica sobre líquidos, siga a dela. Os lembretes chegam com os lembretes ligados em Meu perfil.</p>'+submit('Salvar')+'</form>'+later(0),d=>{
     const kg=+String(d.weight).replace(',','.')
     P().health={...h,weight:kg||null,wake:d.wake||'07:00',sleep:d.sleep||'23:00',water:!!d.water,checkin:!!d.checkin,checkinAt:d.checkinAt||'21:00',goal:+d.goal||waterGoal(kg)}
     if(kg&&kg!==h.weight)(state.measures??=[]).push({id:crypto.randomUUID(),kind:'weight',v:kg,date:day(),time:Care.clock()})
     done(0,'Sua meta de água: '+liters(P().health.goal)+' por dia')}]},
  1:()=>{const f=P().finance||{}
   return ['Oi, eu sou o Nico',intro(1,'Vamos organizar suas entradas, seus gastos e sua reserva. Pode pular o que não quiser contar.')+'<form>'+
    field('Saldo atual (R$) · opcional','balance','','text','inputmode="decimal" placeholder="Ex.: 1.250,50"')+num('Dia em que você recebe','payday',f.payday,'min="1" max="31" step="1"')+
    num('Quanto entra por mês (R$)','income',f.income,'min="0" step="0.01"')+
    num('Limite de gastos do mês (R$)','limit',f.limit,'min="0" step="0.01"')+
    num('Quanto quer guardar por mês (R$)','save',f.save,'min="0" step="0.01"')+
    '<p class="fine">Valores aproximados bastam. Não informe dados de banco ou cartão.</p>'+submit('Salvar')+'</form>'+later(1),d=>{
     const n=v=>v===''?null:Math.max(0,+String(v).replace(',','.'))
     if(d.balance&&!setBalanceBR(d.balance))return warn('Confira o saldo atual.')
     P().finance={payday:n(d.payday),income:n(d.income),limit:n(d.limit),save:n(d.save)}
     done(1,'Combinado! Eu acompanho seu mês')}]},
  2:()=>{const f=P().focus||{}
   return ['Oi, eu sou o Lume',intro(2,'Me conta seu horário de trabalho ou estudo para eu encaixar as tarefas nas janelas livres.')+'<form>'+
    '<div class="two">'+time('Começo às','start',f.start||'09:00')+time('Termino às','end',f.end||'18:00')+'</div>'+
    '<label>Bloco de foco<select name="block"><option value="25"'+(f.block===50?'':' selected')+'>25 minutos</option><option value="50"'+(f.block===50?' selected':'')+'>50 minutos</option></select></label>'+submit('Salvar')+'</form>'+later(2),d=>{
     P().focus={start:d.start,end:d.end,block:+d.block};done(2,'Pronto, vou respeitar seu horário')}]},
  3:()=>{const b=P().business||{}
   return ['Oi, eu sou a Zuri',intro(3,'Antes de propor qualquer teste, quero entender sua ideia ou seu negócio.')+'<form>'+
    field('Nome do negócio ou da ideia','name',b.name||'','text','maxlength="60" placeholder="Ex.: Estúdio Norte"')+field('O que você vende ou quer vender','offer',b.offer||'','text','maxlength="80" placeholder="Ex.: Identidade visual"')+
    field('Quem é o cliente','client',b.client||'','text','maxlength="80" placeholder="Ex.: Lojas de bairro"')+submit('Salvar')+'</form>'+later(3),d=>{
     P().business={name:d.name.trim(),offer:d.offer.trim(),client:d.client.trim()};done(3,'Anotado! Vamos testar com calma')}]},
  4:()=>{const s=P().study||{}
   return ['Oi, eu sou a Pipa',intro(4,'O que você está estudando agora? Eu monto revisões curtas a partir disso.')+'<form>'+
    field('Matéria ou assunto','subject',s.subject||'','text','maxlength="60"')+num('Minutos por dia','minutes',s.minutes??25,'min="5" max="240" step="5"')+
    field('Prova ou meta (opcional)','goal',s.goal||'','text','maxlength="60" placeholder="Ex.: ENEM, inglês para viagem"')+field('Data da prova (opcional)','exam',s.exam||'','date')+submit('Salvar')+'</form>'+later(4),d=>{
     P().study={exam:d.exam,subject:d.subject.trim(),minutes:+d.minutes||25,goal:d.goal.trim()};done(4,'Bora estudar um pouco por dia');if(d.exam>day())study()}]},
  5:()=>{const l=P().leisure||{}
   const likes=['Música','Natureza','Filmes e séries','Comer fora','Esporte','Leitura','Viagens','Jogos']
   return ['Oi, eu sou a Sol',intro(5,'Quero achar espaço para aquilo de que você gosta, cabendo no seu bolso.')+'<form>'+
    num('Quanto quer gastar com lazer por mês (R$)','budget',l.budget,'min="0" step="0.01"')+
    '<fieldset class="chipset"><legend>Do que você gosta?</legend>'+likes.map(x=>'<label><input type="checkbox" name="like_'+x+'" '+(l.likes?.includes(x)?'checked':'')+'><span>'+x+'</span></label>').join('')+'</fieldset>'+submit('Salvar')+'</form>'+later(5),d=>{
     P().leisure={budget:d.budget===''?null:+String(d.budget).replace(',','.'),likes:likes.filter(x=>d['like_'+x])};done(5,'Vou trazer ideias que combinam com você')}]}
 }
 function done(i,msg){(state.setup??={})[keys[i]]=true;if(save()){dlg.close();render(false);note(msg)}}
 function run(i){const f=forms[i];if(!f)return;const [title,html,submitFn]=f();modal(title,html,submitFn,i);dlg.classList.add('tour');dlg.dataset.tour=keys[i]}
 function dismiss(){
  const key=dlg.dataset.tour
  if(!key||!dlg.classList.contains('tour'))return
  delete dlg.dataset.tour
  if(!state.setup?.[key]){(state.setup??={})[key]=true;save()}
 }
 dlg.addEventListener('close',()=>{if(!dlg.open)dismiss()})
 // Chamado ao abrir a página de um agente.
 function maybe(i){if(forms[i]&&!state.setup?.[keys[i]]&&!state.seed)setTimeout(()=>{if(!dlg.open&&Desk.index===i&&view===1&&!state.setup?.[keys[i]])run(i)},350)}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act="setup-later"]');if(!b)return;(state.setup??={})[keys[+b.dataset.v]]=true;save();dlg.close()})
 return {run,dismiss,maybe,waterGoal,liters}
})()
