import * as T from './three.mjs'
import {AnatomyMeshes} from './geometry.mjs'
const V=T.Vector3, rad=Math.PI/180
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
export const movable=()=>!document.body.classList.contains('motion-off')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
export const home=()=>({az:16,el:2,c:[0,-4,858],w:744,h:1800,zoom:1})
const shortest=(from,to)=>((to-from)%360+540)%360-180
const mix=(from,to,f)=>from+(to-from)*f
export function boxView(box,az=24,el=6,padding=1.28) {
  const size=box.slice(3).map((n,i)=>n-box[i])
  const c=size.map((n,i)=>box[i]+n*.5)
  const a=az*rad,b=el*rad
  const proj=(x,y,z)=>Math.abs(x)*size[0]+Math.abs(y)*size[1]+Math.abs(z)*size[2]
  const w=proj(Math.cos(a),Math.sin(a),0),h=proj(-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b))
  const min=Math.max(12,Math.max(...size)*.22)
  return {az,el,c,w:Math.max(min,w*padding),h:Math.max(min,h*padding),zoom:1}
}
export class Stage {
  constructor(canvas,veil,items,signal,hooks) {
    this.canvas=canvas
    this.veil=veil
    this.items=items
    this.signal=signal
    this.hooks=hooks
    this.r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
    this.r.setClearColor(0,0)
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,6600)
    this.assets=new AnatomyMeshes(this.scene,items,signal)
    this.right=new V()
    this.up=new V()
    this.direction=new V()
    this.nav=home()
    this.sample=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
    this.state=0
    this.zooming=false
    this.coarse=false
    this.listeners()
    this.ro=new ResizeObserver(()=>this.resize())
    this.ro.observe(canvas)
    this.resize()
  }
  resize(){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(!w||!h||this.signal.aborted)return
    this.W=w;this.H=h
    this.dpr=Math.min(devicePixelRatio||1,2.1,Math.sqrt(3050000/(w*h)))
    this.dpr=Math.max(.6,this.dpr)
    // The Windows port of WebKit can stop compositing a WebGL surface after
    // reallocating its backing store. Keep that surface stable across panels.
    // Framing and hit testing still use the real CSS viewport, below.
    if(navigator.vendor==='Apple Computer, Inc.'&&navigator.platform.startsWith('Win')){
      if(!this.stableSurface){
        const side=Math.min(1700,Math.ceil(Math.max(w,h)*this.dpr))
        this.r.setDrawingBufferSize(side,side,1)
        this.stableSurface=true
      }
    }else this.r.setDrawingBufferSize(w,h,this.dpr)
    const s=Math.min(1.08,820/Math.max(w,h))
    const pw=Math.max(1,Math.round(w*s)),ph=Math.max(1,Math.round(h*s))
    this.sample.setSize(pw,ph)
    this.pixels=new Uint8Array(pw*ph*4)
    this.pickIds=new Uint16Array(pw*ph)
    this.layout(true)
  }
  layout(immediate=false){
    if(!this.W)return
    const goal=this.hooks.bounds(this.W,this.H)
    const old=this.reflow?.goal||this.bounds
    if(!immediate&&old&&goal.every((v,i)=>v===old[i]))return
    if(!immediate&&this.loaded&&this.bounds&&movable()){
      this.reflow={initial:this.bounds.slice(),goal,start:performance.now()}
    }else{
      this.bounds=goal;this.reflow=null
    }
    this.request()
  }
  async setStyle(options,transition=false) {
    const turn=++this.state
    const layers=options.heart?[]:this.assets.streams(options)
    const current=()=>turn===this.state&&!this.signal.aborted
    const cached=layers.every(k=>this.assets.objects.get(k).coarse)&&(!options.site||this.assets.patch)&&(!options.heart||this.assets.heart)
    let preview=false
    if(!cached)this.hooks.loading(true)
    try{
      if(options.heart&&!this.assets.heart){
        this.assets.heartLoading||=import('./cardiac.mjs').then(mod=>mod.staticHeart(this)).finally(()=>{this.assets.heartLoading=null})
        this.assets.heart=await this.assets.heartLoading
      }
      await this.assets.load(layers,true)
      if(options.site)await this.assets.loadSites()
      if(!current())return
      if(transition&&movable()&&this.loaded)this.capture()
      this.assets.style(options)
      this.loaded=true
      preview=true
      this.hooks.loading(false)
      this.request()
      const hadAll=layers.every(k=>this.assets.objects.get(k).detail)
      if(!hadAll){
        await this.assets.load(layers,false)
        if(current())this.request()
      }
      if(current())this.hooks.detail()
    }catch(error){
      if(current()&&error.name!=='AbortError'){
        this.loaded=preview
        this.hooks.error(error,preview)
      }
    }
  }
  capture(){
    const context=this.veil.getContext('2d')
    if(!context)return
    this.veil.getAnimations().forEach(a=>a.cancel())
    this.veil.width=this.canvas.width
    this.veil.height=this.canvas.height
    this.draw(true)
    context.drawImage(this.canvas,0,0)
    const a=this.veil.animate([{opacity:1},{opacity:0}],{duration:320,easing:'cubic-bezier(.23,1,.32,1)'})
    a.onfinish=()=>{this.veil.width=this.veil.height=1}
  }
  // Compute one orthographic frame in world units. The same transform drives the
  // image, occlusion map, gesture pivot, markers and captions.
  transform() {
    this.hooks.beforeView?.()
    const {az,el,w,h,c,zoom}=this.nav
    const [left,top,right,bottom]=this.bounds
    const usableW=Math.max(65,this.W-left-right),usableH=Math.max(65,this.H-top-bottom)
    this.scale=clamp(Math.min(usableW/w,usableH/h)*zoom,.047,this.hooks.lockCenter?.()?520:110)
    this.cx=left+usableW*.5
    this.cy=top+usableH*.5
    const split=this.assets.comparison?.control
    if(split)split.clip=left===right?split.ratio:(left+split.ratio*usableW)/this.W
    const a=rad*az,b=rad*el
    this.direction.set(Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b))
    this.up.set(-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b))
    this.right.crossVectors(this.up,this.direction)
    const camera=this.camera
    camera.position.fromArray(c).addScaledVector(this.direction,3200)
    camera.up.copy(this.up)
    camera.lookAt(...c)
    camera.left=-this.cx/this.scale
    camera.right=(this.W-this.cx)/this.scale
    camera.top=this.cy/this.scale
    camera.bottom=(this.cy-this.H)/this.scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  projected(point){
    const p=new V(...point).project(this.camera)
    return {x:(1+p.x)*this.W*.5,y:(1-p.y)*this.H*.5,depth:p.z}
  }
  sectionPlane(){
    if(!this.section)return
    const {box,ratio}=this.section
    const d=this.direction.toArray()
    let mid=0,radius=0
    for(let i=0;i<3;i++){
      mid+=d[i]*(box[i]+box[i+3])*.5
      radius+=Math.abs(d[i])*(box[i+3]-box[i])*.5
    }
    return new T.Vector4(...d,mid+radius*(1-2*ratio))
  }
  draw(moving) {
    if(!this.bounds||!this.loaded||this.signal.aborted)return
    this.transform()
    this.assets.prepare(moving,false,this.scale,this.canvas.width,this.sectionPlane())
    // The mask and bone are quantized on different grids. A small depth
    // offset prevents flicker without moving the orthographic projection.
    if(this.assets.patch?.visible){
      this.assets.patch.position.fromArray(this.assets.site.at).addScaledVector(this.direction,.04)
    }
    this.r.render(this.scene,this.camera)
  }
  request() {
    this.fresh=false
    if(this.frame||this.signal.aborted)return
    this.frame=requestAnimationFrame(time=>this.paint(time))
  }
  paint(t) {
    this.frame=0
    if(!this.W||!this.loaded||this.signal.aborted)return
    if(this.reflow){
      const {initial,goal,start}=this.reflow
      const x=clamp((t-start)/285,0,1)
      this.bounds=initial.map((n,i)=>mix(n,goal[i],1-(1-x)**3))
      if(x===1)this.reflow=null
    }
    if(this.flight){
      const {initial,goal,start,duration,arc}=this.flight
      const x=clamp((t-start)/duration,0,1)
      const u=x*x*(3-2*x)
      const lift=arc*4*u*(1-u)
      const span=(a,b)=>Math.exp(mix(Math.log(a/initial.zoom),Math.log(b/goal.zoom),u))+lift
      this.nav.az=initial.az+shortest(initial.az,goal.az)*u
      this.nav.el=mix(initial.el,goal.el,u)
      this.nav.w=span(initial.w,goal.w)
      this.nav.h=span(initial.h,goal.h)
      this.nav.zoom=1
      this.nav.c=initial.c.map((n,i)=>mix(n,goal.c[i],u))
      if(x>=1){this.nav=goal;this.flight=null}
    }
    if(this.inertia){
      const {az,el,last}=this.inertia
      const dt=clamp(t-last,0,40)
      const f=Math.exp(-dt/115)
      this.orbit(az*115*(1-f),el*115*(1-f))
      this.inertia={az:az*f,el:el*f,last:t}
      if(Math.hypot(az,el)*f<.007)this.inertia=null
    }
    const moving=!!(this.flight||this.reflow||this.inertia||this.dragging||this.zooming||this.sliding)
    this.draw(moving)
    this.hooks.frame(moving)
    if(moving){
      clearTimeout(this.idle)
      if(this.flight||this.reflow||this.inertia)this.request()
      return
    }
    clearTimeout(this.idle)
    this.idle=setTimeout(()=>{
      if(!this.signal.aborted&&!this.frame&&this.hooks.needsPins()){
        this.sampleScene()
        this.hooks.pins(this.positions())
      }
    },45)
  }
  stop(){
    this.flight=this.inertia=null
    clearTimeout(this.scrollEnd)
    this.zooming=false
  }
  go(target,immediate=false) {
    this.stop()
    const goal={...target,c:target.c.slice(),zoom:target.zoom||1}
    if(!immediate&&movable()&&this.loaded){
      const initial={...this.nav,c:this.nav.c.slice()}
      const delta=Math.hypot(...goal.c.map((n,i)=>n-initial.c[i]))
      const spans=Math.max(initial.h/initial.zoom,initial.w/initial.zoom,goal.h/goal.zoom,goal.w/goal.zoom)
      const arc=Math.max(0,delta-spans*.68)*.83
      const duration=clamp(325+135*delta/spans+Math.abs(shortest(initial.az,goal.az))*.57,340,585)
      this.flight={initial,goal,start:performance.now(),duration,arc}
    }else this.nav=goal
    this.request()
  }
  orbit(x,y) {
    this.nav.az=(this.nav.az+x)%360
    this.nav.el=clamp(this.nav.el+y,-90,90)
  }
  shift(dx,dy){
    if(!this.scale)return
    const c=new V(...this.nav.c).addScaledVector(this.right,-dx/this.scale).addScaledVector(this.up,dy/this.scale)
    this.nav.c=[clamp(c.x,-640,640),clamp(c.y,-640,640),clamp(c.z,-330,2000)]
  }
  magnify(factor,x=this.cx,y=this.cy){
    this.stop()
    if(!this.scale)return
    const tracking=this.hooks.lockCenter?.()
    factor=tracking?clamp(factor,.28/this.nav.zoom,Math.min(520/this.scale,4.35/this.nav.zoom)):
      clamp(factor,.072/this.scale,100/this.scale)
    this.nav.zoom*=factor
    if(!tracking)this.shift((1-1/factor)*(x-this.cx),(1-1/factor)*(y-this.cy))
    this.transform()
    this.zooming=true
    clearTimeout(this.scrollEnd)
    this.scrollEnd=setTimeout(()=>{this.zooming=false;this.request()},115)
    this.request()
  }
  // RG stores a 16-bit part ID, BA is true scene depth. This avoids thousands
  // of per-mesh raycasts on the main thread and never labels the far side.
  sampleScene(){
    if(this.fresh||!this.loaded||this.signal.aborted)return
    const {sample,r,pixels,pickIds}=this
    this.transform()
    this.assets.prepare(this.scale<1.18,true,this.scale,this.sample.width,this.sectionPlane())
    r.setRenderTarget(sample)
    try{
      r.render(this.scene,this.camera)
      r.readRenderTargetPixels(sample,0,0,sample.width,sample.height,pixels)
    }finally{r.setRenderTarget(null)}
    for(let i=0,k=0;i<pickIds.length;i++,k+=4)pickIds[i]=pixels[k]+pixels[k+1]*256
    this.fresh=true
  }
  pointAt(i){
    const width=this.sample.width,height=this.sample.height
    const x=(i%width+.5)/width,y=(Math.floor(i/width)+.5)/height
    const z=(this.pixels[4*i+2]+this.pixels[4*i+3]*256)/65535*2-1
    const at=new V(x*2-1,y*2-1,z).unproject(this.camera).toArray()
    return {id:this.pickIds[i],x:x*this.W,y:(1-y)*this.H,at,depth:z}
  }
  hit(x,y,tolerance=0) {
    if(!this.loaded)return null
    this.sampleScene()
    const {width:w,height:h}=this.sample
    const u=clamp(Math.floor(x*w/this.W),0,w-1),v=clamp(Math.floor((1-y/this.H)*h),0,h-1)
    if(this.pickIds[v*w+u])return this.pointAt(v*w+u)
    if(!tolerance)return null
    const t=Math.max(1,Math.ceil(tolerance*w/this.W))
    let max=t*t,best=-1
    for(let j=Math.max(v-t,0);j<=Math.min(v+t,h-1);j++){
      for(let i=Math.max(u-t,0);i<=Math.min(u+t,w-1);i++){
        const d=(i-u)**2+(j-v)**2
        if(d<=max&&this.pickIds[j*w+i]){best=j*w+i;max=d}
      }
    }
    return best>=0?this.pointAt(best):null
  }
  positions(){
    const {pickIds:ids,sample:{width:w,height:h}}=this
    const sx=new Float64Array(4096),sy=new Float64Array(4096),area=new Uint32Array(4096)
    for(let i=0;i<ids.length;i++){
      const id=ids[i]
      if(!id)continue
      sx[id]+=i%w;sy[id]+=Math.floor(i/w);area[id]++
    }
    const score=new Float64Array(4096).fill(Infinity),best=new Int32Array(4096).fill(-1)
    for(let i=1;i<area.length;i++)if(area[i]){sx[i]/=area[i];sy[i]/=area[i]}
    for(let i=0;i<ids.length;i++){
      const id=ids[i]
      if(!id)continue
      const x=i%w,y=Math.floor(i/w)
      let d=(x-sx[id])**2+(y-sy[id])**2
      if(d>score[id])continue
      if(ids[i-w]!==id||ids[i+w]!==id||ids[i-1]!==id||ids[i+1]!==id)d+=area[id]*.45
      else if(ids[i-3*w]!==id||ids[i+3*w]!==id||ids[i-3]!==id||ids[i+3]!==id)d+=area[id]*.12
      if(d<score[id]){best[id]=i;score[id]=d}
    }
    const result=new Map()
    for(let i=1;i<best.length;i++)if(best[i]>=0){
      result.set(i,{...this.pointAt(best[i]),area:area[i]*(this.W/w)*(this.H/h)})
    }
    return result
  }
  listeners(){
    const c=this.canvas,on=(name,fn,opts={})=>c.addEventListener(name,fn,{...opts,signal:this.signal})
    const pointers=new Map()
    const coords=e=>{const r=c.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
    const pinch=()=>{
      const [a,b]=pointers.values()
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(4,Math.hypot(b.x-a.x,b.y-a.y))}
    }
    let down,lastTap,velocity,pan,hadPinch,marker
    on('contextmenu',e=>e.preventDefault())
    const begin=e=>{
      if(!this.loaded||pointers.size>=2)return
      this.stop()
      c.setPointerCapture(e.pointerId)
      const pt=coords(e)
      pointers.set(e.pointerId,pt)
      if(pointers.size===2){
        hadPinch=true;this.dragging=true;velocity=null
        this.hooks.manual('zoom')
        this.request()
      }else{
        marker=e.target.closest('[data-marker]')?.dataset.marker
        hadPinch=false
        pan=e.button!==0||e.shiftKey||this.panMode
        down=pt
        velocity={az:0,el:0,last:performance.now()}
      }
    }
    // Both touches must use the same coordinate system, including a finger
    // that starts on a label. A tap still opens the native button's card.
    on('pointerdown',begin)
    this.hooks.markers?.addEventListener('pointerdown',begin,{signal:this.signal})
    const move=e=>{
      if(!pointers.has(e.pointerId))return
      const p=coords(e),old=pointers.get(e.pointerId)
      if(pointers.size===2){
        const prev=pinch()
        pointers.set(e.pointerId,p)
        const now=pinch()
        this.magnify(now.d/prev.d,prev.x,prev.y)
        if(!this.hooks.lockCenter?.())this.shift(now.x-prev.x,now.y-prev.y)
        this.request()
        return
      }
      if(!this.dragging&&Math.hypot(p.x-down.x,p.y-down.y)<(e.pointerType==='touch'?6:3))return
      pointers.set(e.pointerId,p)
      this.dragging=true
      const dx=p.x-old.x,dy=p.y-old.y
      if(pan||hadPinch){
        if(pan||!this.hooks.lockCenter?.())this.shift(dx,dy)
      }
      else{
        const rate=clamp(200/Math.min(this.W,this.H),.23,.56)
        const az=-dx*rate,el=dy*rate
        this.orbit(az,el)
        const time=performance.now(),dt=Math.max(9,time-velocity.last)
        velocity={az:mix(velocity.az,az/dt,.53),el:mix(velocity.el,el/dt,.53),last:time}
      }
      this.hooks.manual(pan?'pan':hadPinch?'zoom':'orbit')
      this.request()
    }
    on('pointermove',move)
    const release=e=>{
      if(!pointers.has(e.pointerId))return
      pointers.delete(e.pointerId)
      if(pointers.size)return
      const moved=this.dragging
      this.dragging=false
      if(e.type==='pointerup'){
        const t=performance.now()
        if(!moved&&!hadPinch&&marker!==undefined){
          this.hooks.marker(marker)
          lastTap=null
        }else if(!moved&&!hadPinch){
          const p=coords(e)
          if(this.hooks.tap?.(p.x,p.y)){lastTap=null;this.request();return}
          const double=lastTap&&t-lastTap.t<320&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<23
          const hit=this.hit(p.x,p.y,e.pointerType==='touch'?10:4)
          if(double){
            if(hit)this.hooks.select(hit,true)
            else this.magnify(1.8,p.x,p.y)
            lastTap=null
          }else{
            this.hooks.select(hit,false)
            lastTap={...p,t}
          }
        }else if(!pan&&velocity&&movable()&&t-velocity.last<65&&Math.hypot(velocity.az,velocity.el)>.007){
          this.inertia={az:clamp(velocity.az,-.23,.23),el:clamp(velocity.el,-.18,.18),last:t}
        }
      }
      this.request()
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(type,release)
    // WebKit can acknowledge capture on the canvas yet send pointerup to
    // the original marker. The pointer map keeps both paths idempotent.
    for(const type of ['pointermove','pointerup','pointercancel'])
      this.hooks.markers?.addEventListener(type,type==='pointermove'?move:release,{signal:this.signal})
    on('wheel',e=>{
      e.preventDefault()
      this.hooks.manual('zoom')
      const p=coords(e),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.H:1)
      this.magnify(Math.exp(clamp(-dy*(e.ctrlKey?.009:.0018),-.6,.6)),p.x,p.y)
    },{passive:false})
    on('keydown',e=>{
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
      if(delta){
        this.stop()
        if(e.shiftKey)this.shift(delta[0]*22,-delta[1]*22)
        else this.orbit(delta[0]*9,delta[1]*9)
        this.hooks.manual(e.shiftKey?'pan':'orbit');this.request()
      }else if(['+','=','-','_'].includes(e.key)){
        this.hooks.manual('zoom')
        this.magnify(e.key==='-'||e.key==='_'?.8:1.25)
      }
      else if(e.key==='Home'||e.key==='0')this.hooks.reset()
      else return
      e.preventDefault()
    })
    on('webglcontextlost',e=>{e.preventDefault();this.hooks.loading(true)})
    on('webglcontextrestored',()=>{this.hooks.loading(false);this.request()})
  }
  dispose(){
    this.ro.disconnect()
    cancelAnimationFrame(this.frame)
    clearTimeout(this.idle);this.stop()
    this.assets.dispose()
    this.sample.dispose()
    this.r.dispose()
    this.r.forceContextLoss()
  }
}
