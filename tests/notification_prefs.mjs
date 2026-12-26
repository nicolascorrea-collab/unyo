import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
let handle
const logs=[]
const users=['former','off','only'].map(user_id=>({user_id,endpoint:user_id,key:'key',agent:2}))
const admin={
 rpc:async (key,p)=>({data:key==='push_secret'?(p.p_name==='cron'?'abc':'{}'):key==='push_subs_of'?users.filter(u=>u.user_id===p.p_user):users}),
 from:()=>({select:()=>({in:async()=>({data:[
 {user_id:'former',settings:null},
 {user_id:'off',settings:{task:false,health:false,habit:false,finance:false}},
 {user_id:'only',settings:{task:false,habit:false}}
 ]})}),upsert:async()=>({})})
}
const code=readFileSync('supabase/functions/lembretes/index.ts','utf8').replace(/^import .*$/gm,'')
const webpush={generateVAPIDKeys(){},setVapidDetails(){},async sendNotification(sub,msg){logs.push(sub.endpoint)}}
new Function('Deno','webpush','createClient','Intl',stripTypeScriptTypes(code))({serve:f=>handle=f,env:{get(){}}},webpush,()=>admin,{DateTimeFormat:class {formatToParts(){return [{type:'hour',value:'09'}]}}})
const res=await handle(new Request('http://localhost/',{method:'POST',headers:{'x-cron-secret':'abc'},body:'{"action":"tick"}'}))
assert.equal(res.status,200)
assert.deepEqual(logs.sort(),['former','former','former','former','only','only'])
console.log('OK · seleção de assuntos no push com três contas simuladas')
