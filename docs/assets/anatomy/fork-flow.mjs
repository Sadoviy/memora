import * as T from './three.mjs'
import {asset} from './icons.mjs'
import {DetailScene,attach,label,mat} from './micro-geometry.mjs'
import {cellsGeometry} from './cells.mjs'
import {decodeFlow} from './cardiac-flow.mjs'

const keys=['fork_aorta','fork_iliac_l','fork_iliac_r','fork_divider','fork_traces']
const invalid=()=>new Error('Не удалось прочитать модель развилки аорты')
function readWall(buffer){
  if(buffer.byteLength<20)throw invalid()
  const [signature,n,nt,m,frames]=new Uint32Array(buffer,0,5)
  if(signature!==0x314b5246||!n||n>65535||!nt||nt>200000||!m||m>20||frames!==160||
      20+m*12+frames*12+n*22+nt*6!==buffer.byteLength)throw invalid()
  let offset=20
  function take(Type,count){
    const value=new Type(buffer,offset,count)
    offset+=count*Type.BYTES_PER_ELEMENT
    return value
  }
  const groups=[]
  let count=0
  for(let i=0;i<m;i++){
    const [side,region,length]=take(Uint32Array,3)
    if(side>3||region>=keys.length||!length)throw invalid()
    groups.push({side,region,length:length*3,start:count*3})
    count+=length
  }
  if(count!==nt)throw invalid()
  const flow=take(Float32Array,frames*3),position=take(Float32Array,n*3)
  const normal=take(Int16Array,n*3),wall=take(Uint8Array,n*4),faces=take(Uint16Array,nt*3)
  if(faces.some(i=>i>=n)||!flow.every(Number.isFinite)||!position.every(Number.isFinite))throw invalid()
  return {groups,flow,position,normal,wall,faces}
}
export async function forkData(signal){
  const read=async name=>{
    const response=await fetch(asset(name),{signal})
    if(!response.ok||!response.body)throw invalid()
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
  const [wall,paths]=await Promise.all([read('fork-wall.bin'),read('fork-flow.bin')])
  if(paths.byteLength<64||new Uint32Array(paths,8,1)[0]>4096)throw invalid()
  const data=decodeFlow(paths)
  return {...readWall(wall),...data}
}

// The atlas mesh stays fixed. The window and the intact surface share the
// exact same vertices and shading normals on either side of the cut.
function tissue(cover){
  const m=mat(0xffffff,{metalness:.012,roughness:.48,transparent:cover,depthWrite:!cover})
  m.customProgramCacheKey=()=>cover?'iliac-cover':'iliac-wall'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 wall; varying vec3 layers,localPos;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        layers=vec3(wall.x,wall.yz/255.);
        localPos=position-vec3(3.,-27.,1021.);`)
    shader.fragmentShader=`
      varying vec3 layers,localPos;
      float hash3(vec3 p){
        p=fract(p*vec3(.1031,.103,.0973));
        p+=dot(p,p.zyx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float grain(vec3 p){
        vec3 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        vec2 h=vec2(0.,1.);
        return mix(mix(mix(hash3(a),hash3(a+h.yxx),f.x),mix(hash3(a+h.xyx),hash3(a+h.yyx),f.x),f.y),
          mix(mix(hash3(a+h.xxy),hash3(a+h.yxy),f.x),mix(hash3(a+h.xyy),hash3(a+1.),f.x),f.y),f.z);
      }
      float fibre(float d,float width){
        float w=clamp(fwidth(d),.004,.5);
        return (1.-smoothstep(width,width+w,abs(fract(d+.5)-.5)))*(1.-smoothstep(.2,.48,w));
      }\n`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=localPos;
        float v=layers.y,occlusion=layers.z;
        float cloud=grain(.68*p),fine=grain(3.21*p);
        float tilt=smoothstep(-3.,6.,p.x)*2.-1.;
        float jet=smoothstep(-2.,16.,-p.z);
        float longitudinal=p.z+jet*(-.53*tilt*p.x-.29*p.y);
        float crosswise=p.x+jet*(.51*tilt*p.z)+.49*p.y;
        float veinlets=fibre(crosswise*1.93+.47*sin(longitudinal*1.08)+cloud*1.46,.029);
        float filament=fibre(crosswise*1.12-.13*longitudinal+1.23*cloud,.053);
        vec3 color;
        if(layers.x<.5){
          color=vec3(.505,.083,.061)*(.69+.37*cloud+.26*fine);
          color+=vec3(.057,.041,.028)*(veinlets+filament)*(.16+.96*fine);
        }else if(layers.x<1.5){
          color=vec3(.175,.014,.024)*(.76+.28*cloud+.14*fine+.16*veinlets);
        }else{
          float bands=fibre(8.*v+.17*cloud,.084);
          color=mix(vec3(.85,.283,.112),vec3(.98,.696,.43),smoothstep(.59,.89,v));
          color=mix(vec3(1.,.839,.561),color,smoothstep(.10,.24,v));
          color*=.85+.17*cloud+.14*fine+.085*bands;
        }
        diffuseColor.rgb=color*(1.-.68*occlusion);
      `)
      .replace('#include <opaque_fragment>',`
        float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.46);
        outgoingLight+=edge*vec3(.128,.058,.031);
        ${cover?'diffuseColor.a=layers.x>.5&&layers.x<1.5?.046:.27+.53*edge;':''}
        #include <opaque_fragment>
      `)
  }
  return m
}
function envelope(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 N;
      void main(){
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(max(0.,1.-n.z),1.6);
        float shine=pow(max(0.,dot(n,normalize(vec3(-.37,.64,.78)))),53.);
        vec3 blood=vec3(.80,.013,.047)+rim*vec3(.12,.23,.166)+.73*shine;
        gl_FragColor=vec4(blood,.22+.38*rim+.33*shine);
      }`
  })
}
function specimen(root,data){
  const position=new T.BufferAttribute(data.position,3)
  const normal=new T.BufferAttribute(data.normal,3,true)
  const wall=new T.BufferAttribute(data.wall,4)
  const tissueMat=tissue(false),materials=[tissueMat,tissue(true),tissueMat,envelope()]
  const sets=[[],[],[],[]]
  for(const {side,region,length,start} of data.groups){
    const g=new T.BufferGeometry()
    g.setAttribute('position',position)
    g.setAttribute('normal',normal)
    g.setAttribute('wall',wall)
    g.setIndex(new T.BufferAttribute(data.faces.subarray(start,start+length),1))
    const part=attach(root,g,materials[side],keys[region])
    part.renderOrder=side===1?4:side===3?2:0
    sets[side].push(part)
  }
  return (closed,style)=>{
    for(const o of sets[1])o.visible=closed
    for(const o of sets[2])o.visible=!closed
    for(const o of sets[3])o.visible=style===0
  }
}

// One read-only GPU history drives every style. Integer tick samples are kept
// as ribbon joints so that each ribbon follows the certified polyline.
const history=`
  attribute vec3 pathKey;
  uniform sampler2D historyMap;
  uniform float frame,px,style;
  varying float salt,opacity;
  vec4 readAt(float t){
    ivec2 uv=ivec2(mod(pathKey.x,2048.),160.*floor(pathKey.x/2048.)+mod(t,160.));
    return texelFetch(historyMap,uv,0);
  }
  float fade(vec4 p){return mod(p.w,2.);}
  vec4 locate(){
    float i=floor(frame);
    vec4 a=readAt(i),b=readAt(i+1.);
    vec3 xyz=a.w<1.?b.xyz:b.w<1.?a.xyz:mix(a.xyz,b.xyz,fract(frame));
    return vec4(xyz,mix(fade(a),fade(b),fract(frame)));
  }
  void skip(){opacity=0.;gl_Position=vec4(0.,0.,3.,1.);}
`
const streakVertex=history+`
  varying vec2 detail;
  varying float rapid;
  void main(){
    salt=pathKey.z;
    vec4 head=locate();
    if(head.w<.002){skip();return;}
    float i=floor(frame);
    vec4 first=readAt(i);
    float age=floor(first.w*.5)-1.;
    if(age<1.){skip();return;}
    float span=min(age,style<.5?6.+floor(salt*2.):10.+floor(salt*4.));
    float j=floor(uv.y*14.+.5);
    float tail=min(j-1.,span);
    vec4 p=j<.5?head:readAt(i-tail);
    if(j>.5)p.w=fade(p);
    vec3 ahead=j<1.5?head.xyz:readAt(i-tail+1.).xyz;
    vec3 behind=readAt(i-min(span,max(0.,tail+1.))).xyz;
    vec3 tangent=ahead-behind;
    if(j<.5)tangent=head.xyz-readAt(i-1.).xyz;
    float speed=length(tangent);
    rapid=smoothstep(.03,3.8,speed);
    vec3 axis=mat3(modelViewMatrix)*tangent;
    vec2 side=vec2(-axis.y,axis.x)/max(.0001,length(axis.xy));
    float u=j<.5?0.:(tail+fract(frame))/(span+fract(frame));
    float w=(style<.5?.22:.166)*(.74+.52*salt);
    float r=min(.296,max(w,.75/max(.03,px)))*(1.-.73*u)*sqrt(p.w);
    vec4 v=modelViewMatrix*vec4(p.xyz,1.);
    v.xy+=side*(uv.x*2.-1.)*r;
    gl_Position=projectionMatrix*v;
    opacity=min(p.w,head.w);
    detail=vec2(uv.x*2.-1.,u);
  }
`
const streakFragment=`
  uniform float style;
  varying float salt,opacity,rapid;
  varying vec2 detail;
  void main(){
    float r=abs(detail.x),t=max(0.,detail.y);
    float body=(1.-smoothstep(.41,1.,r))*pow(max(0.,1.-t),1.27);
    float core=exp(-6.*r*r);
    float spark=exp(-13.*t);
    vec3 warm=vec3(.97,.125,.11);
    vec3 bright=mix(vec3(1.,.58,.26),vec3(1.,.94,.76),rapid);
    vec3 color=mix(warm,bright,core*(.44+.56*spark));
    float alpha=opacity*body*(.61+.36*salt);
    if(style<.5)alpha*=.42;
    gl_FragColor=vec4(color,alpha);
  }
`
const glowVertex=history+`
  varying vec2 offset;
  void main(){
    salt=pathKey.z;
    vec4 p=locate();
    if(p.w<.002){skip();return;}
    offset=position.xy*2.;
    float radius=(.179+.121*salt)*sqrt(p.w);
    vec4 view=modelViewMatrix*vec4(p.xyz,1.);
    view.xy+=offset*radius;
    gl_Position=projectionMatrix*view;
    opacity=p.w;
  }
`
const glowFragment=`
  uniform float style;
  varying float salt,opacity;
  varying vec2 offset;
  void main(){
    float r=dot(offset,offset);
    float core=exp(-6.*r);
    vec3 c=mix(vec3(1.,.16,.045),vec3(1.,.937,.64),core);
    float alpha=(1.-smoothstep(.13,1.,r))*opacity;
    gl_FragColor=vec4(c,alpha*(style<.5?.22+.43*salt:.59+.41*salt));
  }
`
const cellVertex=history+`
  varying vec3 N;
  void main(){
    salt=pathKey.z;
    vec4 p=locate();
    if(p.w<.001){skip();return;}
    float angle=6.2831853*(frame/160.*(1.+floor(salt*2.))+salt*7.);
    float a=angle+.41*sin(2.*angle+salt),b=5.9*salt;
    mat3 rota=mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a));
    mat3 spin=mat3(cos(b),sin(b),0.,-sin(b),cos(b),0.,0.,0.,1.)*rota;
    N=normalMatrix*spin*normal;
    float size=(.404+.143*salt)*sqrt(p.w);
    vec3 x=p.xyz+size*(spin*position);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(x,1.);
    opacity=p.w;
  }
