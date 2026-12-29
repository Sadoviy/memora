import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {MeshoptDecoder} from './decoder.mjs'
import {Exercise} from './exercise.mjs'
import {muscleVertex,muscleFragment} from './muscle-light.mjs'
import {prepareSurface} from './muscle-surface.mjs'
import {eyeSection,eyeTransform} from './accommodation.mjs'

const vec=p=>new T.Vector3().fromArray(p)
const rad=Math.PI/180
const side=p=>p.specimen?'':p.side==='l'?'слева':p.side==='r'?'справа':''
export const muscleName=p=>[p.ru,side(p)].filter(Boolean).join(' ')

// The original atlas remains immutable. Each pose has a checked permutation
// matching the index traversal in Exercise, including the separate tendons.
export async function contractionData(signal){
  const res=await fetch(asset('contractions.bin'),{signal})
  if(!res.ok)throw Error('Не удалось получить движения мышц')
  const bytes=new Uint8Array(await res.arrayBuffer())
  const view=new DataView(bytes.buffer)
  const start=8+view.getUint32(4,true)
  if(view.getUint32(0,false)!==0x4d555331||start>=bytes.length)throw Error('Не удалось прочитать позы мышц')
  const {parts}=JSON.parse(new TextDecoder().decode(bytes.subarray(8,start)))
  await MeshoptDecoder.ready
  return {parts,read(id,n,rest){
    const row=parts[id]
    if(row.n!==n||!(row.scale>0)||row.at<0||row.bytes<1||start+row.at+row.bytes>bytes.length)throw Error('Поза не совпадает с мышцей '+id)
    const result=new Int16Array(4*n)
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(result.buffer),n,8,bytes.subarray(start+row.at,start+row.at+row.bytes))
    if(row.basis!=null){
      for(let i=0;i<n;i++){
        const corrections=view.getUint32(start+row.basis+4*i,true)
        const j=i*3
        rest[j]+=(corrections<<22>>22)/65536
        rest[j+1]+=(corrections<<12>>22)/65536
        rest[j+2]=(Math.round((rest[j+2]-860)*36)+(corrections<<2>>22)/1024)/36+860
      }
    }
    return result
  }}
}
export function isolated(part,data){
  const entry=data.parts[part.id]
  const agonists=[part.id,...entry.companions]
  const parts=[...new Set(agonists.flatMap(id=>[id,...data.parts[id].tendons]))]
  return {...entry,parts,agonists,antagonists:[],id:'muscle-'+part.id,ru:muscleName(part),rig:{},data}
}
function bind(action,source){
  const rows=[]
  for(const [id,rest] of source){
    if(action.field){rows.push({id,rest,...action.field(rest)});continue}
    const count=rest.length/3,values=action.data.read(id,count,rest),scale=action.data.parts[id].scale
    const delta=new Float32Array(rest.length),longitudinal=new Float32Array(count)
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++)delta[3*i+j]=scale*values[4*i+j]
      longitudinal[i]=values[4*i+3]/32766
    }
    rows.push({id,rest,delta,longitudinal})
  }
  function pose(u,output){
    for(const {id,rest,delta} of rows){
      const p=output.get(id)
      for(let i=0;i<p.length;i++)p[i]=rest[i]+u*delta[i]
    }
  }
  pose.rows=rows
  return pose
}

function layer(obj,rows,action){
  const g=obj.geometry,m=obj.material
  const flow=new Float32Array(g.attributes.position.count)
  const delta=new Float32Array(3*flow.length)
  let k=0
  for(const row of rows){
    if(k===flow.length||g.attributes.element.getX(k)!==row.id)continue
    flow.set(row.longitudinal,k)
    delta.set(row.delta,3*k)
    k+=row.longitudinal.length
  }
  if(k!==flow.length)throw Error('Ход волокон не соответствует поверхности')
  g.setAttribute('longitudinal',new T.BufferAttribute(flow,1))
  prepareSurface(obj,delta,action)
  m.vertexShader=muscleVertex
  m.fragmentShader=muscleFragment
  Object.assign(m.uniforms,{shortening:{value:0},reference:{value:0},exposure:{value:0},
    eyeCut:{value:0},optical:{value:({lens:1,zonule:2,processes:3})[obj.name]||0},
    silk:{value:obj.name==='tendon'?1:0},rings:{value:action.type==='ring'?1:0}})
  m.needsUpdate=true
  const still=obj.clone()
  still.geometry=g.clone()
  still.material=m.clone()
  still.material.uniforms.reference.value=2
  still.material.uniforms.colors.value=m.uniforms.colors.value
  still.renderOrder=2
  return still
}

