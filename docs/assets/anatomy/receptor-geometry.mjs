import * as T from './three.mjs'
import {attach,cloud,DetailScene,mat,vec,TAU,surface,ease,unit} from './micro-geometry.mjs'
import {consolidate,shape} from './micro-tissue.mjs'

export const step=(u,a,b)=>ease((u-a)/(b-a))
export const hold=(u,a,b,c,d)=>step(u,a,b)-step(u,c,d)
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export function group(parent){
  const g=new T.Group()
  parent.add(g)
  return g
}

// All points in the moving specimen share one frame, including the nerve,
// static myelin, tissue and label anchors. Leave UV-bearing signal tracts
// outside the consolidation pass.
export function deform(specimen,field,count=1){
  for(const g of [specimen.back,specimen.organ]){
    g.traverse(o=>{
      if(!o.isMesh)return
      o.updateMatrix()
      o.geometry.applyMatrix4(o.matrix)
      o.position.setScalar(0)
      o.scale.setScalar(1)
      o.quaternion.identity()
    })
    consolidate(g)
  }
  const set=shape(specimen.moving,field,count)
  specimen.move=t=>{
    set(t)
    const v=unit(t)*count,i=Math.floor(v)
    // Match the exact interpolation of the morph targets on the GPU.
    specimen.at=p=>v===i?field(...p,i/count):
      mix(field(...p,i/count),field(...p,(i+1)/count),v-i)
  }
}
export function oval(g,m,p,r,key,n=12){
  const o=attach(g,new T.SphereGeometry(1,n,Math.max(5,Math.round(n*.61))),m,key)
  o.position.set(...p)
  o.scale.set(...r)
  return o
}

// Tapered cut tubes with parallel-transported cross sections. Circular
// seams use shared vertices, keeping very thin neurites smooth at high zoom.
function sweep(g,m,key,curve,profile,steps,sides){
  const frame=curve.computeFrenetFrames(steps,false)
  const xyz=[],index=[],a=vec(),p=vec()
  for(let i=0;i<=steps;i++){
    const u=i/steps,r=typeof profile==='function'?profile(u):profile
    curve.getPointAt(u,a)
    for(let j=0;j<sides;j++){
      const v=TAU*j/sides
      p.copy(a).addScaledVector(frame.normals[i],r*Math.cos(v)).addScaledVector(frame.binormals[i],r*Math.sin(v))
      xyz.push(p.x,p.y,p.z)
      const b=i*sides+j,c=i*sides+(j+1)%sides
      if(i<steps)index.push(b,c,b+sides,c,c+sides,b+sides)
    }
  }
  for(const k of [0,steps]){
    const b=xyz.length/3
    xyz.push(...curve.getPointAt(k/steps).toArray())
    for(let j=0;j<sides;j++){
      const h=k*sides+j,l=k*sides+(j+1)%sides
      if(k)index.push(b,h,l)
      else index.push(b,l,h)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return attach(g,geo,m,key)
}
const spline=points=>new T.CatmullRomCurve3(points.map(p=>vec(...p)))
export function thread(g,m,key,points,r,n=Math.max(8,points.length*2),sides=7){
  return sweep(g,m,key,spline(points),r,n,sides)
}

// The illuminated band changes the local appearance of the membrane and
// myelin along arc length. It is not a particle transported inside the axon.
export function cable(s,key,points,r,starts,duration,{coating=1.44,color=0xeaa22b,wrap=0xffdb8b,period=9}={}){
  const path=spline(points),length=path.getLength(),n=Math.ceil(length*3.1),sides=12
  const waves={value:new T.Vector4(-60,-60,-60,-60)}
  const m=mat(color,{roughness:.36})
  const shell=new T.Color(wrap)
  m.customProgramCacheKey=()=> 'receptor-wave-v1'
  m.onBeforeCompile=shader=>{
    shader.uniforms.fronts=waves
    shader.uniforms.shellColor={value:shell}
    shader.vertexShader='attribute vec2 trace; varying vec2 vTrace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vTrace=trace;')
    shader.fragmentShader='varying vec2 vTrace; uniform vec4 fronts; uniform vec3 shellColor;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,shellColor,vTrace.y*(.91+.055*sin(vTrace.x*12.)));
      `).replace('#include <opaque_fragment>',`
        vec4 ds=fronts-vec4(vTrace.x);
        vec4 leading=exp(-abs(ds)*.86);
        vec4 following=smoothstep(vec4(.3),vec4(1.7),ds)*(1.-smoothstep(vec4(3.),vec4(8.),ds));
        float hot=min(1.,dot(leading,vec4(1.)));
        float tail=min(1.,dot(following,vec4(1.)));
        outgoingLight=mix(outgoingLight,vec3(.025,.68,.94),.95*tail);
        outgoingLight+=vec3(2.33,1.48,.61)*hot;
        #include <opaque_fragment>
      `)
  }
  const phase=u=>coating===1?0:Math.pow(step(Math.abs(((u*length/period+.5)%1)-.5),.03,.115),.57)
  const wire=sweep(s.tracts,m,key,path,u=>r*(1+(coating-1)*phase(u)),n,sides)
  const count=wire.geometry.attributes.position.count,trace=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    const x=i<count-2?Math.floor(i/sides)/n:i===count-2?0:1
    trace[2*i]=x*length
    trace[2*i+1]=phase(x)
  }
  wire.geometry.setAttribute('trace',new T.BufferAttribute(trace,2))
  s.effects.push(u=>{
    const f=waves.value.set(-60,-60,-60,-60)
    let i=0
    for(const start of starts){
      const x=(u-start)/duration*length
      if(x<0||x>length+9)continue
      f.setComponent(i++,x)
      if(x<length+1)s.glint(path.getPointAt(unit(x/length)).toArray(),r*(coating+1.6),1)
    }
  })
  return path
}

// A group of small ions converges on the same terminal before the first
// spike begins. All pulses are scheduled from absolute phase for scrubbing.
export function transduce(s,m,sites,key,activation,color=0xffae22){
  m.emissive.setHex(color)
  const ions=cloud(s.content,0x71edff,sites.length*5,key,1.35)
  const locations=sites.flatMap((p,i)=>samples(4,(v,j)=>{
    const a=TAU*j/5+i
    return {p,d:[Math.cos(a),-.94,Math.sin(a)],offset:(j*.2+i*.327)%1}
  }))
  s.effects.push(u=>{
    const power=unit(activation(u))
    m.emissiveIntensity=power*.82
    ions.mesh.count=0
    if(power>.003)for(const {p,d,offset} of locations){
      const t=(u*30+offset)%1
      const center=s.at(p)
      ions.add(...center.map((v,j)=>v+d[j]*(1.75-1.6*t)),.153*Math.sin(Math.PI*t)*Math.sqrt(power))
    }
    ions.finish()
    if(power>.01)for(const p of sites)s.glint(p,1.52,power*.427)
  })
}

// Thin optical halo around the active membrane only. Quads follow the camera
// in a single draw. Depth testing hides the response behind an intact wall.
export function halos(s){
  const geo=new T.PlaneGeometry(2,2)
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      varying float strength;
      void main(){
        st=position.xy;
        strength=instanceMatrix[1].y;
        vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        c.xyz+=vec3(st*instanceMatrix[0].x,instanceMatrix[2].z);
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float strength;
      void main(){
        float q=dot(st,st);
        float a=exp(-5.4*q)*(1.-smoothstep(.64,1.,q));
        gl_FragColor=vec4(1.,.84,.32,strength*a);
      }`
  })
  const o=new T.InstancedMesh(geo,m,32),a=new T.Matrix4()
  o.frustumCulled=false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  s.content.add(o)
  s.glint=(p,r,intensity)=>{
    const [x,y,z]=s.at(p)
    a.makeScale(r*2.7,intensity*.844,r*.55)
    a.setPosition(x,y,z)
    o.setMatrixAt(o.count++,a)
  }
  s.illuminate=u=>{
    o.count=0
    for(const fn of s.effects)fn(u)
    o.instanceMatrix.needsUpdate=true
  }
}

