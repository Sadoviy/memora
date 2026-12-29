import * as T from './three.mjs'
import {boxView} from './stage.mjs'
import {partColor} from './geometry.mjs'
import {createRig} from './rig.mjs'

// Extract just the triangles that take part in this action. Never transform or
// overwrite the buffers used by atlas picking, comparisons or the skin viewer.
function extract(detail,id){
  const {ranges,first,precise}=detail.userData,i=id-first
  const indices=detail.index.array.subarray(ranges[i],ranges[i+1])
  const index=new Uint32Array(indices.length),vertices=new Map()
  for(let j=0;j<indices.length;j++){
    const v=indices[j]
    if(!vertices.has(v))vertices.set(v,vertices.size)
    index[j]=vertices.get(v)
  }
  const pos=new Float32Array(3*vertices.size)
  const shade=new Uint8Array(4*vertices.size)
  const strand=new Int16Array(2*vertices.size)
  const {position,element,shade:light,strand:fibre}=detail.attributes
  for(const [vertex,k] of vertices){
    if(element.getX(vertex)!==id)throw Error('Неверная граница объекта №'+id)
    pos[3*k]=precise?position.getX(vertex):position.getX(vertex)/64
    pos[3*k+1]=precise?position.getY(vertex):position.getY(vertex)/64
    pos[3*k+2]=precise?position.getZ(vertex):position.getZ(vertex)/36+860
    shade.set(light.array.subarray(4*vertex,4*vertex+4),k*4)
    if(fibre)strand.set(fibre.array.subarray(2*vertex,2*vertex+2),k*2)
  }
  return {index,pos,shade,strand}
}

