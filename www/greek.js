// Светлая греческая тема, новое меню и периодизация по неделям
const svgUrl=(box,body)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${box}' fill='none'>${body}</svg>`)}")`;
document.head.insertAdjacentHTML('beforeend',`<style>
:root{--bg:#eceef2;--panel:#fff;--panel2:#e4e6ec;--text:#1c1f26;--muted:#666c78;--accent:#e8701a;--line:#d6d9e0;color-scheme:light}
body{padding-bottom:112px}button{color:#fff}
header{padding-bottom:16px}
.card{box-shadow:0 4px 14px #6b5a3318}.tag{background:#ffe7d3}
.hero{position:relative;overflow:hidden;border-color:#b8913a;color:#fff;background:${svgUrl('0 0 100 96',"<path d='M4 30L50 6l46 24zM10 37h80M18 43v43M39 43v43M61 43v43M82 43v43M8 92h84' stroke='#e9c46a' stroke-opacity='.35' stroke-width='4'/>")} right 4px bottom 4px/125px no-repeat,linear-gradient(135deg,#2b2f38,#17191e)}
.hero>*{position:relative;z-index:1}.hero>.art{position:absolute;z-index:0;right:0;bottom:0;width:45%;height:100%;object-fit:cover;opacity:.45}
.hero .eyebrow,.hero .muted{color:#e8dfc8}.hero button{background:#e9c46a;color:#23303f}
input,select,.dialog input{background:#fff;border-color:var(--line)}.dialog{background:var(--panel);border-color:var(--line)}.dialogActions .secondary{color:var(--text)}
nav{left:10px;right:10px;bottom:calc(8px + env(safe-area-inset-bottom));padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:24px;box-shadow:0 8px 24px #4a3a1a30;display:grid;grid-template-columns:repeat(5,1fr);align-items:center}
nav button{min-width:0}nav button.active{background:#ffe7d3}
nav button.go{width:62px;height:62px;padding:0;margin:-32px auto 0;border-radius:50%;background:var(--accent);color:#fff;border:4px solid var(--bg)}nav .go svg{margin:auto;width:28px;height:28px}
.chips{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:8px}.chips button{background:var(--panel2);border:1px solid var(--line);padding:9px 0;font-size:12px}
.cal button.done{color:#fff}.cal button.sel{box-shadow:inset 0 0 0 3px #1c1f26}
#workout>.card:last-child{bottom:104px}#toast{bottom:120px}
#splash{background:var(--bg)}#splash svg{fill:#1c1f26}#splash path{stroke:var(--accent)}
</style>`);
const TYPES={light:['Лёгкая','#3f7a4c',.6],mid:['Средняя','#94691a',.72],heavy:['Тяжёлая','#b5432a',.85],max:['Проходка','#6b4a9c',1]};
const monday=t=>{const d=new Date(t);d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d)};
const short=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const chips=k=>`<div class="chips">${Object.entries(TYPES).map(([t,[n,c]])=>`<button style="${db.weeks?.[k]===t?`background:${c};color:#fff`:`color:${c}`}" onclick="setWeek('${k}','${t}')">${n}</button>`).join('')}</div>`;
function setWeek(k,t){db.weeks||={};if(db.weeks[k]===t)delete db.weeks[k];else db.weeks[k]=t;save()}

const hero=document.querySelector('#home .hero');
hero.insertAdjacentHTML('afterbegin','<img class="art" src="statue.jpg" alt="" onerror="this.remove()">');
hero.insertAdjacentHTML('afterend','<div class="card" id="weekCard"></div>');
document.querySelector('nav [data-page=plan]').insertAdjacentHTML('afterend','<button class="go" onclick="startWorkout()" aria-label="Тренировка"><svg viewBox="0 0 24 24"><path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/></svg></button>');

const prevHistory=renderHistory,prevExercises=renderExercises,prevStart=startWorkout;
renderHistory=function(){
  prevHistory();
  const d=new Date(month);d.setDate(1-(d.getDay()+6)%7);
  const end=new Date(month.getFullYear(),month.getMonth()+1,0,23,59);
  let rows='';
  for(;d<=end;d.setDate(d.getDate()+7)){const k=day(d),e=new Date(d);e.setDate(e.getDate()+6);rows+=`<div class="item"><small>${short(d)} – ${short(e)}${k===monday(Date.now())?' · сейчас':''}</small>${chips(k)}</div>`}
  document.querySelector('#historyList .card').insertAdjacentHTML('afterend',`<div class="card"><b>Периодизация по неделям</b>${rows}</div>`);
  document.getElementById('weekCard').innerHTML=`<b>Нагрузка этой недели</b>${chips(monday(Date.now()))}`;
};
renderExercises=function(){
  prevExercises();
  const t=db.current&&db.weeks?.[monday(db.current.start)];if(!t)return;
  const [name,color,part]=TYPES[t],rec=records();
  document.querySelectorAll('#exerciseList .item').forEach((el,i)=>{const r=rec[key(db.current.exercises[i].name)];el.firstElementChild.insertAdjacentHTML('afterend',`<div style="color:${color};font-size:12px">Неделя: ${name.toLowerCase()}${r?` · ориентир ${Math.round(r.rm*part/2.5)*2.5} кг`:''}</div>`)});
};
startWorkout=()=>{if(!db.current&&db.programs.length>1){showPage('plan');showToast('Выбери программу')}else prevStart()};
render();
