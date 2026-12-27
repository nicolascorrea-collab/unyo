// Arquivos de cada assistente (exames, recibos, PDFs de estudo...) guardados no Supabase Storage.
// Pasta privada por conta: <id da conta>/<assistente>/<arquivo>. Só a própria pessoa vê.
const Files=(()=>{
 let activeUser
 const BUCKET='arquivos',MAX=10*1024*1024,cache={},loading={}
 const TYPES='image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf'
 async function token(){if(session.expires_at-60<Date.now()/1000)await refresh();return session.access_token}
 async function req(path,opt={}){
  const r=await fetch(SUPABASE_URL+'/storage/v1/'+path,{...opt,headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+await token(),...(opt.headers||{})},signal:AbortSignal.timeout(opt.timeout||20000)})
  const t=await r.text(),d=t?JSON.parse(t):null
  if(!r.ok)throw d?.statusCode||r.status
  return d
 }
 const folder=i=>user.id+'/'+i+'/'
 const label=n=>n.replace(/^\d+-/,'').replace(/_/g,' ')
 const size=b=>b>1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB'
 const isImg=n=>/\.(jpe?g|png|webp|heic|heif)$/i.test(n)
 function resetCache(){if(activeUser!==user?.id){activeUser=user?.id;for(const key in cache)delete cache[key]}}
 async function list(i,force){
  resetCache()
  if(!user)return []
  if(cache[i]&&!force)return cache[i]
  const account=user.id
  const d=await req('object/list/'+BUCKET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:folder(i),limit:100,sortBy:{column:'created_at',order:'desc'}})})
  if(account!==user?.id)return []
  return cache[i]=(d||[]).filter(f=>f.id).map(f=>({name:f.name,size:f.metadata?.size||0,at:f.created_at}))
 }
 // Foto grande vira JPEG de até 2000 px: sobe mais rápido e ocupa menos espaço.
 async function shrink(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size<1.5*1048576)return file
  try{
   const img=await createImageBitmap(file),k=Math.min(1,2000/Math.max(img.width,img.height))
   const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));return blob?new File([blob],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file
  }catch{return file}
 }
 async function upload(i,file){
  const account=user?.id
  file=await shrink(file)
  if(!account||account!==user?.id)throw 'conta'
  if(file.size>MAX)throw 'grande'
  const safe=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_').slice(-60)||'arquivo'
  await req('object/'+BUCKET+'/'+folder(i)+Date.now()+'-'+safe,{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','x-upsert':'false'},body:file,timeout:60000})
  delete cache[i]
 }
 async function url(i,name){const d=await req('object/sign/'+BUCKET+'/'+folder(i)+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:600})});return SUPABASE_URL+'/storage/v1'+d.signedURL}
 async function readHealthPdf(name,account){
  if(!account||account!==user?.id||!cache[0]?.some(f=>f.name===name)||!/^[\w.-]+\.pdf$/i.test(name))throw Error('PDF inválido')
  const auth=await token()
  if(account!==user?.id)throw Error('Conta alterada')
  const response=await fetch(SUPABASE_URL+'/storage/v1/object/authenticated/'+BUCKET+'/'+account+'/0/'+name,{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+auth},cache:'no-store',signal:AbortSignal.timeout(30000)})
  if(!response.ok||account!==user?.id)throw Error('Arquivo indisponível')
  const bytes=await response.arrayBuffer()
  if(bytes.byteLength>MAX)throw Error('Arquivo grande')
  return readLabPdf(bytes)
 }
 async function remove(i,name){await req('object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:[folder(i)+name]})});delete cache[i]}
 // Apaga tudo da conta (usado ao excluir a conta).
 async function wipe(){if(!user)return;for(let i=0;i<7;i++){try{const all=await list(i,true);if(all.length)await req('object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:all.map(f=>folder(i)+f.name)})})}catch{}}}
 function rowHTML(i,f){return '<button type="button" class="frow" data-act="file-open" data-v="'+i+'|'+esc(f.name)+'"><span class="ficon">'+(isImg(f.name)?icon('spark',18):'PDF')+'</span><span class="fname"><b>'+esc(label(f.name))+'</b><small>'+fmt(f.at.slice(0,10),{day:'numeric',month:'short'})+' · '+size(f.size)+'</small></span>'+icon('right',16)+'</button>'}
 // Cartão da página do assistente. Carrega a lista depois e preenche no lugar.
 function panel(i){
  resetCache()
  const hints=['exames, receitas e atestados','recibos, boletos e comprovantes','documentos e anotações','propostas e notas','PDFs e fotos do caderno','ingressos e reservas','documentos da equipe']
  if(!user)return '<section class="workPanel files"><div class="workTitle"><h2>Arquivos</h2></div><p class="fine">Entre na sua conta para guardar '+hints[i]+'.</p></section>'
  const body=cache[i]?(cache[i].length?cache[i].slice(0,4).map(f=>rowHTML(i,f)).join('')+(cache[i].length>4?btn('file-all',i,'Ver todos ('+cache[i].length+')','link wide'):''):'<p class="fine">Guarde aqui '+hints[i]+'. Fotos e PDFs de até 10 MB.</p>'):'<p class="fine">Carregando…</p>'
  if(!cache[i]&&!loading[i]){loading[i]=1;list(i).then(()=>{loading[i]=0;const el=$('#files'+i);if(el)el.outerHTML=panel(i)}).catch(()=>{loading[i]=0;const el=$('#files'+i);if(el)el.querySelector('.fine').textContent='Não foi possível carregar os arquivos.'})}
  return '<section class="workPanel files" id="files'+i+'"><div class="workTitle"><h2>Arquivos</h2>'+btn('file-add',i,icon('plus',16)+'Anexar','soft')+'</div>'+body+'</section>'
 }
 function all(i){modal('Arquivos',(cache[i]||[]).map(f=>rowHTML(i,f)).join(''))}
 async function open(i,name){
  modal(esc(label(name)),'<p class="fine">Abrindo…</p>')
  try{
   const place=$('#inside .fine'),account=user?.id
   const u=await url(i,name)
   if(!place?.isConnected||user?.id!==account||!dlg.open)return
   $('#inside').innerHTML=$('#inside').innerHTML.replace(/<p class="fine">Abrindo…<\/p>/,'')+
    (isImg(name)?'<img class="fview" src="'+u+'" alt="'+esc(label(name))+'">':'<p class="fine">PDF guardado com segurança. O link vale por 10 minutos.</p><a class="primary wide btnlink" href="'+u+'" target="_blank" rel="noopener">Ver PDF</a>')+
    btn('file-del',i+'|'+esc(name),'Excluir arquivo','danger')+(i===4?btn('library','','Voltar à biblioteca','wide link'):'')
  }catch{$('#inside .fine').textContent='Não foi possível abrir o arquivo agora.'}
 }
 function pick(i){
  const inp=document.createElement('input');inp.type='file';inp.accept=TYPES+',.heic,.pdf';inp.multiple=true
  inp.onchange=async()=>{
   const picked=[...inp.files];if(!picked.length)return
   note(picked.length>1?"Enviando "+picked.length+' arquivos…':'Enviando arquivo…')
   let ok=0,big=0
   for(const f of picked){try{await upload(i,f);ok++}catch(e){if(e==='grande'||e===413||e==='413')big++}}
   await list_(i)
   note(ok?(ok>1?ok+' arquivos guardados':'Arquivo guardado'):big?'Não foi possível enviar: o limite é 10 MB.':'Não foi possível enviar o arquivo.')
  }
  inp.click()
 }
 async function list_(i){try{await list(i,true)}catch{};const el=$('#files'+i);if(el)el.outerHTML=panel(i)}
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act^="file-"]');if(!b)return
  const v=b.dataset.v
  switch(b.dataset.act){
   case 'file-add':pick(+v);break
   case 'file-all':all(+v);break
   case 'file-open':{const [i,n]=v.split('|');open(+i,n);break}
   case 'file-del':{const [i,n]=v.split('|');Gestos.ask('Excluir arquivo?','O arquivo é apagado de vez. Não dá para desfazer.','Excluir',async()=>{try{await remove(+i,n);dlg.close();note('Arquivo excluído');if(+i===4)Desk.run('library');else list_(+i)}catch{note('Não foi possível excluir agora.')}});break}
  }
 })
 return {readHealthPdf,panel,wipe,list,upload,label,rowHTML,req,shrink,MAX}
})()

// Leitura local de laudos com texto selecionável, sem serviços externos.
function readLabText(lines){
 const dates=new Set(),items=[]
 let marker=''
 const known=/^(ferro sérico|ferro serico|ferro|ferritina|glicose em jejum|glicemia de jejum|glicemia em jejum|glicose|hemoglobina glicada|hemoglobina|hematócrito|plaquetas|leucócitos|vitamina b12|vitamina d|colesterol total|colesterol hdl|colesterol ldl|hdl|ldl|triglicerídeos|creatinina|ureia|uréia|ácido úrico|tsh|t4 livre|potássio|sódio|cálcio|insulina|magnésio)(?=$|[\s:–-])/i
 for(const raw of lines){
  let line=raw.replace(/\s+/g,' ').trim()
  const when=line.match(/(?:coleta(?:do|da)?|colheita)\D{0,24}(\d{2})[\/.-](\d{2})[\/.-](\d{4})/i)
  if(when)dates.add(when[3]+'-'+when[2]+'-'+when[1])
  const title=line.match(known)
  if(title){
   marker=title[1]
   line=line.slice(marker.length).trim()
   if(!line||line===':')continue
  }else if(!/^resultado\s*[:–-]/i.test(line)){
   if(!/^(método|material|amostra)\s*:/i.test(line))marker=''
   continue
  }
  if(!marker)continue
  const name=marker
  marker=''
  const m=line.match(/^(?:[:–-]\s*)?(?:resultado\s*[:–-]\s*)?(\d{1,7}(?:,\d{1,5})?)\s*(mg\/dL|g\/dL|mmol\/L|mEq\/L|ng\/mL|pg\/mL|ng\/dL|[µμu]g\/dL|[µμu]UI\/mL|mUI\/L|U\/L|%|\/mm³)(?=\s|$)(.*)$/i)
  if(!m||/anterio|histórico/i.test(m[3]))continue
  const ref=m[3].trim().match(/^(?:(?:valor(?:es)? de )?referência\s*:?\s*)?(\d+(?:,\d+)?)\s*(?:a|até|-|–)\s*(\d+(?:,\d+)?)(?:\s+[^\d\s]+)?$/i)
  const num=v=>Number(v.replace(',','.'))
  const range=ref&&num(ref[1])<num(ref[2])
  items.push({name,unit:m[2],value:num(m[1]),low:range?num(ref[1]):null,high:range?num(ref[2]):null,sample:'',method:''})
 }
 if(dates.size!==1||!items.length)throw Error('Confira a coleta e os resultados')
 return {date:[...dates][0],items}
}
async function readLabPdf(bytes){
 const pdf=await import('./vendor/pdfjs/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href
 const task=pdf.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false})
 task.onPassword=()=>task.destroy()
 try{
  const doc=await task.promise,lines=[]
  if(doc.numPages>40)throw Error('Laudo longo')
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),content=await page.getTextContent()
   let line='',y
   for(const item of content.items){
    if(!item.str)continue
    if(y!=null&&Math.abs(item.transform[5]-y)>2){lines.push(line);line=''}
    line+=' '+item.str
    y=item.transform[5]
    if(item.hasEOL){lines.push(line);line=''}
   }
   lines.push(line,'')
   page.cleanup()
  }
  return readLabText(lines)
 }finally{await task.destroy()}
}

