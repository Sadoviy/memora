async function tutorPDF(file){
 const lib=await import('./pdf.min.mjs?v=6.5.438-legacy')
 lib.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs?v=6.5.438-legacy'
 return lib.getDocument({data:file instanceof ArrayBuffer?file:await file.arrayBuffer(),wasmUrl:new URL("./wasm/",location.href).href,isEvalSupported:false}).promise
}
async function tutorScan(doc,n,width=1450){
 const p=await doc.getPage(n), v=p.getViewport({scale:width/p.getViewport({scale:1}).width})
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=v.height
 // OCR must not wait for animation frames in a hidden tab.
 await p.render({canvasContext:canvas.getContext('2d'),viewport:v,intent:'print'}).promise
 return canvas
}
function isHomework(l){
 return Boolean(l.kind==='homework'||l.hash||l.tasks.length||/· ДЗ$/.test(l.title))
}
const bookImports=new Map()
function openBookDB(owner){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('memora-books:'+owner,1)
  req.onupgradeneeded=()=>{
   req.result.createObjectStore('entries')
   req.result.createObjectStore('pdf')
  }
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
function bookRead(db,store,key){
 return new Promise((resolve,reject)=>{
  const table=db.transaction(store).objectStore(store)
  const req=key instanceof IDBKeyRange?table.getAllKeys(key):key?table.get(key):table.getAll()
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
function bookWrite(db,write){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['entries','pdf'],'readwrite')
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error)
  try{write(tx.objectStore('pdf'),tx.objectStore('entries'))}
  catch(err){tx.abort();reject(err)}
 })
}
async function saveBook(db,id,file,index,key){
 const store=data=>bookWrite(db,(pdf,entries)=>{
  pdf.put(data,id)
  if(index)entries.put({id,name:file.name,grid:bookYears[id]||hasExam(id)?null:index},id)
  if(key)clearPendingBook(pdf,key)
 })
 // Some WebKit stores accept binary data but reject Blob values.
 try{await store(file.slice(0,file.size,'application/pdf'))}
 catch(err){
  if(!['UnknownError','DataCloneError'].includes(err?.name))throw err
  await store(await file.arrayBuffer())
 }
}
function clearPendingBook(pdf,key){
 pdf.delete(key)
 pdf.delete(['scan',key])
}
const compareTutorTasks=new Intl.Collator('ru',{numeric:true}).compare
function tutorTaskNumbers(variants){
 return [...new Set(variants.flatMap(tasks=>tasks.map(t=>t.q)))].sort(compareTutorTasks)
}
function tutorSelect(select){
 if(!select.closest('.part .toolbar')&&!matchMedia('(any-pointer: coarse)').matches&&!navigator.maxTouchPoints)return enhanceCollectionSelect(select)
 if(!select.matches('#taskNo,#first,#last,.part .toolbar select')){
  select.classList.add('touch-select')
  return
 }
 const trigger=document.createElement('button')
 trigger.type='button'
 trigger.className='button task-trigger'
 trigger.setAttribute('aria-haspopup','dialog')
 trigger.setAttribute('aria-controls','modal')
 trigger.innerHTML='<svg class="task-symbol" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg><strong></strong><span>Изменить</span><svg class="collection-dropdown-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5"/></svg>'
 const title=select.parentElement.firstChild.textContent.trim()
 function sync(){
  const label=select.selectedOptions[0]?.textContent||'Выбрать'
  trigger.querySelector('strong').textContent=label
  trigger.setAttribute('aria-label',title+' '+label)
 }
 select.hidden=true
 select.after(trigger)
 select.addEventListener('change',sync)
 select.addEventListener('optionschanged',sync)
 sync()
 trigger.onclick=()=>{
  const modal=$('#modal'),content=$('#modalContent')
  content.innerHTML='<h2>Выбери задание</h2><div class="task-grid"></div><button type="button" class="button">Отмена</button>'
  content.lastElementChild.onclick=()=>modal.close()
  const grid=content.querySelector('.task-grid')
  let section=''
  const options=Array.from(select.options)
  if(options.every(option=>/^[АВ]?\d+$/.test(option.textContent)))options.sort((a,b)=>compareTutorTasks(a.textContent,b.textContent))
  for(const option of options){
   const prefix=option.textContent[0]
   if(prefix!==section&&/[АВ]/.test(prefix)){
    section=prefix
    const title=document.createElement('strong')
    title.textContent='Часть '+prefix
    grid.append(title)
   }
   const item=document.createElement('button')
   item.type='button'
   item.className='button small'
   item.textContent=option.textContent
   item.setAttribute('aria-pressed',String(option.selected))
   item.onclick=()=>{
    select.value=option.value
    select.dispatchEvent(new Event('change',{bubbles:true}))
    modal.close()
   }
   grid.append(item)
  }
  modal.showModal()
  grid.querySelector('[aria-pressed=true]')?.focus()
 }
}
const tutorMatchingPattern=/^А[0-9З]+Б[0-9З]+(?:В[0-9З]+(?:Г[0-9З]+(?:Д[0-9З]+(?:Е[0-9З]+)?)?)?)?$/
function tutorAnswerKey(value){
 return String(value).split('/').map(part=>{
  const compact=part.toUpperCase().replace(/\s+/g,'').replaceAll('A','А').replaceAll('B','В')
  // A text layer can contain З in the digit positions of a matching key.
  return tutorMatchingPattern.test(compact)?compact.replaceAll('З','3'):part
 }).join('/')
}
function tutorAnswerMatches(key,answer){
 const normalize=value=>String(value).normalize('NFC').replace(/[−–]/g,'-').replace(/(\d),(?=\d)/g,'$1.').toUpperCase().replace(/\s+/g,'').replaceAll('A','А').replaceAll('B','В')
 const input=normalize(answer)
 if(!input)return false
 return tutorAnswerKey(key).split('/').some(value=>{
  const expected=normalize(value)
  if(expected===input)return true
  // In a letter–number matching answer, accept 6 only in the position of Б.
  if(!tutorMatchingPattern.test(expected))return false
  const letter=expected.indexOf('Б')
  return input[letter]==='6'&&input.slice(0,letter)+'Б'+input.slice(letter+1)===expected
 })
}
function renderTutors(){
 const homework=page==='homework'
 const returnLabel=homework?'К домашним заданиям':'К занятиям'
 const owner='memora-lessons:'+JSON.stringify(account?.username??null)
 const lessons=JSON.parse(localStorage.getItem(owner)||'[]')
 main.innerHTML='<section id="tutor"></section>'
 const root=$('#tutor'), el=id=>root.querySelector('#'+id)
 const btn=(id,label,primary=false)=>`<button type="button" class="button small ${primary?'primary':''}" id="${id}">${label}</button>`
 const field=(title,id,attrs='')=>`<label class="field">${title}<input id="${id}" ${attrs}></label>`
 const back=()=>{doc?.loadingTask.destroy();renderTutors()}
 let doc,hash,grid,bookName
 const cache=()=>caches.open(owner)
 const path=id=>new URL('./books/'+id,location.href).href
 async function readBook(store,id){
  const db=await openBookDB(owner)
  try{return await bookRead(db,store,id)}finally{db.close()}
 }
 async function loadBook(id){
  const pdf=await readBook('pdf',id).catch(()=>null)
  if(pdf)return pdf instanceof ArrayBuffer?new Blob([pdf],{type:'application/pdf'}):pdf
  const db=await cache(),url=path(id),meta=await db.match(url)
  if(!meta)return
  const count=Number(await meta.text()),parts=[]
  if(!Number.isSafeInteger(count)||count<1)return
  for(let i=0;i<count;i++){
   const part=await db.match(url+'/'+i)
   if(!part)return
   parts.push(await part.blob())
  }
  return new Blob(parts)
 }
 async function legacyEntry(id){
  const saved=await (await cache()).match(path(id)+'/index')
  return saved?await saved.json():null
 }
 async function deleteBook(id){
  if(window.caches){
   const legacy=await cache(),url=path(id)
   for(const request of await legacy.keys()){
    if(request.url===url||request.url.startsWith(url+'/'))await legacy.delete(request)
   }
  }
  const db=await openBookDB(owner)
  try{
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(['entries','pdf'],'readwrite')
    tx.oncomplete=resolve
    tx.onabort=()=>reject(tx.error)
    tx.objectStore('entries').delete(id)
    tx.objectStore('pdf').delete(id)
   })
  }finally{db.close()}
 }
 function save(){
  try{localStorage.setItem(owner,JSON.stringify(lessons));tutorReminder();return true}
  catch{toast('Не удалось сохранить занятие. Проверь свободное место.');return false}
 }
 function meeting(url){try{return new URL(url).protocol==='https:'?esc(url):''}catch{return ''}}
 const pending=l=>l.tasks.filter(t=>t.ok===false)
 const score=l=>l.tasks.filter(t=>t.ok).length
 const done=l=>l.tasks.length?score(l)===l.tasks.length:l.finished
 let corrected=false
 for(const lesson of lessons){
  const repairs=pending(lesson).filter(t=>t.a&&typeof t.answer==='string'&&tutorAnswerMatches(t.a,t.answer))
  if(!repairs.length)continue
  for(const task of repairs)task.ok=true
  if(!pending(lesson).length)lesson.reviewAt=null
  corrected=true
 }
 if(corrected)save()
 const missingText=(id,v,q)=>id===biology2024&&v===7&&q==='В12'
 const missingNotice='В сборнике 2024 года у В12 варианта 7 нет условия. Это задание пропущено.'
 const catalog=new Map()
 async function prepareCourseWork(lesson){
  const files=new Map(),output=[]
  try{
   for(const t of lesson.tasks){
    const id=t.hash||lesson.hash,v=t.variant??lesson.variant
    if(!id){output.push({q:t.q,a:t.a});continue}
    if(!files.has(id)){
     const file=await loadBook(id)
     if(!file)throw Error('Загрузи исходный сборник')
     const index=catalog.get(id)?.index||(bookYears[id]||hasExam(id)?localIndex(id):(await readBook('entries',id)||await legacyEntry(id))?.grid)
     if(!index)throw Error('Не найдена разметка сборника')
     files.set(id,{pdf:await tutorPDF(file),index})
    }
    const {pdf,index}=files.get(id),group=index.variants[v-1]
    const item=group?.find(x=>x.q===t.q)
    if(!item?.a||missingText(id,v,t.q))throw Error('Нет условия или ключа для '+t.q)
    const image=await taskScreenshot(pdf,id,group,item)
    const name=t.bookName||lesson.bookName,subject=lesson.subject||examSubject(id,name)
    const prefix=subject&&!examSubject('',name)?({math:'Математика',physics:'Физика',chemistry:'Химия'})[subject]+' · ':''
    const hint=item.multi?' · Можно выбрать несколько ответов':''
    output.push({q:prefix+name+' · '+examVariant(id,v)+' · '+t.q+hint,a:item.a,choices:item.choice?item.choices||5:0,image:image.toDataURL('image/jpeg',.9)})
   }
   return output
  }finally{for(const {pdf} of files.values())pdf.loadingTask.destroy()}
 }
 function list(){
  const visible=lessons.filter(l=>isHomework(l)===homework)
  if(page==='notes'){
   root.innerHTML='<div class="toolbar"></div>'
   courseView(root,false,lessons.filter(isHomework),prepareCourseWork)
   return
  }
  if(!homework){
   root.innerHTML=`<div class="page-top"><div><h1>Репетиторы</h1><p>Планируй занятия и открывай материалы преподавателей.</p></div></div>
   <div class="toolbar">${btn('newLesson','＋ Создать занятие',true)}${btn('materials','Мастерская преподавателей')}</div>`
   el('newLesson').onclick=()=>editor()
   el('materials').onclick=()=>navigate('teacher-workshop')
   courseView(root,false,lessons.filter(isHomework),prepareCourseWork)
   if(!visible.length&&!account)root.insertAdjacentHTML('beforeend','<section class="panel"><h2>Первое занятие</h2><p>Укажи тему, репетитора, дату и ссылку на встречу.</p></section>')
   renderList(visible)
   return
  }
  root.innerHTML=`<div class="page-top"><div><h1>Домашние задания</h1><p>Решай задания из сборников и повторяй темы с ошибками.</p></div></div>
  <div class="toolbar homeworkActions">${btn('newLesson','＋ Создать задание',true)}
  <div class="pdfPicker"><button type="button" class="button" id="book" aria-describedby="pdfHint"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/></svg><span>Выбрать PDF</span></button>
  <small id="pdfHint" class="muted"></small>
  <div class="toolbar exam-import"><button type="button" class="button small" id="archive">Выбрать из ZIP</button><button type="button" class="button small" id="byPages">PDF по страницам</button></div>
  <progress id="pdfProgress" aria-label="Обработка сборников" hidden></progress>
  <div id="imports" role="status"></div><div id="status" role="status"></div></div></div>
  <input hidden type="file" id="file" multiple accept=".pdf,application/pdf">
  <input hidden type="file" id="zipFile" accept=".zip,application/zip,application/x-zip-compressed">
  <input hidden type="file" id="pageFile" accept=".pdf,application/pdf">
  <section id="books" class="panel"><h2>Мои сборники</h2><small>PDF хранятся только в этом браузере для текущего профиля. При очистке данных сайта потребуется добавить их заново.</small><button class="button primary" id="mix" hidden>Собрать домашнюю работу</button><p id="emptyBooks">Загружаю список…</p></section>`
  el('newLesson').onclick=()=>editor()
  el('book').onclick=()=>el('file').click()
  if(!bookImports.has(owner))bookImports.set(owner,{busy:false,lines:[],files:[]})
  const job=bookImports.get(owner)
  function show(finished=false){
   if(!root.isConnected||!el('books'))return
   el('imports').textContent=job.lines.map((line,i)=>(i+1)+'/'+job.lines.length+' · '+line).join('\n')
   el('book').querySelector('span').textContent=job.busy?'Добавить ещё PDF':'Выбрать PDF'
   if(job.busy)el('pdfHint').textContent=job.volatile?'Не удалось сохранить весь прогресс. Оставь страницу открытой до конца обработки.':'Браузер может приостановить обработку в фоне. Чтобы продолжить, вернись в «Задания» в этом браузере.'
   else el('pdfHint').textContent='Выбери любое количество PDF. Файлы обрабатываются по очереди на этом устройстве.'
   el('pdfProgress').hidden=!job.lines.length
   el('books').querySelectorAll('.remove-book').forEach(button=>button.disabled=job.busy)
   if(job.lines.length){
    el('pdfProgress').max=job.lines.length
    el('pdfProgress').value=job.value
   }
   if(finished&&!catalog.size)display()
  }
  function display(){
   if(!root.isConnected||!el('books'))return
   const books=el('books')
   books.querySelectorAll('.book-row').forEach(row=>row.remove())
   el('mix').hidden=!catalog.size
   books.querySelector('h2').textContent='Мои сборники · '+catalog.size
   el('emptyBooks').hidden=!!catalog.size
   el('emptyBooks').textContent=job.busy?'Обрабатываю PDF…':'Загрузи PDF один раз, чтобы выбирать его здесь.'
   for(const [id,{name,index}] of catalog){
    const b=document.createElement('button')
    b.className='button book-item'
    b.textContent=name+' · '+(index.pages?'По страницам':hasExam(id)&&index.variants.length===1?examVariant(id,1):'Вариантов: '+index.variants.length)
    b.onclick=async()=>{
     const status=el('status')
     b.disabled=true
     try{
      status.textContent='Открываю сборник…'
      const file=await loadBook(id)
      if(!file)throw Error('Загрузи исходный PDF ещё раз')
      const pdf=await tutorPDF(file)
      if(!root.isConnected||!b.isConnected){pdf.loadingTask.destroy();return}
      hash=id;bookName=name;doc=pdf;grid=index
      editor(true)
     }catch(err){status.textContent=err.message;b.disabled=false}
    }
    const row=document.createElement('div'),remove=document.createElement('button')
    row.className='book-row'
    remove.type='button'
    remove.className='button small remove-book'
    remove.disabled=job.busy
    remove.textContent='Удалить'
    remove.setAttribute('aria-label','Удалить сборник «'+name+'»')
    remove.onclick=()=>{
     const count=lessons.filter(l=>l.tasks.some(t=>(t.hash||l.hash)===id)).length
     const warning=count?' Связанных домашних работ — '+count+'. Прогресс сохранится. Для решения понадобится снова загрузить этот PDF.':''
     confirmAction('Удалить сборник?', '«'+name+'» исчезнет из библиотеки этого профиля. Исходный файл на устройстве останется.'+warning,async()=>{
      b.disabled=remove.disabled=el('book').disabled=true
      try{
       await deleteBook(id)
       catalog.delete(id)
       job.lines=[]
       display()
       show()
       toast('Сборник удалён')
      }catch{toast('Не удалось удалить сборник. Обнови страницу и попробуй снова.')}
      finally{
       if(el('book'))el('book').disabled=false
       b.disabled=remove.disabled=false
      }
     })
     $('#confirmModal').textContent='Удалить сборник'
    }
    row.append(b,remove)
    books.append(row)
   }
   if(catalog.size&&el('mix')){
    el('mix').onclick=()=>editor(false,null,true)
   }
  }
  async function library(){
   let damaged=0
   function add(id,entry){
    const index=bookYears[id]||hasExam(id)?localIndex(id,entry?.grid):entry?.grid
    if(!Array.isArray(index?.variants)||!index.variants.length||!index.variants.every(Array.isArray)){damaged++;return}
    const name=entry?.name||lessons.find(l=>l.hash===id)?.bookName||(bookYears[id]?(socialBooks[id]?'Обществоведение ':'Биология ')+bookYears[id]:'Сборник '+id.slice(0,6))
    catalog.set(id,{name,index})
   }
   try{for(const entry of await readBook('entries'))add(entry.id,entry)}
   catch{if(el('status'))el('status').textContent='Хранилище PDF недоступно. Проверь настройки браузера.'}
   try{
    const db=await cache(),prefix=path('')
    const urls=new Set((await db.keys()).map(r=>r.url))
    for(const url of urls){
     const id=url.slice(prefix.length)
     if(!url.startsWith(prefix)||!/^[a-f0-9]{64}$/.test(id)||catalog.has(id))continue
     try{
      const count=Number(await (await db.match(url)).text())
      if(!Number.isSafeInteger(count)||count<1)throw Error()
      for(let i=0;i<count;i++)if(!urls.has(url+'/'+i))throw Error()
      add(id,await legacyEntry(id))
     }catch{damaged++}
    }
   }catch{toast('Не удалось прочитать старое хранилище сборников')}
   for(const [id,entry] of catalog){
    if(entry.index.known||entry.index.parser>=2||entry.index.variants.length!==1)continue
    let pdf
    try{
     if(!root.isConnected)return
     if(el('emptyBooks'))el('emptyBooks').textContent='Уточняю варианты · '+entry.name
     const file=await loadBook(id)
     if(!file)continue
     pdf=await tutorPDF(file)
     const updated=await textBookIndex(pdf,()=>{})
     if(!updated||updated.variants.length<=1)continue
     const db=await openBookDB(owner)
     try{await saveBook(db,id,new File([file],entry.name,{type:'application/pdf'}),updated)}finally{db.close()}
     entry.index=updated
    }catch{damaged++}finally{await pdf?.loadingTask.destroy().catch(()=>{})}
   }
   if(damaged&&el('status'))el('status').textContent='Неполных сборников: '+damaged+'. Загрузи их PDF повторно.'
   display()
  }
  function subscribe(){
   job.notify=show
   job.add=(id,entry)=>{catalog.set(id,entry);display()}
  }
  if(job.busy)subscribe()
  show()
  const ready=library().catch(()=>{if(el('emptyBooks'))el('emptyBooks').textContent='Не удалось открыть хранилище. Проверь настройки браузера и обнови страницу.'})
  el('file').onchange=e=>{
   const files=Array.from(e.target.files)
   e.target.value=''
   if(files.length)enqueue(files)
  }
  el('byPages').onclick=()=>el('pageFile').click()
  el('pageFile').onchange=e=>{
   const pdf=e.target.files[0]
   e.target.value=''
   if(pdf)enqueue([{pdf,name:pdf.name,byPages:true}])
  }
  el('archive').onclick=()=>el('zipFile').click()
  el('zipFile').onchange=async e=>{
   const zip=e.target.files[0]
   e.target.value=''
   if(!zip)return
   const status=el('status')
   status.textContent='Читаю список PDF…'
   try{
    const entries=await examArchive(zip)
    status.textContent=''
    if(status.isConnected)examArchivePicker(entries,enqueue)
   }catch(error){status.textContent=error.message}
  }
  // Array keys keep unfinished files separate from the library's SHA-256 keys.
  const pendingKeys=()=>readBook('pdf',IDBKeyRange.bound(['pending'],['pending',[]]))
  if(!job.busy)ready.then(async()=>{
   const keys=await pendingKeys().catch(()=>[])
   if(keys.length&&!job.busy&&root.isConnected&&el('books'))enqueue([])
  })
  async function enqueue(files){
   if(job.busy){job.append(files);return}
   subscribe()
   job.busy=true
   job.volatile=false
   job.files=[]
   job.lines=[]
   job.value=0
   job.append=more=>files.push(...more)
   let staging=Promise.resolve()
   function append(files){
    for(const source of files){
     const item={name:source.name,byPages:!!source.byPages}
     const position=job.files.push(item)-1
     job.lines.push(item.name+' — Добавляю в очередь…')
     item.ready=staging=staging.then(async()=>{
      const file=source.unpack?await source.unpack():source.pdf||source
      if(!file.size||!/[.]pdf$/i.test(file.name)||!['','application/pdf'].includes(file.type)||await file.slice(0,5).text()!=='%PDF-')throw Error('Нужен непустой PDF-файл')
      if(!crypto.subtle)throw Error('Для загрузки открой сайт через HTTPS.')
      const key=['pending',Date.now(),position,file.name,crypto.getRandomValues(new Uint32Array(1))[0],Number(item.byPages)]
      const db=await openBookDB(owner)
      try{
       await saveBook(db,key,file)
       item.key=key
       if(!source.unpack)item.file=file
      }catch(error){
       if(source.unpack)throw error
       item.file=file
       job.volatile=true;job.notify()
      }
      finally{db.close()}
     }).catch(err=>{item.error=err}).finally(()=>{
      job.lines[position]=item.name+' — В очереди'
      job.notify()
     })
    }
    job.notify()
   }
   el('status').textContent=''
   show()
   await ready
   async function run(){
    const keys=await pendingKeys()
    for(const key of keys){
     job.files.push({key,name:key[3],byPages:!!key[5]})
     job.lines.push(key[3]+' — В очереди')
    }
    job.append=append
    append(files)
    await processQueue()
   }
   try{
    if(navigator.locks)await navigator.locks.request('memora-books:'+owner,{ifAvailable:true},lock=>{
     if(lock)return run()
     if(el('status'))el('status').textContent='Сборники обрабатываются в другой вкладке. Добавь файлы там.'
    })
    else await run()
   }catch{if(el('status'))el('status').textContent='Не удалось открыть очередь. Проверь хранилище браузера.'}
   finally{
    job.busy=false
    job.notify(true)
    job.add=job.notify=job.append=null
   }
  }
  async function processQueue(){
   for(const [i,item] of job.files.entries()){
    const progress=(message,fraction=1)=>{
     job.value=i+fraction
     job.lines[i]=item.name+' — '+message
     job.notify()
    }
    let pdf
    try{
     await item.ready
     if(item.error)throw item.error
     progress('Проверяю файл…',0)
     const source=item.file||await readBook('pdf',item.key)
     if(!source)throw Error('Добавь этот PDF ещё раз')
     const file=item.file||new File([source],item.name,{type:'application/pdf'})
     const data=await file.arrayBuffer()
     const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
     if(catalog.has(id)&&(bookYears[id]||hasExam(id)||item.byPages||catalog.get(id).index.parser>=4&&!catalog.get(id).index.pages)){progress('Уже в библиотеке');continue}
     if(!bookYears[id]&&!hasExam(id))pdf=await tutorPDF(data)
     const scanKey=['scan',item.key]
     const saved=item.key&&!item.file?await readBook('pdf',scanKey):null
     const checkpoint=async state=>{
      if(!item.key)return
      let db
      try{
       db=await openBookDB(owner)
       await bookWrite(db,store=>store.put({id,...state},scanKey))
      }
      catch{job.volatile=true;job.notify()}
      finally{db?.close()}
     }
     const index=item.byPages&&pdf?examPages(pdf.numPages):await tutorIndex(pdf,id,progress,saved?.id===id?saved:null,checkpoint)
     if(catalog.has(id)&&index.variants.length<catalog.get(id).index.variants.length)throw Error('Сохранена прежняя разметка с большим числом вариантов')
     progress('Сохраняю…',.98)
     const db=await openBookDB(owner)
     try{await saveBook(db,id,file,index,item.key);item.key=null}finally{db.close()}
     const entry={name:file.name,index}
     catalog.set(id,entry)
     job.add(id,entry)
     progress(index.pages?'Без разметки · доступно по страницам':'Готово · вариантов — '+index.variants.length+(index.manualKeys?' · Самопроверка':''))
    }catch(err){
     if(err?.name==='QuotaExceededError')progress('Недостаточно места на устройстве. Освободи место и повтори загрузку.')
     else if(err?.name==='InvalidPDFException')progress('Не удалось прочитать PDF')
     else if(err instanceof TypeError||!err?.message)progress('Не удалось прочитать сборник. Обнови страницу или открой сайт в Safari либо Chrome.')
     else progress(err.message)
    }finally{
     await pdf?.loadingTask.destroy().catch(()=>{})
     if(item.key){
      const db=await openBookDB(owner).catch(()=>null)
      try{if(db)await bookWrite(db,store=>clearPendingBook(store,item.key)).catch(()=>{})}
      finally{db?.close()}
     }
     job.files[i]=null
    }
   }
  }
  courseView(root,true,visible,prepareCourseWork)
  if(!visible.length)root.insertAdjacentHTML('beforeend','<section class="panel"><div class="eyebrow">ПЕРВОЕ ЗАДАНИЕ</div><h2>С чего начнём?</h2><p>Добавь вопросы с ответами или загрузи PDF со сборником. После теста ошибки автоматически попадут в повторение.</p></section>')
  renderList(visible)
 }
 function renderList(visible){
  for(const [label,filter] of [['Повторить',l=>pending(l).length],['В работе',l=>!done(l)&&!pending(l).length],['Пройдено',done]]){
   const group=visible.filter(filter)
   if(!group.length)continue
   root.insertAdjacentHTML('beforeend','<h2>'+label+'</h2>')
   for(const l of group){
    const card=document.createElement('article'), n=pending(l).length, link=meeting(l.url)
    card.className='panel'+(n?' due':'')
    card.innerHTML=`<small class="muted">${[l.teacher,String(l.date||'').replace('T',' '),l.source].filter(Boolean).map(esc).join(' · ')}</small><h3>${esc(l.title)}</h3><p>${esc(l.notes)}</p> ${n&&Number.isFinite(l.reviewAt)?'<strong>'+(l.reviewAt<=Date.now()?'Пора повторить тему':'Повтори '+new Date(l.reviewAt).toLocaleDateString('ru-RU'))+'</strong>':''}
    ${l.tasks.length?`<progress aria-label="Освоено" max="${l.tasks.length}" value="${score(l)}"></progress><p>Освоено ${score(l)} из ${l.tasks.length} · Попыток ${esc(l.tries||0)}${n?' · Повторить '+n:''}</p>`:''}
    <div class="toolbar">${btn('start',n?'Повторить ошибки':l.tasks.length?'Решать тест':done(l)?'Вернуть в работу':homework?'Завершить задание':'Завершить занятие',true)}
    ${link?`<a class="button small" target="_blank" rel="noopener noreferrer" href="${link}">К встрече</a>`:''}
    ${homework?(l.tasks.length?btn('finish','Закончить ДЗ'):''):btn('add','Домашнее задание')}</div>`
    root.append(card)
    const on=(id,fn)=>{const b=card.querySelector('#'+id);if(b){b.removeAttribute('id');b.onclick=fn}}
    on('start',()=>{if(l.tasks.length)quiz(l,n?pending(l):l.tasks).catch(e=>toast(e.message));else{l.finished=!l.finished;if(save())back()}})
    on('add',()=>editor(false,l))
    on('finish',()=>{
     confirmAction('Закончить ДЗ?', 'Тест «'+l.title+'» и его результаты будут удалены. Сборники останутся в библиотеке.',()=>{
      const i=lessons.indexOf(l)
      if(i<0)return
      lessons.splice(i,1)
      if(save()){
       deleteExamNotes(owner,l.tasks).catch(()=>toast('Не удалось удалить черновики'))
       back()
      }else lessons.splice(i,0,l)
     })
     $('#confirmModal').textContent='Удалить тест'
    })
   }
  }
 }
 function addPart(){
  const parts=el('parts'),row=document.createElement('div')
  row.className='part'
  row.innerHTML=`<label class="field">Сборник<select></select></label>
   <div class="toolbar"><label class="field">Задание<select></select></label>

   <button type="button" class="button" aria-label="Убрать задание">Убрать</button></div>
   <div class="variant-head"><strong>Варианты</strong><button class="button small" type="button" data-all>Выбрать все</button></div>
   <div class="variant-grid"></div><label class="field">Номера или диапазон<input placeholder="Например, 1–3, 5" required></label>`
  const [book,number]=row.querySelectorAll('select')
  for(const [id,entry] of catalog)book.add(new Option(entry.name,id))
  const previous=parts.lastElementChild
  if(previous){
   book.value=previous.querySelector('select').value
   row.querySelector('input').value=previous.querySelector('input').value
  }
  const input=row.querySelector('input'),grid=row.querySelector('.variant-grid'),allButton=row.querySelector('[data-all]')
  function syncVariants(){
   const variants=catalog.get(book.value).index.variants
   const ranges=input.value.split(/[,;]+/).map(x=>x.trim().split(/[-–—−]/).map(Number))
   let selected=0,available=0
   for(const [i,b] of Array.from(grid.children).entries()){
    b.disabled=!variants[i].some(t=>t.q===number.value)||missingText(book.value,i+1,number.value)
    const active=!b.disabled&&ranges.some(([a,z=a])=>a<=+b.textContent&&z>=+b.textContent)
    b.setAttribute('aria-pressed',String(active))
    if(!b.disabled)available++
    if(active)selected++
   }
   allButton.textContent=selected===available?'Сбросить':'Выбрать все'
   allButton.onclick=()=>choose(selected===available?[]:Array.from(grid.children).filter(b=>!b.disabled))
  }
  function choose(buttons){
   input.value=buttons.map(b=>b.textContent).join(', ')
   input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  grid.onclick=e=>{
   const button=e.target.closest('button')
   if(!button)return
   choose(Array.from(grid.children).filter(b=>(b===button)!==(b.getAttribute('aria-pressed')==='true')))
  }
  input.oninput=number.onchange=syncVariants
  function options(){
   const previousNumber=number.value
   const numbers=tutorTaskNumbers(catalog.get(book.value).index.variants)
   number.replaceChildren(...numbers.map(q=>new Option(q,q)))
   if(numbers.includes(previousNumber))number.value=previousNumber
   number.dispatchEvent(new Event('optionschanged'))
   row.querySelector('.variant-head strong').textContent=examSplit.includes(book.value)?'1–5 · ЦЭ/ЦТ, 6–10 · ЦТ':'Варианты'
   grid.replaceChildren(...catalog.get(book.value).index.variants.map((_,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.className='button small'
    b.textContent=examLayouts[book.value]?.label||i+1
    b.title=examVariant(book.value,i+1)
    b.setAttribute('aria-label',b.title)
    return b
   }))
   syncVariants()
  }
  options()
  book.onchange=options
  row.onchange=row.oninput=collectParts
  row.querySelector('button').onclick=()=>{row.remove();collectParts()}
  parts.append(row)
  tutorSelect(book)
  tutorSelect(number)
  collectParts()
 }
 function collectParts(){
  const total=el('total'),tasks=new Map()
  let n=0,skipped=false,absent=0
  for(const row of el('parts').children){
   n++
   const [book,number]=row.querySelectorAll('select'),id=book.value,q=number.value
   const {name,index}=catalog.get(id)
   const raw=row.querySelector('input').value.trim()
   row.summary=name+' · '+q+' · '+raw
   if(!raw){total.textContent='Выбери варианты для задания '+q;return null}
   for(const token of raw.split(/[,;]+/)){
    const match=token.trim().match(/^(\d+)(?:\s*[-–—−]\s*(\d+))?$/)
    const offset=(examLayouts[id]?.label||1)-1
    const start=Number(match?.[1])-offset,end=Number(match?.[2]||match?.[1])-offset
    if(!match||start<1||start>end||end>index.variants.length){
     total.textContent=index.variants.length===1?'Распознан один вариант. Проверь PDF и таблицу ответов.':'Строка '+n+' — укажи варианты от 1 до '+index.variants.length
     return null
    }
    for(let v=start;v<=end;v++){
     const item=index.variants[v-1].find(t=>t.q===q)
     if(!item){absent++;continue}
     if(missingText(id,v,q)){skipped=true;continue}
     tasks.set(id+':'+q+':'+v,{...item,variant:v,hash:id,bookName:name})
    }
   }
  }
  total.textContent=tasks.size?'Заданий без повторов — '+tasks.size:'Добавь задание'
  const manual=[...tasks.values()].filter(t=>!t.a).length
  if(manual)total.textContent+=' · Для самопроверки — '+manual+' (ответы не распознаны)'
  if(absent)total.textContent+=' · Нет задания в выбранных вариантах — '+absent
  if(skipped)total.textContent=(tasks.size?total.textContent+' · ':'')+missingNotice
  return [...tasks.values()]
 }

 function editor(book=false,parent=null,mixed=false){
  const variants=book?grid.variants:[]
  root.innerHTML=`<form id="plan" class="panel">${btn('exit','← '+returnLabel)}<h2>${mixed?'Домашняя работа по сборникам':book?esc(bookName):parent||homework?'Домашнее задание':'Новое занятие'}</h2>
  ${book?`<div class="toolbar">${btn('single','Один вариант')}${btn('series','Одно задание в разных вариантах')}</div><div class="toolbar" id="oneVariant"><label class="field">Вариант<select id="variant">${variants.map((v,i)=>`<option value="${i}">${grid.pages?'Страницы':examVariant(hash,i+1)} · ${v.length} заданий</option>`).join('')}</select></label><label class="field">От<select id="first"></select></label><label class="field">До<select id="last"></select></label></div><div id="manyVariants" hidden><div class="toolbar"><label class="field">Задание<select id="taskNo"></select></label><label class="field">С варианта<select id="fromV"></select></label><label class="field">По вариант<select id="toV"></select></label></div><p id="rangeInfo" role="status"></p></div><p id="notice"></p>`:''}
  ${mixed?field('Название домашней работы','topic','maxlength="200" placeholder="Домашняя работа"')+'<div id="parts"></div>'+btn('addPart','＋ Добавить задание')+'<p id="total" role="status"></p>':''}
  ${mixed?'':`
  ${field(homework||parent?'Название домашней работы':'Тема','topic',book?'placeholder="По названию сборника"':parent?'placeholder="Продолжение темы"':'required')}
  <div class="toolbar">${field('Репетитор','teacher')}<div class="field">Дата занятия<input type="hidden" id="date"><button type="button" id="chooseDate" aria-haspopup="dialog">Выбрать дату и время</button></div></div>
  ${field('Ссылка на встречу','url','type="url" placeholder="https://"')}
  <label class="field">${homework||parent?'Материалы и домашнее задание':'Материалы занятия'}<textarea rows="3" id="notes"></textarea></label>`}
  ${book||mixed||(!homework&&!parent)?'':'<div id="questions"></div>'+btn('question','＋ Добавить вопрос')}
  ${mixed?'<button class="button" type="submit" value="save">Сохранить домашнюю работу</button>':''}<button class="button primary">${book||mixed?'Начать тест':'Сохранить'}</button></form>`
  el('exit').onclick=back
  if(!mixed)el('chooseDate').onclick=()=>lessonCalendar(el('chooseDate'),el('date'))
  if(parent){el('teacher').value=parent.teacher||'';el('topic').value=parent.title+' · ДЗ'}
  let series=false
  function range(){
   const from=+el('fromV').value,to=+el('toV').value
   return variants.slice(from-1,to).map((tasks,i)=>{
    const task=tasks.find(t=>t.q===el('taskNo').value)
    return task?{...task,variant:from+i}:null
   })
  }
  if(book){
   if(variants.length===1)el('series').parentElement.hidden=true
   if(!examSubject(hash,bookName)){
    el('notice').insertAdjacentHTML('afterend','<label class="field">Инструменты для решения<select id="subject"><option value="">По теме задания</option><option value="math">Математика · черновик</option><option value="physics">Физика · черновик и калькулятор</option><option value="chemistry">Химия · черновик и калькулятор</option></select></label>')
   }
   const numbers=tutorTaskNumbers(variants)
   el('taskNo').replaceChildren(...numbers.map(n=>new Option(n,n)))
   for(const id of ['fromV','toV'])el(id).replaceChildren(...variants.map((_,i)=>new Option(examSplit.includes(hash)?examVariant(hash,i+1):examLayouts[hash]?.label||i+1,i+1)))
   el('toV').value=variants.length
   function preview(){
    const items=range()
    const count=items.filter(Boolean).length,invalid=!count
    el('rangeInfo').textContent=!items.length?'Начальный вариант должен быть не больше конечного.':invalid?'В выбранных вариантах нет этого задания.':'Заданий в тесте — '+count+(count<items.length?' · Пропущено вариантов — '+(items.length-count):'')
    el('plan').querySelector('.primary').disabled=series&&invalid
   }
   el('manyVariants').onchange=preview
   function switchMode(multi){
    series=multi
    el('oneVariant').style.display=multi?'none':''
    el('manyVariants').hidden=!multi
    el('single').setAttribute('aria-pressed',String(!multi))
    el('series').setAttribute('aria-pressed',String(multi))
    preview()
   }
   el('single').onclick=()=>switchMode(false)
   el('series').onclick=()=>switchMode(true)
   switchMode(false)
   el('variant').onchange=()=>{
    const tasks=variants[+el('variant').value]
    el('first').innerHTML=el('last').innerHTML=tasks.map((t,i)=>`<option value="${i}">${esc(t.q)}</option>`).join('')
    el('last').selectedIndex=tasks.length-1
    for(const id of ['first','last'])el(id).dispatchEvent(new Event('optionschanged'))
    el('notice').textContent=examNotice(+el('variant').value,grid)
   }
   el('variant').onchange()
   root.querySelectorAll('select').forEach(tutorSelect)
  }else if(mixed){
   el('addPart').onclick=addPart
   addPart()
  }else if(el('question'))el('question').onclick=()=>{
   const row=document.createElement('div')
   row.className='toolbar'
   row.innerHTML='<label class="field">Вопрос<input required></label><label class="field">Ответ<input required></label><button class="button" type="button" aria-label="Убрать вопрос">×</button>'
   row.querySelector('button').onclick=()=>row.remove()
   el('questions').append(row)
  }
  el('plan').onsubmit=e=>{
   e.preventDefault()
   const v=book?+el('variant').value:0
   const tasks=mixed?collectParts():series?range().filter(Boolean):book?variants[v].slice(+el('first').value,+el('last').value+1):Array.from(el('questions')?.children||[],row=>({q:row.children[0].firstElementChild.value.trim(),a:row.children[1].firstElementChild.value.trim()}))
   if(!tasks||mixed&&!tasks.length)return
   if(book){
    const missing=tasks.findIndex(t=>t&&missingText(hash,t.variant??v+1,t.q))
    if(missing>=0){
     tasks.splice(missing,1)
     toast(missingNotice)
     if(!tasks.length)return
    }
   }
   if(book&&!tasks.length||tasks.some(t=>!t||!t.q||!book&&!mixed&&!t.a))return toast('Проверь задания и диапазон')
   const lesson={format:'memora-lesson-1',kind:homework||parent?'homework':'lesson',title:el('topic').value.trim()||'Домашняя работа',tasks}
   if(!mixed)Object.assign(lesson,{title:el('topic').value.trim()||bookName||parent?.title,teacher:el('teacher').value,date:el('date').value,url:el('url').value,notes:el('notes').value})
   if(mixed)lesson.source=Array.from(el('parts').children,row=>row.summary).join(' · ')
   else if(series)Object.assign(lesson,{hash,bookName,source:tasks[0].q+' · '+examVariant(hash,tasks[0].variant)+' – '+examVariant(hash,tasks.at(-1).variant)})
   else if(book)Object.assign(lesson,{hash,bookName,source:(grid.pages?'PDF':examVariant(hash,v+1))+' · '+tasks[0].q+' – '+tasks.at(-1).q,variant:v+1})
   if(el('subject')?.value)lesson.subject=el('subject').value
   lessons.unshift(lesson)
   if(!save()){lessons.shift();return}
   if(parent&&!homework){navigate('homework');return}
   if(book||mixed&&e.submitter?.value!=='save')quiz(lesson,tasks).catch(e=>toast(e.message));else back()
  }
 }
 async function quiz(l,tasks){
  const available=tasks.filter(t=>!missingText(t.hash||l.hash,t.variant??l.variant,t.q))
  if(available.length!==tasks.length){
   toast(missingNotice)
   if(!available.length)return
   tasks=available
  }
  let pos=Math.max(0,tasks.findIndex(t=>!t.draft))
  async function show(){
   const t=tasks[pos],id=t.hash||l.hash,v=t.variant??l.variant
   const index=id&&(catalog.get(id)?.index||(bookYears[id]||hasExam(id)?localIndex(id):grid))
   const group=index?.variants[v-1]
   const original=group?.find(item=>item.q===t.q)
   if(original){
    const answer=t.a
    Object.assign(t,original)
    if(!original.a&&answer)t.a=answer
   }
   const subject=l.subject||examSubject(id,[t.bookName,l.bookName,l.title,t.q].join(' '))
   root.innerHTML=`<section class="panel"><div class="toolbar">${btn('exit','← Занятия')}<small>${esc(l.title)} · ${pos+1} / ${tasks.length}</small></div>
   <progress aria-label="Ход теста" max="${tasks.length}" value="${pos+1}"></progress>
   <h2 class="question">${id?esc(t.bookName||l.bookName||'')+' · '+esc(index?.pages?'PDF':examVariant(id,v))+' · ':''}${esc(t.q)}</h2>
   ${id?'<div class="paper" id="paper">Загружаю задание…</div>'+btn('zoom','Масштаб'):''}
   <form id="reply" inert>${t.multi?'<small>Можно выбрать несколько ответов</small>':''}${t.choice?`<div class="toolbar">${Array.from({length:t.choices||5},(_,i)=>i+1).map(x=>btn('opt'+x,x)).join('')}</div>`:field('Твой ответ','answer','required autocomplete="off"')}
   <div class="toolbar" style="margin-top:16px">${pos?btn('previous','Назад'):''}<button class="button primary">${pos===tasks.length-1?'Завершить тест':'Дальше'}</button></div></form></section>`
   el('exit').onclick=back
   if(id){
    const paper=el('paper')
    try{
     if(!doc||hash!==id){
      const f=await loadBook(id)
      if(!f)throw Error('Загрузи заново PDF «'+t.bookName+'»')
      await doc?.loadingTask.destroy()
      doc=await tutorPDF(f);hash=id
     }
     if(!original)throw Error('Не удалось определить границы задания. Создай задание заново по текущей разметке PDF.')
     const image=await taskScreenshot(doc,id,group,original)
     if(!paper.isConnected)return
     paper.replaceChildren(image)
     if(index.scan)examPageButtons(paper,doc,group,original)
     el('zoom').onclick=()=>paper.classList.toggle('zoom')
     if(subject)image.taskBounds.originalOnly=true
     showTaskText(paper,image,original.q,original.choice?original.choices||5:0,el('zoom'),n=>{
      if(!paper.isConnected||Number(t.a)>n)return
      t.choices=original.choices=n
      el('opt1').parentElement.innerHTML=Array.from({length:n},(_,i)=>btn('opt'+(i+1),i+1)).join('')
      for(let x=1;x<=n;x++)el('opt'+x).onclick=()=>pick(t.multi?examPick(t.draft||'',String(x)):String(x))
      pick(Number(t.draft)>n?'':t.draft||'')
     })
    }catch(err){paper.textContent=err.message;return}
   }
   examTools(el('reply'),t,subject,owner,save)
   el('reply').inert=false
   function pick(value){
    t.draft=value
    if(t.choice)for(let x=1;x<=(t.choices||5);x++)el('opt'+x).setAttribute('aria-pressed',String(t.multi?value.includes(String(x)):value===String(x)))
    save()
   }
   if(t.choice){
    for(let x=1;x<=(t.choices||5);x++)el('opt'+x).onclick=()=>pick(t.multi?examPick(t.draft||'',String(x)):String(x))
    pick(t.draft||'')
   }else{el('answer').value=t.draft||'';el('answer').oninput=e=>pick(e.target.value)}
   if(pos)el('previous').onclick=()=>{pos--;show()}
   el('reply').onsubmit=e=>{
    e.preventDefault()
    if(!t.draft?.trim())return toast('Сначала дай ответ')
    if(++pos<tasks.length)show();else finish()
   }
  }
  async function finish(){
   for(const t of tasks){
    t.answer=t.draft;delete t.draft
    t.ok=t.a?tutorAnswerMatches(t.a,t.answer):null
   }
   daily.count(tasks.map(t=>JSON.stringify(['pdf',t.hash||l.hash,t.variant??l.variant,t.q])))
   l.tries=(l.tries||0)+1; l.reviewAt=pending(l).length?Date.now()+86400000:null
   save()
   root.innerHTML=`<section class="panel"><h2 id="score"></h2><p id="advice"></p><div class="toolbar">${btn('exit',returnLabel)}${btn('repeat','Повторить ошибки',true)}</div><div id="review"></div></section>`
   function update(){
    const pendingCount=tasks.filter(t=>t.ok===null).length
    const checked=tasks.length-pendingCount
    el('score').textContent=(checked?'Верно '+tasks.filter(t=>t.ok).length+' из '+checked:'')+
     (pendingCount?(checked?' · ':'')+'На самопроверке: '+pendingCount:'')
    el('repeat').hidden=!pending(l).length
    el('advice').textContent=tasks.some(t=>t.ok===null)?'Сверь ответы с таблицей в конце сборника и отметь результат.':pending(l).length?'Повтори тему «'+l.title+'». Закрой ответы, объясни каждую ошибку своими словами и реши эти задания снова завтра.':'Вспомни основные правила без подсказок через несколько дней.'
   }
   update()
   el('exit').onclick=back
   el('repeat').onclick=()=>quiz(l,pending(l))
   for(const t of tasks){
    const row=document.createElement('details')
    row.open=!t.ok
    row.innerHTML=`<summary></summary><div class="attemptStats"><p><small>Твой ответ</small><strong>${esc(t.answer)}</strong></p>${t.a?'<p><small>Правильный ответ</small><strong>'+esc(tutorAnswerKey(t.a))+'</strong></p>':'<button class="button">Верно</button> <button class="button">Ошибка</button>'}</div>`
    const mark=()=>row.firstChild.textContent=(t.ok===null?'? ':t.ok?'✓ ':'× ')+(t.hash?t.bookName+' · ':'')+(t.variant?examVariant(t.hash||l.hash,t.variant)+' · ':'')+t.q
    mark()
    row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{t.ok=!i;mark();save();update()})
    el('review').append(row)
   }
   if(tasks.some(t=>!t.a&&(t.keyPages?.length||t.keyPage)&&(t.hash||l.hash))){
    const keys=document.createElement('details')
    keys.innerHTML='<summary>Правильные ответы для самопроверки</summary>'
    el('review').before(keys)
    keys.ontoggle=async()=>{
     if(!keys.open||keys.dataset.loaded)return
     keys.dataset.loaded='1'
     const seen=new Set()
     for(const t of tasks.filter(t=>!t.a)){
      const id=t.hash||l.hash
      for(const page of t.keyPages||[t.keyPage]){
       const key=id+':'+page
       if(!page||seen.has(key))continue
       seen.add(key)
       const pdf=await tutorPDF(await loadBook(id))
       try{keys.append(await tutorScan(pdf,page))}finally{await pdf.loadingTask.destroy()}
      }
     }
    }
   }
  }
  await show()
 }
 list()
}
function tutorWorker(){
 const base=new URL('./ocr/',location.href).href
 return Tesseract.createWorker('rus',1,{workerBlobURL:false,workerPath:base+'worker.min.js',corePath:base+'tesseract-core-simd-lstm.wasm.js',langPath:base.slice(0,-1)})
}
// PDF text layers often confuse the label А1 with АЛ, АЗ with А3, etc.
// Correct only task identifiers. Never rewrite a question or infer an answer.
function bookLabel(raw){
 const s=raw.toUpperCase().replace(/[\s.<>/]/g,'')
 const m=/^([AАДЛ4BВБS3856])([0-9ОOЛIЗЪБSТВL]{1,2})$/.exec(s)
 if(!m)return ''
 const digits=m[2].replace(/[ОOЛIЗЪБSТВL]/g,c=>({'О':0,O:0,'Л':1,I:1,L:1,'З':3,'Ъ':3,'Б':6,S:5,'Т':7,'В':8})[c])
 return Number(digits)?(/[AАДЛ4]/.test(m[1])?'А':'В')+Number(digits):''
}
function answerGrid(items,p){
 const key=s=>/^[1-9]\d?\.?$/.test(s)?String(parseInt(s)):bookLabel(s)
 const rows=[]
 for(const item of items.slice().sort((a,b)=>a.y-b.y)){
  if(!rows.length||item.y-rows.at(-1)[0].y>.005)rows.push([])
  rows.at(-1).push(item)
 }
 const columns=rows.map(row=>row.slice().sort((a,b)=>a.x-b.x)).find(row=>
  row.length>=2&&row.every((item,i)=>/^\d{1,2}$/.test(item.text)&&
   (!i||Number(item.text)===Number(row[i-1].text)+1))&&
  items.some(item=>/^вариант$/i.test(item.text)&&item.y<row[0].y&&row[0].y-item.y<.04)&&
  items.some(item=>/^задание$/i.test(item.text)&&item.x<row[0].x&&Math.abs(item.y-row[0].y)<.04))
 for(const row of rows)row.sort((a,b)=>a.x-b.x)
 const valid=rows.filter(row=>row.length>1&&key(row[0].text.replace(/\s/g,'')))
 if(valid.length<4)return
 const width=columns?.length||valid.map(r=>r.length-1).sort((a,b)=>a-b)[Math.floor(valid.length/2)]
 const cells=new Map()
 const numbered=valid.some(r=>key(r[0].text)==='1')&&valid.some(r=>key(r[0].text)==='2')&&valid.some(r=>key(r[0].text)==='3')
 for(const row of valid){
  const label=row[0].text.replace(/\s/g,'')
  const q=numbered?key(label):bookLabel(label)
  if(!q)continue
  if(cells.has(q)){cells.set(q,[]);continue}
  let values
  if(columns&&row[0].x<columns[0].x){
   const centers=columns.map(item=>item.x+item.w/2)
   values=centers.map(()=>[])
   const tolerance=.4*Math.min(...centers.slice(1).map((x,i)=>x-centers[i]))
   for(const item of row.slice(1)){
    const col=centers.findIndex(x=>Math.abs(x-item.x-item.w/2)<tolerance)
    if(col>=0)values[col].push(item.text)
   }
   values=values.map(words=>words.length===1?words[0].replace(/\s/g,''):'')
  }else if(!columns&&row.length===width+1)values=row.slice(1).map(item=>item.text.replace(/\s/g,''))
  else continue
  cells.set(q,values.map(a=>q.startsWith('А')?(/^[1-9]$/.test(a)?a:''):(/^[\dА-ЯЁа-яё/-]+$/.test(a)&&!/[А-Я][ЗБ][А-Я]/.test(a)?a:'')))
 }
 if([...cells.values()].filter(r=>r.some(Boolean)).length>=4)return {cells,width,p,numbered,ids:columns?.map(item=>Number(item.text))}
}
async function textBookIndex(doc,progress,starts){
 const pages=[],tables=[]
 for(let p=doc.numPages;p>=1;p--){
  progress('Проверяю разметку · '+(doc.numPages-p+1)+' / '+doc.numPages,.01)
  const page=await doc.getPage(p),view=page.getViewport({scale:1})
  const {items}=await page.getTextContent()
  const parts=[]
  for(const item of items){
   if(!item.str?.trim())continue
   const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5])
   parts.push({text:item.str.trim(),x:x/view.width,y:y/view.height,w:item.width/view.width,h:item.height/view.height})
  }
  if(p>doc.numPages-10){
   const table=answerGrid(parts,p)
   if(table){tables.unshift(table);continue}
  }
  if(!tables.length&&p<=doc.numPages-5)return
  const labels=[]
  const numbered=tables[0]?.numbered
  for(const [i,r] of parts.entries()){
   if(r.x>.20)continue
   const next=parts[i+1]
   const prefix=next&&Math.abs(next.y-r.y)<.004&&next.x-r.x<.05&&r.text.length<4&&!r.text.endsWith('.')?r.text+next.text:r.text
   const correctedPrefix=prefix.replace(/^\/[15](?=\d\d\s*\.)/,'А').replace(/^£5(?=\d\s*\.)/,'В').replace(/^([АA])Z[OО0](?=\s*\.)/,'$1З0').replace(/^\/И(?=\s*З\s*\.)/,'А1')
   const m=correctedPrefix.match(/^[<>/]?\s*([АAДЛ4ВBБS3856]\s*[0-9ОOОЛIЗЪБSТВL](?:\s*[0-9ОOОЛIЗЪБSТВL])?)\s*(?:[.)]|$)/i)
   const q=numbered?r.text.match(/^(?:№\s*)?([1-9]\d?)\.(?:\s|$)/)?.[1]:m&&bookLabel(m[1])
   if(q||/^[AА][МM]\s*\./.test(prefix)||/^\.\s+[А-Я]/.test(prefix))labels.push({q:q||'',p,textTop:Math.max(0,r.y-r.h-.002),y:Math.max(0,r.y-r.h-.025)})
  }
  if(labels.length){
   labels.sort((a,b)=>a.y-b.y)
   // Resolve an isolated misread number only between two consecutive neighbours.
   for(let j=1;j<labels.length-1&&!numbered;j++){
    const a=labels[j-1].q,b=labels[j].q,c=labels[j+1].q
    if(a[0]===c[0]&&+c.slice(1)===+a.slice(1)+2&&(!b||a[0]===b[0]&&+b.slice(1)<=+a.slice(1))){
     const corrected=a[0]+(+a.slice(1)+1)
     if(tables.some(t=>t.cells.has(corrected)))labels[j].q=corrected
    }
   }
   const last=labels.at(-1),nextPage=pages[0]?.[0]
   if(!numbered&&last.q.startsWith('А')&&nextPage?.q.startsWith('А')&&nextPage.p===p+1&&+nextPage.q.slice(1)===+last.q.slice(1)+2){
    // A missing label at the page break can be anchored by two complete option lists.
    const prompts=parts.filter((r,i)=>r.y>last.y+.04&&r.x<.18&&/^[А-ЯA-Z].{8}/.test(r.text)&&
     parts.slice(0,i).some(t=>t.y>last.y&&t.y<r.y&&/^4[)]/.test(t.text))&&
     parts.slice(i+1,i+5).some(t=>t.y>r.y&&/^1(?:[)]|$)/.test(t.text)))
    if(prompts.length===1){
     const r=prompts[0]
     labels.push({q:'А'+(+last.q.slice(1)+1),p,textTop:r.y-r.h-.002,y:r.y-r.h-.025})
    }
   }
   pages.unshift(labels.filter(t=>t.q))
  }
 }
 if(!tables.length)return
 const variants=[]
 const numbered=tables[0].numbered
 for(const labels of pages){
  const first=labels.findIndex(t=>t.q===(numbered?'1':'А1'))
  const start=starts?starts.includes(labels[0].p):first>=0&&first<3&&labels.slice(first+1,first+6).some(t=>/^(А)?[234]$/.test(t.q))
  if(start)variants.push([])
  const v=variants.at(-1)
  if(!v)continue
  for(const item of labels.slice(start&&first>=0?first:0)){
   const q=item.q,prev=v.at(-1)
   if(q.startsWith('В')&&prev?.q.startsWith('А')&&+q.slice(1)>3)continue
   if(q.startsWith('В')&&prev?.q.startsWith('А')&&labels.some(t=>t.y>item.y&&t.q.startsWith('А')&&+t.q.slice(1)>+prev.q.slice(1)))continue
   if(numbered&&(!tables.some(t=>t.cells.has(q))||prev&&+q<=+prev.q))continue
   if(!numbered&&prev&&(q[0]<prev.q[0]||q[0]===prev.q[0]&&(+q.slice(1)<=+prev.q.slice(1)||+q.slice(1)>+prev.q.slice(1)+8)))continue
   v.push(item)
  }
 }
 if(!variants.length||variants.some(v=>v.length<3))return
 const columns=tables.flatMap(t=>Array.from({length:t.width},(_,col)=>({t,col})))
 if(variants.length!==columns.length||starts&&variants.length!==starts.length||
  columns.some(({t,col},i)=>t.ids&&t.ids[col]!==i+1))return
 for(const [i,v] of variants.entries()){
  const {t,col}=columns[i]
  for(const item of v){
   const choice=item.q.startsWith('А')
   Object.assign(item,{choice,scan:!numbered&&item.q.startsWith('В'),a:t.cells.get(item.q)?.[col]||'',keyPage:t.p})
  }
 }
 return {variants,parser:4}
}


