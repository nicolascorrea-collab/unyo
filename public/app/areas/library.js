// Keep attachments and their searchable text outside the synced account payload.
const Library=(()=>{
 const {on,form,row,line,link,change,plain}=Desk
 const owner=()=>user?'account-'+user.id:'guest'
 const mine=f=>f.owner===owner()||user&&f.owner.startsWith(owner()+'-')
 let database
 function connect(){
  return database??=new Promise((resolve,reject)=>{
   const open=indexedDB.open('unyo-library',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('materials',{keyPath:'id'}).createIndex('owner','owner')
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>resolve(open.result)
  })
 }
 async function store(op,mode='readonly'){
  const db=await connect()
  return new Promise((resolve,reject)=>{
   const t=db.transaction('materials',mode)
   const request=op(t.objectStore('materials'))
   t.onabort=()=>reject(t.error)
   t.oncomplete=()=>resolve(request?.result)
  })
 }
 const files=()=>{const key=owner();return store(s=>s.index('owner').getAll(user?IDBKeyRange.bound(key,key+'-\uffff'):key))}
 async function clearGuest(){
  if(!window.indexedDB)return
  await store(s=>{
   const request=s.index('owner').openCursor('guest')
   request.onsuccess=()=>{const cursor=request.result;if(cursor){cursor.delete();cursor.continue()}}
  },'readwrite')
 }
 async function extract(file){
  const ext=file.name.split('.').pop().toLowerCase()
  if(['txt','md'].includes(ext))return {body:(await file.text()).slice(0,400000),limit:file.size>400000}
  if(ext!=='pdf')return {body:''}
  const pdfjs=await import('../vendor/pdfjs/pdf.min.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href
  const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWorkerFetch:false,stopAtErrors:false})
  try{
   const doc=await task.promise
   let body='',page=0
   while(page<Math.min(doc.numPages,100)&&body.length<400000){
    const sheet=await doc.getPage(++page)
    const content=await sheet.getTextContent()
    body+='\n\n[Pág. '+page+'] '+content.items.map(x=>x.str||'').join(' ')
    sheet.cleanup()
   }
   return {body:body.slice(0,400000),limit:doc.numPages>page||body.length>400000}
  }finally{await task.destroy()}
 }
 function library(){
  modal('Minha biblioteca',line(user?'Pesquise arquivos deste aparelho, da conta e artigos salvos. O texto dos arquivos locais também entra na busca.':'Os arquivos ficam neste navegador. Entre na sua conta para usar a nuvem.')+
   (user?'<label>Onde guardar<select id="storageMode"><option value="local">Neste aparelho</option><option value="cloud">Na minha conta · PDF e fotos até 10 MB</option></select></label>':'')+
   '<label class="attach">'+icon('plus')+'Guardar arquivo<input type="file" id="material" accept=".pdf,.txt,.md,.docx,.pptx,.png,.jpg,.jpeg"></label>'+
   line('PDF, TXT, MD, DOCX, PPTX, JPG ou PNG · até 12 MB cada')+
   '<div id="uploadStatus" role="status"></div>'+field('Pesquisar na biblioteca','keywords','','search','placeholder="Título, assunto ou trecho"')+
   '<div id="shelf"></div>'+line('Busca no texto de PDFs digitais, TXT e MD, até 100 páginas ou 400 mil caracteres. Outros arquivos e digitalizações são localizados pelo nome.')+
   link('papers','','Buscar artigos','wide soft'))
  const place=$('#shelf'),status=$('#uploadStatus'),input=$('#material'),filter=$('[name=keywords]')
  let docs=[],cloud=[]
  function show(){
   const q=plain(filter.value)
   const articles=(state.sources||[]).map((r,i)=>plain(r.title+' '+r.credit).includes(q)?row('source',i,r.title,r.credit):'').join('')
   const matches=docs.map(f=>{
    const pos=plain(f.body).indexOf(q)
    if(pos<0&&!plain(f.name).includes(q))return ''
    const hint=q&&pos>=0?'…'+f.body.slice(Math.max(0,pos-35),pos+80)+'…':Math.ceil(f.file.size/1024)+' KB · Neste aparelho'
    return row('document',f.id,f.name,hint)
   }).join('')
   const online=cloud.filter(f=>plain(Files.label(f.name)).includes(q)).map(f=>Files.rowHTML(4,f)).join('')
   place.innerHTML=matches+articles+(online?'<h3>Na minha conta</h3>'+online:'')||line(q?'Nenhum material encontrado.':'Adicione um material ou salve uma fonte para começar.')
  }
  async function refresh(){
   try{docs=await files()}catch{status.textContent='Armazenamento indisponível neste navegador.'}
   show()
   if(user){
    try{cloud=await Files.list(4,true);if(place.isConnected)show()}
    catch{status.textContent='Não consegui carregar os arquivos da conta. A busca local continua disponível.'}
   }
  }
  filter.oninput=show
  input.onchange=async()=>{
   const file=input.files[0],account=owner()
   if(!file)return
   if(!/\.(pdf|txt|md|docx|pptx|png|jpe?g)$/i.test(file.name)||file.size>12582912||!file.size){
    status.textContent='Verifique o formato e o tamanho do arquivo.';input.value='';return
   }
   input.disabled=true;status.textContent='Preparando arquivo…'
   try{
    if($('#storageMode')?.value==='cloud'){
     if(!/\.(pdf|png|jpe?g)$/i.test(file.name)||file.size>10485760){status.textContent='Na conta, escolha um PDF, PNG ou JPG de até 10 MB.';return}
     await Files.upload(4,file)
     if(account!==owner()||!input.isConnected)return
     status.textContent='Arquivo enviado à sua conta.';filter.value='';await refresh();return
    }
    const found=await extract(file).catch(()=>({body:'',failed:true}))
    if(account!==owner()||!input.isConnected)return
    await store(s=>s.put({file,name:file.name,owner:account,id:crypto.randomUUID(),...found}),'readwrite')
    status.textContent=found.failed?'Guardado. Não foi possível extrair texto.':'Arquivo guardado neste aparelho.'
    filter.value='';await refresh()
   }catch{status.textContent='Não foi possível guardar o arquivo. Confira o espaço livre e a conexão.'}
   finally{input.value='';input.disabled=false}
  }
  refresh()
 }
 on('library',library)
 on('document',async id=>{
  const f=await store(s=>s.get(id))
  if(!f||!mine(f))return library()
  modal('Material de estudo','<h3 class="wrapText">'+esc(f.name)+'</h3>'+line(f.limit?'Índice parcial. Baixe o original para consultar tudo.':'Neste navegador')+
   '<button class="primary wide" id="downloadDoc">Baixar original</button>'+
   (f.body?'<div class="reading">'+esc(f.body)+'</div>':'')+
   ((f.body||'').trim().length>60?Desk.buttons(link('pipaDoc',id,icon('spark',17)+'Criar cartões'),link('pipaAsk',id,'Perguntar','soft')):'')+link('makeCard','', 'Criar cartão','wide soft')+link('library','','Voltar à biblioteca','wide link')+
   '<button id="erase" class="danger">Excluir deste aparelho</button>')
  const reader=$('.reading')
  if(reader){
   const create=dlg.querySelector('[data-act=makeCard]')
   let excerpt=''
   create.removeAttribute('data-act')
   reader.insertAdjacentHTML('beforebegin',line('Selecione um trecho para usá-lo como resposta de um cartão.'))
   const capture=()=>{
    const selection=getSelection()
    if(!selection.isCollapsed&&reader.contains(selection.anchorNode)&&reader.contains(selection.focusNode)){
     excerpt=selection.toString().trim().slice(0,1200)
     if(excerpt)create.textContent='Criar cartão do trecho'
    }
   }
   const changed=()=>{
    if(!reader.isConnected||!dlg.open)document.removeEventListener('selectionchange',changed)
    else capture()
   }
   document.addEventListener('selectionchange',changed)
   create.onclick=()=>{
    capture()
    document.removeEventListener('selectionchange',changed)
    Desk.run('makeCard','')
    $('[name=answer]').value=excerpt
   }
  }
  $('#downloadDoc').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([f.file],{type:'application/octet-stream'}))
   a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
  $('#erase').onclick=()=>form('Excluir arquivo?',line(f.name),'Excluir deste aparelho',async()=>{
   if(!mine(f))return
   await store(s=>s.delete(id),'readwrite');library()
  })
 })
 const doiLink=r=>'https://doi.org/'+r.doi.split('/').map(encodeURIComponent).join('/')
 const outside=(url,text)=>'<a class="sourceLink" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+text+' ↗</a>'
 const sourceHTML=r=>'<article class="paper"><b>'+esc(r.title)+'</b>'+line(r.credit)+outside(doiLink(r),'Abrir publicação')+'</article>'
 on('papers',query=>{
  form('Pesquisar artigos',field('Tema','name',query,'search','required maxlength="140" placeholder="Ex. energia solar no Brasil"')+
   line('Ao pesquisar, só o tema será enviado ao Crossref. Nenhum arquivo acompanha a busca.'),'Pesquisar',async d=>{
   const box=$('#results'),term=d.name.trim(),q=encodeURIComponent(term)
   const links=outside('https://scholar.google.com/scholar?hl=pt-BR&q='+q,'Google Acadêmico')+' · '+outside('https://search.scielo.org/?lang=pt&q='+q,'SciELO')
   box.innerHTML=line('Consultando o Crossref…')
   const job=crypto.randomUUID();box.dataset.job=job
   try{
    const r=await fetch('https://api.crossref.org/works?query.bibliographic='+q+'&rows=6&select=title,DOI,author,published',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12500)})
    if(!r.ok)throw Error()
    const items=(await r.json()).message.items.filter(x=>x.title?.[0]&&/^10\.\d+\//.test(x.DOI)).map(x=>({
     title:x.title[0].slice(0,320),doi:x.DOI,credit:[x.author?.[0]?.family,x.published?.['date-parts']?.[0]?.[0],'Crossref'].filter(Boolean).join(' · ')
    }))
    if(box.dataset.job!==job)return
    box.innerHTML=links+(items.length?items.map((x,i)=>sourceHTML(x)+'<button type="button" class="soft wide" data-source="'+i+'">Guardar fonte</button>').join(''):line('Nenhum resultado. Tente outros termos.'))
    for(const button of box.querySelectorAll('[data-source]')){
     const item=items[button.dataset.source]
     if(state.sources?.some(x=>x.doi===item.doi)){button.disabled=true;button.textContent='Na biblioteca'}
     button.onclick=()=>{
      ;(state.sources??=[]).push(item)
      if(!save()){state.sources.pop();return}
      button.textContent='Na biblioteca';button.disabled=true;render(false)
     }
    }
   }catch{if(box.dataset.job===job)box.innerHTML=line('Crossref indisponível. Pesquise diretamente nestas bases.')+links}
   if(box.isConnected){document.activeElement.blur();dlg.scrollTop=box.offsetTop-100}
  },'<div id="results" aria-live="polite"></div>'+link('library','','Minha biblioteca','link wide'))
 })
 on('source',i=>{
  const item=state.sources[i]
  modal('Fonte guardada',sourceHTML(item)+link('makeCard',i,'Criar cartão com a fonte','primary wide')+link('library','','Biblioteca','link wide')+link('eraseSource',i,'Remover fonte','danger'))
 })
 on('eraseSource',i=>Desk.remove('Remover fonte?',state.sources[i].title,()=>state.sources.splice(+i,1)))
 // Usado pela Pipa: lista, leitura e guarda com o texto extraído.
 const get=async id=>{const f=await store(s=>s.get(id));return f&&mine(f)?f:null}
 async function add(file){
  if(!/\.(pdf|txt|md)$/i.test(file.name)||!file.size||file.size>12582912)throw Error('format')
  const found=await extract(file).catch(()=>({body:''})),doc={file,name:file.name,owner:owner(),id:crypto.randomUUID(),...found}
  await store(s=>s.put(doc),'readwrite');return doc
 }
 return {clearGuest,library,list:files,get,add}
})()
