import {TAU,label,mat,surface} from './micro-geometry.mjs'
import {cable,hold,mix,oval,random,samples,step,thread} from './receptor-geometry.mjs'
import {cellular,channels,colors,cytoplasm,flux,line,ribbon,rock,sheet,shell,slider,sq,tonic,view,voltage} from './fine-bio.mjs'

const corti='organ_of_corti',bm='cochlear_basilar_membrane',tm='cochlear_tectorial_membrane'
const ihc='cochlear_inner_hair_cell',ohc='cochlear_outer_hair_cell',bundle='cochlear_stereocilia'
const link='hair_cell_tip_link',fluid='cochlear_endolymph',excite='cochlear_met_excitation'
const inhibit='cochlear_met_inhibition',syn='cochlear_ribbon_synapse',spiral='cochlear_afferent_spike'
const base=6.23
const acoustic=u=>hold(u,.099,.172,.832,.901)*Math.sin(TAU*(u-.099)/.396)
const activity=d=>.226+.774*Math.max(0,d)+.209*Math.min(0,d)
const floor=x=>-15.56+.042*x-.153*Math.sin(.141*x)

// The organ of Corti has no kinocilium in the mature hair bundle.
// The vestibular version adds one beside the tallest stereocilia.
function hairBrushes(){
  const stalk=cytoplasm(0xf2bc73),wall=mat(0xffde9d),links=mat(0x86523d),kin=cytoplasm(0x67bdc5)
  return (g,x,y,z,kind,sign,detail=true)=>{
    const outer=kind===ohc,ear=kind===ihc||outer,topic=ear?bundle:kind
    const n=detail?(outer?7:8):5,rows=ear?3:4
    const top=outer?7.34:ear?5.84:6.37,spacing=ear?(outer?.822:1.027):.972
    const pores=[]
    for(let i=0;i<n;i++){
      const v=i/(n-1)*2-1
      const u=x+sign*(outer?.831*(1-2*Math.abs(v)):.166*Math.cos(1.69*v))
      const h=y+v*(outer?1.77:2.06)
      let shorter
      for(let j=0;j<rows;j++){
        const w=u+sign*spacing*(j-(rows-1)/2)
        const height=top-(rows-1-j)*(ear?1.32:1.073)+.078*Math.sin(i*3.1)
        const p=[w,h,z],tip=[w,h,z+height]
        const radius=outer?.176:.212
        thread(g,stalk,topic,[p,tip],t=>radius*(.54+.46*step(t,0,.187)),6,7)
        if(detail)oval(g,wall,tip,[radius,radius,.18],topic,8)
        if(shorter){
          if(detail)thread(g,links,ear?link:topic,[shorter,[w-sign*radius,h,shorter[2]+.584]],.044,3,5)
          if(i%2===0&&j===1)pores.push(shorter)
        }
        shorter=tip
      }
    }
    if(!ear){
      const X=x+sign*2.71,tip=[X,y,z+8.29]
      thread(g,kin,'vestibular_kinocilium',[[X,y,z],tip],.364,9,10)
      oval(g,kin,tip,[.465,.452,.572],'vestibular_kinocilium',12)
    }
    return pores
  }
}

