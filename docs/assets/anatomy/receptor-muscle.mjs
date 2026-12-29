import {TAU,label,mat,surface} from './micro-geometry.mjs'
import {tissue} from './micro-tissue.mjs'
import {cable,deform,hold,mix,oval,random,samples,step,thread,transduce,windowed} from './receptor-geometry.mjs'

const fus='intrafusal_fibers',cap='muscle_spindle',ia='spindle_ia',ii='spindle_ii',gamma='spindle_gamma'
const ib='golgi_ib',gto='golgi_tendon_organ'
const sq=x=>x*x
const view=(az,el,c,w,h)=>({az,el,c,w,h,zoom:1})
const polar=([x,y,z],r,a)=>[x,y+r*Math.cos(a),z+r*Math.sin(a)]
const active=(color,emissive)=>mat(color,{roughness:.43,emissive,emissiveIntensity:0})

// Nearby extrafusal fibres, with nuclei on the periphery and fine endomysium.
// The left and right cut ends remain visible from a tangential camera angle.
function neighbours(s,series=false){
  const g=s.back,rand=random(series?583:238)
  const reds=[0x963f3e,0xb64c45,0xa84242].map(c=>tissue(c,'muscle'))
  const endo=mat(0xe98e76),nucleus=mat(0x723e58),dense=tissue(0xc39680)
  for(let i=0;i<6;i++){
    const sign=i%2?-1:1,layer=i>>1
    const h=series?12:15.9
    const y=[6.63,14.05,16.84][layer],z=[h,h*.56,3.55][layer]*sign
    const r=[3.86,3.85,3.4][layer],mid=series?-24+rand()*12:55
    const axis=x=>[x,y+.77*Math.cos(.127*x+1.6*i),z+.53*Math.sin(.141*x+2.5*i)]
    const radius=x=>r*(1-.056*Math.cos(x*.127+i))*(series?1-.59*step(x,mid-9,mid+4):1)
    const start=-46+rand()*2.2,end=45.4-rand()*1.8
    const finish=Math.min(mid+3.8,end)
    thread(g,reds[i%3],null,samples(20,t=>axis(start+(finish-start)*t)),
      t=>radius(start+(finish-start)*t),53,18)
    if(series){
      thread(g,dense,null,samples(15,t=>axis(mid+3.13+(end-mid-3.13)*t)),
        t=>1.51+.27*Math.sin(5.1*t+i),36,11)
    }
    for(let k=0;k<6;k++){
      const a=2.01+2.4*(k+.3)/6
      const path=samples(27,t=>{
        const x=start+(finish-start)*t
        return polar(axis(x),radius(x)+.041,a+.12*Math.sin(.28*x+k))
      })
      thread(g,endo,null,path,.048,41,5)
    }
    for(let k=0;k<4;k++){
      const x=start+2.5+rand()*(finish-start-5)
      const p=polar(axis(x),radius(x),2.33+rand()*1.61)
      oval(g,nucleus,p,[1.06,.197,.311],null,10).rotation.y=.093*Math.cos(.15*x)
    }
  }
}

function capsule(s,key,x0,x1,r,arc){
  const g=s.organ,wall=tissue(0xe6bf9e,'collagen'),inside=tissue(0xd09782,'silk')
  const border=mat(0xffdfb3),cell=mat(0x9d6472),fiber=mat(0xf7cb9e)
  const axis=u=>[x0+(x1-x0)*u,0,0]
  const a=u=>r(axis(u)[0])
  windowed(g,wall,key,axis,a,arc,.398,54,30)
  windowed(g,inside,key,axis,u=>a(u)-.48,arc-.048,.165,52,22)
  for(const sign of [-1,1]){
    for(const f of [.29,-.39]){
      thread(g,border,key,samples(35,u=>polar(axis(u),a(u)+f,sign*(arc-(f<0?.048:0)))),.137,42,8)
    }
  }
  for(let j=0;j<25;j++){
    const angle=u=>arc*(j/12-1)*.961+.028*Math.sin(11*u+j)
    const path=samples(21,u=>polar(axis(u),a(u)+.423,angle(u)))
    thread(g,fiber,key,path,.044,31,5)
    for(const u of [.25+.11*Math.cos(2.4*j),.711+.17*Math.cos(1.1*j)]){
      const theta=angle(u),p=polar(axis(u),a(u)+.385,theta)
      const o=oval(g,cell,p,[1.092,.228,.255],key,10)
      o.rotation.y=-Math.atan2(.068*(a(u+.02)-a(u-.02))*Math.sin(theta),1)
    }
  }
}

