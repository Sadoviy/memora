import {button,esc,icon} from './icons.mjs'
import {pageReader,selectVolumes} from './volumes.mjs'

// A reference can contain several figures, page ranges and different volumes.
export function sourceMarkup(ref=''){
  let volume
  return esc(ref).replace(/https:\/\/[^\s]+|Т\.\s?([1-4])|(^|[\s,])с\.\s*(\d+(?:[–—,-]\s*\d+)*)/g,(text,t,prefix,pages)=>{
    if(t){volume=t;return text}
    if(!pages)return `<a href="${text}" rel="noopener noreferrer" target="_blank">Перейти к источнику ↗</a>`
    if(!volume)return text
    const list=[]
    for(const [,start,end=start] of pages.matchAll(/(\d+)(?:\s*[-–—]\s*(\d+))?/g)){
      for(let i=+start;i<=+end&&i<+start+26;i++)list.push(volume+'-'+(i+1))
    }
    if(!list.length)return text
    const label='Открыть в атласе Синельникова, том '+volume+', с. '+pages
    return `${prefix}<button type="button" class="plate-link" data-pages="${list.join(' ')}" aria-label="${label}" title="${label}">с. ${pages}</button>`
  })
}
const clamp=(a,b,c)=>Math.max(b,Math.min(a,c))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function center(points){
  const [a,b]=points.values()
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:distance(a,b)}:a
}

