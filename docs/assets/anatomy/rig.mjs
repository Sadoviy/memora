// Rest coordinates and offsets are millimetres. Bind by position so that both
// resolutions of the atlas work, even after reordering vertices in the decoder.
const radians=Math.PI/180
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>x*x*(3-2*x)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const normal=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)}
const identity=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0])

// Cardinal Hermite interpolation with one-sided slopes at the two ends.
// Four consecutive frame indices and their weights, all independent of xyz.
function stencil(z,x) {
  const end=z.length-1
  let i=0
  while(i<end-1&&x>z[i+1])i++
  const h=z[i+1]-z[i],u=clamp((x-z[i])/h),f=smooth(u)
  const l=Math.max(0,i-1),r=Math.min(i+2,end)
  const a=h*u*(1-u)*(1-u)/(z[i+1]-z[l])
  const b=h*u*u*(1-u)/(z[r]-z[i])
  return [l,i,i+1,r,-a,1-f+b,f+a,-b]
}
function tween(series) {
  const last=series.length-1,out=new Float64Array(series[0].length)
  const slopes=series.map((frame,i)=>Float64Array.from(frame,(x,k)=>{
    if(last===1)return series[1][k]-series[0][k]
    if(i===0)return (4*series[1][k]-3*x-series[2][k])/2
    if(i===last)return (3*x-4*series[i-1][k]+series[i-2][k])/2
    return (series[i+1][k]-series[i-1][k])/2
  }))
  return u=>{
    const i=Math.min(last-1,Math.floor(u*last)),f=u*last-i
    const a=1-smooth(f),b=1-a,c=f*(1-f)*(1-f),d=f*f*(f-1)
    const p=series[i],q=series[i+1],s=slopes[i],t=slopes[i+1]
    for(let k=0;k<out.length;k++)out[k]=a*p[k]+b*q[k]+c*s[k]+d*t[k]
    return out
  }
}

function joint({at,axis,degrees,path,parent},transforms) {
  const [x,y,z]=normal(axis),[p,q,r]=at
  const get=path&&tween(path)
  const self=new Float64Array(12),matrix=new Float64Array(12)
  transforms.push(matrix)
  return u=>{
    const offset=get&&get(u)
    const a=(offset?offset[0]:degrees*u)*radians,c=Math.cos(a),s=Math.sin(a),k=1-c
    const m=self
    m[0]=x*x*k+c; m[1]=x*y*k-z*s; m[2]=x*z*k+y*s
    m[4]=y*x*k+z*s; m[5]=y*y*k+c; m[6]=y*z*k-x*s
    m[8]=z*x*k-y*s; m[9]=z*y*k+x*s; m[10]=z*z*k+c
    m[3]=p-m[0]*p-m[1]*q-m[2]*r+(offset?offset[1]:0)
    m[7]=q-m[4]*p-m[5]*q-m[6]*r+(offset?offset[2]:0)
    m[11]=r-m[8]*p-m[9]*q-m[10]*r+(offset?offset[3]:0)
    if(parent==null){matrix.set(m);return}
    const h=transforms[parent]
    for(let row=0;row<12;row+=4){
      for(let j=0;j<4;j++)matrix[row+j]=h[row]*m[j]+h[row+1]*m[j+4]+h[row+2]*m[j+8]
      matrix[row+3]+=h[row+3]
    }
  }
}
function rigid(src,m) {
  if(!m)return dst=>dst.set(src)
  return dst=>{
    for(let i=0;i<src.length;i+=3){
      const x=src[i],y=src[i+1],z=src[i+2]
      dst[i]=m[0]*x+m[1]*y+m[2]*z+m[3]
      dst[i+1]=m[4]*x+m[5]*y+m[6]*z+m[7]
      dst[i+2]=m[8]*x+m[9]*y+m[10]*z+m[11]
    }
  }
}

