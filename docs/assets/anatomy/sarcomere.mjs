import * as T from './three.mjs'
import {clamp} from './stage.mjs'

const vec=(x,y,z)=>new T.Vector3(x,y,z),Y=vec(0,1,0)
const PI=Math.PI
const lerp=(a,b,t)=>a+(b-a)*t
const unit=t=>clamp(t,0,1)
const ease=t=>unit(t)**2*(3-2*unit(t))


// One instanced draw per material. The enlarged proteins have fixed lengths.
// The sliding distance and cross-bridge phases drive all three views.
class Batch{
  constructor(group,geo,color,count,glow=0){
    const material=new T.MeshStandardMaterial({color,roughness:.48,metalness:.055,emissive:color,emissiveIntensity:glow})
    this.mesh=new T.InstancedMesh(geo,material,count)
    this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.count=0
    this.move=new T.Object3D()
    group.add(this.mesh)
  }
  add(x,y,z,rx,ry=rx,rz=rx){
    const target=this.move
    target.position.set(x,y,z);target.scale.set(rx,ry,rz)
    target.quaternion.identity()
    this.place()
  }
  rod(x,y,z,X,U,Z,radius){
    const target=this.move
    target.position.set((x+X)/2,(y+U)/2,(z+Z)/2)
    const v=vec(X-x,U-y,Z-z)
    target.scale.set(radius,v.length(),radius)
    target.quaternion.setFromUnitVectors(Y,v.normalize())
    this.place()
  }
  place(){
    const m=this.mesh
    this.move.updateMatrix()
    if(m.count>=m.instanceMatrix.count)throw Error('Переполнение буфера микромодели')
    m.setMatrixAt(m.count++,this.move.matrix)
  }
  finish(){
    this.mesh.instanceMatrix.needsUpdate=true
  }
}
function dispose(root){
  const materials=new Set(),geometries=new Set()
  root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(o.geometry)geometries.add(o.geometry)
    if(o.material)materials.add(o.material)
  })
  for(const geo of geometries)geo.dispose()
  for(const m of materials)m.dispose()
  root.removeFromParent()
}
function sheet(group,color,alpha,x,y,z,w,h,d){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,transparent:true,opacity:alpha,depthWrite:false,roughness:.48}))
  m.position.set(x,y,z);group.add(m)
  return m
}
function batches(group,spec){
  const sphere=new T.SphereGeometry(1,14,9),rod=new T.CylinderGeometry(1,1,1,12)
  return Object.fromEntries(Object.entries(spec).map(([k,[type,...args]])=>[k,new Batch(group,type==='s'?sphere:rod,...args)]))
}
const begin=map=>{for(const b of Object.values(map))b.mesh.count=0}
const finish=map=>{for(const b of Object.values(map))b.finish()}
export {Batch,dispose,batches,begin,finish,ease,unit}

