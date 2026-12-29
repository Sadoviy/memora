import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {cellsGeometry} from './cells.mjs'
import {volumeFields} from './cycle.mjs'

// A heartbeat of trajectories, sampled in the very same poses as the valve
// meshes. Each path is continuous across the loop, or fades to zero first.
const width=2048
export function decodeFlow(buffer){
  const [signature,frames,n,count]=new Uint32Array(buffer,0,4)
  const offset=16+count*4,size=frames*n
  const guarded=signature===0x32574c46
  if((!guarded&&signature!==0x31574c46)||count!==12||frames!==160||n>20000||!n||offset+size*(guarded?8:7)!==buffer.byteLength)
    throw Error('Неверные данные движения крови')
  const groups=new Uint32Array(buffer,16,count)
  if(groups.reduce((a,b)=>a+b)!==n)throw Error('Неверное количество траекторий')
  const delta=new Int16Array(buffer,offset,size*3)
  const fade=new Uint8Array(buffer,offset+size*6,size)
  const limit=guarded&&new Uint8Array(buffer,offset+size*7,size)
  const height=Math.ceil(n/width)*frames
  const xyzw=new Float32Array(width*height*4)
  const keys=new Float32Array(n*3)
  let particle=0
  for(const [group,number] of groups.entries()){
    for(let i=0;i<number;i++,particle++){
      let x=0,y=0,z=0,run=0
      const start=particle*frames
      const first=particle%width+Math.floor(particle/width)*width*frames
      for(let t=frames-1;t>=frames-16&&fade[start+t];t--)run++
      for(let t=0;t<frames;t++){
        const a=t+start,b=4*(first+t*width)
        x+=delta[a];y+=delta[size+a];z+=delta[2*size+a]
        run=fade[a]?Math.min(16,run+1):0
        xyzw[b]=x*.01;xyzw[b+1]=y*.01;xyzw[b+2]=1280+z*.01
        xyzw[b+3]=(limit?Math.min(limit[a]+1,run):run)*2+fade[a]/255
      }
      keys[particle*3]=particle
      keys[particle*3+1]=group
      keys[particle*3+2]=(particle*.61803398875)%1
    }
  }
  return {xyzw,height,keys,frames,n}
}
const loaded=new WeakMap()
export function fluidData(stage){
  const get=file=>fetch(asset(file),{signal:stage.signal})
    .then(res=>{
      if(!res.ok)throw Error('Не удалось получить модель кровотока')
      return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    })
  if(!loaded.has(stage))loaded.set(stage,Promise.all([get('cardiac-flow.bin'),get('chambers.bin')])
    .then(([flow,shell])=>({...decodeFlow(flow),shell})).catch(e=>{loaded.delete(stage);throw e}))
  return loaded.get(stage)
}

