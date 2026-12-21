// Busca geral: um lugar só para achar tarefas, hábitos, gastos, metas, conversas e o que é do Family e do Business.
const Search=(()=>{
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let last=''
 function items(){
  const out=[],add=(kind,label,sub,act,v,text,date)=>out.push({kind,label,sub,act,v,text:norm(label+' '+(text||'')),date:date||''})
  state.tasks.forEach((t,i)=>add('Tarefa',t.name,(t.date?fmt(t.date,{day:'numeric',month:'short'}):'')+(t.done?' · feita':''),'s-edit','tasks:'+i,(t.notes||'')+' '+(t.place||'')+' '+(t.comments||[]).map(c=>c.text).join(' '),t.date))
  state.habits.forEach((h,i)=>add('Hábito',h.name,names[h.agent]||'','s-edit','habits:'+i,(h.notes||'')+' '+(h.comments||[]).map(c=>c.text).join(' ')))
  ;(state.money||[]).forEach((m,i)=>add(m.amount<0?'Gasto':'Entrada',m.name,money(Math.abs(m.amount))+' · '+fmt(m.date,{day:'numeric',month:'short'})+(m.category?' · '+m.category:''),'s-edit','money:'+i,m.category,m.date))
  ;(state.goals||[]).forEach(g=>add('Meta',g.name,names[g.agent]||'','s-area',g.agent,''))
  for(const [k,log] of Object.entries(state.logs||{}))(log||[]).forEach(m=>{if(m.text&&m.agent!==undefined)add('Conversa',m.text.slice(0,90),names[k]||'','s-chat',k,'',m.ts?new Date(m.ts).toISOString().slice(0,10):'')})
  const grp=(G,kind,label,sec)=>{const g=G?.data;if(!g)return;const P=g.payload||{}
   for(const [col,what,s] of sec)for(const x of P[col]||[])add(label+' · '+what,x.name||x.text||'',s(x),'s-group',kind+':'+(col==='shop'?'shop':col==='notes'?'notes':col==='incomes'||col==='expenses'||col==='bills'?(kind==='family'?'money':'cash'):col==='events'?'agenda':col==='habits'?'habits':col==='goals'?'goals':col==='deals'?'deals':col==='products'?'products':col==='cash'?'cash':kind==='family'?'house':'tasks'),(x.notes||'')+' '+(x.chat||[]).map(c=>c.text).join(' '),x.date||'')}
  if(typeof Family!=='undefined')grp(Family.group,'family','Family',[['tasks','tarefa',x=>x.done?'feita':x.date?fmt(x.date,{day:'numeric',month:'short'}):''],['shop','compra',x=>x.done?'no carrinho':'na lista'],['expenses','gasto',x=>money(x.amount)],['incomes','entrada',x=>money(x.amount)],['bills','conta',x=>money(x.amount)],['goals','meta',x=>''],['habits','hábito',x=>''],['events','agenda',x=>x.date?fmt(x.date,{day:'numeric',month:'short'}):''],['notes','recado',x=>'']])
  if(typeof Team!=='undefined')grp(Team.group,'business','Business',[['tasks','tarefa',x=>x.done?'feita':x.date?fmt(x.date,{day:'numeric',month:'short'}):''],['deals','cliente',x=>money(x.amount||0)],['cash','caixa',x=>money(Math.abs(x.amount))],['products','produto',x=>money(x.price)]])
  return out
 }
 function results(q){
  const words=norm(q).split(/\s+/).filter(Boolean);if(!words.length)return []
  return items().filter(x=>words.every(w=>x.text.includes(w))).sort((a,b)=>(norm(a.label).startsWith(words[0])?0:1)-(norm(b.label).startsWith(words[0])?0:1)||b.date.localeCompare(a.date)).slice(0,40)
 }
 function list(q){
  const R=results(q)
  if(!q.trim())return '<p class="empty">Busque por nome, valor, categoria ou um trecho de conversa.</p>'
  if(!R.length)return '<p class="empty">Nada encontrado para “'+esc(q)+'”.</p>'
  return R.map(x=>btn(x.act,x.v,'<small>'+esc(x.kind)+'</small><b>'+esc(x.label)+'</b>'+(x.sub?'<span>'+esc(x.sub)+'</span>':''),'srow')).join('')
 }
 function open(){
  modal('Buscar','<div class="searchbox"><input type="search" id="searchq" placeholder="Tarefas, gastos, metas, conversas…" aria-label="Buscar" autocomplete="off" value="'+esc(last)+'"></div><div id="searchres" class="searchres">'+list(last)+'</div>')
  const i=document.getElementById('searchq');i.focus();i.oninput=()=>{last=i.value;document.getElementById('searchres').innerHTML=list(i.value)}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="s-"]');if(!b)return
  const v=b.dataset.v
  switch(b.dataset.act){
   case 's-open':open();break
   case 's-edit':{const [k,i]=v.split(':');if(dlg.open)dlg.close();edit(k,+i);break}
   case 's-area':if(dlg.open)dlg.close();Desk.open(+v);break
   case 's-chat':if(dlg.open)dlg.close();chat(+v);break
   case 's-group':{const [k,sec]=v.split(':'),G=k==='family'?Family.group:Team.group;if(dlg.open)dlg.close();go(k==='family'?4:5);G.api.open(sec);break}
  }
 })
 return {open,results}
})()
