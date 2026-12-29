// The same sampled displacement field drives the browser and the Blender bake.
// Ribs and sternum use rotations about anatomical pivots, not linear morphs.
export const expansion=u=>.5-.5*Math.cos(Math.PI*(u<.4?u/.4:(1-u)/.6))
export function volume(curve,u){
  const pos=expansion(u)*(curve.length-1)
  const k=Math.min(curve.length-2,Math.floor(pos))
  return curve[k]-curve[0]+(curve[k+1]-curve[k])*(pos-k)
}

function rotate(p,out,rule,t){
  const {rotation:r,origin:[a,b,c],shift=[0,0,0]}=rule
  const w=Math.hypot(...r),x=r[0]/w,y=r[1]/w,z=r[2]/w
  const s=Math.sin(t*w),q=Math.cos(t*w),d=1-q
  const xx=q+x*x*d,xy=x*y*d-z*s,xz=x*z*d+y*s
  const yx=y*x*d+z*s,yy=q+y*y*d,yz=y*z*d-x*s
  const zx=z*x*d-y*s,zy=z*y*d+x*s,zz=q+z*z*d
  const u=a+t*shift[0],v=b+t*shift[1],h=c+t*shift[2]
  for(let i=0;i<p.length;i+=3){
    const l=p[i]-a,m=p[i+1]-b,n=p[i+2]-c
    out[i]=u+xx*l+xy*m+xz*n
    out[i+1]=v+yx*l+yy*m+yz*n
    out[i+2]=h+zx*l+zy*m+zz*n
  }
}

export function createRig(action,sources){
  const {fields,rigid}=action.rig
  const data=action.offsets
  let size=0
  const parts=action.parts.map(id=>{
    const p=sources.get(id)
    if(!p)throw Error('Отсутствует структура грудной клетки №'+id)
    const field=fields[id]
    if(!field)return {id,p,rule:rigid[id]}
    const [base,count]=field
    if(count*3!==p.length||base!==size||!data||data.length<(count+base)*3)throw Error('Неверные смещения №'+id)
    size+=count
    const order=new Uint32Array(count)
    for(let i=0;i<count;i++)order[i]=3*i
    // At delivery the original body is quantised, whereas the .blend uses
    // the source positions. Both copies use the same spatial ordering.
    const keys=id>1586?p:new Int32Array(p.length)
    if(keys!==p)for(let i=0;i<p.length;i+=3){
      keys[i]=Math.round(p[i]*64)
      keys[i+1]=Math.round(p[i+1]*64)
      keys[i+2]=Math.round((p[i+2]-860)*36)
    }
    order.sort((a,b)=>keys[a]-keys[b]||keys[a+1]-keys[b+1]||keys[a+2]-keys[b+2])
    const shift=new Float32Array(p.length)
    for(let i=0;i<count;i++){
      const a=order[i],b=(base+i)*3
      shift[a]=.001*data[b]
      shift[a+1]=.001*data[b+1]
      shift[a+2]=.001*data[b+2]
    }
    return {id,p,shift}
  })
  if(size*3!==data.length)throw Error('Лишние данные позы дыхания')
  return (t,out)=>{
    for(const {id,p,shift,rule} of parts){
      const o=out.get(id)
      if(rule&&t)rotate(p,o,rule,t)
      else if(shift&&t)for(let i=0;i<p.length;i++)o[i]=p[i]+shift[i]*t
      else o.set(p)
    }
  }
}
