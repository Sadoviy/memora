// Coordinates and displacements are in millimetres. Bind the continuous wall
// deformation once, including all vessel and valve attachments. This rig moves
// every chamber in one spatial field, without stitching rigid parts together.
const clamp=x=>Math.min(1,Math.max(0,x))
function step(t,a,b){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
function decode(text){
  const data=atob(text)
  const out=new Float32Array(data.length/2)
  for(let i=0;i<out.length;i++){
    const lo=data.charCodeAt(2*i),hi=data.charCodeAt(2*i+1)
    out[i]=(lo+(hi<128?hi:hi-256)*256)*.001
  }
  return out
}
function spline(t,b){
  const r=1-t
  b[0]=r*r*r/6
  b[1]=(4-6*t*t+3*t*t*t)/6
  b[2]=(1+3*t+3*t*t-3*t*t*t)/6
  b[3]=t*t*t/6
}
function lattice(rig){
  const {origin,step,shape}=rig,[nx,ny,nz]=shape
  const indices=decode(rig.fields)
  const X=new Float64Array(4),Y=new Float64Array(4),Z=new Float64Array(4)
  const scale=1/step
  return (src)=>{
    const data=new Float32Array(src.length*4)
    for(let i=0,base=0;i<src.length;i+=3,base+=12){
      const x=(src[i]-origin[0])*scale,y=(src[i+1]-origin[1])*scale,z=(src[i+2]-origin[2])*scale
      const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
      if(a< -2||b< -2||c< -2||a>nx||b>ny||c>nz)continue
      spline(x-a,X);spline(y-b,Y);spline(z-c,Z)
      for(let j=0;j<4;j++){
        const px=a+j-1
        if(px<0||px>=nx)continue
        for(let l=0;l<4;l++){
          const py=b+l-1
          if(py<0||py>=ny)continue
          const row=(px*ny+py)*nz
          const s=X[j]*Y[l]
          for(let m=0;m<4;m++){
            const pz=c+m-1
            if(pz<0||pz>=nz)continue
            const k=(row+pz)*12,w=s*Z[m]
            for(let u=0;u<12;u++)data[base+u]+=w*indices[k+u]
          }
        }
      }
    }
    return data
  }
}
function interpolate(t,keys,w){
  let j=0
  while(j+2<keys.length&&keys[j+1][0]<t)j++
  const a=keys[j],b=keys[j+1],h=b[0]-a[0],u=(t-a[0])/h
  const g=u*u*(3-2*u),l=h*u*(1-u)*(1-u),r=h*u*u*(u-1)
  for(let k=0;k<4;k++)w[k]=(1-g)*a[k+1]+g*b[k+1]+l*a[k+5]+r*b[k+5]
}

// Passive valves. A and E waves of AV opening are separated by a reduced
// aperture in diastasis. Ejection begins after ventricular pressure builds.
export function apertures(t,a){
  for(let k=0;k<2;k++){
    const s=k*3
    a[k]=(.58+.35*step(t,0,45))*(1-step(t,62+s,97+s))+
          step(t,460+s,513+s+k*3)*(1-.42*step(t,543+s,682+s))
    a[k+2]=step(t,150+s,178+s+k*2)*(1-.16*step(t,212+s,352+s))*
          (1-step(t,353+s,397+s))
  }
}

function stationary(src,field){
  return (dst,w)=>{
    for(let i=0,k=0;i<src.length;i+=3,k+=12){
      for(let j=0;j<3;j++)
        dst[i+j]=src[i+j]+w[0]*field[k+j]+w[1]*field[k+3+j]+w[2]*field[k+6+j]+w[3]*field[k+9+j]
    }
  }
}

// Detail decoding may reorder the buffers. Bind by sorted unique positions.
function ranks(src,spec) {
  const order=Uint32Array.from({length:src.length/3},(_,i)=>i*3)
  order.sort((i,j)=>src[i]-src[j]||src[i+1]-src[j+1]||src[i+2]-src[j+2])
  const index=new Uint32Array(order.length)
  let previous=-1,rank=-1
  for(const i of order){
    if(previous<0||src[i]!==src[previous]||src[i+1]!==src[previous+1]||src[i+2]!==src[previous+2])rank++
    previous=i
    index[i/3]=rank
  }
  if(rank+1!==spec.n)throw new Error('Heart motion requires the full atlas mesh')
  return index
}

function vessel(src,spec,bind){
  const index=ranks(src,spec),pins=new Set(spec.pins)
  const x=new Float32Array(src)
  if(spec.offset){
    const offset=decode(spec.offset)
    for(let i=0;i<index.length;i++){
      const n=index[i]*3
      for(let j=0;j<3;j++)x[i*3+j]+=offset[n+j]
    }
  }
  const field=bind(x)
  for(let i=0;i<index.length;i++)if(pins.has(index[i]))field.fill(0,i*12,i*12+12)
  return stationary(x,field)
}

function valve(src,spec,bind,kernel){
  const delta=decode(spec.delta),index=ranks(src,spec)
  const open=new Float32Array(src.length),mid=new Float32Array(src.length)
  const [a,b,c]=spec.arc
  for(let i=0;i<src.length;i+=3){
    const k=3*index[i/3]
    const x=delta[k],y=delta[k+1],z=delta[k+2]
    open[i]=src[i]+x;open[i+1]=src[i+1]+y;open[i+2]=src[i+2]+z
    mid[i]=src[i]+.5*x+.25*(b*z-c*y)
    mid[i+1]=src[i+1]+.5*y+.25*(c*x-a*z)
    mid[i+2]=src[i+2]+.5*z+.25*(a*y-b*x)
  }
  if(delta.length!==spec.n*3)throw new Error('Heart valve requires the full atlas mesh')
  const closed=bind(src),partial=bind(mid),full=bind(open)
  // Sparse submillimetre offsets keep narrow triangles and chordal forks
  // separated during contraction and while passing through the mid-pose.
  if(spec.relax){
    const offsets=new Map(spec.relax.map(row=>[row[0],row]))
    for(let i=0;i<src.length;i+=3){
      const d=offsets.get(index[i/3])
      if(!d)continue
      for(let j=0;j<3;j++){
        for(const pose of [closed,partial,full])pose[4*i+3+j]+=d[1+j]
        mid[i+j]+=d[4+j]
      }
    }
  }
  // Along the valve arc evaluate myocardial motion at the closed, mid-open
  // and open positions so chord roots remain on their papillary muscles.
  if(kernel)return kernel.valve(src,mid,open,closed,partial,full,spec.valve)
  return (dst,w,amount)=>{
    const t=amount[spec.valve]
    const b=4*t*(1-t),a=1-t-.5*b,c=t-.5*b
    for(let i=0,k=0;i<src.length;i+=3,k+=12){
      for(let j=0;j<3;j++){
        let q=a*src[i+j]+b*mid[i+j]+c*open[i+j]
        for(let l=0;l<4;l++){
          const p=k+3*l+j
          q+=w[l]*(a*closed[p]+b*partial[p]+c*full[p])
        }
        dst[i+j]=q
      }
    }
  }
}

// Interior tracers follow the same displacement field and valve clock.
export function volumeFields(exercise,src){
  const {rig}=exercise
  const weights=new Float32Array(4)
  return {field:lattice(rig)(src),weights,update:ms=>interpolate(ms,rig.weights,weights)}
}
export function bindFlow(exercise,src){
  const rig=exercise.rig,field=lattice(rig)(src)
  const write=stationary(src,field),weights=new Float64Array(4)
  return (ms,out,opening)=>{
    interpolate(ms,rig.weights,weights)
    apertures(ms,opening)
    write(out,weights)
  }
}

export function createRig(exercise,meshes,kernel){
  const {parts,rig,cycleMs}=exercise
  const bind=lattice(rig),weights=new Float64Array(4),opening=new Float64Array(4)
  const jobs=parts.map((id,i)=>{
    const src=meshes.get(id)
    if(!src)throw new Error('Missing heart part '+id)
    const shape=rig.leaves.find(s=>s.index===i)
    const sleeve=rig.sleeves?.find(s=>s.index===i)
    return [id,shape?valve(src,shape,bind,kernel):sleeve?vessel(src,sleeve,bind):(kernel?.stationary||stationary)(src,bind(src))]
  })
  return (u,out)=>{
    const ms=(u-Math.floor(u))*cycleMs
    interpolate(ms,rig.weights,weights)
    apertures(ms,opening)
    for(const [id,write] of jobs)write(out.get(id),weights,opening)
    return out
  }
}
