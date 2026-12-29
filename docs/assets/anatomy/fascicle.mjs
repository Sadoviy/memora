import * as T from './three.mjs'
import {DetailScene,vec,mat,label,stroke,attach,bead,sleeve,surface,cloud,TAU} from './micro-geometry.mjs'
import {circle,consolidate,tissue} from './micro-tissue.mjs'
import {Batch} from './sarcomere.mjs'

const frac=x=>x-Math.floor(x)
const Y=-8.26
function group(root,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  root.add(g)
  return g
}
function rod(root,material,a,b,r,key){
  const m=attach(root,new T.CylinderGeometry(r,r,b-a,52,1,false),material,key)
  m.rotation.z=Math.PI/2
  m.position.x=(a+b)*.5
  return m
}
function trunk(root){
  const end=a=>-12.5+11.5*Math.cos(a)+1.07*Math.cos(3*a+.4)
  const point=(u,v,t)=>{
    const a=TAU*v,x=-50+(end(a)+50)*u,r=12.12+1.53*t
    return circle(x,r+u*.098*Math.sin(5*a+.28*x),a)
  }
  const cover=tissue(0xe4b080),cut=tissue(0xf0cd9d,'silk')
  surface(root,cover,36,95,(u,v)=>point(u,v,1),'epineurium')
  surface(root,cut,36,95,(u,v)=>point(u,1-v,0),'epineurium')
  for(const s of [0,1])surface(root,cut,95,2,(v,t)=>point(s,v,t),'epineurium')
  rod(root,cut,-49.92,-22.3,12.23,'epineurium')
  const fibers=[mat(0xffdda2),mat(0xbb835b)]
  for(let i=0;i<67;i++){
    const a=TAU*i/67
    stroke(root,fibers[i%2],Array.from({length:22},(_,j)=>{
      const x=-49+j*(end(a)+48)/21
      return circle(x,13.68+.037*Math.cos(x),a+.021*Math.sin(x*.48+i))
    }),.045+.023*Math.sin(i),'epineurium')
  }
  const red=mat(0x9d2c32),blue=mat(0x594561)
  for(const [color,k,angle] of [[red,0,2.38],[blue,.5,2.454],[red,2,4.14]]){
    const phi=x=>angle+.105*Math.cos(.44*x)+.07*Math.sin(.82*x+k)
    const points=Array.from({length:28},(_,j)=>{
      const x=-49.8+(end(angle)+48)*j/27
      return circle(x,13.885,phi(x))
    })
    stroke(root,color,points,.198,'epineurium')
    for(let i=0;i<3;i++){
      const index=i*7+2
      stroke(root,color,Array.from({length:9},(_,j)=>{
        const x=points[index][0]+j*.47
        return circle(x,13.853,phi(x)+(angle>2.42?1:-1)*.056*j)
      }),.084,'epineurium')
    }
  }
  consolidate(root)
}
function branches(){
  // Unequal, nonintersecting bundles in the endoneurial view. Radii are
  // illustrative. The smaller vessels below occupy inter-fascicular gaps.
  return [
    [Y,0,3.54],[-1.97,5.859,3.49],[-.865,-6.271,3.27],[8.035,2.758,3.04],
    [5.428,-5.68,2.82],[1.163,.046,2.73],[3.717,8.321,2.43],[-7.014,-6.778,2.11],
    [9.506,-2.815,1.94],[-7.406,7.024,1.78],[2.353,-10.218,1.55],[-3.498,-2.07,1.4],
    [3.356,3.948,1.4],[8.07,7.316,1.15],[-.48,10.531,1.11],[-3.014,10.465,1.02],[5.342,-1.018,1.02]
  ].map(([y,z,r],i)=>({y,z,r,x:i===0?17:i===5?13:10*Math.cos(1.467*i)-1.4}))
}
function fascicles(root){
  const shell=group(root),cords=group(root),sheaths=group(root)
  const cylinder=new T.CylinderGeometry(1,1,1,12)
  const myelin=new Batch(cords,cylinder,0xe7dcb6,2200)
  const axons=new Batch(cords,cylinder,0xbb712e,2200)
  const plain=new Batch(cords,cylinder,0xad6e51,2200)
  myelin.mesh.userData.topic='pns_myelin'
  axons.mesh.userData.topic='axon'
  plain.mesh.userData.topic='unmyelinated_c_fiber'
  const layer=[tissue(0xe4c082,'silk'),tissue(0xba8665,'silk'),tissue(0xe8c59d,'silk')]
  const core=tissue(0x986952,'silk')
  const fine=mat(0xf3cb87)
  const vessels=[mat(0xb2423d),mat(0x665271)],lumina=[mat(0x621119),mat(0x28213e)]
  for(const [i,[y,z,r]] of [[-5.65,-9.66,.36],[-5.601,8.743,.41],[-8.861,-4.303,.45],[5.003,5.302,.29],[7.27,-1.527,.26],[-8.086,4.399,.38],[-6.318,3.908,.28]].entries()){
    const target=group(sheaths,0,y,z)
    const x=-7+5*Math.sin(i)
    rod(target,vessels[i%2],-50.04,x,r,'epineurium')
    rod(target,lumina[i%2],-50.09,x+.01,r*.62,'epineurium')
  }
  for(const [i,b] of branches().entries()){
    const {x,y,z,r}=b
    const radius=r*.881
    const cover=group(shell,0,y,z)
    const end=group(sheaths,0,y,z)
    const fy=.82+.175*frac(i*.419+.53),fz=.87+.13*frac(i*.341+.31)
    for(const g of [cover,end])g.scale.set(1,fy,fz)
    // Each fascicle has its own lamellar perineurium and an endoneurial
    // matrix. Step the cut back on the near fascicle to expose its fibres.
    for(let m=0;m<3;m++){
      const endX=x-(i===0?7:1)-m*(i===0?1.79:.286)
      sleeve(cover,layer[m],'perineurium',-49.98,endX,()=>radius+m*r*.0396,r*.0395,Math.PI,4)
    }
    const finish=i===0?x-4.9:x-.18
    rod(end,core,-50.01,finish,radius,'endoneurium')
    for(let f=0;f<13;f++){
      const e=x-(i===0?10.7:1.75)
      const a=TAU*f/13
      stroke(cover,fine,Array.from({length:14},(_,j)=>circle(-27+(27+e)*j/13,r+.02,a+.071*Math.sin(j+f))),.034,'perineurium')
    }
    const step=Math.max(.381,r*.166)
    for(let j=-7;j<=7;j++)for(let k=-7;k<=7;k++){
      const dy=(j+.5*(k&1)+.076*Math.sin(i+j*3.93+k))*step,dz=(k*.866+.074*Math.cos(i-k*2.6+j*.11))*step
      if(Math.hypot(dy,dz)>radius-.54*step||(!i&&!j&&!k))continue
      const seed=frac(.854*j+.417*k+.553*i)
      const a=y+dy*fy,b=z+dz*fz
      const r1=(.318+.091*seed)*step*Math.min(fy,fz)
      const front=x+.145*Math.sin(j+6*k)
      const bare=seed<.12
      if(!bare)myelin.rod(-50.096,a,b,front,a,b,r1)
      const batch=bare?plain:axons
      batch.rod(-50.169,a,b,front+.066,a,b,r1*(bare?.62:.555))
    }
  }
  for(const b of [myelin,axons,plain])b.finish()
  consolidate(shell);consolidate(sheaths)
  return {shell,sheaths}
}

