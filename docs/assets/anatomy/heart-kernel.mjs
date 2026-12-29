import {asset} from './icons.mjs'

// A private, fixed memory per live heart. No browser APIs, host functions or
// network access are imported by the kernel. The normal JS rig remains usable
// in file viewers and browsers which prohibit WebAssembly.
let compiled
export async function heartKernel(data,signal){
  if(typeof WebAssembly!=='object')return
  try{
    if(!compiled){
      const response=await fetch(asset('heart-pose.bin'),{signal})
      if(!response.ok)return
      const code=await response.arrayBuffer()
      signal.throwIfAborted?.()
      compiled=await WebAssembly.compile(code)
    }
    const {exports:core}=new WebAssembly.Instance(compiled)
    return createKernel(data,core)
  }catch(e){
    if(signal.aborted)throw e
    console.warn('Для движения сердца используется JavaScript.',e)
  }
}
export function createKernel(data,core){
  const {rest,indices,seams,rows,leaves}=data
  let cursor=core.__heap_base.value
  const leafIds=new Set(leaves.map(s=>rows[s.index].id))
  const extra=rows.reduce((n,r)=>n+(leafIds.has(r.id)?(r.to-r.from)*3:0),0)
  const links=Uint32Array.from(seams.flatMap(group=>[group.length,...group]))
  // Positions, normals, original coordinates and four displacement vectors.
  // Mid/open leaflet poses each have their own original and four fields.
  const length=cursor+4*(rest.length*7+indices.length+links.length+extra*10+1)
  const {memory}=core
  memory.grow(Math.max(0,Math.ceil((length-memory.buffer.byteLength)/65536)))
  function append(src){
    const result=new src.constructor(memory.buffer,cursor,src.length)
    result.set(src)
    cursor+=result.byteLength
    return result.byteOffset
  }
  const positions=new Float32Array(memory.buffer,append(rest),rest.length)
  const normals=new Float32Array(memory.buffer,cursor,rest.length)
  cursor+=normals.byteLength+4
  const index=append(indices),joins=append(links)
  return {
    positions,normals,
    shade:()=>core.normals(normals.byteOffset,positions.byteOffset,index,rest.length,indices.length,joins,seams.length),
    stationary(src,field){
      const s=append(src),f=append(field)
      return (dst,w)=>core.wall(dst.byteOffset,s,f,src.length,w[0],w[1],w[2],w[3])
    },
    valve(src,mid,open,closed,partial,full,valve){
      const [s,m,o,a,b,c]=[src,mid,open,closed,partial,full].map(append)
      return (dst,w,opening)=>core.leaf(dst.byteOffset,s,m,o,a,b,c,src.length,w[0],w[1],w[2],w[3],opening[valve])
    }
  }
}