// Two nuclear bag fibres and two chain fibres are shown. Their open central
// windows keep the arrangement of nuclei visible through the Ia winding.
const taper=x=>Math.max(0,1-sq(x/39.5))**1.18
const centers=[7.67,2.34,-2.72,-7.21]
const axis=(i,x)=>[x,(-2.87+.28*i)*(.37+.63*taper(x)),centers[i]*(.332+.668*taper(x))]
const radius=(i,x)=>(i<2?1.224:.971)*(.547+.453*taper(x))+
  (i<2?1.064:.281)/(1+sq(sq(x/5.06)))
const spot=(i,x,a,h=.07)=>polar(axis(i,x),radius(i,x)+h,a)

function intrafusals(s){
  const g=s.organ,polarMuscle=tissue(0xd9685e,'muscle'),ribbon=mat(0xf5977b)
  const nucleus=mat(0x925884),nucleolus=mat(0x5e345a)
  const sack=tissue(0xf4b999,'silk'),lining=mat(0xd2a085),fiber=mat(0xffb98a)
  for(let i=0;i<4;i++){
    for(const sign of [-1,1]){
      const x0=sign*6.66,x1=sign*(40.87-(i%2)*1.13)
      const x=u=>x0+(x1-x0)*u
      thread(g,polarMuscle,fus,samples(21,u=>axis(i,x(u))),u=>radius(i,x(u)),47,17)
      for(const a of [2.26,2.94,3.48,4.14]){
        thread(g,ribbon,fus,samples(17,u=>spot(i,x(u),a+.061*Math.cos(14*u+i),.016)),.05,23,5)
      }
      for(let j=0;j<3;j++){
        const X=sign*(11.31+j*9.39+1.63*Math.cos(i+2.4*j))
        oval(g,nucleus,spot(i,X,3.21+.53*Math.sin(2.45*i+j)),[.73,.153,.197],fus,10).rotation.y=.13*sign*centers[i]/7.67
      }
    }
    const get=u=>u*13.72-6.86
    windowed(g,sack,fus,u=>axis(i,get(u)),u=>radius(i,get(u))-.115,2.02,.105,25,18)
    for(const sign of [-1,1]){
      thread(g,fiber,fus,samples(20,u=>spot(i,get(u),2.027*sign)),.078,24,7)
      const cap=sign*6.72
      thread(g,lining,fus,samples(21,u=>spot(i,cap,TAU*u)),.11,26,6)
    }
    const bag=i<2
    for(let j=0;j<7;j++){
      const x=(j-3)*(bag?1.412:1.524)
      const [X,Y,Z]=axis(i,x)
      for(const row of bag?[-1,0,1]:[0]){
        const p=[X+row*(.195+.13*Math.cos(j*2.7+i)),Y-.46-.19*Math.sin(j+row),
          Z+row*.931+.098*Math.cos(j*2.21+row+i)]
        oval(g,nucleus,p,[.609,.58,.43+.053*Math.cos(j*2.31+i+row)],fus,13).rotation.y=.277*Math.sin(j+row)
        oval(g,nucleolus,[p[0]-.143,p[1]-.54,p[2]+.051],[.164,.089,.129],fus,8)
      }
    }
  }
}

function primary(s){
  const g=s.organ,root=[-7.77,-4.54,11.61],end=active(0xefaa28,0xffac20)
  const branches=mat(0xe7961d),sites=[]
  for(let i=0;i<4;i++){
    const helix=samples(86,u=>spot(i,-5.84+11.68*u,Math.PI+TAU*(i<2?4.65:4.15)*u,.232))
    const y=helix[0][1]-.126,z=helix[0][2]
    thread(g,branches,ia,[root,[-7.87-.22*i,-5.65,10.29],[-8.22-.342*i,y-.9,z+1.53],
      [-7.17,y-.45,z+.22],helix[0]],t=>.277-.082*t,18,8)
    thread(g,end,ia,helix,t=>.232-.06*t,108,9)
    oval(g,end,helix.at(-1),[.25,.25,.25],ia,10)
    if(i===0||i===2)sites.push(spot(i,-.47,Math.PI,.38))
  }
  cable(s,ia,[root,[-9.81,-4.61,14.12],[-18.78,-3.91,15.33],[-26.18,-4.57,18.44],
    [-34.12,-4.06,17.33],[-44.35,-3.71,18.32]],.657,
    [.192,.235,.278,.321,.401,.55,.705,.817,.853],.11)
  transduce(s,end,sites,'proprioceptor_piezo2',u=>.63*hold(u,.121,.185,.322,.396)+
    .344*hold(u,.163,.235,.872,.938)+.56*hold(u,.756,.817,.871,.903))
}

