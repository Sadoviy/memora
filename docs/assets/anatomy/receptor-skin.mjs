import {TAU,label,mat,surface} from './micro-geometry.mjs'
import {consolidate} from './micro-tissue.mjs'
import {cable,deform,group,hold,mix,oval,random,samples,step,thread,transduce,windowed} from './receptor-geometry.mjs'
import {padField,papilla,probe,skin} from './receptor-tissue.mjs'

const warm=()=>mat(0xe99a18,{emissive:0xffae22,emissiveIntensity:0})
const tissueTag=(...a)=>({...label(...a),tissue:true})
const signal=(u,times,d=.023)=>Math.max(0,...times.map(t=>hold(u,t-d,t-.004,t+.002,t+.016)))
const view=(az,el,c,w,h)=>({az,el,c,w,h,zoom:1})

function merkel(s){
  const g=s.organ,key='merkel_complex'
  const cell=mat(0x52caba),nucleus=mat(0x2d6872),contact=warm(),granules=mat(0xffe6a3)
  const origin=[-11.53,-2.36,-1.42],sites=[]
  for(const x of [-13.84,-11.52,-9.23]){
    const z=papilla(x)+.68
    const a=-(papilla(x+.14)-papilla(x-.14))/.49
    const center=[x,-1.19,z],disc=[x-.33*a,-1.28,z-.93]
    oval(g,cell,center,[1.06,1.08,.94],'merkel_cell',20).rotation.y=a
    oval(g,nucleus,[x-.15,-2.19,z+.16],[.52,.23,.38],'merkel_cell',14).rotation.y=a
    oval(g,contact,disc,[1.02,.92,.306],key,22).rotation.y=a
    for(let i=0;i<6;i++)oval(g,granules,[x-.53+i*.204,-2.05,z-.39+.075*Math.cos(i*3)-a*(i-2.5)*.136],
      [.092,.099,.098],'merkel_piezo2',8)
    thread(g,contact,key,[origin,[x*.45+origin[0]*.55,-1.99,-.75],
      [x-.32*a,-1.5,z-1.6],disc],t=>.233-.075*t,12,9)
    sites.push([disc[0],-2.1,disc[2]])
  }
  cable(s,key,[origin,[-12.68,-2.17,-3.84],[-18.3,-1.94,-5.17],[-23.6,-1.38,-9.22],
    [-25.1,-1.7,-13.55],[-30.6,-2.4,-16.31],[-42,-2.26,-18.48]],.59,
    [.178,.219,.26,.324,.423,.534,.646,.758,.838],.111)
  transduce(s,contact,sites,'merkel_piezo2',u=>hold(u,.117,.161,.24,.31)*.63+
    hold(u,.153,.212,.816,.889)*.39)
}
function meissner(s){
  const g=s.organ,key='meissner_lamellae',fa='meissner_afferent'
  const cells=mat(0x72c8bc),nucleus=mat(0x396778),cap=mat(0xd0dfc8,{roughness:.63})
  const terminal=warm(),centers=[],sites=[]
  const origin=[.06,-2.34,-2.48],r=t=>.4+1.94*Math.sin(Math.PI*t)**.54
  const point=(t,v,d)=>{
    const a=(v*2-1)*1.69
    return [.4*(t-.5)+(r(t)+d)*Math.sin(a),-2.14+(r(t)+d)*Math.cos(a),-1.82+10.27*t]
  }
  surface(g,cap,30,18,(t,v)=>point(t,v,0),'meissner')
  for(const v of [0,1]){
    thread(g,cap,'meissner',samples(24,t=>point(t,v,.018)),.139)
  }
  const winding=[origin,[-.61,-2.65,-1.3]]
  for(let i=0;i<8;i++){
    const t=(i+1)/9,rv=r(t),z=-1.82+10.27*t,sign=i%2?-1:1
    const x=(t-.5)*.4
    oval(g,cells,[x,-2.16,z],[rv-.12,rv*.76,.395],key,22).rotation.y=.068*sign
    oval(g,nucleus,[x+sign*rv*.59,-2.2-rv*.56,z-.035],[.46,.32,.232],key,12)
    const p=[x,-2.82,z+.51]
    winding.push([x-sign*(rv-.46),-2.81,z-.06],p)
    centers.push(p)
    if(i===2||i===5)sites.push([x,-3.14,z+.51])
  }
  thread(g,terminal,fa,winding,t=>.232-.095*t,92,9)
  for(const i of [1,3,5]){
    const p=centers[i],x=i===3?-1.24:1.04
    thread(g,terminal,fa,[p,[x*.55,-2.11,p[2]],[x,-1.17,p[2]-.1]],.112)
  }
  const times=[.164,.202,.24,.835,.871]
  cable(s,fa,[origin,[-1.02,-2.26,-5.4],[-6.3,-2.64,-8.7],[-13.8,-2.6,-9.48],
    [-18.6,-2.36,-13.76],[-25.2,-2.51,-17.05],[-32,-2.34,-19.17],[-42,-2.1,-20.89]],.613,times,.105)
  transduce(s,terminal,sites,'mechanical_receptor_potential',u=>signal(u,times,.04))
}
function pacinian(s){
  const g=s.organ,key='pacinian_lamellae',fa='pacinian_afferent'
  const layers=[0xcf8b71,0xe5b78f,0xebb894,0xf2ce98,0xeabe96].map(c=>mat(c))
  const center=mat(0x77c6b7),nucleus=mat(0x9d645c),terminal=warm()
  const origin=[-.85,-3.69,-16.69],z=x=>-14.9+.113*(x-15)
  for(let i=0;i<12;i++){
    const rx=7.52+.653*i,rz=1.38+.485*i,m=i<2?center:layers[i%5]
    const axis=u=>{
      const x=15.11-rx*Math.cos(Math.PI*u)
      return [x,-3.69,z(x)]
    }
    const r=u=>.52*(1-u)+.16+rz*Math.sin(Math.PI*u)
    const arc=1.47+.013*i
    windowed(g,m,key,axis,r,arc,.191,31,16)
    for(const a of [-1,1]){
      const t=.28+.38*(.5+.5*Math.cos(1.62*i+a)),[x,y,h]=axis(t)
      oval(g,nucleus,[x,y+(r(t)+.1)*Math.cos(arc),h+a*(r(t)+.1)*Math.sin(arc)],
        [.43,.112,.129],key,10).rotation.y=-.115-a*.19*Math.cos(t*Math.PI)
    }
  }
  thread(g,terminal,fa,[origin,[5.8,-3.72,z(5.8)],[12.68,-3.79,z(12.68)],[18.9,-3.79,z(18.9)]],
    t=>.494-.201*t+.059*Math.cos(8*t),24,11)
  oval(g,terminal,[18.93,-3.82,z(18.93)],[.67,.43,.47],'pacinian',16)
  const times=[.643,.683,.723,.763,.803]
  cable(s,fa,[origin,[-5.48,-2.29,-17.61],[-12.8,-2.61,-17.73],
    [-21.08,-2.09,-20.06],[-32,-2.25,-21.76],[-42,-1.96,-23.51]],.66,times,.104)
  transduce(s,terminal,[[15,-4.02,z(15)],[18.85,-4.05,z(18.85)]],
    'pacinian',u=>signal(u,times,.027))
}
export function touch(s){
  skin(s)
  merkel(s)
  meissner(s)
  pacinian(s)
  const push=probe(s,-6,'touch')
  deform(s,padField())
  return {
    title:'Осязание подушечкой пальца',seconds:16,
    context:'Учебный срез гладкой кожи. Рецепторы увеличены в разной степени. Время замедлено, интервалы вспышек условны. Один стимул может возбуждать несколько типов окончаний.',
    full:view(15,13,[0,4.6,1.56],94,71),detail:view(4,4,[],38,28),
    tags:[
      label('merkel_complex',[-11.53,-2.18,1.41],-1,'Меркель · SA1'),
      label('meissner',[.2,-3.75,4.12],1,'Мейснер · FA1'),
      label('pacinian',[16,-4.02,-15],1,'Пачини · FA2'),
      label('proper_digital_afferent',[-32.08,-2.57,-19.25],-1,'В пальцевой нерв'),
      tissueTag('epidermis',[24.25,-.2,14.05],1,'Эпидермис')
    ],
    chapters:[
      [0,'Три уровня чувствительности','Клетки Меркеля лежат в основании эпидермиса. Тельце Мейснера находится в сосочке дермы, тельце Пачини — глубже, в подкожной основе.',
        ['glabrous_finger_pad','epidermis','dermal_papilla','hypodermis']],
      [.108,'Касание','Нагрузка деформирует клетки и нервные окончания. Вход катионов вызывает местную деполяризацию. В комплексе Меркеля участвует канал PIEZO2.',
        ['merkel_cell','merkel_piezo2','mechanical_receptor_potential']],
      [.161,'Начало разряда','Изменение давления смещает пластинчатые клетки Мейснера. Когда возбуждение достигает порога, в афференте возникают импульсы.',
        ['meissner','meissner_lamellae','meissner_afferent','cutaneous_spike_initiation']],
      [.315,'Удержание','При неизменном вдавливании ответ Мейснера быстро затихает. Афферент комплекса Меркеля продолжает посылать более редкие импульсы.',
        ['merkel_complex','meissner_afferent']],
      [.607,'Короткая вибрация','Быстрые колебания передаются через пластинки тельца Пачини к осевому окончанию. Колебания и разряды показаны с разным замедлением.',
        ['pacinian','pacinian_lamellae','pacinian_afferent']],
      [.82,'Снятие давления','Изменение формы кожи вновь возбуждает афферент Мейснера. Импульсы от указательного пальца идут к спинномозговому узлу той же стороны.',
        ['meissner_afferent','proper_digital_afferent','dorsal_root_ganglion','touch_pain_laterality']]
    ],
    animate(u){
      const shake=hold(u,.608,.626,.79,.819)*Math.sin(TAU*(u-.608)/.04)
      const t=hold(u,.105,.238,.823,.916)*.863+.121*shake
      this.move(t)
      push(t,2.38*(1-hold(u,.018,.105,.916,.987)))
      const deep=hold(u,.51,.627,.815,.946)
      this.center=this.at(mix([-5.9,-1.43,5.25],[13.93,-2.22,-14.85],deep))
      this.caption=u<.108?'Гладкая кожа':u<.315?'Меркель и Мейснер':u<.607?'Давление · SA1':
        u<.82?'Вибрация · FA2':'Пальцевой нерв'
    }
  }
}


