import * as T from './three.mjs'
import {bindFlow} from './cycle.mjs'

// Curved strips use true millimetre positions on the same myocardial
// displacement field. Width is enlarged in screen space at distant zoom.
// Both sides of the network remain legible through the chamber walls.
const vertex=`
attribute vec3 tangent;
attribute vec4 mark;
uniform float px;
varying vec4 a;
void main(){
  vec3 p=(modelViewMatrix*vec4(position,1.)).xyz;
  vec3 t=normalMatrix*tangent;
  vec2 side=vec2(-t.y,t.x);
  side*=inversesqrt(max(.0000001,dot(side,side)));
  p.xy+=side*mark.x*(mark.z+.63/px)*3.2;
  gl_Position=projectionMatrix*vec4(p,1.);
  a=mark;
}`
const fragment=`
uniform float ms;
varying vec4 a;
void main(){
  float span=abs(a.x);
  float delta=mod(ms-a.y+800.,800.);
  float strength=exp(-delta/15.);
  float wave=exp(-min(delta,800.-delta)*.3);
  float fine=a.w;
  float centre=1.-smoothstep(.16,.39,span);
  float halo=exp(-span*span*4.);
  vec3 core=mix(vec3(.94,.68,.32),vec3(.99,.83,.54),fine);
  vec3 color=mix(core,vec3(1.,.945,.61),strength);
  color+=vec3(.18,.23,.39)*wave;
  float alpha=mix(.66,.36,fine)+strength*.85;
  gl_FragColor=vec4(color,clamp(centre*alpha+halo*(strength*.5+wave*.5),0.,1.));
}`
const pointVertex=`
uniform float ms,px;
attribute vec3 sizeTime;
varying vec2 light;
void main(){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  float dt=mod(ms-sizeTime.y+800.,800.);
  float pulse=exp(-dt/19.);
  light=vec2(pulse,sizeTime.z);
  float radius=px*sizeTime.x*2.7;
  gl_PointSize=clamp(radius*(1.9+pulse*1.35),6.,76.);
}`
const pointFragment=`
varying vec2 light;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=length(p);
  float core=1.-smoothstep(.18,.43,r);
  float glow=exp(-r*r*5.);
  float spec=1.-smoothstep(.04,.21,length(p+vec2(.09,.09)));
  vec3 col=mix(vec3(1.,.60,.14),vec3(1.,1.,.81),light.x+.5*spec);
  gl_FragColor=vec4(col,(.9*core+glow*light.x)*mix(1.,.57,light.y));
}`
const labelNames={pacemaker:'Синусный узел',avNode:'АВ-узел',hisStart:'Пучок Гиса',leftFan:'Левая ножка',moderatorEntry:'Правая ножка',rightPapillary:'Волокна Пуркинье'}
const attributes=(g,key,data,width)=>g.setAttribute(key,new T.BufferAttribute(data,width).setUsage(T.DynamicDrawUsage))
export class Conduction{
  constructor(stage,exercise,net){
    this.stage=stage
    this.net=net
    this.group=new T.Group()
    this.uniforms={ms:{value:0},px:{value:1}}
    const opts={uniforms:this.uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}
    const line=new T.BufferGeometry(),dots=new T.BufferGeometry()
    const vertices=[],segments=[],marks=[],nodeData=[]
    this.paths=[]
    for(const path of net.paths){
      const o=vertices.length/3,detail=+(path.kind==='purkinje')
      this.paths.push({...path,o})
      for(let j=0;j<path.points.length;j++){
        vertices.push(...path.points[j])
        for(let s of [-1,1])marks.push(s,path.times[j],path.radius,detail)
        if(!j)continue
        const k=(o+j)*2
        segments.push(k-2,k-1,k,k,k-1,k+1)
      }
    }
    const p=this.v=new Float32Array(vertices.length*2),n=this.tangent=new Float32Array(p.length)
    this.nodeStart=vertices.length
    for(const row of net.nodes){
      vertices.push(...row.at)
      nodeData.push(row.radius,row.ms,+(row.kind==='purkinje'))
    }
    const source=Float32Array.from(vertices)
    this.dst=new Float32Array(source.length)
    this.move=bindFlow(exercise,source)
    this.aperture=new Float64Array(4)
    line.setIndex(segments)
    attributes(line,'position',p,3)
    attributes(line,'tangent',n,3)
    line.setAttribute('mark',new T.Float32BufferAttribute(marks,4))
    attributes(dots,'position',this.dst.subarray(this.nodeStart),3)
    dots.setAttribute('sizeTime',new T.Float32BufferAttribute(nodeData,3))
    const wires=new T.Mesh(line,new T.ShaderMaterial({...opts,vertexShader:vertex,fragmentShader:fragment}))
    const nodes=new T.Points(dots,new T.ShaderMaterial({...opts,vertexShader:pointVertex,fragmentShader:pointFragment}))
    wires.frustumCulled=nodes.frustumCulled=false
    wires.material.forceSinglePass=true
    wires.renderOrder=23
    nodes.renderOrder=24
    wires.onBeforeRender=()=>{this.uniforms.px.value=stage.scale||1}
    nodes.onBeforeRender=()=>{this.uniforms.px.value=(stage.scale||1)*stage.dpr}
    this.group.add(wires,nodes)
    this.group.visible=false
    stage.scene.add(this.group)
  }
  update(ms){
    if(!this.group.visible)return
    this.uniforms.ms.value=ms
    this.move(ms,this.dst,this.aperture)
    for(const {o,points} of this.paths){
      for(let j=0;j<points.length;j++){
        const i=(o+j)*3,z=i*2,b=j===0?i:i-3,c=j===points.length-1?i:i+3
        for(let d=0;d<3;d++){
          this.v[z+d]=this.v[z+d+3]=this.dst[i+d]
          this.tangent[z+d]=this.tangent[z+d+3]=this.dst[c+d]-this.dst[b+d]
        }
      }
    }
    const [a,b]=this.group.children
    a.geometry.attributes.position.needsUpdate=a.geometry.attributes.tangent.needsUpdate=b.geometry.attributes.position.needsUpdate=true
  }
  labels(compact){
    const labels=[]
    const ms=this.uniforms.ms.value
    const keys=compact?(ms>=735||ms<40?['pacemaker','avNode']:['hisStart','leftFan']):['pacemaker','avNode','hisStart','leftFan','moderatorEntry']
    for(let i=0;i<this.net.nodes.length;i++){
      const n=this.net.nodes[i]
      if(!keys.includes(n.id))continue
      const k=this.nodeStart+3*i
      const point=Array.from(this.dst.subarray(k,k+3))
      labels.push({key:n.group,title:labelNames[n.id],point,side:n.kind==='left'||n.kind==='his'?1:-1})
    }
    return labels
  }
  hit(x,y){
    let best=12,key
    for(const p of this.paths)for(let j=0;j<p.points.length;j+=2){
      const k=3*(p.o+j)
      const pixel=this.stage.projected(this.dst.subarray(k,k+3))
      const d=Math.hypot(x-pixel.x,y-pixel.y)
      if(d<best){key=p.group;best=d}
    }
    return key
  }
  dispose(){
    this.group.removeFromParent()
    for(const o of this.group.children){o.geometry.dispose();o.material.dispose()}
  }
}
