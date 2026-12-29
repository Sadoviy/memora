import * as T from './three.mjs'
import {cellsGeometry} from './cells.mjs'
import {clamp} from './stage.mjs'
import {centerline,pathTexture,sweep,lips,myelinCut,branchRanges} from './conduit.mjs'
import {wallVertex,wallFragment} from './conduit-light.mjs'
import {connections} from './junctions.mjs'
import {plasmaVertex,plasmaFragment,fiberVertex,fiberFragment,ionVertex,ionFragment} from './currents.mjs'

// A separate depth buffer for the route keeps it readable through the
// anatomical layers. Recapture the static atlas only on camera changes.
function backdrop(){
  const m=new T.ShaderMaterial({
    uniforms:{image:{value:null}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D image;void main(){
      vec4 c=texture2D(image,v);
      float shade=dot(c.rgb,vec3(.28,.6,.12));
      gl_FragColor=vec4(mix(c.rgb,vec3(shade),.34)*.63,c.a);
    }`,
    depthTest:false,depthWrite:false
  })
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),m)
  plane.frustumCulled=false
  plane.renderOrder=-10
  return plane
}
const origin=new T.Vector2()
const frac=x=>x-Math.floor(x)
// Separate layers of streamlines leave room between the enlarged discs.
// The first instance stays at the cursor. A coprime stride distributes
// the remaining instances over the full length at every level of detail.
export function bloodSeeds(span){
  const lanes=14
  const rows=clamp(Math.round(span*.109),1,354)
  let stride=Math.max(1,Math.round(rows*.61803398875))
  const coprime=(a,b)=>b?coprime(b,a%b):a===1
  while(!coprime(stride,rows))stride++
  const data=new Float32Array(4*(1+lanes*rows))
  data.set([0,0,0,-1])
  for(let i=0;i<rows*lanes;i++){
    const channel=i*9%lanes
    const ring=channel<5?5:9
    const lane=channel<5?.319:.641
    const turn=(channel<5?channel:channel-5)/ring
    const k=(Math.floor(i/lanes)*stride+Math.floor(rows*frac(channel*.61803399)))%rows
    const jitter=.139*Math.sin(k*2.8011+channel*21.973)
    const phase=frac((channel+1)*.61803398875)
    const s=frac((k+phase+jitter)/rows)
    data.set([s,lane,turn,frac((channel+31*k)*.75487766+.123)],4*i+4)
  }
  return data
}
function many(geo,n,salt=0){
  const g=new T.InstancedBufferGeometry()
  g.index=geo.index
  if(geo.userData.slice)g.userData.slice=geo.userData.slice
  if(geo.userData.segments)g.userData.segments=geo.userData.segments
  for(const [key,a] of Object.entries(geo.attributes))g.setAttribute(key,a)
  g.instanceCount=n
  if(salt instanceof Float32Array){
    g.setAttribute('seed',new T.InstancedBufferAttribute(salt,4))
    g.userData.capacity=n
  }else if(salt){
    const data=new Float32Array(n*4)
    let hash=salt
    const random=()=>{
      hash=(Math.imul(1664525,hash)+1013904223)>>>0
      return hash/4294967296
    }
    for(let i=0;i<n;i++){
      const s=i+salt
      data.set([frac(s*.61803398875),.74*Math.sqrt(random()),random(),random()],4*i)
    }
    g.setAttribute('seed',new T.InstancedBufferAttribute(data,4))
    g.userData.capacity=n
  }
  return g
}
// Skip instances whose *entire* pathline is out of the tracking window.
// The vertex shader still determines the final position, pulse and fade.
// Retain the immutable seeds so reverse scrubbing is deterministic.
export function activeSeeds(g,count,span,lead,clock,start,end){
  const attr=g.attributes.seed,meta=g.userData
  if(start<=0&&end>=span){
    if(meta.allSeeds&&meta.clipped){
      attr.array.set(meta.allSeeds)
      attr.clearUpdateRanges()
      attr.needsUpdate=true
      meta.clipped=false
    }
    g.instanceCount=count
    return
  }
  if(!meta.allSeeds){
    meta.allSeeds=attr.array.slice()
    attr.setUsage(T.DynamicDrawUsage)
  }
  meta.clipped=true
  const input=meta.allSeeds,out=attr.array,phase=lead*.88+clock*10.8
  let k=0
  for(let i=0;i<4*count;i+=4){
    const r=input[i+1]
    const s=(span*input[i]+phase*(1.148-.53*r*r))%span
    // The pressure shift is <1.1 and the longest line spans 6.76 units.
    if(input[i+3]>=0&&(s<start-1.25||s>end+8.1))continue
    out[k++]=input[i];out[k++]=r;out[k++]=input[i+2];out[k++]=input[i+3]
  }
  g.instanceCount=k/4
  attr.clearUpdateRanges()
  if(k)attr.addUpdateRange(0,k)
  attr.needsUpdate=true
}
function sideParticles(base,groups,main,rate,salt){
  const spans=branchRanges(groups,g=>clamp(Math.round(g.source.at(-1).flow*rate),5,170))
  const n=spans.at(-1).end
  const g=many(base,n,salt)
  const link=new Float32Array(4*n),seeds=g.attributes.seed.array
  for(let i=0;i<spans.length;i++){
    const {start,end}=spans[i],b=groups[i]
    const item=[b.start+(b.out?b.origin:0),b.source.length-1,b.source.at(-1).flow,(1+main[b.joint].flow)*(b.out?1:-1)]
    for(let j=start;j<end;j++){
      link.set(item,j*4)
      seeds[j*4+1]*=.83
    }
  }
  g.setAttribute('branchInfo',new T.InstancedBufferAttribute(link,4))
  g.userData.segments=spans
  g.userData.source={branchInfo:link.slice(),seed:seeds.slice()}
  return g
}
function showBranches(geometry,head,range){
  const spans=geometry.userData.segments
  let i=0,j=spans.length
  while(i<j&&spans[i].junction<head-range)i++
  while(j>i&&spans[j-1].junction>head+range)j--
  const first=i<j?spans[i].start:0,last=i<j?spans[j-1].end:0
  const meta=geometry.userData
  if(!meta.source)return geometry.setDrawRange(first,last-first)
  if(meta.first===first&&meta.last===last)return
  meta.first=first;meta.last=last
  geometry.instanceCount=last-first
  if(!geometry.instanceCount)return
  for(const name of ['seed','branchInfo']){
    const attr=geometry.attributes[name]
    attr.array.set(meta.source[name].subarray(first*4,last*4))
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,4*(last-first))
    attr.needsUpdate=true
  }
}
export class RouteVolume {
  constructor(stage,steps,branches=[],wave){
    this.stage=stage
    this.scene=new T.Scene()
    this.background=backdrop()
    this.scene.add(this.background)
    this.track=centerline(steps)
    if(this.track.length<2)return
    this.nerve=steps[0].kind==='nerve'
    const {texture,groups}=pathTexture(this.track,branches),span=this.track.at(-1).flow
    this.texture=texture
    const n=this.track.length
    this.groups=groups
    const uniforms=this.uniforms={frames:{value:texture},countRows:{value:n},span:{value:span},canals:{value:null}}
    for(const key of ['clock','scale','head','leader','cut','following','distal','branches','stream','layer','illumination','unmyelinated'])
      uniforms[key]={value:0}
    const add=(geometry,vertexShader,fragmentShader,defines,order,options={})=>{
      const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
        defines:this.nerve?{AXON:1,...defines}:defines,...options})
      const mesh=new T.Mesh(geometry,material)
      mesh.frustumCulled=false
      mesh.renderOrder=order
      this.scene.add(mesh)
      return mesh
    }
    const sides=n>6000?32:48
    const wall=sweep([groups[0]],sides)
    if(groups.length>1){
      const side=groups.slice(1),artery=sweep(side,36)
      this.tributaries=[
        add(artery,wallVertex,wallFragment,{LINING:1,BRANCH:1},-3,{side:T.BackSide,transparent:true}),
        add(artery,wallVertex,wallFragment,{BRANCH:1},3,{transparent:true,depthWrite:false}),
        add(lips(0,0,side),wallVertex,wallFragment,{BRANCH:1,LIP:1},4,
          {side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
      ]
      const film={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}
      if(this.nerve){
        this.tributaries.push(add(many(sweep(side,12,2),6),fiberVertex,fiberFragment,{OTHER:1,BRANCH:1},2,
          {transparent:true,depthWrite:false}))
      }else{
        const flow=(g,rate,salt)=>sideParticles(g,side,this.track,rate,salt)
        this.tributaries.push(
          add(flow(cellsGeometry(12,8),.78,417),plasmaVertex,plasmaFragment,{SIDEFLOW:1,CELL:1},-1),
          add(flow(new T.PlaneGeometry(1,1,8),2.71,712),plasmaVertex,plasmaFragment,{SIDEFLOW:1,LINE:1},2,film),
          add(flow(new T.PlaneGeometry(1,1),3.12,125),plasmaVertex,plasmaFragment,{SIDEFLOW:1},1,film))
      }
    }
    add(wall,wallVertex,wallFragment,{LINING:1},-3,{side:T.BackSide,transparent:true})
    add(wall,wallVertex,wallFragment,{},3,{transparent:true,depthWrite:false})
    add(lips(n,sides),wallVertex,wallFragment,{LIP:1},4,{side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
    if(this.nerve){
      if(wave){
        this.profile=new T.DataTexture(wave,wave.length/8,2,T.RGBAFormat,T.UnsignedByteType)
        this.profile.minFilter=this.profile.magFilter=T.LinearFilter
        this.profile.needsUpdate=true
      }
      uniforms.kinetics={value:this.profile||null}
      uniforms.hasKinetics={value:this.profile?1:0}
      const strand=sweep([groups[0]],26)
      const film={transparent:true,depthWrite:false}
      this.nerveParts=[
        add(strand,fiberVertex,fiberFragment,{AXOPLASM:1},-1,{transparent:true}),
        add(strand,fiberVertex,fiberFragment,{},1,film),
        add(many(sweep([groups[0]],16),6),fiberVertex,fiberFragment,{OTHER:1},2,film)
      ]
      this.lamella=add(myelinCut(n),fiberVertex,fiberFragment,{LAMELLA:1},3,{...film,side:T.DoubleSide,forceSinglePass:true})
      this.ions=add(many(new T.PlaneGeometry(1,1),192),ionVertex,ionFragment,{},5,film)
    }else{
      const moving={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}
      const seeds=bloodSeeds(span),count=seeds.length/4
      this.cells=add(many(cellsGeometry(16,12),count,seeds),plasmaVertex,plasmaFragment,{CELL:1},-1)
      this.haze=add(many(new T.PlaneGeometry(1,1),Math.min(13200,count*4),269),plasmaVertex,plasmaFragment,{},1,moving)
      this.lines=add(many(new T.PlaneGeometry(1,1,12),Math.ceil(count*3.35),117),plasmaVertex,plasmaFragment,{LINE:1},2,moving)
    }
    this.surfaces=[...new Set(this.scene.children.map(o=>o.geometry).filter(g=>g.userData.slice))]
  }
  capture(immersive){
    this.background.visible=!immersive
    if(!immersive){
      const {r,canvas}=this.stage
      const w=canvas.width,h=canvas.height
      const u=this.background.material.uniforms.image
      if(!u.value||u.value.image.width!==w||u.value.image.height!==h){
        u.value?.dispose()
        u.value=new T.FramebufferTexture(w,h)
      }
      r.copyFramebufferToTexture(origin,u.value)
    }
    this.ready=true
  }
  point(t,step){
    const head=step.flowStart+step.length*clamp((t-step.start)/step.seconds,0,1)
    const rows=this.track
    if(rows.length<2)return
    let lo=0,hi=rows.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(rows[mid].length<head)lo=mid
      else hi=mid
    }
    const a=rows[lo],b=rows[hi],f=clamp((head-a.length)/(b.length-a.length||1),0,1)
    const at=a.at.clone().lerp(b.at,f),r=a.r+(b.r-a.r)*f
    return {head,at,r,lo,q:a.flow+(b.flow-a.flow)*f}
  }
  camera(t,step,profile=false){
    const p=this.point(t,step)
    if(!p)return
    // Filter the framing radius across a local interval, leaving the true
    // tracked position unchanged. Never roll the horizon around a vessel.
    const rows=this.track,n=rows.length
    let r=0,sum=0
    for(let i=-48;i<=48;i+=3){
      const w=Math.exp(-i*i*.0015)
      r+=w*rows[clamp(p.lo+i,0,n-1)].r
      sum+=w
    }
    const d=clamp((this.nerve?7.34:8.1)*r/sum,this.nerve?5.7:8,162)
    let {az,el,zoom}=this.stage.nav
    // Choose a side view once on entering follow mode. A rolling
    // camera would make a tight vascular turn hard to read.
    if(profile){
      let minimum=Infinity
      const base=az
      for(let j=-9;j<=9;j++){
        const yaw=(base+j*9)*Math.PI/180,pitch=el*Math.PI/180
        const axis=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch))
        let score=.44*j*j/81
        for(let i=-48;i<=48;i+=4){
          const x=rows[clamp(p.lo+i,0,n-1)]
          const dot=Math.abs(axis.dot(x.axis))
          score+=Math.max(0,dot-.24)**2*Math.exp(-i*i*.00081)
        }
        if(score<minimum){minimum=score;az=base+j*9}
      }
      zoom=1
    }
    return {c:p.at.toArray(),w:d,h:d,zoom,az,el}
  }
  draw(t,step,state){
    if(!this.ready||!this.uniforms)return false
    const {scale,W,H}=this.stage
    const {head,lo,q}=this.point(t,step)
    const u=this.uniforms
    u.clock.value=t
    u.head.value=head
    u.leader.value=q
    u.scale.value=scale
    u.following.value=state.following?1:0
    u.distal.value=Math.max(W,H)/scale*.78
    let start=0,end=this.track.length-1
    if(state.following){
      start=lo;end=lo+1
      while(start>0&&head-this.track[start].length<1.68*u.distal.value)start--
      while(end<this.track.length-1&&this.track[end].length-head<1.68*u.distal.value)end++
    }
    for(const g of this.surfaces)g.setDrawRange(g.userData.slice*start,g.userData.slice*(end-start))
    // In the overview the corresponding full anatomical meshes are
    // already visible. Draw short secondary branches only in close-up.
    u.branches.value=state.branches&&state.following&&this.tributaries?1:0
    if(this.tributaries){
      if(u.branches.value)u.canals.value||=connections(this.groups,this.nerve)
      for(const m of this.tributaries){
        const d=m.material.defines
        m.visible=!!u.branches.value&&(!d.LIP||state.cut===1)
        if(d.SIDEFLOW)m.visible&&=state.cells&&state.cut!==2&&(!state.layer||(d.CELL?state.layer===2:!!d.LINE&&state.layer===1))
        if(d.OTHER)m.visible&&=state.cut!==2
        if(m.visible)showBranches(m.geometry,head,u.distal.value)
      }
    }
    u.cut.value=state.cut||0
    u.layer.value=state.layer||0
    u.illumination.value=state.light||0
    u.stream.value=state.cells?1:0
    u.unmyelinated.value=state.slow?1:0
    if(this.cells){
      const enabled=state.cells&&state.cut!==2
      this.cells.visible=enabled&&state.layer!==1
      this.haze.visible=enabled&&!state.layer
      this.lines.visible=enabled&&state.layer!==2
      // Prefixes of a low-discrepancy sequence stay evenly distributed as
      // more cells become visible. Zooming preserves existing trajectories.
      for(const m of [this.cells,this.haze,this.lines]){
        if(!m.visible)continue
        const {capacity}=m.geometry.userData
        const n=Math.min(capacity,Math.max(28,Math.round(capacity*clamp(Math.sqrt(scale)*.37,.15,1))))
        activeSeeds(m.geometry,n,u.span.value,q,t,this.track[start].flow,this.track[end].flow)
      }
    }else{
      for(const mesh of this.nerveParts)mesh.visible=state.cut!==2
      this.lamella.visible=state.cut===1
      this.ions.visible=state.cut!==2&&state.ions!==false
    }
    this.stage.r.render(this.scene,this.stage.camera)
    return true
  }
  dispose(){
    this.background.material.uniforms.image.value?.dispose()
    this.texture?.dispose()
    this.profile?.dispose()
    this.uniforms?.canals.value?.dispose()
    const geometries=new Set()
    for(const o of this.scene.children){
      geometries.add(o.geometry)
      o.material.dispose()
    }
    for(const g of geometries)g.dispose()
    this.scene.clear()
  }
}
