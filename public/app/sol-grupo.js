// Lazer em grupo: gastos, acertos, cobrança com Pix, convite por link e amigo secreto. As contas ficam em passeio.js.
// Aqui nada é pago nem cobrado: o app calcula, monta o texto e a pessoa envia.
const SolGrupo=(()=>{
 const {on,link,row,panel,line,short,change,plain,stats,option}=Desk
 const {form,uid,many,sheet,hero,chips,byId,plans,commit,out,copy,zeroOk}=Sol
 const names=p=>Array.from({length:p.people},(_,j)=>p.members?.[j]||(j?'Pessoa '+(j+1):'Você'))
 const who=(p,j)=>j===0?'Você':names(p)[j]
 const split=p=>Passeio.settle(p.people,p.expenses)
 // Texto que sai do app mostra o valor mesmo com "ocultar valores" ligado: quem recebe precisa ler.
 const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const wa=text=>'https://wa.me/?text='+encodeURIComponent(text)
 const withGroup=()=>plans().filter(p=>p.standalone||p.expenses?.length||p.people>1&&p.members)
 const CUR=['BRL','USD','EUR','ARS','GBP','CLP','UYU','PYG','PEN','COP','MXN','JPY','AED']

 // ---------- Tela Acertos
 function page(){
  const l=withGroup().map(p=>({p,f:split(p)})),net=l.reduce((a,x)=>a+x.f.balances[0],0),open=l.filter(x=>x.f.moves.length).sort((a,b)=>b.p.date.localeCompare(a.p.date)),closed=l.filter(x=>!x.f.moves.length)
  const start=link('splitQuick','',icon('plus',18)+'Dividir uma conta')+Desk.buttons(link('solReceipt','',icon('camera',17)+'Ler a conta','soft'),link('secretNew','','Amigo secreto','soft'))
  if(!l.length)return '<section class="workPanel pEmpty"><i class="sTicket" aria-hidden="true">'+icon('arrows',44)+'</i><h2>Sem climão na hora da conta</h2><p>Por igual, por valor ou por item. Sem limite de gastos por dia, e com o Pix pronto para mandar.</p>'+start+'</section>'
  return '<section class="workPanel pNow sNet"><div><small>'+(net>0?'Você tem a receber':net<0?'Você tem a pagar':'Tudo acertado')+'</small><h2>'+money(Math.abs(net))+'</h2><p>'+(open.length?'Em '+many(open.length,'grupo','grupos')+' com acerto aberto.':'Nenhum acerto em aberto.')+'</p></div><i class="sCoins" aria-hidden="true"><u></u><u></u><u></u></i>'+start+'</section>'+
   open.map(({p,f})=>card(p,f)).join('')+(closed.length?panel('Acertados',closed.slice(0,8).map(({p,f})=>row('groupOpen',p.id,p.name,short(p.date)+(f.total?' · '+money(f.total)+' divididos':' · sem gastos'),icon('check',18))).join('')):'')
 }
 function card(p,f){
  const b=f.balances[0]
  return '<section class="workPanel sGroup"><button type="button" class="sGroupTop" data-act="groupOpen" data-v="'+p.id+'"><span><b>'+esc(p.name)+'</b><small>'+many(p.people,'pessoa','pessoas')+' · '+money(f.total)+'</small></span><em class="'+(b>0?'in':b<0?'owe':'')+'">'+(b>0?'+':b<0?'−':'')+money(Math.abs(b))+'</em></button>'+moves(p,f.moves.filter(m=>m.from===0||m.to===0))+'</section>'
 }
 const moves=(p,l)=>l.map(m=>'<div class="sMove"><span><b>'+esc(who(p,m.from))+'</b>'+icon('right',15)+'<b>'+esc(who(p,m.to))+'</b><small>'+money(m.amount)+'</small></span>'+(m.to===0?link('solCharge',p.id+'|'+m.from,'Cobrar','soft'):link('settle',p.id+'|'+m.from+'|'+m.to,m.from===0?'Paguei':'Registrar','soft'))+'</div>').join('')
 on('groupOpen',open)
 function open(id){
  const p=byId(id);if(!p)return
  const f=split(p),b=f.balances[0],rec=(p.expenses||[]).map((x,j)=>({x,j})).sort((a,b)=>b.x.date.localeCompare(a.x.date)||b.j-a.j)
  sheet(esc(p.name),hero(b>0?'Você tem a receber':b<0?'Falta você pagar':'Sua parte está em dia',money(Math.abs(b)),'O grupo gastou '+money(f.total)+'. Você pagou '+money(f.paid[0])+' e sua parte é '+money(f.share[0])+'.')+
   (f.moves.length?'<section class="sMoves"><h3>Como acertar</h3>'+moves(p,f.moves)+(f.moves.length>1?'<p class="pHint">São as '+f.moves.length+' transferências que resolvem tudo de uma vez.</p>':'')+'</section>':p.expenses?.length?'<p class="sTaken">'+icon('check',16)+'Ninguém deve nada a ninguém.</p>':'')+
   link('groupCost',id,icon('plus',18)+'Novo gasto','primary wide')+Desk.buttons(link('solReceipt',id,icon('camera',17)+'Ler a conta','soft'),link('members',id,'Pessoas','soft'))+
   (rec.length?'<section><h3>Gastos</h3>'+rec.map(({x,j})=>row('costOpen',id+'|'+(x.id||'#'+j),x.to==null?x.name:who(p,x.from)+' pagou '+who(p,x.to),x.to==null?who(p,x.from)+' pagou · '+short(x.date)+(x.cur?' · '+x.cur+' '+localNum(x.orig/100):''):'Acerto · '+short(x.date),'<b class="pNote">'+money(x.amount)+'</b>')).join('')+'</section>':'')+
   (p.people>1&&f.total?'<details class="pSum"><summary><b>Por pessoa</b>'+icon('down',16)+'</summary>'+names(p).map((n,j)=>'<div class="sPerson"><b>'+esc(who(p,j))+'</b><small>pagou '+money(f.paid[j])+' · parte '+money(f.share[j])+'</small></div>').join('')+'</details>':'')+
   (rec.length?Desk.buttons(out(wa(report(p,f)),'Mandar resumo','soft'),'<button type="button" class="soft" id="solCsv">Exportar</button>'):'')+(p.standalone?link('removeTrip',id,'Excluir conta','danger'):link('tripOpen',id,'Abrir roteiro','link wide')))
  if($('#solCsv'))$('#solCsv').onclick=()=>{const q=s=>'"'+String(s).replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"',csv='\uFEFF'+[['Data','Descrição','Quem pagou','Valor',...names(p)],...(p.expenses||[]).map(x=>[x.date,x.to==null?x.name:'Acerto para '+names(p)[x.to],names(p)[x.from],(x.amount/100).toFixed(2).replace('.',','),...(x.to==null?Passeio.partsOf(x,p.people).map(v=>(v/100).toFixed(2).replace('.',',')):names(p).map(()=>''))])].map(r=>r.map(q).join(';')).join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='acertos-unyo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);note('Arquivo criado')}
 }
 const report=(p,f)=>[p.name+', '+brl(f.total)+' no total',...(f.moves.length?f.moves.map(m=>names(p)[m.from]+' manda '+brl(m.amount)+' para '+names(p)[m.to]):['Tudo acertado!'])].join('\n')

 // ---------- Dividir
 on('splitQuick',()=>{
  form('Dividir uma conta',field('O que foi?','name','','text','required maxlength="46" placeholder="Ex.: Jantar de sexta"')+field('Total, em reais','amount','','text','required data-brl inputmode="decimal" maxlength="14" placeholder="0,00"')+'<label>Com quem, além de você?<input name="people" required maxlength="400" autocomplete="off" placeholder="Ana, Bia, Caio"></label>'+recent()+line('Só os nomes, separados por vírgula. Ninguém precisa ter conta.'),'Continuar',d=>{
   const amount=amountOf(d.amount),me=state.name||'Você',others=d.people.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean),members=[me,...others.filter(n=>plain(n)!==plain(me))]
   if(!amount)return warn('Confira o total da conta.')
   if(members.length<2)return warn('Escreva o nome de pelo menos uma pessoa.')
   if(members.length>100||members.some(n=>n.length>22)||new Set(members.map(plain)).size!==members.length)return warn('Use nomes diferentes, de até 22 letras cada.')
   expense({id:crypto.randomUUID(),standalone:true,name:d.name.trim(),limit:0,date:day(),members,people:members.length,expenses:[]},{name:d.name.trim(),amount},true)
  })
  for(const b of dlg.querySelectorAll('[data-friend]'))b.onclick=()=>{const i=$('[name=people]'),l=i.value.split(',').map(s=>s.trim()).filter(Boolean),k=l.findIndex(n=>plain(n)===plain(b.dataset.friend));k<0?l.push(b.dataset.friend):l.splice(k,1);i.value=l.join(', ');b.setAttribute('aria-pressed',String(k<0))}
 })
 const friends=()=>{const c=new Map();for(const p of plans())for(const n of (p.members||[]).slice(1))if(!/^Pessoa \d/.test(n))c.set(n,(c.get(n)||0)+1);return [...c].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,10)}
 const recent=()=>{const l=friends();return l.length?'<div class="pPick">'+l.map(n=>'<button type="button" class="chip" data-friend="'+esc(n)+'" aria-pressed="false">'+esc(n)+'</button>').join('')+'</div>':''}
 // Só sai do grupo quem não pagou, não recebeu e não divide nada.
 const free=(p,j)=>(p.expenses||[]).every(x=>x.from!==j&&x.to!==j&&(x.to!=null||!Passeio.partsOf(x,p.people)[j]))
 on('members',id=>{
  const p=byId(id);if(!p)return
  form('Quem está no grupo?',names(p).map((n,j)=>field(j?'Pessoa '+(j+1):'Você','m'+j,j||p.members?n:state.name||n,'text',(j&&free(p,j)?'':'required ')+'maxlength="22"')).join('')+field('Acrescentar · opcional','more','','text','maxlength="200" placeholder="Duda, Léo"')+line((p.expenses?.length?'Quem entrar agora não divide os gastos antigos. ':'')+(p.people>1?'Para tirar alguém sem gasto, apague o nome.':'')),'Salvar',d=>{
   const a=names(p).map((_,j)=>d['m'+j].trim()),gone=a.map((s,j)=>!s&&j>0&&free(byId(id),j)),stay=a.filter((_,j)=>!gone[j]),more=d.more.split(/[,;]+/).map(s=>s.trim()).filter(Boolean),all=[...stay,...more]
   if(a.length!==byId(id)?.people)return warn('O grupo mudou. Abra as pessoas de novo.')
   if(all.some(s=>!s||s.length>22)||all.length>100||new Set(all.map(plain)).size!==all.length)return warn('Use nomes diferentes, de até 22 letras cada.')
   if(commit(()=>{
    const now=byId(id),n=now.people
    // Gasto antigo de "todos" passa a guardar quem eram todos naquele dia.
    if(more.length)for(const x of now.expenses||[]){if(x.to!=null)continue;if(x.parts){x.parts=Passeio.partsOf(x,n).concat(more.map(()=>0));if(x.weights)x.weights=Array.from({length:n},(_,i)=>x.weights[i]||0).concat(more.map(()=>0))}else if(!x.participants?.length)x.participants=Array.from({length:n},(_,i)=>i)}
    if(gone.some(Boolean)){
     const to=[];let k=0;gone.forEach((g,j)=>{to[j]=g?-1:k++});const keep=l=>l.filter((_,j)=>!gone[j]),map=l=>l.map(j=>to[j]).filter(j=>j>=0)
     for(const x of now.expenses||[]){if(x.participants?.length)x.participants=map(x.participants);if(x.parts)x.parts=[...keep(x.parts.slice(0,n)),...x.parts.slice(n)];if(x.weights)x.weights=[...keep(x.weights.slice(0,n)),...x.weights.slice(n)];for(const i of x.items||[])if(i.w)i.w=map(i.w);x.from=to[x.from];if(x.to!=null)x.to=to[x.to]}
    }
    now.members=all;now.people=all.length
   })){render(false);open(id)}
  })
 })
 on('groupCost',id=>{const p=byId(id);if(!p)return;if(p.people<2||!p.members&&!p.standalone&&!p.expenses?.length)return p.people<2?note('Este roteiro é só seu. Mude o número de pessoas em Editar.'):askNames(p);expense(p,{})})
 const askNames=p=>{Desk.run('members',p.id);const b=dlg.querySelector('form .primary');if(b)b.textContent='Salvar nomes'}
 on('costOpen',v=>{
  const [id,k]=v.split('|'),p=byId(id),x=find(p,k);if(!x)return
  if(x.to!=null)return sheet('Acerto',hero(who(p,x.from)+' pagou '+who(p,x.to),money(x.amount),fmt(x.date,{dateStyle:'long'}))+link('costDrop',v,'Excluir acerto','danger')+link('groupOpen',id,'Voltar','link wide'))
  expense(p,x)
 })
 const find=(p,k)=>k?.[0]==='#'?p?.expenses?.[+k.slice(1)]:p?.expenses?.find(x=>x.id===k)
 on('costDrop',v=>{const [id,k]=v.split('|'),undo=checkpoint(['outings','money']);if(commit(()=>{const p=byId(id),x=find(p,k);p.expenses=p.expenses.filter(y=>y!==x);if(x?.id)state.money=state.money.filter(m=>m.split!==x.id)})){render(false);open(id);note('Excluído',undo)}})
 // O gasto inteiro em uma folha: valor, quem pagou e como divide. A soma aparece enquanto a pessoa digita.
 function expense(p,x,fresh=false){
  const n=p.people,g=names(p),editing=!!x.id||x.from!=null&&x.amount&&!fresh,parts=x.parts||null
  let mode=x.mode||(parts?'valor':'igual'),on=new Set(x.participants?.length?x.participants:parts?parts.map((v,i)=>v?i:-1).filter(i=>i>=0):Array.from({length:n},(_,i)=>i)),weights=x.weights?g.map((_,i)=>x.weights[i]||0):g.map(()=>1),values=parts?Passeio.partsOf(x,n).slice():g.map(()=>0)
  const cur=x.cur||'BRL',show=c=>c?(c/100).toFixed(2).replace('.',','):''
  sheet(editing?'Editar gasto':fresh?'Como dividir?':'Novo gasto','<form id="solCost">'+(fresh?'':field('O que foi?','name',x.name||'','text','required maxlength="52" placeholder="Ex.: Mercado"'))+
   '<div class="sMoneyLine"><label>Valor<input name="amount" required data-brl inputmode="decimal" maxlength="14" placeholder="0,00" value="'+show(x.orig||x.amount)+'"></label><label>Moeda<select name="cur">'+CUR.map(c=>'<option '+(c===cur?'selected':'')+'>'+c+'</option>').join('')+'</select></label></div><div id="solRate" '+(cur==='BRL'?'hidden':'')+'><label>1 <span class="curName">'+esc(cur)+'</span> em reais<input name="rate" inputmode="decimal" maxlength="12" value="'+(x.rate?String(x.rate).replace('.',','):'')+'" placeholder="Ex.: 5,40"></label><p class="pFound" id="solRateSay"></p></div>'+
   chips('Quem pagou?','from',g.map((m,i)=>[i,i?m:'Eu']),x.from??0)+chips('Como divide?','mode',[['igual','Por igual'],['partes','Por partes'],['valor','Por valor']],mode)+'<div id="solParts"></div>'+(fresh?'':field('Dia','date',x.date||day(),'date','required max="'+day()+'"'))+(editing?'':Desk.check('mine','Lançar minha parte em Finanças, como Lazer'))+'<div class="entrySave"><button class="primary wide">'+(editing?'Salvar':'Dividir')+'</button></div></form>'+(editing?link('costDrop',p.id+'|'+(x.id||'#'+p.expenses.indexOf(x)),'Excluir gasto','danger'):''))
  const f=$('#solCost'),box=$('#solParts'),total=()=>{const a=amountOf(f.elements.amount.value)||0,c=f.elements.cur.value;if(c==='BRL')return a;const r=+String(f.elements.rate.value).replace(',','.');return r>0?Math.round(a*r):0}
  const shares=()=>{const t=total();if(mode==='igual'){const ids=[...on].sort((a,b)=>a-b),s=Passeio.share(t,ids.map(()=>1)),o=Array(n).fill(0);ids.forEach((i,k)=>{o[i]=s[k]});return o}if(mode==='partes')return Passeio.share(t,weights);return values.slice()}
  const say=()=>{
   const s=shares(),t=total(),left=t-s.reduce((a,b)=>a+b,0);box.querySelectorAll('[data-sum]').forEach(el=>{el.textContent=money(s[+el.dataset.sum])})
   const el=box.querySelector('.sLeft');if(el){el.textContent=mode==='valor'?(left===0?'Fechou certinho.':left>0?'Faltam '+money(left)+'.':'Passou '+money(-left)+'.'):mode==='partes'?'Quem consumiu mais leva mais partes.':many(on.size,'pessoa divide','pessoas dividem')+'.';el.classList.toggle('bad',mode==='valor'&&left!==0)}
  }
  const draw=()=>{
   box.innerHTML='<div class="sParts">'+g.map((m,i)=>mode==='igual'?'<button type="button" class="pCheck" data-i="'+i+'" aria-pressed="'+on.has(i)+'"><i>'+icon('check',18)+'</i><span>'+esc(i?m:'Eu')+'</span><b data-sum="'+i+'"></b></button>'
    :mode==='partes'?'<div class="sPart"><span>'+esc(i?m:'Eu')+'<small data-sum="'+i+'"></small></span><button type="button" data-w="'+i+'|-1" aria-label="Menos uma parte para '+esc(m)+'">−</button><strong>'+weights[i]+'</strong><button type="button" data-w="'+i+'|1" aria-label="Mais uma parte para '+esc(m)+'">+</button></div>'
    :'<label class="sPart val"><span>'+esc(i?m:'Eu')+'</span><input data-val="'+i+'" data-brl inputmode="decimal" maxlength="12" placeholder="0,00" value="'+show(values[i])+'" aria-label="Parte de '+esc(m)+'"></label>').join('')+'</div><p class="pFound sLeft" role="status"></p>'
   for(const b of box.querySelectorAll('[data-i]'))b.onclick=()=>{const i=+b.dataset.i;if(on.has(i)&&on.size===1)return warn('Pelo menos uma pessoa divide.');on.has(i)?on.delete(i):on.add(i);b.setAttribute('aria-pressed',String(on.has(i)));say()}
   for(const b of box.querySelectorAll('[data-w]'))b.onclick=()=>{const [i,d]=b.dataset.w.split('|').map(Number),v=Math.max(0,Math.min(99,weights[i]+d));if(!weights.some((w,k)=>k===i?v:w))return;weights=weights.map((w,k)=>k===i?v:w);b.parentElement.querySelector('strong').textContent=v;say()}
   for(const el of box.querySelectorAll('[data-val]'))el.addEventListener('input',()=>{values[+el.dataset.val]=amountOf(el.value)||0;say()})
   say()
  }
  f.elements.amount.addEventListener('input',say);f.elements.rate.addEventListener('input',say)
  f.addEventListener('change',e=>{
   if(e.target.name==='mode'){if(e.target.value==='valor'&&mode!=='valor')values=shares();mode=e.target.value;draw()}
   if(e.target.name==='cur'){const c=e.target.value,r=$('#solRate');r.hidden=c==='BRL';r.querySelector('.curName').textContent=c;f.elements.rate.value='';$('#solRateSay').textContent='';say();if(c!=='BRL')rate(c,f,say)}
  })
  draw()
  f.onsubmit=e=>{
   e.preventDefault();const d=Object.fromEntries(new FormData(f)),t=total(),s=shares(),sum=s.reduce((a,b)=>a+b,0)
   if(!t)return warn(d.cur!=='BRL'?'Confira o valor e a cotação.':'Confira o valor.')
   if(sum!==t)return warn('As partes precisam somar '+money(t)+'.')
   const old=x.id||null,at=old?-1:(p.expenses||[]).indexOf(x),data={name:(d.name??x.name).trim(),date:d.date||x.date||day(),amount:t,from:+d.from,mode,...(mode==='igual'?{participants:[...on].sort((a,b)=>a-b)}:{parts:s,...(mode==='partes'?{weights}:{})}),...(d.cur!=='BRL'?{cur:d.cur,orig:amountOf(d.amount),rate:+String(d.rate).replace(',','.')}:{}),...(x.items?{items:x.items}:{})}
   if(!data.name)return warn('Diga o que foi.')
   if(!commit(()=>{
    let now=byId(p.id);if(!now){now={...p};(state.outings??=[]).push(now)}
    now.expenses??=[];now.members??=g
    const k=old?now.expenses.findIndex(y=>y.id===old):at
    const eid=k>=0&&now.expenses[k].id||uid(),paid=state.money.find(m=>m.split===eid)
    if(k>=0)now.expenses[k]={id:eid,...data};else now.expenses.push({id:eid,...data})
    // A parte lançada em Finanças acompanha o gasto.
    if(paid){if(s[0])Object.assign(paid,{name:data.name,date:data.date,amount:-s[0]});else state.money=state.money.filter(m=>m!==paid)}
    else if(d.mine&&s[0])state.money.push({name:data.name,date:data.date,amount:-s[0],category:'Lazer',split:eid})
   }))return
   render(false);if(fresh&&Desk.index===5&&Desk.tab!==2)Desk.select(2);open(p.id);note(d.mine&&s[0]?'Gasto dividido e sua parte lançada':'Gasto dividido')
  }
 }
 async function rate(c,f,say){
  const s=$('#solRateSay');if(f.elements.rate.value)return
  if(!['USD','EUR','GBP','MXN','JPY'].includes(c))return s.textContent='Digite a cotação que você usou no cartão ou na casa de câmbio.'
  s.textContent='Buscando a cotação…'
  try{const r=await fetch('https://api.frankfurter.dev/v1/latest?base='+c+'&symbols=BRL',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)}),j=await r.json(),v=j.rates?.BRL;if(!v)throw 0;if(!s.isConnected||f.elements.cur.value!==c||f.elements.rate.value)return;f.elements.rate.value=v.toFixed(4).replace('.',',');s.textContent='Cotação de referência de '+fmt(j.date,{day:'numeric',month:'short'})+' (Frankfurter). O cartão cobra um pouco mais.';say()}catch{if(s.isConnected)s.textContent='Não achei a cotação. Digite a que você usou.'}
 }
 on('settle',v=>{
  const [id,a,b]=v.split('|'),p=byId(id),m=p&&split(p).moves.find(m=>m.from===+a&&m.to===+b);if(!m)return warn('Esse acerto mudou. Abra o grupo de novo.')
  form('Registrar acerto',hero(who(p,m.from)+' paga '+who(p,m.to),money(m.amount),'')+field('Quanto foi pago, em reais','amount',(m.amount/100).toFixed(2).replace('.',','),'text','required data-brl inputmode="decimal" maxlength="14"')+line('Registre só o que já foi pago. O app não movimenta dinheiro.'),'Registrar',d=>{
   const amount=amountOf(d.amount),now=split(byId(id)).moves.find(x=>x.from===m.from&&x.to===m.to)
   if(!amount||!now||amount>now.amount)return warn('Use um valor de até '+money(now?.amount||0)+'.')
   const undo=checkpoint(['outings'])
   if(commit(()=>{const p=byId(id);(p.expenses??=[]).push({id:uid(),from:m.from,to:m.to,amount,date:day()})})){render(false);open(id);note('Acerto registrado',undo);if(!split(byId(id)).moves.length)setTimeout(()=>{if(dlg.open)celebrate(dlg.querySelector('.entryIcon'))},420)}
  })
 })

 // ---------- Cobrar: texto gentil e Pix com o valor. A chave fica só neste aparelho.
 const PIX='unyo.pix'
 const pixData=()=>{try{const x=JSON.parse(localStorage.getItem(PIX)||'null');return x&&x.owner===(user?.id||'guest')?x:null}catch{return null}}
 on('solPix',back=>{
  const x=pixData()
  form('Sua chave Pix',chips('Tipo de chave','kind',Object.entries(Passeio.KINDS),x?.kind||'celular')+field('Chave','key',x?.key||'','text','required maxlength="77" autocomplete="off" autocapitalize="none"')+'<div class="two">'+field('Nome de quem recebe','name',x?.name||state.name||'','text','required maxlength="25"')+field('Cidade','city',x?.city||Sol.place()?.name||'','text','required maxlength="15"')+'</div>'+line('Fica guardada só neste aparelho. Ela não vai para a sua conta nem para a IA. Quem receber a cobrança vê a chave.'),'Guardar',d=>{
   const k=Passeio.pixKey(d.key,d.kind);if(!k)return warn('Essa chave não parece ser '+Passeio.KINDS[d.kind]+'. Confira os números.')
   try{localStorage.setItem(PIX,JSON.stringify({owner:user?.id||'guest',kind:d.kind,key:d.key.trim(),name:d.name.trim(),city:d.city.trim()}))}catch{return warn('Não consegui guardar neste aparelho.')}
   back?Desk.run('solCharge',back):(dlg.close(),note('Chave guardada neste aparelho'))
  },x?'<button type="button" class="danger" id="pixDrop">Apagar chave deste aparelho</button>':'')
  if($('#pixDrop'))$('#pixDrop').onclick=()=>{try{localStorage.removeItem(PIX)}catch{};back?Desk.run('solCharge',back):dlg.close();note('Chave apagada')}
 })
 on('solCharge',v=>{
  const [id,j]=v.split('|'),p=byId(id),m=p&&split(p).moves.find(m=>m.from===+j&&m.to===0);if(!m)return warn('Esse acerto mudou. Abra o grupo de novo.')
  const k=pixData(),code=k&&Passeio.pix({...k,cents:m.amount,text:p.name}),n=names(p)[m.from],first=n.split(' ')[0]
  const text=(tone)=>({leve:'Oi, '+first+'! Fechei a conta de '+p.name+' e sua parte deu '+brl(m.amount)+'. Quando der, me manda?',direto:first+', sua parte em '+p.name+': '+brl(m.amount)+'.',humor:first+', o extrato do nosso rolê chegou: '+brl(m.amount)+'. '+p.name+' agradece a preferência.'})[tone]+(code?'\n\nPix copia e cola:\n'+code:'')
  let tone='leve'
  sheet('Cobrar '+esc(first),hero(p.name,money(m.amount),n+' para você')+chips('Jeito de pedir','tone',[['leve','Leve'],['direto','Direto'],['humor','Com humor']],tone)+'<p class="sSay"></p>'+(code?'<div class="linkQr" id="pixQr" role="img" aria-label="Código Pix de '+money(m.amount)+'"></div><p class="pHint" style="text-align:center">'+Passeio.KINDS[k.kind]+' de '+esc(k.name)+'. Confira antes de mandar.</p>':'<div class="sHelp"><p>Com a sua chave, o valor já vai preenchido.</p>'+link('solPix',v,'Pôr minha chave Pix','soft')+'</div>')+
   '<a class="primary wide sLink" id="waGo" target="_blank" rel="noopener noreferrer">Mandar no WhatsApp</a>'+(code?Desk.buttons('<button type="button" class="soft" id="pixCopy">Copiar Pix</button>',link('solPix',v,'Trocar chave','soft')):'')+link('settle',id+'|'+m.from+'|0',esc(first)+' já pagou','link wide'))
  const draw=()=>{dlg.querySelector('.sSay').textContent=text(tone).split('\n\n')[0];$('#waGo').href=wa(text(tone))};draw()
  $('#inside').onchange=e=>{if(e.target.name==='tone'){tone=e.target.value;draw()}}
  if($('#pixCopy'))$('#pixCopy').onclick=()=>copy(code,'Pix copiado')
  if(code)qr($('#pixQr'),code)
 })
 async function qr(box,text){try{await ViviMais.script('vendor/qrcode.js',()=>typeof qrcode==='function');const q=qrcode(0,'M');q.addData(text);q.make();if(box?.isConnected)box.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch{box?.remove()}}

 // ---------- Convites: cifrados aqui. A chave viaja depois do "#" e fica na conta de quem criou, para abrir em outro aparelho.
 const b64=a=>{let s='';for(const x of new Uint8Array(a))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 const newKey=async()=>b64(await crypto.subtle.exportKey('raw',await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])))
 const keyOf=k=>crypto.subtle.importKey('raw',bytes(k),'AES-GCM',false,['encrypt','decrypt'])
 async function seal(key,data){const iv=crypto.getRandomValues(new Uint8Array(12)),body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(key),new TextEncoder().encode(JSON.stringify(data)))),all=new Uint8Array(12+body.length);all.set(iv);all.set(body,12);return b64(all)}
 async function unseal(key,cipher){const all=bytes(cipher);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},await keyOf(key),all.slice(12))))}
 const rpc=(f,body)=>call('/rest/v1/rpc/convite_'+f,{body,timeout:14000})
 const urlOf=x=>new URL('convite.html#'+x.id+'.'+x.key,location.href).href
 const invites=()=>state.invites||[]
 const needLogin=()=>{if(user)return false;sheet('Entre na sua conta','<p>O link fica no ar pela sua conta, para você ver as respostas e apagar quando quiser. Quem recebe não precisa de conta.</p>'+btn('access','login','Entrar na conta','primary wide'));return true}
 const fail=e=>warn(e===409?'Você já tem 20 convites no ar. Apague um antigo.':e===403?'Ative sua conta com o convite do beta para criar links.':navigator.onLine===false?'Você está sem internet.':'Não consegui agora. Tente de novo.')
 const optText=o=>o.d?fmt(o.d,{weekday:'long',day:'numeric',month:'long'})+(o.h?' às '+o.h:''):o.t
 on('inviteNew',v=>{
  if(needLogin())return
  let o={};try{o=JSON.parse(v||'{}')}catch{}
  const sat=shift(day(),(6-new Date().getDay()+7)%7||7)
  form('Combinar com amigos',field('Para quê?','name',o.name||'','text','required maxlength="60" placeholder="Ex.: Churrasco da turma"')+chips('O que falta decidir?','kind',[['dia','O dia'],['ideia','O programa'],['nada','Só quem vai']],o.kind||'dia')+'<div id="invDia">'+[0,1,2].map(i=>'<div class="two">'+field('Opção '+(i+1)+(i>1?' · opcional':''),'d'+i,i<2?shift(sat,i):'','date','min="'+day()+'"')+field('Hora','h'+i,i<2?'19:00':'','time')+'</div>').join('')+'</div><label id="invIdeia" hidden>Uma ideia por linha<textarea name="list" rows="4" maxlength="600" placeholder="Cinema&#10;Boliche&#10;Jantar em casa"></textarea></label><div id="invNada" hidden class="two">'+field('Dia','d','','date','min="'+day()+'"')+field('Hora','h','','time')+'</div>'+field('Onde? · opcional','place',o.place||'','text','maxlength="100"')+field('O que levar? · opcional','bring','','text','maxlength="200" placeholder="Gelo, carvão, sobremesa"')+field('Recado · opcional','text','','text','maxlength="200"'),'Criar link',async d=>{
   const options=d.kind==='dia'?[0,1,2].filter(i=>d['d'+i]).map(i=>({d:d['d'+i],h:d['h'+i]||''})):d.kind==='ideia'?[...new Set((d.list||'').split('\n').map(s=>s.trim().slice(0,80)).filter(Boolean))].slice(0,12).map(t=>({t})):[]
   if(d.kind==='dia'&&(options.length<2||new Set(options.map(x=>x.d+x.h)).size!==options.length))return warn('Dê pelo menos dois dias ou horários diferentes.')
   if(d.kind==='ideia'&&options.length<2)return warn('Escreva pelo menos duas ideias.')
   const data={v:1,kind:'voto',title:d.name.trim(),from:state.name||'',place:d.place.trim(),text:d.text.trim(),options,when:d.kind==='nada'&&d.d?{d:d.d,h:d.h||''}:null,bring:d.bring.split(/[,;]+/).map(s=>s.trim().slice(0,40)).filter(Boolean).slice(0,12)}
   const last=[...options.map(x=>x.d),d.d].filter(Boolean).sort().at(-1);await publish(data,last?Math.min(90,Math.max(7,Passeio.days(day(),last)+3)):30)
  })
  const f=dlg.querySelector('form'),swap=()=>{const k=f.elements.kind.value;$('#invDia').hidden=k!=='dia';$('#invIdeia').hidden=k!=='ideia';$('#invNada').hidden=k!=='nada'};f.addEventListener('change',e=>{if(e.target.name==='kind')swap()});swap()
 })
 async function publish(data,days,trip){
  const b=dlg.querySelector('form .primary')||dlg.querySelector('#invGo'),label=b?.textContent,anchor=b;if(b){b.disabled=true;b.textContent='Criando…'}
  try{
   const key=await newKey(),id=await rpc('create',{p_cipher:await seal(key,data),p_days:days}),x={id,key,title:data.title,kind:data.kind,at:day(),until:shift(day(),days),...(trip?{trip}:{})}
   if(!commit(()=>{state.invites=[x,...invites().filter(i=>i.until>=day())].slice(0,20);if(trip){const p=byId(trip);if(p)p.share=id}})){rpc('delete',{p_id:id}).catch(()=>{});return}
   render(false);if(anchor?.isConnected&&dlg.open)inviteSheet(x,data,[])
  }catch(e){if(b?.isConnected){b.disabled=false;b.textContent=label}fail(e)}
 }
 const unhook=id=>{for(const p of plans())for(const k of ['invite','share'])if(p[k]===id)delete p[k]}
 const shareText=(x,d)=>(d?.kind==='roteiro'?'Nosso roteiro: '+d.title:'Bora combinar: '+x.title)+'\n'+urlOf(x)
 on('inviteOpen',async id=>{
  const x=invites().find(i=>i.id===id);if(!x)return
  if(needLogin())return
  sheet(esc(x.title),'<div class="pPage" aria-hidden="true"><i></i><i></i><i></i></div><div class="viviWait" role="status">'+face(5,76)+'<p>Vendo quem respondeu.</p></div>')
  const a=dlg.querySelector('.viviWait')
  try{
   const r=(await rpc('read',{p_id:id}))[0];if(!a.isConnected)return
   if(!r){commit(()=>{state.invites=invites().filter(i=>i.id!==id);unhook(id)});render(false);return sheet('Convite encerrado','<p>Esse link já venceu ou foi apagado.</p>'+link('inviteNew','','Criar outro','primary wide'))}
   const data=await unseal(x.key,r.cipher),l=[];for(const q of r.replies||[])try{l.push(cleanReply(await unseal(x.key,q.c),data))}catch{}
   if(a.isConnected)inviteSheet(x,data,l,r.closed)
  }catch(e){if(a.isConnected){dlg.close();fail(e)}}
 })
 // Resposta vem de fora: só passa o que a tela espera.
 function cleanReply(r,data){const s=(v,n)=>String(v??'').slice(0,n);return {n:s(r?.n,24)||'Alguém',go:r?.go===0?0:1,picks:(data.options||[]).map((_,i)=>[0,1,2].includes(r?.picks?.[i])?r.picks[i]:0),bring:(Array.isArray(r?.bring)?r.bring:[]).filter(i=>Number.isInteger(i)&&data.bring?.[i]!=null),say:s(r?.say,140)}}
 const tally=(data,l)=>(data.options||[]).map((o,i)=>({o,i,yes:l.filter(r=>r.picks[i]===2).length,may:l.filter(r=>r.picks[i]===1).length})).sort((a,b)=>b.yes-a.yes||b.may-a.may||a.i-b.i)
 function inviteSheet(x,data,l,closed){
  const t=tally(data,l),made=plans().find(p=>p.invite===x.id),going=l.filter(r=>r.go).length,best=t[0],taken=new Set(l.flatMap(r=>r.bring)),fresh=!l.length
  sheet(esc(data.title),'<div class="'+(fresh?'arriving':'pStack2')+'">'+hero(closed?'Votação encerrada':fresh?'Link no ar':many(l.length,'resposta','respostas'),fresh?'Agora é só mandar':data.options?.length&&best.yes?optText(best.o):many(going,'pessoa vai','pessoas vão'),fresh?(data.kind==='roteiro'?'Seus amigos veem os dias e confirmam se vão, sem criar conta.':'Seus amigos respondem sem criar conta.')+' Abra aqui para ver quem respondeu.':data.options?.length&&best.yes?many(best.yes,'pessoa pode','pessoas podem')+(best.may?', '+best.may+' talvez':''):'')+
   (data.options?.length&&!fresh?'<section>'+t.map(({o,yes,may},k)=>'<div class="sVote'+(k?'':' top')+'"><span>'+esc(optText(o))+'</span><i><u style="width:'+100*yes/l.length+'%"></u><u class="may" style="width:'+100*may/l.length+'%"></u></i><b>'+yes+'</b></div>').join('')+'</section>':'')+
   (l.length?'<section><h3>Quem respondeu</h3>'+l.map(r=>'<div class="sPerson"><b>'+esc(r.n)+'</b><small>'+esc([r.go?'vai':'não vai',r.bring.map(i=>data.bring[i]).join(', '),r.say].filter(Boolean).join(' · '))+'</small></div>').join('')+'</section>':'')+
   (data.bring?.length?'<section><h3>O que levar</h3><p class="pHint">'+data.bring.map((b,i)=>esc(b)+(taken.has(i)?' ✓':'')).join(' · ')+'</p></section>':'')+'</div>'+
   (closed?'':'<button type="button" class="'+(l.length&&data.kind==='voto'?'soft':'primary')+' wide" id="invSend">'+icon('send',18)+'Mandar o link</button>')+
   (made?link('tripOpen',made.id,'Abrir o passeio','primary wide'):!closed&&l.length&&data.kind==='voto'?'<button type="button" class="primary wide" id="invPlan">'+(data.options?.length?'Fechar nesta opção':'Criar o passeio')+'</button>':'')+'<button type="button" class="danger" id="invDrop">Apagar convite</button><p class="pFoot">Vale até '+fmt(x.until,{day:'numeric',month:'long'})+'. Quem tiver o link vê o convite e quem respondeu.</p>')
  if($('#invSend'))$('#invSend').onclick=()=>navigator.share?navigator.share({text:shareText(x,data)}).catch(e=>{if(e.name!=='AbortError')copy(shareText(x,data),'Link copiado')}):copy(shareText(x,data),'Link copiado')
  $('#invDrop').onclick=()=>Gestos.ask('Apagar convite?','O link para de abrir e as respostas somem.','Apagar',async()=>{try{await rpc('delete',{p_id:x.id});commit(()=>{state.invites=invites().filter(i=>i.id!==x.id);unhook(x.id)});render(false);note('Convite apagado')}catch(e){fail(e)}})
  if($('#invPlan'))$('#invPlan').onclick=async()=>{
   const o=best?.o||data.when||{},date=o.d||data.when?.d||day(),people=l.filter((r,k)=>r.go&&(!data.options?.length||r.picks[best.i]>0)).map(r=>r.n),me=state.name||'Você',members=[me];for(const q of people){let n=q.slice(0,22),k=2;while(members.some(m=>plain(m)===plain(n)))n=q.slice(0,19)+' '+k++;members.push(n)}
   const id=crypto.randomUUID(),undo=checkpoint(['outings','tasks','invites'])
   if(!commit(()=>{(state.outings??=[]).push({id,name:data.title.slice(0,46),date,people:members.length,limit:0,members,invite:x.id});state.tasks.push({name:(o.t||data.title).slice(0,54),date,time:o.h||data.when?.h||'',duration:120,place:data.place||'',cost:0,agent:5,trip:id,done:false})}))return
   rpc('update',{p_id:x.id,p_cipher:await seal(x.key,{...data,decided:o.d||o.t?o:null}).catch(()=>null),p_closed:true}).catch(()=>{})
   // Desfazer aqui também reabre a votação para os amigos.
   render(false);Sol.open(id);note('Combinado! Está na agenda',async()=>{if(undo()===false||byId(id))return;try{await rpc('update',{p_id:x.id,p_cipher:await seal(x.key,data),p_closed:false})}catch{warn('Desfiz aqui, mas a votação continua encerrada para os amigos.')}})
  }
 }
 // Roteiro por link: dias, horários e lugares. Valores, códigos de reserva e dívidas não vão.
 const LONG='Este roteiro é longo demais para um link. Divida em duas viagens.'
 const routeData=(p,l,places=true)=>{const by={};for(const x of l)(by[x.date]??=[]).push({h:x.time||'',t:x.name,...(places&&x.place?{p:x.place}:{})});return {v:1,kind:'roteiro',title:p.name,from:state.name||'',text:'',place:'',options:[],bring:[],days:Object.keys(by).sort().map(d=>({d,l:by[d]}))}}
 const routeCipher=async(key,p,l)=>{for(const places of [true,false]){const c=await seal(key,routeData(p,l,places));if(c.length<=23900)return c}return ''}
 on('inviteTrip',async id=>{
  const p=byId(id);if(!p)return
  if(needLogin())return
  const l=Sol.stops(p);if(!l.length)return note('Coloque pelo menos uma parada antes de mandar.')
  const x=p.share&&invites().find(i=>i.id===p.share&&i.until>=day())
  // O link é o mesmo, com o roteiro de agora.
  if(x){const b=dlg.querySelector('[data-act=inviteTrip]');if(b)b.disabled=true;try{const c=await routeCipher(x.key,p,l);if(!c)return warn(LONG);await rpc('update',{p_id:x.id,p_cipher:c,p_closed:false})}catch(e){if(b?.isConnected)b.disabled=false;return fail(e)}return Desk.run('inviteOpen',x.id)}
  sheet('Mandar o roteiro',hero(p.name,many(l.length,'parada','paradas'),Sol.range(p))+'<p class="pHint">Quem abrir vê os dias, os horários e os lugares, e confirma se vai. Valores, códigos de reserva e acertos ficam só com você.</p><button type="button" class="primary wide" id="invGo">Criar link</button>')
  $('#invGo').onclick=async()=>{const now=byId(id);if(!now)return;let data=routeData(now,Sol.stops(now));if((await seal(await newKey(),data)).length>23900)data=routeData(now,Sol.stops(now),false);if((await seal(await newKey(),data)).length>23900)return warn(LONG);publish(data,Math.min(90,Math.max(7,Passeio.days(day(),Sol.until(now))+3)),id)}
 })
 const invitePanel=()=>{const l=invites().filter(x=>x.until>=day());return l.length?panel('Convites no ar',l.slice(0,5).map(x=>row('inviteOpen',x.id,x.title,'Ver respostas · até '+short(x.until))).join('')):''}

 // ---------- Amigo secreto: cada link revela um nome só. Nada passa pelo servidor.
 on('secretNew',()=>{
  const d=state.secret
  if(d)return secretSheet()
  form('Amigo secreto',field('Nome do grupo','name','','text','required maxlength="40" placeholder="Ex.: Família, trabalho"')+'<label>Quem participa? Um nome por linha<textarea name="list" rows="5" required maxlength="1500" placeholder="'+esc(state.name||'Você')+'&#10;Ana&#10;Bia&#10;Caio"></textarea></label><div class="two">'+field('Dia da troca','date','','date','min="'+day()+'"')+field('Valor sugerido, em reais','v','','text','data-brl inputmode="decimal" maxlength="10"')+'</div><label>Quem não pode tirar quem? · opcional<textarea name="no" rows="2" maxlength="400" placeholder="Ana e Caio"></textarea></label>'+line('Um par por linha, como casais. Vale para os dois lados.'),'Sortear',d=>{
   const l=d.list.split('\n').map(s=>s.trim().slice(0,30)).filter(Boolean);if(l.length<3)return warn('São pelo menos 3 pessoas.')
   if(l.length>60||new Set(l.map(plain)).size!==l.length)return warn('Use nomes diferentes, até 60 pessoas.')
   const no=[];for(const s of d.no.split('\n').filter(x=>x.trim())){const ps=s.trim().split(/\s+(?:e|x)\s+|\s*[,+]\s*/i).map(x=>l.findIndex(n=>plain(n)===plain(x)));if(ps.length!==2||ps.includes(-1))return warn('Não reconheci “'+s.trim()+'”. Use os nomes da lista, como Ana e Caio.');no.push(ps)}
   const to=Passeio.draw(l,no);if(!to)return warn('Com essas restrições não dá para sortear. Tire um dos pares.')
   const base={g:d.name.trim(),d:d.date||'',v:amountOf(d.v)||0}
   if(commit(()=>{state.secret={...base,at:day(),people:l.map((n,i)=>({n,k:b64(new TextEncoder().encode(JSON.stringify({...base,me:n,to:l[to[i]]})))}))}}))secretSheet()
  })
 })
 function secretSheet(){
  const d=state.secret,url=k=>new URL('sorteio.html#'+k,location.href).href
  sheet('Amigo secreto',hero(d.g,many(d.people.length,'link','links'),'Cada um abre o seu e vê um nome só. Mande um por um.')+d.people.map((p,i)=>'<div class="sMove"><span><b>'+esc(p.n)+'</b>'+(p.sent?'<small>enviado</small>':'')+'</span><a class="soft" target="_blank" rel="noopener noreferrer" data-i="'+i+'" href="'+esc(wa('Oi, '+p.n.split(' ')[0]+'! Seu amigo secreto em '+d.g+' está aqui. Não mostre para ninguém: '+url(p.k)))+'">'+(p.sent?'Reenviar':'Mandar')+'</a></div>').join('')+'<p class="pFoot">Abrir o link de outra pessoa estraga a surpresa. O sorteio fica só na sua conta e nestes links.</p>'+'<button type="button" class="danger" id="secDrop">Apagar e sortear de novo</button>')
  for(const a of dlg.querySelectorAll('[data-i]'))a.onclick=()=>{const p=state.secret?.people[+a.dataset.i];if(p&&!p.sent){p.sent=1;save()}a.textContent='Reenviar'}
  $('#secDrop').onclick=()=>Gestos.ask('Sortear de novo?','Os links antigos continuam mostrando o sorteio antigo. Avise o grupo.','Apagar',()=>{commit(()=>{delete state.secret});render(false)})
 }

 // Página dos acertos entra como terceira aba, no mesmo endereço de antes.
 Desk.addTool(5,{label:'Acertos',page:()=>page()+invitePanel(),split,match:/quem (deve|paga)|acerto[s]?\b|dividir (a )?conta|rachar/,describe:()=>{
  const l=withGroup().map(split),n=l.reduce((a,f)=>a+f.balances[0],0),k=l.reduce((a,f)=>a+f.moves.length,0)
  return k?(n>0?'Você tem '+money(n)+' a receber. ':n<0?'Falta você pagar '+money(-n)+'. ':'Sua parte está em dia. ')+'Em Acertos dá para cobrar com o Pix pronto ou registrar o que já foi pago.':'Nenhum acerto aberto. Me diga o total e com quem foi, ou mande a foto da conta.'
 }})
 return {split,names,who,friends,expense,open,page,seal,unseal,invites,invitePanel,cleanReply,tally}
})()
