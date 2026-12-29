import * as T from './three.mjs'
import {mat,vec,stroke,surface,TAU} from './micro-geometry.mjs'

// Procedural detail lives in the undeformed coordinates of each lamella.
// Changing the cut, zoom or pulse does not make the fibres slide over it.
export function tissue(color,texture='collagen',options={}){
  const m=mat(color,{roughness:.49,metalness:.012,...options})
  const layer={collagen:1,muscle:2,lining:3,silk:4,axon:5,capillary:6}[texture]||0
  m.customProgramCacheKey=()=> 'histology-'+layer
  m.userData.pulse={value:-500}
  m.onBeforeCompile=shader=>{
    shader.uniforms.pulseX=m.userData.pulse
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n rest=position;')
    shader.fragmentShader=`
    varying vec3 rest;
    uniform float pulseX;
    float scramble3(vec3 p){
      p=fract(p*vec3(.1031,.103,.0973));
      p+=dot(p,p.yxz+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float tissueNoise(vec3 p){
      vec3 b=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      vec2 h=vec2(0.,1.);
      return mix(mix(mix(scramble3(b),scramble3(b+h.yxx),f.x),mix(scramble3(b+h.xyx),scramble3(b+h.yyx),f.x),f.y),
        mix(mix(scramble3(b+h.xxy),scramble3(b+h.yxy),f.x),mix(scramble3(b+h.xyy),scramble3(b+h.yyy),f.x),f.y),f.z);
    }
    float membrane(float x,float w){
      float a=clamp(fwidth(x),.008,.48);
      return (1.-smoothstep(w,w+a,abs(fract(x+.5)-.5)))*(1.-smoothstep(.2,.48,a));
    }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=normalize(rest.yz+vec2(.0001));
      float a=atan(uv.y,uv.x)/6.28318530718;
      float x=rest.x;
      float noiseV=tissueNoise(rest*1.78);
      float woven=tissueNoise(vec3(x*.41,uv*17.));
      float wave=sin(12.56637*a+.67*x);
      float intensity=.95+.106*noiseV;
      #if ${layer} == 1
        float threads=membrane(a*87.+.39*wave+.33*sin(43.982*a+.42*x),.051);
        float fine=membrane(a*144.-.34*sin(x*.72+12.56637*a),.035);
        intensity+=.165*(woven-.58)+.131*threads+.092*fine;
      #elif ${layer} == 2
        float band=membrane(x*1.36+.24*wave+.164*sin(18.8495*a+.75*x),.052);
        intensity+=.25*(tissueNoise(vec3(x*1.286,uv*2.7))-.42)-.16*band;
      #elif ${layer} == 3
        float circum=a*23.+wave*.064;
        float row=floor(circum);
        float tiling=x*.228+.52*mod(row,2.)+.105*sin(.9*x+12.56637*a);
        float lines=membrane(circum,.021)+membrane(tiling,.014);
        float nucleus=length(vec2(2.84*abs(fract(circum)-.5),1.35*abs(fract(tiling)-.5)));
        intensity+=.109*(woven-.42)-.165*lines-.17*(1.-smoothstep(.18,.286,nucleus));
      #elif ${layer} == 6
        float row=a*11.3+.127*wave;
        float longitudinal=x/16.68+.327*mod(floor(row),2.)+.059*sin(a*12.566+.83*x);
        float seams=membrane(row,.014)+membrane(longitudinal,.012);
        intensity+=.096*(woven-.5)-.136*seams+.037*sin(x*.875+a*82.);
      #else
        intensity+=.081*(woven-.37);
      #endif
      diffuseColor.rgb*=intensity;
    `).replace('#include <opaque_fragment>',`
      float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.55);
      outgoingLight+=vec3(.111,.081,.065)*edge;
      #if ${layer} == 5
        float sd=pulseX-rest.x;
        float lit=exp(-abs(sd)*.67);
        float recover=smoothstep(.35,2.1,sd)*(1.-smoothstep(3.,10.,sd));
        outgoingLight=mix(outgoingLight,vec3(.047,.683,.82)*(.55+edge*.2),recover*.93);
        outgoingLight+=vec3(2.56,1.31,.375)*lit;
      #endif
      #include <opaque_fragment>
    `)
  }
  return m
}

export const circle=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)]