class Myofibril{
  constructor(){
    const root=this.group=new T.Group()
    this.proteins=batches(root,{
      actin:['s',0xe87258,896,.08],actinB:['s',0xf3a37e,896,.04],
      myosin:['r',0x3281a9,28],bundle:['r',0x65bada,90],
      head:['s',0x75dafa,280,.09],neck:['r',0x52badf,280],
      bound:['s',0xffe399,280,.53],z:['r',0x9ca5e3,102],m:['r',0x7993af,42],
      cable:['r',0xffbf55,1100,.11],troponin:['s',0xf5c155,160,.12],
      titin:['r',0xd9c7af,640],ions:['s',0xffec96,160,.55]
    })
    this.z=[-1,1].map(s=>sheet(root,0x8293c8,.35,s*132,0,0,3.8,120,31))
    this.m=sheet(root,0x71899c,.18,0,0,0,2.4,116,29)
    // M-line and the backbone of the thick filaments remain fixed.
    const {myosin,bundle,m}=this.proteins
    for(const z of [-8,11]){
      for(let y=-1;y<2;y++){
        myosin.rod(-80,y*36,z,80,y*36,z,3.15)
        for(let i=0;i<5;i++){
          const a=2*PI*i/5
          bundle.rod(-79,y*36+2.6*Math.cos(a),z+2.6*Math.sin(a),79,y*36+2.6*Math.cos(a),z+2.6*Math.sin(a),.79)
        }
      }
      m.rod(0,-55,z,0,55,z,1.42)
      for(let y=-1;y<2;y++)m.rod(0,y*36,-12,0,y*36,14,1.12)
    }
    finish(this.proteins)
    const {myosin:thick,bundle:cord,m:center,...dynamic}=this.proteins
    this.dynamic=dynamic
  }
  draw(i,t){
    const s=i+t
    const u=ease((s-4.95)/1.08)*(1-ease((s-6.15)/.85))
    const zLimit=132-u*31
    this.limit=zLimit
    const calcium=ease((s-2.55)/.76)*(1-ease((s-6.02)/.47))
    const activated=ease((s-3.08)/.65)*(1-ease((s-6.08)/.46))
    const protein=this.dynamic
    const {actin,actinB,z,neck,head,bound,titin,troponin,cable,ions}=protein
    begin(protein)
    const inner=zLimit-100
    for(const sign of [-1,1]){
      const x=sign*zLimit
      this.z[sign<0?0:1].position.x=x
      for(const depth of [-8,11]){
        z.rod(x,-58,depth,x,58,depth,1.8)
        for(let j=0;j<=8;j++)z.rod(x,-56+j*14,-13,x,-56+j*14,15,1.1)
        for(let row=-1;row<=1;row++){
          const y=row*36
          let prev
          for(let k=0;k<=33;k++){
            const angle=PI*11*k/33
            const a=sign*lerp(80,zLimit,k/33)
            const b=y+1.6*Math.cos(angle),c=depth+1.6*Math.sin(angle)
            if(prev)titin.rod(...prev,a,b,c,.44)
            prev=[a,b,c]
          }
          // No bridges on the central bare zone. The power stroke is directed
          // toward the M-line on either half and only occurs in overlap.
          for(const d of [-1,1]){
            for(let k=0;k<11;k++){
              const rise=11+6.3*k
              const f=(t*(i===4?1:3.3)+k*.286+row*.16+d*.21+depth*.135+5)%1
              const attach=ease(f/.16)*(1-ease((f-.65)/.14))*activated*ease((rise-inner-1)/5)
              const angle=(rise*sign+.52*row)
              const pivot=sign*rise
              const joint=pivot+sign*(3-7*ease((f-.2)/.39))*attach+sign*(1-attach)*5.5
              const length=8+Math.sin(angle)+attach*(6-Math.sin(angle))
              const front=depth+Math.cos(angle)*1.5
              neck.rod(pivot,y+d*1.9,depth,joint,y+d*length,front,.86)
              const h=attach>.82?bound:head
              h.add(joint,y+d*length,front,2.24,2.18,1.7)
            }
          }
        }
        for(const y of [-54,-18,18,54]){
          let last
          for(let n=0;n<56;n++){
            const a=x-sign*(n/55)*100,angle=n*.385+sign*.25
            const sn=Math.sin(angle),cs=Math.cos(angle)
            const b=1.25*sn,c=1.25*cs
            actin.add(a,y+b,depth+c,1.28)
            actinB.add(a,y-b,depth-c,1.28)
            const p=[a,y+2.31*Math.sin(angle+.86+activated*1.25),depth+2.31*Math.cos(angle+.86+activated*1.25)]
            if(last)cable.rod(...last,...p,.45)
            last=p
            if(n%9===1){
              troponin.add(...p,1.36)
              if(calcium>.02){
                const h=(1-calcium)*(19+7*Math.sin(n+depth))
                ions.add(a+1.13,p[1]+h,p[2]+1.2+h*.42,.94*calcium)
              }
            }
          }
        }
      }
    }
    finish(protein)
    this.labels=[
      ['zDisc',-zLimit,52,10,-1],['mLine',0,-43,12,1],
      ['thinFilament',zLimit-21,54,10,1],['thickFilament',-53,-36,11,-1],
      ['titin',lerp(80,zLimit,.55),-35,11,1]
    ]
  }
}

