import * as T from './three.mjs'
import {Fascicle} from './fascicle.mjs'
import {tissue,consolidate} from './micro-tissue.mjs'
import {Batch} from './sarcomere.mjs'
import {createCable} from './cable.mjs'
import {millimetres,phaseClock} from './micro-cable.mjs'
export {Cable,cableData} from './micro-cable.mjs'
export {receptor} from './receptors.mjs'
export {special} from './fine-senses.mjs'
import {mat,attach,bead,cloud,surface,sleeve,stroke,vec,label,DetailScene,TAU,ease,unit} from './micro-geometry.mjs'
export const overview={
  receptor:'Рецепторы кожи и мышц, сетчатки, внутреннего уха, обоняния и вкуса.',
  fascicle:'Ствол периферического нерва, оболочки пучков и выделенное волокно.',
  axon:'Миелин, ток под оболочкой и возбуждение следующего перехвата Ранвье.',
  conduction:'Семь датчиков и два расчёта проведения импульса на участке длиной 6,9 мм.',
  node:'Мембранный потенциал, каналы Na⁺ и K⁺, рефрактерный период.',
  synapse:'Вход Ca²⁺, слияние пузырька с мембраной и ответ соседнего нейрона.',
  junction:'Ацетилхолин и возбуждение концевой пластинки скелетной мышцы.'
}
const gaussian=x=>Math.exp(-x*x)
const fract=x=>x-Math.floor(x)
const orange=0xffb33e,blue=0x5cddff,green=0x8feb87
const cyan=0x319aba,violet=0x8a6ac3
const point=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)]
const fibreRadius=x=>2.45+1.69*ease((Math.abs(fract((x+12)/24+.5)-.5)*24-.79)/3.18)

