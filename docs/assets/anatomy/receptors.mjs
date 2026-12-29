import {Specimen} from './receptor-geometry.mjs'
import {touch,pain,hair} from './receptor-skin.mjs'
import {spindle,tendon} from './receptor-muscle.mjs'

const models={touch,pain,hair,spindle,tendon}
export function receptor(stage,kind='touch'){
  if(!Object.hasOwn(models,kind))throw new RangeError('Неизвестный вид рецептора')
  const long=kind==='spindle'||kind==='tendon'
  return new Specimen(stage,models[kind],long,long?'Окружение':'Ткани')
}
