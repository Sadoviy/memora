import * as T from './three.mjs'
import {TAU,cloud,label,mat,surface} from './micro-geometry.mjs'
import {cable,hold,mix,oval,random,samples,step,thread} from './receptor-geometry.mjs'
import {cellular,channels,colors,cytoplasm,flux,line,shell,still,tonic,view,voltage} from './fine-bio.mjs'

const retina='retinal_section',pigment='retinal_pigment_epithelium',cone='cone_photoreceptor'
const rod='rod_photoreceptor',on='cone_on_bipolar',off='cone_off_bipolar'
const dark='photoreceptor_dark_current',photo='photon_capture',light='photoreceptor_light_response'
const nerve='retinal_ganglion_spikes'
const y=-4.53
const arrival=u=>hold(u,.232,.257,.613,.667)
const captured=u=>hold(u,.247,.325,.637,.733)
const glutamate=u=>1-.934*hold(u,.299,.366,.68,.764)
const contrast=u=>hold(u,.331,.422,.728,.824)
const ganglion=u=>hold(u,.386,.464,.747,.851)
const rebound=u=>hold(u,.731,.816,.863,.978)

// Optics and the neural wave run in opposite directions. A thin transparent
// beam illuminates a single cone from the vitreous side. The moving leading
// and trailing edges have deliberately exaggerated travel times.
function photons(s){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{phase:{value:0}},
    vertexShader:`
      varying vec3 p;
      void main(){
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float phase;
      varying vec3 p;
      void main(){
        float z=(p.z+34.)/62.;
        float radius=2.5-z*1.35;
        float falloff=exp(-2.2*p.x*p.x/(radius*radius));
        float arrival=phase-.1-.132*z;
        float t=smoothstep(.0,.021,arrival)*(1.-smoothstep(.38,.424,arrival));
        float a=t*falloff*(.185+.16*pow(.5+.5*cos(arrival*128.),7.));
        gl_FragColor=vec4(.48,.91,1.,a);
      }`
  })
  const beam=surface(s.content,m,1,1,(u,v)=>[8*u-4,y-3.39,-34+62*v])
  beam.renderOrder=2
  s.effects.push(u=>{
    m.uniforms.phase.value=u
    const a=arrival(u)
    if(a>.003)s.glint([0,y-1.6,26.64],1.61,.71*a)
  })
  const rays=cloud(s.content,0xb7eaff,24,photo,1.31)
  s.effects.push(u=>{
    rays.mesh.count=0
    for(let i=0;i<58;i++){
      const t=(u-.1-i*.0072)/.132,a=TAU*i*.371
      if(t<0||t>1)continue
      const x=1.613*Math.cos(a)*(1-.58*t)
      rays.add(x,y-2.37+.49*Math.sin(a),-34+61.75*t,.091,.091,.395)
    }
    rays.finish()
  })
}

