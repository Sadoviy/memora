import * as T from './three.mjs'
import {surface,TAU} from './micro-geometry.mjs'

// A translucent fluid column and short pathline segments in the same 3D
// coordinates as the red cells. The ends fade inside the physical section.
const vertex=`
  uniform float px;
  attribute vec4 head,tail;
  varying vec2 detail;
  varying float fade,salt;
  void main(){
    salt=tail.w;
    fade=head.w;
    if(fade<.003){gl_Position=vec4(0.,0.,3.,1.);return;}
    detail=uv*2.-1.;
    vec4 now=modelViewMatrix*vec4(head.xyz,1.);
    vec4 past=modelViewMatrix*vec4(tail.xyz,1.);
    #ifdef CLOUD
      vec4 view=now;
      view.xy+=detail*(.84+.87*salt);
    #else
      vec2 dir=now.xy-past.xy;
      float speed=length(dir);
      vec2 unitD=dir/max(.0001,speed);
      vec2 side=vec2(-unitD.y,unitD.x);
      float thickness=max(.066,.89/px)*(.58+.71*salt);
      vec4 view=mix(past,now,uv.x);
      view.xy+=side*detail.y*thickness*(.27+.73*uv.x);
      fade*=smoothstep(.028,.44,speed);
    #endif
    gl_Position=projectionMatrix*view;
  }
`
const fragment=`
  uniform float vein,style;
  varying vec2 detail;
  varying float fade,salt;
  void main(){
    #ifdef CLOUD
      float a=pow(max(0.,1.-dot(detail,detail)),2.);
      vec3 deep=mix(vec3(.64,.015,.031),vec3(.023,.16,.509),vein);
      vec3 top=mix(vec3(.978,.106,.066),vec3(.035,.48,.871),vein);
      gl_FragColor=vec4(mix(deep,top,.64*salt),a*fade*.19);
    #else
      vec3 warm=mix(vec3(1.,.291,.145),vec3(.178,.737,.992),vein);
      vec3 core=mix(vec3(1.,.862,.5),vec3(.662,.98,1.),vein);
      float center=1.-smoothstep(.2,1.,abs(detail.y));
      float u=.5+.5*detail.x;
      float hot=exp(-6.*detail.y*detail.y)*(.24+.76*pow(u,7.));
      float alpha=u*center*(.43+.4*salt)*mix(.79,1.27,style);
      gl_FragColor=vec4(mix(warm,core,hot),alpha*fade);
    #endif
  }
`
const shellVertex=`
  varying vec3 N;
  varying float x;
  void main(){
    x=position.x;
    N=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const shellFragment=`
  uniform float vein,style,extent;
  varying vec3 N;
  varying float x;
  void main(){
    vec3 n=normalize(N);
    float rim=1.-abs(n.z);
    float glint=pow(max(0.,dot(n,normalize(vec3(-.25,.78,.85)))),46.);
    vec3 color=mix(vec3(.74,.018,.057),vec3(.038,.238,.637),vein);
    color+=rim*vec3(.079,.176,.22)+.39*glint;
    float alpha=(.087+.184*style+.229*rim+.27*glint)*smoothstep(0.,1.42,extent-abs(x));
    gl_FragColor=vec4(color,alpha);
  }
`
export class Liquid{
  constructor(stage,root,extent,capacity,venous=false){
    this.stage=stage
    const uniforms=this.uniforms={px:{value:1},vein:{value:+venous},style:{value:0},extent:{value:extent}}
    this.head=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
    this.tail=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
    this.head.setUsage(T.DynamicDrawUsage);this.tail.setUsage(T.DynamicDrawUsage)
    this.objects=[]
    const plane=new T.PlaneGeometry(1,1)
    for(const haze of [true,false]){
      const geo=new T.InstancedBufferGeometry()
      geo.setIndex(plane.index)
      geo.setAttribute('position',plane.attributes.position)
      geo.setAttribute('uv',plane.attributes.uv)
      geo.setAttribute('head',this.head)
      geo.setAttribute('tail',this.tail)
      const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
        transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,defines:haze?{CLOUD:1}:{}})
      const m=new T.Mesh(geo,material)
      m.frustumCulled=false
      m.renderOrder=haze?-3:1
      root.add(m)
      this.objects.push(m)
    }
    const material=new T.ShaderMaterial({vertexShader:shellVertex,fragmentShader:shellFragment,uniforms,transparent:true,depthWrite:false})
    this.shell=surface(root,material,96,44,(s,t)=>[extent*(2*s-1),Math.cos(TAU*t),Math.sin(TAU*t)])
    this.shell.renderOrder=-2
    this.shell.frustumCulled=false
    this.base=this.shell.geometry.attributes.position.clone()
  }
  begin(style,profile){
    this.n=0
    this.uniforms.style.value=style===1?1:0
    const enabled=style!==2
    this.shell.visible=enabled
    for(const m of this.objects)m.visible=enabled
    if(!enabled)return false
    this.uniforms.px.value=Math.max(.31,this.stage.scale)
    const p=this.shell.geometry.attributes.position
    for(let i=0;i<97;i++){
      const [y,z]=profile(this.base.getX(i*45))
      for(let j=45*i;j<45*i+45;j++){
        p.setY(j,y*this.base.getY(j));p.setZ(j,z*this.base.getZ(j))
      }
    }
    p.needsUpdate=true
    this.shell.geometry.computeVertexNormals()
    return true
  }
  add(x,y,z,X,Y,Z,salt,opacity=1){
    const l=this.uniforms.extent.value
    if(Math.abs(x)>l||Math.abs(X)>l||opacity<=0)return
    if(this.n>=this.head.count)throw Error('Слишком много меток кровотока')
    this.head.setXYZW(this.n,x,y,z,Math.min(1,(l-Math.abs(x))*.8)*opacity)
    this.tail.setXYZW(this.n,X,Y,Z,salt)
    this.n++
  }
  end(){
    this.head.needsUpdate=this.tail.needsUpdate=true
    for(const m of this.objects)m.geometry.instanceCount=this.n
  }
}
