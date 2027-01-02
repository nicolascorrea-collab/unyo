// Link do médico e devolução do pedido de IA, com o banco em memória. Mesmo preparo de tests/buddy_sql.mjs.
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const db=new PGlite(),A='00000000-0000-0000-0000-00000000000a',B='00000000-0000-0000-0000-00000000000b',C='00000000-0000-0000-0000-00000000000c'
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema private; create schema auth; create schema cron;
create table auth.users(id uuid primary key); create table public.members(user_id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$; grant usage on schema auth to anon,authenticated;
create table public.ai_usage(user_id uuid,day date,count int,primary key(user_id,day));
create table cron.job(n text); create function cron.schedule(a text,b text,c text) returns bigint language sql as $$ insert into cron.job values(a); select 1::bigint $$;
insert into auth.users values('${A}'),('${B}'),('${C}'); insert into public.members values('${A}'),('${B}');`)
await db.exec(readFileSync('supabase/migrations/202701020003_limite_ia_e_link_medico.sql','utf8'))
const as=async(role,uid,sql,args=[])=>{await db.query("select set_config('t.uid',$1,false)",[uid||'']);await db.exec('set role '+role);try{return (await db.query(sql,args)).rows}finally{await db.exec('reset role')}}
const text='x'.repeat(60),make=(u,h=24,c=text)=>as('authenticated',u,'select public.doctor_link_create($1,$2) as id',[c,h])
const [{id}]=await make(A)
assert.equal((await as('anon','','select * from public.doctor_link_read($1)',[id]))[0].cipher,text)
assert.equal((await as('authenticated',A,'select * from public.doctor_link_list()'))[0].views,1)
assert.equal((await as('authenticated',B,'select * from public.doctor_link_list()')).length,0)
await as('authenticated',B,'select public.doctor_link_revoke($1)',[id]);assert.equal((await as('anon','','select * from public.doctor_link_read($1)',[id])).length,1,'só a dona apaga')
await assert.rejects(make(C),/not a member/);await assert.rejects(make(''),/not authenticated/);await assert.rejects(make(A,9999),/validade/);await assert.rejects(make(A,null),/validade/);await assert.rejects(make(A,24,'curto'));await assert.rejects(make(A,24,'<script>'.repeat(20)));await assert.rejects(make(A,24,'x'.repeat(120001)))
for(const sql of ['select * from private.doctor_links',"select public.refund_ai_for('"+A+"')"])for(const r of ['anon','authenticated'])await assert.rejects(as(r,A,sql),/permission denied/)
await assert.rejects(as('anon','',"select public.doctor_link_create('"+text+"',24)"),/permission denied/)
for(let i=0;i<4;i++)await make(A);await assert.rejects(make(A),/limite/)
await db.query("update private.doctor_links set expires_at=now()-interval '1 second' where id=$1",[id]);assert.equal((await as('anon','','select * from public.doctor_link_read($1)',[id])).length,0,'vencido');await make(A)
await as('authenticated',A,'select public.doctor_link_revoke(id) from public.doctor_link_list()');assert.equal((await db.query('select count(*)::int n from private.doctor_links')).rows[0].n,0)
await make(B);await db.query('delete from auth.users where id=$1',[B]);assert.equal((await db.query('select count(*)::int n from private.doctor_links')).rows[0].n,0,'some com a conta')
await db.query("insert into public.ai_usage values($1,(now() at time zone 'America/Sao_Paulo')::date,3)",[A]);await as('service_role','','select public.refund_ai_for($1)',[A]);assert.equal((await db.query('select count from public.ai_usage')).rows[0].count,2)
console.log('OK · link do médico e limite da IA');await db.close()