`
const cellFragment=`
  varying float salt,opacity;
  varying vec3 N;
  void main(){
    vec3 n=normalize(N);
    vec3 l=normalize(vec3(-.57,.68,.79));
    float edge=pow(clamp(1.-n.z,0.,1.),1.81);
    float spec=pow(max(0.,dot(n,normalize(vec3(-.30,.45,.83)))),24.);
    vec3 body=vec3(.965,.068,.094)*(.48+.19*salt+.56*max(0.,dot(n,l)));
    gl_FragColor=vec4(body+.51*spec+edge*vec3(.59,.24,.14),1.);
  }
`

function circulation(root,data){
  const texture=new T.DataTexture(data.xyzw,2048,data.height,T.RGBAFormat,T.FloatType)
  texture.needsUpdate=true
  const uniforms={historyMap:{value:texture},frame:{value:0},style:{value:0},px:{value:1}}
  const key=new T.InstancedBufferAttribute(data.keys,3)
  function batch(g,vertexShader,fragmentShader,transparent){
    const geometry=new T.InstancedBufferGeometry()
    geometry.setIndex(g.index)
    for(const [name,a] of Object.entries(g.attributes))geometry.setAttribute(name,a)
    geometry.setAttribute('pathKey',key)
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent,
       side:transparent?T.DoubleSide:T.FrontSide,depthWrite:!transparent,forceSinglePass:true})
    const part=new T.Mesh(geometry,material)
    part.frustumCulled=false
    root.add(part)
    return part
  }
  const lines=batch(new T.PlaneGeometry(1,1,1,14),streakVertex,streakFragment,true)
  const glow=batch(new T.PlaneGeometry(1,1),glowVertex,glowFragment,true)
  glow.renderOrder=3;glow.geometry.instanceCount=data.n
  const cells=batch(cellsGeometry(16,12),cellVertex,cellFragment,false)
  lines.renderOrder=1;lines.geometry.instanceCount=data.n
  return {
    update(u,style,scale){
      uniforms.frame.value=(u%1)*160
      uniforms.style.value=style
      uniforms.px.value=scale||1
      lines.visible=glow.visible=style!==2
      cells.visible=style!==1
      cells.geometry.instanceCount=Math.floor(data.n*(style===2?.198:.095))
    },
    dispose(){texture.dispose()}
  }
}

const ports=['Аорта','Левая','Правая']
const number=q=>(Math.abs(q)<.05?0:q).toFixed(1).replace('.',',').replace('-','−')
export class Fork extends DetailScene{
  constructor(stage,data){
    super(stage)
    this.seconds=10
    this.title='Бифуркация брюшной аорты'
    this.caption='Один пульс · 800 мс'
    this.liquid=true
    this.style=0
    this.toggle='Разрез'
    this.alternate=false
    const {flow}=data
    this.rate=(u,k)=>{
      const x=u*160,i=Math.floor(x),w=x-i
      return flow[(i%160)*3+k]*(1-w)+flow[((i+1)%160)*3+k]*w
    }
    const ml=k=>{
      let value=0
      for(let j=0;j<160;j++)value+=flow[j*3+k]*.005
      return number(value)
    }
    this.context='За 800 мс через аорту в этой модели проходит '+ml(0)+' мл крови. Из них '+ml(1)+' мл поступает в левую ветвь и '+ml(2)+' мл в правую. Для расчёта выбраны неподвижные стенки и одинаковое опорное давление на выходах. Волна на входе задана, траектории меток рассчитаны по трёхмерному полю скорости. Размер клеток увеличен.'
    this.chapters=[
      [0,'Медленный прямой ток','В конце диастолы кровь медленно движется от аорты к обеим подвздошным артериям. Цифры у срезов показывают расход в миллилитрах в секунду.',['fork_aorta','fork_iliac_r','fork_iliac_l','fork_rate']],
      [.2375,'Пульсовая волна','К развилке приходит волна от очередного сокращения левого желудочка. Расход быстро растёт. В середине сосуда следы движущихся меток становятся длиннее.',['fork_aorta','fork_rate','fork_traces']],
      [.35,'Поток расходится','Кровь огибает гребень развилки. Суммарный расход в двух ветвях равен расходу через аорту. Доли ветвей различаются.',['fork_divider','fork_iliac_r','fork_iliac_l','fork_model']],
      [.425,'Замедление','Расход падает. Рядом со стенками и в середине сосуда скорость меняется по-разному. Сравните длину следов в режиме «Струи».',['fork_traces','fork_rate']],
      [.554,'Краткий обратный ток','На графике расход опускается ниже нуля. В подвздошных артериях часть крови ненадолго движется обратно к аорте. Такая смена направления встречается в покое.',['fork_rate','fork_model']],
      [.704,'Возврат прямого тока','Расход через аорту снова положительный. После небольшой второй волны ток постепенно ослабевает. За весь цикл обе ветви получают кровь из аорты.',['fork_divider','fork_rate','fork_model']]
    ]
    this.plot={name:'Расход в аорте',unit:'мл/с',lo:-20,hi:90,precision:1,path:u=>this.rate(u,0)}
    this.wall=specimen(this.root,data)
    this.traces=circulation(this.root,data)
    this.labels=[
      label(keys[0],[6.4,-30,1048],-1),
      label(keys[1],[18,-22,1002],1),
      label(keys[2],[-13,-28,1003],-1),
      label(keys[3],[4.9,-29.9,1014.6],1,'Бифуркация')
    ]
  }
  pose(close=false){
    return close?{az:-5,el:3,c:[3,-27,1019],w:42,h:40,zoom:1}:
      {az:-6,el:7,c:[1,-25,1021],w:73,h:83,zoom:1}
  }
  update(u){
    this.wall(this.alternate,this.style)
    this.traces.update(u,this.style,this.stage.scale)
    // Balanced rounding of the displayed tenths keeps both branches additive.
    const total=Number(this.rate(u,0).toFixed(1))
    const left=Number(((this.rate(u,1)-this.rate(u,2)+total)*.5).toFixed(1))
    this.labels[0].title=ports[0]+' · '+number(total)+' мл/с'
    this.labels[1].title=ports[1]+' · '+number(left)+' мл/с'
    this.labels[2].title=ports[2]+' · '+number(total-left)+' мл/с'
  }
  pick(x,y){
    const {W,H,camera}=this.stage
    const ray=new T.Raycaster()
    ray.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
    const parts=this.root.children.filter(o=>o.visible&&o.userData.topic&&o.userData.topic!==keys[4])
    return ray.intersectObjects(parts,false)[0]?.object.userData.topic
  }
  dispose(){
    this.traces.dispose()
    super.dispose()
  }
}