function secondary(s){
  const g=s.organ,root=[13.72,-4.32,11.74],terminal=active(0x41c5b6,0x33f4cc)
  const trunk=mat(0x289a96),sites=[]
  for(const i of [1,2,3]){
    const x=10.72+.57*Math.sin(i*1.78),start=spot(i,x,Math.PI,.334)
    const z=start[2]
    thread(g,trunk,ii,[root,[14.22+.41*i,-4.38,8.48],[15.05+.23*i,-4.92,4.75],
      [13.32,-5.17,z+.81],start],t=>.244-.089*t,26,8)
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const to=x-2.71+j*1.825+.36*Math.cos(i+side*j),turn=side*(1.194+.391*Math.cos(i+j))
        const ending=spot(i,to,Math.PI+turn,.118)
        thread(g,terminal,ii,[start,spot(i,(x+to)*.5,Math.PI+turn*.35,.299),
          spot(i,to-.261,Math.PI+turn*.72,.133),ending],t=>.167-.052*t,11)
        oval(g,terminal,ending,[.284,.214,.23],ii,10)
      }
    }
    if(i!==3)sites.push(start)
  }
  cable(s,ii,[root,[11.14,-4.38,15.72],[2.29,-4.23,17.44],[-5.66,-4.22,20.48],
    [-18.88,-3.67,20.91],[-33.41,-3.51,22.69],[-44.19,-3.17,22.22]],
    .521,[.277,.387,.494,.6,.707,.821],.148,{color:0x2d9d91,wrap:0x9ce1ca})
  transduce(s,terminal,sites,'proprioceptor_piezo2',u=>.758*hold(u,.196,.344,.865,.953),0x38efd7)
}

function fusimotor(s){
  const g=s.organ,root=[.46,-4.57,-13.65]
  const tone=active(0xb78af2,0xbc8aff)
  const coat={color:0x9c6adb,wrap:0xd9b7fa,coating:1.41}
  cable(s,gamma,[[44.21,-2.95,-18.96],[33.4,-3.28,-19.58],[23.25,-4.39,-17.29],
    [7.28,-4.98,-17.17],root],.476,[.609],.083,coat)
  for(const sign of [-1,1]){
    const x=19.25*sign,branch=[x,-4.51,-8.7]
    cable(s,gamma,[root,[sign*4.86,-4.68,-12.78],[sign*14.31,-4.68,-12.55],branch],.325,
      [.692],.055,{...coat,coating:1})
    for(const i of [1,2,3]){
      const a=spot(i,x,Math.PI,.418)
      const shift=(i===2?-.72:.84)*sign
      thread(g,tone,gamma,[branch,[x+.63*shift,-4.88,(branch[2]+a[2])*.5],
        [x+shift,-4.56,a[2]-.65],a],t=>.207-.069*t,13)
      for(const d of [-1,1])for(const offset of [1.32,2.22]){
        const p=spot(i,x+d*offset,Math.PI+d*.57,.144)
        thread(g,tone,gamma,[a,spot(i,x+d*.64,Math.PI+d*.69,.279),p],.116)
        oval(g,tone,p,[.386,.188,.207],gamma,11)
      }
    }
  }
  s.effects.push(u=>{tone.emissiveIntensity=1.154*hold(u,.733,.75,.774,.818)})
}

