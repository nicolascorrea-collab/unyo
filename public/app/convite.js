// Convite que o amigo abre sem conta. A chave vem depois do "#", que o navegador não envia a nenhum servidor.
// O texto do convite e as respostas ficam embaralhados no servidor; só quem tem o link lê.
;(async()=>{
 const page=document.getElementById('page'),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e},t=(v,n)=>String(v??'').slice(0,n),arr=v=>Array.isArray(v)?v:[]
 const top=(small,title,...rest)=>{const d=el('div','','top in');d.append(el('i','','sol'),el('small',small),el('h1',title),...rest.filter(Boolean));return d}
 const sorry=(title,text)=>page.replaceChildren(top('Unyo',title,el('p',text)))
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),b64=a=>{let s='';for(const x of a)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 const [,id,key]=location.hash.match(/^#([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/)||[]
 if(!id)return sorry('Link incompleto','Peça para a pessoa enviar o link de novo, inteiro.')
 const rpc=async(f,body)=>{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/convite_'+f,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),referrerPolicy:'no-referrer',cache:'no-store'});if(!r.ok)throw r.status;const s=await r.text();return s?JSON.parse(s):null}
 let k
 const open=async c=>{const a=bytes(c);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12))))}
 const seal=async d=>{const iv=crypto.getRandomValues(new Uint8Array(12)),b=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(d)))),a=new Uint8Array(12+b.length);a.set(iv);a.set(b,12);return b64(a)}
 // Cada aparelho tem um número próprio por convite, para poder mudar a resposta depois.
 const SAVE='unyo.convite.'+id;let me={};try{me=JSON.parse(localStorage.getItem(SAVE)||'{}')}catch{}
 me.voter||=crypto.randomUUID()
 const mark=async()=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(me.voter)))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)
 const date=(d,o)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?new Date(d+'T12:00').toLocaleDateString('pt-BR',o||{weekday:'long',day:'numeric',month:'long'}):'',hour=h=>/^\d{2}:\d{2}$/.test(h)?h:''
 const name=o=>o?.d?date(o.d)+(hour(o.h)?' às '+o.h:''):t(o?.t,80)
 let data,row,replies=[]
 const load=async()=>{
  row=(await rpc('read',{p_id:id}))?.[0];if(!row)return false
  data=await open(row.cipher);const mine=await mark();replies=[]
  for(const r of arr(row.replies))try{const x=await open(r.c);replies.push({n:t(x.n,24)||'Alguém',go:x.go===0?0:1,picks:arr(data.options).map((_,i)=>[0,1,2].includes(x.picks?.[i])?x.picks[i]:0),bring:arr(x.bring).filter(i=>Number.isInteger(i)&&arr(data.bring)[i]!=null),say:t(x.say,140),mine:r.w===mine})}catch{}
  return true
 }
 try{k=await crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['encrypt','decrypt'])}catch{return sorry('Link incompleto','A chave deste link não confere. Peça o link de novo.')}
 try{if(!await load())return sorry('Este convite não vale mais','Ele venceu ou foi apagado por quem enviou.')}catch(e){return e?.name==='OperationError'?sorry('Link incompleto','A chave deste link não confere. Peça o link de novo.'):sorry('Não abriu agora','Confira a internet e recarregue a página.')}
 document.title=t(data.title,60)+' · Unyo'
 const press=(list,b)=>{for(const x of list)x.setAttribute('aria-pressed',String(x===b))}
 function ics(o){
  const d=o.d.replace(/-/g,''),h=hour(o.h).replace(':',''),e=s=>String(s||'').replace(/[\\;,]/g,'\\$&').replace(/\n/g,' ')
  const next=new Date(Date.parse(o.d+'T12:00Z')+864e5).toISOString().slice(0,10).replace(/-/g,'')
  const end=h?(+h.slice(0,2)+2<24?d+'T'+String(+h.slice(0,2)+2).padStart(2,'0')+h.slice(2)+'00':d+'T235900'):''
  const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Unyo//Convite//PT','BEGIN:VEVENT','UID:'+id+'@unyo','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),h?'DTSTART:'+d+'T'+h+'00':'DTSTART;VALUE=DATE:'+d,h?'DTEND:'+end:'DTEND;VALUE=DATE:'+next,'SUMMARY:'+e(t(data.title,60)),...(data.place?['LOCATION:'+e(t(data.place,100))]:[]),'END:VEVENT','END:VCALENDAR'].join('\r\n')
  const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar'}));a.download='convite.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function draw(sent){
  const from=t(data.from,30),trip=data.kind==='roteiro',options=arr(data.options).slice(0,12),bring=arr(data.bring).slice(0,12),out=[],mine=replies.find(r=>r.mine)
  const place=data.place&&el('a','Ver '+t(data.place,100)+' no mapa');if(place){place.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t(data.place,100));place.target='_blank';place.rel='noopener noreferrer'}
  const when=data.decided?.d?data.decided:data.when?.d?data.when:null
  out.push(top(from?'Convite de '+from:'Convite',t(data.title,60),data.decided?el('p','Combinado: '+name(data.decided)+(data.decided.d||!when?'':', '+name(when))):when?el('p',name(when)):null,data.text?el('p',t(data.text,200)):null,place))
  if(sent){const s=el('section','','in');s.append(el('h2','Resposta enviada'),el('p',(from||'Quem convidou')+' já consegue ver. Você pode mudar quando quiser, neste aparelho.'));const b=el('button','Mudar resposta','go soft');b.type='button';b.onclick=()=>draw(false);s.append(b);out.push(s)}
  if(trip)for(const d of arr(data.days).slice(0,60)){
   const s=el('section');s.append(el('h2',date(t(d.d,10)).replace(/^./,c=>c.toUpperCase())))
   for(const x of arr(d.l).slice(0,20)){const r=el('div','','stop'),b=el('div');b.append(el('b',t(x.t,60)));if(x.p){const a=el('a',t(x.p,100));a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t(x.p,100));a.target='_blank';a.rel='noopener noreferrer';b.append(a)}r.append(el('time',hour(x.h)),b);s.append(r)}
   out.push(s)
  }
  if(when){const b=el('button','Pôr na minha agenda','go soft');b.type='button';b.onclick=()=>ics(when);out.push(b)}
  if(!row.closed&&!sent){
   const s=el('section','','in'),picks=options.map((_,i)=>mine?.picks[i]??null),took=new Set(mine?.bring||[]);let go=mine?mine.go:options.length?1:null
   if(options.length){
    s.append(el('h2',options[0].d?'Quando você pode?':'O que você topa?'))
    options.forEach((o,i)=>{const r=el('div','','opt'),yes=replies.filter(x=>x.picks[i]===2).map(x=>x.n),g=el('div','','tri'),l=[[2,o.d?'Posso':'Topo','yes'],[1,'Talvez','may'],[0,'Não','no']].map(([v,x,c])=>{const b=el('button',x,c);b.type='button';b.setAttribute('aria-pressed',String(picks[i]===v));b.setAttribute('aria-label',x+', '+name(o));b.onclick=()=>{picks[i]=v;press(l,b)};return b});g.append(...l);r.append(el('b',name(o).replace(/^./,c=>c.toUpperCase())),el('small',yes.length?yes.slice(0,6).join(', ')+(yes.length>6?' e mais '+(yes.length-6):'')+(o.d?yes.length>1?' podem':' pode':yes.length>1?' topam':' topa'):''),g);s.append(r)})
   }else{
    s.append(el('h2','Você vai?'));const g=el('div','','two'),l=[[1,'Vou','yes'],[0,'Não vou','no']].map(([v,x,c])=>{const b=el('button',x,c);b.type='button';b.setAttribute('aria-pressed',String(go===v));b.onclick=()=>{go=v;press(l,b)};return b});g.append(...l);s.append(g)
   }
   if(bring.length){const h=el('h2','Você leva algo?');h.style.marginTop='22px';s.append(h);bring.forEach((x,i)=>{const other=replies.filter(r=>!r.mine&&r.bring.includes(i)).map(r=>r.n),b=el('button','','take');b.type='button';b.append(el('i','✓'),el('span',t(x,40)));if(other.length){b.append(el('small',other.join(', ')));b.disabled=true}b.setAttribute('aria-pressed',String(took.has(i)));b.onclick=()=>{took.has(i)?took.delete(i):took.add(i);b.setAttribute('aria-pressed',String(took.has(i)))};s.append(b)})}
   const input=(label,max,v,ph)=>{const l=el('label',label),i=el('input');i.maxLength=max;i.value=v||'';if(ph)i.placeholder=ph;l.append(i);s.append(l);return i}
   const who=input('Seu nome',24,mine?.n||me.n,'Como te chamam'),say=input('Recado · opcional',140,mine?.say);who.autocomplete='given-name'
   const err=el('p','','err');err.setAttribute('role','alert');const b=el('button',mine?'Atualizar resposta':'Responder','go');b.type='button';s.append(err,b)
   b.onclick=async()=>{
    const n=who.value.trim().replace(/\s+/g,' ')
    if(!n){err.textContent='Escreva seu nome.';who.focus();return}
    if(options.length&&picks.every(p=>p==null)){err.textContent='Marque pelo menos uma opção.';return}
    if(!options.length&&go==null){err.textContent='Diga se você vai.';return}
    if(options.length)go=picks.some(p=>p>0)?1:0
    b.disabled=true;b.textContent='Enviando…';err.textContent=''
    try{
     await rpc('reply',{p_id:id,p_voter:me.voter,p_cipher:await seal({n,go,picks:picks.map(p=>p??0),bring:go?[...took]:[],say:say.value.trim()})})
     me.n=n;try{localStorage.setItem(SAVE,JSON.stringify(me))}catch{}
     await load().catch(()=>{});draw(true);scrollTo({top:0,behavior:'smooth'})
    }catch(e){b.disabled=false;b.textContent='Tentar de novo';err.textContent=e===404?'Este convite não vale mais.':e===409?'A votação já foi encerrada.':e===429?'O convite já tem o máximo de respostas.':'Não enviou. Confira a internet.'}
   }
   out.push(s)
  }
  if(replies.length){const s=el('section');s.append(el('h2','Quem respondeu'));for(const r of replies){const d=el('div','','who');d.append(el('b',r.n),el('small',[r.go?'vai':'não vai',r.bring.length?'leva '+r.bring.map(i=>t(bring[i],40)).join(', '):'',r.say].filter(Boolean).join(' · ')));s.append(d)}out.push(s)}
  if(row.closed&&!data.decided)out.splice(1,0,Object.assign(el('section'),{textContent:'A votação foi encerrada.'}))
  out.push(el('p','Quem tem este link vê o convite e as respostas. Ele para de abrir em '+new Date(row.expires_at).toLocaleDateString('pt-BR',{day:'numeric',month:'long'})+'.','foot'))
  page.replaceChildren(...out)
 }
 draw(!!replies.find(r=>r.mine))
})()
// Outro link aberto na mesma aba.
addEventListener('hashchange',()=>location.reload())
