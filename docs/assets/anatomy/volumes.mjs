import {button,esc,icon} from './icons.mjs'

// Only the selected files go into this browser's store, never into account data.
const names=[1,2,3,4]
let current,remembered=false,loading
function storage(write){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('memora-anatomy-books',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('volumes')
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(new Error('storage blocked'))
    req.onsuccess=()=>{
      const db=req.result
      try{
        const tx=db.transaction('volumes',write?'readwrite':'readonly')
        const store=tx.objectStore('volumes')
        const request=write?write.size?store.put(write,'local'):store.clear():store.get('local')
        tx.oncomplete=()=>resolve(request.result)
        tx.onabort=()=>reject(tx.error)
      }catch(err){reject(err)}
      finally{db.close()}
    }
  })
}
async function books(){
  if(current)return current
  loading??=storage().then(files=>{
    remembered=files instanceof Map&&files.size>0
    return current=remembered?files:new Map()
  }).catch(()=>current=new Map()).finally(()=>{loading=null})
  return loading
}
function volumeNumber(file){
  const token=file.name.match(/(?:том|т[.]?|volume|vol[.]?)\s*[-_. ]*([1-4]|iv|iii|ii|i)(?![a-z\d])/i)?.[1]?.toLowerCase()
  return names.includes(+token)?+token:['','i','ii','iii','iv'].indexOf(token)
}
export async function selectVolumes(atlas,target=0,done){
  const dlg=atlas.$('bookDialog')
  const entries=new Map(await books())
  if(atlas.signal.aborted||dlg.open)return
  const controller=new AbortController(),{signal}=controller
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal})
  dlg.innerHTML=`<header class="dialogBar"><h2 id="booksTitle">Атлас Синельникова</h2>${button('cancel-books','close','Закрыть без изменений')}</header>
    <div class="books-body">
      <p>Откройте свои PDF. Файлы читаются на устройстве и не отправляются на сервер.</p>
      <button class="books-many" type="button" data-books="all">${icon('book')}Выбрать несколько томов</button>
      <input type="file" id="bookFiles" accept=".pdf,application/pdf" hidden>
      <div id="bookRows"></div>
      <p class="books-hint">Сдвиг равен числу листов перед первой печатной страницей. Если перед ней одна обложка, оставьте 1.</p>
      <label class="books-save"><input id="bookRemember" type="checkbox" ${remembered?'checked':''}>Запомнить книги в этом браузере</label>
      <div role="status" id="booksResult"></div>
      <div class="books-actions"><button type="button" data-books="cancel">Отмена</button><button type="button" data-books="apply">${done?'Открыть страницу':'Применить'}</button></div>
    </div>`
  const files=atlas.$('bookFiles'),result=atlas.$('booksResult'),save=atlas.$('bookRemember')
  const apply=dlg.querySelector('[data-books=apply]')
  const draw=()=>{
    atlas.$('bookRows').innerHTML=names.map(n=>{
      const v=entries.get(n)
      return `<div class="book-row" data-current="${n===target}">
        <button type="button" data-books="${n}" title="${v?'Заменить файл':'Выбрать файл'} · том ${n}"><b>Том ${n}</b><span>${v?esc(v.file.name):'Выбрать PDF'}</span></button>
        ${v?`<label>Сдвиг<input type="number" aria-label="Сдвиг страниц тома ${n}" min="-999" max="999" step="1" value="${v.offset}" data-volume="${n}"></label>
          <button type="button" aria-label="Отключить том ${n}" title="Отключить том" data-remove="${n}">${icon('close',17)}</button>`:''}</div>`
    }).join('')
    apply.textContent=done&&entries.has(target)?'Открыть страницу':'Применить'
  }
  on(dlg,'input',e=>{
    const n=+e.target.dataset.volume
    if(n&&entries.has(n))entries.set(n,{file:entries.get(n).file,offset:e.target.valueAsNumber})
  })
  let slot,busy=false
  on(files,'change',async()=>{
    const chosen=Array.from(files.files)
    if(!chosen.length||busy)return
    busy=apply.disabled=true
    const next=new Map()
    const missed=[]
    try{
      for(const file of chosen){
        const n=slot||volumeNumber(file)
        if(!names.includes(n)||next.has(n)||!(await file.slice(0,1024).text()).includes('%PDF-')){
          missed.push(file.name)
          continue
        }
        next.set(n,{file,offset:1})
      }
      if(signal.aborted)return
      next.forEach((v,n)=>entries.set(n,v))
      result.textContent=missed.length?'Проверьте PDF и выберите том отдельно для '+missed.join(', '):'Проверьте соответствие томов и нажмите «'+(done&&entries.has(target)?'Открыть страницу':'Применить')+'».'
      if(next.size)draw()
    }catch{result.textContent='Не удалось открыть выбранный файл. Выберите его ещё раз.'}
    finally{files.value='';busy=apply.disabled=false}
  })
  on(dlg,'click',async e=>{
    const btn=e.target.closest('button')
    if(!btn||busy)return
    const key=btn.dataset.books
    if(key==='cancel'||btn.dataset.do==='cancel-books')return dlg.close()
    if(btn.dataset.remove){
      entries.delete(+btn.dataset.remove)
      result.textContent='Книга будет отключена после подтверждения. Исходный файл сохранится.'
      draw()
      return
    }
    if(key==='all'||names.includes(+key)){
      slot=key==='all'?0:+key
      files.multiple=!slot
      files.click()
      return
    }
    if(key!=='apply')return
    const invalid=Array.from(entries.values()).some(v=>!Number.isInteger(v.offset)||Math.abs(v.offset)>999)
    if(invalid){result.textContent='Укажите целый сдвиг от −999 до 999 для каждого тома.';return}
    busy=apply.disabled=true
    try{
      const keep=save.checked&&entries.size>0
      save.disabled=true
      dlg.querySelectorAll('input[data-volume]').forEach(input=>input.disabled=true)
      if(keep||remembered){
        result.textContent='Сохраняем изменения…'
        await storage(keep?entries:new Map())
      }
      remembered=keep
      current=entries
      dlg.close()
      done?.()
    }catch{
      result.textContent=save.checked?'Браузер не смог сохранить книги. Освободите место или снимите флажок для работы в этой вкладке.':'Не удалось изменить сохранённые книги. Повторите попытку.'
    }finally{
      busy=apply.disabled=save.disabled=false
      dlg.querySelectorAll('input[data-volume]').forEach(input=>input.disabled=false)
    }
  })
  on(dlg,'cancel',e=>{if(busy)e.preventDefault()})
  on(dlg,'close',()=>{controller.abort();dlg.replaceChildren()})
  atlas.signal.addEventListener('abort',()=>{controller.abort();if(dlg.open)dlg.close()},{once:true,signal})
  draw()
  dlg.showModal()
  dlg.querySelector('[data-books="'+(target||'all')+'"]').focus({preventScroll:true})
}

