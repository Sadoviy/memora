import * as T from './three.mjs'
import {sectionFaces} from './section.mjs'

// Use local millimetres. Dyadic origins keep the original Float32 samples
// exact, even where an individual zonular fibre is only a few microns wide.
const Z=.03,Y=-.025
const lensDepth=3.794,thickening=.34
const ratio=thickening/lensDepth

// A common volume-preserving map keeps the very thin, contacting sheets
// together. It has determinant 1 throughout, including intermediate phases.
// A separate central shift changes the curvature of the two optical faces.
export function eyeTransform(t){
  const axial=1+t*ratio,radial=1/Math.sqrt(axial)
  return {axial,radial,y:(Y-.115)*(1-axial)-.046*t,z:Z*(1-radial)}
}
export function eyePose(xyz,X){
  const n=xyz.length/3,delta=new Float32Array(3*n),longitudinal=new Float32Array(n)
  for(let i=0;i<n;i++){
    const j=i*3
    xyz[j]-=X;xyz[j+1]+=72.125;xyz[j+2]-=1590.5
    const r=Math.hypot(xyz[j],xyz[j+2]-Z)
    // The correction and its first derivative vanish before the first
    // zonular attachments. No relative sliding at that boundary.
    const s=Math.max(0,1-(r/3.08)**2)
    delta[j+1]=-.034*s*s/(1+ratio)
    longitudinal[i]=Math.max(0,Math.min(1,(r-4.9)/2.56))
  }
  return {delta,longitudinal}
}

export function accommodation(part,info){
  const surfaceKinds={},parts=[]
  const kinds={ciliary_muscle:'muscle',ciliary_processes:'processes',lens:'lens',suspensory_ligament_of_lens:'zonule'}
  for(const p of info.values()){
    const k=kinds[p.label]
    if(p.specimen!==part.specimen||!k)continue
    surfaceKinds[p.id]=k;parts.push(p.id)
  }
  if(parts.length!==4)throw Error('Неполная модель глаза')
  const X=part.side==='r'?-30.25:30.25
  const guide=Array.from({length:25},(_,i)=>{
    const a=2*Math.PI*i/24
    return [5.12*Math.cos(a),Y-.6,Z+5.12*Math.sin(a)]
  })
  const {radial,axial,y,z}=eyeTransform(1)
  return {id:'muscle-'+part.id,ru:part.ru,action:part.note,type:'ring',eye:true,surfaceKinds,packet:'organ-'+part.specimen,
    parts,agonists:[part.id],antagonists:[],companions:[],tendons:[],rig:{},view:[part.side==='l'?14:-14,28],
    field:xyz=>eyePose(xyz,X),guide,shortened:guide.map(p=>[p[0]*radial,p[1]*axial+y,p[2]*radial+z]),
    ref:part.ref,depth:lensDepth,thickening,midZ:Z}
}

function lensMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 plane;
      void main(){
        vec2 p=vec2(plane.x/3.9,(plane.y+.14+.013*plane.x*plane.x)/1.90);
        float radius=length(p);
        float glow=1.-smoothstep(.0,.79,length(p-vec2(-.18,.13)));
        float nucleus=1.-smoothstep(.47,.67,length(p*vec2(.91,1.08)));
        float striae=sin(104.*radius+1.6*sin(8.*p.y))*.009;
        vec3 base=mix(vec3(.39,.73,.81),vec3(.69,.88,.92),1.-smoothstep(.63,1.04,radius));
        base=mix(base,vec3(.827,.931,.894),.61*nucleus);
        base+=.115*glow+striae+.087*exp(-135.*abs(radius-.586));
        gl_FragColor=vec4(base,1.);
      }`
  })
}

// Clip along the optic axis. Only the triangles that intersect this plane
// can ever intersect it during radial motion. Re-fill their contours using
// the current coordinates, preserving holes in the ring at every frame.
export function eyeSection(obj){
  const g=obj.geometry,xyz=g.attributes.position
  const crosses=[],tri=g.index.array
  for(let i=0;i<tri.length;i+=3){
    const a=xyz.getZ(tri[i])>Z,b=xyz.getZ(tri[i+1])>Z,c=xyz.getZ(tri[i+2])>Z
    if(a!==b||a!==c)crosses.push(tri[i],tri[i+1],tri[i+2])
  }
  const input={attributes:g.attributes,index:{array:crosses}}
  const lens=obj.name==='lens'
  const shade={muscle:0xda5944,processes:0xae6860,zonule:0xf2e5c4}
  const geom=new T.BufferGeometry()
  const cap=new T.Mesh(geom,lens?lensMaterial():new T.MeshBasicMaterial({color:shade[obj.name],side:T.DoubleSide}))
  cap.visible=false
  cap.frustumCulled=false
  obj.add(cap)
  const plane={x:0,y:0,z:1,w:Z}
  const rows=[]
  // Measure where the model's optical axis intersects the *actual* cut.
  const ends=[Infinity,-Infinity]
  function intercept(a,b){
    if((a[0]<0)===(b[0]<0))return
    const y=a[1]+(b[1]-a[1])*a[0]/(a[0]-b[0])
    ends[0]=Math.min(ends[0],y)
    ends[1]=Math.max(ends[1],y)
  }
  const emit=(a,b,c,d)=>{
    rows.push(...a,...b,...c,...a,...c,...d)
    if(lens){intercept(a,b);intercept(b,c);intercept(c,d);intercept(d,a)}
  }
  return {
    ends,
    update(show){
      cap.visible=show
      if(!show||!lens&&rows.length)return
      rows.length=0
      ends[0]=Infinity;ends[1]=-Infinity
      sectionFaces(input,0,crosses.length,plane,emit)
      if(!geom.attributes.position||geom.attributes.position.array.length<rows.length){
        geom.dispose()
        const size=Math.max(rows.length,Math.ceil(rows.length/9)*12+72)
        geom.setAttribute('position',new T.BufferAttribute(new Float32Array(size),3).setUsage(T.DynamicDrawUsage))
      }
      geom.attributes.position.array.set(rows)
      geom.attributes.position.needsUpdate=true
      geom.setDrawRange(0,rows.length/3)
    },
    dispose(){geom.dispose();cap.material.dispose()}
  }
}
