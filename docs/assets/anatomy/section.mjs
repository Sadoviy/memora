import * as T from './three.mjs'
import {vertex,fragment} from './material.mjs'

// A projected exit face alone is ambiguous at two touching structures.
// Intersect each visible solid with the actual cutting plane, then fill
// between consecutive pairs of contour crossings. Even/odd filling retains
// cavities and disconnected components. No new anatomical data are inferred.
export function sectionFaces(geometry,offset,end,plane,emit){
  const attr=geometry.attributes.position
  const pos=attr.data?.array||attr.array,stride=attr.data?.stride||attr.itemSize||4
  const indices=geometry.index.array
  const {x:nx,y:ny,z:nz,w}=plane
  const edges=[]
  const zVertical=Math.abs(nz)<.85
  const lineHeight=zVertical?2:1
  const horizontal=zVertical?(Math.abs(nx)>Math.abs(ny)?1:0):0
  const scale=zVertical?(horizontal===1?Math.abs(nx):Math.abs(ny)):Math.abs(nz)
  if(scale<1e-6)return
  const distance=i=>pos[i]*nx+pos[i+1]*ny+pos[i+2]*nz-w
  function intersect(a,b,da,db){
    const t=da/(da-db)
    return [pos[a]+(pos[b]-pos[a])*t,pos[a+1]+(pos[b+1]-pos[a+1])*t,pos[a+2]+(pos[b+2]-pos[a+2])*t]
  }
  for(let i=offset;i<end;i+=3){
    const a=indices[i]*stride,b=indices[i+1]*stride,c=indices[i+2]*stride
    const da=distance(a),db=distance(b),dc=distance(c)
    const A=da>0,B=db>0,C=dc>0
    if(A===B&&B===C)continue
    let l=A!==B?intersect(a,b,da,db):intersect(b,c,db,dc)
    let h=C!==A?intersect(c,a,dc,da):intersect(b,c,db,dc)
    if(l[lineHeight]>h[lineHeight])[l,h]=[h,l]
    const lo=l[lineHeight],hi=h[lineHeight]
    if(hi-lo<1e-8)continue
    edges.push({lo,hi,l,h,x:l[horizontal],slope:(h[horizontal]-l[horizontal])/(hi-lo)})
  }
  if(edges.length<2)return
  edges.sort((a,b)=>a.lo-b.lo)
  const active=[]
  let next=0,y=edges[0].lo
  const at=(e,v)=>{
    const t=(v-e.lo)/(e.hi-e.lo)
    return e.l.map((x,j)=>x+(e.h[j]-x)*t)
  }
  while(active.length||next<edges.length){
    while(next<edges.length&&edges[next].lo<=y+1e-8)active.push(edges[next++])
    let stop=next<edges.length?edges[next].lo:Infinity
    for(let i=active.length-1;i>=0;i--){
      if(active[i].hi<=y+1e-8)active.splice(i,1)
      else stop=Math.min(stop,active[i].hi)
    }
    if(!isFinite(stop))break
    // Open contours, such as a duct cut off by the source scan, cannot
    // determine the tissue fill on this interval.
    if(active.length&&active.length%2===0&&stop-y>1e-7){
      const mid=(y+stop)/2
      for(const e of active)e.order=e.x+(mid-e.lo)*e.slope
      active.sort((a,b)=>a.order-b.order)
      for(let j=0;j<active.length;j+=2){
        const l=active[j],r=active[j+1]
        if(r.order-l.order<1e-7)continue
        emit(at(l,y),at(r,y),at(r,stop),at(l,stop))
      }
    }
    y=stop
  }
}

export class Sections{
  constructor(scene,colors){
    this.scene=scene
    this.colors=colors
    const uniforms={
      colors:{value:colors},kind:{value:7},preview:{value:0},reveal:{value:0},section:{value:new T.Vector4()},
      localLight:{value:1},identify:{value:false},muted:{value:0},pxPerMM:{value:1},layerAlpha:{value:1},split:{value:new T.Vector3()}
    }
    const mat=new T.ShaderMaterial({defines:{WORLD_POSITIONS:1,SECTION_CAP:1},uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
    mat.defaultAttributeValues.strand=[0,0]
    mat.defaultAttributeValues.shade=[.5,.5,.1,.1]
    this.mesh=new T.Mesh(new T.BufferGeometry(),mat)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=1
    this.mesh.visible=false
    scene.add(this.mesh)
  }
  update(objects,plane,moving,picking,scale){
    const mesh=this.mesh,u=mesh.material.uniforms
    mesh.visible=false
    if(!plane||moving&&!picking)return
    if(!u.section.value.equals(plane)||this.version!==this.colors.version){
      const rows=[]
      let missing=false
      for(const {layer,span,detail} of objects.values()){
        if(!span||!['central','organ'].includes(layer))continue
        if(!detail){missing=true;continue}
        const {ranges,first}=detail.userData
        const data=this.colors.image.data
        for(let id=span[0];id<=span[1];id++){
          const flags=data[id*4+3]
          if(!flags||flags>7)continue
          rows.push({id,g:detail,start:ranges[id-first],end:ranges[id-first+1]})
        }
      }
      const vertices=[],ids=[]
      for(const {id,g,start,end} of rows){
        sectionFaces(g,start,end,plane,(a,b,c,d)=>{
          vertices.push(...a,...b,...c,...a,...c,...d)
          ids.push(id,id,id,id,id,id)
        })
      }
      mesh.geometry.dispose()
      mesh.geometry=new T.BufferGeometry()
      mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      mesh.geometry.setAttribute('element',new T.Uint16BufferAttribute(ids,1))
      u.section.value.copy(plane)
      this.version=missing?null:this.colors.version
    }
    u.identify.value=picking
    u.pxPerMM.value=scale
    mesh.visible=mesh.geometry.attributes.position.count>0
  }
  dispose(){
    this.scene.remove(this.mesh)
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
