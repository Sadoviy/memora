import * as T from './three.mjs'
import {TAU,cloud,mat,surface,unit} from './micro-geometry.mjs'
import {consolidate} from './micro-tissue.mjs'
import {deform,group,mix,oval,random,samples,step,thread} from './receptor-geometry.mjs'

export const view=(az,el,c,w,h)=>({az,el,c,w,h,zoom:1})
export const sq=x=>x*x
export const line=(a,b)=>t=>mix(a,b,t)
export const colors={inward:0x50e3fb,chloride:0xff9080,glutamate:0xa8ef8b,atp:0xfbbd50,ca:0xf8a1fa}
const warm=new T.Color(0xffc073),cool=new T.Color(0x5ca7ff)

// Fine stippling stays in the material frame, including on an oscillating
// organ. Voltage is an illustrative continuous colour change of the membrane.
export function cytoplasm(color,roughness=.42){
  const m=mat(color,{roughness,metalness:.012})
  m.customProgramCacheKey=()=> 'fine-cell-2'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n rest=position;')
    shader.fragmentShader='varying vec3 rest;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=rest*vec3(2.42,2.1,1.93);
        float salt=sin(3.41*p.y+.87*p.z)*sin(p.x*4.53+p.z*1.6)+.63*cos(p.z*4.1-2.33*p.x);
        float area=sin(p.x*1.6+p.z*.36)+sin(1.47*p.y+.51*p.x-.71*p.z);
        diffuseColor.rgb*=1.+.037*salt+.029*area;
      `).replace('#include <opaque_fragment>',`
        float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);
        outgoingLight+=vec3(.143,.121,.113)*edge;
        #include <opaque_fragment>
      `)
  }
  return m
}
export function voltage(s,m,signal){
  const base=m.color.clone()
  s.effects.push(u=>{
    const f=signal(u),q=unit(Math.abs(f)),tint=f>0?warm:cool
    m.color.copy(base).lerp(tint,q*.38)
    m.emissive.copy(tint).multiplyScalar(q*.294)
  })
}

// Thin open window into a cell. Axes can wander and the section can taper
// independently at the basal and apical poles.
export function shell(g,m,key,axis,rx,ry=rx,arc=2.24,n=30,segments=22){
  const point=(u,v)=>{
    const a=arc*(2*v-1),[x,y,z]=axis(u)
    return [x+rx(u)*Math.sin(a),y+ry(u)*Math.cos(a),z]
  }
  surface(g,m,n,segments,point,key)
  if(arc<Math.PI)for(const j of [0,1]){
    thread(g,m,key,samples(Math.min(25,n),t=>point(t,j)),.092,n,7)
  }
  return point
}
export function cellular(seed=713){
  const nuc=cytoplasm(0x976993),core=mat(0x674768)
  const granule=mat(0xc891b0),org=mat(0xd98657),crest=mat(0x924e4c),rand=random(seed)
  function nucleus(g,key,p,r,tilt=0,detail=true){
    oval(g,nuc,p,r,key,detail?21:13).rotation.y=tilt
    if(!detail)return
    const [x,y,z]=p,[w,d,h]=r
    oval(g,core,[x-.15*w,y-d*.94,z+.097*h],[w*.31,d*.157,h*.278],key,12)
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      const scale=rand()*.194+.58
      const dx=w*scale*Math.sin(a),dz=h*scale*Math.cos(a)
      const xx=x+dx*Math.cos(tilt)+dz*Math.sin(tilt),zz=z+dz*Math.cos(tilt)-dx*Math.sin(tilt)
      oval(g,granule,[xx,y-.983*d*Math.sqrt(1-scale*scale),zz],[w*.094,d*.071,h*.073],key,8)
    }
  }
  function mito(g,key,p,r=1,tilt=.25){
    oval(g,org,p,[.364*r,.33*r,.861*r],key,12).rotation.y=tilt
    const [x,y,z]=p
    const path=samples(8,(t,i)=>{
      const dx=(i%2?.162:-.162)*r,dz=(t-.5)*1.12*r
      return [x+dx*Math.cos(tilt)+dz*Math.sin(tilt),y-.302*r,z+dz*Math.cos(tilt)-dx*Math.sin(tilt)]
    })
    thread(g,crest,key,path,.057*r,11,5)
  }
  return {nucleus,mito}
}

export function still(s){
  consolidate(s.back)
  consolidate(s.organ)
}

// Signed deformation with a neutral rest mesh. Both directions have a
// sampled half-angle pose so short rigid structures change length minimally.
export function rock(s,field){
  const states=[0,.5,1,-.5,-1]
  deform(s,(x,y,z,t,i,mesh)=>field(x,y,z,states[t*4],mesh?.userData.topic),4)
  const weights=[]
  s.moving.traverse(o=>{if(o.morphTargetInfluences)weights.push(o.morphTargetInfluences)})
  s.move=t=>{
    const w=2*unit(Math.abs(t)),side=t>=0?0:2
    const a=1-Math.abs(1-w),b=Math.max(0,w-1)
    for(const f of weights){f.fill(0);f[side]=a;f[side+1]=b}
    s.at=p=>{
      const mid=field(...p,states[side+1])
      return b>0?mix(mid,field(...p,states[side+2]),b):mix(p,mid,a)
    }
  }
}

// Integrate a relative firing schedule, then wrap the final events into
// the preceding cycle. The first and the last image are identical even
// for tonically firing sensory fibres. Display times are dimensionless.
export function tonic(rate,count){
  const values=samples(500,t=>Math.max(0,rate(t)))
  let sum=0
  for(let i=0;i<values.length;i++)values[i]=sum+=values[i]
  const starts=[]
  for(let j=0;j<count;j++){
    const q=(j+.5)*sum/count
    const index=values.findIndex(v=>v>=q)
    starts.push(index/500)
  }
  return [...starts.filter(t=>t>.7).map(t=>t-1),...starts]
}

// Distinct streams for current into the cell, current out and vesicular
// transmitter in the cleft. A dot never travels down an axon.
export function flux(s,key,color,paths,signal,{copies=3,rate=24,r=.145,glow=.85}={}){
  const b=cloud(s.content,color,copies*paths.length,key,glow)
  s.effects.push(u=>{
    b.mesh.count=0
    const level=unit(signal(u))
    if(level>.003)for(let j=0;j<paths.length;j++){
      for(let i=0;i<copies;i++){
        const t=(rate*u+i/copies+j*.321)%1
        const p=paths[j](t,u,j,i)
        const radius=r*Math.sin(Math.PI*t)**.54*Math.sqrt(level)
        b.add(...s.at(p),radius)
      }
    }
    b.finish()
  })
}

// Subunits of a channel move apart at the membrane. 'z' denotes a channel
// through the apical/basal surface, 'x' a channel through a side wall.
export function channels(s,key,pore,opening,axis='z',r=.23){
  const b=cloud(s.content,0x236c82,pore.length*5,key,.11)
  s.effects.push(u=>{
    b.mesh.count=0
    const q=unit(opening(u))
    for(const [x,y,z] of pore)for(let j=0;j<5;j++){
      const a=TAU*j/5,d=(1.34+.828*q)*r,dx=d*Math.cos(a),dy=d*Math.sin(a)
      const p=axis==='x'?[x,y+dy,z+dx]:[x+dx,y+dy,z]
      const c=s.at(p),length=r*(1.843-.345*q)
      if(axis==='x')b.add(...c,length,r,r)
      else b.add(...c,r,r,length)
    }
    b.finish()
  })
}

// A small partly translucent body with a distinct liquid-facing surface.
export function sheet(g,key,color,point,n=42,k=12,opacity=.61){
  const material=mat(color,{roughness:.287,transparent:true,opacity,depthWrite:false,forceSinglePass:true})
  for(const z of [0,1])surface(g,material,n,k,(u,v)=>point(u,v,z),key)
  for(const v of [0,1]){
    surface(g,material,n,3,(u,t)=>point(u,v,t),key)
    surface(g,material,k,3,(u,t)=>point(v,u,t),key)
  }
}

// Standalone arrows live beside a moving surface, never in the axon. They
// indicate local mechanical motion rather than the direction of signalling.
export function slider(s,key,color,center,drive,r=1){
  const g=group(s.content),m=mat(color,{emissive:color,emissiveIntensity:.235,roughness:.45})
  thread(g,m,key,[[-2.8,0,0],[1.31,0,0]],.211,3,10)
  thread(g,m,key,[[1.31,0,0],[3.12,0,0]],t=>.783*(1-t)+.015,4,12)
  consolidate(g)
  s.effects.push(u=>{
    const amount=drive(u)
    g.position.fromArray(s.at(center))
    g.visible=Math.abs(amount)>.041
    g.scale.setScalar(r*(.437+.563*Math.abs(amount)))
    g.rotation.y=amount>0?0:Math.PI
  })
}

// The ribbon retains a reserve of vesicles. Only small transmitter dots
// traverse the gap to the afferent bouton.
export function ribbon(s,key,center,level){
  const g=s.organ,[x,y,z]=center,bar=mat(0x705272),vesicle=mat(0xedbc80),active=mat(0xf1ad64)
  oval(g,bar,[x,y,z+.9],[.231,.347,1.12],key,18)
  for(let i=0;i<12;i++){
    const a=(i%4)*Math.PI*.5+.32*Math.floor(i/4)
    oval(g,vesicle,[x+.493*Math.sin(a),y+.49*Math.cos(a),z+.53+.543*Math.floor(i/4)],[.219,.204,.221],key,10)
  }
  oval(g,active,[x,y,z],[1.04,.767,.165],key,17)
  flux(s,key,colors.glutamate,[-.69,-.27,.25,.71].map(dx=>t=>[x+dx*.74+.128*Math.sin(7*t+dx),y-.25,z-.11-1.09*t]),
    level,{copies:3,r:.115,rate:24})
}
