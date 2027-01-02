// Contas pela Supabase (Auth + tabela public.states protegida por RLS).
let user=null,revision=0,pending=false,writing=false,conflict=false
const sessionKey='unyo.supabase.session',draftKey='unyo.supabase.draft'
// Botão em carregamento: gira uma bolinha no lugar do texto, sem mensagens.
function busy(b,on){if(!b)return;b.disabled=on;b.classList.toggle('busy',on);b.setAttribute('aria-busy',String(on))}
function done(form,html){const box=document.createElement('div');box.className='doneMsg';box.innerHTML=html;form.replaceWith(box);box.parentElement.querySelectorAll('[data-act=access]').forEach(b=>b.remove())}
let session=null
try{session=JSON.parse(localStorage.getItem(sessionKey)||'null')}catch{}
let returning=null
// Links de confirmação e de redefinição de senha voltam com o token no hash.
if(/[#&](access_token|error)=/.test(location.hash)){
 const p=new URLSearchParams(location.hash.slice(1))
 if(p.get('access_token'))keep({access_token:p.get('access_token'),refresh_token:p.get('refresh_token'),expires_at:Number(p.get('expires_at'))||Math.floor(Date.now()/1000)+Number(p.get('expires_in')||3600)})
 returning=p.get('error')?'error':p.get('type')
 history.replaceState(null,'',location.pathname+location.search)
}
function keep(s){session=s;try{s?localStorage.setItem(sessionKey,JSON.stringify(s)):localStorage.removeItem(sessionKey)}catch{}}
const here=()=>location.origin+location.pathname
async function call(path,{method='POST',body,auth=true,timeout=12000}={}){
 if(auth&&!session)throw 401
 if(auth&&session.expires_at-60<Date.now()/1000)await refresh()
 const headers={apikey:SUPABASE_KEY,'Content-Type':'application/json'}
 if(auth)headers.Authorization='Bearer '+session.access_token
 const r=await fetch(SUPABASE_URL+path,{method,headers,body:body&&JSON.stringify(body),signal:AbortSignal.timeout(timeout)})
 const text=await r.text(),data=text?JSON.parse(text):null
 if(!r.ok){
  if(data?.code==='40001')throw 409
  if(data?.error_code==='user_already_exists')throw 409
  if(data?.error_code==='email_not_confirmed')throw 'confirm'
  if(data?.error_code==='weak_password')throw 'weak'
  if(r.status===401||data?.error_code==='invalid_credentials'||data?.error==='invalid_grant')throw 401
  throw r.status
 }
 return data
}
async function refresh(){
 const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token}),signal:AbortSignal.timeout(12000)})
 if(r.status===400||r.status===401){keep(null);throw 401}
 if(!r.ok)throw r.status
 keep(await r.json())
}
async function load(){
 const me=await call('/auth/v1/user',{method:'GET'})
 const member=await call('/rest/v1/members?select=user_id&user_id=eq.'+me.id,{method:'GET'})
 if(!member.length&&!(me.user_metadata?.invite&&await call('/rest/v1/rpc/redeem_invite',{body:{p_code:me.user_metadata.invite}})))throw 'invite'
 const rows=await call('/rest/v1/states?select=payload,rev&user_id=eq.'+me.id,{method:'GET'})
 let data,draft=null
 try{draft=JSON.parse(localStorage.getItem(draftKey)||'null')}catch{}
 if(rows.length)data={state:rows[0].payload,rev:rows[0].rev}
 else data={state:draft?.email===me.email?draft.state:fresh((me.user_metadata?.name||'').slice(0,16)||'Você'),rev:0,first:true}
 try{localStorage.removeItem(draftKey)}catch{}
 return {id:me.id,email:me.email,...data}
}
// Conversa com a IA pela função "assistente" do Supabase (Gemini). Só para membros do beta.
async function askAI(agent,message,history,memory=[],context=[]){return call('/functions/v1/assistente',{body:{agent,message,history,memory,context},timeout:30000})}
// Lembretes por notificação: inscreve este aparelho na função "lembretes".
const Push={
 supported:()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,
 installed:()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
 on:()=>{try{return localStorage.getItem('unyo.push')==='1'}catch{return false}},
 async enable(){
  if(!Push.supported())throw /iPhone|iPad/.test(navigator.userAgent)&&!Push.installed()?'instalar':'suporte'
  if(await Notification.requestPermission()!=='granted')throw 'negado'
  const reg=await navigator.serviceWorker.ready
  const {key}=await call('/functions/v1/lembretes',{body:{action:'key'}})
  const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(key.length/4)*4,'='))
  const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})
  await call('/functions/v1/lembretes',{body:{action:'subscribe',subscription:sub.toJSON()}})
  try{localStorage.setItem('unyo.push','1')}catch{}
  await call('/functions/v1/lembretes',{body:{action:'test'}}).catch(()=>{})
 },
 // Avisa pessoas do Family ou do Business (o servidor confere se são do mesmo grupo).
 group(kind,to,text,tag=''){if(!to?.length||!text)return;call('/functions/v1/lembretes',{body:{action:'group',kind,to,text,tag}}).catch(()=>{})},
 async disable(){
  const sub=await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if(sub){await call('/functions/v1/lembretes',{body:{action:'unsubscribe',endpoint:sub.endpoint}}).catch(()=>{});await sub.unsubscribe().catch(()=>{})}
  try{localStorage.removeItem('unyo.push')}catch{}
 }}
