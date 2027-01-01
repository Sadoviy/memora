export function mountTrainer(container, {book:original,images}, config) {
 const shadow=container.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>${config.css}</style><section id="trainerRoot">
  <header class="bar"><button type="button" class="bare" id="back"></button><div id="actions" class="row"></div></header>
  <div id="warning" role="status" hidden></div>
  <nav id="modes" aria-label="Режимы тренажёра"></nav>
  <div id="main" tabindex="-1"></div>
  <dialog id="modal" aria-labelledby="modalTitle"></dialog>
  <div id="toast" role="status" hidden></div>
 </section>`
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => {const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
const uid = () => 's'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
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

const $ = s=>shadow.querySelector(s)
const icons={...{"cards":"M6 6h15v14H6zM3 16V3h14","flip":"M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5","exportAll":"M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5","newSet":"M12 4v16M4 12h16","builder":"M4 16 16 4q2-2 4 0t0 4L8 20l-5 1Zm10-9 4 4","home":"M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z","notes":"M5 3h14v18H5zM8 8h8M8 12h8M8 16h4","atlas":"M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14","homework":"M6 4h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 4h6m-7 6 3 3 5-6","anatomy":"M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-9 5 6 2h6l6-2M9 9l1 5-3 8m8-13-1 5 3 8m-7-8h4","moon":"M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10Z","sun":"M12 7a5 5 0 1 0 .1 0M12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1","open":"M5 19 19 5M6 5h13v13","check":"m4 12 5 5L20 6","trash":"M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5","up":"M6 15l6-6 6 6","down":"M6 9l6 6 6-6","right":"M4 12h16m-7-7 7 7-7 7","left":"M20 12H4m7-7-7 7 7 7","search":"M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5","close":"M6 6l12 12M6 18 18 6","eye":"M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0","settings":"M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0","tree":"M3 4h6v5H3zM14 15h7v5h-7zM14 4h7v5h-7zM6 9v8h8M9 6.5h5"},
  pan:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
  cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  shuffle:'M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q1.5-3 4-3h2m-3-3 3 3-3 3',
  expand:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
  list:'M4 6h.1M4 12h.1M4 18h.1M9 6h12M9 12h12M9 18h12',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10 5v-6m0-4v.4',
  stack:'M2 7l10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
  play:'M7 4v16l13-8Z', book:'M4 4h16v16H4Zm5 0v16',
  reset:'M4 8a9 9 0 1 1-1 6M4 3v5h5'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`
const btn=(a,k,t,cls='',extra='')=>`<button type="button" class="${cls}" data-act="${a}" ${extra}>${k?icon(k):''}${t?`<span>${esc(t)}</span>`:''}</button>`
const ib=(a,k,t,cls='')=>btn(a,k,'','square '+cls,`title="${esc(t)}" aria-label="${esc(t)}"`)
const pressed=v=>`aria-pressed="${v}"`
const num=(n,one,few,many)=>n+' '+([11,12,13,14].includes(n%100)?many:n%10===1?one:[2,3,4].includes(n%10)?few:many)
const count=n=>num(n,'карточка','карточки','карточек')
const norm=s=>s.toLowerCase().trim().replaceAll('ё','е')
const groups=arr=>[...new Set(arr.map(x=>x.group))]
const root=$('#trainerRoot'),main=$('#main'),modal=$('#modal')
const baseKey=config.baseKey
let toastTimer
$('#back').innerHTML=icon('left')+esc(config.backTitle)
$('#back').onclick=()=>leave(()=>{dirty=false;config.back()})
function notify(text){
 const t=$('#toast')
 t.hidden=false;t.textContent=text;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>t.hidden=true,2900)
}
function warn(){
 $('#warning').hidden=false
 $('#warning').textContent='Браузер не смог сохранить данные. Освободи место в хранилище и повтори сохранение.'
}
function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(baseKey+key))??fallback}catch{warn();return fallback}
}
function save(key,data){
 try{localStorage.setItem(baseKey+key,JSON.stringify(data));return true}catch{warn();return false}
}
const books=read('books',{})
let book=books[config.copy]||original
let mode='cards',draft=null,dirty=false,section='cards',idx=0,editSide=0,quiz=null,limit=10,byModel=false
let chapterScroll=0,region='',filter='',order=[],pos=0,side=0,marks={},done={}
const statusNames={known:'Знаю',repeat:'Повторить',new:'Осталось'}
function syncAppearance(){
 root.dataset.appearance=document.documentElement.dataset.appearance==='light'?'light':'dark'
}
syncAppearance()
const themeObserver=new MutationObserver(syncAppearance)
themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-appearance']})
config.signal.addEventListener('abort',()=>themeObserver.disconnect(),{once:true})
function persist(){
 if(config.remember())save('progress:'+book.id,{marks,done,region,current:order[pos]?.id})
}
function loadBook(next){
 book=next
 const progress=config.remember()?read('progress:'+book.id,{}):{}
 marks=progress.marks||{};done=progress.done||{}
 region=book.cards.some(c=>c.group===progress.region)?progress.region:'';filter='';mode='cards';quiz=null;limit=10;byModel=false
 resetCards(progress.current)
}
function resetCards(id){
 order=book.cards.filter(c=>(!region||c.group===region)&&(!filter||(marks[c.id]||'new')===filter))
 pos=Math.max(0,order.findIndex(c=>c.id===id));side=0
}
function show(title,html,cls=''){
 modal.className=cls
 modal.innerHTML=`<div class="row modalHead"><h2 id="modalTitle">${esc(title)}</h2>${ib('close','close','Закрыть','bare')}</div>${html}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function confirmChange(title,description,ok,run){
 show(title,`<p>${esc(description)}</p><div class="row end">${btn('close','','Отмена')}${btn('confirm','',ok,'primary')}</div>`)
 $('[data-act=confirm]').onclick=()=>{modal.close();run()}
}
const models=original.models||{}
const canExplore=Object.keys(models).length>0
let viewing
function stopModel(){
 viewing?.abort()
 viewing=null
}
config.signal.addEventListener('abort',stopModel,{once:true})
modal.addEventListener('close',()=>{if(!modal.open)stopModel()})
let galleryQuery='',galleryGroup='',galleryTop=0
function gallery(){
 stopModel()
 const chapters=['',...groups(original.cards)]
 show('3D-модели',`<div class="modelFilter">
  <label class="search">${icon('search')}<input type="search" placeholder="Поиск по моделям" aria-label="Поиск по моделям" value="${esc(galleryQuery)}"></label>
  <div class="modelChapters">
   <button type="button" class="chapterTrigger" aria-controls="chapterOptions" aria-haspopup="listbox" aria-expanded="false"><span></span><i aria-hidden="true"></i></button>
   <div id="chapterOptions" role="listbox" aria-label="Раздел моделей" hidden>${chapters.map(g=>`<button type="button" role="option" tabindex="-1"><span>${esc(g||'Все разделы')}</span>${icon('check')}</button>`).join('')}</div>
  </div>
  <small role="status"></small></div><div class="modelGallery"></div>`,'wide galleryDialog')
 const input=$('.modelFilter input'),grid=$('.modelGallery')
 const picker=$('.modelChapters'),trigger=$('.chapterTrigger'),menu=$('#chapterOptions'),options=[...menu.children]
 function syncChapter(){
  const title=galleryGroup||'Все разделы'
  trigger.firstChild.textContent=title
  trigger.setAttribute('aria-label','Раздел моделей · '+title)
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(chapters[i]===galleryGroup)))
 }
 function outside(e){if(!picker.contains(e.target))toggle(false)}
 function cancel(e){e.preventDefault();toggle(false);trigger.focus()}
 function toggle(open,i=chapters.indexOf(galleryGroup)){
  menu.hidden=!open
  trigger.setAttribute('aria-expanded',String(open))
  if(open){
   modal.addEventListener('pointerdown',outside)
   modal.addEventListener('cancel',cancel)
   options[i].focus()
  }else{
   modal.removeEventListener('pointerdown',outside)
   modal.removeEventListener('cancel',cancel)
  }
 }
 trigger.onclick=()=>toggle(menu.hidden)
 picker.addEventListener('focusout',e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))toggle(false)})
 picker.onkeydown=e=>{
  const i=options.indexOf(e.target),n=options.length
  if(e.key==='Escape'&&!menu.hidden){
   e.stopPropagation();cancel(e)
  }else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   e.preventDefault()
   toggle(true,e.key==='Home'?0:e.key==='End'?n-1:i<0?chapters.indexOf(galleryGroup):(i+n+(e.key==='ArrowDown'?1:-1))%n)
  }
 }
 options.forEach((option,i)=>option.onclick=()=>{
  galleryGroup=chapters[i];syncChapter();toggle(false);filterGallery();trigger.focus()
 })
 syncChapter()
 const rows=Object.entries(models).map(([id,title])=>{
  const cards=original.cards.filter(c=>(c.art||c.id)===id||c.related?.includes(id))
  const search=norm([title,...cards.map(c=>c.sides[0])].join(' '))
  const button=document.createElement('button')
  button.type='button';button.dataset.act='model:'+id
  button.innerHTML=`<img loading="lazy" decoding="async" alt=""><span>${esc(title)}</span>${['mitosis','membrane'].includes(id)?icon('play'):''}`
  grid.append(button)
  return {id,cards,search,button}
 })
 function filterGallery(){
  galleryQuery=input.value
  const q=norm(galleryQuery)
  let count=0
  for(const {id,cards,search,button} of rows){
   button.hidden=!search.includes(q)||!!galleryGroup&&!cards.some(c=>c.group===galleryGroup)
   if(button.hidden)continue
   if(!button.firstChild.hasAttribute('src'))button.firstChild.src=images[id]
   count++
  }
  $('.modelFilter small').textContent=count?num(count,'модель','модели','моделей'):'Ничего не найдено'
  grid.scrollTop=0
 }
 input.oninput=filterGallery
 filterGallery()
 grid.scrollTop=galleryTop
}
async function inspectModel(key,blind=false){
 if(!Object.hasOwn(models,key))return
 galleryTop=$('.modelGallery')?.scrollTop||0
 stopModel()
 viewing=new AbortController()
 const {signal}=viewing
 const animated=key==='mitosis'||key==='membrane'
 const title=blind?'Определи молекулу':models[key]
 show(title,`<div class="${blind?'modelChallenge':'modelLayout'}">
  <div class="modelLeft"><div class="modelStage">
   <canvas tabindex="0" aria-label="Объёмная модель. Стрелки поворачивают, плюс и минус меняют масштаб."></canvas>
   <img alt="${esc(title)}" class="modelPoster" src="${esc(images[key])}">
   <span class="modelLoading" role="status">Загружаем модель…</span>
   <div class="modelTools" hidden data-ready>
    <button class="modelZoomOut" aria-label="Отдалить">−</button>
    <button class="modelZoomIn" aria-label="Приблизить">+</button>
    <button class="modelPan" title="Перемещать вместо вращения" aria-label="Перемещать" aria-pressed="false">${icon('pan')}</button>
    <button class="modelHome" title="Исходный вид" aria-label="Исходный вид">${icon('reset')}</button>
   </div>
  </div>
  ${animated?`<div class="modelPlayback" hidden data-ready><div class="row"><button class="modelPlay primary">Запустить</button><input class="modelTime" type="range" min="0" max="1000" value="0" aria-label="Ход анимации"></div><p class="phase"></p></div>`:''}
  </div>
  <div class="modelAside" ${blind?'hidden':''}><button data-act="gallery" class="bare">${icon('left')}Все модели</button>
   <p hidden data-ready>Вращай модель перетаскиванием. Приближай колёсиком или двумя пальцами. Выбери деталь на модели или в списке.</p>
   <button class="modelOnly" type="button" aria-pressed="false" hidden>Только деталь</button>
   <div class="modelParts" aria-label="Детали модели"></div>
   <small>Учебная модель. Масштаб деталей условный.${key==='membrane'?' Движущиеся частицы видны сквозь мембрану.':''}</small>
  </div>
 </div>${blind?btn('close','left','К вариантам ответа','bare'):''}`,'wide modelDialog')
 try{
  const {viewModel}=await import('./trainer-model.mjs?v=1.5.44')
  const source=original.id==='myology'?'myology':original.baked?.includes(key)?'baked':'diagram'
  if(!signal.aborted)await viewModel(modal,key,signal,source)
 }catch(error){
  if(signal.aborted)return
  console.warn('3D',error)
  $('.modelLoading').textContent='3D недоступно. Проверь подключение и поддержку WebGL.'
 }
}

function header(){
 $('#actions').innerHTML=draft?btn('cancel','close','Отмена','compact','aria-label="Отмена"')+btn('save','check','Сохранить','primary'):
  (canExplore?btn('gallery','cube','3D-модели','galleryButton','aria-label="3D-модели"'):'')+btn('edit','builder','Конструктор','primary')
 $('#modes').hidden=!!draft
 root.classList.toggle('editing',!!draft)
 if(!draft)config.closeEditor()
 if(!draft) $('#modes').innerHTML=[
  ['cards','stack','Карточки'],['test','cards','Тесты'],['notes','atlas','Конспекты'],['articles','map',book.reference],['exam','homework','Экзамен']
 ].map(([id,k,t])=>btn('mode:'+id,k,t,'',pressed(mode===id))).join('')
}
function render(){
 header()
 if(draft){editor();return}
 main.innerHTML=`<div class="title"><h1>${esc(book.title)}</h1>${ib('library','down','Мои тренажёры','bare')}</div><div id="view"></div>`
 ;({cards:study,articles:reference,notes:notebook,test:exam,exam})[mode]()
}
function libraryBooks(){
 return original.id==='local'?Object.values(books).filter(config.localTrainer):[original,...Object.values(books)]
}
function library(){
 const list=libraryBooks()
 show('Мои тренажёры',`<div class="items">${list.map((b,i)=>btn('pick:'+i,book.id===b.id?'check':'stack',b.title,'item',pressed(book.id===b.id))).join('')}</div>
  <div class="row end">${btn('create','newSet','Новый тренажёр','primary')}</div>`)
}
function about(){
 show('О тренажёре',`<p>Карточки переключаются стрелками ← и → или свайпом. Пробел меняет сторону, клавиши 1–4 выбирают её сразу.</p>
 <p>${config.remember()?'Прогресс и изменения сохраняются в этом браузере.':'Сохранение прогресса выключено.'}</p>
 ${original.credit?`<p>${esc(original.credit)}</p>`:''}
 ${original.sources?`<p>${original.sources.filter(([,url])=>url.startsWith('https://')).map(([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`).join('<br>')}</p>`:''}
 ${original.id==='myology'?'<p>Материал взят из учебного файла «Миология и топография конечностей». Перед зачётом сверь формулировки с учебником.</p>':''}
 ${original.id==='biology'?'<p>По учебнику «Медицинская биология и общая генетика». Авторы — Р. Г. Заяц, В. Э. Бутвиловский, В. В. Давыдов, И. В. Рачковская. Иллюстрации Memora схематичны, масштабы условные.</p>':''}
 ${original.id==='myology'&&Object.keys(images).length?`<p>Иллюстрации и 3D-модели Memora на основе материалов <a target="_blank" rel="noopener noreferrer" href="https://github.com/Z-Anatomy/Models-of-human-anatomy">Z-Anatomy</a>, Gauthier Kervyn и Marcin Zielinski, <a target="_blank" rel="noopener noreferrer" href="https://github.com/LluisV/Z-Anatomy/tree/PC-Version/Resources/Models/FBX">сборка Lluís Vinent Juanico</a>. Изменены группировка, материалы, освещение и ракурсы. Изображения и модели доступны по <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>`:''}`)
}
function sides(labels,n){
 return `<div class="segments sides" role="group" aria-label="Сторона карточки">${labels.map((v,i)=>`<button data-act="side:${i}" ${pressed(i===n)}><kbd>${i+1}</kbd>${esc(v||'Сторона '+(i+1))}</button>`).join('')}</div>`
}
function face(c,n,small=false,expanded=false){
 const model=c.art||c.model||c.id
 const interactive=!c.hideImage&&Object.hasOwn(models,model)
 const normal=!small&&!expanded
 const value=c.sides[n]||'Сторона '+(n+1),status=marks[c.id],diagram=n===1&&c.diagram
 const img=!c.hideImage&&(!interactive||value.length<=240)&&images[diagram||c.art||c.id]
 return `<div class="face ${img?'illustrated':''}">
   <button class="flip" data-act="flip" aria-label="${esc((small?draft:book).labels[n]+'. '+value+'. Показать следующую сторону')}">
    <span class="area">${icon('stack')}${esc(c.examNo?'№ '+c.examNo+' · '+c.group.replace(/^\d+\.\s*/,''):c.group||'Без раздела')}</span>
    <span class="faceBody">${img?`<img alt="" draggable="false" ${diagram?'class="structure"':''} ${interactive?`data-act="model:${esc(model)}" title="Открыть 3D-модель"`:''} src="${esc(img)}">`:''}
      <strong class="${value.length>85?'long':value.length>35?'medium':''}" aria-live="polite">${esc(value)}</strong>
    </span>
    <span class="hint">${icon('flip')}Следующая сторона ${small?'':'<kbd>Пробел</kbd>'}</span>
   </button>
   ${normal||interactive?`<div class="extras row">${interactive?btn('model:'+esc(model),'cube','3D','see3d','aria-label="Открыть 3D-модель"'):''}${normal&&status?`<b class="${status}">${statusNames[status]}</b>`:''}${normal?ib('expand','expand','Увеличить карточку','bare'):''}</div>`:''}
  </div>`
}
function stats(){
 const counts={new:0,repeat:0,known:0},regions=groups(book.cards)
 const pool=book.cards.filter(c=>!region||region===c.group)
 for(const c of pool)counts[marks[c.id]||'new']++
 const pct=Math.round(counts.known/pool.length*100)
 return `<section class="panel progress">
   <div class="row between"><h2>Прогресс</h2>${ib('reset','reset','Сбросить прогресс карточек','bare')}</div>
   <div class="numbers">
     <div class="ring" style="--pct:${counts.known/pool.length*100}%;--rest:${counts.repeat/pool.length*100}%"><b>${pct}%</b></div>
     <div>${Object.keys(statusNames).map(k=>`<button class="stat ${k}" data-act="filter:${k}" ${pressed(filter===k)} ${!counts[k]&&filter!==k?'disabled':''}><i></i>${statusNames[k]}<b>${counts[k]}</b></button>`).join('')}</div>
   </div>
  </section>
  <section class="panel chapters"><h2>Разделы</h2>${['',...regions].map((r,i)=>`<button data-act="group:${i}" ${pressed(region===r)}><span>${esc(r||'Все разделы')}</span><b>${r?book.cards.filter(c=>c.group===r).length:book.cards.length}</b></button>`).join('')}</section>`
}
function study(){
 const c=order[pos]
 $('#view').innerHTML=`<div class="stage">
  <div class="play">
   <div class="mobileTools row">${btn('filters','settings',region||'Все разделы','bare')}<span>${count(order.length)}</span></div>
   ${filter?`<div class="row filterLine">${btn('filter:'+filter,'close',statusNames[filter]+' · '+count(order.length))}</div>`:''}
   ${c?`${sides(book.labels,side)}${face(c,side)}
    <div class="controls">
     <div class="row pager">${ib('prev','left','Предыдущая карточка')}
      ${btn('list','',`${pos+1} / ${order.length}`,'bare','title="Список карточек" aria-label="Открыть список карточек"')}
      ${ib('next','right','Следующая карточка')}${ib('shuffle','shuffle','Перемешать карточки','bare')}</div>
     <div class="row grades">${btn('mark:repeat','flip','Повторить')}${btn('mark:known','check','Знаю','primary')}</div>
    </div>`:`<div class="panel empty"><h2>В этой группе больше нет карточек</h2>${btn('filter:'+filter,'stack','Ко всем карточкам')}</div>`}
   ${c?.prompt?`<details class="examPrompt"><summary>Экзаменационный вопрос № ${esc(c.examNo)}${icon('down')}</summary><p>${esc(c.prompt)}</p></details>`:''}
   <div class="foot row">${btn('list','list','Список карточек','bare small')}${btn('about','info','О тренажёре','bare small')}</div>
  </div>
  <aside class="stats">${stats()}</aside>
 </div>`
 const chapters=$('.stats .chapters')
 if(chapters)chapters.scrollTop=chapterScroll
 if(chapters)chapters.onscroll=()=>chapterScroll=chapters.scrollTop
 if(c)swipe($('.flip'),()=>order.length>1,move)
}
function move(step){
 if(!order.length)return
 pos=(pos+step+order.length)%order.length;side=0
 study();turn($('.face'),step);persist()
}
function mark(k){
 const card=order[pos]
 if(!card)return
 marks[card.id]=k
 if(filter&&filter!==k){
  order.splice(pos,1);pos=pos%Math.max(order.length,1);side=0
  study();persist()
 }else move(1)
}
function setSide(n){
 if(!draft&&!order.length)return
 if(draft){editSide=n;preview()}
 else{
  side=n
  study()
  if(modal.open)expand()
 }
 const el=$(modal.open?'#modal .faceBody strong':'.faceBody strong')
 if(el&&motion())el.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:210})
}
function expand(){
 show('Карточка '+(pos+1)+' из '+order.length,sides(book.labels,side)+face(order[pos],side,false,true),'wide')
}
function listCards(){
 const arr=draft?draft[section]:order
 show(draft?tabs()[section]:'Список карточек',`<input type="search" id="find" aria-label="Поиск" placeholder="Поиск" autofocus><div class="items" id="results"></div>`)
 const find=$('#find')
 find.oninput=()=>{
  const q=norm(find.value)
  $('#results').innerHTML=arr.map((c,i)=>{
   const values=c.sides||[c.title,c.text||'']
   return norm([c.examNo?'№ '+c.examNo:'',c.prompt,c.group,...values].join(' ')).includes(q)?btn('jump:'+i,'',`${c.examNo||i+1}. ${values[0]||'Без названия'}`,'item',pressed(i===(draft?idx:pos))):''
  }).join('')||'<p>Ничего не найдено</p>'
 }
 find.oninput()
}

