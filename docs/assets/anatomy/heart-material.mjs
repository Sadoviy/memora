import * as T from './three.mjs'

// A small periodic volume, sampled in the undeformed tissue. Moisture and
// grain remain attached during torsion, and there is no seam around the apex.
function surfaceNoise(){
  const side=64,data=new Uint8Array(4*side**3)
  let seed=3187
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const jitter=Float32Array.from({length:3*512},()=>.18+.64*rand())
  for(let z=0,k=0;z<side;z++)for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    let first=9,second=9
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let a=-1;a<=1;a++){
      const index=3*((((z>>3)+i)&7)*64+(((y>>3)+j)&7)*8+(((x>>3)+a)&7))
      const dx=a+jitter[index]-(x&7)*.125,dy=j+jitter[index+1]-(y&7)*.125,dz=i+jitter[index+2]-(z&7)*.125
      const d=dx*dx+dy*dy+dz*dz
      if(d<first){second=first;first=d}else if(d<second)second=d
    }
    data[k++]=rand()*256
    data[k++]=rand()*256
    data[k++]=255*Math.min(1,2.1*(Math.sqrt(second)-Math.sqrt(first)))
    data[k++]=255*Math.min(1,1.3*Math.sqrt(first))
  }
  const map=new T.Data3DTexture(data,side,side,side)
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
const vertexShader=`
attribute float element;
attribute vec3 rest;
attribute vec4 tissue;
attribute vec2 electrical;
uniform sampler2D colors;
uniform float reveal,valves,highlightValve;
varying vec3 world,nv,reference;
varying vec4 props;
varying vec2 signal;
varying float indexId,selected,depth;
void main(){
  vec4 entry=texture2D(colors,vec2((mod(element,2048.)+.5)/2048.,(floor(element/2048.)+.5)/2.));
  float flags=floor(entry.a*255.+.5);
  bool hoop=abs(tissue.x-11.)<.25;
  if(flags<.5&&!(hoop&&valves>.5)){gl_Position=vec4(0.,0.,3.,1.);return;}
  if(hoop&&valves>.5&&highlightValve>=0.&&abs(tissue.z/85.-highlightValve)>.1){
    gl_Position=vec4(0.,0.,3.,1.);return;
  }
  selected=mod(flags,4.)==2.?1.:0.;
  if(highlightValve>=0.&&abs(tissue.x-4.)<.25&&abs(tissue.z/85.-highlightValve)<.2)selected=.55;
  world=position;
  reference=rest-vec3(19.,-24.,1289.);
  props=vec4(tissue.x,tissue.yzw/255.);
  nv=normalMatrix*normalize(normal);
  signal=electrical/16.;
  indexId=element;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  depth=gl_Position.z*.5+.5;
  if(reveal>.5)gl_Position.z=gl_Position.z*.5+.5-selected;
}`
const fragmentShader=`
precision highp sampler3D;
uniform sampler3D grain;
uniform vec4 section;
uniform bool identify;
uniform float pxPerMM,atlas,studio,turn,valves,electric,ms,reveal;
uniform float perfusion,transmit;
uniform vec3 travel,pulse;
varying vec3 world,nv,reference;
varying vec4 props;
varying vec2 signal;
varying float indexId,selected,depth;
vec3 safe(vec3 n){return n*inversesqrt(max(dot(n,n),.0000001));}
float sq(float x){return x*x;}
vec3 softbox(vec3 l,vec3 n,vec2 scale){
  vec3 h=normalize(l+vec3(0.,0.,1.));
  vec3 a=normalize(cross(h,vec3(0.,1.,0.)));
  vec3 b=cross(h,a);
  float e=sq(dot(n,a)*scale.x)+sq(dot(n,b)*scale.y);
  return vec3(exp(-e*1.6),exp(-e*.18),exp(-e*4.))*smoothstep(.42,.92,dot(n,h));
}
void main(){
  float cutting=dot(section.xyz,section.xyz);
  if(dot(world,section.xyz)>section.w)discard;
  if(identify){
    float z=floor(clamp(depth,0.,1.)*65535.+.5);
    float i=floor(indexId+.5);
    gl_FragColor=vec4(mod(i,256.),floor(i/256.),mod(z,256.),floor(z/256.))/255.;
    return;
  }
  float k=props.x;
  bool muscle=k<3.5;
  bool leaflet=(k>3.5&&k<4.5)||k>11.5;
  bool vessel=k>4.5&&k<10.5;
  bool coronary=k>8.5&&k<10.5;
  bool hoop=abs(k-11.)<.25;
  bool cut=cutting>.5&&!gl_FrontFacing;
  float inner=props.y;
  float ao=props.w;
  vec3 n=safe(nv)*(gl_FrontFacing?1.:-1.);
  vec3 p=reference;
  // With the orthographic, view-normal section, the closest exit face
  // projects onto the true tissue footprint. Texture the plane, not its far side.
  if(cut){
    n=vec3(0.,0.,1.);
    p=world+section.xyz*(section.w-dot(section.xyz,world))-vec3(19.,-24.,1289.);
  }
  vec4 coarse=texture(grain,p*.0042+vec3(.11,.33,.41));
  vec4 lobes=texture(grain,p*.059+.34*coarse.r*.05);
  vec4 micro=texture(grain,p*.024);
  float closeup=smoothstep(2.,11.,pxPerMM);
  float noise=(coarse.r-.5)*.8+(micro.g-.5)*.32+(lobes.r-.5)*.2;
  float fibers=0.,rough=.54,wet=.76;
  float lipid=0.;
  vec3 albedo;
  if(muscle){
    float atrium=1.-step(.32,abs(k-2.));
    vec3 surface=mix(vec3(.702,.224,.198),vec3(.754,.344,.289),atrium);
    albedo=mix(surface,vec3(.729,.303,.268),inner*.86);
    if(k>2.5)albedo=vec3(.73,.285,.222);
    // Flowing collagen striae in a local ventricular frame.
    float curved=dot(p,vec3(.48,-.38,.79))+.004*(p.x*p.x+.65*p.y*p.y)+2.4*coarse.r+.33*micro.g;
    float phase=curved*8.15+1.6*lobes.g;
    fibers=sin(phase)*(1.-smoothstep(.75,4.2,fwidth(phase)));
    albedo+=vec3(.118,.079,.059)*noise+vec3(.035,.024,.022)*fibers;
    lipid=smoothstep(.22,.62,props.z+.23*(lobes.b-.35)+.14*(micro.r-.5))*(1.-inner);
    vec3 fat=mix(vec3(.73,.421,.209),vec3(.967,.788,.483),smoothstep(.035,.79,lobes.b+.21*micro.g));
    albedo=mix(albedo,fat,lipid*.93);
    rough=.56+noise*.14-.08*inner;
    wet=.92-.26*inner;
  }else if(leaflet||hoop){
    albedo=hoop?vec3(.789,.53,.391):vec3(.966,.836,.678);
    float q=dot(p,vec3(.48,.62,.56))*16.+coarse.r*6.4+micro.g;
    fibers=.62*sin(q)*(1.-smoothstep(.59,3.8,fwidth(q)));
    albedo*=1.+noise*.081+fibers*.041;
    rough=.39;wet=.97;
    if(valves>.5)ao*=.59;
  }else{
    bool blue=abs(k-6.)<.5||abs(k-8.)<.5||k>9.5;
    bool artery=k<6.5||abs(k-9.)<.5;
    if(atlas>.5)blue=!artery;
    vec3 red=coronary?vec3(.954,.241,.179):vec3(.784,.202,.16);
    vec3 low=coronary?vec3(.228,.454,.718):vec3(.229,.407,.628);
    albedo=blue?low:red;
    albedo*=1.+.093*noise;
    if(!coronary)albedo=mix(albedo,albedo*.42+vec3(.098,.02,.026),inner*.90);
    wet=coronary?1.16:.91;rough=coronary?.37:.43;
  }
  float studioDark=1.-step(.3,abs(studio-1.));
  float diffused=step(1.7,studio);
  float angle=turn-.13*studioDark;
  mat2 rotate=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 key=normalize(vec3(rotate*vec2(-.73,.78),.82-.48*studioDark+.38*diffused));
  vec3 fill=normalize(vec3(rotate*vec2(.73,.21),.34));
  vec3 rim=normalize(vec3(rotate*vec2(.46,.79),-.56));
  vec3 bounce=normalize(vec3(.12,-.79,.32));
  vec3 eye=vec3(0.,0.,1.);
  if(cut){
    vec4 cells=texture(grain,p*.115);
    float phi=dot(p,vec3(.72,.63,.24))*4.3+coarse.g*5.+micro.g*1.8;
    float strand=sin(phi)*(1.-smoothstep(1.,4.7,fwidth(phi)));
    albedo=muscle?vec3(.837,.416,.342):mix(albedo,vec3(.95,.699,.492),.32);
    albedo*=.92+lobes.b*.13+cells.g*.093+strand*.036+noise*.068;
    ao=.045;wet=.08;
  }
  // Micro-normal variation is correlated in material space, with larger
  // lobules in the epicardial adipose tissue and a smoother endocardium.
  float relief=lobes.r*.31+micro.g*.26+fibers*.085+lipid*(lobes.b-.3)*.51;
  vec2 slope=vec2(dFdx(relief),dFdy(relief));
  vec3 specNormal=safe(n-vec3(slope,0.)*(.06+.23*closeup));
  float ndk=dot(n,key),ndf=dot(n,fill);
  float wrap=.34+.14*diffused;
  float lambert=max(0.,(ndk+wrap)/(1.+wrap));
  float occlusion=clamp(1.-ao*(.76-.12*diffused),.26,1.);
  float fres=pow(max(0.,1.-max(0.,specNormal.z)),2.8);
  vec3 ambient=vec3(.416,.38,.406)-studioDark*.18+diffused*.12;
  vec3 light=ambient+vec3(.694,.667,.612)*lambert+
    vec3(.127,.178,.245)*max(0.,ndf)*(1.-.52*studioDark)+
    vec3(.16,.095,.073)*max(0.,dot(n,bounce));
  vec3 scatter=vec3(.125,.018,.009)*smoothstep(-.79,.42,-ndk)*albedo.r;
  vec3 color=albedo*light*occlusion+scatter*(1.-ao);
  vec3 A=softbox(key,specNormal,vec2(8.7,14.4)*(1.47-.95*rough));
  vec3 B=softbox(fill,specNormal,vec2(23.8,5.6));
  vec3 C=softbox(rim,specNormal,vec2(6.6,12.1));
  float film=wet*(1.-.83*ao)*(.83+micro.r*.39)*(1.-diffused*.47);
  color+=film*(vec3(1.,.945,.84)*(.12*A.x+.091*A.y+.111*A.z)
      +vec3(.73,.87,1.)*(.164*B.x+.049*B.y)
      +vec3(.643,.828,1.)*(.32*C.x+.14*C.y)*(1.+studioDark*.83));
  float contour=max(0.,dot(n,rim));
  color+=vec3(.54,.77,1.)*pow(contour,1.32)*(.25+.26*studioDark)*occlusion;
  color+=fres*occlusion*mix(vec3(.133,.111,.094),vec3(.275,.386,.55),studioDark);
  if(coronary&&perfusion>.5){
    // The branch distance is measured from the arterial ostium or venous
    // return. No back-to-front overlay is needed on these epicardial vessels.
    bool vein=k>9.5;
    float clock=vein?-travel.z:(signal.y<1.5?travel.x:travel.y);
    float force=vein?pulse.z:(signal.y<1.5?pulse.x:pulse.y);
    float u=fract((signal.x-clock)/21.);
    float tail=vein?u:1.-u;
    float wave=exp(-tail*4.5)*(1.-smoothstep(.0,.13,1.-tail))*smoothstep(0.,.04,tail);
    float glint=exp(-sq((tail-.073)*19.));
    vec3 shine=vein?vec3(.41,.90,1.):vec3(1.,.616,.314);
    color=color*(.70+.14*force)+shine*(wave*.82+glint*.49)*(.42+.68*force)*(.44+.56*occlusion);
  }
  if(!cut&&cutting>.5){
    float margin=abs(dot(world,section.xyz)-section.w)*pxPerMM;
    color+=vec3(.155,.109,.081)*(1.-smoothstep(0.,1.4,margin));
  }
  if(electric>.5){
    color*=muscle?.62:.55;
    if(muscle&&!cut&&signal.y>0.){
      float dt=mod(ms-signal.x+800.,800.);
      float recovery=mod(ms-signal.y+800.,800.);
      float excited=(1.-smoothstep(signal.y-signal.x-18.,signal.y-signal.x+22.,dt))*smoothstep(0.,12.,dt);
      float halo=exp(-dt*.048);
      color+=vec3(.57,.215,.056)*excited*occlusion+vec3(1.,.8,.34)*halo*.97;
      color+=vec3(.095,.465,.52)*exp(-recovery*.054)*occlusion;
    }
  }
  if(transmit>.5){
    float edge=pow(1.-clamp(n.z,0.,1.),2.2);
    vec3 glass=vec3(.065,.098,.144)+color*.23+vec3(.154,.262,.312)*edge;
    color=mix(glass,color,.08+.14*edge);
  }
  if(selected>.5)color=mix(color,vec3(.34,.91,.83)*(.52+.56*lambert),selected*.62);
  else if(reveal>.5)color*=.60;
  gl_FragColor=vec4(color,1.);
}`

export function heartMaterial(colors){
  return new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{
    colors:{value:colors},grain:{value:surfaceNoise()},section:{value:new T.Vector4(0,0,0,1)},
    identify:{value:false},pxPerMM:{value:1},reveal:{value:0},atlas:{value:0},valves:{value:0},
    highlightValve:{value:-1},studio:{value:0},turn:{value:0},electric:{value:0},ms:{value:0},
    perfusion:{value:0},transmit:{value:0},travel:{value:new T.Vector3()},pulse:{value:new T.Vector3()}
  }})
}
