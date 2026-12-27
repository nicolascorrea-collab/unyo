// node tests/vivi_weight.mjs — fluxo local com medidas fictícias
import { readFileSync } from 'node:fs'
const source=readFileSync(new URL('../public/app/areas/comida.js',import.meta.url),'utf8')
new Function(`const state={},h={},handlers={},Care={health:()=>h,own:()=>h,measures:()=>state.measures||[],clock:()=>'09:00',uid:()=>1},noop=()=>'',esc=String,day=()=> '2026-12-27',localNum=String,field=noop,icon=noop,note=noop,document={getElementById:()=>({})}
let send,body
const Desk={line:String,check:noop,meter:noop,form:(t,b,s,cb)=>{send=cb;body=b},on:(k,f)=>handlers[k]=f,change:f=>{f();return true}}
`+source+`\nconst ensure=(x,m)=>{if(!x)throw Error(m)}
const f={age:35,height:200,sex:1,goal:1}
for(const [v,k] of [[73,0],[74,1],[100,2],[120,3],[140,4],[159.99,4],[160,5]])ensure(Food.bmi(f,v).level===k,'boundary '+v)
for(const x of [{age:16},{age:60},{care:true},{hide:true}])ensure(!Food.bmi({...f,...x},160),'exception')
handlers.foodGoal()
send({age:'35',height:'1,70',weight:'120'})
ensure(body.includes('Obesidade grau III')&&!state.measures,'review')
send({goal:'1',aim:'105'})
ensure(h.weightGoal===105&&h.food.height===170&&state.measures.length===1&&!Food.target(),'save')
handlers.foodGoal()
send({age:'35',height:'170',weight:'120',hide:true})
send({})
ensure(!h.weightGoal&&h.pausedWeightGoal===105&&state.measures.length===1,'hide')
`)()
console.log('Vivi • IMC e revisão de medidas OK')
