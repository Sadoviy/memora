(() => {
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ios) {
    document.documentElement.classList.add('ios-device')
    const preventZoom = event => {
      if (!document.documentElement.classList.contains('homework-view') && event.cancelable) event.preventDefault()
    }
    document.addEventListener('gesturestart', preventZoom, {passive:false})
    document.addEventListener('touchmove', event => {
      if (event.touches.length > 1) preventZoom(event)
    }, {passive:false})
  }
  if (window.MemoraFiles) {
    document.addEventListener('click', event => {
      if (event.target.closest('[data-pin-widget]')) window.MemoraFiles.pinWidget()
      if (event.target.closest('[data-check-update]')) window.MemoraFiles.checkUpdates()
    })
    return
  }
  if ('serviceWorker' in navigator && isSecureContext && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).then(reg => {
      let checked = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine && Date.now() - checked > 3600000) {
          checked = Date.now()
          reg.update().catch(() => {})
        }
      })
    }).catch(error => console.warn('Memora: офлайн-режим недоступен', error))
  }
  if (installed || /Android.*; wv\)/.test(navigator.userAgent) || location.protocol === 'file:') return

  const guide = document.createElement('dialog')
  guide.id = 'iosGuide'
  guide.setAttribute('aria-labelledby', 'iosTitle')
  guide.innerHTML = `
    <form method="dialog"><button class="settings-close" aria-label="Закрыть" autofocus>×</button></form>
    <img width="58" height="58" src="assets/memora-180.png" alt="">
    <h2 id="iosTitle" tabindex="-1">Чем вы пользуетесь?</h2>
    <div class="platforms">
      <button class="ios-copy" data-platform="ios">iOS</button>
      <button class="ios-copy" data-platform="android">Android</button>
    </div>
    <section hidden data-guide="android">
      <p>Скачайте APK на телефон и откройте его в «Загрузках». Нажмите «Установить».</p>
      <p class="muted">Если Android запросит разрешение на установку из браузера, проверьте источник файла. После установки разрешение можно отключить.</p>
      <a class="ios-copy" href="./Memora-1.5.23.apk" download="Memora-1.5.23.apk">Скачать APK · 11,7 МБ</a>
    </section>
    <section hidden data-guide="ios">
    <p class="muted">Открой сайт в Safari на iPhone или iPad.</p>
    <ol>
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H4v13h16V9h-4M12 15V2m-5 5 5-5 5 5"/></svg>Нажми «Поделиться». Если кнопки нет, открой меню «…».</li>
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/></svg>Выбери «На экран Домой». При необходимости открой «Ещё».</li>
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>Включи «Открывать как веб-приложение», если есть такой пункт, и нажми «Добавить».</li>
    </ol>
    <p class="muted">Гостевые наборы могут остаться в Safari. Перед установкой сохрани резервную копию в настройках. Затем открой Memora с иконки при подключении к интернету и войди в свой аккаунт.</p>
    <button type="button" class="ios-copy">Скопировать ссылку</button>
    </section>
    <button type="button" hidden data-back aria-label="Назад к выбору системы"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>Назад</button>`
  document.body.append(guide)
  const copy = guide.querySelector('[data-guide="ios"] button')
  const title = guide.querySelector('h2')
  const choices = guide.querySelector('.platforms')
  const back = guide.querySelector('[data-back]')
  function select(platform) {
    title.textContent = platform === 'ios' ? 'Memora на экране «Домой»' :
      platform === 'android' ? 'Memora для Android' : 'Чем вы пользуетесь?'
    choices.hidden = !!platform
    back.hidden = !platform
    for (const section of guide.querySelectorAll('[data-guide]')) section.hidden = section.dataset.guide !== platform
    guide.scrollTop = 0
    if (guide.open) title.focus()
  }
  for (const button of choices.children) button.onclick = () => select(button.dataset.platform)
  back.onclick = () => select()
  copy.onclick = async () => {
    const url = new URL('./', location.href).href
    try {
      await navigator.clipboard.writeText(url)
      copy.textContent = 'Ссылка скопирована'
    } catch { window.prompt('Скопируй ссылку для Safari', url) }
  }
  document.documentElement.classList.add('can-install-ios')
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-ios-install]')) return
    document.getElementById('accountMenu').classList.add('hidden')
    document.getElementById('accountButton').setAttribute('aria-expanded','false')
    copy.textContent = 'Скопировать ссылку'
    select()
    guide.showModal()
  })
})()
