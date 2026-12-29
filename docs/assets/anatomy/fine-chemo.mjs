import * as T from './three.mjs'
import {TAU,attach,label,mat,surface} from './micro-geometry.mjs'
import {consolidate} from './micro-tissue.mjs'
import {cable,group,hold,mix,oval,random,samples,step,thread} from './receptor-geometry.mjs'
import {cellular,channels,colors,cytoplasm,flux,line,sheet,shell,sq,still,view,voltage} from './fine-bio.mjs'

const ep='olfactory_epithelium',neuron='olfactory_receptor_neuron',cilia='olfactory_sensory_cilia'
const cascade='olfactory_receptor_cascade',chloride='olfactory_chloride_amplification',adapt='olfactory_adaptation'
const spike='olfactory_first_spike',glom='olfactory_glomerulus',mitral='olfactory_mitral_cell',tufted='olfactory_tufted_cell'

// Molecular icons deliberately omit atomic details. Their paths stop at the
// extracellular receptor, and no ligand is carried down the axon.
function ligand(s,key,from,to,approach,bound,leave,delay=0){
  const g=group(s.content),m=mat(0xe98642,{emissive:0xec8545,emissiveIntensity:.31})
  oval(g,m,[0,0,0],[.462,.434,.461],key,13)
  for(const p of [[.42,-.071,.223],[-.26,.092,.408],[-.289,-.09,-.349]]){
    oval(g,m,p,[.292,.292,.292],key,11)
  }
  consolidate(g)
  s.effects.push(u=>{
    const v=u-delay
    const f=step(v,approach,bound),w=step(v,leave,leave+.11)
    const p=mix(from,to,f)
    p[0]+=(1-f)*.563*Math.sin((u+delay)*38)+w*1.954
    p[2]+=w*(from[2]-to[2])*.34
    g.position.fromArray(p)
    g.rotation.y=4.37*f+1.23*w
    const size=hold(v,approach-.034,approach+.031,leave,leave+.098)
    g.visible=size>.002
    g.scale.setScalar(size)
  })
}
const curve=(x,y)=>.00186*sq(x)+.247*Math.sin(.163*x+.211*y)
function plate(g,key,x,y,z,width,height,depth,holes,color){
  const contour=new T.Shape()
  const w=width*.5,h=height*.5,r=1.44
  contour.moveTo(-w+r,-h)
  for(let i=1;i<=27;i++)contour.lineTo((w-r)*(i*2/27-1),-h)
  contour.quadraticCurveTo(w,-h,w,-h+r)
  contour.lineTo(w,h-r);contour.quadraticCurveTo(w,h,w-r,h)
  for(let i=1;i<=27;i++)contour.lineTo((w-r)*(1-i*2/27),h)
  contour.quadraticCurveTo(-w,h,-w,h-r)
  contour.lineTo(-w,-h+r);contour.quadraticCurveTo(-w,-h,-w+r,-h)
  for(const [a,b,R,H] of holes){
    const p=new T.Path()
    p.absellipse(a,b,R,H,0,TAU,true)
    contour.holes.push(p)
  }
  const geo=new T.ExtrudeGeometry(contour,{depth,bevelEnabled:true,bevelSegments:2,
    bevelThickness:.221,bevelSize:.201,steps:1,curveSegments:13})
  geo.translate(x,y,z)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+curve(p.getX(i),p.getY(i)))
  geo.computeVertexNormals()
  attach(g,geo,color,key)
}