function adjacent(s,org){
  const g=s.back,rand=random(174)
  const slate=cytoplasm(0x75445e),violet=cytoplasm(0x643748),grain=mat(0x412d42),extensions=mat(0x804257)
  for(let i=-5;i<=5;i++){
    const x=i*4.85
    for(const j of [0,1,2]){
      const z=33.46+.33*Math.sin(x*.48+j),h=-3.52+j*5.31
      oval(g,i%2?slate:violet,[x,h,z],[3.173,3.54,2.25],pigment,14)
      for(let k=0;k<8;k++){
        const d=rand()-.5
        oval(g,grain,[x+d*4.19,h-3.12,z+rand()-.47],[.178,.122,.292],pigment,8).rotation.y=d*.89
      }
      for(let k=0;k<4;k++){
        const dx=(k-1.5)*1.103,w=x+dx
        thread(g,extensions,pigment,[[w,h-.142,32.84],[w-.317,h-.319,31.12],
          [w+.23*rand(),h-.39,29.24-rand()]],t=>.294-.151*t,7,6)
      }
    }
  }
  const shaft=cytoplasm(0x698c9b),body=cytoplasm(0x9a8da4),discs=mat(0xb0c6b7)
  const peer=cytoplasm(0x965c78),neurite=mat(0xb78985),lower=cytoplasm(0xa06267),cortex=cytoplasm(0x975565)
  const net=mat(0x926b77),cellMat=cytoplasm(0x839da3)
  for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
    if(!j&&Math.abs(i)<1)continue
    const x=i*4.62+(j?1.06:0)+.38*Math.sin(i*3.93+j),h=1.06+5.33*j+rand()*.65
    const isRod=(i+2*j)%3!==0,key=isRod?rod:cone
    const r=isRod?1.215:1.72,z0=(isRod?17.87:21.74)+.966*Math.sin(2.53*i+j),z1=31.64
    const at=z=>[x,h,z]
    const strip=isRod?shaft:peer
    thread(g,strip,key,[at(z0),at(z1)],t=>isRod?r:r*(1-.64*t),21,13)
    for(let k=0;k<(isRod?15:11);k++){
      const t=(k+.5)/(isRod?15:11),z=z0+(z1-z0)*t
      const rx=isRod?r:r*(1-.64*t)
      thread(g,discs,key,samples(8,u=>[x+rx*Math.sin(u*Math.PI*1.36-2.14),h-rx*Math.cos(u*Math.PI*1.36-2.14),z]),.064,8,5)
    }
    const base=9.31+rand()*.917
    thread(g,body,key,[at(base),at(z0)],u=>.681+.48*Math.sin(Math.PI*u),13,10)
    oval(g,strip,at(base+2.35),[1.79,1.56,2.74],key,13)
    org.nucleus(g,key,[x,h-1.13,base+2.4],[1.13,.661,1.62],0,false)
    const z=6.01+.51*Math.sin(2.42*i)
    thread(g,strip,key,[at(base),[x+.36,h,z+1.11],at(z)],t=>.422+.64*step(t,.68,1),10)
    if(!j&&Math.abs(i)<3)continue
    const mid=[x,h+1.62,-2.16+1.73*Math.sin(i)]
    const target=[x+rand()*1.53,h+1.03,-13.68]
    thread(g,neurite,retina,[at(z),[x-1.07,h+1.36,z-1.43],mid,[x+.74,h+1.2,-9.41],target],.224,23)
    oval(g,cellMat,mid,[1.72,1.34,2.82],retina,14)
    org.nucleus(g,retina,[x,mid[1]-.89,mid[2]],[1.14,.633,1.44],0,false)
    for(let k=0;k<4;k++){
      const a=k-1.5
      thread(g,net,retina,[target,[x+.68*a,h,-14.5],[x+1.38*a,h-.46,-15.58+rand()*1.36]],.092,7,5)
    }
    if(i%2!==0)continue
    const [X,Y,Z]=[x,h+1.43,-22.29-.67*Math.cos(i)]
    oval(g,lower,[X,Y,Z],[3.147,2.32,3.15],retina,15)
    org.nucleus(g,retina,[X,Y-1.92,Z],[1.84,.93,1.74],0,false)
    for(let k=0;k<4;k++){
      const w=k-1.5
      thread(g,net,retina,[[X,Y,Z],[X+1.28*w,Y-.47,-18.48],[X+3*w,Y-.88,-16.39+rand()]],.172,8)
    }
    thread(g,cortex,retina,[[X,Y,Z],[X-.686,Y,-26.44],[(X-27)/2,Y,-28.64-j*1.67],[-28.35,Y,-29.89-j*1.56]],
      .336,19,7)
  }
  for(const z of [-17.69,-13.82,3.53,7.36])for(let i=0;i<5;i++){
    const a=i*1.16+z
    thread(g,net,retina,samples(18,t=>[t*49.16-24.58,4.76+.97*Math.sin(t*21+a),
      z+2.27*Math.sin(a)+.72*Math.cos(t*33+i)]),.091+rand()*.035,24,5)
  }
}

function photoreceptor(s,org){
  const g=s.organ,m=cytoplasm(0x3aa991),deck=cytoplasm(0x56c2ad),rim=mat(0xa5dfb2)
  const rx=t=>1.981-1.12*t
  shell(g,m,cone,line([0,y,22.69],[0,y,31.48]),rx,rx,2.12,26)
  for(let i=0;i<19;i++){
    const t=(i+.5)/19,z=22.69+8.79*t,r=rx(t)
    oval(g,i%3?deck:rim,[0,y,z],[r-.025,r-.032,.149],photo,17)
  }
  thread(g,m,cone,[[0,y,21.13],[-.196,y,22.22],[0,y,22.8]],.601,8,12)
  const shaft=t=>.65+1.633*Math.sin(Math.PI*t)**.54
  shell(g,m,cone,line([0,y,14.61],[0,y,21.71]),shaft,shaft,2.24,21)
  for(let i=0;i<9;i++){
    const x=(i%3-1)*.84,z=16.48+Math.floor(i/3)*1.56
    org.mito(g,cone,[x,y-.58+.17*Math.sin(1.23*i),z],.863,.23*Math.cos(1.46*i))
  }
  oval(g,m,[0,y,12.84],[2.67,2.376,3.26],cone,23)
  org.nucleus(g,cone,[0,y-1.64,12.84],[1.863,1.17,2.123])
  thread(g,m,cone,[[0,y,10.43],[.19,y,8.48],[0,y,6.42]],t=>.626+.71*step(t,.63,1),15,13)
  oval(g,m,[0,y,6.43],[3.187,2.242,1.349],cone,23)
  for(let i=0;i<9;i++)oval(g,rim,[(i-4)*.478,y-1.852,6.14+.26*Math.cos(i*.83)],[.15,.22,.186],cone,9)
  const cng=[],sodium=[],potassium=[]
  for(const sign of [-1,1]){
    for(const z of [24,26.75,29.23]){
      const x=sign*rx((z-22.69)/8.79)
      cng.push([x,y-.682,z])
      sodium.push(t=>[x+sign*(1.68-2.41*t),y-.687,z+.19*Math.sin(Math.PI*t)])
    }
    for(const z of [16.93,19.37]){
      potassium.push(t=>[sign*(1.39+2.27*t),y-.91,z+.27*Math.sin(Math.PI*t)])
    }
  }
  channels(s,dark,cng,u=>1-captured(u),'x',.176)
  flux(s,dark,colors.inward,sodium,u=>1-captured(u),{copies:3,r:.126,rate:12})
  flux(s,dark,0xf2a4d6,potassium,()=>1,{copies:3,r:.142,rate:14})
  flux(s,dark,colors.glutamate,[-1.59,-.84,-.32,.68,1.38,1.84].map(x=>
    t=>[x-.098*Math.sin(7*t),y-.93,5.63-1.38*t]),glutamate,{copies:3,r:.132,rate:14})
  voltage(s,m,u=>.3-1.29*captured(u))
  voltage(s,deck,u=>.21-1.21*captured(u))
}