function partition(s,org){
  const g=s.back,rand=random(844)
  const bottom=cytoplasm(0xd38c70),margin=mat(0xf3b080),collagen=mat(0xf9bd88)
  const plate=(u,v,t)=>{
    const x=-35.31+68.56*u
    return [x,-7.41+23.06*v,floor(x)-1.48*(1-t)]
  }
  for(const edge of [0,1]){
    surface(g,bottom,69,9,(u,v)=>plate(u,v,edge),bm)
    surface(g,margin,69,2,(u,t)=>plate(u,edge,t),bm)
    surface(g,bottom,9,1,(v,t)=>plate(edge,v,t),bm)
  }
  for(let i=0;i<34;i++){
    const v=i/34
    thread(g,collagen,bm,samples(17,u=>plate(u,v+.012*Math.sin(11*u+i),1.032)),.074,26,6)
  }
  const cover=(u,v,t)=>{
    const x=-34.94+62.78*u+.815*Math.exp(-sq((1-u)/.047))*Math.sin(Math.PI*t)
    const h=13.49+(1-step(x,-19,1))*(.29+.17*Math.cos(v*5.2))
    return [x,-6.84+21.12*v,h+t*(1.24+5.17*(1-u)**.703+.152*Math.cos(17.1*u+4.49*v))]
  }
  sheet(g,tm,0x6897b9,cover,51,13,.482)
  const weave=mat(0xbcd9dc,{transparent:true,opacity:.431,depthWrite:false,forceSinglePass:true})
  for(let i=0;i<13;i++){
    const path=samples(22,u=>cover(u,.027+.077*i,.064+.856*(1-u)+.04*Math.sin(9.3*u+i)))
    thread(g,weave,tm,path,.063,29,6)
  }
  const pillar=cytoplasm(0xa5757d),stalk=cytoplasm(0xb78977),seal=mat(0xeecc9f)
  const lamina=(u,v)=>{const x=-29.43+60.23*u;return [x,-6.63+.437*Math.sin(x*.81)+20.95*v,5.75+.168*Math.sin(.53*x)-.116*Math.cos(21.86*v)]}
  surface(g,seal,68,15,lamina,corti)
  thread(g,seal,corti,samples(45,u=>lamina(u,0)),.18,68,8)
  for(const y of [-3.23,4.18,11.67]){
    for(const side of [-1,1]){
      const x=-6.93+side*7.71
      thread(g,pillar,corti,[[x,y,floor(x)],[x-1.11*side,y,-11.37],[-6.93+4.57*side,y,-2.62],[-6.93+.673*side,y,5.59]],
        t=>1.35+.918*Math.cos(TAU*t)*.815,19,12)
      org.nucleus(g,corti,[x-.41*side,y-1.34,floor(x)+1.82],[.922,.573,1.251],-.151*side,false)
    }
    oval(g,seal,[-6.93,y,5.427],[4.981,3.737,.895],corti,17)
    for(const x of [3.71,12.05,20.39]){
      thread(g,stalk,corti,[[x,y,floor(x)],[x-.674,y,-11.38],[x-1.421,y,-7.17]],t=>2.387+.243*Math.sin(2*TAU*t),14,13)
      org.nucleus(g,corti,[x-.68,y-1.928,-11.15],[1.261,.676,1.737],-.063,false)
      thread(g,pillar,corti,[[x-.64,y+.64,-10.75],[x+2.99,y+1.72,-2.06],[x+5.61,y+1.886,5.72]],
        t=>.69+.67*step(t,.584,1),12,9)
      oval(g,seal,[x+1.31,y,5.673],[4.764,3.892,.545],corti,14)
    }
    for(const x of [-27.74,-22.16,28.44]){
      const h=x<0?6.02:4.71
      thread(g,stalk,corti,[[x,y,floor(x)],[x+1.15,y,-7],[x+.54,y,h]],t=>2.6+.391*Math.sin(t*TAU+rand()*.224),21,13)
      org.nucleus(g,corti,[x+.93,y-2.37,-4.29+1.84*rand()],[1.393,.716,2.079],.132,false)
    }
  }
}