// Use repeated, regularly spaced A rows as independent evidence of column positions.
function scanAnswerTable(rows,p){
 rows=rows.flatMap(row=>{
  const [first,second,...rest]=row.words
  if(!first)return []
  if(bookLabel(first.text)===row.q)return [row]
  if(!second||bookLabel(first.text+second.text)!==row.q)return []
  const bbox={...first.bbox,x1:second.bbox.x1}
  return [{...row,words:[{text:first.text+second.text,bbox},...rest]}]
 })
 const complete=rows.filter(r=>/^А\d+$/.test(r.q)&&r.words.length>=3&&
  r.words.slice(1).every(w=>/^[1-5]$/.test(w.text)))
 const centers=r=>r.words.slice(1).map(w=>(w.bbox.x0+w.bbox.x1)/2)
 for(const row of complete.sort((a,b)=>b.words.length-a.words.length)){
  const xs=centers(row),step=(xs.at(-1)-xs[0])/(xs.length-1)
  if(step<40||xs.some((x,i)=>Math.abs(x-xs[0]-i*step)>.23*step))continue
  const support=new Set(complete.filter(r=>r.words.length===row.words.length&&
   centers(r).every((x,i)=>Math.abs(x-xs[i])<.22*step)).map(r=>r.q))
  if(support.size<4)continue
  const cells=new Map()
  for(const r of rows){
   const values=xs.map(()=>''), used=new Set()
   const first=r.words[0]
   if(first.bbox.x1>xs[0]-.35*step)continue
   for(const w of r.words.slice(1)){
    const x=(w.bbox.x0+w.bbox.x1)/2
    const col=Math.round((x-xs[0])/step)
    if(col<0||col>=xs.length||Math.abs(x-xs[col])>.30*step)continue
    if(used.has(col)){values[col]='';continue}
    used.add(col)
    const dy=(w.bbox.y0+w.bbox.y1-first.bbox.y0-first.bbox.y1)/2
    if(Math.abs(dy)<=1.2*(first.bbox.y1-first.bbox.y0)&&r.confidence>=90&&w.confidence>=90&&
     (r.q.startsWith('А')?/^[1-5]$/:/^[\dА-ЯЁа-яё/-]+$/).test(w.text))values[col]=w.text
   }
   cells.set(r.q,cells.has(r.q)?[]:values)
  }
  return {p,width:xs.length,cells}
 }
}
async function tutorIndex(doc,hash,progress,saved,checkpoint){
 if(bookYears[hash]||hasExam(hash))return localIndex(hash)
 // Verified variant headings and answer pages for these scan editions.
 const anchors={
  '26768eaa046823ca106564f248837bafe351ced109bfea2803f39172c193f3e0':{
   starts:[2,8,14,20,26,32,38,44,50,56],keys:[62,63],readKeys:true
  },
  'a24b8bad586197e03b9e25a277cda75d952c4d8babd571b24b38cd7891de7ecc':{
   starts:[2,8,13,19,25,31,37,43,49,53],keys:[59,60],text:true,readKeys:true
  },
  '0301cf3909481c781d5d82b6600a3a1c434d726491b92cbd0b284aeca4810150':{
   starts:[2,8,14,20,26,32,37,42,46,51],keys:[57,56]
  }
 }[hash]
 const starts=anchors?.starts
 const direct=saved||anchors&&!anchors.text?null:await textBookIndex(doc,progress,starts)
 if(direct)return direct
 const worker=await tutorWorker()
 try{
  const {variants=[],tables=[],next=1}=saved||{}
  const label=line=>{
   const m=line.match(/^\s*[,«'’]?\s*([АAДЛВBБS]\s*[0-9ОЛIЗЪБSТВ]{1,2})[.)\s]+(.*)/i)
   return m&&{q:bookLabel(m[1]),rest:m[2]}
  }
  async function read(p,keys,threshold=90){
   // Answers are scanned backwards, then exercises forwards.
   const fraction=keys ? .02 + .08 * (doc.numPages-p)/Math.min(5,doc.numPages) : .1 + .88 * (p-1)/(end-1)
   progress((keys?'Ищу ответы':'Читаю задания')+' · '+p+' / '+doc.numPages,fraction)
   const c=await tutorScan(doc,p,keys?1800:1400)
   if(!keys)c.getContext('2d').clearRect(320,0,c.width-320,c.height)
   if(keys){
    const ctx=c.getContext('2d'),w=c.width,h=c.height,im=ctx.getImageData(0,0,w,h),px=im.data
    // Remove long table borders and grey alternating row backgrounds.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const k=4*(y*w+x)
     const base=(px[k]+px[k+1]+px[k+2])/3
     px[k]=px[k+1]=px[k+2]=base<threshold?0:255
    }
    for(const vertical of [true,false]){
     const step=vertical?w:1,span=vertical?h:w
     for(let j=0;j<(vertical?w:h);j++){
      const offset=vertical?j:j*w
      let run=0
      for(let i=0;i<span;i++){
       const k=(offset+i*step)*4
       if(px[k]){run=0;continue}
       if(++run===42)for(let a=1;a<42;a++)px.fill(255,k-a*step*4,k-a*step*4+3)
       if(run>=42)px.fill(255,k,k+3)
      }
     }
    }
    ctx.putImageData(im,0,0)
   }
   if(keys)await worker.setParameters({tessedit_char_whitelist:'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ0123456789/ '})
   else await worker.setParameters({tessedit_char_whitelist:''})
   const {data}=await worker.recognize(c,{}, {blocks:true})
   const height=c.height
   c.width=c.height=0
   return (data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(par=>par.lines)).map(line=>({...label(line.text),y:Math.max(0,line.bbox.y0/height-.025),confidence:line.confidence,words:line.words||[]})).filter(t=>t.q)
  }
  await worker.setParameters({tessedit_pageseg_mode:'6'})
  const keyCandidates=anchors?(anchors.readKeys?anchors.keys.slice().reverse():[]):
   Array.from({length:Math.min(5,doc.numPages)},(_,i)=>doc.numPages-i)
  for(let i=saved?.keysRead??0;i<keyCandidates.length;i++){
   const p=keyCandidates[i]
   const passes=[]
   const rows=await read(p,true)
   passes.push(scanAnswerTable(rows,p))
   if(!passes[0]||rows.some(r=>/^А\d+$/.test(r.q)&&r.words.length>passes[0].width+1&&r.words.slice(1).every(w=>/^[1-5]$/.test(w.text))))passes.push(scanAnswerTable(await read(p,true,145),p))
   const table=passes.filter(Boolean).sort((a,b)=>b.width-a.width)[0]
   if(table)tables.unshift(table)
   else if(new Set(rows.filter(r=>r.words.length>=3&&/^А\d+$/.test(r.q)&&r.words.slice(1).every(w=>/^[1-5]$/.test(w.text))).map(r=>r.q)).size>=8)
    tables.unshift({p,width:0,cells:new Map()})
   else if(!anchors&&tables.length)break
   await checkpoint?.({tables,keysRead:i+1})
  }
  const end=anchors?Math.min(...anchors.keys):tables[0]?.p||doc.numPages+1
  for(let p=next;p<end;p++){
   const labels=await read(p,false)
   const first=labels.findIndex(r=>/^А[1-3]$/.test(r.q))
   const restart=first>=0&&first<=2&&labels.slice(first+1,first+6).some(r=>/^А[2-6]$/.test(r.q)&&+r.q.slice(1)>+labels[first].q.slice(1))
   const prevGroup=variants.at(-1)
   const newVariant=starts?starts.includes(p):restart&&(!prevGroup||prevGroup.some(t=>t.q.startsWith('В'))||prevGroup.length>6)
   if(newVariant)variants.push([])
   for(const r of labels.slice(newVariant&&first>=0?first:0)){
    const v=variants.at(-1)
    if(!v||v.some(t=>t.q===r.q))continue
    const prev=v.at(-1),number=Number(r.q.slice(1))
    if(prev&&prev.q[0]===r.q[0]){
     const last=Number(prev.q.slice(1))
     if(number<=last||number-last>8)continue

    }
    v.push({q:r.q,y:r.y,p,a:'',choice:r.q.startsWith('А')})
   }
   await checkpoint?.({variants,tables,next:p+1,keysRead:keyCandidates.length})
  }
  if(!variants.length||variants.some(v=>!v.length))return examPages(doc.numPages)
  if(!starts&&!tables.length)return {variants,parser:5,manualKeys:true}
  const columns=tables.flatMap(table=>Array.from({length:table.width},(_,col)=>({table,col})))
  const matched=(!anchors||anchors.keys.every(p=>tables.some(t=>t.p===p&&t.width===5)))&&
   tables.every(t=>t.width)&&variants.length===columns.length
  for(const [i,v] of variants.entries()){
   const key=matched?columns[i]:null
   for(const t of v){
    if(key)Object.assign(t,{a:key.table.cells.get(t.q)?.[key.col]||'',keyPage:key.table.p})
    else if(anchors)t.keyPage=anchors.keys[i<5?0:1]
    else t.keyPages=tables.map(table=>table.p)
   }
  }
  return {variants,parser:4,manualKeys:!matched}
 }finally{await worker.terminate()}
}

window.addEventListener('load',()=>{if(['#tutors','#homework'].includes(location.hash))navigate(location.hash.slice(1))})
function tutorReminder(){
 const nav=document.querySelector('[data-nav="homework"]')
 if(!nav)return
 nav.querySelector('b')?.remove()
 try{
  const items=JSON.parse(localStorage.getItem('memora-lessons:'+JSON.stringify(account?.username??null))||'[]')
  const count=items.filter(l=>l.tasks.some(t=>t.ok===false)).length
  if(count)nav.insertAdjacentHTML('beforeend','<b title="Темы для повторения">'+count+'</b>')
 }catch{return}
}
// Correct skew before clipping. Keep the entire page width for axes, labels and legends.
async function socialScreenshot(page,viewport,task){
 const scale=viewport.width/1200
 const slope=task.skew/1000
 const top=Math.floor((task.top-13)*scale)
 const bottom=task.bottom?Math.ceil((task.bottom-12)*scale):Math.ceil(viewport.height+Math.abs(slope)*viewport.width/2)
 const margin=task.q==='В10'?44:14
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(viewport.width)+2*margin
 canvas.height=bottom-top+2*margin
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','Задание '+task.q)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.beginPath()
 ctx.rect(margin,margin,viewport.width,bottom-top)
 ctx.clip()
 await page.render({
  canvasContext:ctx,viewport,
  transform:[1,-slope,0,1,margin,margin-top+slope*viewport.width/2]
 }).promise
 canvas.taskBounds={page,viewport,top,bottom,scan:true,originalOnly:task.q==='В10'||task.q==='А12'||task.q==='А4',fixedChoices:true}
 return canvas
}
async function taskScreenshot(pdf,id,group,task){
 if(task.exam||task.wholePage)return examScreenshot(pdf,id,task)
 const page=await pdf.getPage(task.p),year=bookYears[id]
 const width=year===2019?2200:1400
 const viewport=page.getViewport({scale:width/page.getViewport({scale:1}).width})
 if(socialBooks[id])return socialScreenshot(page,viewport,task)
 let top,bottom,left=0,right=width
 if(year){
  const origin=year===2019?540:0,scale=year===2019?2:viewport.height/950
  top=origin+Math.floor((task.top-5)*scale)
  bottom=origin+Math.floor((task.bottom-5)*scale)
  if(year===2019){left=392;right=1810}
 }else{
  const next=group[group.indexOf(task)+1]
  top=(task.textTop??(task.y+.016))*viewport.height
  bottom=(next?.p===task.p?(next.textTop??(next.y+.020)):0.98)*viewport.height
  if(bottom<=top||(!task.y&&bottom>viewport.height*.9))return examScreenshot(pdf,id,{...task,wholePage:true})
 }
 const bounds={page,viewport,top,bottom,scan:task.scan}
 top=Math.max(0,Math.floor(top-12))
 bottom=Math.min(viewport.height,Math.ceil(bottom+Math.min(210,viewport.height*.10)))
 left=Math.max(0,left-110)
 right=Math.min(width,right+110)
 const canvas=document.createElement('canvas')
 canvas.taskBounds=bounds
 canvas.width=right-left
 canvas.height=Math.ceil(bottom-top)
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','Задание '+task.q)
 const ctx=canvas.getContext('2d')
 await page.render({canvasContext:ctx,viewport,transform:[1,0,0,1,-left,-top]}).promise
 // Keep a line crossing the estimated edge, stopping in the gap before the next task.
 const edge=Math.max(0,Math.floor(bounds.bottom-top))
 if(edge<canvas.height){
  const w=canvas.width,strip=ctx.getImageData(0,edge,w,canvas.height-edge)
  let gap=0
  for(let y=0;y<strip.height;y++){
   let ink=0
   for(let x=25;x<w-25;x+=2)if(strip.data[(y*w+x)*4]<145)ink++
   gap=ink<3?gap+1:0
   if(gap>=12){
    const data=ctx.getImageData(0,0,w,edge+y+1)
    canvas.height=data.height+18
    ctx.fillStyle='white'
    ctx.fillRect(0,0,w,canvas.height)
    ctx.putImageData(data,0,0)
    break
   }
  }
 }
 if(task.bottom===938){
  // Ignore a centred page number when locating the last line of the exercise.
  const w=canvas.width,h=canvas.height,pixels=ctx.getImageData(0,0,w,h).data
  let end=h
  while(end>1){
   let ink=0
   for(let x=45;x<w-45;x+=2){
    if(Math.abs(x-w/2)>60&&pixels[4*((end-1)*w+x)]<140)ink++
   }
   if(ink>2)break
   end--
  }
  if(end>25&&end+54<h){
   const data=ctx.getImageData(0,0,w,end+54)
   canvas.height=data.height
   ctx.putImageData(data,0,0)
  }
 }
 return canvas
}


function detectedChoices(raw){
 const nums=[...raw.matchAll(/(?:^|[\s;])([1-9])\s*[)）]/g)].map(m=>Number(m[1])).sort((a,b)=>a-b)
 return nums.length>=2&&nums.every((n,i)=>n===i+1)?nums.length:0
}
function readableTask(raw,q,count){
 raw=raw.replace(/\u00ad/g,'').replace(/[）]/g,')').replace(/(\d)\s+\)/g,'$1)').replace(/([;])(?=\d\))/g,'$1 ')
 if(count)count=detectedChoices(raw)||count
 const text=raw.replace(/([а-яё])-\s*\n\s*(?=[а-яё])/gi,'$1').replace(/\s+/g,' ').trim()
 const header=text.match(/^([АAВB]\s*[0-9ОЛIЗЪБSТВ]{1,2})[.)]\s*/i)
 if(header&&header[1]!==q&&bookLabel(header[1])===q)return readableTask(q+'. '+text.slice(header[0].length),q,count,true)
 const label=text.match(/^([АAВB]?)\s*(\d{1,2})[.)]\s*/i)
 if(!label||label[1].toUpperCase().replace('A','А').replace('B','В')+label[2]!==q)return
 const body=text.slice(label[0].length)
 if(body.length<16||/[�□]|рисунк|рисун[ок]|изображ|схем|таблиц|диаграм|график|иллюстрац|фотограф|формул|соответстви|(?:^|\s)[АAВB]\s*\d{1,2}[.)]/i.test(body))return
 if(!count&&!/\d\)/.test(body))return /[.?!:]$/.test(body)?body:null
 const markers=[...body.matchAll(/(?:^|\s)(\d+)\)\s*/g)]
 if(!count&&markers.length>=2&&markers.length<=12)count=markers.length
 if(!count||markers.length!==count)return
 const options=new Array(count)
 for(const [i,m] of markers.entries()){
  const n=Number(m[1])
  const value=body.slice(m.index+m[0].length,markers[i+1]?.index).trim()
  if(!value||n<1||n>count||options[n-1])return
  options[n-1]=n+') '+value
 }
 const prompt=body.slice(0,markers[0].index).trim().replace(/:\s*[-–]$/,':')
 if(!prompt)return
 return [prompt,...options].join('\n')
}