// Project all extremes, including the tendon tips. For a slender specimen
// use the longer screen axis. Both poses always share scale and orientation.
function framing(rows,view,ratio,compare,orientation){
  const [a,b]=view.map(d=>d*rad)
  const front=new T.Vector3(Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b))
  const up=new T.Vector3(-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b))
  const right=new T.Vector3().crossVectors(up,front)
  const p=new T.Vector3(),pt=new T.Vector3(),box=new T.Box3()
  let xx=0,yy=0,xy=0,dx=0,dy=0,n=0
  for(const {rest,delta} of rows){
    for(let i=0;i<rest.length;i+=3){
      p.fromArray(rest,i)
      const x=p.dot(right),y=p.dot(up)
      xx+=x*x;xy+=x*y;yy+=y*y;dx+=x;dy+=y;n++
      box.expandByPoint(p)
      box.expandByPoint(p.add(pt.fromArray(delta,i)))
    }
  }
  xx-=dx*dx/n;xy-=dx*dy/n;yy-=dy*dy/n
  const anisotropy=Math.hypot(xx-yy,2*xy)/Math.max(.00001,xx+yy)
  const long=anisotropy>.52,wide=ratio>1.08
  const axis=.5*Math.atan2(2*xy,xx-yy),sign=axis<0?-1:1
  const tilt=wide?(compare?4:Math.min(24,Math.atan(.62/ratio)/rad)):(compare?85:76)
  const rotation=orientation||new T.Quaternion().setFromAxisAngle(front,long?sign*tilt*rad-axis:0)
  const center=box.getCenter(new T.Vector3())
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
  for(const {rest,delta} of rows){
    for(let i=0;i<rest.length;i+=3)for(let f=0;f<=1;f++){
      p.fromArray(rest,i).addScaledVector(pt.fromArray(delta,i),f).sub(center).applyQuaternion(rotation)
      const x=p.dot(right),y=p.dot(up)
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
    }
  }
  const w=Math.max(.5,xmax-xmin),h=Math.max(.5,ymax-ymin)
  const origin=center.clone().applyQuaternion(rotation).multiplyScalar(-1)
    .addScaledVector(right,-.5*(xmin+xmax)).addScaledVector(up,-.5*(ymin+ymax))
  const stacked=compare&&w/h>ratio
  const gap=Math.max(.055*Math.max(w,h),.19*Math.min(w,h))
  const offset=new T.Vector3()
  const widePair=compare&&!stacked
  const W=widePair?Math.max(2*w+gap,.82*h*ratio):w
  const H=stacked?Math.max(2*h+gap,.72*w/ratio):h
  if(compare)offset.copy(stacked?up:right).multiplyScalar(stacked?(H+gap)*.25:-(W+gap)*.25)
  return {origin,rotation,offset,stacked,w:W,h:H,ratio,view}
}

// This is an example path through the mesh, not a measured fascicle.
// Sample it once in the two poses so the line and the readout agree.
function strandGuide(entry){
  const closed=vec(entry.guide[0]).distanceTo(vec(entry.guide.at(-1)))<.02
  const smooth=pts=>{
    const path=(closed?pts.slice(0,-1):pts).map(vec)
    return new T.CatmullRomCurve3(path,closed).getPoints(64)
  }
  const rest=smooth(entry.guide),delta=smooth(entry.shortened).map((p,i)=>p.sub(rest[i]))
  const segment=new T.Vector3(),rate=new T.Vector3()
  function length(t){
    let s=0
    for(let i=1;i<rest.length;i++)s+=segment.subVectors(rest[i],rest[i-1])
      .addScaledVector(rate.subVectors(delta[i],delta[i-1]),t).length()
    return s
  }
  return {rest,delta,closed,length,total:length(0)}
}