function inner(s,org,brush){
  const m=cytoplasm(0x51b5a6),neighbor=cytoplasm(0x638d92),edge=mat(0xa9dacc)
  const x=-16.83,y=-4.62
  const body=t=>3.116*Math.sin(Math.PI*t)**.49+1.236*t+.15
  const axis=(t,h)=>[x-.361+.361*t+.437*Math.sin(TAU*t),h,-9.17+t*(9.17+base)]
  for(const h of [3.39,11.34]){
    shell(s.back,neighbor,ihc,t=>axis(t,h),body,body,Math.PI,21,15)
    brush(s.back,x,h,base,ihc,1,false)
    oval(s.back,neighbor,[x,h,base-.19],[2.537,2.84,.438],ihc,13)
  }
  const g=s.organ
  shell(g,m,ihc,t=>axis(t,y),body,body,2.332,32,28)
  oval(g,m,[x,y,base-.388],[2.797,2.971,.668],ihc,23)
  oval(g,edge,[x,y,base],[2.431,2.664,.297],ihc,20)
  org.nucleus(g,ihc,[x-.051,y-.94,-2.598],[2.339,1.937,2.698])
  for(let i=0;i<7;i++){
    const X=x+1.893*Math.cos(i*2.28),z=1.53+2.94*((i*1.67)%1)
    org.mito(g,ihc,[X,y-.612,z],.935,.53*Math.sin(1.65*i))
  }
  const pores=brush(g,x,y,base,ihc,1)
  const current=u=>activity(acoustic(u))
  channels(s,excite,pores,current,'z',.094)
  flux(s,fluid,colors.inward,pores.map(([a,b,c])=>t=>[a+.263*(1-t),b-.211,c+1.62-3.86*t]),
    current,{r:.121,rate:24,copies:4})
  const contact=[x-.633,y-.966,-8.517]
  ribbon(s,syn,contact,u=>activity(acoustic(u-.038)))
  const ca=[[x-2.612,y-1.66,-6.62],[x-2.479,y-.53,-6.991]]
  channels(s,syn,ca,u=>activity(acoustic(u-.025)),'x',.146)
  flux(s,syn,colors.ca,ca.map(([a,b,c])=>line([a-1.36,b,c],[a+1.642,b,c-.35])),
    u=>activity(acoustic(u-.027)),{r:.143,copies:3,rate:19})
  const branch=mat(0xe4aa37),bouton=[contact[0],contact[1],contact[2]-1.884]
  oval(g,branch,bouton,[1.687,1.372,.948],spiral,18)
  const hemi=[-25.91,-7.38,-11.74]
  thread(g,branch,spiral,[bouton,[-19.56,-6.65,-11.18],[-22.75,-7.257,-12.24],hemi],t=>.485-.135*t,23,10)
  cable(s,spiral,[hemi,[-28.33,-7.39,-11.33],[-32.16,-7.17,-10.07],[-37.41,-6.64,-11.61],[-43.63,-6.27,-10.08]],
    .621,tonic(u=>activity(acoustic(u-.061)),8),.079,{period:6.74})
  voltage(s,m,u=>acoustic(u-.016))
  voltage(s,branch,u=>.51*activity(acoustic(u-.049)))
}

function outer(s,org,brush){
  const active=cytoplasm(0xce8468),background=cytoplasm(0xb46e65)
  const seal=mat(0xf2c292)
  for(const x of [5.02,13.36,21.7])for(const y of [-3.72,3.54,10.8]){
    const lead=y<0,g=lead?s.organ:s.back
    const m=lead?active:background
    thread(g,m,ohc,[[x-2.76,y,-8.71],[x-1.611,y,-1.477],[x,y,base]],t=>
      2.384-.257*Math.cos(3.73*t)-.461*step(t,.76,1),19,16)
    oval(g,seal,[x,y,base-.173],[2.47,2.648,.454],ohc,17)
    if(lead)org.nucleus(g,ohc,[x-2.33,y-1.721,-5.451],[1.272,.815,1.882],-.15,false)
    brush(g,x,y,base,ohc,1,lead)
  }
  voltage(s,active,u=>.39*acoustic(u-.016))
}

