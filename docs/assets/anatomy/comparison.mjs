import {layers} from './library.mjs'
import {clamp} from './stage.mjs'
import {icon} from './icons.mjs'

export function mutedLayers(layer){
  if(layer==='lymph')return ['vein']
  if(layer==='ligament')return ['bone','cartilage']
  if(layer==='cartilage'||layer==='tendon')return ['bone']
  return []
}
const maskFor=key=>{
  const muted=mutedLayers(key)
  return Object.fromEntries(layers[key].visible.map(k=>[k,muted.includes(k)?.66:0]))
}

// Both sides use one camera and one draw per tissue. A shared cut position
// drives the shader and the picking buffer, even when their resolutions differ.
export class Comparison {
  constructor(owner){
    this.a=owner
    const handle=owner.$('split')
    const on=(type,listener)=>handle.addEventListener(type,listener,{signal:owner.signal})
    let grab
    on('pointerdown',e=>{
      if(!this.active||grab||e.button!==0)return
      const stage=owner.stage
      stage.stop()
      stage.sliding=true
      grab={id:e.pointerId,x:e.clientX,ratio:this.state.ratio}
      handle.setPointerCapture(e.pointerId)
      handle.classList.add('drag')
      stage.request()
    })
    on('pointermove',e=>{
      if(!grab||e.pointerId!==grab.id)return
      this.move(grab.ratio+(e.clientX-grab.x)/owner.stage.W)
    })
    const release=e=>{
      if(!grab||e.pointerId!==grab.id)return
      grab=null
      handle.classList.remove('drag')
      owner.stage.sliding=false
      owner.stage.request()
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(name,release)
    on('dblclick',()=>this.move(.5))
    on('keydown',e=>{
      const step=e.shiftKey?.10:.025
      const val={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,PageUp:.1,PageDown:-.1}[e.key]
      if(val)this.move(this.state.ratio+val)
      else if(['Home','End','Enter',' '].includes(e.key))this.move(e.key==='Home'?.08:e.key==='End'?.92:.5)
      else return
      e.preventDefault()
    })
  }
  get active(){return !!this.state}
  get options(){
    if(!this.active)return
    return {control:this.state,left:maskFor(this.state.left),right:maskFor(this.state.right)}
  }
  start(){
    const a=this.a
    const prior=a.skull||a.isolated
    a.switchScene()
    a.skull=false;a.mode='all'
    this.state={left:a.layer,right:a.layer==='muscle'?'skin':'muscle',side:'left',ratio:.5}
    this.refresh()
    if(prior)a.fit()
    a.$('split').focus({preventScroll:true})
  }
  stop(){
    if(!this.active)return
    this.state=null
    this.a.shown=new Set(layers[this.a.layer].visible)
    if(this.a.stage)this.a.stage.sliding=false
  }
  exit(){
    const a=this.a
    this.stop()
    a.resetSelection();a.hiddenParts.clear()
    a.renderIndex();a.update();a.styleScene(true)
    a.btn('layers').focus({preventScroll:true})
  }
  move(ratio){
    if(!this.active)return
    this.state.ratio=clamp(ratio,.08,.92)
    this.position()
    this.a.stage.request()
  }
  position(){
    const {ratio,left,right}=this.state
    const handle=this.a.$('split'),n=Math.round(ratio*100)
    handle.style.left=ratio*100+'%'
    handle.setAttribute('aria-valuenow',String(n))
    handle.setAttribute('aria-valuetext',`${layers[left].ru} · ${n}%, ${layers[right].ru} · ${100-n}%`)
  }
  setSide(side){
    if(!this.active)return
    const a=this.a
    this.state.side=side
    a.layer=this.state[side]
    a.renderIndex();a.update()
    a.popup('layerMenu')
  }
  choose(key){
    const s=this.state
    if(!s)return
    if(key===s[s.side])return
    if(key===s.left||key===s.right)return this.swap()
    s[s.side]=key
    this.refresh()
  }
  swap(){
    const s=this.state
    ;[s.left,s.right]=[s.right,s.left]
    s.ratio=1-s.ratio
    this.refresh()
  }
  refresh(){
    const a=this.a,{left,right,side}=this.state
    a.resetSelection();a.hiddenParts.clear()
    a.layer=this.state[side]
    a.shown=new Set([...layers[left].visible,...layers[right].visible])
    a.renderIndex();a.update();a.styleScene(true)
    a.$('speech').textContent=`Слева ${layers[left].ru}, справа ${layers[right].ru}`
  }
  render(){
    const a=this.a,$=a.$
    const active=this.active
    $('atlas').classList.toggle('comparing',active)
    $('split').hidden=$('compareBar').hidden=!active
    a.btn('compare').hidden=a.btn('restore').hidden=active
    $('layerTitle').textContent=active?(this.state.side==='left'?'Слой слева':'Слой справа'):'Видимые слои'
    if(!active)return
    for(const b of $('compareBar').querySelectorAll('[data-side]')){
      const side=b.dataset.side,key=this.state[side],title=layers[key].ru
      b.innerHTML=`<i class="swatch" style="--swatch:${layers[key].tint}"></i>${title} ${icon('down',13)}`
      b.setAttribute('aria-label',(side==='left'?'Слой слева, ':'Слой справа, ')+title)
      b.setAttribute('aria-pressed',String(side===this.state.side))
    }
    this.position()
  }
}
