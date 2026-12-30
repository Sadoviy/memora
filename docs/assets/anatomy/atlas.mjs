import {asset,button,esc,icon} from './icons.mjs'
import {shell,infoMarkup,regionRow} from './ui.mjs'
import {Stage,boxView,clamp,home,movable} from './stage.mjs'
import {layers,modes,views,regions,makeCatalog,norm,containsWord,regionView,framePart,skullView,skullGroups,sideTitle,cover} from './library.mjs'
import {partColor} from './geometry.mjs'
import {surfaceLesson,SkinSection} from './skin.mjs'
import {Pins} from './pins.mjs'
import {Comparison,mutedLayers} from './comparison.mjs'
import {readPlate,sourceMarkup} from './plates.mjs'
import {selectVolumes} from './volumes.mjs'
import {Routes} from './routes.mjs'
import {plateGroups,otherSets} from './specimens.mjs'

const popupNames=['regionMenu','viewMenu','layerMenu']
const sampleOne=(root,name)=>root.querySelector('[data-do="'+name+'"]')
const searchWords=s=>norm(s).split(' ').filter(Boolean)
const sideBadge=p=>p.side?`<span class="side-badge" title="${sideTitle(p.side)}">${p.side==='l'?'Л':'П'}</span>`:''
const topicTitle=(item,key)=>key==='nerve'?'Иннервация':item.artery?.relation==='nearby'?'Сосудистый ориентир':'Кровоснабжение'
function topicHit(item,query){
  if(!query||item.layer!=='muscle')return
  const words=searchWords(query).filter(w=>!/^(лев|прав)(ая|ый|ое|ой|ую|ые|о)$/.test(w))
  if(!words.some(w=>w.length>=3&&!containsWord(item.search,w)))return
  for(const key of ['nerve','artery']){
    const ref=item[key]
    if(!ref)continue
    const title=norm(ref.ru+' '+ref.la)
    if(words.every(w=>containsWord(title,w)))return key
  }
}
function tissueInfo(item,key,open=false){
  const data=item[key]
  if(!data)return ''
  return `<details class="tissue-info" data-info="${key}" ${open?'open':''}>
    <summary>${topicTitle(item,key)}${icon('down',15)}</summary>
    <b>${esc(data.ru)}</b><i lang="la">${esc(data.la)}</i>
    <p>${esc(data.note)}</p><div class="source">${sourceMarkup(data.ref)}</div>
  </details>`
}
function matches(query,items){
  const words=searchWords(query)
  if(!words.length)return []
  const left=words.some(w=>/^лев(ая|ый|ое|ой|ую|ые|о)$/.test(w)),right=words.some(w=>/^прав(ая|ый|ое|ой|ую|ые|о)$/.test(w))
  const terms=words.filter(w=>!/^((лев|прав)(ая|ый|ое|ой|ую|ые|о))$/.test(w))
  const phrase=terms.join(' ')
  const hits=[]
  for(const p of items){
    const side=p.side||(/^Left /.test(p.key)?'l':/^Right /.test(p.key)?'r':'')
    if((left&&side!=='l')||(right&&side!=='r')||(!right&&!left&&p.side==='r'&&p.pair&&p.id!==p.pair))continue
    if(!terms.every(w=>containsWord(p.search,w))&&!topicHit(p,query))continue
    const a=norm(p.ru),b=norm(p.la)
    const score=a===phrase||b===phrase?0:a.startsWith(phrase)||b.startsWith(phrase)?1:a.includes(phrase)||b.includes(phrase)?2:terms.every(w=>(a+' '+b).includes(w))?3:4
    hits.push({p,score})
  }
  hits.sort((a,b)=>a.score-b.score||a.p.ru.length-b.p.ru.length||a.p.ru.localeCompare(b.p.ru,'ru'))
  return hits.map(x=>x.p)
}
function groupBox(parts) {
  return [0,1,2,3,4,5].map(i=>Math[i<3?'min':'max'](...parts.map(p=>p.box[i])))
}
const sortParts=(a,b)=>a.ru.localeCompare(b.ru,'ru',{numeric:true})
// A direct link can finish loading the model before Memora's worker controls
// the first tab. Replay only those local GETs through its normal asset cache.
function completeFirstVisit(signal){
  const sw=navigator.serviceWorker
  if(!sw)return
  const base=new URL('./',import.meta.url).href
  const files=new Set(performance.getEntriesByType('resource')
    .filter(r=>r.name.startsWith(base)&&!/\.(?:mp4|html)$/.test(r.name)&&!r.workerStart).map(r=>r.name))
  if(!files.size)return
  const fill=()=>{
    if(!sw.controller||signal.aborted)return
    for(const url of files)fetch(url,{signal}).then(r=>r.arrayBuffer()).catch(()=>{})
  }
  if(sw.controller)fill()
  else sw.addEventListener('controllerchange',fill,{once:true,signal})
}
class AnatomyAtlas extends HTMLElement {
  connectedCallback(){
    if(!this.shadowRoot)this.attachShadow({mode:'open'})
    this.root=this.shadowRoot
    this.root.innerHTML=shell()
    this.$=s=>this.root.getElementById(s)
    this.btn=k=>sampleOne(this.root,k)
    this.life=new AbortController()
    this.signal=this.life.signal
    this.layer='bone';this.shown=new Set(layers.bone.visible)
    this.skinMix={alpha:.3}
    this.group='all';this.mode='all'
    this.selected=null;this.isolated=null;this.skull=false;this.painted=false;this.marked=true
    this.view=0;this.hiddenParts=new Set();this.expanded=false
    this.compare=new Comparison(this)
    this.routes=new Routes(this)
    this.setup()
    this.boot(this.signal)
  }
  finishLaunch(){
    if(this.inert)this.dispatchEvent(new Event('atlas-loaded'))
  }
  async boot(signal){
    try{
      const response=await fetch(asset('catalog.json'),{signal})
      if(!response.ok)throw Error('Не удалось прочитать указатель')
      const data=await response.json()
      if(signal.aborted)return
      this.data=makeCatalog(data)
      this.pins=new Pins(this)
      this.renderIndex()
      this.update()
      this.stage=new Stage(this.$('model'),this.$('veil'),this.data.parts,signal,{
        bounds:(w,h)=>this.frameBounds(w,h),
        beforeView:()=>this.routes.motion?.model?.alignComparison?.(),
        needsPins:()=>!this.routes.active&&(this.marked||!!this.selected),
        frame:moving=>this.routes.active?this.routes.frame():this.pins.frame(moving),
        tap:(x,y)=>this.routes.tap(x,y),
        pins:points=>this.pins.layout(points),
        markers:this.$('pins'),
        marker:id=>this.pins.activate(id),
        lockCenter:()=>this.routes.active&&this.routes.trail?.following,
        manual:kind=>{if(this.routes.active)this.routes.manual(kind);else{this.beforeTap=null;this.setAngle(-1)}},
        select:(hit,focus)=>{
          if(hit){
            const p=this.data.lookup.get(hit.id)
            if(!p)return
            const t=this.skull?this.data.sk.find(q=>q.tag===p.skull)||p:p
            this.choose(t,focus,hit.at)
          }else if(!focus)this.dismiss()
        },
        reset:()=>this.fit(),
        loading:on=>{
          this.$('loading').hidden=!on
          if(!on&&!this.routes.motion)this.finishLaunch()
          if(!on)this.$('stage').classList.remove('no-layer')
        },
        detail:()=>{
          const atlas=this.$('atlas')
          if(!atlas.dataset.ready)completeFirstVisit(signal)
          atlas.dataset.ready='true'
        },
        error:(e,preview)=>this.failure(e,preview)
      })
      const params=new URLSearchParams(location.search),animation=params.get('view')
      if(animation==='heart'){
        this.choose(this.data.lookup.get('set-heart'))
        this.routes.open(this.$('openBeat'))
      }else if(animation==='muscle'){
        const part=this.data.lookup.get(Number(params.get('part')))
        this.choose(this.routes.muscleFor(part)||this.data.lookup.get(1203),true)
        this.routes.open(this.$('playMuscle'),undefined,params.get('compare')==='1'?'compare':undefined)
      }else if(animation==='muscles'||animation==='sarcomere'){
        this.routes.open(this.btn('routes'),'motion',animation)
      }else if(['blood','impulse','motor','motion','breath'].includes(animation)){
        this.routes.open(this.btn('routes'),animation)
      }else if(['blood-close','impulse-close','motor-close'].includes(animation)){
        this.routes.open(this.btn('routes'),animation.split('-')[0],'follow')
      }else if(['artery','vein','fork','vessel','bed','systemic','alveolar'].includes(animation)){
        this.routes.open(this.btn('routes'),'blood',animation)
      }else if(['fascicle','conduction','receptor','axon','node','synapse','vision','hearing','balance','smell','taste'].includes(animation)){
        this.routes.open(this.btn('routes'),'impulse',animation)
      }else this.styleScene()
    }catch(error){if(!signal.aborted)this.failure(error)}
  }
  disconnectedCallback(){
    this.life?.abort()
    this.routes?.dispose()
    this.section?.dispose()
    this.section=null
    this.watch?.disconnect()
    this.stage?.dispose()
    this.stage=null
    this.data=null
    this.pins=null
    this.removeAttribute('expanded')
  }
  failure(error,preview=false){
    this.finishLaunch()
    this.$('loading').hidden=true
    const box=this.$('failure')
    box.hidden=false
    this.$('stage').classList.toggle('no-layer',!preview)
    console.warn('Анатомический атлас',error)
    const title=preview?'Доступна упрощённая модель':this.stage?'Слой не загрузился':this.data?'3D-графика недоступна':'Не удалось открыть атлас'
    const text=preview?'Вращение и метки работают. Подробную модель можно загрузить повторно.':this.stage||!this.data?'Проверь подключение к интернету и повтори загрузку.':'Проверь настройки 3D-графики в браузере. Названия и пояснения можно читать через поиск.'
    const back=preview?button('keep-preview','','Оставить упрощённую модель','Продолжить'):this.stage&&this.layer!=='bone'?button('reset-bones','','Вернуться к скелету','К скелету'):this.data?button('read-only','','Перейти к указателю','К пояснениям'):''
    box.innerHTML=`<strong>${title}</strong><span>${text}</span><div>${button('retry','reset','Повторить загрузку','Повторить')}${back}</div>`
  }
  setup(){
    const $=this.$,root=this.root
    const on=(target,name,fn,opts={})=>target.addEventListener(name,fn,{...opts,signal:this.signal})
    // The canvas handles its taps on pointerup. Android WebView may dispatch
    // the following click to a *new* card button now under the same finger.
    let modelTap=false
    on(root,'click',e=>{
      if(modelTap&&e.detail){
        modelTap=false
        e.preventDefault();e.stopPropagation()
        return
      }
      this.click(e)
    },{capture:true})
    on(root,'pointerdown',e=>{
      modelTap=e.target===$('model')||e.target===$('cutModel')||!!e.target.closest('[data-marker]')
      if(!e.target.closest('.popup,[aria-controls],#pins'))this.popup()
    })
    on($('query'),'input',()=>{this.renderIndex();$('records').scrollTop=0})
    on($('planes'),'change',()=>{
      this.showPlane($('planes').selectedIndex)
    })
    on($('depth'),'input',()=>{
      if(this.stage?.section){
        this.stage.section.ratio=$('depth').valueAsNumber/100
        this.stage.request()
      }
    })
    on($('skinAmount'),'input',()=>{
      const percent=$('skinAmount').valueAsNumber
      this.skinMix.alpha=percent/100
      $('skinValue').value=percent+'%'
      this.stage?.request()
    })
    let adjustingSkin=false
    on($('skinAmount'),'pointerdown',()=>{
      if(this.stage)adjustingSkin=this.stage.sliding=true
    })
    const finishSkin=()=>{
      if(!this.stage||!adjustingSkin)return
      adjustingSkin=false
      this.stage.sliding=false
      this.stage.request()
    }
    for(const ev of ['pointerup','pointercancel','blur'])on(window,ev,finishSkin,{capture:true})
    on($('card'),'scroll',()=>{
      const card=$('card')
      card.classList.toggle('reading',card.scrollTop>42)
    },{passive:true})
    on($('card'),'toggle',event=>{
      const section=event.target
      if(section.open&&section.hasAttribute('data-info'))this.showInfo(section)
    },{capture:true})
    on($('query'),'keydown',e=>{
      if(e.key==='Enter'||e.key==='ArrowDown'){
        e.preventDefault()
        const first=$('records').querySelector('[data-id],[data-area]')
        if(e.key==='Enter')first?.click()
        else first?.focus()
      }
    })
    on(document,'keydown',e=>{
      if(!this.isConnected||e.defaultPrevented||document.querySelector('#modal[open],#siteTourLayer:not([hidden])')||$('dialog').open||$('reader').open||$('bookDialog').open)return
      if(this.routes.active)return this.routes.key(e)
      if(e.key==='Escape'){
        if(popupNames.some(id=>!$(id).hidden))this.popup()
        else if($('query').value&&root.activeElement===$('query'))this.clear()
        else if(this.panel)this.togglePanel(false)
        else if(this.stage?.section)this.cut(false)
        else if(this.isolated)this.leaveIsolation()
        else if(this.selected)this.dismiss()
        else if(this.compare.active)this.compare.exit()
        else if(this.hasAttribute('expanded'))this.toggleFullscreen()
        else if(this.group!=='all')this.openArea('all')
        else return
        e.preventDefault()
      }else if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&root.activeElement!==$('query')&&!e.target.closest('input,textarea')){
        e.preventDefault();this.togglePanel(true,true)
      }
    })
    on($('dialog'),'click',e=>{
      if(e.target!==$('dialog'))return
      const r=e.target.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
    })
    on($('dialog'),'close',()=>{
      this.section?.dispose()
      this.section=null
      $('dialog').replaceChildren()
    })
    on(window,'memora-look',()=>this.stage?.request())
    this.watch=new ResizeObserver(entries=>{
      const a=$('atlas'),w=this.clientWidth,h=this.clientHeight
      this.compact=w<922||h<460
      this.phone=w<660&&(h>450||w<500||h>=w)
      this.short=h<=450&&!this.phone
      a.classList.toggle('compact',this.compact)
      a.classList.toggle('phone',this.phone)
      a.classList.toggle('short',this.short)
      if(!this.compact&&this.panel)this.togglePanel(false)
      $('panel').inert=this.compact&&!this.panel
      this.stage?.layout()
      // Desktop captions can grow without changing the camera bounds.
      // Use the existing visibility map to move the card and its leader together.
      if(!this.routes.active&&!this.phone&&this.selected&&this.stage?.fresh&&entries.some(e=>e.target===$('card'))){
        this.pins.layout(this.stage.positions())
      }
    })
    this.watch.observe(this)
    this.watch.observe($('card'))
    this.watch.observe($('dock'))
    this.watch.observe($('player'))
    this.swipe($('card'))
    this.swipe($('panel'))
  }
  swipe(box){
    let drag
    const on=(name,fn)=>box.addEventListener(name,fn,{signal:this.signal})
    on('pointerdown',e=>{
      if(!e.target.closest('.grabber,.card-kicker,.panel-title')||e.target.closest('button'))return
      if(!this.compact||box===this.$('card')&&!this.phone)return
      const left=box===this.$('panel')&&!this.phone
      box.getAnimations().forEach(a=>a.cancel())
      drag={x:e.clientX,y:e.clientY,last:performance.now(),delta:0,velocity:0,left}
      box.setPointerCapture(e.pointerId)
    })
    const tr=(d,px)=>d.left?'translateX('+(-px)+'px)':'translateY('+px+'px)'
    on('pointermove',e=>{
      if(!drag)return
      const next=Math.max(0,drag.left?drag.x-e.clientX:e.clientY-drag.y),t=performance.now()
      drag.velocity=(next-drag.delta)/Math.max(1,t-drag.last)
      drag.last=t;drag.delta=next
      box.style.transform=tr(drag,next)
    })
    const up=e=>{
      if(!drag)return
      const d=drag;drag=null
      const length=d.left?box.offsetWidth:box.offsetHeight
      const hide=e.type!=='pointercancel'&&(d.delta>length*.42||d.velocity>.55&&d.delta>12)
      const done=()=>{
        box.style.removeProperty('transform')
        if(hide)box===this.$('panel')?this.togglePanel(false):this.dismiss()
      }
      if(!movable())return done()
      const a=box.animate([{transform:tr(d,d.delta)},{transform:tr(d,hide?length+28:0)}],{duration:hide?155:205,easing:'cubic-bezier(.23,1,.32,1)'})
      a.onfinish=done
    }
    on('pointerup',up);on('pointercancel',up)
  }
  frameBounds(w,h){
    if(this.routes.active)return this.routes.bounds(w,h)
    const $=this.$,card=$('card'),dock=$('dock')
    const visible=!card.hidden
    const visibleDock=dock.offsetHeight>0
    const phone=this.phone,short=this.short
    const side=short?14:phone?13:24
    let l=side,r=side
    let t=short?36:phone?55:60
    let b=visibleDock?(short?12:dock.offsetHeight+(phone?18:39)):16
    if(this.skull&&!this.isolated||this.compare.active||!$('skinBar').hidden||!$('sectionBar').hidden)t+=short?10:43
    if(visible){
      if(phone)b=card.offsetHeight+18
      else if(this.compact||w<960)l+=Math.min(w*.42,card.offsetWidth)+4
    }
    if(short){r+=98;b=visible&&innerWidth>=555?48:8}
    if(phone&&!visible)b+=41
    if(this.compact&&!phone&&!short)r=32
    if(this.compare.active&&!visible)l=r
    return [l,t,r,b]
  }
  setAngle(index){
    this.view=index
    this.$('angle').textContent=index<0?'Ракурс':views[index][0]
    for(const b of this.$('viewMenu').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.view===index))
  }
  togglePanel(open,search=false){
    const a=this.$('atlas')
    this.panel=open&&this.compact
    a.classList.toggle('panel-open',this.panel)
    this.$('shade').hidden=!this.panel
    this.$('panel').inert=this.compact&&!open
    this.$('stage').inert=this.panel
    if(search)this.$('query').focus({preventScroll:true})
    else if(this.panel)this.btn('close-panel').focus({preventScroll:true})
    else if(this.compact&&this.$('panel').contains(this.root.activeElement))this.btn('panel').focus({preventScroll:true})
  }
  toggleFullscreen(){
    const open=this.toggleAttribute('expanded')
    this.btn('expand').innerHTML=icon(open?'shrink':'expand')
    this.btn('expand').setAttribute('aria-pressed',String(open))
    this.btn('expand').title=open?'Выйти из полноэкранного режима':'Развернуть атлас'
    this.btn('expand').setAttribute('aria-label',this.btn('expand').title)
    this.stage?.layout()
  }
  popup(name){
    for(const id of popupNames){
      const pop=this.$(id),open=id===name&&pop.hidden
      pop.hidden=!open
      this.root.querySelector('[aria-controls="'+id+'"]')?.setAttribute('aria-expanded',String(open))
    }
  }
  click(e){
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    const d=b.dataset,act=d.do
    if(act==='animation-menu')return this.dispatchEvent(new Event('animation-menu'))
    if(act==='volumes')return selectVolumes(this)
    if(b.closest('#bookDialog'))return
    if(d.pages)return readPlate(b,this)
    if(b.closest('#reader'))return
    if(d.route)return this.routes.action(d.route,b)
    if(act==='routes'&&this.stage)return this.routes.open(b)
    if(act==='retry'&&this.routes.active)return this.routes.style()
    if(act==='reset-bones'&&this.routes.active)this.routes.exit()
    if(act==='retry')return this.stage?this.styleScene():location.reload()
    if(act==='reset-bones')return this.preset('bone')
    if(act==='keep-preview'||act==='read-only'){
      this.$('failure').hidden=true
      if(act==='read-only')this.togglePanel(true,true)
      return
    }
    if(act==='close-dialog'){this.$('dialog').close();return}
    if(act==='help'||act==='skin-detail')return this.openDialog(act)
    if(d.cut)return this.section?.action(d.cut)
    if(d.skinInfo!==undefined)return this.showCut(+d.skinInfo)
    if(!this.data)return
    if(act==='view-menu'||act==='region-menu'||act==='layers'){
      this.popup(act==='view-menu'?'viewMenu':act==='region-menu'?'regionMenu':'layerMenu');return
    }
    if(!b.closest('#layerMenu'))this.popup()
    if(d.area!==undefined)return this.openArea(d.area)
    if(act==='compare'){this.popup();return this.compare.start()}
    if(act==='end-compare')return this.compare.exit()
    if(act==='swap')return this.compare.swap()
    if(d.side)return this.compare.setSide(d.side)
    if(d.layer!==undefined)return this.compare.active?this.compare.choose(d.layer):this.preset(d.layer)
    if(d.layerCheck!==undefined){
      if(this.compare.active){this.popup();return this.compare.choose(d.layerCheck)}
      return this.toggleLayer(d.layerCheck)
    }
    if(d.view!==undefined)return this.angle(+d.view)
    if(d.mode!==undefined)return this.skullMode(d.mode)
    if(d.study!==undefined)return this.study(d.study)
    if(d.id!==undefined){
      const item=this.data.lookup.get(/^\d+$/.test(d.id)?+d.id:d.id)
      if(item)this.choose(item,true)
      if(d.territory&&item?.planes){
        const idx=item.planes.findIndex(([,,zone])=>zone===d.territory)
        if(idx!==-1)this.showPlane(idx)
      }
      return
    }
    if(d.list!==undefined){
      this.listAll=d.list==='all'
      this.renderIndex();this.$('records').scrollTop=0
      return
    }
    if(d.marker!==undefined)return this.pins.activate(d.marker)
    if(act==='panel')return this.togglePanel(true)
    if(act==='close-panel')return this.togglePanel(false)
    if(act==='expand')return this.toggleFullscreen()
    if(act==='clear')return this.clear()
    if(act==='back')return this.back()
    if(act==='skull')return this.openArea('head',true)
    if(act==='anatomy-head')return this.openArea('head',false)
    if(act==='dismiss')return this.dismiss()
    if(act==='explain')return this.explain(!this.expanded)
    if(act==='isolate')return this.isolate()
    if(act==='together')return this.isolate(false,true)
    if(act==='return')return this.leaveIsolation()
    if(act==='hide')return this.hideSelected()
    if(act==='section')return this.cut(!this.stage?.section)
    if(act==='cover'){
      this.covers=!this.covers
      this.renderIndex();this.styleScene(true);return
    }
    if(act==='detail-zoom'&&this.selected?.landmark){
      const {view,at,span}=this.selected
      const base=this.itemFrame()
      const size=Math.max(9,Math.min(Math.max(base.w,base.h)*.42,span?span*2.35:67))
      this.stage?.go({az:view[0],el:view[1],c:at,w:size,h:size,zoom:1})
      return
    }
    if(act==='unhide'){this.hiddenParts.clear();this.update();this.styleScene(true);return}
    if(act==='skin-off')return this.toggleLayer('skin')
    if(act==='focus'&&this.selected)return this.choose(this.selected,true)
    if(act==='restore'){this.popup();return this.preset(this.layer)}
    if(act==='fit')return this.fit()
    if(act==='palette'){this.painted=!this.painted;this.update();this.styleScene(true);this.renderIndex();return}
    if(act==='pins'){this.marked=!this.marked;this.update();this.pins.clear();this.stage?.request();return}
    if(act==='pan'&&this.stage){
      this.stage.panMode=!this.stage.panMode
      b.setAttribute('aria-pressed',String(this.stage.panMode))
      this.$('model').classList.toggle('pan',this.stage.panMode)
      return
    }
    if(act==='plus'||act==='minus'){
      this.beforeTap=null
      this.stage?.magnify(act==='plus'?1.32:1/1.32)
    }
  }

  clear(){
    this.$('query').value=''
    this.renderIndex()
    this.$('records').scrollTop=0
    this.$('query').focus({preventScroll:true})
  }
  back(){
    if(this.$('query').value){this.clear();return}
    if(this.isolated){this.leaveIsolation();return}
    this.openArea('all')
  }
  row(item,query=false){
    if(item.collection)return `<button class="term set-row" data-id="${item.id}">${icon('layers',16)}<span class="term-body"><b>${esc(item.ru)}</b><i lang="la">${esc(item.la)}</i></span><span class="count">${item.members.length}</span>${icon('next',14)}</button>`
    const paired=(!this.isolated||query)&&(item.name?this.data.keys.get(item.name).length===2:item.landmark&&!item.site&&this.counterpart(item))
    const l=layers[item.layer],curr=this.selected?.id===item.id
    const listed=item.skullItem&&!item.members.length||item.landmark||item.cut!==undefined
    const dot=listed?icon('locator',15):`<i class="swatch" style="--swatch:#${partColor(item,this.painted)}"></i>`
    const context=item.cut!==undefined?'Разрез кожи':item.landmark?this.data.lookup.get(item.parent)?.ru:item.skullItem?item.category:item.specimen?this.data.lookup.get('set-'+item.specimen)?.ru:l.sub
    const label=item.site&&!query&&item.source===(this.isolated?.sourceId||this.isolated?.id)?this.data.lookup.get(item.parent):item
    const topic=query?topicHit(item,this.$('query').value):null
    const caption=item.site?item.kindTitle+item.number+(query?' · '+context:''):topic?topicTitle(item,topic)+' · '+item[topic].ru:query?context:''
    return `<button class="term" data-id="${item.id}" ${topic?'data-topic="'+topic+'"':''} aria-current="${curr}" title="${esc(label.la)}">
      ${dot}<span class="term-body"><b>${esc(label.ru)}</b><i lang="la">${esc(label.la)}</i>${caption?'<small>'+esc(caption)+'</small>':''}</span>
      ${paired&&item.side==='l'&&!/лев|прав/.test(norm(this.$('query').value))?'<span class="pair-badge">Л / П</span>':sideBadge(item)}</button>`
  }
  renderIndex(){
    if(!this.data)return
    const $=this.$,query=$('query').value.trim(),container=$('records')
    const {sk,unique,parts,landmarksByParent}=this.data
    const head=$('browserTitle')
    const back=button('back','back','Назад к списку областей')
    const body=regions[this.group][0]
    const isolate=this.isolated
    const subset=unique.filter(p=>p.layer===this.layer)
    const sets=this.data.collections.filter(p=>p.layer===this.layer||p.collection==='blood'&&this.layer==='vein'||p.collection==='little'&&this.layer==='artery'||p.collection==='brain'&&this.layer==='nerve'||['artery','vein'].includes(this.layer)&&['lung-trees','hepatic','renal-trees','kidneys'].includes(p.collection))
    const section=[isolate?.id||'',this.group,this.layer,this.skull,!!query].join('/')
    const previousOpen=new Set(this.indexSection===section?[...container.querySelectorAll('details[open]')].map(n=>n.dataset.category):[])
    this.indexSection=section
    const previousScroll=container.scrollTop
    this.btn('clear').hidden=!query
    $('searchbar').querySelector('kbd').hidden=!!query
    if(query){
      const bySite=/\b(origo|insertio)\b|начало|прикреплен|место связ|связь с /.test(norm(query))
      const hits=matches(query,bySite?[...this.data.searchable,...this.data.sites]:this.data.searchable)
      head.innerHTML=`<div class="listline"><b>Результаты поиска</b><span>${hits.length}</span></div>`
      container.innerHTML=hits.length?hits.map(x=>this.row(x,true)).join(''):`<div class="empty">${icon('search',25)}<b>Ничего не найдено</b><span>Попробуй часть русского или латинского названия.</span>${button('clear','','Очистить поиск','Очистить поиск')}</div>`
      $('statusCount').textContent=''
      return
    }
    const group=(title,rows,index,opened=false)=>`<details data-category="${esc(title)}" ${(previousOpen.size?previousOpen.has(title):opened||index===0)?'open':''}><summary>${esc(title)} <span class="count">${rows.length}</span>${icon('down',15)}</summary>${rows.map(p=>this.row(p)).join('')}</details>`
    let bodyHtml='',total=0
    if(isolate?.collection){
      head.innerHTML=`<div class="listline subsection">${back}<b>${esc(isolate.ru)}</b></div>`
      const current=isolate.members.map(id=>this.data.lookup.get(id))
      total=current.length
      if(isolate.guide)bodyHtml+=`<p class="dim-copy plate-guide">${esc(isolate.guide)}</p>`
      if(current[0].specimen&&current.some(p=>plateGroups[p.label])){
        const filter=isolate.planes?.[this.plane]?.[1]
        const categories=Object.keys(plateGroups).filter(k=>current.some(p=>p.label===k))
        if(filter)categories.sort((a,b)=>+current.some(p=>p.label===b&&filter(p)) - +current.some(p=>p.label===a&&filter(p)))
        for(const [i,key] of categories.entries()){
          const rows=current.filter(p=>p.label===key)
          if(isolate.collection==='cord-detail')rows.sort((a,b)=>b.box[5]-a.box[5])
          else rows.sort(sortParts)
          bodyHtml+=group(plateGroups[key],rows,i,rows.length<=2)
        }
      }else if(isolate.collection==='endings'){
        for(const k of new Set(['hand',...current.map(p=>p.group)])){
          const rows=current.filter(p=>p.group===k).sort(sortParts)
          if(rows.length)bodyHtml+=group(regions[k][0],rows,k,k==='hand')
        }
      }else for(const k of new Set(current.map(p=>p.layer))){
        const rows=current.filter(p=>p.layer===k).sort(sortParts)
        bodyHtml+=group(layers[k].ru,rows,0,true)
      }
    }else if(isolate?.together){
      head.innerHTML=`<div class="listline subsection">${back}<b>Связанные структуры</b></div>`
      bodyHtml=isolate.members.map(id=>this.row(this.data.lookup.get(id))).join('')
      const points=this.data.sitesBySource.get(isolate.sourceId)||[]
      if(points.length)bodyHtml+=`<div class="lineTitle">Места прикрепления · ${points.length}</div>`+points.map(m=>this.row(m)).join('')
      total=isolate.members.length
      bodyHtml+=`<div class="list-actions">${button('return','back','Вернуться к общей модели','К общей модели')}</div>`
    }else if(isolate&&!this.skull){
      const ids=this.isolationIds()
      const current=parts.filter(p=>ids.has(p.id))
      head.innerHTML=`<div class="listline subsection">${back}<b>Отдельно</b></div>`
      for(const item of current){
        const marks=landmarksByParent.get(item.id)||[]
        const sites=this.sitesFor(item)
        const showSites=sites.length&&(this.studySites||!marks.length)
        if(sites.length&&marks.length){
          head.innerHTML=`<div class="tabs study-tabs">${back}<button data-study="marks" aria-pressed="${!showSites}">Части кости</button><button data-study="sites" aria-pressed="${!!showSites}">Прикрепления</button></div>`
        }
        bodyHtml+=this.row(item)
        if(showSites){
          bodyHtml+=`<div class="lineTitle">Места прикрепления · ${sites.length}</div>`+sites.map(p=>this.row(p)).join('')
          total+=sites.length
          if(marks.length)continue
        }
        const related=[item.parent,item.tendon,item.side&&this.counterpart(item)?.id].filter(Boolean).map(id=>this.data.lookup.get(id))
        if(marks.length||related.length)bodyHtml+=`<div class="lineTitle">${marks.length?'Части кости · '+marks.length:'Связанные структуры'}</div>`
        bodyHtml+=marks.length?marks.map(p=>this.row(p)).join(''):related.map(p=>this.row(p)).join('')
        if(!marks.length&&!related.length&&!showSites)bodyHtml+=`<p class="dim-copy">Другие структуры доступны в общем виде.</p>`
        total+=marks.length
      }
      bodyHtml+=`<div class="list-actions">${button('return','back','Вернуться к общей модели','К общей модели')}</div>`
    }else if(this.skull){
      head.innerHTML=`<div class="listline subsection">${back}<b>Череп</b><span lang="la">Cranium</span></div>`
      bodyHtml=skullGroups.map(([name,ids],i)=>group(name,ids.map(id=>sk[id]),i)).join('')
      bodyHtml+=`<div class="list-actions">${button('anatomy-head','layers','Все кости головы и отдельные зубы','Все кости и зубы')}</div>`
      total=sk.length
    }else if(this.group==='all'&&!this.listAll){
      head.innerHTML=`<div class="tabs"><button data-list="groups" aria-pressed="true">Области</button><button data-list="all" aria-pressed="false">Структуры</button></div>`
      if(sets.length){
        bodyHtml+=`<div class="lineTitle">Рассмотреть вместе</div>`+sets.map(p=>this.row(p)).join('')
        if(['organ','central'].includes(this.layer))bodyHtml+=button('cover','eye','Покровные структуры',this.covers?'Скрыть оболочки':'Показать оболочки','class="lessonButton" aria-pressed="'+!!this.covers+'"')
        bodyHtml+='<div class="lineTitle">Области тела</div>'
      }
      if(this.layer==='skin')bodyHtml+=this.row(this.data.skin)+button('skin-detail','section','Разрез кожи','Разрез кожи','class="lessonButton"')
      for(const k of Object.keys(regions))if(k!=='all'){
        const count=subset.filter(p=>p.group===k).length
        if(count)bodyHtml+=regionRow(k,count)
      }
      total=subset.length
    }else if(this.group==='all'){
      head.innerHTML=`<div class="tabs"><button data-list="groups" aria-pressed="false">Области</button><button data-list="all" aria-pressed="true">Структуры</button></div>`
      bodyHtml=sets.map(p=>this.row(p)).join('')+subset.sort(sortParts).map(p=>this.row(p)).join('')
      total=subset.length
    }else{
      head.innerHTML=`<div class="listline subsection">${back}<b>${esc(body)}</b></div>`
      if(this.group==='head'&&this.layer==='bone')bodyHtml+=`<div class="list-actions">${button('skull','cube','Перейти к разбору черепа','Разбор черепа · 58 меток')}</div>`
      const options=[this.layer,...Object.keys(layers).filter(k=>k!==this.layer)]
      let n=0
      for(const layer of options){
        const rows=unique.filter(p=>p.group===this.group&&p.layer===layer).sort(sortParts)
        if(!rows.length)continue
        total+=rows.length
        bodyHtml+=group(layers[layer].sub,rows,n++)
      }
    }
    $('statusCount').textContent=total?String(total):''
    $('statusCount').title='Число записей указателя'
    container.innerHTML=bodyHtml
    container.scrollTop=previousScroll
  }
  get underSkin(){
    return !this.compare.active&&!this.skull&&!this.isolated&&this.shown.has('skin')&&this.shown.size>1
  }
  styleScene(transition=false){
    if(!this.stage)return
    this.$('failure').hidden=true
    const ids=this.selectionIds(),isolation=this.isolationIds()
    const endings=this.isolated?.collection==='endings'
    if(endings&&!this.selected)for(const id of isolation)ids.add(id)
    if(this.layer==='lymph'&&!this.selected&&!this.isolated&&!this.compare.active)
      for(const p of this.data.parts)if(p.layer==='lymph')ids.add(p.id)
    const visible=this.skull?['bone']:this.isolated?[...new Set([...isolation].map(id=>this.data.lookup.get(id).layer))]:[...this.shown]
    const emphasis=this.isolated?.together?['bone','cartilage']:!this.isolated&&!this.skull?mutedLayers(this.layer):[]
    this.stage.setStyle({
      layers:visible,show:p=>this.allowed(p,isolation),selected:ids,
      heart:this.isolated?.collection==='heart'?{studio:this.heartLight||0}:null,
      site:this.selected?.site?this.selected:null,
      region:this.selected?.region,
      comparison:this.compare.options,
      skinMix:this.underSkin?this.skinMix:null,
      isolated:!!this.isolated&&!this.isolated.together,paint:this.painted,opened:this.skull&&this.mode!=='all'||this.isolated?.together,
      reveal:!!(this.reveal&&this.selected&&!this.selected.surface&&!this.selected.skullItem&&(!this.isolated||this.isolated.collection)),emphasis:endings?['nerve']:emphasis
    },transition)
  }
  allowed(p,solo=null){
    if(this.hiddenParts.has(p.id))return false
    if(this.isolated){
      if(this.isolated.collection==='endings'&&p.family==='peripheral')return true
      if(this.isolated.planes&&this.selected!==p&&!this.isolated.planes[this.plane][1](p))return false
      if(this.isolated.collection&&cover(p)&&this.selected!==p&&!this.covers)return false
      return (solo||this.isolationIds()).has(p.id)
    }
    if(p.specimen||this.selected!==p&&(p.family==='segment'||!this.covers&&cover(p)))return false
    // Keep the developmental example in its teaching layer, out of the adult skeleton.
    if(p.name==='Triradiate cartilage'&&this.layer!=='cartilage'&&this.selected?.name!==p.name)return false
    if(this.skull){
      if(!p.skull)return false
      const lower=p.key==='Mandible'||p.key.startsWith('Lower ')
      return this.mode==='all'||(this.mode==='jaw'?lower:!lower&&(this.mode!=='inner'||!['parietal','frontal'].includes(p.skull)))
    }
    return this.shown.has(p.layer)
  }
  idsFor(p){
    return new Set(p?.members?.length?p.members:p?.landmark?[p.parent]:p&&!p.surface&&typeof p.id==='number'?[p.id]:[])
  }
  selectionIds(){return this.idsFor(this.selected)}
  isolationIds(){return this.idsFor(this.isolated)}
  together(item){
    if(!item||!['muscle','tendon','ligament'].includes(item.layer)||item.landmark)return
    const source=item.parent?this.data.lookup.get(item.parent):item
    const points=this.data.sitesBySource.get(source.id)||[]
    const members=[...new Set([item.id,source.id,source.tendon,...points.map(m=>m.parent)].filter(Boolean))]
    if(members.length>1)return {...item,members,sourceId:source.id,together:true}
  }
  sitesFor(item){
    return this.data.sitesByParent.get(item.id)||this.data.sitesBySource.get(item.id)||[]
  }
  landmarksFor(item){
    const marks=this.data.landmarksByParent.get(item.id)||[]
    const sites=this.data.sitesByParent.get(item.id)
    return sites&&(this.studySites||!marks.length)?sites:marks
  }
  counterpart(p){
    if(p.landmark&&!p.site&&p.side)return this.data.lookup.get(p.id.slice(0,-1)+(p.side==='l'?'r':'l'))
    if(p.specimen==='allen'&&p.side)return this.data.keys.get(p.name.slice(0,-1)+(p.side==='l'?'R':'L'))?.[0]
    return p.name&&this.data.keys.get(p.name)?.find(t=>t.id!==p.id)
  }
  update(){
    const $=this.$,a=$('atlas')
    if(!this.data)return
    a.classList.toggle('has-card',!!this.selected)
    a.classList.toggle('skull',this.skull)
    a.classList.toggle('single',!!this.isolated)
    this.compare.render()
    $('sectionBar').hidden=!this.isolated||this.isolated.collection==='endings'||!this.isolated.collection&&!this.isolated.family
    const cardiac=this.isolated?.collection==='heart'
    $('openBeat').hidden=!cardiac
    a.toggleAttribute('data-heart',cardiac)
    const planes=this.isolated?.planes
    $('planes').hidden=!planes
    if(planes){
      if($('planes').dataset.set!==this.isolated.collection){
        $('planes').replaceChildren(...planes.map(([name],i)=>new Option(name,String(i))))
        $('planes').dataset.set=this.isolated.collection
      }
      $('planes').selectedIndex=this.plane
    }
    if($('sectionBar').hidden&&this.stage?.section)this.cut(false)
    a.dataset.system=this.layer
    $('scope').textContent=this.skull?'Череп':regions[this.group][0]
    $('modeBar').hidden=!this.skull||!!this.isolated
    for(const b of $('modeBar').children)b.setAttribute('aria-pressed',String(b.dataset.mode===this.mode))
    this.btn('palette').setAttribute('aria-pressed',String(this.painted))
    this.btn('pins').setAttribute('aria-pressed',String(this.marked))
    for(const b of $('dock').children)b.setAttribute('aria-pressed',String(b.dataset.layer===this.layer))
    for(const b of $('regionMenu').children)b.setAttribute('aria-pressed',String(b.dataset.area===this.group))
    $('checks').innerHTML=Object.entries(layers).reverse().map(([k,l])=>{
      const active=this.compare.active?this.layer===k:this.shown.has(k)
      const badge=this.compare.active?(active?icon('check',17):''):icon(active?'eye':'hide',17)
      return `<button data-layer-check="${k}" aria-pressed="${active}"><i class="swatch" style="--swatch:${l.tint}"></i><span>${l.ru}</span>${badge}</button>`
    }).join('')
    const abar=$('actionBar')
    $('skinBar').hidden=!this.underSkin||!!this.selected||!!this.hiddenParts.size
    abar.hidden=!this.isolated&&!this.hiddenParts.size
    abar.innerHTML=this.isolated?button('return','back','Вернуться к модели','К модели'):this.hiddenParts.size?button('unhide','reset','Вернуть скрытые элементы','Вернуть · '+this.hiddenParts.size):''
    this.btn('layers').classList.toggle('custom',this.compare.active||!this.isolated&&!this.skull&&Object.keys(layers).some(k=>this.shown.has(k)!==layers[this.layer].visible.includes(k)))
    this.stage?.layout()
  }
  switchScene(){
    this.cut(false)
    this.covers=false
    this.previousSet=null
    this.resetSelection()
    this.studySites=false
    this.isolated=null;this.reveal=false;this.hiddenParts.clear()
    this.$('query').value=''
    this.listAll=false
    this.pins.clear()
    this.togglePanel(false)
  }
  preset(layer){
    this.compare.stop()
    const prior=this.skull||this.isolated
    const same=layer===this.layer
    this.switchScene()
    this.layer=layer;this.skull=false;this.mode='all'
    this.shown=new Set(layers[layer].visible)
    if(same)this.group='all'
    if(!this.data.parts.some(p=>p.group===this.group&&p.layer===layer))this.group='all'
    this.renderIndex();this.$('records').scrollTop=0
    this.update()
    this.styleScene(true)
    if(prior||same||this.group==='all')this.fit()
    this.$('speech').textContent=layers[layer].ru
  }
  toggleLayer(k){
    if(this.skull||this.isolated){this.switchScene();this.skull=false;this.mode='all'}
    if(this.shown.has(k)){
      if(this.shown.size===1){this.$('speech').textContent='Нужно оставить хотя бы один слой';return}
      this.shown.delete(k)
      if(this.layer===k)this.layer=[...this.shown].at(-1)
    }else{
      this.shown.add(k)
      if(k!=='skin')this.layer=k
    }
    if(this.underSkin&&this.layer==='skin')this.layer=[...this.shown].filter(k=>k!=='skin').at(-1)
    if(this.selected&&(!this.shown.has(this.selected.layer)||this.underSkin&&this.selected.layer==='skin'))this.resetSelection()
    this.renderIndex();this.update();this.styleScene(true)
    this.$('checks').querySelector('[data-layer-check="'+k+'"]')?.focus({preventScroll:true})
  }
  openArea(name,skull=name==='head'&&this.layer==='bone'&&!this.compare.active){
    this.switchScene()
    this.group=name
    this.skull=skull;this.mode='all'
    if(skull){
      this.compare.stop()
      this.layer='bone';this.shown=new Set(layers.bone.visible)
    }
    this.renderIndex();this.$('records').scrollTop=0
    this.update();this.styleScene(true);this.fit()
  }
  skullMode(mode){
    this.resetSelection();this.mode=mode;this.hiddenParts.clear()
    this.update();this.styleScene(true)
    this.setAngle(-1)
    const pose=skullView(mode)
    if(mode==='inner'){pose.az=175;pose.el=74}
    if(mode==='base'){pose.az=0;pose.el=-78}
    this.stage?.go(pose)
  }
  itemFrame(){
    if(this.isolated){
      const parts=[...this.isolationIds()].map(id=>this.data.lookup.get(id))
      if(this.isolated.collection){
        if(this.isolated.collection==='heart')return {c:[22,-20,1317],az:21,el:12,w:158,h:207,zoom:1}
        if(this.isolated.view){
          const filter=this.isolated.planes?.[this.plane]?.[1]
          const current=filter?parts.filter(filter):parts
          return boxView(groupBox(current),...this.isolated.view,1.12)
        }
        if(this.isolated.collection==='endings'){
          const hand=parts.filter(p=>p.group==='hand'&&p.side==='l')
          return boxView(groupBox(hand),-9,-14,1.58)
        }
        const [az,el]=({heart:[17,12],brain:[69,25],ear:[19,16],liver:[-17,6],eye:[13,1],cord:[153,0],urine:[166,1],blood:[7,1],endings:[5,0]})[this.isolated.collection]||[9,4]
        return boxView(groupBox(parts),az,el,1.15)
      }
      const target=parts.length===1?parts[0]:{...parts[0],box:groupBox(parts)}
      if(this.isolated.together){
        const {az,el}=framePart(this.isolated,true)
        return boxView(target.box,az,el,1.12)
      }
      return framePart(target,true,this.selected?.landmark?this.selected:null)
    }
    if(this.group==='all'&&!this.compare.active&&!this.underSkin){
      if(this.layer==='organ'&&this.shown.size===1)return {c:[0,0,1182],w:414,h:968,az:9,el:3,zoom:1}
      if(this.layer==='central'&&this.shown.size===1)return {c:[0,15,1378],w:333,h:724,az:36,el:5,zoom:1}
      if(this.layer==='lymph')return {c:[0,2,1197],w:573,h:905,az:12,el:2,zoom:1}
    }
    return this.skull?skullView(this.mode):regionView(this.group)
  }
  fit(){
    if(this.routes.active)return this.routes.fit()
    this.beforeTap=null
    this.setAngle(0)
    this.stage?.go(this.itemFrame())
  }
  angle(i){
    this.beforeTap=null
    this.setAngle(i)
    const [,az,el]=views[i]
    if(i===0)return this.fit()
    if(!this.stage)return
    let base={...this.stage.nav,az,el}
    if(this.isolated){
      const items=[...this.isolationIds()].map(id=>this.data.lookup.get(id))
      base=boxView(groupBox(items),az,el,1.19)
    }else if(this.group==='all'&&!this.selected&&Math.abs(base.zoom-1)<.01){
      const items=this.data.parts.filter(p=>this.allowed(p))
      if(items.length)base=boxView(groupBox(items),az,el,1.06)
    }
    this.stage.go(base)
  }

  choose(item,focus=false,at=null){
    if(!item)return
    if(item.collection){
      this.compare.stop();this.switchScene()
      this.skull=false;this.mode='all'
      this.isolated=item;this.layer=item.layer
      this.plane=item.initial||0
      this.shown=new Set(layers[item.layer].visible)
      this.group=item.group
      this.renderIndex();this.$('records').scrollTop=0
      this.update();this.styleScene(true);this.fit()
      if(item.cut)this.cut(true)
      this.$('speech').textContent=item.ru
      return
    }
    if(item.specimen&&this.isolated?.collection!==item.specimen&&this.isolated!==item){
      this.choose(this.data.lookup.get('set-'+item.specimen),true)
    }
    if(item.cut!==undefined){
      this.choose(this.data.skin,true)
      this.openDialog('skin-detail')
      return this.showCut(item.cut)
    }
    if(!focus&&this.selected===item){this.explain(!this.expanded);return}
    if(focus){
      this.beforeTap=null
      this.compare.stop()
    }
    const wasSolo=this.isolated,wasSkull=this.skull,oldLayer=this.layer
    const previouslySelected=this.selected
    this.togglePanel(false)
    this.selected=item
    this.reveal=focus
    this.pinnedPoint=at||item.at||null
    this.pins.clear()
    let target,refresh=false
    if(item.skullItem){
      this.skull=true;this.layer='bone';this.group='head'
      if(focus){
        this.isolated=null
        this.mode=item.view[3]
        this.hiddenParts.clear()
        target=skullView(this.mode,item)
      }
    }else if(item.landmark){
      const bone=this.data.lookup.get(item.parent)
      this.hiddenParts.delete(bone.id)
      this.isolated=bone;this.skull=false;this.layer=bone.layer;this.group=bone.group
      this.shown=new Set(layers[this.layer].visible)
      this.studySites=!!item.site
      if(item.site)this.$('query').value=''
      refresh=true
      if(focus)target=framePart(bone,true,item)
    }else if(item.surface){
      this.layer='skin';this.shown=new Set(['skin']);this.skull=false
      this.isolated=null;this.group='all'
      target=home()
    }else if(focus){
      const keepIsolation=!!this.isolated&&(this.isolated.name===item.name||this.isolationIds().has(item.id))
      const together=(this.isolated?.together||this.isolated?.collection)&&this.isolationIds().has(item.id)&&(!this.$('query').value||item.specimen)
      if(item.specimen)this.cut(false)
      if(!together)this.cut(false)
      this.isolated=together?this.isolated:keepIsolation?item:null
      this.skull=false
      this.hiddenParts.delete(item.id)
      if(this.layer!==item.layer||!this.shown.has(item.layer)||this.shown.has('skin')&&item.layer!=='skin')this.shown=new Set(layers[item.layer].visible)
      this.group=item.group;this.layer=item.layer
      if(item.layer==='skin'&&item.box[5]-item.box[2]<30)this.shown=new Set(['skin'])
      if(!together||this.isolated?.collection)target=framePart(item,!!this.isolated)
      refresh=true
    }else if((this.phone||this.short)&&this.stage&&at&&item.box&&!this.isolated&&!this.compare.active){
      // Keep the touched surface in view when the info sheet takes over the
      // lower half of a phone. Preserve the angle chosen by the reader.
      const {az,el,w,h,c,zoom}=this.stage.nav
      this.beforeTap||={az,el,w,h,c:c.slice(),zoom}
      const size=Math.hypot(...item.box.slice(3).map((v,i)=>v-item.box[i]))
      const extent=Math.max(w,h)/zoom
      const span=Math.min(extent,Math.max(size*1.52,Math.min(175,extent),extent*.22))
      target={az,el,c:at.slice(),w:span,h:span,zoom:1}
    }
    const crossed=wasSolo!==this.isolated||wasSkull!==this.skull||oldLayer!==this.layer
    const topic=focus&&topicHit(item,this.$('query').value)
    this.card(item,!!topic||previouslySelected===item&&this.expanded,topic)
    if(crossed||refresh)this.renderIndex()
    for(const row of this.$('records').querySelectorAll('[aria-current=true]'))row.setAttribute('aria-current','false')
    const row=this.$('records').querySelector('[data-id="'+item.id+'"]')||this.$('records').querySelector('[data-id="'+item.pair+'"]')
    if(row){
      const detail=row.closest('details')
      if(detail)detail.open=true
      row.setAttribute('aria-current','true')
      if(!this.compact){
        const r=row.getBoundingClientRect(),scroll=this.$('records'),s=scroll.getBoundingClientRect()
        if(r.top<s.top)scroll.scrollTop+=r.top-s.top-8
        else if(r.bottom>s.bottom)scroll.scrollTop+=r.bottom-s.bottom+8
      }
    }
    this.update()
    this.styleScene(crossed)
    if(target){this.setAngle(-1);this.stage?.go(target)}
    this.$('speech').textContent=item.ru+'. '+item.la+'. '+sideTitle(item.side)
  }
  resetSelection(){
    this.beforeTap=null
    this.$('card').hidden=true
    this.$('selectedPin').hidden=true
    this.$('card').replaceChildren()
    this.selected=null;this.pinnedPoint=null;this.reveal=false;this.expanded=false
    this.pins?.clear()
    for(const b of this.$('records').querySelectorAll('[aria-current=true]'))b.setAttribute('aria-current','false')
  }
  dismiss(){
    if(!this.selected)return
    const pose=this.beforeTap
    this.resetSelection()
    this.update();this.styleScene()
    if(pose)this.stage?.go(pose)
  }
  study(mode){
    const sites=mode==='sites'
    if(!this.isolated||this.isolated.together){
      this.isolate(sites)
      if(this.compact)this.togglePanel(true)
      return
    }
    if(this.studySites===sites){
      if(this.compact)this.togglePanel(true)
      return
    }
    this.studySites=sites
    if(this.selected?.landmark)this.dismiss()
    this.pins.clear()
    this.renderIndex()
    this.$('records').scrollTop=0
    this.update()
    this.fit()
    if(this.compact)this.togglePanel(true)
  }
  isolate(sites=false,together=false){
    const item=this.selected
    if(!item)return
    if(this.isolated&&!together&&!this.isolated.together&&!this.isolated.collection)return this.leaveIsolation()
    this.cut(false)
    if(this.isolated?.collection)this.previousSet=this.isolated
    if(this.compare.active){
      this.layer=item.layer
      this.compare.stop()
    }
    this.studySites=sites
    this.isolated=together?this.together(item)||item:item
    this.layer=item.layer
    this.group=item.group
    this.reveal=false
    this.$('query').value=''
    this.pinnedPoint=null
    this.card(item,together?false:this.expanded)
    this.renderIndex();this.$('records').scrollTop=0
    this.update();this.styleScene(true);this.fit()
  }
  leaveIsolation(){
    const previous=this.isolated
    if(this.previousSet&&this.previousSet.members.includes(previous?.id)){
      const set=this.previousSet
      this.previousSet=null
      return this.choose(set,true)
    }
    this.cut(false)
    this.hiddenParts.clear()
    if(previous?.collection){
      this.group='all';this.layer=previous.layer;this.shown=new Set(layers[this.layer].visible)
    }
    this.studySites=false
    this.isolated=null
    this.resetSelection()
    this.$('query').value=''
    if(previous&&!previous.collection&&previous.group!==this.group)this.group=previous.group
    this.renderIndex();this.update();this.styleScene(true);this.fit()
  }
  showPlane(index){
    if(!this.isolated?.planes?.[index])return
    this.plane=index
    this.resetSelection()
    this.cut(!!this.isolated.cut&&index===0)
    this.update();this.styleScene(true);this.renderIndex();this.fit()
    this.$('records').scrollTop=0
    this.$('speech').textContent=this.isolated.planes[index][0]
  }
  cut(enabled){
    if(!this.stage)return
    const control=this.$('depth')
    if(enabled){
      control.value=50
      const filter=this.isolated?.planes?.[this.plane]?.[1]
      const box=this.isolated.collection==='heart'?[-37,-82,1237,83,32,1345]:groupBox([...this.isolationIds()].map(id=>this.data.lookup.get(id)).filter(p=>!filter||filter(p)))
      this.stage.section={box,ratio:.5}
    }else this.stage.section=null
    control.hidden=!enabled
    this.btn('section').setAttribute('aria-pressed',String(enabled))
    this.stage.request()
  }
  hideSelected(){
    const ids=this.selectionIds()
    if(!this.data.parts.some(p=>this.allowed(p)&&!ids.has(p.id)))return
    for(const id of ids)this.hiddenParts.add(id)
    this.dismiss()
  }
  card(item,open=false,topic=null){
    const card=this.$('card')
    let context=item.skullItem?item.category:item.landmark?this.data.lookup.get(item.parent).ru:layers[item.layer].sub
    if(item.site)context=item.kindTitle+item.number+' · '+context
    const side=sideTitle(item.side)
    if(side)context+= ' · '+side
    const other=this.counterpart(item)
    const canSolo=(!this.isolated||this.isolated.together||this.isolated.collection)&&this.selectionIds().size>0&&!item.surface
    const canHide=canSolo&&!this.isolated&&!this.compare.active&&this.data.parts.some(p=>this.allowed(p)&&!this.selectionIds().has(p.id))
    const combined=!this.isolated?.together&&this.together(item)
    const set=!this.isolated?.collection&&item.family&&this.data.collections.find(p=>p.members.includes(item.id))
    const inside=otherSets(item).map(code=>this.data.lookup.get('set-'+code)).filter(s=>s&&s!==set&&s!==this.isolated)
    if(item.territory&&item.specimen&&this.isolated?.planes?.some(([,,k])=>k===item.territory))inside.unshift(this.isolated)
    const marks=this.data.landmarksByParent.get(item.id)
    const sites=this.sitesFor(item)
    const linked=[item.source,item.parent,item.tendon].filter(Boolean).map(id=>this.data.lookup.get(id))
    const related=this.data.sitesBySource.get(item.id)||[]
    const places=related.length?`<div class="detail-places"><b>Места прикрепления</b>${related.map(p=>`<button data-id="${p.id}"><span>${esc(p.kindTitle+p.number)}</span>${esc(this.data.lookup.get(p.parent).ru)}${icon('next',14)}</button>`).join('')}</div>`:''
    const source=item.site?this.data.lookup.get(item.source):null
    const muscle=this.routes.muscleFor(item)
    const nextSite=item.site&&item.peers.length>1?item.peers[(item.peers.indexOf(item.id)+1)%item.peers.length]:null
    this.$('selectedPin').classList.toggle('bone-part',!!item.region)
    const siteDetail=item.region?'<p class="site-caption">Бирюзовым показана выбранная часть кости. Границы приблизительные.</p>':
      item.site?`<p class="site-caption">${item.shared?'Это общая зона прикрепления нескольких частей мышцы. ':''}Цветом показана примерная область контакта.</p>`:''
    const extras=item.layer==='skin'?button('skin-detail','section','Изучить разрез кожи','Разрез кожи','class="linked"'):''
    card.innerHTML=`<div class="grabber"></div>
      <div class="card-top"><span class="card-kicker" data-name="${esc(item.ru)}">${esc(context)}</span>${button('dismiss','close','Закрыть карточку')}</div>
      <h2 id="selectedRu">${esc(item.ru)}</h2>
      <div class="latin" lang="la">${esc(item.la)}</div>
      ${muscle?`<button type="button" id="playMuscle" data-do="routes" data-mode-link="motion" data-part="${muscle.id}" aria-label="Посмотреть сокращение · Анимации · ${esc(muscle.ru)}" title="Анимации · ${esc(muscle.ru)}">
        ${icon('play',16)}<span>Посмотреть сокращение</span>${icon('next',15)}</button>`:''}
      <div class="card-actions">
        ${button('explain','more','Показать пояснение','Пояснение','aria-controls="detail" aria-expanded="false"')}
        ${canSolo?button('isolate','cube','Изучить отдельно','Отдельно'):this.isolated?button('return','back','Вернуться к модели','К модели'):''}
      </div>
      <div id="detail" hidden>
        <p>${esc(item.note)}</p>${siteDetail}<div class="source">${sourceMarkup(item.ref)}</div>
        ${item.more?`<p>${esc(item.more.note)}</p>${item.more.ref&&item.more.ref!==item.ref?'<div class="source">'+sourceMarkup(item.more.ref)+'</div>':''}`:''}
        ${tissueInfo(item,'nerve',topic==='nerve')}
        ${tissueInfo(item,'artery',topic==='artery')}
        ${this.routes.cardLink(item)}
        ${inside.map(s=>{
          const zone=item.territory&&s.planes?.find(([,,k])=>k===item.territory)
          return `<button class="linked" data-id="${s.id}" ${zone?'data-territory="'+esc(item.territory)+'"':''}>${icon('section',16)}<span>${esc(zone?s===this.isolated?zone[0]:s.ru+' · '+zone[0]:s.ru)}</span>${icon('next',14)}</button>`
        }).join('')}
        ${combined?button('together','layers','Показать вместе связанные структуры','Показать вместе · '+combined.members.length,'class="linked"'):''}
        ${set?`<button class="linked" data-id="${set.id}">${icon('layers',16)}<span>${esc(set.ru)} · ${set.members.length}</span>${icon('next',14)}</button>`:''}
        ${places}
        ${linked.map(p=>`<button class="linked" data-id="${p.id}">${icon('link',16)}<span>${esc(p.ru)}</span>${icon('next',14)}</button>`).join('')}
        ${extras}
      </div>
      <div class="card-tools">
        ${other?`<button title="Перейти на другую сторону" aria-label="${sideTitle(other.side)}" data-id="${other.id}">${icon('rotate',16)}${other.side==='l'?'Слева':'Справа'}</button>`:''}
        ${!item.surface&&!this.isolated?button('focus','aim','Приблизить выбранную структуру','В фокус'):''}
        ${canHide?button('hide','hide','Скрыть выбранную структуру','Скрыть'):''}
        ${marks?.length&&!this.isolated?`<button data-study="marks">${icon('locator',15)}Части кости · ${marks.length}</button>`:''}
        ${sites.length&&(!this.isolated||this.compact)?`<button data-study="sites">${icon('link',15)}Прикрепления · ${sites.length}</button>`:''}
        ${source?`<button data-id="${source.id}">${icon('link',15)}${source.layer==='ligament'?'К связке':'К мышце'}</button>`:''}
        ${nextSite?`<button data-id="${nextSite}">Другая зона ${icon('next',15)}</button>`:''}
        ${item.landmark?button('detail-zoom','aim','Приблизить место','Приблизить'):''}
        ${item.layer==='skin'?button('skin-detail','section','Строение кожи','Разрез'):''}
      </div>`
    card.hidden=false
    card.classList.remove('reading')
    card.scrollTop=0
    this.explain(open)
    if(topic){
      const section=card.querySelector('[data-info="'+topic+'"]')
      if(section)this.showInfo(section)
    }
    for(const a of card.getAnimations())a.cancel()
    if(movable())card.animate([{opacity:0,translate:this.phone?'0 18px':'-12px 0'},{opacity:1,translate:'0 0'}],{duration:245,easing:'cubic-bezier(.23,1,.32,1)'})
  }
  showInfo(section){
    const card=this.$('card')
    const header=card.querySelector('.card-top')
    const top=header.offsetHeight+parseFloat(getComputedStyle(card).paddingTop)+3
    if(section.offsetTop+section.offsetHeight>card.scrollTop+card.clientHeight||section.offsetTop<card.scrollTop+top)
      card.scrollTop=Math.max(0,section.offsetTop-top)
  }
  explain(open){
    if(!this.selected)return
    this.expanded=open
    const d=this.$('detail'),b=this.btn('explain')
    d.hidden=!open
    b.setAttribute('aria-expanded',String(open))
    b.title=open?'Свернуть пояснение':'Показать пояснение'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(open?'less':'more',17)+'<span>'+(open?'Свернуть':'Пояснение')+'</span>'
    if(open&&movable())d.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.23,1,.32,1)'})
    this.stage?.layout()
  }
  openDialog(act){
    const dialog=this.$('dialog')
    dialog.innerHTML=act==='help'?infoMarkup():surfaceLesson(this.data)
    dialog.showModal()
    dialog.scrollTop=0
    if(act==='skin-detail'&&this.data.skinBlock&&this.stage)this.section=new SkinSection(this)
  }
  showCut(i,fromScene=false){
    const info=this.data.skinDetail[i]
    if(!info)return
    this.section?.choose(i+1,fromScene)
    for(const b of this.$('dialog').querySelectorAll('[data-skin-info]'))b.setAttribute('aria-pressed',String(+b.dataset.skinInfo===i))
    const target=this.$('cutDetail')
    target.innerHTML=`<b>${esc(info.ru)}</b><i lang="la">${esc(info.la)}</i><p>${esc(info.note)}</p><div class="source">${sourceMarkup(info.ref)}</div>`
    if(movable())target.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
  }
}
customElements.define('memora-anatomy',AnatomyAtlas)
