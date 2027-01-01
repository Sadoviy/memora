async function courseRequest(data){
 const response=await apiFetch('/api/courses',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'})
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Не удалось загрузить курсы')
 return result
}
function courseView(root,homework,works,prepare){
 const box=document.createElement('section')
 box.id='courses'
 root.querySelector('.toolbar').after(box)
 const teacher=account?.role==='teacher'
 const btn=(action,text,id='')=>`<button type="button" class="button small" data-operation="${action}" data-id="${id}">${text}</button>`
 const when=time=>new Date(time).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'})
 const notes=teacher&&page==='notes'
 const title=notes?'Автопометки':homework?'От репетиторов':'Мои курсы'
 const heading=`<div class="toolbar"><h2>${title}</h2>${homework||notes?'':teacher?btn('create','＋ Создать курс'):btn('join','＋ Добавить курс')}${account?btn('refresh','Обновить'):''}</div>`
 const active=()=>box.isConnected
 let current=[],timer,sequence=0,today=0
 function result(r,w,c){
  const errors=r.errors.map(error=>{
   const match=error.match(/^(\d+)\. ([\s\S]*)$/)
   const task=match?match[2]:error
   const item=match?r.items?.[Number(match[1])-1]:null
   return `<li>${match?`<b>${match[1]}</b>`:''}<span>${esc(task)}</span>${item?`<small>${item.wrong?'Повторить':'Исправлено'}</small>`:''}</li>`
  }).join('')
  return `<details class="courseResult">
   <summary><span>${esc(r.name)}${r.reviewed?' · ✓ Проверено':''}</span><small>${r.count?'Попыток · '+r.count:'Не сдано'}</small>${r.count&&!w.studyOnly?`<progress aria-label="Правильные ответы" max="100" value="${r.score}"></progress><strong>${r.score}%</strong>`:''}</summary>
   ${r.count?`<div class="attemptReport">
    ${w.studyOnly?'<p>Карточки просмотрены · без оценки</p>':`<div class="attemptStats"><div><small>Последняя попытка</small><strong>${r.score}%</strong></div><div><small>Заданий с ошибками</small><strong>${r.errors.length}</strong></div></div>`}
    ${w.studyOnly?'':errors?`<h4>Ошибки за все попытки</h4><ul>${errors}</ul>`:'<p>Все задания выполнены без ошибок.</p>'}
    ${r.reviewed?`<small>Работа проверена · ${when(r.reviewed)}</small>`:teacher?`<button type="button" class="button small" data-operation="review" data-id="${c.id}" data-work="${w.id}" data-student="${esc(r.student)}">Работа проверена</button>`:''}
   </div>`:'<p>Завершённых попыток нет.</p>'}</details>`
 }
 function dateMark(time){
  const d=new Date(time)
  return `<time class="courseDate" datetime="${d.toISOString()}" aria-label="${when(time)}"><b>${d.getDate()}</b>${d.toLocaleString('ru',{month:'short'}).replace('.','')}</time>`
 }
 function meetingCard(p,c){
  return `<div class="meetingLine">${dateMark(p.stamp)}<div class="courseCopy"><strong>${esc(p.body)}</strong><small>${when(p.stamp)} · ${audience(p,c)}</small></div><div class="toolbar">${/^https:\/\//i.test(p.url)?`<a class="button small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">К встрече ↗</a>`:''}${teacher?btn('link',p.url?'Изменить ссылку':'Добавить ссылку',p.id):''}</div></div>`
 }
 function audience(item,c){
  if(!item.personal)return 'Весь курс'
  if(!teacher)return 'Лично тебе'
  return 'Лично · '+[...c.students,...c.removed].filter(s=>item.targets.includes(s.id)).map(s=>esc(studentLabel(s))).join(', ')
 }
 function workCard(w,c){
  const closed=w.closed
  const results=w.results?.filter(r=>!r.reviewed)
  if(closed&&(!teacher||!results.length||w.results.some(r=>r.reviewed)&&!results.some(r=>r.count)))return ''
  return `<article class="panel workEntry" data-order="${closed?1e14-w.deadline:w.deadline}"><div class="workTop">${dateMark(w.deadline)}<div class="courseCopy"><small>${esc(c.name)} · ${esc(c.teacher)}</small><h3>${esc(w.title)}</h3><small>${audience(w,c)} · ${closed?'Срок сдачи':'Сдать до'} ${when(w.deadline)}</small></div><span class="courseStatus ${closed?'closed':''}">${closed?'Закрыто':w.results?.[0]?.count&&!teacher?'Сдано':'Открыто'}</span></div>
   ${w.lesson?'<small>Занятие · '+esc(w.lesson)+'</small>':''}
   ${w.extras?'<small>Всего заданий · '+w.total+' · Дополнительно · '+w.extras+'</small>':''}
   ${w.notes?'<p>'+esc(w.notes)+'</p>':''}
   ${teacher&&!closed?'<p>Отчёт появится после дедлайна.</p>':''}
   ${!teacher&&!closed?btn('open',w.results[0].count?'Пройти ещё раз':'Решать',w.id):''}
   ${results?.map(r=>result(r,w,c)).join('')||''}</article>`
 }
 function memberRow(c,s){
  return `<div class="toolbar"><span>${esc(studentLabel(s))}</span><button class="button small" data-operation="${s.removed?'restore':'remove'}" data-id="${c.id}" data-student="${esc(s.id)}">${s.removed?'Вернуть':'Исключить'}</button></div>`
 }
 const hiddenReminders=new Set()
 function reminderKey(id){return 'memora-dz:'+account.username+':'+id}
 function reminder(w){
  if(teacher||w.closed||w.results[0]?.count||hiddenReminders.has(w.id))return ''
  try{if(localStorage.getItem(reminderKey(w.id)))return ''}catch{}
  return `<aside class="meetingLine workReminder">
   <div class="courseCopy"><small>Домашняя работа · до ${when(w.deadline)}</small><strong>${esc(w.title)}</strong></div>
   ${btn('open','Решать',w.id)}<button class="button small" aria-label="Скрыть напоминание" data-operation="hideWork" data-id="${w.id}">×</button></aside>`
 }
 function courseCard(c){
  const meetings=c.posts.filter(p=>p.kind==='meeting').sort((a,b)=>a.stamp-b.stamp)
  const news=c.posts.filter(p=>p.kind==='news')
  const upcoming=meetings.filter(p=>p.stamp>=today)
  const past=meetings.slice(0,meetings.length-upcoming.length).reverse()
  return `<article class="panel courseEntry" data-order="${upcoming[0]?.stamp??1e14}"><div class="courseHead"><div class="courseCopy"><h3>${esc(c.name)}</h3><small>${esc(c.teacher)}</small></div><span class="courseStatus">Встречи · ${upcoming.length}</span></div>
  ${teacher?`<div class="toolbar"><code>${esc(c.token)}</code>${btn('copy','Скопировать токен',c.id)}</div><div><h3>Ученики · ${c.students.length}</h3>${c.students.map(s=>memberRow(c,s)).join('')||'<p>Пока никто не подключился</p>'}${c.removed.length?`<details><summary>Исключённые ученики</summary>${c.removed.map(s=>memberRow(c,s)).join('')}</details>`:''}</div>
  <div class="toolbar">${btn('news','Добавить новость',c.id)}${btn('meeting','Назначить встречу',c.id)}${btn('assign','Назначить ДЗ',c.id)}</div>`:''}
  ${c.work.map(reminder).join('')}
  <div class="courseSections"><section><h4>Встречи</h4>${upcoming.map(p=>meetingCard(p,c)).join('')||'<small>Нет ближайших встреч</small>'}
  ${past.length?`<details><summary>Прошедшие · ${past.length}</summary>${past.map(p=>meetingCard(p,c)).join('')}</details>`:''}</section>
  <section><h4>Новости</h4>${news.map(p=>`<div class="courseNews"><small>${when(p.stamp)}</small><p>${esc(p.body)}</p>${teacher?`<div class="toolbar">${btn('editNews','Редактировать',p.id)}${btn('deleteNews','Удалить',p.id)}</div>`:''}</div>`).join('')||'<small>Пока нет новостей</small>'}</section></div>
  ${teacher?c.work.map(w=>workCard(w,c)).join(''):''}</article>`
 }
 function schedule(now,delay=60000){
  if(!teacher&&!homework){
   for(const course of current)for(const p of course.posts){
    if(p.kind!=='meeting')continue
    const start=Math.floor(p.stamp/60000)*60000
    const minute=Math.max(0,Math.floor((now-start)/60000)+1)
    if(minute<=5)delay=Math.min(delay,start+minute*60000-now+30)
   }
  }
  timer=setTimeout(refresh,Math.max(100,delay))
 }
 async function refresh(){
  clearTimeout(timer)
  if(!active()||!account)return
  const request=++sequence
  try{
   const data=await courseRequest()
   if(!active()||request!==sequence)return
   if(teacher!==data.teacher)throw Error('Обнови страницу для проверки роли')
   today=new Date(data.now).setHours(0,0,0,0)
   current=data.courses
   const assignments=current.flatMap(c=>c.work.map(w=>({w,c}))).sort((a,b)=>Number(a.w.closed)-Number(b.w.closed)||(a.w.closed?b.w.deadline-a.w.deadline:a.w.deadline-b.w.deadline))
   const content=notes?current.flatMap(c=>c.students.map(student=>studentNotes(c,student))).join(''):homework?assignments.map(({w,c})=>workCard(w,c)).join(''):current.map(courseCard).join('')
   const html=heading+(content||`<p>${notes?'Здесь появятся пометки по ученикам твоих курсов.':homework?'Нет заданий от преподавателей':'Здесь появятся твои курсы.'}</p>`)
   if(box.dataset.version!==JSON.stringify([today,current])){
    const opened=[...box.querySelectorAll('details[open]')].map(d=>d.querySelector('summary').textContent)
    box.innerHTML=html
    for(const d of box.querySelectorAll('details'))if(opened.includes(d.querySelector('summary').textContent))d.open=true

    box.dataset.version=JSON.stringify([today,current])
   }
   const next=assignments.find(({w})=>!w.closed)
   schedule(data.now,Math.min(60000,next?next.w.deadline-data.now+50:60000))
  }catch(e){if(active()&&request===sequence){schedule(Date.now(),15000);delete box.dataset.version;box.innerHTML=heading+'<p role="alert">'+esc(e.message)+'</p>'}}
 }
 box.innerHTML=heading+(account?'<p>Загружаю курсы…</p>':'<p>Войди в аккаунт, чтобы подключиться к курсу.</p>')
 if(homework)box.insertAdjacentHTML('afterend','<h2>Мои задания</h2>')
 box.onchange=e=>{
  const panel=e.target.closest('.studentNote')
  if(panel)panel.querySelector('[data-operation=repeat]').textContent='Собрать ДЗ · '+panel.querySelectorAll('input:checked').length
 }
 box.onclick=async e=>{
  const button=e.target.closest('[data-operation]')
  if(!button)return
  const id=Number(button.dataset.id)
  const repeat=button.dataset.operation==='repeat'
  const action=repeat?'assign':button.dataset.operation
  if(action==='hideWork'){
   hiddenReminders.add(id)
   try{localStorage.setItem(reminderKey(id),'1')}catch{}
   button.closest('aside').remove()
   return
  }
  if(action==='dismiss'){
   const data={action,course:id,work:Number(button.dataset.work),index:Number(button.dataset.index),student:button.dataset.student}
   confirmAction('Удалить пометку?',button.closest('.noteRow').querySelector('strong').textContent,async()=>{
    try{await courseRequest(data);await refresh()}catch(e){toast(e.message)}
   })
   $('#confirmModal').textContent='Удалить'
   return
  }
  if(action==='review'){
   button.disabled=true
   try{
    await courseRequest({action,course:id,work:Number(button.dataset.work),student:button.dataset.student})
    await refresh()
   }catch(error){button.disabled=false;toast(error.message)}
   return
  }
  const selected=repeat?[...button.closest('.studentNote').querySelectorAll('input:checked')].map(input=>({work:Number(input.dataset.work),index:Number(input.dataset.index)})):[]
  if(repeat&&!selected.length)return toast('Выбери задания для повторения')
  if(!account){$('#menuAuth').click();return}
  if(action==='refresh')return refresh()
  if(action==='remove'||action==='restore'){
   const course=current.find(c=>c.id===id)
   const student=[...course.students,...course.removed].find(s=>s.id===button.dataset.student)
   const removing=action==='remove'
   confirmAction((removing?'Исключить ':'Вернуть ')+studentLabel(student)+'?',removing?'Ученик потеряет доступ к курсу «'+course.name+'» и не сможет войти по токену. Сданные работы сохранятся.':'Ученик снова получит доступ к курсу «'+course.name+'».',async()=>{
    try{await courseRequest({action,course:id,student:student.id});refresh()}catch(e){toast(e.message)}
   })
   $('#confirmModal').textContent=removing?'Исключить':'Вернуть'
   return
  }
  if(action==='copy'){
   try{await navigator.clipboard.writeText(current.find(c=>c.id===id).token);toast('Токен скопирован')}catch{toast('Выдели токен и скопируй вручную')}
   return
  }
  if(action==='open'){
   button.disabled=true
   try{
    const work=await courseRequest({action,id})
    if(active())courseTest(root,id,work,btn)
   }catch(error){toast(error.message);button.disabled=false;refresh()}
   return
  }
  const eligible=works.filter(l=>l.tasks.length&&l.tasks.every(t=>t.a?.trim()))
  const modal=$('#modal'),body=$('#modalContent')
  const course=['link','editNews','deleteNews'].includes(action)&&current.find(c=>c.posts.some(p=>p.id===id))
  const post=course&&course.posts.find(p=>p.id===id)
  const meeting=action==='link'&&post
  if(action==='deleteNews'){
   confirmAction('Удалить новость из курса «'+course.name+'»?',post.body,async()=>{
    try{await courseRequest({action,course:course.id,post:id});refresh()}
    catch(error){toast(error.message)}
   })
   $('#confirmModal').textContent='Удалить'
   return
  }
  const labels={editNews:'Сохранить изменения',link:'Сохранить ссылку',create:'Создать курс',join:'Добавить курс',meeting:'Назначить встречу',news:'Добавить новость',assign:'Назначить ДЗ'}
  const decks=state.sets.filter(set=>set.cards?.length)
  if(action==='assign'&&!eligible.length&&!repeat&&!decks.length){
   body.innerHTML='<h2>Подготовь домашнюю работу</h2><p>Создай набор карточек или сохрани домашнее задание с вопросами и ключами.</p><button class="button" id="toWorks">Домашние задания</button>'
   $('#toWorks').onclick=()=>{modal.close();navigate('homework')}
   modal.showModal();return
  }
  const field=(text,key,attrs='required')=>`<label class="field">${text}<input name="${key}" ${attrs}></label>`
  body.innerHTML=`<form id="courseForm"><h2>${action==='editNews'?'Редактировать новость':labels[action]}</h2>
  ${action==='link'?'<p>'+esc(meeting.body)+' · '+when(meeting.stamp)+'</p>':action==='create'?field('Название курса','name'):action==='join'?field('Токен от преподавателя','token'):action==='assign'?`
   ${field('Название домашней работы','title','required maxlength="200"')}
   ${field('Занятие','lesson','maxlength="200" list="lessonNames" placeholder="Например, Строение клетки"')}
   <datalist id="lessonNames">${current.find(c=>c.id===id).posts.filter(p=>p.kind==='meeting').map(p=>`<option value="${esc(p.body.slice(0,200))}">${when(p.stamp)}</option>`).join('')}</datalist>
   <label class="field" ${eligible.length?'':'hidden'}>Основная работа<select name="index"><option value="">Без сохранённой работы</option>${eligible.map((l,i)=>`<option value="${i}">${esc(l.title)} · ${l.tasks.length}</option>`).join('')}</select></label>
   ${eligible.length>1?`<details id="extraWorks"><summary>Дополнительные задания</summary>
   ${eligible.map((l,i)=>`<label><input type="checkbox" value="${i}"><span>${esc(l.title)} · ${l.tasks.length}</span></label>`).join('')}</details>`:''}
   ${decks.length?`<label class="field">Набор карточек<select name="deck"><option value="">Без набора</option>${decks.map((d,i)=>`<option value="${i}">${esc(d.title)} · ${d.cards.length}</option>`).join('')}</select></label>
   <label class="field" id="deckMode" hidden>Формат<select name="format"><option value="both">Карточки и тест</option><option value="cards">Только карточки</option><option value="test">Тест с вводом ответа</option></select></label>`:''}
   <small id="workCount" role="status"></small>`:'<label class="field">'+(action==='meeting'?'Тема встречи':'Новость')+'<textarea name="body" required maxlength="3000"></textarea></label>'}
  ${repeat?`<p>Лично · ${esc(button.closest('.studentNote').querySelector('h3').textContent)}<br>На повторение · ${selected.length}</p>`:['meeting','assign'].includes(action)?`<fieldset id="courseScope"><legend>Кому назначить</legend><div class="toolbar"><button type="button" class="button" data-scope="all">${action==='meeting'?'Общая':'Общее'} · весь курс</button><button type="button" class="button" data-scope="personal">${action==='meeting'?'Личная':'Личное'}</button></div><button type="button" class="button" data-pick aria-haspopup="dialog" hidden></button></fieldset>`:''}
  ${(action==='meeting'||meeting)?field('Ссылка на встречу','url','type="url" placeholder="https://"'):''}
  ${['assign','meeting'].includes(action)?'<div class="field">'+(action==='assign'?'Сдать до':'Дата встречи')+'<input type="hidden" name="stamp"><button type="button" class="button" id="courseDate">Выбрать дату и время</button></div>':''}
  <p role="alert"></p><div class="toolbar"><button type="button" class="button" id="cancelCourse">Отмена</button><button class="button primary">${labels[action]}</button></div></form>`
  const form=$('#courseForm'),controls=form.elements
  if(action==='editNews')controls.body.value=post.body
  if(meeting)controls.url.value=meeting.url
  $('#cancelCourse').onclick=()=>modal.close()
  const recipients=$('#courseScope')?courseAudience($('#courseScope'),current.find(c=>c.id===id).students,action==='meeting'):null
  if(controls.stamp)$('#courseDate').onclick=()=>lessonCalendar($('#courseDate'),controls.stamp)
  if(action==='assign'){
   const title=controls.namedItem('title')
   const extras=[...form.querySelectorAll('#extraWorks input')]
   extras.forEach(input=>input.onchange=updateWork)
   let suggested=''
   if(eligible.length&&!repeat)controls.index.value='0'
   if(repeat){
    const topics=new Set(Array.from(button.closest('.studentNote').querySelectorAll('input:checked'),input=>input.dataset.topic))
    controls.lesson.value=[...topics].join(', ').slice(0,200)
   }
   function updateWork(){
    const lesson=eligible[controls.index.value],deck=decks[controls.deck?.value]
    if(controls.deck)$('#deckMode').hidden=!deck
    const name=lesson?.title||deck?.title||(repeat?'Повторение · '+controls.lesson.value:'')
    if(!title.value||title.value===suggested)title.value=name.slice(0,200)
    suggested=name.slice(0,200)
    const count=deck?deck.cards.length*(controls.format.value==='both'?2:1):0
    let additional=0
    for(const input of extras){
     input.closest('label').hidden=!lesson||input.value===controls.index.value
     if(input.closest('label').hidden)input.checked=false
     if(input.checked)additional+=eligible[input.value].tasks.length
    }
    if(extras.length)$('#extraWorks').hidden=!lesson
    const main=lesson?.tasks.length||count||selected.length
    const extra=(lesson?.tasks.length||0)+count+selected.length+additional-main
    $('#workCount').textContent='Основных заданий · '+main+(extra?'  ·  Дополнительно · '+extra:'')
   }
   for(const select of form.querySelectorAll('select')){
    select.onchange=updateWork
    enhanceCollectionSelect(select)
   }
   updateWork()
  }
  form.onsubmit=async event=>{
   event.preventDefault()
   const data={action,course:id,...Object.fromEntries(new FormData(form))}
   const alert=form.querySelector('[role=alert]')
   event.submitter.disabled=true
   try{
    if(post)Object.assign(data,{course:course.id,post:post.id})
    if(repeat)Object.assign(data,{scope:'personal',targets:[button.dataset.student],repeat:selected})
    if(recipients)Object.assign(data,recipients())
    if(controls.stamp){
     data.stamp=Date.parse(data.stamp)
     if(!data.stamp)throw Error('Выбери дату и время')
    }
    if(action==='assign'){
     const lesson=eligible[data.index]
     alert.textContent='Готовлю задания…'
     data.tasks=lesson?await prepare(lesson):[]
     for(const input of form.querySelectorAll('#extraWorks input:checked')){
      const extra=eligible[input.value]
      const tasks=await prepare(extra)
      data.tasks.push(...tasks.map(t=>({...t,extra:true,topic:extra.title.slice(0,200)})))
     }
     const deck=decks[data.deck]
     if(deck){
      const cards=deck.cards.map(card=>({q:card.front,a:card.back,extra:!!lesson,topic:deck.title.slice(0,200)}))
      if(data.format!=='test')data.tasks.push(...cards.map(t=>({...t,card:true})))
      if(data.format!=='cards')data.tasks.push(...cards.map(t=>({...t,test:true})))
     }
     if(!data.tasks.length&&!selected.length)throw Error('Выбери работу или набор карточек')
     data.deadline=data.stamp
     data.notes=lesson?.notes||''
    }
    if(!modal.open||!form.isConnected||!active())return
    await courseRequest(data)
    modal.close();delete box.dataset.version;refresh()
   }catch(error){alert.textContent=error.message}
   finally{event.submitter.disabled=false}
  }
  modal.showModal()
 }
 refresh()
}
function courseTest(root,id,work,btn){
 const nonce=crypto.randomUUID(),answers=work.tasks.map(()=>''),end=performance.now()+work.deadline-work.now
 let pos=0
 function exit(){clearInterval(timer);renderTutors()}
 const timer=setInterval(()=>{
  if(!root.isConnected)return clearInterval(timer)
  if(performance.now()>=end){exit();toast('Срок сдачи истёк')}
 },500)
 function draw(){
  const task=work.tasks[pos]
  root.innerHTML=`<form class="panel"><div class="toolbar">${btn('exit','К заданиям')}<small>${pos+1} / ${answers.length}</small></div>
  ${task.topic?'<small>'+esc(task.topic)+'</small>':''}
  <progress max="${answers.length}" value="${pos+1}" aria-label="Ход работы"></progress><small>${task.extra?'Дополнительно · ':''}${task.card?'Карточка · без оценки':task.repeat?'Повторение':task.test?'Тест по карточкам':'Задание'}</small>
  ${task.card?`<div id="studyContent">${flashMarkup(task.q,task.back,null)}</div>`:`<h2>${esc(task.q)}</h2>`}
  ${task.image?`<div class="paper"><img src="${task.image}" alt="Условие задания"></div>${btn('zoom','Масштаб')}`:''}
  ${task.card?'':task.choices?`<div class="toolbar">${Array.from({length:task.choices},(_,i)=>btn('pick',i+1,i+1)).join('')}</div>`:'<label class="field">Ответ<input required maxlength="500" autocomplete="off"></label>'}
  <p role="alert"></p><div class="toolbar">${pos?btn('prev','Назад'):''}<button class="button primary">${pos===answers.length-1?'Сдать работу':'Дальше'}</button></div></form>`
  const form=root.querySelector('form'),input=form.querySelector('input')
  if(task.card){
   const card=form.querySelector('.flashcard')
   card.type='button'
   bindFlip(card,()=>{answers[pos]='seen'})
   if(answers[pos])card.click()
  }
  const multi=task.q.endsWith(' · Можно выбрать несколько ответов')
  if(!task.card)examTools(form.querySelector('[role=alert]'),task,examSubject('',[task.q,task.topic,work.title].join(' ')))
  const image=form.querySelector('.paper img')
  if(image&&!multi&&!form.querySelector(".exam-tools"))image.decode().then(()=>showTaskText(image.parentElement,image,task.q.split(' · ').at(-1),task.choices,form.querySelector('[data-operation=zoom]'),n=>{
    if(!form.isConnected)return
    task.choices=n
    if(Number(answers[pos])>n)answers[pos]=''
    form.querySelector('[data-operation=pick]').parentElement.innerHTML=Array.from({length:n},(_,i)=>btn('pick',i+1,i+1)).join('')
    sync()
  })).catch(()=>{})
  function sync(){form.querySelectorAll('[data-operation=pick]').forEach(b=>b.setAttribute('aria-pressed',String(multi?answers[pos].includes(b.dataset.id):b.dataset.id===answers[pos])))}
  if(input){input.value=answers[pos];input.oninput=()=>answers[pos]=input.value}
  sync()
  form.onclick=e=>{
   const {operation,id}=e.target.dataset
   if(operation==='exit')exit()
   if(operation==='prev'){pos--;draw()}
   if(operation==='pick'){answers[pos]=multi?examPick(answers[pos],id):id;sync()}
   if(operation==='zoom')form.querySelector('.paper').classList.toggle('zoom')
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   if(task.card&&!answers[pos])return toast('Открой ответ на карточке')
   if(!answers[pos].trim())return toast('Выбери или введи ответ')
   if(pos<answers.length-1){pos++;draw();return}
   form.inert=true
   try{
    const result=await courseRequest({action:'submit',id,answers,nonce})
    if(form.isConnected){exit();toast(result.score===null?'Карточки просмотрены':'Работа сдана · '+result.score+'%')}
   }catch(error){form.inert=false;form.querySelector('[role=alert]').textContent=error.message}
  }
 }
 draw()
}
function studentLabel(student){
 return student.username?'@'+student.username+(student.name!==student.username?' · '+student.name:''):student.name
}
function courseAudience(container,students,meeting){
 let selected=new Set()
 const all=container.querySelector('[data-scope=all]'),personal=container.querySelector('[data-scope=personal]'),pick=container.querySelector('[data-pick]')
 function mode(isPersonal){
  all.setAttribute('aria-pressed',String(!isPersonal))
  personal.setAttribute('aria-pressed',String(isPersonal))
  pick.hidden=!isPersonal
  pick.textContent=selected.size?students.filter(s=>selected.has(s.id)).map(studentLabel).join(', '):'Выбрать учеников'
 }
 function open(){
  const dialog=document.createElement('dialog')
  dialog.id='courseRecipients'
  dialog.setAttribute('aria-labelledby','recipientTitle')
  dialog.innerHTML=`<form><h2 id="recipientTitle">Кому назначить ${meeting?'встречу':'задание'}?</h2>
   <div class="recipientList">${students.map((s,i)=>`<label><input type="checkbox" value="${i}" ${selected.has(s.id)?'checked':''}><i class="session-checkbox" aria-hidden="true"></i><span>${esc(studentLabel(s))}</span></label>`).join('')||'<p>Пока никто не подключился к курсу.</p>'}</div>
   <div class="toolbar"><button type="button" class="button">Отмена</button><button class="button primary">Готово</button></div></form>`
  document.body.append(dialog)
  const form=dialog.querySelector('form'),submit=form.querySelector('.primary')
  const checked=()=>Array.from(form.querySelectorAll('input:checked'),input=>students[input.value].id)
  form.onchange=()=>{submit.disabled=!checked().length}
  form.onchange()
  form.querySelector('button').onclick=()=>dialog.close()
  form.onsubmit=e=>{
   e.preventDefault()
   if(!checked().length)return
   selected=new Set(checked());mode(true);dialog.close()
  }
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
 }
 all.onclick=()=>mode(false)
 personal.onclick=()=>{mode(true);open()}
 pick.onclick=open
 mode(false)
 return ()=>{
  if(pick.hidden)return {scope:'all'}
  if(!selected.size)throw Error('Выбери учеников для личного назначения')
  return {scope:'personal',targets:[...selected]}
 }
}
function studentNotes(course,student){
 const issues=new Map()
 let unchecked=0
 for(const work of course.work){
  const report=work.results?.find(r=>r.student===student.id)
  if(!report?.count)continue
  if(!report.reviewed)unchecked++
  for(const [index,item] of report.items.entries()){
   if(item.dismissed||item.card)continue
   const key=item.q.trim().toLocaleLowerCase('ru')
   const issue=issues.get(key)||{q:item.q,misses:0}
   issue.misses+=item.misses
   issue.wrong=item.wrong
   issue.deadline=work.deadline
   issue.topic=item.topic||work.lesson||work.title
   issue.source=work.title
   issue.work=work.id
   issue.index=index
   if(item.misses)issue.errorRef={work:work.id,index}
   issues.set(key,issue)
  }
 }
 const sorted=[...issues.values()].sort((a,b)=>Number(b.wrong)-Number(a.wrong)||b.misses-a.misses||a.deadline-b.deadline)
 const topics=new Map(),suggestions=new Set()
 for(const issue of sorted){
  if(!topics.has(issue.topic))topics.set(issue.topic,[])
  const group=topics.get(issue.topic)
  const due=Date.now()-issue.deadline>=7*86400000
  if(suggestions.size<3&&(issue.wrong||due&&!group.length))suggestions.add(issue)
  group.push(issue)
 }
 function row(issue){
  const ref=issue.errorRef
  const status=issue.wrong?'Повторить':ref?'Исправлено':'Освоено'
  return `<div class="noteRow">
   <label><input type="checkbox" ${suggestions.has(issue)?'checked':''} data-topic="${esc(issue.topic)}" data-work="${issue.work}" data-index="${issue.index}"><i class="session-checkbox" aria-hidden="true"></i>
   <span><strong>${esc(issue.q)}</strong><small>${status}${ref?' · Ошибок: '+issue.misses:''} · ${esc(issue.source)} · ${new Date(issue.deadline).toLocaleDateString('ru-RU')}</small></span></label>
   ${ref?`<button type="button" class="button small" aria-label="Удалить пометку" title="Удалить пометку" data-operation="dismiss" data-id="${course.id}" data-student="${esc(student.id)}" data-work="${ref.work}" data-index="${ref.index}">×</button>`:''}</div>`
 }
 const groups=Array.from(topics,([topic,items])=>`<details ${items.some(i=>suggestions.has(i))?'open':''}>
  <summary>${esc(topic)} · ${items.length}</summary>${items.map(row).join('')}</details>`).join('')
 return `<article class="panel studentNote"><div class="courseHead"><div class="courseCopy"><small>${esc(course.name)}</small><h3>${esc(studentLabel(student))}</h3></div><span class="courseStatus">На проверку · ${unchecked}</span></div>
 ${groups?`<div class="recommend"><h4>Повторение по занятиям</h4>
 <small>${suggestions.size?'В приоритете ошибки и темы, которые не повторяли неделю или дольше.':'Выбери задания для закрепления.'}</small>
 ${groups}
 <button class="button primary" data-operation="repeat" data-id="${course.id}" data-student="${esc(student.id)}">Собрать ДЗ · ${suggestions.size}</button></div>`:'<p>Пока нет заданий для повторения. Пометки появятся после срока сдачи.</p>'}</article>`
}
