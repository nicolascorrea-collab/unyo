// Contas do Lazer, sem tela: divisão justa, quem paga quem, Pix copia e cola, folgas do ano, mala, amigo secreto e escolha de ideias.
const Passeio=(()=>{
 const plain=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const dayMs=86400000,add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*dayMs).toISOString().slice(0,10)
 const days=(a,b)=>Math.round((Date.parse(b+'T12:00Z')-Date.parse(a+'T12:00Z'))/dayMs),weekday=d=>new Date(d+'T12:00Z').getUTCDay()

 // ---------- Dividir: a soma das partes é sempre igual ao total, até o último centavo.
 // Os centavos que sobram vão para quem tem a maior fração, e no empate para quem vem antes.
 function share(total,weights){
  const sum=weights.reduce((a,b)=>a+b,0);if(!(sum>0))return weights.map(()=>0)
  const raw=weights.map(w=>total*w/sum),out=raw.map(Math.floor);let left=total-out.reduce((a,b)=>a+b,0)
  const order=raw.map((v,i)=>[v-out[i],i]).filter(([,i])=>weights[i]>0).sort((a,b)=>b[0]-a[0]||a[1]-b[1])
  for(let k=0;left>0;k=(k+1)%order.length){out[order[k][1]]++;left--}
  return out
 }
 // Conta por item: cada um paga o que consumiu, e taxa, gorjeta ou desconto seguem a mesma proporção.
 // items: [{v:centavos,who:[índices]}]. Item sem ninguém fica com todos.
 function byItems(items,total,n){
  const base=Array(n).fill(0),all=Array.from({length:n},(_,i)=>i)
  // Frações só são arredondadas no fim, para a sobra de cada item não cair sempre na mesma pessoa.
  for(const x of items){const who=x.who?.length?x.who:all;for(const i of who)base[i]+=x.v/who.length}
  return base.some(v=>v>0)?share(total,base):share(total,all.map(()=>1))
 }
 const partsOf=(x,n)=>{
  // Lista feita antes de alguém entrar: quem chegou depois fica com zero, nunca vira divisão igual.
  if(x.parts?.length)return Array.from({length:n},(_,i)=>x.parts[i]||0)
  const who=x.participants?.length?x.participants:Array.from({length:n},(_,i)=>i),p=share(x.amount,who.map(()=>1)),out=Array(n).fill(0)
  who.forEach((i,k)=>{out[i]+=p[k]});return out
 }
 // Poucas transferências: primeiro os pares que zeram juntos, depois o maior devedor com o maior credor.
 function moves(balances){
  const b=balances.slice(),out=[],pay=(from,to,amount)=>{out.push({from,to,amount});b[from]+=amount;b[to]-=amount}
  for(let i=0;i<b.length;i++)if(b[i]<0){const j=b.findIndex(v=>v===-b[i]);if(j>=0)pay(i,j,-b[i])}
  for(let guard=0;guard<b.length*2;guard++){
   let from=-1,to=-1
   b.forEach((v,i)=>{if(v<0&&(from<0||v<b[from]))from=i;if(v>0&&(to<0||v>b[to]))to=i})
   if(from<0||to<0)break
   pay(from,to,Math.min(-b[from],b[to]))
  }
  return out
 }
 function settle(n,records){
  const balances=Array(n).fill(0),paid=balances.slice(),part=balances.slice();let total=0
  for(const x of records||[]){
   balances[x.from]+=x.amount
   if(x.to!=null){balances[x.to]-=x.amount;continue}
   paid[x.from]+=x.amount;total+=x.amount
   partsOf(x,n).forEach((v,i)=>{balances[i]-=v;part[i]+=v})
  }
  return {balances,share:part,paid,total,moves:moves(balances)}
 }

 // ---------- Pix copia e cola (BR Code do Banco Central): só monta o texto, não movimenta dinheiro.
 const digits=s=>String(s).replace(/\D/g,'')
 const check=(d,w)=>{const s=w.reduce((a,x,i)=>a+x*+d[i],0)%11;return s<2?0:11-s}
 const cpf=d=>d.length===11&&!/^(\d)\1+$/.test(d)&&check(d,[10,9,8,7,6,5,4,3,2])===+d[9]&&check(d,[11,10,9,8,7,6,5,4,3,2])===+d[10]
 // O CNPJ novo aceita letras: cada caractere vale o código dele menos 48, e as contas são as mesmas.
 const cnpj=c=>{if(!/^[0-9A-Z]{12}\d{2}$/.test(c)||/^(.)\1+$/.test(c))return false;const d=[...c].map(x=>x.charCodeAt(0)-48);return check(d,[5,4,3,2,9,8,7,6,5,4,3,2])===d[12]&&check(d,[6,5,4,3,2,9,8,7,6,5,4,3,2])===d[13]}
 // O tipo vem escolhido pela pessoa: 11 números podem ser CPF ou celular, e errar aqui manda o dinheiro para outro.
 const KINDS={cpf:'CPF',celular:'Celular',email:'E-mail',cnpj:'CNPJ',aleatoria:'Chave aleatória'}
 function pixKey(text,kind){
  const s=String(text||'').trim(),d=digits(s),numeric=/^[\d\s().\/+-]+$/.test(s),ok=(k,key)=>({key,kind:KINDS[k],type:k})
  const test={
   email:()=>/^[\x21-\x3f\x41-\x7e]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)&&s.length<=77?ok('email',s.toLowerCase()):null,
   aleatoria:()=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)?ok('aleatoria',s.toLowerCase()):null,
   cpf:()=>numeric&&cpf(d)?ok('cpf',d):null,
   cnpj:()=>{const c=s.toUpperCase().replace(/[\s.\/-]/g,'');return cnpj(c)?ok('cnpj',c):null},
   celular:()=>{if(!numeric||/\d{3}\.\d{3}|\//.test(s))return null;const n=/^55\d{11}$/.test(d)?d.slice(2):d.replace(/^0(?=\d{11}$)/,'');return /^[1-9]\d9\d{8}$/.test(n)?ok('celular','+55'+n):null}
  }
  if(kind)return test[kind]?.()||null
  const hits=Object.keys(test).map(k=>test[k]()).filter(Boolean);return hits.length===1?hits[0]:null
 }
 const field=(id,v)=>id+String(v.length).padStart(2,'0')+v
 const ascii=(s,n)=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().slice(0,n)
 function crc(s){let c=0xffff;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let k=0;k<8;k++)c=c&0x8000?(c<<1^0x1021)&0xffff:c<<1&0xffff}return c.toString(16).toUpperCase().padStart(4,'0')}
 function pix({key,kind,name,city,cents,text=''}){
  const k=pixKey(key,kind);if(!k||!(cents>0))return ''
  const info=ascii(text,Math.max(0,99-22-k.key.length-4)),account=field('00','br.gov.bcb.pix')+field('01',k.key)+(info?field('02',info):'')
  const body=field('00','01')+field('26',account)+field('52','0000')+field('53','986')+field('54',(cents/100).toFixed(2))+field('58','BR')+field('59',ascii(name,25)||'Unyo')+field('60',ascii(city,15)||'BRASIL')+field('62',field('05','***'))+'6304'
  return body+crc(body)
 }

 // ---------- Folgas: feriados nacionais e os pontos facultativos que costumam parar o país.
 function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return y+'-'+String(Math.floor(n/31)).padStart(2,'0')+'-'+String(n%31+1).padStart(2,'0')}
 function holidays(y){
  const e=easter(y)
  return [[y+'-01-01','Confraternização Universal'],[add(e,-48),'Carnaval, segunda',1],[add(e,-47),'Carnaval',1],[add(e,-2),'Sexta-feira Santa'],[y+'-04-21','Tiradentes'],[y+'-05-01','Dia do Trabalho'],[add(e,60),'Corpus Christi',1],[y+'-09-07','Independência'],[y+'-10-12','Nossa Senhora Aparecida'],[y+'-11-02','Finados'],[y+'-11-15','Proclamação da República'],[y+'-11-20','Consciência Negra'],[y+'-12-25','Natal']]
   .map(([date,name,optional])=>({date,name,optional:!!optional})).sort((a,b)=>a.date.localeCompare(b.date))
 }
 // Cada feriado vira uma folga: os dias seguidos sem trabalho e quantos dias de ponte ela pede (até 2).
 function breaks(today,n=6){
  const y=+today.slice(0,4),list=[...holidays(y),...holidays(y+1)],off=new Map(list.map(h=>[h.date,h])),free=d=>off.has(d)||[0,6].includes(weekday(d)),seen=new Set(),out=[]
  for(const h of list){
   if(h.date<today||seen.has(h.date))continue
   let from=h.date,to=h.date;const bridge=[]
   while(free(add(from,-1)))from=add(from,-1)
   while(free(add(to,1)))to=add(to,1)
   const wd=weekday(h.date)
   // Terça e quinta pedem uma ponte. Quarta pede duas, para o lado que rende mais.
   if(wd===2&&!free(add(from,-1))&&from===h.date){bridge.push(add(from,-1));from=add(from,-1)}
   if(wd===4&&to===h.date){bridge.push(add(to,1));to=add(to,1)}
   if(wd===3&&from===to){bridge.push(add(to,1),add(to,2));to=add(to,2)}
   while(free(add(from,-1)))from=add(from,-1)
   while(free(add(to,1)))to=add(to,1)
   for(let d=from;d<=to;d=add(d,1))seen.add(d)
   const inside=list.filter(x=>x.date>=from&&x.date<=to),total=days(from,to)+1
   if(from<today)continue
   if(total>=3)out.push({name:(inside.find(x=>x.name==='Carnaval')||inside.find(x=>!x.optional)||h).name,from,to,total,bridge,optional:inside.every(x=>x.optional)})
   if(out.length>=n)break
  }
  return out
 }

 // ---------- Mala: quantidades pelo número de dias, pelo tipo de viagem e pelo tempo previsto.
 function packing({nights=1,kind='cidade',min=null,max=null,rain=false,kids=false,abroad=false}){
  const d=Math.max(1,nights+1),n=Math.min(d,7),x=(k)=>k>1?' · '+k:'',out=[['Documentos',['Documento com foto',abroad?'Passaporte e visto, se exigido':'',kids?'Documento das crianças e autorização, se precisar':'','Cartão e um pouco de dinheiro','Reservas e ingressos salvos offline'].filter(Boolean)]]
  const hot=max==null?kind==='praia':max>=26,cold=min==null?kind==='frio':min<=14
  out.push(['Roupas',['Camisetas'+x(n),'Roupa íntima'+x(Math.min(d+1,9)),'Meias'+x(hot&&kind==='praia'?2:n),(hot?'Shorts':'Calças')+x(Math.max(1,Math.ceil(n/2))),'Pijama','Tênis confortável',cold?'Casaco quente':'Um agasalho leve',cold?'Gorro ou cachecol':'',rain?'Guarda-chuva ou capa':''].filter(Boolean)])
  const extra={praia:['Roupa de banho · 2','Chinelo','Canga ou toalha','Protetor solar','Óculos de sol e boné','Saco para roupa molhada'],trilha:['Calçado de trilha já usado','Mochila pequena','Garrafa de água','Lanche','Repelente','Lanterna','Protetor solar'],frio:['Segunda pele','Luvas','Hidratante e protetor labial'],cidade:['Mochila pequena','Garrafa de água','Protetor solar'],trabalho:['Roupa da reunião','Notebook e carregador']}[kind]||[]
  out.push([{praia:'Praia',trilha:'Trilha',frio:'Frio',trabalho:'Trabalho'}[kind]||'Passeio',extra])
  out.push(['Higiene e saúde',['Escova e pasta de dente','Desodorante','Shampoo e sabonete','Remédios de uso contínuo, na bagagem de mão','Curativos']],['Eletrônicos',['Carregador do celular','Bateria extra','Fones',abroad?'Adaptador de tomada':''].filter(Boolean)])
  if(kids)out.push(['Crianças',['Muda extra de roupa','Lanches','Brinquedo ou livro preferido','Lenços umedecidos']])
  return out.map(([name,items])=>({name,items}))
 }

 // ---------- Amigo secreto: ninguém tira a si mesmo nem quem não pode tirar. null quando é impossível.
 function draw(names,blocked=[],random=Math.random){
  const n=names.length,no=(a,b)=>a===b||blocked.some(([x,y])=>x===a&&y===b||x===b&&y===a),to=Array(n).fill(-1),used=new Set()
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},all=Array.from({length:n},(_,i)=>i)
  const order=mix(all).sort((a,b)=>all.filter(x=>!no(a,x)).length-all.filter(x=>!no(b,x)).length);let steps=0
  const go=k=>{if(k===n)return true;if(++steps>20000)return false;for(const b of mix(all))if(!used.has(b)&&!no(order[k],b)){to[order[k]]=b;used.add(b);if(go(k+1))return true;used.delete(b)}to[order[k]]=-1;return false}
  return n>=3&&go(0)?to:null
 }

 // ---------- Escolher uma ideia: cabe no tempo e no bolso, combina com a companhia, o tempo lá fora e o gosto.
 // idea: {tag,min,cost,who:'1234',out:0|1,rain:0|1,when?:'mtn'}. ctx: {minutes,cents,who,mood,wet,hour,likes,skips,done}
 function rank(ideas,ctx={}){
  return ideas.map((x,i)=>{
   if(ctx.minutes&&x.min>ctx.minutes||ctx.cents!=null&&x.cost>ctx.cents||ctx.who&&x.who&&!x.who.includes(ctx.who)||ctx.place==='casa'&&x.out||ctx.place==='fora'&&!x.out)return null
   const part=ctx.hour==null?'':ctx.hour<5?'n':ctx.hour<12?'m':ctx.hour<18?'t':'n'
   if(x.when&&part&&!x.when.includes(part))return null
   let s=(ctx.likes?.includes(x.tag)?3:0)+(ctx.taste?.[x.tag]||0)
   if(ctx.wet&&x.out&&!x.rain)s-=6
   if(ctx.minutes)s+=x.min/ctx.minutes
   s-=(ctx.skips?.[x.id??i]||0)*1.5
   if(ctx.done?.includes(x.id??i))s-=4
   return {x,i,s}
  }).filter(Boolean).sort((a,b)=>b.s-a.s||a.i-b.i).map(o=>o.x)
 }
 return {plain,add,days,weekday,share,byItems,partsOf,moves,settle,pixKey,KINDS,pix,crc,easter,holidays,breaks,packing,draw,rank}
})()
if(typeof module!=='undefined')module.exports=Passeio
