// Comentários: nas suas tarefas e hábitos ficam só com você; no Family e no Business viram uma conversa
// do grupo em cada tarefa ou hábito, como um chat.
const Comments=(()=>{
 const grp=k=>k==='family'?Family.group:Team.group
 const stamp=iso=>{const t=new Date(iso),d=day(t);return (d===day()?'':fmt(d,{day:'numeric',month:'short'})+' · ')+t.toTimeString().slice(0,5)}
 let poll=null
 // key: "p:tasks:3" (pessoal) ou "g:family:tasks:<id>" (grupo)
 function item(key){
  const [s,k,col,id]=key.split(':')
  if(s==='p')return state[k]?.[+col]
  return grp(k)?.api.list(col).find(x=>x.id===id)
 }
 function bubbles(key){
  const x=item(key),L=(key[0]==='p'?x?.comments:x?.chat)||[],shared=key[0]==='g'
  if(!L.length)return '<p class="cmtempty">'+(shared?'Ninguém comentou ainda. Combine aqui os detalhes.':'Anote detalhes, ideias ou como foi. Só você vê.')+'</p>'
  const a=shared?grp(key.split(':')[1]).api:null,me=a?.g().me
  return L.map(m=>{const mine=!shared||m.by===me
   return '<div class="cmt'+(mine?' mine':'')+'"'+(shared?' style="--pc:'+a.COLORS[(a.person(m.by)?.color||0)%8]+'"':'')+'>'+(shared&&!mine?'<b>'+a.who(m.by)+'</b>':'')+'<p>'+esc(m.text)+'</p><small>'+stamp(m.at)+(mine?' · '+btn('cmt-del',key+'|'+m.id,'apagar','link'):'')+'</small></div>'}).join('')
 }
 function box(key){
  return '<section class="cmtbox" data-key="'+key+'"><h3>'+(key[0]==='g'?icon('chat',15)+'Conversa':icon('chat',15)+'Comentários · só você vê')+'</h3><div class="cmtlist">'+bubbles(key)+'</div>'+
   '<form class="cmtform" data-cmt="'+key+'"><input name="text" maxlength="300" autocomplete="off" placeholder="'+(key[0]==='g'?'Escreva para o grupo':'Escreva um comentário')+'" aria-label="Comentário"><button class="round" aria-label="Enviar">'+icon('right',18)+'</button></form></section>'
 }
 function refresh(key){const b=document.querySelector('.cmtbox[data-key="'+CSS.escape(key)+'"] .cmtlist');if(b){b.innerHTML=bubbles(key);b.scrollTop=b.scrollHeight}}
 // Pessoal: fica embaixo do formulário de editar a tarefa ou o hábito.
 function attach(kind,id){const ins=document.querySelector('#inside');if(ins){ins.insertAdjacentHTML('beforeend',box('p:'+kind+':'+id));refresh('p:'+kind+':'+id)}}
 // Grupo: abre a conversa da tarefa ou do hábito e vai buscando mensagens novas enquanto estiver aberta.
 function open(kind,col,id){
  const key='g:'+kind+':'+col+':'+id,x=item(key);if(!x)return
  modal(esc(x.name),box(key));refresh(key);seen(key)
  clearInterval(poll);poll=setInterval(async()=>{
   if(!dlg.open||!document.querySelector('.cmtbox[data-key="'+CSS.escape(key)+'"]')){clearInterval(poll);return}
   const n=(item(key)?.chat||[]).length;try{await grp(kind).load(true)}catch{}
   if((item(key)?.chat||[]).length!==n){refresh(key);seen(key)}
  },8000)
 }
 function seen(key){const x=item(key);(state.seenChat??={})[key]=(x?.chat||[]).length;save()}
 // Botão da conversa na linha: mostra quantas mensagens e um ponto quando há novas.
 function badge(kind,col,x){
  const n=(x.chat||[]).length,key='g:'+kind+':'+col+':'+x.id,fresh=n>(state.seenChat?.[key]||0)
  return btn('cmt-open',kind+':'+col+':'+x.id,icon('chat',15)+(n?'<span>'+n+'</span>':''),'cmtbtn'+(fresh?' fresh':''),(n?n+' mensagens':'Abrir conversa')+' sobre '+esc(x.name))
 }
 const count=x=>(x?.comments||[]).length
 document.addEventListener('submit',async e=>{
  const f=e.target.closest('form[data-cmt]');if(!f)return
  e.preventDefault();e.stopPropagation()
  const key=f.dataset.cmt,text=f.text.value.trim().slice(0,300);if(!text)return
  f.text.value=''
  const msg={id:crypto.randomUUID().slice(0,10),text,at:new Date().toISOString()}
  if(key[0]==='p'){const x=item(key);if(!x)return;(x.comments??=[]).push(msg);x.comments=x.comments.slice(-100);save();refresh(key);return}
  const [,k,col,id]=key.split(':'),a=grp(k).api
  await a.change(p=>{const y=(p[col]||[]).find(q=>q.id===id);if(y){(y.chat??=[]).push({...msg,by:a.g().me});y.chat=y.chat.slice(-150)}},null)
  refresh(key);seen(key)
  // Avisa quem participa: responsável, quem criou e quem já comentou.
  const y=item(key);if(y)a.notify([y.owner,y.by,...(y.chat||[]).map(m=>m.by),...(y.members||[])],'comentou em '+y.name,'chat-'+id)
 },true)
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="cmt-open"],[data-act="cmt-del"]');if(!b)return
  if(b.dataset.act==='cmt-open'){const [k,col,id]=b.dataset.v.split(':');open(k,col,id);return}
  const [key,mid]=b.dataset.v.split('|')
  if(key[0]==='p'){const x=item(key);if(x){const L=x.comments||[],at=L.findIndex(m=>m.id===mid),old=L[at];if(at<0)return;x.comments=L.filter(m=>m!==old);save();refresh(key);note('Comentário excluído',()=>{const y=item(key);if(!y)return;(y.comments??=[]).splice(at,0,old);save();refresh(key)})}return}
  const [,k,col,id]=key.split(':'),a=grp(k).api;let old
  await a.change(p=>{const y=(p[col]||[]).find(q=>q.id===id);if(y){old=(y.chat||[]).find(m=>m.id===mid&&m.by===a.g().me);y.chat=(y.chat||[]).filter(m=>m!==old)}},null)
  refresh(key)
  if(old)note('Comentário excluído',async()=>{await a.change(p=>{const y=(p[col]||[]).find(q=>q.id===id);if(y&&!(y.chat||[]).some(m=>m.id===mid)){(y.chat??=[]).push(old);y.chat.sort((m,n)=>String(m.at).localeCompare(String(n.at)))}},null);refresh(key)})
 })
 return {attach,open,badge,count,box}
})()
