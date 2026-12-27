// Сворачивание упражнений на тренировке и в редакторе прошлых тренировок
(()=>{
document.head.insertAdjacentHTML('beforeend',`<style>
.fold{display:flow-root}.fold>:first-child{cursor:pointer;justify-content:flex-start;min-height:44px}.fold>:first-child>button{margin-left:auto}
.fold>:first-child::before{content:'▾';color:var(--accent);margin-right:10px;font-size:20px}.fold.folded>:first-child::before{content:'▸'}
.folded>:not(:first-child):not(.sum){display:none}.sum{display:none}.folded>.sum{display:block;color:var(--muted);font-size:14px}
.foldbtn{float:right}
</style>`);
function apply(card,on){
  card.classList.toggle('folded',on);
  if(!on)return;
  const v=[...card.querySelectorAll('input')].map(i=>i.value),sets=[];
  for(let i=0;i<v.length;i+=2)if(v[i+1])sets.push(`${v[i]||0}×${v[i+1]}`);
  card.querySelector(':scope>.sum').textContent=sets.join(', ')||'пока без подходов';
}
function scan(){
  document.querySelectorAll('#exerciseList,.sheet').forEach(box=>{
    const cards=[...box.querySelectorAll(box.id?'.item':'.card')].filter(c=>c.querySelector('input'));
    const workout=box.id?db.current?.start:0;
    if(!box.folded||box.workout!==workout){box.folded=new Set();box.keys=[];box.workout=workout}
    const seen={},keys=cards.map(c=>{const name=c.firstElementChild.textContent.trim();return name+'#'+(seen[name]=(seen[name]||0)+1)});
    // добавили новое упражнение: сворачиваем предыдущие
    const added=box.keys.length>0&&keys.length===box.keys.length+1&&box.keys.every(k=>keys.includes(k));
    if(added)box.keys.forEach(k=>box.folded.add(k));
    box.keys=keys;
    cards.forEach((card,i)=>{
      if(card.classList.contains('fold'))return;
      card.classList.add('fold');card.dataset.fold=keys[i];
      card.insertAdjacentHTML('beforeend','<div class="sum"></div><button type="button" class="ghost foldbtn">▴ Свернуть</button>');
      apply(card,box.folded.has(keys[i]));
    });
    if(added)cards[cards.length-1].scrollIntoView({behavior:'smooth',block:'start'});
  });
}
document.addEventListener('click',e=>{
  const card=e.target.closest('.fold');if(!card)return;
  const footer=e.target.closest('.foldbtn'),head=e.target.closest('.fold>:first-child')&&!e.target.closest('button,input');
  if(!footer&&!head)return;
  const box=card.closest('#exerciseList,.sheet'),on=!card.classList.contains('folded');
  box.folded[on?'add':'delete'](card.dataset.fold);apply(card,on);
  if(footer)card.scrollIntoView({block:'nearest'});
});
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
scan();
})();