function reminders(){
 const on=Push.on()
 modal('Lembretes','<p>'+(on?'Os lembretes estão ligados neste aparelho.':'Receba um aviso quando uma tarefa com horário estiver chegando.')+'</p><p class="fine">Incluem tarefas com horário, hábitos programados, avisos da Vivi e vencimentos do Nico. No iPhone, a Unyo precisa estar instalada na tela de início (iOS 16.4 ou mais novo).</p><div role="alert" id="authError"></div>'+
  (on?btn('push-off',0,'Desligar lembretes','wide link'):'<button class="primary wide" data-act="push-on" data-v="0">Ligar lembretes</button>'))
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act^="push-"]');if(!b)return
 const err=$('#authError')
 if(b.dataset.act==='push-off'){await Push.disable();reminders();return note('Lembretes desligados')}
 busy(b,true);if(err)err.textContent=''
 try{await Push.enable();reminders();note('Lembretes ligados')}
 catch(x){busy(b,false);if(err)err.textContent=({instalar:'No iPhone, adicione a Unyo à tela de início (Compartilhar → Adicionar à Tela de Início) e abra por lá.',suporte:'Este navegador não recebe notificações.',negado:'As notificações estão bloqueadas. Libere nos ajustes do aparelho.',403:'Ative sua conta com o convite.'})[x]||'Não foi possível ligar agora. Tente de novo.'}
})
function syncStatus(){
 const b=$('#sync')
 if(b)b.textContent=conflict?'Conflito · Revisar':pending?(writing?'Salvando…':'Tentar sincronizar'):'Salvo na conta'
}
async function flush(){
 if(!user||writing||!pending||conflict)return
 writing=true;syncStatus()
 const copy=JSON.stringify(state)
 try{
  revision=await call('/rest/v1/rpc/save_state',{body:{p_rev:revision,p_state:state}})
  pending=copy!==JSON.stringify(state)
 }catch(e){
  if(e===403)return askInvite()
  // Limite de 2 MB por conta: dizer a verdade em vez de culpar a internet.
  if(e===413){writing=false;syncStatus();return warn('Sua conta chegou ao limite de espaço. Apague cartões, redações, listas ou memórias antigas para voltar a salvar.')}
  conflict=[401,409].includes(e)
  note(e===401?'Sua sessão expirou. Entre de novo para salvar.':e===409?'Você mexeu na conta em outro aparelho. Toque em “Recarregar” para ver a versão mais nova.':'Sem conexão. Vamos salvar assim que a internet voltar.')
  return
 }finally{writing=false;syncStatus()}
 if(pending)flush()
}
function syncNow(){
 if(conflict)return modal('Versão mais nova disponível','<p>Sua conta foi alterada em outro aparelho. Recarregue para ver a versão mais nova. O que você mudou aqui desde a última vez que salvou será descartado.</p>'+btn('reload',0,'Recarregar','primary wide'))
 if(pending)flush()
 else location.reload()
}
function enter(data){
 user={id:data.id,email:data.email};revision=data.rev
 state=data.state;view=0;date=day();dlg.close();render()
 if(data.first){pending=true;flush()}
 if(typeof Onboard!=='undefined')Onboard.maybe()
}
function access(mode='login'){
 const reg=mode==='register',reset=mode==='recover'
 modal(reg?'Criar conta':reset?'Recuperar acesso':'Entrar na Unyo',
  '<div class="authHello">'+face(reset?2:6,53)+'<div><b>'+(reg?'Como posso te chamar?':reset?'Vamos recuperar seu acesso.':'Que bom ter você aqui!')+'</b><small>'+(reset?'Enviaremos um link para criar outra senha.':'Beta fechado. Use dados fictícios e uma senha exclusiva.')+'</small></div></div><form>'+
  (reg?field('Seu nome ou apelido','name','','text','required maxlength="16" autocomplete="given-name"')+
  field('Código de convite','invite','','text','required autocapitalize="characters" autocomplete="off" maxlength="14" placeholder="Recebido da equipe Unyo"')+
'':'')+
  field('E-mail','email','','email','required autocomplete="username" maxlength="254"')+
  (reset?'':'<div class="passwordField">'+field('Senha','password','','password','required minlength="10" maxlength="72" placeholder="Pelo menos 10 caracteres" autocomplete="'+(mode==='login'?'current':'new')+'-password"')+btn('showPass',0,eyeMarkup(true)+' senha','link passToggle','Mostrar senha')+'</div>')+
  (reg?'<p class="fine">Ao criar a conta você concorda com a <a href="privacidade.html" target="_blank" rel="noopener">política de privacidade</a> do beta.</p>':'')+'<div role="alert" id="authError"></div>'+submit(reg?'Criar minha conta':reset?'Enviar link':'Entrar')+'</form>'+
  (mode==='login'?btn('access','register','Criar conta','wide link')+btn('access','recover','Esqueci minha senha','wide link'):btn('access','login','Já tenho conta','wide link')),async d=>{
    const form=$('#inside form'),button=form.querySelector('button.primary'),error=$('#authError')
    busy(button,true);error.textContent=''
    const email=d.email.trim().toLowerCase()
    try{
     if(reset){
      await call('/auth/v1/recover?redirect_to='+encodeURIComponent(here()),{auth:false,body:{email}})
      return done(form,'<p>Se houver uma conta com '+esc(email)+', você vai receber um link para criar uma nova senha. Abra o link neste aparelho.</p>')
     }
     if(reg){
      const st=fresh(d.name.trim());st.onboarded=false
      try{localStorage.setItem(draftKey,JSON.stringify({email,state:st}))}catch{}
      const r=await call('/auth/v1/signup?redirect_to='+encodeURIComponent(here()),{auth:false,body:{email,password:d.password,data:{name:d.name.trim(),invite:d.invite.trim()}}})
      if(!r.access_token)return done(form,'<p>Enviamos um link para '+esc(email)+'. Abra o link para ativar a conta e entrar. Se não chegar em alguns minutos, confira o spam.</p>')
      keep(r)
     }else keep(await call('/auth/v1/token?grant_type=password',{auth:false,body:{email,password:d.password}}))
     enter(await load());if(location.hash)Desk.restore()
    }catch(e){if(e==='invite')return askInvite();busy(button,false);error.textContent=({401:'E-mail ou senha incorretos. Se não lembra a senha, toque em “Esqueci minha senha”.',409:'E-mail já cadastrado. Tente entrar.',confirm:'Confirme o e-mail pelo link que enviamos antes de entrar.',weak:'Escolha uma senha mais forte.',400:'Verifique os campos.',422:'Verifique os campos.',429:'Muitas tentativas. Aguarde alguns minutos.'})[e]||'Servidor indisponível. Confira a conexão.'}
  })
 dlg.classList.add('authSheet')
 const form=dlg.querySelector('form')
 const password=form.querySelector('[name=password]')
 if(password){
  const hint=document.createElement('small')
  hint.className='passwordHint'
  password.closest('.passwordField').after(hint)
  password.oninput=()=>{
   const n=password.value.length
   hint.textContent=!reg||!n?'':n>=10?'✓ Tamanho mínimo atingido':(10-n===1?'Falta 1 caractere':'Faltam '+(10-n)+' caracteres')
   hint.classList.toggle('validLength',n>=10)
  }
 }
 if(reg)form.elements.namedItem('name').oninput=e=>{
  const name=e.target.value.trim().split(/\s+/)[0]
  dlg.querySelector('.authHello b').textContent=name?'Prazer, '+name+'!':'Como posso te chamar?'
 }
}
function newPassword(){
 modal('Nova senha','<p>Escolha a nova senha da sua conta.</p><form>'+field('Nova senha','password','','password','required minlength="10" maxlength="72" placeholder="Pelo menos 10 caracteres" autocomplete="new-password"')+'<div role="alert" id="authError"></div>'+submit('Salvar senha')+'</form>',async d=>{
  const button=$('#inside form button'),error=$('#authError')
  busy(button,true);error.textContent=''
  try{await call('/auth/v1/user',{method:'PUT',body:{password:d.password}});await call('/auth/v1/logout?scope=others').catch(()=>{});dlg.close();note('Senha alterada.')}
  catch(e){busy(button,false);error.textContent=e==='weak'?'Escolha uma senha mais forte.':e===422?'Use uma senha diferente da anterior.':'Não foi possível salvar. Tente de novo.'}
 })
}
async function signOut(){
 // Sincroniza o que falta antes de sair; só não sai se não conseguir salvar.
 if(pending){if(conflict)return syncNow();syncNow();for(let i=0;i<40&&pending;i++)await new Promise(r=>setTimeout(r,100));if(pending)return note('Ainda salvando suas mudanças. Tente sair de novo em instantes.')}
 try{await call('/auth/v1/logout').catch(e=>{if(e!==401)throw e});keep(null);try{for(const k of Object.keys(localStorage))if(k.startsWith('unyo.grp.'))localStorage.removeItem(k)}catch{};Desk.leave();location.reload()}catch{note('Reconecte para sair com segurança.')}
}
async function boot(){
 if(session){
  try{enter(await load())}
  catch(e){if(e==='invite'){render();askInvite()}else{if(e===401)keep(null);render();if(e!==401)note('Não foi possível carregar a conta. Confira a conexão.')}}
 }else render()
 if(returning==='recovery'&&user)newPassword()
 else if(returning==='error')note('Link expirado ou inválido. Peça um novo.')
}
// Beta fechado: só quem tem convite válido grava dados na conta.
function askInvite(){
 modal('Beta fechado','<p>A Unyo está em beta fechado. Informe o código de convite para ativar sua conta.</p><form>'+field('Código de convite','invite','','text','required autocapitalize="characters" autocomplete="off" maxlength="14"')+'<div role="alert" id="authError"></div>'+submit('Ativar conta')+'</form>'+btn('logout',0,'Sair','wide link'),async d=>{
  const button=$('#inside form button'),error=$('#authError')
  busy(button,true);error.textContent=''
  try{
   if(!await call('/rest/v1/rpc/redeem_invite',{body:{p_code:d.invite}})){busy(button,false);error.textContent='Código inválido ou já usado.';return}
   enter(await load())
  }catch(e){busy(button,false);error.textContent=e===400?'Muitas tentativas. Tente de novo em uma hora.':'Não foi possível validar. Confira a conexão.'}
 })
}
function exportData(){
 const blob=new Blob([JSON.stringify({conta:user?.email||null,exportado_em:new Date().toISOString(),dados:state},null,1)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='unyo-meus-dados.json';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
function deleteAccount(){
 modal('Excluir conta','<p>Isso apaga sua conta <b>'+esc(user.email)+'</b> e todos os dados salvos nela, de forma definitiva. Se quiser guardar uma cópia, exporte seus dados antes.</p><form>'+field('Digite EXCLUIR para confirmar','confirm','','text','required autocomplete="off"')+'<div role="alert" id="authError"></div>'+'<button class="primary wide" style="background:#da445c;color:#fff">Excluir definitivamente</button></form>'+btn('export',0,'Exportar meus dados','wide link'),async d=>{
  const button=$('#inside form button'),error=$('#authError')
  if(d.confirm.trim().toUpperCase()!=='EXCLUIR'){error.textContent='Digite EXCLUIR para confirmar.';return}
  busy(button,true);error.textContent=''
  try{if(typeof Files!=='undefined')await Files.wipe();await call('/rest/v1/rpc/delete_my_account',{body:{}});if(typeof SolListas!=='undefined')await SolListas.Photos.clear('account-'+user.id);pending=false;keep(null);try{localStorage.removeItem('unyo.pix');localStorage.removeItem('unyo.weather');localStorage.removeItem(key);for(const k of Object.keys(localStorage))if(k.startsWith('unyo.grp.'))localStorage.removeItem(k)}catch{};Desk.leave();location.reload()}
  catch{busy(button,false);error.textContent='Não foi possível excluir agora. Tente de novo.'}
 })
}
function welcome(){
 if(user||session||sessionStorage.guest||localStorage.getItem(key))return ''
 return '<section class="guestBar">'+btn('access','register','Criar conta','primary')+btn('access','login','Entrar','soft')+(new URLSearchParams(location.search).has('exemplos')?btn('guest',0,'Explorar com exemplos','link'):'')+'</section>'
}
window.addEventListener('online',flush)
// Sincronização automática: ao voltar ao app (e a cada minuto com ele aberto), busca a versão
// salva por outro aparelho. Só troca o estado quando não há nada local esperando para salvar.
let checking=false
async function pull(){
 if(!user||pending||writing||conflict||checking||document.hidden)return
 checking=true
 try{
  const rows=await call('/rest/v1/states?select=rev&user_id=eq.'+user.id,{method:'GET'})
  if(rows[0]&&rows[0].rev>revision&&!pending&&!writing){
   const full=await call('/rest/v1/states?select=payload,rev&user_id=eq.'+user.id,{method:'GET'})
   if(full[0]&&!pending&&!writing){
    state=full[0].payload;revision=full[0].rev
    if(!dlg.open){render(false);note('Atualizado com o outro aparelho')}
   }
  }
 }catch{}finally{checking=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()})
setInterval(pull,60000)

window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=true}})

