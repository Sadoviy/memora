import {Specimen} from './receptor-geometry.mjs'
import {vision} from './fine-retina.mjs'
import {hearing,balance} from './fine-ear.mjs'
import {smell,taste} from './fine-chemo.mjs'

const models={vision,hearing,balance,smell,taste}
const turn=([x,y,z])=>[-z,y,x]

class SensoryField extends Specimen{
  constructor(stage,kind,start){
    super(stage,s=>models[kind](s,start),kind==='hearing','Окружение')
    this.fixedVertical=kind==='balance'&&start.startsWith('saccule_')
    if(this.fixedVertical){
      this.vertical=true
      this.content.rotation.y=-Math.PI/2
      this.anchors()
    }
  }
  pose(close=false){
    if(!this.fixedVertical)return super.pose(close)
    const v=close?this.detail:this.full
    return {...v,w:v.h,h:v.w,az:-v.el,el:v.az,c:turn(close?this.center:v.c)}
  }
}
export function special(stage,kind='vision',startId=''){
  if(!Object.hasOwn(models,kind))throw new RangeError('Неизвестный анализатор')
  return new SensoryField(stage,kind,String(startId||''))
}
