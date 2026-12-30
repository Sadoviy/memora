import * as T from './three.mjs'
import {MeshoptDecoder} from './decoder.mjs'
import {vertex,fragment} from './material.mjs'
import {Sections} from './section.mjs'

const types=['bone','cartilage','ligament','tendon','muscle','skin','skin-block','organ','artery','vein','central','nerve','lymph']
const natural=['ecdcc0','94bfcd','e0b778','f2e8d2','c95342','7db7c7','ffffff']
const skullColors=['e7b968','dfb1a9','df807e','72b1c2','de875f','c8c373','e5a377','9fafdf','98c27f','dcc4a1','7fc1da','72b195','d29775','acd4c6']
const groups=['e28e7e','88bbcf','b9c488','e7c582','9ac8be','c999bd','e9ad75','8ca0db','c1c996','86b1ae','d28c80','baa3d8']
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
const enamel=new Set(['incisors','canines','premolars','molars'])
const highlight=[89,225,199]
const stream=p=>(p.packet||p.specimen)?p.layer+'-'+(p.packet||p.specimen):p.layer
export function partColor(p,paint=false) {
  if(enamel.has(p.skull))return 'fff5df'
  if(paint)return skullColors[p.skullIndex]||groups[((p.pair||p.id)*7)%groups.length]
  return p.color||natural[types.indexOf(p.layer)]
}

async function unpack(name,signal) {
  const response=await fetch(new URL(name+'.bin',import.meta.url),{signal})
  if(!response.ok)throw Error('Не удалось получить слой '+name)
  const buffer=await response.arrayBuffer()
  await MeshoptDecoder.ready
  signal.throwIfAborted?.()
  const [signature,n,ni,ps,cs,fs,is,first,count]=new Uint32Array(buffer,0,9)
  const start=(10+count)*4
  const precise=signature===0x4d454d32
  if((!precise&&signature!==0x4d454d31)||n>2500000||ni>12000000||!n||!count||first+count>4096||
      start+ps+cs+fs+is!==buffer.byteLength)throw Error('Неверные данные слоя '+name)
  let at=start
  function read(length,items,size,index=false) {
    const bytes=new Uint8Array(items*size)
    const source=new Uint8Array(buffer,at,length)
    at+=length
    if(index)MeshoptDecoder.decodeIndexBuffer(bytes,items,size,source)
    else MeshoptDecoder.decodeVertexBuffer(bytes,items,size,source)
    return bytes.buffer
  }
  const geo=new T.BufferGeometry()
  const xyz=new T.InterleavedBuffer(precise?new Float32Array(read(ps,n,16)):new Int16Array(read(ps,n,8)),4)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(xyz,3,0))
  geo.setAttribute('element',new T.InterleavedBufferAttribute(xyz,1,3))
  if(cs)geo.setAttribute('shade',new T.BufferAttribute(new Uint8Array(read(cs,n,4)),4,true))
  if(fs){
    const aux=read(fs,n,4)
    if(name==='skin-block')geo.setAttribute('paint',new T.BufferAttribute(new Uint8Array(aux),4,true))
    else geo.setAttribute('strand',new T.BufferAttribute(new Int16Array(aux),2))
  }
  geo.setIndex(new T.BufferAttribute(new Uint32Array(read(is,ni,4,true)),1))
  const ranges=new Uint32Array(buffer,9*4,count+1).slice()
  if(ranges[count]!==ni)throw Error('Неверная граница слоя '+name)
  geo.userData={first,count,ranges,precise}
  return geo
}