class Fibre extends DetailScene{
  constructor(stage){
    super(stage)
    this.seconds=14
    this.follow=true
    this.title='Миелиновое волокно'
    this.caption='Периферический нерв'
    this.toggle='Миелин'
    this.context='Пример крупного миелинизированного волокна периферического нерва. Диаметр с оболочкой около 10 мкм. Длина межузлия может быть около 1 мм, а ширина перехвата около 1 мкм. На ступенчатом срезе межузлия укорочены, толщина слоёв увеличена. В аксоплазме видны нити цитоскелета и митохондрии. Тёплая полоса обозначает возбуждение, голубая — восстановление. Моменты локальных потенциалов могут перекрываться. Для расчёта с датчиками откройте «Сигнал».'
    this.chapters=[
      [0,'Аксон и его оболочка','В периферическом нерве миелин на одном межузлии образует одна шванновская клетка. На продольном разрезе видны нити цитоскелета и митохондрии аксона.',['peripheral_nerve','axon','axon_scaffold','axon_mitochondrion','myelin_sheath','schwann_cell']],
      [.123,'Перехват Ранвье','Между соседними участками миелина находится короткая зона с высокой плотностью натриевых каналов. При достижении порога открываются каналы Na⁺.',['ranvier_node','paranode','sodium_channel']],
      [.212,'Ток под миелином','Ток вдоль аксона деполяризует следующий участок мембраны. Электрическая изоляция миелином помогает току распространяться дальше.',['internode','myelin_incisure','periaxonal_space','saltatory_conduction']],
      [.366,'Следующий перехват','В соседнем узле возникает новый потенциал действия. Заряд распространяется по непрерывному аксону. Отдельные ионы проходят через мембрану локально.',['depolarization','saltatory_conduction']],
      [.56,'Восстановление возбудимости','Пока в следующих узлах развивается возбуждение, каналы предыдущих узлов постепенно восстанавливают готовность к новому сигналу.',['repolarization','refractory_period']],
      [.803,'Дальше по нерву','Возбуждение продолжает распространяться. В окончании аксона оно может запустить выделение медиатора. Нервные волокна без миелина проводят возбуждение непрерывно.',['chemical_synapse','oligodendrocyte']]
    ]
    const coat=this.coats=new T.Group(),core=new T.Group()
    this.root.add(coat,core)
    const axolemma=tissue(0xf8b750,'axon'),matrix=tissue(0xa95533,'axon')
    const tubule=tissue(0xe19754,'axon'),filament=tissue(0xf4be76,'axon')
    this.live=[axolemma,matrix,tubule,filament]
    sleeve(core,axolemma,'axolemma',-56,56,x=>fibreRadius(x)-.148,.148,2.669,256)
    sleeve(core,matrix,'axon',-56,56,x=>fibreRadius(x)-.724,.56,2.51,256)
    // Open a narrow window in the axoplasm to reveal the cytoskeleton.
    const organic=(j,x)=>point(x,fibreRadius(x)*(.39+.28*fract(.745*j)),TAU*(j/29+.00114*x)+.036*Math.sin(x*.71+j))
    for(let i=0;i<29;i++){
      const points=Array.from({length:173},(_,j)=>organic(i,-55.97+j*111.94/172))
      stroke(core,i%3?filament:tubule,points,i%3?.046:.088,'axon_scaffold')
      for(let j=0;j<20;j++){
        const x=-55+5.25*j+3.33*fract(j*.152+i*.567)
        const a=organic(i,x),b=organic((i+1)%29,x+.27)
        const mid=a.map((z,k)=>(z+b[k])*.5+.086*Math.sin(i+k))
        stroke(core,tubule,[a,mid,b],.025,'axon_scaffold')
      }
    }
    const matrixBody=tissue(0x9b4332,'silk'),crista=mat(0xe99357)
    for(const [i,x] of [-47,-31,-22,-5.7,5.1,19,29.8,46].entries()){
      const a=3.14+.195*Math.sin(i*2.354)
      const r=3.176,s=1.65+.43*Math.cos(i)
      const organelle=bead(core,matrixBody,[s,.473,.47],point(x,r,a),'axon_mitochondrion')
      organelle.rotation.x=a
      for(let j=0;j<7;j++){
        const d=(j-3)*.214
        stroke(core,crista,Array.from({length:9},(_,k)=>{
          const phi=(k/8-.5)*1.84
          return [x+s*d+.074*Math.sin(k*1.3+i),
            r*Math.cos(a)+.458*Math.sqrt(1-d*d)*Math.cos(phi+a),
            r*Math.sin(a)+.459*Math.sqrt(1-d*d)*Math.sin(phi+a)]
        }),.047,'axon_mitochondrion')
      }
    }
    const lamina=[tissue(0xd6c197,'silk'),tissue(0x959b87,'silk')]
    const outer=tissue(0xd5dfc2,'collagen',{roughness:.36})
    const veil=tissue(0xc9d2a6,'silk'),nucleus=tissue(0x89667a,'silk')
    const groove=mat(0x867b5e)
    for(let i=0;i<5;i++){
      const x=-48+24*i
      const start=Math.max(-56,x-10.86),end=Math.min(56,x+10.86)
      // Taper and fold the exposed lamellae at each paranode.
      for(let j=0;j<8;j++){
        const a=start+(i?j*.191:0),b=end-(i===4?0:j*.191)
        const arc=2.46-j*.058
        const base=t=>fibreRadius(t)+.115+j*.242
        const radius=t=>base(t)-.071*ease(1-Math.min(t-a,b-t)/.8)
        sleeve(coat,j===7?outer:lamina[j%2],'myelin_sheath',a,b,radius,.241,arc,42)
        for(const tip of [a,b]){
          if(Math.abs(tip)>55)continue
          stroke(coat,lamina[j%2],Array.from({length:32},(_,k)=>point(tip,radius(tip)+.114,arc*(2*k/31-1))),.137,'paranode')
        }
      }
      if(i>0&&i<4){
        const phi=1.56-.165*Math.cos(i*1.827)
        const dome=bead(coat,veil,[4.38,1.66,1.025],point(x,5.927,phi),'schwann_cell')
        const mid=bead(coat,nucleus,[2.93,1.16,.679],point(x,6.53,phi),'schwann_cell')
        dome.rotation.x=mid.rotation.x=phi-Math.PI/2
        mid.rotation.y=-.09
      }
      for(const sign of [-1,1]){
        if(Math.abs(x+sign*7)>55)continue
        for(let l=0;l<2;l++){
          stroke(coat,l?groove:veil,Array.from({length:41},(_,k)=>{
            const a=(k/40-.5)*4.06
            return point(x+sign*(6.22+.42*Math.cos(a))+.213*l,6.165,a)
          }),l?.068:.126,'myelin_incisure')
        }
      }
    }
    consolidate(coat);consolidate(core)
    this.nodes=[]
    const channel=mat(0x38aec4),rim=mat(0xbde5db)
    const proteins=new T.Group()
    this.root.add(proteins)
    for(const x of [-36,-12,12,36]){
      const sleeveMat=mat(0xeb8644,{emissive:0xff9f39,emissiveIntensity:0})
      sleeve(this.root,sleeveMat,'ranvier_node',x-1.11,x+1.11,()=>2.412,.174,Math.PI,4)
      for(let i=0;i<24;i++){
        const a=TAU*i/24
        const at=x+(i%2?.42:-.42)
        const protein=bead(proteins,channel,[.218,.218,.36],point(at,2.62,a),'sodium_channel')
        protein.rotation.x=a-Math.PI/2
        const mouth=attach(proteins,new T.TorusGeometry(.154,.055,7,16),rim,'sodium_channel')
        mouth.position.set(...point(at,2.907,a))
        mouth.rotation.x=a-Math.PI/2
      }
      const halo=bead(this.root,mat(0xffcb43,{transparent:true,opacity:.08,emissive:0xffbd3d,emissiveIntensity:1,depthWrite:false}),[1.4,4.45,4.45],[x,0,0],'ranvier_node')
      this.nodes.push({x,sleeveMat,halo})
    }
    consolidate(proteins)
    this.sparks=cloud(this.root,0xffcb42,80,'saltatory_conduction',.88)
    this.sparks.mesh.material.transparent=true
    this.sparks.mesh.material.depthWrite=false
    this.sparks.mesh.material.opacity=.135
    this.sparks.mesh.material.blending=T.AdditiveBlending
    this.ions=cloud(this.root,blue,96,'sodium_channel',.63,2)
  }
  pose(close=false){
    return {az:close?-16:-19,el:close?8:17,c:close?[this.x||0,0,0]:[0,0,0],w:close?30:122,h:close?20:52,zoom:1}
  }
  update(u){
    const x=this.x=(u-.5)*100
    this.coats.visible=!this.alternate
    for(const m of this.live)m.userData.pulse.value=x
    this.ions.mesh.count=this.sparks.mesh.count=0
    for(const {x:q,sleeveMat,halo} of this.nodes){
      const a=gaussian((x-q)/3.96)
      sleeveMat.emissiveIntensity=a*1.18
      halo.material.opacity=a*.244
      halo.scale.y=halo.scale.z=3.22+1.51*a
      for(let i=0;i<24;i++){
        const k=unit((x-q+5.6-fract(.615*i)*4.2)/6.7)
        const r=.209*Math.sin(k*Math.PI)
        if(r>.001)this.ions.add(...point(q+(i%2?.42:-.42),6.27-4.1*k,i*TAU/24),r)
      }
    }
    for(let i=0;i<60;i++){
      const lag=(i%20)/19
      const a=Math.PI+(Math.floor(i/20)-1)*.295
      const s=x-lag*7.68+1.76
      const h=.065+.47*(1-lag)
      if(Math.abs(s)<55.9)this.sparks.add(...point(s,fibreRadius(s)*.821,a),1.25-lag*.46,h,h)
    }
    this.ions.finish();this.sparks.finish()
    this.labels=[label('ranvier_node',[-12,-1.7,2],-1,'Перехват Ранвье'),label('axon_scaffold',[3.4,-2.3,-1],1,'Цитоскелет')]
    if(!this.alternate)this.labels.push(label('myelin_sheath',[26,-2.4,-5.5],1,'Миелин'),label('schwann_cell',[-24,-.8,6.95],-1,'Шванновская клетка'))
    else this.labels.push(label('axon_mitochondrion',[19,-3.04,.46],1,'Митохондрия'))
  }
}