// The streaks are camera-facing ribbons constructed from actual history,
// not lines extended along the current tangent. The same texture also drives
// the plasma layer and the enlarged biconcave red cell markers.
const common=`
  uniform sampler2D historyMap;
  uniform float frame,scale,mode,focus,sideFilter;
  attribute vec3 pathKey;
  varying float opacity,oxygen,jet,salt;
  varying vec3 worldPoint;
  varying vec2 detail;
  vec4 fetchSample(float t){
    ivec2 coord=ivec2(mod(pathKey.x,2048.),floor(pathKey.x/2048.)*160.+mod(t,160.));
    return texelFetch(historyMap,coord,0);
  }
  float alphaOf(vec4 samplePoint){return mod(samplePoint.w,2.);}
  vec4 at(float t){
    float k=floor(t);
    vec4 a=fetchSample(k),b=fetchSample(k+1.);
    float x=fract(t);
    vec3 p=a.w<1.?b.xyz:b.w<1.?a.xyz:mix(a.xyz,b.xyz,x);
    return vec4(p,mix(alphaOf(a),alphaOf(b),x));
  }
  bool visibleGroup(){
    float g=pathKey.y;
    oxygen=1.-mod(g,2.);
    jet=step(3.5,g)*(1.-step(7.5,g));
    salt=pathKey.z;
    if(sideFilter>.5&&abs(oxygen-(sideFilter-1.))>.25)return false;
    if(mode<.5)return g>7.5;
    if(mode<1.5)return g<7.5;
    if(mode<2.5)return jet>.5&&(focus<-.5||abs(g-4.-focus)<.5);
    return true;
  }
  float offsetZ(){
    if(mode>.5)return 0.;
    // Reveal the blood in the nearest great vessel, respecting the occlusion
    // of deeper vessels by overlying structures.
    return pathKey.y<9.5?17.5:pathKey.y<10.5?6.8:13.6;
  }
  vec3 safe(vec3 v){return v*inversesqrt(max(1.e-7,dot(v,v)));}
  void skip(){opacity=0.;gl_Position=vec4(0.,0.,3.,1.);}
`
const color=`
  uniform vec4 plane;
  uniform float mode,scale;
  varying float opacity,oxygen,jet,salt;
  varying vec3 worldPoint;
  varying vec2 detail;
  float clipFlow(){
    if(mode<.5||mode>1.5)return 1.;
    return 1.-smoothstep(-.4,.15,dot(plane.xyz,worldPoint)-plane.w);
  }
  vec3 flowColor(vec3 blue,vec3 red){return mix(blue,red,oxygen);}
`
const trailVertex=common+`
  void main(){
    if(!visibleGroup()){skip();return;}
    vec4 head=at(frame);
    if(head.w<.002){skip();return;}
    vec4 a=fetchSample(floor(frame)),b=fetchSample(floor(frame)+1.);
    float age=max(0.,mix(floor(a.w*.5),floor(b.w*.5),fract(frame))-1.);
    float span=mix(13.5,6.8,jet)*(.75+.46*salt);
    if(mode<.5)span=8.;
    float t=frame-min(span,age)*uv.y;
    vec4 p=at(t);
    vec4 before=at(t-1.),after=at(t+1.);
    vec3 tangent=(before.w<.004?after.xyz-p.xyz:after.w<.004?p.xyz-before.xyz:(after.xyz-before.xyz)*.5);
    float speed=length(tangent);
    vec3 screen=mat3(modelViewMatrix)*tangent;
    vec2 side=vec2(-screen.y,screen.x)/max(.001,length(screen.xy));
    float size=mix(.29,.50,jet)*(.72+salt*.52);
    if(mode<.5)size=.62;
    float radius=max(size, .90/max(.01,scale))*(1.-.72*uv.y);
    vec4 view=modelViewMatrix*vec4(p.xyz,1.);
    view.xy+=side*radius*(2.*uv.x-1.);
    view.z+=offsetZ();
    gl_Position=projectionMatrix*view;
    worldPoint=p.xyz;
    opacity=min(p.w,head.w)*smoothstep(0.,1.6,age);
    detail=vec2(uv.x*2.-1.,uv.y);
  }
`
const trailFragment=color+`
  void main(){
    float a=clipFlow()*opacity;
    float r=abs(detail.x),t=detail.y;
    float body=(1.-smoothstep(.38,1.,r))*pow(max(0.,1.-t),1.35);
    vec3 tint=flowColor(vec3(.12,.67,1.),vec3(1.,.165,.129));
    vec3 spark=flowColor(vec3(.64,.99,1.),vec3(1.,.77,.43));
    float core=exp(-6.*r*r);
    float glint=exp(-t*11.);
    vec3 c=mix(tint,spark,core*(.32+.67*glint));
    a*=body*(.48+.38*salt+.09*jet);
    gl_FragColor=vec4(c,a);
  }
`
const plasmaVertex=common+`
  void main(){
    if(!visibleGroup()){skip();return;}
    vec4 p=at(frame);
    if(p.w<.002){skip();return;}
    vec4 view=modelViewMatrix*vec4(p.xyz,1.);
    float r=(mode<.5?4.8:mix(5.1,3.8,jet))*(.78+salt*.47);
    if(mode>1.5&&mode<2.5)r=2.3;
    view.xy+=position.xy*r;
    view.z+=offsetZ();
    worldPoint=p.xyz;
    gl_Position=projectionMatrix*view;
    opacity=p.w;
    detail=position.xy;
  }
`
const plasmaFragment=color+`
  void main(){
    float rho=dot(detail,detail);
    float alpha=clipFlow()*opacity*pow(max(0.,1.-rho),2.);
    vec3 deep=flowColor(vec3(.016,.145,.49),vec3(.585,.027,.087));
    vec3 top=flowColor(vec3(.028,.472,.92),vec3(.985,.078,.073));
    vec3 c=mix(deep,top,.33*salt+.43*jet);
    gl_FragColor=vec4(c,alpha*(mode<.5?.24:.28-.15*jet));
  }
`
const cellVertex=common+`
  varying vec3 cellNormal;
  void main(){
    if(!visibleGroup()){skip();return;}
    vec4 p=at(frame);
    if(p.w<.006){skip();return;}
    float ang=6.283185*(frame/160.*(1.+floor(salt*3.))+salt*16.);
    float roll=1.27+.72*sin(ang+salt*13.);
    vec3 axis=safe(vec3(sin(ang),.7*cos(ang+salt),cos(ang)));
    vec3 right=safe(cross(axis,vec3(.01,1.,.04))),up=cross(axis,right);
    mat3 spin=mat3(right,up*cos(roll)+axis*sin(roll),axis*cos(roll)-up*sin(roll));
    cellNormal=normalMatrix*spin*normal;
    float size=mix(.62,.87,jet)*(.79+.49*salt);
    if(mode<.5)size=.94;
    vec3 xyz=p.xyz+spin*position*size*sqrt(p.w);
    vec4 view=modelViewMatrix*vec4(xyz,1.);
    view.z+=offsetZ();
    gl_Position=projectionMatrix*view;
    worldPoint=xyz;
    opacity=p.w;
  }
`
const cellFragment=color+`
  uniform float turn;
  varying vec3 cellNormal;
  void main(){
    float a=clipFlow()*opacity;
    vec3 n=normalize(cellNormal);
    vec3 l=normalize(vec3(-.69*cos(turn)-.64*sin(turn),.64*cos(turn)-.69*sin(turn),.86));
    vec3 c=flowColor(vec3(.082,.508,.967),vec3(.982,.096,.082));
    float film=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),27.);
    float rim=pow(clamp(1.-n.z,0.,1.),1.8);
    vec3 lit=c*(.55+.72*max(0.,dot(n,l)))+.58*film+rim*flowColor(vec3(.42,.52,.67),vec3(.58,.42,.29));
    gl_FragColor=vec4(lit,a);
  }
`
export function coronaryClocks(){
  const profile=[]
  for(let t=0;t<800;t++){
    const pulse=(p,w)=>Math.exp(-.5*(((t-p+1200)%800-400)/w)**2)
    profile.push([.134+.97*pulse(431,68)+.58*pulse(564,128),.29+.59*pulse(256,72)+.75*pulse(467,95),.20+.84*pulse(292,106)+.31*pulse(470,62)])
  }
  const max=[0,1,2].map(j=>Math.max(...profile.map(r=>r[j])))
  const total=[0,1,2].map(j=>profile.reduce((a,b)=>a+b[j],0))
  const p=[0,0,0]
  return profile.map(row=>row.map((v,j)=>{
    const x=p[j]
    p[j]+=v*21*[6,6,4][j]/total[j]
    return [x,v/max[j]]
  }))
}
const coronary=coronaryClocks()