export function spindle(s){
  neighbours(s)
  capsule(s,cap,-38.7,38.7,x=>3.54+8.66*taper(x),1.79)
  intrafusals(s)
  primary(s)
  secondary(s)
  fusimotor(s)
  // Shape 1 stretches the muscle. Shape 2 holds that overall length and
  // shortens the intrafusal poles while further tensioning the equator.
  deform(s,(x,y,z,t)=>{
    const stretch=1+.126*Math.min(1,t*2)
    const gain=Math.max(0,t*2-1)*(1-step(Math.hypot(y,z),9.2,13.43))
    const pull=gain*.224*Math.exp(-sq(x/19.12))
    const radial=1/Math.sqrt(stretch+pull*(1-2*sq(x/19.12)))
    return [x*(stretch+pull),y*radial,z*radial]
  },2)
  return {
    title:'Мышечное веретено',seconds:18,
    context:'Веретено лежит параллельно рабочим волокнам. Для сравнения показаны два волокна с ядерной сумкой и два с ядерной цепочкой. Толщина увеличена. Интервалы между импульсами и величина растяжения условны.',
    full:view(11,10,[0,1.8,1.37],116,64),detail:view(5,5,[],47,33),
    tags:[
      label(ia,[-18.78,-3.91,15.33],-1,'Первичное · Ia'),
      label(ii,[10.82,-4.41,15.81],1,'Вторичное · II'),
      label(gamma,[23.25,-4.39,-17.29],1,'Двигательная ветвь γ'),
      label(fus,[-1.6,-3.18,2.34],-1,'Ядерная сумка'),
      label(fus,[1.4,-3.07,-7.21],1,'Ядерная цепочка'),
      label(cap,[-27.51,-.82,-7.34],-1,'Капсула')
    ],
    chapters:[
      [0,'Внутри веретена','Капсула открыта со стороны наблюдателя. В центре одних интрафузальных волокон ядра образуют скопление, в других выстроены цепочкой.',
        [cap,fus]],
      [.117,'Растяжение мышцы','Вместе с мышцей удлиняется веретено. Деформация мембраны изменяет ток ионов через механочувствительные каналы окончаний.',
        [cap,'proprioceptor_piezo2']],
      [.192,'Первичное окончание Ia','Золотистые спирали охватывают экватор волокон. Во время быстрого растяжения частота импульсов к спинному мозгу возрастает.',
        [ia,'proprioceptor_piezo2']],
      [.35,'Удержание длины','Соседние бирюзовые окончания II передают информацию о сохраняющейся длине. Разряды Ia продолжаются реже.',
        [ii,ia]],
      [.609,'Двигательный сигнал γ','Лиловая ветвь проводит импульс от спинного мозга к сократительным полюсам интрафузальных волокон.',
        [gamma,fus]],
      [.747,'Натяжение центра','Сокращение полюсов растягивает чувствительную область при прежней общей длине мышцы. Так меняется чувствительность веретена.',
        [gamma,ia,ii]],
      [.889,'Возврат к исходной длине','При уменьшении натяжения деформация окончаний ослабевает. Частота разрядов зависит от длины мышцы, её движения и активности γ-мотонейронов.',
        [cap,ia,ii,gamma]]
    ],
    animate(u){
      const length=hold(u,.117,.349,.916,.992)
      const gamma=hold(u,.748,.833,.866,.913)
      this.move((length+gamma)*.5)
      const secondary=hold(u,.289,.443,.512,.607)
      const pole=hold(u,.548,.702,.824,.943)
      this.center=this.at(mix([2.11+5.73*secondary,-2.99,.23],[12.72,-3.41,-6.83],pole))
      this.caption=u<.117?'Проприоцепция':u<.35?'Растяжение · Ia':u<.609?'Длина · II':
        u<.747?'К полюсам · γ':u<.889?'Тонус веретена':'Снятие нагрузки'
    }
  }
}


const breadth=x=>Math.exp(-sq((x-4.9)/16.51))
const crimp=x=>step(x,-19,-6)*(.648*Math.sin(.637*x)+.07*Math.sin(1.223*x))
const spacing=x=>2.04+2.43*breadth(x)+3.27*(1-step(x,-30,-16))
const cordR=x=>.854+.593*breadth(x)+1.58*(1-step(x,-29,-17))
const cord=(i,x)=>[x,-1.33-1.11*breadth(x)+.27*Math.cos(i+x*.176),
  (1.5-i)*spacing(x)+crimp(x)+.182*Math.sin(x*.386+i)]
const gap=(i,x,dy=0)=>mix(cord(i,x),cord(i+1,x),.5).map((v,j)=>j===1?v+dy:v)

