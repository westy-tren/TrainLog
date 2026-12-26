// Работает только внутри Telegram Mini App; в APK и обычном браузере ничего не делает
(()=>{
if(!location.hash.includes('tgWebApp'))return;
function sync(cloud){
  const call=(method,...args)=>new Promise((ok,fail)=>cloud[method](...args,(e,v)=>e?fail(e):ok(v)));
  const sig=()=>JSON.stringify({...db,updated:0}),local=persist;
  let last=sig(),meta=null,timer,ready=false,queue=Promise.resolve();
  async function push(){
    // пишем частями в свободный слот, потом переключаем на него, чтобы обрыв не портил копию
    const text=JSON.stringify(db).replace(/[\ud800-\udfff]/g,c=>'\\u'+c.charCodeAt(0).toString(16));
    const p=meta?.p==='a'?'b':'a',n=Math.ceil(text.length/4000),t=db.updated||0;
    for(let i=0;i<n;i++)await call('setItem',p+i,text.slice(i*4000,(i+1)*4000));
    await call('setItem','meta',JSON.stringify({p,n,t}));meta={p,n,t};
  }
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{queue=queue.then(push).catch(()=>showToast('Не удалось сохранить в облако'))},1500)};
  persist=()=>{const now=sig();if(now!==last){last=now;db.updated=Date.now();if(ready)schedule()}local()};
  (async()=>{
    const mine=db.updated||0;
    meta=JSON.parse(await call('getItem','meta')||'null');
    if(meta&&meta.t>mine){
      const keys=Array.from({length:meta.n},(_,i)=>meta.p+i),parts=await call('getItems',keys);
      db=JSON.parse(keys.map(k=>parts[k]).join(''));local();last=sig();render();
    }
    ready=true;
    if(!meta||(db.updated||0)>meta.t)schedule();
  })().catch(()=>showToast('Облако Telegram недоступно'));
}
const script=document.createElement('script');
script.src='https://telegram.org/js/telegram-web-app.js';
script.onload=()=>{
  const tg=Telegram.WebApp;tg.ready();tg.expand();
  if(tg.isVersionAtLeast('7.7'))tg.disableVerticalSwipes();
  if(tg.isVersionAtLeast('6.9')){tg.setHeaderColor('#eceef2');tg.setBackgroundColor('#eceef2');if(!localStorage.getItem('tl_auth'))sync(tg.CloudStorage)}
  exportData=()=>navigator.clipboard.writeText(JSON.stringify(db)).then(()=>showToast('Копия скопирована, вставь в «Избранное»'),()=>showToast('Не удалось скопировать'));
};
document.head.append(script);
})();
