import * as T from './three.mjs'
import {Lesson} from './lesson.mjs'
import {Exercise} from './exercise.mjs'
import {createRig,expansion,volume} from './breath-rig.mjs'
import {BreathStream} from './breath-stream.mjs'
import {routeButton as button} from './routes.mjs'
import {asset,esc} from './icons.mjs'
import {sourceMarkup} from './plates.mjs'

const views=[
  ['lungs','Лёгкие','Пять долей, купола диафрагмы и движение воздуха.'],
  ['chest','Рёбра','Грудная клетка, поворот рёбер и межрёберные мышцы.'],
  ['bronchi','Бронхи','От трахеи к сегментарным бронхам.'],
  ['nerves','Нервы','Сигнал к диафрагме и наружным межрёберным мышцам.']
]
const stages=[
  [0,'Начало вдоха','По диафрагмальным нервам из сегментов C3–C5 поступают двигательные импульсы. Мышечные волокна диафрагмы начинают сокращаться.',['quiet_inspiration','diaphragm','external_intercostals']],
  [.091,'Сокращение диафрагмы','Купола уплощаются и опускаются, рёбра приподнимаются. Объём грудной полости растёт.',['diaphragm_central_tendon','diaphragm_right_dome','diaphragm_left_dome','rib_cage','costovertebral_joints']],
  [.215,'Воздух поступает в лёгкие','Лёгкие следуют за движением грудной стенки. Воздух идёт по трахее и бронхам в сторону альвеол.',['pleural_cavity','conducting_zone','pulmonary_acinus','pulmonary_alveolus']],
  [.389,'Конец вдоха','Поток замедляется и на мгновение останавливается. Объём лёгких достигает максимума в этом цикле.',['end_inspiration','tidal_volume']],
  [.425,'Спокойный выдох','Мышцы вдоха расслабляются. Благодаря упругости тканей купола поднимаются, воздух движется от лёгких к трахее.',['quiet_expiration','internal_intercostals','interosseous_intercostals']],
  [.861,'Завершение выдоха','Поток ослабевает. К моменту следующего вдоха в лёгких всё ещё остаётся воздух.',['end_expiration','pulmonary_ventilation','anatomical_dead_space']]
]

// Interpolate endpoint normals on the GPU. The CPU keeps explicit positions
// for picking, annotations, and the same motion in the native scene.
function shade(model){
  const u={value:0}
  model.rig(1,model.out)
  for(const node of model.root.children){
    const g=node.geometry,first=g.attributes.normal
    g.setAttribute('normal',first.clone())
    g.computeVertexNormals()
    g.setAttribute('endNormal',g.attributes.normal)
    g.setAttribute('normal',first)
    node.material.defines.RESPIRATION=1
    node.material.uniforms.expansion=u
    node.userData.updateNormals=()=>{u.value=model.t}
    node.material.needsUpdate=true
  }
  model.update(0)
}