function cords(s){
  const g=s.organ,muscle=tissue(0xc55146,'muscle'),red=mat(0xe57965)
  const collagen=tissue(0xe7d7ac,'collagen'),weave=[mat(0xffefc6),mat(0xd2b88a),mat(0xffdeab)]
  const nucleus=mat(0x754966)
  for(const m of [...weave,collagen])m.userData.crimp=true
  for(let i=0;i<4;i++){
    const end=-18.02+2.04*Math.sin(i*3.93),left=-45.12+Math.cos(i*1.63)
    const mx=t=>left+(end-left)*t
    thread(g,muscle,gto,samples(17,u=>cord(i,mx(u))),t=>cordR(mx(t)),38,21)
    const x0=end-1.927,x1=45.35+Math.sin(2.42*i)
    const tx=t=>x0+(x1-x0)*t
    thread(g,collagen,gto,samples(61,u=>cord(i,tx(u))),t=>cordR(tx(t))*.95,103,14)
    // Finger-like interdigitations at the myotendinous junction.
    for(let j=0;j<9;j++){
      const a=TAU*j/9
      const root=mx(.749)
      const muscleTip=end+2.41+1.54*Math.cos(a*2)
      thread(g,j%2?red:muscle,gto,samples(9,t=>{
        const x=root+(muscleTip-root)*t
        return polar(cord(i,x),cordR(x)*(.925-.144*t),a+.067*t)
      }),t=>.261*(1-.79*t*t),12,8)
    }
    for(let j=0;j<10;j++){
      const a=1.68+.338*j+.135*Math.sin(i)
      const track=samples(56,t=>{
        const x=tx(t)
        return polar(cord(i,x),cordR(x)*.92,a+.13*Math.cos(x*.39+1.58*i+j))
      })
      thread(g,weave[j%3],gto,track,j%2?.089:.122,82,6)
    }
    for(let j=0;j<5;j++){
      const a=1.86+.71*j
      thread(g,red,gto,samples(12,u=>{
        const x=mx(u)
        return polar(cord(i,x),cordR(x)+.024,a+.06*Math.sin(.54*x+i))
      }),.065,18,5)
    }
    for(let j=0;j<6;j++){
      const x=left+3.1+(j/6)*(end-left)+1.16*Math.sin(2.47*i+j*1.5)
      const p=polar(cord(i,x),cordR(x),2.85+.93*Math.cos(1.45*j+i))
      const q=oval(g,nucleus,p,[.914,.196,.269],gto,10)
      q.rotation.y=-Math.atan2(cord(i,x+.51)[2]-cord(i,x-.51)[2],1.02)
    }
  }
}

function ibEnding(s){
  const g=s.organ,terminal=active(0xef991c,0xff9d0b),trunk=mat(0xd98621)
  const root=[2.82,-4.75,10.16],sites=[]
  terminal.userData.crimp=trunk.userData.crimp=true
  for(let i=0;i<3;i++){
    const x0=[-2.71,2.52,5.75][i],entry=gap(i,x0,-.8)
    thread(g,trunk,ib,[root,[3.53*(i-1)+2.69,-5.27,8.36],
      [x0+.43,-5.35,entry[2]+1.54],entry],t=>.311-.089*t,17,9)
    for(const sign of [-1,1]){
      const end=sign<0?-11.88+i*.741:19.25-1.41*i
      const point=x=>gap(i,x,-.454-.57*Math.cos(.619*(x-x0)+i))
      const path=samples(16,t=>t===0?entry:point(x0+(end-x0)*t))
      thread(g,terminal,ib,path,t=>.244-.143*t,32,8)
      for(let j=1;j<=4;j++){
        const fraction=.174+j*.152,x=x0+(end-x0)*fraction
        const base=point(x),k=(j+i)%2?i:i+1
        const a=k===i?Math.PI*1.5:Math.PI*.5
        const fork=polar(cord(k,x+.46*sign),cordR(x+.46*sign)+.146,a+(k===i?-.666:.666))
        thread(g,terminal,ib,[base,mix(base,fork,.61),fork],t=>.156-.036*t,7,7)
        for(const d of [-1,1]){
          const arc=samples(6,t=>{
            const h=x+.46*sign+(1.06*d+.63*sign)*t
            const angle=a+(k===i?-1:1)*(.666+(.813+.193*Math.cos(2.22*j+sign*d))*t)
            return polar(cord(k,h),cordR(h)+.146,angle)
          })
          thread(g,terminal,ib,arc,t=>.149-.064*t,9,7)
          oval(g,terminal,arc.at(-1),[.183,.147,.179],ib,9)
        }
      }
      if(sign===1||i===0)sites.push(point(.74*x0+.26*end))
    }
  }
  cable(s,ib,[root,[1.76,-4.88,12.76],[-4.45,-4.42,14.61],[-10.37,-4.71,16.91],
    [-17.2,-4.38,16.72],[-30.77,-4.02,19.81],[-45.26,-3.79,19.31]],.731,
    [.213,.278,.358,.438,.633,.682,.731,.78,.819],.142)
  transduce(s,terminal,sites,'proprioceptor_piezo2',u=>.63*hold(u,.152,.253,.449,.561)+
    hold(u,.568,.658,.822,.913))
}