function epithelium(s,org){
  const g=s.back,rand=random(7201)
  const rose=cytoplasm(0xbc796c),support=cytoplasm(0x986877),soma=cytoplasm(0x887794)
  const axon=mat(0xd79057),velvet=mat(0xd1a57d),cell=mat(0x9b6567),bone=cytoplasm(0xe2c192)
  plate(g,spike,0,.25,1.634,57.48,18.58,2.073,[[-18,1.74,4.52,4.35],[-1,-3.22,5.6,4.55],
    [16.43,1.83,4.73,4.51],[-9.21,4.31,1.611,1.587],[7.873,4.131,1.416,1.69],
    [8.862,-5.411,1.372,1.822],[-23.924,-4.21,1.63,2.4],[24.422,-2.16,1.621,2.423]],bone)
  const vessel=mat(0xb78d74)
  for(let i=0;i<84;i++){
    const x=rand()*52-26,z=2.19+.78*rand()+curve(x,-9.053)
    oval(g,vessel,[x,-9.053,z],[.18+.311*rand(),.082,.182+.139*rand()],spike,8)
  }
  for(const j of [0,1])for(let i=-5;i<=5;i++){
    const x=i*4.74+j*.867,y=j?5.137:.203
    const receptor=(i+j)%2===0
    const p=[x,y,-24.26],v=[x+.62*rand(),y,-12.1+2.94*Math.sin(1.71*i)],t=[x+.27,y,-4.96]
    if(receptor){
      thread(g,soma,ep,[p,[x-.64,y,-20.3],v,t],a=>.612+.221*Math.cos(a*TAU),19,10)
      oval(g,soma,v,[1.923,1.892,3.664],ep,16)
      org.nucleus(g,ep,[v[0],y-1.292,v[2]],[1.281,.87,2.02],.08,false)
      oval(g,soma,p,[1.087,1.079,1.013],ep,13)
      for(let k=0;k<6;k++){
        const a=TAU*k/6
        thread(g,velvet,ep,samples(9,u=>[x+5.73*Math.cos(a)*u,y+3.46*Math.sin(a)*u,
          p[2]-.98-1.52*step(u,0,.32)+.33*Math.sin(9*u+i+k)]),u=>.162-.091*u,14,6)
      }
      const hole=x>7?16.43:x< -7?-18:-1,hy=hole===-1?-3:1.75
      const a=hole+.55*(j-.5)+.672*Math.cos(i)
      const b=hy+.42*Math.sin(1.132*i)+.43*j
      thread(g,axon,ep,[t,[x+.589,y,-2.36],[a,b,.928],[a,b,4.69],[hole-1,b,8.12],[hole+1,b,12.92]],
        .242,27,8)
    }else{
      thread(g,support,ep,[p,[x+.48,y,-18.68],[x-.56,y,-11.54],t],
        u=>1.814+.421*Math.cos(4.4*u),22,14)
      org.nucleus(g,ep,[x+.324,y-1.416,-18.15+1.281*rand()],[1.42,.911,2.162],.06,false)
      for(let k=0;k<6;k++){
        const h=x-.938+.373*k
        thread(g,velvet,ep,[[h,y,-23.86],[h+.186,y,-25.96-.47*rand()]],.091,4,5)
      }
    }
    const a=1.54*Math.sin(i+3.71*j)
    oval(g,rose,[x+a,y,-5.56],[2.217,2.28,1.591],ep,13)
    oval(g,cell,[x+a+.257,y-1.763,-5.75],[1.24,.699,.893],ep,11)
  }
  const mucus=(u,v,t)=>{
    const x=u*54.78-27.39,y=v*20.17-11.27
    return [x,y,-30.68+t*5.719+.429*Math.cos(.323*x+.61*y)+.194*Math.cos(.432*y)]
  }
  sheet(g,ep,0x68b4c3,mucus,42,19,.218)
  const ripple=mat(0x84aeb1,{transparent:true,opacity:.542,depthWrite:false})
  for(const v of [.033,.47,.86])thread(g,ripple,ep,samples(30,u=>mucus(u,v,.037)),.073,46,6)
  const membrane=mat(0xdb9277)
  for(const z of [-24.18,-4.394]){
    for(const j of [-1,1]){
      const x=j*14.49
      thread(g,membrane,ep,samples(22,t=>[x+j*(21.34*t-10.67),-1.452,z+.236*Math.cos(28*t)]),.371,32,8)
    }
  }
}

const odor=u=>hold(u,.127,.234,.751,.818)
const current=u=>hold(u,.17,.252,.774,.851)*(1-.741*step(u,.481,.737))
const train=[.348,.408,.468,.535,.633,.773]
function sensoryNeuron(s,org){
  const g=s.organ,m=cytoplasm(0x429e9a),end=cytoplasm(0x64beac),y=-5.28
  const p=[0,y,-25.72],body=[.016,y,-13.561],origin=[.31,y,-7.41]
  thread(g,m,neuron,[p,[.634,y,-21.45],[-.667,y,-17.15],body,origin],
    t=>.878+.773*Math.sin(Math.PI*t)-.183*t,38,12)
  oval(g,m,body,[3.07,2.744,4.125],neuron,24)
  org.nucleus(g,neuron,[.16,y-2.067,-13.79],[2.016,1.59,2.672],.17)
  org.mito(g,neuron,[-1.126,y-1.73,-10.73],.678,.858)
  org.mito(g,neuron,[.9,y-1.53,-16.46],.779,.24)
  oval(g,m,p,[2.134,1.878,1.654],neuron,22)
  for(let i=0;i<12;i++){
    const a=i/12*TAU,d=9.6+4.522*Math.cos(7.21*i)
    thread(g,end,cilia,samples(14,t=>[d*Math.cos(a)*t+.364*Math.sin(t*12+i),
      y+4.691*Math.sin(a)*t,-25.915-1.907*step(t,0,.28)+.448*Math.cos(7.667*t+2.86*i)]),
      t=>.31-.23*t,26,8)
  }
  const receptors=mat(0xecb453)
  const cng=[],ano=[],sense=[]
  for(const sign of [-1,1]){
    const shaft=u=>[sign*13.39*u,y-1.639-2.052*u,-25.92-2.511*step(u,0,.262)+.273*Math.sin(u*11.14)]
    thread(g,end,cilia,samples(23,shaft),u=>.647-.465*step(u,.673,1),33,12)
    const point=t=>{const [x,b,z]=shaft(t);return [x,b-.061,z-.619]}
    const [x,b,z]=point(.584)
    for(let i=0;i<5;i++){
      const a=TAU*i/5
      oval(g,receptors,[x+.42*Math.cos(a),b+.427*Math.sin(a),z],[.196,.196,.411],cascade,10)
    }
    cng.push(point(.43))
    ano.push(point(.735))
    sense.push([x,b,z])
    ligand(s,cascade,[x+sign*7.1,b-1.681,-31.92],[x,b,z-.46],.038,.141,.785,sign<0?0:.029)
  }
  channels(s,cascade,cng,current,'z',.136)
  channels(s,chloride,ano,u=>current(u-.043),'z',.133)
  flux(s,cascade,colors.inward,cng.map(([x,b,z])=>line([x,b,z-1.826],[x,b,z+.683])),current,{r:.147,copies:4,rate:24})
  flux(s,chloride,colors.chloride,ano.map(([x,b,z])=>line([x,b,z+.511],[x,b,z-2.042])),
    u=>current(u-.047),{r:.143,copies:4,rate:21})
  s.effects.push(u=>{for(const p of sense)if(odor(u)>0)s.glint(p,1.159,.544*odor(u))})
  voltage(s,end,current)
  voltage(s,m,u=>current(u-.079))
  cable(s,spike,[origin,[-.212,-5.54,-4.64],[-1.42,-4.57,-1.15],[-1.67,-4.91,2.671],
    [-2.64,-4.54,8.14],[-4.31,-4.84,12.04]],.442,train,.094,{coating:1,color:0xdfa33c})
}