// A long muscle can cross several moving vertebrae. For each cross section
// interpolate the two nearby local bone transforms. Estimate volume change
// from the signed separation of neighbouring planes at the belly centre.
function railUpdate(at,[X,Y,Z],z,rail,transforms,frames) {
  const mirrored=dot([X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]],Z)<0
  const last=z.length-1,scales=new Float64Array(z.length)
  const guides=rail.map(([a,b,w],i)=>({
    A:transforms[a]||identity,B:transforms[b]||identity,w,
    origin:at.map((x,j)=>x+z[i]*Z[j])
  }))
  const f=frames
  return ()=>{
    for(let i=0,k=0;i<=last;i++,k+=9){
      const {A,B,w,origin:p}=guides[i]
      for(let j=0;j<3;j++){
        const row=4*j
        const a=A[row]*(1-w)+B[row]*w,b=A[row+1]*(1-w)+B[row+1]*w
        const c=A[row+2]*(1-w)+B[row+2]*w,d=A[row+3]*(1-w)+B[row+3]*w
        f[k+j]=a*p[0]+b*p[1]+c*p[2]+d
        f[k+j+3]=a*X[0]+b*X[1]+c*X[2]
        f[k+j+6]=a*Y[0]+b*Y[1]+c*Y[2]
      }
    }
    for(let i=0,k=0;i<=last;i++,k+=9){
      const h=rail[i],gain=h[5]
      if(!gain)continue
      const l=Math.max(0,i-1),r=Math.min(last,i+1)
      let volume=0
      for(let j=0;j<3;j++){
        const a=l*9+j,b=r*9+j,m=k+(j+1)%3,n=k+(j+2)%3
        const dz=f[b]-f[a]+h[3]*(f[b+3]-f[a+3])+h[4]*(f[b+6]-f[a+6])
        volume+=dz*(f[m+3]*f[n+6]-f[m+6]*f[n+3])
      }
      const ratio=(mirrored?-volume:volume)/(z[r]-z[l])
      scales[i]=Math.min(1.7,Math.max(.5,ratio))**(-.5*gain)
    }
    for(let i=0,k=0;i<=last;i++,k+=9){
      const scale=scales[i]
      if(!scale)continue
      for(let j=k;j<k+3;j++){
        f[j]+=(1-scale)*(f[j+3]*rail[i][3]+f[j+6]*rail[i][4])
        f[j+3]*=scale
        f[j+6]*=scale
      }
    }
  }
}

// A frame stores the centre of one cross section and its two transverse
// vectors. Tissue can bend and slide at a joint without scaling either bone.
// Adjacent bellies and tendons use the same frame field along common seams.
function field({at,basis,z,poses,rail,locks=[],twist=false,polar=false},transforms) {
  const [X,Y,Z]=basis,frames=new Float64Array(z.length*9)
  const rest=z.flatMap(s=>polar?[0,1,0,0,1,s]:[0,1,0,s,1,0])
  const get=!rail&&tween([rest,...poses])
  const update=rail?railUpdate(at,basis,z,rail,transforms,frames):u=>{
    const pose=get(u)
    for(let i=0,k=0;i<pose.length;i+=6,k+=9){
      const dx=pose[i],sx=pose[i+1],dy=pose[i+2],dz=pose[i+3]
      const a=pose[i+5]*radians,c=Math.cos(a),s=Math.sin(a),sy=pose[i+4]
      for(let j=0;j<3;j++){
        frames[k+j]=at[j]+dx*X[j]+dy*Y[j]+dz*Z[j]
        frames[k+j+3]=sx*(twist?c*X[j]+s*Y[j]:X[j])
        frames[k+j+6]=sy*(c*Y[j]+s*(twist?-X[j]:Z[j]))
      }
    }
  }
  function bind(src) {
    const n=src.length/3,weights=new Float64Array(n*10),pinned=[]
    for(let i=0,k=0;i<src.length;i+=3,k+=10){
      const v=[src[i]-at[0],src[i+1]-at[1],src[i+2]-at[2]]
      const x=dot(v,X),y=dot(v,Y),s=dot(v,Z)
      // The short transverse pronator wraps round the distal ulnar head.
      // Bind those fibres by azimuth and radius to avoid folding its belly.
      const w=stencil(z,polar?Math.atan2(s,y)/radians:s)
      weights[k]=x;weights[k+1]=polar?Math.hypot(s,y):y
      for(let j=0;j<4;j++){weights[k+2+j]=w[j]*9;weights[k+6+j]=w[4+j]}
      for(const [jointID,x0,y0,z0,radius,fade] of locks){
        // Pin an attachment patch or an entire terminal segment to its bone.
        const f=z0==null ? (s-x0)/(y0-x0)
          : (radius+fade-Math.hypot(x-x0,y-y0,s-z0))/fade
        if(f>0)pinned.push([i,transforms[jointID]||identity,smooth(clamp(f))])
      }
    }
    return dst=>{
      for(let i=0,k=0;i<src.length;i+=3,k+=10){
        const x=weights[k],y=weights[k+1]
        let u=0,v=0,w=0
        for(let l=k+2;l<k+6;l++){
          const j=weights[l],a=weights[l+4]
          u+=a*(frames[j]+x*frames[j+3]+y*frames[j+6])
          v+=a*(frames[j+1]+x*frames[j+4]+y*frames[j+7])
          w+=a*(frames[j+2]+x*frames[j+5]+y*frames[j+8])
        }
        dst[i]=u;dst[i+1]=v;dst[i+2]=w
      }
      for(const [i,m,a] of pinned){
        const x=src[i],y=src[i+1],z=src[i+2]
        dst[i]+=a*(m[0]*x+m[1]*y+m[2]*z+m[3]-dst[i])
        dst[i+1]+=a*(m[4]*x+m[5]*y+m[6]*z+m[7]-dst[i+1])
        dst[i+2]+=a*(m[8]*x+m[9]*y+m[10]*z+m[11]-dst[i+2])
      }
    }
  }
  return {bind,update}
}

