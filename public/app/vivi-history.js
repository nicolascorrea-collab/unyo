// Resultados conferidos ficam apenas neste navegador. Nunca entram no estado sincronizado.
const ViviHistory=(()=>{
 const {on,line,link,panel,plain}=Desk
 const owner=()=>user?.id||'guest'
 const when=d=>fmt(d,{dateStyle:'medium'})
 const num=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:8})
 const label=x=>num(x.value)+' '+x.unit
 const range=x=>x.low==null?'Sem faixa informada':'Referência de '+num(x.low)+' a '+num(x.high)
 const outside=x=>x.low!=null&&(x.value<x.low||x.value>x.high)
 const key=x=>JSON.stringify([plain(x.name).replace(/\s+/g,' '),x.unit.trim().replace(/μ/g,'µ').replace(/\s/g,''),plain(x.sample),plain(x.method)])
 const id=x=>x.date+key(x)
 const valid=x=>/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.date<=day()&&day(x.date+'T12:00')===x.date&&x.name.trim()&&x.unit.trim()&&Number.isFinite(x.value)&&
  ((x.low==null&&x.high==null)||(Number.isFinite(x.low)&&Number.isFinite(x.high)&&x.low<x.high))
 function groups(items){
  const map=new Map()
  for(const x of items.slice().sort((a,b)=>b.date.localeCompare(a.date))){
   const k=key(x)
   if(!map.has(k))map.set(k,[])
   map.get(k).push(x)
  }
  return [...map.values()]
 }
 function saveLocal(account,change){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('unyo-exames-locais',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('historico')
   request.onerror=request.onblocked=()=>reject(Error('storage'))
   request.onsuccess=()=>{
    const db=request.result
    const tx=db.transaction('historico',change?'readwrite':'readonly'),store=tx.objectStore('historico'),read=store.get(account)
    let result
    read.onsuccess=()=>{
     if(owner()!==account)return tx.abort()
     result=read.result||[]
     if(change){
      result=change(result)
      if(result.length)store.put(result,account)
      else store.delete(account)
     }
    }
    tx.oncomplete=()=>{db.close();resolve(result)}
    tx.onabort=()=>{db.close();reject(Error('storage'))}
   }
  })
 }
 const failed=()=>warn('Não foi possível acessar o histórico local. Confira o espaço e as permissões do navegador.')
 function guidance(items){
  const x=items[0]
  if(!outside(x))return ''
  const specialist=/ferritina|ferro|hemoglobina$|plaquetas|leucocitos/.test(plain(x.name))?'hematologista':/glicose|glicemia|glicada|tsh|t4 livre/.test(plain(x.name))?'endocrinologista':''
  return line('Resultado fora da faixa informada. Converse com quem pediu o exame ou com um médico de família.'+(specialist&&items[1]&&outside(items[1])?' Pergunte se vale consultar um '+specialist+'.':''))
 }
 function card(items,all){
  const [x,y]=items
  const diff=y&&compareLabs([y,x].map(t=>({date:t.date,items:[t]})))?.rows[0]
  const position=x.low==null?'Sem referência':x.value<x.low?'Abaixo da faixa':x.value>x.high?'Acima da faixa':'Dentro da faixa'
  const before=diff?diff.trend+' · antes '+label(y)+' em '+when(y.date):'Primeira coleta'
  return '<details class="labHistory"><summary><b>'+esc(x.name)+icon('right',16)+'</b><small>'+esc([when(x.date),x.sample,x.method].filter(Boolean).join(' · '))+'</small>'+
   '<strong>'+esc(label(x))+'</strong><small>'+esc(position+' · '+before)+'</small></summary>'+
   (diff?line(diff.note+(diff.changed?' As faixas mudaram entre as coletas.':'')):'')+guidance(items)+
   items.map(t=>'<div class="labRow"><b>'+esc(when(t.date)+' · '+label(t))+'</b><small>'+esc(range(t))+'</small>'+
    '<button type="button" class="link" data-local-remove="'+all.indexOf(t)+'">Remover resultado</button></div>').join('')+'</details>'
 }
 function paint(el,items,account){
  if(!el?.isConnected||owner()!==account)return
  const list=groups(items)
  el.innerHTML=list.length?'<h2>Por indicador</h2>'+line('Abra para ver todas as coletas. Nome, unidade, material e método precisam coincidir. Confira o laudo original antes de comparar.')+
   list.map(g=>card(g,items)).join('')+line('Subir ou cair não define melhora ou piora. Se o laudo indicar valor crítico, procure atendimento imediato.')+
   link('doctor',0,'Ver junto com minhas medidas','soft wide')+link('visit',0,'Planejar consulta','link wide')+'<button class="link wide" type="button" data-local-remove="all">Apagar histórico local</button>':
   line('A primeira coleta será seu ponto de partida. A partir da segunda, veja o que subiu, caiu ou voltou à faixa do laboratório.')
  el.onclick=e=>{
   const b=e.target.closest('[data-local-remove]')
   if(!b||account!==owner())return
   const item=items[b.dataset.localRemove]
   modal(item?'Remover resultado?':'Apagar histórico local?', '<form>'+line(item?item.name+' · '+when(item.date)+' · '+label(item):'Todos os resultados salvos neste aparelho para este perfil serão removidos.')+line('Os arquivos originais ficam como estão.')+submit('Confirmar remoção')+'</form>',async()=>{
    try{
     const left=await saveLocal(account,old=>item?old.filter(t=>id(t)!==id(item)):[])
     if(owner()===account&&b.isConnected){dlg.close();paint(el,left,account)}
    }catch{failed()}
   },0)
  }
 }
 function page(){
  const account=owner()
  requestAnimationFrame(async()=>{
   const el=document.getElementById('localLabs')
   if(!el)return
   try{paint(el,await saveLocal(account),account)}catch{el.textContent='Histórico local indisponível neste navegador.'}
  })
  return panel('Meus exames',line('Adicione resultados de várias datas. Confira os valores antes de salvar. O histórico fica só neste navegador e pode ser perdido ao limpar os dados.')+
   link('historyAdd','','Adicionar resultados','action wide')+
   (user?link('historyAttached','','Revisar PDFs dos meus arquivos','soft wide'):'')+
   (user?line('Anexar guarda o arquivo. Para incluir novos laudos no histórico, revise os PDFs novamente.'):'')+
   '<div id="localLabs" aria-live="polite">Abrindo histórico…</div>')+
   panel('Comparação avulsa',line('Compare duas datas sem guardar os valores.')+
   Desk.buttons(user?link('labCompare','','Dois PDFs','soft'):'',link('labManual','','Digitar valores','soft')))
 }
 async function review(account,candidates,missed,anchor){
  const current=await saveLocal(account)
  if(!anchor?.isConnected||!dlg.open||owner()!==account)return
  const known=new Map(current.map(x=>[id(x),x])),pending=new Map(),conflicts=new Set()
  let duplicates=0
  for(const x of candidates){
   if(!valid(x)){missed.push('Coleta ou valor inválido');continue}
   const k=id(x),old=known.get(k)||pending.get(k)
   if(!old){pending.set(k,x);continue}
   if(old.value===x.value&&old.low===x.low&&old.high===x.high)duplicates++
   else{conflicts.add(k);pending.delete(k)}
  }
  const rows=[...pending.values()].filter(t=>!conflicts.has(id(t)))
  const summary=(missed.length?line('Confira manualmente · '+missed.join(', ')):'')+
   (duplicates?line('Resultados repetidos ignorados · '+duplicates):'')+
   (conflicts.size?line('Valores diferentes para a mesma coleta · '+conflicts.size+'. Eles não serão incluídos. Confira o original e corrija manualmente.'):'')
  if(!rows.length)return modal('Nenhum resultado novo',summary+line('Para fotos, PDFs escaneados ou resultados que não apareceram, digite os valores do laudo.')+link('historyManual','','Digitar resultado','action wide'),null,0)
  modal('Conferir resultados','<form id="labReview">'+summary+line('Marque apenas os seus resultados. Confira data, indicador, unidade, valor e referência com o original. O leitor pode omitir itens e não identifica o paciente, material ou método automaticamente.')+
   rows.map((x,i)=>'<div class="labReview"><label><input type="checkbox" name="ok'+i+'"><span>'+esc(x.name+' · '+label(x))+'<small>'+esc(when(x.date)+' · '+range(x))+'</small><small>'+esc([x.origin,x.sample,x.method].filter(Boolean).join(' · '))+'</small></span></label></div>').join('')+
   line('Somente os marcados serão guardados neste navegador.'+(account==='guest'?' Outros visitantes neste aparelho poderão vê-los.':''))+submit('Salvar neste aparelho')+'</form>',async d=>{
    const selected=rows.filter((_,i)=>d['ok'+i]).map(({origin,...x})=>x)
    if(!selected.length)return warn('Marque os resultados que você conferiu.')
    const form=document.getElementById('labReview')
    let count=0
    try{
     const updated=await saveLocal(account,old=>{
      const keys=new Set(old.map(id)),fresh=selected.filter(t=>!keys.has(id(t)))
      count=fresh.length
      return old.concat(fresh)
     })
     if(owner()!==account||!form?.isConnected)return
     dlg.close()
     paint(document.getElementById('localLabs'),updated,account)
     note(count===selected.length?'Histórico atualizado':'O histórico mudou. Confira os resultados salvos.')
    }catch{failed()}
   },0)
 }
 async function collect(attached,files=[]){
  const account=owner()
  modal('Lendo seus laudos','<p id="readingLabs" role="status">Procurando PDFs…</p>',null,0)
  const anchor=document.getElementById('readingLabs'),rows=[],missed=[]
  const active=()=>anchor?.isConnected&&dlg.open&&owner()===account
  if(attached){
   if(!user)return
   try{files=await Files.list(0,true)}catch{if(active())anchor.textContent='Não consegui abrir os arquivos. Confira sua conexão e tente de novo.';return}
  }
  if(!active())return
  for(const [i,file] of files.entries()){
   if(!active())return
   anchor.textContent='Lendo '+(i+1)+' de '+files.length+'…'
   const origin=attached?Files.label(file.name):file.name
   if(!/\.pdf$/i.test(file.name)||file.size>Files.MAX){missed.push(origin);continue}
   try{
    const report=attached?await Files.readHealthPdf(file.name,account):await readLabPdf(await file.arrayBuffer())
    for(const x of report.items)rows.push({...x,date:report.date,origin})
   }catch{missed.push(origin)}
  }
  if(active())try{await review(account,rows,missed,anchor)}catch{failed()}
 }
 on('historyAttached',()=>collect(true))
 on('historyAdd',()=>{
  modal('Adicionar resultados',line('Escolha um ou mais PDFs com texto e data de coleta, até 10 MB cada. A leitura é local. Você decide o que guardar.')+
   '<input hidden id="pickLabs" type="file" multiple accept="application/pdf,.pdf"><button type="button" class="action wide" id="pickLabButton">Escolher PDFs</button>'+
   line('Para fotos, exames em papel ou valores que faltaram, digite um indicador por vez.')+link('historyManual','','Digitar resultado','soft wide'),null,0)
  const input=document.getElementById('pickLabs')
  document.getElementById('pickLabButton').onclick=()=>input.click()
  input.onchange=()=>{if(input.files.length)collect(false,[...input.files])}
 })
 on('historyManual',()=>{
  const account=owner(),numeric='inputmode="decimal" maxlength="18"'
  const number=s=>/^-?\d{1,9}(,\d{1,8})?$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN
  modal('Resultado do exame','<form id="labEntry">'+field('Data da coleta','collected','','date','required max="'+day()+'"')+
   field('Indicador','marker','','text','required maxlength="70" placeholder="Ex. Ferritina"')+
   '<div class="two">'+field('Resultado','reading','','text',numeric+' required')+field('Unidade','unit','','text','required maxlength="24" placeholder="ng/mL"')+'</div>'+
   line('Use vírgula para decimais, sem ponto de milhar. Copie a faixa do laudo se houver dois limites.')+
   '<div class="two">'+field('Mínimo','lo','','text',numeric)+field('Máximo','hi','','text',numeric)+'</div>'+
   '<details class="foldy"><summary>Material e método '+icon('right',16)+'</summary>'+field('Material','sample','','text','maxlength="60"')+field('Método','method','','text','maxlength="60"')+'</details>'+submit('Conferir')+'</form>',async d=>{
    const x={date:d.collected,name:d.marker.trim(),value:number(d.reading),low:d.lo?number(d.lo):null,high:d.hi?number(d.hi):null,unit:d.unit.trim(),sample:d.sample.trim(),method:d.method.trim()}
    if(!valid(x))return warn('Confira o resultado, a unidade e os dois limites da faixa. Use vírgula para decimais.')
    try{await review(account,[x],[],document.getElementById('labEntry'))}catch{failed()}
   },0)
 })
 // Não inserir dados locais no estado, na conversa ou no texto compartilhável.
 async function visit(){
  const account=owner(),items=await saveLocal(account)
  if(owner()!==account)return ''
  if(!items.length)return line('Nenhum resultado conferido neste navegador. Adicione os laudos na aba Exames.')
  return line('Duas coletas mais recentes por indicador, mesmo antes dos últimos 30 dias. Leve os laudos originais.')+
   groups(items).map(g=>{
    const x=g[0]
    return '<div class="labReview"><b>'+esc([x.name,x.sample,x.method].filter(Boolean).join(' · '))+'</b>'+
     g.slice(0,2).map(t=>'<span>'+esc(when(t.date)+' · '+label(t))+'<small>'+esc(range(t))+'</small></span>').join('')+
     guidance(g)+'</div>'
   }).join('')
 }
 return {page,visit}
})()
