// Аккаунт и синхронизация через Firebase (REST API, без SDK)
(()=>{
const API='AIzaSyB5AT6vuLNikV8kkYUhDPj1QOLq0dE0IPo',PROJECT='trainlog-13756',STORE='tl_auth';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts:';
const ERRORS={EMAIL_EXISTS:'Такая почта уже зарегистрирована',INVALID_LOGIN_CREDENTIALS:'Неверная почта или пароль',WEAK_PASSWORD:'Пароль должен быть от 6 символов',INVALID_EMAIL:'Проверь почту',MISSING_PASSWORD:'Введи пароль',TOO_MANY_ATTEMPTS_TRY_LATER:'Слишком много попыток, подожди',OPERATION_NOT_ALLOWED:'Вход по почте не включён в Firebase'};
let auth=null,token='',expires=0,timer,status='',queue=Promise.resolve();
try{auth=JSON.parse(localStorage.getItem(STORE))}catch{}
const keep=()=>auth?localStorage.setItem(STORE,JSON.stringify(auth)):localStorage.removeItem(STORE);
const sig=()=>JSON.stringify({...db,current:0,updated:0});
function later(){clearTimeout(timer);timer=setTimeout(sync,3000)}
const basePersist=persist;let last=sig();
persist=()=>{basePersist();const now=sig();if(now!==last){last=now;if(auth){auth.dirty=true;keep();later()}}};

async function post(url,body,form){
  const r=await fetch(url+'?key='+API,{method:'POST',headers:{'Content-Type':form?'application/x-www-form-urlencoded':'application/json'},body:form?new URLSearchParams(body):JSON.stringify(body)});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);return j;
}
function setToken(id,seconds){token=id;expires=Date.now()+(seconds-60)*1000}
async function cloud(a,options={}){
  if(Date.now()>=expires){const j=await post('https://securetoken.googleapis.com/v1/token',{grant_type:'refresh_token',refresh_token:a.refresh},true);a.refresh=j.refresh_token;setToken(j.id_token,j.expires_in)}
  const r=await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${a.uid}/app/data`,{...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});
  if(r.status===404&&!options.method)return null;
  if(!r.ok)throw new Error(r.status);return r.json();
}
// объединение: ничего не теряем, при совпадении берём версию с этого устройства
const union=(x,y,k)=>[...new Map([...(x||[]),...(y||[])].map(i=>[i[k],i])).values()];
const merge=(c,l)=>({...c,...l,programs:union(c.programs,l.programs,'id'),history:union(c.history,l.history,'start').sort((a,b)=>b.start-a.start),rest:{...c.rest,...l.rest},weeks:{...c.weeks,...l.weeks}});

async function run(){
  const a=auth;if(!a)return false;
  const remote=await cloud(a);
  if(auth!==a)return false;
  if(document.querySelector('.sheet')){later();return false} // не меняем данные под открытым редактором
  const version=remote?.updateTime||'';
  if(remote&&version!==a.seen){
    const data=JSON.parse(remote.fields.data.stringValue),mixed=a.dirty||!a.seen;
    db=mixed?merge(data,db):{...data,current:db.current};
    a.dirty=mixed;last=sig();basePersist();render();
  }
  a.seen=version;
  if(!remote||a.dirty){
    a.dirty=false;
    try{const saved=await cloud(a,{method:'PATCH',body:JSON.stringify({fields:{data:{stringValue:JSON.stringify({...db,current:null})}}})});a.seen=saved.updateTime}
    catch(e){a.dirty=true;throw e}
  }
  if(auth===a)keep();
  return true;
}
function sync(){
  clearTimeout(timer);
  queue=queue.then(run).then(ok=>{if(ok){status='Синхронизировано в '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});draw()}})
    .catch(()=>{status='Не удалось синхронизировать, записи остались на устройстве';if(auth)draw()});
}

const box=document.createElement('div');box.className='card';
document.getElementById('profile').firstElementChild.after(box);
function draw(){
  box.innerHTML=auth?`<b>Аккаунт</b><p class="muted">${esc(auth.email)}<br>${status}</p><button data-a="sync">Синхронизировать</button> <button class="ghost" data-a="out">Выйти</button>`
  :'<b>Аккаунт и синхронизация</b><input type="email" placeholder="Почта" autocomplete="username"><input type="password" placeholder="Пароль, от 6 символов" autocomplete="current-password"><button data-a="signInWithPassword">Войти</button> <button class="secondary" data-a="signUp">Регистрация</button> <button class="ghost" data-a="reset">Забыл пароль</button>';
}
box.onclick=async e=>{
  const a=e.target.dataset.a;if(!a)return;
  if(a==='sync')return sync();
  if(a==='out'){auth=null;expires=0;keep();return draw()}
  const [email,password]=[...box.querySelectorAll('input')].map(i=>i.value);
  try{
    if(a==='reset'){await post(AUTH+'sendOobCode',{requestType:'PASSWORD_RESET',email:email.trim()});return showToast('Если аккаунт есть, письмо отправлено')}
    const j=await post(AUTH+a,{email:email.trim(),password,returnSecureToken:true});
    auth={email:j.email,uid:j.localId,refresh:j.refreshToken,seen:'',dirty:true};setToken(j.idToken,j.expiresIn);keep();
    status='Синхронизация…';draw();sync();
  }catch(x){showToast(ERRORS[x.message.split(' ')[0]]||'Не получилось, проверь интернет')}
};
document.addEventListener('visibilitychange',()=>{if(auth)sync()});
addEventListener('online',()=>{if(auth)sync()});
if(auth)status='Синхронизация…';
draw();if(auth)sync();
})();
