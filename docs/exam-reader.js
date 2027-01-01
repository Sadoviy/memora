// Coordinates are fractions of the rotated PDF page in ten-thousandths.
// Keep the original document and student annotations in this browser.
function examVariant(id,v){
 if(examSplit.includes(id))return (v>5?'ЦТ':'ЦЭ/ЦТ')+' · Вариант '+((v-1)%5+1)
 const n=examLayouts[id]?.label??(examScans[id]?.[2].length===1?0:undefined)
 return n===0?'Без номера':'Вариант '+(n||v)
}
function examIndex(id){
 const layout=examLayouts[id]
 const variants=layout.tasks.map((items,v)=>items.map(([q,a,choices,clips,keyPage],i)=>{
  const task={q,a,choice:!!choices,choices,p:clips[0][0],exam:[v,i]}
  if(choices&&(/^[1-5]{2,5}$/.test(a)||layout.multi&&q.startsWith('А')))task.multi=true
  if(keyPage)task.keyPage=keyPage
  return task
 }))
 return {variants,known:true,parser:5,manualKeys:variants.some(group=>group.some(t=>!t.a))}
}
function examNotice(i,grid){
 const items=grid.variants[i]
 if(grid.pages)return 'Выбери страницы. Ответы проверяешь самостоятельно.'
 if(grid.scan){
  let note='Страницы варианта можно листать во время решения.'
  if(items.some(t=>!t.a))note+=' Задания без ключа проверяются самостоятельно.'
  if(items[0].q!=='А1')note='В этом скане вариант начинается с '+items[0].q+'. '+note
  else if(items.length<Math.max(...grid.variants.map(v=>v.length)))note='В этом варианте пропущены страницы. Доступны только задания из файла. '+note
  return note
 }
 if(grid.manualKeys)return 'Для заданий без ключа доступна самопроверка.'
 return grid.known?'В части А выбери ответ. В части В введи ответ как в бланке.':'Номера распознаны по скану. Сверяй их со страницей. Для неполных ключей доступна самопроверка.'
}
function examPages(count){
 return {variants:[Array.from({length:count},(_,i)=>({q:'Стр. '+(i+1),p:i+1,a:'',wholePage:true}))],parser:5,manualKeys:true,pages:true}
}
async function examScreenshot(pdf,id,task){
 const clips=task.wholePage?[[task.p,0,0,10000,10000]]:examLayouts[id].tasks[task.exam[0]][task.exam[1]][3]
 const parts=[]
 for(const [p,l,t,r,b,...mask] of clips){
  const page=await pdf.getPage(p)
  const {width,height}=page.getViewport({scale:1})
  const w=(r-l)*width/10000,h=(b-t)*height/10000
  // Scale a narrow answer column independently of a full-width reading passage.
  const scale=Math.min(4.5,1240/w,2350/h)
  parts.push({page,l,t,mask,w:w*scale,h:h*scale,scale})
 }
 const margin=10,height=parts.reduce((sum,c)=>sum+c.h,0)
 const factor=Math.min(1,(6700-(parts.length+1)*margin)/height)
 const canvas=document.createElement('canvas')
 canvas.width=2*margin+Math.ceil(Math.max(...parts.map(c=>c.w))*factor)
 canvas.height=margin+parts.reduce((y,c)=>y+Math.ceil(c.h*factor)+margin,0)
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','Задание '+task.q+' из PDF')
 canvas.taskBounds={originalOnly:true}
 canvas.className='exam-original'
 canvas.style.setProperty('--exam-width',Math.max(390,Math.round(canvas.width*.49))+'px')
 canvas.style.setProperty('--exam-zoom',Math.max(850,canvas.width)+'px')
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 let y=margin
 const clip=document.createElement('canvas')
 try{
  for(const {page,l,t,mask,w,h,scale} of parts){
   clip.width=Math.ceil(w*factor);clip.height=Math.ceil(h*factor)
   const draw=clip.getContext('2d'),viewport=page.getViewport({scale:scale*factor})
   const dx=viewport.width/10000,dy=viewport.height/10000
   await page.render({canvasContext:draw,viewport,transform:[1,0,0,1,-l*dx,-t*dy],intent:'print'}).promise
   if(mask.length){
    const [x0,y0,x1,y1]=mask
    draw.fillStyle='white'
    draw.fillRect((x0-l)*dx,(y0-t)*dy,(x1-x0)*dx,(y1-y0)*dy)
   }
   ctx.drawImage(clip,Math.floor((canvas.width-clip.width)/2),y)
   y+=clip.height+margin
  }
 }finally{clip.width=clip.height=0}
 return canvas
}
function examPick(value,id){
 return value.includes(id)?value.replace(id,''):[...value,id].sort().join('')
}
async function deleteExamNotes(owner,tasks){
 const ids=tasks.map(t=>t.inkId).filter(Boolean)
 if(!ids.length)return
 const db=await openBookDB(owner)
 try{await bookWrite(db,pdf=>ids.forEach(id=>pdf.delete(['ink',id])))}finally{db.close()}
}
function hasExam(id){return !!(examLayouts[id]||examScans[id])}
function localIndex(id,previous){
 if(examLayouts[id])return examIndex(id)
 if(!examScans[id])return indexedBook(id)
 const [choices,countA,editions,multi]=examScans[id]
 const variants=editions.map(([key,pages,answers,gaps],v)=>{
  const prior=previous?.variants?.length===editions.length?previous.variants[v]:null
  const items=[]
  let n=0
  for(const [p,end] of pages){
   while(n<end){
    n++
    if(gaps?.some(([lo,hi])=>lo<=n&&n<=hi))continue
    const choice=n<=countA,q=choice?'А'+n:'В'+(n-countA)
    const item={p,q,a:answers?.[n-1]||'',choice,choices:choice?choices:0,wholePage:true}
    if(!answers&&prior&&key){
     const old=prior.find(t=>t.q===q&&t.keyPage===key&&t.p===p)
     if(old?.a)item.a=old.a
    }
    if(key)item.keyPage=key
    if(choice&&multi&&(!item.a||item.a.length>1))item.multi=true
    items.push(item)
   }
  }
  return items
 })
 return {variants,known:true,parser:5,manualKeys:variants.some(v=>v.some(t=>!t.a)),scan:true}
}
function examPageButtons(paper,pdf,group,item){
 const pages=[...new Set(group.map(t=>t.p))]
 let pos=pages.indexOf(item.p)
 const bar=document.createElement('div')
 bar.className='toolbar'
 bar.innerHTML='<button type="button" class="button small">← Страница</button><small role="status"></small><button type="button" class="button small">Страница →</button>'
 const [prev,label,next]=bar.children
 function sync(){
  label.textContent=pages[pos]+' / '+pdf.numPages
  prev.disabled=pos<=0
  next.disabled=pos>=pages.length-1
 }
 async function move(delta){
  const n=pos+delta
  prev.disabled=next.disabled=true
  try{
   const image=await examScreenshot(pdf,null,{wholePage:true,p:pages[n],q:item.q})
   pos=n
   paper.replaceChildren(image)
  }catch{if(paper.isConnected)toast('Не удалось открыть страницу')}
  finally{sync()}
 }
 prev.onclick=()=>move(-1)
 next.onclick=()=>move(1)
 sync()
 paper.before(bar)
}