function bulb(s,org){
  const g=s.organ,b=s.back,rand=random(5614)
  const neurite=cytoplasm(0xe2a348),target=cytoplasm(0x459fa3),spines=mat(0xebbc79)
  const background=cytoplasm(0xa76e74),pearl=mat(0x72475e)
  const center=[-3.68,-4.11,18.14],root=[-4.31,-4.84,12.04],tuft=[.83,-5.72,22.17]
  const activity=u=>Math.max(0,...train.map(t=>hold(u,t+.094,t+.107,t+.124,t+.147)))
  // Context in the bulb. Nearby glomeruli are groups of interleaving
  // neurites surrounded by cell profiles, without an artificial capsule.
  const relay=cytoplasm(0x7f7785),terminals=mat(0xc8937e),branches=mat(0x8c5a67)
  const stations=[-18.1,16.42]
  for(const margin of stations){
    const origin=[margin-1,1.43,10.43],target=[margin+1.317,1.72,19.561]
    for(let i=0;i<36;i++){
      const a=i/36*TAU,r=4.94*rand()**.49
      const x=margin+Math.sin(a)*r,z=15.48+Math.cos(a)*r,y=-2.918+5.25*rand()
      const p=[x,y,z],q=[x+.33,y-.19,z+.522]
      const rootlet=[margin+Math.sin(a)*2.1,1.17,12.631+.67*Math.cos(3.43*i)]
      thread(b,branches,glom,[origin,rootlet,[x+.761*Math.cos(i),y+.52,z-.723],p],t=>.194-.081*t,12,6)
      thread(b,relay,glom,[target,[x+.582*Math.sin(i),y+.21,z+1.248],q],t=>.215-.117*t,10,6)
      oval(b,terminals,p,[.363,.294,.311],glom,9)
      oval(b,relay,q,[.319,.39,.357],glom,9)
    }
    for(let i=0;i<36;i++){
      const a=2.4*i+.31*rand(),q=(i+.5)/18-1
      const r=(5.514+rand()*1.23)*Math.sqrt(1-q*q)
      const p=[margin+Math.sin(a)*r,.347+5.23*q,15.383+Math.cos(a)*r]
      oval(b,background,p,[1.251,1.011,.867],glom,10).rotation.y=-a
      oval(b,pearl,[p[0],p[1]-.757,p[2]],[.738,.472,.567],glom,9).rotation.y=-a
    }
    for(let i=0;i<7;i++){
      const foot=[margin+1.22*(i-3),1.68,19.727+rand()]
      const top=[margin+.941*(i-3),1.26,23.364+.368*i]
      thread(b,relay,glom,[foot,mix(foot,top,.43),top],.166,8,6)
      if(i%2!==0){
        oval(b,background,top,[1.352,1.274,1.78],glom,11)
        oval(b,pearl,[top[0],top[1]-1.013,top[2]],[.74,.547,.859],glom,10)
      }
    }
  }
  for(let i=0;i<35;i++){
    const x=rand()*44-22,z=13.72+16.47*rand()
    thread(b,branches,glom,samples(10,t=>[x+7.61*(t-.5),5.41+rand()*.28,
      z+.617*Math.sin(5.41*t+2.42*i)]),.137,16,6)
  }

  for(let i=0;i<23;i++){
    const a=(i+.287*rand())*2.39,q=(i+.5)/23,r=(6.12+rand()*1.37)*Math.sqrt(1-sq(q))
    const p=[center[0]+r*Math.sin(a),-4.96+q*7.125,center[2]+r*Math.cos(a)]
    oval(b,background,p,[.95,.876,.744],glom,12)
    oval(b,pearl,[p[0],p[1]-.667,p[2]],[.44,.32,.49],glom,9)
    const x=center[0]+Math.sin(a)*3.36*rand(),h=center[2]+Math.cos(a)*2.73*rand()
    thread(b,i%2?pearl:background,glom,[[x,-1.6,h],[x+1.462*Math.sin(i),-1.85,h+1.217*Math.cos(i+.57)],
      [p[0]+Math.cos(i*.9),-2.26,p[2]-.34],p],.21,14,7)
  }
  const bulbCell=[13.72,-4.77,27.28]
  thread(g,target,mitral,[bulbCell,[8.72,-5.07,25.24],[4.51,-5.67,25.13],tuft],
    t=>1.274-.773*t,23,11)
  const sites=[]
  for(let i=0;i<8;i++){
    const x=-8.334+1.387*i,z=17.34+1.618*Math.sin(i*1.741)+.41*Math.cos(i)
    const y=-6.93-.383*Math.sin(i)
    const p=[x,y,z],q=[x+.166,y,z+1.108]
    thread(g,neurite,glom,[root,[-4.51+(i-3.5)*.81,-5.67,14.078],
      [x+.718*Math.sin(i),y-.291,z-.91],p],t=>.226-.063*t,16,7)
    thread(g,target,glom,[tuft,[x*.653+.991*Math.cos(i),-6.49,21.13],
      [x-.472,y-.36,z+2.046],q],t=>.234-.062*t,16,7)
    oval(g,neurite,p,[.463,.371,.416],glom,11)
    oval(g,target,q,[.376,.316,.428],glom,11)
    for(let j=0;j<3;j++)oval(g,spines,[x+.204*Math.cos(j*2.08),y-.311,z+.137*Math.sin(j*2.08)],
      [.114,.119,.108],glom,8)
    sites.push(line([x,y-.169,z+.291],[q[0],q[1]-.169,q[2]-.21]))
  }
  flux(s,glom,colors.glutamate,sites,activity,{r:.123,copies:2,rate:27})
  oval(g,target,bulbCell,[3.563,3.331,4.866],mitral,23).rotation.y=.821
  org.nucleus(g,mitral,[13.72,-7.261,27.241],[2.165,1.696,2.556],.821)
  for(const sign of [-1,1]){
    for(const a of [-1,0,1]){
      const z=27.57+2.917*a+sign*1.837,rn=()=>rand()-.5
      const axis=[13.93+sign*8.331,-3.53+rn(),z]
      thread(g,target,mitral,[bulbCell,[13.82+sign*5.6,-4.13,27.17+1.987*a],
        axis,[13.34+sign*(13.24+rn()*3.77),-3.13+rn(),26.67+3.282*a+sign*.94+rn()]],t=>.352-.252*t,17)
      const p=[axis[0]+sign*1.77,axis[1]-.58,axis[2]+1.78*a+rn()]
      thread(g,target,mitral,[axis,p,[p[0]+1.054*sign,p[1]-.724,p[2]+1.1*rn()]],t=>.132-.08*t,8,6)
    }
  }
  const other=[-17.26,-1.144,26.281]
  oval(b,background,other,[3.091,2.453,3.712],tufted,18)
  org.nucleus(b,tufted,[-17.42,-2.926,26.36],[1.917,1.036,2.098],0,false)
  for(let i=0;i<4;i++){
    thread(b,background,tufted,[other,[-12.47,-2.01,23.762+i*.322],[-8.697,-2.345,19.326+i*.747]],
      t=>.448-.286*t,11)
  }
  thread(b,background,tufted,[other,[-18.33,-2.54,30.117],[-25.74,-2.19,32.43]],.388)
  const start=[16.386,-4.728,30.872]
  thread(g,target,mitral,[bulbCell,[15.164,-4.6,29.24],start],t=>1.573-1.071*t,11,11)
  cable(s,mitral,[start,[19.132,-4.67,32.46],[25.034,-3.781,32.36],[33.717,-3.712,33.15]],
    .514,[.521,.59,.664,.765,.897],.06,{coating:1,color:0x50ada8})
  voltage(s,neurite,activity)
  voltage(s,target,u=>.869*activity(u-.043))
}

