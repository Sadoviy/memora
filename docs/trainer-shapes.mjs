import * as T from './assets/anatomy/three.mjs'

// A profile swept along a spline, with independent radii at its control points.
function sweep(points,radii,sides){
 const vectors=points.map(p=>new T.Vector3(...p))
 const closed=vectors.length>3&&vectors[0].distanceToSquared(vectors.at(-1))<1e-12
 if(closed)vectors.pop()
 const path=new T.CatmullRomCurve3(vectors,closed)
 const spans=points.length-1
 const segments=spans===1?1:Math.max(8,spans*Math.max(1,Math.min(7,Math.ceil(45/spans))))
 const verts=[],faces=[],normals=[],tangent=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3()
 const frames=path.computeFrenetFrames(segments,closed)
 for(let i=0;i<=segments;i++){
  const t=i/segments
  path.getPointAt(t,p)
  const u=Math.min(path.getUtoTmapping(t)*spans,spans),k=Math.min(Math.floor(u),spans-1)
  const r=typeof radii==='number'?radii:T.MathUtils.lerp(radii[k],radii[k+1],u-k)
  n.copy(frames.normals[i]);b.copy(frames.binormals[i])
  for(let j=0;j<sides;j++){
   const a=j*2*Math.PI/sides
   v.copy(n).multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a))
   normals.push(v.x,v.y,v.z)
   v.multiplyScalar(r).add(p);verts.push(v.x,v.y,v.z)
   if(i){
    const l=(i-1)*sides+j,m=(i-1)*sides+(j+1)%sides
    faces.push(l,m,l+sides,m,m+sides,l+sides)
   }
  }
 }
 if(!closed)for(const edge of [0,segments]){
  const offset=verts.length/3,sign=edge?1:-1
  tangent.copy(frames.tangents[edge]).multiplyScalar(sign)
  for(let j=0;j<sides;j++){
   const p=(edge*sides+j)*3
   verts.push(verts[p],verts[p+1],verts[p+2]);normals.push(...tangent.toArray())
   if(j>1)faces.push(offset,offset+j-(edge?1:0),offset+j-(edge?0:1))
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setIndex(faces)
 if(Array.isArray(radii))geo.computeVertexNormals()
 return geo
}
function part(type,a,b,rotation,detail){
 if(type==='tube')return sweep(a,b,detail===2?18:12)
 if(type==='mesh'){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(a.flat(),3))
  geo.setIndex(b.flat());geo.computeVertexNormals()
  return geo
 }
 const box=type==='box'
 const geo=box?new T.BoxGeometry(1,1,1,6,6,6):new T.SphereGeometry(1,detail===2?32:16,detail===2?20:12)
 const size=Array.isArray(b)?b:[b,b,b]
 geo.scale(...size)
 if(box){
  const pos=geo.attributes.position,normal=geo.attributes.normal,r=Math.min(...size)*.18
  const max=new T.Vector3(...size).multiplyScalar(.5).addScalar(-r),min=max.clone().negate()
  const p=new T.Vector3(),q=new T.Vector3()
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i)
   q.copy(p).clamp(min,max)
   p.sub(q).normalize()
   normal.setXYZ(i,p.x,p.y,p.z)
   q.addScaledVector(p,r)
   pos.setXYZ(i,q.x,q.y,q.z)
  }
 }
 if(rotation)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)))
 return geo.translate(...a)
}

// Merge the objects of each selectable structure into one draw call.
export function buildScene(parts){
 const batches=new Map(),bounds=new T.Box3()
 for(const [type,label,hex,a,b,rotation] of parts){
  const detail=type==='ball'&&(parts.length<110||Math.max(...(Array.isArray(b)?b:[b]))>.16)?2:parts.length<170?2:1
  const geo=part(type,a,b,rotation,detail)
  geo.computeBoundingBox();bounds.union(geo.boundingBox)
  if(!batches.has(label))batches.set(label,[])
  batches.get(label).push({geo,hex})
 }
 const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3())
 const scale=1.84/Math.max(extent.x,extent.y,extent.z)
 const group=new T.Group()
 for(const [name,batch] of batches){
  const count=batch.reduce((n,x)=>n+x.geo.attributes.position.count,0)
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Float32Array(count*3)
  const indices=new (count>65535?Uint32Array:Uint16Array)(batch.reduce((n,x)=>n+x.geo.index.count,0))
  let vertex=0,base=0
  for(const {geo,hex} of batch){
   const color=new T.Color('#'+hex)
   geo.translate(-center.x,-center.y,-center.z).scale(scale,scale,scale)
   positions.set(geo.attributes.position.array,vertex*3)
   normals.set(geo.attributes.normal.array,vertex*3)
   for(let j=0;j<geo.attributes.position.count;j++)color.toArray(colors,3*(vertex+j))
   for(const i of geo.index.array)indices[base++]=vertex+i
   vertex+=geo.attributes.position.count
   geo.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  geo.setIndex(new T.BufferAttribute(indices,1))
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.04}))
  mesh.name=name
  group.add(mesh)
 }
 return group
}