export function hearing(s){
  const org=cellular(),brush=hairBrushes()
  partition(s,org)
  inner(s,org,brush)
  outer(s,org,brush)
  // Displacement is relative to the osseous side. Outer hair cells change
  // length axially. The tectorial surface follows the tallest outer tips.
  rock(s,(x,y,z,d)=>{
    const lateral=step(x,-10,2)
    const plate=1.69*d*step(x,-31,-16)*(1-step(x,24,34))
    const prestin=-.83*d*step(z,-8.71,base)*lateral
    const L=Math.min(7.34,Math.max(0,z-base)),angle=.317*d
    return [x+L*Math.sin(angle),y,z+plate+prestin-L*(1-Math.cos(angle))]
  })
  slider(s,fluid,0x85e2f5,[-21.45,-8.48,11.86],acoustic,.684)
  return {
    title:'Звук в спиральном органе',seconds:18,
    context:'Один поперечный срез улитки. Увеличены подвижность пучков, синаптическая щель и интервалы разрядов. Голубые точки обозначают вход катионов у верхушки, лиловые — Ca²⁺ в основании, зелёные — глутамат.',
    full:view(11,12,[-4.32,1.873,1.614],92,57),detail:view(4,4,[],29,29),
    tags:[
      label(ihc,[-17.42,-7.92,-2.74],-1,'Внутренняя клетка'),
      label(bundle,[-16.23,-4.67,10.76],-1,'Стереоцилии'),
      label(ohc,[13.12,-6.23,1.04],1,'Наружные клетки'),
      label(spiral,[-29.31,-7.49,-11.03],-1,'К спиральному узлу'),
      {...label(tm,[3.32,-6.72,16.79],1,'Покровная мембрана'),tissue:true},
      {...label(bm,[15.76,-7.46,-15.08],1,'Базилярная мембрана'),tissue:true}
    ],
    chapters:[
      [0,'Волна в улитке','Стремечко передаёт колебания через окно преддверия. На участке базилярной мембраны видны один ряд внутренних и три ряда наружных волосковых клеток.',
        ['oval_window_drive',bm,corti]],
      [.099,'Пучки отклоняются','Покровная мембрана связана с высокими стереоцилиями наружных клеток. Внутренний пучок отклоняется преимущественно из-за движения жидкости.',
        [tm,ihc,ohc,bundle]],
      [.142,'К высокому краю','Верхушечные связи натягиваются. Через открытые каналы K⁺ входит из эндолимфы, и внутренняя волосковая клетка деполяризуется.',
        [link,fluid,excite]],
      [.203,'Синаптическая лента','В основании клетки усиливается вход Ca²⁺. Везикулы выделяют больше глутамата, который возбуждает чувствительное окончание.',
        [syn,ihc]],
      [.299,'Обратное отклонение','При наклоне к низкому краю часть каналов закрывается. Волосковая клетка гиперполяризуется и выделяет меньше глутамата.',
        [inhibit,link]],
      [.495,'Следующая полуволна','При деполяризации наружные волосковые клетки укорачиваются. Белок престин помогает усиливать колебания улитковой перегородки.',
        [ohc,bm,tm]],
      [.551,'Нервный разряд','Потенциал внутренней клетки меняется плавно. Импульс возникает в отростке нейрона спирального узла близ границы миелина и идёт по улитковой части VIII пары.',
        [syn,spiral]],
      [.83,'Затухание','По мере ослабления колебаний ответ возвращается к исходной активности. Частота звука связана с местом максимального движения базилярной мембраны.',
        [corti,bm,spiral]]
    ],
    animate(u){
      const d=acoustic(u)
      this.move(d)
      const basal=hold(u,.158,.253,.329,.449)+hold(u,.507,.645,.836,.96)
      const outer=hold(u,.382,.479,.497,.597)
      this.center=this.at(mix(mix([-16.11,-5.24,6.99],[-21.08,-5.81,-7.91],basal),[7.1,-3.69,3.08],outer))
      this.caption=Math.abs(d)<.041?'Спиральный орган':d>0?'К высокому краю':'К низкому краю'
    }
  }
}