function pore(root,key,color,x,y,z,size=1,units=5){
  const m=mat(color,{roughness:.37,emissive:color,emissiveIntensity:.07})
  const light=mat(new T.Color(color).lerp(new T.Color(0xe4fbfe),.27),{roughness:.41})
  const trim=mat(new T.Color(color).multiplyScalar(.69))
  const group=new T.Group()
  group.position.set(x,y,z)
  group.scale.setScalar(size)
  root.add(group)
  const petals=[]
  for(let i=0;i<units;i++){
    const a=TAU*(i+.54)/units
    const piece=new T.Group()
    group.add(piece)
    // Stylised channel domains with a narrowing on the cytoplasmic side.
    // Opening rotates each domain away from the same central pore.
    surface(piece,m,42,21,(f,v)=>{
      const z=5.94*f-2.85
      const phi=v*TAU
      const r=.615+.166*Math.cos(z*2.39+.32)+.096*Math.sin(3*phi+1.89*z)
      const width=r*Math.min(1,Math.sqrt(Math.min(f,1-f)*8))
      return [.13*z+.08*Math.sin(2.42*z)+width*Math.cos(phi),.951*width*Math.sin(phi),z]
    },key)
    for(let k=0;k<4;k++){
      const points=Array.from({length:24},(_,j)=>{
        const z=4.26*j/23-2.23
        const phi=TAU*(k/4+z*.242)+i*.09
        return [.14*z+.518*Math.cos(phi),.543*Math.sin(phi),z]
      })
      stroke(piece,k%2?trim:m,points,.147,key)
    }
    bead(piece,light,[.63,.65,.53],[.47,.06,2.65],key)
    bead(piece,m,[.49,.62,.48],[-.052,.23,-2.36],key)
    consolidate(piece)
    petals.push({piece,a})
  }
  return value=>{
    m.emissiveIntensity=.08+.64*value
    for(const {piece,a} of petals){
      const angle=a+.16*value,c=Math.cos(angle),s=Math.sin(angle),r=1.023+value*.577
      piece.position.set(r*c,r*s,0)
      piece.rotation.set(0,.028-.138*value,angle,'ZYX')
    }
  }
}

