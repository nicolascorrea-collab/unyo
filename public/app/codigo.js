// Código de barras: lê a embalagem, busca no Open Food Facts e leva a porção para a refeição. Nada é salvo sem confirmar.
;(()=>{
 const {on,line,form}=Desk,KEY='unyo-produtos'
 const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}},put(code,p){try{const a=this.get();delete a[code];a[code]=p;localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(a).slice(-60))))}catch{}}}
 // O último dígito confere os outros. Pega leitura torta e digitação errada.
 const valid=c=>/^(\d{8}|\d{12,14})$/.test(c)&&[...c].reverse().reduce((n,d,i)=>n+ +d*(i%2?3:1),0)%10===0
 let stream=null,date=''
 const stop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null}
 dlg.addEventListener('close',stop)
 on('scan',d=>{
  date=/^\d{4}-/.test(d||'')?d:''
  stop()
  ViviAI.sheet('Código de barras','<div class="scanView"><video playsinline muted autoplay></video><i></i><p>Abrindo a câmera…</p></div>'+line('Aponte para as barras da embalagem, com boa luz.')+
   '<form class="scanType"><label>Ou digite os números<input name="code" type="text" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="7891000…"></label><button class="soft">Buscar</button></form><p class="careFoot">Só o código sai do aparelho, para a base aberta Open Food Facts.</p>')
  const box=dlg.querySelector('.scanView'),typed=dlg.querySelector('.scanType')
  typed.onsubmit=e=>{e.preventDefault();const c=typed.code.value.replace(/\D/g,'');valid(c)?find(c):warn('Confira os números. Algum não bate.')}
  camera(box)
 })
 async function camera(box){
  const say=box.querySelector('p'),video=box.querySelector('video'),off=text=>{box.classList.add('off');say.textContent=text}
  if(!navigator.mediaDevices?.getUserMedia)return off('Sem câmera aqui. Digite os números abaixo.')
  let mine
  try{mine=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}})}
  catch{return box.isConnected&&off('Sem acesso à câmera. Digite os números abaixo.')}
  if(!box.isConnected||!dlg.open)return mine.getTracks().forEach(t=>t.stop())
  stream=mine;video.srcObject=mine;await video.play().catch(()=>{});say.textContent='';box.classList.add('live')
  let native=null
  try{if('BarcodeDetector' in window&&(await BarcodeDetector.getSupportedFormats()).includes('ean_13'))native=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']})}catch{}
  if(!native)try{await ViviMais.script('vendor/ean.js',()=>typeof UnyoEAN==='function')}catch{stop();box.classList.remove('live');return box.isConnected&&off('O leitor não carregou. Digite os números abaixo.')}
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});let seen=''
  const look=async()=>{
   if(!box.isConnected||stream!==mine)return mine.getTracks().forEach(t=>t.stop())
   if(video.videoWidth){
    let code=''
    try{
     if(native)code=(await native.detect(video))[0]?.rawValue||''
     else{
      // Só a faixa do meio, onde a moldura está.
      const w=video.videoWidth,h=video.videoHeight,ch=Math.round(h*.42);c.width=Math.min(960,w);c.height=Math.round(ch*c.width/w)
      x.drawImage(video,0,(h-ch)/2,w,ch,0,0,c.width,c.height)
      const px=x.getImageData(0,0,c.width,c.height).data,g=new Uint8ClampedArray(c.width*c.height);for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=(px[i]*3+px[i+1]*6+px[i+2])/10
      code=UnyoEAN(g,c.width,c.height)
     }
    }catch{}
    // Duas leituras iguais seguidas antes de aceitar.
    if(valid(code)){if(code===seen){box.classList.add('got');navigator.vibrate?.(30);stop();return find(code)}seen=code}
   }
   setTimeout(look,native?120:180)
  }
  look()
 }
 const num=v=>{const n=Number(v);return isFinite(n)&&n>=0?n:null}
 function read(p){
  const n=p.nutriments||{},kj=num(n['energy-kj_100g']??n.energy_100g),kcal=num(n['energy-kcal_100g'])??(kj==null?null:kj/4.184),size=num(p.serving_quantity)
  return {name:String(p.product_name_pt||p.product_name||'').trim().slice(0,90),brand:String(p.brands||'').split(',')[0].trim().slice(0,40),drink:/\d\s*(?:ml|cl|l)\b/i.test(p.quantity||p.serving_size||''),
   kcal:kcal!=null&&kcal<=950?kcal:null,protein:num(n.proteins_100g),carbs:num(n.carbohydrates_100g),fat:num(n.fat_100g),portion:size>0&&size<=1000?size:null}
 }
 async function find(code){
  stop()
  let p=store.get()[code]
  if(!p){
   ViviAI.sheet('Buscando o produto','<div class="viviWait" role="status">'+face(0,76)+'<p>Procurando a embalagem '+code+'.</p></div>')
   const anchor=dlg.querySelector('.viviWait')
   try{
    const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,product_name_pt,brands,quantity,serving_size,serving_quantity,nutriments',{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer'})
    const j=r.status===404?{status:0}:await r.json();if(r.status!==404&&!r.ok)throw r.status
    if(j.status&&j.product){p=read(j.product);if(!p.name&&!p.brand)p=null;else store.put(code,p)}
   }catch{
    if(!anchor.isConnected||!dlg.open)return
    return ViviAI.sheet('Não deu para buscar',line(navigator.onLine===false?'Você está sem internet. Tente de novo quando voltar.':'A base de produtos não respondeu agora.')+btn('scan',date,'Tentar de novo','primary wide')+btn('meal',date?date+'|':'','Registrar à mão','soft wide'))
   }
   if(!anchor.isConnected||!dlg.open)return
  }
  if(!p)return ViviAI.sheet('Ainda não está na base',line('Nenhum voluntário cadastrou esta embalagem. Fotografe a tabela nutricional e a Vivi lê os números.')+btn('carePhoto','comida'+(date?'|'+date:''),icon('camera',18)+'Foto da tabela','primary wide')+btn('meal',date?date+'|':'','Registrar à mão','soft wide'))
  product(p)
 }
 function product(p){
  const unit=p.drink?'ml':'g',show=Food.numbers(),start=p.portion||100,title=[p.name,p.brand&&!Desk.plain(p.name).includes(Desk.plain(p.brand))?p.brand:''].filter(Boolean).join(' · ')
  ViviAI.sheet('Quanto você comeu?','<div class="viviHero scanHero"><small>'+esc(p.brand||'Produto')+'</small><strong>'+esc(p.name||p.brand)+'</strong><p class="scanSum"></p></div><div class="scanMacros"></div>'+
   '<div class="liveStep wide"><small>Quantidade</small><div><button type="button" data-n="-1" aria-label="Diminuir">−</button><b><input type="text" inputmode="decimal" maxlength="5" aria-label="Quantidade em '+unit+'" value="'+localNum(start)+'"><small>'+unit+'</small></b><button type="button" data-n="1" aria-label="Aumentar">+</button></div></div>'+
   '<div class="carePick scanPick">'+[...new Set([p.portion,50,100,200].filter(Boolean))].slice(0,4).map(n=>'<button type="button" data-set="'+n+'">'+(n===p.portion?'1 porção':localNum(n)+' '+unit)+'</button>').join('')+'</div>'+
   '<button type="button" class="primary wide" id="scanUse">Levar para a refeição</button><p class="careFoot">Dados do Open Food Facts, cadastrados por voluntários. Confira com a embalagem.</p>')
  const input=dlg.querySelector('.liveStep input'),amount=()=>Math.min(3000,Math.max(0,parseFloat(input.value.replace(',','.'))||0)),part=k=>p[k]==null?0:Math.round(p[k]*amount()/100)
  const draw=()=>{
   dlg.querySelector('.scanSum').textContent=!show?'Sem números, como você pediu':p.kcal==null?'Calorias não informadas na base':localNum(part('kcal'))+' kcal'
   dlg.querySelector('.scanMacros').innerHTML=show&&Food.MACROS.some(([k])=>p[k]!=null)?'<div class="vMacros">'+Food.MACROS.map(([k,n])=>'<div><b>'+localNum(part(k))+'<small> g</small></b>'+n+'</div>').join('')+'</div>':''
   dlg.querySelectorAll('[data-set]').forEach(b=>b.classList.toggle('on',+b.dataset.set===amount()))
  }
  input.oninput=draw
  dlg.querySelector('.liveStep').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const s=amount()>=50?10:5;input.value=localNum(Math.max(5,amount()+b.dataset.n*s));draw()}
  dlg.querySelector('.scanPick').onclick=e=>{const b=e.target.closest('[data-set]');if(b){input.value=localNum(+b.dataset.set);draw()}}
  dlg.querySelector('#scanUse').onclick=()=>{
   const n=amount();if(!n)return warn('Informe a quantidade.')
   Care.mealDraft={type:Food.guess(),text:(title+', '+localNum(n)+' '+unit).slice(0,200),...(show?{kcal:part('kcal')||undefined,protein:part('protein'),carbs:part('carbs'),fat:part('fat'),expanded:true}:{}),...(date?{date}:{})}
   Desk.run('meal',date?date+'|':'')
  }
  draw()
 }
})()
