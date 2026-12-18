'use strict'
const MemoPet = (()=>{
  const slots=['hat','wear','thing','home']
  const catalog={
    hat:[['sprout','Росток',5],['berry','Берет',12],['frog','Лягушка',21],['crown','Корона',32],['witch','Звездочёт',45],['pilot','Очки пилота',55]],
    wear:[['kerchief','Косынка',0],['bow','Кардиган',14],['sailor','Матроска',23],['honey','Свитер',35],['magic','Мантия',48],['space','Скафандр',65]],
    thing:[['flower','Подсолнух',9],['cup','Какао',10],['plush','Квак',18],['dragon','Дракоша',30],['lantern','Фонарик',38],['rocket','Ракета',48]],
    home:[['attic','Мансарда',0],['cloud','Облака',24],['grove','В чаще',36],['snow','Шале',48],['cosmos','Космос',68],['bay','Маяк',90]]
  }
  const sets=['Садовник','Художник','Капитан','Монарх','Чародей','Пилот'].map((name,i)=>({
    name,...Object.fromEntries(slots.map(slot=>[slot,catalog[slot][i][0]]))
  }))
  const items=Object.fromEntries(slots.flatMap(slot=>catalog[slot].map(([id,name,cost])=>[id,{slot,name,cost}])))
  const tabs={look:'Образы',hat:'Шапки',wear:'Одежда',thing:'Вещи',home:'Домики'}
  const icons={
    look:'M9 6a3 3 0 1 1 4.7 2.5L12 10l-9 5q-2 2 0 3h18q2-1 0-3l-9-5M8 18v2h8v-2',
    hat:'M3 16v-3a9 9 0 0 1 18 0v3M2 16q10-2 20 0v4q-10-2-20 0ZM12 4V2M9 6q-3 3-2 8M15 6q3 3 2 8',
    wear:'M8 3 2 6l1 6 4-1v10h10V11l4 1 1-6-6-3a4 4 0 0 1-8 0ZM7 18h10M7 11V9m10 2V9',
    thing:'M4 10Q2 7 6 6Q9 2 12 3q4 0 5 3 5 0 3 5l-1 8q0 2-2 2H7q-2 0-2-2ZM5 11h14M11 7h2M8 15h8',
    home:'M2 11 11 3q1-1 2 0l9 8M5 10v9q0 2 2 2h10q2 0 2-2v-9M9 21v-6a3 3 0 0 1 6 0v6M17 6V3h3v6',
    edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',close:'M6 6l12 12M18 6 6 18',
    help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.5 9a2.6 2.6 0 1 1 4.1 2.3Q12 12 12 14m0 2.7v.1',
    mute:'M4 9H2v6h4l6 5V4L6 9H4ZM16 9l6 6m0-6-6 6',
    sound:'M4 9H2v6h4l6 5V4L6 9H4ZM16 8q4 4 0 8m3-11q6 7 0 14',
    camera:'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
    check:'M5 12l4 4L19 6',
    arrow:'M4 12h16m-7-7 7 7-7 7',
    left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
    lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3',
    pause:'M8 5v14M16 5v14',
    meteor:'M7 7h10q4 0 5 11c0 3-3 3-5 1l-2-2H9l-2 2c-2 2-5 2-5-1Q3 7 7 7ZM6 12h4M8 10v4M15 13h.2M18 11h.2M12 7V4h3'
  }
  const icon=key=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
  const coin=`<svg class="mp-coin" aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="17" r="14" fill="#c87924" stroke="#86411e" stroke-width="1.5"/><circle cx="16" cy="15" r="13.8" fill="#ffd569" stroke="#aa612a" stroke-width="1.3"/><circle cx="16" cy="15" r="10.9" fill="#f3ac3a" stroke="#fff1a7" stroke-width="1.6"/><path d="M7 15A9 9 0 0 1 22 8" fill="none" stroke="#ffce59" stroke-width="2"/><path d="M10 19v-7m0 2q6-5 6 1v4m0-5q6-5 6 1v4" stroke="#914717" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M5 9Q9 3 15 3" fill="none" stroke="#fff9cd" stroke-width="2" stroke-linecap="round"/></svg>`
  const coins=n=>`${n} ${n%10===1 && n%100!==11?'монета':n%10>=2 && n%10<=4 && !(n%100>=12 && n%100<=14)?'монеты':'монет'}`
  const roundButton=(key,title)=>`<button type="button" class="mp-round" data-action="${key}" aria-label="${title}" title="${title}">${icon(key)}</button>`
  const initial=()=>({name:'Мемо',balance:0,school:MemoSchool.fresh(),owned:['kerchief','attic'],outfit:{hat:null,wear:'kerchief',thing:null,home:'attic'},sound:false})
  const sessionSaves=new Map()
  function readPet(key){
    if(sessionSaves.has(key))return sessionSaves.get(key)
    try{
      const raw=localStorage.getItem(key)
      if(!raw)return initial()
      const data=JSON.parse(raw)
      const valid=Array.isArray(data.owned)&&data.owned.includes('attic')&&
        data.owned.every(id=>Object.hasOwn(items,id))&&new Set(data.owned).size===data.owned.length&&
        slots.every(slot=>{
          const id=data.outfit[slot]
          return (slot!=='home' && id===null)||(data.owned.includes(id)&&items[id].slot===slot)
        })&& typeof data.name==='string' && data.name.length<=24 &&
        Number.isSafeInteger(data.balance)&&data.balance>=0 &&
        (!Object.hasOwn(data,'school')||MemoSchool.valid(data.school))
      if(valid){
        data.school ??= MemoSchool.fresh()
        while(data.school.rank.length<MemoSchool.count)data.school.rank.push(0)
        delete data.stars
        delete data.step
        return data
      }
    }catch{}
    // Never overwrite unreadable saves.
    const temporary=initial()
    sessionSaves.set(key,temporary)
    return temporary
  }
  let audio
  function tone(note) {
    try {
      audio ||= new (window.AudioContext||window.webkitAudioContext)()
      if(audio.state==='suspended')audio.resume().catch(()=>{})
      const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain()
      osc.frequency.value=note
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(.055,t+.016)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.32)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t+.34)
    } catch { /* The game works without Web Audio. */ }
  }


  function show(main,owner){

    const key='memora-pet-v1:'+(owner?accountStateKey(owner):'guest')
    const pet=readPet(key)
    let category='look',choice=null
    main.innerHTML=`<section id="memoPet" aria-label="Питомец">
      <div class="mp-head">
        <div class="mp-info"><div class="mp-name"><h1></h1>${roundButton('edit','Изменить имя')}</div>
        <p>Собирай монеты в школьном походе.</p></div>
        <div class="mp-tools">${roundButton('camera','Сохранить картинку')}${roundButton('help','Как играть')}</div>
      </div>
      <div class="mp-layout">
        <div class="mp-play">
          <div class="mp-stage">
            <div class="mp-art">${MemoArt.scene(pet.outfit)}</div>
            <button type="button" class="mp-touch" aria-label="Погладить кота"></button>
            <div class="mp-wallet">${coin}<strong></strong></div>
            ${roundButton('sound','Звук')}
          </div>
          <button type="button" class="mp-meter" data-action="school">${icon('meteor')}<b>Школьный поход</b><span>Играть ${icon('arrow')}</span></button>
        </div>
        <section class="mp-shop" aria-label="Коллекция">
          <div class="mp-label"><h2>Коллекция</h2><span></span></div>
          <div class="mp-tabs" role="group" aria-label="Категория">${Object.entries(tabs).map(([id,label])=>`<button type="button" data-tab="${id}">${icon(id)}${label}</button>`).join('')}</div>
          <div class="mp-items"></div>
          <div class="mp-control" aria-live="polite"></div>
        </section>
      </div>
      <div class="mp-save" role="status"></div>
      <span class="mp-reader" role="status"></span>
      <dialog class="ms-school" aria-label="Школьный поход"></dialog>
      <dialog class="mp-dialog" aria-labelledby="mp-dialog-title"></dialog>
    </section>`
    const root=main.querySelector('#memoPet')
    const find=selector=>root.querySelector(selector)
    const scene=find('.mp-stage'),touch=find('.mp-touch'),dialog=find('.mp-dialog')
    const art=find('.mp-art'),wallet=find('.mp-wallet strong'),grid=find('.mp-items')
    const announce=text=>{find('.mp-reader').textContent=text}
    const reduced=()=>document.body.classList.contains('motion-off')||matchMedia('(prefers-reduced-motion: reduce)').matches
    const warn=()=>{find('.mp-save').textContent='Хранилище недоступно. Сейчас игра сохраняется только до закрытия страницы.'}
    if(sessionSaves.has(key))warn()
    function save(){
      if(!sessionSaves.has(key)){
        try{localStorage.setItem(key,JSON.stringify(pet));return}catch{warn()}
      }
      sessionSaves.set(key,pet)
    }
    function syncSound(){
      const btn=find('[data-action=sound]')
      btn.innerHTML=icon(pet.sound?'sound':'mute')
      btn.setAttribute('aria-pressed',String(pet.sound))
      btn.title=pet.sound?'Выключить звук':'Включить звук'
    }
    function selection(index) {
      const set=sets[index]
      const parts=category==='look'?slots:[category]
      const ids=parts.map(slot=>set[slot])
      const cost=ids.reduce((sum,id)=>sum+(pet.owned.includes(id)?0:items[id].cost),0)
      const equipped=parts.every(slot=>pet.outfit[slot]===set[slot])
      return {id:ids[0],parts,equipped,cost,name:category==='look'?set.name:items[ids[0]].name}
    }
    function previewOutfit(){
      const next={...pet.outfit}
      if(choice!==null)for(const slot of selection(choice).parts)next[slot]=sets[choice][slot]
      return next
    }
    let visible={...pet.outfit}
    function preview(){
      const next=previewOutfit()
      if(next.home!==visible.home)art.querySelector('.memo-room').innerHTML=MemoArt.room(next.home)
      if(next.wear!==visible.wear||next.hat!==visible.hat)art.querySelector('.memo-cat').innerHTML=MemoArt.portrait(next)
      if(next.thing!==visible.thing)art.querySelector('.memo-prop').innerHTML=MemoArt.prop(next.thing)
      visible=next
    }
    function actions(){
      const box=find('.mp-control')
      if(choice===null){
        box.innerHTML=`${icon(category)}<span>${category==='look'?'Выбери образ для примерки.':category==='home'?'Выбери домик для кота.':category==='thing'?'Выбери украшение для комнаты.':'Нажми на карточку для примерки.'}<small>Монеты тратятся только при покупке.</small></span>`
        return
      }
      const {cost,name,equipped}=selection(choice)
      const canRemove=category!=='home'&&category!=='look'
      const button=equipped?(canRemove?'Снять':'Выбрано'):cost?'Купить':category==='home'?'Поселиться':category==='thing'?'Поставить':'Надеть'
      const message=equipped?'Выбрано':cost>pet.balance?'Ещё '+coins(cost-pet.balance):cost?'Примерка':'В коллекции'
      box.innerHTML=`${roundButton('close','Закончить примерку')}<span><b>${name}</b><small>${message}</small></span>
        <button type="button" class="mp-get" ${cost>pet.balance||equipped&&!canRemove?'disabled':''}>${button}${cost?` ${coin}${cost}`:''}</button>`
    }
    function shelf(){
      for(const tab of root.querySelectorAll('[data-tab]'))tab.setAttribute('aria-pressed',String(tab.dataset.tab===category))
      find('.mp-label span').textContent=pet.owned.length+' / '+Object.keys(items).length
      grid.innerHTML=sets.map((set,i)=>{
        const {id,cost,name,equipped}=selection(i)
        const pic=MemoArt.thumbnail(category,category==='look'?set:id)
        return `<button type="button" class="mp-tile" data-item="${i}" aria-pressed="${choice===i}" aria-label="${name}, ${equipped?'выбрано':cost?coins(cost):'в коллекции'}">
          <span class="mp-thumb">${pic}</span><b>${name}</b>
          <span class="mp-price">${equipped?icon('check')+'Выбрано':cost?coin+cost:'В коллекции'}</span></button>`
      }).join('')
      actions()
    }
    function revealSelection(){
      const panel=find('.mp-control').getBoundingClientRect()
      const island=document.getElementById('accountIsland').getBoundingClientRect()
      const ceiling=document.querySelector(island.height?'.sidebar':'.shell header').offsetHeight
      const extra=panel.bottom+18-(island.height?island.top:innerHeight)
      if(extra>0||scene.getBoundingClientRect().top<ceiling||island.height&&window.scrollY>0)
        window.scrollBy({top:extra,behavior:reduced()?'instant':'smooth'})
    }
    function choose(index){
      choice=index
      for(const card of grid.children)card.setAttribute('aria-pressed',String(Number(card.dataset.item)===choice))
      preview()
      actions()
    }
    function acquire(){
      if(choice===null)return
      const {cost,equipped,parts,name}=selection(choice)
      if(cost>pet.balance||equipped&&['home','look'].includes(category))return
      const current=choice
      pet.balance-=cost
      for(const slot of parts){
        const id=sets[choice][slot]
        if(!pet.owned.includes(id))pet.owned.push(id)
        pet.outfit[slot]=equipped?null:id
      }
      if(equipped)choice=null
      save()
      preview()
      shelf()
      meter()
      if(pet.sound)tone(988)
      delight(null)
      announce(equipped?'Предмет снят':'Выбрано «'+name+'»')
      grid.children[current].focus({preventScroll:true})
      grid.children[current].scrollIntoView({block:'nearest',inline:'nearest'})
      revealSelection()
    }

    function meter(){
      wallet.textContent=pet.balance
      wallet.parentElement.setAttribute('aria-label',coins(pet.balance))
    }
    function play(){
      choose(null)
      MemoSchool.open(find('.ms-school'),pet,{save,coin,icon,tone,reduced,refresh(){meter();shelf()}})
    }
    let settle
    function delight(event){
      scene.classList.add('mp-happy')
      clearTimeout(settle)
      settle=setTimeout(()=>scene.classList.remove('mp-happy'),460)
      if(reduced())return
      const rect=scene.getBoundingClientRect()
      const pops=scene.querySelectorAll('.mp-pop')
      if(pops.length>=3)pops[0].remove()
      const float=document.createElement('span')
      float.className='mp-pop'
      float.setAttribute('aria-hidden','true')
      const edge=event?.clientX < rect.left+rect.width/2 ? .27 : .73
      float.style.left=rect.width*edge+'px'
      float.style.top=rect.height*.42+'px'
      float.textContent='♥'
      scene.append(float)
      const dx=(edge-.5)*95
      const pop=float.animate([
        {transform:'translate(-50%,0) scale(.8)',opacity:0},
        {transform:'translate(-50%,-20px)',opacity:1,offset:.2},
        {transform:`translate(calc(-50% + ${dx}px),-78px)`,opacity:0}
      ],{duration:680,easing:'ease-out'})
      pop.onfinish=pop.oncancel=()=>float.remove()
    }
    function stroke(event){
      if(pet.sound)tone(523)
      delight(event)
    }
    function openDialog(title,html){
      dialog.innerHTML=`<div class="mp-label"><h2 id="mp-dialog-title">${title}</h2>${roundButton('close','Закрыть')}</div>`+html
      dialog.showModal()
    }
    function rename(){
      openDialog('Имя питомца',`<form><input type="text" maxlength="16" required aria-label="Имя питомца" autocomplete="off"><button type="submit" class="mp-get">Сохранить</button></form>`)
      const input=find('input')
      input.value=pet.name
      input.focus()
      input.select()
      find('form').onsubmit=e=>{
        e.preventDefault()
        const name=input.value.replace(/\s+/g,' ').trim()
        if(!name){input.focus();return}
        pet.name=name
        find('h1').textContent=name
        save()
        dialog.close()
      }
    }
    async function picture(){
      const src=MemoArt.scene(visible).replace('<svg ','<svg width="1440" height="1160" ')
        .replace('<defs>','<style>.memo-mouth,.memo-smile{display:none}</style><defs>')
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src)
      try{
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=1440;canvas.height=1160
        canvas.getContext('2d').drawImage(img,0,0)
        if(!root.isConnected||dialog.open)return
        openDialog('Снимок на память','<img alt="Питомец в выбранном образе"><a class="mp-get" download="Memora-pet.png">Сохранить PNG</a>')
        find('.mp-dialog img').src=find('.mp-dialog a').href=canvas.toDataURL()
      }catch{toast('Не получилось сохранить снимок. Попробуй сделать скриншот.')}
    }
    // Horizontal strokes pet the cat; vertical drags still scroll the page.
    let stroked=false,strokeX=0
    touch.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      stroked=false
      strokeX=e.clientX
      touch.setPointerCapture(e.pointerId)
    }
    touch.onpointermove=e=>{
      if(!touch.hasPointerCapture(e.pointerId)||!e.isPrimary)return
      const box=touch.getBoundingClientRect()
      if(e.clientY<box.top||e.clientY>box.bottom||e.clientX<box.left||e.clientX>box.right)return
      if(Math.abs(e.clientX-strokeX)>Math.max(32,box.width*.22)){
        strokeX=e.clientX
        stroked=true
        stroke(e)
      }
    }
    dialog.onclose=()=>dialog.replaceChildren()
    root.onclick=event=>{
      const btn=event.target.closest('button')
      if(!btn||btn.disabled)return
      const {tab,item,action}=btn.dataset
      if(btn===touch){if(!stroked||event.detail===0)stroke(event)}
      else if(action==='school')play()
      else if(tab){category=tab;choice=null;preview();shelf();grid.scrollLeft=0}
      else if(item!==undefined){
        choose(choice===Number(item)?null:Number(item))
        if(choice!==null)revealSelection()
      }
      else if(action==='edit')rename()
      else if(action==='camera')picture()
      else if(action==='sound'){
        pet.sound=!pet.sound
        syncSound()
        save()
        if(pet.sound)tone(523)
      }else if(action==='help'){
        openDialog('Как играть',`<p>Мемо — кот-закладка. Он живёт на страницах Memora и любит, когда его гладят.</p>
          <p>В «Школьном походе» побеждай школьных монстриков. За каждого врага ты получаешь монеты, даже если не пройдёшь уровень. Трать их на вещи или постоянные улучшения.</p>
          <p>Примеряй вещи бесплатно. В цене образа учтены только те предметы, которых у тебя ещё нет. Чтобы снять вещь, выбери её в своей категории.</p>
          <p>Монеты не пропадают. Имя и коллекция хранятся на этом устройстве отдельно для каждого профиля.</p>`)
      }else if(action==='close'){
        if(dialog.open)dialog.close()
        else{const current=choice;choose(null);grid.children[current]?.focus({preventScroll:true})}
      }else if(btn.classList.contains('mp-get')&&!dialog.open)acquire()
    }
    find('h1').textContent=pet.name
    syncSound()
    meter()
    shelf()


  }
  return {show}
})()
