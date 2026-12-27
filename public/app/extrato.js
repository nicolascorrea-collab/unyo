// Importar extrato do banco (OFX ou CSV) para as finanças do Nico.
// Tudo acontece no aparelho: o arquivo não é enviado para lugar nenhum, só os lançamentos entram na conta.
const Statement=(()=>{
 let found=[]
 const strip=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 // "R$ -1.234,56", "-1234.56", "1.234,56-", "(12,00)" -> centavos
 function cents(raw){
  let s=String(raw??'').replace(/R\$|\s|\u00a0/g,'');if(!s)return null
  const neg=/^-|-$|^\(.*\)$/.test(s);s=s.replace(/[-()+]/g,'')
  const c=s.lastIndexOf(','),d=s.lastIndexOf('.')
  if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'')
  else if(c>=0)s=s.replace(/\./g,'').replace(',','.')
  else if(d>=0&&/\.\d{3}$/.test(s)&&!/\.\d{1,2}$/.test(s))s=s.replace(/\./g,'')
  const n=Number(s);if(!isFinite(n))return null
  return Math.round(n*100)*(neg?-1:1)
 }
 // "31/12/2026", "31/12/26", "2026-12-31", "20261231..." -> "2026-12-31"
 function date(raw){
  const s=String(raw??'').trim();let m
  if(m=s.match(/^(\d{4})(\d{2})(\d{2})/))return m[1]+'-'+m[2]+'-'+m[3]
  if(m=s.match(/^(\d{4})-(\d{2})-(\d{2})/))return m[0]
  if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/)){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')}
  return null
 }
 const tidy=s=>String(s??'').replace(/\s+/g,' ').trim().slice(0,64)
 const clean=s=>tidy(String(s||'').replace(/^(?:\d{6,}\s+|compra (?:no )?debito\s*[-:]?\s*)/i,''))
 const validDate=d=>d&&d>='1900-01-01'&&d<='2200-12-31'&&day(d+'T12:00')===d
 const ignore=name=>/^(?:saldo|sdo|totaldo|pagamentorecebido|pagamentodefatura|pagamentofatura|pagamentodecartao|pagtofatura|pagamentocartao|pgtofatura|aplicacao|aplicautom|apliccdb|resgate|investimentorenda)/.test(strip(name).replace(/[^a-z]/g,''))
 const parse=text=>/<OFX>|OFXHEADER/i.test(text)?ofx(text):csv(text)
 function ofx(text){
  const out=[]
  const tag=(s,k)=>s.match(new RegExp('<'+k+'>([^<\\r\\n]*)','i'))?.[1].trim()||''
  const ledger=text.split(/<LEDGERBAL>/i)[1]?.split(/<\/LEDGERBAL>/i)[0]
  if(ledger){
   const value=cents(tag(ledger,'BALAMT')),d=date(tag(ledger,'DTASOF'))
   if(value!=null&&validDate(d))out.ledger={value,date:d}
  }
  for(const item of text.split(/<STMTTRN>/i).slice(1)){
   const block=item.split(/<\/STMTTRN>/i)[0],t=k=>tag(block,k)
   const amount=cents(t('TRNAMT')),d=date(t('DTPOSTED'))
   const name=clean(t('MEMO')||t('NAME')||'Lançamento')
   if(amount&&validDate(d)&&!ignore(name))out.push({date:d,name,amount,id:t('FITID')})
  }
  return out
 }
 function csv(text){
  const lines=text.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim())
  const hi=lines.findIndex(l=>/\b(data|date)\b/.test(strip(l))&&/valor|amount|value|quantia|credito|debito/.test(strip(l)))
  if(hi<0)return []
  const sep=[';',',','\t'].sort((a,b)=>lines[hi].split(b).length-lines[hi].split(a).length)[0]
  function split(l){
   const r=[];let cur='',q=false
   for(let i=0;i<l.length;i++){
    const ch=l[i]
    if(ch==='"'){if(q&&l[i+1]==='"'){cur+='"';i++}else q=!q}
    else if(ch===sep&&!q){r.push(cur.trim());cur=''}else cur+=ch
   }
   return r.concat(cur.trim())
  }
  const head=split(lines[hi]).map(strip)
  const col=(...patterns)=>patterns.map(p=>head.findIndex(h=>p.test(h))).find(i=>i>=0)??-1
  const cd=col(/^data.*lancamento/,/^data|^date/),cv=col(/^valor|^amount|^value|quantia/)
  const cn=col(/^descri/,/^historico|^title|^estabelecimento|^memo|^detalhe/,/^lancamento|^transacao/)
  const dc=col(/^(?:d\s*\/\s*c|c\s*\/\s*d|tipo|natureza|debito\/credito|credito\/debito)/)
  const cr=col(/^credito(?:\s|$)/),db=col(/^debito(?:\s|$)/),id=col(/^identificador|^fitid/)
  if(cd<0||cn<0||cv<0&&cr<0&&db<0)return []
  const card=head.includes('title')&&head.includes('amount'),out=[]
  for(const l of lines.slice(hi+1)){
   const r=split(l),d=date(r[cd]),name=clean(r[cn])
   if(!validDate(d)||!name||ignore(name))continue
   const raw=r[cv]||'',sign=strip(r[dc]||raw.match(/[dc]$/i)?.[0])
   let amount=cents(raw.replace(/[dc]$/i,''))
   if(cv<0){
    const debit=cents(r[db]),credit=cents(r[cr])
    if(debit&&credit)continue
    amount=debit?-Math.abs(debit):Math.abs(credit||0)
   }else if(card)amount=-amount
   else if(/^(d|debito)$/.test(sign))amount=-Math.abs(amount)
   else if(/^(c|credito)$/.test(sign))amount=Math.abs(amount)
   if(amount)out.push({date:d,name,amount,id:r[id]||''})
  }
  return out
 }
 const key=x=>x.date+'|'+x.amount+'|'+strip(x.name)
 const imp=x=>x.id?'ofx:'+x.id:key(x)
 const dot=c=>categoryColors[categories.indexOf(c)]||'#00a981'
 let ledger,owner
 function preview(list,fileName){
  owner=state;ledger=list.ledger
  const counts=new Map(),ids=new Set()
  for(const x of state.money){
   if(x.imp)ids.add(x.imp)
   counts.set(key(x),(counts.get(key(x))||0)+1)
  }
  found=list.filter(x=>{
   const k=key(x),n=counts.get(k)||0,dup=x.id&&ids.has(imp(x))
   if(n)counts.set(k,n-1)
   if(x.id)ids.add(imp(x))
   return !dup&&!n
  }).sort((a,b)=>a.date.localeCompare(b.date))
  const dup=list.length-found.length
  if(!list.length&&!ledger)return modal('Importar extrato','<p>Nenhum lançamento reconhecido em “'+esc(fileName)+'”. Confira o formato OFX ou CSV.</p>'+btn('stmt-pick',0,'Escolher outro arquivo','primary wide'))
  const row=(x,i)=>{
   const mine=x.amount>0?incomeCategory(x.name):category(x.name)
   return '<div class="stmtrow"><input type="checkbox" aria-label="Incluir '+esc(x.name)+'" data-include="'+i+'" checked><b>'+esc(x.name)+'</b><em'+(x.amount>0?' class="gain"':'')+'>'+money(x.amount)+'</em><span class="stmtcat" style="--dot:'+dot(mine)+'"><select aria-label="Categoria de '+esc(x.name)+'">'+(x.amount>0?incomes:categories).map(c=>'<option'+(c===mine?' selected':'')+'>'+c+'</option>').join('')+'</select></span></div>'
  }
  const rows=found.map((x,i)=>(x.date!==found[i-1]?.date?'<h3>'+fmt(x.date,{day:'numeric',month:'long'})+'</h3>':'')+row(x,i)).join('')
  modal('Importar extrato','<p class="fine">Toque na categoria para trocar.</p>'+
   '<div class="stmtsum"></div><div class="stmtlist">'+rows+'</div>'+
   (dup?'<p class="fine">Já registrados ou repetidos · '+dup+'</p>':'')+
   (ledger?'<label class="toggle stmtbal"><input type="checkbox" id="ofxBalance"><span>Ajustar saldo para '+money(ledger.value)+'<small>Saldo do banco em '+fmt(ledger.date,{day:'numeric',month:'short'})+'</small></span></label>':'')+
   btn('stmt-save',0,'Importar','primary wide'))
  $('#inside').onchange=e=>{const cat=e.target.closest('.stmtcat');if(cat)same(e.target);totals()}
  totals()
 }
 // Trocar a categoria de uma loja vale para todos os lançamentos dela nesta lista.
 function same(select){
  const at=el=>found[el.closest('.stmtrow').querySelector('[data-include]').dataset.include],x=at(select),k=Categorize.key(x.name)
  for(const el of document.querySelectorAll('.stmtcat select')){
   const y=at(el)
   if(el===select||k&&Categorize.key(y.name)===k&&y.amount<0===x.amount<0){el.value=select.value;el.parentElement.style.setProperty('--dot',dot(el.value))}
  }
 }
 function selected(){return [...document.querySelectorAll('[data-include]:checked')].map(el=>({...found[el.dataset.include],category:el.parentElement.querySelector('select').value}))}
 function totals(){
  if(!$('.stmtsum'))return
  const a=selected(),sum=sign=>a.reduce((s,x)=>s+Math.max(0,sign*x.amount),0)
  $('.stmtsum').innerHTML='<div><small>Entradas</small><b>'+money(sum(1))+'</b></div><div><small>Saídas</small><b>'+money(sum(-1))+'</b></div>'
  const b=$('[data-act="stmt-save"]');b.textContent='Importar · '+a.length;b.disabled=!a.length&&!$('#ofxBalance')?.checked
 }
 async function pick(){
  const inp=document.createElement('input'),account=state
  inp.type='file';inp.accept='.ofx,.OFX,.csv,.CSV,.txt,text/csv,application/x-ofx'
  inp.onchange=async()=>{
   const f=inp.files[0];if(!f)return
   if(f.size>5*1048576)return warn('Arquivo grande demais. Use um período menor.')
   try{
    const buf=await f.arrayBuffer()
    let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{text=new TextDecoder('windows-1252').decode(buf)}
    if(account===state)preview(parse(text),f.name)
   }catch{warn('Não foi possível ler esse arquivo.')}
  }
  inp.click()
 }
 function commit(){
  if(owner!==state)return
  const a=selected(),batch=crypto.randomUUID(),undo=checkpoint(['money','catRules'])
  // O que a pessoa corrigiu aqui fica aprendido para os próximos extratos.
  for(const x of a)if(x.amount<0&&x.category&&x.category!==category(x.name))Categorize.teach(x.name,x.category)
  for(const x of a)state.money.push({name:x.name,category:x.category||category(x.name),amount:x.amount,date:x.date,imp:imp(x),batch})
  if($('#ofxBalance')?.checked)adjustBalance(ledger.value,ledger.date,batch)
  if(save()){found=[];owner=null;dlg.close();render(false);note('Extrato importado · '+a.length,undo)}
  else state.money=state.money.filter(x=>x.batch!==batch)
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="stmt-"]');if(!b)return
  if(b.dataset.act==='stmt-pick')pick()
  if(b.dataset.act==='stmt-save')commit()
  if(b.dataset.act==='stmt-drop'){
   const batch=b.dataset.v
   Desk.remove('Desfazer importação?','Os lançamentos e ajustes deste lote serão removidos, inclusive os editados.',()=>{state.money=state.money.filter(x=>x.batch!==batch)})
  }
 })
 function panel(){
  const last=state.money.findLast(x=>x.batch)
  return '<section class="workPanel stmt"><div class="workTitle"><h2>Extrato do banco</h2>'+btn('stmt-pick',0,icon('plus',16)+'Importar','soft')+'</div><p class="fine">Escolha um arquivo OFX ou CSV. O arquivo é lido neste aparelho.</p>'+(last?btn('stmt-drop',esc(last.batch),'Desfazer última importação','link wide'):'')+'</section>'
 }
 return {panel,pick,cents,date,read:parse,preview}
})()