function arbor(s,slow){
  const g=s.organ,key='free_ending',afferent=slow?'c_nociceptor':'adelta_nociceptor'
  const rand=random(slow?250:876),x=slow?14:-14,sites=[]
  const terminal=mat(slow?0xff7954:0xf2bc2d),branches=mat(slow?0xe15031:0xde9325)
  const origin=[x,-2.16,-5.7],root=[x-.87,-1.64,-1.27]
  const points=(a,b,wiggle=.3)=>samples(5,t=>{
    const f=Math.sin(t*Math.PI)
    const p=mix(a,b,t)
    return [p[0]+wiggle*(rand()*2-1)*f,p[1]+wiggle*f*Math.sin(13*t),p[2]]
  })
  thread(g,branches,key,[origin,[x+.41,-2.06,-3.62],root],t=>.391-.081*t)
  for(const [i,d] of [-8.7,-3.78,1.52,6.51].entries()){
    const branch=[x+d*.62,-1.31-rand()*.52,1.32+Math.abs(d)*.212]
    thread(g,branches,key,[root,mix(root,branch,.56),branch],t=>.281-.066*t,11,8)
    if(i===2){
      const dermal=[x+7.86,-1.32,.42]
      thread(g,branches,key,[root,[x+1.23,-1.44,.0],[x+5.23,-1.2,-.37],dermal],t=>.221-.115*t)
      oval(g,branches,dermal,[.159,.148,.221],key,9)
    }
    const split=[x+d,-1.16-rand()*.35,5.39+rand()*1.94]
    thread(g,branches,key,points(branch,split,.5),t=>.235-.081*t,12)
    for(const side of [-1,1]){
      const end=[x+d+side*(1.12+.55*rand()),-.65-rand()*.46,9.46+rand()*2.75]
      const path=points(split,end,.762)
      thread(g,terminal,key,path,t=>.181-.098*t,16)
      const twig=path[3],tip=[twig[0]+.877*side,-.84,Math.min(11.25,twig[2]+.94)]
      thread(g,terminal,key,[twig,[tip[0]-.21*side,-.98,twig[2]+.24],tip],t=>.123-.071*t,7,6)
      oval(g,terminal,tip,[.1,.1,.152],key,8)
      oval(g,terminal,end,[.184,.174,.26],key,10).rotation.y=.31*side
      for(const p of [path[1],path[3]])oval(g,terminal,p,[.178,.175,.237],key,8)
      if(Math.abs(end[0]-x)<5.4)sites.push(end)
    }
  }
  if(slow){
    cable(s,afferent,[origin,[10.7,-1.81,-7.72],[7.28,-2.37,-12.88],[3.46,-2.47,-13.21],
      [-5.09,-2.16,-16.73],[-11.26,-2.67,-16.67],[-23.15,-2.26,-21.6],[-34,-2.38,-21.24],[-42,-2.03,-23.55]],
      .479,[.599,.673,.748],.201,{coating:1,color:0xe0502d})
    transduce(s,terminal,sites,'heat_nociceptor',u=>hold(u,.515,.595,.766,.841),0xff8b18)
  }else{
    cable(s,afferent,[origin,[-13.43,-2.27,-8.51],[-16.82,-2.3,-10.65],[-20.25,-2.1,-15.19],
      [-26.27,-1.91,-15.7],[-34,-2.67,-17.29],[-42,-2.19,-18.54]],
      .523,[.208,.256,.307],.044,{coating:1.381,period:7.2})
    transduce(s,terminal,sites,'mechanonociceptor',u=>hold(u,.129,.19,.298,.352))
  }
}