export function tendon(s){
  neighbours(s,true)
  const radius=x=>4.086+7.211*breadth(x)
  capsule(s,gto,-18.48,29.3,radius,1.71)
  cords(s)
  ibEnding(s)
  // Fixed specimen ends. The muscle shortens on the left and recruits
  // crimped collagen on the right. Axon and cords share the same strain.
  deform(s,(x,y,z,t,_,mesh)=>{
    const envelope=1-step(Math.hypot(y,z),9.37,14.41)
    const strain=t*envelope
    const dx=4.63*strain*step(x,-44,-19)*(1-step(x,-19,44))
    const squeeze=1+strain*(.094*(1-step(x,-32,-18))-.115*step(x,-17,-5))
    const bound=mesh?(mesh.material.userData.crimp?1:0):1-step(Math.hypot(y,z),radius(x)-1.48,radius(x)-.46)
    return [x-dx,y*squeeze,(z-.946*strain*bound*crimp(x))*squeeze]
  })
  return {
    title:'Сухожильный орган Гольджи',seconds:16,
    context:'Капсула показана открытой, поперечный размер увеличен. Условные интервалы импульсов помогают сравнить два уровня активного усилия. Пассивное растяжение тоже может вызвать ответ при достаточном натяжении.',
    full:view(11,10,[0,1.33,2.41],109,54),detail:view(6,5,[],47,31),
    tags:[
      label(ib,[-10.37,-4.71,16.91],-1,'Афферент Ib'),
      label(gto,[-28.13,-3.64,-5.38],-1,'Мышечные волокна'),
      label(gto,[17.36,-1.02,8.34],1,'Капсула'),
      label(gto,[36.22,-2.61,-2.17],1,'Коллаген'),
      label(ib,gap(1,2.07,-.916),1,'Ветви Ib')
    ],
    chapters:[
      [0,'В мышечно-сухожильном переходе','Часть рабочих мышечных волокон соединена последовательно с коллагеновыми пучками органа. Между пучками проходят тонкие ветви Ib.',
        [gto,ib]],
      [.106,'Мышца развивает усилие','Мышечные волокна укорачиваются. В пределах препарата общая длина сохраняется, а коллагеновые пучки натягиваются.',
        [gto]],
      [.157,'Деформация окончаний','Пучки выпрямляются и смещают чувствительные веточки. Через механочувствительные каналы в них входят катионы.',
        ['proprioceptor_piezo2',ib]],
      [.213,'Сигнал в спинной мозг','При достижении порога возникают импульсы. Они идут из сухожильного органа по чувствительному волокну Ib.',
        [ib,gto]],
      [.497,'Ослабление усилия','По мере ослабления тяги коллагеновые пучки снова становятся более волнистыми. Деформация окончания уменьшается.',
        [gto]],
      [.573,'Усилие растёт','При более сильном сокращении натяжение увеличивается. В этом примере афферент Ib посылает импульсы чаще.',
        [gto,ib,'proprioceptor_piezo2']],
      [.839,'Разгрузка','Натяжение снижается. Как сигнал Ib повлияет на последующее движение, зависит от работы связанных с ним нейронных сетей.',
        [ib,gto]]
    ],
    animate(u){
      const force=.662*hold(u,.106,.347,.453,.57)+hold(u,.573,.752,.839,.978)
      this.move(force)
      this.center=this.at([1.54,-2.87,.37])
      this.caption=u<.106?'Проприоцепция':u<.497?'Натяжение · Ib':u<.573?'Ослабление тяги':
        u<.839?'Большее усилие · Ib':'Снятие нагрузки'
    }
  }
}
