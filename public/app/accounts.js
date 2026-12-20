let user=null,revision=0,pending=false,writing=false,conflict=false
async function request(action,data={}){
 const r=await fetch('./api/'+action,{method:'POST',headers:{'X-Unyo':'1','Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw r.status
 return r.json()
}
function syncStatus(){
 const b=$('#sync')
 if(b)b.textContent=conflict?'Conflito · Revisar':pending?(writing?'Salvando…':'Tentar sincronizar'):'Salvo na conta'
}
async function flush(){
 if(!user||writing||!pending||conflict)return
 writing=true;syncStatus()
 const copy=JSON.stringify(state)
 try{
  await request('save',{id:user.id,rev:revision,state})
  revision++
  pending=copy!==JSON.stringify(state)
 }catch(e){
  conflict=[401,403,409].includes(e)
  note(conflict?'Sessão ou dados mudaram. Revise a sincronização.':'Não salvo. Reconecte e tente sincronizar antes de sair.')
  return
 }finally{writing=false;syncStatus()}
 if(pending)flush()
}
function syncNow(){
 if(conflict)return modal('Dados alterados','<p>Outra sessão mudou. Recarregar descarta alterações não sincronizadas nesta aba.</p>'+btn('reload',0,'Recarregar conta','primary wide'))
 if(pending)flush()
 else location.reload()
}
function enter(data){
 user={id:data.id,email:data.email};revision=data.rev
 state=data.state;view=0;date=day();dlg.close();render()
 if(data.code)modal('Código de recuperação','<p>Guarde este código em um lugar seguro. Ele substitui o e-mail de recuperação nesta versão e só aparece uma vez.</p><code class="backup">'+esc(data.code)+'</code>'+btn('close',0,'Guardei meu código','primary wide'))
}
function access(mode='login'){
 const reg=mode==='register',reset=mode==='recover'
 modal(reg?'Criar conta':reset?'Recuperar acesso':'Entrar na Unyo',
  '<div class="welcome">'+face(6,66)+face(0,61)+face(1,60)+'</div><p>Versão de teste em servidor temporário. Use dados fictícios e uma senha exclusiva.</p><form>'+
  (reg?field('Como quer ser chamado?','name','','text','required maxlength="16" autocomplete="given-name"')+
  '<label>Por onde começar?<select name="focus"><option value="">Escolher depois</option><option>Organizar meus gastos</option><option>Criar uma rotina de leitura</option><option>Planejar o dia</option></select></label>':'')+
  field('E-mail','email','','email','required autocomplete="username" maxlength="254"')+
  (reset?field('Código de recuperação','code','','text','required autocapitalize="none"'):'')+
  field(reset?'Nova senha':'Senha','password','','password','required minlength="10" maxlength="256" placeholder="Pelo menos 10 caracteres" autocomplete="'+(mode==='login'?'current':'new')+'-password"')+
  '<div role="alert" id="authError"></div>'+submit(reg?'Criar minha conta':reset?'Redefinir senha':'Entrar')+'</form>'+
  (mode==='login'?btn('access','register','Criar conta','wide link')+btn('access','recover','Esqueci minha senha','wide link'):btn('access','login','Já tenho conta','wide link')),async d=>{
    const form=$('#inside form'),button=form.querySelector('button'),error=$('#authError')
    button.disabled=true;error.textContent='Aguarde…'
    if(reg){
     d.state=fresh(d.name.trim())
     if(d.focus==='Criar uma rotina de leitura')d.state.habits.push({name:'Ler 10 minutos',days:[]})
     else if(d.focus)d.state.tasks.push({name:d.focus,time:'',agent:d.focus==='Planejar o dia'?2:1,date:day(),done:false})
    }
    try{enter(await request(mode,d));if(location.hash)Desk.restore()}
    catch(e){button.disabled=false;error.textContent=({401:'Verifique o e-mail e a senha ou código.',409:'E-mail já cadastrado. Tente entrar.',400:'Verifique os campos.',429:'Aguarde um minuto e tente novamente.'})[e]||'Servidor indisponível. Confira a conexão.'}
  })
}
async function signOut(){
 if(pending)return syncNow()
 try{await request('logout');Desk.leave();location.reload()}catch{note('Reconecte para sair com segurança.')}
}
async function boot(){
 try{enter(await request('session'))}
 catch{render();if(!localStorage.getItem(key)&&!sessionStorage.guest)welcome()}
}
function welcome(){
 modal('Boas-vindas à Unyo','<div class="welcome">'+[2,6,0,1].map(i=>face(i,65)).join('')+'</div><p>Organize seus hábitos, sua rotina e suas finanças com a sua equipe.</p>'+btn('access','register','Criar conta','wide primary')+btn('access','login','Entrar','wide link')+btn('guest',0,'Explorar com exemplos','wide link'))
}
window.addEventListener('online',flush)
window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=true}})
