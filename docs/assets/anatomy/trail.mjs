import {sample} from './route-data.mjs'
import {clamp} from './stage.mjs'
import {RouteVolume} from './flow.mjs'
import {branchPoint} from './conduit.mjs'

const red='#ff685e',blue='#55bdff',gold='#ffd46e',dark='#0d1822'
export function tint(step,fraction){
  if(step.kind==='nerve')return gold
  if(step.kind==='oxy')return red
  if(step.kind==='deoxy')return blue
  const u=clamp((step.kind==='gain'?fraction:1-fraction)*1.5-.25,0,1)
  return 'rgb('+[85+170*u,189-85*u,255-161*u].map(Math.round).join(',')+')'
}
export function dot(c,x,y,r,color,border,width=1.5){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI)
  c.fillStyle=color;c.fill()
  if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
export function stroke(c,path,color,width,alpha=1){
  c.globalAlpha=alpha
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke(path)
  c.globalAlpha=1
}
export function position(s,t){
  const [i,f]=sample(s,t),a=s.pixels[i],b=s.pixels[i+1]
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:Math.atan2(b.y-a.y,b.x-a.x)}
}
function label(c,{x,y},letter,side){
  const width=letter.length>1?17:11
  const tx=x+side*(width+15),ty=y-17
  c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty)
  c.strokeStyle='white';c.lineWidth=1.25;c.stroke()
  dot(c,x,y,4,dark,'white')
  dot(c,tx,ty,width,'#13232e','white')
  c.textAlign='center'
  c.font='bold 12px system-ui'
  c.textBaseline='middle'
  c.fillStyle='white'
  c.fillText(letter,tx,ty)
}
function paintPoint(c,p,color,nerve,size){
  c.save()
  c.translate(p.x,p.y);c.rotate(p.angle)
  if(nerve)dot(c,0,0,size,'#fffada',color,1.3)
  else {
    c.scale(1,.72)
    dot(c,0,0,size,color,'#fff9',1)
    dot(c,0,0,size*.51,'#3b12234a')
    dot(c,-.38*size,-.39*size,.19*size,'#fffa')
  }
  c.restore()
}
function landmark(c,point,kind,progress){
  c.save()
  c.translate(point.x,point.y)
  c.lineCap=c.lineJoin='round'
  const size=progress*2+5
  if(kind==='cross'){
    c.rotate(Math.PI/4)
    c.fillStyle='#192535';c.strokeStyle='#ffcb6f';c.lineWidth=1.35
    c.fillRect(-size,-size,2*size,2*size);c.strokeRect(-size,-size,2*size,2*size)
    c.beginPath();c.moveTo(-2.6,0);c.lineTo(2.6,0);c.moveTo(0,-2.6);c.lineTo(0,2.6)
    c.stroke()
  }else{
    dot(c,0,0,size,'#231e1a','#ffd476',1.45)
    dot(c,0,0,size*.48,progress>.1?'white':'#ffc65b')
  }
  if(progress>.001){
    c.globalAlpha=progress
    dot(c,0,0,size+15*(1-progress),'#ffdf6712','#ffd579',1.5)
  }
  c.restore()
}
function pulse(c,steps,head,index,t,width){
  const active=steps[index],nerve=active.kind==='nerve'
  const hue=tint(active,(t-active.start)/active.seconds)
  if(nerve)for(const step of steps){
    if(step.transfer&&step!==steps.at(-1))landmark(c,step.pixels.at(-1),step.transfer,Math.max(0,1-Math.abs(t-step.end)/.68))
  }
  const {x,y}=head
  if(nerve&&width<9){
    const tail=new Path2D()
    let j=index
    for(let i=0;i<36;i++){
      const u=Math.max(0,t-i*.021)
      while(j>0&&u<steps[j].start)j--
      const p=position(steps[j],u)
      tail.lineTo(p.x,p.y)
      if(!u)break
    }
    stroke(c,tail,'#c7fdff',1.45,.64)
  }
  const r=nerve?clamp(width*1.86,23,70):clamp(width*.54,15,37),glow=c.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,'#ffffff')
  glow.addColorStop(.31,hue)
  glow.addColorStop(1,'#ffffff00')
  c.globalAlpha=nerve?(width>13?.36:.74):(width>15?.082:.31)
  dot(c,x,y,r,glow)
  c.globalAlpha=1
  if(nerve){
    if(width<11)dot(c,x,y,3.8,'#ffffee','#fdd474',1.05)
  }
  else {
    const r=clamp(width*.176+3.1,7.6,48.)
    dot(c,x,y,r,'#fff0','#210c18b3',2.55)
    dot(c,x,y,r,'#fff0','#ffe9b9',1.22)
  }
}
// Reproject only after a camera change. The static WebGL model can remain
// untouched while playback animates a thin, see-through trajectory above it.
export class Trail{
  constructor(canvas){
    this.canvas=canvas
    this.ctx=canvas.getContext('2d')
    this.under=document.createElement('canvas')
    this.base=this.under.getContext('2d')
  }
  clear(){
    this.volume?.dispose()
    this.volume=null
    this.canvas.width=this.under.width=1
    this.steps=this.dots=this.lines=null
  }
  project(stage,steps,dots,curves){
    const {W,H,dpr}=stage
    if(!W||!H||!steps?.length)return
    const width=Math.round(W*dpr),height=Math.round(H*dpr)
    for(const canvas of [this.canvas,this.under]){
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height
      }
    }
    const c=this.base
    this.dpr=dpr;this.w=W;this.h=H
    c.setTransform(dpr,0,0,dpr,0,0)
    c.clearRect(0,0,W,H)
    c.lineJoin=c.lineCap='round'
    this.steps=steps
    this.lines=null
    this.dots=dots?.map(([id,node])=>({id,...stage.projected(node.at)}))
    if(this.dots){
      if(curves){
        const {right:r,up:u,scale,cx,cy,nav:{c:[a,b,d]}}=stage
        this.lines=curves.map(({edge,line})=>{
          const path=new Path2D()
          const pixels=edge.points.map(([x,y,z])=>{
            x-=a;y-=b;z-=d
            const X=cx+scale*(r.x*x+r.y*y+r.z*z),Y=cy-scale*(u.x*x+u.y*y+u.z*z)
            path.lineTo(X,Y)
            return {x:X,y:Y}
          })
          stroke(c,path,dark,5,.85)
          stroke(c,path,tint(edge,.5),2.6,.96)
          return {edge,line,pixels}
        })
        return
      }
      this.dots.sort((a,b)=>b.depth-a.depth)
      for(const {x,y} of this.dots)dot(c,x,y,5,'#123c4ce8','#8ee5fc',1.8)
      return
    }
    if(!this.failed){
      try{
        this.volume||=new RouteVolume(stage,steps,this.forks,this.wave)
        this.volume.capture(this.following)
      }catch(error){
        this.fallback(error)
      }
    }
    let length=0
    for(const s of steps){
      s.flowStart=length
      length+=s.length
      s.pixels=s.points.map(v=>stage.projected(v))
      const path=s.path=new Path2D()
      for(const p of s.pixels)path.lineTo(p.x,p.y)
      const a=s.pixels[0],b=s.pixels.at(-1)
      if(s.kind==='loss'||s.kind==='gain'){
        s.color=c.createLinearGradient(a.x,a.y,b.x,b.y)
        s.color.addColorStop(0,tint(s,0));s.color.addColorStop(1,tint(s,1))
      }else s.color=tint(s,0)
      if(!this.volume){
        stroke(c,path,dark,5.6,.81)
        stroke(c,path,s.color,2.4,.84)
      }
    }
    this.totalLength=length
    this.scale=stage.scale
    const a=steps[0].pixels[0],b=steps.at(-1).pixels.at(-1)
    if(steps[0].from===steps.at(-1).to)label(c,a,'А/Б',1)
    else {
      const side=a.x>b.x?1:-1
      label(c,a,'А',side);label(c,b,'Б',-side)
    }
  }
  fallback(error){
    console.warn('Подсветка маршрута',error)
    this.volume?.dispose()
    this.volume=null
    this.failed=true
  }
  flow(c,t){
    // Sample one continuous 3D arc. A screen-space spacing would reverse
    // direction as the viewer rotates a loop through a side-on projection.
    const length=this.totalLength
    if(!length)return
    const count=clamp(Math.round(length*this.scale/41),4,180)
    const distance=length/count
    let i=0
    c.globalAlpha=.91
    for(let d=(t*1.35%1)*distance;d<length;d+=distance){
      while(i+1<this.steps.length&&d>=this.steps[i+1].flowStart)i++
      const s=this.steps[i],f=(d-s.flowStart)/Math.max(s.length,.0001)
      const point=position(s,s.start+f*s.seconds)
      if(point.x<-8||point.y<-8||point.x>this.w+8||point.y>this.h+8)continue
      paintPoint(c,point,tint(s,f),false,3.8)
    }
    c.globalAlpha=1
  }
  draw(t,index){
    const {ctx:c,w,h,dpr,steps}=this
    if(!steps)return
    c.setTransform(1,0,0,1,0,0)
    c.clearRect(0,0,this.canvas.width,this.canvas.height)
    c.drawImage(this.under,0,0)
    if(this.dots||!steps[index])return
    const s=steps[index],nerve=s.kind==='nerve'
    c.setTransform(dpr,0,0,dpr,0,0)
    c.lineCap=c.lineJoin='round'
    const p=position(s,t),color=tint(s,(t-s.start)/s.seconds)
    if(this.volume){
      try{
        if(this.volume.draw(t,s,this)){
          const current=this.volume.point(t,s)
          return pulse(c,steps,this.volume.stage.projected(current.at.toArray()),index,t,current.r*this.scale)
        }
      }catch(error){this.fallback(error)}
    }
    stroke(c,s.path,s.color,10,.23)
    stroke(c,s.path,s.color,4.4)
    if(this.cells&&!nerve)this.flow(c,t)
    if(p.x<-50||p.y<-50||p.x>w+50||p.y>h+50)return
    const tail=nerve?.48:1.55
    let j=index
    for(let i=0;i<=(nerve?24:7);i++){
      const f=i/(nerve?24:7),u=t-f*tail
      if(u<0)break
      while(j>0&&u<steps[j].start)j--
      const step=steps[j],point=position(step,u)
      c.globalAlpha=(1-f)*.94
      paintPoint(c,point,tint(step,(u-step.start)/step.seconds),nerve,nerve?4-2*f:5-2*f)
    }
    c.globalAlpha=1
    const r=nerve?29:22,glow=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r)
    glow.addColorStop(0,'#ffffff')
    glow.addColorStop(.26,color)
    glow.addColorStop(1,'#ffffff00')
    dot(c,p.x,p.y,r,glow)
    dot(c,p.x,p.y,nerve?5:7,nerve?'#fff':color,'white',2)
    if(!nerve)paintPoint(c,p,color,false,6.6)
  }
  // With nearby or superimposed vessels the chooser disambiguates the hit.
  nearby(x,y){
    return this.dots.map(p=>({id:p.id,d:Math.hypot(x-p.x,y-p.y)}))
      .filter(p=>p.d<17).sort((a,b)=>a.d-b.d).map(p=>p.id)
  }
  lineHits(x,y){
    const hits=[]
    for(const {edge,line,pixels} of this.lines||[]){
      let offset,d=13
      for(let j=1;j<pixels.length;j++){
        const a=pixels[j-1],b=pixels[j],dx=b.x-a.x,dy=b.y-a.y
        const u=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
        const dist=Math.hypot(x-a.x-u*dx,y-a.y-u*dy)
        if(dist>=d)continue
        const [start,end]=edge.offsets||[0,pixels.length-1]
        const lo=j===1?start:Math.floor(start)+j-1
        const hi=j===pixels.length-1?end:Math.floor(start)+j
        offset=clamp(lo+(hi-lo)*u,start+.00001,end-.00001)
        d=dist
      }
      if(offset!==undefined)hits.push({line,offset,d,edge})
    }
    hits.sort((a,b)=>a.d-b.d)
    return hits.filter(h=>h.d<=hits[0].d+3)
  }
  sideBranches(){
    const u=this.volume?.uniforms
    if(!this.following||!this.branches||!u?.branches.value)return []
    const stage=this.volume.stage,[,top,,bottom]=stage.bounds
    return this.volume.groups.filter(g=>{
      if(!g.source||Math.abs(g.junction-u.head.value)>u.distal.value*.83)return false
      for(const f of [.48,.27,.68,.13]){
        const row=g.source[Math.round((g.out?f:1-f)*(g.source.length-1))]
        const {x,y}=stage.projected(row.at.toArray())
        if(x>2&&x<this.w-2&&y>top-3&&y<this.h-bottom+4)return true
      }
      return false
    }).sort((a,b)=>Math.abs(a.junction-u.head.value)-Math.abs(b.junction-u.head.value))
  }
  branchHits(x,y){
    const hits=[],all=x===undefined
    for(const g of this.sideBranches()){
      const rows=g.source,length=rows.at(-1).length
      let s=length*.55,d=Infinity
      if(!all){
        let last
        for(const row of rows){
          const point=this.volume.stage.projected(row.at.toArray())
          if(last){
            const dx=point.x-last.x,dy=point.y-last.y
            const f=clamp(((x-last.x)*dx+(y-last.y)*dy)/(dx*dx+dy*dy||1),0,1)
            const gap=Math.hypot(x-last.x-f*dx,y-last.y-f*dy)
            const u=last.s+f*(row.length-last.s),at=g.out?u:length-u
            if(gap<d&&gap<clamp(row.r*this.scale,12,56)&&at>length*.08&&at<length*.89){
              s=at;d=gap
            }
          }
          last={...point,s:row.length}
        }
        if(!isFinite(d))continue
      }
      hits.push({...branchPoint(g,s),distance:s,d})
    }
    if(all||!hits.length)return hits
    hits.sort((a,b)=>a.d-b.d)
    if(this.nearest(x,y,this.steps,Math.min(18,hits[0].d+2)))return []
    return hits.filter(h=>h.d<=hits[0].d+5)
  }
  nearest(x,y,steps=this.steps,best=14){
    let hit
    for(const [index,s] of steps.entries()){
      for(let i=1;i<s.pixels.length;i++){
        const a=s.pixels[i-1],b=s.pixels[i],dx=b.x-a.x,dy=b.y-a.y
        const f=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
        const d=Math.hypot(x-a.x-f*dx,y-a.y-f*dy)
        if(d>best)continue
        best=d
        const at=s.lengths[i-1]+f*(s.lengths[i]-s.lengths[i-1])
        hit={index,t:s.start+s.seconds*at/(s.length||1)}
      }
    }
    return hit
  }
}
