import {clamp} from './stage.mjs'
import {sideTitle} from './library.mjs'

const prominent={
  organ:['Left ventricle','Superior lobe of right lung','Liver','Stomach','Kidney','Urinary bladder','Trachea','Gallbladder','Thyroid gland','Jejunum','Spleen','Ileum','Ascending colon','Pancreas'],
  artery:['Aortic arch','Abdominal aorta','Femoral artery','Brachial artery','Radial artery','Right common carotid artery','Anterior tibial artery','External iliac artery','Thoracic aorta','Left coronary artery'],
  vein:['Superior vena cava','Inferior vena cava (abdominal part)','Internal jugular vein','Femoral vein','Great saphenous vein','Cephalic vein','Basilic vein','Right renal vein','Coronary sinus'],
  central:['Precentral gyrus','Postcentral gyrus','Superior temporal gyrus','White matter of spinal cord','Medulla oblongata','Pons','Thalamus','Cuneate fasciculus'],
  nerve:['Median nerve','Sciatic nerve','Tibial nerve','Ulnar nerve','Radial nerve','Intercostal nerves','Femoral nerve','Trigeminal nerve (V)','Common fibular nerve','Cauda equina'],
  lymph:['Anterior axillary nodes','Cubital nodes','Deep popliteal nodes','Supraclavicular nodes','Lateral aortic nodes','Pretracheal nodes'],
  bone:['Frontal bone','Humerus','Hip bone','Femur','Tibia','Body of sternum','Clavicle','Scapula','Patella','Radius','Fibula','Mandible','Ulna','Parietal bone','Talus','Occipital bone','Sacrum','Calcaneus'],
  cartilage:['Costal cartilage of fifth rib','Thyroid cartilage','Lateral meniscus','Intervertebral disc L4-L5','Interpubic disc'],
  muscle:['Sternocostal head of pectoralis major muscle','Acromial part of deltoid muscle','Rectus abdominis muscle','Rectus femoris muscle','Tibialis anterior muscle','Temporalis muscle','Brachioradialis muscle','Sartorius muscle','Soleus muscle','Gluteus maximus muscle','Latissimus dorsi muscle','Long head of biceps brachii','Sternocleidomastoid muscle'],
  tendon:['Calcaneal tendon','Palmar aponeurosis','Tendon of Rectus femoris muscle','Epicranial aponeurosis','Iliotibial tract'],
  ligament:['Patellar ligament','Articular capsule of elbow joint','Inguinal ligament','Anterior longitudinal ligament','Interosseous membrane of leg','Annular ligament of radius'],
  skin:['Frontal region','Deltoid region','Pectoral region','Umbilical region','Palm','Anterior region of thigh','Anterior region of leg','Sole','Lumbar region','Scapular region']
}
const path=(d,cls='')=>{
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  line.setAttribute('d',d);line.setAttribute('class',cls)
  return line
}
const inside=(p,r,pad=0)=>p.x>r.x-pad&&p.x<r.x+r.w+pad&&p.y>r.y-pad&&p.y<r.y+r.h+pad
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export class Pins {
  constructor(owner) {
    this.a=owner
    this.$=owner.$
    this.locations=new Map()
    this.dot=this.$('selectedPin')
    this.wires=this.$('leaders')
    this.box=this.$('pins')
    this.clear()
  }
  clear(){
    this.locations.clear()
    this.box.replaceChildren()
    this.wires.replaceChildren()
    this.dot.hidden=true;this.$('tip').hidden=true
  }
  activate(id){
    const p=this.locations.get(id)
    if(p)this.a.choose(p.item,!!p.item.site,p.at)
  }
  frame(moving){
    const s=this.a.stage
    const cube=this.a.root.querySelector('.gimbal')
    if(cube)cube.style.transform='rotateX('+(-s.nav.el-13)+'deg) rotateY('+(-s.nav.az+4)+'deg)'
    if(moving){
      this.box.classList.add('away')
      this.wires.classList.add('away')
      this.dot.hidden=true
      this.$('tip').hidden=true
    }else if(!this.a.marked&&!this.a.selected)this.clear()
    this.placeCard()
  }
  anchor(item){
    const s=this.a.stage
    const spot=s.projected(item.at)
    if(spot.x<3||spot.x>s.W-3||spot.y<3||spot.y>s.H-3)return null
    const hit=s.hit(spot.x,spot.y,3)
    const tolerance=(item.skullItem?3.5:1.55)+1.4/s.scale
    if(hit&&(spot.depth-hit.depth)*3299>tolerance)return null
    if(!hit&&!item.skullItem)return null
    if(item.landmark&&item.parent!==hit?.id)return null
    if(item.skullItem){
      if(this.a.mode==='jaw'&&item.view[3]!=='jaw'&&item.tag!=='mandible')return null
      if(this.a.mode!=='jaw'&&item.view[3]==='jaw'&&!['mental-foramen','mandibular-body','mandibular-angle','mandibular-ramus'].includes(item.tag))return null
      if(item.members.length&&!item.members.some(i=>this.a.allowed(this.a.data.lookup.get(i))))return null
      if(!hit&&!['orbit','foramen-magnum','optic-canal','superior-orbital-fissure','inferior-orbital-fissure','jugular-foramen'].includes(item.tag))return null
      if(!hit){
        const delta=Math.abs(((s.nav.az-item.view[0]+540)%360+360)%360-180)
        if(delta>42&&Math.abs(item.view[1])<60||Math.abs(s.nav.el-item.view[1])>32)return null
      }
    }
    return {...spot,item,at:item.at}
  }
  selectedPosition(visible) {
    const {selected:item,pinnedPoint,stage:s}=this.a
    if(!item||item.surface)return null
    if(item.landmark||item.skullItem&&(!pinnedPoint||pinnedPoint===item.at))return this.anchor(item)
    const members=this.a.selectionIds()
    if(pinnedPoint){
      const xy=s.projected(pinnedPoint)
      if(xy.x>=0&&xy.x<s.W&&xy.y>=0&&xy.y<s.H){
        const hit=s.hit(xy.x,xy.y,3)
        if(hit&&members.has(hit.id)&&(xy.depth-hit.depth)*3299<3+2/s.scale)return xy
      }
    }
    return [...members].map(i=>visible.get(i)).filter(Boolean).sort((a,b)=>b.area-a.area)[0]
  }
  placeCard(anchor){
    const a=this.a,card=this.$('card')
    if(card.hidden||a.phone)return null
    const {W,H}=a.stage
    const top=a.short?43:a.compare.active?119:a.skull&&!a.isolated?110:!this.$('actionBar').hidden?113:66
    const bottom=a.short?6:this.$('dock').offsetHeight+(a.compact?20:38)
    if(!a.short)card.style.setProperty('--card-room',Math.max(118,H-top-bottom)+'px')
    const w=card.offsetWidth,h=card.offsetHeight
    const left=a.compact||W<960||!anchor||anchor.x>W*.47
    let x=left?(a.short?7:17):W-w-71
    const y=clamp((anchor?.y||H*.43)-h*.5,top,Math.max(top,H-bottom-h))
    if(!anchor&&this.cardPos&&this.a.selected===this.cardPos.item&&this.cardPos.W===W&&this.cardPos.H===H){
      x=this.cardPos.x
    }
    this.cardPos={item:a.selected,W,H,x,y}
    card.style.left=x+'px'
    card.style.top=y+'px'
    return {x,y,w,h}
  }
  layout(visible){
    const a=this.a,s=a.stage
    if(!s)return
    this.clear()
    this.box.classList.remove('away');this.wires.classList.remove('away')
    const {W,H}=s
    const selected=this.selectedPosition(visible)
    const card=this.placeCard(selected)
    const obstacles=[]
    if(card)obstacles.push(card)
    if(a.compare.active||!this.$('skinBar').hidden){
      for(const name of ['split','compareBar','skinBar']){
        const node=this.$(name)
        const r=node.getBoundingClientRect(),base=s.canvas.getBoundingClientRect()
        if(r.width)obstacles.push({x:r.left-base.left,y:r.top-base.top,w:r.width,h:r.height})
      }
    }
    for(const name of ['top','dock','angles','sectionBar','mobileRoutes']){
      const base=s.canvas.getBoundingClientRect(),r=a.$(name).getBoundingClientRect()
      if(r.width)obstacles.push({x:r.x-base.x,y:r.y-base.y,w:r.width,h:r.height})
    }
    if(a.phone&&a.selected)obstacles.push({x:0,y:H-this.$('card').offsetHeight-15,w:W,h:H})
    const occupied=[]
    if(selected&&selected.x>0&&selected.y>0&&selected.x<W&&selected.y<H){
      occupied.push(selected)
      const x=selected.x,y=selected.y
      this.dot.hidden=false
      this.dot.style.left=x+'px';this.dot.style.top=y+'px'
      let d
      const onPhone=a.phone||matchMedia('(max-width: 720px), (orientation: landscape) and (max-height: 540px) and (max-width: 1024px)').matches
      if(!onPhone&&card&&!inside(selected,card,2)){
        const right=x>card.x+card.w
        const endX=right?card.x+card.w:card.x,endY=clamp(y,card.y+27,card.y+card.h-25)
        const elbow=endX+(right?20:-20)
        d=`M${x} ${y} L${elbow} ${endY} H${endX}`
      }
      if(d)this.wires.append(path(d,'active'))
    }
    if(!a.marked)return
    const candidates=[],priorities=prominent[a.layer]
    if(a.skull){
      for(const item of a.data.sk){
        if(a.isolated&&a.isolated.tag!==item.tag)continue
        if(item===a.selected)continue
        const spot=this.anchor(item)
        if(spot)candidates.push(spot)
      }
    }else if(a.isolated?.together||a.isolated?.collection){
      for(const id of a.isolated.members){
        const item=a.data.lookup.get(id)
        if(item!==a.selected&&visible.has(id))candidates.push({...visible.get(id),item})
      }
      if(a.isolated.collection)candidates.sort((a,b)=>b.area-a.area)
    }else if(a.isolated){
      const spots=a.landmarksFor(a.isolated)
      for(const item of spots){
        if(item===a.selected)continue
        const p=this.anchor(item)
        if(p)candidates.push(p)
      }
    }else{
      const used=a.selectionIds(),split=a.compare.state
      for(const [id,p] of visible){
        const item=a.data.lookup.get(id)
        const primary=split?split[p.x<W*split.clip?'left':'right']:a.layer
        if(!item||item.layer!==primary||used.has(id))continue
        let priority=(prominent[primary]||priorities).indexOf(item.name)
        if(priority<0)priority=40
        const score=Math.sqrt(p.area)+(40-priority)*3-(item.group!==a.group&&a.group!=='all'?175:0)
        if(p.area<(primary==='lymph'?1.5:Math.max(3,Math.min(W,H)*.012)))continue
        candidates.push({...p,item,score})
      }
      candidates.sort((p,q)=>q.score-p.score)
    }
    const names=new Set()
    const max=a.short?5:a.phone?8:a.compact?10:14
    const separation=a.short?32:a.phone?44:Math.min(75,Math.max(37,H*.082))
    const labelled=!a.selected&&(!a.isolated||a.isolated.collection)&&!a.skull&&!a.short&&!a.compare.active&&W>=346
    const titleRects=[]
    let count=0,titles=0
    const labelMax=a.phone?2:W<735?3:5
    for(const point of candidates){
      if(count>=max)break
      const {x,y,item}=point
      const key=item.name||item.id
      if(names.has(key)||x<17||x>W-18||y<36||y>H-25)continue
      if(y<(a.skull&&!a.isolated?101:58)&&x<W*.35||y<58&&x>W-231)continue
      if(!a.short&&y>H-(this.$('dock').offsetHeight+32)&&x>W*.5-296&&x<W*.5+296)continue
      if(a.short&&y>H-59&&x<220)continue
      if(a.short&&x>W-92||x>W-70&&Math.abs(y-H*.5)<180)continue
      if(x>W-127&&y>H-90)continue
      if(obstacles.some(r=>inside(point,r,18))||occupied.some(p=>distance(point,p)<separation))continue
      const id=String(item.id)
      this.locations.set(id,point)
      const pin=document.createElement('button')
      pin.dataset.marker=id
      pin.className='pin'
      pin.style.left=x+'px';pin.style.top=y+'px'
      const name=(item.site?item.kindTitle+item.number+' · ':'')+item.ru+(item.side?' · '+sideTitle(item.side):'')
      pin.setAttribute('aria-label',name)
      const enter=()=>{
        if(pin.classList.contains('named'))return
        const tip=this.$('tip')
        tip.textContent=item.ru;tip.hidden=false
        tip.style.left=clamp(x-tip.offsetWidth/2,4,Math.max(4,W-tip.offsetWidth-5))+'px'
        tip.style.top=Math.max(2,y-tip.offsetHeight-17)+'px'
      }
      const leave=()=>this.$('tip').hidden=true
      pin.onpointerenter=e=>{if(e.pointerType!=='touch')enter()}
      pin.onpointerleave=leave;pin.onfocus=enter;pin.onblur=leave
      pin.onclick=leave
      this.box.append(pin)
      if(labelled&&titles<labelMax&&item.ru.length<=(a.phone?17:28)&&y>72&&y<H-143){
        const dir=x<W*.5?-1:1
        const gap=a.phone?18:clamp(W*.068,33,78)
        const cap=document.createElement('button')
        cap.className='pin-name';cap.dataset.marker=id
        cap.textContent=item.ru
        this.box.append(cap)
        const w=cap.offsetWidth,h=cap.offsetHeight
        const edge=x+dir*gap
        const pos={x:dir===1?edge:edge-w,y:y-h/2,w,h}
        const collides=titleRects.some(r=>Math.abs(pos.y-r.y)<h+19&&Math.abs(pos.x-r.x)<Math.max(w,r.w)+25)
        if(pos.x<9||pos.x+w>W-12||pos.x+w>W-69&&Math.abs(y-H*.5)<170||collides){
          cap.remove()
        }else{
          cap.style.left=pos.x+'px';cap.style.top=pos.y+'px'
          titleRects.push(pos);titles++;pin.classList.add('named')
          this.wires.append(path(`M${x} ${y} H${edge}`))
        }
      }
      names.add(key);occupied.push(point);count++
    }
  }
}