function changeEmail(){
 if(!user)return
 modal('Trocar e-mail','<p>Endereço atual · '+esc(user.email)+'</p><form>'+field('Novo e-mail','email','','email','required maxlength="254" autocomplete="email"')+
 '<p class="fine">Pode ser preciso confirmar a mudança nas duas caixas de entrada.</p>'+submit('Solicitar alteração')+'</form>',async data=>{
  const email=data.email.trim().toLowerCase(),button=$('#inside form button')
  if(email===user.email)return warn('Este já é seu e-mail.')
  busy(button,true)
  try{
   const result=await call('/auth/v1/user?redirect_to='+encodeURIComponent(here()),{method:'PUT',body:{email}})
   if(result?.email===email)user.email=email
   if(button.isConnected){profile();note(user.email===email?'E-mail alterado':'Confira os links de confirmação por e-mail.')}
  }catch{busy(button,false);warn('Não foi possível alterar o e-mail. Confira o endereço e tente mais tarde.')}
 })
}
function helpPage(){
 modal('Ajuda','<p>Unyo · beta 0.55</p><details open><summary>Onde encontro cada área?</summary><p>Em Equipe, toque no nome do assistente. O seletor no topo troca de área.</p></details>'+
 '<details><summary>Como registrar pelo chat?</summary><p>Escreva “gastei 50 no mercado” ou “bebi 300 ml”. Confira a sugestão e toque em Confirmar. Para corrigir, use Editar ou Desfazer.</p></details>'+
 '<details><summary>Onde ficam os dados?</summary><p>Como visitante, os dados ficam neste navegador. Com conta ativada, sincronizam com a nuvem. Você pode exportá-los no Perfil.</p></details>'+
 btn('feedback',0,'Enviar sugestão','primary wide'))
}
function feedback(){
 modal('Enviar sugestão','<form><label>Sua sugestão<textarea required maxlength="1000" rows="6" name="message"></textarea></label>'+
 '<p class="fine">A equipe recebe apenas este texto e a versão do app. Evite incluir informações pessoais.</p>'+submit('Enviar sugestão')+'</form>',async d=>{
  const button=$('#inside form button')
  if(!d.message.trim())return warn('Digite uma sugestão.')
  busy(button,true)
  try{
   await call('/rest/v1/rpc/unyo_feedback',{body:{p_message:d.message,p_version:'0.55'},auth:false})
   if(button.isConnected){profile();note('Sugestão enviada. Obrigado!')}
  }catch{busy(button,false);warn('Não foi possível enviar agora. Seu texto continua aqui.')}
 })
}
