const marine='#1653d5', sky='#fff0c8'
function wave(y,amp,wavelength,phase,col){
 let p=new Path2D()
 p.moveTo(-130,2260)
 for(let x=-130;x<=1240;x+=5)p.lineTo(x,y+amp*sin(x/wavelength+phase)+amp*.33*sin(x/79+phase*1.1))
 p.lineTo(1240,2260)
 path(p,col)
}
function sea(base){
 wave(base,26,147,t*2.3,'#83dbfa')
 wave(base+90,44,187,-t*2.2,'#3387ff')
 wave(base+214,46,155,t*2.8,marine)
 wave(base+381,53,221,-t*2.44,'#0b379e')
 for(let j=0;j<11;j++){
  let v=.5+.5*sin(t*3.28+3.34*j)
  let x=70+(j*367%932)+21*cos(t*2+j),y=base+106+43*j+15*sin(t*2.9+j)
  if(j%3)dash(x,y,22+58*v,.01,white,4+3*v)
  else spark(x,y,10+v*30,cream)
 }
}
function shoreline(h,diameter,sunset){
 let x=526+sin(t*2)*24,y=h+16*cos(t*3)
 layer(x,y,diameter/640,sin(t*2)*.08,()=>{
  for(let j=0;j<15;j++){
   layer(0,0,1,j*tau/15,()=>round(0,-343-15*sin(t*4+j),16,57+21*cos(t*4+j),9,sunset?'#ff7137':gold))
  }
 })
 actor(5,x,y,diameter,.095*sin(t*2.5),3*sin(t*2.7),-2)
 sea(h+195)
}
function beachCover(){
 t=1.24
 bg(sky)
 mark(540,396,74)
 txt('Partiu',530,636,243,ink,700,-.08)
 serif('praia?',516,863,258,ink,true,-.066)
 spark(907,785,45,ink);spark(134,537,28,ink)
 shoreline(1380,564,false)
}
function screenWipe(a,b,color,x=540,y=2150){dot(x,y,2530*flow(a,b),color)}
function beach(){
 bg(sky)
 layer(0,27*cos(2.6*t),1+.015*sin(t*2),0,()=>{
  kinetic('Partiu',522,575,239,-.23,.72,ink,-.078)
  words('praia?',521,798,254,.17,ink,true,.64)
  spark(903,733,45*(.8+.2*sin(5*t)),ink,t*.39)
  spark(126,511,32*(.7+.3*cos(5*t)),ink,-t*.49)
 })
 shoreline(1367-95*pop(0,.75)+125*(1-out(0,.65))+70*easeIO(1.91,2.42),572,false)
 screenWipe(2.04,2.49,lavender)
}
function dialogBox(lines,at,x,y,w,bgcolor=ink,fg=white,side=1,fs=58){
 let v=pop(at,at+.49),h=lines.length*72+83
 layer(x+side*52*(1-v),y+102*(1-v),v,-.07*(1-v)*side,()=>{
  round(0,0,w,h,62,bgcolor)
  layer(side*(w/2-48),h/2-20,1,0,()=>{c.scale(side,1);path('M-35 10Q-6 50 57 46Q37 30 44 -37Z',bgcolor)})
  lines.forEach((s,j)=>txt(s,-w/2+53,72*(j-(lines.length-1)/2),fs,fg,500,-.043,0))
 },out(at,at+.29))
}
function chatScene(){
 bg(lavender)
 let dy=-106*flow(3,3.46)-149*flow(4.26,4.77)
 layer(0,dy,1,0,()=>{
  layer(536,731+17*sin(4*t),pop(2.32,2.83),0,()=>{
   actor(6,0,-20,421,.03,-3*cos(2*t),3)
   accent(-167,-155,-.65,.78+.06*cos(8*t))
  })
  spark(838,671,42+10*sin(t*4),ink,t*.46)
  dialogBox(['Juno, quero ir à praia!'],2.51,589,1111,693)
  dialogBox(['Preciso juntar R$ 1.200','em 4 meses.'],3.15,541,1350,794)
  dialogBox(['Vamos fazer um plano?'],4.48,475,1637,758,white,ink,-1,56)
 })
 screenWipe(5.63,6.07,mild[1],540,-215)
}
function financeScene(){
 bg(mild[1])
 layer(534,438+14*sin(4*t),pop(5.96,6.51),0,()=>{
  actor(1,-2,0,345,.09,2*sin(4*t),2)
  layer(208,61,1,.15,()=>{round(0,0,196,90,45,white);txt('Nico',0,-2,54,ink,600)})
 })
 kinetic('R$ 300',519,761,210,6.06,.66,ink,-.08)
 words('por mês.',521,944,140,6.38,ink,true,.68)
 for(let k=0;k<4;k++){
  let at=6.96+.45*k, v=out(at,at+.54)
  let h=(86+71*k)*v, x=209+k*204
  round(x,1455-h/2,182,h,34,blue)
  layer(x,1396-h,v,0,()=>txt('R$ '+(k===3?'1.200':(k+1)*300),0,0,42,ink,650,-.05))
  layer(x,1508,out(6.75+.07*k,7.17+.07*k),0,()=>txt('Mês '+(k+1),0,0,37,ink,500,-.029))
 }
 shine(928,1006,58,8.54,blue)
 screenWipe(9.29,9.81,mild[2])
}
function reminder(){
 bg(mild[2])
 kinetic('Que tal no',522,470,159,9.63,.69,ink,-.075)
 words('dia 5?',510,665,202,9.9,ink,true,.75)
 layer(518,998+10*sin(t*3),pop(10.27,10.78),-.05+.043*sin(t*3),()=>{
  round(0,0,852,269,73,white)
  round(-278,0,186,186,42,mild[2])
  round(-278,-51,109,17,6,orange)
  txt('5',-280,15,100,ink,650)
  txt('Guardar R$ 300',-141,-29,63,ink,640,-.05,0)
  txt('Todo mês',-138,49,46,'#5a5751',500,-.026,0)
 })
 layer(483,1387+14*sin(3*t),pop(10.92,11.45),0,()=>{
  actor(2,0,-9,478,-.15,-2,-3)
  layer(247,58,1,.156,()=>{round(0,0,213,90,45,white);txt('Lume',0,-2,54,ink,600)})
 })
 shine(853,1243,54,11.46)
 rays(167,1273,11.17,ink,3.55)
 screenWipe(12.46,12.94,'#ffdaac',545,2110)
}
function sunset(){
 let skyFill=gradient(0,0,0,1480,['#ffb3b7','#ffdaac','#fff1be'])
 layer(0,0,1,0,()=>bg(skyFill),out(12.9,13.58))
 kinetic('Passeio grátis?',513,453,126,12.81,.7,ink,-.069)
 words('Pôr do sol',514,666,159,13.26,ink,true,.69)
 words('na praia.',514,818,159,13.53,ink,true,.69)
 let h=1319+122*(1-out(12.73,13.7))
 shoreline(h,544,true)
 layer(806,1173,pop(13.94,14.37),.17,()=>{round(0,0,157,90,45,white);txt('Sol',0,-1,54,ink,600)})
 spark(138,789,29+11*sin(t*4),ink,t*.49)
 screenWipe(16.12,16.68,lavender)
}
function endAd(){
 bg(lavender)
 kinetic('unyo.',517,554,348,16.51,.71,ink,-.079)
 words('Sua vida, uma equipe.',525,810,89,16.87,ink,true,.78)
 layer(529,997,pop(17.58,18.09),0,()=>{round(0,0,312,104,57,ink);txt('Em breve',0,-1,50,white,500,-.04)})
 trio(536,1588,1.05,16.72)
 shine(118,991,64,17.48);spark(915,1030,(32+9*sin(5*t))*out(17.37,17.74),ink,t*.89)
}
function videoFrame(sec){
 t=sec;canvas.width=1080;canvas.height=1920
 c.lineCap='round';c.lineJoin='round'
 if(t<2.49)beach()
 else if(t<6.07)chatScene()
 else if(t<9.81)financeScene()
 else if(t<12.94)reminder()
 else if(t<16.68){bg('#ffdaac');sunset()}
 else endAd()
 return canvas.toDataURL('image/jpeg',.968).split(',')[1]
}
