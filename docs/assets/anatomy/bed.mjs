import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {DetailScene,attach,label,vec} from './micro-geometry.mjs'

// A complete educational microvascular unit in micrometres. Geometry is
// independent of the body mesh. The flow asset uses seconds internally.
const invalid=()=>new Error('Не удалось прочитать модель капиллярной сети')
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const WIDTH=2048
const TAU=Math.PI*2
const terms=['bed_arteriole','bed_venule','bed_capillary','bed_link']
const region=id=>id<11?0:id<22?1:id<60?2:3
const topic=id=>terms[region(id)]

function reader(buffer){
  let offset=0
  function take(Type,n){
    const end=offset+n*Type.BYTES_PER_ELEMENT
    if(n<0||end>buffer.byteLength)throw invalid()
    const out=new Type(buffer,offset,n)
    offset=end
    return out
  }
  return {
    u32:n=>take(Uint32Array,n),u16:n=>take(Uint16Array,n),i16:n=>take(Int16Array,n),
    u8:n=>take(Uint8Array,n),i8:n=>take(Int8Array,n),
    floats(n){
      const a=take(Float32Array,n)
      if(!a.every(Number.isFinite))throw invalid()
      return a
    },
    align(){offset=(offset+3)&~3},
    done(){if(offset!==buffer.byteLength)throw invalid()}
  }
}

function readWall(buffer){
  const r=reader(buffer)
  const [signature,nr,nf,sides,steps]=r.u32(5)
  if(signature!==0x31444542||!nr||nr>2048||nf!==10||sides!==32||steps!==133)throw invalid()
  const skins=[]
  for(let i=0;i<2;i++){
    const [n,nf]=r.u32(2)
    if(!n||n>65535||!nf||nf>150000)throw invalid()
    const index=r.u16(3*nf)
    for(let j=1;j<index.length;j++)index[j]+=index[j-1]
    if(index.some(j=>j>=n))throw invalid()
    const p=r.i16(3*n),arc=r.u16(n),angle=r.i8(2*n),attributes=r.u8(4*n)
    const normal=r.i8(3*n),delta=r.i8(3*n),dilated=r.i8(3*n)
    skins.push({n,index,p,arc,angle,attributes,normal,delta,dilated})
    r.align()
  }
  const rim=r.u32(3*nr)
  if(rim.some(i=>i>=skins[0].n+skins[1].n))throw invalid()
  const fibres={nf,sides,steps,xyz:r.i16(3*nf*sides*steps)}
  r.done()
  return {skins,rim,fibres}
}

