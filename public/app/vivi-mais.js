// Saúde, parte 2: pessoas de quem eu cuido, adiar dose, rodízio da injeção, medidas próprias, gestação e link para o médico.
const ViviMais=(()=>{
 const {on,line,panel,row,form,change,link,buttons}=Desk,C=Care
 const say=text=>'<p class="fine">'+text+'</p>'
 const radios=(legend,name,list,now)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,t])=>'<label><input type="radio" name="'+name+'" value="'+esc(v)+'" '+(String(v)===String(now)?'checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</fieldset>'
 const short=d=>fmt(d,{day:'numeric',month:'short'}).replace('.','')
 const long=d=>fmt(d,{day:'numeric',month:'long',...(d.slice(0,4)===day().slice(0,4)?{}:{year:'numeric'})})
 const script=(src,ready)=>ready()?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ready()?ok():no(Error(src));s.onerror=no;document.head.append(s)})

 // ---------- Pessoas
 function addPerson(name){
  const clean=String(name).replace(/[<>&"]/g,'').trim().slice(0,30)||'Outra pessoa',same=C.cared().find(p=>Desk.plain(p.name)===Desk.plain(clean))
  if(same)return same.id
  const p={id:C.uid(),name:clean};(state.careFor??=[]).push(p);return p.id
 }
 on('people',()=>{
  const list=C.cared()
  ViviAI.sheet('Pessoas de quem cuido',(list.length?list.map(p=>{
   const meds=C.meds().filter(m=>m.who===p.id),left=C.dosesOn(day()).filter(x=>x.m.who===p.id&&!x.status).length
   return row('person',p.id,p.name,meds.length?meds.length+(meds.length===1?' remédio':' remédios')+(left?' · '+left+(left===1?' dose hoje':' doses hoje'):' · em dia'):'Nenhum remédio ainda')
  }).join(''):line('Mãe, filho, avô ou o cachorro. Cada um tem os próprios remédios, horários, estoque e consultas, e a Vivi avisa você na hora.'))+
   btn('personNew',0,icon('plus',17)+'Adicionar pessoa','primary wide')+'<p class="careFoot">Os registros ficam na sua conta. Eles não entram no seu resumo para o médico nem no que vai para a IA sobre você.</p>')
 })
 on('personNew',()=>form('Nova pessoa',field('Nome da pessoa ou do pet','name','','text','required maxlength="30" placeholder="Ex.: Mãe"'),'Adicionar',d=>{
  if(!d.name.trim())return warn('Escreva o nome.')
  const old=C.cared().length;let id
  if(change(()=>{id=addPerson(d.name)})){if(C.cared().length===old)note('Essa pessoa já está na lista.');Desk.run('person',id)}
 }))
 on('person',id=>{
  const p=C.cared().find(p=>p.id===id);if(!p)return
  const meds=C.meds().filter(m=>m.who===id),visits=state.tasks.filter(t=>t.visit&&t.who===id&&!t.done&&t.date>=day())
  ViviAI.sheet(esc(p.name),meds.map(m=>row('med',m.id,m.name,[m.paused?'Pausado':C.often(m).replace(/^q/,'Q'),m.dose].filter(Boolean).join(' · '))).join('')+visits.map(t=>row('visitSheet',state.tasks.indexOf(t),t.name,short(t.date)+(t.time?' às '+t.time:''))).join('')+(meds.length||visits.length?'':line('Cadastre o primeiro remédio de '+esc(p.name)+'.'))+
   btn('personMed',id,icon('plus',17)+'Adicionar remédio','primary wide')+(meds.length?btn('pharmacist',id,'Lista de remédios para mostrar','soft wide'):'')+btn('personEdit',id,'Mudar nome ou remover','link wide'))
 })
 on('personMed',id=>{Desk.run('careWho',id);Desk.run('med','')})
 on('personEdit',id=>{
  const p=C.cared().find(p=>p.id===id);if(!p)return
  form('Mudar nome',field('Nome','name',p.name,'text','required maxlength="30"'),'Salvar',d=>{if(!d.name.trim())return warn('Escreva o nome.');change(()=>{p.name=d.name.replace(/[<>&"]/g,'').trim()||p.name},'Nome atualizado')},link('personDrop',id,'Remover da lista','danger wide'))
 })
 on('personDrop',id=>{
  const p=C.cared().find(p=>p.id===id);if(!p)return
  Desk.remove('Remover '+esc(p.name)+'?','Os remédios e os avisos dessa pessoa saem da lista. As consultas marcadas continuam na sua agenda.',()=>{
   state.meds=(state.meds||[]).filter(m=>m.who!==id)
   for(const t of state.tasks)if(t.who===id){t.name=(p.name+' · '+t.name).slice(0,80);t.who='ex'}
   state.careFor=C.cared().filter(x=>x!==p);if(!state.careFor.length)delete state.careFor
  })
 })

 // ---------- Adiar
 // Conta a partir de agora ou, se a dose ainda não chegou, do horário dela: adiar nunca adianta.
 const plus=(min,time)=>{const t=Math.max(C.minutes(C.clock()),C.minutes(time))+min;return t<1440?pad(Math.floor(t/60))+':'+pad(t%60):''}
 on('snoozeSheet',v=>{
  const [id,time]=v.split('|'),m=C.meds().find(x=>x.id===id);if(!m)return
  const now=C.snoozed(day(),m,time),list=[10,15,30,60,120].map(n=>[n,plus(n,time)]).filter(x=>x[1])
  ViviAI.sheet('Adiar a dose',line(esc([C.whoName(m),m.name,'das '+time].filter(Boolean).join(' · ')))+(list.length?'':line('Já é quase meia-noite e adiar vale só para hoje. Marque como tomada ou pule esta dose.'))+
   '<div class="snoozeGrid">'+list.map(([n,at])=>btn('snoozeSet',[id,time,at].join('|'),'<b>'+(n<60?n+' min':n/60+' h')+'</b><small>às '+at+'</small>',now===at?'on':'')).join('')+'</div>'+
   (now?btn('snoozeSet',[id,time,''].join('|'),'Voltar ao horário original','link wide'):'')+
   '<p class="careFoot">'+(C.health().buddy?.user?'O aviso para a sua pessoa de confiança continua contando do horário original. ':'')+'Se a receita exige horário exato, confirme com o médico antes de atrasar.</p>')
 })
 on('snoozeSet',v=>{
  const [id,time,at]=v.split('|'),m=C.meds().find(x=>x.id===id);if(!m)return
  if(at&&(at<=C.clock()||at<=time))return Desk.run('snoozeSheet',id+'|'+time)
  const undo=checkpoint(['snoozes'])
  if(change(()=>C.snooze(day(),m,time,at)))note(at?'Lembro de novo às '+at:'Horário original de volta',undo)
 })

 // ---------- Rodízio da injeção
 // Figura de frente, como no espelho: a direita da pessoa fica à direita da tela.
 const AT={'braco-d':[163,86],'braco-e':[37,86],'barriga-d':[120,126],'barriga-e':[80,126],'gluteo-d':[146,166],'gluteo-e':[54,166],'coxa-d':[122,218],'coxa-e':[78,218]}
 on('spotSheet',v=>{
  const [id,time,d]=v.split('|'),m=C.meds().find(x=>x.id===id);if(!m)return
  const list=C.spots(m),log=m.spots||[],last=log.at(-1);let now=C.nextSpot(m)
  const ago=x=>{const n=Math.round((new Date(d+'T12:00')-new Date(x.d+'T12:00'))/864e5);return n<=0?'hoje':n===1?'ontem':'há '+n+' dias'}
  const text=()=>{const x=log.findLast?log.findLast(x=>x.s===now):log.filter(x=>x.s===now).at(-1);return x?'Você aplicou aqui '+ago(x)+'.':'Você ainda não anotou aplicação aqui.'}
  ViviAI.sheet('Onde você vai aplicar?','<p class="workHint">'+esc([m.name,m.dose,time].filter(Boolean).join(' · '))+'</p><div class="spotBody"><svg viewBox="0 0 200 262" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M48 58 34 152M152 58 166 152" stroke-width="27"/><path d="M80 178 78 300M120 178 122 300" stroke-width="42"/></g><path fill="currentColor" d="M88 10h24v18c0 8 34 8 44 26l-20 24c-3 26-3 44 5 72l2 32H57l2-32c8-28 8-46 5-72L44 54c10-18 44-18 44-26z"/></svg>'+
   list.map(([k,n])=>'<button type="button" data-spot="'+k+'" aria-label="'+n+'" style="left:'+AT[k][0]/2+'%;top:'+AT[k][1]/2.62+'%"></button>').join('')+'</div>'+
   '<div class="spotSay" aria-live="polite"><b></b><span></span></div>'+btn('dose','','','primary wide')+btn('dose',[id,time,'taken',d,'-'].join('|'),'Marcar sem anotar o lugar','link wide')+
   '<p class="careFoot">'+(last?'Última: '+C.spotName(last.s).toLowerCase()+', '+ago(last)+'. ':'')+'Mesmo na mesma região, mude um pouco o ponto a cada vez. Siga os lugares da sua receita.</p>')
  const root=dlg.querySelector('.spotBody'),box=dlg.querySelector('.spotSay'),go=dlg.querySelector('.primary[data-act=dose]')
  const show=b=>{
   root.querySelectorAll('button').forEach(x=>{const on=x.dataset.spot===now;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})
   box.querySelector('b').textContent=C.spotName(now);box.querySelector('span').textContent=text()
   go.dataset.v=[id,time,'taken',d,now].join('|');go.innerHTML=icon('check',18)+'Apliquei aqui'
   if(b&&!Motion.reduced()){b.animate([{scale:'.8'},{scale:'1.14'},{scale:'1'}],{duration:470,easing:'ease-out'});Continuity.enter(box,0,5,'spot')}
  }
  root.onclick=e=>{const b=e.target.closest('[data-spot]');if(b&&b.dataset.spot!==now){now=b.dataset.spot;show(b)}}
  show()
 })

 // ---------- Medida criada pela pessoa
 on('kindNew',id=>{
  const k=id&&state.measureKinds?.[id]
  form(k?'Editar medida':'Criar uma medida',field('O que você quer acompanhar?','name',k?.name||'','text','required maxlength="30" placeholder="Ex.: quadril"')+field('Unidade · opcional','unit',k?.unit||'','text','maxlength="12" placeholder="Ex.: cm, mL, pontos"')+line('Só números. Ela ganha histórico, gráfico e entra no resumo para o médico.'),k?'Salvar':'Criar',d=>{
   const name=d.name.replace(/[<>&"]/g,'').trim();if(!name)return warn('Escreva o nome da medida.')
   if(Object.entries(C.KINDS).some(([x,v])=>x!==id&&Desk.plain(v.name)===Desk.plain(name)))return warn('Essa medida já existe.')
   if(!k&&Object.keys(state.measureKinds||{}).length>=12)return warn('Você já criou 12 medidas. Exclua uma para criar outra.')
   const key=k?id:'x'+C.uid().replace(/-/g,'').slice(0,12)
   if(change(()=>{(state.measureKinds??={})[key]={name,unit:d.unit.replace(/[<>&"]/g,'').trim(),min:-100000,max:1000000,own:true}},k?'Medida atualizada':''))if(!k)Desk.run('measure',key)
  },k?link('kindDrop',id,'Excluir medida','danger wide'):'')
 })
 on('kindDrop',id=>{
  const k=state.measureKinds?.[id],n=C.measures(id).length;if(!k)return
  Desk.remove('Excluir '+esc(k.name)+'?',n?(n===1?'O registro dela também será apagado.':'Os '+n+' registros dela também serão apagados.'):'Ela ainda não tem registros.',()=>{
   delete state.measureKinds[id];if(!Object.keys(state.measureKinds).length)delete state.measureKinds
   state.measures=(state.measures||[]).filter(x=>x.kind!==id);C.forgetKind?.(id)
  })
 })

 // ---------- Alertas de pressão e de gestação
 const call192='<a class="primary wide careCall" href="tel:192">Ligar para o SAMU 192</a>'
 const later=fn=>setTimeout(()=>{if(!dlg.open)fn()},420)
 // Gestação: 140 por 90, da Caderneta da Gestante de 2026. Fora dela: 180 por 120, crise hipertensiva.
 function pressure(a,b){
  if(C.baby()&&(a>=140||b>=90))return modal('Procure atendimento hoje','<p>'+a+' por '+b+' é pressão alta na gestação. Vá à maternidade ou à sua unidade de saúde, mesmo sem sintomas. Com dor de cabeça forte, visão embaçada ou dor embaixo das costelas, vá agora.</p>'+call192+btn('close',0,'Entendi','link wide'))
  if(a>=180||b>=120)modal('Pressão muito alta','<p>Descanse cinco minutos e meça de novo. Se continuar assim, fale com um médico hoje. Com dor no peito, falta de ar, fraqueza, fala enrolada ou visão embaçada, ligue agora.</p>'+call192+btn('measure','pressure','Medir de novo','soft wide'))
 }
 const ALERT=/sangr|perd\w* (?:de )?liquido|bolsa|visao|vista (?:embac|turva|borrad|escur)|incha|mex\w* (?:menos|pouco|nada)|nao (?:esta )?mex|par\w+ de mexer|(?:bebe|nenem) (?:parad|quiet)|convuls|desmai|falta de ar|dor no peito|febre/,STRONG=/cabeca|enxaqueca|barriga|abdom|colica|costela|estomago/
 function warnBaby(name,level,d){
  const t=Desk.plain(name)
  if(!C.baby()||d!==day()||!(ALERT.test(t)||level===2&&STRONG.test(t)))return false
  modal('Na gestação, isso pede atendimento','<p>'+esc(name)+' é um sinal de alerta. Procure agora a maternidade, a sua unidade de saúde ou um pronto-socorro. A Unyo não faz diagnóstico.</p>'+call192+btn('babyAlert',0,'Ver todos os sinais','link wide'))
  return true
 }

 // ---------- Gestação. Fonte: Caderneta Brasileira da Gestante e Calendário de Vacinação da Gestante, Ministério da Saúde, 2026.
 const SHOTS=[['influenza','Gripe','Uma dose por temporada',0],['covid','Covid-19','Uma dose em cada gestação',0],['hepb','Hepatite B','Completa as 3 doses, se faltar alguma',0],['dtpa','dTpa','Coqueluche, tétano e difteria. Em cada gestação',20],['vsr','Vírus sincicial (VSR)','Protege o bebê da bronquiolite',28]]
 const weeks=b=>b.week+(b.week===1?' semana':' semanas')
 function rhythm(b){return b.week<28?'Até a 28ª semana, uma consulta por mês.':b.week<36?'Da 28ª à 36ª semana, uma consulta a cada 15 dias.':'A partir da 36ª semana, uma consulta por semana.'}
 function babyPage(){
  const b=C.baby(),next=state.tasks.filter(t=>t.visit&&!t.who&&!t.done&&t.date>=day()).sort((a,b)=>a.date.localeCompare(b.date))[0],shots=b.shots||{}
  const ready=SHOTS.filter(s=>!shots[s[0]]&&b.week>=s[3]),soon=SHOTS.filter(s=>!shots[s[0]]&&b.week<s[3]),done=SHOTS.filter(s=>shots[s[0]])
  const part=(from,to)=>Math.max(0,Math.min(100,(b.days/7-from)*100/(to-from)))
  return '<section class="workPanel babyHero">'+face(0,92)+'<small>'+b.tri+'º trimestre</small><h2>'+weeks(b)+'</h2><p>'+(b.extra?'e '+b.extra+(b.extra===1?' dia':' dias'):'completas hoje')+'</p>'+
    '<div class="babyBar" role="img" aria-label="'+weeks(b)+' de 40">'+[[0,14],[14,28],[28,40]].map(([x,y])=>'<i style="flex:'+(y-x)+'"><u style="width:'+part(x,y)+'%"></u></i>').join('')+'</div>'+
    '<div class="babyDue"><span>Parto previsto</span><b>'+long(b.due)+'</b></div></section>'+
   (b.left<0?panel('A data prevista passou',line('Muitos bebês nascem depois dela. Mantenha o contato com a equipe do pré-natal, que decide os próximos passos.')):'')+
   panel('Pré-natal',(next?row('visitSheet',state.tasks.indexOf(next),next.name,short(next.date)+(next.time?' às '+next.time:'')):'')+line(rhythm(b)+' O Ministério da Saúde indica pelo menos sete no total.')+(next?'':buttons(link('visit',0,'Marcar consulta'))),next?link('visit',0,'Nova','soft'):'')+
   panel('Vacinas',ready.map(([k,n,t])=>row('babyShot',k,n,t,icon('plus',18))).join('')+soon.map(([k,n,,w])=>'<div class="careLine"><span>'+n+'</span><b>a partir da '+w+'ª semana</b></div>').join('')+done.map(([k,n])=>'<div class="careLine"><span>'+n+'</span><b class="babyOk">'+icon('check',16)+short(shots[k])+'</b></div>').join('')+line('Leve a caderneta: a equipe confere o que você já tomou.'))+
   '<section class="workPanel">'+row('babyAlert',0,'Sinais de alerta','Quando procurar atendimento na hora')+row('waves',0,'Contar contrações',b.week>=37?'Duração e intervalo':'Antes de 37 semanas, contrações pedem avaliação')+row('symptom',0,'Anotar um sintoma','Entra no resumo para a consulta')+'</section>'+
   '<div class="careMore">'+link('babyNew',0,'Corrigir a data','link wide')+link('babyEnd',0,'Encerrar acompanhamento','link wide')+'</div>'+
   '<p class="careFoot">Referências do Ministério da Saúde, 2026. Elas não substituem o seu pré-natal.</p>'
 }
 on('babyNew',()=>{
  const b=C.health().baby
  form(b?'Corrigir a data':'Gestação',radios('O que você sabe?','by',[['due','Data do parto'],['last','Última menstruação'],['week','Semanas hoje']],b?'due':'last')+
   '<div data-by="due">'+field('Data prevista do parto','due',b?.due||'','date')+'</div><div data-by="last">'+field('Primeiro dia da última menstruação','last',C.cycle().last||'','date','max="'+day()+'"')+'</div><div data-by="week"><div class="two">'+field('Semanas','week','','number','min="1" max="42" step="1" inputmode="numeric"')+field('e dias','extra',0,'number','min="0" max="6" step="1" inputmode="numeric"')+'</div></div>'+
   line('Se o ultrassom deu outra data, vale a da sua equipe. Dá para corrigir quando quiser.'),b?'Salvar':'Acompanhar gestação',d=>{
    const due=d.by==='due'?d.due:d.by==='last'?d.last&&shift(d.last,280):+d.week?shift(day(),280-(+d.week*7+ +(d.extra||0))):''
    if(!due)return warn('Preencha a data ou as semanas.')
    const days=280-Math.round((new Date(due+'T12:00')-new Date(day()+'T12:00'))/864e5)
    if(days<7||days>301)return warn('Essa data não combina com uma gestação em andamento. Confira.')
    change(()=>{
     const o=C.own(),f=o.food??={}
     o.baby={...(o.baby||{care:!!f.care}),due}
     // Calorias, dieta e meta de peso saem de cena durante a gestação.
     f.care=true
    },b?'Data atualizada':'')
    if(!b){dlg.close();Desk.index===0?Desk.select(5):Desk.open(0,'pushState',day(),5);render(false)}
   })
  const f=dlg.querySelector('form'),show=()=>f.querySelectorAll('[data-by]').forEach(x=>{x.hidden=x.dataset.by!==f.elements.by.value;x.querySelectorAll('input').forEach(i=>{i.disabled=x.hidden})})
  f.addEventListener('change',show);show()
 })
 on('babyShot',k=>{
  const s=SHOTS.find(s=>s[0]===k);if(!s||!C.baby())return
  form(s[1],field('Tomada em','date',day(),'date','required max="'+day()+'"'),'Salvar vacina',d=>{
   const undo=checkpoint(['profile','vaccines'])
   if(change(()=>{(C.own().baby.shots??={})[k]=d.date;(state.vaccines??=[]).push({id:C.uid(),name:s[1],date:d.date})}))note('Vacina salva',undo)
  })
 })
 on('babyAlert',()=>ViviAI.sheet('Sinais de alerta',line('Procure atendimento na hora se tiver qualquer um destes:')+'<div class="babySigns">'+['Sangramento pela vagina','Perda de líquido, mesmo que pouco','Bebê mexendo menos ou sem mexer','Dor de cabeça forte ou que não passa','Visão embaçada ou com pontos brilhantes','Dor forte na barriga ou embaixo das costelas','Inchaço súbito no rosto, nas mãos ou nas pernas','Pressão de 140 por 90 ou mais','Febre acima de 37,8 °C','Falta de ar, dor no peito, desmaio ou convulsão'].map(x=>'<div class="viviAsk">'+icon('pulse',17)+'<span>'+x+'</span></div>').join('')+'</div><a class="primary wide careCall" href="tel:192">Ligar para o SAMU 192</a><p class="careFoot">Na dúvida, vá. Fonte: Caderneta Brasileira da Gestante, 2026.</p>'))
 on('babyEnd',()=>ViviAI.sheet('Encerrar acompanhamento',line('A Vivi para de mostrar as semanas e os lembretes de gestação. Seus outros registros continuam aqui.')+btn('babyStop','born','O bebê nasceu','primary wide')+btn('babyStop','end','Encerrar','soft wide')))
 on('babyStop',how=>{
  const undo=checkpoint(['profile'])
  if(!change(()=>{const o=C.own();if(how!=='born'&&o.food)o.food.care=!!o.baby?.care;delete o.baby}))return
  if(how==='born')later(()=>modal('Que alegria','<p>Agora vocês dois precisam de cuidado. A primeira consulta depois do parto é indicada em até 7 dias, e a segunda em até 30.</p>'+btn('visit',0,'Marcar consulta','primary wide')+btn('close',0,'Agora não','link wide')))
  else note('Acompanhamento encerrado',undo)
 })

 // ---------- Contrações
 let beat=0
 on('waves',()=>{
  const b=C.baby();if(!b)return
  ViviAI.sheet('Contrações','<div class="waveBox"></div>')
  const box=dlg.querySelector('.waveBox'),own=()=>C.own().baby
  const list=()=>(own()?.waves||[]).filter(w=>w.s>Date.now()-864e5)
  const dur=ms=>{const s=Math.round(ms/1000);return s<60?s+' s':Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'')}
  function draw(moved){
   const a=list(),run=a.at(-1)&&!a.at(-1).e?a.at(-1):null,full=a.filter(w=>w.e),last=full.slice(-4),gaps=last.slice(1).map((w,i)=>w.s-last[i].s)
   const regular=gaps.length===3&&gaps.every(g=>g<=3.5*6e4)&&last.every(w=>w.e-w.s>=3e4),early=b.week<37&&full.length>=2
   box.innerHTML=(regular||early?'<div class="waveNow"><b>'+(early?'Procure a maternidade agora':'Está na hora de ir')+'</b><p>'+(early?'Antes de 37 semanas, contrações que se repetem precisam de avaliação.':'Elas estão regulares, a cada 2 a 3 minutos e com mais de 30 segundos.')+'</p></div>':'')+
    '<button type="button" class="waveBtn'+(run?' on':'')+'"><b>'+(run?dur(Date.now()-run.s):'Começou')+'</b><small>'+(run?'Toque quando passar':'Toque quando sentir')+'</small></button>'+
    (gaps.length?Desk.stats(['Intervalo médio',dur(gaps.reduce((x,y)=>x+y,0)/gaps.length)],['Duração média',dur(last.reduce((n,w)=>n+w.e-w.s,0)/last.length)]):'')+
    full.slice(-8).reverse().map((w,i,r)=>'<div class="careLine"><span>'+new Date(w.s).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · durou '+dur(w.e-w.s)+'</span><b>'+(r[i+1]?'após '+dur(w.s-r[i+1].s):'')+'</b></div>').join('')+
    (a.length?'<button type="button" class="link wide" data-clear>Começar de novo</button>':'')+
    '<p class="careFoot">Vá quando elas ficarem regulares, a cada 2 a 3 minutos e com mais de 30 segundos, ou antes, se a equipe combinou. Não espere se houver sangramento, perda de líquido ou o bebê mexer menos.</p>'
   if(moved)Continuity.enter(box.querySelector('.waveBtn'),0,4,'wave')
  }
  box.onclick=e=>{
   if(e.target.closest('[data-clear]')){const undo=checkpoint(['profile']);own().waves=[];save();draw();return note('Contagem apagada',undo)}
   if(!e.target.closest('.waveBtn'))return
   const a=own().waves=list(),run=a.at(-1)&&!a.at(-1).e?a.at(-1):null
   if(run)run.e=Math.max(run.s+1000,Date.now());else a.push({s:Date.now()})
   own().waves=a.slice(-60);save();navigator.vibrate?.(20);draw(true)
  }
  clearInterval(beat);draw()
  beat=setInterval(()=>{if(!box.isConnected)return clearInterval(beat);const w=list().at(-1),t=box.querySelector('.waveBtn.on b');if(w&&!w.e&&t)t.textContent=dur(Date.now()-w.s)},1000)
 })

 // ---------- Link temporário para o médico
 // O texto é cifrado aqui. O servidor guarda só o embaralhado, e a chave viaja depois do "#", que nunca é enviado.
 const b64=a=>{let s='';for(const x of new Uint8Array(a))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 const LIFE=[[1,'1 hora'],[24,'1 dia'],[168,'7 dias']]
 async function seal(data){
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12))
  const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data)))),all=new Uint8Array(12+body.length)
  all.set(iv);all.set(body,12)
  return {cipher:b64(all),key:b64(await crypto.subtle.exportKey('raw',key))}
 }
 on('doctorLink',()=>{
  const text=dlg.querySelector('.careReport')?.textContent||C.report()
  if(!user)return modal('Entre na sua conta','<p>O link precisa da sua conta para você poder apagar quando quiser. Sem conta, use Salvar em PDF.</p>'+btn('access','login','Entrar na conta','primary wide')+btn('doctor',0,'Voltar ao resumo','link wide'))
  form('Link para o médico',line('Quem abrir o link vê só o resumo que você acabou de revisar, sem entrar na sua conta. Ele some sozinho.')+radios('Vale por quanto tempo?','hours',LIFE,24)+'<div id="linkList"></div>','Criar link',async d=>{
   if(text.length>60000)return warn('O resumo ficou grande demais para o link. Use Salvar em PDF.')
   const b=dlg.querySelector('form .primary');if(b){b.disabled=true;b.textContent='Criando…'}
   const anchor=dlg.querySelector('#linkList')
   try{
    const {cipher,key}=await seal({v:1,text,at:Date.now()}),hours=+d.hours||24
    const id=await call('/rest/v1/rpc/doctor_link_create',{body:{p_cipher:cipher,p_hours:hours}})
    if(anchor?.isConnected&&dlg.open)ready(new URL('medico.html#'+id+'.'+key,location.href).href,id,hours)
    else call('/rest/v1/rpc/doctor_link_revoke',{body:{p_id:id}}).catch(()=>{})
   }catch(e){
    if(b?.isConnected){b.disabled=false;b.textContent='Criar link'}
    warn(e===409?'Você já tem 5 links ativos. Apague um antes de criar outro.':e===403?'Ative sua conta com o convite para criar links.':'Não consegui criar o link agora. Tente de novo.')
   }
  })
  links()
 })
 async function links(){
  const box=dlg.querySelector('#linkList');if(!box)return
  try{
   const list=await call('/rest/v1/rpc/doctor_link_list',{body:{}})
   if(!box.isConnected||!list?.length)return
   box.innerHTML='<h3 class="careSub">Links ativos</h3>'+list.map(x=>'<div class="careLine"><span>Até '+new Date(x.expires_at).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'<small> · '+(x.views?'aberto '+x.views+(x.views===1?' vez':' vezes'):'ainda não aberto')+'</small></span>'+btn('linkDrop',x.id,icon('trash',16),'round mini','Apagar link')+'</div>').join('')
  }catch{}
 }
 on('linkDrop',async id=>{
  try{await call('/rest/v1/rpc/doctor_link_revoke',{body:{p_id:id}})}catch{return warn('Não consegui apagar. Tente de novo.')}
  note('Link apagado. Ele não abre mais.')
  if(dlg.querySelector('#linkList')){dlg.querySelector('[data-act=linkDrop][data-v="'+id+'"]')?.closest('.careLine').remove();if(!dlg.querySelector('#linkList .careLine'))dlg.querySelector('#linkList').replaceChildren()}else dlg.close()
 })
 async function ready(url,id,hours){
  ViviAI.sheet('Mostre ao médico','<div class="linkQr" aria-label="Código para abrir o resumo">'+'</div><p class="workHint" style="text-align:center">Ele aponta a câmera do celular. Vale por '+LIFE.find(x=>x[0]===hours)[1]+'.</p>'+
   '<button type="button" class="primary wide" id="linkSend">'+icon(navigator.share?'send':'file',18)+(navigator.share?'Enviar link':'Copiar link')+'</button>'+btn('linkDrop',id,'Apagar agora','link wide')+'<p class="careFoot">O resumo foi embaralhado neste celular e a chave está só no link. Quem tiver o link consegue ler, então mande apenas para quem vai atender você.</p>')
  const box=dlg.querySelector('.linkQr')
  dlg.querySelector('#linkSend').onclick=()=>navigator.share?navigator.share({title:'Meu resumo de saúde',url}).catch(e=>{if(e.name!=='AbortError')warn('Não foi possível compartilhar.')}):navigator.clipboard?.writeText(url).then(()=>note('Link copiado')).catch(()=>warn('Não foi possível copiar.'))
  try{
   await script('vendor/qrcode.js',()=>typeof qrcode==='function')
   const q=qrcode(0,'M');q.addData(url);q.make()
   if(box.isConnected){box.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true});Continuity.enter(box,0,6,'qr')}
  }catch{box.remove()}
 }
 return {addPerson,later,pressure,warnBaby,babyPage,script}
})()
