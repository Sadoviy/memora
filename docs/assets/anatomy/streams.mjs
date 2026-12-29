import {bindFlow} from './cycle.mjs'

const smooth=x=>x*x*(3-2*x)
function progress(ms,times,period){
  const [start,end,late]=times
  if(late){
    // Atrial emptying at the end of ventricular filling crosses the loop seam.
    if(ms<start)ms+=period
    if(ms>late)return -1
    if(ms>=end)return smooth((ms-end)/(late-end))
    const x=(ms-start)/(end-start)
    return .7*(1-(1-x)**8*(1+8*x))+.3*smooth(x)
  }
  if(ms<start||ms>end)return -1
  const x=(ms-start)/(end-start)
  return 1-(1-x)**4*(1+4*x)
}

// Gate crossing is a fraction of current arc length, as is progress.
// Negative progress excludes a stream while its valve is closed or barely open.
export function bindStreams(exercise,meshes,streamData=exercise.rig.streams){
  const {cycleMs}=exercise
  const data=streamData??exercise.rig.streams
  const src=Float32Array.from(data.flatMap(s=>s.points.flat()))
  const dst=new Float32Array(src.length),amount=new Float64Array(4)
  const deform=bindFlow(exercise,src)
  return u=>{
    const ms=(u-Math.floor(u))*cycleMs
    deform(ms,dst,amount)
    let k=0
    return data.map(s=>{
      const {kind,valve,gate,window}=s
      const points=[]
      let distance=0,crossing=0
      for(let j=0;j<s.points.length;j++,k+=3){
        const x=dst[k],y=dst[k+1],z=dst[k+2]
        if(j)distance+=Math.hypot(x-dst[k-3],y-dst[k-2],z-dst[k-1])
        if(j===gate)crossing=distance
        points.push([x,y,z])
      }
      return {kind,valve,points,progress:progress(ms,window,cycleMs),aperture:amount[valve],crossing:crossing/distance}
    })
  }
}
