import * as T from './three.mjs'
import {DetailScene,vec,mat,label,bead,surface,cloud,ring,stroke,TAU,ease} from './micro-geometry.mjs'
import {tissue,consolidate,circle} from './micro-tissue.mjs'
import {Batch} from './sarcomere.mjs'
import {createCable} from './cable.mjs'
export {cableData} from './nerve-profile.mjs'

const DX=16,WIDTH=6*DX,MID=WIDTH*.5,N=769
const position=i=>-MID+DX*i
export const millimetres=i=>i*6.9/6
const fmt=(x,n)=>x.toFixed(n).replace('.',',').replace('-','−')
const inRange=(x,a,b)=>Math.max(a,Math.min(x,b))
const colorIn=0x5de6ff,colorOut=0xc491ff

// The two phase clocks show the fast front in detail and compress the long
// recovery. Sampling, chart, activation and the numeric clock share this map.
function schedule(s,bare){
  const t=[0,bare?2.36:.326,s.arrival(0),s.arrival(s.length),bare?18.98:.65,bare?20.2:1.10,bare?29:5.25,s.duration]
  const at=[0,.09,.16,.61,.74,.86,.955,1]
  return phaseClock(at,t)
}
export function phaseClock(at,t){
  return u=>{
    let i=1
    while(i<at.length-1&&u>at[i])i++
    return t[i-1]+(t[i]-t[i-1])*(u-at[i-1])/(at[i]-at[i-1])
  }
}

// The axoplasm is one uninterrupted surface. The sampler carries Vi, positive
// and negative longitudinal current, and the leading sodium current separately.
function activeMembrane(field,time){
  const m=mat(0x926349,{roughness:.36,metalness:.06})
  m.customProgramCacheKey=()=> 'membrane-cable'
  m.onBeforeCompile=shader=>{
    shader.uniforms.neuralField={value:field}
    shader.uniforms.travel=time
    shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n site=position;')
    shader.fragmentShader=`
    varying vec3 site;
    uniform sampler2D neuralField;
    uniform float travel;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float xi=clamp(site.x/96.+.5,0.,1.);
      vec4 f=texture2D(neuralField,vec2((xi*768.+.5)/769.,.5));
      float a=atan(site.z,site.y)/6.283185307+0.5;
      float curve=sin(site.x*.28+11.*a);
      float wave=sin(a*276.46+.33*curve+.29*sin(.8*site.x));
      float fine=(.07*wave+.038*sin(4.5*site.x+92.*a))*(1.-smoothstep(.012,.036,fwidth(a)));
      diffuseColor.rgb=mix(vec3(.094,.22,.232),vec3(.85,.289,.056),smoothstep(.034,.65,f.r))*(1.015+fine);
    `).replace('#include <opaque_fragment>',`
      float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);
      float dir=f.g>f.b?1.:-1.;
      float amp=max(f.g,f.b);
      float lane=a*12.+.084*curve;
      float row=abs(fract(lane+.5)-.5);
      float q=site.x*.257*dir-travel+row*.616+.42*sin(floor(lane+.5)*7.826);
      float chevron=(1.-smoothstep(.012,.065+min(.22,fwidth(q)),abs(fract(q+.5)-.5)))*(1.-smoothstep(.19,.36,row));
      chevron*=1.-smoothstep(.16,.68,fwidth(lane));
      outgoingLight+=vec3(.08,.38,.42)*fres;
      outgoingLight+=vec3(.67,.264,.039)*pow(f.r,2.4)+vec3(1.34,.923,.35)*f.a;
      outgoingLight+=vec3(.75,1.06,.68)*chevron*sqrt(amp)*.95;
      #include <opaque_fragment>
    `)
  }
  return m
}
const nodeDistance=x=>Math.abs(x-Math.round(x/DX)*DX)
const radius=x=>1.77+1.91*ease((nodeDistance(x)-.93)/3.08)

