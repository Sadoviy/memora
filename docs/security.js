'use strict'
const otpField='<label class="field">Код из приложения<input name="code" id="authCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" placeholder="000000"></label>'
function showMailCode(form,result,anchor){
 form.dataset.challenge=result.challenge
 form.dataset.stage=result.stage||''
 let label=form.querySelector('.mail-code')
 if(!label){
  anchor.insertAdjacentHTML('beforebegin','<label class="field mail-code"><span></span><input name="mailCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" placeholder="000000"><small class="muted">Код действует 5 минут. Если письма нет, проверь «Спам».</small><button type="button" class="button small">Отправить ещё раз</button></label>')
  label=form.querySelector('.mail-code')
  label.querySelector('button').onclick=()=>{
   delete form.dataset.challenge
   delete form.dataset.stage
   label.remove()
   form.requestSubmit()
  }
 }
 label.querySelector('span').textContent=result.stage==='old'?'Код с текущей почты':result.stage==='new'?'Код с новой почты':'Код из письма Memora'
 const field=label.querySelector('input')
 field.value=''
 field.focus()
}
function addMailCode(form,body){
 if(form.dataset.challenge)Object.assign(body,{challenge:form.dataset.challenge,stage:form.dataset.stage,mailCode:form.elements.mailCode.value})
}
async function securityRequest(route,body){
 const response=await apiFetch('/api/'+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Попробуй ещё раз')
 return result
}
function securityDialog(mode='security',token=''){
 const modal=$('#modal'),root=$('#modalContent')
 root.innerHTML='<h2>Безопасность</h2><form id="securityForm"><div id="securityFields"></div><p role="status" id="securityMessage"></p><div class="toolbar"><button type="button" class="button" id="securityClose">Закрыть</button><button class="button primary" id="securitySubmit">Продолжить</button></div></form>'
 if(!modal.open)modal.showModal()
 const form=$('#securityForm'),fields=$('#securityFields'),message=$('#securityMessage'),submit=$('#securitySubmit')
 $('#securityClose').onclick=()=>modal.close()
 const password='<label class="field">Текущий пароль<input type="password" maxlength="128" name="password" autocomplete="current-password" required></label>'
 function done(text){fields.replaceChildren();message.textContent=text;submit.remove()}
 submit.hidden=true
 if(mode==='security'){
  message.textContent='Проверяем настройки…'
  securityRequest('security').then(s=>{
   message.textContent=''
   const description=s.verified?'Код для входа приходит на подтверждённую почту.':s.legacy?'Сейчас вход защищён приложением. После подтверждения почты коды будут приходить на неё.':'Привяжи почту, чтобы получать коды входа и восстанавливать пароль. Для ранее созданных аккаунтов это по желанию.'
   fields.innerHTML='<p>'+description+'</p>'+(s.mailReady?'<button class="button primary" type="button" id="addMail">'+(s.verified?'Изменить почту':'Привязать почту')+'</button>':'<p>Почтовый сервис временно недоступен.</p>')+'<p><a href="mailto:sadoviy8@gmail.com">Написать в поддержку</a></p>'
   if(s.mailReady)fields.querySelector('#addMail').onclick=()=>securityDialog('email',s.legacy)
  }).catch(e=>message.textContent=e.message)
  return
 }
 submit.hidden=false
 if(mode==='forgot')fields.innerHTML='<label class="field">Юзернейм<input name="username" required maxlength="24" autocomplete="username"></label>'
 if(mode==='reset')fields.innerHTML='<label class="field">Новый пароль<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>'
 if(mode==='email')fields.innerHTML='<p>После подтверждения почты другие сеансы завершатся. Для входа понадобятся пароль и код из письма.</p>'+'<label class="field">Почта<input name="email" type="email" required maxlength="254" autocomplete="email"></label>'+password
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  addMailCode(form,data)
  if(mode==='reset')data.token=token
  submit.disabled=true
  message.textContent=''
  try{
   const result=await securityRequest(mode,data)
   if(result.mailRequired){
    showMailCode(form,result,message)
    fields.querySelector('[name=email]').readOnly=true
    if(token&&result.stage==='new'&&!fields.querySelector('#authCode'))fields.insertAdjacentHTML('beforeend',otpField)
    submit.textContent='Подтвердить'
    return
   }
   done({email:'Почта подтверждена. При следующем входе мы отправим код на неё.',forgot:'Если почта подтверждена, на неё придёт одноразовая ссылка на 15 минут.',reset:'Пароль изменён. Все сеансы завершены. Войди заново.'}[mode])
  }catch(err){message.textContent=err.message}finally{submit.disabled=false}
 }
}
{
 const action=location.hash.match(/^#(reset)=([a-f0-9]{64})$/)
 if(action){
  history.replaceState(null,'',location.pathname+location.search)
  window.addEventListener('load',()=>securityDialog(action[1],action[2]),{once:true})
 }
}
async function validImageFile(file,max){
 if(!file.size||file.size>max)return false
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer())
 const starts=(...signature)=>signature.every((n,i)=>bytes[i]===n)
 if(file.type==='image/png')return starts(137,80,78,71,13,10,26,10)
 if(file.type==='image/jpeg')return starts(255,216,255)
 return file.type==='image/webp'&&starts(82,73,70,70)&&String.fromCharCode(...bytes.slice(8))==='WEBP'
}

