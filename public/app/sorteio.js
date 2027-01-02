// Amigo secreto: o resultado vem inteiro depois do "#". Nada é pedido a nenhum servidor.
;(()=>{
 const page=document.getElementById('page'),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 let d
 try{const s=atob(location.hash.slice(1).replace(/-/g,'+').replace(/_/g,'/'));d=JSON.parse(new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0))))}catch{}
 const box=el('div','','secret');page.append(box)
 if(!d?.to||!d.me){box.append(el('i','','sol'),el('h1','Link incompleto'),el('p','Peça para quem sorteou enviar de novo, inteiro.'));return}
 const t=(v,n)=>String(v??'').slice(0,n),gift=el('button','','gift closed');gift.type='button';gift.append(el('span','Toque para abrir'))
 const title=el('h1',t(d.me,30)+', é a sua vez'),say=el('p','Veja em segredo. Este link é só seu.')
 box.append(title,gift,say)
 gift.onclick=()=>{
  if(!gift.classList.contains('closed'))return
  gift.className='gift open';gift.replaceChildren(document.createTextNode('Você tirou'),el('strong',t(d.to,30)));gift.setAttribute('aria-live','polite')
  const when=/^\d{4}-\d{2}-\d{2}$/.test(d.d)?new Date(d.d+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}):'',value=+d.v>0?(d.v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):''
  say.textContent=[t(d.g,40),when?'Troca: '+when:'',value?'Valor sugerido: '+value:''].filter(Boolean).join('. ')+'.'
  const hide=el('button','Esconder','go soft');hide.type='button';hide.onclick=()=>{gift.className='gift closed';gift.replaceChildren(el('span','Toque para abrir'));say.textContent='Veja em segredo. Este link é só seu.';hide.remove()};box.append(hide)
 }
})()
// Outro link aberto na mesma aba.
addEventListener('hashchange',()=>location.reload())
