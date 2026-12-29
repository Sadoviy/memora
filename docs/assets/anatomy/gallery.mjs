import {asset} from './icons.mjs'
import {controls} from './gallery-controls.mjs'

class AnimationMenu extends HTMLElement{
  constructor(){
    super()
    this.attachShadow({mode:'open'})
  }
  async connectedCallback(){
    this.life=new AbortController()
    const {signal}=this.life,root=this.shadowRoot
    root.innerHTML='<link rel="stylesheet" href="'+asset('gallery.css')+'"><div class="wrap"><p role="status">Открываем каталог анимаций…</p></div>'
    try{
      const answer=await fetch(asset('gallery.json'),{signal})
      if(!answer.ok)throw Error('gallery')
      const {html}=await answer.json()
      if(signal.aborted)return
      root.lastElementChild.remove()
      root.querySelector('link').insertAdjacentHTML('afterend',html)
      controls(this,root)
      this.offline(signal).catch(()=>{
        if(signal.aborted)return
        const msg=root.getElementById('download')
        if(msg)msg.textContent='Чтобы сохранить атлас, откройте страницу при подключённом интернете.'
      })
    }catch{
      if(signal.aborted)return
      const fallback=root.querySelector('.wrap')
      if(!fallback)return
      fallback.innerHTML='<p role="alert">Каталог не загрузился. Проверьте подключение к интернету.</p><button class="action" type="button">Повторить</button>'
      fallback.querySelector('button').onclick=()=>location.reload()
    }
  }
  disconnectedCallback(){
    this.life.abort()
    this.shadowRoot.querySelector('video')?.pause()
    this.removeAttribute('modal')
  }
  async offline(signal){
    if(!navigator.serviceWorker||!window.caches)return
    const root=this.shadowRoot,$=id=>root.getElementById(id)
    const reg=await navigator.serviceWorker.ready
    if(signal.aborted)return
    if(!navigator.serviceWorker.controller){
      await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true,signal}))
    }
    if(signal.aborted)return
    const response=await fetch(asset('offline.json'),{signal})
    if(!response.ok)return
    const {version,files}=await response.json()
    const name='memora-shell-'+reg.scope+'pulse-'+version
    if(signal.aborted||!await caches.has(name))return
    const cache=await caches.open(name),button=$('keep'),bar=$('transfer'),label=$('download')
    const mb=n=>(n/1e6).toFixed(1).replace('.',',')+' МБ'
    let request
    const all=Object.entries(files)
    const total=all.reduce((s,[,bytes])=>s+bytes,0)
    const missing=async()=>{
      const have=new Set((await cache.keys()).map(item=>item.url))
      return all.filter(([file])=>!have.has(asset(file)))
    }
    const show=items=>{
      if(signal.aborted)return
      $('offline').hidden=false
      bar.hidden=true
      button.disabled=!items.length
      button.textContent=items.length?'Сохранить без сети':'Атлас сохранён'
      label.textContent=items.length?'Осталось загрузить '+mb(items.reduce((s,[,bytes])=>s+bytes,0)):'Модели, анимации и видео доступны без интернета.'
    }
    signal.addEventListener('abort',()=>request?.abort(),{once:true})
    button.onclick=async()=>{
      if(request){request.abort();return}
      request=new AbortController()
      const stop=request.signal
      button.textContent='Остановить'
      let failed=false
      try{
        const items=await missing()
        let loaded=total-items.reduce((s,[,bytes])=>s+bytes,0)
        bar.hidden=false
        bar.max=total
        const status=()=>{
          bar.value=loaded
          label.textContent=mb(loaded)+' из '+mb(total)
        }
        status()
        const next=async()=>{
          while(items.length&&!stop.aborted){
            const [file,size]=items.shift()
            const response=await fetch(asset(file),{signal:stop})
            if(!response.ok)throw Error('asset')
            const bytes=await response.arrayBuffer()
            if(bytes.byteLength!==size){
              await cache.delete(asset(file))
              throw Error('size')
            }
            loaded+=size
            status()
          }
        }
        await Promise.all([next(),next(),next()])
      }catch{failed=!stop.aborted;request.abort()}
      finally{
        try{
          if(!signal.aborted){
            const left=await missing()
            show(left)
            if(left.length&&(failed||!stop.aborted))label.textContent='Сохранено частично. Проверьте сеть и свободное место, затем продолжите.'
          }
        }catch{
          button.textContent='Продолжить'
          label.textContent='Не удалось прочитать кэш браузера.'
        }finally{request=null}
      }
    }
    show(await missing())
  }
}
customElements.define('memora-animations',AnimationMenu)