// The visible segment has six internodes. The gap, paranodal taper and fibre
// calibre are enlarged relative to length so that the local currents are legible.
function insulate(root){
  const g=new T.Group()
  root.add(g)
  const films=[tissue(0xc9a776,'silk'),tissue(0xffedbb,'silk'),tissue(0xccdcc3,'silk',{roughness:.34})]
  const collar=mat(0xe4b078),plait=mat(0xe1e6c6),incisure=mat(0xaa8f70)
  const nucleus=tissue(0x806076,'silk')
  for(let i=0;i<6;i++){
    const x0=position(i),x1=position(i+1)
    for(let k=0;k<6;k++){
      const coat=films[k===5?2:k%2]
      const extent=.92+.268*k
      const pt=(u,v,t)=>{
        const x=x0+extent+(x1-x0-extent*2)*u
        const d=Math.min(u,1-u)*(x1-x0-extent*2)
        const r=radius(x)+.086+.315*(k+t)-(.25*k+.049)*Math.exp(-1.9*d)
        const arc=2.525-.107*(k+t)-.124*Math.cos(x*.28+i)
        return circle(x,r,arc*(2*v-1))
      }
      surface(g,coat,36,48,(u,v)=>pt(u,v,1),'myelin_sheath')
      if(!k)surface(g,coat,36,48,(u,v)=>pt(u,1-v,0),'periaxonal_space')
      for(const s of [0,1]){
        surface(g,coat,36,2,(u,t)=>pt(u,s,t),'myelin_sheath')
        surface(g,collar,48,3,(v,t)=>pt(s,v,t),'paranode')
        stroke(g,plait,Array.from({length:28},(_,j)=>pt(s,j/27,.6)),.081,'paranode')
      }
    }
    const a=1.35+.28*Math.sin(i*1.52)
    const core=bead(g,nucleus,[2.32,.68,.52],circle(x0+7.13,5.63,a),'schwann_cell')
    core.rotation.x=a-Math.PI/2
    for(const a0 of [.16,-.32,-1.45]){
      const points=Array.from({length:20},(_,j)=>{
        const x=x0+3.51+9*j/19
        return circle(x,radius(x)+1.998,a0+.032*Math.sin(x*1.2+i))
      })
      stroke(g,plait,points,.039,'schwann_cell')
    }
    for(let j=0;j<2;j++){
      const points=Array.from({length:25},(_,q)=>circle(x1-5.22-.55*Math.sin(q/24*2.7)+.153*j,5.665,1.97-3.71*q/24))
      stroke(g,incisure,points,.037,'myelin_incisure')
    }
  }
  consolidate(g)
  return g
}

