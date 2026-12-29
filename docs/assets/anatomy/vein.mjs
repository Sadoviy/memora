import * as T from './three.mjs'
import {DetailScene,vec,mat,label,stroke,surface,cloud,TAU} from './micro-geometry.mjs'
import {tissue,shape,consolidate,wrapped,exterior} from './micro-tissue.mjs'
import {aValve,bValve,half,radius,squeeze,diameters,cusp,pump,packets,transport,reservoir} from './venous-pump.mjs'
import {cellsGeometry} from './cells.mjs'
import {Batch} from './sarcomere.mjs'
import {Liquid} from './micro-fluid.mjs'

const valveKey='venous_valve'
function valve(root,x){
  const film=tissue(0xf5c4a0,'silk',{roughness:.296,transparent:true,opacity:.88,depthWrite:false})
  const lip=mat(0xffdfb3,{roughness:.3})
  const folds=mat(0xc8917c,{transparent:true,opacity:.68,depthWrite:false})
  const deform=[]
  for(const sign of [-1,1]){
    // The anterior slice through the valve shows both moving pockets.
    const point=(u,v,k)=>cusp(x,sign,-.218+1.2179*v,u,k)
    const sheet=surface(root,film,24,44,(u,v)=>point(u,v,0),valveKey)
    sheet.renderOrder=3
    deform.push(shape(sheet,(_,y,z,k,j)=>point(Math.floor(j/45)/24,j%45/44,k)))
    // Round free margin with a tapered, radial supporting mesh.
    const edge=surface(root,lip,44,10,(p,t)=>point(1,p,0),valveKey)
    const rim=(p,t,k)=>{
      const [a,b,c]=point(1,p,k),r=.091
      return [a+r*Math.cos(t*TAU),b,c+sign*r*(1+Math.sin(t*TAU))]
    }
    const pos=edge.geometry.attributes.position
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,...rim(Math.floor(i/11)/44,i%11/10,0))
    edge.geometry.computeVertexNormals()
    deform.push(shape(edge,(_,y,z,k,i)=>rim(Math.floor(i/11)/44,i%11/10,k)))
    for(let j=0;j<9;j++){
      const v=.034+.11*j
      const fiber=(u,t,k)=>{
        const [a,b,c]=point(u,v+t*.009,k)
        return [a,b,c+sign*.026]
      }
      const strip=surface(root,folds,16,1,(u,t)=>fiber(u,t,0),valveKey)
      strip.renderOrder=4
      deform.push(shape(strip,(_,y,z,k,i)=>fiber(Math.floor(i/2)/16,i%2,k)))
    }
  }
  return value=>{for(const move of deform)move(value)}
}

function calf(root){
  const outer=tissue(0xa64138,'muscle'),cord=mat(0xd87862),pale=mat(0xe4b194)
  for(const side of [-1,1]){
    const point=(u,v,t)=>{
      const x=-19+38*u
      const taper=Math.max(.005,Math.sin(Math.PI*u))**.61
      const angle=TAU*v
      return [x,1+6.6*taper*Math.cos(angle),side*(10.61+3.46*taper*(1+Math.sin(angle))+t)]
    }
    surface(root,outer,54,30,(u,v)=>point(u,v,0),'calf_muscle_pump')
    for(let j=0;j<16;j++){
      const s=.208+j*.032
      stroke(root,j%6?cord:pale,Array.from({length:25},(_,k)=>point(k/24,s+.029*Math.sin(.31*k),.023)),j%6?.097:.142,'calf_muscle_pump')
    }
  }
  consolidate(root)
  return shape(root,(x,y,z,k)=>{
    const inward=4.81*squeeze(x*.92)*k,side=Math.sign(z)
    return [x*(1-.038*k),1+(y-1)*(1+.11*k),z-side*inward*(1-.031*(Math.abs(z)-10.6))]
  })
}

