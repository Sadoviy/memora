import * as T from './three.mjs'
import {mat,attach,bead,surface,stroke,sleeve,TAU} from './micro-geometry.mjs'
import {tissue,consolidate,circle} from './micro-tissue.mjs'

// A cropped patch of an alveolar septum. The thin face follows the actual
// capillary. The far side curves up to expose a second, deeper capillary bed.
function epithelium(root,radius){
  const at=(x,d,h=0)=>{
    const a=Math.max(0,Math.min(Math.PI*.5,(d-8.6)/5.32))
    const y=d<8.6?d-4.1:4.5+5.32*Math.sin(a)
    const z=5.32*(1-Math.cos(a))+Math.max(0,d-8.6-5.32*Math.PI/2)
    const rim=1.255*Math.cos(x*.17+.11*d)+.965*Math.sin(x*.254-.185*d)
    const taper=Math.max(0,Math.min(1,d/25))
    return [x,y+(rim-h)*Math.sin(a),z+radius(x)+.826+
      (.202*Math.cos(x*.19)+.251*Math.sin(d*.31))*taper+h*Math.cos(a)]
  }
  const tissueMat=tissue(0xe4a290,'silk',{roughness:.38})
  const basement=tissue(0xf1c098,'collagen')
  const border=mat(0xc7827c),grain=mat(0xffc6ae)
  const flattened=mat(0x9e6073)
  const luminal='pneumocyte_one'
  // Tessellate one continuous curved wall, with a thin basal film on the
  // capillary side and gently irregular seams between flattened cells.
  for(const [h,m] of [[0,basement],[.229,tissueMat]]){
    surface(root,m,96,60,(u,v)=>at(53*(u-.5),28*v,h),luminal)
  }
  for(const side of [0,1]){
    surface(root,basement,90,3,(u,v)=>at(53*(u-.5),28*side,.229*v),'air_blood_barrier')
    surface(root,basement,56,3,(u,v)=>at(53*(side-.5),28*u,.229*v),'air_blood_barrier')
  }
  const pin=(x,y)=>[Math.max(-26.5,Math.min(26.5,x)),Math.max(0,Math.min(28,y))]
  const knot=(i,j)=>pin(-26.5+10.6*i+(j%2?3.7:-1.22)+1.5*Math.sin(i+3*j),
    8.2*j+1.93*Math.cos(i*2.7+j)+.75*Math.sin(i+j*3))
  const line=(a,b,m,size,h)=>{
    const points=Array.from({length:11},(_,i)=>{
      const u=i/10
      const x=a[0]+u*(b[0]-a[0]),y=a[1]+u*(b[1]-a[1])
      return at(...pin(x+.247*Math.sin(u*TAU),y+.381*Math.sin(u*TAU)),h)
    })
    stroke(root,m,points,size,luminal)
  }
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const a=knot(i,j),b=knot(i+1,j),c=knot(i,j+1),d=knot(i+1,j+1)
    if(i>0)line(a,c,border,.075,.259)
    if(j>0)line(a,b,border,.083,.253)
    const x=(a[0]+b[0]+c[0]+d[0])*.25
    const l=(a[1]+b[1]+c[1]+d[1])*.25
    if(l<8&&Math.abs(x)<11)continue
    const seed=bead(root,flattened,[1.601,.76,.287],at(x,l,.288),luminal)
    seed.rotation.x=Math.max(0,Math.min(Math.PI*.5,(l-8.6)/5.32))
    for(let k=0;k<4;k++)bead(root,grain,[.158,.136,.128],at(x-2.11+k*1.28,l+1.54*Math.sin(k*2.61),.259),luminal)
  }
  const type='pneumocyte_two',cell=tissue(0xbd6568,'silk')
  const heads=mat(0xefb585),caps=mat(0xb38266)
  for(const [x,d] of [[-17.24,10.36],[19.1,14.61],[5.82,24.2]]){
    const R=2.41
    const p=at(x,d,.898)
    bead(root,cell,[R,2.067,2.12],p,type)
    bead(root,flattened,[1.246,1.08,1.138],[p[0]-.21,p[1]-1.29,p[2]+.16],type)
    for(let k=0;k<8;k++){
      const a=TAU*k/8
      bead(root,k%2?caps:heads,[.315,.266,.289],[p[0]+1.67*Math.cos(a),p[1]-1.244,p[2]+1.516*Math.sin(a)],type)
    }
  }
  // Cropped peripheral network, visible mainly when the preparation rotates.
  const key='pulmonary_microvascular_bed'
  const network=[tissue(0xb74751,'silk'),tissue(0x94415a,'silk')]
  for(let j=0;j<3;j++){
    stroke(root,network[j%2],Array.from({length:33},(_,i)=>at(i*1.608-25.73,15.87+5.69*j+1.06*Math.sin(i*.731+2*j),-1.42)),1.203,key)
    if(j<2)for(let k=0;k<6;k++){
      const x=-23.2+8.66*k+1.94*j
      stroke(root,network[(j+k)%2],Array.from({length:11},(_,i)=>at(x+.493*Math.sin(.53*i+k),16+5.69*j+.556*i,-1.47)),.823,key)
    }
  }
}

