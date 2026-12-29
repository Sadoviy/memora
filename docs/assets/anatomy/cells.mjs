import * as T from './three.mjs'

// A biconcave, smoothly lit marker with exaggerated dimensions.
export function cellsGeometry(segments=20,rings=16){
  const g=new T.SphereGeometry(1,segments,rings),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const r2=p.getX(i)**2+p.getZ(i)**2
    p.setY(i,p.getY(i)*(.13+.64*r2-.19*r2*r2))
  }
  g.computeVertexNormals()
  return g
}
const vertexShader=`
varying vec3 N,C;
void main(){
  N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  C=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader=`
varying vec3 N,C;
void main(){
  vec3 n=normalize(N);
  vec3 l=normalize(vec3(-.26,.72,.74));
  float spec=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),27.);
  float rim=pow(1.-max(0.,n.z),1.45);
  gl_FragColor=vec4(C*(.68+.46*max(0.,dot(n,l)))+.58*spec+vec3(.43,.39,.33)*rim,1.);
}`

export function redCells(count,options={}){
  const inst=new T.InstancedMesh(cellsGeometry(),new T.ShaderMaterial({vertexShader,fragmentShader,...options}),count)
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  inst.setColorAt(0,new T.Color(1,1,1))
  inst.instanceColor.setUsage(T.DynamicDrawUsage)
  inst.frustumCulled=false
  inst.count=0
  return inst
}