function chapterFilter(list){
 if(!list.some(c=>c.group))return ''
 return btn('choose','down',region||'Все разделы','topicPicker')
}
function chooseChapter(){
 const items=groups(mode==='notes'?book.notes:book.articles)
 const topics=mode==='test'?groups(book.cards):mode==='exam'?groups(book.questions.length?book.questions:book.cards):items
 const available=['',...topics.filter(Boolean)]
 show('Выбор раздела',`<div class="items">${available.map((name,i)=>btn('selectTopic:'+i,'',name||'Все разделы','item',pressed(region===name))).join('')}</div>`)
 for(const button of modal.querySelectorAll('[data-act^="selectTopic:"]')){
  button.onclick=()=>{
   region=available[Number(button.dataset.act.split(':')[1])]
   filter='';resetCards();modal.close();render()
  }
 }
}
function illustration(a){
 if(a.hideImage||!images[a.art])return ''
 const image=`<img alt="${esc(a.caption)}" loading="lazy" src="${esc(images[a.art])}">`
 const model=Object.hasOwn(models,a.art)
 const related=a.related?.filter(key=>Object.hasOwn(models,key))||[]
 const formula=a.diagram&&images[a.diagram]?`<img class="structure" alt="Структурная формула" loading="lazy" src="${esc(images[a.diagram])}">`:''
 return `<figure>${model?`<button class="articleModel" data-act="model:${esc(a.art)}" aria-label="Открыть 3D-модель «${esc(a.caption)}»">${image}<span>${icon('cube')}3D ${icon('expand')}</span></button>`:image}<figcaption>${esc(a.caption)}</figcaption>${formula}</figure>
 ${related.length?`<div class="relatedModels">${related.map(k=>btn('model:'+esc(k),'cube',models[k])).join('')}</div>`:''}`
}
function reference(){
 const canFilter=groups(book.articles).some(g=>book.cards.some(c=>c.group===g))
 $('#view').innerHTML=`<div class="sectionBar row between">${canFilter?chapterFilter(book.articles):`<h2>${esc(book.reference)}</h2>`}<label class="search">${icon('search')}<input type="search" id="query" placeholder="Поиск по тексту" aria-label="Поиск по справочнику"></label></div><div class="columns" id="articles"></div>`
 const input=$('#query')
 input.oninput=()=>{
  const q=norm(input.value)
  const items=book.articles.filter(c=>(!canFilter||!region||c.group===region)&&norm([c.group,c.title,c.text,c.caption||''].join(' ')).includes(q))
  $('#articles').innerHTML=groups(items).map(g=>`<section class="panel"><h3>${esc(g)}</h3>${items.filter(a=>a.group===g).map(a=>`<details ${q||canFilter&&region?'open':''}><summary>${esc(a.title)}${icon('down')}</summary>${illustration(a)}<p>${esc(a.text)}</p></details>`).join('')}</section>`).join('')||
  (book.articles.length?'<p role="status">Ничего не найдено</p>':emptySection('articles','Добавить статью'))
 }
 input.oninput()
}
function emptySection(id,title){
 return `<div class="panel empty"><h3>Раздел пока пуст</h3>${btn('edit:'+id,'newSet',title)}</div>`
}
const inChapter=c=>!region||!c.group||c.group===region
function notebook(){
 $('#view').innerHTML=`${chapterFilter(book.notes)}<div class="columns notes"><section><div class="sectionBar"><h2>Конспекты</h2></div>
  ${book.notes.filter(inChapter).map(a=>`<article class="panel">${a.group?`<small>${esc(a.group)}</small>`:''}<h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></article>`).join('')||emptySection('notes','Добавить конспект')}</section>
 <aside><div class="sectionBar row between"><h2>Чек-лист</h2><b id="completed"></b></div>
 ${book.checks.some(inChapter)?`<div class="panel checklist">${book.checks.map((c,i)=>!inChapter(c)?'':`<label><input type="checkbox" data-check="${i}" ${done[c.id]?'checked':''}><span>${esc(c.title)}</span></label>`).join('')}</div>`:emptySection('checks','Добавить пункт')}</aside></div>`
 checkProgress()
}
function checkProgress(){
 const list=book.checks.filter(inChapter)
 $('#completed').textContent=list.length?list.filter(c=>done[c.id]).length+' / '+list.length:''
}
// Keep chemical notation such as α(1→4) distinct from α(1→6).
const answerKey=s=>norm(s).replace(/\s+\((?!\d)[^)]*\)/g,'').trim()||norm(s)
function questions(){
 if(mode==='test'&&byModel){
  const keys=[...new Set(book.cards.filter(c=>inChapter(c)&&!c.hideImage).flatMap(c=>[c.art,...(c.related||[])]).filter(k=>book.molecules[k]))]
  const all=Object.keys(book.molecules)
  return shuffle(keys.map(key=>{
   const correct=models[key]
   const alternatives=shuffle((keys.length>=4?keys:all).filter(k=>k!==key))
   return {model:key,title:'Какая молекула показана?',label:'Распознавание по 3D',correct,
    options:shuffle([correct,...alternatives.slice(0,3).map(k=>models[k])]),explanation:book.molecules[key]}
  }))
 }
 if(mode==='exam'&&book.questions.length)return shuffle(book.questions.filter(inChapter).map(q=>({
  ...q,label:q.group||book.reference,correct:q.options[0],options:shuffle(q.options)
 })))
 const result=[]
 for(const c of book.cards.filter(inChapter)){
  const same=book.cards.filter(x=>x.group===c.group)
  const possible=shuffle(same.length>=4?same:book.cards)
  const correct=c.sides[0],options=[correct]
  for(const other of possible){
   if(options.length===4)break
   if(answerKey(c.sides[1])!==answerKey(other.sides[1])&&!options.some(v=>answerKey(v)===answerKey(other.sides[0])))options.push(other.sides[0])
  }
  if(options.length>1)result.push({title:c.sides[1],diagram:!c.hideImage&&c.diagram,label:c.group+' · '+book.labels[0],correct,options:shuffle(options),explanation:c.sides[2]})
 }
 return shuffle(result)
}
function exam(){
 const view=$('#view'),test=mode==='test',title=test?'Тест':'Экзамен'
 if(!quiz){
  const pool=questions(),source=!test&&book.questions.length?book.questions:book.cards
  const counts=[5,10,20,40].filter(n=>n<pool.length).concat(0)
  if(!counts.includes(limit))limit=0
  view.innerHTML=`<section class="panel exam"><h2>${title}</h2>
  ${test&&book.molecules?`<div class="row options">${btn('format:text','cards','По описанию','',pressed(!byModel))}${btn('format:model','cube','По 3D-модели','',pressed(byModel))}</div>`:''}
  <p>${test?(byModel?'Открой модель, рассмотри её с разных сторон и выбери название молекулы.':'Выбери термин по второй стороне карточки. После каждого ответа появится пояснение.'):'Разбор ответов и оценка появятся в конце. После экзамена можно повторить ошибки.'}</p>
  ${chapterFilter(source)}
  ${pool.length?`<h3>Количество вопросов</h3><div class="row options">${counts.map(n=>btn('limit:'+n,'',n?String(n):'Все · '+pool.length,'',pressed(limit===n))).join('')}</div>
  ${btn('start','play',test?'Начать тест':'Начать экзамен','primary')}`:`<p>Для теста нужны хотя бы две разные карточки. Для экзамена можно добавить вопросы в конструкторе.</p>${btn(test?'edit:cards':'edit:questions','newSet',test?'Добавить карточку':'Добавить вопрос')}`}</section>`
  return
 }
 const {items,answers}=quiz,score=answers.filter((a,i)=>a===items[i].correct).length
 if(quiz.finished){
  const wrong=items.filter((q,i)=>q.correct!==answers[i])
  view.innerHTML=`<section class="panel exam"><h2 tabindex="-1">${title} завершён</h2><strong class="result">${Math.round(100*score/items.length)}%</strong><h3>Верных ответов ${score} из ${items.length}</h3>
   <div class="row options">${wrong.length?btn('retry','flip','Повторить ошибки','primary'):''}${btn('setup','settings','Новый '+title.toLowerCase())}</div>
   ${items.map((q,i)=>`<article><small>${esc(q.label)}</small><h3>${esc(q.title)}</h3>${q.diagram&&images[q.diagram]?`<details><summary>Структурная формула${icon('down')}</summary><img class="structure" loading="lazy" src="${esc(images[q.diagram])}" alt="Структурная формула"></details>`:''}${q.model?btn('model:'+esc(q.model),'cube','Рассмотреть в 3D'):''}${answers[i]!==q.correct?`<p class="repeat">Твой ответ — ${esc(answers[i])}</p>`:''}<p class="known">Верно — ${esc(q.correct)}</p>${q.explanation?`<p>${esc(q.explanation)}</p>`:''}</article>`).join('')}</section>`
  return
 }
 const q=items[quiz.index],answer=answers[quiz.index],review=test&&answer
 view.innerHTML=`<section class="panel exam">
  <div class="row between"><b>Вопрос ${quiz.index+1} из ${items.length}</b>${test?`<span>Верно · ${score}</span>`:''}${ib('quit','close','Закончить попытку','bare')}</div>
  <progress value="${answers.length}" max="${items.length}"></progress>
  <small>${esc(q.label)}</small><h2 tabindex="-1">${esc(q.title)}</h2>
  ${q.diagram&&images[q.diagram]?`<img class="structure" src="${esc(images[q.diagram])}" alt="Структурная формула">`:''}
  ${q.model?`<button class="quizModel" data-act="${answer?'model':'identify'}:${esc(q.model)}"><img alt="" src="${esc(images[q.model])}"><span>${icon('cube')}${answer?'Показать детали':'Рассмотреть в 3D'}</span></button>`:''}
  <div class="answers">${q.options.map((o,i)=>btn('answer:'+i,review&&o===q.correct?'check':review&&o===answer?'close':'',o,'answer '+(review?o===q.correct?'correct':o===answer?'wrong':'':o===answer?'chosen':''),answer?'disabled':'')).join('')}</div>
  ${answer?`<p role="status">${review?(answer===q.correct?'Верно':'Правильный ответ — '+esc(q.correct))+'<br>'+esc(q.explanation||''):'Ответ принят'}</p>${btn('continue','right',answers.length===items.length?'Результат':'Далее','primary')}`:''}
 </section>`
}
function tabs(){return {cards:'Карточки',articles:draft.reference||'Справочник',notes:'Конспекты',checks:'Чек-лист',questions:'Экзамен'}}
function edit(tab='cards',blank=false){
 draft=blank?{id:uid(),title:'',reference:'Топография',labels:['Термин','Определение','Пример','Пояснение'],cards:[],articles:[],notes:[],checks:[],questions:[]}:structuredClone(book)
 section=tab;dirty=false
 if(blank)draft.cards.push(newItem())
 idx=section==='cards'?Math.max(0,draft.cards.findIndex(c=>c.id===order[pos]?.id)):0
 editSide=0;render();window.scrollTo(0,0)
}
function newItem(){
 const group=draft[section][idx]?.group||draft.cards[0]?.group||''
 return {cards:{id:uid(),group,sides:['','','','']},articles:{group,title:'',text:''},notes:{group,title:'',text:''},checks:{id:uid(),group,title:''},questions:{group,title:'',explanation:'',options:['','','','']}}[section]
}
function field(name,label,value,rows=0,attrs=''){
 const control=rows?`<textarea rows="${rows}" maxlength="${rows>3?12000:2000}" ${attrs} data-field="${name}">${esc(value)}</textarea>`:`<input value="${esc(value)}" ${attrs} data-field="${name}">`
 return `<label class="field"><span>${esc(label)}</span>${control}</label>`
}
const kinds={cards:'Карточка',articles:'Статья',notes:'Конспект',checks:'Пункт',questions:'Вопрос'}
function editor(){
 const arr=draft[section],c=arr[idx]
 const item=c?`<div class="panel itemForm"><div class="row tools"><h3>${kinds[section]} ${idx+1}</h3>
   ${ib('up','up','Переместить выше','bare')}${ib('down','down','Переместить ниже','bare')}${ib('remove','trash','Удалить','bare')}</div>
   ${'group'in c?field('group','Раздел',c.group,0,'list="groups" placeholder="Название раздела" maxlength="80"')+`<datalist id="groups">${groups(arr).filter(Boolean).map(g=>`<option value="${esc(g)}"></option>`).join('')}</datalist>`:''}
   ${c.sides?`<div class="pairs">${c.sides.map((s,i)=>field('side'+i,draft.labels[i]||'Сторона '+(i+1),s,3)).join('')}</div>`:field('title',section==='questions'?'Вопрос':section==='checks'?'Текст пункта':'Заголовок',c.title,0,'maxlength="350"')}
   ${images[c.art||c.id]?`<label class="showImage"><input type="checkbox" id="showImage" ${c.hideImage?'':'checked'}>Показывать иллюстрацию ${c.sides?'на карточке':'в статье'}</label>`:''}
   ${'text'in c?field('text','Текст',c.text,8):''}
   ${c.options?field('explanation','Разбор ответа',c.explanation||'',3)+`<div class="pairs">${c.options.map((opt,i)=>field('option'+i,i?'Другой ответ '+i:'Верный ответ',opt,2)).join('')}</div>`:''}
  </div>`:''
 main.innerHTML=`<div class="editTitle row between"><h1>Конструктор тренажёра</h1>${btn('create','newSet','Новый тренажёр','bare small')}</div>
  <div class="editGrid">
   <div class="editLeft">
    <section class="panel settings">${field('name','Название тренажёра',draft.title,0,'maxlength="100" placeholder="Название темы"')}
     <details id="settings"><summary>${icon('settings')}Названия сторон и справочника${icon('down')}</summary>
      <div class="pairs">${draft.labels.map((v,i)=>field('label'+i,'Сторона '+(i+1),v,0,'maxlength="24"')).join('')}</div>
      ${field('ref','Справочник',draft.reference,0,'maxlength="16"')}
     </details>
    </section>
    <div class="segments editTabs">${Object.entries(tabs()).map(([id,t])=>btn('tab:'+id,'',t,'',pressed(section===id))).join('')}</div>
    ${section==='questions'?`<p>Тесты создаются по карточкам. Для экзамена добавь свои вопросы и пояснения к ответам.</p>`:''}
    <div class="row toolbar">${ib('editPrev','left','Назад')}${btn('list','list',(arr.length?idx+1:0)+' / '+arr.length,'bare','title="Список"')}${ib('editNext','right','Вперёд')}${btn('add','newSet','Добавить','add')}</div>
    <p id="error" role="alert" hidden></p>
    ${item||'<div class="panel empty">В этом разделе пока нет записей</div>'}
   </div>
   <aside class="panel editorPreview"><h2>Предпросмотр</h2><div id="preview"></div><div id="launch"></div><small>Изменения сохраняются в этом браузере. Исходный курс остаётся в наборах.</small></aside>
  </div>`
 for(const [key,off] of Object.entries({up:!idx,down:idx===arr.length-1,remove:section==='cards'&&arr.length===1,editPrev:!idx,editNext:idx>=arr.length-1,list:!arr.length})){
  const el=$(`[data-act="${key}"]`);if(el)el.disabled=off
 }
 preview()
}
function preview(){
 const c=draft[section][idx]
 $('#launch').innerHTML=btn('play','play',dirty||draft.id!==book.id?'Сохранить и начать':'Начать тренировку','primary')
 $('#preview').innerHTML=!c?'<p>Добавь первую запись</p>':c.sides?sides(draft.labels,editSide)+face(c,editSide,true):
 `<article><h3>${esc(c.title||kinds[section])}</h3>${section==='articles'?illustration(c):''}<p>${esc(c.text||'')}</p>${c.options?c.options.map((o,i)=>`<p class="${i?'':'known'}">${esc(o||'Ответ '+(i+1))}</p>`).join(''):''}</article>`
}
main.addEventListener('input',e=>{
 if(draft&&e.target.id==='showImage'){
  draft[section][idx].hideImage=!e.target.checked;dirty=true;preview();return
 }
 const k=e.target.dataset.field,v=e.target.value
 if(!draft||!k)return
 dirty=true
 $('#error').hidden=true
 const c=draft[section][idx]
 if(k==='name')draft.title=v
 else if(k==='ref'){
  draft.reference=v
  $('[data-act="tab:articles"] span').textContent=v||'Справочник'
 }else if(k.startsWith('label')){
  const i=+k.at(-1);draft.labels[i]=v
  const label=$(`[data-field=side${i}]`)?.previousElementSibling
  if(label)label.textContent=v||'Сторона '+(i+1)
 }else if(k.startsWith('side')){
  editSide=+k.at(-1);c.sides[editSide]=v
 }else if(k.startsWith('option'))c.options[+k.at(-1)]=v
 else c[k]=v
 preview()
})
function saveBook(){
 const problem=(k,message='Заполни поле',tab=section,i=idx)=>{
  section=tab;idx=i;editor()
  if(k.startsWith('label')||k==='ref')$('#settings').open=true
  $('#error').textContent=message;$('#error').hidden=false
  const el=$(`[data-field="${k}"]`);el.setCustomValidity(message);el.reportValidity();el.focus()
  el.addEventListener('input',()=>el.setCustomValidity(''),{once:true})
 }
 draft.title=draft.title.trim();draft.reference=draft.reference.trim()
 if(!draft.title)return problem('name','Введи название тренажёра')
 if(!draft.reference)return problem('ref','Введи название справочника')
 draft.labels=draft.labels.map(v=>v.trim())
 for(const [i,t] of draft.labels.entries())if(!t||draft.labels.findIndex(v=>norm(v)===norm(t))!==i)return problem('label'+i,'У каждой стороны должно быть своё название')
 for(const tab in tabs())for(const [i,c] of draft[tab].entries()){
  for(const k of ['title','text','group'])if(k in c){
   c[k]=c[k].trim()
   if(!c[k])return problem(k,'Заполни поле или удали пустую запись',tab,i)
  }
  const values=c.sides||c.options||[]
  for(let n=0;n<values.length;n++){
   values[n]=values[n].trim()
   if(!values[n])return problem((c.sides?'side':'option')+n,'Заполни все четыре поля',tab,i)
   if(c.options&&values.findIndex(v=>answerKey(v)===answerKey(values[n]))!==n)return problem('option'+n,'Варианты ответа должны отличаться',tab,i)
  }
 }
 if(!dirty&&draft.id===book.id){
  if(section==='cards'){region=filter='';resetCards(draft.cards[idx].id);persist()}
  draft=null;mode='cards';render();window.scrollTo(0,0);return
 }
 if(draft.id===original.id)draft.id=uid()
 const current=section==='cards'?draft.cards[idx].id:order[pos]?.id
 Object.assign(books,read('books',{}))
 books[draft.id]=draft
 if(!save('books',books)){delete books[draft.id];Object.assign(books,read('books',{}));dirty=true;return}
 const prevCards=new Map(book.cards.map(c=>[c.id,c.sides])),prevChecks=new Map(book.checks.map(c=>[c.id,c.title]))
 const retainedMarks={},retainedDone={}
 for(const c of draft.cards)if(marks[c.id]&&prevCards.get(c.id)?.every((s,i)=>s===c.sides[i]))retainedMarks[c.id]=marks[c.id]
 for(const c of draft.checks)if(done[c.id]&&prevChecks.get(c.id)===c.title)retainedDone[c.id]=true
 loadBook(draft)
 marks=retainedMarks;done=retainedDone
 resetCards(current);persist()
 draft=null;dirty=false;render();window.scrollTo(0,0)
 notify('Тренажёр сохранён')
}
function leave(run){
 if(dirty)confirmChange('Выйти без сохранения?','Изменения в конструкторе будут потеряны.','Выйти',run)
 else run()
}