function tissueCells(root,R){
  const key='systemic_gas_exchange'
  const coat=[tissue(0xb97864,'silk'),tissue(0xc28976,'silk'),tissue(0xce9080,'silk')]
  const nucleus=mat(0x81566c),chromatin=mat(0x634053),filament=mat(0xd0a17e)
  const mitochondrion=mat(0xa05649),edge=mat(0xe4aa74)
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x=(i-3)*9.39+Math.cos(i+.51*side)*.564
      const z=side*(8.11+R(x)+.488*Math.cos(i*4.4))
      const y=1.117+1.09*Math.sin(i*2.06+side)
      const g=new T.SphereGeometry(1,38,28),p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),b=p.getY(j),c=p.getZ(j)
        const squircle=t=>Math.sign(t)*Math.pow(Math.abs(t),.67)
        const wave=.105*Math.sin(a*4.9+b*1.747+i)+.09*Math.cos(3.71*c+.46*i)
        p.setXYZ(j,x+4.397*squircle(a)+wave,y+4.25*squircle(b)+.218*wave,z+4.793*squircle(c)+.438*a*side+.31*Math.cos(i+a))
      }
      g.computeVertexNormals()
      attach(root,g,coat[i%3],key)
      const cx=x+.463*Math.cos(i*.38),cy=y-3.98
      const body=bead(root,nucleus,[2.078,1.262,1.65],[cx,cy,z],key)
      body.rotation.y=.345*Math.cos(i+1.5)
      bead(root,chromatin,[.563,.391,.461],[cx+.43,cy-1.096,z+.23],key)
      for(let k=0;k<4;k++){
        const a=x-2.2+1.605*k
        const b=cy-.347+.214*Math.cos(k+i)
        const c=z+(k%2?1:-1)*2.788
        const f=bead(root,mitochondrion,[.859,.429,.417],[a,b,c],key)
        f.rotation.y=.38*Math.cos(a)
        for(let l=-1;l<=1;l++)stroke(root,edge,[[a+l*.277,b-.27,c-.255],[a+l*.29,b-.415,c],[a+l*.275,b-.29,c+.212]],.047,key)
      }
    }
    for(let j=0;j<16;j++){
      const yy=-4.119+j*.544
      const points=Array.from({length:56},(_,i)=>{
        const x=-32+64*i/55
        return [x,yy+.281*Math.cos(.51*x+.753*j),side*(R(x)+1.69+.38*Math.cos(x*.462+j)+.222*Math.cos(x*1.306-j))]
      })
      stroke(root,filament,points,.052+.021*Math.cos(j),key)
    }
  }
}

export function exchangeWall(root,lung,R,cap){
  const g=new T.Group()
  root.add(g)
  const arc=1.89
  const lining=tissue(0xd5816d,'capillary',{roughness:.38})
  sleeve(g,lining,cap,-36,36,R,.524,arc,104)
  sleeve(g,tissue(0xe5ac85,'silk'),cap,-36,36,x=>R(x)+.524,.219,arc,104)
  const bodies=mat(0x984d62)
  for(let j=-1;j<2;j++)for(let i=0;i<5;i++){
    const x=-28+14*i+j*2.3,a=j*1.52+.08*Math.sin(i*3+j)
    if(lung&&Math.abs(x)<11&&j===1)continue
    const m=bead(g,bodies,[1.84,.348,.528],circle(x,R(x)+.282,a),cap)
    m.rotation.x=a
  }
  if(lung)epithelium(g,R)
  else tissueCells(g,R)
  consolidate(g)
}
