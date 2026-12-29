import * as T from './three.mjs'
import {clamp} from './stage.mjs'

const vec=()=>new T.Vector3()
const mix=(a,b,t)=>a+(b-a)*t
const unit=(a,b)=>vec().subVectors(b,a).normalize()
const flowRate=r=>clamp(Math.sqrt(Math.max(.01,r)),.46,3.35)
const kind=step=>step.wall==='artery'||step.wall==='nerve'?1:step.wall==='vein'?-1:0

// Arc lengths stay tied to the original graph. The second coordinate measures
// travel in an illustrative velocity field. It supplies one common lookup for
// the vessel wall, the moving particles, the axons and the tracking camera.
function controls(steps){
  const anchors=[]
  let length=0
  for(const s of steps){
    s.flowStart=length
    for(const [i,p] of s.points.entries()){
      const at=new T.Vector3(...p),prev=anchors.at(-1)
      if(prev&&prev.at.distanceToSquared(at)<1e-10)continue
      const f=s.lengths[i]/Math.max(s.length,1e-8)
      const oxygen=s.kind==='gain'?f:s.kind==='loss'?1-f:s.kind==='oxy'?1:0
      anchors.push({at,length:length+s.lengths[i],time:s.start+s.seconds*f,oxygen,r:clamp(s.rad[i]/100,.055,16),wall:kind(s)})
    }
    length+=s.length
  }
  if(anchors.length<2)return []
  for(const dir of [1,-1]){
    for(let i=dir===1?1:anchors.length-2;i>=0&&i<anchors.length;i+=dir){
      const p=anchors[i],q=anchors[i-dir],ds=Math.abs(q.length-p.length)
      p.r=mix(q.r,p.r,1-Math.exp(-ds/Math.max(.45,p.r*.64)))
    }
  }
  for(const [i,p] of anchors.entries()){
    const a=anchors[i-1]||p,b=anchors[i+1]||p
    const A=unit(a.at,p.at),B=unit(p.at,b.at)
    const limit=1-Math.max(0,-A.dot(B))
    p.slope=A.add(B).normalize().multiplyScalar(limit)
    p.flow=i?a.flow+(p.length-a.length)/flowRate((p.r+a.r)*.5):0
  }
  return anchors
}

function evenSamples(anchors,n){
  const result=[]
  let j=0
  for(let i=0;i<=n;i++){
    const f=i/n*anchors.at(-1).flow
    while(j+2<anchors.length&&anchors[j+1].flow<f)j++
    const a=anchors[j],b=anchors[j+1]
    const t=clamp((f-a.flow)/(b.flow-a.flow||1),0,1)
    const span=b.length-a.length
    const at=vec().lerpVectors(a.at,b.at,t*t*(3-2*t))
      .addScaledVector(a.slope,t*(1-t)*(1-t)*span)
      .addScaledVector(b.slope,-t*t*(1-t)*span)
    // Keep the smoothed arc close to the digitised centre line at bends.
    const chord=vec().lerpVectors(a.at,b.at,t)
    const r=mix(a.r,b.r,t),limit=Math.max(.055,.32*r),d=at.distanceTo(chord)
    if(d>limit)at.lerp(chord,1-limit/d)
    result.push({at,r,flow:f,length:mix(a.length,b.length,t),time:mix(a.time,b.time,t),
      wall:mix(a.wall,b.wall,t),oxygen:mix(a.oxygen,b.oxygen,t)})
  }
  return result
}

// The graph meets at points. A stream turns through a finite volume at a
// branch. Average over a fraction of the lumen, keep the ends fixed and
// bound the deviation from the measured line at every sample.
function roundBends(rows){
  const dst=rows.map(({at,r},i)=>{
    const gap=rows[1].flow*flowRate(r)
    const sigma=.59*r/Math.max(.001,gap)
    const h=Math.min(32,i,rows.length-1-i,Math.ceil(2.7*sigma))
    if(!h||sigma<.34)return at
    const next=at.clone()
    let total=1
    for(let k=1;k<=h;k++){
      const w=Math.exp(-.5*k*k/(sigma*sigma))
      next.addScaledVector(rows[i-k].at,w).addScaledVector(rows[i+k].at,w)
      total+=2*w
    }
    next.divideScalar(total)
    const distance=next.distanceTo(at)
    if(distance>.36*r)next.lerp(at,1-.36*r/distance)
    return next
  })
  for(let i=0;i<rows.length;i++)rows[i].at=dst[i]
  return rows
}

