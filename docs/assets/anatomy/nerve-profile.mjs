import {createCable} from './cable.mjs'
import {asset} from './icons.mjs'

let data
export async function cableData(signal){
  if(data)return data
  const res=await fetch(asset('cable.bin'),{signal})
  if(!res.ok)throw Error('Не удалось прочитать расчёт аксона')
  return data=await res.arrayBuffer()
}

// Use the centre probe, away from the stimulation and the ends of the
// numerical cable. Compress the long refractory tail for route playback.
// The calibrated membrane and conduction scenes keep their own ms clocks.
const width=512,positions=[-.5,-.17,0,.135,.258,.51,.73,1,1.25,1.5]
const factors=[-3.85,-.91,0,.5,1,2.21,3.8,7.1,21,0]
export function profileTime(cable,age){
  const centre=cable.length*.5
  const t=cable.arrival(centre),rise=cable.peakTime(centre)-t
  let j=0
  while(j+2<positions.length&&age>positions[j+1])j++
  const f=(age-positions[j])/(positions[j+1]-positions[j])
  const a=t+factors[j]*rise,b=j===positions.length-2?cable.duration:t+factors[j+1]*rise
  return a+f*(b-a)
}
export function profiles(bytes){
  const values=new Uint8Array(width*8)
  for(const [row,key] of ['myelin','bare'].entries()){
    const cable=createCable(bytes,key),centre=cable.length*.5
    const p={}
    for(let i=0;i<width;i++){
      const age=i*2/(width-1)-.5
      cable.sample(centre,profileTime(cable,age),p)
      const k=(i+row*width)*4
      values[k]=Math.round(255*p.voltage)
      values[k+1]=Math.round(255*p.sodium)
      values[k+2]=Math.round(255*p.potassium)
      values[k+3]=Math.round(255*(1-p.available))
    }
  }
  return values
}

// Nearest upstream reporting site. Each current has its own normalization.
// The travelling front passes successive fixed sites, even on a C fibre.
export function currents(profile,q,bare){
  const f=q*.222
  const age=f-Math.floor(f+.06)
  const i=Math.round((age+.5)*.5*(width-1)),k=4*(i+(bare?width:0))
  return [profile[k+1]/255,profile[k+2]/255,i*2/(width-1)-.5]
}
