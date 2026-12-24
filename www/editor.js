// Редактор программ, библиотека упражнений, правка и добавление тренировок
const LIB={
'Грудь':['Жим штанги лёжа','Жим гантелей под углом','Разводка гантелей','Отжимания на брусьях'],
'Спина':['Подтягивания','Тяга штанги в наклоне','Тяга верхнего блока','Тяга гантели одной рукой','Становая тяга'],
'Ноги':['Приседания со штангой','Жим ногами','Румынская тяга','Выпады','Разгибания ног','Сгибания ног','Подъёмы на носки'],
'Плечи':['Жим стоя','Жим гантелей сидя','Махи в стороны','Махи в наклоне'],
'Бицепс':['Подъём штанги на бицепс','Молотки'],
'Трицепс':['Французский жим','Разгибания на блоке'],
'Пресс':['Скручивания','Подъём ног','Планка']};
document.head.insertAdjacentHTML('beforeend',`<style>
.sheet{position:fixed;inset:0;z-index:900;background:var(--bg);overflow:auto;padding:calc(14px + env(safe-area-inset-top)) 16px 48px}.sheet.top{z-index:910}
.line{display:flex;gap:7px;align-items:center;margin:6px 0}.line>b{flex:1}.line input{margin:0;min-width:0}.mini{padding:9px 12px}
.pick{display:block;width:100%;text-align:left;margin:6px 0}
</style>`);
const sheet=(cls='')=>{const el=document.createElement('div');el.className='sheet '+cls;document.body.append(el);return el};

function pickExercise(){return new Promise(resolve=>{
  const el=sheet('top'),known=Object.values(LIB).flat().map(key);
  const mine=[...new Set([...db.programs,...db.history].flatMap(x=>x.exercises.map(e=>e.name)))].filter(n=>!known.includes(key(n)));
  el.innerHTML='<div class="line"><b>Упражнения</b><button class="secondary mini" data-close>Закрыть</button></div><input placeholder="Поиск или своё название"><div></div>';
  const input=el.querySelector('input'),list=el.lastElementChild;
  const draw=()=>{const q=input.value.trim();list.innerHTML=Object.entries({'Мои':mine,...LIB}).map(([g,a])=>{const m=a.filter(n=>key(n).includes(key(q)));return m.length?`<p class="muted">${g}</p>`+m.map(n=>`<button class="secondary pick">${esc(n)}</button>`).join(''):''}).join('')+(q?`<button class="pick" data-own>＋ Добавить «${esc(q)}»</button>`:'')};
  input.oninput=draw;draw();
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;el.remove();resolve('close' in b.dataset?null:'own' in b.dataset?input.value.trim():b.textContent)};
})}

addExercise=async()=>{const n=await pickExercise();if(!n||!db.current)return;db.current.exercises.push({id:Date.now(),name:n,sets:[{weight:'',reps:'',done:false}]});renderExercises()};

function editProgram(id){
  if(db.current?.programId===id)return showToast('Сначала заверши тренировку по этой программе');
  const p=db.programs.find(x=>x.id===id),el=sheet(),list=p.exercises;
  const draw=()=>{el.innerHTML=`<div class="line"><b>Программа</b><button class="mini" data-a="close">Готово</button></div><input value="${esc(p.name)}">${list.map((e,i)=>`<div class="card line"><b>${esc(e.name)}</b><button class="secondary mini" data-a="up" data-i="${i}">↑</button><button class="secondary mini" data-a="del" data-i="${i}">✕</button></div>`).join('')||'<div class="empty">Пока нет упражнений</div>'}<button class="pick" data-a="add">＋ Из библиотеки</button>`};
  el.oninput=e=>{p.name=e.target.value.trim()||p.name;persist()};
  el.onclick=async e=>{const {a,i}=e.target.closest('button')?.dataset||{};if(!a)return;
    if(a==='close'){el.remove();return save()}
    if(a==='add'){const n=await pickExercise();if(n)list.push({id:Date.now(),name:n})}
    if(a==='up'&&+i>0)[list[i-1],list[i]]=[list[i],list[i-1]];
    if(a==='del')list.splice(i,1);
    persist();draw()};
  draw();
}

