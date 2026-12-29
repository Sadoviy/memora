'use strict'
const MemoraStudio = (() => {
  const root=document.documentElement
  const looks={horizon:'Горизонт',pulse:'Пульс',atlas:'Атлас'}
  const key='memora-studio-look'
  root.dataset.look='pulse'
  root.dataset.appearance=root.dataset.look==='atlas'?'light':'dark'
  try{root.dataset.appearance=localStorage.getItem('memora-edition-theme')||root.dataset.appearance}catch{}
  const icons={
    home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
    library:'M4 4v16M9 4v16m5-15 5-1 3 15-5 1Z',
    homework:'M6 4h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 4h6m-7 6 3 3 5-6',
    anatomy:'M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-9 5 6 2h6l6-2M9 9l1 5-3 8m8-13-1 5 3 8m-7-8h4',
    animations:'M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3ZM10 8.5v7l5.5-3.5Z',
    pet:'M4 10Q3 6 4 3l5 3a13 13 0 0 1 6 0l5-3q1 3 0 7c5 13-21 13-16 0ZM8 12v1m8-1v1m-5 2q1 1 2 0',
    tutors:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
    workshop:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9q1-6 8-6t8 6',
    'teacher-workshop':'M3 4h18v13H3zM8 21h8m-4-4v4M7 13l4-4 3 2 3-4',
    notes:'M5 3h14v18H5zM8 8h8M8 12h8M8 16h4',
    builder:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1Zm10-9 4 4',
    exportAll:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
    mobileNavToggle:'M4 12h.2m7.7 0h.2m7.7 0h.2',
    newSet:'M12 4v16M4 12h16',sun:'M12 7a5 5 0 1 0 .1 0M12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    moon:'M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10Z',
    horizon:'M2 16h20M5 20h14M5 13a7 7 0 0 1 14 0M12 2v1m8 2-1 1M4 5l1 1',
    pulse:'M2 12h5l3-9 4 18 3-9h5',atlas:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',open:'M5 19 19 5M6 5h13v13',
    cards:'M6 6h15v14H6zM3 16V3h14',flip:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5',
    tour:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm6 4 2-6 5-2-2 6Z',
    trash:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',close:'M6 6l12 12M6 18 18 6',
    up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',check:'m4 12 5 5L20 6',
    search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5',
    tree:'M3 4h6v5H3zM14 15h7v5h-7zM14 4h7v5h-7zM6 9v8h8M9 6.5h5',
    eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
    settings:'M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-2v4m10-4v4M3 10h18',
    person:'M8 9a4 4 0 1 0 0-.1M5 20c0-6 14-6 14 0'
  }
  const icon=id=>`<svg class="mi" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`
  const samples=[]
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('motion-off')
  function turn(el,step){
    if(motion())el.animate([{opacity:.55,transform:`translateX(${step*18}px) rotate(${step*1.25}deg)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.23,1,.32,1)'})
  }
  function swipe(card,canMove,move){
    let drag, skipClick=false
    const reset=(x,speed)=>{
      if(x&&motion()){
        card.style.transition='none'
        card.style.translate=x+'px'
        card.getBoundingClientRect()
        card.style.transition='translate '+Math.max(145,245-Math.abs(speed)*75)+'ms cubic-bezier(.22,.85,.25,1.08)'
      }
      card.style.translate=''
    }
    card.onpointerdown=e=>{
      if(!e.isPrimary){drag=null;reset(0,0);return}
      skipClick=false
      if(e.pointerType==='mouse')return
      const x=parseFloat(getComputedStyle(card).translate)||0
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,width:card.clientWidth,offset:x}
      if(x){card.style.transition='none';card.style.translate=x+'px'}
    }
    card.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!drag.horizontal){
        if(Math.max(Math.abs(dx),Math.abs(dy))<8)return
        if(Math.abs(dx)<Math.abs(dy)*1.25){drag=null;reset(0,0);return}
        drag.horizontal=true
        card.style.transition='none'
      }
      drag.v=(e.clientX-drag.last)/Math.max(8,e.timeStamp-drag.time)
      drag.last=e.clientX
      drag.time=e.timeStamp
      drag.shift=drag.offset+dx*(canMove(-Math.sign(dx))?1:.18)
      card.style.translate=drag.shift+'px'
    }
    // Let the browser scroll vertically, but don't start native momentum on a card swipe.
    card.addEventListener('touchmove',e=>{
      if(drag?.horizontal&&e.cancelable&&e.touches.length===1)e.preventDefault()
    },{passive:false})
    card.onpointerup=card.onpointercancel=card.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return
      const d=drag
      drag=null
      skipClick=!!d.horizontal
      const dx=d.last-d.x,step=-Math.sign(dx),v=e.timeStamp-d.time>90?0:d.v||0
      const commit=Math.abs(dx)>Math.min(96,d.width*.26)||(Math.abs(dx)>22&&v*Math.sign(dx)>.55)
      if(e.type==='pointerup'&&d.horizontal&&commit&&canMove(step)){
        card.style.translate=''
        move(step,v)
      }else reset(d.shift||d.offset,v)
    }
    card.addEventListener('click',e=>{
      if(skipClick&&e.detail){skipClick=false;e.stopImmediatePropagation();e.preventDefault()}
    },true)
    return (step,v)=>reset(step*36,v)
  }
  function init(){
    if(window.MEMORA_OFFLINE){
      try{
        const color=localStorage.getItem('memora-preview-accent')
        if(validAccent(color))uiPreferences.accent=color
      }catch{}
    }
    for(const s of [seeds[0],seeds[3],seeds[4]]){
      const id='example-'+s.id
      samples.push({...s,id,cards:s.cards.map((c,i)=>({...c,id:id+'-'+i}))})
    }
    for(const b of $$('#deskNav button,#newSet')){
      b.insertAdjacentHTML('afterbegin',icon(b.dataset.nav||b.id))
    }
    $('#looks').innerHTML=Object.entries(looks).map(([id,name])=>`<button type="button" title="${name}" aria-label="${name}" aria-pressed="${root.dataset.look===id}" data-look-id="${id}">${icon(id)}</button>`).join('')
    $('#looks').onclick=e=>{
      const id=e.target.closest('button')?.dataset.lookId
      if(!id||root.dataset.look===id)return
      const update=()=>{
        root.dataset.look=id
        window.dispatchEvent(new Event('memora-look'))
        for(const b of $$('#looks button'))b.setAttribute('aria-pressed',String(b.dataset.lookId===id))
        try{localStorage.setItem(key,id)}catch{}
        const link=new URL(location.href)
        link.searchParams.set('look',id)
        history.replaceState(history.state,'',link)
        if(page==='home')home()
      }
      if(document.startViewTransition&&motion()&&e.detail)document.startViewTransition(update)
      else update()
    }
    $('#exportAll').addEventListener('click',()=>setMobileNav(false))
    $('#moreNav').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('#deskNav').contains(e.relatedTarget))setMobileNav(false)})
    const avatar=$('#accountAvatar')
    new MutationObserver(()=>{
      if(avatar.dataset.avatar==='person'&&!avatar.querySelector('svg'))avatar.innerHTML=icon('person')
    }).observe(avatar,{childList:true})
  }
  function copy(sample){
    const set=structuredClone(sample)
    set.id=uid()
    set.cards.forEach(c=>c.id=uid())
    state.sets.push(set)
    if(!save()){state.sets.pop();return}
    openStudy(set.id,mode)
    toast('Набор добавлен в коллекцию')
  }
  function date(){
    const now=new Date()
    for(const label of $$('[data-today]')){
      const text=now.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})
      label.textContent=text[0].toUpperCase()+text.slice(1)
    }
  }
  function offlinePalette(palettes){
    const panel=$('.customization')
    panel.innerHTML=`<h3>Цвет интерфейса</h3><p class="muted">Выбор сохраняется в этом браузере.</p>
      <div class="palette-swatches">${palettes.map(([color,label])=>`<button type="button" class="palette-swatch" data-accent="${color}" style="--swatch:${color}" aria-label="${label}" title="${label}" aria-pressed="${color===uiPreferences.accent}"></button>`).join('')}</div>
      <label class="field accent-picker">Свой цвет<input type="color" id="customAccent" value="${uiPreferences.accent}"><output for="customAccent">${uiPreferences.accent.toUpperCase()}</output></label>`
    const picker=$('#customAccent',panel)
    const applyColor=color=>{
      if(!validAccent(color))return
      for(const btn of panel.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.accent===color))
      picker.value=color
      $('output',panel).textContent=color.toUpperCase()
      uiPreferences.accent=color
      try{localStorage.setItem('memora-preview-accent',color)}catch{toast('Не удалось сохранить цвет')}
      applyTheme(page==='builder'?draft:current())
      if(page==='builder'&&draft.settings.accent===defaults.accent&&$('[data-setting=accent]'))$('[data-setting=accent]').value=color
    }
    panel.onclick=e=>applyColor(e.target.closest('button')?.dataset.accent)
    picker.oninput=()=>applyColor(picker.value)
  }
  function emptyLibrary(){
    return `<div class="blankShelf">
      ${MemoraArt.plate('book')}
      <div><h2>Первый набор</h2><p>Запиши вопрос на одной стороне карточки и ответ на другой.</p></div>
      <button class="button primary" id="startSet">${icon('newSet')} Создать набор</button>
    </div>`
  }
  function bindDecks(){
    for(const b of $$('[data-recent-open]'))b.onclick=()=>openStudy(b.dataset.recentOpen,b.dataset.recentMode)
  }
  function library(){
    if($('#startSet'))$('#startSet').onclick=()=>openBuilder()
    if(!state.sets.length){
      $('.library-browser').insertAdjacentHTML('afterend',decks())
      $('#goLibrary').remove()
      bindDecks()
      return
    }
    const tree=$('.library-tree')
    tree.insertAdjacentHTML('beforebegin',`<div class="libraryFinder">
      <label>${icon('library')}<input type="search" aria-label="Поиск по наборам" placeholder="Название или предмет" maxlength="100"></label>
      <span role="status"></span></div><div class="matches" hidden></div>`)
    const input=$('.libraryFinder input'), results=$('.matches'),status=$('.libraryFinder [role=status]')
    input.oninput=()=>{
      const q=norm(input.value)
      tree.hidden=!!q
      results.hidden=!q
      results.replaceChildren()
      const found=q?state.sets.filter(s=>norm(s.title+' '+s.subject).includes(q)):[]
      status.textContent=q?'Найдено · '+found.length:'Всего · '+state.sets.length
      if(q&&!found.length)results.textContent='Попробуй другое название или предмет.'
      for(const set of found){
        const row=document.createElement('button')
        row.innerHTML=`<span>${esc(set.title)}</span><small>${esc(set.subject)}</small>${icon('right')}`
        row.onclick=()=>openStudy(set.id)
        results.append(row)
      }
    }
    input.oninput()
  }
  function decks(){
    const recent=recentPackSummaries()
    if(state.studentSurvey?.subjects?.length)recent.sort((a,b)=>preferredSubjectRank(a.set.subject)-preferredSubjectRank(b.set.subject))
    const sets=state.sets.length?state.sets:samples
    const entries=[...recent,...sets.filter(s=>!recent.some(r=>r.set.id===s.id)).slice(0,3-recent.length).map(set=>({set}))]
    const cards=entries.map(({set,mode,last},i)=>{
      const demo=samples.includes(set)
      const title=demo?set.subject:set.title
      const count=set.cards.length
      const n=demo?0:mastered(set)
      const sub=demo?set.title.split(': ')[1]:set.subject
      const art=setArt(set)
      const style=demo||!settings(set).coverImage?'':coverStyle(set)
      const picture=style.includes('url(')
      const img=demo||!art?MemoraArt.plate(String(set.subject).toLowerCase()):`<span class="inkArt" style="mask-image:url('${art}')"></span>`
      return `<button type="button" class="lesson${picture?' hasCover':''}" style="${picture?esc(style):''}" data-recent-open="${esc(set.id)}" data-recent-mode="${esc(homeModeFor(mode,'cards'))}">
        <span class="lessonPic">${img}</span>
        <span class="lessonIdx">0${i+1}</span><span class="lessonMeta">${icon('cards')}${count}${demo?' карточек':' · '+n+' освоено'}</span>
        <span class="lessonText"><b>${esc(title)}</b><span>${esc(sub||'Карточки')}</span></span>
        <span class="lessonArrow">${icon('open')}</span>
      </button>`
    }).join('')
    return `<section class="recent-section">
      <div class="sectionLine"><h2>${recent.length?'Продолжить':state.sets.length?'Моя коллекция':'Готовые наборы'}</h2><button id="goLibrary">Мои наборы ${icon('right')}</button></div>
      <div class="lessons">${cards}</div></section>`
  }
  function home(){
    const look=root.dataset.look
    const pulse=look==='pulse',atlas=look==='atlas'
    const track=!account||privacy.saveProgress
    const survey=state.studentSurvey
    const tools=`<div class="homeTools">
      <button id="startSiteTour">${icon('tour')}Экскурсия</button>
      ${account?'<button id="startUpdateTour">Что нового</button>':''}
      ${account?.role!=='teacher'?`<button id="${survey?'editSurvey':'startSurvey'}">${icon('settings')}${survey&&!survey.skipped?'Мои предпочтения':'Настроить обучение'}</button>`:''}
      </div>`
    const dayLabel=`<span class="todayLabel">${icon('calendar')}<span data-today></span></span>`
    const test=`<div class="featureCopy">
      ${!pulse&&!atlas?dayLabel:''}
      <h1>${track?'Тест дня':'Карточки'}</h1>
      <p id="todayInfo">${track?'10 вопросов · 6 верных для зачёта':'Выбери тему и начни повторение'}</p>
      <button class="launch" id="${track?'dailyStart':'heroStudy'}"><span>${track?'Начать тест':'К карточкам'}</span>${icon('right')}</button>
      </div>`
    const progress=track?'<section id="daily" aria-label="Ежедневная практика"></section>':''
    const art=atlas?MemoraArt.orrery():pulse?MemoraArt.wire():MemoraArt.landscape()
    const heading=atlas||pulse?`<div class="mast"><h2>${atlas?'Учебный журнал':'Практика'}</h2>${dayLabel}</div>`:''
    const hero=pulse?`<div class="deckStage">
        <div class="deckTitle"><h2>Быстрое повторение</h2><span id="focusCount"></span></div>
        <div class="deckField">${art}<div class="deckStack"><button id="focusCard" aria-label="Перевернуть карточку" aria-pressed="false"></button></div></div>
        <div class="deckControls"><button id="deckPrev" aria-label="Предыдущая карточка">${icon('left')}</button>
          <button id="deckOpen">Открыть набор ${icon('open')}</button>
          <button id="deckNext" aria-label="Следующая карточка">${icon('right')}</button></div>
      </div>${track?`<div class="pulseSide">${test}${progress}</div>`:''}`:
      `<section class="feature">${art}${test}</section>${progress}`
    const metrics=`<div class="totals"><span><b>${state.sets.length}</b> Наборы</span><span><b>${state.sets.reduce((sum,s)=>sum+mastered(s),0)} / ${state.sets.reduce((sum,s)=>sum+s.cards.length,0)}</b> Освоено</span><span><b>${state.sessions}</b> Занятия</span></div>`
    main.innerHTML=`<div class="startPage${track?'':' untracked'}">${heading}${hero}${decks()}<div class="studyFoot">${metrics}${tools}</div></div>`
    date()
    daily.refresh()
    if(!track&&!pulse)$('#heroStudy').onclick=()=>$('.lesson').click()
    $('#goLibrary').onclick=()=>go('library')
    const pref=$('#startSurvey,#editSurvey')
    if(pref)pref.onclick=startStudentSurvey
    bindDecks()
    if(pulse)preview()
  }
  function preview(){
    const s=[...state.sets,...samples].find(s=>s.id===$('.lesson').dataset.recentOpen&&s.cards.length)||samples[0]
    let pos=0
    const flip=$('#focusCard')
    function announce(){
      const back=flip.getAttribute('aria-pressed')==='true'
      flip.setAttribute('aria-label',sides(s.cards[pos],s)[back?1:0]+(back?'. Показать вопрос':'. Показать ответ'))
    }
    const settle=swipe(flip,()=>s.cards.length>1,show)
    function show(step,velocity){
      pos=(pos+step+s.cards.length)%s.cards.length
      $('#focusCount').textContent=`${pos+1} / ${s.cards.length}`
      flip.setAttribute('aria-pressed','false')
      flip.innerHTML=`<span class="previewFaces">${sides(s.cards[pos],s).map((text,i)=>`<span class="previewFace"><span>${esc(i?'Ответ':s.subject||'Вопрос')}</span><b class="${text.length>22?'long':''}">${esc(text)}</b><span>${icon('flip')} Перевернуть</span></span>`).join('')}</span>`
      announce()
      if(velocity!==undefined)settle(step,velocity)
      else if(step)turn(flip,step)
    }
    flip.onclick=()=>{flip.setAttribute('aria-pressed',String(flip.getAttribute('aria-pressed')!=='true'));announce()}
    $('#deckPrev').onclick=()=>show(-1)
    $('#deckNext').onclick=()=>show(1)
    $('#deckPrev').disabled=$('#deckNext').disabled=s.cards.length===1
    $('#deckOpen').onclick=()=>{openStudy(s.id);if(pos&&mode==='cards'){index=pos;renderCards()}}
    show(0)
  }
  return {init,home,samples,copy,date,turn,swipe,icon,library,emptyLibrary,offlinePalette}
})()