export class Membrane extends DetailScene{
  constructor(stage,data,mode='myelin',probe=3){
    super(stage)
    this.seconds=15
    const bare=this.bare=mode==='bare'
    const s=this.solution=createCable(data,mode)
    this.follow=true
    this.title=bare?'Мембрана C-волокна':'Перехват Ранвье'
    this.delay=(s.arrival(s.length)-s.arrival(0)).toFixed(bare?2:3).replace('.',',')+' мс'
    this.speed=s.speed.toFixed(bare?2:1).replace('.',',')+' м/с'
    this.toggle='Ионы'
    this.context=(bare?'Модель чувствительного C-волокна по Sundt, Gamper и Jaffe.':'Модель двигательного волокна с миелином по McIntyre, Richardson и Grill.')+
      ' Переключитесь на «Сигнал», чтобы найти этот датчик на аксоне. Вверху внеклеточная жидкость, внизу цитоплазма. Голубой цвет обозначает Na⁺, фиолетовый — K⁺. Величина потока через условные каналы зависит от тока в данном участке. Число ионов и форма белков упрощены. Шкала времени растянута вокруг локального пика. Кроме миелина, в моделях различаются диаметр волокна и свойства каналов.'
    this.measure(probe)
    this.chapters=[
      [0,'Покой','Внутри клетки потенциал отрицательный. Ионов K⁺ больше внутри, Na⁺ больше снаружи.',['resting_potential','membrane_potential']],
      [.11,'Приближение фронта','Продольный ток деполяризует этот участок. Отметка −40 мВ нужна для измерения задержки и может отличаться от порога возбуждения.',['threshold','sodium_channel','conduction_velocity_estimate']],
      [.22,'Вход Na⁺','Быстро открываются натриевые каналы. Поток Na⁺ внутрь делает мембранный потенциал положительным.',['sodium_channel','depolarization']],
      [.36,'Инактивация каналов Na⁺','Ток натрия уменьшается. Часть натриевых каналов временно недоступна для повторного возбуждения.',['sodium_channel','refractory_period','gating_variables']],
      [.441,'Выход K⁺','Выходящий калиевый ток достигает максимума позже натриевого. Мембранный потенциал возвращается в отрицательную область.',['potassium_current','repolarization']],
      [.636,'Следовой потенциал',bare?'Потенциал ненадолго становится отрицательнее исходного. Каналы постепенно возвращаются в доступное состояние.':'После спада волны ещё сохраняется небольшая деполяризация. Затем потенциал ненадолго опускается чуть ниже исходного.',['afterpotential','refractory_period']],
      [.842,'Восстановление','Каналы возвращаются в исходное состояние. Na⁺/K⁺-насос постоянно поддерживает концентрационные градиенты.',['sodium_potassium_pump','resting_potential']]
    ]
    const phosphates=cloud(this.root,0xd7b37f,1000,'axolemma',0,1)
    const chains=new Batch(this.root,new T.CylinderGeometry(.76,1,1,7),0xb17850,4000)
    chains.mesh.userData.topic='axolemma'
    for(let i=-21;i<=21;i++)for(let j=-4;j<=4;j++){
      const x=i*.99+(j%2)*.34+.055*Math.sin(i*j*3.48),y=j*.947+.092*Math.cos(i*.872+j*1.52)
      if([8,-8].some(q=>(q-x)**2+Math.max(0,y)**2<8.23))continue
      const mid=.221*Math.cos(.54*x+.27*y)+.072*Math.sin(x*1.75-y)
      for(const side of [-1,1]){
        const z=mid+side*(1.68+.053*Math.cos(i*j))
        phosphates.add(x,y,z,.47)
        for(const k of [-1,1]){
          const a=x+k*.21,turn=(k===-1?.068:.145)*Math.cos(i+.82*j)*side
          chains.rod(a,y,z-side*.22,a+turn,y+.096*k,mid+.68*side,.152)
          chains.rod(a+turn,y+.096*k,mid+.68*side,a-.05,y-.06*k,mid+.036*side,.141)
        }
      }
    }
    phosphates.finish();chains.finish()
    this.na=pore(this.root,'sodium_channel',cyan,-8,0,0,1.17,4)
    this.k=pore(this.root,'potassium_current',violet,8,0,0,1.14,4)
    this.block=bead(this.root,0x775278,[.82,.75,.66],[-8,-2,-3.9],'sodium_channel')
    this.latch=stroke(this.root,0x9878ae,[[-9.5,-1,-1.7],[-10,-1,-3.46],[-9,-1,-4.34],[-8,0,-3.34]],.15,'sodium_channel')
    this.originalLatch=this.latch.geometry.attributes.position.clone()
    this.ions=new T.Group()
    this.root.add(this.ions)
    this.sodium=cloud(this.ions,blue,124,'sodium_channel',.42,2)
    this.potassium=cloud(this.ions,0xc491ff,124,'potassium_current',.39,2)
  }
  measure(i){
    const s=this.solution,b=this.bare
    this.probe=i
    this.mm=millimetres(i)
    const arrival=s.arrival(this.mm)
    const dt=b?[-.71,0,.135,.275,.52,1.1,1.91,7.99]:[-.118,0,.023,.057,.163,.61,2.4,11.44]
    this.clock=phaseClock([0,.11,.22,.286,.36,.48,.636,.757,.842,1],
      [0,...dt.map(v=>arrival+v),s.duration])
    this.plot={name:'Мембрана · '+this.mm.toFixed(2).replace('.',',')+' мм',unit:'мВ',precision:1,
      lo:b?-70:-90,hi:b?20:30,path:u=>s.sample(this.mm,this.clock(u)).V}
  }
  pose(close=false){
    return {az:8,el:11,c:close?[this.target??-8,0,0]:[0,0,0],w:close?18:51,h:close?23:31,zoom:1}
  }
  update(u){
    const t=this.time=this.clock(u)
    const q=this.here=this.solution.sample(this.mm,t)
    this.caption='№ '+(this.probe+1)+' · '+q.V.toFixed(1).replace('.',',').replace('-','−')+' мВ'
    const a=Math.sqrt(q.sodium),b=Math.sqrt(q.potassium)
    this.target=-8+16*ease((u-.363)/.13)
    this.na(a);this.k(b)
    this.block.position.y=-1.85*q.available
    this.block.position.z=-3.3+.36*a
    const coords=this.latch.geometry.attributes.position,rest=this.originalLatch
    for(let j=0;j<coords.count;j++){
      const f=ease((rest.getX(j)+9.66)/1.69)
      coords.setY(j,rest.getY(j)+f*this.block.position.y)
      coords.setZ(j,rest.getZ(j)+f*(this.block.position.z+3.34))
    }
    coords.needsUpdate=true
    this.latch.geometry.computeVertexNormals()
    this.ions.visible=!this.alternate
    for(const sodium of [true,false]){
      const layer=sodium?this.sodium:this.potassium
      layer.mesh.count=0
      const s=sodium?1:-1
      for(let i=0;i<59;i++){
        const e=u*TAU*2+i*3.13
        const x=19*Math.sin(i*12.77+2*s)+Math.sin(e)*.63
        const y=2.7*Math.cos(i*2.31)+Math.sin(e+i)
        const z=(5.4+fract(i*.618)*5.8+.55*Math.cos(e+i))*s*(i<49?1:-1)
        layer.add(x,y,z,.35+.085*Math.cos(i))
      }
      const current=sodium?a:b
      for(let j=0;j<7&&current>.052;j++){
        const k=fract(u*11+j/7)
        const d=(k-.5)**2
        const rho=Math.min(.44,current*.67)*unit(Math.min(k,1-k)*12)
        if(rho>.02)layer.add(-8*s+d*Math.cos(2.4*j)*3,.14*Math.sin(k*8+j),s*(7-14*k),rho)
      }
      layer.finish()
    }
    this.labels=[label('sodium_channel',[-8,-2,2.3],-1,'Канал Na⁺'),label('potassium_current',[8,-2,2.3],1,'Канал K⁺'),
      label('resting_potential',[0,-2,-8],1,'Внутри клетки'),label('membrane_potential',[0,-1,8.75],-1,'Вне клетки')]
  }
}