function circuit(s,org,positive){
  const g=s.organ,k=positive?on:off,sign=positive?-1:1
  const body=cytoplasm(positive?0x3db0aa:0xcd746a),gang=cytoplasm(positive?0x499c98:0xca7255)
  const glia=mat(0xf5c493)
  const x=sign*6.37,bx=sign*8.46,z=positive?-15.51:-12.61
  const pick=[x,y,-3.18],tip=[sign*6.83,y-.34,z]
  oval(g,body,pick,[2.684,2.51,3.317],k,22).rotation.y=sign*.12
  org.nucleus(g,k,[x,y-1.918,-3.19],[1.725,1.16,2.05],sign*.12)
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.49
    const end=[sign*(positive?.893:1.431)+a,y-.91,4.34+.172*Math.sin(i)]
    thread(g,body,k,[[x+a*.27,y,-.92],[x*.75+a*.34,y-.28,1.73],
      [x*.41+a,y-.82,2.66+.23*i],end],t=>.398-.175*t,15,9)
    oval(g,body,end,[.351,.371,.416],k,11)
  }
  thread(g,body,k,[[x-.77*sign,y,-5.64],[x-.85*sign,y,-8.51],tip],t=>.413+.536*step(t,.69,1),17,10)
  oval(g,body,tip,[2.03,1.52,1.116],k,19)
  for(let i=0;i<7;i++)oval(g,glia,[tip[0]-.93+.319*i,tip[1]-1.29,z-.2+.23*Math.cos(i)],[.16,.19,.16],k,8)
  const signal=u=>positive?contrast(u):1-contrast(u)
  voltage(s,body,u=>positive?1.36*signal(u)-.459:.23-1.19*contrast(u)+.65*rebound(u))
  flux(s,k,colors.glutamate,[-1.13,-.436,.346,1.052].map(a=>t=>[tip[0]+a+.184*Math.sin(t*6.17),
    tip[1]-.41,z-.91-1.31*t]),u=>.09+.91*signal(u),{copies:3,rate:12,r:.125})
  const soma=[bx,y,-23.32]
  oval(g,gang,soma,[4.17,3.621,3.944],nerve,25)
  org.nucleus(g,nerve,[bx,y-2.79,-23.45],[2.351,1.567,2.544],.16*sign)
  for(let i=0;i<3;i++)org.mito(g,nerve,[bx+(i-1)*1.69,y-2.03,-20.71+.128*i],.598,(i-1)*.81)
  for(let j=0;j<5;j++){
    const a=(j-2)*.801
    const end=[tip[0]+a,y-.86,z-2.09-.38*Math.abs(a)*.28]
    const branch=[bx+a*1.118,y-.64,-19.142+.288*Math.sin(j)]
    thread(g,gang,nerve,[soma,branch,[tip[0]+a*1.19,y-.85,z-2.873],end],t=>.418-.207*t,17,8)
    oval(g,gang,end,[.42,.375,.327],nerve,11)
    const dx=j<2?-1:1
    thread(g,gang,nerve,[branch,[branch[0]+dx*1.17,y,-17.628],
      [branch[0]+dx*2.236,y+.51,-16.832+.613*Math.sin(j)]],t=>.212-.11*t,9)
  }
  const origin=[bx-.19,y,-27.354],depth=positive?-29.09:-32.24
  thread(g,gang,nerve,[soma,[bx+.26,y,-26.03],origin],t=>1.81-1.177*t,12,10)
  const rate=u=>positive?2.54+11.47*ganglion(u):3.761-3.391*ganglion(u)+11.317*rebound(u)
  cable(s,nerve,[origin,[bx-1.657,y-.291,depth+.218],[bx-6.75,y-.4,depth-.086],
    [-20.67,y-.38,depth],[-31.09,y,depth-.383]],.531,tonic(rate,positive?8:6),positive?.071:.13,
    {coating:1,color:positive?0x61b8a7:0xd77969})
  voltage(s,gang,u=>positive?.83*ganglion(u):-.69*ganglion(u)+.74*rebound(u))
}

