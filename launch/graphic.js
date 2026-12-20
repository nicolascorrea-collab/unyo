function bg(col){c.fillStyle=col;c.fillRect(-25,-25,1140,2000)}
const lavender='#e6dfff', cream='#faf8f1',slate='#17171c',mild=['#c9f6e5','#d1e5ff','#ffdbc0','#e4d9ff','#ffd9e7','#ffedb9',lavender]
const order=[6,0,1,2,4,5,3]
const roles=['Saúde e bem-estar','Finanças','Produtividade','Negócios','Estudos','Lazer','Coordenação']
const ask=[
 ['Só tenho 15 minutos.','Como posso me mexer?'],
 ['Quero juntar R$ 1.200','em 4 meses. E agora?'],
 ['Tenho 8 tarefas pra hoje.','Por onde eu começo?'],
 ['Como testar minha ideia','antes de investir?'],
 ['Tenho prova na sexta.','Me ajuda a revisar?'],
 ['Quero sair sem gastar.','Alguma ideia pra hoje?'],
 ['Quero viajar em julho.','Quem pode me ajudar?']
]
function mark(x,y,s,col=ink,anchor=.5){txt('unyo.',x,y,s,col,700,-.079,anchor)}
function dash(x,y,len,r,col,weight=9){layer(x,y,1,r,()=>round(0,0,len,weight,weight/2,col))}
function accent(x,y,rot=0,size=1,col=ink){
 layer(x,y,size,rot,()=>{for(let j=-1;j<=1;j++) layer(0,0,1,j*.51,()=>round(0,-72,12,55+(j==0?19:0),8,col))})
}
function next(x,y,col=ink,b=white){
 dot(x,y,45,col)
 c.lineCap='round';c.lineJoin='round'
 layer(x,y,1,0,()=>path('M-17 0H17M1 -16L17 0L1 16',b,5))
}
function trio(cx,cy,s,motion=0){
 layer(cx,cy,s,0,()=>{
  let group=[[3,5,-224,377,.19],[6,-302,-89,416,-.15],[0,301,-110,393,.25],[2,-449,171,399,-.15],[1,-161,213,411,.14],[4,150,214,390,-.12],[5,439,164,397,.22]]
  group.forEach(([i,x,y,w,rot],k)=>{
   let a=motion?out(motion+.07*k,motion+.07*k+.68):1
   actor(i,x,y+(1-a)*864+(motion?15*sin(4*t+k):0),w,rot-(1-a)*.33,1.9*sin(k+t*1.8),-1.1,0)
  })
 })
}
function poster(){
 bg(lavender)
 mark(535,230,406)
 serif('Sua vida, uma equipe.',540,518,95,ink,true,-.05)
 spark(153,695,47,ink);spark(891,614,32,ink);spark(934,676,16,ink)
 trio(541,1048,1.05)
}
function arrowPage(n,col=ink){mark(68,84,65,col,0);txt('0'+n+'  /  09',1007,89,34,col,550,-.02,1)}
function cover(){
 bg(slate)
 actor(5,168,50,410,-.26,1,3)
 actor(0,524,66,455,.38,1,3)
 actor(4,949,69,500,.1,-3,2)
 spark(219,317,36,white);spark(804,282,18,white)
 txt('Quem faz',535,524,189,cream,700,-.079)
 serif('o quê?',533,748,232,lavender,true,-.067)
 next(917,777,cream,slate)
 spark(136,888,26,white)
 actor(1,114,1258,476,-.25,2,-2)
 actor(3,531,1201,530,.16,-1,-3)
 actor(2,949,1218,496,-.13,-3,-1)
}
function iconArt(i,x,y){
 const lines=[
 'M0 38L-36 2C-65 -29 -22 -58 0 -27C22 -58 65 -29 36 2Z',
 'M-44 29L-10 -6L8 11L43 -29M14 -29H43V0',
 'M-35 0L-8 26L39 -25',
 'M-34 28V5M-5 28V-15M24 28V-39',
 'M-45 -31Q-25 -38 0 -23Q25 -38 45 -31V31Q25 25 0 38Q-20 25 -45 31ZM0 -23V38',
 'M-18 -16V-25M18 -16V-25M-34 6C-22 42 22 42 34 6',
 'M-34 16L-9 -12M8 -12L32 16M-23 24H23'
 ]
 layer(x,y,.98,.19,()=>{
  dot(0,0,83,ink)
  c.lineCap=c.lineJoin='round'
  path(lines[i],white,i===4?7:9)
  if(i===6)for(let [a,b] of [[-35,24],[35,24],[0,-25]]){dot(a,b,16,ink);arc(a,b,15,0,tau,white,7)}
 })
}
function card(num){
 const i=order[num-2],color=palette[i]
 bg(mild[i]);arrowPage(num)
 txt(names[i],62,282,225,ink,700,-.079,0)
 serif(roles[i]+(i===3?' · Premium':''),73,458,82,ink,true,-.048,0)
 iconArt(i,912,280)
 let [a,b]=ask[i]
 font(59,500,-.041);let w=max(width(a),width(b))+104
 let x=1006-w
 round(x+w/2,692,w,228,58,white)
 path('M931 798Q961 844 1019 841Q990 812 1004 750L920 765Z',white)
 txt(a,x+50,654,59,ink,500,-.041,0);txt(b,x+50,724,59,ink,500,-.041,0)
 let r=[.22,-.13,-.11,.07,.27,.12,-.15][i]
 actor(i,352,1154,676,r,3,-3)
 accent(188,866,-.59,.87)
 spark(777,1002,51,ink);spark(847,1067,22,ink)
 next(949,1221,ink,white)
}
function outro(){
 bg(lavender);arrowPage(9)
 txt('Quem você',539,321,174,ink,700,-.077)
 txt('chamaria',536,496,178,ink,700,-.075)
 serif('primeiro?',530,695,202,ink,true,-.064)
 spark(136,757,35,ink)
 spark(912,593,33,ink)
 const set=[3,0,1,6,2,4,5]
 set.forEach((i,k)=>actor(i,44+165*k,982+38*cos(k*1.15),220,.25*sin(k+6),0,-1))
 txt('Conta nos comentários.',540,1216,53,ink,500,-.045)
}
function highlight(){
 bg(lavender)
 actor(6,540,949,730,-.1,1,-1)
 accent(303,697,-.65,.89)
 spark(843,684,51,ink)
}
function story(end=false){
 bg(end?slate:lavender);let col=end?cream:ink
 mark(540,320,86,col)
 if(!end){
  txt('Conheça',540,577,193,ink,700,-.078)
  serif('sua equipe.',530,783,196,ink,true,-.063)
  spark(913,448,39,ink);spark(106,950,37,ink)
  trio(541,1524,1.04)
  txt('7 assistentes em 7 vídeos',540,994,53,ink,500,-.045)
 }else{
  txt('Quem você',537,610,166,col,700,-.07)
  txt('chamaria',542,776,169,col,700,-.07)
  serif('primeiro?',533,968,196,lavender,true)
  spark(118,949,33,lavender);spark(938,1019,39,lavender)
  actor(0,170,1790,536,.35,2,-2)
  actor(1,550,1760,501,0,1,-2)
  actor(2,931,1765,493,-.1,-2,-2)
 }
}
function still(which){
 canvas.width=1080;canvas.height=which>=11?1920:1350
 t=1.156
 if(which===1)poster()
 if(which===2)cover()
 if(which>=3&&which<=9)card(which-1)
 if(which===10)outro()
 if(which===11)highlight()
 if(which===12)story()
 if(which===13)story(true)
 if(which===14)beachCover()
 return canvas.toDataURL('image/jpeg',.98).split(',')[1]
}
