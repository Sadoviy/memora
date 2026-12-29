import * as T from './three.mjs'
import {mat,attach,cloud,label,DetailScene,TAU,ease,unit} from './micro-geometry.mjs'
import {exchangeWall} from './exchange-wall.mjs'
import {Liquid} from './micro-fluid.mjs'
import {Vein} from './vein.mjs'
import {Artery} from './artery.mjs'
export {Fork,forkData} from './fork-flow.mjs'
export {Bed,bedData} from './bed.mjs'
export const overview={
  fork:'Брюшная аорта и обе общие подвздошные артерии. Один пульс в объёмной модели просвета.',
  bed:'От артериолы к венуле. Проследите за эритроцитом в капиллярах мышцы в покое и при работе.',
  vessel:'Эритроциты, тромбоциты и нейтрофил в артериоле и посткапиллярной венуле.',
  vein:'Сокращение мышц голени и работа двух венозных клапанов.',
  artery:'Пульсовая волна, эластические пластинки и упругая отдача стенки.',
  systemic:'Прохождение эритроцита через узкий капилляр. Отдача кислорода.',
  alveolar:'Обмен газами через стенку альвеолы и эндотелий капилляра.'
}
const high=new T.Color(0xef3029),low=new T.Color(0x9e163b)
const fract=x=>x-Math.floor(x)

export {Vessel,cellData} from './microvessel.mjs'
const radius=x=>3+3.6*ease((Math.abs(x)-11)/15)
function capillaryRoute(){
  // Equally spaced in cumulative volume, so that a narrower lumen has
  // a faster axial flow. The clock is deliberately slowed for study.
  const positions=new Float64Array(801)
  for(let i=1;i<positions.length;i++)positions[i]=positions[i-1]+radius(-40+i*.1-.05)**2
  return t=>{
    const goal=t*positions.at(-1)
    let lo=0,hi=positions.length-1
    while(hi-lo>1){
      const k=(hi+lo)>>1
      if(positions[k]<goal)lo=k
      else hi=k
    }
    return -40+.1*(lo+(goal-positions[lo])/(positions[hi]-positions[lo]))
  }
}
const transit=capillaryRoute()
const at=u=>-33+66*(u-Math.sin(TAU*u)*.062)
function exchange(u,lung){
  const x=at(u)
  return lung?ease((x+14)/14):1-ease((x+15)/30)
}