export class Breathing extends Lesson{
  async open(part){
    this.breathing=true
    const load=async path=>{
      const response=await fetch(asset(path),{signal:this.handle.signal})
      if(!response.ok)throw Error('Не удалось открыть данные дыхания')
      return path.endsWith('.json')?response.json():response.arrayBuffer()
    }
    const [ex,raw]=await Promise.all([load('respire.json'),load('breathing-pose.bin'),this.cards('breathing'),this.style()])
    if(this.disposed)return
    this.exercise=ex
    this.setupLabels()
    await this.stage.assets.load([...new Set(ex.parts.map(id=>this.info.get(id).layer))],false)
    if(this.disposed)return
    this.title='Спокойное дыхание'
    this.hue='nerve'
    this.chapters=stages
    this.seconds=5
    this.context='Один учебный цикл длится 5 с. График показывает изменение объёма пяти долей при движении поверхностей модели. Цветные линии передают направление воздуха вдоль бронхов и возбуждение двигательных волокон. В режиме «Нервы» показаны примеры для C4 и VIII межреберья с условным замедлением. Разряды объединены в группы. Непрерывное движение воздуха в альвеолах здесь не рассчитывается.'
    this.plot={name:'Прирост объёма',unit:'мл',lo:0,hi:Math.ceil(volume(ex.volume,.4)/10)*10,path:u=>volume(ex.volume,u)}
    ex.offsets=new Int16Array(raw)
    const g=ex.groups
    ex.colors={}
    for(const [i,id] of g.lungs.entries())ex.colors[id]=['c17b75','c17b75','d8907e','e4a494','e4a494'][i]
    for(const id of g.bronchi)ex.colors[id]='d9bc9c'
    for(const id of g.nerves)ex.colors[id]='f8cf78'
    for(const id of g.wall)ex.colors[id]='9f5048'
    this.model=new Exercise(this.a,ex,createRig)
    shade(this.model)
    this.stream=new BreathStream(this.stage,ex)
    this.show=true
    this.moving=true
    this.selected=ex.parts.includes(part?.id)?part.id:null
    this.view=g.bronchi.includes(this.selected)?'bronchi':g.nerves.includes(this.selected)||g.wall.slice(0,2).includes(this.selected)?'nerves':
      g.wall.includes(this.selected)?'chest':'lungs'
    const tab=(key,title)=>button(key,'',title,true,`aria-pressed="${key==='breath'}"`)
    const header=`<div class="motion-modes">${tab('single','Мышца')}${tab('joint','Суставы')}${tab('breath','Дыхание')}${tab('micro','Саркомер')}</div>
      <div class="motion-modes scope-modes">${views.map(([key,title])=>button('breath-view','',title,true,`data-value="${key}" aria-pressed="${key===this.view}"`)).join('')}</div>`
    const controls=button('breath-tags','eye','Подписи',true,'aria-pressed="true"')+
      button('breath-stream','pulse','Направление',true,'aria-pressed="true"')+
      button('alveoli','scope','Газообмен',true)
    this.styleParts()
    this.panel(header,controls)
  }
  styleParts(){
    const m=this.model,g=this.exercise.groups,v=this.view
    const include=new Set([...g.diaphragm,
      ...v==='lungs'?[...g.lungs,...g.bronchi]:v==='bronchi'?[...g.bronchi]:
        v==='chest'?[...g.ribs,...g.cartilage,...g.spine,...g.wall]:
        [...g.nerves,...g.ribs,...g.cartilage,...g.spine,...g.wall.slice(0,2)]])
    if(!include.has(this.selected))this.selected=null
    m.style(this.selected,false,true,include)
    for(const node of m.root.children){
      const ids=this.exercise.parts.filter(id=>this.info.get(id).layer===node.name)
      node.visible=ids.some(id=>include.has(id))
      const ghost=v==='nerves'&&['bone','cartilage'].includes(node.name)
      const mat=node.material
      mat.uniforms.layerAlpha.value=ghost?.22:1
      mat.uniforms.localLight.value=v==='chest'?.74:.93
      mat.transparent=ghost
      mat.depthWrite=!ghost
      mat.side=ghost?T.FrontSide:T.DoubleSide
      mat.forceSinglePass=true
      mat.needsUpdate=true
    }
    this.exercise.focus=v==='bronchi'?g.bronchi:v==='nerves'?g.nerves:v==='lungs'?[...g.diaphragm,...g.lungs,...g.bronchi]:g.ribs
    this.exercise.view=v==='chest'?[-28,8]:v==='nerves'?[8,12]:v==='bronchi'?[1,1]:[-12,6]
  }
  formatTime(u){return (5*u).toFixed(2).replace('.',',')+' с'}
  update(u){
    const t=expansion(u)
    this.model.update(t)
    const v=this.view
    this.stream.update(u,t,this.moving&&['lungs','bronchi'].includes(v),this.moving&&['nerves','chest'].includes(v))
    this.caption=(u<.4?'Вдох':'Выдох')+' · '+Math.round(volume(this.exercise.volume,u))+' мл'
  }
  frame(){
    if(!this.model)return
    const g=this.exercise.groups,labels=[]
    const ids=this.selected?[this.selected]:
      this.view==='chest'?[1096,1095,53]:this.view==='nerves'?[3599,3600,1062,3523]:
      this.view==='bronchi'?[g.bronchi.at(-1),1615,1625,1062]:
      [1062,1725,1724,1723,1721]
    if(this.show)for(const id of ids){
      const point=this.model.anchor(id)
      if(!point)continue
      const title=this.info.get(id).ru
      labels.push({key:id,title,point,side:point[0]<0?-1:1})
    }
    this.showLabels(labels,'breath-part')
  }
  tap(x,y){
    const id=this.model?.selectAt(x,y)
    if(id)this.inspect(id)
  }
  inspect(id){
    if(!this.exercise.parts.includes(id))return
    const p=this.info.get(id)
    this.selected=id
    const muscle=this.owner.muscleFor(p)
    if(muscle)this.owner.muscle=muscle
    this.styleParts()
    this.owner.dialog(p.ru,`<div class="route-reading"><span lang="la">${esc(p.la)}</span>
      <p>${esc(p.note||p.group)}</p><div class="source">${sourceMarkup(p.ref||'')}</div>
      ${button('breath-focus','aim','Приблизить',true)}
      ${muscle?button('single','play','Посмотреть сокращение',true):''}
      ${button('record','book','В атлас',true,`data-value="${id}"`)}
      ${p.routes?.motor?button('command','pulse','Двигательный путь',true,`data-value="${id}"`):''}
      ${this.links()}</div>`)
  }
  links(){
    return button('command','pulse','Импульс к диафрагме',true,'data-value="1062"')+
      button('alveoli','scope','Обмен O₂ и CO₂',true)
  }
  examples(){
    this.owner.dialog('Дыхание',`<div class="route-reading">
      ${views.map(([id,text,note])=>`<button class="example" data-route="breath-view" data-value="${id}">
        <span><b>${esc(text)}</b><small>${esc(note)}</small></span></button>`).join('')}
      ${this.links()}${button('joint','move','Другие движения',true)}</div>`)
  }
  action(action,b){
    const value=b?.dataset.value
    if(action==='breath')return
    if(action==='single')return this.owner.switchMode('motion',this.owner.muscle||this.owner.muscleFor(this.info.get(this.selected))||this.info.get(1062))
    if(action==='joint'||action==='micro')return this.owner.switchMode('motion',action==='micro'?{lesson:'micro'}:null)
    if(action==='breath-view'){
      this.$('routeDialog').close()
      this.view=value
      this.selected=null
      this.styleParts()
      for(const row of this.$('routeBody').querySelectorAll('[data-route=breath-view]'))row.setAttribute('aria-pressed',String(row.dataset.value===value))
      this.seek(this.time)
      return this.fit()
    }
    if(action==='breath-part')return this.inspect(+value)
    if(action==='breath-focus'){
      this.$('routeDialog').close()
      return this.fit(true)
    }
    if(action==='breath-tags'||action==='breath-stream'){
      const key=action==='breath-tags'?'show':'moving'
      this[key]=!this[key]
      b.setAttribute('aria-pressed',String(this[key]))
      return this.seek(this.time)
    }
    return super.action(action,b)
  }
  dispose(){
    this.stream?.dispose()
    super.dispose()
  }
}
