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
