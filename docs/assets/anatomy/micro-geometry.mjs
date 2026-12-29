import * as T from './three.mjs'
import {dispose,Batch} from './sarcomere.mjs'
export {ease,unit,batches,begin,finish} from './sarcomere.mjs'
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const TAU=Math.PI*2
export function mat(color,extra={}){
  return new T.MeshStandardMaterial({color,roughness:.43,metalness:.035,side:T.DoubleSide,...extra})
}
export function attach(group,geometry,material,key){
  const m=new T.Mesh(geometry,material.isMaterial?material:mat(material))
  group.add(m)
  m.userData.topic=key
  return m
}
export function bead(group,color,r,at,key){
  const m=attach(group,new T.SphereGeometry(1,32,20),color,key)
  m.position.set(...at)
  m.scale.set(...r)
  return m
}
export function ring(group,color,r,t,at,key){
  const m=attach(group,new T.TorusGeometry(r,t,10,64),color,key)
  m.position.set(...at)
  m.rotation.y=Math.PI/2
  return m
}
export function stroke(group,color,points,width,key,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)),closed)
  return attach(group,new T.TubeGeometry(path,Math.max(14,points.length*3),width,8,closed),color,key)
}
export function surface(group,color,nu,nv,fn,key){
  const xyz=[],index=[]
  for(let i=0;i<=nu;i++){
    for(let j=0;j<=nv;j++){
      xyz.push(...fn(i/nu,j/nv))
      const a=i*(nv+1)+j,b=a+nv+1
      if(i<nu&&j<nv)index.push(a,a+1,b,b,a+1,b+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return attach(group,geo,color,key)
}
// Varying radius with true end and side faces. The cut faces stay visible
// from behind when the viewer turns the specimen over.
export function sleeve(group,color,key,start,end,rad,thick,arc=1.84,segments=54,shift=0){
  const medium=color.isMaterial?color:mat(color)
  const point=(u,v,t)=>{
    const x=start+(end-start)*u
    const a=shift+(2*v-1)*arc
    const r=rad(x)+thick*t
    return [x,r*Math.cos(a),r*Math.sin(a)]
  }
  const n=Math.max(16,Math.round(23*arc))
  const part=new T.Group()
  group.add(part)
  surface(part,medium,segments,n,(u,v)=>point(u,v,1),key)
  surface(part,medium,segments,n,(u,v)=>point(u,1-v,0),key)
  for(const a of [0,1]){
    surface(part,medium,n,1,(v,t)=>point(a,v,t),key)
    if(arc<Math.PI)surface(part,medium,segments,1,(u,t)=>point(u,a,t),key)
  }
  return part
}
export function cloud(group,color,count,key,glow=0,quality=1){
  const b=new Batch(group,new T.SphereGeometry(1,12*quality,8*quality),color,count,glow)
  b.mesh.userData.topic=key
  return b
}
export function label(key,point,side,title){
  return {key,point,side,title}
}
export class DetailScene{
  constructor(stage){
    this.stage=stage
    const root=this.root=new T.Group()
    const key=new T.DirectionalLight(0xffefdf,2.4)
    key.position.set(-5,-6,9)
    const rim=new T.DirectionalLight(0xc5eaff,2.05)
    rim.position.set(6,5,-4)
    root.add(key,rim,new T.HemisphereLight(0xe4efff,0xeaabaf,1.43))
    stage.scene.add(root)
    this.labels=[]
  }
  pick(x,y){
    const ray=new T.Raycaster(),s=this.stage
    ray.setFromCamera({x:2*x/s.W-1,y:1-2*y/s.H},s.camera)
    const objects=[]
    this.root.traverseVisible(o=>{
      if(!o.isMesh||!o.userData.topic)return
      // InstancedMesh caches bounds on the object, ordinary meshes on the geometry.
      if(o.isInstancedMesh)o.boundingSphere=null
      else o.geometry.boundingSphere=null
      objects.push(o)
    })
    const hit=ray.intersectObjects(objects,false)[0]
    return hit?.object.userData.topic
  }
  dispose(){dispose(this.root)}
}
