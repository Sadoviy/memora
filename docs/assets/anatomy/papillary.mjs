// H[46] follows bindFlow before this attachment pass. Chord terminal caps
// attach to actual mitral vertices in cor/valves.npz order on every frame.
const model={"body":8894,"n":[[10,6242],[37,13818]],"count":11522,"origin":[23.6689095,4.4890375,1285.2907366],"along":[0.645622065,-0.68071836,-0.346113657],"across":[-0.091491008,-0.51891619,0.849914927],"strands":[{"first":8894,"leaf":37,"tip":1318,"bias":[[-0.051339,-0.8326491,1.5418459],[0.6130128,-0.9976665,3.1056401],[-1.1765075,-2.1924458,2.1173937],[-0.3807886,-1.5895121,1.9551224]]},{"first":9186,"leaf":37,"tip":7449,"bias":[[-0.2555666,-0.2282005,-0.0279075],[0.3484347,-0.4239039,1.4836638],[-1.8664153,-2.2835215,1.0095993],[1.1138798,-3.5416863,1.7062786]]},{"first":9478,"leaf":37,"tip":5814,"bias":[[-0.1223997,-0.1011567,-0.029368],[-0.2494403,-0.469653,0.4583964],[0.1776206,0.6449333,-0.9370973],[0.0,0.0,0.0]]},{"first":9770,"leaf":37,"tip":7746,"bias":[[-0.1962272,-0.1434399,-0.0839217],[-0.538686,-0.4197018,-0.1793885],[0.0774919,-1.4785199,3.0524254],[0.0,0.0,0.0]]},{"first":10062,"leaf":10,"tip":158,"bias":[[0.2168708,-0.156138,0.7116232],[-0.9758459,-0.9033578,-0.0436139],[0.8454004,0.4843401,0.6243901],[0.0,0.0,0.0]]},{"first":10354,"leaf":10,"tip":1809,"bias":[[0.7878628,1.0268113,-0.5498417],[0.6063946,0.8919122,-0.6230302],[2.5829772,3.0645534,-1.2090556],[0.0,0.0,0.0]]},{"first":10646,"leaf":10,"tip":2062,"bias":[[0.1896691,1.204421,-2.0149939],[0.1174919,0.9324103,-1.614653],[-1.2490712,0.9675523,-4.2328828],[0.0,0.0,0.0]]},{"first":10938,"leaf":10,"tip":1711,"bias":[[-0.5234875,0.3008396,-1.5681615],[0.3039973,0.206904,0.1601323],[-1.6011902,-0.4373143,-2.1266881],[0.0,0.0,0.0]]},{"first":11230,"leaf":10,"tip":77,"bias":[[0.1621938,-0.0422507,0.3856441],[-0.9945563,-0.7337339,-0.4121229],[0.0144541,0.2620529,-0.4884301],[0.0,0.0,0.0]]}],"rings":29,"sides":10,"r0":0.294,"r1":0.178}
function smooth(x,a,b){
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
export function bindPapillary(exercise,meshes){
  const {parts,cycleMs}=exercise
  const id=parts[46],source=meshes.get(id)
  const {body,n,count,along,across,origin,strands,rings,sides,r0,r1}=model
  if(!source||source.length!==3*count)throw new Error('Full H[46] papillary mesh required')
  const weight=new Float32Array(body)
  for(let i=0;i<body;i++){
    let z=0
    for(let d=0;d<3;d++)z+=(source[i*3+d]-origin[d])*along[d]
    weight[i]=1-smooth(z,27,46)
  }
  for(const [leaf,used] of n)if(meshes.get(parts[leaf])?.length!==3*used)
    throw new Error('Detailed mitral leaflets required')
  const offsets=new Float32Array(2*sides)
  for(let i=0;i<sides;i++){
    offsets[i*2]=Math.cos(2*Math.PI*i/sides)
    offsets[i*2+1]=Math.sin(2*Math.PI*i/sides)
  }
  const [ex,ey,ez]=across
  return (u,out)=>{
    const ms=(u-Math.floor(u))*cycleMs
    const a=3.28*smooth(ms,150,382)*(1-smooth(ms,461,637))
           -1.35*smooth(ms,0,85)*(1-smooth(ms,144,236))
    const b=smooth(ms,98,315)*(1-smooth(ms,392,515))
    const c=(.58+.35*smooth(ms,0,45))*(1-smooth(ms,62,97))+
      smooth(ms,460,513)*(1-.42*smooth(ms,543,682))
    const d=smooth(ms,257,462)*(1-smooth(ms,488,675))
    const v=out.get(id)
    for(let i=0,j=0;i<body;i++,j+=3){
      const x=a*weight[i]
      v[j]+=x*along[0];v[j+1]+=x*along[1];v[j+2]+=x*along[2]
    }
    for(const s of strands){
      const tip=out.get(parts[s.leaf])
      const end=3*s.tip
      const root=3*(s.first+rings*sides)
      for(let j=0;j<3;j++){
        v[root+j]+=a*along[j]
        v[root+3+j]=tip[end+j]
      }
      const x=v[root],y=v[root+1],z=v[root+2]
      const dx=v[root+3]-x,dy=v[root+4]-y,dz=v[root+5]-z
      const [r,t,f,h]=s.bias
      const bx=r[0]+b*(t[0]-r[0])+c*(f[0]-r[0])+d*h[0]
      const by=r[1]+b*(t[1]-r[1])+c*(f[1]-r[1])+d*h[1]
      const bz=r[2]+b*(t[2]-r[2])+c*(f[2]-r[2])+d*h[2]
      let p=s.first*3
      for(let i=0;i<rings;i++){
        const w=i/(rings-1),q=4*w*(1-w),g=4-8*w
        const cx=x+w*dx+q*bx,cy=y+w*dy+q*by,cz=z+w*dz+q*bz
        const ux=dx+g*bx,uy=dy+g*by,uz=dz+g*bz
        const r=1/Math.sqrt(ux*ux+uy*uy+uz*uz)
        const nx=uy*ez-uz*ey,ny=uz*ex-ux*ez,nz=ux*ey-uy*ex
        const f=(r0+w*(r1-r0))/Math.sqrt(nx*nx+ny*ny+nz*nz)
        const vx=r*(uy*nz-uz*ny),vy=r*(uz*nx-ux*nz),vz=r*(ux*ny-uy*nx)
        for(let j=0;j<sides;j++){
          const co=f*offsets[2*j],si=f*offsets[2*j+1]
          v[p++]=cx+co*nx+si*vx
          v[p++]=cy+co*ny+si*vy
          v[p++]=cz+co*nz+si*vz
        }
      }
    }
    return out
  }
}
