// Planos e checkout de TESTE. Nada é cobrado e nenhum dado pessoal ou de cartão sai do aparelho ou é salvo:
// só o plano escolhido fica no estado da conta. Os preços são provisórios.
const Checkout=(()=>{
 const PLANS={
  free:{name:'Grátis',price:0,line:'Sua vida organizada com a equipe',items:['Juno, Vivi, Nico, Lume, Pipa e Sol completos','Rotina, metas, hábitos, finanças e arquivos','Conversas com a IA: 40 por dia'],faces:[6]},
  premium:{name:'Premium',price:1990,line:'Para você e sua família',items:['Tudo do Grátis','Unyo Family: casa, compras, hábitos, metas e dinheiro juntos','Conversas com a IA: 150 por dia','Relatório do mês','Temas de cor'],faces:[6,0,5]},
  business:{name:'Business',price:3990,line:'Para você, sua família e seu negócio',items:['Tudo do Premium','Zuri: consultora com faturamento, lucro e dicas para vender mais','Empresa: equipe com rotina, tarefas e reunião diária','Conversas com a IA: 300 por dia'],faces:[3,6,1]}}
 const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 const TEST='<div class="testpay">'+icon('spark',17)+'<span><b>Pagamento de teste.</b> Nenhum valor é cobrado e os dados não são salvos nem enviados.</span></div>'
 let order=null,pixTimer=null
 const current=()=>state.plan&&PLANS[state.plan]?state.plan:'free'
 function plans(){
  const now=current()
  modal('Planos','<div class="planlist">'+Object.entries(PLANS).map(([id,p])=>'<div class="plancard'+(id===now?' on':'')+'"><div class="planfaces">'+p.faces.map(i=>face(i,40)).join('')+'</div><b>'+p.name+'</b><span>'+p.line+'</span><strong>'+(p.price?brl(p.price)+'<small>/mês</small>':'R$ 0')+'</strong><ul>'+p.items.map(x=>'<li>'+x+'</li>').join('')+'</ul>'+
   (id===now?(id==='free'?'<em>Seu plano</em>':btn('co-manage',0,'Seu plano · Gerenciar','wide link')):id==='free'?'':btn('co-buy',id,(now!=='free'?'Mudar para ':'Assinar ')+p.name,'primary wide'))+'</div>').join('')+'</div><p class="fine">Preços de teste, ainda não definidos. No beta, tudo está liberado para todos e nenhuma assinatura é cobrada.</p>')
 }
 // Passo 1: dados pessoais (só validados aqui, nunca guardados).
 function buy(id){
  order={id,price:PLANS[id].price}
  modal('Assinar '+PLANS[id].name,TEST+'<div class="sumline"><span>'+PLANS[id].name+' · mensal</span><b>'+brl(order.price)+'</b></div><form autocomplete="off">'+
   field('Nome completo','fullname','','text','required maxlength="80" autocomplete="off"')+
   field('E-mail','mail',user?.email||'','email','required maxlength="120" autocomplete="off"')+
   field('CPF','cpf','','text','required inputmode="numeric" maxlength="14" placeholder="000.000.000-00" autocomplete="off"')+
   field('Celular','phone','','tel','required inputmode="tel" maxlength="15" placeholder="(11) 90000-0000" autocomplete="off"')+
   field('CEP','cep','','text','required inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="off"')+
   field('Endereço','street','','text','required maxlength="90" autocomplete="off"')+
   '<div class="two">'+field('Número','number','','text','required maxlength="8" autocomplete="off"')+field('Cidade e UF','city','','text','required maxlength="50" placeholder="São Paulo, SP" autocomplete="off"')+'</div>'+
   '<div role="alert" id="authError"></div>'+submit('Continuar')+'</form>'+btn('co-fill',0,'Preencher com dados de teste','wide link'),d=>{
   const err=$('#authError')
   if(!cpfOk(d.cpf))return err.textContent='Confira o CPF.'
   if(d.phone.replace(/\D/g,'').length<10)return err.textContent='Confira o celular.'
   if(d.cep.replace(/\D/g,'').length!==8)return err.textContent='Confira o CEP.'
   method()
  })
 }
 // Passo 2: cartão ou Pix.
 function method(kind='card'){
  clearTimeout(pixTimer)
  const tabs='<div class="modes paytabs" role="group" aria-label="Forma de pagamento">'+btn('co-method','card','Cartão')+btn('co-method','pix','Pix')+'</div>'
  if(kind==='pix')return pix(tabs)
  setTimeout(()=>dlg.querySelectorAll('.paytabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='card'))))
  modal('Pagamento',TEST+'<div class="sumline"><span>'+PLANS[order.id].name+' · mensal</span><b>'+brl(order.price)+'</b></div>'+tabs+'<form autocomplete="off">'+
   field('Número do cartão','cardnum','','text','required inputmode="numeric" maxlength="23" placeholder="0000 0000 0000 0000" autocomplete="off"')+
   field('Nome impresso no cartão','cardname','','text','required maxlength="40" autocomplete="off"')+
   '<div class="two">'+field('Validade','exp','','text','required inputmode="numeric" maxlength="5" placeholder="MM/AA" autocomplete="off"')+field('CVV','cvv','','text','required inputmode="numeric" maxlength="4" placeholder="000" autocomplete="off"')+'</div>'+
   '<label>Parcelas<select name="times"><option value="1">1x de '+brl(order.price)+' sem juros</option></select></label>'+
   '<div role="alert" id="authError"></div>'+submit('Pagar '+brl(order.price))+'</form>'+btn('co-fill',1,'Preencher com cartão de teste','wide link'),async d=>{
   const err=$('#authError'),b=$('#inside form button.primary')
   if(!luhn(d.cardnum))return err.textContent='Confira o número do cartão.'
   const [m,y]=d.exp.split('/').map(Number),now=new Date(),yy=now.getFullYear()%100
   if(!(m>=1&&m<=12)||!(y>yy||y===yy&&m>=now.getMonth()+1))return err.textContent='Confira a validade.'
   if(!/^\d{3,4}$/.test(d.cvv))return err.textContent='Confira o CVV.'
   err.textContent='';busy(b,true)
   // Processamento simulado: a bolinha gira e o pagamento é aprovado.
   await new Promise(r=>setTimeout(r,2200+Math.random()*1800))
   approve('Cartão final '+d.cardnum.replace(/\D/g,'').slice(-4))
  })
 }
 function pix(tabs){
  const code='00020126580014BR.GOV.BCB.PIX0136UNYO-TESTE-'+Math.random().toString(36).slice(2,10).toUpperCase()+'520400005303986540'+(order.price/100).toFixed(2)+'5802BR5904UNYO6009SAO PAULO62070503***6304TEST'
  const wait=120000+Math.random()*60000,start=Date.now()
  modal('Pagamento',TEST+'<div class="sumline"><span>'+PLANS[order.id].name+' · mensal</span><b>'+brl(order.price)+'</b></div>'+tabs+
   '<div class="pixbox">'+fakeQR(code)+'<p class="fine">QR Code de teste. Não pague com o app do banco.</p><div class="pixcode"><code>'+esc(code)+'</code>'+btn('co-copy',0,'Copiar código Pix','primary wide')+'</div><div class="pixwait"><i class="spin"></i><span>Aguardando pagamento</span></div></div>')
  dlg.querySelectorAll('.paytabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='pix')))
  order.code=code
  pixTimer=setTimeout(()=>approve('Pix'),wait)
 }
 function approve(how){
  clearTimeout(pixTimer)
  state.plan=order.id;state.planSince=day();state.planNext=addMonth(day());state.planMethod=how;delete state.planCancel
  billing(true);charge(order.id,day());save()
  const p=PLANS[order.id]
  modal('Pagamento aprovado','<div class="approved">'+p.faces.map(i=>face(i,64)).join('')+'</div><p><b>Boas-vindas ao '+p.name+'!</b> '+how+' · '+brl(order.price)+'.</p><p class="fine">Pagamento de teste: nada foi cobrado.</p>'+btn('close',0,'Começar','primary wide'))
  if(typeof celebrate==='function')celebrate($('#inside .approved'))
  order=null
 }
 // A assinatura entra no financeiro: uma conta fixa no Nico (todo mês, no dia da assinatura) e cada cobrança como gasto.
 // Enquanto o pagamento é de teste, a assinatura não entra nas finanças (nem cobrança, nem conta fixa).
 const TEST_PAYMENT=true
 function cleanBilling(){let ch=false;if((state.money||[]).some(x=>String(x.ref||'').startsWith('unyo-plan:'))){state.money=state.money.filter(x=>!String(x.ref||'').startsWith('unyo-plan:'));ch=true}if((state.bills||[]).some(x=>x.id==='unyo-plan')){state.bills=state.bills.filter(x=>x.id!=='unyo-plan');ch=true}return ch}
 function charge(id,date){
  if(TEST_PAYMENT)return
  const p=PLANS[id],ref='unyo-plan:'+date.slice(0,7);if(!p?.price)return
  state.money??=[];if(state.money.some(x=>x.ref===ref))return
  state.money.push({name:'Unyo '+p.name,category:'Assinaturas',amount:-p.price,date,ref})
 }
 function billing(fresh){
  if(TEST_PAYMENT)return
  const L=state.bills??=[],p=PLANS[state.plan||'free']
  let b=L.find(x=>x.id==='unyo-plan')
  if(!p.price){if(b&&!b.stop)b.stop=day().slice(0,7);return}
  const val={name:'Unyo '+p.name,category:'Assinaturas',amount:p.price,repeat:true}
  if(!b){b={id:'unyo-plan',date:fresh?state.planSince:(state.planNext||day()),...val};L.push(b)}
  else{Object.assign(b,val);if(fresh){b.date=state.planSince;delete b.stop}}
  if(state.planCancel)b.stop=state.planCancel.slice(0,7);else if(!fresh)delete b.stop
 }
 // Mesmo dia no mês seguinte (31/jan → 28/fev).
 function addMonth(d){const t=new Date(d+'T12:00'),dd=t.getDate();t.setDate(1);t.setMonth(t.getMonth()+1);t.setDate(Math.min(dd,new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));return t.toISOString().slice(0,10)}
 // Renovação e fim do período: cancelada, volta ao grátis no fim; ativa, a próxima cobrança avança.
 function tick(){
  if(TEST_PAYMENT&&cleanBilling())return true
  if(!state.plan||state.plan==='free')return false
  let changed=false
  if(state.planCancel&&day()>=state.planCancel){state.plan='free';delete state.planCancel;delete state.planNext;billing();changed=true}
  else{
   if(!state.planNext){state.planNext=addMonth(state.planSince||day());changed=true}
   while(state.planNext<=day()){charge(state.plan,state.planNext);state.planNext=addMonth(state.planNext);changed=true}
   if(!TEST_PAYMENT&&!(state.bills||[]).some(x=>x.id==='unyo-plan')){billing();changed=true}
  }
  return changed
 }
 // Minha assinatura: plano, datas, forma de pagamento, o que está incluído, trocar e cancelar.
 function manage(){
  if(tick())save()
  const id=current();if(id==='free')return plans()
  const p=PLANS[id],canceled=!!state.planCancel,f=d=>fmt(d,{day:'numeric',month:'long',year:'numeric'})
  modal('Minha assinatura','<div class="subhead"><div class="planfaces">'+p.faces.map(i=>face(i,40)).join('')+'</div><div><b>'+p.name+'</b><span class="substatus'+(canceled?' off':'')+'">'+(canceled?'Cancelada · ativa até '+f(state.planCancel):'Ativa')+'</span></div></div>'+
   '<div class="sublines">'+
   '<div><span>Desde</span><b>'+(state.planSince?f(state.planSince):'—')+'</b></div>'+
   (canceled?'':'<div><span>Próxima cobrança</span><b>'+f(state.planNext)+' · '+brl(p.price)+'</b></div>')+
   '<div><span>Forma de pagamento</span><b>'+esc(state.planMethod||'Teste')+'</b></div></div>'+
   '<p class="fine">Pagamento de teste: nada é cobrado no beta.</p>'+
   '<h3 class="subh">Seu plano inclui</h3><ul class="subitems">'+p.items.map(x=>'<li>'+icon('check',15)+esc(x)+'</li>').join('')+'</ul>'+
   btn('plans',0,'Trocar de plano','wide soft')+
   (canceled?btn('co-resume',0,'Reativar assinatura','primary wide'):btn('co-cancel',0,'Cancelar assinatura','danger wide'))+
   (canceled?'':'<p class="fine">Ao cancelar, você continua com o '+p.name+' até '+f(state.planNext)+'. Depois volta ao Grátis, sem perder nenhum dado.</p>'))
 }
 function cpfOk(v){
  const d=String(v).replace(/\D/g,'')
  if(d.length!==11||/^(\d)\1+$/.test(d))return false
  const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);const r=s*10%11;return r===10?0:r}
  return dv(9)===+d[9]&&dv(10)===+d[10]
 }
 function luhn(v){
  const d=String(v).replace(/\D/g,'');if(d.length<13||d.length>19)return false
  let s=0;for(let i=0;i<d.length;i++){let n=+d[d.length-1-i];if(i%2){n*=2;if(n>9)n-=9}s+=n}return s%10===0
 }
 // Um desenho com cara de QR Code, gerado do texto. Não é um QR Code válido de propósito.
 function fakeQR(text){
  let h=0;for(const c of text)h=(h*31+c.charCodeAt(0))>>>0
  const n=25,rnd=()=>(h=(h*1103515245+12345)>>>0)/4294967296
  let r=''
  const eye=(x,y)=>'<rect x="'+x+'" y="'+y+'" width="7" height="7" fill="#18181c"/><rect x="'+(x+1)+'" y="'+(y+1)+'" width="5" height="5" fill="#fff"/><rect x="'+(x+2)+'" y="'+(y+2)+'" width="3" height="3" fill="#18181c"/>'
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){if((x<8&&y<8)||(x>16&&y<8)||(x<8&&y>16))continue;if(rnd()<.48)r+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="#18181c"/>'}
  return '<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="QR Code de teste"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/>'+r+eye(0,0)+eye(18,0)+eye(0,18)+'</svg>'
 }
 // Máscaras simples enquanto a pessoa digita.
 const masks={
  cpf:v=>v.replace(/\D/g,'').slice(0,11).replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/,'$1-$2'),
  phone:v=>{
   const d=v.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'').slice(0,11)
   const split=d.length===11?7:6
   return d.length<=2?d:'('+d.slice(0,2)+') '+d.slice(2,split)+(d.length>split?'-'+d.slice(split):'')
  },
  cep:v=>v.replace(/\D/g,'').slice(0,8).replace(/(\d{5})(\d)/,'$1-$2'),
  cardnum:v=>v.replace(/\D/g,'').slice(0,19).replace(/(\d{4})(?=\d)/g,'$1 '),
  exp:v=>v.replace(/\D/g,'').slice(0,4).replace(/(\d{2})(\d)/,'$1/$2'),
  cvv:v=>v.replace(/\D/g,'').slice(0,4)}
 document.addEventListener('input',e=>{
  const el=e.target
  if(!e.isComposing&&Object.hasOwn(masks,el.name)&&el.closest('#inside'))maskedValue(el,masks[el.name](el.value),/\d/)
 })
 function fill(card){
  const set=(n,v)=>{const el=$('#inside [name="'+n+'"]');if(el)el.value=v}
  if(card){set('cardnum','4242 4242 4242 4242');set('cardname','CLIENTE TESTE');set('exp','12/'+String((new Date().getFullYear()+3)%100).padStart(2,'0'));set('cvv','123')}
  else{set('fullname','Cliente Teste');if(!user)set('mail','teste@exemplo.com');set('cpf','123.456.789-09');set('phone','(11) 99999-0000');set('cep','01001-000');set('street','Praça da Sé');set('number','100');set('city','São Paulo, SP')}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="co-"]');if(!b)return
  const v=b.dataset.v
  switch(b.dataset.act){
   case 'co-buy':buy(v);break
   case 'co-fill':fill(v==='1');break
   case 'co-method':method(v);break
   case 'co-copy':navigator.clipboard?.writeText(order?.code||'').then(()=>note('Código copiado')).catch(()=>note('Não foi possível copiar'));break
   case 'co-cancel':Gestos.ask('Cancelar assinatura?','Você continua com tudo até o fim do período já pago.','Cancelar assinatura',()=>{state.planCancel=state.planNext||day();billing();save();manage();note('Assinatura cancelada. Fica ativa até '+fmt(state.planCancel,{day:'numeric',month:'long'}))});break
   case 'co-resume':delete state.planCancel;billing();save();manage();note('Assinatura reativada');break
   case 'co-manage':manage();break
  }
 })
 // Fechar a janela cancela um Pix de teste ainda pendente.
 dlg.addEventListener('close',()=>{if(pixTimer&&order){clearTimeout(pixTimer);pixTimer=null}})
 return {plans,current,manage,tick,PLANS}
})()