export function vision(s,start){
  const org=cellular()
  adjacent(s,org)
  photoreceptor(s,org)
  photons(s)
  circuit(s,org,true)
  circuit(s,org,false)
  still(s)
  const eye=start.startsWith('retina_')?(start.endsWith('_l')?'левого глаза':'правого глаза'):''
  const part=start.startsWith('retina_nasal_')?'Волокна носовой половины сетчатки переходят на другую сторону в зрительном перекрёсте.':
    start.startsWith('retina_temporal_')?'Волокна височной половины остаются на своей стороне в зрительном перекрёсте.':
      'В зрительном перекрёсте меняют сторону волокна носовой половины сетчатки.'
  return {
    title:'Ответ сетчатки на свет',seconds:19,
    context:'Участок сетчатки '+(eye?eye+' ':'')+'вне центра ямки. Показаны две ветви от одной колбочки. Потепление окраски означает деполяризацию, сдвиг к голубому — гиперполяризацию. Время и размеры условны. '+part,
    full:view(11,7,[-1.84,0,1.56],73,80),detail:view(5,3,[],35,32),
    tags:[
      label(cone,[1.34,y-1.88,21.86],1,'Колбочка'),
      label(on,[-6.37,y-2.71,-3.172],-1,'ON-биполяр'),
      label(off,[6.37,y-2.71,-3.172],1,'OFF-биполяр'),
      label(nerve,[8.46,y-3.44,-23.32],1,'Ганглиозная клетка'),
      label(nerve,[-22,y-.4,-29.11],-1,'К диску нерва'),
      {...label(rod,[-9.24,.23,24.721],-1,'Палочка'),tissue:true},
      {...label(pigment,[10.56,-5.46,33.41],1,'Пигментный эпителий'),tissue:true}
    ],
    chapters:[
      [0,'Темновой ток','В наружный сегмент колбочки через открытые CNG-каналы входят Na⁺ и Ca²⁺. Из внутреннего сегмента выходит K⁺. Окончание выделяет глутамат.',
        [retina,cone,dark]],
      [.099,'Свет проходит через сетчатку','Со стороны стекловидного тела свет проходит через внутренние слои к наружному сегменту колбочки у пигментного эпителия.',
        [retina,pigment,cone]],
      [.231,'Захват света','Зрительный пигмент активирует трансдуцин и PDE6. Концентрация цГМФ падает. Часть CNG-каналов закрывается, вход катионов уменьшается.',
        [photo,dark,light]],
      [.29,'Колбочка гиперполяризуется','Выход K⁺ продолжается. Мембранный потенциал становится более отрицательным. Зелёные точки в синаптической щели показывают снижение выделения глутамата.',
        [light,cone]],
      [.345,'Два ответа на один стимул','У ON-биполяра снижение действия глутамата через mGluR6 открывает TRPM1 и вызывает деполяризацию. OFF-биполяр гиперполяризуется.',
        [on,off]],
      [.443,'Выход ганглиозной клетки','В начале аксона ON-клетки учащаются разряды. Оба аксона идут в одном направлении к диску зрительного нерва этого глаза.',
        [nerve,'retinal_nasal_temporal']],
      [.661,'Центр поля темнеет','Темновой ток восстанавливается. Выделение глутамата колбочкой возрастает. Теперь сильнее отвечает OFF-ветвь.',
        [dark,on,off,nerve]],
      [.905,'Палочки рядом','При слабом свете важен другой путь через палочковый ON-биполяр и амакриновую клетку AII. Здесь показана колбочковая цепь.',
        [rod,'rod_on_bipolar','aii_amacrine']]
    ],
    animate(u){
      const synapse=step(u,.246,.368),out=step(u,.375,.52),reset=step(u,.844,1)
      this.center=mix(mix(mix([0,y,21.04],[0,y,1.54],synapse),[-2.23,y,-19.45],out),[0,y,21.04],reset)
      this.caption=u<.099?'Колбочка · темнота':u<.29?'Световой стимул':u<.443?'Колбочка и биполяры':
        u<.661?'ON · больше импульсов':u<.905?'OFF · потемнение':'Сетчатка'
    }
  }
}
