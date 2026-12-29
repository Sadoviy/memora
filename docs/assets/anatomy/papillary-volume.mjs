// Apply once per frame after createRig and bindPapillary on full detail meshes.
function decode(encoded){
  const packed=atob(encoded),delta=new Float32Array(packed.length/2)
  for(let i=0;i<delta.length;i++){
    const lo=packed.charCodeAt(2*i),hi=packed.charCodeAt(2*i+1)
    delta[i]=(lo+(hi<128?hi:hi-256)*256)*.001
  }
  return delta
}

export function bindVolume(exercise,meshes,profiles=exercise.rig.volume){
  const jobs=profiles.fields.map(({index,n,up,down,weights})=>{
    const id=exercise.parts[index]
    if(meshes.get(id)?.length!==n*3)throw new Error('Papillary volume requires unmodified detail meshes')
    const positive=decode(up),negative=decode(down)
    if(positive.length!==negative.length||positive.length>n*3)throw new Error('Invalid volume profile')
    return {id,positive,negative,weights}
  })
  return (u,out)=>{
    const t=(u-Math.floor(u))*exercise.cycleMs/profiles.stepMs
    const j=Math.floor(t),r=t-j
    for(const {id,positive,negative,weights} of jobs){
      const k=j%weights.length
      const first=weights[k],next=weights[(k+1)%weights.length],v=out.get(id)
      if(first*next<0){
        // The two shape modes have different volume derivatives near zero.
        const a=first>0?positive:negative,b=next>0?positive:negative
        const x=(1-r)*Math.abs(first),y=r*Math.abs(next)
        for(let i=0;i<a.length;i++)v[i]+=x*a[i]+y*b[i]
      }else{
        const gain=first+r*(next-first),shift=gain>=0?positive:negative,a=Math.abs(gain)
        for(let i=0;i<shift.length;i++)v[i]+=a*shift[i]
      }
    }
    return out
  }
}
