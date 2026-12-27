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
 return {panel,wipe,list,upload,label,rowHTML,req,shrink,MAX}
})()
