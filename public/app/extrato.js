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
 function ofx(text){
  const out=[]
  for(const block of text.split(/<STMTTRN>/i).slice(1)){
   const tag=t=>{const m=block.match(new RegExp('<'+t+'>([^<\\r\\n]*)','i'));return m?m[1].trim():''}
   const amount=cents(tag('TRNAMT').replace(',','.')),d=date(tag('DTPOSTED'))
   const name=tidy(tag('MEMO')||tag('NAME')||'Lançamento')
   if(amount&&d)out.push({date:d,name,amount,id:tag('FITID')})
  }
  return out
 }
 function csv(text){
  const lines=text.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim())
  if(lines.length<2)return []
  const sep=[';',',','\t'].sort((a,b)=>lines[0].split(b).length-lines[0].split(a).length)[0]
  const split=l=>{const r=[];let cur='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===sep&&!q){r.push(cur);cur=''}else cur+=ch}r.push(cur);return r.map(x=>x.trim())}
  // A linha de cabeçalho pode não ser a primeira (alguns bancos põem nome e período antes).
  let hi=lines.findIndex(l=>/data|date/i.test(l)&&/valor|amount|value|quantia/i.test(l));if(hi<0)hi=0
  const head=split(lines[hi]).map(strip)
  const col=(...re)=>head.findIndex(h=>re.some(r=>r.test(h)))
  const cd=col(/^data|^date|lancamento$/),cv=col(/^valor|^amount|^value|quantia/),cn=col(/descri|historico|title|estabelecimento|lancamento|memo|detalhe/)
  if(cd<0||cv<0)return []
  // Fatura de cartão (ex.: Nubank "date,title,amount"): valores positivos são gastos.
  const card=head.includes('title')&&head.includes('amount')
  const out=[]
  for(const l of lines.slice(hi+1)){
   const r=split(l),d=date(r[cd]);let amount=cents(r[cv])
   if(!d||!amount)continue
   if(card)amount=-amount
   const name=tidy(cn>=0?r[cn]:'')||'Lançamento'
   if(/^saldo|^sdo |saldo do dia|saldo anterior/i.test(strip(name)))continue
   out.push({date:d,name,amount,id:''})
  }
  return out
 }
 async function read(file){
  const buf=await file.arrayBuffer()
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{text=new TextDecoder('windows-1252').decode(buf)}
  return /<OFX>|OFXHEADER/i.test(text)?ofx(text):csv(text)
 }
 const key=x=>x.date+'|'+x.amount+'|'+strip(x.name)
 function preview(list,fileName){
  const have=new Set(state.money.map(m=>m.imp||key(m)))
  found=list.filter(x=>!have.has(x.id?'ofx:'+x.id:key(x))&&!have.has(key(x)))
  found.sort((a,b)=>a.date.localeCompare(b.date))
  const dup=list.length-found.length
  if(!list.length)return modal('Importar extrato','<p>Não encontrei lançamentos em “'+esc(fileName)+'”.</p><p class="fine">Use o extrato em <b>OFX</b> (o mais garantido) ou <b>CSV</b>, exportado pelo app ou site do seu banco.</p>'+btn('stmt-pick',0,'Escolher outro arquivo','primary wide'))
  const inn=found.filter(x=>x.amount>0).reduce((s,x)=>s+x.amount,0),out=found.filter(x=>x.amount<0).reduce((s,x)=>s+x.amount,0)
  const dates=found.map(x=>x.date).sort()
  modal('Importar extrato',
   (found.length?'<p><b>'+found.length+' lançamento'+(found.length>1?'s':'')+'</b> de '+fmt(dates[0],{day:'numeric',month:'short'})+' a '+fmt(dates.at(-1),{day:'numeric',month:'short',year:'numeric'})+'.</p>'+
   '<div class="stmtsum"><div><small>Entradas</small><b class="pos">'+money(inn)+'</b></div><div><small>Saídas</small><b>'+money(-out)+'</b></div></div>'+
   '<div class="stmtlist">'+found.slice(0,60).map(x=>'<div><span><b>'+esc(x.name)+'</b><small>'+fmt(x.date,{day:'numeric',month:'short'})+' · '+category(x.name)+'</small></span><em class="'+(x.amount>0?'pos':'')+'">'+(x.amount>0?'+':'−')+money(Math.abs(x.amount))+'</em></div>').join('')+(found.length>60?'<p class="fine">e mais '+(found.length-60)+'…</p>':'')+'</div>':'<p>Todos os lançamentos deste arquivo já estão no app.</p>')+
   (dup?'<p class="fine">'+dup+' já estava'+(dup>1?'m':'')+' no app e '+(dup>1?'ficaram':'ficou')+' de fora, para não duplicar.</p>':'')+
   (found.length?btn('stmt-save',0,'Importar '+found.length+' lançamento'+(found.length>1?'s':''),'primary wide'):'')+
   '<p class="fine">O arquivo é lido aqui no seu celular e não é enviado para ninguém. As categorias são escolhidas pela descrição; dá para corrigir depois no extrato do Nico.</p>')
 }
 function pick(){
  const inp=document.createElement('input');inp.type='file';inp.accept='.ofx,.OFX,.csv,.CSV,.txt,text/csv,application/x-ofx'
  inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(f.size>5*1048576)return note('Arquivo grande demais. Use um período menor.');try{preview(await read(f),f.name)}catch{note('Não foi possível ler esse arquivo.')}}
  inp.click()
 }
 function save(){
  if(!found.length)return
  for(const x of found)state.money.push({name:x.name,category:category(x.name),amount:x.amount,date:x.date,imp:x.id?'ofx:'+x.id:key(x),sample:false})
  const n=found.length;found=[]
  if(window.save()){dlg.close();render(false);note(n+' lançamento'+(n>1?'s importados':' importado'))}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="stmt-"]');if(!b)return;if(b.dataset.act==='stmt-pick')pick();if(b.dataset.act==='stmt-save')save()})
 function panel(){return '<section class="workPanel stmt"><div class="workTitle"><h2>Extrato do banco</h2>'+btn('stmt-pick',0,icon('plus',16)+'Importar','soft')+'</div><p class="fine">Exporte o extrato no app do seu banco em OFX ou CSV e importe aqui. O Nico separa as categorias e ignora o que já foi lançado.</p></section>'}
 return {panel,pick,cents,date,read:t=>/<OFX>|OFXHEADER/i.test(t)?ofx(t):csv(t)}
})()