export function readPlate(link,atlas){
  const pages=[...new Set([...link.closest('.source').querySelectorAll('[data-pages]')].flatMap(b=>b.dataset.pages.split(' ')))]
  let i=pages.indexOf(link.dataset.pages.split(' ')[0])
  const dialog=atlas.$('reader')
  const ctrl=new AbortController(), {signal}=ctrl
  const on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal})
  const books=pageReader(signal)
  dialog.innerHTML=`<header class="reader-title">${button('plate-books','book','Управление томами PDF')}<div><h2 id="plateTitle">Атлас Синельникова</h2><p id="plateName" aria-live="polite"></p></div></header>
   <div class="reader-pages" ${pages.length<2?'hidden':''}>
    ${button('plate-prev','next','Предыдущая страница из ссылки')}<span id="plateIndex"></span>${button('plate-next','next','Следующая страница из ссылки')}
   </div>
   <div class="reader-zoom">
    ${button('plate-out','less','Уменьшить страницу')}<button data-do="plate-fit" aria-label="Вписать страницу" title="Вписать страницу"></button>${button('plate-in','more','Увеличить страницу')}
   </div>
   ${button('plate-close','close','Закрыть страницу','','autofocus')}
   <div id="plateView"><div role="status" id="plateStatus"></div><img hidden id="plateImage" draggable="false" alt=""></div>`
  const el=k=>atlas.$(k),control=k=>dialog.querySelector('[data-do="plate-'+k+'"]')
  const view=el('plateView'),img=el('plateImage'),status=el('plateStatus')
  let pending,url,x=0,y=0,zoom=1,lastTap,down
  const touches=new Map()
  const clear=()=>{
    pending?.abort()
    if(url)URL.revokeObjectURL(url)
    img.removeAttribute('src')
    url=null
    img.hidden=true
    touches.clear()
    down=lastTap=null
  }
  const draw=()=>{
    const w=view.clientWidth,h=view.clientHeight
    const fit=Math.min((w-10)/img.naturalWidth,(h-10)/img.naturalHeight)
    if(!img.naturalWidth||!img.naturalHeight||!w||!h)return
    const scale=fit*zoom
    const marginX=Math.max(0,(img.naturalWidth*scale-w)/2),marginY=Math.max(0,(img.naturalHeight*scale-h)/2)
    x=clamp(x,-marginX,marginX);y=clamp(y,-marginY,marginY)
    img.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`
    control('fit').textContent=Math.round(zoom*100)+'%'
    control('out').disabled=zoom<=1
    control('in').disabled=zoom>=6
    view.classList.toggle('magnified',zoom>1)
  }
  const resize=(factor,from={x:0,y:0},to=from)=>{
    const z=clamp(zoom*factor,1,6)
    x=to.x-(from.x-x)*z/zoom
    y=to.y-(from.y-y)*z/zoom
    zoom=z
    draw()
  }
  const show=async n=>{
    if(n<0||n>=pages.length)return
    clear()
    i=n
    pending=new AbortController()
    const {signal}=pending
    const [t,p]=pages[i].split('-')
    el('plateName').textContent=img.alt='Том '+t+' · Страница '+(Number(p)-1)
    el('plateIndex').textContent=(n+1)+' из '+pages.length
    control('prev').disabled=!n
    control('next').disabled=n===pages.length-1
    control('fit').textContent='100%'
    status.hidden=false
    status.textContent='Открываем страницу…'
    try{
      const picture=await books(+t,+p-1,signal)
      if(signal.aborted)return
      if(!picture){
        status.innerHTML=`<strong>Подключите том ${t}</strong><span>Выберите PDF на устройстве. Страница откроется здесь. Книга останется в браузере.</span>${button('plate-connect','book','Подключить тома PDF','Подключить тома PDF')}`
        return
      }
      img.src=url=URL.createObjectURL(picture)
      await img.decode()
      if(signal.aborted)return
      x=y=0;zoom=1
      status.hidden=true
      img.hidden=false
      draw()
    }catch(error){
      if(!signal.aborted)status.innerHTML=`<span>${error.name==='RangeError'?'В файле нет этой страницы. Проверьте том и сдвиг страниц.':error.name==='PasswordException'?'Файл защищён паролем. Выберите доступную для чтения копию.':'Не удалось прочитать страницу. Проверьте файл и подключение к интернету.'}</span>${button('plate-connect','book','Выбрать PDF','Выбрать PDF')}${button('plate-retry','reset','Повторить загрузку','Повторить')}`
    }
  }
  function action(key){
    if(key==='close')dialog.close()
    if(key==='next')show(i+1)
    if(key==='prev')show(i-1)
    if(key==='retry')show(i)
    if(key==='books'||key==='connect')selectVolumes(atlas,+pages[i].split('-')[0],()=>{if(dialog.open)show(i)})
    if(key==='fit')resize(1/zoom)
    if(key==='in')resize(1.5)
    if(key==='out')resize(1/1.5)
  }
  on(dialog,'click',e=>{
    if(e.target===dialog){
      const b=dialog.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
    }
    const key=e.target.closest('button')?.dataset.do
    if(key?.startsWith('plate-'))action(key.slice(6))
  })
  on(document,'keydown',e=>{
    if(!dialog.open||el('bookDialog').open||e.ctrlKey||e.altKey||e.metaKey)return
    // At either end the newly disabled paging button loses focus in Chromium.
    if(zoom>1&&/^Arrow/.test(e.key)&&(e.shiftKey||pages.length===1||/Up|Down/.test(e.key))){
      e.preventDefault();e.stopPropagation()
      x+=e.key==='ArrowLeft'?72:e.key==='ArrowRight'?-72:0
      y+=e.key==='ArrowUp'?72:e.key==='ArrowDown'?-72:0
      draw()
      return
    }
    const key={ArrowLeft:'prev',ArrowRight:'next','+':'in','=':'in','-':'out','0':'fit'}[e.key]
    if(key){e.preventDefault();e.stopPropagation();action(key)}
  },{capture:true})
  const pos=e=>{
    const r=view.getBoundingClientRect()
    return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
  }
  on(view,'wheel',e=>{
    e.preventDefault()
    resize(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-240,240)*.002),pos(e))
  },{passive:false})
  on(view,'pointerdown',e=>{
    if(e.button||img.hidden||touches.size>=2)return
    view.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,pos(e))
    down=touches.size===1?pos(e):null
    if(!down)lastTap=null
  })
  on(view,'pointermove',e=>{
    if(!touches.has(e.pointerId))return
    const prev=center(touches)
    touches.set(e.pointerId,pos(e))
    const next=center(touches)
    if(down&&distance(down,next)>5)down=null
    resize(prev.d>2?next.d/prev.d:1,prev,next)
  })
  const lift=e=>{
    if(!touches.delete(e.pointerId))return
    if(down&&e.type==='pointerup'){
      const point=pos(e),t=performance.now()
      if(e.pointerType==='mouse'||lastTap&&t-lastTap.t<330&&distance(lastTap,point)<25){
        resize(zoom>1?1/zoom:2.4,point)
        lastTap=null
      }else lastTap={...point,t}
    }
    down=null
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(view,name,lift)
  const ro=new ResizeObserver(draw)
  ro.observe(view)
  on(dialog,'close',()=>ctrl.abort())
  const close=()=>ctrl.abort()
  atlas.signal.addEventListener('abort',close,{once:true})
  signal.addEventListener('abort',()=>{
    atlas.signal.removeEventListener('abort',close)
    ro.disconnect()
    clear()
    dialog.replaceChildren()
  },{once:true})
  dialog.showModal()
  show(i)
}
