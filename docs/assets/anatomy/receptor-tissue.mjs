import {TAU,mat,surface} from './micro-geometry.mjs'
import {consolidate} from './micro-tissue.mjs'
import {group,oval,random,samples,thread,step} from './receptor-geometry.mjs'

const width=39,depth=19
const sq=x=>x*x
const ridge=(x,y)=>.731*x+.1*y+.0024*x*y+.27*Math.sin(.285*y+.18*x)
export const papilla=(x,y=0)=>5.24+3.75*Math.cos(x*TAU/23+.111*y)+.36*Math.sin(.68*x-.19*y)
const hairline=(x,y=0)=>3.4+1.49*Math.cos(.438*x+.075*y)+.38*Math.sin(.79*x-.28*y)
const cornified=(x,y)=>18+.46*Math.cos(ridge(x,y))+.1*Math.cos(2*ridge(x,y))
const scalp=(x,y)=>9.35+.23*Math.cos(.63*x+.2*y)+.21*Math.sin(.45*y+.32*x)

// Coordinates for these textures are frozen before deformation. Cell rows
// on the face are continuous with the strata on both sides of the block.
function skinMaterial(color,layer){
  const m=mat(color,{roughness:.65,metalness:.005})
  m.customProgramCacheKey=()=> 'skin-section-'+layer
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n rest=position;')
    shader.fragmentShader='varying vec3 rest;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=rest.x+.65*rest.y;
      float z=rest.z;
      float g=sin(21.3*x+12.6*z)*cos(16.1*z-7.5*x);
      float t=.998+g*.029;
      #if ${layer} == 1
        float twist=.93*sin(x*.43+z*.74)+.35*sin(.75*x-.66*z);
        float fiber=sin(z*4.9+twist*2.7+.35*x)+sin(9.18*z+.80*sin(x*1.6)+twist*4.);
        t+=.047*fiber+.054*twist+.042*sin(.74*x-2.37*z);
        t*=.75+.20*smoothstep(-13.,-2.,z);
      #elif ${layer} == 3
        float row=(z+.35*sin(.79*x)+.28*cos(.32*x-z*.38))*.7;
        float col=x*.51+.5*mod(floor(row),2.)+.07*sin(2.4*z);
        vec2 d=fract(vec2(col,row))-.5;
        float q=length(d*vec2(.94,1.08));
        t+=.057*sin(5.1*floor(col)+4.8*floor(row));
        t-=.21*(1.-smoothstep(.085,.186,q))+.088*smoothstep(.412,.53,q);
      #elif ${layer} == 5
        float w=.73*rest.x+.1*rest.y+.0024*rest.x*rest.y;
        float sc=sin((z-.4*cos(w))*12.);
        t+=.079*sc+.037*cos(w*2.11)+.047*cos(w);
      #else
        t+=.06*sin(x*1.49-z*2.23);
      #endif
      diffuseColor.rgb*=t;
    `)
  }
  return m
}

// Rounded corners without clipping the digit pad or relying on a camera mask.
function plane(u,v){
  const x=(u*2-1)*width,d=Math.max(0,Math.abs(x)-width+3)
  const inset=3-Math.sqrt(Math.max(0,9-d*d))
  return [x,inset+v*(depth-2*inset)]
}
export function skin(s,hairy=false){
  const g=s.back,rand=random(57273)
  const top=hairy?scalp:cornified,line=hairy?hairline:papilla
  const fat=(x,y=0)=>-10.75+1.12*Math.cos(x*.34+.21*y)+.8*Math.sin(.6*x-.1*y)
  const bounds=[()=>-25.7,fat,line,(x,y)=>line(x,y)+1.2,(x,y)=>top(x,y)-(hairy?1.18:4.83),
    (x,y)=>top(x,y)-(hairy?.73:3.72),top]
  const colors=[0xb37050,0xba746f,0x985068,0xd78c85,0xc26c62,0xf6b482]
  const identity=hairy?'hairy_skin':'glabrous_finger_pad'
  const layers=['hypodermis',identity,'epidermis','epidermis','epidermis','epidermis']
  for(let i=0;i<6;i++){
    const m=skinMaterial(colors[i],i),key=layers[i]
    const point=(u,v,t)=>{
      const [x,y]=plane(u,v),bottom=bounds[i](x,y)
      return [x,y,bottom+(bounds[i+1](x,y)-bottom)*t]
    }
    const n=[4,8,2,6,2,3][i]
    for(const side of [0,1]){
      surface(g,m,112,n,(u,t)=>point(u,side,t),key)
      surface(g,m,18,n,(v,t)=>point(side,v,t),key)
    }
    if(i===5||!i)surface(g,m,112,25,(u,v)=>point(u,v,i?1:0),key)
  }
  const granule=mat(0x743557),keratin=mat(0xf8c491)
  for(let x=-36;x<=36;x+=1.02){
    const z=line(x)+.67
    if(hairy&&Math.abs(x-2)<4)continue
    oval(g,granule,[x,-.026,z],[.208,.112,.324+rand()*.118],'epidermis',8).rotation.y=
      -.43*Math.atan((line(x+.1)-line(x-.1))*5)
  }
  for(let j=0;j<(hairy?1:4);j++){
    const points=samples(88,t=>{
      const x=72*t-36
      return [x,-.137,top(x,0)-.44-j*.885+.065*Math.sin(.75*x+1.26*j)]
    })
    thread(g,keratin,'epidermis',points,.052,100,5)
  }
  // Arteriolar loops stay below the basement membrane, even at full load.
  const pink=mat(0xab4852),violet=mat(0x88405c),stroma=mat(0xe4a18c)
  const row=x=>-6.1+1.01*Math.sin(.34*x)+.6*Math.sin(.7*x)
  for(const sign of [-1,1]){
    const f=x=>row(x)+sign*.56
    const m=sign<0?pink:violet
    thread(g,m,identity,samples(39,t=>[72*t-36,.018,f(72*t-36)]),.21,78)
    const centers=hairy?[-28.68,-14.34,14.34,28.68]:[-23,23]
    for(const a of centers){
      const x=a+sign*3.8,z=line(a)-.86
      thread(g,m,'dermal_papilla',[[x,0,f(x)],[a+sign*1.48,-.17,f(x)+1.29],
        [a+sign*.82,-.1,-.82],[a+sign*.91,-.114,z*.6],[a+sign*.52,-.082,z-.57],[a,-.06,z]],
        t=>.18-.047*t,21)
    }
  }
  for(let i=0;i<68;i++){
    const x=rand()*65-32.5,z=-9.2+rand()*11.3
    const w=2+rand()*4
    thread(g,stroma,identity,samples(5,t=>[x+w*(t-.5),.005,z+.35*Math.sin(5.2*t+x)]),
      t=>.013+.059*Math.sin(t*Math.PI),6,5)
  }
  const lipid=[0xe8a454,0xde8f50,0xe29b5d].map(c=>mat(c,{roughness:.48})),lipidN=mat(0x995563)
  for(let j=0;j<3;j++)for(let i=0;i<17;i++){
    const x=i*4.45-35.6+(j%2?1.68:0)+rand()*.95-.28
    if(Math.abs(x)>36.3)continue
    const z=fat(x)-2.57-(j*4.36+rand()*.947)
    const rx=2.19+rand()*.58,rz=Math.min(z+25.62,2.15+rand()*.66)
    if(rz<.35)continue
    oval(g,lipid[(i+2*j)%3],[x,.29,z],[rx,1.39,rz],'hypodermis',16)
    oval(g,lipidN,[x+rx*.77,-.44,z-.1],[.18,.13,.37],'hypodermis',8).rotation.y=rand()-.5
  }
  const pale=mat(hairy?0xf9bd93:0xffca93,{roughness:.59})
  for(let i=-4;i<=4&&!hairy;i++){
    const path=samples(25,t=>{
      const y=1+17*t
      let x=i*TAU/.731
      for(let j=0;j<3;j++)x-=(ridge(x,y)-i*TAU)/.76
      return [x,y,top(x,y)-.056]
    })
    thread(g,pale,identity,path,.127,30,7)
  }
}

export function padField(sharp=false){
  const x0=sharp?-14:-6,depth=sharp?4.7:3.4
  return (x,y,z,t)=>{
    const dx=x-x0,dy=y-3.5
    const load=t*Math.exp(-(sq(dx)+sq(dy))*(sharp?.023:.00257))*step(z,-24,18)
    return [x+.066*dx*load,y+.074*dy*load,z-depth*load]
  }
}

// A blunt tactile contactor. Its rounded edge stays outside the intact skin.
export function probe(s,x,kind){
  const p=group(s.tools),point=kind==='point',thermal=kind==='heat'
  const r=point?2.45:thermal?5.4:10
  const ceramic=mat(thermal?0xd77547:0x9ac4d1,{roughness:.254,metalness:.11})
  const band=mat(thermal?0x9a4635:0x467483,{roughness:.28,metalness:.2})
  const face=mat(thermal?0xf68b3d:0xc2e0e0,{roughness:.42})
  const key=thermal?'heat_nociceptor':point?'mechanonociceptor':'glabrous_finger_pad'
  const profile=point?[[0,0],[.22,.07],[.42,.31],[.59,.78],[.89,3.8],[.99,5],[1,8.7],[.88,9.3],[0,9.3]]:
    [[0,0],[.37,.11],[.73,.46],[.92,.96],[.99,1.65],[1,2.18],[1,4.4],[.97,4.95],[.81,5.48],[.5,5.48],[.49,6],[.49,8.32],[.41,8.9],[0,8.9]]
  const colors=profile.map((_,i)=>i<(point?4:5)?face:i===(point?4:6)||i===(point?6:9)?band:ceramic)
  for(let j=1;j<profile.length;j++){
    const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
    surface(p,colors[j-1],1,40,(t,v)=>{
      const radius=r*(r0+t*(r1-r0))
      return [radius*Math.cos(TAU*v),radius*Math.sin(TAU*v),z0+t*(z1-z0)]
    },key)
  }
  consolidate(p)
  p.position.set(x,3.5,0)
  // Contact follows the highest deformed ridge under the underside of
  // the probe. Precompute at rest and under full load, never from frame dt.
  const field=padField(point)
  const contact=t=>{
    let height=-Infinity
    for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
      const X=x+i*r/20,Y=3.5+j*r/20
      if(Y<0||Y>depth)continue
      const [a,b,z]=field(X,Y,cornified(X,Y),t)
      const q=Math.hypot(a-x,b-3.5)/r
      if(q>1)continue
      let k=1
      while(profile[k][0]<q)k++
      const [r0,z0]=profile[k-1],[r1,z1]=profile[k]
      height=Math.max(height,z-z0-(z1-z0)*(q-r0)/(r1-r0))
    }
    return height
  }
  const rest=contact(0),loaded=contact(1)
  return (t,lift,heat=0)=>{
    p.position.z=rest+(loaded-rest)*t+lift-.061
    face.emissive.setHex(0xff420b);face.emissiveIntensity=heat
    ceramic.emissive.setHex(0xff3306);ceramic.emissiveIntensity=heat*.53
  }
}