export function pain(s){
  skin(s)
  arbor(s,false)
  arbor(s,true)
  const press=probe(s,-14,'point'),warmth=probe(s,14,'heat')
  s.effects.push(u=>{
    const heat=hold(u,.447,.576,.771,.855)
    if(heat>0)s.glint([14,.3,16.35],4.63,.43*heat)
  })
  deform(s,padField(true))
  return {
    title:'Свободные нервные окончания',seconds:16,
    context:'Два учебных примера в коже пальца. И Aδ-, и C-волокна могут отвечать на разные виды стимулов. Ощущение боли формируется при обработке сигнала в ЦНС. Масштаб, темп и интервалы разрядов условны.',
    full:view(14,12,[0,4.6,1.76],94,71),detail:view(3,5,[],32,31),
    tags:[
      label('mechanonociceptor',[-15,-1.52,10.03],-1,'Давление'),
      label('heat_nociceptor',[15,-1.52,10.03],1,'Тепло'),
      label('adelta_nociceptor',[-19.8,-2.3,-14.53],-1,'Aδ · с миелином'),
      label('c_nociceptor',[7.28,-2.37,-12.88],1,'C · без миелина'),
      tissueTag('epidermis',[30.62,-.13,13.61],1,'Эпидермис')
    ],
    chapters:[
      [0,'Ветви без капсулы','Тонкие отростки входят между клетками эпидермиса. У волокна Aδ миелин заканчивается до чувствительных веточек. У C-волокна его нет.',
        ['free_ending','epidermis','adelta_nociceptor','c_nociceptor']],
      [.123,'Сильное местное давление','Слева заострённый контакт деформирует кожу. В высокопороговом механочувствительном окончании возникает входящий ток катионов.',
        ['mechanonociceptor','mechanical_receptor_potential']],
      [.208,'Ранний сигнал по Aδ','При достижении порога возникают потенциалы действия. По тонкому миелинизированному волокну возбуждение быстро идёт в сторону спинного мозга.',
        ['adelta_nociceptor','cutaneous_spike_initiation']],
      [.446,'Тепловой стимул','Справа нагрев открывает теплочувствительные каналы. Для этого примера выбрано окончание C-волокна с каналом TRPV1.',
        ['heat_nociceptor','free_ending']],
      [.599,'Более медленный сигнал по C','Вдоль немиелинизированного аксона возбуждение распространяется непрерывно. Такие волокна часто связаны с медленным жгучим ощущением.',
        ['c_nociceptor','cutaneous_spike_initiation']],
      [.835,'К заднему рогу','Афферент входит в спинной мозг со стороны раздражения. После переключения в заднем роге восходящий путь переходит на другую сторону.',
        ['proper_digital_afferent','dorsal_root_ganglion','touch_pain_laterality']]
    ],
    animate(u){
      const t=hold(u,.121,.207,.311,.393),heat=hold(u,.447,.576,.771,.855)
      this.move(t)
      press(t,2.53*(1-hold(u,.033,.122,.393,.469)))
      warmth(0,2.59*(1-hold(u,.382,.466,.812,.899)),heat)
      const transfer=hold(u,.365,.519,.87,1)
      const along=hold(u,.754,.889,.899,1)
      this.center=this.at(mix(mix([-14,-1.52,6.1],[14,-1.52,6.1],transfer),[-4.82,-2.13,-13.9],along))
      this.caption=u<.123?'Кожа пальца':u<.446?'Давление · Aδ':u<.835?'Тепло · C':'Чувствительный путь'
    }
  }
}