// Flattened half-shell around the long axis. Explicit cut margins remain
// visible as the specimen is rotated.
export function windowed(g,m,key,axis,radius,arc,thickness,nx=36,na=18){
  const point=(u,v,t)=>{
    const [x,y,z]=axis(u),a=arc*(2*v-1),r=radius(u)+thickness*t
    return [x,y+r*Math.cos(a),z+r*Math.sin(a)]
  }
  surface(g,m,nx,na,(u,v)=>point(u,v,1),key)
  surface(g,m,nx,na,(u,v)=>point(u,1-v,0),key)
  for(const side of [0,1]){
    surface(g,m,nx,1,(u,t)=>point(u,side,t),key)
    surface(g,m,na,1,(v,t)=>point(side,v,t),key)
  }
}


const turn=([x,y,z])=>[-z,y,x]

export class Specimen extends DetailScene{
  constructor(stage,build,long,toggle){
    super(stage)
    this.follow=true
    this.alternate=false
    this.long=long
    this.toggle=toggle
    this.at=p=>p
    this.content=group(this.root)
    this.moving=group(this.content)
    this.organ=group(this.moving)
    this.back=group(this.moving)
    this.tools=group(this.content)
    this.tracts=group(this.moving)
    this.effects=[]
    halos(this)
    Object.assign(this,build(this))
    this.update(0)
  }
  pose(close=false){
    const {W,H,bounds}=this.stage
    const [left,top,right,bottom]=bounds||[0,0,0,0]
    const vertical=this.long&&H-top-bottom>1.1*(W-left-right)
    if(vertical!==this.vertical){
      this.vertical=vertical
      this.content.rotation.y=vertical?-Math.PI/2:0
      this.anchors()
    }
    const p=close?{...this.detail,c:this.center}:{...this.full,c:this.full.c.slice()}
    return vertical?{...p,w:p.h,h:p.w,az:-p.el,el:p.az,c:turn(p.c)}:p
  }
  anchors(){
    this.labels=this.tags.filter(r=>!r.tissue||!this.alternate).map(r=>{
      const p=this.at(r.point)
      return {...r,point:this.vertical?turn(p):p}
    })
  }
  update(phase){
    const u=unit(phase)
    this.back.visible=this.tools.visible=!this.alternate
    this.animate(u)
    this.illuminate(u)
    this.anchors()
  }
}