// Channel pores stay embedded in the axolemma. Each local arrow runs only
// across that membrane, with its size driven by the current at its own x.
function pores(root,solution,bare){
  const sites=[],xCount=bare?97:7,n=bare?4:8
  const tracks=[]
  for(const [direction,tone,key] of [[-1,colorIn,'sodium_channel'],[1,colorOut,'potassium_current']]){
    const count=xCount*n
    const gate=new Batch(root,new T.CylinderGeometry(.8,1,1,10),direction<0?0x207688:0x735596,count)
    const rim=new Batch(root,new T.TorusGeometry(1,.26,6,14),direction<0?0x6ab5bf:0xc9afd9,count)
    const shaft=new Batch(root,new T.CylinderGeometry(1,1,1,8),tone,count,.56)
    const tip=new Batch(root,new T.ConeGeometry(1,1,12),tone,count,.79)
    const ions=cloud(root,tone,count,key,.62)
    for(const m of [gate,rim,shaft,tip])m.mesh.userData.topic=key
    for(let i=0;i<xCount;i++){
      const x=-MID+i*WIDTH/(xCount-1),r=bare?2.68:radius(x)
      const station=sites[i]??={x:x,r,mm:solution.length*i/(xCount-1),sample:{}}
      for(let j=0;j<n;j++){
        const a=TAU*(j+(direction>0?.5:0))/n+(bare?i*.569:.051*i)
        const at=x+(bare?.106:.244)*direction
        const size=bare?.189:.226
        const [p,q,h]=circle(at,r+.21,a)
        gate.rod(...circle(at,r-.116,a),p,q,h,size)
        rim.move.position.set(p,q,h)
        rim.move.rotation.set(a-Math.PI/2,0,0)
        rim.move.scale.setScalar(size*.87)
        rim.place()
        tracks.push({station,direction,a,at,shaft,tip,ions,j})
      }
    }
    gate.finish();rim.finish()
  }
  return (time,u)=>{
    for(const s of sites)solution.sample(s.mm,time,s.sample)
    let previous
    for(const t of tracks){
      if(previous===t.shaft)continue
      previous=t.shaft
      t.shaft.mesh.count=t.tip.mesh.count=t.ions.mesh.count=0
    }
    for(const {station:s,direction:d,a,at,shaft,tip,ions,j} of tracks){
      const f=d<0?s.sample.sodium:s.sample.potassium
      if(f<.012)continue
      const r=s.r,z=Math.sqrt(f),extent=(bare?3.9:4.7)*z
      const start=d===1?r+.18:r+.46+extent
      const end=d===1?r+.39+extent:r+.11
      const neck=end-d*.73*z
      const w=(bare?.148:.18)*z
      shaft.rod(...circle(at,start,a),...circle(at,neck,a),w)
      tip.rod(...circle(at,neck,a),...circle(at,end,a),w*2.41)
      const travel=(u*19+j*.481)%1
      ions.add(...circle(at,start+(end-start)*travel,a),.23*z)
    }
    for(const t of tracks){
      if(previous===t.shaft)continue
      previous=t.shaft
      t.shaft.finish();t.tip.finish();t.ions.finish()
    }
  }
}
export class Cable extends DetailScene{
  constructor(stage,data,mode='myelin',probe=3){
    super(stage)
    this.bare=mode==='bare'
    const bare=this.bare,s=this.solution=createCable(data,mode)
    this.seconds=18
    this.clock=schedule(s,bare)
    this.title=bare?'С-волокно · 0,8 мкм':'Волокно с миелином · 10 мкм'
    this.context=(bare?'Модель безмиелинового чувствительного аксона по Sundt, Gamper и Jaffe.':'Двухкабельная модель двигательного аксона по McIntyre, Richardson и Grill.')+
      ' В обоих примерах длина участка 6,9 мм, температура 37 °C. Различаются диаметр волокон, ёмкость и свойства каналов. Сравнение не измеряет изолированное влияние миелина. На модели увеличены поперечник и ширина узлов, показана часть каналов. Шкала времени неравномерная. Напряжение на графике относится к мембране в точке измерения. Цвет внутри волокна кодирует потенциал аксоплазмы относительно наружной среды. Стрелки показывают изменение тока по отношению к покою. Для натрия и калия использованы разные шкалы.'
    this.speed=fmt(s.speed,bare?2:1)+' м/с'
    this.delay=fmt(s.arrival(s.length)-s.arrival(0),bare?2:3)+' мс'
    this.chapters=[
      [0,'Волна подходит к участку','Выберите датчик на волокне. Тонкое кольцо отмечает место измерения. На этом отрезке нет электрода, волна приходит с предыдущего участка.',['resting_potential','cable_equation','membrane_potential']],
      [.125,'Локальный ток','Ток вдоль аксона заряжает мембрану впереди фронта. Насечки на поверхности показывают его направление.',['axial_resistivity','specific_membrane_capacitance','membrane_time_constant']],
      [.16,'Вход натрия','Голубые стрелки направлены к мембране. Первый датчик пересекает отметку −40 мВ. По ней сравниваем время прихода волны.',['sodium_channel','depolarization','threshold']],
      [.315,bare?'Непрерывное проведение':'От узла к узлу',bare?'В тонком аксоне каналы работают последовательно по всей длине мембраны. За волной возбуждения нарастают выходящие токи.':'Местный ток продолжается под миелином, а натриевые каналы в следующем узле открываются заново. Возбуждение соседних узлов перекрывается.',bare?['unmyelinated_c_fiber','discretized_compartment']:['double_cable','periaxonal_space','ranvier_node','saltatory_conduction']],
      [.61,'Фронт прошёл 6,9 мм','Между первым и последним датчиками прошло '+this.delay+'. Расчётная скорость '+this.speed+'. На экране скорость воспроизведения меняется.',['conduction_velocity_estimate','cable_length_constant']],
      [.738,'Калий и спад потенциала','Фиолетовые стрелки показывают выходящий калиевый ток. Натриевые каналы инактивируются и постепенно возвращаются в доступное состояние.',['potassium_current','repolarization','gating_variables','reversal_potential']],
      [.86,'Восстановление','После прохождения импульса напряжение на мембране постепенно возвращается к исходному уровню. Этот отрезок времени воспроизводится ускоренно.',['afterpotential','refractory_period','action_potential_recovery']]
    ]
    const pixels=this.pixels=new Uint8Array(N*4)
    const field=this.field=new T.DataTexture(pixels,N,1,T.RGBAFormat,T.UnsignedByteType)
    field.minFilter=field.magFilter=T.LinearFilter
    const time=this.travel={value:0}
    const axon=activeMembrane(field,time)
    const r=bare?()=>2.68:radius
    const end=MID+1.7
    surface(this.root,axon,512,54,(u,v)=>{
      const x=(u*2-1)*end
      return circle(x,r(x),TAU*v)
    },'axolemma')
    for(const sign of [-1,1])surface(this.root,axon,54,1,(v,t)=>circle(sign*end,t*r(end),sign*TAU*v),'axon')
    if(!bare)this.sheath=insulate(this.root)
    this.currents=pores(this.root,s,bare)
    const ink=mat(0xfafbdc,{emissive:0xffe6a3,emissiveIntensity:.59})
    this.pointer=ring(this.root,ink,bare?4.3:3.58,.116,[0,0,0],'membrane_potential')
    this.meters=[]
    for(let i=0;i<7;i++){
      const light=mat(0x77f4ff,{emissive:0xffbd3d,emissiveIntensity:.8,depthWrite:false,transparent:true,opacity:.08})
      const b=bead(this.root,light,[1.55,3.54,3.54],[position(i),0,0],'probe:'+i)
      this.meters.push(b)
    }
    this.measure(probe)
  }
  measure(i){
    this.probe=i
    this.mm=millimetres(i)
    this.pointer.position.x=position(i)
    const s=this.solution
    this.plot={name:'Мембрана · '+fmt(this.mm,2)+' мм',lo:Math.floor(s.min.V/10)*10,hi:Math.ceil(s.max.V/10)*10,
      unit:'мВ',precision:1,path:u=>s.sample(this.mm,this.clock(u)).V}
  }
  pose(close=false){
    return {az:close?-17:8,el:close?14:10,c:[close?position(this.probe):0,0,0],w:close?27:114,h:close?24:43,zoom:1}
  }
  pick(x,y){
    const key=super.pick(x,y)
    if(!key)return
    if(key.startsWith('probe:'))return key
    let nearest,dist=Infinity
    for(let i=0;i<7;i++){
      const p=vec(position(i),0,0).applyMatrix4(this.root.matrixWorld)
      const at=this.stage.projected(p.toArray())
      const d=Math.hypot(x-at.x,y-at.y)
      if(d<dist){dist=d;nearest=i}
    }
    return dist<Math.max(14,this.stage.scale*3.6)?'probe:'+nearest:key
  }
  update(u){
    const s=this.solution,t=this.time=this.clock(u),q={}
    this.travel.value=16*u
    for(let i=0;i<N;i++){
      s.sample(s.length*i/(N-1),t,q)
      this.pixels[4*i]=Math.round(q.core*255)
      this.pixels[4*i+1]=Math.round(inRange(q.axial/s.max.axial,0,1)*255)
      this.pixels[4*i+2]=Math.round(inRange(q.axial/s.min.axial,0,1)*255)
      this.pixels[4*i+3]=Math.round(q.sodium*255)
    }
    this.field.needsUpdate=true
    for(const [i,b] of this.meters.entries()){
      s.sample(millimetres(i),t,q)
      b.material.opacity=q.sodium*.39+q.voltage*.076
      b.scale.set(1.19+q.sodium*.65,3.25+q.sodium*1.24,3.25+q.sodium*1.24)
    }
    this.currents(t,u)
    const here=this.here=s.sample(this.mm,t)
    this.caption=fmt(here.V,1)+' мВ · '+this.speed
    const x=position(this.probe)
    this.labels=[
      label('membrane_potential',[x,0,this.bare?4.3:3.58],x>0?-1:1,'№ '+(this.probe+1)+' · '+fmt(here.V,1)+' мВ'),
      this.bare?label('unmyelinated_c_fiber',[-33,-2,-1.96],-1,'C-волокно'):label('myelin_sheath',[-26,-1,-5.24],-1,'Миелин'),
      label('axolemma',[33,-1.08,-1.52],1,'Мембрана')
    ]
  }
  dispose(){
    this.field.dispose()
    super.dispose()
  }
}