const slope=.219,hx=z=>slope*z,hy=-2.24
const hairAxis=(z,r,a)=>[hx(z)+r*Math.sin(a),hy+r*Math.cos(a),z]
const follicleR=z=>3.63+1.53*Math.exp(-(((z+17.25)/3.48)**2))+.793*step(z,5.4,9.5)
const shaftR=z=>1.29-.22*step(z,5.5,24)-.912*step(z,24,32.4)

function follicle(s){
  const g=s.organ,key='hair_follicle',tube=mat(0xe4b88b),edge=mat(0x9a564f),rim=mat(0xf1d1b2)
  const nucleus=mat(0x8e5456),cortex=mat(0x573127,{roughness:.37}),cuticle=mat(0x925434)
  const sheath=(m,arc,r,z0,z1)=>{
    const point=(t,v)=>{
      const z=z0+(z1-z0)*t
      return hairAxis(z,r(z),(v*2-1)*arc)
    }
    surface(g,m,52,24,point,key)
    for(const v of [0,1])thread(g,m,key,samples(20,t=>point(t,v)),.16,30)
  }
  sheath(edge,2.52,follicleR,-18.54,8.9)
  sheath(tube,2.47,z=>follicleR(z)-.47,-18.49,8.96)
  sheath(rim,2.19,z=>2.18+.28*Math.sin(.28*z),-16.41,6.3)
  for(const sign of [-1,1]){
    for(let i=0;i<16;i++){
      const z=-16.98+1.58*i
      const p=hairAxis(z,follicleR(z)-.31,sign*2.519)
      oval(g,nucleus,p,[.229,.234,.526],key,9).rotation.y=.192
    }
  }
  for(const [z,r] of [[8.9,follicleR(8.9)]]){
    thread(g,rim,key,samples(35,u=>hairAxis(z,r-.25,(u*2-1)*2.5)),.336,39,10)
  }
  const bulb=[hx(-17.85),hy,-17.85]
  oval(g,tube,bulb,[5.02,4.77,4.78],key,26).rotation.y=.191
  oval(g,edge,[bulb[0]+.03,hy-4.25,-18.46],[3.38,1.43,3.24],key,26)
  oval(g,rim,[bulb[0]-.23,hy-5.31,-20.3],[1.66,1.12,2.38],key,18)
  for(let i=0;i<15;i++){
    const a=TAU*i/15
    oval(g,nucleus,[bulb[0]+Math.sin(a)*3.49,hy-4.01,-17.77+2.99*Math.cos(a)],[.245,.34,.414],key,10).rotation.y=a
  }
  thread(g,cortex,key,samples(23,t=>hairAxis(-16.8+t*49.2,0,0)),t=>shaftR(-16.8+t*49.2),69,20)
  // The cuticle follows the inclined shaft, becoming finer near the tip.
  for(let j=0;j<29;j++){
    const z=8.52+.775*j
    thread(g,cuticle,key,samples(16,t=>hairAxis(z+.19*Math.sin(TAU*t),shaftR(z)+.014,TAU*t)),
      .04,18,5)
  }
  for(let i=0;i<7;i++){
    const a=2.27+.268*i
    thread(g,cuticle,key,samples(21,t=>{
      const z=-15.92+47.2*t
      return hairAxis(z,shaftR(z)+.007,a+.16*Math.sin(.28*z))
    }),.036,32,5)
  }
}
function palisade(s){
  const g=s.organ,key='lanceolate_ending',afferent='hair_abeta_afferent'
  const blade=warm(),axon=mat(0xeea329),support=mat(0x51b2a7),core=mat(0x256969)
  const origin=[-7.63,-3.93,-6.41],sites=[]
  for(let j=0;j<12;j++){
    const a=1.493+.3*j,bottom=-2.47+.36*Math.sin(1.38*j),top=5.56+.59*Math.sin(j*.971)
    const p=(z,d=0,h=0)=>hairAxis(z,follicleR(z)+.296+h,a+d+.035*Math.sin((z+j)*.78))
    const b=p(bottom),tip=p(top)
    const foot=mix(origin,b,.48)
    foot[1]=Math.min(-3.23,(b[1]+origin[1])*.5-1.6)
    foot[2]-=.79+.35*Math.cos(a)
    const path=[origin,[origin[0]+(b[0]-origin[0])*.28,foot[1]+.3,origin[2]+.16],foot,
      [b[0]-.31,b[1]-.19,b[2]-1.12],b]
    thread(g,axon,key,path,t=>.228-.118*t,15,7)
    thread(g,blade,key,samples(8,t=>p(bottom+(top-bottom)*t)),
      t=>.104+.214*Math.sin(Math.PI*t)**.66,18,10)
    oval(g,blade,tip,[.113,.113,.154],key,9)
    for(const d of [-.096,.096]){
      thread(g,support,key,samples(8,t=>p(bottom-.26+(top+.39-bottom)*t,d,-.015)),
        t=>.064+.073*Math.sin(Math.PI*t),15,7)
    }
    if(j%2===0)oval(g,core,p(bottom+.72,.108,-.052),[.209,.181,.537],key,10).rotation.y=.203
    if([3,5,8].includes(j))sites.push(p(3.1,0,.25))
  }
  cable(s,afferent,[origin,[-11.4,-3.58,-7.12],[-15.72,-2.61,-10.25],
    [-17.15,-2.13,-14.5],[-21.74,-2.23,-16.54],[-28.33,-2.56,-16.85],
    [-35.13,-2.25,-20.33],[-42,-2.36,-20.18]],.618,
    [.245,.284,.329,.381,.69,.74,.781],.136)
  transduce(s,blade,sites,'mechanical_receptor_potential',u=>
    hold(u,.171,.221,.374,.456)+hold(u,.641,.691,.786,.846))
}

