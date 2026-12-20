// Abertura da Unyo (6,4 s): Juno pisca, a equipe se espalha, volta para o centro e vira a assinatura.
// Uso: Splash.play({full:true}) devolve uma Promise que resolve quando termina. Toque para pular.
const Splash=(()=>{
 const base=document.currentScript?.src?new URL('.',document.currentScript.src).href:'./'
 const css=`.splash{position:fixed;inset:0;z-index:9999;background:#f9f8f4;overflow:hidden;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.splash .s-f{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;will-change:transform,opacity}
.splash .s-f svg{width:100%;height:100%;display:block}
.splash .s-juno{width:160px;height:160px;margin:-80px 0 0 -80px;z-index:3}
.splash .s-ring{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;border:3px solid #e6e0f5;opacity:0}
.splash .s-word{position:absolute;left:50%;top:50%;height:58px;margin:-34px 0 0 -10px;opacity:0}
.splash .s-tag{position:absolute;left:50%;top:50%;margin-top:42px;transform:translateX(-50%);font:500 15px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#2c2c33;white-space:nowrap;opacity:0;letter-spacing:-.01em}
.splash .s-eye{transform-box:fill-box;transform-origin:center}`
 // [rosto, x, y, escala, giro] das peças que se espalham (posições relativas à tela)
 const burst=[[2,-.30,.30,.9,-20],[3,-.18,-.22,.8,8],[0,.05,-.42,.8,-30],[1,.15,-.08,.75,-25],[3,.28,-.15,.8,10],[0,.34,.02,.75,-5],[5,-.02,.10,.75,20],[2,.18,.07,.8,-8],[4,.25,.22,.8,6],[5,.42,.12,.7,12],[6,-.36,-.06,.75,-8]]
 let styled=false
 function face(i){const s=document.createElement('div');s.className='s-f';s.innerHTML=faces[i];s.querySelectorAll('rect[fill="#161619"]').forEach(r=>r.classList.add('s-eye'));return s}
 function blink(el,at){el.querySelectorAll('.s-eye').forEach(r=>r.animate([{transform:'scaleY(1)'},{transform:'scaleY(.14)',offset:.5},{transform:'scaleY(1)'}],{duration:240,delay:at,easing:'ease-in-out'}))}
 function play({full=true}={}){
  if(!styled){const st=document.createElement('style');st.textContent=css;document.head.append(st);styled=true}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const root=document.createElement('div');root.className='splash';root.setAttribute('role','img');root.setAttribute('aria-label','Unyo. Sua vida, uma equipe.')
  document.body.append(root)
  const vw=innerWidth,vh=innerHeight,short=Math.min(vw,vh)
  const juno=face(6);juno.classList.add('s-juno');root.append(juno)
  const ring=document.createElement('div');ring.className='s-ring';root.append(ring)
  const word=document.createElement('img');word.className='s-word';word.src=base+'logo.svg';word.alt='';root.append(word)
  const tag=document.createElement('div');tag.className='s-tag';tag.textContent='Sua vida, uma equipe.';root.append(tag)
  const ease='cubic-bezier(.22,1,.36,1)',opt=(d,delay=0,e=ease)=>({duration:d,delay,easing:e,fill:'both'})
  // Posição final: símbolo à esquerda da palavra.
  const wordW=58*4821/1810,gap=12,sym=58,total=sym+gap+wordW,left=-total/2
  const symX=left+sym/2,wordX=left+sym+gap
  word.style.marginLeft=wordX+'px'
  let T=full&&!reduce?6400:1100,anims=[]
  const A=(el,k,o)=>{const a=el.animate(k,o);anims.push(a);return a}
  if(full&&!reduce){
   blink(juno,450)
   // 0,9 s: Juno encolhe e a equipe se espalha
   A(juno,[{transform:'scale(1)'},{transform:'scale(1)',offset:.3},{transform:'scale(.55)'}],opt(1500,0))
   const pieces=burst.map(([i,x,y,s,r],n)=>{
    const el=face(i);el.style.opacity=0;root.append(el)
    const dx=x*vw,dy=y*vh*.9,sc=s*short/420
    A(el,[{transform:'translate(0,0) scale(.2) rotate(0deg)',opacity:0},{transform:`translate(${dx}px,${dy}px) scale(${sc}) rotate(${r}deg)`,opacity:1}],opt(700,900+n*35))
    A(el,[{transform:`translate(${dx}px,${dy}px) scale(${sc}) rotate(${r}deg)`},{transform:`translate(${dx*.92}px,${dy*.92-8}px) scale(${sc}) rotate(${r+6}deg)`}],{duration:900,delay:1600+n*35,easing:'ease-in-out',fill:'forwards'})
    // 2,6 s: todos voltam para o centro
    A(el,[{transform:`translate(${dx*.92}px,${dy*.92-8}px) scale(${sc}) rotate(${r+6}deg)`,opacity:1},{transform:'translate(0,0) scale(.3) rotate(0deg)',opacity:0}],{duration:650,delay:2550+n*20,easing:'cubic-bezier(.55,0,.8,.4)',fill:'forwards'})
    blink(el,1700+((n*137)%600))
    return el
   })
   // 3,1 s: anel e Juno em destaque
   A(juno,[{transform:'scale(.55)'},{transform:'scale(.82)',offset:.6},{transform:'scale(.75)'}],opt(700,2950))
   A(ring,[{transform:'scale(.6)',opacity:0},{transform:'scale(1)',opacity:1,offset:.5},{transform:'scale(1.25)',opacity:0}],opt(900,3000,'ease-out'))
   blink(juno,3450)
   // 3,9 s: Juno vai para a esquerda e a assinatura aparece
   A(juno,[{transform:'translate(0,0) scale(.75)'},{transform:`translate(${symX}px,-4px) scale(${sym/160})`}],opt(650,3900))
   A(word,[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}],opt(500,4150))
   A(tag,[{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)'}],opt(450,4500))
   blink(juno,5300)
  }else{
   juno.style.transform=`translate(${symX}px,-4px) scale(${sym/160})`;word.style.opacity=1;tag.style.opacity=1
   if(!reduce)A(root,[{opacity:0},{opacity:1}],opt(250,0)),blink(juno,500)
  }
  return new Promise(done=>{
   let ended=false
   const finish=()=>{if(ended)return;ended=true;clearTimeout(timer);root.animate([{opacity:1},{opacity:0}],{duration:reduce?120:350,easing:'ease-out',fill:'forwards'}).onfinish=()=>{anims.forEach(a=>a.cancel());root.remove();done()}}
   const timer=setTimeout(finish,T)
   root.addEventListener('click',finish)
  })
 }
 return {play}
})()