function editWorkout(start){
  const old=db.history.find(w=>w.start===start),time=new Date(picked+'T12:00').getTime()+Date.now()%100000;
  const w=old?JSON.parse(JSON.stringify(old)):{name:'Тренировка',start:time,end:time,exercises:[]},el=sheet();
  const draw=()=>{el.innerHTML=`<div class="line"><b>${new Date(w.start).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</b><button class="secondary mini" data-a="cancel">Отмена</button><button class="mini" data-a="ok">Сохранить</button></div><input value="${esc(w.name)}">${w.exercises.map((x,i)=>`<div class="card"><div class="line"><b>${esc(x.name)}</b><button class="ghost" data-a="delEx" data-i="${i}">Убрать</button></div>${x.sets.map((s,j)=>`<div class="line">${['weight','reps'].map(f=>`<input type="number" inputmode="decimal" placeholder="${f==='reps'?'повт.':'кг'}" value="${esc(s[f]||'')}" data-i="${i}" data-j="${j}" data-f="${f}">`).join('')}<button class="secondary mini" data-a="delSet" data-i="${i}" data-j="${j}">✕</button></div>`).join('')}<button class="ghost" data-a="set" data-i="${i}">＋ Подход</button></div>`).join('')}<button class="pick" data-a="ex">＋ Упражнение</button>`};
  el.oninput=e=>{const {f,i,j}=e.target.dataset;if(f)w.exercises[i].sets[j][f]=e.target.value;else w.name=e.target.value};
  el.onclick=async e=>{const {a,i,j}=e.target.closest('button')?.dataset||{};if(!a)return;
    if(a==='cancel')return el.remove();
    if(a==='ok'){
      const exercises=w.exercises.map(x=>({...x,sets:x.sets.filter(s=>+s.reps>0).map(s=>({...s,done:true}))})).filter(x=>x.sets.length);
      if(!exercises.length)return showToast('Впиши хотя бы один подход с повторами');
      db.history=[...db.history.filter(h=>h!==old),{...w,name:w.name.trim()||'Тренировка',exercises}].sort((x,y)=>y.start-x.start);
      if(db.rest)delete db.rest[day(w.start)];
      el.remove();return save();
    }
    if(a==='ex'){const n=await pickExercise();if(n)w.exercises.push({id:Date.now(),name:n,sets:[{weight:'',reps:''}]})}
    if(a==='set'){const s=w.exercises[i].sets,last=s[s.length-1];s.push({weight:last?.weight||'',reps:last?.reps||''})}
    if(a==='delSet')w.exercises[i].sets.splice(j,1);
    if(a==='delEx')w.exercises.splice(i,1);
    draw()};
  draw();
}

renderPrograms=function(){document.getElementById('programList').innerHTML=db.programs.map(p=>`<div class="card"><div class="row"><div><b>${esc(p.name)}</b><div class="muted">${p.exercises.map(e=>esc(e.name)).join(', ')||'Пока пусто'}</div></div><button onclick="beginProgram(${+p.id})">Начать</button></div><div class="row" style="margin-top:10px"><button class="secondary" onclick="editProgram(${+p.id})">Редактировать</button><button class="ghost" onclick="delProgram(${+p.id})">Удалить</button></div></div>`).join('')||'<div class="empty">Создай свою первую программу</div>'};
const prevAdd=addProgram,prevCalendar=renderHistory;
addProgram=async()=>{const n=db.programs.length;await prevAdd();if(db.programs.length>n)editProgram(db.programs[n].id)};
renderHistory=function(){
  prevCalendar();
  document.querySelectorAll('#historyList [onclick^=deleteWorkout]').forEach(b=>b.insertAdjacentHTML('beforebegin',`<button class="ghost" onclick="editWorkout(${parseInt(b.getAttribute('onclick').slice(14))})">Изменить</button>`));
  if(picked<=day(Date.now()))document.querySelector('#historyList>.card:last-child').insertAdjacentHTML('beforeend','<button class="pick" onclick="editWorkout()">＋ Добавить тренировку</button>');
};
render();
