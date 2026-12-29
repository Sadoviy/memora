import * as T from './three.mjs'
import {DetailScene,mat,cloud,label,stroke,TAU} from './micro-geometry.mjs'
import {circle,consolidate,wrapped,shape,exterior,tissue} from './micro-tissue.mjs'
import {cellsGeometry} from './cells.mjs'
import {Batch} from './sarcomere.mjs'
import {Liquid} from './micro-fluid.mjs'

// A(x,t) / A0 = 1 + e*f(t - x/c). For each stream tube the primitive of f
// gives a material volume coordinate. Its time derivative is minus the local
// flux and its spatial derivative is the positive cross-sectional area.
// Distance, wave speed and cell size have been rescaled for teaching.
const R=15,c=416,e=.105,mean=35/128
const peak=t=>(.5+.5*Math.cos(TAU*t))**4
const integral=t=>mean*t+(56*Math.sin(t*TAU)+14*Math.sin(2*t*TAU)+(8/3)*Math.sin(3*t*TAU)+.25*Math.sin(4*t*TAU))/(128*TAU)
const wave=t=>.886*peak(t-.389)+.114*peak(t-.66)
const primitive=t=>.886*integral(t-.389)+.114*integral(t-.66)
const lift=(t,x)=>e*wave(t-x/c)
const volume=(t,x,v)=>x-v*t-c*e*primitive(t-x/c)
const radius=(t,x)=>R*Math.sqrt(1+lift(t,x))
export function aortaX(t,m,v){
  let x=m+(v+mean*e*c)*t
  for(let i=0;i<3;i++)x-=(volume(t,x,v)-m)/(1+lift(t,x))
  return x
}
const frac=x=>x-Math.floor(x)
export const lanes=[]
for(let j=0;j<20;j++){
  const a=j<1?0:j<7?.34:.692
  const angle=j<7?TAU*j/6:TAU*j/13+.229
  const v=18.4-21.7*a*a
  const amount=v+mean*e*c,phase=frac(j*.41421356+.031)
  for(let i=-16;i<=11;i++){
    lanes.push({a,angle,v,j,m:amount*(i+phase)/3})
  }
}

