const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})
canvas.width=720;canvas.height=1280
const pi=Math.PI, tau=2*pi, {sin,cos,exp,sqrt,abs,max,min,pow}=Math
const [mint,blue,orange,lilac,rose,gold,ink]=palette, paper='#f7f6f1',white='#fff',navy='#121e41'
const names=['Vivi','Nico','Lume','Zuri','Pipa','Sol','Juno']
const faces=paths.map(p=>new Path2D(p+'Z'))
let t=0
const clamp=x=>max(0,min(1,x)),lerp=(x,y,v)=>x+(y-x)*v
const u=(a,b)=>clamp((t-a)/(b-a)), out=(a,b)=>1-(1-u(a,b))**4
const ease=v=>v*v*(3-2*v),e=(a,b)=>ease(u(a,b)),easeIO=(a,b)=>{let v=u(a,b);return v<.5?8*v**4:1-8*(1-v)**4}
const pulse=(a,w)=>exp(-(((t-a)/w)**2)),pop=(a,b)=>{let v=1-u(a,b);return 1+1.6*v*v-2.6*v*v*v}
const beat=()=>.5+.5*cos(t*4*pi)
function layer(x,y,s,r,fn,opacity=1){
 if(s<=0||opacity<=0)return
 c.save();c.globalAlpha*=min(1,opacity);c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()
}
function path(p,col,w=0){
 if(typeof p==='string')p=new Path2D(p)
 if(!w){c.fillStyle=col;c.fill(p)}
 else {c.strokeStyle=col;c.lineWidth=w;c.stroke(p)}
}
function round(x,y,w,h,r,col){if(w<=0||h<=0)return;let p=new Path2D;p.roundRect(x-w/2,y-h/2,w,h,r);path(p,col)}
function dot(x,y,r,col){if(r>0){let p=new Path2D;p.arc(x,y,r,0,tau);path(p,col)}}
function arc(x,y,r,start,end,color,width){
 if(end<=start)return
 const p=new Path2D;p.arc(x,y,r,start,end);path(p,color,width)
}
function bg(col){c.fillStyle=col;c.fillRect(-1100,-1850,2200,3700)}
function font(sz,b=700,spacing=-.055){c.font=b+' '+sz+'px "OpenAI Sans",Arial,sans-serif';c.letterSpacing=sz*spacing+'px';c.textAlign='left';c.textBaseline='alphabetic'}
function width(s){return c.measureText(s).width}
function txt(str,x,y,size,col=ink,b=700,sp=-.055,align=.5){font(size,b,sp);c.fillStyle=col;c.fillText(str,x-width(str)*align,y+size*.34)}
function kinetic(str,x,y,size,start,dur,col=ink,sp=-.065,b=700){
 font(size,b,sp)
 const total=width(str)
 for(let k=0;k<str.length;k++){
  let a=start+k*dur*.55/str.length, v=out(a,a+dur*.48)
  if(!v)continue
  let offset=width(str.slice(0,k+1))-width(str[k])
  layer(x-total/2+offset,y+(1-v)*size*.68-size*.034*pulse(a+dur*.28,dur*.09),1,(1-v)*.14,()=>{
   c.fillStyle=col;c.fillText(str[k],0,size*.34)
  },v)
 }
}
function actor(i,x,y,size,rot=0,gx=0,gy=0,blink=0,squash=1){
 const ph=i*1.39+t*3.85
 layer(x,y,size/100,rot+.049*sin(ph),()=>{
  let stretch=squash*(1+.018*sin(1.6*ph))
  c.scale(stretch,1/stretch)
  c.translate(-50,-50)
  path(faces[i],palette[i])
  const [ax,ay]=centers[i]
  c.translate(ax+gx,ay+gy)
  round(0,0,48,26,13,white)
  let h=14-12*clamp(blink+Math.pow(max(0,cos(3.6*t+.93*i)),105))
  for(let s of [-1,1])round(s*8.5+gx*.44,gy*.44,7,h,4,ink)
 })
}
function spark(x,y,r,col,angle=0){
 layer(x,y,r/100,angle,()=>path('M0 -100 Q10 -11 92 0Q10 12 0 100Q-9 12 -92 0Q-10 -11 0 -100Z',col))
}
function shine(x,y,r,start,col=ink){let v=u(start,start+.75);spark(x,y,r*sin(pi*v)**2,col,v*1.6)}
function rays(x,y,at,col,dir=0){
 const v=out(at,at+.55)
 if(v===0||v===1)return
 for(let a of [-.56,0,.56])layer(x,y,1,dir+a,()=>round(60+v*63,0,(1-v)*110,10,6,col))
}
function dots(x,y,col){
 for(let j=-1;j<2;j++)dot(x+j*43,y-9*sin(14*t-j*1.4),13,col)
}
// Junto • Sua equipe pessoal
const black='#0c0d12',fog='#f2f3f7',vio='#7242ed',lav='#bca6ff',acid='#ccf7da',gray='#545866',charcoal='#242331'
const L=(v,a,b)=>clamp((v-a)/(b-a))
const flow=(a,b)=>{let v=u(a,b);return v*v*v*(10+v*(6*v-15))}
const z=(a,b)=>1-(1-u(a,b))**3
function gradient(x,y,X,Y,colors){
 let g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function glow(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 round(x,y,r*2,r*2,2,g)
}
function dark(){
 bg(black)
 glow(380*cos(t*.7),-810+140*sin(t*.89),1040,'#522c9e58')
 glow(-275*sin(t*.8),942,900,'#4647ae36')
}
function plate(x,y,w,h,r,col,border,line=2){
 const p=new Path2D;p.roundRect(x-w/2,y-h/2,w,h,r);if(col)path(p,col);if(border)path(p,border,line)
}
function line(x,y,X,Y,color,size=2){
 const p=new Path2D;p.moveTo(x,y);p.lineTo(X,Y);path(p,color,size)
}
function tag(s,x,y,w,col=ink,bgcol=white){
 round(x,y,w,79,40,bgcol);txt(s,x,y,37,col,550,-.025)
}
function logo(x,y,scale,col=white){
 layer(x,y,scale,0,()=>{
  txt('unyo.',-135,-4,106,col,700,-.079)
  line(24,-33,24,39,col+'70',2)
  txt('Business',166,5,62,col,500,-.05)
 })
}
function beams(x,y,scale,angle,col){
 layer(x,y,scale,angle,()=>{
  for(let j=0;j<27;j++){
   const phase=t*.82+j*.048
   const yy=14*j
   let p=new Path2D;p.moveTo(-1400,yy+90*sin(phase))
   p.bezierCurveTo(-200,660*cos(phase)-yy*.3,128,-362-yy*.81,1600,yy+544*sin(phase))
   path(p,col,1.6)
  }
 })
}
const people=['Ana','Bia','Caio'],dept=['Comercial','Operações','Financeiro'],accent=['#7542f0','#007d73','#235ade']
function initials(k,x,y,r,darkBG=false){
 dot(x,y,r+7,darkBG?'#313044':'#fff')
 dot(x,y,r,accent[k])
 txt(people[k][0],x,y-1,r*.93,white,550,-.05)
}
function family(k,x,y,sc,theta,lit=true){
 layer(x,y,sc,0,()=>{
  for(let j=0;j<2;j++){
   arc(0,0,178+j*40,0,tau,lit?'#ffffff4a':'#9387b844',2)
  }
  initials(k,0,0,85,lit)
  for(let j=0;j<7;j++){
   let a=theta+j*tau/7,r=198+5*sin(t*2.8+j)
   let xx=r*cos(a),yy=r*sin(a)
   if(j===6&&lit)dot(xx,yy,54,'#4d4a64')
   actor(j,xx,yy,115,.07*cos(j+t),-2*cos(a),-2*sin(a))
  }
 })
}
// Motion graphics in 16:9. The pointer and the moving faces anchor the cuts.
const pale=['#d7f9eb','#deebff','#ffe4d1','#eee6ff','#ffe3ef','#fff0c4','#f0eff4']
const deep=['#00745c','#1a51df','#b1390c','#6936d4','#c52363','#9a5900',ink]
const order=[0,1,2,6,4,5,3],canvasBg='#fafaf8'
const iconPaths=[
'M3 10L12 3L21 10V21H15V14H9V21H3Z',
'M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8M2 21v-2q0-5 7-5t7 5v2M16 4q7 4 0 7M18 15q4 1 4 6',
'M21 11a9 8 0 0 1-12 8L3 21l1-6a9 8 0 1 1 17-4Z',
'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15l3 3 5-5',
'M3 6l5 5 4-8 4 8 5-5-2 12H5ZM6 21H18',
'M5 19L19 5M6 5H19V18','M5 12H19M12 5L19 12L12 19','M5 12H19M12 5V19',
'M9 6a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
'M3 10H7L12 5V19L7 14H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
'M4 12L10 18L20 6','M12 20V4M4 12L12 4L20 12','M4 7H20M4 12H20M4 17H20'
].map(a=>new Path2D(a))
function icon(i,x,y,size,color=ink,l=1.85){layer(x,y,size/24,0,()=>{c.translate(-12,-12);path(iconPaths[i],color,l)})}
function clip(x,y,w,h,r,fn){c.save();let p=new Path2D();p.roundRect(x-w/2,y-h/2,w,h,r);c.clip(p);fn();c.restore()}
function shade(fn,amount=1){c.save();c.shadowColor='rgba(24,20,38,'+.12*amount+')';c.shadowOffsetY=14;c.shadowBlur=45;fn();c.restore()}
function pointer(x,y,a,sc=1,col=ink){
 let p=pulse(a,.088)
 layer(x,y,sc*(1-.19*p),-.12+.07*p,()=>{
  let cur='M0 1L6 67Q7 73 12 68L24 52L35 78Q36 81 39 80L50 75Q53 74 51 71L39 45L61 43Q65 43 62 40L3 -1Q0 -3 0 1Z'
  path(cur,white,8);path(cur,col)
 })
 let v=out(a,a+.46);if(v>0&&v<1)layer(x,y,sc,0,()=>arc(0,0,23+55*v,0,tau,col,5),1-v)
}
function serif(str,x,y,sz,col=ink,ital=false,spacing=-.055,anchor=.5){
 c.font=(ital?'italic ':'')+'400 '+sz+'px "Liberation Serif",serif';c.letterSpacing=sz*spacing+'px'
 c.fillStyle=col;c.fillText(str,x-width(str)*anchor,y+sz*.302)
}
function words(str,x,y,sz,start,col=ink,italic=false,dur=.88,anchor=.5){
 serif('',0,0,sz,col,italic)
 let off=x-width(str)*anchor
 clip(x+(0.5-anchor)*width(str),y,1950,sz*1.35,0,()=>{
  let j=0
  for(const word of str.split(' ')){
   let a=start+j*dur*.52/str.length,p=out(a,a+.6*dur)
   let xx=off+width(str.slice(0,j))
   layer(xx,y+(1-p)*sz*.84,1,0,()=>serif(word,0,0,sz,col,italic,-.055,0),p)
   j+=word.length+1
  }
 })
}
function typing(str,x,y,sz,at,dur,col=ink,align=.5,weight=500){
 font(sz,weight,-.042)
 const k=clamp(u(at,at+dur)),part=str.slice(0,Math.floor(k*str.length))
 let left=x-align*width(str)
 c.fillStyle=col;c.fillText(part,left,y+sz*.34)
 if(t>at-.06&&t<at+dur+.29)round(left+width(part)+4,y,4,sz*.98,2,col)
}
function bubble(msg,x,y,sz,at,col=ink,fill=white,typed=false,align=0){
 font(sz,500,-.042)
 let w=width(msg)+sz*1.7,h=sz*2.15,off=(.5-align)*w
 let v=out(at,at+.41)
 layer(x,y+42*(1-v),.8+v*.2,0,()=>{
  round(off,0,w,h,.42*h,fill)
  if(typed)typing(msg,off,0,sz,at+.1,.64,col)
  else txt(msg,off,0,sz,col,500,-.042)
 },v)
}
function dock(x,y,selected,at=0,f=1){
 layer(x,y,f,0,()=>{
  plate(0,0,660,106,56,white,'#e8e7e6')
  order.forEach((i,k)=>{
   let v=pop(at+.046*k,at+.046*k+.42)
   let h=selected===i?1:0
   if(h)dot((k-3)*91,0,44,pale[i])
   actor(i,(k-3)*91,-h*9+3*sin(t*3+k),v*(57+23*h),.07*sin(k+t*2),3*sin(t*1.4),-2)
  })
 })
}
function voicewave(x,y,at,dur,col,w=320,qty=39){
 let a=t-at
 for(let i=0;i<qty;i++){
  let p=i/(qty-1),k=clamp((a+(p-.5)*.36)/dur)
  let h=6+(26+29*(1+sin(i*2.2+t*15))*.5)*sin(pi*p)**.45*(.22+.78*sin(17*k+5*p)**2)*sin(k*pi)**.2
  round(x+(p-.5)*w,y,w/qty*.57,h,w/qty*.29,col)
 }
}
function prop(i,at){
 const v=out(at-.1,at+.84),r=t-at,q=palette[i]
 if(i===0){
  // A walking route curls around Vivi.
  let p=new Path2D('M-430 239C-245 468 511 97 320 -231C192 -449 -513 -149 -334 128C-240 247 277 202 357 -32')
  c.save();c.setLineDash([14,24]);c.lineDashOffset=-62*t;path(p,q,6);c.restore()
  layer(237,-209,1.1*pop(at+.24,at+.79),.08*sin(t*4),()=>{
   path('M0 74 Q-64 8 -64 -19 A64 64 0 0 1 64 -19Q64 11 0 74',q)
   dot(0,-19,23,white)
  })
  for(let j=0;j<3;j++)arc(-222,204,49+22*j,1.09,2.95,white,12)
 }
 if(i===1){
  for(let k=0;k<6;k++){
   const x=(k-2.5)*121,h=(144+k*73)*out(at+k*.051,at+k*.051+.87)+22*cos(k+4*t)
   round(x,253-h/2,89,h,30,k===5?'#99c2ff':white)
  }
  for(let k=0;k<3;k++){
   let a=k*2.35+.6*r-.22
   layer(340*cos(a),300*sin(a)-16,.89+.15*sin(t*2+k),.34*cos(a*2),()=>{
    dot(0,0,66,q);arc(0,0,52,0,tau,'#9ac1ff',3);txt('R$',0,0,47,white,600,-.066)
   })
  }
 }
 if(i===2){
  dot(0,0,321,white);arc(0,0,291,-pi/2,-pi/2+tau*v*.72,q,13)
  for(let j=0;j<60;j++)layer(0,0,1,j*tau/60,()=>round(0,-257,5,j%5?11:28,4,j%5?'#e5c7b3':ink))
  let w=-pi/2+tau*.72*v
  dot(291*cos(w),291*sin(w),25,q)
  layer(274,-230,1+.07*sin(t*3),.17,()=>{round(0,0,203,105,45,ink);txt('25:00',0,-1,54,white,550,-.03)})
 }
 if(i===5){
  layer(0,0,1,.86*r,()=>{
   dot(0,0,312,ink)
   for(let j=0;j<16;j++)arc(0,0,165+j*8,0,tau,'#ffffff28',1.55)
   for(let j=0;j<2;j++)for(let k=0;k<11;k++)arc(0,0,179+k*12,j*pi+.19*k/11,j*pi+.28+.35*k/11,'#ffffff48',6)
  })
  for(let j=0;j<2;j++)layer((j?1:-1)*322, (j?-1:1)*(231+16*sin(t*6+j)),1,.16*sin(5*t+j),()=>{
   dot(0,0,31,q);round(21,-52,20,110,9,q);round(52,-101,81,27,10,q)
  })
 }
 if(i===4){
  for(let j=0;j<3;j++)layer((j-1)*86,22*sin(t*2.7+j),1,(j-1)*.33-.04,()=>{
   plate(0,0,434,505,41,j==1?white:'#fff7fb','#f6b3d2',3)
   for(let k=0;k<5;k++)round(0,k*60-53,355,5,4,'#f9abc6')
  })
  layer(278,-218,pop(at+.15,at+.57),.22+.08*sin(3*t),()=>{round(0,0,189,135,39,q);serif('Aa',0,-1,94,white,true)})
  layer(-267,209,1,-.36+.07*sin(2*t),()=>{round(0,0,163,120,39,white);icon(10,0,0,87,q,3.4)})
 }
}
const scripts=[
['Dia cheio.','E você?','Saúde e bem-estar','Como você está se sentindo?','Vamos começar com algo leve.','Só tenho 15 minutos.','Que tal uma caminhada','perto de casa?','Um passo por vez.','Cuidar de você','também é prioridade.'],
['Cadê meu','dinheiro?','Finanças','Vamos olhar os números','juntos?','Quero juntar R$ 600.','Que tal separar R$ 150','por mês, por 4 meses?','Minha reserva','Seu dinheiro,','seus planos.'],
['Tudo pra','ontem?','Produtividade','Vamos tirar uma coisa','da frente?','Tenho mil pendências.','Escolha uma tarefa.','Vamos focar por 25 min?','Uma coisa por vez.','Menos distrações.','Mais realizações.'],
['Uma ideia.','E agora?','Negócios · Premium','Qual ideia você quer','testar?','Quero abrir um café.','Antes de alugar o ponto,','teste um café da manhã.','Teste de sábado','Da primeira ideia','ao próximo negócio.'],
['Deu branco','na prova?','Estudos','O que desperta sua','curiosidade hoje?','Quero praticar inglês.','Vamos começar com','uma frase por dia?','Cartão de estudo','Aprender','do seu jeito.'],
['Só mais','uma tarefa?','Lazer','Bora abrir espaço','pra diversão?','Quero uma pausa.','Que tal ouvir um disco','que você nunca ouviu?','Minha pausa','A vida também','precisa de uma pausa.'],
['Tudo ao','mesmo tempo?','Coordenação','Sou Juno. Conte seu objetivo','e eu reúno a equipe.','Quero viajar em julho.','Vou reunir a equipe','pra montar seu plano.','Plano de viagem','Uma equipe inteira','ao seu lado.']]
function fitText(str,size){font(size,550,-.035);return min(size,size*870/width(str))}
function free(i,at){
 if(i===6){
  arc(0,0,352,0,tau,'#b6a5e9',3)
  for(let j=0;j<6;j++){let a=t*.44+tau*j/6;actor(j,352*cos(a),352*sin(a),155*pop(at+j*.085,at+.54+j*.085),a*.02, -3*cos(a),-3*sin(a))}
 }else if(i===3){
  for(let j=0;j<4;j++){
   let x=(j-1.5)*164,h=155+j*124+35*sin(t*3+j)
   round(x,281-h/2,138,h,29,white)
  }
  layer(0,0,1+.05*sin(t*3),0,()=>{path('M-362 35L-186 -171L-23 -111L274 -371M131 -371H274V-224',lilac,24)})
 }else prop(i,at)
}
function story(i,d,q,light){
 let k=flow(6.12,6.92),h=flow(10.72,11.39)
 bg(light)
 layer(0,-k*930,1,0,()=>{
 kinetic(names[i],0,-606,201,2.06,.85)
 txt(d[2],0,-431,59,ink,500,-.035)
 },1-k)
 layer(0,1-493*k,.91-.17*k,0,()=>{
  layer(0,0,1,0,()=>free(i,2.13),1-k)
  actor(i,0,17*sin(t*3.7+i),450-67*k,.14*sin(2.3*t),3*sin(t*3),3*k,0,1+.027*sin(13*t))
  shine(-258,-183,67,3.33,ink);shine(248,212,58,4.74,white)
 })
 layer(0,559+340*k,1,0,()=>{
  voicewave(0,-71,2.4,3.95,ink,245)
  for(let j=0;j<2;j++)txt(d[3+j],0,49+78*j,fitText(d[3+j],63),ink,500,-.036)
 },1-k)
 if(k>0){
  bubble(d[5],448,-71,fitText(d[5],64),6.84,white,ink,true,1)
  if(t<8.3)layer(-330,174,1,0,()=>dots(0,0,q),e(7.72,7.98))
  layer(-12,208,out(8.16,8.67),0,()=>{
   round(0,0,894,328,66,white)
   actor(i,-355,-93,94,-.1,3)
   txt(names[i],-286,-91,51,ink,640,-.035,0)
   for(let j=0;j<2;j++)txt(d[6+j],-374,13+j*78,fitText(d[6+j],61)*.96,ink,500,-.04,0)
  })
  let m=pop(9.28,9.86)
  layer(0,561,m,0,()=>{round(0,0,658,135,68,ink);txt(i==6?'Ver meu plano':'Adicionar à rotina',0,0,54,white,550,-.04)})
  let v=flow(9.8,10.65)
  layer(400-v*205,780-v*191,1,0,()=>pointer(0,0,10.72,1.18),v)
 }
 if(h)dot(0,545,1690*h,i==6?'#30234c':q)
}
function result(i,d,q,light){
 let a=out(11.19,12.17),b=flow(11.65,13.86),r=t-11
 bg(i==6?'#30234c':q)
 let fg=[0,2,5].includes(i)?ink:white
 kinetic(d[8],0,-595,fitText(d[8],107),11.24,.74,fg)
 layer(0,30,1,0,()=>{
 if(i==6||i==3){
  let steps=i===6?['Escolher o destino','Estimar os gastos','Reservar a data']:['Convidar 10 pessoas','Testar dois cafés','Ouvir os clientes']
  for(let j=0;j<3;j++){
   let v=out(11.55+j*.71,12.15+j*.71)
   layer(735*(1-v),-280+271*j,1,0,()=>{
    round(0,0,881,226,55,white)
    if(i===6)actor([5,1,2][j],-321,0,161,-.11,2)
    else {dot(-330,0,62,light);txt('0'+(j+1),-330,0,48,ink)}
    txt(steps[j],-198,0,54,ink,550,-.048,0)
   },v)
  }
 }else if(i===0){
  for(let j=0;j<22;j++){let v=j/21;dot(286*sin(6*v-3),340-682*v,11,v<b?ink:'#ffffff78')}
  actor(0,286*sin(6*b-3),340-682*b,0)
  dot(286*sin(6*b-3),340-682*b,107,white);actor(i,286*sin(6*b-3),340-682*b,188,.16*sin(t*9),1,-3)
  layer(0,0,1,0,()=>{round(0,0,404,163,84,white);txt('15 min',0,0,87,ink)},a)
 }else if(i===1){
  let v=out(11.7,14.35)
  txt('R$ '+Math.round(600*b),0,-268,177,white)
  for(let j=0;j<4;j++){let h=112*(j+1)*out(11.64+j*.58,12.4+j*.58)
   round((j-1.5)*206,367-h/2,173,h,34,white)
   txt('Mês '+(j+1),(j-1.5)*206,433,40,white,500)
  }
 }else if(i===2){
  dot(0,0,392,ink);arc(0,0,355,-pi/2,-pi/2+tau*(1-b),white,21)
  let s=Math.round(1500*(1-b))
  txt(String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),0,0,162,white)
  txt('Foco',0,-167,61,white,450)
 }else if(i===4){
  let rot=cos(pi*flow(12.78,13.46))
  round(0,0,853*abs(rot),692,48,white)
  c.scale(abs(rot),1)
  txt(rot>0?'Inglês':'Português',0,-178,51,ink,500)
  serif(rot>0?'Take your time.':'Sem pressa.',0,7,118,ink,true)
  icon(9,0,202,82,rose)
 }else{
  layer(0,-46,1,t*1.6,()=>{
   dot(0,0,376,ink)
   for(let j=0;j<19;j++)arc(0,0,166+10*j,0,tau,'#ffffff35',2)
   dot(0,0,155,white);actor(5,0,0,254)
  })
  voicewave(0,417,11,4,ink,650,54)
 }
 },a)
 layer(0,631,pop(13.4,14.03),0,()=>{round(0,0,567,114,59,white);icon(10,-213,0,49,ink);txt(i===6?'Plano criado':'Na rotina',39,0,55,ink,580)})
}
function draw([i,sec]){
 t=sec;c.setTransform(2/3,0,0,2/3,360,640);c.lineJoin='round';c.lineCap='round'
 let d=scripts[i],q=palette[i],light=i===6?'#e8e1ff':pale[i]
 if(t<2.23){
  bg(canvasBg)
  let a=flow(1.73,2.23)
  kinetic(d[0],0,-358,fitText(d[0],152),-.12,.83)
  words(d[1],0,-184,fitText(d[1],151),.38,ink,true,.86)
  let x=272*sin(t*3.1+i)*(.34+.66*(1-a))
  actor(i,x,311-74*sin(4*t),331+39*sin(t*4),.27*sin(4*t),2,-4)
  shine(-318,131,60,.4,q);shine(319,360,63,.95,ink)
  dot(0,261,1400*a,light)
 }else if(t<11.37)story(i,d,q,light)
 else if(t<15.24){result(i,d,q,light);dot(0,585,1760*flow(14.72,15.24),light)}
 else{
  bg(light)
  let a=flow(17.36,18.21)
  actor(i,0,-267-47*a+20*sin(3*t),484-185*a,-.12+.1*sin(t*3),2*sin(t*4),3)
  layer(0,991*a,1,0,()=>{
   kinetic(d[9],0,153,fitText(d[9],111),15.26,.74)
   words(d[10],0,307,fitText(d[10],113),15.66,ink,true,.8)
  },1-a)
  layer(0,70+300*(1-a),1,0,()=>{
   txt('unyo.',0,-34,260,ink,700,-.079)
   serif('Sua vida, uma equipe.',0,210,88,ink,true)
  },a)
  shine(268,-477,70,18.18,q)
 }
 return canvas.toDataURL('image/jpeg',.958).split(',')[1]
}