const presenceUI=(()=>{
 let current=null, online=false, owner=false, pending=null
 const menu=document.getElementById('accountMenu')
 const button=document.createElement('button')
 button.type='button'
 button.setAttribute('role','menuitem')
 button.textContent='Статистика пользователей'
 button.id='menuStatistics'
 button.hidden=true
 document.getElementById('menuProfile').after(button)
 function clearStats(){
  const view=document.getElementById('userStatistics')
  if(!view)return
  view.remove()
  document.getElementById('modal').close()
 }
 function paint(){
  button.hidden=!owner
  const label=document.getElementById('accountStatus')
  if(!current){delete label.dataset.online;return}
  label.dataset.online=String(online)
  label.textContent=(online?'Онлайн':'Офлайн')+' · @'+current.username
  document.getElementById('menuSub').textContent=(online?'Онлайн':'Офлайн')+' · '+(current.role==='teacher'?'Преподаватель':'Ученик')+' · @'+current.username
 }
 function show(users){
  const view=document.getElementById('userStatistics')
  if(!view)return
  const count=users.filter(u=>u.online).length
  for(const [id,n] of [['total',users.length],['online',count],['offline',users.length-count]])view.querySelector('[data-count='+id+']').textContent=n
  const search=view.querySelector('input'),list=view.querySelector('ul')
  const renderList=()=>{
   const q=search.value.trim().toLowerCase()
   const rows=users.filter(u=>(u.nickname+' @'+u.username).toLowerCase().includes(q))
   list.replaceChildren()
   for(const user of rows){
    const row=document.createElement('li'),identity=document.createElement('div'),login=document.createElement('small'),status=document.createElement('span')
    identity.textContent=user.nickname
    login.textContent='@'+user.username
    identity.append(login)
    status.dataset.online=String(user.online)
    status.textContent=user.online?'Онлайн':'Офлайн'
    row.append(identity,status)
    list.append(row)
   }
   if(!rows.length)list.textContent='Совпадений нет'
  }
  search.oninput=renderList
  renderList()
  view.querySelector('[role=status]').textContent='Обновлено в '+new Date().toLocaleTimeString('ru-RU')+' · Онлайн за последние 90 секунд'
 }
 async function refresh(){
  pending?.abort()
  if(!current||document.hidden)return
  const controller=pending=new AbortController()
  const timer=setTimeout(()=>controller.abort(),12000)
  const stats=owner&&!!document.getElementById('userStatistics')
  try{
   if(!navigator.onLine)throw Error()
   const response=await apiFetch('/api/presence'+(stats?'?stats=1':''),{method:'POST',cache:'no-store',signal:controller.signal})
   const data=await response.json()
   if(pending!==controller)return
   if(!response.ok||data.username!==current.username)throw Error()
   online=true
   owner=data.owner===true
   if(!owner)clearStats()
   else if(stats&&Array.isArray(data.users))show(data.users)
  }catch{
   if(pending!==controller)return
   online=owner=false
   if(document.getElementById('userStatistics')){clearStats();toast('Не удалось обновить статистику')}
  }finally{
   clearTimeout(timer)
   if(pending===controller){pending=null;paint()}
  }
 }
 button.onclick=()=>{
  if(!owner)return
  menu.classList.add('hidden')
  $('#accountButton').setAttribute('aria-expanded','false')
  $('#modalContent').innerHTML=`<section id="userStatistics" aria-labelledby="statsTitle">
    <div class="toolbar"><h2 id="statsTitle">Пользователи</h2><button class="button small" type="button" aria-label="Закрыть статистику">Закрыть</button></div>
    <div class="user-totals"><div><strong data-count="total">…</strong>Всего</div><div><strong data-count="online">…</strong>Онлайн</div><div><strong data-count="offline">…</strong>Офлайн</div></div>
    <input type="search" aria-label="Поиск по нику или юзернейму" placeholder="Ник или @юзернейм" autocomplete="off">
    <ul aria-label="Зарегистрированные пользователи"></ul><small role="status">Обновляем список…</small></section>`
  const dialog=$('#modal'),view=$('#userStatistics')
  view.querySelector('button').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>view.remove(),{once:true})
  dialog.showModal()
  refresh()
 }
 setInterval(refresh,30000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('online',refresh)
 window.addEventListener('offline',refresh)
 window.addEventListener('storage',e=>{if(!e.key||e.key===remoteApiTokenKey){pending?.abort();pending=null;online=owner=false;clearStats();paint();refresh()}})
 return user=>{
  if(user!==current){
   pending?.abort()
   pending=null
   current=user
   online=owner=false
   clearStats()
   refresh()
  }
  paint()
 }
})()