// O resultado só vive no diálogo. Nunca gravar em state, chats ou notificações.
function compareLabs(reports){
 if(!Array.isArray(reports)||reports.length!==2)return null
 const [past,current]=reports.slice().sort((a,b)=>a.date.localeCompare(b.date))
 if(past.date===current.date||current.date>day()||[past,current].some(r=>!/^\d{4}-\d\d-\d\d$/.test(r.date)||day(r.date+'T12:00')!==r.date||!Array.isArray(r.items)))return null
 const key=x=>Desk.plain(x.name).replace(/\s+/g,' ')
 const unit=x=>x.unit.trim().replace(/μ/g,'µ').replace(/\s/g,'')
 const status=x=>!Number.isFinite(x.low)||!Number.isFinite(x.high)||x.low>=x.high?'':x.value<x.low?'abaixo':x.value>x.high?'acima':'dentro'
 const rows=[]
 for(const x of current.items){
  const old=past.items.filter(y=>key(y)===key(x))
  if(old.length!==1||current.items.filter(y=>key(y)===key(x)).length!==1)continue
  const y=old[0]
  if(!Number.isFinite(x.value)||!Number.isFinite(y.value)||!unit(x)||unit(x)!==unit(y)||Desk.plain(x.sample)!==Desk.plain(y.sample)||Desk.plain(x.method)!==Desk.plain(y.method))continue
  const trend=x.value>y.value?'Subiu':x.value<y.value?'Caiu':'Sem mudança'
  const before=status(y),now=status(x)
  const sameRange=!!now&&!!before&&x.low===y.low&&x.high===y.high
  const note=sameRange&&before!=='dentro'&&now==='dentro'?'Passou para dentro da faixa.':now?'Atual '+now+' da faixa do laudo.':'Sem faixa comparável no laudo atual.'
  rows.push({x,y,trend,note,changed:!!before&&!!now&&!sameRange})
 }
 return {past,current,rows}
}
;(()=>{
 const {line,link,buttons}=Desk
 const format=v=>v.toLocaleString('pt-BR',{maximumSignificantDigits:15})
 function result(pair,manual=false){
  const {past,current,rows}=pair
  const val=x=>esc(format(x.value)+' '+x.unit)
  const range=x=>Number.isFinite(x.low)&&Number.isFinite(x.high)?format(x.low)+' a '+format(x.high):'não identificada'
  const heading=[past,current].map(r=>fmt(r.date,{dateStyle:'medium'})).join(' → ')
  modal('Leitura da Vivi',line(heading)+line((manual?'Confira os dados digitados. ':'Confira os originais. A leitura automática pode errar. ')+'Subir ou cair, por si só, não indica melhora ou piora.')+
   rows.map(({x,y,trend,note,changed})=>'<div class="labRow"><b>'+esc(x.name)+' · '+trend+'</b><strong>'+val(y)+' → '+val(x)+'</strong>'+
    line(note)+(changed?line('As faixas de referência mudaram.'):'')+
    '<small>Referência anterior · '+range(y)+'<br>Atual · '+range(x)+'</small>'+
    line([x.sample,x.method].filter(Boolean).join(' · ')||'Amostra e método não identificados. Confirme se são comparáveis.')+'</div>').join('')+
   line(rows.length?'Só mostramos resultados numéricos equivalentes encontrados nos dois laudos.':'Não encontrei pares seguros com o mesmo nome, unidade, amostra e método.')+
   line('Converse com o médico que pediu os exames ou um médico de família. Leve os dois laudos. Se o laboratório sinalizou um valor crítico, procure atendimento imediatamente.')+
   buttons(link('visit',0,'Planejar consulta'),link(manual?'labManual':'labCompare','','Outra comparação','soft')),null,0)
 }
 Desk.on('labManual',()=>{
  const item=(id,title)=>'<h3>'+title+'</h3>'+
   field('Coleta','date'+id,'','date','required max="'+day()+'"')+
   field('Resultado','value'+id,'','text','required inputmode="decimal" maxlength="14"')+
   '<div class="two">'+field('Mínimo','low'+id,'','text','inputmode="decimal"')+field('Máximo','high'+id,'','text','inputmode="decimal"')+'</div>'
  modal('Comparar um indicador','<form>'+line('Transcreva o mesmo exame, com a mesma unidade, amostra e método. Use vírgula para decimais. As referências são opcionais.')+
   field('Indicador','analyte','','text','required maxlength="60" placeholder="Ferro sérico"')+
   field('Unidade','unit','','text','required maxlength="24" placeholder="µg/dL"')+
   item(1,'Primeiro laudo')+item(2,'Segundo laudo')+submit('Comparar')+'</form>',d=>{
    const number=s=>!s?null:/^-?\d+(,\d+)?$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN
    const reports=[1,2].map(i=>({date:d['date'+i],items:[{name:d.analyte.trim(),unit:d.unit.trim(),sample:'',method:'',value:number(d['value'+i]),low:number(d['low'+i]),high:number(d['high'+i])}]}))
    for(const {items:[x]} of reports)if(!x.name||!x.unit||!Number.isFinite(x.value)||Number.isNaN(x.low)||Number.isNaN(x.high)||(x.low==null)!==(x.high==null)||x.low!=null&&x.low>=x.high)return warn('Confira os números. Informe os dois limites ou deixe ambos em branco.')
    const pair=compareLabs(reports)
    if(!pair)return warn('Confira as datas das duas coletas.')
    result(pair,true)
   },0)
 })
 Desk.on('labCompare',async()=>{
  if(!user)return
  const account=user.id
  modal('Comparar exames','<p id="labLoading">Buscando seus arquivos…</p>')
  const active=dlg.querySelector('#labLoading')
  let list
  try{list=(await Files.list(0,true)).filter(f=>/\.pdf$/i.test(f.name))}catch{if(active.isConnected)active.textContent='Não consegui abrir os arquivos agora.';return}
  if(!active.isConnected||!dlg.open||account!==user?.id)return
  if(list.length<2)return modal('Comparar exames',line('Anexe dois PDFs com texto e datas de coleta diferentes. Para fotos e arquivos escaneados, digite os resultados.')+buttons(link('file-add',0,'Anexar PDFs'),link('labManual','','Digitar','soft')))
  const choices=list.map(f=>Files.label(f.name)+' · '+fmt(f.at.slice(0,10),{dateStyle:'short'}))
  modal('Comparar exames','<form id="labForm">'+Desk.option('Primeiro laudo','first',choices,1)+Desk.option('Segundo laudo','second',choices,0)+
   line('As datas da lista são de envio. A Vivi usa as datas de coleta impressas nos laudos.')+
   line('A Vivi lê o texto dos PDFs neste aparelho. Nenhum laudo é enviado a uma IA externa. Confira o material, o método e as referências nos originais.')+
   Desk.check('consent','Confirmo que os dois exames são meus e têm o mesmo tipo de amostra e método para os itens comparados.')+
   '<p class="fine" role="status"></p>'+submit('Ler PDFs com a Vivi')+'</form>',async d=>{
    const form=dlg.querySelector('#labForm'),msg=form.querySelector('[role=status]')
    if(!d.consent||d.first===d.second){msg.textContent='Escolha dois arquivos diferentes e confirme a autorização.';return}
    if(form.dataset.pending||account!==user?.id)return
    form.dataset.pending='1'
    const valid=()=>dlg.open&&form.isConnected&&account===user?.id
    const fields=[...form.querySelectorAll('select,input')]
    fields.forEach(x=>x.disabled=true)
    msg.textContent='Lendo os dois laudos…'
    try{
     const labFiles=[list[d.first].name,list[d.second].name]
     const reports=[]
     for(const file of labFiles){
      if(!valid())return
      reports.push(await Files.readHealthPdf(file,account))
     }
     if(!valid())return
     const pair=compareLabs(reports)
     if(!pair){msg.textContent='Confira se os laudos têm datas de coleta diferentes e legíveis.';return}
     const rangePreview=x=>x.low==null?'não identificada':format(x.low)+' a '+format(x.high)
     const preview=[pair.past,pair.current].map(r=>'<div class="labRow"><b>'+fmt(r.date,{dateStyle:'medium'})+'</b>'+r.items.map(x=>line(x.name+' · '+format(x.value)+' '+x.unit+' · Referência '+rangePreview(x))).join('')+'</div>').join('')
     modal('Confira a leitura','<form>'+line('Confirme os valores e as datas nos originais. Se algo estiver errado, feche sem comparar.')+preview+submit('Dados conferidos · Comparar')+'</form>',()=>{if(account===user?.id)result(pair)},0)
    }catch(error){
     if(valid())msg.textContent='Não consegui ler os dois PDFs. Confira se têm texto selecionável, data de coleta e resultados legíveis. Você pode digitá-los em Exames.'
    }finally{delete form.dataset.pending;fields.forEach(x=>x.disabled=false)}
   },0)
 })
})()
