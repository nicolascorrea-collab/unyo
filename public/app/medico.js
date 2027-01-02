// Página que o médico abre. A chave vem depois do "#", que o navegador não envia a nenhum servidor.
;(async()=>{
 const page=document.getElementById('page'),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 const top=(small,title,text)=>{const d=el('div','','top');d.append(el('small',small),el('h1',title),el('p',text));return d}
 const sorry=(title,text)=>page.replaceChildren(top('Unyo',title,text))
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 const [,id,key]=location.hash.match(/^#([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/)||[]
 if(!id)return sorry('Link incompleto','Peça para a pessoa enviar o link de novo, inteiro.')
 let row
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/doctor_link_read',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_id:id}),referrerPolicy:'no-referrer',cache:'no-store'})
  if(!r.ok)throw r.status
  row=(await r.json())[0]
 }catch{return sorry('Não abriu agora','Confira a internet e recarregue a página.')}
 if(!row)return sorry('Este link não vale mais','Ele venceu ou foi apagado por quem enviou.')
 let data
 try{
  const all=bytes(row.cipher),k=await crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt'])
  data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},k,all.slice(12))))
 }catch{return sorry('Link incompleto','A chave deste link não confere. Peça o link de novo.')}
 const lines=String(data.text||'').split('\n'),when=new Date(row.expires_at).toLocaleString('pt-BR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
 const [kind,...name]=lines[0].split(' · '),out=[top(kind||'Resumo de saúde',name.join(' · ').trim()||'Resumo de saúde',lines[1]||'')]
 let box=null
 const open=title=>{box=el('section');if(title)box.append(el('h2',title));out.push(box)}
 for(const s of lines.slice(2)){
  if(!s.trim()){box=null;continue}
  if(/^[A-ZÀ-Ú ]{4,}$/.test(s)){open(s[0]+s.slice(1).toLowerCase());continue}
  if(/^Registros feitos/.test(s))continue
  if(!box)open('')
  const text=s.replace(/^- /,''),m=text.match(/^([^:]{2,40}): (.+)$/),item=el('div','','item')
  if(m){item.append(el('b',m[1]+': '),m[2])}else item.textContent=text
  box.append(item)
 }
 const print=el('button','Salvar em PDF');print.type='button';print.onclick=()=>window.print()
 out.push(print,el('p','Registros feitos pela própria pessoa. Não substituem exame nem avaliação clínica.','foot'),el('p','Este link deixa de abrir em '+when+'.','foot screen'))
 page.replaceChildren(...out.filter(x=>x.tagName!=='SECTION'||x.childNodes.length))
 document.title=(name.join(' · ').trim()||'Resumo')+' · Unyo'
})()
