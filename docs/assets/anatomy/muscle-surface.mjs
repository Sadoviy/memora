import * as T from './three.mjs'

// Curved parts of the eyelids, lips and sphincter need coordinates around
// the opening. Use the resting line so the tissue grain follows the motion.
function circular(geometry,action){
  let guide=action.guide.map(x=>new T.Vector3().fromArray(x))
  if(guide[0].distanceTo(guide.at(-1))<.02)guide.pop()
  else if(action.companions.length){
    const opposite=action.data.parts[action.companions[0]].guide.map(x=>new T.Vector3().fromArray(x)).reverse()
    if(guide[0].distanceTo(opposite.at(-1))>guide[0].distanceTo(opposite[0]))opposite.reverse()
    guide[0].lerp(opposite.at(-1),.5)
    guide.at(-1).lerp(opposite[0],.5)
    guide=guide.concat(opposite.slice(1,-1))
  }else return
  const path=new T.CatmullRomCurve3(guide,true).getPoints(64)
  const center=path[0].clone(),normal=new T.Vector3()
  for(let i=1;i<path.length-1;i++)normal.add(path[i].clone().sub(center).cross(path[i+1].clone().sub(center)))
  normal.normalize()
  const U=path.slice(1).map((b,i)=>b.clone().sub(path[i]))
  const R=U.map(u=>u.clone().cross(normal).normalize())
  const {position,strand}=geometry.attributes,p=new T.Vector3(),v=new T.Vector3()
  for(let j=0;j<position.count;j++){
    p.fromBufferAttribute(position,j)
    let r=0,d=0,best=Infinity
    for(let i=0;i<U.length;i++){
      const u=U[i]
      v.subVectors(p,path[i])
      const f=Math.max(0,Math.min(1,v.dot(u)/Math.max(1.e-10,u.lengthSq())))
      const dist=v.addScaledVector(u,-f).lengthSq()
      if(dist<best){r=v.dot(R[i]);d=v.dot(normal);best=dist}
    }
    strand.setXY(j,r*96,d*96)
  }
}

// Angle weights keep isolated long triangles from flattening the fibres at
// their neighbours. A short bilateral pass leaves sharp muscle edges intact.
function normals(pos,faces){
  const n=new Float32Array(pos.length)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),t=new T.Vector3()
  const x=new T.Vector3(),y=new T.Vector3()
  const add=(i,f)=>{n[i]+=f*t.x;n[i+1]+=f*t.y;n[i+2]+=f*t.z}
  for(let j=0;j<faces.length;j+=3){
    const i=faces[j]*3,k=faces[j+1]*3,l=faces[j+2]*3
    a.fromArray(pos,i);b.fromArray(pos,k);c.fromArray(pos,l)
    x.subVectors(b,a);y.subVectors(c,a)
    t.crossVectors(x,y)
    const s=t.length()
    if(s<1e-12)continue
    const dot=x.dot(y)
    const A=Math.atan2(s,dot),B=Math.atan2(s,x.lengthSq()-dot)
    t.divideScalar(s)
    add(i,A);add(k,B);add(l,Math.PI-A-B)
  }
  for(let i=0;i<n.length;i+=3)x.fromArray(n,i).normalize().toArray(n,i)
  const smoothed=n.slice()
  const pair=(i,k)=>{
    x.fromArray(n,i);y.fromArray(n,k)
    const w=Math.min(1,Math.max(0,(x.dot(y)-.38)*2))*.075
    if(!w)return
    for(let j=0;j<3;j++){
      smoothed[i+j]+=n[k+j]*w
      smoothed[k+j]+=n[i+j]*w
    }
  }
  for(let j=0;j<faces.length;j+=3){
    const i=faces[j]*3,k=faces[j+1]*3,l=faces[j+2]*3
    pair(i,k);pair(k,l);pair(l,i)
  }
  for(let i=0;i<n.length;i+=3)x.fromArray(smoothed,i).normalize().toArray(smoothed,i)
  return smoothed
}

export function prepareSurface(obj,delta,action){
  const g=obj.geometry,xyz=g.attributes.position.array
  if(action.type==='ring'&&obj.name==='muscle')circular(g,action)
  const end=new Float32Array(xyz.length),mid=new Float32Array(xyz.length)
  for(let i=0;i<end.length;i++){end[i]=xyz[i]+delta[i];mid[i]=xyz[i]+.5*delta[i]}
  const a=normals(xyz,g.index.array),b=normals(mid,g.index.array),c=normals(end,g.index.array)
  // Quadratic interpolation through the reference normals at 0, 0.5 and 1.
  for(let i=0;i<b.length;i++)b[i]=2*b[i]-.5*(a[i]+c[i])
  g.attributes.normal.array.set(a)
  g.setAttribute('midNormal',new T.BufferAttribute(b,3))
  g.setAttribute('endNormal',new T.BufferAttribute(c,3))
  obj.userData.updateNormals=()=>{}
}
