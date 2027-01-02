// Convites do Lazer com o banco em memória. Mesmo preparo de tests/buddy_sql.mjs.
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const db=new PGlite(),A='00000000-0000-0000-0000-00000000000a',B='00000000-0000-0000-0000-00000000000b',C='00000000-0000-0000-0000-00000000000c',V=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema private; create schema auth; create schema cron;
create table auth.users(id uuid primary key); create table public.members(user_id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$; grant usage on schema auth to anon,authenticated;
create table cron.job(n text); create function cron.schedule(a text,b text,c text) returns bigint language sql as $$ insert into cron.job values(a); select 1::bigint $$;
insert into auth.users values('${A}'),('${B}'),('${C}'); insert into public.members values('${A}'),('${B}');`)
await db.exec(readFileSync('supabase/migrations/202701020005_convites.sql','utf8'))
const as=async(role,uid,sql,args=[])=>{await db.query("select set_config('t.uid',$1,false)",[uid||'']);await db.exec('set role '+role);try{return (await db.query(sql,args)).rows}finally{await db.exec('reset role')}}
const text='x'.repeat(60),other='y'.repeat(60),make=(u,d=7,c=text)=>as('authenticated',u,'select public.convite_create($1,$2) as id',[c,d]),read=async id=>(await as('anon','','select * from public.convite_read($1)',[id]))[0],reply=(id,v,c=other)=>as('anon','','select public.convite_reply($1,$2,$3)',[id,v,c])
const [{id}]=await make(A);assert.equal((await read(id)).cipher,text);assert.deepEqual((await read(id)).replies,[])
// Votar, trocar o próprio voto e não revelar o código de quem votou
await reply(id,V(1));await reply(id,V(2));await reply(id,V(1),'z'.repeat(50));const r=(await read(id)).replies;assert.equal(r.length,2);assert.ok(!JSON.stringify(r).includes(V(1)));assert.ok(r.every(x=>/^[0-9a-f]{16}$/.test(x.w)));assert.ok(r.some(x=>x.c==='z'.repeat(50)))
// Só quem criou muda ou apaga
assert.equal((await as('authenticated',B,'select public.convite_update($1,$2,true) ok',[id,other]))[0].ok,false);await as('authenticated',B,'select public.convite_delete($1)',[id]);assert.equal((await read(id)).cipher,text)
await as('authenticated',A,'select public.convite_update($1,null,true)',[id]);assert.equal((await read(id)).closed,true);await assert.rejects(reply(id,V(3)),/encerrado/);await as('authenticated',A,'select public.convite_update($1,$2,false)',[id,other]);assert.equal((await read(id)).cipher,other)
// Entradas ruins e permissões
await assert.rejects(make(C),/not a member/);await assert.rejects(make(''),/not authenticated/);for(const d of [0,91,null])await assert.rejects(make(A,d),/validade/);await assert.rejects(make(A,7,'curto'));await assert.rejects(make(A,7,'<script>'.repeat(20)));await assert.rejects(make(A,7,'x'.repeat(24001)));await assert.rejects(reply(id,V(4),'x'.repeat(3001)));await assert.rejects(reply(id,null),/voter/);await assert.rejects(reply(V(9),V(1)),/convite/)
for(const sql of ['select * from private.convites','select * from private.convite_respostas'])for(const role of ['anon','authenticated'])await assert.rejects(as(role,A,sql),/permission denied/)
await assert.rejects(as('anon','',"select public.convite_create('"+text+"',7)"),/permission denied/);await assert.rejects(as('anon','','select public.convite_delete($1)',[id]),/permission denied/)
// Limites: 60 respostas por convite, 20 convites por pessoa
for(let i=3;i<=60;i++)await reply(id,V(i));await assert.rejects(reply(id,V(61)),/cheio/);await reply(id,V(60));for(let i=1;i<20;i++)await make(A);await assert.rejects(make(A),/limite/)
// Vencido não abre nem recebe; some com a conta
await db.query("update private.convites set expires_at=now()-interval '1 second' where id=$1",[id]);assert.equal(await read(id),undefined);await assert.rejects(reply(id,V(1)),/convite/);await make(A);assert.equal((await db.query('select count(*)::int n from private.convite_respostas')).rows[0].n,0)
await db.query('delete from auth.users where id=$1',[A]);assert.equal((await db.query('select count(*)::int n from private.convites')).rows[0].n,0);assert.equal((await db.query('select n from cron.job')).rows[0].n,'convites-limpeza')
console.log('OK · convites');await db.close()