// Combine only contiguous static pieces with the same material and teaching
// key. Retain the pickable identities of the sheath, fibres and endothelium.
export function consolidate(root){
  const byMaterial=new Map()
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.morphTargetInfluences)return
    if(!byMaterial.has(o.material))byMaterial.set(o.material,new Map())
    const table=byMaterial.get(o.material),id=o.userData.topic
    if(!table.has(id))table.set(id,[])
    table.get(id).push(o)
  })
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  for(const [material,sets] of byMaterial)for(const [id,items] of sets){
    if(items.length<2)continue
    let total=0,indices=0
    for(const o of items){
      const g=o.geometry
      total+=g.attributes.position.count
      indices+=g.index?.count||g.attributes.position.count
    }
    const p=new Float32Array(total*3),n=new Float32Array(total*3),idx=new Uint32Array(indices)
    let i=0,k=0
    for(const o of items){
      const g=o.geometry,attributes=g.attributes
      const matrix=inverse.clone().multiply(o.matrixWorld)
      const normal=new T.Matrix3().getNormalMatrix(matrix)
      const tmp=vec()
      for(let j=0;j<attributes.position.count;j++){
        tmp.fromBufferAttribute(attributes.position,j).applyMatrix4(matrix).toArray(p,(i+j)*3)
        tmp.fromBufferAttribute(attributes.normal,j).applyNormalMatrix(normal).toArray(n,(i+j)*3)
      }
      if(g.index)for(const q of g.index.array)idx[k++]=i+q
      else for(let j=0;j<attributes.position.count;j++)idx[k++]=i+j
      i+=attributes.position.count
      o.removeFromParent()
      g.dispose()
    }
    const geo=new T.BufferGeometry()
    geo.setIndex(new T.BufferAttribute(idx,1))
    geo.setAttribute('position',new T.BufferAttribute(p,3))
    geo.setAttribute('normal',new T.BufferAttribute(n,3))
    const result=new T.Mesh(geo,material)
    result.userData.topic=id
    root.add(result)
  }
}

// A native WebGL morph interpolates sampled cross sections. Only the small
// set of influence coefficients changes per frame, even in a detailed view.
export function shape(root,fn,count=1){
  const all=[]
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh)return
    const g=mesh.geometry,base=g.attributes.position
    g.morphAttributes.position=[];g.morphAttributes.normal=[]
    const shadow=new T.BufferGeometry()
    shadow.setIndex(g.index)
    for(let i=1;i<=count;i++){
      const target=base.clone()
      for(let j=0;j<target.count;j++){
        const [x,y,z]=fn(base.getX(j),base.getY(j),base.getZ(j),i/count,j,mesh)
        target.setXYZ(j,x,y,z)
      }
      shadow.setAttribute('position',target)
      shadow.computeVertexNormals()
      g.morphAttributes.position.push(target)
      g.morphAttributes.normal.push(shadow.attributes.normal.clone())
    }
    shadow.dispose()
    mesh.updateMorphTargets()
    mesh.frustumCulled=false
    all.push(mesh.morphTargetInfluences)
  })
  return x=>{
    const f=Math.max(0,Math.min(1,x))*count
    for(const values of all)for(let i=0;i<count;i++)values[i]=Math.max(0,1-Math.abs(i+1-f))
  }
}

export function wrapped(group,material,topic,x0,x1,inner,thick,arc0,arc1,steps=80,segments=62){
  const point=(u,v,t)=>{
    const x=x0+(x1-x0)*u
    const a=(2*v-1)*(arc0+(arc1-arc0)*t)
    return circle(x,inner(x)+thick*t,a)
  }
  surface(group,material,steps,segments,(u,v)=>point(u,v,1),topic)
  surface(group,material,steps,segments,(u,v)=>point(u,1-v,0),topic)
  for(const a of [0,1]){
    surface(group,material,segments,4,(v,t)=>point(a,v,t),topic)
    surface(group,material,steps,4,(u,t)=>point(u,a,t),topic)
  }
}

// Fibres of the adventitia, and small arterioles supplying the outer coat.
export function exterior(group,x0,x1,r,arc,topic,vessels=true){
  const light=mat(0xf1ba96),dark=mat(0xb67560),red=mat(0x9d3033),blue=mat(0x624464)
  for(let i=0;i<36;i++){
    const a=(i/35*2-1)*(arc-.06)
    stroke(group,i%3?light:dark,Array.from({length:24},(_,j)=>{
      const x=x0+j*(x1-x0)/23
      return circle(x,r(x)+.025*Math.cos(x+i),a+.034*Math.cos(j*.81+i)+.022*Math.sin(1.63*j+i*2.))
    }),.038+.026*(.5+.5*Math.sin(i*3.23)),topic)
  }
  if(vessels)for(const sign of [-1,1]){
    const coat=sign<0?blue:red
    const line=(start,count,radius,fn)=>{
      const points=Array.from({length:count},(_,j)=>{
        const x=x0+(start+j)*(x1-x0)/38
        return circle(x,r(x)+.161,fn(j+start))
      })
      stroke(group,coat,points,radius,topic)
    }
    const wave=j=>sign*(arc-.28+.105*Math.cos(j*.33)+.037*Math.sin(.84*j))
    line(0,39,.117,wave)
    for(const t of [3,11,17,26])line(t,11,.071,j=>wave(j)-sign*(j-t)*.061)
  }
}