export function pageReader(lifetime){
  let active
  const release=()=>{
    const entry=active
    active=null
    entry?.task?.destroy().catch(()=>{})
  }
  lifetime.addEventListener('abort',release,{once:true})
  const open=async entry=>{
    const lib=await import('../../pdf.min.mjs?v=6.5.438-legacy')
    if(entry!==active)return
    lib.GlobalWorkerOptions.workerSrc=new URL('../../pdf.worker.min.mjs?v=6.5.438-legacy',import.meta.url).href
    const data=await entry.file.arrayBuffer()
    if(entry!==active)return
    entry.task=lib.getDocument({data,wasmUrl:new URL('../../wasm/',import.meta.url).href,isEvalSupported:false})
    return entry.task.promise
  }
  return async(volume,page,signal)=>{
    const src=(await books()).get(volume)
    if(!src||lifetime.aborted||signal.aborted){if(!src)release();return}
    if(active?.file!==src.file){
      release()
      active={file:src.file}
      active.pdf=open(active)
    }
    const entry=active
    let pdf
    try{pdf=await entry.pdf}catch(err){if(active===entry)release();throw err}
    if(!pdf||signal.aborted||entry!==active)return
    const number=page+src.offset
    if(number<1||number>pdf.numPages)throw new RangeError()
    const sheet=await pdf.getPage(number)
    if(signal.aborted)return
    const unit=sheet.getViewport({scale:1})
    const scale=Math.min(1700/unit.width,2300/unit.height)
    const viewport=sheet.getViewport({scale})
    const canvas=document.createElement('canvas')
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
    const render=sheet.render({canvas,canvasContext:canvas.getContext('2d',{alpha:false}),viewport})
    const cancel=()=>render.cancel()
    signal.addEventListener('abort',cancel,{once:true})
    try{
      await render.promise
      if(signal.aborted)return
      const blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.95))
      if(!blob)throw new Error('page')
      return blob
    }finally{
      signal.removeEventListener('abort',cancel)
      sheet.cleanup()
      canvas.width=canvas.height=0
    }
  }
}
