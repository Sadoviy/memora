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
   <summary><span>${esc(r.name)}${r.reviewed?' · ✓ Проверено':''}</span><small>${r.count?'Попыток · '+r.count:'Не сдано'}</small>${r.count?`<progress aria-label="Правильные ответы" max="100" value="${r.score}"></progress><strong>${r.score}%</strong>`:''}</summary>
   ${r.count?`<div class="attemptReport">
    <div class="attemptStats"><div><small>Последняя попытка</small><strong>${r.score}%</strong></div><div><small>Заданий с ошибками</small><strong>${r.errors.length}</strong></div></div>
    ${errors?`<h4>Ошибки за все попытки</h4><ul>${errors}</ul>`:'<p>Все задания выполнены без ошибок.</p>'}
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
   ${w.notes?'<p>'+esc(w.notes)+'</p>':''}
   ${teacher&&!closed?'<p>Отчёт появится после дедлайна.</p>':''}
   ${!teacher&&!closed?btn('open',w.results[0].count?'Пройти ещё раз':'Решать',w.id):''}
   ${results?.map(r=>result(r,w,c)).join('')||''}</article>`
 }
 function memberRow(c,s){
  return `<div class="toolbar"><span>${esc(studentLabel(s))}</span><button class="button small" data-operation="${s.removed?'restore':'remove'}" data-id="${c.id}" data-student="${esc(s.id)}">${s.removed?'Вернуть':'Исключить'}</button></div>`
 }
 function courseCard(c){
  const meetings=c.posts.filter(p=>p.kind==='meeting').sort((a,b)=>a.stamp-b.stamp)
  const news=c.posts.filter(p=>p.kind==='news')
  const upcoming=meetings.filter(p=>p.stamp>=today)
  const past=meetings.slice(0,meetings.length-upcoming.length).reverse()
  return `<article class="panel courseEntry" data-order="${upcoming[0]?.stamp??1e14}"><div class="courseHead"><div class="courseCopy"><h3>${esc(c.name)}</h3><small>${esc(c.teacher)}</small></div><span class="courseStatus">Встречи · ${upcoming.length}</span></div>
  ${teacher?`<div class="toolbar"><code>${esc(c.token)}</code>${btn('copy','Скопировать токен',c.id)}</div><div><h3>Ученики · ${c.students.length}</h3>${c.students.map(s=>memberRow(c,s)).join('')||'<p>Пока никто не подключился</p>'}${c.removed.length?`<details><summary>Исключённые ученики</summary>${c.removed.map(s=>memberRow(c,s)).join('')}</details>`:''}</div>
  <div class="toolbar">${btn('news','Добавить новость',c.id)}${btn('meeting','Назначить встречу',c.id)}${btn('assign','Назначить ДЗ',c.id)}</div>`:''}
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
    for(const d of box.querySelectorAll('details'))d.open=opened.includes(d.querySelector('summary').textContent)

    box.dataset.version=JSON.stringify([today,current])
   }
   const next=assignments.find(({w})=>!w.closed)
   schedule(data.now,Math.min(60000,next?next.w.deadline-data.now+50:60000))
  }catch(e){if(active()&&request===sequence){schedule(Date.now(),15000);delete box.dataset.version;box.innerHTML=heading+'<p role="alert">'+esc(e.message)+'</p>'}}
 }
 box.innerHTML=heading+(account?'<p>Загружаю курсы…</p>':'<p>Войди в аккаунт, чтобы подключиться к курсу.</p>')
 if(homework)box.insertAdjacentHTML('afterend','<h2>Мои задания</h2>')
 box.onclick=async e=>{
  const button=e.target.closest('[data-operation]')
  if(!button)return
  const id=Number(button.dataset.id)
  const repeat=button.dataset.operation==='repeat'
  const action=repeat?'assign':button.dataset.operation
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
  if(action==='assign'&&!eligible.length){
   body.innerHTML='<h2>Подготовь домашнюю работу</h2><p>Сохрани в «Домашних заданиях» работу с вопросами и ключами. Затем выбери её в курсе.</p><button class="button" id="toWorks">Домашние задания</button>'
   $('#toWorks').onclick=()=>{modal.close();navigate('homework')}
   modal.showModal();return
  }
  const field=(text,key,attrs='required')=>`<label class="field">${text}<input name="${key}" ${attrs}></label>`
  body.innerHTML=`<form id="courseForm"><h2>${action==='editNews'?'Редактировать новость':labels[action]}</h2>
  ${action==='link'?'<p>'+esc(meeting.body)+' · '+when(meeting.stamp)+'</p>':action==='create'?field('Название курса','name'):action==='join'?field('Токен от преподавателя','token'):action==='assign'?`<label class="field">Сохранённая работа<select name="index">${eligible.map((l,i)=>`<option value="${i}">${esc(l.title)} · ${esc(l.source||l.tasks.length+' заданий')}</option>`).join('')}</select></label>${field('Название для учеников','title')}`:'<label class="field">'+(action==='meeting'?'Тема встречи':'Новость')+'<textarea name="body" required maxlength="3000"></textarea></label>'}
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
   controls.index.onchange=()=>controls.namedItem('title').value=eligible[controls.index.value].title
   controls.index.onchange()
   enhanceCollectionSelect(controls.index)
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
     data.tasks=await prepare(lesson)
     data.deadline=data.stamp;data.notes=lesson.notes||''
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
  <progress max="${answers.length}" value="${pos+1}" aria-label="Ход работы"></progress>${task.repeat?'<small>Повторение</small>':''}<h2>${esc(task.q)}</h2>
  ${task.image?`<div class="paper"><img src="${task.image}" alt="Условие задания"></div>${btn('zoom','Масштаб')}`:''}
  ${task.choices?`<div class="toolbar">${Array.from({length:task.choices},(_,i)=>btn('pick',i+1,i+1)).join('')}</div>`:'<label class="field">Ответ<input required maxlength="500" autocomplete="off"></label>'}
  <p role="alert"></p><div class="toolbar">${pos?btn('prev','Назад'):''}<button class="button primary">${pos===answers.length-1?'Сдать работу':'Дальше'}</button></div></form>`
  const form=root.querySelector('form'),input=form.querySelector('input')
  const image=form.querySelector('.paper img')
  if(image)image.decode().then(()=>showTaskText(image.parentElement,image,task.q.split(' · ').at(-1),task.choices,form.querySelector('[data-operation=zoom]'),n=>{
    if(!form.isConnected)return
    task.choices=n
    if(Number(answers[pos])>n)answers[pos]=''
    form.querySelector('[data-operation=pick]').parentElement.innerHTML=Array.from({length:n},(_,i)=>btn('pick',i+1,i+1)).join('')
    sync()
  })).catch(()=>{})
  function sync(){form.querySelectorAll('[data-operation=pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===answers[pos])))}
  if(input){input.value=answers[pos];input.oninput=()=>answers[pos]=input.value}
  sync()
  form.onclick=e=>{
   const {operation,id}=e.target.dataset
   if(operation==='exit')exit()
   if(operation==='prev'){pos--;draw()}
   if(operation==='pick'){answers[pos]=id;sync()}
   if(operation==='zoom')form.querySelector('.paper').classList.toggle('zoom')
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   if(!answers[pos].trim())return toast('Выбери или введи ответ')
   if(pos<answers.length-1){pos++;draw();return}
   form.inert=true
   try{
    const result=await courseRequest({action:'submit',id,answers,nonce})
    if(form.isConnected){exit();toast('Работа сдана · '+result.score+'%')}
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
 let submitted=0,unchecked=0
 for(const work of course.work){
  const report=work.results?.find(r=>r.student===student.id)
  if(!report?.count)continue
  submitted++
  if(!report.reviewed)unchecked++
  for(const [index,item] of report.items.entries()){
   if(item.dismissed)continue
   const key=item.q.trim().toLocaleLowerCase('ru')
   const previous=issues.get(key)
   if(!previous&&!item.misses)continue
   const issue=previous||{q:item.q,misses:0}
   issue.misses+=item.misses
   issue.wrong=item.wrong
   if(item.misses){
    issue.source=work.title
    issue.work=work.id
    issue.index=index
   }
   issues.set(key,issue)
  }
 }
 const sorted=[...issues.values()].sort((a,b)=>Number(b.wrong)-Number(a.wrong)||b.misses-a.misses)
 const unresolved=sorted.filter(i=>i.wrong),fixed=sorted.filter(i=>!i.wrong)
 const rows=items=>items.map(i=>`<div class="noteRow"><strong>${esc(i.q)}</strong><small>${esc(i.source)} · Ошибок в попытках — ${i.misses}</small><button type="button" class="button small" data-operation="dismiss" data-id="${course.id}" data-student="${esc(student.id)}" data-work="${i.work}" data-index="${i.index}">Удалить пометку</button></div>`).join('')
 const suggestions=(unresolved.length?unresolved:fixed).slice(0,3)
 return `<article class="panel studentNote"><div class="courseHead"><div class="courseCopy"><small>${esc(course.name)}</small><h3>${esc(studentLabel(student))}</h3></div><span class="courseStatus">На проверку · ${unchecked}</span></div>
 ${!submitted?'<p>Пока нет сданных работ с истёкшим сроком.</p>':!sorted.length?'<p>Активных пометок нет.</p>':`
 ${unresolved.length?'<h4>Нужно повторить · '+unresolved.length+'</h4>'+rows(unresolved):''}
 ${fixed.length?'<details><summary>Исправлено · '+fixed.length+'</summary>'+rows(fixed)+'</details>':''}
 <div class="recommend"><h4>К следующему ДЗ</h4>
 <p>${unresolved.length?'Сначала разберите ошибки, затем предложите решить эти задания без подсказок.':'Для закрепления предложите решить исправленные задания через несколько дней.'}</p>
 ${suggestions.map((issue,i)=>`<label><input type="checkbox" checked data-work="${issue.work}" data-index="${issue.index}"><i class="session-checkbox" aria-hidden="true"></i><span>${esc(issue.q)}</span></label>`).join('')}
 <button class="button small" data-operation="repeat" data-id="${course.id}" data-student="${esc(student.id)}">Добавить к основному ДЗ</button></div>`}</article>`
}