export class Artery extends DetailScene{
  constructor(stage){
    super(stage)
    this.seconds=11.6
    this.title='Пульсовая волна'
    this.caption='Эластическая артерия'
    this.toggle='Наружный слой'
    this.context='Учебный участок крупной эластической артерии. В покое диаметр просвета около 30 мм, стенка около 1,5 мм. Путь волны замедлен и амплитуда увеличена для наблюдения. Движение клеток рассчитано по изменению площади сечения. Число клеток и пластинок уменьшено, размер клеток увеличен. График отражает диаметр модели в центре участка.'
    this.chapters=[
      [0,'Три оболочки','Эндотелий выстилает просвет, эластические пластинки лежат в средней оболочке. Снаружи видна соединительная ткань с мелкими сосудами.',['tunica_intima','tunica_media','tunica_adventitia']],
      [.079,'Расширение после выброса','Волна растяжения распространяется от сердца вдоль артериальной стенки. Эритроциты за то же время продвигаются на меньшее расстояние.',['elastic_artery','erythrocyte']],
      [.165,'Прохождение волны','Золотистый ободок отмечает максимум расширения. Сравните его положение с движением красных клеток.',['elastic_artery','tunica_media']],
      [.31,'Упругая отдача','По мере снижения давления эластические пластинки возвращаются к исходному положению. Кровь продолжает двигаться вперёд.',['elastic_artery']],
      [.503,'Следующий цикл','Волна проходит участок ещё раз. Приблизьте модель, чтобы рассмотреть отдельные слои стенки.',['tunica_adventitia','tunica_intima']],
      [.705,'Пульсация и тонус','У аорты выражена упругая отдача. В мелких артериях и артериолах изменение тонуса гладких мышц регулирует приток крови к тканям.',['muscular_artery','internal_elastic_lamina','arteriole']]
    ]
    this.plot={name:'Диаметр просвета',unit:'мм',lo:29.9,hi:31.6,precision:1,path:u=>2*radius(u*2,0)}
    const wall=new T.Group(),outside=this.outside=new T.Group()
    this.root.add(wall,outside)
    const lining=tissue(0xb96155,'lining',{roughness:.36})
    const elastic=tissue(0xedb383,'silk')
    const muscle=tissue(0xa84643,'muscle')
    wrapped(wall,lining,'tunica_intima',-50,50,()=>R,.183,1.764,1.792)
    // A few representative lamellae. Alternate their cut lines to keep the
    // elastic sheets legible from an oblique angle.
    for(let i=0;i<4;i++){
      const start=-49.6+i*.46,end=46-i*1.41
      const startR=R+.183+i*.252
      const arc=1.792+.082*i
      wrapped(wall,elastic,'tunica_media',start,end,()=>startR,.049,arc,arc+.017,35,48)
      wrapped(wall,muscle,'tunica_media',start+.14,end-.56,()=>startR+.049,.203,arc+.017,arc+.082,45,46)
    }
    const strand=mat(0xcd7662)
    for(let j=0;j<37;j++){
      const x=-47.7+j*2.35
      stroke(wall,strand,Array.from({length:18},(_,i)=>circle(x+.68*Math.sin(i*.22),16.145,(i/17-.5)*4.19)),.075,'tunica_media')
    }
    wrapped(outside,tissue(0xb37665),'tunica_adventitia',-47.6,36,()=>16.191,.309,2.12,2.25)
    exterior(outside,-47.47,35.9,()=>16.51,2.25,'tunica_adventitia')
    this.morphs=[wall,outside].map(group=>{
      consolidate(group)
      return shape(group,(x,y,z,t)=>{
        const h=Math.sqrt(1+R*R*(lift(t,x)-lift(0,x))/(y*y+z*z))
        return [x,y*h,z*h]
      },14)
    })
    this.stream=new Batch(this.root,cellsGeometry(18,13),0xe72d26,lanes.length,.065)
    this.stream.mesh.material.roughness=.28
    this.stream.mesh.userData.topic='erythrocyte'
    this.liquid=new Liquid(stage,this.root,50,3600)
    this.style=0
    const light=mat(0xffbf55,{transparent:true,opacity:.81,emissive:0xffad59,emissiveIntensity:1.04,depthWrite:false})
    this.crest=stroke(this.root,light,Array.from({length:65},(_,j)=>circle(0,1.005,(j/64-.5)*4.44)),.009,'elastic_artery')
    this.crest.renderOrder=4
  }
  pose(close=false){return {az:close?-37:-22,el:close?13:14,c:close?[-43,0,9]:[0,0,0],w:close?32:124,h:close?24:60,zoom:1}}
  update(u){
    const t=2*u
    this.outside.visible=!this.alternate
    for(const deform of this.morphs)deform(frac(t))
    const blood=this.stream,lines=this.liquid
    blood.mesh.visible=this.style!==1
    blood.mesh.count=0
    for(const lane of lanes){
      const x=aortaX(t,lane.m,lane.v)
      if(Math.abs(x)>50)continue
      const r=radius(t,x),a=lane.angle+.0071*x+.027*Math.sin(lane.j+x*.195)
      const y=lane.a*r*Math.cos(a),z=lane.a*r*Math.sin(a)
      const m=blood.move
      const fade=Math.min(1,(50-Math.abs(x))*.66)
      const size=(1.34+.26*Math.cos(lane.j+x*.124))*fade*(this.style===0?.81:1)
      m.position.set(x,y,z)
      m.rotation.set(a+x*.096,.49+.67*Math.sin(.126*x+a),a+.196*x)
      m.scale.setScalar(size)
      blood.place()
    }
    blood.finish()
    if(lines.begin(this.style,x=>[radius(t,x),radius(t,x)])){
      for(let j=0;j<96;j++){
        const q=.949*Math.sqrt(frac(j*.75487766+.062)),a=TAU*frac(j*.56984029)
        const speed=18.4-17.7*q*q,amount=speed+mean*e*c
        const phase=frac(j*.61803398875)
        for(let i=-9;i<=7;i++){
          const mass=(i+phase)*amount
          for(let sub=0;sub<5;sub++){
            const m=mass+sub*amount/5
            const x=aortaX(t,m,speed)
            if(Math.abs(x)>50)continue
            const variation=frac(j*.237+sub*.597+.001*x+3.1)
            const turn=t-.068-.068*variation
            const X=aortaX(turn,m,speed)
            const angle=a+.011*x+.14*Math.sin(x*.071+a)+.09*(sub-2)
            const past=a+.011*X+.14*Math.sin(X*.071+a)+.09*(sub-2)
            const r=q*radius(t,x),R=q*radius(turn,X)
            lines.add(x,r*Math.cos(angle),r*Math.sin(angle),X,R*Math.cos(past),R*Math.sin(past),variation)
          }
        }
      }
      lines.end()
    }
    const crest=c*(frac(t)-.389)
    this.crest.visible=Math.abs(crest)<47
    this.crest.position.x=crest
    this.crest.material.opacity=.71*Math.max(0,Math.min(1,(47-Math.abs(crest))/6))
    this.crest.scale.setScalar(radius(t,crest)+1.62)
    this.labels=[label('tunica_intima',[34,-2,-radius(t,34)],1,'Внутренняя'),label('tunica_media',[35,-5.6,14.4],1,'Средняя')]
    if(!this.alternate)this.labels.push(label('tunica_adventitia',[-32,-8,14.34],-1,'Наружная'))
  }
}