const macula='utricular_macula',saccule='saccular_macula',crista='vestibular_ampullary_crista'
const cupula='vestibular_cupula',otolith='vestibular_otolithic_membrane',stone='vestibular_otoconia'
const typeI='vestibular_hair_type_i',typeII='vestibular_hair_type_ii'
const kin='vestibular_kinocilium',stria='vestibular_striola',vest='vestibular_afferent_spike'
const rise='vestibular_sign_excitation',fall='vestibular_sign_inhibition',pair='vestibular_push_pull'
const cut=4.83

function platform(s,org,site){
  const g=s.back,stalk=cytoplasm(0xb27971),basal=mat(0xe4aa88),apex=mat(0xebaf86)
  const ridge=site===crista
  const support=(u,v,t)=>{
    const x=(u-.5)*58.32
    return [x,-6.12+19.36*v,-15.61+1.81*t-(ridge?.036*x*x*.32:0)]
  }
  for(const a of [0,1]){
    surface(g,basal,40,11,(u,v)=>support(u,v,a),site)
    surface(g,basal,40,1,(u,t)=>support(u,a,t),site)
    surface(g,basal,11,1,(v,t)=>support(a,v,t),site)
  }
  for(const y of [-2.46,6.21]){
    for(const x of [-26.53,-14.15,0,14.15,26.53]){
      const z=-14.37-(ridge?.01152*x*x:0)
      thread(g,stalk,site,[[x,y,z],[x+.56,y,-9.6],[x-.273,y,-1.15],[x,y,cut-.342]],
        t=>2.399+.866*sq(Math.sin(Math.PI*(t+.387))),19,13)
      org.nucleus(g,site,[x+.415,y-2.27,-9.913],[1.84,.951,2.19],.06,false)
      oval(g,apex,[x,y,cut-.566],[3.432,3.54,.79],site,15)
    }
  }
  const cover=(u,v)=>[(u-.5)*57.81,-5.431+17.1*v+.237*Math.cos(u*32),cut-.46+.127*Math.sin(16*u)]
  surface(g,apex,52,9,cover,site)
  thread(g,apex,site,samples(30,u=>cover(u,0)),.213,42)
  if(!ridge){
    const band=mat(0x935975)
    for(const x of [-.63,.18,.99]){
      thread(g,band,stria,samples(19,v=>[x-.31+.021*(v*16-4)**2,-5.57+16.68*v,cut+.026]),
        .104,19,7)
    }
  }
}

function otoconia(s){
  const g=s.organ,rand=random(3041)
  const membrane=(u,v,t)=>{
    const x=60.16*(u-.5),y=-7.19+19.6*v
    return [x,y,10.92+.135*Math.sin(x*.582)+.417*v+4.117*t]
  }
  sheet(g,otolith,0x68b3c2,membrane,48,13,.46)
  const fibril=mat(0x97d4cf,{transparent:true,opacity:.74,depthWrite:false,forceSinglePass:true})
  for(let i=0;i<32;i++){
    const u=.022+.947*i/31
    thread(g,fibril,otolith,samples(9,t=>membrane(u+.005*Math.cos(t*6.28+i),.038+.026*Math.sin(i),t)),.05,10,5)
  }
  const minerals=[0xf1dfbc,0xf6ebd4,0xdac6ad].map(color=>mat(color,{roughness:.31,flatShading:true}))
  // Six-sided, faceted calcium carbonate crystals with sloping end faces.
  for(let j=0;j<5;j++)for(let i=0;i<16;i++){
    const u=.04+.0604*i+.012*(j%2),v=.067+j*.205+.073*rand()
    const c=membrane(u,v,1),a=.957+rand()*.861,r=.57+rand()*.546,tilt=(rand()-.5)*.873
    const phi=rand()*Math.PI
    const m=minerals[Math.floor(rand()*minerals.length)]
    const widths=[0,.75,1,1,.75,0],ends=[-1.11,-.86,-.657,.657,.86,1.11]
    surface(g,m,5,6,(t,b)=>{
      const h=Math.round(t*5),theta=TAU*b+phi
      const x=a*ends[h],z=r*widths[h]*Math.sin(theta)
      return [c[0]+x*Math.cos(tilt)-z*Math.sin(tilt),c[1]+r*widths[h]*Math.cos(theta),
        c[2]+r*.75+x*Math.sin(tilt)+z*Math.cos(tilt)]
    },stone)
  }
}
function gelatinousCupula(s){
  const g=s.organ
  const point=(u,v,t)=>{
    const x=(u*2-1)*(29.16-6.61*t*t),y=2.46+(v*2-1)*(10.38-3.78*t*t)
    return [x,y,10.663+17.46*t-2.052*t*sq(2*u-1)+.259*Math.sin(u*19.28)]
  }
  sheet(g,cupula,0x7fbed2,point,50,12,.409)
  const line=mat(0xa6e1d7,{transparent:true,opacity:.51,depthWrite:false})
  for(let i=0;i<35;i++){
    const pos=(i+.45)/35
    thread(g,line,cupula,samples(16,t=>point(pos+.008*Math.sin(8*t+i),.07+.052*Math.sin(9*t+i*2),t)),.065,23,5)
  }
}

