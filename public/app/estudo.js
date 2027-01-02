// Contas da área Estudos, sem tela: memória dos cartões, plano até a prova, média e faltas, busca no material e importação.
// A memória usa o FSRS-6, o mesmo método do Anki. Fórmulas e pesos adaptados de ts-fsrs (licença MIT em vendor/ts-fsrs-LICENSE.txt, Copyright (c) 2026 Open Spaced Repetition).
const Estudo=(()=>{
 const W=[.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,.1542]
 const DECAY=-W[20],FACTOR=Math.pow(.9,1/DECAY)-1,KEEP=.9
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),r2=n=>Math.round(n*100)/100
 const dayMs=86400000,days=(a,b)=>Math.round((Date.parse(b+'T12:00Z')-Date.parse(a+'T12:00Z'))/dayMs)
 const add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*dayMs).toISOString().slice(0,10)
 const plain=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()

 // ---------- Memória
 // Cartões antigos só tinham "step". O intervalo que eles já cumpriram vira a estabilidade inicial.
 const OLD=[0,3,7,14,30,60]
 function memory(c){
  if(c.s>0)return {s:c.s,d:c.d||5,last:c.last||c.next}
  const gap=OLD[clamp(Math.round(c.step||0),0,5)]
  return gap?{s:gap,d:5,last:add(c.next,-gap)}:null
 }
 const isNew=c=>!memory(c)
 const recall=(t,s)=>Math.pow(1+FACTOR*Math.max(0,t)/s,DECAY)
 const chance=(c,today)=>{const m=memory(c);return m?recall(days(m.last,today),m.s):null}
 const startD=g=>W[4]-Math.exp(W[5]*(g-1))+1
 const nextD=(d,g)=>clamp(W[7]*startD(4)+(1-W[7])*(d-W[6]*(g-3)*(10-d)/9),1,10)
 // g: 1 errei, 2 difícil, 3 acertei, 4 fácil.
 function after(m,t,g){
  if(!m)return {s:Math.max(.1,W[g-1]),d:clamp(startD(g),1,10)}
  const {s,d}=m
  let n
  if(t<1){const up=Math.exp(W[17]*(g-3+W[18]))*Math.pow(s,-W[19]);n=s*(g>1?Math.max(1,up):up)}
  else{
   const r=recall(t,s)
   n=g===1?Math.min(W[11]*Math.pow(d,-W[12])*(Math.pow(s+1,W[13])-1)*Math.exp((1-r)*W[14]),s/Math.exp(W[17]*W[18]))
    :s*(1+Math.exp(W[8])*(11-d)*Math.pow(s,-W[9])*(Math.exp((1-r)*W[10])-1)*(g===2?W[15]:1)*(g===4?W[16]:1))
  }
  return {s:clamp(n,.01,36500),d:nextD(d,g)}
 }
 // Com retenção de 90%, o intervalo é a própria estabilidade.
 const gapOf=s=>Math.max(1,Math.round(s/FACTOR*(Math.pow(KEEP,1/DECAY)-1)))
 // Com prova marcada, o cartão volta antes dela e nunca depois do dia. Quem foi mais difícil volta mais cedo.
 const SHARE=[0,.12,.22,.34]
 function capped(n,today,exam,g){
  const left=exam?days(today,exam):0
  return left>0?Math.max(1,Math.min(n,Math.round(left*SHARE[g-1]),left-1)):Math.min(n,3650)
 }
 // Prévia dos quatro botões, sempre em ordem: errei hoje, difícil, acertei, fácil.
 function preview(c,today,exam){
  const m=memory(c),t=m?days(m.last,today):0,res=[1,2,3,4].map(g=>after(m,t,g)),n=res.map(x=>gapOf(x.s))
  const good=n[2],hard=Math.min(n[1],good>2?good-1:good),easy=Math.max(n[3],good+1)
  return [0,hard,good,easy].map((gap,i)=>({...res[i],gap:i?capped(gap,today,exam,i+1):0}))
 }
 function grade(c,g,today,exam){
  const fresh=isNew(c),x=preview(c,today,exam)[g-1]
  Object.assign(c,{s:r2(x.s)||.01,d:r2(x.d),last:today,next:add(today,x.gap),n:(c.n||0)+1,step:clamp(OLD.findLastIndex(v=>v<=x.gap),0,5)})
  if(g===1)c.miss=(c.miss||0)+1
  return fresh
 }
 // Primeiro o que já foi visto e está mais perto de ser esquecido. Depois os novos, até o limite do dia.
 function queue(cards,today,room=20){
  const due=cards.filter(c=>c.next<=today),seen=due.filter(c=>!isNew(c)).map(c=>[chance(c,today),c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
  return [...seen,...due.filter(isNew).slice(0,Math.max(0,room))]
 }
 function forecast(cards,today,n=14){
  const out=Array(n).fill(0)
  for(const c of cards){const i=Math.max(0,days(today,c.next));if(i<n)out[i]++}
  return out
 }

 // ---------- Plano até a prova
 const NEED=[50,35,20]
 // topics: [{t,level 0 difícil | 1 médio | 2 tranquilo,done}] → um dia por item, com os assuntos dentro.
 function plan({topics,from,exam,week,minutes}){
  const total=days(from,exam);if(total<1)return {days:[],left:topics.filter(x=>!x.done).map(x=>x.t),tight:true}
  let list=Array.from({length:total},(_,i)=>add(from,i)).filter(d=>!week?.length||week.includes(new Date(d+'T12:00Z').getUTCDay()))
  if(!list.length)list=Array.from({length:total},(_,i)=>add(from,i))
  const slots=list.map(date=>({date,free:minutes,items:[]})),put=(s,t,kind,m)=>{s.items.push({t,kind,m});s.free-=m}
  const n=slots.length,last=slots[n-1],open=topics.filter(x=>!x.done),left=[]
  // O último dia fica leve: erros e revisão geral. Com folga, um simulado antes.
  if(n>1)put(last,'Erros e revisão geral','final',Math.min(minutes,45))
  if(n>=8){const s=slots[Math.round(n*.8)-1];put(s,'Simulado','quiz',Math.min(minutes,60))}
  const reach=Math.max(1,Math.ceil((n-(n>1?1:0))*.72)),review=[]
  open.forEach((x,i)=>{
   const need=Math.min(minutes,NEED[x.level]??35),at=Math.min(reach-1,Math.floor(i*reach/open.length))
   const fits=s=>s.free>=need&&(s!==last||n===1),s=slots.slice(at).find(fits)||slots.slice(0,at).reverse().find(fits)
   if(!s)return left.push(x.t)
   put(s,x.t,'learn',need);review.push([x,s.date])
  })
  for(const x of topics.filter(x=>x.done))review.push([x,from])
  for(const [x,date] of review){
   const gaps=x.level===0?[.2,.55]:[.3],far=days(date,exam)
   for(const g of gaps){
    const target=add(date,Math.max(1,Math.round(far*g))),s=slots.find(s=>s.date>=target&&s.date>date&&s.free>=15&&!s.items.some(i=>i.t===x.t))
    if(s)put(s,x.t,'review',15)
   }
  }
  const order={learn:0,review:1,quiz:2,final:3}
  return {days:slots.filter(s=>s.items.length).map(s=>({date:s.date,minutes:s.items.reduce((a,i)=>a+i.m,0),items:s.items.sort((a,b)=>order[a.kind]-order[b.kind])})),left,tight:left.length>0}
 }
 const WORD={learn:'Estudar ',review:'Revisar ',quiz:'',final:''}
 const label=i=>WORD[i.kind]+i.t

 // ---------- Notas e faltas
 // grades: [{n,v|null,w}]. Devolve a média até agora e quanto falta tirar no que ainda não tem nota.
 function grades(list,pass,max=10){
  const done=list.filter(g=>g.v!=null),open=list.filter(g=>g.v==null),sum=(a,f)=>a.reduce((x,g)=>x+f(g),0)
  const w=sum(done,g=>g.w),rest=sum(open,g=>g.w),got=sum(done,g=>g.v*g.w),all=w+rest
  const avg=w?got/w:null,need=rest?(pass*all-got)/rest:null
  const status=!list.length?'empty':!rest?(avg+1e-9>=pass?'passed':'failed'):need<=1e-9?'safe':need>max+1e-9?'hard':'open'
  return {avg,need:need==null?null:Math.ceil(need*100-1e-7)/100,rest,status}
 }
 const absences=(classes,limit,missed)=>{if(!(classes>0))return null;const allowed=Math.floor(classes*limit/100+1e-9);return {allowed,left:allowed-missed}}

 // ---------- Busca no material: os trechos que mais combinam com a pergunta, com a página.
 const STOP=new Set('que com para por uma dos das nos nas como mais mas foi ser sao seu sua ele ela isso este esta qual quais quando onde sobre entre pelo pela tem nao sim the and'.split(' '))
 const terms=t=>plain(t).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!STOP.has(w)).map(w=>w.length>5?w.slice(0,-1).replace(/(?:oe|e|o|a)$/,''):w)
 function pages(body){
  const out=[];let m,re=/\[Pág\. (\d+)\]\s*([\s\S]*?)(?=\n\n\[Pág\. \d+\]|$)/g
  while((m=re.exec(body)))if(m[2].trim())out.push({page:+m[1],text:m[2].trim()})
  return out.length?out:body.trim()?[{page:0,text:body.trim()}]:[]
 }
 function chunks(body,size=900){
  const out=[]
  for(const p of pages(body)){
   let text=p.text
   while(text.length){
    let cut=text.length<=size*1.25?text.length:Math.max(text.lastIndexOf('. ',size),text.lastIndexOf('\n',size))+1
    if(cut<size*.5)cut=Math.min(text.length,size)
    out.push({page:p.page,text:text.slice(0,cut).trim()});text=text.slice(cut).trim()
   }
  }
  return out
 }
 function find(body,question,n=8){
  const list=chunks(body),q=[...new Set(terms(question))];if(!q.length)return []
  const bags=list.map(c=>terms(c.text)),mean=bags.reduce((a,b)=>a+b.length,0)/bags.length||1
  const seen=Object.fromEntries(q.map(w=>[w,bags.filter(b=>b.some(x=>x.startsWith(w)||w.startsWith(x)&&x.length>3)).length]))
  return list.map((c,i)=>({...c,i,score:q.reduce((a,w)=>{const f=bags[i].filter(x=>x.startsWith(w)||w.startsWith(x)&&x.length>3).length;return f?a+Math.log(1+(list.length-seen[w]+.5)/(seen[w]+.5))*f*2.2/(f+1.2*(.25+.75*bags[i].length/mean)):a},0)}))
   .filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,n).sort((a,b)=>a.i-b.i)
 }

 // ---------- Importar e exportar: Anki (texto), Quizlet e planilhas.
 const clean=t=>String(t).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g,'$1').trim()
 function split(text,sep){
  const rows=[];let row=[],cell='',q=false
  for(let i=0;i<text.length;i++){
   const c=text[i]
   if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
   else if(c==='"'&&!cell)q=true
   else if(c===sep){row.push(cell);cell=''}
   else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=''}
   else if(c!=='\r')cell+=c
  }
  row.push(cell);rows.push(row);return rows
 }
 function parse(text){
  const body=String(text).replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>!/^#(?:separator|html|tags|columns|notetype|deck|guid)/i.test(l)).join('\n')
  const sep=['\t',';',','].map(s=>[s,body.split('\n').filter(l=>l.includes(s)).length]).sort((a,b)=>b[1]-a[1])
  const lines=body.split('\n').filter(l=>l.trim()).length,pick=body.includes('\t')?'\t':sep[0][1]>=lines*.6?sep[0][0]:''
  const rows=pick?split(body,pick):body.split('\n').map(l=>l.split(/\s+[-–—=:]\s+/))
  const out=rows.map(r=>[clean(r[0]||''),clean((r[1]||'')+(pick===','&&r.length>3?','+r.slice(2).join(','):'')),clean(r[2]||'')]).filter(r=>r[0]&&r[1])
  if(out[0]&&/^(pergunta|frente|front|question|termo)$/i.test(out[0][0]))out.shift()
  return out.slice(0,1000).map(([question,answer,topic])=>({question:question.slice(0,300),answer:answer.slice(0,1200),topic:pick&&pick!==','?topic.slice(0,36):''}))
 }
 const csv=cards=>'\uFEFF'+[['Pergunta','Resposta','Matéria'],...cards.map(c=>[c.question,c.answer,c.topic||''])].map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"').join(';')).join('\r\n')

 return {memory,isNew,recall,chance,preview,grade,queue,forecast,days,add,plan,label,grades,absences,pages,chunks,find,parse,csv,plain}
})()
if(typeof module!=='undefined')module.exports=Estudo
