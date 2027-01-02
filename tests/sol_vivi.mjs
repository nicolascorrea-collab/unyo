// node tests/sol_vivi.mjs: dados fictícios, sem rede. A Sol é testada em passeio.test.mjs e sol_test.py
import { readFileSync } from 'node:fs'
const source=name=>readFileSync(new URL('../public/app/'+name,import.meta.url),'utf8')
new Function(`const state={diary:{},profile:{health:{cycle:true}},measures:[],tasks:[]}
function day(d=new Date('2026-12-27T12:00'),n=0){let a=new Date(d);a.setDate(a.getDate()+n);return a.toISOString().slice(0,10)}
const shift=(s,n)=>day(s+'T12:00',n),noop=()=>'',localNum=String,fmt=String,pad=n=>String(n).padStart(2,'0'),btn=noop,icon=noop,esc=String,user={id:1},document={addEventListener:noop}
const Desk=new Proxy({plain:s=>s.toLowerCase(),link:(a,v,content)=>content,panel:(a,b)=>a+b,line:String,modules:[],register(i,m){this.modules[i]=m},addTool(i,x){this.modules[i].tool=x;x.tab=this.modules[i].tabs.push(x.label)-1}}, {get:(o,k)=>o[k]||noop})
`+source('areas/vivi.js')+'\n'+source('files.js')+`
const page1=readLabText(['Data de coleta: 13/09/2026','Ferro sérico: 33,3 µg/dL 50 a 140','Ferritina 40 ng/mL'])
const page2=readLabText(['Coleta em 28/10/2026','Ferro sérico','Resultado: 75 µg/dL 50 a 140','Ferritina <20 ng/mL'])
const pairs=compareLabs([page2,page1]).rows
if(pairs.length!==1||pairs[0].y.value!==33.3||!pairs[0].note.startsWith('Passou'))throw Error('extraction')
let rejected=0
for(const a of [['Glicose: 87 mg/dL'],['Coleta 01/01/2026','Coleta 02/01/2026','Ferro: 8 µg/dL'],['Coleta 02/01/2026','Ferro: >8 µg/dL']]){
 try{readLabText(a)}catch{rejected++}
}
if(rejected!==3)throw Error('ambiguous')

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
state.diary={'2026-10-20':{flow:1},'2026-10-21':{flow:2},'2026-11-17':{flow:3},'2026-12-15':{flow:1}}
check(Care.cycle().next==='2027-01-12','cycle')
state.diary['2026-10-02']={flow:1}
check(Care.cycle().next==='2027-01-12','range')
state.diary['2026-08-02']={flow:1}
check(!Care.cycle().next,'irregular')
state.measures=[{kind:'pressure',date:day(),time:'09:00',v:120,v2:80,id:'one'}]
const m=Desk.modules[0]
check(m.tool.tab===4&&m.tabs.length===9,'tabs')
check(m.page(5).includes('cycleBoard')&&m.page(6).includes('120 por 80')&&m.page(7).includes('Meus exames'),'UI')
const lab={name:'Ferro',unit:'µg/dL',sample:'soro',method:'A',value:37,low:50,high:140}
function compare(changes={},more=[]){return compareLabs([{date:'2026-10-01',items:[{...lab,value:52,...changes},...more]},{date:'2026-09-01',items:[lab]}]).rows}
check(compare()[0].note.includes('Passou para dentro'),'iron')
check(compare({value:24})[0].trend==='Caiu','fall')
for(const item of [{unit:'mg/dL'},{name:'Ferritina'},{sample:'sangue'},{method:'B'}])check(!compare(item).length,'mismatch')
check(!compare({},[lab]).length,'duplicate')
check(compare({high:145})[0].changed,'ref change')
check(!compare({low:48})[0].note.includes('Passou para dentro'),'different ranges')
check(compare({value:52,low:null,high:null})[0].note.includes('Sem faixa'),'missing reference')
check(m.page(6).includes('Últimas medições'),'measurement summary')
state.measures=[]
check(m.page(6).includes('várias no mesmo dia'),'empty measurements')
return true`)()
console.log('OK · Vivi')
