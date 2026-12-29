import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {heartMaterial} from './heart-material.mjs'
import {createRig} from './cycle.mjs'
import {bindPapillary} from './papillary.mjs'
import {bindVolume} from './papillary-volume.mjs'

// A separate, closed high-detail surface for this specimen only. IDs are
// resolved by anatomical key to keep selections identical in both viewers.
const cache=new WeakMap()
async function readSurface(stage){
  const res=await fetch(asset('cardiac.bin'),{signal:stage.signal})
  if(!res.ok)throw Error('Не удалось открыть детальную модель сердца')
  const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return decodeHeart(data,stage.items)
}
export function decodeHeart(data,items){
  const [signature,length]=new Uint32Array(data,0,2)
  if(signature!==0x31524f43||length>data.byteLength-8)throw Error('Повреждён заголовок модели сердца')
  const {parts,leaves,seams,volume}=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,length)))
  const keys=new Map(items.map(p=>[p.key,p.id]))
  const count=parts.reduce((n,r)=>n+r[1],0)
  const indices=new Uint32Array(3*parts.reduce((n,r)=>n+r[2],0))
  const rest=new Float32Array(count*3),signals=new Int16Array(count*2),detail=new Uint8Array(count*4),ids=new Uint16Array(count)
  const rows=[]
  let offset=8+length,v=0,t=0
  for(const [key,n,nt] of parts){
    const id=keys.get(key)
    if(!id||n>65535)throw Error('Не найдена часть модели сердца. '+key)
    const p=new Float32Array(data,offset,n*3);offset+=n*12
    rest.set(p,v*3)
    detail.set(new Uint8Array(data,offset,n*4),v*4);offset+=n*4
    signals.set(new Int16Array(data,offset,n*2),v*2);offset+=n*4
    const f=new Uint16Array(data,offset,nt*3);offset+=nt*6+2*(nt%2)
    for(let i=0;i<f.length;i++)indices[t++]=v+f[i]
    ids.fill(id,v,v+n)
    rows.push({id,key,from:v,to:v+n,first:t-f.length,last:t})
    v+=n
  }
  if(offset!==data.byteLength)throw Error('Повреждены данные поверхности сердца')
  return {rows,rest,indices,ids,detail,signals,leaves,seams,volume}
}
export function heartData(stage){
  if(!cache.has(stage))cache.set(stage,readSurface(stage).catch(error=>{cache.delete(stage);throw error}))
  return cache.get(stage)
}

// Normals depend on deformation. Accumulate by triangle area; unite duplicated
// edge samples at chamber and vessel joins before normalizing for the GPU.
function normals(geometry,seams){
  const p=geometry.attributes.position.array
  const attr=geometry.attributes.normal,n=attr.array
  const t=geometry.index.array
  n.fill(0)
  for(let i=0;i<t.length;i+=3){
    const a=3*t[i],b=3*t[i+1],c=3*t[i+2]
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const r=p[c]-p[a],s=p[c+1]-p[a+1],q=p[c+2]-p[a+2]
    const nx=y*q-z*s,ny=z*r-x*q,nz=x*s-y*r
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
  }
  for(const seam of seams){
    let x=0,y=0,z=0
    for(const i of seam){x+=n[3*i];y+=n[3*i+1];z+=n[3*i+2]}
    for(const i of seam){n[3*i]=x;n[3*i+1]=y;n[3*i+2]=z}
  }
  attr.needsUpdate=true
}

export function assembleHeart(data,source,output,colors,kernel){
  const p=kernel?.positions||data.rest.slice()
  for(const row of data.rows){
    source.set(row.id,data.rest.subarray(3*row.from,3*row.to))
    output.set(row.id,p.subarray(3*row.from,3*row.to))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',new T.BufferAttribute(kernel?.normals||new Float32Array(p.length),3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('element',new T.BufferAttribute(data.ids,1))
  geo.setAttribute('rest',new T.BufferAttribute(data.rest,3))
  geo.setAttribute('tissue',new T.BufferAttribute(data.detail,4))
  geo.setAttribute('electrical',new T.BufferAttribute(data.signals,2))
  geo.setIndex(new T.BufferAttribute(data.indices,1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(19,-22,1312),144)
  geo.userData.fixedBounds=true
  const m=heartMaterial(colors)
  const mesh=new T.Mesh(geo,m)
  mesh.name='heart'
  mesh.frustumCulled=false
  mesh.userData.updateNormals=kernel?()=>{kernel.shade();geo.attributes.normal.needsUpdate=true}:()=>normals(geo,data.seams)
  mesh.userData.release=()=>m.uniforms.grain.value.dispose()
  return mesh
}
export function connectHeart(exercise,data){
  exercise.parts=data.rows.map(r=>r.id)
  exercise.rig={...exercise.rig,leaves:data.leaves,sleeves:[],volume:data.volume}
}
export function createHeartRig(exercise,source,kernel){
  const move=createRig(exercise,source,kernel)
  if(exercise.parts.length<47)return move
  const chords=bindPapillary(exercise,source)
  const balance=exercise.rig.volume&&bindVolume(exercise,source)
  return (u,out)=>{
    chords(u,move(u,out))
    return balance?balance(u,out):out
  }
}

// Same colours and topology in Organ → Heart, including part picking and
// clipping. No clock or dynamic control fields are needed in this view.
export async function staticHeart(stage){
  const data=await heartData(stage)
  if(stage.signal.aborted)return
  const mesh=assembleHeart(data,new Map(),new Map(),stage.assets.colors)
  mesh.userData.updateNormals()
  mesh.visible=false
  stage.scene.add(mesh)
  const u=mesh.material.uniforms
  return {
    mesh,
    prepare(plane,picking,scale,options){
      mesh.visible=!!options
      if(!options)return
      if(plane)u.section.value.copy(plane)
      else u.section.value.set(0,0,0,1)
      u.identify.value=picking
      u.pxPerMM.value=scale
      u.reveal.value=+options.reveal
      u.atlas.value=1
      u.studio.value=options.studio||0
    },
    dispose(){
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.userData.release()
      mesh.material.dispose()
    }
  }
}