function changeItem(i){
 idx=i;editSide=0;editor()
}
function start(items){
 window.scrollTo(0,0)
 quiz={items,index:0,answers:[]}
 exam()
 $('.exam h2').focus({preventScroll:true})
}
shadow.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]')
 if(!button||button.disabled)return
 const [action,v]=button.dataset.act.split(':'),i=Number(v)
 const arr=draft?.[section],byKeyboard=!e.detail
 switch(action){
  case 'close':modal.close();break
  case 'gallery':
   if(!modal.open){galleryQuery='';galleryGroup='';galleryTop=0}
   gallery();break
  case 'model':inspectModel(v);break
  case 'identify':inspectModel(v,true);break
  case 'format':byModel=v==='model';exam();break
  case 'about':about();break
  case 'library':library();break
  case 'pick':
   modal.close();loadBook(libraryBooks()[i]);render();break
  case 'mode':
   if(mode!==v){
    const change=()=>{mode=v;quiz=null;limit=10;if((v==='test'||v==='cards')&&region&&!book.cards.some(c=>c.group===region)){region='';resetCards()}render();window.scrollTo(0,0)}
    if(quiz&&!quiz.finished)confirmChange('Перейти в другой режим?','Ответы текущей попытки будут сброшены.','Перейти',change)
    else change()
   }
   break
  case 'edit':edit(v);break
  case 'create':modal.close();leave(()=>edit('cards',true));break
  case 'cancel':leave(()=>{draft=null;dirty=false;if(book.id==='local')return config.back();render();window.scrollTo(0,0)});break
  case 'play':case 'save':saveBook();break
  case 'tab':section=v;changeItem(0);break
  case 'editNext':changeItem(idx+1);break
  case 'editPrev':changeItem(idx-1);break
  case 'add':
   arr.push(newItem());dirty=true;changeItem(arr.length-1)
   $('.itemForm input')?.focus();break
  case 'remove':
   confirmChange('Удалить запись?','До сохранения все изменения можно отменить.','Удалить',()=>{
    arr.splice(idx,1);dirty=true;changeItem(Math.max(0,Math.min(idx,arr.length-1)))
   });break
  case 'up':case 'down':{
   const j=idx+(action==='up'?-1:1)
   ;[arr[idx],arr[j]]=[arr[j],arr[idx]];dirty=true;changeItem(j);break
  }
  case 'filters':show('Карточки',stats(),'filterDialog');break
  case 'group':case 'filter':
   modal.close()
   if(action==='group'){region=['',...groups(book.cards)][i];filter=''}
   else filter=v===filter?'':v
   resetCards();study();persist();break
  case 'reset':
   confirmChange('Сбросить прогресс?',region?'Отметки в разделе «'+region+'» будут удалены.':'Все отметки «Знаю» и «Повторить» будут удалены.','Сбросить',()=>{
    for(const c of book.cards)if(!region||c.group===region)delete marks[c.id]
    filter='';resetCards();study();persist()
   });break
  case 'list':listCards();break
  case 'jump':
   modal.close()
   if(draft)changeItem(i)
   else {pos=i;move(0)}
   break
  case 'side':setSide(i);break
  case 'flip':setSide(((draft?editSide:side)+1)%4);break
  case 'expand':expand();break
  case 'prev':move(-1);break
  case 'next':move(1);break
  case 'mark':mark(v);break
  case 'shuffle':order=shuffle(order);pos=0;move(0);notify('Карточки перемешаны');break
  case 'choose':chooseChapter();break
  case 'limit':limit=i;exam();break
  case 'start':start(questions().slice(0,limit||undefined));break
  case 'answer':
   if(quiz.answers.length===quiz.index){
    quiz.answers.push(quiz.items[quiz.index].options[i]);exam()
    $('[data-act=continue]').focus({preventScroll:true})
   }break
  case 'continue':
   quiz.finished=++quiz.index===quiz.items.length;exam();window.scrollTo(0,0)
   $('.exam h2').focus({preventScroll:true});break
  case 'quit':confirmChange('Завершить попытку?','Текущие ответы будут сброшены.','Завершить',()=>{quiz=null;exam()});break
  case 'setup':quiz=null;exam();break
  case 'retry':start(quiz.items.filter((q,j)=>q.correct!==quiz.answers[j]).map(q=>({...q,options:shuffle(q.options)})));break
 }
 if(byKeyboard&&!button.isConnected&&!modal.open&&!shadow.activeElement){
  $(`[data-act="${button.dataset.act}"]`)?.focus({preventScroll:true})
 }
})
main.addEventListener('change',e=>{
 const i=e.target.dataset.check
 if(i===undefined)return
 done[book.checks[i].id]=e.target.checked;checkProgress();persist()
})
function handleKeys(e){
 if(!container.isConnected||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select,button,[contenteditable=true]')||draft||mode!=='cards'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.matches('input,textarea,select,summary')||modal.open&&!modal.querySelector('.face'))return
 if(/^[1-4]$/.test(e.key))setSide(Number(e.key)-1)
 else if(e.key===' '&&!e.target.closest('button'))setSide((side+1)%4)
 else if(!modal.open&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))move(e.key==='ArrowLeft'?-1:1)
 else return
 e.preventDefault()
}
document.addEventListener('keydown',handleKeys,{signal:config.signal})
loadBook(book)
if(config.edit)edit('cards',config.edit==='new')
else render()
return {syncAppearance,dirty:()=>dirty}
}