function drawRuler(c,a,b,mm,active,width){
  const len=Math.hypot(b.x-a.x,b.y-a.y)
  if(len<18)return
  const dx=(b.y-a.y)/len,dy=(a.x-b.x)/len
  const color=active?'#ffe5ac':'#cdf0ff'
  const label=mm.toFixed(2).replace('.',',')+' мм'
  c.save()
  c.font='600 12px system-ui';c.textBaseline='middle';c.textAlign='center'
  const w=Math.ceil(c.measureText(label).width)+15
  const x=.5*(a.x+b.x),y=.5*(a.y+b.y)
  const gap=.5*w+8
  const side=dx>0?1:-1
  const shift=x+Math.abs(dx)*gap+.5*w>width-9?-side:side
  const tx=x+dx*gap*shift,ty=y+dy*gap*shift
  const path=new Path2D()
  path.moveTo(a.x,a.y);path.lineTo(b.x,b.y)
  for(const p of [a,b]){
    path.moveTo(p.x-dx*6,p.y-dy*6)
    path.lineTo(p.x+dx*6,p.y+dy*6)
  }
  c.lineWidth=4;c.strokeStyle='#101e2bdb';c.stroke(path)
  c.lineWidth=1.6;c.strokeStyle=color;c.stroke(path)
  c.beginPath();c.roundRect(tx-w/2,ty-11,w,22,7)
  c.fillStyle='#0c1825ed';c.fill()
  c.fillStyle=color;c.fillText(label,tx,ty)
  c.restore()
}

