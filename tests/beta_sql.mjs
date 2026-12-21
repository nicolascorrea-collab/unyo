import {PGlite} from '@electric-sql/pglite'
import {readFileSync,readdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const db=new PGlite()
const uid='00000000-0000-0000-0000-000000000001'
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;create schema auth; create table auth.users (id uuid primary key);create table public.states (user_id uuid,payload jsonb);create table public.members(user_id uuid);insert into auth.users values('${uid}');insert into members values('${uid}');`)
for(const f of readdirSync('supabase/migrations').sort())await db.exec(readFileSync('supabase/migrations/'+f,'utf8'))
await db.exec("set role anon; select unyo_invite_request('Teste@example.org','business');select unyo_invite_request('teste@example.org','business');select unyo_feedback('Gostei','0.55')")
await assert.rejects(db.query('select * from unyo_waitlist'))
await assert.rejects(db.query("select * from unyo_finance_due('2026-02-28')"))
await db.exec('reset role')
assert.equal((await db.query('select * from unyo_waitlist')).rows.length,1)
const data={bills:[{date:'2026-01-31',repeat:true,amount:400,id:'r'},{date:'2026-03-03',cardId:'c',amount:200,id:'s'},{date:'2026-02-27',amount:100,id:'p'}],money:[{amount:-150,ref:'s:2026-03'}]}
await db.query('insert into states values ($1,$2)',[uid,data])
const due=async()=> (await db.query("select * from unyo_finance_due('2026-02-28')")).rows
assert.deepEqual(await due(),[{user_id:uid,overdue:true,today:true,upcoming:true,card:true}])
data.money.push({amount:-50,ref:'s:2026-03'},{amount:-350,ref:'r:2026-02'},{amount:-100,ref:'p:2026-02'})
await db.query('update states set payload=$1',[data])
assert.equal((await due()).length,0)
console.log('OK · SQL, permissões, deduplicação, lembretes, último dia, pagamento parcial')
await db.close()