// Longitudinal section of a motor end plate and one adjacent triad.
// ACh is released into the cleft. Ca²⁺ entering the sarcoplasm comes from SR.
class EndPlate{
  constructor(){
    const root=this.group=new T.Group()
    const st=batches(root,{
      signal:['r',0xe8a65a,34],lipid:['s',0x6ab8af,580,.04],nerve:['s',0xffcc79,210],
      membrane:['r',0x498c92,460],receptor:['r',0x72ccdc,110,.06],
      channel:['s',0x93d4e4,96],vesicle:['s',0xc76c36,28],
      reticulum:['s',0xa974af,12],ryr:['r',0xcc9fcf,64],
      ripple:['r',0xa1cacc,260],pump:['s',0x9ae0bf,80],
      fibre:['r',0x8e4243,40]
    })
    this.dyn=batches(root,{
      potential:['s',0xffe994,186,.81],ach:['s',0x9cffca,118,.56],calcium:['s',0xffe49c,208,.47],
      shift:['r',0xf3ffbf,12,.57]
    })
    // Bulb and preterminal axon.
    st.signal.rod(-149,55,-6,-93,40,-6,9)
    st.nerve.add(-93,40,-6,9.9)
    st.signal.rod(-93,40,-6,-66,20,-6,10)
    st.nerve.add(-62,24,-7,42,21,15)
    for(let i=0;i<17;i++){
      const a=PI*i/16
      st.nerve.add(-62+40*Math.cos(a),24-19*Math.sin(a),-3,3.8,3.9,11)
    }
    for(let i=0;i<18;i++){
      const x=-62+Math.sin(7.5*i)*31,y=18+13*Math.cos(i*2.7)
      st.vesicle.add(x,y*.7+11,8,2.1,2.15,1.8)
    }
    // Postsynaptic folds on the left, a continuous T-tubule on the right.
    const row=[[-150,-6],[-105,-6]]
    for(let j=0;j<7;j++){
      const x=-101+j*12,d=20+6*Math.cos(j*2.7)
      row.push([x,-6],[x+2,-9],[x+2,-d],[x+4,-d-2],[x+6,-d],[x+6,-9],[x+8,-6])
      for(const u of [0,8]){
        st.receptor.rod(x+u,-7,3,x+u,-4,3,1.84)
        st.channel.add(x+u,-4,3,2,1.4,1.8)
      }
    }
    row.push([-14,-6],[47,-6],[52,-9],[52,-54],[54,-58],[66,-58],[68,-54],[68,-9],[74,-6],[150,-6])
    this.row=row
    for(let i=1;i<row.length;i++){
      const [x,y]=row[i-1],[u,v]=row[i]
      for(const z of [-8,-3,2,7])st.membrane.rod(x,y,z,u,v,z,2.2)
      const n=Math.ceil(Math.hypot(u-x,v-y)/2.1)
      for(let j=0;j<n;j++)st.lipid.add(lerp(x,u,j/n),lerp(y,v,j/n),8.7,1.16)
    }
    for(let j=-2;j<4;j++)st.fibre.rod(-152,-79+j*5,-3,154,-79+j*5,-3,2.28)
    for(const dir of [-1,1]){
      const x=60+dir*27
      st.reticulum.add(x,-33,-3,13,22,10)
      for(let j=0;j<6;j++){
        const y=-18-j*6
        st.channel.add(60+dir*8,y,4,2.8)
        st.ryr.rod(60+dir*10,y,4,60+dir*18,y,4,1.83)
        st.pump.add(60+dir*17,y,4,2.7,2.9,2.1)
      }
    }
    finish(st)
    this.labels=[['motorEndPlate',-65,-6,7,-1],['triad',90,-21,3,1]]
  }
  draw(i,t){
    const {ach,calcium,potential,shift}=this.dyn
    begin(this.dyn)
    const s=i+t
    if(i===1){
      for(let k=0;k<32;k++){
        const f=unit((t-k*.002)/.38)
        if(f===0||f===1)continue
        potential.add(-150+92*f,56-23*f-21*f**4,11,2.3+Math.sin(f*PI)*2.1)
      }
      for(let j=0;j<12;j++){
        const g=unit((t-.18-j*.016)/.18)
        if(g===0||g===1)continue
        calcium.add(-91+5*j,1+14*g,12,1.11)
      }
    }
    for(let j=0;j<56;j++){
      const x=-101+12*(j%7)+(j%2?8:0),v=Math.sin(j*39.13)
      const f=unit((s-1.42-.16*v)/.31)
      const scale=1-ease((s-1.94-.08*v)/.24)
      if(scale<=0)continue
      ach.add(lerp(-61+(x+61)*.71+v,x,f)+Math.sin(f*PI)*2,lerp(11+v*5,-3.3,f),lerp(12,5,f),scale*1.12)
    }
    if(s>1.78&&s<2.66){
      const f=unit((s-1.78)/.72)
      for(let j=0;j<27;j++){
        const k=unit(f-j*.004)
        if(k>0&&k<1)potential.add(-66+118*unit(k/.68),-6-44*unit((k-.68)/.32),12,2.5)
      }
    }
    for(const dir of [-1,1]){
      for(let k=0;k<62;k++){
        const a=k*2.37,theta=(k+1)*1.13
        const f=ease((s-2.37-.21*Math.sin(a))/.52)
        const x=60+dir*(27+Math.sin(a)*8),y=-33+16*Math.cos(theta)
        calcium.add(x+dir*f*(16+14*Math.cos(theta)),y-f*(16+Math.sin(a)*13),9.2+Math.cos(a),1.04)
      }
      if(s>2.42)for(let k=0;k<6;k++){
        const y=-18-k*6
        shift.rod(60+dir*8,y,8,60+dir*16,y,8,.61)
      }
    }
    finish(this.dyn)
  }
}
export class Sarcomere{
  constructor(stage){
    this.stage=stage
    this.root=new T.Group()
    this.root.rotation.x=PI/2
    this.root.position.z=870
    this.endplate=new EndPlate()
    this.fibre=new Myofibril()
    this.root.add(this.endplate.group,this.fibre.group)
    const key=new T.DirectionalLight(0xffefcf,2.1)
    key.position.set(-5,5,8)
    const rim=new T.DirectionalLight(0xa6e5ff,1.36)
    rim.position.set(6,1,-1)
    this.root.add(key,rim,new T.HemisphereLight(0xe5f2ff,0xd19c94,1.4))
    stage.scene.add(this.root)
  }
  pose(close=false){
    if(close){
      const side=this.part===this.endplate
      const x=side?(this.index===1?-63:60):-48
      return {c:[x,-2,side?(this.index===1?879:843):880],w:side?132:94,h:side?105:68,az:5,el:9,zoom:1}
    }
    return {c:[0,0,this.part===this.endplate?858:870],w:336,h:194,az:5,el:10,zoom:1}
  }
  update(i,t){
    this.index=i
    this.part=i===1||i===2?this.endplate:this.fibre
    this.fibre.group.visible=this.part===this.fibre
    this.endplate.group.visible=!this.fibre.group.visible
    this.part.draw(i,t)
    this.stage.request()
  }
  get labels(){
    return this.part.labels.map(([key,x,y,z,side])=>({key,point:[x,-z,870+y],side}))
  }
  dispose(){dispose(this.root)}
}