class Synapse extends DetailScene{
  constructor(stage,muscle){
    super(stage)
    this.muscle=muscle
    this.seconds=18
    this.title=muscle?'Концевая пластинка':'Химический синапс'
    this.caption=muscle?'Аксон и мышца':'Два нейрона'
    this.toggle='Молекулы'
    const cleft=muscle?'junctional_cleft':'synaptic_cleft'
    const response=muscle?'end_plate_potential':'excitatory_postsynaptic_potential'
    const membrane=muscle?'motor_end_plate':'postsynaptic_membrane'
    const transmitter=muscle?'acetylcholine':'synaptic_vesicle'
    this.context=(muscle?'Фрагмент нервно-мышечного соединения. Показаны складки мышечной мембраны и рецепторы ацетилхолина на их гребнях. Ширина щели порядка 50–100 нм.':'Пример быстрого возбуждающего химического синапса. В нём ширина щели порядка 20–40 нм. Тормозные синапсы могут снижать вероятность возбуждения следующей клетки.')+
      ' Сверху в исходном ракурсе находится окончание аксона. Зелёные шарики обозначают Ca²⁺, жёлтые — медиатор, голубые — Na⁺. Показана последовательность событий, размеры и интервалы между ними условны.'
    this.chapters=[
      [0,'Возбуждение окончания','Потенциал действия достигает пресинаптического окончания и меняет напряжение на его мембране.',[muscle?'motor_nerve_terminal':'presynaptic_terminal','active_zone']],
      [.139,'Вход кальция','Открываются потенциалзависимые каналы. Ca²⁺ поступает извне в окончание аксона и запускает выделение медиатора.',['presynaptic_calcium_channel','active_zone']],
      [.287,'Слияние пузырька','Мембрана пузырька соединяется с мембраной окончания. Через образовавшуюся пору медиатор выходит в щель.',['synaptic_vesicle','vesicle_fusion']],
      [.398,'Через синаптическую щель',muscle?'Ацетилхолин диффундирует к никотиновым рецепторам концевой пластинки.':'Молекулы медиатора диффундируют между клетками и связываются с рецепторами следующего нейрона.',[cleft,muscle?'acetylcholine':'chemical_synapse']],
      [.541,muscle?'Открытие рецепторных каналов':'Ответ следующей клетки',muscle?'Na⁺ входит, K⁺ выходит. При потенциале покоя суммарный ток направлен внутрь. Концевая пластинка деполяризуется.':'В показанном возбуждающем контакте открываются катионные каналы. Возникает местный постсинаптический потенциал.',[muscle?'nicotinic_receptor':membrane,response]],
      [.687,muscle?'Потенциал действия мышцы':'Суммирование сигналов',muscle?'При достижении порога потенциал действия распространяется по сарколемме и Т-трубочкам. Выброс Ca²⁺ из саркоплазматического ретикулума запускает сокращение.':'Один такой ответ может быть слабее порога. Сигналы от многих контактов суммируются. При достаточном возбуждении в начальном сегменте образуется новый потенциал действия.',muscle?['sarcolemma','t_tubule','cav1_1_ryr1','troponin_c']:['axon_initial_segment','inhibitory_postsynaptic_response']],
      [.841,'Завершение передачи',muscle?'Ацетилхолинэстераза расщепляет ацетилхолин в щели. Холин может вновь поступить в нервное окончание.':'Медиатор удаляется из щели. В зависимости от его вида действуют обратный захват, диффузия или расщепление. Мембрана пузырьков используется повторно.',[muscle?'acetylcholinesterase':'neurotransmitter_clearance','vesicle_recycling']]
    ]
    const top=this.top=muscle?9:4.15
    const radius=this.radius=muscle?6.25:5.45
    const pre=muscle?'motor_nerve_terminal':'presynaptic_terminal'
    this.terminal=mat(0xe4a451,{roughness:.48,emissive:0xff9d23,emissiveIntensity:0})
    this.target=mat(muscle?0xd9746c:0x5886b3,{roughness:.4,emissive:muscle?0xff5845:0x4ab6f8,emissiveIntensity:0})
    // The bouton is opened on the camera side. Its floor has an actual
    // opening at the release site so the messenger can leave the vesicle.
    surface(this.root,this.terminal,42,37,(u,v)=>{
      const theta=u*Math.PI
      const w=1.02+.085*Math.sin(Math.PI*v)-.74*ease((v-.36)/.64)
      return [39*w*Math.cos(theta),19*w*Math.sin(theta)-5,top+37*v]
    },pre)
    for(const k of [-1,1]){
      surface(this.root,this.terminal,48,13,(u,v)=>{
        const x=k*(2.25+37.53*u),y=-5+v*19.38*Math.sqrt(Math.max(0,1-(x/39.78)**2))
        return [x,y,top+.06*Math.sin(x*.31)*Math.sin(y)]
      },'active_zone')
      stroke(this.root,0xedbe73,Array.from({length:15},(_,i)=>{
        const x=k*(2.25+i*2.68)
        return [x,-5,top]
      }),.57,'active_zone')
    }
    for(const j of [-1,1])surface(this.root,this.terminal,16,5,(u,v)=>{
      const x=4.5*(u-.5),dy=Math.sqrt(Math.max(0,2.25**2-x*x))
      return [x,j*dy*(1-v)+(j===-1?-5:14.36)*v,top]
    },'active_zone')
    const floor=x=>{
      if(!muscle)return -top-.7*Math.cos(x*.113)
      const dist=Math.cos(x*Math.PI/12)
      return -top-14*(1-dist*dist)**7-.24*Math.sin(x*.7)
    }
    this.floor=floor
    surface(this.root,this.target,262,18,(u,v)=>{
      const x=94*(u-.5),y=-6+v*22
      return [x,y,floor(x)-.009*y*y]
    },membrane)
    surface(this.root,mat(muscle?0xaf4b55:0x395e88,{roughness:.76}),262,4,(u,v)=>{
      const x=94*(u-.5)
      const z=floor(x)-.009*16*16
      return [x,16,z+(-top-23-z)*v]
    },membrane)
    stroke(this.root,this.target,Array.from({length:211},(_,k)=>{
      const x=94*(k/210-.5)
      return [x,-6,floor(x)-.33]
    }),.63,membrane)
    const side=mat(muscle?0xae565a:0x41678c)
    for(const sign of [-1,1])surface(this.root,side,18,3,(u,v)=>{
      const x=sign*47,y=u*22-6,z=floor(x)-.009*y*y
      return [x,y,z+(-top-23-z)*v]
    },membrane)
    surface(this.root,side,4,4,(u,v)=>[94*(u-.5),v*22-6,-top-23],membrane)
    if(muscle){
      for(let i=0;i<3;i++)stroke(this.root,0x964049,Array.from({length:15},(_,j)=>[(j-7)*6.7,1+i*3,-top-16-i*2.35+.32*Math.sin(i+j)]),.63,'sarcolemma')
    }else{
      for(let i=0;i<4;i++)stroke(this.root,0x4777a3,Array.from({length:10},(_,k)=>[(k-4.5)*10,6-.75*i,-10-3*i+Math.sin(k+i)]),.37,membrane)
    }
    const mito=bead(this.root,0xa05e40,[8,3.55,3.83],[-12,3,top+25],pre)
    mito.rotation.y=-.19
    for(let i=0;i<5;i++){
      const x=-17+i*2.22
      stroke(this.root,0xe29d72,[[x,.6,top+23],[x+.72,-.44,top+24.9],[x+.51,-.22,top+26.2],[x+1.54,.12,top+27]],.3,pre)
    }
    this.caPores=[-8.6,8.6].map(x=>pore(this.root,'presynaptic_calcium_channel',0x5cae74,x,0,top,.88,4))
    this.receptors=[-24,-12,0,12,24].map(x=>pore(this.root,muscle?'nicotinic_receptor':membrane,violet,x,0,floor(x),.87,5))
    this.coat=mat(0xf7cb63,{transparent:true,opacity:.38,depthWrite:false,roughness:.21})
    const cargo=cloud(this.root,orange,100,'synaptic_vesicle',.25)
    for(const [x,y,z] of [[-27,1,7],[27,1,7],[12,3,19],[-14,1,9],[0,2,28],[14,2,7]]){
      bead(this.root,this.coat,[radius,radius,radius],[x,y,z+top],'synaptic_vesicle')
      for(let i=0;i<12;i++){
        const a=i*2.399
        cargo.add(x+Math.cos(a)*radius*.56,y+Math.sin(a)*radius*.56,z+top+radius*.51*Math.sin(1.38*a),.63)
      }
    }
    cargo.finish()
    this.stored=bead(this.root,this.coat,[radius,radius,radius],[0,0,top+radius],'synaptic_vesicle')
    this.fusion=surface(this.root,mat(0xf8c878,{transparent:true,opacity:.54,depthWrite:false}),28,34,(u,v)=>{
      const a=v*TAU
      const q=.6+u*(Math.PI-.6)
      const r=radius*Math.sin(q)
      return [r*Math.cos(a),r*Math.sin(a),radius*(Math.cos(.6)-Math.cos(q))]
    },'vesicle_fusion')
    this.fusion.position.z=top
    this.closure=bead(this.root,this.terminal,[2.45,3,.54],[0,0,top],'active_zone')
    this.gases=new T.Group()
    this.root.add(this.gases)
    this.ca=cloud(this.gases,green,28,'presynaptic_calcium_channel',.59,2)
    this.neuro=cloud(this.gases,orange,32,transmitter,.64,2)
    this.na=cloud(this.gases,blue,32,response,.42,2)
    this.k=cloud(this.gases,0xe49751,12,response,.34,2)
    this.flash=bead(this.root,mat(0xf9ee92,{transparent:true,opacity:.27,depthWrite:false,emissive:0xffcc66,emissiveIntensity:1}),[1,2,2],[0,0,-top-5],response)
  }
  pose(close=false){
    return {az:close?-5:-9,el:close?5:12,c:[0,0,close?3:7],w:close?47:116,h:close?this.top*2+32:this.muscle?91:82,zoom:1}
  }
  update(u){
    const t=this.top,r=this.radius
    const calcium=ease((u-.12)/.053)*(1-ease((u-.31)/.089))
    const fuse=ease((u-.267)/.094)
    const close=ease((u-.68)/.17)
    const receive=ease((u-.489)/.127)*(1-ease((u-.734)/.135))
    this.terminal.emissiveIntensity=.33*gaussian((u-.136)/.09)
    this.target.emissiveIntensity=.4*receive
    this.caPores.forEach(p=>p(calcium))
    this.receptors.forEach((p,i)=>p(receive*(i===0||i===4?.12:1)))
    this.stored.position.z=t+r+7.5*(1-ease(u/.259))
    this.stored.visible=fuse<.035
    this.fusion.visible=fuse>=.035&&close<1
    this.fusion.scale.z=Math.max(.001,(1-.14*fuse)*(1-close))
    this.closure.visible=fuse<.52||close>.78
    this.gases.visible=!this.alternate
    if(!this.alternate){
      const {ca,neuro,na,k}=this
      ca.mesh.count=neuro.mesh.count=na.mesh.count=k.mesh.count=0
      for(let i=0;i<26;i++){
        const sign=i%2?1:-1
        const rise=unit((u-.145-i*.0038)/.168)
        const y=(1-rise)*Math.sin(i*2.88)+.38*Math.cos(23*u+i)
        const a=unit(rise*1.77)
        const x=sign*(8.6+(1-a)*Math.sin(i)*2.4-5*ease((rise-.58)/.44))
        const size=.53*(1-ease((u-.41)/.16))
        ca.add(x,y,t-3.1+(7+i%4)*rise,size)
      }
      for(let i=0;i<27;i++){
        const h=unit((u-.344-i*.00208)/.168)
        const a=ease(h/.32),b=ease((h-.32)/.68)
        const start=i*2.39996
        const target=(i%3-1)*12
        const shift=ease((u-.68-.002*i)/.184)
        const x0=Math.cos(start)*r*.58
        const x=x0*(1-a)+b*(target+1.38*Math.sin(i))+.54*Math.sin(i+38*h)+4*Math.cos(i*2)*shift
        const y=Math.sin(start)*(1-a)*r*.56+b*Math.cos(i)*.83
        const z0=this.stored.position.z-t+Math.sin(i*2.11)*r*.48
        const z=t+z0*(1-a)+(this.floor(target)-t+3.46)*b+.28*Math.sin(i*2.7+u*31)
        neuro.add(x,y,z,.73*(1-shift))
      }
      for(let i=0;i<27;i++){
        const x=(i%3-1)*12
        const h=unit((u-.565-i*.0046)/.129)
        if(h>0&&h<1){
          na.add(x+.39*Math.sin(i),0,this.floor(x)+4.2-15*h,.54*Math.sin(Math.PI*h))
          if(i%3===0)k.add(x+.59,.19,this.floor(x)-6+10.2*h,.47*Math.sin(Math.PI*h))
        }
      }
      for(const set of [ca,neuro,na,k])set.finish()
    }
    const activated=unit((u-.553)/.335)
    this.flash.scale.set(1+47*activated,2.4,1.3+3.7*activated)
    this.flash.material.opacity=.34*Math.sin(Math.PI*activated)
    this.labels=[label('synaptic_vesicle',[0,-1,this.stored.position.z],-1,'Пузырёк'),
      label('presynaptic_calcium_channel',[8.6,-1,t],1,'Канал Ca²⁺'),
      label(this.muscle?'nicotinic_receptor':'postsynaptic_membrane',[-12,-1,this.floor(-12)+1.4],-1,this.muscle?'Рецептор АХ':'Рецептор'),
      label(this.muscle?'junctional_cleft':'synaptic_cleft',[23,-1,0],1,'Щель')]
    if(close>.08)this.labels.shift()
  }
}

export function model(view,stage){
  if(view==='fascicle')return new Fascicle(stage)
  return view==='axon'?new Fibre(stage):new Synapse(stage,view==='junction')
}