let taskReader,readerTimeout
async function showTaskText(paper,image,q,count,zoom,onChoices){
 if(image.taskBounds?.originalOnly)return
 if(image.taskBounds?.fixedChoices)onChoices=null
 const parse=raw=>{
  const n=count&&detectedChoices(raw)
  if(n&&paper.isConnected&&n!==count){onChoices?.(n);count=n}
  return readableTask(raw,q,count)
 }
 try{
  let text
  if(image.taskBounds){
   const {page,viewport,top,bottom}=image.taskBounds
   const {items}=await page.getTextContent()
   const lines=items.filter(item=>{
    if(!item.str)return false
    const y=viewport.convertToViewportPoint(item.transform[4],item.transform[5])[1]
    return y>=top&&y<=bottom
   })
   if(!image.taskBounds.scan)text=parse(lines.map(x=>x.str+(x.hasEOL?'\n':'')).join(' '))
  }
  if(!text&&paper.isConnected){
   clearTimeout(readerTimeout)
   taskReader??=tutorWorker().catch(err=>{taskReader=null;throw err})
   const worker=await taskReader
   try{
    if(!paper.isConnected)return
    let source=image
    const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height
    if(width>0&&width<1200&&height<1600){
     source=document.createElement('canvas')
     source.width=width*2;source.height=height*2
     source.getContext('2d').drawImage(image,0,0,source.width,source.height)
    }
    const {data}=await worker.recognize(source)
    if(data.confidence>=85)text=parse(data.text);else if(data.confidence>=65&&count&&detectedChoices(data.text))onChoices?.(detectedChoices(data.text))
   }finally{
    clearTimeout(readerTimeout)
    readerTimeout=setTimeout(()=>{worker.terminate();taskReader=null},30000)
   }
  }
  if(!text||!paper.isConnected)return
  const block=document.createElement('p'),toggle=document.createElement('button')
  block.className='task-text'
  block.textContent=text
  toggle.type='button'
  toggle.className='button small'
  function display(original){
   paper.replaceChildren(original?image:block)
   zoom.hidden=!original
   paper.classList.remove('zoom')
   toggle.textContent=original?'Показать текст':'Показать оригинал'
  }
  toggle.onclick=()=>display(paper.contains(block))
  paper.after(toggle)
  if(paper.classList.contains('zoom'))toggle.textContent='Показать текст';else display(false)
 }catch{
  // The original remains available if text extraction fails.
 }
}