// Parallel transport avoids the flips a Frenet frame can acquire at an
// inflection. Gradually reduce the radius only where a sweep would turn
// through itself. Do this before deriving the inner and outer lamellae.
function frames(rows){
  const quat=new T.Quaternion(),last=rows.length-1
  const forward=(i,d)=>rows[clamp(i+d,0,last)]
  for(let i=0;i<=last;i++){
    const p=rows[i],prev=rows[i-1]
    const step=p.at.distanceTo(forward(i,i===last?-1:1).at)
    const half=clamp(Math.round(.32*p.r/Math.max(.025,step)),1,12)
    p.axis=unit(forward(i,-half).at,forward(i,half).at)
    if(p.axis.lengthSq()<.5)p.axis.copy(prev?.axis||new T.Vector3(1,0,0))
    if(prev){
      quat.setFromUnitVectors(prev.axis,p.axis)
      p.u=prev.u.clone().applyQuaternion(quat).normalize()
    }else{
      p.u=vec().set(0,0,1)
      if(Math.abs(p.axis.z)>.94)p.u.set(0,1,0)
      p.u.cross(p.axis).normalize()
    }
    p.v=vec().crossVectors(p.axis,p.u).normalize()
    p.u.crossVectors(p.v,p.axis).normalize()
  }
  for(let i=1;i<last;i++){
    const p=rows[i],a=rows[i-1],b=rows[i+1]
    const bend=b.axis.distanceTo(a.axis)
    if(bend>.0001)p.r=Math.min(p.r,Math.max(.08,.84*(b.length-a.length)/bend))
  }
  for(const d of [1,-1]){
    for(let i=d===1?1:last-1;i>=0&&i<=last;i+=d){
      const p=rows[i],q=rows[i-d]
      p.r=Math.min(p.r,q.r+Math.abs(q.length-p.length)*.48)
    }
  }
  return rows
}
export function centerline(steps){
  const anchors=controls(steps)
  if(anchors.length<2)return []
  const n=clamp(Math.ceil(anchors.at(-1).flow/(steps[0].kind==='nerve'?.263:.196)),12,10240)
  return frames(roundBends(evenSamples(anchors,n)))
}

// Separate nerve routes can run inside one trunk for many centimetres
// before the fascicles diverge. They need a single outer sheath there.
// The two digitised polylines may sample the same segment differently.
function sharedTrunk(e,active,out){
  if(!active)return 0
  const pts=active.points
  for(let n=1;n<e.points.length;n++){
    const k=out?n:e.points.length-1-n,p=e.points[k]
    let close=false
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i]
      const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2]
      const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
      const f=clamp((x*u+y*v+z*w)/(u*u+v*v+w*w||1),0,1)
      const limit=Math.max(.107,.0042*Math.max(active.rad?.[i]||0,e.rad[k]))
      if((x-u*f)**2+(y-v*f)**2+(z-w*f)**2<=limit*limit){close=true;break}
    }
    if(!close)return n-1
  }
  return e.points.length-1
}

// Only add actual incoming or outgoing neighbours of a graph junction. Avoid
// virtual exchanges, shared stems and alternative sensory pathways on the
// very same bundle. Keep the unselected part short and unilluminated.
export function forks(graph,path){
  const used=new Set(path),joins=new Set(path.flatMap(e=>[e.from,e.to]))
  const parts=new Set(path.flatMap(e=>e.keys)),result=[],seen=new Set()
  // The graph splits long stems at every ostium. Keep the parent vessel
  // continuous past the selected daughter, even across many short edges.
  const next=new Map()
  for(const e of graph.edges){
    if(used.has(e)||!e.rad||!e.wall||!e.keys?.length)continue
    for(const id of [e.to,e.from]){
      if(!next.has(id))next.set(id,[])
      next.get(id).push(e)
    }
  }
  for(const e of graph.edges){
    if(used.has(e)||!e.rad||!e.wall||e.points.length<2||!e.keys?.length)continue
    const out=joins.has(e.from),incoming=joins.has(e.to)
    if(out===incoming||e.wall==='nerve'&&e.keys.every(k=>parts.has(k)))continue
    const id=out?e.from:e.to
    // Tributaries drain into separate atrial ostia. Their common route
    // node describes a chamber, not a physical fork in a vein.
    if(['ra','la','rv','lv'].includes(id))continue
    const key=id+'|'+e.keys.join(',')
    if(seen.has(key))continue
    seen.add(key)
    const overlap=e.wall==='nerve'?sharedTrunk(e,path.find(q=>(out?q.from:q.to)===id),out):0
    if(overlap>=e.points.length-1)continue
    const k=out?overlap:e.points.length-1-overlap
    const r=e.rad[k]/100,extent=e.wall==='nerve'?clamp(19*r,12,42):clamp(13*r,10,105)
    const points=[e.points[k]],rad=[e.rad[k]],lengths=[0],segments=[]
    const visited=new Set()
    let line=e
    while(line&&!visited.has(line)&&visited.size<30&&lengths.at(-1)<extent-.001){
      visited.add(line)
      const first=line===e?k:out?0:line.points.length-1
      for(let i=first+(out?1:-1);i>=0&&i<line.points.length;i+=out?1:-1){
        const a=points.at(-1),b=line.points[i]
        const d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
        if(d<1e-4)continue
        const f=Math.min(1,(extent-lengths.at(-1))/d)
        const [start,end]=line.offsets||[0,line.points.length-1]
        const offset=j=>j===0?start:j===line.points.length-1?end:Math.floor(start)+j
        const from=offset(i+(out?-1:1))
        segments.push({edge:line,at:lengths.at(-1),from,to:mix(from,offset(i),f)})
        points.push(b.map((v,j)=>mix(a[j],v,f)))
        rad.push(mix(rad.at(-1),line.rad[i],f))
        lengths.push(lengths.at(-1)+d*f)
        if(lengths.at(-1)>=extent-.001)break
      }
      const tip=out?line.to:line.from
      line=next.get(tip)?.find(q=>q.wall===e.wall&&(out?q.from:q.to)===tip&&
        !joins.has(out?q.to:q.from)&&q.keys.some(k=>e.keys.includes(k)))
    }
    const length=lengths.at(-1)
    if(length<Math.min(3,r))continue
    if(!out){
      points.reverse();rad.reverse();lengths.reverse()
      for(let i=0;i<lengths.length;i++)lengths[i]=length-lengths[i]
    }
    const rows=centerline([{...e,points,rad,lengths,length,start:0,seconds:1}])
    if(rows.length>1)result.push({rows,out,segments,stem:e.keys.some(k=>parts.has(k)),width:r})
  }
  return result.sort((a,b)=>b.stem-a.stem||b.width-a.width).slice(0,66)
}

