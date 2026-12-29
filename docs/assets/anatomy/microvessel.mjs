import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {DetailScene,vec,bead,surface,attach,label,stroke,mat,cloud,TAU,ease} from './micro-geometry.mjs'
import {circle,consolidate,tissue,wrapped} from './micro-tissue.mjs'
import {Liquid} from './micro-fluid.mjs'
import {cellsGeometry} from './cells.mjs'
import {Batch} from './sarcomere.mjs'

const frac=x=>x-Math.floor(x)
const mix=(a,b,u)=>a+(b-a)*u
const group=root=>{const g=new T.Group();root.add(g);return g}
const invalid=()=>new Error('Ошибка данных микрососуда')

export async function cellData(signal){
  const res=await fetch(asset('microvessel.bin'),{signal})
  if(!res.ok||!res.body)throw invalid()
  return decodeCells(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
export function decodeCells(buffer){
  const view=new DataView(buffer)
  if(view.getUint32(0)!==0x4d435631)throw invalid()
  let offset=4
  function section(R){
    const count=view.getUint16(offset,true),frames=view.getUint16(offset+2,true)
    const length=view.getFloat32(offset+4,true),radius=view.getFloat32(offset+8,true),period=view.getFloat32(offset+12,true)
    offset+=16
    if(frames!==128||count<10||count>500||radius!==R||length!==132||!(period>0&&period<500))throw invalid()
    const kinds=new Uint16Array(buffer,offset,count),perm=new Uint16Array(buffer,offset+count*2,count)
    offset+=count*4
    if(perm.some(i=>i>=count)||kinds.some((k,i)=>k>3||kinds[perm[i]]!==k))throw invalid()
    const values=new Int16Array(buffer,offset,count*frames*7)
    offset+=values.byteLength
    const normals=new Float32Array(count*frames*3)
    for(let i=0;i<frames*count;i++){
      const a=i*7+3,x=values[a],y=values[a+1],z=values[a+2]
      const f=1/Math.hypot(x,y,z)
      normals.set([x*f,y*f,z*f],3*i)
    }
    // A material cell that leaves one end of the periodic field re-enters
    // off screen. At the cycle boundary follow its permutation, not its ID.
    function sample(i,u,out){
      const f=frac(u)*frames,k=Math.floor(f),t=f-k
      const a=i+count*k,b=k+1<frames?a+count:perm[i]
      const x=values[a*7]/400,dx=values[b*7]/400-x
      const pos=x+(dx-Math.round(dx/length)*length)*t
      out.x=pos-length*Math.round(pos/length)
      out.y=mix(values[a*7+1],values[b*7+1],t)/900
      out.z=mix(values[a*7+2],values[b*7+2],t)/900
      out.s=mix(values[a*7+6],values[b*7+6],t)/20000
      out.normal.set(mix(normals[a*3],normals[b*3],t),mix(normals[a*3+1],normals[b*3+1],t),mix(normals[a*3+2],normals[b*3+2],t)).normalize()
      return out
    }
    return {count,frames,length,radius,period,kinds,perm,sample}
  }
  const sets=[section(20),section(14)]
  if(offset!==buffer.byteLength)throw invalid()
  return sets
}

// Smooth muscle cells follow the circumference of the arteriole. In the
// postcapillary example the pericytes have distinct processes and gaps.
function smallWall(root,R,venous){
  const g=group(root),topic=venous?'small_venule_lumen':'small_arteriole_lumen'
  const inner=tissue(venous?0x9a6172:0xc5715d,'capillary',{roughness:.36})
  const basal=tissue(0xf1ba8e,'silk')
  const nu=mat(venous?0x6a4962:0x9c4850)
  const angle=1.927
  wrapped(g,inner,topic,-61,61,()=>R,.73,angle,angle+.05,38,64)
  wrapped(g,basal,topic,-60.5,59.9,()=>R+.73,.146,angle+.05,angle+.139,40,52)
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const a=1.68*(j/3-1)+.082*Math.cos(i*.76+j)
    const x=-54+16.68*i+6.32*(j%2)+.457*Math.sin(2.59*i-j)
    const cell=bead(g,nu,[3.55,.403,1.08],circle(x,R-.01,a),topic)
    cell.rotation.x=a
  }
  const outside=tissue(venous?0xaa817b:0xc5876f)
  if(venous){
    const kind='venular_pericyte_projections'
    const cell=tissue(0xb87976,'silk')
    const p=mat(0xbb8b77)
    for(let layer=0;layer<3;layer++)for(let j=0;j<4;j++){
      const x=-48+j*28+5.88*(layer%2)
      const phase=(layer-1)*1.53+.24*Math.cos(x*.086+j)
      const amp=R+1.44
      const body=bead(g,cell,[6.92,1.26,2.638],circle(x,amp,phase),kind)
      body.rotation.x=phase
      const nucleus=bead(g,nu,[3.77,.864,1.31],circle(x-.317,amp+.632,phase+.031),kind)
      nucleus.rotation.x=phase
      for(const sign of [-1,1])for(let b=0;b<3;b++){
        const end=Math.min(b===0?13.27:b===1?10.83:16.48,59.48-sign*x)*sign
        const reach=(b-1)*(.381+.265*Math.sin(j+sign+(layer+1)*1.27))
        const line=f=>circle(x+end*f,R+1.294+.159*Math.cos(TAU*f+sign*2),
          Math.max(-2.024,Math.min(2.024,phase+reach*f+.118*Math.sin(f*5.2+b))))
        stroke(g,p,Array.from({length:13},(_,k)=>line(k/12)),.349,kind)
        for(let l=0;l<2;l++)stroke(g,p,Array.from({length:7},(_,k)=>{
          const [sx,y,z]=line(.36+l*.18+.055*k)
          return circle(sx,Math.hypot(y,z)-.103,Math.max(-2.041,Math.min(2.041,Math.atan2(z,y)+(l?1:-1)*k*.062)))
        }),.184,kind)
      }
    }
  }else{
    const kind='circumferential_arteriolar_myocytes'
    const coat=tissue(0xa1413f,'muscle'),shade=tissue(0xc05248,'muscle')
    wrapped(g,coat,kind,-58.72,55.38,()=>R+.876,2.22,2.066,2.19,64,62)
    for(let i=0;i<26;i++){
      const x=-56.51+i*4.299
      const amp=R+2.765
      const phi=t=>t*4.272-2.136
      const mid=t=>x+.632*Math.sin(4.41*t+2.26)+.27*Math.cos(i+TAU*t)
      surface(g,i%3?shade:coat,38,14,(t,q)=>{
        const rad=Math.min(1,Math.sqrt(Math.min(t,1-t)*4))
        return circle(mid(t)+2.07*rad*Math.cos(TAU*q),amp+.945*rad*Math.sin(TAU*q),phi(t))
      },kind)
      const seed=.5+.327*Math.cos(2.327*i+1.932)
      surface(g,nu,16,12,(t,v)=>{
        const m=seed+(t-.5)*.136,rad=Math.sqrt(Math.max(0,1-(2*t-1)**2))
        return circle(mid(m)+.664*rad*Math.cos(TAU*v),amp+.751+.347*rad*Math.sin(TAU*v),phi(m))
      },kind)
    }
    wrapped(g,outside,'tunica_adventitia',-57.96,34.4,()=>R+3.69,.713,2.166,2.232,38,48)
  }
  const filaments=[mat(0xcea58a),mat(0xd79c89),mat(0xf2bc9e)]
  for(let j=0;j<(venous?13:51);j++){
    const a=(venous?3.9/12:4.38/50)*j-(venous?1.95:2.19)
    const r=venous?R+1.77:R+4.441
    stroke(g,filaments[j%3],Array.from({length:33},(_,k)=>circle(-57+k*(venous?3.426:2.84),r+.109*Math.cos(k*1.12+j),
      a+.042*Math.cos(k*.53+j)+.024*Math.sin(1.31*k+j*3.1))),venous?.065:.104,venous?topic:'tunica_adventitia')
  }
  consolidate(g)
  return g
}
function granulocyte(root){
  const g=group(root)
  const outline=mat(0xe8cde4,{roughness:.24,transparent:true,opacity:.31,depthWrite:false,side:T.FrontSide})
  const cell=bead(g,outline,[5.12,5.12,5.12],[0,0,0],'neutrophil_scale_profile')
  cell.renderOrder=2
  const nucleus=mat(0x886cae)
  const lobes=[]
  for(let i=0;i<3;i++){
    const at=[2.19*Math.sin(i*TAU/3),.69*Math.cos(i*TAU/3+.21),2.19*Math.cos(i*TAU/3)]
    lobes.push(at)
    bead(g,nucleus,[1.78,1.961,2.08],at,'neutrophil_scale_profile').rotation.y=i*1.32
  }
  stroke(g,nucleus,lobes,.54,'neutrophil_scale_profile')
  const granules=cloud(g,0xe7d2ef,150,'neutrophil_scale_profile')
  for(let i=0;i<146;i++){
    const phi=TAU*frac(i*.618034),t=i/73-1,r=3.63+.99*frac(i*.75487766)
    granules.add(r*Math.sqrt(1-t*t)*Math.cos(phi),r*t,r*Math.sqrt(1-t*t)*Math.sin(phi),.123+.122*frac(i*.784))
  }
  granules.finish();consolidate(g)
  return g
}
const sizeByType=[3.81,5.17,1.204,3.83]
const axial=vec(1,0,0),fallback=vec(0,0,1)
function align(object,p,kind,fade,X,Z,m){
  const {x,y,z,normal,s}=p
  if(kind===1){
    object.rotation.set(.052*x,.091*x,.11*Math.cos(.18*x))
    object.position.set(x,y,z)
    object.scale.setScalar(fade)
    return
  }
  X.copy(axial).addScaledVector(normal,-normal.x)
  if(X.lengthSq()<1.e-6)X.copy(fallback)
  X.normalize()
  Z.crossVectors(X,normal).normalize()
  m.makeBasis(X,normal,Z)
  object.quaternion.setFromRotationMatrix(m)
  object.position.set(x,y,z)
  const base=sizeByType[kind]*fade
  object.scale.set(base*s,base/Math.sqrt(s)*(kind===2?.433:1),base/Math.sqrt(s))
}
export class Vessel extends DetailScene{
  constructor(stage,data,venous){
    super(stage)
    this.seconds=14
    this.follow=true
    this.data=data
    this.venous=venous
    const R=data.radius
    this.title=venous?'Посткапиллярная венула':'Мелкая артериола'
    this.caption=(R*2)+' мкм · '+(venous?'0,6':'3')+' мм/с'
    this.context='Самостоятельный учебный пример. '+(venous?'Просвет венулы 28 мкм, средняя скорость эритроцитов в примере 0,6 мм/с. Тёмно-красные эритроциты находятся в условно синей плазме.':'Просвет артериолы 40 мкм, заданная средняя скорость эритроцитов 3 мм/с.')+
      ' Показаны разные участки сосудистой сети. Скорости выбраны для сравнения и не описывают один непрерывный канал. Положение и ориентация клеток рассчитаны для заданного профиля течения с ограничениями на сближение. Популяция разрежена, доля лейкоцитов и тромбоцитов увеличена. Время замедлено, окраска, транспорт мембранной метки и внутреннее строение нейтрофила условны.'
    this.chapters=[
      [0,venous?'После капилляров':'На пути к капиллярам',venous?'Венула принимает кровь из капилляров. На её поверхности видны перициты с тонкими отростками. Поверните сосуд, чтобы рассмотреть их.':'Циркулярные гладкие мышечные клетки окружают просвет и регулируют его ширину. На продольном срезе виден слой эндотелия.',venous?['small_venule_lumen','venular_pericyte_projections','postcapillary_venule']:['small_arteriole_lumen','circumferential_arteriolar_myocytes','microvascular_tone_shift']],
      [.125,'Эритроцитарное ядро потока','Эритроциты располагаются преимущественно ближе к оси. У самой стенки их меньше. Часть тромбоцитов попадает в эту пристеночную полосу.',['erythrocyte_core','near_wall_plasma','local_tube_hematocrit']],
      [.272,'Повороты и деформация','Клетки отличаются по наклону и слегка вытягиваются. Приблизьте отмеченную клетку и проследите за светлой точкой на её мембране.',['erythrocyte','erythrocyte_shape_wide','erythrocyte_orientation_change']],
      [.426,'Движение мембраны','Светлая точка отмечает участок мембраны. Пока клетка сохраняет наклон, точка движется вместе с оболочкой и скрывается с обратной стороны.',['erythrocyte_membrane_rotation','erythrocyte_deformation']],
      [.571,'Тромбоциты','Мелкие светлые диски перемещаются с кровью. Их близость к неповреждённому эндотелию сама по себе не означает прилипания.',['resting_platelet_profile','platelet_radial_margination']],
      [.714,'Нейтрофил','В потоке есть и более крупный лейкоцит с сегментированным ядром. Выберите «Клетки» и поверните сосуд, чтобы рассмотреть его.',['neutrophil_scale_profile','neutrophil_near_wall_transit']],
      [.882,'Скорость слоёв','Переключите отображение на «Струи». В центре метки проходят больший путь за то же время, чем у стенки.',['microvascular_velocity_pulse','capillary_blood_velocity','curved_microvessel_profile']]
    ]
    this.toggle='Стенка'
    this.wall=smallWall(this.root,R,venous)
    this.style=0
    const ink=venous?0xa2223d:0xcd2920
    this.red=new Batch(this.root,cellsGeometry(20,14),ink,data.count,.014)
    this.red.mesh.material.roughness=.318
    this.red.mesh.userData.topic='erythrocyte'
    this.platelets=cloud(this.root,0xe6b28e,42,'resting_platelet_profile',.018,2)
    this.white=granulocyte(this.root)
    this.leader=attach(this.root,cellsGeometry(58,38),mat(venous?0xbe1c37:0xee3022,{roughness:.296,emissive:0x761815,emissiveIntensity:.3}),'erythrocyte')
    const light=mat(0xffde90,{emissive:0xffa634,emissiveIntensity:.85})
    this.dot=bead(this.root,light,[.323,.323,.323],[0,0,0],'erythrocyte_membrane_rotation')
    this.mark=attach(this.root,new T.TorusGeometry(5.15,.105,8,56),
      mat(0xffd987,{emissive:0xffa837,emissiveIntensity:.9,transparent:true,depthTest:false,depthWrite:false,opacity:.76}),'erythrocyte')
    this.mark.renderOrder=10
    this.mark.onBeforeRender=()=>{
      this.mark.quaternion.copy(this.root.quaternion).invert().multiply(this.stage.camera.quaternion)
      this.mark.updateWorldMatrix(true,false)
    }
    this.liquid=new Liquid(stage,this.root,60,3950,venous)
    this.samples=Array.from(data.kinds,()=>({normal:vec()}))
    this.X=vec();this.Z=vec();this.matrix=new T.Matrix4()
    this.streaks=[]
    for(let j=0;j<135;j++){
      const r=.973*Math.sqrt(frac(j*.75487766+.033))
      const advance=1.36*(1-r**3.09)
      const n=Math.max(10,Math.round(11.9/advance)),length=data.length/n
      this.streaks.push({r:R*r,a:TAU*frac(j*.56984029),phase:frac(j*.5241731),length,n})
    }
  }
  pose(close=false){
    this.close=close
    const x=inLumen(this.look)
    return {az:close?-7:-15,el:close?8:15,c:close?[x,this.leader.position.y,this.leader.position.z]:[0,0,0],w:close?33:143,h:close?25:72,zoom:1}
  }
  flows(u){
    const cloud=this.liquid,R=this.data.radius
    if(!cloud.begin(this.style,()=>[R-.29,R-.29]))return
    for(const {a,r,phase,length,n} of this.streaks){
      const t=frac(phase+12*u)
      for(let j=0;j<n;j++){
        const x=(j+t)*length-66
        if(Math.abs(x)>60)continue
        const variation=frac(phase*7.52+length*.268+x*.013)
        const past=x-length*(.331+.579*variation)
        const theta=a+.047*Math.sin(x*.117+r)
        const beta=a+.047*Math.sin(past*.117+r)
        cloud.add(x,r*Math.cos(theta),r*Math.sin(theta),past,r*Math.cos(beta),r*Math.sin(beta),variation,this.style===1?1:.58)
      }
    }
    cloud.end()
  }
  update(u){
    const {data,red,platelets,white,leader,dot,mark}=this
    this.wall.visible=!this.alternate
    this.flows(u)
    const show=this.style!==1
    red.mesh.visible=platelets.mesh.visible=show
    red.mesh.count=platelets.mesh.count=0
    let platelet=null
    for(let i=0;i<data.count;i++){
      const p=data.sample(i,u,this.samples[i]),kind=data.kinds[i]
      const fade=ease((60-Math.abs(p.x))/(sizeByType[kind]*1.24))
      if(kind===1||kind===3){
        const m=kind===1?white:leader
        m.visible=fade>0&&(show||m===leader)
        align(m,p,kind,fade,this.X,this.Z,this.matrix)
        continue
      }
      if(!show||fade<=0)continue
      const batch=kind===2?platelets:red
      if(kind===2&&Math.abs(p.x)<39&&(!platelet||p.y<platelet.y))platelet=p
      align(batch.move,p,kind,fade,this.X,this.Z,this.matrix)
      batch.place()
    }
    red.finish();platelets.finish()
    this.look=u<.066?-51:u>.934?51:leader.position.x
    mark.visible=dot.visible=leader.visible
    mark.position.copy(leader.position)
    const angle=TAU*(u*3-.244),c=Math.cos(angle),s=Math.sin(angle)
    dot.position.set(c,s*(.13+.64*c*c-.19*c**4),0).multiply(leader.scale).applyQuaternion(leader.quaternion).add(leader.position)
    dot.scale.setScalar(.32*Math.min(1,leader.scale.x*.42))
    const ven=this.venous,R=data.radius
    this.labels=[]
    if(!this.close&&leader.visible&&leader.scale.x>2.7)this.labels.push(label('erythrocyte',leader.position.toArray(),-1,'Эритроцит'))
    if(!this.alternate)this.labels.push(label(ven?'venular_pericyte_projections':'circumferential_arteriolar_myocytes',
      [ven?9:35,-9,(ven?1:1.034)*R],1,ven?'Перицит':'Миоциты'))
    if(white.visible&&white.scale.x>.76)this.labels.push(label('neutrophil_scale_profile',white.position.toArray(),1,'Нейтрофил'))
    if(platelet&&u>.56&&u<.72)this.labels.push(label('resting_platelet_profile',[platelet.x,platelet.y,platelet.z],-1,'Тромбоцит'))
  }
}
function inLumen(x){return Math.max(-51,Math.min(51,x))}