// Integrate tangent angles along the exposed shaft. Bending preserves its
// axis length. Below the epidermis the displacement tapers towards the bulb.
function bend(x,y,z,t){
  const r=x-hx(z),weight=t*(1-step(Math.hypot(r,Math.max(0,y)),5.8,14.4))
  if(z<=9)return [x+1.25*weight*step(z,-10.4,9),y,z]
  const segment=(z-9)*Math.hypot(1,slope),turn=weight*.646*(z-9)/23.4
  const rest=Math.atan(slope),theta=rest+.082*weight+turn*.5
  const chord=segment*(turn?Math.sin(turn*.5)/(turn*.5):1)
  const cross=(theta+turn*.5-rest)*step(z,9,10.4)
  return [hx(9)+1.25*weight+chord*Math.sin(theta)+r*Math.cos(cross),y,
    9+chord*Math.cos(theta)-r*Math.sin(cross)]
}
export function hair(s){
  skin(s,true)
  follicle(s)
  palisade(s)
  const stylus=group(s.tools),tip=mat(0xe4ddbb),barrel=mat(0x73a0ad,{roughness:.338}),trim=mat(0x326071)
  const key='hairy_skin'
  oval(stylus,tip,[0,0,0],[2.43,2.43,2.43],key,24)
  thread(stylus,tip,key,[[-4.37,0,0],[0,0,0]],t=>2.43-.57*(1-t)*(1-t),14,24)
  thread(stylus,barrel,key,[[-11.6,0,0],[-3.85,0,0]],t=>2.07+.56*Math.sin(Math.PI*t)**.64,24,24)
  for(const x of [-10.36,-9.41,-4.59]){
    thread(stylus,trim,key,[[x-.18,0,0],[x+.18,0,0]],2.62,3,24)
  }
  consolidate(stylus)
  deform(s,bend,3)
  return {
    title:'Движение волоса',seconds:13,
    context:'Участок кожи предплечья. Часть оболочек фолликула открыта. Размеры веточек и интервалы разрядов условны. Показан один из вариантов быстрого тактильного ответа.',
    full:view(14,10,[0,3,6.3],94,79),detail:view(7,6,[],27,29),
    tags:[
      label('lanceolate_ending',[.15,-6.41,2.67],-1,'Ланцетовидные окончания'),
      label('hair_follicle',[-2.81,-4.08,-11],1,'Фолликул'),
      label('hair_abeta_afferent',[-21.74,-2.23,-16.54],-1,'Афферент Aβ'),
      label('hair_follicle',[hx(20),hy,20],1,'Стержень волоса')
    ],
    chapters:[
      [0,'Волос как рычаг','Стержень выходит над поверхностью кожи. Вдоль верхней части фолликула лежат узкие ланцетовидные окончания.',
        ['hairy_skin','hair_follicle','lanceolate_ending']],
      [.163,'Лёгкое отклонение','Изгиб стержня передаётся стенке фолликула. Деформация окончаний открывает механочувствительные каналы и создаёт местный потенциал.',
        ['hair_follicle','mechanical_receptor_potential']],
      [.245,'Разряд афферента Aβ','Достигнув порога, возбуждение распространяется от фолликула по чувствительному волокну в сторону спинного мозга.',
        ['hair_abeta_afferent','cutaneous_spike_initiation']],
      [.445,'Пауза в движении','При постоянном отклонении волоса в этом быстро адаптирующемся афференте разряды затихают.',
        ['hair_abeta_afferent','lanceolate_ending']],
      [.641,'Освобождение волоса','Стержень выпрямляется, стенка снова смещается. Изменение деформации вызывает новую серию импульсов.',
        ['hair_follicle','hair_abeta_afferent']],
      [.857,'Другой вид ответа','На мягкое поглаживание волосистой кожи могут отвечать и медленные C-тактильные афференты. Их окончания на этом срезе не изображены.',
        ['hair_ct_afferent']]
    ],
    animate(u){
      const t=hold(u,.158,.421,.641,.792)
      this.move(t)
      const z=24.1+8.29*hold(u,.536,.641,.731,.927)
      const p=this.at([hx(z),hy,z])
      const theta=Math.atan(slope)+t*(.082+.646*(z-9)/23.4)
      const reach=2.43+shaftR(z)
      const contact=hold(u,.016,.158,.641,.823)
      stylus.position.fromArray(mix([-6.66,hy,24.49],
        [p[0]-reach*Math.cos(theta),p[1],p[2]+reach*Math.sin(theta)],contact))
      stylus.position.z+=6.84*hold(u,.641,.68,.776,.897)
      stylus.rotation.y=theta
      this.center=this.at([-.931,-3.97,3.02])
      this.caption=u<.163?'Кожа предплечья':u<.445?'Отклонение · Aβ':u<.641?'Удержание':
        u<.857?'Возврат · Aβ':'Мягкое поглаживание'
    }
  }
}
