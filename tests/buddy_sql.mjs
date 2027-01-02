// "Avisar alguém se eu esquecer" e "every" em push_care, com o banco em memória.
// Instale @electric-sql/pglite em um diretório temporário, copie este arquivo para lá e rode com Node a partir da raiz do repositório.
// As tabelas de grupos e de push só existem em produção: aqui são recriadas com os nomes que as migrações descrevem.
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const OLD=readFileSync('supabase/migrations/202612270001_avisos_de_remedio.sql','utf8')
const NEW=readFileSync('supabase/migrations/202701020001_aviso_de_confianca.sql','utf8')
// O relógio do teste entra no lugar de now(), sem mudar mais nada na função.
const clocked=sql=>{assert.equal(sql.split('now()').length,2,'um único now()');return sql.replace('now()','public.agora_teste()')}
const id=n=>'00000000-0000-0000-0000-00000000000'+n
const BIA=id(1),ANA=id(2),LEO=id(3),RUI=id(4)
const CASA='10000000-0000-0000-0000-000000000000',OUTRA='20000000-0000-0000-0000-000000000000',FIRMA='30000000-0000-0000-0000-000000000000'

const db=new PGlite()
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema private;
create table public.states(user_id uuid primary key,payload jsonb); create table public.members(user_id uuid primary key);
create table public.orgs(id uuid primary key,kind text); create table public.org_members(org_id uuid,user_id uuid,kind text,unique(user_id,kind));
create table private.push_subs(user_id uuid,endpoint text primary key,p256dh text,auth text);
create table private.push_sent(user_id uuid,key text,primary key(user_id,key));
create table public.relogio(t timestamptz); insert into public.relogio values(now());
create function public.agora_teste() returns timestamptz language sql stable set search_path='' as 'select t from public.relogio';`)
for(const u of [BIA,ANA,LEO,RUI]){
 await db.query('insert into members values($1)',[u])
 await db.query("insert into private.push_subs values($1,$2,'p','a')",[u,'https://push/'+u.at(-1)])
}
await db.query("insert into orgs values($1,'family'),($2,'family'),($3,'business')",[CASA,OUTRA,FIRMA])
const join=(u,org,kind='family')=>db.query('insert into org_members values($1,$2,$3)',[org,u,kind])
await join(BIA,CASA);await join(ANA,CASA);await join(LEO,OUTRA);await join(BIA,FIRMA,'business');await join(RUI,FIRMA,'business')

// A migração real, sem troca nenhuma, aplica por cima da atual e mantém as permissões.
await db.exec(OLD);await db.exec(NEW)
const meta=(await db.query("select prosecdef,proconfig from pg_proc where proname='push_care'")).rows
assert.equal(meta.length,1);assert.equal(meta[0].prosecdef,true);assert.deepEqual(meta[0].proconfig,['search_path=""'])
for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(db.query('select * from public.push_care(5)'),/permission denied/);await db.exec('reset role')}
await db.exec('set role service_role');await db.query('select * from public.push_care(5)');await db.exec('reset role')
await db.exec(clocked(OLD).replaceAll('public.push_care','public.push_care_antes'));await db.exec(clocked(NEW))

const at=(time,date='2027-01-02')=>db.query('update relogio set t=$1',[date+'T'+time+':00-03:00'])
const put=(u,payload)=>db.query('insert into states values($1,$2) on conflict(user_id) do update set payload=excluded.payload',[u,JSON.stringify(payload)])
const run=async(fn='push_care')=>(await db.query('select * from public.'+fn+'(5) order by user_id,key,endpoint')).rows
const alerts=async()=>(await run()).filter(r=>r.key.startsWith('cuidado:'))
const med=(more={})=>({id:'m1',name:'Losartana',dose:'50 mg',times:['08:00'],start:'2027-01-01',...more})
const state=(more={},buddy={user:ANA,name:'Ana',after:60})=>({name:'Bia Souza',profile:{health:{buddy}},meds:[med()],...more})
const mark=(u,key)=>db.query('insert into private.push_sent values($1,$2) on conflict do nothing',[u,key])
const none=async msg=>assert.equal((await alerts()).length,0,msg)
const one=async msg=>{const r=await alerts();assert.equal(r.length,1,msg);return r[0]}

// Avisa depois do tempo, nunca antes, para a pessoa certa e sem dizer o remédio.
await put(BIA,state())
await at('08:59');await none('antes da hora')
await at('09:00');const row=await one('na hora')
assert.equal(row.user_id,ANA);assert.equal(row.endpoint,'https://push/2')
assert.equal(row.name,'Bia ainda não marcou o remédio das 08:00. Vale dar um oi?')
assert(!/losartana|50 mg|souza/i.test(JSON.stringify(row)))
assert(!row.key.includes(' '),'a função edge usa o começo da chave como tag: cada horário precisa da sua')
await at('09:07');await one('um ciclo perdido');await at('09:16');await none('tarde demais')
for(const [after,early,ok] of [[30,'08:29','08:31'],[120,'09:59','10:01'],['abc','08:59','09:01'],[5,'08:10','09:01'],[null,'08:59','09:01']]){
 await put(BIA,state({},{user:ANA,after}));await at(early);await none('cedo '+after);await at(ok);await one('na espera '+after)
}
console.log('OK · tempo, destinatária e texto')

// Uma vez por horário, mesmo com vários remédios e vários aparelhos.
await put(BIA,state({meds:[med(),med({id:'m2',name:'Outro'}),med({id:'m3',times:['08:00','08:10']})]}))
await at('09:02');await mark(ANA,(await one('três remédios, um aviso')).key)
await at('09:07');await none('não repete');await at('09:12');assert((await one('outro horário tem o seu')).key.endsWith(':08:10'))
await put(BIA,state({},{user:ANA,after:120}));await at('10:01');await none('mudar o tempo não repete')
await db.exec('delete from private.push_sent')
await db.query("insert into private.push_subs values($1,'https://push/2b','p','a')",[ANA]);await at('09:02');await put(BIA,state())
const two=await alerts();assert.equal(two.length,2);assert.equal(new Set(two.map(x=>x.key)).size,1)
await db.exec("delete from private.push_subs where endpoint='https://push/2b'")
console.log('OK · sem repetição')

// Dose marcada, tomada ou pulada.
for(const status of ['taken','skip']){await put(BIA,state({doses:{'2027-01-02':{'m1 08:00':status}}}));await none(status)}
await put(BIA,state({meds:[med(),med({id:'m2'})],doses:{'2027-01-02':{'m1 08:00':'taken'}}}));await one('falta um dos dois')
await put(BIA,state({doses:{'2027-01-01':{'m1 08:00':'taken'}}}));await one('marcação de ontem não vale hoje')
console.log('OK · marcada e pulada')

// Só quem está agora no mesmo Family. O estado do cliente não decide.
await put(BIA,state({},{user:LEO,after:60}));await none('outra família')
await put(BIA,state({},{user:RUI,after:60}));await none('mesma empresa não é Family')
await put(BIA,state({},{user:BIA,after:60}));await none('a própria pessoa')
await put(BIA,state());await one('membro atual')
await db.query("delete from org_members where user_id=$1",[ANA]);await none('a pessoa saiu')
await join(ANA,CASA);await one('voltou')
await db.query("delete from org_members where user_id=$1 and kind='family'",[BIA]);await none('quem toma saiu')
await join(BIA,CASA)
await db.query('delete from members where user_id=$1',[BIA]);await none('fora do beta');await db.query('insert into members values($1)',[BIA])
await put(BIA,state({},undefined));await put(BIA,{...state(),profile:{health:{}}});await none('desligado')
await put(BIA,state({},{user:ANA.toUpperCase(),after:60}));await one('uuid em maiúsculas')
console.log('OK · só membro atual')

// Pausado, terminado, ainda não começou, dia da semana (2/1/2027 é sábado).
for(const [m,n] of [[{paused:true},0],[{end:'2027-01-01'},0],[{end:'2027-01-02'},1],[{start:'2027-01-03'},0],[{days:[6]},1],[{days:[0,1]},0],[{times:[]},0]]){
 await put(BIA,state({meds:[med(m)]}));assert.equal((await alerts()).length,n,JSON.stringify(m))
}
// A cada N dias: vale para o aviso da pessoa de confiança e para o lembrete de quem toma.
const own=async()=>(await run()).filter(r=>r.user_id===BIA&&r.key.startsWith('remedio ')).length
for(const [every,start,n] of [[2,'2027-01-02',1],[2,'2027-01-01',0],[2,'2026-12-31',1],['2','2027-01-01',0],[3,'2026-12-30',1],[3,'2026-12-31',0],[7,'2026-12-26',1],[90,'2026-10-04',1],[90,'2026-10-05',0],[2,'2024-02-29',1],[2,'2024-02-28',0],
 [1,'2027-01-01',1],[0,'2027-01-01',1],[91,'2027-01-01',1],[-2,'2027-01-01',1],[2.5,'2027-01-01',1],['x','2027-01-01',1],[null,'2027-01-01',1],[{a:1},'2027-01-01',1],[[2],'2027-01-01',1],['99999999999999','2027-01-01',1],
 [2,'',1],[2,null,1],[2,'0000-00-00',0],[2,'2026-13-45',0],[2,'1/1/2027',0],[2,20270101,0]]){
 await put(BIA,state({meds:[med({every,start})]}))
 await at('09:02');assert.equal((await alerts()).length,n,'confiança '+JSON.stringify([every,start]))
 await at('08:00');assert.equal(await own(),n,'próprio '+JSON.stringify([every,start]))
}
console.log('OK · pausado, terminado, dias e every')

// Virada do dia: não avisa errado.
await put(BIA,state({meds:[med({times:['23:30']})]}))
for(const [t,d] of [['23:31','2027-01-02'],['23:59','2027-01-02'],['00:30','2027-01-03'],['00:31','2027-01-03']]){await at(t,d);await none('23:30 às '+t)}
await put(BIA,state({meds:[med({times:['22:50']})]}));await at('23:51');await one('ainda hoje');await at('00:01','2027-01-03');await none('já é amanhã')
console.log('OK · meia-noite')

// Nome: só o primeiro. Link, e-mail ou valor estranho viram texto neutro.
await at('09:02')
for(const [name,who] of [['  Maria   Clara ','Maria'],['Zoë','Zoë'],['','Alguém da sua Family'],[null,'Alguém da sua Family'],[7,'Alguém da sua Family'],[{a:1},'Alguém da sua Family'],['http://x.co','Alguém da sua Family'],['bia@x.co','Alguém da sua Family'],['B'.repeat(200),'B'.repeat(20)]]){
 await put(BIA,state({name}));assert((await one('nome')).name.startsWith(who+' ainda'),String(name))
}
// Fuso de cada pessoa: 08:00 em Dubai é 01:00 em São Paulo. O dia e as chaves seguem o mesmo relógio.
const tz=(zone,more={},health={})=>{const s=state(more);s.profile.tz=zone;Object.assign(s.profile.health,health);return s}
const keys=async u=>(await run()).filter(r=>r.user_id===u).map(r=>r.key)
await put(BIA,tz('Asia/Dubai'));await at('01:00');assert.deepEqual(await keys(BIA),['remedio 2027-01-02 08:00 0'])
await at('01:58');await none('Dubai, antes');await at('02:01')
const dubai=await one('Dubai, na hora');assert(dubai.name.includes('08:00'));assert(dubai.key.endsWith(':2027-01-02:08:00'))
await at('08:00');assert.deepEqual(await keys(BIA),[]);await at('09:02');await none('horário de São Paulo não vale em Dubai')
// Às 22:00 do dia 2 em São Paulo já é dia 3 em Dubai: marcação, início, fim, dia da semana e every usam o dia 3.
for(const [m,n] of [[{},1],[{every:2,start:'2027-01-01'},1],[{every:2,start:'2027-01-02'},0],[{start:'2027-01-03'},1],[{end:'2027-01-02'},0],[{days:[0]},1],[{days:[6]},0]]){
 await put(BIA,tz('Asia/Dubai',{meds:[med({times:['05:00'],...m})]}));await at('23:02');assert.equal((await alerts()).length,n,'Dubai dia 3 '+JSON.stringify(m))
}
await put(BIA,tz('Asia/Dubai',{meds:[med({times:['05:00']})],doses:{'2027-01-03':{'m1 05:00':'taken'}}}));await none('marcada no dia 3')
await put(BIA,tz('Asia/Dubai',{meds:[med({times:['05:00']})],doses:{'2027-01-02':{'m1 05:00':'taken'}}}));assert((await one('marcada só no dia 2')).key.includes(':2027-01-03:'))
// Água e "Como foi seu dia" também.
await put(BIA,tz('Asia/Dubai',{meds:[]},{water:true,wake:'07:00',sleep:'23:00',goal:2000,checkin:true,checkinAt:'21:00'}))
await at('02:00');assert.deepEqual(await keys(BIA),['agua 2027-01-02 1']);await at('14:00');assert((await keys(BIA)).includes('dia 2027-01-02'));await at('21:00');assert.deepEqual(await keys(BIA),[])
// Manaus (1 h a menos) e Acre (2 h a menos). O fuso de quem recebe não muda nada.
await put(ANA,{profile:{tz:'Asia/Tokyo'}})
await put(BIA,tz('America/Manaus'));await at('10:02');await one('Manaus');await put(BIA,tz('America/Rio_Branco'));await none('Acre, cedo');await at('11:02');await one('Acre')
await db.query('delete from states where user_id=$1',[ANA])
// Ausente ou inválido: São Paulo, sem erro.
for(const zone of [undefined,null,'','Marte/Base','asia/dubai ',"'; select 1",7,true,{},['Asia/Dubai'],'x'.repeat(5000),'America/Sao_Paulo']){
 await put(BIA,tz(zone));await at('09:02');await one('fuso '+String(zone).slice(0,20));await at('02:01');await none('fuso '+String(zone).slice(0,20))
}
await put(BIA,{...state(),profile:'x'});await run()
await at('09:02')
console.log('OK · fuso de cada pessoa')
// Estado malformado não gera erro nem atrapalha os avisos das outras pessoas.
await put(RUI,{profile:{health:{checkin:true,checkinAt:'09:03'}}})
const ruim=['x',7,true,null,[],{},[[]],'99:99','-1','1e999'],bad=[]
for(const v of ruim){
 bad.push(v,{profile:v},{profile:{health:v},meds:v,doses:v,diary:v},state({},v),state({},{user:v,after:v}),state({doses:{'2027-01-02':v}}),state({meds:[v,med()]}),
  state({meds:[med({times:v}),med({times:[v,'08:00']}),med({days:v,start:v,end:v,paused:v,every:v,id:v})]}),
  {...state(),diary:{'2027-01-02':{water:v,mood:v}},profile:{health:{water:v,checkin:v,wake:v,sleep:v,goal:v,checkinAt:v}}},
  ...['water','checkin','wake','sleep','goal','checkinAt'].map(k=>({profile:{health:{water:true,checkin:true,wake:'07:00',sleep:'23:00',goal:2000,checkinAt:'09:03',[k]:v}}})))
}
for(const t of ['08:00','09:02','23:58'])for(const s of bad){
 await at(t);await put(BIA,s);const rows=await run()
 if(t==='09:02')assert(rows.some(r=>r.user_id===RUI),'outra pessoa segue avisada')
}
await db.query('delete from states where user_id=$1',[RUI])
console.log('OK · '+bad.length+' estados malformados')

// Os avisos antigos saem iguais: a versão nova contra a anterior, o dia inteiro, de 5 em 5 minutos.
const saude={water:true,wake:'07:00',sleep:'23:00',goal:2000,checkin:true,checkinAt:'21:00'}
const cases=[
 {profile:{health:saude},meds:[med({times:['08:00','14:30','23:50']}),med({id:'m2'}),med({id:'m3',times:['09:00'],paused:true}),med({id:'m4',times:['10:00'],days:[6]}),med({id:'m5',times:['11:00'],days:[1]}),med({id:'m6',times:['12:00'],end:'2026-12-31'})],doses:{'2027-01-02':{'m1 14:30':'taken'}},diary:{'2027-01-02':{water:750.5}}},
 {profile:{health:{...saude,sleep:'01:00',goal:2500.5,wake:'09:30'}},diary:{'2027-01-02':{mood:2}}},
 {profile:{health:{...saude,sleep:undefined}},diary:{}},{profile:{health:{...saude,sleep:''}}},{profile:{health:{...saude,sleep:'tarde',wake:'18:10'}}},
 {profile:{health:{...saude,water:false,checkin:false}},meds:[med({times:['00:00','23:45','8:00']})]},
 {profile:{health:saude},diary:{'2027-01-02':{water:2000}}},{meds:[med({start:undefined})]},
]
let seen=0
for(const s of cases){
 await put(BIA,s)
 for(let m=0;m<1440;m+=5){
  await at(String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'))
  const [before,after]=[await run('push_care_antes'),await run()]
  assert.deepEqual(after,before,JSON.stringify([m,s]));seen+=after.length
 }
}
assert(seen>30,'a comparação precisa ter avisos: '+seen)
console.log('OK · avisos antigos iguais ('+seen+' comparados)')

// Adiar: cala o horário original e a insistência, avisa uma vez no novo horário, só no dia e sem atrasar o aviso de confiança.
const mine=async()=>(await run()).filter(r=>r.key.startsWith('remedio')&&r.user_id===BIA)
await put(BIA,state({snoozes:{'2027-01-02':{'m1 08:00':'08:40'}}}))
await at('08:00');assert.equal((await mine()).length,0);await at('08:15');assert.equal((await mine()).length,0)
await at('08:40');const late=await mine();assert.equal(late.length,1);assert.equal(late[0].name,'Você pediu para lembrar do remédio das 08:00.');assert(!/losartana/i.test(JSON.stringify(late)))
await mark(BIA,late[0].key);assert.equal((await mine()).length,0)
await at('09:00');await one('a pessoa de confiança segue o horário original')
await at('08:00','2027-01-03');assert.equal((await mine()).length,1,'no outro dia volta ao normal')
for(const bad of ['x',null,5,[],{'2027-01-02':5},{'2027-01-02':{'m1 08:00':'99:99'}},{'2027-01-02':{'m1 08:00':{}}}]){await put(BIA,state({snoozes:bad}));await at('08:00');assert.equal((await mine()).length,1,JSON.stringify(bad))}
await put(BIA,state({doses:{'2027-01-02':{'m1 08:00':'taken'}},snoozes:{'2027-01-02':{'m1 08:00':'08:50'}}}));await at('08:50');assert.equal((await mine()).length,0,'já tomou')
// Remédio de quem ela cuida: aviso separado e sem nome.
await put(BIA,state({meds:[med(),med({id:'m2',name:'Xarope',who:'p1'})]}));await at('08:00')
const both=await mine();assert.equal(both.length,2);assert(both.some(r=>r.name==='Hora do seu remédio.')&&both.some(r=>r.name==='Hora do remédio de quem você cuida.'));assert(!/xarope/i.test(JSON.stringify(both)))
await at('09:00');assert.equal((await alerts()).length,1,'o meu ainda avisa')
await put(BIA,state({meds:[med({who:'p1'})]}));await at('09:00');assert.equal((await alerts()).length,0,'remédio de outra pessoa não avisa a minha pessoa de confiança')
await put(BIA,state({meds:[med({times:['20:00']})],snoozes:{'2027-01-02':{'m1 20:00':'10:30'}}}));await at('10:30');assert.equal((await mine()).length,0,'adiar não adianta');await at('20:00');assert.equal((await mine()).length,1)
console.log('OK · adiar e pessoas de quem cuido')
await db.close()