class Capillary extends DetailScene{
  constructor(stage,lung){
    super(stage)
    this.seconds=16
    this.follow=true
    this.lung=lung
    this.title=lung?'Обмен в лёгких':'Обмен в тканях'
    this.caption=lung?'Лёгкое':'Ткань'
    this.context='Срез отдельного обменного сосуда. Исходный диаметр клетки около 8 мкм, узкий участок около 6 мкм. Условное замедление и укрупнение молекул позволяют различить направление диффузии и изменение формы. Цветовая шкала показывает направление изменения оксигенации. '+(lung?'На схеме участки альвеолярной стенки показаны толще для удобства обзора.':'Окружающая ткань представлена группой клеток.')
    this.toggle='Молекулы'
    const cap=lung?'alveolar_capillary':'systemic_capillary'
    this.chapters=[
      [0,lung?'Из лёгочной артериолы':'Из артериолы',lung?'К лёгочным капиллярам поступает кровь с меньшим содержанием O₂.':'Артериальная кровь доставляет кислород. Большая часть O₂ связана с гемоглобином эритроцитов.',['microvascular_bed',cap,'hemoglobin']],
      [.245,'Изменение формы','Эритроцит изгибается в узкой части просвета. Между его мембраной и эндотелием остаётся тонкий слой плазмы.',['capillary_lumen','erythrocyte_deformation']],
      [.35,lung?'Кислород из альвеолы':'Отдача кислорода',lung?'Молекулы O₂ пересекают альвеолярный эпителий и эндотелий, растворяются в плазме и связываются с гемоглобином.':'O₂ отделяется от гемоглобина и по градиенту парциального давления переходит через эндотелий в ткань.',[lung?'air_blood_barrier':'systemic_gas_exchange','hemoglobin']],
      [.51,lung?'Выведение углекислого газа':'Углекислый газ из ткани',lung?'Одновременно CO₂ диффундирует из крови в альвеолу. В выдохе он покинет лёгкие.':'Одновременно CO₂ поступает из клеток в кровь. Большая часть переносится в форме гидрокарбоната.',[lung?'pulmonary_gas_exchange':'systemic_gas_exchange','bicarbonate_transport']],
      [.71,'Восстановление формы','При выходе в более широкий участок эритроцит постепенно восстанавливает форму. Клетки крови остаются в просвете.',['erythrocyte_deformation','erythrocyte']],
      [.86,lung?'К лёгочным венам':'К венулам',lung?'Кровь с более высоким содержанием кислорода течёт к левому предсердию.':'Кровь покидает обменную сеть и движется к более крупным венам. У разных органов пути оттока различаются.',[lung?'pulmonary_transit_time':'postcapillary_venule','capillary_blood_velocity']]
    ]
    if(lung){
      this.chapters[2][3].push('pneumocyte_one')
      this.chapters[3][3].push('pneumocyte_two')
    }
    this.context+=' На графике показан ход обмена за выбранный проход, а не процент насыщения гемоглобина кислородом.'
    this.plot={name:'Ход обмена O₂',lo:0,hi:100,unit:'%',path:u=>(lung?exchange(u,true):1-exchange(u,false))*100}
    exchangeWall(this.root,lung,radius,cap)
    this.liquid=new Liquid(stage,this.root,36,462)
    this.style=0
    this.discs=[]
    for(let i=-5;i<=5;i++){
      const geo=new T.SphereGeometry(1,32,28)
      const mesh=attach(this.root,geo,mat(0xcb2929,{roughness:.29}),'erythrocyte_deformation')
      mesh.frustumCulled=false
      this.discs.push({i,mesh,base:geo.attributes.position.array.slice()})
    }
    this.gases=new T.Group()
    this.root.add(this.gases)
    this.o2=cloud(this.gases,0x56eaff,24,lung?'pulmonary_gas_exchange':'systemic_gas_exchange',.53)
    this.co2=cloud(this.gases,0xffbd4c,24,'bicarbonate_transport',.42)
    this.carbon=cloud(this.gases,0xf4eee2,12,'bicarbonate_transport',.15)
    this.annotations=lung?'air_blood_barrier':'systemic_gas_exchange'
  }
  pose(close=false){
    if(close)return {c:[this.x||0,-.8,1.5],w:26,h:23,az:2,el:4,zoom:1}
    return {c:[0,0,this.lung?6:1],w:84,h:this.lung?45:44,az:-6,el:9,zoom:1}
  }
  update(u){
    const x=this.x=at(u)
    const gas=this.lung
    let l=0,h=1
    for(let i=0;i<17;i++){
      const k=(l+h)*.5
      if(transit(k)<x)l=k
      else h=k
    }
    const flow=this.liquid
    // The thin plasma annulus outside the compressed cells follows the
    // same axial volume coordinate. Slow the streamlines near the lining.
    if(flow.begin(this.style,x=>[radius(x)-.038,radius(x)-.038])){
      for(let j=0;j<21;j++){
        const seed=fract(j*.381966),rho=.931+.043*seed
        const speed=.83-.36*seed
        const angle=TAU*(j/21+.016*Math.sin(1.7*j))
        const Y=rho*Math.cos(angle),Z=rho*Math.sin(angle)
        for(let i=0;i<22;i++){
          const a=fract((l+h)*.5*speed+(i+seed)/22)
          if(a<.018)continue
          const x1=transit(a),x2=transit(a-.013*speed)
          const r=radius(x1),s=radius(x2),v=fract(3.1335*i+2.743*j)
          flow.add(x1,r*Y,r*Z,x2,s*Y,s*Z,v,this.style===1?.92:.43)
        }
      }
      flow.end()
    }
    for(const {mesh:m,base,i} of this.discs){
      const d=(l+h)*.5+i*.148
      m.visible=d>=0&&d<=1&&(this.style!==1||!i)
      if(!m.visible)continue
      const x0=i?transit(d):x
      const path=gas?ease((x0+14)/14):1-ease((x0+15)/30)
      const r=Math.min(4,radius(Math.max(0,Math.abs(x0)-3.4))-.39)
      const shrink=1-r/4
      m.position.set(x0,0,0)
      m.scale.setScalar(unit((36-Math.abs(x0))/3.7))
      const tilt=(.86+.25*Math.sin(i*3.1+x0*.13))*ease((r-2.8)/1.2)
      m.rotation.set(.13*x0,.36*tilt,tilt)
      const geo=m.geometry,p=geo.attributes.position
      for(let j=0,k=0;j<p.count;j++,k+=3){
        const q=base[k],s=base[k+1],z=base[k+2],rad2=s*s+z*z
        const h=4*q*(.13+.64*rad2-.19*rad2*rad2)
        // The 1/r² factor preserves volume under radial compression.
        // Shift complete chords to bend the rim without losing that volume.
        p.setXYZ(j,h*16/(r*r)+shrink*6.2*(.53-rad2),r*s,r*z)
      }
      p.needsUpdate=true
      geo.computeVertexNormals()
      m.material.color.copy(low).lerp(high,path)
      m.material.emissive.copy(m.material.color)
      m.material.emissiveIntensity=i?.01:.22
    }
    this.gases.visible=!this.alternate
    if(!this.alternate){
      const {o2,co2,carbon}=this
      o2.mesh.count=co2.mesh.count=carbon.mesh.count=0
      for(let i=0;i<12;i++){
        const input=fract(u*4+i*.3247),side=gas?1:i%2?1:-1
        for(const oxygen of [true,false]){
          const a=oxygen?input:fract(input+.57)
          const b=gas===oxygen?1-a:a
          const atX=(i-5.5)*1.95+(oxygen?-.44:.94)+.41*Math.sin(i*7+a*8)
          const y=-1.24+.36*Math.cos(i*5+a*9)
          const z=side*(1.8+b*(gas?14:7)+.22*Math.sin(10*i+a*5))
          const t=i+u*12,r=unit(Math.min(a,1-a)*10)*.35
          const dx=Math.cos(t)*r*.86,dz=Math.sin(t)*r*.86
          if(oxygen){
            o2.add(atX+dx,y,z+dz,r);o2.add(atX-dx,y,z-dz,r)
          }else{
            carbon.add(atX,y,z,r)
            co2.add(atX+1.9*dx,y,z+1.9*dz,r);co2.add(atX-1.9*dx,y,z-1.9*dz,r)
          }
        }
      }
      for(const b of [o2,co2,carbon])b.finish()
    }
    this.labels=[label('erythrocyte',[x,-1.9,.26],x<0?-1:1,'Эритроцит')]
    if(!this.alternate){
      this.labels.push(label('hemoglobin',[-7,-1,7.15],-1,gas?'O₂ в кровь':'O₂ в ткань'))
      this.labels.push(label('bicarbonate_transport',[7,-1,gas?11.2:-6.55],1,gas?'CO₂ в альвеолу':'CO₂ в кровь'))
    }
    this.labels.push(label(this.annotations,[2,0,gas?4.1:12.3],1,gas?'Барьер':'Клетка ткани'))
    if(gas)this.labels.push(label('pneumocyte_two',[-17.24,5.3,7],-1,'Клетка II типа'))
  }
}

export function model(view,stage,scope){
  if(view==='artery')return new Artery(stage)
  if(view==='vein')return new Vein(stage)
  return new Capillary(stage,view==='alveolar')
}