export function smell(s){
  const org=cellular()
  epithelium(s,org)
  sensoryNeuron(s,org)
  bulb(s,org)
  still(s)
  return {
    title:'От запаха к обонятельной луковице',seconds:20,
    context:'Снизу показана полость носа, сверху — луковица той же стороны. Одна ресничка с каждой стороны увеличена для показа ионных токов. Молекулы, размеры и интервалы разрядов условны. Местные связи в клубочке упрощены.',
    full:view(11,7,[1.57,-1.41,.84],78,81),detail:view(4,4,[],37,33),
    tags:[
      label(cilia,[-7.61,-7.868,-28.178],-1,'Реснички'),
      label(neuron,[.113,-7.668,-14.056],1,'Обонятельный нейрон'),
      label(spike,[-1.33,-4.981,-2.472],-1,'Аксон · I пара'),
      label(glom,[-4.31,-6.211,18.18],-1,'Клубочек'),
      label(mitral,[13.7,-6.86,27.34],1,'Митральная клетка'),
      {...label(ep,[19.22,-1.404,-19.1],1,'Эпителий'),tissue:true}
    ],
    chapters:[
      [0,'В слизи над эпителием','Дендрит обонятельного нейрона заканчивается булавой. На ресничках в слое слизи расположены рецепторы пахучих веществ.',
        [ep,neuron,cilia]],
      [.131,'Связывание молекулы','После связывания вещества с рецептором белок Golf активирует аденилатциклазу III. Рост уровня цАМФ открывает CNG-каналы.',
        [cascade,cilia]],
      [.211,'Два тока усиливают ответ','Голубые точки показывают вход Na⁺ и Ca²⁺. Кальций открывает хлорные каналы. Выход отрицательно заряженных Cl⁻, показанных розовым, усиливает деполяризацию.',
        [cascade,chloride]],
      [.348,'Первый импульс','Порог достигнут в начальном участке аксона этого же нейрона. Тонкое безмиелиновое волокно проходит сквозь решётчатую пластинку к луковице.',
        [neuron,spike]],
      [.442,'Передача в клубочке','В клубочке афференты выделяют глутамат. Зелёные точки в синаптических щелях показывают его переход к дендритам проекционных клеток.',
        [glom,mitral,tufted]],
      [.521,'Выход в обонятельный тракт','После синаптического возбуждения митральная клетка запускает собственные импульсы. Её аксон начинает следующий участок пути.',
        [mitral,tufted,glom]],
      [.658,'Адаптация к запаху','Хотя молекулы ещё связаны с рецепторами, ответ в ресничках может ослабевать. В этом примере разряды становятся реже.',
        [adapt,chloride]],
      [.842,'Завершение стимула','Входящий ток ослабевает. Последние ответы в луковице отражают предшествующее возбуждение обонятельного нейрона.',
        [adapt,spike,mitral]]
    ],
    animate(u){
      const cross=step(u,.261,.387),apex=step(u,.376,.491),tract=step(u,.47,.587),reset=step(u,.607,.799)
      const passage=mix([-.26,-5.78,-22.659],[-1.54,-5.43,-3.998],cross)
      const bulb=mix([-2.13,-4.22,17.26],[9.671,-4.137,23.084],tract)
      this.center=mix(mix(passage,bulb,apex),[-.26,-5.78,-22.659],reset)
      this.caption=u<.211?'Запах в слизи':u<.341?'Na⁺, Ca²⁺ и Cl⁻':u<.437?'Обонятельная нить':
        u<.658?'Клубочек луковицы':u<.842?'Адаптация':'Восстановление'
    }
  }
}