export class Contraction extends Exercise{
  constructor(a,exercise){
    super(a,exercise,bind)
    this.reference=new T.Group()
    this.path=strandGuide(exercise)
    for(const o of this.root.children)this.reference.add(layer(o,this.rig.rows,exercise))
    this.stage.scene.add(this.reference)
    if(exercise.eye){
      this.caps=[]
      for(const root of [this.root,this.reference])for(const mesh of root.children)this.caps.push({mesh,cut:eyeSection(mesh)})
    }
    this.compared=false
    this.contour=true
    this.studio=0
    this.applyStyle()
  }
  applyStyle(){
    const visible=this.compared||this.contour
    this.reference.visible=visible
    for(const obj of this.reference.children){
      const m=obj.material
      m.uniforms.reference.value=this.compared?1:2
      m.transparent=!this.compared
      m.depthWrite=this.compared
      m.side=this.compared?T.DoubleSide:T.FrontSide
      m.needsUpdate=true
    }
    for(const root of [this.reference,this.root])for(const obj of root.children)obj.material.uniforms.exposure.value=this.studio
    this.updateCaps(true)
    this.stage.request()
  }
  updateCaps(still=false){
    if(!this.caps)return
    for(const {mesh,cut} of this.caps){
      const ghost=mesh.parent===this.reference
      if(ghost&&!still)continue
      mesh.material.uniforms.eyeCut.value=this.cut?this.action.midZ:0
      cut.update(this.cut&&(!ghost||this.compared))
    }
  }
  ratio(){
    const {W,H,bounds:[l,t,r,b]}=this.stage
    return Math.max(65,W-l-r)/Math.max(65,H-t-b)
  }
  place(view,rotation){
    const turn=rotation||(this.action.eye?new T.Quaternion():undefined)
    const f=this.layout=framing(this.rig.rows,view,this.ratio(),this.compared,turn)
    this.root.quaternion.copy(f.rotation)
    this.root.position.copy(f.origin).sub(f.offset)
    this.reference.quaternion.copy(f.rotation)
    this.reference.position.copy(f.origin).add(f.offset)
    const [az,el]=view
    const pad=this.compared?1.22:1.12
    return {az,el,c:[0,0,0],w:f.w*pad,h:f.h*pad,zoom:1}
  }
  pose(close=false){
    const pose=this.place(this.cut?[0,79]:this.action.view)
    if(!close||this.compared)return pose
    if(this.action.eye)return {...pose,zoom:1.55}
    const {rest,delta}=this.path
    const line={rest:Float32Array.from(rest.flatMap(p=>p.toArray())),delta:Float32Array.from(delta.flatMap(p=>p.toArray()))}
    const frame=framing([line],this.action.view,this.layout.ratio,false,this.layout.rotation)
    const max=Math.max(frame.w,frame.h),r=frame.ratio
    // Keep a margin around the guide, especially when it represents just
    // one of the intercostal bundles or a sector of a broad attachment.
    const w=frame.w+.53*max,h=frame.h+.53*max
    if(Math.max(w/r,h)>Math.max(pose.w/r,pose.h)*.9)return {...pose,zoom:1.62}
    return {...pose,c:this.layout.origin.clone().sub(frame.origin).toArray(),w,h}
  }
  alignComparison(){
    const frame=this.layout
    if(!frame)return
    const nav=this.stage.nav,[az,el]=frame.view
    const resize=Math.abs(Math.log(this.ratio()/frame.ratio))>.075
    if(!resize&&(!this.compared||az===nav.az&&el===nav.el))return
    if(this.stage.flight)return
    const {w,h}=this.place([nav.az,nav.el],resize?null:frame.rotation)
    nav.w=w;nav.h=h
    if(resize){nav.c=[0,0,0];nav.zoom=1}
  }
  update(u){
    super.update(u)
    if(!this.reference)return
    if(this.action.eye){
      const {radial,axial,y,z}=eyeTransform(u)
      for(const obj of this.root.children){
        obj.scale.set(radial,axial,radial)
        obj.position.set(0,y,z)
      }
    }
    this.updateCaps()
    for(const root of [this.root,this.reference])for(const obj of root.children)obj.material.uniforms.shortening.value=u
  }
  drawGuide(canvas,visible){
    const {W,H,dpr}=this.stage
    canvas.hidden=!this.compared&&!visible
    if(canvas.hidden||!this.layout)return
    if(canvas.width!==Math.round(W*dpr))canvas.width=Math.round(W*dpr)
    if(canvas.height!==Math.round(H*dpr))canvas.height=Math.round(H*dpr)
    const c=canvas.getContext('2d')
    c.setTransform(dpr,0,0,dpr,0,0)
    c.clearRect(0,0,W,H)
    c.lineCap=c.lineJoin='round'
    const project=p=>this.stage.projected(p.toArray())
    const {offset,rotation,stacked}=this.layout
    const a=project(offset),b=project(offset.clone().multiplyScalar(-1))
    if(this.compared){
      c.font='600 12px system-ui'
      c.textAlign='left'
      c.textBaseline='middle'
      for(const [i,p]of [a,b].entries()){
        const title=i?'Сокращение':'В покое'
        const w=c.measureText(title).width
        const x=stacked?13:p.x-.5*w-9
        const y=stacked?Math.max(59,p.y-this.stage.scale*this.layout.h*.222):Math.max(61,this.stage.cy-this.stage.scale*this.layout.h*.52-12)
        if(x<4||x+w+18>W-45||y<50||y>H-this.a.$('player').offsetHeight-21)continue
        c.fillStyle='#0c161fd6'
        c.beginPath();c.roundRect(x,y-12,w+18,24,8);c.fill()
        c.fillStyle=i?'#ffbfaa':'#d7f0ff'
        c.fillText(title,x+9,y)
      }
    }
    if(!visible)return
    if(this.cut){
      for(const {mesh,cut} of this.caps){
        if(mesh.name!=='lens'||!this.compared&&mesh.parent===this.reference)continue
        const [lo,hi]=cut.ends
        if(!(hi>lo))continue
        const [start,end]=[lo,hi].map(y=>project(mesh.localToWorld(new T.Vector3(0,y,this.action.midZ))))
        const length=(hi-lo)*mesh.scale.y
        drawRuler(c,start,end,length,mesh.parent===this.root,W)
      }
      return
    }
    const draw=(u,root,active)=>{
      const {rest,delta,closed}=this.path
      const points=rest.map((p,i)=>project(this.action.eye?root.children[0].localToWorld(p.clone()):
        p.clone().addScaledVector(delta[i],u).applyQuaternion(rotation).add(root.position)))
      const path=new Path2D()
      for(const [i,p] of points.entries()){
        if(!i)path.moveTo(p.x,p.y)
        else path.lineTo(p.x,p.y)
      }
      c.lineWidth=4;c.strokeStyle='#1f1316aa';c.stroke(path)
      c.lineWidth=1.6;c.strokeStyle=active?'#ffe1a3':'#bde7ff'
      if(!active)c.setLineDash([4,4])
      c.stroke(path);c.setLineDash([])
      for(const p of closed?[]:[points[0],points.at(-1)]){
        c.beginPath();c.arc(p.x,p.y,4,0,Math.PI*2)
        c.fillStyle=c.strokeStyle;c.fill()
        c.lineWidth=1.4;c.strokeStyle='#251519';c.stroke()
        c.strokeStyle=active?'#ffe1a3':'#bde7ff'
      }
    }
    if(this.compared||this.contour)draw(0,this.reference,false)
    draw(this.t,this.root,true)
  }
  dispose(){
    if(this.caps)for(const {cut} of this.caps)cut.dispose()
    this.reference.removeFromParent()
    for(const obj of this.reference.children){obj.geometry.dispose();obj.material.dispose()}
    super.dispose()
  }
}
