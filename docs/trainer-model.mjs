import * as T from './assets/anatomy/three.mjs'

// Camera-space meshes from Blender. Each batch contains one selectable structure.
// Positions are 16-bit coordinates inside the local bounds, normals are signed bytes.
// Moving parts carry a sampled matrix track from the source Blender action.
function unpack(buffer) {
 const size=new DataView(buffer).getUint32(0,true)
 const groups=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
 let offset=4+size
 const result=new T.Group()
 for(const [name,n,count,min,span,frames,instances] of groups){
  const coords=new Uint16Array(buffer,offset,3*n);offset+=6*n
  const normals=new Int8Array(buffer,offset,3*n);offset+=3*n
  const colors=new Uint8Array(buffer,offset,3*n);offset+=3*n
  const pos=new Float32Array(3*n),rgb=new Float32Array(3*n)
  for(let i=0;i<pos.length;i++){
   pos[i]=min[i%3]+span[i%3]*coords[i]/65535
   rgb[i]=(colors[i]/255)**2.2
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  const indices=n>=65536?new Uint32Array(buffer,offset,count):new Uint16Array(buffer,offset,count)
  geo.setIndex(new T.BufferAttribute(indices,1))
  offset+=indices.byteLength+(indices.byteLength%4)
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43,metalness:.035})
  // Linked Blender objects share geometry. Keep a separate draw per selectable part.
  if(instances){
   for(const [part,rows] of instances){
    const mesh=new T.InstancedMesh(geo,material.clone(),rows.length)
    mesh.name=part
    rows.forEach((row,i)=>{
     mesh.setMatrixAt(i,new T.Matrix4().set(...row.slice(0,12),0,0,0,1))
     mesh.setColorAt(i,new T.Color(...row.slice(12).map(v=>(v/255)**2.2)))
    })
    result.add(mesh)
   }
   continue
  }
  const mesh=new T.Mesh(geo,material)
  mesh.name=name
  mesh.matrixAutoUpdate=false
  if(frames)mesh.userData.frames=frames.map(row=>new T.Matrix4().set(...row))
  result.add(mesh)
 }
 return result
}
const captions={
 membrane:[
  [0,'Снаружи клетки концентрация частиц выше.'],
  [.09,'Через белковый канал частицы проходят по градиенту концентрации.'],
  [.73,'Облегчённая диффузия идёт без прямых затрат АТФ.']
 ],
 mitosis:[
  [0,'Метафаза. Хромосомы расположены на экваторе клетки.'],
  [.2,'Анафаза. Сестринские хроматиды разделяются и расходятся к полюсам.'],
  [.83,'У каждого полюса собирается набор дочерних хромосом.']
 ]
}
let diagrams
async function loadGroup(key,source,signal){
 if(source==='myology'){
  const {muscleGroup}=await import('./trainer-muscle.mjs?v=1.5.41')
  if(!signal.aborted)return muscleGroup(key,signal)
  return
 }
 const baked=source==='baked'
 if(baked||!diagrams){
  const url=baked?`trainers/models/${key}.bin?v=1.5.40`:'trainers/diagrams.bin?v=1.5.41'
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('Model '+response.status)
  const data=new Response(response.body.pipeThrough(new DecompressionStream('gzip')))
  if(baked)return unpack(await data.arrayBuffer())
  diagrams=await data.json()
 }
 const {buildScene}=await import('./trainer-shapes.mjs?v=1.5.41')
 if(!signal.aborted)return buildScene(diagrams[key])
}
export async function viewModel(host,key,signal,source){
 const $=s=>host.querySelector(s)
 const group=await loadGroup(key,source,signal)
 if(signal.aborted)return
 const canvas=$('canvas'),parts=$('.modelParts')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100)
 camera.position.set(0,0,6)
 const initialZoom=group.userData.zoom||1
 camera.zoom=initialZoom
 scene.add(group,new T.HemisphereLight(0xfffaff,0xacc5ea,1.52))
 for(const [pos,color,strength] of [[[-4,5,4],0xfff7ee,2.1],[[3,-1,3],0xcce8ff,1.05],[[2,4,-3],0xbbf8ff,2.4]]){
  const light=new T.DirectionalLight(color,strength)
  light.position.set(...pos)
  scene.add(light)
 }
 const show=()=>renderer.render(scene,camera)
 const isolate=$('.modelOnly')
 let time=0,raf=0,start=0,selected='',cut=false
 const animation=captions[key],play=$('.modelPlay'),range=$('.modelTime')
 const partsList=[...new Set(group.children.map(m=>m.name))]
 const pivot=new T.Vector3()
 let overview
 function focusPart(name){
  if(!name){
   if(!overview)return
   group.position.copy(overview.position)
   group.quaternion.copy(overview.rotation)
   camera.zoom=overview.zoom
   overview=null
   pivot.set(0,0,0)
  }else{
   if(raf)pause()
   overview??={position:group.position.clone(),rotation:group.quaternion.clone(),zoom:camera.zoom}
   const bounds=new T.Box3()
   for(const mesh of group.children){
    if(mesh.name!==name)continue
    const shape=mesh.isInstancedMesh?mesh:mesh.geometry
    if(!shape.boundingBox)shape.computeBoundingBox()
    bounds.union(shape.boundingBox.clone().applyMatrix4(mesh.matrix))
   }
   const size=bounds.getSize(new T.Vector3())
   bounds.getCenter(pivot)
   group.position.copy(pivot).applyQuaternion(group.quaternion).negate()
   camera.zoom=T.MathUtils.clamp(1.58/Math.max(size.x,size.y,size.z),.55,Math.max(14,initialZoom*6))
  }
  camera.updateProjectionMatrix()
 }
 function select(name){
  selected=name
  isolate.hidden=!selected
  if(!selected)isolate.setAttribute('aria-pressed','false')
  focusPart(isolate.getAttribute('aria-pressed')==='true'?selected:'')
  isolate.textContent=isolate.getAttribute('aria-pressed')==='true'?'Показать всё':'Только деталь'
  for(const button of parts.children)button.setAttribute('aria-pressed',String(button.textContent===name))
  for(const mesh of group.children){
   const active=!selected||selected===mesh.name
   mesh.visible=active||isolate.getAttribute('aria-pressed')!=='true'
   const mat=mesh.material
   mat.opacity=active?1:.115
   mat.transparent=!active
   mat.depthWrite=active
   mat.emissive.setHex(active&&selected?0x261506:0)
   mesh.renderOrder=active?0:1
   if(mesh.name==='Частица в канале'&&!selected){
    mat.depthTest=!cut
    mesh.renderOrder=cut?3:0
   }
  }
  show()
 }
 isolate.onclick=()=>{
  const only=isolate.getAttribute('aria-pressed')!=='true'
  isolate.setAttribute('aria-pressed',String(only))
  select(only?selected:'')
 }
 for(const name of partsList){
  const button=document.createElement('button')
  button.type='button';button.textContent=name;button.setAttribute('aria-pressed','false')
  button.onclick=()=>select(selected===name?'':name)
  parts.append(button)
 }
 function seek(fraction){
  time=Math.max(0,Math.min(fraction,1))
  for(const mesh of group.children){
   const frames=mesh.userData.frames
   if(!frames)continue
   const point=time*(frames.length-1),lo=Math.floor(point),u=point-lo
   const a=frames[lo].elements,b=frames[Math.min(lo+1,frames.length-1)].elements
   for(let j=0;j<16;j++)mesh.matrix.elements[j]=a[j]+(b[j]-a[j])*u
   mesh.matrixWorldNeedsUpdate=true
  }
  if(animation){
   range.value=Math.round(time*1000)
   $('.phase').textContent=animation.filter(([t])=>time>=t).at(-1)[1]
   if(key==='membrane'&&cut!==(time>0&&time<1)){cut=!cut;select(selected)}
  }
  show()
 }
 function pause(){
  cancelAnimationFrame(raf);raf=0
  if(play)play.textContent=time>=1?'Повторить':'Запустить'
 }
 function tick(now){
  seek((now-start)/6500)
  if(time<1)raf=requestAnimationFrame(tick)
  else pause()
 }
 if(animation){
  play.onclick=()=>{
   if(raf){pause();return}
   if(time>=1)time=0
   select('')
   start=performance.now()-time*6500
   play.textContent='Пауза'
   raf=requestAnimationFrame(tick)
  }
  range.oninput=()=>{if(overview)select('');seek(Number(range.value)/1000);pause()}
 }
 function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  renderer.setSize(w,h,false)
  camera.right=Math.max(1,w/h)
  camera.left=-camera.right
  camera.top=Math.max(1,h/w)
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  show()
 }
 function pan(dx,dy){
  const s=2*camera.top/(canvas.clientHeight*camera.zoom)
  group.position.x=T.MathUtils.clamp(group.position.x+dx*s,-2,2)
  group.position.y=T.MathUtils.clamp(group.position.y-dy*s,-2,2)
 }
 function zoom(step,x=0,y=0){
  const prev=camera.zoom
  camera.zoom=T.MathUtils.clamp(prev*step,.55,Math.max(14,initialZoom*6))
  // Keep the point under the wheel or between the fingers in place.
  pan(x*(1-camera.zoom/prev),y*(1-camera.zoom/prev))
  camera.updateProjectionMatrix();show()
 }
 function turn(x,y){
  if(overview)group.position.add(pivot.clone().applyQuaternion(group.quaternion))
  group.rotateOnWorldAxis(new T.Vector3(0,1,0),x)
  group.rotateOnWorldAxis(new T.Vector3(1,0,0),y)
  if(overview)group.position.sub(pivot.clone().applyQuaternion(group.quaternion))
  show()
 }
 const reset=()=>{
  focusPart('')
  group.rotation.set(0,0,0);group.position.set(0,0,0);camera.zoom=initialZoom
  $('.modelPan').setAttribute('aria-pressed','false')
  camera.updateProjectionMatrix();pause();seek(0);select('')
  if(play)play.textContent='Запустить'
 }
 $('.modelZoomIn').onclick=()=>zoom(1.22)
 $('.modelZoomOut').onclick=()=>zoom(1/1.22)
 $('.modelHome').onclick=reset
 canvas.onkeydown=e=>{
  const action={ArrowUp:()=>turn(0,-.16),ArrowDown:()=>turn(0,.16),ArrowLeft:()=>turn(-.16,0),ArrowRight:()=>turn(.16,0),'+':()=>zoom(1.2),'-':()=>zoom(1/1.2),Home:reset}[e.key]
  if(action){e.preventDefault();action()}
 }
 const pointers=new Map()
 const panButton=$('.modelPan')
 panButton.onclick=()=>panButton.setAttribute('aria-pressed',String(panButton.getAttribute('aria-pressed')!=='true'))
 canvas.onwheel=e=>{
  e.preventDefault()
  const r=canvas.getBoundingClientRect()
  zoom(Math.exp(-e.deltaY*.0012),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,distance:0,pan:e.shiftKey||panButton.getAttribute('aria-pressed')==='true'})
  if(pointers.size===2)for(const p of pointers.values())p.distance=Infinity
 }
 canvas.onpointermove=e=>{
  const drag=pointers.get(e.pointerId)
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.distance+=Math.hypot(dx,dy)
  if(pointers.size===2){
   const other=[...pointers.values()].find(p=>p!==drag)
   const prev=Math.hypot(drag.x-other.x,drag.y-other.y)
   const next=Math.hypot(e.clientX-other.x,e.clientY-other.y)
   const r=canvas.getBoundingClientRect()
   pan(dx/2,dy/2)
   zoom(prev>1&&next>1?next/prev:1,(e.clientX+other.x-r.width)/2-r.left,(e.clientY+other.y-r.height)/2-r.top)
  }else if(drag.pan){pan(dx,dy);show()}
  else turn(dx*.01,dy*.01)
  drag.x=e.clientX;drag.y=e.clientY
 }
 canvas.onpointerup=e=>{
  const drag=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(drag&&drag.distance<5){
   const ray=new T.Raycaster(),r=canvas.getBoundingClientRect()
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
   const hit=ray.intersectObjects(group.children.filter(m=>m.visible))[0]?.object
   select(!hit||hit.name===selected?'':hit.name)
   if(selected)[...parts.children].find(b=>b.textContent===selected)?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 host.querySelector('.modelPoster').hidden=true
 host.querySelector('.modelLoading').hidden=true
 for(const el of host.querySelectorAll('[data-ready]'))el.hidden=false
 resize();seek(0)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal})
 signal.addEventListener('abort',()=>{
  pause();observer.disconnect()
  for(const mesh of group.children){mesh.dispose?.();mesh.geometry.dispose();mesh.material.dispose()}
  renderer.dispose()
  renderer.forceContextLoss()
 },{once:true})
}
