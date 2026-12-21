// Tarefas que alguém do Family ou do Business deixou com você aparecem no seu dia (Início e Rotina).
// Concluir aqui conclui no grupo: o rodízio e a repetição do Family continuam valendo.
const Shared=(()=>{
 const today=()=>day()
 function mine(d){
  const out=[]
  for(const [kind,G,label,act] of [['family',typeof Family!=='undefined'&&Family.group,'Family','fam-done'],['business',typeof Team!=='undefined'&&Team.group,'Business','biz-done']]){
   const g=G&&G.data;if(!g)continue
   for(const t of g.payload?.tasks||[]){
    if(t.owner!==g.me||t.done||!t.date)continue
    if(t.date===d||(d===today()&&t.date<d))out.push({kind,label,act,t,group:g.name,late:t.date<today(),by:t.by&&t.by!==g.me?G.api.who(t.by):''})
   }
  }
  return out.sort((x,y)=>(x.t.time||'99').localeCompare(y.t.time||'99'))
 }
 function section(d,short){
  const L=mine(d);if(!L.length)return ''
  return '<section class="card list shared"><div class="between"><h2>Do Family e do Business</h2></div>'+
   L.slice(0,short?5:40).map(x=>'<div class="task sharedTask">'+btn(x.act,x.t.id,icon('check',15),'check','Concluir '+esc(x.t.name))+
    btn('go',x.kind==='family'?4:5,'<b>'+esc(x.t.name)+'</b><small><span class="sharedTag '+x.kind+'">'+x.label+'</span>'+(x.late?' <span class="lateTag">atrasada</span>':'')+(x.t.time?' · '+x.t.time:'')+(x.by?' · pedido por '+esc(x.by.toLowerCase()==='você'?'você':x.by):'')+'</small>','tmain')+'</div>').join('')+'</section>'
 }
 const count=d=>mine(d).length
 return {mine,section,count}
})()