const bud='taste_bud',pore='taste_pore',support='taste_support_type_i',type2='taste_receptor_type_ii'
const type3='taste_receptor_type_iii',atp='taste_type_ii_atp',gust='gustatory_afferent_spike',region='taste_regions_and_nerves'
const bind=u=>hold(u,.104,.216,.728,.856)
const calcium=u=>hold(u,.238,.347,.731,.851)
const response=u=>hold(u,.314,.391,.783,.857)
const local=[.395,.483,.58,.684,.783]
const discharge=u=>Math.max(0,...local.map(t=>hold(u,t-.005,t+.006,t+.014,t+.038)))

function lingualSurface(s){
  const g=s.back,rand=random(24639)
  const mucosa=cytoplasm(0xd99783,.58)
  const tile=[0xb77771,0xbc7974,0xa96869,0xb66e6c,0xbd796b].map(c=>cytoplasm(c,.61))
  const nucleus=mat(0x86556b),dots=mat(0xa8727f),strand=mat(0xe49e8c)
  const width=z=>3.482+7.61*Math.sin(Math.PI*Math.min(1,Math.max(0,(z+15.54)/33.61)))**.732
  const rows=[-15.5,-10.54,-5.24,-.56,3.817,8.217,12.141,15.467,18.127]
  // Rounded polyhedra share the same row boundaries. Superficial cells
  // become flatter as they approach the mucosal surface.
  const source=new T.BoxGeometry(2,2,2,6,2,6)
  const delta=new T.Vector3(),v=new T.Vector3(),lo=new T.Vector3(-.69,-.87,-.67),hi=lo.clone().negate()
  for(let i=0;i<source.attributes.position.count;i++){
    v.fromBufferAttribute(source.attributes.position,i)
    const p=v.clone().clamp(lo,hi)
    delta.copy(v).sub(p)
    const n=delta.clone().normalize()
    p.addScaledVector(n,.3)
    source.attributes.position.setXYZ(i,p.x,p.y/1.17,p.z)
    source.attributes.normal.setXYZ(i,n.x,n.y,n.z)
  }
  for(const sign of [-1,1]){
    for(let j=0;j<rows.length-1;j++){
      const z=rows[j],dz=rows[j+1]-z,center=z+dz/2
      const count=Math.ceil((28.31-width(center))/(3.494+.508*j))
      const hinge=Array.from({length:count+1},(_,i)=>
        (i+(i&&i<count?.393*(rand()-.5):0))/count)
      const skew=Array.from({length:count+1},(_,i)=>
        i&&i<count?(rand()-.5)*.49/count:0)
      for(let k=0;k<count;k++){
        const point=(u,t)=>{
          const a=hinge[k]+skew[k]*(2*t-1),b=hinge[k+1]+skew[k+1]*(2*t-1)
          const h=z+t*dz,w=width(h)
          const x=sign*(w+(28.31-w)*(a+(b-a)*u))
          return [x,h+.363*Math.sin(.63*x+.181*h)+.262*Math.cos(.281*x-.09*h)]
        }
        const geom=source.clone(),pos=geom.attributes.position,front=-3.87-.42*rand()
        for(let i=0;i<pos.count;i++){
          const [x,h]=point(.5+.513*sign*pos.getX(i),.5+.509*pos.getZ(i))
          const y=front+(.5+.5*pos.getY(i))*(11.31-front)-.111*Math.cos(1.47*x+.17*h)
          pos.setXYZ(i,x,y,h)
        }
        attach(g,geom,tile[Math.floor(rand()*tile.length)],bud)
        const [x,h]=point(.38+rand()*.22,.46+rand()*.113)
        const w=(28.31-width(center))*(hinge[k+1]-hinge[k])
        const rx=Math.min(1.517,w*(.204+.068*rand())),rz=dz*(.171+.13*rand())
        const tilt=.413*(rand()-.5)
        oval(g,nucleus,[x,front-.047,h],[rx,.311,rz],bud,14).rotation.y=tilt
        oval(g,dots,[x+.162,front-.327,h+.141],[.247,.085,.168],bud,8)
      }
    }
  }
  source.dispose()
  const profile=new T.Shape()
  profile.moveTo(-28.36,-4.229)
  profile.lineTo(-3.52,-4.229)
  profile.absarc(0,-3.971,3.52,Math.PI,0,true)
  profile.lineTo(3.52,-4.229);profile.lineTo(28.36,-4.229)
  profile.lineTo(28.36,11.38);profile.lineTo(-28.36,11.38);profile.closePath()
  const lip=new T.ExtrudeGeometry(profile,{depth:3.474,bevelThickness:.178,bevelSize:.163,bevelSegments:2,curveSegments:18})
  attach(g,lip.translate(0,0,18.173),mucosa,pore)
  for(const sign of [-1,1]){
    for(let k=0;k<4;k++){
      const x=sign*(6.551+6.151*k)
      const p=[x,-.827,21.581+.113*rand()]
      oval(g,tile[k],p,[3.377,3.411,.646],bud,14)
      oval(g,nucleus,[x,-.51,p[2]+.519],[1.317,.796,.212],bud,10)
    }
    for(let i=0;i<5;i++){
      const path=samples(16,t=>[sign*(3.716+24.546*t),-4.431,18.55+.611*i+.154*Math.sin(t*17)])
      thread(g,strand,pore,path,.061,22,6)
    }
  }
  const cap=mat(0xf6ab86)
  thread(s.organ,cap,pore,samples(30,t=>[3.434*Math.cos(Math.PI*t),-3.971+3.434*Math.sin(Math.PI*t),21.783]),.176,40,9)
  const tissue=(u,v,t)=>{
    const x=(u-.5)*56.54
    return [x,-4.386+15.658*v,-18.96+4.141*t+.656*Math.cos(.281*x+.383*v)]
  }
  for(const face of [0,1]){
    surface(g,mucosa,33,12,(u,v)=>tissue(u,v,face),bud)
    surface(g,tile[2],33,5,(u,t)=>tissue(u,face,t),bud)
    surface(g,tile[2],13,4,(v,t)=>tissue(face,v,t),bud)
  }
  for(let i=0;i<22;i++){
    const x=51*rand()-25.5
    thread(g,strand,bud,samples(8,u=>[x-2.23+4.46*u,-4.491,-17.451+.47*Math.sin(u*4+i)]),.078,10,5)
  }
  const fluid=(u,v,t)=>[55.24*(u-.5),-6.57+17.038*v,21.896+t*(4.279+.572*Math.sin(13*u+5*v)+.267*Math.cos(23*u))]
  sheet(g,pore,0x69afb9,fluid,39,13,.157)
}