function calyx(s,org,brush,x,y,sign,front){
  const g=s.back,m=cytoplasm(0xcf8e63),cup=cytoplasm(0x9384aa)
  const axis=line([x,y,-8.7],[x,y,cut]),r=t=>.465+2.768*Math.sin(Math.PI*t)**.718+.782*t
  thread(g,m,typeI,[axis(0),axis(1)],r,27,17)
  if(front){
    shell(g,cup,typeI,line([x,y,-9.633],[x,y,.716]),t=>.594+r(Math.max(0,(10.349*t-.933)/(cut+8.7))),
      t=>.512+r(Math.max(0,(10.349*t-.933)/(cut+8.7))),2.39,25,15)
    org.nucleus(g,typeI,[x,y-2.64,-3.14],[1.637,.853,1.957],0,false)
    thread(g,cup,typeI,[[x,y,-8.86],[x+.921,y,-12.68],[x+1.71,y,-16.53]],t=>.967-.536*t,12,8)
  }
  oval(g,m,[x,y,cut-.317],[2.978,2.99,.741],typeI,14)
  brush(g,x,y,cut,typeI,sign,false)
}
function vestibularCell(s,org,brush,x,sign,drive){
  const g=s.organ,y=-3.84,side=x<0?-1:1
  const membrane=cytoplasm(x<0?0x48a99b:0x9589cd),plate=mat(0xffcb93)
  const response=u=>sign*drive(u)
  const potential=u=>activity(response(u-.025))
  const center=line([x,y,-8.978],[x,y,cut])
  const width=t=>2.611+1.149*Math.sin(Math.PI*t)-2.08*(1-step(t,0,.147))
  shell(g,membrane,typeII,center,width,width,2.61,25,22)
  oval(g,plate,[x,y,cut-.179],[2.995,3.082,.514],typeII,19)
  org.nucleus(g,typeII,[x,y-1.576,-2.083],[2.021,1.841,2.51])
  for(const d of [-1,0,1])org.mito(g,typeII,[x+1.36*d,y-1.07,1.987+.226*d],.94,.26*d)
  const pores=brush(g,x,y,cut,typeII,sign)
  channels(s,rise,pores,u=>activity(response(u)),'z',.109)
  flux(s,rise,colors.inward,pores.map(([a,b,c])=>t=>[a+.224*(1-t)*sign,b-.157,c+1.38-3.31*t]),
    u=>activity(response(u)),{r:.12,rate:24,copies:4})
  const m=mat(x<0?0xdb992d:0xc9864b),root=[x-.45,-5.82,-13.294]
  const vesicle=mat(0xf1a967)
  for(const d of [-1,0,1]){
    const z=-8.53+d*d*.816,p=[x+d*1.771,y-1.24,z]
    for(const h of [-.27,.12,.362]){
      oval(g,vesicle,[p[0]+h,p[1],z+.15+.47*Math.cos(h*7)],[.163,.153,.16],typeII,9)
    }
    const b=[p[0]+d*.468,p[1]-.239,z-1.293]
    oval(g,m,b,[.776,.754,.518],vest,15).rotation.y=-d*.243
    thread(g,m,vest,[root,[x+d*1.06,-6.07,-11.72],b],t=>.357-.092*t,13)
    flux(s,typeII,colors.glutamate,[-.214,.209].map(dx=>line([p[0]+dx,p[1]-.15,z],
      [b[0]+dx,b[1]-.15,b[2]+.272])),potential,{copies:2,rate:17,r:.139})
  }
  const path=side<0?[root,[-9.25,-6.01,-16.37],[-15.72,-6.24,-18.48],
    [-24.33,-5.79,-17.811],[-33.83,-5.85,-19.09]]:
    [root,[5.75,-6.109,-16.58],[-1.147,-6.06,-20.537],[-14.28,-6.21,-21.95],[-33.85,-6.04,-22.79]]
  cable(s,vest,path,.634,tonic(u=>.293+activity(response(u-.047)),9),side<0?.075:.112,
    {wrap:side<0?0xffdb8b:0xf9aa79})
  voltage(s,membrane,u=>response(u-.012))
  voltage(s,m,u=>.428*response(u-.038))
}