// Distances on a side branch are measured outwards from the fork, even
// on an incoming vein. Preserve the edge's original direction for routing.
export function branchPoint({segments,out,source,rows},distance){
  const length=(source||rows).at(-1).length
  const s=clamp(distance,.001*length,.999*length)
  let k=0
  while(k+1<segments.length&&segments[k+1].at<=s)k++
  const {edge,at,from,to}=segments[k]
  const f=(s-at)/((segments[k+1]?.at??length)-at)
  const [a,b]=edge.offsets||[0,edge.points.length-1]
  const margin=Math.min(.0001,(b-a)*.1)
  return {edge,out,offset:clamp(mix(from,to,f),a+margin,b-margin)}
}

// When the selected route turns into a daughter vessel, the unselected
// continuation is often much wider than the bend. Carry its wall across
// the junction into the straight trunk. Both ends are then inside another
// lumen instead of ending at an open cross-section in the middle of a Y.
function extendStem(rows,g){
  const {joint,out}=g,source=g.rows,dir=out?-1:1
  const near=out?source[0]:source.at(-1),trunk=rows[joint]
  const n=source.length
  const result={...g,junction:trunk.length,origin:out?0:n-1,source}
  if(near.r<trunk.r*.77||near.r>trunk.r*3.5)return result
  let k=joint
  while(rows[k+dir]&&Math.abs(rows[k].length-trunk.length)<near.r*2.15)k+=dir
  const end=rows[k],length=Math.abs(end.length-trunk.length)
  if(length<near.r*.84||end.r<near.r*.56||near.axis.dot(end.axis)<.58)return result
  const travel=unit(near.at,end.at)
  if(travel.dot(near.axis)*dir<.62)return result
  const chord=near.at.distanceTo(end.at)
  const ext=[],count=Math.max(16,Math.min(72,Math.ceil(length/.42)))
  const rot=new T.Quaternion()
  for(let i=1;i<=count;i++){
    const t=i/count,f=t*t*(3-2*t)
    const at=vec().lerpVectors(near.at,end.at,f)
      .addScaledVector(near.axis,dir*t*(1-t)*(1-t)*chord)
      .addScaledVector(end.axis,-dir*t*t*(1-t)*chord)
    const axis=vec().lerpVectors(near.axis,end.axis,f).normalize()
    rot.setFromUnitVectors(near.axis,axis)
    const r=mix(near.r,end.r,f)*(1-.32*Math.pow(t,3.8))
    ext.push({...near,at,axis,r,length:near.length+dir*length*t,flow:near.flow+dir*length*t/flowRate(r),
      u:near.u.clone().applyQuaternion(rot),v:near.v.clone().applyQuaternion(rot)})
  }
  result.rows=out?ext.reverse().concat(source):source.concat(ext)
  if(out)result.origin=count
  return result
}
export function pathTexture(rows,branches){
  // Store neighbours in route order so the camera needs only one
  // contiguous GPU draw range for the branches it can see.
  const adjacent=branches.map(g=>{
    const pivot=(g.out?g.rows[0]:g.rows.at(-1)).at
    let nearest=Infinity,joint=0
    for(let i=0;i<rows.length;i++){
      const d=rows[i].at.distanceToSquared(pivot)
      if(d<nearest){nearest=d;joint=i}
    }
    return extendStem(rows,{...g,joint})
  }).sort((a,b)=>a.junction-b.junction)
  const width=1024,perRow=width/4,groups=[{rows,junction:0},...adjacent]
  const height=Math.ceil(groups.reduce((n,g)=>n+g.rows.length,0)/perRow)
  const data=new Float32Array(width*height*4)
  let i=0
  for(const g of groups){
    g.start=i
    // The branch inherits the pulse phase of its junction. During a
    // travelling close-up, fade it when that junction leaves the frame.
    const {junction}=g
    const range=g.source?.at(-1).length||0
    for(const p of g.rows){
      const side=g.start?1+Math.max(0,g.out?p.length:range-p.length)/range:0
      p.at.toArray(data,i*16);data[i*16+3]=p.r
      p.u.toArray(data,i*16+4);data[i*16+7]=p.length+junction-(g.start&&!g.out?range:0)
      p.v.toArray(data,i*16+8);data[i*16+11]=g.start?junction:p.time
      data.set([p.oxygen,p.wall,p.flow,side],i*16+12)
      i++
    }
  }
  const texture=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
  texture.needsUpdate=true
  return {texture,groups}
}