function cellCluster(s,org){
  const g=s.organ,m=cytoplasm(0x89aa97),dark=cytoplasm(0x73917f),secondary=cytoplasm(0xba8898)
  const red=cytoplasm(0xcd836d),villi=mat(0xf5c591),axon=mat(0xd39562)
  const rand=random(801)
  for(let i=0;i<11;i++){
    const a=TAU*(i-5)/14.41
    const radius=t=>1.517+7.86*Math.sin(Math.PI*t)**.674
    const axis=t=>[radius(t)*Math.sin(a),-2.186+radius(t)*Math.cos(a),
      -14.88+33.437*t]
    const profile=t=>.746+1.79*Math.sin(Math.PI*t)**.794
    const key=i%3===0?support:i%2?type3:type2
    const color=key===support?(i%2?dark:m):key===type3?secondary:red
    thread(g,color,key,samples(22,axis),profile,37,14)
    const t=.371+.157*rand(),p=axis(t),r=profile(t)
    const N=[p[0]+r*.857*Math.sin(a),p[1]+r*.857*Math.cos(a),p[2]]
    org.nucleus(g,key,N,[.963,.981,1.823],Math.sin(a)*.11,false)
    const q=axis(1)
    thread(g,villi,pore,[q,[q[0]+.14*Math.sin(i),q[1]-.34,20.47],
      [q[0]*1.18,q[1]-.46,21.51+.624*Math.sin(i*2.7)]],t=>.227-.091*t,9)
    const b=axis(.064)
    if(i%2!==0){
      const o=[b[0]+.91*Math.sin(a),b[1]+1.342*Math.cos(a),b[2]-.16]
      oval(g,axon,o,[.597,.558,.617],gust,12)
      thread(g,axon,gust,[o,[o[0]*1.95,o[1]+.614,-17.37],[o[0]*2.625,-1.436,-17.291]],.242,13)
    }
  }
  // Two flattened support processes flank the enlarged receptive cell.
  for(const sign of [-1,1]){
    const axis=t=>[sign*(2.944+3.13*Math.sin(Math.PI*t)**.736),-5.45-.433*Math.sin(t*TAU)+2.084*(1-Math.sin(t*Math.PI)),-13.6+31.474*t]
    const r=t=>.134+1.261*Math.sin(Math.PI*t)
    thread(g,m,support,samples(17,axis),r,27,12)
    org.nucleus(g,support,[6.021*sign,-6.736,-.634],[.789,.433,1.58],.084*sign,false)
  }
}

