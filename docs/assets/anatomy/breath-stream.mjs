import * as T from './three.mjs'

// Screen-facing ribbons with a physical centreline. Position and tangent
// both follow the measured deformation of their own airway / nerve.
const vertex=`
  uniform float t,px;
  attribute vec3 offset,pathT,turnT;
  attribute vec4 info;
  varying vec4 p;
  void main(){
    vec4 center=modelViewMatrix*vec4(position+t*offset,1.);
    vec2 axis=(modelViewMatrix*vec4(pathT+t*turnT,0.)).xy;
    vec2 side=vec2(-axis.y,axis.x)/max(.001,length(axis));
    float size=max(info.z,1.3/px);
    center.xy+=size*side*info.x;
    p=info;
    gl_Position=projectionMatrix*center;
  }
`
const fragment=`
  uniform float u,t,air;
  varying vec4 p;
  void main(){
    float g=exp(-19.*p.x*p.x),f=exp(-3.2*p.x*p.x);
    float edge=1.-smoothstep(.81,1.,abs(p.x));
    float s=p.y;
    if(air>.5){
      float a=step(.4,u);
      float pressure=sin(3.14159265*mix(u/.4,(u-.4)/.6,a));
      float phase=fract(s*.047-t*11.1);
      float m=mix(phase,1.-phase,a);
      float tail=smoothstep(.04,.91,m)*(1.-smoothstep(.89,.99,m));
      float peak=smoothstep(.74,.884,m)*(1.-smoothstep(.884,.99,m));
      vec3 color=mix(vec3(.33,.86,.98),vec3(1.,.674,.386),a);
      float alpha=.22*f+.29*g+.55*tail*f+.35*peak*g;
      gl_FragColor=vec4(color*(.77+.23*tail)+vec3(.41)*peak*g,edge*alpha*smoothstep(0.,.213,pressure)*p.w);
    }else{
      // Illustrative trains of motor signals. They fade at the end of
      // inspiration and never travel backwards during passive expiration.
      float x=u*5.-s/985.;
      float z=fract(x*3.47);
      float fired=exp(-96.*(z-.25)*(z-.25));
      float repol=exp(-32.*(z-.56)*(z-.56));
      float on=smoothstep(0.,.031,x)*(1.-smoothstep(1.63,2.01,u*5.));
      vec3 tint=mix(vec3(1.,.713,.24),vec3(.133,.853,.942),repol);
      vec3 col=mix(tint,vec3(1.,1.,.874),fired*g);
      gl_FragColor=vec4(col,edge*(.56*g+.63*fired*f+.44*repol*g)*on);
    }
  }
`

function ribbon(lines,air,clock){
  const pos=[],offset=[],pathT=[],turnT=[],info=[],index=[]
  for(const row of lines){
    let distance=0
    const base=pos.length/3
    for(let i=0;i<row.length;i++){
      const p=row[i],a=row[Math.max(0,i-1)],b=row[Math.min(i+1,row.length-1)]
      const length=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])
      distance+=length
      for(const sign of [-1,1]){
        for(let j=0;j<3;j++){
          pos.push(p[j]);offset.push(p[j+3])
          pathT.push(b[j]-a[j]);turnT.push(b[j+3]-a[j+3])
        }
        info.push(sign,air?p[7]:distance,air?.782*p[6]:4.68,air?Math.min(.94,.38+.115*p[6]):1)
      }
      const k=base+i*2
      if(i)index.push(k-2,k-1,k,k-1,k+1,k)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  for(const [name,arr] of Object.entries({position:pos,offset,pathT,turnT,info}))
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,name==='info'?4:3))
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
    uniforms:{...clock,air:{value:+air}},transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthTest:false,depthWrite:false,blending:air?T.NormalBlending:T.AdditiveBlending})
  const obj=new T.Mesh(geo,material)
  obj.frustumCulled=false
  obj.renderOrder=8
  return obj
}
export class BreathStream{
  constructor(stage,action){
    this.stage=stage
    const clock=this.clock={u:{value:0},t:{value:0},px:{value:1}}
    this.air=ribbon(action.air,true,clock)
    this.drive=ribbon(action.signals,false,clock)
    stage.scene.add(this.air,this.drive)
    this.air.onBeforeRender=this.drive.onBeforeRender=()=>{clock.px.value=Math.max(.1,stage.scale)}
  }
  update(u,t,air,drive){
    this.air.visible=air
    this.drive.visible=drive
    this.clock.u.value=u
    this.clock.t.value=t
  }
  dispose(){
    for(const o of [this.air,this.drive]){
      o.removeFromParent()
      o.geometry.dispose()
      o.material.dispose()
    }
  }
}