function readFlow(buffer){
  const r=reader(buffer)
  const [signature,n,ticks,shapes]=r.u32(4)
  if(signature!==0x32464b42||n!==25||ticks!==4096||shapes!==256)throw invalid()
  const profile=r.floats(4*shapes)
  const channels=[[],[]]
  function clock(n,seconds){
    const delta=r.u16(n),out=new Float32Array(n)
    let sum=0
    for(let i=0;i<n;i++){
      if(i&&!delta[i])throw invalid()
      sum+=delta[i]
      out[i]=seconds*(sum/65535)
    }
    if(sum!==65535||out[0]!==0)throw invalid()
    return out
  }
  for(let j=0;j<n;j++){
    const [size]=r.u32(1),[ds]=r.floats(1)
    if(size<12||size>WIDTH||ds<=0||ds>2)throw invalid()
    const p=r.i16(size*3),basis=r.i8(size*3)
    for(let i=3;i<p.length;i++)p[i]+=p[i-3]
    r.align()
    for(const state of channels){
      const [duration,fluid,flux,rate]=r.floats(4)
      if(!(duration>.1&&duration<12&&fluid>.1&&fluid<16&&flux>=0&&rate>0&&rate<20000))throw invalid()
      const t=clock(size,duration),u=clock(size,fluid),ox=r.u16(size),params=r.u8(size*4)
      state.push({p,basis,ds,size,t,u,ox,params,duration,fluid,rate})
      r.align()
    }
  }
  const models=channels.map(paths=>{
    const [count,air]=r.u32(2)
    if(!count||count>512||!air||air>256)throw invalid()
    const marks=r.floats(13),cells=r.u16(count*2),o2=r.floats(air*8)
    if(cells.some((v,i)=>v>=(i%2?ticks:n))||marks.some((t,i)=>t<0||(i&&t<=marks[i-1])))throw invalid()
    return {paths,ticks,marks,cells,o2,profile}
  })
  r.done()
  return models
}
export async function bedData(signal){
  const load=async file=>{
    const r=await fetch(asset(file),{signal})
    if(!r.ok||!r.body)throw invalid()
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
  const [wall,flow]=await Promise.all([load('bed-wall.bin'),load('bed-flow.bin')])
  return {...readWall(wall),models:readFlow(flow)}
}

function indexAt(t,seconds){
  let lo=0,hi=t.length-1
  if(seconds<=0)return 0
  if(seconds>=t[hi])return hi
  while(hi>lo+1){
    const m=(lo+hi)>>1
    if(t[m]<=seconds)lo=m
    else hi=m
  }
  return lo+(seconds-t[lo])/(t[hi]-t[lo])
}
function at(a,j,stride=1,k=0){
  const i=Math.min(Math.floor(j),a.length/stride-2)
  return mix(a[i*stride+k],a[(i+1)*stride+k],j-i)
}
function center(path,j){
  return [at(path.p,j,3)/78,at(path.p,j,3,1)/78,at(path.p,j,3,2)/78]
}

const optics=`
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  float band(float u,float width){
    float w=clamp(fwidth(u),.005,.55);
    return (1.-smoothstep(width,width+w,abs(fract(u+.5)-.5)))*(1.-smoothstep(.20,.49,w));
  }
  float rim(vec3 n){
    return pow(1.-clamp(abs(n.z),0.,1.),1.84);
  }
  float gloss(vec3 n){
    return pow(max(0.,dot(n,normalize(vec3(-.25,.44,.89)))),32.);
  }
  vec3 colour(float oxygen){
    float s=pow(clamp((oxygen-.16)/.82,0.,1.),1.53);
    return mix(vec3(.405,.027,.175),vec3(.985,.157,.081),s);
  }
`
const wallsVertex=`
  attribute vec4 info;
  attribute vec4 local;
  varying vec4 medium;
  varying vec3 uvw,N;
  varying float nearWall,textureWeight;
  void main(){
    N=normalMatrix*normal;
    medium=info;
    uvw=local.xyz;
    textureWeight=local.w;
    nearWall=clamp(.51+(modelViewMatrix*vec4(0.,position.y+29.,0.,0.)).z/75.,.07,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const wallsFragment=optics+`
  uniform float skin,style,scale;
  varying vec4 medium;
  varying vec3 uvw,N;
  varying float nearWall,textureWeight;
  void main(){
    vec3 n=normalize(N);
    if(skin<.5)n=-n;
    float edge=rim(n),shine=gloss(n);
    float r=medium.x,sat=medium.y,artery=medium.z,vein=medium.w;
    float detail=smoothstep(.72,4.,scale);
    float arc=uvw.x;
    float angle=atan(uvw.z,uvw.y);
    // Endothelial borders taper around the elongated central thickening.
    // These are scale-aware texture cues, not cell-by-cell reconstructions.
    float Nrows=max(2.,floor(r*.72+.5));
    float v=angle*Nrows/6.2831853;
    float seam=textureWeight*(1.-smoothstep(.24,.75,fwidth(v)+.15*fwidth(arc)));
    vec2 uv=vec2(arc*.089,v);
    float mottled=mix(.5,noise(uv*vec2(2.4,1.7)),seam);
    float row=v+.095*sin(uv.x*3.)+.11*mottled;
    float run=arc*.030+.43*floor(row)+.124*mottled+.094*cos(3.14*row);
    float lines=band(row,.015)+band(run,.006);
    vec2 nuc=(fract(vec2(run,row))-.5)*vec2(6.3,5.2);
    float nucleus=exp(-dot(nuc,nuc)*1.4);
    float strip=arc*.174+.27*v+.15*mottled;
    float coat=band(strip,.038)*artery;
    vec2 nv=(fract(vec2(strip,angle/6.2831853+floor(strip)*.334))-.5)*vec2(6.5,9.);
    float muscle=exp(-dot(nv,nv)*1.12);
    float nucleusFactor=mix(nucleus,muscle,artery);
    float sidelamp=pow(max(0.,dot(n,normalize(vec3(.05,-.65,.78)))),14.);
    float relief=.61+.37*max(0.,dot(n,normalize(vec3(-.14,.55,.72))));
    float silk=pow(max(0.,dot(n,normalize(vec3(.23,.72,.69)))),19.);
    vec3 red=colour(sat);
    vec3 base;
    float alpha;
    if(skin<.5){
      base=red*(.51+.14*mottled+.26*relief)+vec3(.145,.055,.064)*edge;
      base+=.19*vec3(.86,.43,.27)*(shine+.62*silk);
      alpha=.75+.09*edge;
      if(style>.5)alpha*=style<1.5?.58:.48;
    }else{
      vec3 warm=mix(vec3(.98,.46,.39),vec3(.89,.354,.449),vein);
      base=mix(red,warm,.34+.43*edge)*relief;
      float shine2=shine+.76*silk;
      base+=.55*vec3(.96,.85,.77)*shine2+vec3(.32,.23,.17)*edge;
      base+=.125*vec3(.75,.49,.46)*sidelamp;
      base+=detail*seam*(.073*lines+.115*coat+.055*mottled);
      base=mix(base,vec3(.22,.094,.21),.62*nucleusFactor*detail*seam);
      alpha=.137+.51*edge+.22*shine2+.088*artery+.10*sidelamp
        +detail*seam*(.05*lines+.19*nucleusFactor+.045*coat);
      if(style>.5)alpha*=style<1.5?.73:.69;
    }
    base*=.78+.22*nearWall;
    gl_FragColor=vec4(base,clamp(alpha*(.72+.28*nearWall),0.,.93));
  }
`
function makeWalls(root,data,working,uniforms){
  const skin=data.skins.map((s,side)=>{
    const g=new T.BufferGeometry(),p=new Float32Array(s.n*3)
    const info=new Float32Array(4*s.n),uv=new Float32Array(4*s.n)
    // Each synthetic branch has its own cylindrical chart. Suppress the
    // surface pattern on triangles that connect two charts and feather it
    // across the next two rows of triangles.
    const fade=new Float32Array(s.n).fill(1)
    for(let i=0;i<s.index.length;i+=3){
      const a=s.index[i],b=s.index[i+1],c=s.index[i+2]
      if(s.attributes[a*4]!==s.attributes[b*4]||s.attributes[b*4]!==s.attributes[c*4])fade[a]=fade[b]=fade[c]=0
    }
    for(let j=1;j<=2;j++){
      const target=j/3
      for(let i=0;i<s.index.length;i+=3){
        const a=s.index[i],b=s.index[i+1],c=s.index[i+2]
        if(Math.min(fade[a],fade[b],fade[c])>=target-.01)continue
        fade[a]=Math.min(fade[a],target)
        fade[b]=Math.min(fade[b],target)
        fade[c]=Math.min(fade[c],target)
      }
    }
    for(let i=0;i<3*s.n;i++)p[i]=(s.p[i]+(working?s.delta[i]:0))/78
    for(let i=0;i<s.n;i++){
      const regionId=region(s.attributes[4*i])
      info[4*i]=s.attributes[4*i+1]/16
      info[4*i+1]=s.attributes[4*i+(working?3:2)]/255
      info[4*i+2]=regionId===0?1:0
      info[4*i+3]=regionId===1?1:0
      uv[4*i]=s.arc[i]/80-64
      uv[4*i+1]=s.angle[i*2]/127
      uv[4*i+2]=s.angle[i*2+1]/127
      uv[4*i+3]=fade[i]
    }
    g.setIndex(new T.BufferAttribute(s.index,1))
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('normal',new T.BufferAttribute(working?s.dilated:s.normal,3,true))
    g.setAttribute('info',new T.BufferAttribute(info,4))
    g.setAttribute('local',new T.BufferAttribute(uv,4))
    const material=new T.ShaderMaterial({
      vertexShader:wallsVertex,fragmentShader:wallsFragment,
      uniforms:{...uniforms,skin:{value:side}},transparent:true,depthWrite:false
    })
    const wall=attach(root,g,material,'bed_network')
    wall.renderOrder=side?5:1
    return wall
  })
  const g=new T.BufferGeometry(),rim=new Float32Array(3*data.rim.length)
  data.rim.forEach((v,i)=>{
    const part=v>=data.skins[0].n?1:0
    const ix=3*(v-(part?data.skins[0].n:0))
    const xyz=skin[part].geometry.attributes.position.array
    for(let j=0;j<3;j++)rim[i*3+j]=xyz[ix+j]
  })
  g.setAttribute('position',new T.BufferAttribute(rim,3))
  g.computeVertexNormals()
  const cut=attach(root,g,0xf5a07d,'bed_arteriole')
  return {inner:skin[0],outer:skin[1],cut,attributes:data.skins[1].attributes}
}

const muscleVertex=`
  attribute vec3 layer;
  varying vec3 N,coord;
  varying float axis;
  void main(){
    N=normalMatrix*normal;
    axis=position.x;
    coord=layer;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const muscleFragment=optics+`
  varying vec3 N,coord;
  varying float axis;
  uniform float scale;
  void main(){
    vec3 n=normalize(N);
    float edge=rim(n);
    float angle=atan(coord.y,coord.x);
    float arc=angle*25.2;
    vec2 p=vec2(axis,arc);
    float trim=1.-smoothstep(2.,8.,fwidth(arc));
    float grain=noise(vec2(p.x*.067,p.y*.19));
    float thin=noise(vec2(p.x*.18,p.y*.581));
    float stria=sin(1.63*p.y+sin(.31*p.x)+1.67*grain);
    float run=(axis+.446*grain+.24*sin(arc*.37)+coord.z*6.23+.82*sin(.104*axis))/2.31;
    float zline=band(run,.023);
    float A=band(run-.5,.256);
    float thread=band(p.y*.78+.23*grain+.17*sin(.197*axis),.053);
    // Peripheral oval nuclei, axial myofibrils and transverse striation.
    vec2 tile=vec2(axis/87.,arc/24.)+vec2(coord.z*.39,coord.z*.24);
    vec2 q=fract(tile)-.5;
    q.x+=.22*(hash(floor(tile))-.5);
    vec2 oval=q*vec2(9.3,10.4);
    float nucleus=exp(-dot(oval,oval)*1.44);
    float detail=trim*smoothstep(.75,4.2,scale);
    float lambert=max(0.,dot(n,normalize(vec3(-.11,.57,.84))));
    vec3 base=mix(vec3(.124,.049,.112),vec3(.467,.186,.235),lambert);
    base+=vec3(.114,.077,.102)*(edge+.68*gloss(n));
    base*=.78+.23*grain+.08*stria*trim+.077*thin+.034*coord.z;
    base+=vec3(.105,.078,.073)*detail*(.28*thread-.34*A+.48*zline);
    base=mix(base,vec3(.109,.084,.217),.94*nucleus*detail);
    float reverse=step(4.5,coord.z);
    gl_FragColor=vec4(base,(.54+.19*edge+.06*detail)*mix(1.,.51,reverse));
  }
`
function makeMuscles(root,{nf,sides,steps,xyz},uniforms){
  const p=Float32Array.from(xyz,v=>v/78)
  const n=nf*sides*steps
  const layer=new Float32Array(n*3)
  const index=new Uint16Array(nf*(steps-1)*sides*6)
  let count=0
  for(let i=0;i<n;i++){
    const angle=(i%sides)/sides*TAU
    layer[i*3]=Math.cos(angle)
    layer[i*3+1]=Math.sin(angle)
    layer[i*3+2]=Math.floor(i/(sides*steps))
    if(Math.floor(i/sides)%steps===steps-1)continue
    const j=i+(i%sides===sides-1?1-sides:1)
    index[count++]=i;index[count++]=j;index[count++]=j+sides
    index[count++]=j+sides;index[count++]=i+sides;index[count++]=i
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('layer',new T.BufferAttribute(layer,3))
  g.computeVertexNormals()
  const mat=new T.ShaderMaterial({
    vertexShader:muscleVertex,fragmentShader:muscleFragment,uniforms,transparent:true,depthWrite:false
  })
  const fibre=attach(root,g,mat,'bed_fibre')
  fibre.renderOrder=-2
  return fibre
}

// The same rotation-minimising frame is used by the red-cell surface and
// plasma tracks. Distances along each row of the texture are equidistant.
const routeShader=`
  uniform sampler2D centerMap,baseMap;
  uniform float style,scale;
  attribute vec4 state;
  attribute vec4 meta;
  vec4 pathRead(sampler2D tex,float s){
    float index=clamp(s,0.,state.z);
    ivec2 ij=ivec2(int(index),int(state.y));
    return mix(texelFetch(tex,ij,0),texelFetch(tex,ij+ivec2(1,0),0),fract(index));
  }
  mat3 basisAt(float s){
    vec3 T=normalize(pathRead(centerMap,s+1.32).xyz-pathRead(centerMap,s-1.32).xyz);
    vec3 B=pathRead(baseMap,s).xyz;
    vec3 M=normalize(cross(T,B));
    return mat3(T,cross(M,T),M);
  }
`
const cellVertex=routeShader+`
  attribute vec2 tag;
  attribute vec4 shape;
  varying vec3 N;
  varying vec3 tint;
  varying float chosen;
  void main(){
    float R=meta.x;
    float x=position.y,s=clamp(1.-x*x,0.,1.);
    float g=shape.x+s*(shape.y+shape.z*s);
    float slope=shape.y+2.*shape.z*s;
    float bowl=shape.w;
    // 90 cubic micrometres before bending, with a cup-shaped leading pole
    // in the narrow lumen and the familiar biconcave profile in a wide one.
    float L=21.485917/(R*R);
    float axial=L*(x*g+bowl*(.5-s));
    float derivative=L*(g-2.*x*x*slope+2.*bowl*x);
    vec2 radial=vec2(position.x,-position.z);
    vec3 site=vec3(axial,R*radial);
    vec3 normal3=vec3(R*x,derivative*radial);
    // Slight rolling of the free discs. Tilt is pre-limited to places where
    // there is room for the entire rotating sphere.
    float phase=tag.x*12.56637+meta.w*6.2831853;
    float tilt=meta.y*(.926+.224*sin(phase));
    float spin=.59*sin(phase*.5+.34);
    mat3 turn=mat3(cos(tilt),sin(tilt),0.,-sin(tilt),cos(tilt),0.,0.,0.,1.);
    turn=mat3(1.,0.,0.,0.,cos(spin),sin(spin),0.,-sin(spin),cos(spin))*turn;
    site=turn*site;
    normal3=turn*normal3;
    vec3 p;
    vec3 orient;
    if(meta.z>.0001){
      mat3 frame=basisAt(state.x);
      p=pathRead(centerMap,state.x).xyz+frame*site;
      orient=frame*normal3;
    }
    if(meta.z<.99999){
      float i=state.x+site.x/state.w;
      mat3 frame=basisAt(i);
      vec3 bend=pathRead(centerMap,i).xyz+frame*vec3(0.,site.yz);
      vec3 axis=frame*normal3;
      if(meta.z<.0001){p=bend;orient=axis;}
      else {p=mix(bend,p,meta.z);orient=mix(axis,orient,meta.z);}
    }
    N=normalMatrix*normalize(orient);
    chosen=tag.y;
    tint=vec3(meta.w,tag.x,smoothstep(3.,3.82,R)*exp(-2.81*s));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const cellFragment=optics+`
  varying vec3 N;
  varying vec3 tint;
  varying float chosen;
  void main(){
    vec3 n=normalize(N);
    float edge=rim(n);
    float spec=gloss(n);
    float key=max(0.,dot(n,normalize(vec3(-.44,.55,.72))));
    float shade=max(0.,dot(n,normalize(vec3(.58,-.34,.73))));
    vec3 blood=colour(tint.x);
    vec3 color=blood*(.36+.87*key+.12*shade)*(1.-.39*tint.z)+vec3(.053,.008,.024);
    color+=edge*vec3(.55,.21,.092)+spec*vec3(.93,.68,.59);
    color+=chosen*(.05+edge*1.14)*vec3(1.,.736,.19);
    gl_FragColor=vec4(color,1.);
  }
`

const streamVertex=routeShader+`
  varying vec4 st;
  varying float hero;
  vec3 marker(float i){
    vec4 c=pathRead(centerMap,i);
    mat3 frame=basisAt(i);
    vec2 side=vec2(cos(meta.y),sin(meta.y));
    return c.xyz+frame*vec3(0.,side*meta.z*c.w);
  }
  void main(){
    hero=meta.w;
    float fraction=1.-uv.y;
    float s=mix(state.x,meta.x,fraction);
    vec3 point=marker(s);
    vec3 delta=pathRead(centerMap,s+1.).xyz-pathRead(centerMap,s-1.).xyz;
    vec2 tangent=(modelViewMatrix*vec4(delta,0.)).xy;
    vec2 bitangent=vec2(-tangent.y,tangent.x)/max(.001,length(tangent));
    float radius=pathRead(centerMap,s).w;
    float px=1./max(.01,scale);
    float w=hero>.5?min(radius,.39+.96*px):min(radius*.67,.236+.766*px+.034*radius);
    w=min(w,(1.-meta.z)*radius+.36);
    vec4 p=modelViewMatrix*vec4(point,1.);
    p.xy+=bitangent*(uv.x*2.-1.)*w*(1.-.86*fraction);
    st=vec4(uv.x*2.-1.,fraction,meta.z,min(1.,.35*(state.x-meta.x)));
    gl_Position=projectionMatrix*p;
  }
`
const streamFragment=`
  uniform float style;
  varying vec4 st;
  varying float hero;
  void main(){
    float shape=1.-smoothstep(.26,1.,abs(st.x));
    float shine=exp(-5.*st.x*st.x);
    float head=exp(-10.*st.y);
    float strength=hero>.5?.96:style<.5?.53:1.;
    vec3 body=mix(vec3(.98,.37,.229),vec3(1.,.954,.846),shine*(.66+.34*head));
    if(hero>.5)body=mix(vec3(1.,.414,.075),vec3(1.,.959,.488),shine);
    float tip=smoothstep(.0,.046,st.y);
    gl_FragColor=vec4(body,strength*st.w*tip*shape*pow(max(0.,1.-st.y),1.32));
  }
`

const spotVertex=`
  uniform float scale;
  attribute vec4 bead;
  attribute vec2 alphaType;
  varying vec2 circle,code;
  void main(){
    circle=position.xy*2.;
    code=alphaType;
    vec4 p=modelViewMatrix*vec4(bead.xyz,1.);
    p.xy+=circle*(code.y<.5?max(6.6,9.3/max(.04,scale)):bead.w);
    gl_Position=projectionMatrix*p;
  }
`
const spotFragment=`
  uniform float scale;
  varying vec2 circle,code;
  void main(){
    float r=length(circle);
    float alpha;
    vec3 color;
    if(code.y<.5){
      float ring=1.-smoothstep(.018,.087,abs(r-.78));
      float key=exp(-4.2*r*r);
      color=vec3(1.,.774,.197)+vec3(.04,.19,.54)*ring;
      alpha=(ring+.37*key)*(1.-smoothstep(2.5,8.,scale));
    }else{
      float c=cos(code.y),s=sin(code.y);
      vec2 rel=mat2(c,s,-s,c)*circle;
      float q=length(vec2(abs(rel.x)-.278,rel.y));
      float core=1.-smoothstep(.13,.41,q);
      color=mix(vec3(.109,.947,.818),vec3(.916,.998,1.),core);
      alpha=core+.73*exp(-3.9*r*r);
    }
    gl_FragColor=vec4(color,code.x*min(1.,alpha));
  }
`

function batch(root,source,attributes,uniforms,vertexShader,fragmentShader,transparent){
  const g=new T.InstancedBufferGeometry()
  g.setIndex(source.index)
  for(const [name,value] of Object.entries(source.attributes))g.setAttribute(name,value)
  for(const [name,a] of Object.entries(attributes)){
    const [count,channels]=a
    const attr=new T.InstancedBufferAttribute(new Float32Array(count*channels),channels)
    attr.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,attr)
  }
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    side:transparent?T.DoubleSide:T.FrontSide,transparent,forceSinglePass:true,depthWrite:!transparent})
  const obj=attach(root,g,m)
  obj.frustumCulled=false
  return obj
}
function refresh(obj,count,names){
  obj.geometry.instanceCount=count
  obj.visible=count>0
  for(const key of names)obj.geometry.attributes[key].needsUpdate=true
}

function flowing(root,model,uniforms){
  const {paths,cells,ticks,o2,profile}=model
  const T0=paths[0].duration
  const v=new Float32Array(WIDTH*4*paths.length),b=v.slice()
  let cellCount=0,streamCount=1
  const streams=[]
  paths.forEach((e,row)=>{
    for(let i=0;i<e.size;i++){
      const index=(row*WIDTH+i)*4
      for(let j=0;j<3;j++){
        v[index+j]=e.p[3*i+j]/78
        b[index+j]=e.basis[3*i+j]/127
      }
      v[index+3]=e.params[4*i+3]/18
    }
    const n=Math.max(1,Math.round(e.rate*T0/704))
    for(let i=0;i<n;i++){
      const a=i*.7548776662+row*.483
      const f=a-Math.floor(a)
      const phase=(i+.13+.73*f)/n
      streams.push([row,phase,(i*.618033989+row*.88242)*TAU,.14+.69*f])
    }
    streamCount+=n*Math.ceil(e.fluid/T0)
  })
  for(let k=0;k<cells.length;k+=2)cellCount+=Math.ceil(paths[cells[k]].duration/T0)
  function texture(array){
    const t=new T.DataTexture(array,WIDTH,paths.length,T.RGBAFormat,T.FloatType)
    t.needsUpdate=true
    return t
  }
  const pos=texture(v),frame=texture(b)
  const shared={...uniforms,centerMap:{value:pos},baseMap:{value:frame}}
  const red=batch(root,new T.SphereGeometry(1,22,18),{
    state:[cellCount,4],meta:[cellCount,4],tag:[cellCount,2],shape:[cellCount,4]
  },shared,cellVertex,cellFragment,false)
  const plasma=batch(root,new T.PlaneGeometry(1,1,1,14),{
    state:[streamCount,4],meta:[streamCount,4]
  },shared,streamVertex,streamFragment,true)
  const spots=batch(root,new T.PlaneGeometry(1,1),{
    bead:[1+3*o2.length/8,4],alphaType:[1+3*o2.length/8,2]
  },uniforms,spotVertex,spotFragment,true)
  const rd=red.geometry.attributes,sd=plasma.geometry.attributes,bd=spots.geometry.attributes
  plasma.renderOrder=3
  spots.renderOrder=6
  spots.material.depthTest=false

  function update(u,style,scale){
    const time=u*T0
    const age=start=>(u>=start?u-start:1+u-start)*T0
    let nr=0,ns=0,nb=0
    function addCell(row,t){
      const e=paths[row],j=indexAt(e.t,t)
      rd.state.setXYZW(nr,j,row,e.size-1,e.ds)
      const radius=at(e.params,j,4)
      rd.meta.setXYZW(nr,radius/64,at(e.params,j,4,1)/255,
        at(e.params,j,4,2)/255,at(e.ox,j)/65535)
      rd.shape.setXYZW(nr,at(profile,radius,4),at(profile,radius,4,1),
        at(profile,radius,4,2),at(profile,radius,4,3))
      rd.tag.setXY(nr,t/e.duration,nr===0?1:0)
      nr++
    }
    addCell(0,time)
    if(style!==1)for(let k=2;k<cells.length;k+=2){
      const row=cells[k],e=paths[row]
      for(let t=age(cells[k+1]/ticks);t<e.duration;t+=T0)addCell(row,t)
    }
    refresh(red,nr,['state','meta','tag','shape'])
    const traced=rd.state.getX(0),leading=center(paths[0],traced)
    const begin=indexAt(paths[0].t,time-.066*T0)
    sd.state.setXYZW(ns,traced,0,paths[0].size-1,paths[0].ds)
    sd.meta.setXYZW(ns,begin,0,0,1)
    ns++
    if(style!==2)for(const [row,start,angle,radius] of streams){
      const e=paths[row]
      for(let t=age(start);t<e.fluid;t+=T0){
        const i=indexAt(e.u,t),tail=indexAt(e.u,t-T0*.022)
        sd.state.setXYZW(ns,i,row,e.size-1,e.ds)
        sd.meta.setXYZW(ns,tail,angle,radius,0)
        ns++
      }
    }
    refresh(plasma,ns,['state','meta'])
    const marker=Math.max(6.6,9.3/scale)
    bd.bead.setXYZW(nb,...leading,marker)
    bd.alphaType.setXY(nb++,1,0)
    // Paired turquoise glyphs diffuse towards the nearest actual muscle
    // surface. Their travel time, scale and spacing are illustrative only.
    for(let j=0;j<o2.length;j+=8){
      const h=(time-o2[j])/T0
      if(h<0||h>.093)continue
      for(let i=0;i<3;i++){
        const d=(h-.0067*i)/(.064+.005*i)
        if(d<=0||d>=1)continue
        const wave=Math.sin(Math.PI*d),seed=j*.74+2.63*i
        const x=mix(o2[j+4],o2[j+1],d)+wave*(2.67*Math.sin(seed)+.92*Math.cos(d*8.+seed))
        const y=mix(o2[j+5],o2[j+2],d)+wave*1.83*Math.cos(seed)
        const z=mix(o2[j+6],o2[j+3],d)+wave*(1.71*Math.sin(seed+.8)+.82*Math.sin(d*9.))
        const radius=Math.min(3.06,1.06+1.88/scale)
        bd.bead.setXYZW(nb,x,y,z,radius)
        bd.alphaType.setXY(nb++,Math.min(1,wave*1.74)*(i?clamp(scale/4,.22,1):1),1+seed+.92*d)
      }
    }
    refresh(spots,nb,['bead','alphaType'])
    return leading
  }
  const point=vec()
  function pick(stage,x,y){
    let best=Infinity,topic
    function inspect(p,width,tag){
      point.fromArray(p).applyMatrix4(root.matrixWorld).project(stage.camera)
      const r=Math.max(width*stage.scale,5)
      const dx=(point.x+1)*stage.W/2-x,dy=(1-point.y)*stage.H/2-y
      const d=(dx*dx+dy*dy)/(r*r)
      if(d<1&&d<best){best=d;topic=tag}
    }
    for(let i=0;i<red.geometry.instanceCount;i++){
      const path=paths[rd.state.getY(i)]
      inspect(center(path,rd.state.getX(i)),Math.max(3,rd.meta.getX(i)),'bed_cell')
    }
    for(let i=1;i<spots.geometry.instanceCount;i++){
      inspect([bd.bead.getX(i),bd.bead.getY(i),bd.bead.getZ(i)],bd.bead.getW(i),'bed_exchange')
    }
    return topic
  }
  return {update,pick,dispose(){pos.dispose();frame.dispose()}}
}

const fmt=(x,n=1)=>x.toFixed(n).replace('.',',')
export class Bed extends DetailScene{
  constructor(stage,data,working=false){
    super(stage)
    this.working=!!working
    this.follow=true
    this.liquid=true
    this.style=0
    this.toggle='Мышцы'
    this.alternate=false
    const model=data.models[Number(this.working)]
    const path=this.path=model.paths[0]
    const ms=this.period=path.duration*1000
    this.seconds=path.duration*5.4
    this.title='Сеть капилляров скелетной мышцы'
    this.context='Учебная сеть из 12 продольных капилляров и 13 перемычек. Размеры и расход выбраны для демонстрации. Показано около 13 % расчётного числа эритроцитов. Золотой контур отмечает одну клетку. Бирюзовые точки условно показывают переход кислорода к мышце.'
    const percent=u=>100*at(path.ox,indexAt(path.t,u*path.duration))/65535
    this.plot={name:'Насыщение гемоглобина',unit:'%',lo:15,hi:100,precision:1,path:percent}
    const phase=i=>model.marks[i]/path.duration
    const v=working?'450':'270'
    this.chapters=[
      [0,working?'Приток при работе':'Приток в покое',
       (working?'При работе мышцы просвет артериолы шире. ':'В артериолу поступают эритроциты, богатые кислородом. ')+
       'Проследите за золотой меткой. В этом режиме клетка пройдёт сеть за '+fmt(ms/1000,2)+' с.',
       ['bed_arteriole','bed_work','bed_network','bed_state']],
      [phase(1),'Разделение потока',
       'На развилке кровь расходится по ветвям. Общий объёмный расход сохраняется, а доли плазмы и эритроцитов в дочерних ветвях могут отличаться.',
       ['bed_arteriole','bed_cell','bed_model']],
      [phase(3),'Клетка меняет форму',
       'Эритроцит вытягивается в узком просвете. Средняя скорость клеток в продольных капиллярах модели составляет '+v+' мкм/с. В отдельных ветвях скорость меняется.',
       ['bed_capillary','bed_cell','bed_model']],
      [phase(5),'К соседнему капилляру',
       'Отмеченная клетка проходит через косую перемычку. Разность давлений задаёт направление потока в каждой связи. В самые узкие ответвления может попадать преимущественно плазма.',
       ['bed_link','bed_network','bed_cell']],
      [phase(6),'Кислород для мышцы',
       'По мере движения эритроцита кислород покидает гемоглобин и диффундирует через стенку к мышечным волокнам. Кровь постепенно становится темнее. График показывает насыщение гемоглобина выбранной клетки.',
       ['bed_exchange','bed_fibre','bed_work']],
      [phase(9),'Сбор крови в венулу',
       'Эритроцит вновь расправляется. На выходе у отмеченной клетки остаётся '+fmt(percent(1))+' % насыщения. После смешения крови из всех ветвей среднее значение в модели составляет '+(working?'30':'72')+' %.',
       ['bed_venule','bed_exchange','bed_state','bed_model']]
    ]
    this.uniforms={style:{value:0},scale:{value:stage.scale||1}}
    this.muscle=makeMuscles(this.root,data.fibres,this.uniforms)
    this.wall=makeWalls(this.root,data,working,this.uniforms)
    this.flow=flowing(this.root,model,this.uniforms)
    this.wall.inner.onBeforeRender=this.muscle.onBeforeRender=()=>{
      this.uniforms.scale.value=this.stage.scale||1
    }
    this.fixed=[
      label('bed_arteriole',[-366.4,-69.1,12.7],-1,'Артериола'),
      label('bed_capillary',[-138.1,-53,149.2],-1,'Капилляр'),
      label('bed_link',[-35.9,-66,1.4],1,'Перемычка'),
      label('bed_venule',[336.9,-72.5,21.2],1,'Венула')
    ]
    this.fibre=label('bed_fibre',[-110,-58,-5.3],-1,'Мышечное волокно')
    this.cell=label('bed_cell',center(path,0),1,'Эритроцит')
    this.update(0)
  }
  speed(u){
    const p=this.path,j=indexAt(p.t,u*p.duration)
    const a=clamp(j-4,0,p.size-1),b=clamp(j+4,0,p.size-1)
    return p.ds*(b-a)/(at(p.t,b)-at(p.t,a))
  }
  pose(close=false){
    return close?{az:-5,el:17,c:[...this.cell.point],w:110,h:78,zoom:1}:
      {az:-13,el:21,c:[0,-41,2],w:884,h:405,zoom:1}
  }
  update(u){
    this.muscle.visible=!this.alternate
    this.uniforms.style.value=this.style
    this.cell.point=this.flow.update(u,this.style,this.stage.scale||1)
    this.cell.side=this.cell.point[0]<0?-1:1
    this.cell.title='Эритроцит · '+fmt(this.plot.path(u),0)+'\u202f%'
    this.caption=(this.working?'Работа':'Покой')+' · '+fmt(this.speed(u),0)+' мкм/с'
    this.labels=[this.cell,...this.fixed]
    if(!this.alternate)this.labels.push(this.fibre)
  }
  pick(x,y){
    const stage=this.stage
    const moving=this.flow.pick(stage,x,y)
    if(moving)return moving
    const ray=new T.Raycaster()
    ray.setFromCamera({x:2*x/stage.W-1,y:1-2*y/stage.H},stage.camera)
    const {outer,cut,attributes}=this.wall
    const hit=ray.intersectObjects([outer,cut],false)[0]
    if(hit?.object===cut)return hit.point.applyMatrix4(this.root.matrixWorld.clone().invert()).x<0?
      'bed_arteriole':'bed_venule'
    if(hit)return topic(attributes[hit.face.a*4])
    if(this.muscle.visible&&ray.intersectObject(this.muscle,false).length)return 'bed_fibre'
  }
  dispose(){
    this.flow.dispose()
    super.dispose()
  }
}