export class Vein extends DetailScene{
  constructor(stage){
    super(stage)
    this.seconds=10
    this.title='Венозные клапаны голени'
    this.caption='Мышечная помпа'
    this.context='Учебный продольный разрез участка вены диаметром около 4 мм. Справа находится конец, обращённый к сердцу. Объём просвета интегрируется по сечениям, а положение увеличенных эритроцитов вычисляется из изменения объёма. Доля вытеснения выбрана для видимости. Завихрения в карманах показаны тонкими светлыми метками. Давления и индивидуальные скорости не вычисляются.'
    this.toggle='Мышцы'
    this.chapters=[
      [0,'Вена наполнена','Между двумя клапанами находится порция крови. Первый клапан расположен ближе к стопе, второй ближе к сердцу.',['limb_vein','venous_valve']],
      [.041,'Открытие верхнего клапана','Давление в участке начинает расти. Створки клапана со стороны сердца расходятся. Нижний клапан закрыт.',['venous_valve','tunica_intima']],
      [.133,'Сокращение мышц голени','Мышцы сжимают податливую стенку. Просвет уплощается, и кровь перемещается к сердцу.',['calf_muscle_pump','limb_vein']],
      [.442,'Смыкание створок','Вытеснение крови замедляется. Створки сближаются, ограничивая обратный ток. При приближении видны карманы клапана.',['venous_valve']],
      [.556,'Открытие со стороны стопы','При расслаблении мышц давление в участке снижается. Проксимальный клапан остаётся закрытым.',['calf_muscle_pump','venous_valve']],
      [.635,'Повторное наполнение','Объём просвета увеличивается. Приток из нижнего участка восполняет кровь между клапанами.',['limb_vein','tunica_adventitia']],
      [.914,'Конец цикла','Когда приток ослабевает, створки нижнего клапана смыкаются. Следующий шаг повторит цикл.',['calf_muscle_pump','venous_valve']]
    ]
    this.plot={name:'Между клапанами',unit:'%',lo:62,hi:102,precision:1,path:u=>reservoir(pump(u).k)}
    const wall=new T.Group()
    this.root.add(wall)
    wrapped(wall,tissue(0xc48984,'lining'),'tunica_intima',-half,half,radius,.278,1.81,1.83,108)
    wrapped(wall,tissue(0x875874,'muscle'),'tunica_media',-half+.56,half-1.6,x=>radius(x)+.278,.581,1.83,1.93,102)
    wrapped(wall,tissue(0xb58a86),'tunica_adventitia',-half+1.22,half-3.1,x=>radius(x)+.859,.943,1.93,2.01,100)
    exterior(wall,-half+1.33,half-3.18,x=>radius(x)+1.82,2.01,'tunica_adventitia',false)
    consolidate(wall)
    this.change=shape(wall,(x,y,z,k)=>{
      const [a,b]=diameters(x,k)
      return [x,y*a,z*b]
    },4)
    this.muscle=new T.Group()
    this.root.add(this.muscle)
    this.contract=calf(this.muscle)
    this.inlet=valve(this.root,aValve)
    this.outlet=valve(this.root,bValve)
    this.erythrocytes=new Batch(this.root,cellsGeometry(18,14),0xb31736,packets.length,.038)
    this.erythrocytes.mesh.userData.topic='erythrocyte'
    this.erythrocytes.mesh.material.roughness=.287
    this.vortices=cloud(this.root,0x9de5ff,128,valveKey,.37)
    this.vortices.mesh.material.transparent=true
    this.vortices.mesh.material.opacity=.75
    this.vortices.mesh.material.depthWrite=false
    this.vortices.mesh.renderOrder=2
    this.liquid=new Liquid(stage,this.root,half,packets.length*6,true)
    this.style=0
  }
  pose(close=false){
    return {az:close?-9:-14,el:close?4:9,c:close?[this.valve||bValve,0,0]:[0,0,0],w:close?31:99,h:close?24:55,zoom:1}
  }
  update(u){
    const state=pump(u),{k,distal,proximal}=state
    this.valve=u<.55?bValve:aValve
    this.muscle.visible=!this.alternate
    this.inlet(distal);this.outlet(proximal)
    this.change(k);this.contract(k)
    const blood=this.erythrocytes,swirls=this.vortices,lit=this.liquid
    const visible=lit.begin(this.style,x=>{
      const r=radius(x),[sy,sz]=diameters(x,k)
      return [r*sy,r*sz]
    })
    blood.mesh.visible=this.style!==1
    blood.mesh.count=swirls.mesh.count=0
    const past=pump(Math.max(0,u-.047))
    for(const packet of packets){
      const cross=transport(packet,state)
      if(!cross)continue
      const [x,y,z,r]=cross
      const m=blood.move
      m.position.set(x,y,z)
      m.rotation.set(packet.phi+.21*x,packet.phi+x*.23,.57+.8*Math.sin(.31*x+packet.phi))
      m.scale.setScalar(r)
      blood.place()
      if(!visible)continue
      const q=transport(packet,past)
      if(!q)continue
      for(let j=0;j<6;j++){
        const a=packet.phi+TAU*j/6
        const dx=.42*Math.sin(1.6*a),dy=.53*Math.cos(a),dz=.36*Math.sin(a)
        const salt=.5+.5*Math.sin(a*4.98)
        const width=.63+.37*salt
        lit.add(x+dx,y+dy,z+dz,x+(q[0]-x)*width+dx,y+(q[1]-y)*width+dy,z+(q[2]-z)*width+dz,salt)
      }
    }
    blood.finish();lit.end()
    // Sinus recirculation is depicted behind the moving leaflets.
    for(const [x0,open] of [[aValve,distal],[bValve,proximal]])for(const sign of [-1,1]){
      const f=open*open
      if(f<.012)continue
      for(let j=0;j<26;j++){
        const a=TAU*(j/26+u*3)
        const x=x0+2.01+1.36*Math.cos(a),r=radius(x)
        const z=sign*r*(.897+.057*Math.sin(a))
        const size=.096*f*(.82+.42*Math.cos(.42*j))
        swirls.add(x,-.67,z,1.67*size,size,size)
      }
    }
    swirls.finish()
    const stateName=(open,peak)=>open<.035?'закрыт':open>.965?'открыт':u<peak?'открывается':'закрывается'
    this.labels=[
      label(valveKey,[aValve+2,-1,-5.7],-1,'От стопы · '+stateName(distal,.73)),
      label(valveKey,[bValve+2,-1,5.7],1,'К сердцу · '+stateName(proximal,.27))
    ]
    if(!this.alternate)this.labels.push(label('calf_muscle_pump',[2,-3,14-4.8*k],-1,'Мышцы голени'))
  }
}