export class Fascicle extends DetailScene{
  constructor(stage){
    super(stage)
    this.seconds=14
    this.title='Ствол периферического нерва'
    this.caption='Пучки волокон'
    this.toggle='Оболочки'
    this.context='Ступенчатый разрез периферического нерва. Его пучки различаются диаметром и числом волокон. Одно нервное волокно показано длиннее остальных и увеличено. Миелин и перехваты выделены цветом. В головном и спинном мозге организация белого вещества иная.'
    this.chapters=[
      [0,'Эпиневрий','Снаружи видна общая соединительнотканная оболочка нерва. В ней проходят мелкие сосуды. Поверните модель, чтобы рассмотреть торец.',['epineurium','peripheral_nerve']],
      [.196,'Пучки нервных волокон','Каждый округлый пучок заключён в собственный многослойный футляр. Уберите оболочки, чтобы увидеть его содержимое.',['nerve_fascicle','perineurium']],
      [.356,'Внутри пучка','Эндоневрий разделяет соседние нервные волокна. На поперечном срезе светлый ободок миелина окружает аксон.',['endoneurium','pns_myelin','axon']],
      [.522,'Одно нервное волокно','Из переднего пучка выделено одно волокно. Аксон остаётся непрерывным, а его миелиновая оболочка прерывается в узлах.',['myelin_sheath','schwann_cell','ranvier_node']],
      [.66,'Передача возбуждения','Местный ток под миелином приближает соседний узел к порогу. В следующем перехвате развивается новый потенциал действия.',['saltatory_conduction','depolarization']],
      [.824,'После прохождения импульса','Возбудимость пройденного участка восстанавливается. Безмиелиновые аксоны проводят сигнал последовательно, без перехватов.',['action_potential_recovery','unmyelinated_c_fiber','cns_myelin']]
    ]
    const nerve=group(this.root)
    nerve.scale.y=.854
    this.coat=group(nerve)
    trunk(this.coat)
    const {shell,sheaths}=fascicles(nerve)
    this.shell=shell;this.sheaths=sheaths
    const fiber=group(nerve,0,Y,0)
    this.axon=tissue(0xcc7337,'axon')
    sleeve(fiber,this.axon,'axon',-50.24,54,()=>.207,.035,Math.PI,126)
    const tip=tissue(0xc89359,'axon'),film=tissue(0xd0d5bd,'silk')
    this.glow=tip
    this.nodes=[]
    const layers=group(fiber)
    for(let i=0;i<4;i++){
      const x=17.29+i*9.38
      for(let j=0;j<4;j++){
        const a=x+j*.106,b=x+8.23-j*.081
        sleeve(layers,j===3?film:tip,j===3?'pns_myelin':'axon',a,b,t=>.251+j*.159-.051*Math.exp(-Math.min(t-a,b-t)*2.1),.158,2.46-j*.163,12)
      }
      bead(layers,0x927c86,[1.15,.42,.29],[x+3.26,-.04,.89],'schwann_cell')
      if(i===3)continue
      const at=x+8.81
      const m=mat(0xf1933c,{emissive:0xffae35,emissiveIntensity:0})
      sleeve(fiber,m,'ranvier_node',at-.54,at+.54,()=>.267,.067,Math.PI,2)
      const shine=bead(fiber,mat(0xffc94b,{emissive:0xffbb33,emissiveIntensity:.9,transparent:true,opacity:.08,depthWrite:false}),[1.13,1.13,1.13],[at,0,0],'ranvier_node')
      this.nodes.push({at,m,shine})
    }
    consolidate(layers)
    const halo=this.halo=cloud(nerve,0xffcb53,25,'saltatory_conduction',.87)
    halo.mesh.material.transparent=true
    halo.mesh.material.depthWrite=false
    halo.mesh.material.depthTest=false
    halo.mesh.material.opacity=.13
    halo.mesh.renderOrder=10
    this.trace=cloud(nerve,0xffce51,45,'saltatory_conduction',.69)
    this.trace.mesh.material.transparent=true
    this.trace.mesh.material.depthTest=false
    this.trace.mesh.material.depthWrite=false
    this.trace.mesh.material.opacity=.76
    this.trace.mesh.renderOrder=9
  }
  pose(close=false){return {az:close?-76:23,el:close?6:17,c:close?[-49.9,0,0]:[0,0,0],w:close?39:127,h:close?35:53,zoom:1}}
  update(u){
    const x=-49.5+104*u
    this.coat.visible=this.shell.visible=this.sheaths.visible=!this.alternate
    this.glow.userData.pulse.value=this.axon.userData.pulse.value=x
    const trail=this.trace,halo=this.halo
    trail.mesh.count=halo.mesh.count=0
    for(let i=0;i<40;i++){
      const pos=x-6.75*i/40,p=1-i/40
      if(pos<-49.6)continue
      trail.add(pos,Y,0,.45*p,.248*p,.254*p)
    }
    for(let j=0;j<11;j++){
      const f=j/11
      halo.add(x,Y,0,2.1-f*1.76,1.35-f,2.08-1.74*f)
    }
    trail.finish();halo.finish()
    for(const {at,m,shine} of this.nodes){
      const f=Math.exp(-((x-at)**2)*.39)
      m.emissiveIntensity=1.84*f
      shine.material.opacity=.046+.51*f
      shine.scale.setScalar(1.09+1.23*f)
    }
    this.labels=[
      label('axon',[35,Y*.854-.4,.19],1,'Аксон'),
      label('nerve_fascicle',[9,-1.8,1.71],1,'Пучок'),
      label('pns_myelin',[23,Y*.854,.74],-1,'Миелин')
    ]
    if(!this.alternate)this.labels.push(label('epineurium',[-37,-8,10.97],-1,'Эпиневрий'),label('perineurium',[-7,-1,-10],1,'Периневрий'))
  }
}
