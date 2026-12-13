'use strict'
const otpField='<label class="field">Код из приложения<input name="code" id="authCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" placeholder="000000"></label>'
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
   fields.innerHTML='<p>'+(s.enabled?'Двухфакторная защита включена.':'Добавь второй шаг входа через приложение-аутентификатор.')+'</p>'+(s.enabled?'':'<button class="button primary" id="enableMfa" type="button">Подключить 2FA</button>')+(s.mailReady?'<p>'+(s.verified?'Почта подтверждена.':'Подтверди почту для восстановления пароля.')+'</p><button class="button" type="button" id="addMail">'+(s.verified?'Изменить почту':'Добавить почту')+'</button>':'<p class="muted">Восстановление по почте пока недоступно. Сохрани резервную копию ключа аутентификатора в надёжном месте.</p>')
   if(!s.enabled)fields.querySelector('#enableMfa').onclick=()=>securityDialog('mfa-start')
   if(s.mailReady)fields.querySelector('#addMail').onclick=()=>securityDialog('email',s.enabled)
  }).catch(e=>message.textContent=e.message)
  return
 }
 submit.hidden=false
 if(mode==='forgot')fields.innerHTML='<label class="field">Юзернейм<input name="username" required maxlength="24" autocomplete="username"></label>'
 if(mode==='reset')fields.innerHTML='<label class="field">Новый пароль<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>'
 if(mode==='verify-email')submit.textContent='Подтвердить почту'
 if(mode==='email')fields.innerHTML='<label class="field">Почта<input name="email" type="email" required maxlength="254" autocomplete="email"></label>'+password+(token?otpField:'')
 if(mode==='mfa-start')fields.innerHTML='<p>Подтверди пароль. При подключении другие сеансы завершатся.</p>'+password
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  if(mode==='reset'||mode==='verify-email')data.token=token
  submit.disabled=true
  message.textContent=''
  try{
   const result=await securityRequest(mode,data)
   if(mode==='mfa-start'){
    mode='mfa-confirm'
    fields.insertAdjacentHTML('beforeend','<p>Введи ключ вручную в приложение-аутентификатор. Выбери код по времени (TOTP). Сохрани ключ в надёжном месте. Без него восстановить 2FA нельзя.</p><code style="display:block;overflow-wrap:anywhere;user-select:all"></code>'+otpField)
    fields.querySelector('code').textContent=result.secret
    fields.querySelector('#authCode').focus()
    submit.textContent='Включить 2FA'
    return
   }
   done({'mfa-confirm':'Защита включена. Для следующего входа дождись нового кода.',email:'Проверь почту и подтверди адрес в течение 15 минут.',forgot:'Если почта подтверждена, на неё придёт ссылка на 15 минут.',reset:'Пароль изменён. Все сеансы завершены. Войди заново.','verify-email':'Почта подтверждена.'}[mode])
  }catch(err){message.textContent=err.message}finally{submit.disabled=false}
 }
}
{
 const action=location.hash.match(/^#(reset|verify-email)=([a-f0-9]{64})$/)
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