function layerObject(layer,ids,objects,source,out,colors,packet){
  const asset=objects.get(packet||layer)
  const rows=ids.map(id=>({id,...extract(asset.detail,id)}))
  const count=rows.reduce((n,r)=>n+r.pos.length/3,0)
  const index=new Uint32Array(rows.reduce((n,r)=>n+r.index.length,0))
  const pos=new Float32Array(3*count),elem=new Uint16Array(count)
  const shade=new Uint8Array(4*count),strand=new Int16Array(2*count)
  let v=0,t=0
  for(const row of rows){
    const len=row.pos.length/3
    source.set(row.id,row.pos)
    out.set(row.id,pos.subarray(3*v,3*(v+len)))
    elem.fill(row.id,v,v+len)
    shade.set(row.shade,v*4)
    strand.set(row.strand,v*2)
    for(const i of row.index)index[t++]=v+i
    v+=len
  }
  const g=new T.BufferGeometry()
  const dynamic=attr=>attr.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',dynamic(new T.BufferAttribute(pos,3)))
  g.setAttribute('normal',dynamic(new T.BufferAttribute(new Float32Array(count*3),3)))
  g.setAttribute('element',new T.BufferAttribute(elem,1))
  g.setAttribute('shade',new T.BufferAttribute(shade,4,true))
  g.setAttribute('strand',new T.BufferAttribute(strand,2))
  g.setIndex(new T.BufferAttribute(index,1))
  const m=asset.material.clone()
  m.defines={WORLD_POSITIONS:1,JOINT_MOTION:1}
  m.uniforms.colors.value=colors
  m.uniforms.section.value.set(0,0,0,1)
  m.uniforms.localLight.value=.85
  m.uniforms.reveal.value=0
  m.uniforms.muted.value=0
  m.uniforms.identify.value=false
  m.uniforms.split.value.set(0,0,0)
  const obj=new T.Mesh(g,m)
  obj.name=layer
  obj.frustumCulled=false
  return obj
}
const box=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
function include(bounds,xyz){
  for(let i=0;i<xyz.length;i+=3)for(let k=0;k<3;k++){
    const x=xyz[i+k]
    if(x<bounds[k])bounds[k]=x
    if(x>bounds[k+3])bounds[k+3]=x
  }
  return bounds
}
export class Exercise{
  constructor(a,action,bind=createRig,assemble){
    this.a=a
    this.stage=a.stage
    this.action=action
    this.root=new T.Group()
    this.colors=new T.DataTexture(new Uint8Array(4096*4),2048,2,T.RGBAFormat)
    const source=new Map(),output=this.out=new Map()
    if(assemble)this.root.add(assemble(action,source,output,this.colors))
    else{
      const groups=new Map()
      for(const id of action.parts){
        const layer=action.surfaceKinds?.[id]||a.data.lookup.get(id).layer
        if(!groups.has(layer))groups.set(layer,[])
        groups.get(layer).push(id)
      }
      for(const [layer,ids] of groups)this.root.add(layerObject(layer,ids,a.stage.assets.objects,source,output,this.colors,action.packet))
    }
    this.rig=bind(action,source)
    this.bounds=box()
    this.close=box()
    this.partBoxes=new Map()
    for(const t of [1,.75,.5,.25,0]){
      this.rig(t,output)
      for(const [id,p] of output){
        include(this.bounds,p)
        if(!this.partBoxes.has(id))this.partBoxes.set(id,box())
        include(this.partBoxes.get(id),p)
        if(action.agonists.includes(id)||action.antagonists.includes(id)||action.detail?.includes(id))include(this.close,p)
      }
    }
    this.guide=action.rig.joints&&this.sampleArc()
    if(action.detail)for(const obj of this.root.children)obj.onBeforeRender=()=>{
      const clip=this.stage.sectionPlane()
      if(clip)obj.material.uniforms.section.value.copy(clip)
      else obj.material.uniforms.section.value.set(0,0,0,1)
    }
    this.style()
    this.update(0)
    this.stage.scene.add(this.root)
  }
  sampleArc(){
    // Trace an actual distal bone point through the rig, including translation.
    const joint=this.action.rig.joints[0]
    if(!joint?.at)return
    const initial=new Map([...this.out].map(([id,p])=>[id,p.slice()]))
    this.rig(1,this.out)
    let best=0,part,vertex
    for(const [id,p] of this.out){
      if(this.a.data.lookup.get(id).layer!=='bone')continue
      const b=initial.get(id)
      for(let j=0;j<p.length;j+=3){
        const distance=(p[j]-b[j])**2+(p[j+1]-b[j+1])**2+(p[j+2]-b[j+2])**2
        if(distance>best){part=id;vertex=j;best=distance}
      }
    }
    if(!part)return
    const points=[]
    for(let i=0;i<=24;i++){
      this.rig(i/24,this.out)
      const p=this.out.get(part)
      points.push(joint.at.map((x,k)=>x*.29+p[vertex+k]*.71))
    }
    return {points,at:joint.at,degrees:Math.abs(joint.degrees)}
  }
  drawGuide(canvas,visible){
    const stage=this.stage,{W,H,dpr}=stage,arc=this.guide
    canvas.hidden=!arc||!visible||this.solo||!this.bones
    if(canvas.hidden)return
    const c=canvas.getContext('2d')
    if(canvas.width!==Math.round(W*dpr))canvas.width=Math.round(W*dpr)
    if(canvas.height!==Math.round(H*dpr))canvas.height=Math.round(H*dpr)
    c.setTransform(dpr,0,0,dpr,0,0)
    c.clearRect(0,0,W,H)
    const o=stage.projected(arc.at),path=arc.points.map(p=>stage.projected(p))
    const start=path[0],end=path.at(-1),middle=path[12]
    if(Math.hypot(start.x-end.x,start.y-end.y)<23)return
    const trace=(t,color,width,dots=[])=>{
      c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dots)
      c.beginPath();c.moveTo(start.x,start.y)
      for(let j=1;j<=t*24;j++)c.lineTo(path[j].x,path[j].y)
      const u=t*24,i=Math.floor(u),fraction=u-i
      if(fraction)c.lineTo(path[i].x+fraction*(path[i+1].x-path[i].x),path[i].y+fraction*(path[i+1].y-path[i].y))
      c.stroke()
    }
    c.lineCap='round'
    c.lineWidth=1;c.strokeStyle='#c1e8f553'
    c.beginPath();c.moveTo(start.x,start.y);c.lineTo(o.x,o.y);c.lineTo(end.x,end.y);c.stroke()
    trace(1,'#d0edfa88',1.45,[4,6])
    trace(this.t,'#8fd4e9e6',2.4)
    for(const p of [o,start,end]){
      c.beginPath();c.arc(p.x,p.y,p===o?4:3,0,Math.PI*2)
      c.fillStyle='#18252edb';c.fill()
      c.lineWidth=1.4;c.strokeStyle='#b7eafb';c.stroke()
    }
    if(arc.degrees&&arc.degrees<180){
      const x=middle.x*.74+o.x*.26,y=middle.y*.74+o.y*.26
      c.font='600 12px system-ui';c.textAlign='center';c.textBaseline='middle'
      const label=Math.round(this.t*arc.degrees)+'°'
      c.lineWidth=4;c.strokeStyle='#17222cd9';c.strokeText(label,x,y)
      c.fillStyle='#b6eeff';c.fillText(label,x,y)
    }
  }
  style(id,solo=false,bones=true,subset){
    this.selected=id
    this.solo=solo
    this.bones=bones
    const values=this.colors.image.data
    const {action}=this
    this.hidden=new Set()
    for(const key of action.parts){
      const p=this.a.data.lookup.get(key)
      const active=action.agonists.includes(key)
      const other=action.antagonists.includes(key)
      const shared=action.shared?.[key]?.some(i=>action.agonists.includes(i))
      const include=(!subset||subset.has(key))&&(!solo||active||shared||p.parent&&action.agonists.includes(p.parent)||key===id)&&
        (bones||!['bone','cartilage'].includes(p.layer))
      if(!include)this.hidden.add(key)
      const c=key===id?'65e3c9':active?'e75946':other?'538ac9':action.colors?.[key]||partColor(p)
      for(let j=0;j<3;j++)values[4*key+j]=parseInt(c.slice(j*2,j*2+2),16)
      values[4*key+3]=include?(key===id?2:1):0
    }
    for(const o of this.root.children)o.visible=!(solo&&o.name==='bone')&&(bones||!['bone','cartilage'].includes(o.name))
    this.colors.needsUpdate=true
    this.stage.request()
  }
  pose(close=false,whole=false,view=this.action.view){
    const target=close?this.selected?this.partBoxes.get(this.selected):this.close:this.bounds
    const [az,el]=view
    const v=boxView(target,az,el,close?1.12:1.04)
    // Fit the projected sweep instead of the unused corners of an axis-aligned box.
    const a=az*Math.PI/180,b=el*Math.PI/180
    const R=[Math.cos(a),Math.sin(a),0],U=[-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b)]
    const extent=[Infinity,Infinity,-Infinity,-Infinity]
    for(const t of [0,.25,.5,.75,1]){
      this.rig(t,this.out)
      for(const [id,p] of this.out){
        if(!close&&!whole&&this.action.focus?.length&&!this.action.focus.includes(id))continue
        if(close&&(this.selected?this.selected!==id:!this.action.agonists.includes(id)&&!this.action.antagonists.includes(id)&&!this.action.detail?.includes(id)))continue
        for(let i=0;i<p.length;i+=3){
          const x=p[i]-v.c[0],y=p[i+1]-v.c[1],z=p[i+2]-v.c[2]
          const u=R[0]*x+R[1]*y,w=U[0]*x+U[1]*y+U[2]*z
          extent[0]=Math.min(extent[0],u);extent[1]=Math.min(extent[1],w)
          extent[2]=Math.max(extent[2],u);extent[3]=Math.max(extent[3],w)
        }
      }
    }
    this.rig(this.t,this.out)
    v.c=v.c.map((q,i)=>q+.5*((extent[0]+extent[2])*R[i]+(extent[1]+extent[3])*U[i]))
    v.w=Math.max(32,(extent[2]-extent[0])*1.14)
    v.h=Math.max(32,(extent[3]-extent[1])*1.14)
    return v
  }
  update(u){
    this.t=u
    this.rig(u,this.out)
    for(const obj of this.root.children){
      const g=obj.geometry
      g.attributes.position.needsUpdate=true
      if(obj.userData.updateNormals)obj.userData.updateNormals()
      else g.computeVertexNormals()
      if(!g.userData.fixedBounds)g.boundingSphere=null
      obj.material.uniforms.pxPerMM.value=this.stage.scale||1
    }
    this.stage.request()
  }
  selectAt(x,y){
    const ray=new T.Raycaster()
    ray.setFromCamera({x:2*x/this.stage.W-1,y:1-2*y/this.stage.H},this.stage.camera)
    for(const hit of ray.intersectObjects(this.root.children.filter(o=>o.visible))){
      const id=hit.object.geometry.attributes.element.getX(hit.face.a)
      const clip=this.stage.sectionPlane()
      if(clip&&hit.point.dot(clip)>clip.w)continue
      if(!this.hidden.has(id))return id
    }
  }
  anchor(id){
    const p=this.out.get(id)
    if(!p||this.hidden.has(id))return
    const b=include(box(),p),mid=b.slice(0,3).map((v,i)=>(b[i+3]+v)/2)
    let d=Infinity,index=0
    const {x,y,z}=this.stage.direction
    const width=Math.min(...b.slice(0,3).map((lo,i)=>b[i+3]-lo))
    const clip=this.stage.sectionPlane()
    for(let i=0;i<p.length;i+=3){
      if(clip&&p[i]*clip.x+p[i+1]*clip.y+p[i+2]*clip.z>clip.w)continue
      const u=p[i]-mid[0],v=p[i+1]-mid[1],w=p[i+2]-mid[2]
      const cost=u*u+v*v+w*w-width*1.35*(u*x+v*y+w*z)
      if(cost<d){d=cost;index=i}
    }
    if(Number.isFinite(d))return Array.from(p.subarray(index,index+3))
  }
  dispose(){
    this.root.removeFromParent()
    for(const obj of this.root.children){obj.geometry.dispose();obj.material.dispose();obj.userData.release?.()}
    this.colors.dispose()
  }
}
