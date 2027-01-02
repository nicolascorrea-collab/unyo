// Avisar alguém se eu esquecer: uma pessoa da Family recebe um aviso quando a dose não foi marcada.
// Aqui fica só a escolha. Quem confere o grupo e envia é o servidor (push_care).
const CareBuddy=(()=>{
 const TITLE='Avisar alguém se eu esquecer'
 const TIMES=[[30,'30 min'],[60,'1 h'],[120,'2 h']]
 const say=text=>'<p class="fine">'+text+'</p>'
 const first=name=>String(name||'').trim().split(/\s+/)[0]||'Alguém'
 const saved=()=>{const b=Care.health().buddy;return b?.user?b:null}
 const wait=n=>TIMES.find(([v])=>v===+n)||TIMES[1]
 const family=()=>typeof Family==='undefined'?null:Family.group.data
 // Crianças sem celular não recebem avisos: só contam as contas do grupo.
 const people=g=>(g?.members||[]).filter(m=>m.id!==g.me)
 const chips=(legend,name,list,on)=>'<fieldset class="chipset"><legend>'+legend+'</legend>'+list.map(([v,text])=>'<label><input type="radio" name="'+name+'" value="'+esc(v)+'" required '+(v===on?'checked':'')+'><span>'+esc(text)+'</span></label>').join('')+'</fieldset>'
 const off=()=>saved()?btn('buddyOff',0,'Desligar aviso','link wide'):''

 function row(){
  const b=saved(),g=family()
  if(!b)return Desk.row('buddy',0,TITLE,'Uma pessoa da sua Family')
  const now=people(g).find(m=>m.id===b.user)
  if(user&&g&&!now)return Desk.row('buddy',0,TITLE,first(b.name)+' não está mais na sua Family')
  return Desk.row('buddy',0,first(now?.name||b.name)+' recebe um aviso após '+wait(b.after)[1],'Só se a dose não for marcada')
 }

 // Perto da meia-noite o servidor prefere não avisar. Melhor contar antes.
 function late(after){
  const times=Care.mine().filter(m=>!m.paused&&(!m.end||m.end>=day())).flatMap(m=>m.times||[])
  const lost=[...new Set(times)].filter(t=>Care.minutes(t)+after>1435).sort()
  return lost.length?'Com esse tempo, '+(lost.length>1?'as doses das '+lost.join(', ')+' ficam':'a dose das '+lost[0]+' fica')+' sem aviso, porque passaria da meia-noite.':''
 }

 function sheet(g){
  const list=people(g),b=saved(),current=list.find(m=>m.id===b?.user)
  if(!list.length)return modal(TITLE,'<p>Convide alguém para a sua Family e depois escolha quem recebe o aviso.</p>'+btn('grp-invite','family','Convidar','primary wide')+off(),null,0)
  Desk.form(TITLE,
   chips('Quem recebe','who',list.map(m=>[m.id,first(m.name)]),current?.id||(list.length===1?list[0].id:null))+
   chips('Depois de quanto tempo','after',TIMES,wait(b?.after)[0])+
   '<p class="fine" id="buddyLate" role="status"></p>'+
   Desk.line('A pessoa vê seu primeiro nome e o horário. Nunca o remédio.')+
   say('Ela precisa ligar os lembretes no celular dela. O aviso pode atrasar ou falhar e não serve para urgência.'),
   'Salvar',d=>{
    const m=people(family()).find(x=>x.id===d.who)
    if(!m)return warn('Escolha quem recebe o aviso.')
    const name=first(m.name),after=wait(d.after)[0]
    if(Desk.change(()=>{Care.own().buddy={user:m.id,name,after}}))note(name+' recebe um aviso após '+wait(after)[1])
   },off())
  const form=dlg.querySelector('form'),hint=dlg.querySelector('#buddyLate')
  const show=()=>{hint.textContent=late(+form.elements.after.value);hint.hidden=!hint.textContent}
  form.addEventListener('change',show);show()
 }

 async function open(){
  if(!user)return modal(TITLE,'<p>Entre na sua conta para escolher uma pessoa da sua Family.</p>'+btn('access','login','Entrar na conta','primary wide')+off(),null,0)
  modal(TITLE,'<p id="buddyWait" role="status">Buscando sua Family…</p>',null,0)
  const waiting=dlg.querySelector('#buddyWait')
  let g=null,failed=false
  try{g=await Family.group.load()}catch{failed=true}
  // A pessoa pode ter fechado ou aberto outra folha enquanto carregava.
  if(!dlg.open||!waiting.isConnected)return
  if(failed)return modal(TITLE,'<p>Não foi possível buscar sua Family. Confira a conexão.</p>'+btn('buddy',0,'Tentar de novo','primary wide')+off(),null,0)
  if(!g)return modal(TITLE,'<p>Crie ou entre em uma Family para escolher quem recebe o aviso.'+(Plans.has('family')?'':' Ela faz parte do Premium.')+'</p>'+btn('buddyFamily',0,'Abrir Family','primary wide')+off(),null,0)
  sheet(g)
 }

 Desk.on('buddy',open)
 // A navegação comum não fecha a folha.
 Desk.on('buddyFamily',()=>{dlg.close();Family.group.home();go(4)})
 Desk.on('buddyOff',()=>{
  const undo=checkpoint(['profile'])
  if(Desk.change(()=>{delete Care.own().buddy}))note('Aviso desligado',undo)
 })
 return {row}
})()