// Vertex data are a section index and unit-circle coordinates. All surfaces
// use the identical local frame from the texture, including the cut edges.
export function sweep(groups,sides,stride=1){
  const count=groups.reduce((n,g)=>n+1+Math.ceil((g.rows.length-1)/stride),0)
  const positions=new Float32Array(count*sides*3)
  const idx=new Uint32Array(6*(count-groups.length)*sides)
  let j=0,k=0
  for(const {start,rows} of groups){
    const end=rows.length-1
    for(let i=0;;i=Math.min(end,i+stride)){
      for(let q=0;q<sides;q++){
        const theta=Math.PI*2*q/sides
        positions[j*3]=start+i
        positions[j*3+1]=Math.cos(theta)
        positions[j*3+2]=Math.sin(theta)
        if(i<end){
          const b=q+1===sides?j+1-sides:j+1
          idx[k++]=j;idx[k++]=b;idx[k++]=j+sides
          idx[k++]=b;idx[k++]=b+sides;idx[k++]=j+sides
        }
        j++
      }
      if(i===end)break
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setIndex(new T.BufferAttribute(idx,1))
  if(groups.length===1&&groups[0].start===0)geometry.userData.slice=sides*6
  if(groups[0].start)geometry.userData.segments=branchRanges(groups,g=>Math.ceil((g.rows.length-1)/stride)*sides*6)
  return geometry
}

export function branchRanges(groups,size){
  let at=0
  return groups.map(g=>{
    const start=at
    at+=size(g)
    return {junction:g.junction,start,end:at}
  })
}

export function lips(n,sides,branches=null){
  const pts=[],idx=[]
  for(const e of branches?[]:[0,n-1]){
    const q=pts.length/4
    for(let i=0;i<=sides;i++){
      const a=2*Math.PI*i/sides
      for(const h of [0,1])pts.push(e,a,h,0)
      const b=q+2*i
      if(i<sides)idx.push(b,b+2,b+1,b+1,b+2,b+3)
    }
  }
  for(const group of branches||[{start:0}])for(const side of [-1,1]){
    const q=pts.length/4
    const count=group.rows?.length||n
    for(let i=0;i<count;i++){
      for(const h of [0,1])pts.push(group.start+i,0,h,side)
      const b=q+2*i
      if(i+1<count)idx.push(b,b+2,b+1,b+1,b+2,b+3)
    }
  }
  const g=new T.BufferGeometry(),array=new Float32Array(3*pts.length/4),cut=new Float32Array(pts.length/4)
  for(let i=0;i<cut.length;i++){
    array.set(pts.slice(4*i,4*i+3),3*i)
    cut[i]=pts[4*i+3]
  }
  g.setAttribute('position',new T.BufferAttribute(array,3))
  g.setAttribute('edge',new T.BufferAttribute(cut,1))
  g.setIndex(idx)
  if(branches)g.userData.segments=branchRanges(branches,g=>(g.rows.length-1)*12)
  return g
}

// Two longitudinal cut faces bridging axoplasm and myelin. The same
// row attributes as the sheath ensure a continuous edge on turns.
export function myelinCut(n){
  const p=new Float32Array(n*12),indices=new Uint32Array((n-1)*12)
  for(let i=0;i<n;i++){
    p.set([i,-1,0,i,-1,1,i,1,0,i,1,1],i*12)
    if(i===n-1)continue
    for(let j=0;j<2;j++){
      const a=i*4+j*2
      indices.set([a,a+1,a+4,a+1,a+5,a+4],12*i+6*j)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.userData.slice=12
  return g
}