function tasteCell(s,org){
  const g=s.organ,m=cytoplasm(0x39acac),crest=mat(0x9de4b6),stores=mat(0xb875a5)
  const axis=t=>[-.841+.732*Math.sin(t*TAU),-6.73+2.381*step(t,.784,1),-13.66+31.652*t]
  const r=t=>.761+3.167*Math.sin(Math.PI*t)**.818
  const skin=shell(g,m,type2,axis,r,t=>r(t)*.792,2.38,41,23)
  org.nucleus(g,type2,[-.62,-7.38,.544],[2.557,2.136,3.414],-.122)
  for(let i=0;i<6;i++)org.mito(g,type2,[1.276*Math.cos(i*1.16),-7.06-.546*Math.sin(i*2.18),-4.427-.984*i],
    .881+.08*Math.sin(i),.399*Math.cos(i))
  for(let i=0;i<6;i++){
    const z=5.634+1.075*i
    thread(g,stores,type2,samples(13,t=>[-3.13+3.76*t,-7.247+.312*Math.cos(9*t+i),z+.21*Math.sin(7*t+i)]),
      t=>.149+.087*Math.sin(Math.PI*t),17)
  }
  const start=axis(1),locations=[]
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.443-.419
    const tip=[x,-4.212+.271*Math.sin(2.48*i),23.429-.411*Math.cos(1.283*i)]
    thread(g,crest,pore,[start,[start[0]+(x-start[0])*.757,-4.654,19.771],tip],
      t=>.231-.056*t,12,8)
    oval(g,crest,tip,[.231,.251,.239],type2,10)
    if(i%2===0)locations.push(tip)
  }
  const receptor=mat(0x654e7d)
  locations.forEach(([x,y,z],i)=>{
    for(let k=0;k<3;k++){
      const a=TAU*k/3
      oval(g,receptor,[x+.182*Math.sin(a),y+.192*Math.cos(a),z+.17],[.13,.14,.29],type2,9)
    }
    ligand(s,type2,[-6.641+6.735*i,-4.63,27.802],[x,y,z+.612],.033,.143,.746,.019*i)
  })
  const pores=[skin(.571,.027),skin(.664,.025)]
  channels(s,type2,pores,calcium,'x',.231)
  flux(s,type2,colors.inward,pores.map(([x,y,z])=>line([x-1.491,y-1.277,z],[x+1.398,y+.37,z-.236])),
    u=>calcium(u-.05),{copies:4,rate:24,r:.172})
  const paths=Array.from({length:8},(_,i)=>t=>[-1.794+1.473*Math.cos(i*3.71)-.853*t,
    -7.29-.76*t,6.47+3.137*Math.sin(i*2.84)-1.359*t])
  flux(s,type2,colors.ca,paths,calcium,{copies:2,rate:17,r:.141})
  const exits=[[-.84,-6.781,-13.632]]
  channels(s,atp,exits,u=>discharge(u-.018),'z',.266)
  const sensors=[[-.871,-6.783,-15.304]]
  channels(s,atp,sensors,u=>discharge(u-.046),'z',.253)
  const axon=mat(0xe29d3e)
  const origin=[-3.372,-6.543,-20.471]
  oval(g,axon,[-.891,-6.634,-16.338],[1.984,1.964,1.289],gust,19)
  thread(g,axon,gust,[[-.891,-6.63,-16.338],[-1.317,-6.38,-18.731],origin],t=>.754-.268*t,13)
  flux(s,atp,colors.atp,[-.31,0,.32].map(h=>t=>[-.84+h+.096*Math.sin(5.41*t),
    -6.724+.22*Math.sin(4.39*t+h*7),-13.851-1.371*t]),u=>discharge(u-.026),{r:.143,copies:4,rate:34})
  voltage(s,m,u=>.417*response(u)+.619*discharge(u))
  voltage(s,crest,u=>.61*bind(u))
  voltage(s,axon,u=>.719*discharge(u-.051))
  cable(s,gust,[origin,[-7.491,-6.47,-21.911],[-13.53,-6.318,-21.43],
    [-20.95,-6.241,-24.19],[-31.35,-5.96,-23.741]],.617,local.map(t=>t+.069),.106,{period:7.314})
  s.effects.push(u=>{
    const f=discharge(u)
    if(f>.001)for(const h of [axis(.199),axis(.54)])s.glint([h[0],h[1]-1.84,h[2]],2.63,f*.691)
    if(bind(u)>.001)s.glint([-.617,-4.36,23.781],1.687,.56*bind(u))
  })
}