function chamberVolume(buffer,exercise,u,light){
  if(new Uint32Array(buffer,0,1)[0]!==0x314c4f56)throw Error('Неверные данные камер')
  const rows=[]
  let at=4,length=0
  for(let i=0;i<4;i++){
    const [n,t]=new Uint32Array(buffer,at,2)
    if(n>65535||t>200000)throw Error('Повреждены данные камер')
    const p=new Float32Array(buffer,at+8,n*3),f=new Uint16Array(buffer,at+8+n*12,t*3)
    rows.push({p,f});length+=n
    at+=8+n*12+t*6
  }
  const geo=new T.BufferGeometry()
  const xyz=new Float32Array(length*3),group=new Float32Array(length)
  let offset=0
  const idx=[]
  for(const [i,row] of rows.entries()){
    xyz.set(row.p,offset*3)
    group.fill(1-i%2,offset,offset+row.p.length/3)
    for(const j of row.f)idx.push(j+offset)
    offset+=row.p.length/3
  }
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('sideOxy',new T.BufferAttribute(group,1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const {field,weights,update}=volumeFields(exercise,xyz)
  const attrs=new T.InterleavedBuffer(field,12)
  for(let i=0;i<4;i++)geo.setAttribute('d'+i,new T.InterleavedBufferAttribute(attrs,3,i*3))
  const mat=new T.ShaderMaterial({
    uniforms:{...u,weights:{value:weights},plane:light.section},
    vertexShader:`
      uniform vec4 weights;
      uniform float sideFilter;
      attribute float sideOxy;
      attribute vec3 d0,d1,d2,d3;
      varying vec3 world,norm;
      varying float oxy;
      void main(){
        if(sideFilter>.5&&abs(sideOxy-(sideFilter-1.))>.25){gl_Position=vec4(0.,0.,3.,1.);return;}
        world=position+d0*weights.x+d1*weights.y+d2*weights.z+d3*weights.w;
        norm=normalMatrix*normal;
        oxy=sideOxy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world,norm;
      varying float oxy;
      uniform float mode,turn;
      uniform vec4 plane;
      void main(){
        if(mode<2.&&dot(world,plane.xyz)>plane.w)discard;
        vec3 n=normalize(norm);
        float edge=pow(clamp(1.-abs(n.z),0.,1.),1.8);
        vec3 l=normalize(vec3(-.72*cos(turn)-.61*sin(turn),.61*cos(turn)-.72*sin(turn),.82));
        float spec=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),28.);
        vec3 body=mix(vec3(.016,.11,.41),vec3(.58,.018,.069),oxy);
        vec3 rim=mix(vec3(.16,.71,.98),vec3(.994,.31,.16),oxy);
        vec3 c=body*(.67+.5*max(dot(n,l),0.))+rim*(edge*.84+.13)+spec*vec3(.52,.56,.63);
        gl_FragColor=vec4(c,(mode<2.?.29:.56)+.24*edge);
      }`,
    transparent:true,depthWrite:false,side:T.DoubleSide
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  mesh.name='Камеры сердца'
  mesh.userData.deform=update
  return mesh
}

export class CardiacFlow{
  constructor(stage,data,lighting,exercise){
    this.stage=stage
    this.obj=new T.Group()
    this.obj.name='Кровоток в сердце'
    stage.scene.add(this.obj)
    const texture=this.texture=new T.DataTexture(data.xyzw,width,data.height,T.RGBAFormat,T.FloatType)
    texture.magFilter=T.NearestFilter
    texture.minFilter=T.NearestFilter
    texture.needsUpdate=true
    const u=this.uniforms={historyMap:{value:texture},frame:{value:0},scale:{value:1},mode:{value:1},
      focus:{value:-1},plane:{value:new T.Vector4()},turn:lighting.turn,sideFilter:{value:0}}
    this.light=lighting
    this.blood=chamberVolume(data.shell,exercise,u,lighting)
    this.obj.add(this.blood)
    const create=(template,vertexShader,fragmentShader,name,order,period=1)=>{
      const geo=new T.InstancedBufferGeometry()
      geo.index=template.index
      for(const [k,v] of Object.entries(template.attributes))geo.setAttribute(k,v)
      const n=Math.ceil(data.n/period)
      const attr=period===1?data.keys:new Float32Array(n*3)
      if(period>1)for(let i=0;i<n;i++)attr.set(data.keys.subarray(i*period*3,i*period*3+3),i*3)
      geo.setAttribute('pathKey',new T.InstancedBufferAttribute(attr,3))
      geo.instanceCount=n
      const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide})
      mat.forceSinglePass=true
      const obj=new T.Mesh(geo,mat)
      obj.frustumCulled=false
      obj.name=name
      obj.renderOrder=order
      obj.onBeforeRender=()=>{
        u.scale.value=stage.scale
        const plane=stage.sectionPlane()
        if(plane)u.plane.value.copy(plane)
        else u.plane.value.set(0,0,0,1)
      }
      this.obj.add(obj)
      return obj
    }
    this.plasma=create(new T.PlaneGeometry(2,2),plasmaVertex,plasmaFragment,'Плазма',3)
    this.streaks=create(new T.PlaneGeometry(1,1,1,10),trailVertex,trailFragment,'Линии тока',4)
    this.cells=create(cellsGeometry(12,10),cellVertex,cellFragment,'Эритроциты',5,9)
    this.cells.material.side=T.FrontSide
  }
  select(view,valve,side=0,style='mix'){
    const mode=['outside','section','valves','fluid'].indexOf(view)
    this.uniforms.mode.value=mode
    this.uniforms.focus.value=valve
    this.uniforms.sideFilter.value=side
    this.streaks.visible=style!=='cells'
    this.cells.visible=style!=='lines'
    this.plasma.visible=style==='mix'
    this.light.perfusion.value=+(this.obj.visible&&mode===0)
    this.blood.visible=style==='mix'&&(mode===3||mode===1)
    for(const obj of this.obj.children)obj.material.depthTest=mode!==3
  }
  update(u){
    if(!this.obj.visible)return
    this.uniforms.frame.value=(u%1)*160
    this.blood.userData.deform((u%1)*800)
    const row=coronary[Math.floor(u*800)%800]
    this.light.travel.value.set(row[0][0],row[1][0],row[2][0])
    this.light.pulse.value.set(row[0][1],row[1][1],row[2][1])
  }
  dispose(){
    this.obj.removeFromParent()
    for(const obj of this.obj.children){obj.geometry.dispose();obj.material.dispose()}
    this.texture.dispose()
  }
}
