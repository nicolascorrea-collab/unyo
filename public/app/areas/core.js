// The seven workspaces share navigation and presentation, not their calculation rules.
const Desk=(()=>{
 const ids=['saude','financas','produtividade','negocios','estudos','lazer','juno']
 const titles=['Saúde','Finanças','Produtividade','Negócios','Estudos','Lazer','Meu plano']
 const themes=['#036853','#204eb8','#a13a11','#6535be','#af225a','#875100','#5634b5']
 const modules=[],actions=new Map()
 const symbols=[
  ['heart','book','chart','date','activity'],['chart','list','date','wallet','credit'],
  ['date','list','clock','folder'],['funnel','team','chart','wallet'],
  ['date','book','stack','circle','quiz'],['sun','pin','team','arrows'],
  ['home','date','list','chart']
 ]
 function addTool(i,tool){
  const m=modules[i]
  m.tool=tool
  tool.tab=m.tabs.push(tool.label)-1
 }
 function nav(m,i){
  return '<div class="subnav" aria-label="Ferramentas">'+m.tabs.map((t,j)=>{
   const label=({ 'Visão geral':'Resumo',Orçamento:'Limites' })[t]||t
   return '<button type="button" data-act="section" data-v="'+j+'" aria-label="'+esc(t===label?t:label+' · '+t)+'" aria-pressed="'+(j===tab)+'" class="'+(j===tab?'active':'')+'">'+icon(symbols[i][j],19)+esc(label)+'</button>'
  }).join('')+'</div>'
 }
 let current=-1,tab=0
 const register=(i,engine)=>{modules[i]=engine}
 const on=(action,handler)=>actions.set(action,handler)
 const run=(action,v)=>actions.get(action)?.(v)
 const link=(act,v,label,cls='action')=>btn(act,esc(v),label,cls)
 const launch=(i,label=titles[i])=>link('area',i,face(i,26)+esc(label),'miniAgent')
 const panel=(title,body,extra='')=>'<section class="workPanel"><div class="workTitle"><h2>'+title+'</h2>'+extra+'</div>'+body+'</section>'
 const row=(act,v,title,hint='',end=icon('right',17))=>link(act,v,'<span>'+esc(title)+'<small>'+esc(hint)+'</small></span>'+end,'workRow')
 const line=text=>'<div class="workHint">'+esc(text)+'</div>'
 const value=(main,desc)=>'<div class="workNumber">'+esc(main)+'</div>'+line(desc)
 const meter=pct=>'<div class="workMeter"><i style="width:'+Math.max(0,Math.min(100,pct||0))+'%"></i></div>'
 const short=d=>fmt(d,{day:'numeric',month:'short'})
 const decimal=n=>(n/100).toFixed(2).replace('.',',')
 const moneyField=(label,key,amount)=>field(label,key,amount==null?'':decimal(amount),'text','required inputmode="decimal" maxlength="14" placeholder="0,00"')
 const dateField=(label,d=day())=>field(label,'date',d,'date','required min="1900-01-01" max="2200-12-31"')
 const plain=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const option=(title,key,options,v)=>'<label>'+title+'<select name="'+key+'">'+options.map((s,j)=>'<option value="'+j+'" '+(j===v?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'
 const check=(key,label,checked=false)=>'<label class="toggle"><input type="checkbox" name="'+key+'" '+(checked?'checked':'')+'>'+esc(label)+'</label>'
 function form(title,fields,label,submitter,extra=''){
  modal(title,'<form>'+fields+submit(label)+'</form>'+extra,submitter,current>=0?current:undefined)
 }
 function change(fn,message){
  const before=JSON.stringify(state)
  fn()
  if(!save()){state=JSON.parse(before);return false}
  dlg.close();render(false)
  if(message)note(message)
  return true
 }
 function remove(title,text,fn){
  form(title,line(text),'Confirmar exclusão',()=>{const undo=checkpoint();if(change(fn))note('Excluído',undo)})
 }
 function open(i,historyMode='pushState',when=day(),section=0){
  if(dlg.open)dlg.close()
  // Conta as visitas para o Início mostrar as áreas mais usadas.
  if(i>=0&&i<7){state.usage??={};state.usage[i]=(state.usage[i]||0)+1}
  // Sem histórico do navegador: o gesto de arrastar para voltar fica desligado e o botão Voltar do app usa esta trilha.
  if(historyMode==='pushState'&&typeof Back!=='undefined')Back.push()
  current=i;tab=section;view=1;date=when
  if(historyMode)history.replaceState(null,'','#'+(ids[i]||'equipe')+(tab?'/'+tab:''))
  render();window.scrollTo(0,0)
  if(typeof Setup!=='undefined')Setup.maybe(i)
 }
 function leave(){
  current=-1
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 }
 function restore(){
  const [id,n]=location.hash.slice(1).split('/'),idx=ids.indexOf(id)
  if(idx>=0||id==='equipe'){
   current=idx;tab=modules[idx]?.tabs?.[+n]?+n:0;view=1;render()
  }else if(view===1){current=-1;view=0;render()}
 }
 window.addEventListener('popstate',()=>{dlg.close();restore()})
 function select(n){
  if(!modules[current]?.tabs[n])return
  tab=n
  history.replaceState(null,'','#'+ids[current]+'/'+n)
  render(false);window.scrollTo(0,0)
  $('.subnav .active')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 on('section',v=>select(+v))
 on('tool',v=>{
  const i=+v
  if(modules[i]?.tool)open(i,'pushState',day(),modules[i].tool.tab)
 })
 function teamPage(){
  const plan=Checkout.current(),badge=plan==='business'?' · Business':plan==='premium'?' · Premium':' · Demonstração'
  if(current===-1)return '<div class="teamTitle"><h1>Equipe</h1>'+btn('go',2,icon('chat',18)+'Conversas','soft')+'</div><div class="areasGrid">'+order.map(i=>{
   const m=modules[i]
   return link('area',i,face(i,88)+'<span><small>'+names[i]+(i===3&&plan!=='business'?' · Business':'')+'</small><b>'+titles[i]+'</b><em>'+esc(m.summary())+'</em></span>'+icon('up',19),'areaTile ag'+i).replace('class="areaTile','style="--tint:'+colors[i]+';--tone:'+themes[i]+'" class="areaTile')
  }).join('')+'</div>'
  const i=current,m=modules[i]
  // Zuri vem com o Business: sem o plano, a área mostra o que ela faz e como liberar.
  if(i===3&&typeof Plans!=='undefined'&&!Plans.has('zuri'))return '<div class="workspace" data-id="3" style="--tone:'+themes[3]+';--tint:'+colors[3]+'"><div class="workNav"><button type="button" class="back" data-act="back">'+icon('left',16)+'Voltar</button></div>'+Zuri.locked()+'</div>'
  return '<div class="workspace'+(tab?' innerArea':'')+'" data-id="'+i+'" style="--tone:'+themes[i]+';--tint:'+colors[i]+'">'+
   '<div class="workNav">'+'<button type="button" class="back" data-act="back">'+icon('left',16)+'Voltar</button>'+
    '<div class="swap"><button type="button" class="swapBtn" data-act="swap-open" aria-haspopup="true" aria-expanded="false">'+face(i,26)+'<span>'+titles[i]+'</span>'+icon('down',14)+'</button>'+
    '<div class="swapMenu" role="menu" hidden>'+order.map(n=>'<button type="button" role="menuitem" class="swapItem ag'+n+(n===i?' on':'')+'" data-act="swap-go" data-v="'+n+'" style="--tint:'+colors[n]+';--tone:'+themes[n]+'">'+face(n,30)+'<span><b>'+titles[n]+'</b><small>'+names[n]+'</small></span>'+(n===i?icon('check',16):'')+'</button>').join('')+'</div></div>'+(tab?btn('chat',i,icon('chat',20),'round areaTalk','Falar com '+names[i]):'')+'</div>'+
   (tab?'':
   '<section class="workHero"><div><b>'+names[i]+(i===3?badge:'')+'</b><h1>'+titles[i]+'</h1><p>'+esc(m.summary())+'</p>'+btn('chat',i,icon('chat',17)+'Falar com '+names[i],'primary')+'</div>'+Desk.art(i)+'<aside>'+face(i,162)+icon('spark',36)+'</aside></section>')+
   nav(m,i)+(m.before?.(tab)||'')+'<div class="workGrid">'+
   (m.tool.tab===tab?m.tool.page():m.page(tab))+
   // Depois do conteúdo da área: progresso, extrato (Nico) e arquivos.
   (tab===0&&m.tool.tab!==tab&&typeof Goals!=='undefined'?Goals.panel(i):'')+(i===1&&tab===0&&m.tool.tab!==tab&&typeof Statement!=='undefined'?Statement.panel():'')+(i===3&&tab===0&&typeof Team!=='undefined'?Team.panel():'')+(i!==4&&tab===0&&m.tool.tab!==tab&&typeof Files!=='undefined'?Files.panel(i):'')+'</div></div>'
 }
 // Seletor de assistente com o visual da Unyo (no lugar do menu do sistema).
 document.addEventListener('click',e=>{
  const menu=document.querySelector('.swapMenu'),btn=e.target.closest('[data-act="swap-open"]'),item=e.target.closest('[data-act="swap-go"]')
  if(item){menu.hidden=true;const n=+item.dataset.v;if(n!==current)open(n);return}
  if(btn){const show=menu.hidden;menu.hidden=!show;btn.setAttribute('aria-expanded',show);if(show)menu.querySelector('.on')?.scrollIntoView({block:'nearest'});return}
  if(menu&&!menu.hidden&&!e.target.closest('.swapMenu'))menu.hidden=true
 })
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b)return
  if(b.dataset.act==='area')open(+b.dataset.v)
  else run(b.dataset.act,b.dataset.v)
 })
 function response(agent,text,destination=agent){
  return [{agent,text,workspace:destination,ts:Date.now(),local:true}]
 }
 function interpretArea(text,i){
  const q=plain(text).replace(/^(juno|vivi|nico|lume|sol|pipa|zuri)[, ]+/,'')
  for(const j of new Set([i,...order])){
   const tool=modules[j].tool
   if(tool.match.test(q))return [{agent:j,text:tool.describe(),tool:j,ts:Date.now(),local:true}]
  }
  for(const j of new Set([i,...order])){
   const answer=modules[j].query?.(q,text)
   if(answer)return answer
  }
 }
 return {addTool,select,get tab(){return tab},register,on,run,link,launch,panel,row,line,value,meter,short,decimal,moneyField,dateField,plain,option,check,form,change,remove,open,leave,restore,teamPage,response,interpretArea,modules,titles,get index(){return current}}
})()
Desk.buttons=(...items)=>'<div class="workBtns">'+items.join('')+'</div>'
Desk.banner=(title,number,text,extra='')=>'<div class="workBanner"><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong>'+Desk.line(text)+extra+'</div>'
Desk.stats=(...pairs)=>'<div class="workScale">'+pairs.map(([k,v])=>'<div>'+esc(k)+'<b>'+esc(v)+'</b></div>').join('')+'</div>'
Desk.bars=(items,color,maxValue=Math.max(1,...items.map(x=>+x.val||0)))=>'<div class="trendBars" style="--bar:'+color+'">'+items.map(x=>'<div><b>'+(x.val==null?'–':localNum(x.val))+'</b><span><i style="height:'+Math.min(100,100*(x.val||0)/maxValue)+'%"></i></span>'+esc(x.label)+'</div>').join('')+'</div>'
// Independent line drawings follow the mascot without intercepting touch events.
// As curvas se repetem a cada 180 unidades. O deslocamento de meio SVG
// fecha o ciclo sem expor as bordas ou cortar a crista de uma onda.
Desk.sea=()=>['far','near'].map(layer=>
 '<svg aria-hidden="true" class="tide '+layer+'" viewBox="0 0 360 60" preserveAspectRatio="none"><path d="M0 18 C30 8 60 8 90 18 S150 28 180 18 S240 8 270 18 S330 28 360 18 V62 H0 Z"/></svg>'
).join('')
Desk.art=i=>{
 if(i===5)return Desk.sea()

 const scenes=[
  '<path d="M2 129H52L66 100L87 174L115 44L146 150L159 129H190M321 129H365L387 93L414 162L433 129H493"/><path d="M365 39C344 1 289 45 365 83C438 45 387 1 365 39Z" fill="#ffffff80"/>',
  '<path d="M60 233V192H101V233M120 233V158H161V233M299 233V127H340V233M359 233V81H400V233" fill="#ffffff85"/><path d="M36 168L141 105L178 122L337 22M301 21L339 21L332 60"/><circle cx="77" cy="64" r="35" fill="#fff"/><text x="64" y="79" fill="currentColor" stroke="none" font-size="45">$</text>',
  '<circle cx="232" cy="120" r="129" stroke-dasharray="3 17"/><circle cx="232" cy="120" r="113" fill="#ffffff82"/><path d="M50 97H113M18 120H89M65 143H110M326 52L356 19M307 29L315 39M373 161L388 175L419 138"/>',
  '<path d="M8 207L110 128L160 159L266 94L305 127L404 24M363 29L409 18L403 60"/><path d="M22 219L98 188L124 201L147 167L232 217L345 174L389 186L434 126" stroke-dasharray="4 12"/><circle cx="110" cy="128" r="10" fill="white"/><circle cx="305" cy="127" r="10" fill="white"/>',
  '<g transform="rotate(-14 125 100)"><rect x="66" y="21" width="139" height="174" rx="14" fill="#fff"/><path d="M87 60H174M87 79H158M87 98H126"/></g><g transform="rotate(19 319 119)"><rect x="242" y="51" width="132" height="162" rx="12" fill="#fff"/><path d="M278 87H343M278 107H343M278 127H343M278 147H312"/></g>',
  '', // A Sol usa a cena de mar com duas camadas.
  '<ellipse cx="238" cy="124" rx="195" ry="61" transform="rotate(-24 238 124)"/><ellipse cx="238" cy="124" rx="179" ry="81" transform="rotate(20 238 124)" stroke-dasharray="4 12"/><circle cx="85" cy="184" r="15" fill="#fff"/><circle cx="367" cy="36" r="13" fill="#fff"/>'
 ]
 return '<svg aria-hidden="true" viewBox="0 0 440 235" class="scenery" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+scenes[i]+'</svg>'
}
Desk.artStat=(symbol,title,value,hint,extra='')=>'<div class="toolArt">'+icon(symbol,32)+'<small>'+esc(title)+'</small><strong>'+esc(value)+'</strong><p>'+esc(hint)+'</p>'+extra+'</div>'
Desk.week=d=>{
 const monday=shift(d,-((new Date(d+'T12:00').getDay()+6)%7))
 return Array.from({length:7},(_,i)=>shift(monday,i))
}
Desk.period=(act,label,canNext=true)=>'<div class="period">'+btn(act,-1,icon('left'),'','Anterior')+Desk.link(act,0,esc(label),'')+
 '<button type="button" data-act="'+act+'" data-v="1" aria-label="Próximo" '+(canNext?'':'disabled')+'>'+icon('right')+'</button></div>'
Desk.on('weekShift',v=>{
 const next=+v?shift(date,7*Number(v)):day()
 if(next<'1900-01-01'||next>'2200-12-31')return
 date=next;render(false)
})
Desk.weekHeader=(pastOnly=false)=>{
 const days=Desk.week(date)
 const label=days[0].slice(0,7)===days[6].slice(0,7)?String(+days[0].slice(-2))+' a '+fmt(days[6],{dateStyle:'medium'}):fmt(days[0],{dateStyle:'short'}).slice(0,5)+' – '+fmt(days[6],{dateStyle:'short'})
 return Desk.period('weekShift',label,!pastOnly||days[6]<day())
}
Desk.taskRow=(t,act='schedule')=>{
 const i=state.tasks.indexOf(t)
 return '<div class="toolTask"><button class="taskCheck" data-act="finishTask" data-v="'+i+'" aria-pressed="'+!!t.done+'" aria-label="'+esc((t.done?'Reabrir ':'Concluir ')+t.name)+'">'+
 icon(t.done?'check':'circle',19)+'</button>'+Desk.row(act,i,t.name,[Desk.short(t.date),t.time,t.duration+' min'].filter(Boolean).join(' · '))+'</div>'
}