export function taste(s,startId){
  const org=cellular()
  lingualSurface(s)
  cellCluster(s,org)
  tasteCell(s,org)
  still(s)
  const epiglottis=startId.startsWith('taste_epiglottis_'),back=startId.startsWith('taste_back_')
  const nerve=epiglottis?'X':back?'IX':'VII'
  const route=epiglottis?'От надгортанника волокно идёт во внутренней ветви верхнего гортанного нерва, затем в составе блуждающего нерва (X).':
    back?'От желобоватого сосочка чувствительное волокно идёт в составе языкоглоточного нерва (IX).':
      'От грибовидного сосочка передней части языка волокно идёт через язычный нерв и барабанную струну в составе VII пары.'
  const specific=epiglottis?'Стимул вкусовой почки':back?'Горькое вещество':'Сладкое вещество'
  const site=epiglottis?'Гортанная поверхность надгортанника':back?'Стенка желобоватого сосочка':'Грибовидный сосочек'
  const receptor=epiglottis?'Для пояснения показана общая схема клетки типа II и рецептора, связанного с G-белком.':
    back?'В выбранной клетке на горькое вещество отвечает рецептор T2R.':'В выбранной клетке на сладкое вещество отвечает рецептор семейства T1R.'
  return {
    title:site,seconds:18,
    context:(epiglottis?'Для надгортанника не указан конкретный вкус. Молекулярный механизм II типа здесь условный и не описывает подтверждённый профиль этой почки у человека.':
      'Разные участки языка могут воспринимать несколько качеств вкуса.'+(back?' У желобоватого сосочка срез повёрнут порой вверх.':''))+
      ' Ветви, микроворсинки и щель увеличены. Длительности ответов и молекулы условны.',
    full:view(11,10,[0,-.172,1.59],76,67),detail:view(4,4,[],31,29),
    tags:[
      label(pore,[-.372,-4.17,21.863],-1,'Вкусовая пора'),
      label(type2,[-2.44,-7.925,2.88],-1,'Клетка II типа'),
      label(support,[5.85,-7.21,1.17],1,'Опорная клетка'),
      label(bud,[9.14,-3.62,-6.526],1,'Вкусовая почка'),
      label(atp,[-.842,-7.064,-14.327],1,'Передача АТФ'),
      label(gust,[-16.923,-6.44,-22.87],-1,'Афферент · '+nerve)
    ],
    chapters:[
      [0,'Вещество в растворе','Молекулы достигают микроворсинок через апикальную пору. Отростки клеток типа I поддерживают среду вокруг рецепторных клеток.',
        [bud,pore,support]],
      [.125,specific,receptor+' Активация G-белка запускает внутриклеточный каскад.',
        [type2,pore,region]],
      [.226,'Внутриклеточный кальций','Под действием PLCβ2 образуется IP₃. Из внутриклеточных депо выходит Ca²⁺. Он открывает каналы TRPM5, через которые входят катионы.',
        [type2]],
      [.356,'Разряд вкусовой клетки','Клетка типа II деполяризуется. В ней самой могут возникнуть потенциалы действия. Возбуждение чувствительного волокна следует позже.',
        [type2,atp]],
      [.414,'Передача через АТФ','АТФ выходит из вкусовой клетки через каналы CALHM1/3 и активирует рецепторы P2X на чувствительном окончании.',
        [atp,gust]],
      [.464,'Импульс в афференте',route+' Вначале импульсы проходят на стороне раздражения.',
        [gust,region]],
      [.71,'Завершение ответа','С окончанием стимула передача ослабевает. Опорные клетки участвуют в расщеплении внеклеточного АТФ.',
        [support,atp]],
      [.862,'Другие механизмы','Кислый стимул воспринимают в том числе клетки типа III. Восприятие соли у человека изучено не полностью. Эти механизмы на срезе не анимированы.',
        [type3,'taste_sour_synapse','taste_salt_response']]
    ],
    animate(u){
      const cytosol=step(u,.141,.309),synapse=step(u,.305,.467),end=step(u,.832,1)
      const center=mix(mix([-.65,-4.52,18.94],[-1.72,-6.81,5.92],cytosol),[-3.172,-6.11,-13.89],synapse)
      this.center=mix(center,[-.65,-4.52,18.94],end)
      this.caption=u<.226?specific:u<.356?'Ca²⁺ и TRPM5':u<.464?'Клетка II типа':'Вкус · '+nerve+' пара'
    }
  }
}