export class AnatomyMeshes {
  constructor(scene,parts,signal) {
    this.scene=scene
    this.parts=parts
    this.signal=signal
    this.cache=new Map()
    this.visible=new Set()
    this.objects=new Map()
    this.colors=new T.DataTexture(new Uint8Array(4096*4),2048,2,T.RGBAFormat)
    this.colors.needsUpdate=true
    for(const [name,layer] of new Map(parts.map(p=>[stream(p),p.layer]))){
      const kind=types.indexOf(layer)
      const material=new T.ShaderMaterial({
        defines:layer==='skin-block'?{TISSUE_COLORS:1}:kind>6?{WORLD_POSITIONS:1,
          ...(['artery','vein','nerve'].includes(name)?{CONDUIT:1}:{})}:{},
        uniforms:{
          colors:{value:this.colors},kind:{value:kind},preview:{value:0},reveal:{value:0},section:{value:new T.Vector4(0,0,0,1)},
          localLight:{value:0},identify:{value:false},muted:{value:0},pxPerMM:{value:1},layerAlpha:{value:1},split:{value:new T.Vector3()},
          flowTime:{value:-1}
        },
        vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
      })
      material.defaultAttributeValues.strand=[0,0]
      if(layer==='bone'){
        material.defines.BONE_PARTS=1
        Object.assign(material.uniforms,{
          brush:{value:new Float32Array(12*4)},brushCount:{value:0},
          facing:{value:new T.Vector3()},bilateral:{value:false}
        })
      }
      this.objects.set(name,{material,layer})
    }
  }
  streams({layers,show}){
    // Load only the selected specimen, without downloading every other
    // high-resolution donor along with the main organ or vessel layer.
    const names=new Set()
    for(const p of this.parts)if(layers.includes(p.layer)&&!names.has(stream(p))&&show(p))names.add(stream(p))
    return [...names]
  }
  async load(layers,coarse) {
    // Limit simultaneous decompressions on tablets. Never request hidden layers on startup.
    for(const layer of layers){
      const o=this.objects.get(layer),key=coarse?'coarse':'detail'
      if(o[key])continue
      const name=layer+(coarse&&layer!=='skin-block'?'-move':'')
      if(!this.cache.has(name)){
        this.cache.set(name,unpack(name,this.signal).then(geo=>{
          if(this.signal.aborted){geo.dispose();return}
          o[key]=geo
          if(layer==='skin-block')o.detail=o.coarse=geo
          if(!o.mesh){
            o.mesh=new T.Mesh(geo,o.material)
            o.mesh.name=layer
            o.mesh.frustumCulled=false
            o.mesh.visible=false
            this.scene.add(o.mesh)
          }
        }).finally(()=>this.cache.delete(name)))
      }
      await this.cache.get(name)
      if(this.signal.aborted)return
    }
  }
  async loadSites(){
    if(this.patch)return
    if(!this.cache.has('sites')){
      this.cache.set('sites',unpack('sites',this.signal).then(geo=>{
        if(this.signal.aborted){geo.dispose();return}
        const material=new T.MeshBasicMaterial({
          color:0xee7858,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false,
          polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6
        })
        material.forceSinglePass=true
        const mesh=this.patch=new T.Mesh(geo,material)
        mesh.name='attachment'
        mesh.visible=false
        mesh.frustumCulled=false
        mesh.renderOrder=2
        mesh.scale.setScalar(.02)
        this.scene.add(mesh)
      }).finally(()=>this.cache.delete('sites')))
    }
    return this.cache.get('sites')
  }
  style({layers,show,selected,isolated,reveal,paint,emphasis,opened,site,region,comparison,skinMix,heart,flowTime=-1}) {
    this.heartOptions=heart?{reveal,studio:heart.studio}:null
    this.visible=new Set(layers)
    this.skinMix=skinMix
    this.comparison=comparison
    this.site=site
    if(site&&this.patch){
      const mesh=this.patch,i=site.mask
      const {ranges}=mesh.geometry.userData
      mesh.geometry.setDrawRange(ranges[i],ranges[i+1]-ranges[i])
      mesh.material.color.set(site.kind==='origin'?0x038878:site.kind==='insertion'?0xcf4624:0x5753c7)
    }
    const values=this.colors.image.data
    values.fill(0)
    const spans={}
    for(const p of this.parts) {
      if(!this.visible.has(p.layer)||!show(p))continue
      const sel=selected.has(p.id)
      const color=rgb(partColor(p,paint))
      const weight=isolated?0:sel?(paint?.37:.64):0
      const a=4*p.id
      for(let j=0;j<3;j++)values[a+j]=Math.round(color[j]*(1-weight)+highlight[j]*weight)
      values[a+3]=(sel?2:1)+(enamel.has(p.skull)?4:0)+(p.sheet?8:0)
      const span=spans[stream(p)]||=[p.id,p.id]
      span[1]=p.id
    }
    this.colors.needsUpdate=true
    for(const [k,o] of this.objects){
      const u=o.material.uniforms
      if(o.layer==='bone'){
        u.brushCount.value=region?.points.length||0
        if(region){
          region.points.forEach((point,i)=>u.brush.value.set(point,4*i))
          u.bilateral.value=region.bilateral
          u.facing.value.fromArray(region.facing||[0,0,0])
        }
      }
      u.flowTime.value=flowTime
      o.span=heart?null:spans[k]
      u.reveal.value=+reveal
      u.localLight.value=isolated?1:opened?.49:0
        u.muted.value=emphasis.includes(o.layer)?.66:0
        if(comparison)u.split.value.set(0,comparison.left[o.layer]??-1,comparison.right[o.layer]??-1)
    }
  }
  // First write only the nearest skin depth over the already drawn anatomy.
  // This keeps overlapping areas of the same surface from adding opacity.
  prepareSkin(o,picking){
    if(o.depth)o.depth.visible=false
    const active=this.skinMix&&o.span
    o.material.uniforms.layerAlpha.value=active?this.skinMix.alpha:1
    o.material.transparent=!!active
    o.material.depthWrite=!active
    if(!active)return
    o.mesh.visible=!picking&&this.skinMix.alpha>0
    if(!o.mesh.visible)return
    if(!o.depth){
      const depth=new T.ShaderMaterial({
        uniforms:o.material.uniforms,vertexShader:vertex,side:T.DoubleSide,
        fragmentShader:'void main(){ gl_FragColor=vec4(0.); }',colorWrite:false
      })
      o.depth=new T.Mesh(o.mesh.geometry,depth)
      o.depth.name='skin-depth'
      o.depth.renderOrder=2
      o.depth.frustumCulled=false
      this.scene.add(o.depth)
      o.material.forceSinglePass=true
    }
    o.depth.visible=true
    o.depth.geometry=o.mesh.geometry
  }
  prepare(moving,picking,scale,width,plane) {
    this.heart?.prepare(plane,picking,scale,this.heartOptions)
    if(this.patch)this.patch.visible=!!this.site&&!picking
    if(plane&&!this.sections)this.sections=new Sections(this.scene,this.colors)
    this.sections?.update(this.objects,this.heartOptions?null:plane,moving,picking,scale)
    for(const o of this.objects.values()) {
      if(!o.mesh)continue
      o.mesh.visible=!!o.span
      if(o.depth)o.depth.visible=false
      if(!o.span)continue
      const g=moving&&o.coarse&&!this.site?o.coarse:o.detail||o.coarse
      if(o.mesh.geometry!==g)o.mesh.geometry=g
      if(o.mesh.name==='skin')this.prepareSkin(o,picking)
      const {ranges,first}=g.userData
      const a=ranges[o.span[0]-first],b=ranges[o.span[1]-first+1]
      g.setDrawRange(a,b-a)
      const u=o.material.uniforms
      if(plane)u.section.value.copy(plane)
      else u.section.value.set(0,0,0,1)
      u.preview.value=+moving
      u.identify.value=picking
      u.pxPerMM.value=scale
      u.split.value.x=this.comparison?this.comparison.control.clip*width:0
    }
  }
  dispose(){
    this.heart?.dispose()
    this.sections?.dispose()
    if(this.patch){
      this.scene.remove(this.patch)
      this.patch.geometry.dispose()
      this.patch.material.dispose()
    }
    for(const o of this.objects.values()){
      if(o.mesh)this.scene.remove(o.mesh)
      if(o.depth){this.scene.remove(o.depth);o.depth.material.dispose()}
      o.material.dispose()
      if(o.coarse!==o.detail)o.coarse?.dispose()
      o.detail?.dispose()
    }
    this.colors.dispose()
  }
}
