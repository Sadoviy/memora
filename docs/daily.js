'use strict';
// Calendar days use local dates, independent of DST and day length.
const daily = (() => {
  const day = () => {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  const key = () => collectionStorageKey() + '-daily-v1';
  const enabled = () => !account || privacy.saveProgress;
  const noun = n => new Intl.PluralRules('ru').select(n);
  const days = n => n+' '+({one:'день',few:'дня',many:'дней'}[noun(n)]);
  const id = (s,c) => JSON.stringify([progressOwner(s,c),c.id]);
  function read() {
    const today=day();
    let data;
    try { data=enabled() && JSON.parse(localStorage.getItem(key())); } catch {}
    const history=Array.isArray(data?.history)?data.history.filter(Number.isInteger):[];
    const seen=new Set(data?.date===today && Array.isArray(data.seen)?data.seen:[]);
    return {today,history,seen,reviews:new Map(Array.isArray(data?.reviews)?data.reviews.filter(x=>Array.isArray(x)&&x.length===2):[])};
  }
  function stats({today,history}) {
    let run=0,best=0,last,stock=0,total=0;
    const frozen=new Set();
    function bridge(end){
      while(stock && last+1<end){frozen.add(++last);stock--;}
      if(last+1<end)run=0;
    }
    for(const n of [...new Set(history)].sort((a,b)=>a-b)){
      if(n>today) break;
      bridge(n);
      run++;
      if(++total%7===0)stock=Math.min(2,stock+1);
      best=Math.max(run,best);
      last=n;
    }
    bridge(today);
    return {best,run,stock,frozen,total};
  }
  function count(ids,ratings=[]){
    if(!enabled()||!ratings.length)return;
    const d=read();
    for(const [card,ok] of ratings){
      const prev=d.reviews.get(card);
      const level=ok?Math.min(4,(prev?.level??-1)+(prev?.at===d.today?0:1)):0;
      d.reviews.set(card,{level,at:d.today,due:d.today+[1,3,7,14,30][level]});
    }
    persist(d);
  }
  function persist(d){
    try{localStorage.setItem(key(),JSON.stringify({history:d.history,reviews:[...d.reviews]}));}
    catch{toast('Не удалось сохранить результат. Проверь свободное место.');return false;}
    return true;
  }
  function bank(d){
    const groups=[...state.sets,...seeds];
    const seen=new Set(),items=[];
    for(const s of groups){
      const cards=s.cards.map((c,i)=>({id:seeds.includes(s)?s.id+':'+i:id(s,c),task:cardTask(c,s),pair:sides(c,s)}))
        .filter(c=>c.pair.every(t=>t.trim()&&t.length<=85)&&c.task.length<=60);
      const answers=[...new Map(cards.map(c=>[norm(c.pair[1]),c.pair[1]])).values()];
      if(answers.length<3)continue;
      for(const c of shuffle(cards)){
        const [prompt,answer]=c.pair;
        if(seen.has(norm(prompt)))continue;
        seen.add(norm(prompt));
        const options=shuffle([answer,...shuffle(answers.filter(x=>norm(x)!==norm(answer))).slice(0,2)]);
        items.push({id:c.id,task:c.task,prompt,options,right:options.indexOf(answer),
          rank:seeds.includes(s)?1e9:d.reviews.get(c.id)?.due??d.today+0.5});
        if(items.length>=80)break;
      }
      if(items.length>=80)break;
    }
    return shuffle(items).sort((a,b)=>a.rank-b.rank).slice(0,40);
  }
  const native=window.MemoraFiles;
  let bankStamp='';
  function stamp(d){
    return key()+'|'+d.today+'|'+state.sets.map(s=>s.id+':'+s.cards.length+':'+(s.settings?.instruction||'')).join('|');
  }
  const score=q=>[...q.answers].filter((v,i)=>Number(v)===q.items[i].right).length;
  function quiz(d,action='',expected=''){
    if(native){
      const signature=stamp(d);
      const replace=signature!==bankStamp&&!action;
      const result=JSON.parse(native.quiz(action,expected,replace?JSON.stringify(bank(d)):''));
      if(replace)bankStamp=signature;
      if(result)return result;
      return JSON.parse(native.quiz('','',JSON.stringify(bank(d))));
    }
    const storage=key()+'-test';
    let q;
    try{q=JSON.parse(localStorage.getItem(storage));}catch{}
    if(!q||q.date!==d.today||(!q.answers&&q.stamp!==stamp(d)))q={date:d.today,stamp:stamp(d),items:bank(d).slice(0,10),answers:'',attempt:0};
    if(expected===token(q)){
      if(action==='retry'&&q.answers.length===10&&score(q)<6){
        q.items=shuffle(bank(d).slice(0,10));q.answers='';q.attempt++;
      }else if(/^[012]$/.test(action)&&q.answers.length<10)q.answers+=action;
    }
    try{localStorage.setItem(storage,JSON.stringify(q));}catch{toast('Не удалось сохранить тест');return null;}
    return q;
  }
  function token(q){return q.date+'-'+q.attempt+'-'+q.answers.length;}
  function sync(d,q){
    if(!q)return;
    const won=q.answers.length===10&&score(q)>=6;
    const add=(q.wins||[]).filter(n=>Number.isInteger(n)&&!d.history.includes(n));
    if(won&&!d.history.includes(d.today)&&!add.includes(d.today))add.push(d.today);
    if(add.length){d.history.push(...add);persist(d);}
  }
const books=[[14,19,8,'#ff485e'],[23,13,9,'#ffe8cd'],[33,21,7,'#ff8090'],[41,16,7,'#fa304e']].map(([x,y,w,color],i)=>
  '<g class="shelfBook" style="--i:'+i+';--tilt:'+(i===3?12:0)+'deg;transform-origin:'+x+'px 43px">'+
  '<rect rx="1.7" x="'+x+'" y="'+y+'" width="'+w+'" height="'+(43-y)+'" fill="'+color+'"/>'+
  '<path d="M'+(x+1.6)+' '+(y+4)+'h'+(w-3.2)+'M'+(x+1.6)+' 39h'+(w-3.2)+'" stroke="#542029" stroke-width="1.5"/>'+
  '<path d="M'+(x+1.5)+' '+(y+7)+'V36" stroke="#fff" opacity=".38"/></g>').join('')
const shelfArt='<path d="M15 45l5 6h2v-6m20 0v6h2l5-6" fill="#ca766b"/><path d="M9 43l5-5h36l5 5" fill="#9e534b"/>'+books+'<rect x="9" y="43" width="46" height="4" rx="1.6" fill="#ffe2c9"/><path d="M10 46h44" stroke="#ec926f"/>';
  function shelf(full,animate=false){
    return '<svg class="dailyShelf'+(full?' filled':'')+(animate?' celebrate':'')+'" viewBox="0 0 64 64" aria-hidden="true">'+shelfArt+'</svg>';
  }
  function profile(){
    native?.selectProfile(account?.username.toLocaleLowerCase('ru')||'',!enabled());
  }
  function refresh(){
    profile();
    if(!enabled()){if($('#daily'))$('#daily').hidden=true;return;}
    const d=read(),q=quiz(d);
    if(!q)return;
    sync(d,q);
    const {run,best,stock,frozen,total}=stats(d),done=d.history.includes(d.today);
    const n=q.answers.length,correct=score(q);
    native?.progress(d.today,done?5:0,run,stock,best,total);
    const el=$('#daily');
    if(!el)return;
    el.hidden=!enabled();
    if(el.hidden)return;
    const next=[7,30,100].find(x=>x>best);
    const due=state.sets.reduce((sum,s)=>sum+s.cards.filter(c=>d.reviews.get(id(s,c))?.due<=d.today).length,0);
    const awards=[7,30,100].map((x,i)=>'<div class="award '+(best>=x?'earned':'')+'"><b>'+(best>=x?'★ ':'☆ ')+['Неделя','Марафон','Сотня'][i]+'</b><br>'+(best>=x?'Получено':Math.min(run,x)+' / '+x)+'</div>').join('');
    const time=native?.reminder()||'';
    const expanded=el.querySelector('details')?.open;
    const week=Array.from({length:7},(_,i)=>{
      const date=d.today-6+i,hit=d.history.includes(date);
      const dt=new Date(date*86400000);
      const label=dt.toLocaleDateString('ru',{timeZone:'UTC',weekday:'short'});
      return '<span class="'+(hit?'hit':'')+'" aria-label="'+dt.toLocaleDateString('ru',{timeZone:'UTC'})+(hit?' выполнено':frozen.has(date)?' заморозка':' без отметки')+'">'+label+'<b>'+(hit?'✓':frozen.has(date)?'❄':dt.getUTCDate())+'</b></span>';
    }).join('');
    el.innerHTML='<div><div class="dailyTitle"><span class="goalRing" style="--pct:'+(done?100:n*10)+'%">'+shelf(done)+'</span><strong>'+ (run?days(run)+' подряд':'Серия занятий')+'</strong></div><small>Рекорд · '+days(best)+'</small></div><div class="dailyWeek">'+week+'</div><div><strong>'+(done?'Цель выполнена':'Верно '+correct+' из 10 · цель&nbsp;6')+'</strong><div class="dailyBar" role="progressbar" aria-label="Пройдено вопросов" aria-valuenow="'+n+'" aria-valuemax="10"><i style="width:'+n*10+'%"></i></div></div><details><summary><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m10 7 5 5-5 5"/></svg>Награды и правила</summary><div class="milestone"><b>Заморозки · '+stock+'/2</b><span>'+(next?'До награды «'+({7:'Неделя',30:'Марафон',100:'Сотня'}[next])+'» · '+days(next-run):'Все награды открыты')+'</span><span>К повторению · '+due+'</span></div><div class="awards">'+awards+'</div><p>Дней с выполненной целью · '+total+'. Каждые 7 таких дней дают одну заморозку (до двух в запасе). Она автоматически защищает один пропущенный день ❄, не увеличивая серию.</p><p>Для теста подходят короткие карточки из наборов с тремя разными ответами. Если их мало, добавятся встроенные вопросы. Интервалы — 1, 3, 7, 14 и 30 дней. После ошибки карточка вернётся завтра.</p><div id="reminder"></div>Ответь на все 10 вопросов теста дня. Для серии нужно не менее 6 верных ответов за одну попытку. Можно пробовать снова. Без заморозок после пропуска начнётся новая серия, рекорд останется. Дни меняются в полночь по времени устройства. История хранится только здесь.</details>';
    const button=$('#dailyStart');
    if(button){
      button.querySelector('span').textContent=n===10?(done?'Разбор ответов':'Повторить тест'):n?'Продолжить · '+n+'/10':'Начать тест';
      button.onclick=practice;
      $('#todayInfo').textContent=done?'Цель выполнена · '+correct+' из 10':n?'Верно '+correct+' из 10 · цель 6':'10 вопросов · 6 верных для зачёта';
      MemoraStudio.date();
    }
    el.querySelector('details').open=!!expanded;
    const box=$('#reminder');
    box.textContent='Уведомления и виджет доступны в Android-версии.';
    if(native){
      if(native.pinWidget) el.querySelector('details').insertAdjacentHTML('beforebegin','<div class="memora-device"><button class="button small" data-pin-widget>Добавить виджет</button></div>');
      box.innerHTML='<label>Напомнить в <input type="time" required value="'+(time||'18:00')+'"></label><button class="button small">Сохранить</button><button class="button small">Отключить</button><p role="status"></p>';
      const status=()=>box.querySelector('p').textContent=native.reminder()?'Включено · '+native.reminder()+' по местному времени, если цель ещё не выполнена':'Напоминания выключены';
      status();
      box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        const input=box.querySelector('input');
        if(!i&&!input.reportValidity())return;
        native.schedule(i?'':input.value);
        setTimeout(status,300);
      });
      window.reminderChanged=status;
    }
  }
  function practice(){
    const owner=key(),dialog=$('#modal'),content=$('#modalContent');
    function show(q,animate=false){
      if(!q||owner!==key()){dialog.close();return;}
      const n=q.answers.length,correct=score(q),item=q.items[n];
      const header='<div class="quizTop"><button type="button" id="exitDaily" aria-label="Закрыть" title="Закрыть"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M5 5L19 19M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><small>Тест дня · Нужно 6 из 10 · Верно '+correct+'</small></div>';
      if(item){
        const prev=q.items[n-1];
        const feedback=!n?'':Number(q.answers[n-1])===prev.right?'Верно!':'Правильный ответ: '+esc(prev.options[prev.right]);
        content.innerHTML='<div class="dailyQuiz">'+header+'<small role="status">'+feedback+'</small><span class="cardTask">'+(n+1)+'/10 · '+esc(item.task)+'</span><h2>'+esc(item.prompt)+'</h2>'+item.options.map((x,i)=>'<button class="answer" data-quiz="'+i+'">'+esc(x)+'</button>').join('')+'</div>';
      }else{
        const won=correct>=6;
        content.innerHTML='<div class="dailyQuiz">'+header+(won?shelf(true,animate):'')+'<h2>'+correct+' / 10 · '+(won?'Цель выполнена':'Попробуй ещё раз')+'</h2>'+(won?'':'<button class="button primary" data-quiz="retry">Новая попытка</button>')+
          q.items.map((x,i)=>{
            const selected=Number(q.answers[i]),ok=selected===x.right;
            const answer=(label,index)=>'<p><small>'+label+'</small>'+esc(x.options[index])+'</p>';
            return '<div class="review-row"><strong>'+(ok?'✓ ':'× ')+esc(x.prompt)+'</strong>'+
              (ok?'':answer('Твой ответ',selected))+answer('Правильный ответ',x.right)+'</div>';
          }).join('')+'</div>';
      }
      $('#exitDaily').onclick=()=>dialog.close();
      $$('[data-quiz]').forEach(b=>b.onclick=e=>{
        if(e.detail>1||owner!==key())return;
        const d=read(),next=quiz(d,b.dataset.quiz,token(q));
        if(!next)return;
        if(item&&next.date===q.date&&next.answers.length===n+1)count([],[[item.id,Number(next.answers[n])===item.right]]);
        const earned=next.answers.length===10&&score(next)>=6&&!d.history.includes(d.today);
        refresh();show(next,earned);
        if(earned)dialog.addEventListener('close',()=>$('#daily .dailyShelf.filled')?.classList.add('celebrate'),{once:true});
      });
      dialog.scrollTop=0;
      (content.querySelector('[data-quiz]')||$('#exitDaily')).focus({preventScroll:true});
    }
    show(quiz(read()));if(!dialog.open)dialog.showModal();
  }
  let last=day();
  function check(){if(day()!==last){last=day();refresh();}}
  setInterval(check,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=day();refresh();if($('.dailyQuiz')&&$('#modal').open)practice();}});
  window.addEventListener('storage',e=>{if(e.key===key())refresh();});
  function widget(action){
    if(action==='practice'&&$('#modal').open&&$('.dailyQuiz'))return practice();
    if($('#modal').open||page!=='home'){
      toast('Чтобы открыть виджет, сначала вернись на главную');
      return;
    }
    refresh();
    if(action==='practice')return practice();
    const details=$('#daily details');
    details.open=true;
    const target=action==='reminder'?$('#reminder'):details;
    target.scrollIntoView({block:'center'});
  }
  return {widget,refresh,count,id,profile,clear(){localStorage.removeItem(key());localStorage.removeItem(key()+'-test');refresh();}};
})();


