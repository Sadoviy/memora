import * as T from './three.mjs'

// A selected itinerary is a subset of a directed graph. At every adjacent
// branch, cut both walls against the neighbouring lumen and outer surface.
// Store the two signed distances in intrinsic coordinates of each ring.
// The material can then rotate the section without rebuilding the junction.
const steps=96,columns=16
const cos=new Float64Array(steps),sin=new Float64Array(steps)
for(let i=0;i<steps;i++){
  const t=2*Math.PI*i/steps
  cos[i]=Math.cos(t);sin[i]=Math.sin(t)
}
function shape(row,side,nerve){
  const k=Math.max(0,Math.min(1,(row.wall+.9)/1.75))
  const t=nerve?.151:(.083+.076*k*k*(3-2*k))*(.62+.38*Math.abs(row.wall))
  const r=row.r*(nerve?.94:.86*(1.002+.014*Math.max(0,row.wall)))*(side&&nerve?.91:1)
  return [r,r*(1-t)]
}
function pieces(rows,a,b,side,nerve){
  const out=[]
  let prev=a,[ro,ri]=shape(rows[a],side,nerve)
  for(let j=a+1;j<=b;j++){
    const u=rows[prev].at,v=rows[j].at
    const l2=u.distanceToSquared(v)
    if(l2<1e-10||j!==b&&l2<ro*ro*.112)continue
    const [r,t]=shape(rows[j],side,nerve)
    out.push({x:u.x,y:u.y,z:u.z,i:v.x-u.x,j:v.y-u.y,k:v.z-u.z,l2:1/l2,
      r:ro,d:r-ro,t:ri,e:t-ri,extent:Math.sqrt(l2)+Math.max(r,ro)*1.57})
    ro=r;ri=t;prev=j
  }
  return out
}

function paint(data,group,a,b,pieces,nerve){
  const near=[]
  for(let i=a;i<=b;i++){
    const row=group.rows[i],p=row.at,[ro,ri]=shape(row,!!group.start,nerve)
    near.length=0
    for(const seg of pieces){
      const x=p.x-seg.x,y=p.y-seg.y,z=p.z-seg.z
      const limit=seg.extent+ro
      if(x*x+y*y+z*z<limit*limit)near.push(seg)
    }
    if(!near.length)continue
    const u=row.u,v=row.v,offset=(group.start+i)*steps*2
    for(let j=0;j<steps;j++){
      const ux=cos[j]*u.x+sin[j]*v.x,uy=cos[j]*u.y+sin[j]*v.y,uz=cos[j]*u.z+sin[j]*v.z
      for(let h=0;h<2;h++){
        const key=offset+j*2+h
        if(!data[key])continue
        const radius=h?ri:ro
        const x=p.x+radius*ux,y=p.y+radius*uy,z=p.z+radius*uz
        let min=2.
        for(let l=0;l<near.length;l++){
          const s=near[l],a=x-s.x,b=y-s.y,c=z-s.z
          const t=Math.max(0,Math.min(1,(a*s.i+b*s.j+c*s.k)*s.l2))
          const dx=a-t*s.i,dy=b-t*s.j,dz=c-t*s.k
          const r=h?s.t+s.e*t:s.r+s.d*t
          min=Math.min(min,(dx*dx+dy*dy+dz*dz)/(r*r))
        }
        // Zero crossing between samples 127 and 128. Keep a wide band
        // for subpixel antialiasing and the soft lip on each opening.
        data[key]=Math.min(data[key],Math.round(min*127.5))
      }
    }
  }
}

export function connections(groups,nerve=false){
  const main=groups[0],rows=main.rows,last=groups.at(-1)
  const width=steps*columns,height=Math.ceil((last.start+last.rows.length)/columns)
  const data=new Uint8Array(width*height*2).fill(255)
  const recent=[]
  for(const g of groups.slice(1)){
    const k=g.joint,branch=g.rows,n=branch.length-1,origin=g.origin
    const stem=rows[k],r=Math.max(stem.r,branch[origin].r)
    // Only the first neighbourhood of a shared endpoint is connected.
    // Nearby but unrelated vessels and nerves must never acquire a hole.
    if(g.source.at(-1).length<1.35*stem.r||branch[origin].at.distanceTo(stem.at)>r*1.1)continue
    const reach=4.8*r+.55
    let a=k,b=k,c=g.out?0:origin,d=g.out?origin:n
    while(a>0&&g.junction-rows[a].length<reach)a--
    while(b<rows.length-1&&rows[b].length-g.junction<reach)b++
    if(g.out)while(d<n&&branch[d].length<reach)d++
    else while(c>0&&branch[origin].length-branch[c].length<reach)c--
    // A branch must actually leave the common stem. Some graph edges
    // represent parallel fibers over an identical physical segment.
    const tip=branch[g.out?d:c]
    let best=Infinity
    for(let i=a;i<=b;i++)best=Math.min(best,tip.at.distanceTo(rows[i].at)-rows[i].r*.83)
    if(best<.19*tip.r)continue
    const side=pieces(branch,c,d,true,nerve)
    paint(data,main,a,b,side,nerve)
    paint(data,g,c,d,pieces(rows,a,b,false,nerve),nerve)
    // At a turn through a wide stem the continuation and the neighbouring
    // ostia also occupy part of the same volume. Trim only shared roots.
    for(const q of recent){
      if(!q.g.stem&&!g.stem&&q.g.joint!==g.joint)continue
      if(g.junction-q.g.junction>1.3*Math.max(r,q.r))continue
      paint(data,g,c,d,q.side,nerve)
      paint(data,q.g,q.c,q.d,side,nerve)
    }
    recent.push({g,c,d,r,side})
    g.joined=true
  }
  const texture=new T.DataTexture(data,width,height,T.RGFormat,T.UnsignedByteType)
  texture.needsUpdate=true
  return texture
}
