// Календарь, дни отдыха и функции в духе Hevy
document.head.insertAdjacentHTML('beforeend',`<style>
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center;margin-top:12px}
.cal button{padding:0;aspect-ratio:1;background:var(--panel2);color:var(--text)}
.cal button.done{background:var(--accent);color:#171717}.cal button.rest{background:#2f5d8a}.cal button.sel{box-shadow:inset 0 0 0 2px #fff}
.bars{display:flex;align-items:flex-end;gap:4px;height:44px;margin-top:8px}.bars i{width:14px;background:var(--accent);border-radius:3px}
#workout>.card:last-child{position:sticky;bottom:86px;z-index:3;box-shadow:0 -4px 20px #0008}
</style>`);
const day=t=>new Date(t).toLocaleDateString('sv');
const valid=s=>s.done||+s.reps>0;
const key=n=>n.trim().toLowerCase();
const volume=sets=>sets.reduce((a,s)=>a+(+s.weight||0)*(+s.reps||0),0);
const setText=s=>`${esc(s.weight||0)}×${esc(s.reps||0)}`;
let month=new Date(),picked=day(Date.now()),restTime=90;month.setDate(1);
function prevSets(name){for(const w of db.history){const e=w.exercises.find(e=>key(e.name)===key(name)),s=e?e.sets.filter(valid):[];if(s.length)return s}return[]}
function records(){const r={};[...db.history].reverse().forEach(w=>w.exercises.forEach(e=>{const sets=e.sets.filter(valid),max=Math.max(0,...sets.map(s=>+s.weight||0));if(!max)return;const o=r[key(e.name)]||={name:e.name,max:0,rm:0,log:[]};o.max=Math.max(o.max,max);o.rm=Math.max(o.rm,...sets.map(s=>(+s.weight||0)*(+s.reps>1?1+s.reps/30:1)));o.log.push(max)}));return r}

document.querySelector('#history h2').textContent='Календарь';
document.querySelector('#home [onclick*=history]').textContent='Календарь';
document.querySelector('nav [data-page=history]').innerHTML='<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>Календарь';
document.getElementById('profile').insertAdjacentHTML('beforeend','<div class="card"><b>Рекорды и прогресс</b><div id="records"></div></div>');
document.getElementById('workoutTitle').parentElement.insertAdjacentHTML('afterend','<div id="liveStats" class="muted"></div>');

renderHistory=function(){
  db.rest||={};
  const y=month.getFullYear(),m=month.getMonth(),trained=new Set(db.history.map(w=>day(w.start)));
  let cells=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')+'<i></i>'.repeat((new Date(y,m,1).getDay()+6)%7);
  for(let d=1;d<=new Date(y,m+1,0).getDate();d++){const k=day(new Date(y,m,d));cells+=`<button class="${trained.has(k)?'done':db.rest[k]?'rest':''}${k===picked?' sel':''}" onclick="pickDay('${k}')">${d}</button>`}
  const details=db.history.filter(w=>day(w.start)===picked).map(w=>`<div class="item"><div class="row"><b>${esc(w.name)}</b><button class="ghost" onclick="deleteWorkout(${+w.start})">Удалить</button></div><div class="muted">${w.end>w.start?Math.round((w.end-w.start)/60000)+' мин · ':''}объём ${volume(w.exercises.flatMap(e=>e.sets.filter(valid)))} кг</div>${w.exercises.map(e=>`<div>${esc(e.name)}: <span class="muted">${e.sets.filter(valid).map(setText).join(', ')||'—'}</span></div>`).join('')}</div>`).join('');
  document.getElementById('historyList').innerHTML=`<div class="card"><div class="row"><button class="secondary" onclick="moveMonth(-1)">‹</button><b>${month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</b><button class="secondary" onclick="moveMonth(1)">›</button></div><div class="cal">${cells}</div><p class="muted">🟧 тренировка · 🟦 отдых</p></div><div class="card"><b>${new Date(picked+'T12:00').toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'})}</b>${details||`<p class="muted">${db.rest[picked]?'😴 День отдыха':'Записей нет'}</p><button class="secondary" onclick="toggleRest()">${db.rest[picked]?'Убрать отметку':'✓ Отметить отдых'}</button>`}</div>`;
  const list=Object.values(records());
  document.getElementById('records').innerHTML=list.length?list.map(r=>`<div class="item"><b>${esc(r.name)}</b><div class="muted">Лучший вес ${r.max} кг · разовый максимум ≈ ${Math.round(r.rm)} кг</div><div class="bars">${r.log.slice(-10).map(v=>`<i style="height:${v/r.max*100}%"></i>`).join('')}</div></div>`).join(''):'<div class="empty">Появятся после первой тренировки с весом</div>';
};
function pickDay(k){picked=k;renderHistory()}
function moveMonth(n){month.setMonth(month.getMonth()+n);renderHistory()}
function toggleRest(){if(db.rest[picked])delete db.rest[picked];else db.rest[picked]=1;save()}
async function deleteWorkout(t){if(await askConfirm('Удалить тренировку?')){db.history=db.history.filter(w=>w.start!==t);save()}}

function stats(){if(!db.current)return;const done=db.current.exercises.flatMap(e=>e.sets).filter(s=>s.done);document.getElementById('liveStats').textContent=`Подходов: ${done.length} · объём: ${volume(done)} кг`}
const baseExercises=renderExercises,baseUpdate=updateSet,baseToggle=toggleSet,baseTimer=startTimer,baseFinish=finishWorkout;
renderExercises=function(){
  baseExercises();if(!db.current)return;
  document.querySelectorAll('#exerciseList .item').forEach((el,i)=>{
    const prev=prevSets(db.current.exercises[i].name);if(!prev.length)return;
    el.querySelectorAll('.setrow').forEach((row,j)=>{const p=prev[j-1];if(j&&p){const [w,n]=row.querySelectorAll('input');w.placeholder=p.weight||0;n.placeholder=p.reps||0}});
    el.firstElementChild.insertAdjacentHTML('afterend',`<small>Прошлый раз: ${prev.map(setText).join(', ')}</small>`);
  });
  stats();
};
updateSet=(i,j,k,v)=>{baseUpdate(i,j,k,v);stats()};
startTimer=s=>{restTime=s;baseTimer(s)};
toggleSet=(i,j)=>{const e=db.current.exercises[i],s=e.sets[j];if(!s.done){const p=prevSets(e.name)[j];if(p){s.weight||=p.weight;s.reps||=p.reps}startTimer(restTime)}baseToggle(i,j)};
finishWorkout=function(){
  if(!db.current)return;
  const before=records();
  if(db.rest&&db.current.exercises.some(e=>e.sets.some(valid)))delete db.rest[day(db.current.start)];
  stopTimer();baseFinish();
  const pr=Object.entries(records()).filter(([k,r])=>before[k]&&r.max>before[k].max).map(([,r])=>r.name);
  if(pr.length)showToast('🏆 Новый рекорд: '+pr.join(', '));
};
render();