export function balance(s,start){
  const site=start.startsWith('crista_')?crista:start.startsWith('saccule_')?saccule:macula
  const ridge=site===crista,vertical=site===saccule,right=start.endsWith('_r')
  const org=cellular(),brush=hairBrushes()
  const sign=x=>ridge?1:(vertical?1:-1)*Math.sign(x)
  const first=u=>ridge?hold(u,.106,.183,.209,.475):hold(u,.106,.234,.319,.446)
  const last=u=>ridge?hold(u,.579,.661,.684,.924):hold(u,.568,.697,.793,.932)
  const drive=u=>(ridge&&!right?-1:1)*(first(u)-last(u))
  platform(s,org,site)
  if(ridge)gelatinousCupula(s)
  else otoconia(s)
  for(const x of [-20.47,-7.42,7.42,20.47]){
    calyx(s,org,brush,x,6.467,sign(x),false)
    if(Math.abs(x)>8)calyx(s,org,brush,x,-2.77,sign(x),true)
    else vestibularCell(s,org,brush,x,sign(x),drive)
  }
  rock(s,(x,y,z,d)=>{
    const flex=ridge?1-.632*step(z,14.38,29.3):1
    const h=Math.min(8.29,Math.max(0,z-cut)),angle=.356*d*flex
    return [x+h*Math.sin(angle),y,z-h*(1-Math.cos(angle))]
  })
  const key=ridge?cupula:otolith
  slider(s,key,0x73cdd9,[.533,-8.33,ridge?19.14:14.237],drive,1.3)
  const side=right?'правой':'левой',dest=vertical?'от линии смены полярности':'к линии смены полярности'
  const firstSite=ridge?'Горизонтальный проток':vertical?'Вертикальное пятно':'Горизонтальное пятно'
  const common='Видны две цилиндрические клетки типа II и отдельные чашевидные контакты у клеток типа I. Точки показывают ионный ток и выделение глутамата. Размеры и время условны.'
  return {
    title:ridge?'Поворот головы и купула':vertical?'Пятно мешочка':'Пятно маточки',
    seconds:18,
    context:ridge?'Пример для '+side+' горизонтальной ампулы. Движение купулы показано относительно гребешка. '+common:
      'Сдвиг показан относительно сенсорного эпителия. В этом срезе киноцилии ориентированы '+dest+'. Рядом проходит изогнутая стриола. '+common,
    full:view(11,10,[-1.62,1.16,ridge?2.82:-2.34],77,ridge?64:53),
    detail:view(5,4,[],32,31),
    tags:[
      label(kin,[-7.42+2.71*sign(-7.42),-3.84,12.81],-1,'Киноцилия'),
      label(typeII,[7.42,-6.47,-2.26],1,'Клетка II типа'),
      label(vest,[-22.58,-6.11,-17.89],-1,'К узлу Скарпы'),
      label(ridge?cupula:stone,[14.26,-5.82,ridge?23.41:15.842],1,ridge?'Купула':'Отоконии'),
      {...label(typeI,[-20.47,-5.91,-3.94],-1,'Чашевидное окончание'),tissue:true},
      ...ridge?[]:[{...label(stria,[.44,-4.75,4.87],1,'У стриолы'),tissue:true}]
    ],
    chapters:ridge?[
      [0,firstSite,'На гребешке пучки обращены в одну сторону и входят в прозрачную купулу. В ней нет отоконий. Уже в покое афференты посылают импульсы.',
        [crista,cupula,typeII,vest]],
      [.106,'Начало поворота направо','Эндолимфа по инерции отстаёт от движения протока. Купула смещается относительно эпителия и отклоняет пучки.',
        [cupula,kin,pair]],
      [.177,right?'К киноцилии':'От киноцилии',right?'В правой горизонтальной ампуле растут вход K⁺, выделение глутамата и частота импульсов. В левой частота снижается.':
        'В левой горизонтальной ампуле вход K⁺ и выделение глутамата уменьшаются. Частота разрядов падает, а справа возрастает.',
        [right?rise:fall,vest,pair]],
      [.326,'Равномерное вращение','При достаточно долгом вращении с постоянной скоростью купула возвращается к исходному положению. Частота разрядов приближается к фоновой.',
        [cupula,crista]],
      [.579,'Остановка головы','Эндолимфа ещё движется. Купула на короткое время отклоняется в противоположную сторону. Знаки ответа справа и слева меняются.',
        [cupula,pair,right?fall:rise]],
      [.806,'Восстановление','Купула возвращается к покою. Импульсы от этого лабиринта идут к преддверному узлу и по преддверной части VIII пары той же стороны.',
        [vest,typeI,typeII]]
    ]:[
      [0,firstSite,'Над волосковыми клетками лежит желатинозная мембрана с отокониями. Афференты уже в покое проводят импульсы к преддверному узлу.',
        [site,otolith,stone,vest]],
      [.106,vertical?'Ускорение вниз':'Линейное ускорение','В начале движения отолитовая мембрана по инерции отстаёт. Её сдвиг относительно эпителия отклоняет пучки волосковых клеток.',
        [stone,otolith,site]],
      [.193,'Две полярности','У соседних групп киноцилии ориентированы '+dest+'. Один сдвиг отклоняет часть пучков к киноцилии, другие — от неё.',
        [stria,kin,typeII]],
      [.264,'Частота меняется','При наклоне к киноцилии в клетку входит больше K⁺. Растут выделение глутамата и частота разрядов. У противоположно ориентированной клетки они снижаются.',
        [rise,fall,vest]],
      [.432,'Ровное движение','При постоянной скорости без изменения наклона головы сдвиг стихает. Оба афферента приближаются к исходной частоте.',
        [site,otolith]],
      [.568,'Торможение','Теперь отолитовая мембрана смещается в другую сторону. Разряды учащаются у той группы, которая перед этим отвечала урежением.',
        [rise,fall,kin]],
      [.841,'К преддверному узлу','При любом знаке сдвига направление нервных импульсов сохраняется. Они следуют по преддверной части VIII пары на стороне этого лабиринта.',
        [vest,typeI,typeII]]
    ],
    animate(u){
      const d=drive(u)
      this.move(d)
      const receptors=hold(u,.247,.397,.482,.599)+hold(u,.697,.823,.866,.988)
      this.center=this.at(mix([.26,-3.44,7.41],[-.638,-5.6,-7.614],receptors))
      this.caption=ridge?(right?'Правая ампула':'Левая ампула'):vertical?'Мешочек':'Маточка'
    }
  }
}