// A tendon mesh can contain the slips of several fingers. Match each slip
// to its local digital hinge chain, then blend back into the common tendon
// above the palm. The association depends only on the rest coordinates.
function branched(block,transforms) {
  const {forks,range:[lo,hi],basis:[X,,Z],at}=block
  const stem=field(block,transforms),tips=forks.map(f=>field(f,transforms))
  const update=u=>{stem.update(u);for(const tip of tips)tip.update(u)}
  function bind(src) {
    const groups=forks.map(()=>({indices:[],points:[],weights:[]}))
    const stemWrite=stem.bind(src)
    for(let i=0;i<src.length;i+=3){
      const v=[src[i]-at[0],src[i+1]-at[1],src[i+2]-at[2]]
      const x=dot(v,X),z=dot(v,Z)
      if(z>=hi)continue
      let best=Infinity,chosen
      for(let j=0;j<forks.length;j++){
        const [a,b]=forks[j].guide
        const d=Math.abs(x-a-b*z)
        if(d<best){best=d;chosen=groups[j]}
      }
      chosen.indices.push(i)
      chosen.points.push(src[i],src[i+1],src[i+2])
      chosen.weights.push(smooth(clamp((hi-z)/(hi-lo))))
    }
    const writers=[]
    for(let j=0;j<groups.length;j++){
      const {indices,points,weights}=groups[j]
      if(!indices.length)continue
      const tmp=new Float32Array(points.length),write=tips[j].bind(new Float32Array(points))
      writers.push(dst=>{
        write(tmp)
        for(let k=0;k<indices.length;k++){
          const i=indices[k],a=weights[k]
          for(let l=0;l<3;l++)dst[i+l]+=a*(tmp[k*3+l]-dst[i+l])
        }
      })
    }
    if(!writers.length)return stemWrite
    return dst=>{stemWrite(dst);for(const write of writers)write(dst)}
  }
  return {bind,update}
}

// A broad sheet such as an abdominal aponeurosis has a much longer free
// span anteriorly than at the flank. The two fields overlap without a seam.
function sheet(block,transforms) {
  const a=field(block,transforms),b=field(block.flank,transforms)
  const [x,y,z,lo,hi]=block.blend
  function bind(src) {
    const first=a.bind(src),second=b.bind(src)
    const other=new Float32Array(src.length),w=new Float32Array(src.length/3)
    for(let i=0,j=0;i<src.length;i+=3,j++)
      w[j]=smooth(clamp((x*src[i]+y*src[i+1]+z*src[i+2]-lo)/(hi-lo)))
    return dst=>{
      first(dst)
      second(other)
      for(let i=0;i<dst.length;i++)dst[i]+=(other[i]-dst[i])*w[Math.floor(i/3)]
    }
  }
  return {bind,update(u){a.update(u);b.update(u)}}
}

export function createRig(exercise,meshes) {
  const {joints,fields}=exercise.rig
  const transforms=[],bindings=new Map()
  const updates=joints.map((j,i)=>{
    const update=joint(j,transforms)
    for(const id of j.parts)bindings.set(id,src=>rigid(src,transforms[i]))
    return update
  })
  for(const block of fields){
    const {bind,update}=(block.flank?sheet:block.forks?branched:field)(block,transforms)
    updates.push(update)
    for(const id of block.parts)bindings.set(id,bind)
  }
  const writes=[]
  for(const id of exercise.parts){
    const src=meshes.get(id)
    if(!src)throw new Error('Missing motion part '+id)
    const write=(bindings.get(id)||rigid)(src)
    writes.push({id,src,write})
  }
  return (u,out)=>{
    u=clamp(exercise.reverse?1-u:u)
    if(u)for(const update of updates)update(u)
    for(const {id,src,write} of writes){
      const dst=out.get(id)
      if(u)write(dst)
      else dst.set(src)
    }
    return out
  }
}
