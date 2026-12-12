/* Replace browser validation bubbles while retaining HTML constraints. */
let clearFieldHint,reporting=false
document.addEventListener('invalid',event=>{
 const field=event.target
 if(!field.matches('input,textarea,select')||!field.getClientRects().length)return
 event.preventDefault()
 if(reporting)return
 reporting=true
 queueMicrotask(()=>{reporting=false})
 if(clearFieldHint)clearFieldHint()
 const note=document.createElement('span')
 note.id='fieldHint'
 note.setAttribute('role','alert')
 note.textContent=field.validity.patternMismatch&&field.closest('#lessonCalendar')?'Укажи часы от 0 до 23 и минуты от 0 до 59':field.validity.valueMissing?'Заполни это поле':field.validity.typeMismatch&&field.type==='url'?'Введи полный адрес ссылки, включая https://':field.validationMessage
 const old=field.getAttribute('aria-describedby'),invalid=field.getAttribute('aria-invalid')
 field.after(note)
 field.setAttribute('aria-describedby',[old,note.id].filter(Boolean).join(' '))
 field.setAttribute('aria-invalid','true')
 const controller=new AbortController()
 const clear=()=>{
  controller.abort()
  note.remove()
  for(const [key,value] of [['aria-describedby',old],['aria-invalid',invalid]])value===null?field.removeAttribute(key):field.setAttribute(key,value)
  clearFieldHint=null
 }
 clearFieldHint=clear
 for(const name of ['input','change'])field.addEventListener(name,clear,{signal:controller.signal})
 field.addEventListener('keydown',e=>{if(e.key==='Escape')clear()},{signal:controller.signal})
 document.addEventListener('click',e=>{if(e.target!==field)clear()},{signal:controller.signal,capture:true})
 field.focus()
 field.scrollIntoView({block:'center'})
 queueMicrotask(()=>{if(!field.isConnected||document.activeElement!==field)clear()})
},true)

function lessonCalendar(trigger,input){
 const dialog=document.createElement('dialog')
 dialog.id='lessonCalendar'
 dialog.setAttribute('aria-label','Дата и время занятия')
 dialog.innerHTML=`<form>
 <header><button type="button" aria-label="Предыдущий месяц" data-step="-1"></button><strong aria-live="polite"></strong><button type="button" aria-label="Следующий месяц" data-step="1"></button></header>
 <div class="week">${'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(d=>'<span>'+d+'</span>').join('')}</div>
 <div class="days"></div>
 <div class="clockRow">Время <input type="text" inputmode="numeric" maxlength="2" pattern="[01]?[0-9]|2[0-3]" aria-label="Часы" required> : <input type="text" inputmode="numeric" maxlength="2" pattern="[0-5]?[0-9]" aria-label="Минуты" required></div>
 <footer><button type="button" class="erase">Очистить</button><button type="button" class="today">Сегодня</button><button class="apply">Готово</button></footer></form>`
 document.body.append(dialog)
 const form=dialog.firstChild,days=form.querySelector('.days'),[hour,minute]=form.querySelectorAll('input')
 const pad=n=>String(n).padStart(2,'0')
 let date=input.value?new Date(input.value):new Date()
 hour.value=pad(date.getHours());minute.value=pad(date.getMinutes())
 function draw(focus=false){
  const y=date.getFullYear(),m=date.getMonth(),first=(new Date(y,m,1).getDay()+6)%7
  form.querySelector('strong').textContent=date.toLocaleDateString('ru',{month:'long',year:'numeric'})
  days.replaceChildren()
  for(let n=1;n<=new Date(y,m+1,0).getDate();n++){
   const day=document.createElement('button'),value=new Date(y,m,n),selected=n===date.getDate()
   day.type='button';day.textContent=n
   day.tabIndex=selected?0:-1
   day.setAttribute('aria-label',value.toLocaleDateString('ru',{dateStyle:'long'}))
   day.setAttribute('aria-pressed',String(selected))
   if(n===1)day.style.gridColumnStart=first+1
   if(value.toDateString()===new Date().toDateString())day.setAttribute('aria-current','date')
   day.onclick=()=>{date=value;draw(true)}
   days.append(day)
  }
  if(focus)days.querySelector('[aria-pressed=true]').focus()
 }
 days.onkeydown=e=>{
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}[e.key]
  if(delta){e.preventDefault();date.setDate(date.getDate()+delta);draw(true)}
 }
 for(const b of form.querySelectorAll('[data-step]'))b.onclick=()=>{
  const d=date.getDate()
  date.setMonth(date.getMonth()+Number(b.dataset.step),1)
  date.setDate(Math.min(d,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()))
  draw()
 }
 form.querySelector('.today').onclick=()=>{date=new Date();draw(true)}
 form.querySelector('.erase').onclick=()=>{input.value='';trigger.textContent='Выбрать дату и время';dialog.close()}
 form.onsubmit=e=>{
  e.preventDefault()
  const time=pad(hour.value)+':'+pad(minute.value)
  input.value=[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')+'T'+time
  trigger.textContent=date.toLocaleDateString('ru')+' · '+time
  dialog.close()
 }
 dialog.onclose=()=>{dialog.remove();trigger.focus()}
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 draw()
 dialog.showModal()
 days.querySelector('[aria-pressed=true]').focus()
}

