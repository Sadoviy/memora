import {Lesson} from './lesson.mjs'
import {routeButton as button} from './routes.mjs'
import {esc} from './icons.mjs'
import {profileTime} from './nerve-profile.mjs'

const bloodTypes=[['artery','Артерия'],['fork','Развилка'],['vein','Клапаны'],['vessel','Клетки'],['bed','Сеть'],['systemic','В тканях'],['alveolar','В лёгких']]
const nerveTypes=[['fascicle','Пучки'],['axon','Волокно'],['conduction','Сигнал'],['node','Мембрана'],['synapse','Синапс']]
const endings={
  touch:['Кожа пальца','Нажатие, удержание и вибрация. Три типа механорецепторов.'],
  pain:['Боль','Свободные нервные окончания и болевое раздражение.'],
  hair:['Волос','Смещение стержня и окончания у корня волоса.'],
  spindle:['Мышечное веретено','Изменение длины мышцы и ответ чувствительных волокон.'],
  tendon:['Орган Гольджи','Натяжение сухожилия и возбуждение волокна Ib.'],
  vision:['Сетчатка','Фоторецептор, биполярные и ганглиозные клетки.','vision','retina_nasal_inferior_l'],
  hearing:['Улитка','Движение стереоцилий и сигнал в волокне слухового нерва.','hearing','corti_r'],
  utricle:['Маточка','Смещение отолитовой мембраны при наклоне головы.','balance','utricle_l'],
  saccule:['Мешочек','Чувствительность к вертикальному ускорению.','balance','saccule_l'],
  crista:['Ампула','Смещение купулы при вращении головы.','balance','crista_r'],
  smell:['Обоняние','От ресничек обонятельной клетки к клубочку луковицы.','smell','olfactory_l'],
  taste_front:['Вкус · VII','Вкусовая почка передних двух третей языка. Путь через барабанную струну.','taste','taste_front_l'],
  taste_back:['Вкус · IX','Желобоватый сосочек и языкоглоточный нерв.','taste','taste_back_r'],
  taste_epiglottis:['Вкус · X','Вкусовая почка надгортанника и блуждающий нерв.','taste','taste_epiglottis_l']
}
function specialEnding(id=''){
  if(id.startsWith('retina_'))return 'vision'
  if(id.startsWith('corti_'))return 'hearing'
  if(id.startsWith('olfactory_'))return 'smell'
  const key=id.replace(/_[lr]$/,'')
  return Object.hasOwn(endings,key)&&endings[key][2]?key:null
}
const number=(v,n)=>v.toFixed(n).replace('.',',').replace('-','−')

export class Microscope extends Lesson{
  async open(scope){
    this.scope=scope
    const {mode,step,target}=scope
    this.blood=mode==='blood'
    const source=this.blood?import('./micro-blood.mjs'):import('./micro-nerve.mjs')
    const [library,data]=await Promise.all([
      source,source.then(lib=>this.blood?Promise.all([lib.forkData(this.handle.signal),lib.cellData(this.handle.signal),lib.bedData(this.handle.signal)]):lib.cableData(this.handle.signal)),
      this.cards('conduits',...(this.blood?['microcirculation','fork-terms','microvessel','bed-terms']:['nerve-micro','cable',...mode==='motor'?[]:['receptors','sense-receptors']])),this.style()
    ])
    if(this.disposed)return
    const nervous=new Set(['nerve_fascicle','epineurium','perineurium','endoneurium','pns_myelin','cns_myelin','ranvier_node','saltatory_conduction','action_potential_recovery','unmyelinated_c_fiber'])
    const vascular=new Set(['tunica_intima','tunica_media','tunica_adventitia','internal_elastic_lamina','elastic_artery','muscular_artery','arteriole','blood_capillary','postcapillary_venule','limb_vein','venous_valve','calf_muscle_pump'])
    for(const key of this.blood?nervous:vascular)delete this.terms[key]
    this.library=library
    this.data=data
    this.fiber=scope.slow?'bare':'myelin'
    this.venous=step.wall==='vein'||step.kind==='gain'
    this.setupLabels()
    this.show=true
    this.types=this.blood?bloodTypes:mode==='motor'?[...nerveTypes,['junction','Мышца']]:[['receptor','Рецептор'],...nerveTypes]
    this.special=specialEnding(scope.startId)
    this.ending=this.special||(target.modality==='pain'?'pain':/предплеч|плеч|голен|бедр|живот/iu.test(scope.source.ru)?'hair':'touch')
    const initial=this.blood?step.kind==='gain'?'alveolar':step.kind==='loss'?/мышц|мышеч/iu.test(step.ru)?'bed':'systemic':
      step.wall==='artery'&&/брюшная аорта|общая подвздошная/iu.test(step.ru)?'fork':
      step.wall==='artery'&&step.kind==='oxy'&&step.rad.some(r=>r>=700)?'artery':
      step.wall==='vein'&&/голен|подколен|икронож/iu.test(step.ru)?'vein':'vessel':
      mode==='impulse'&&scope.first&&(this.special||scope.source.key?.startsWith('Cutaneous endings'))?'receptor':
      target.exercises?.length&&step.to.startsWith('motor_muscle')?'junction':step.transfer==='relay'?'synapse':
        step.wall==='nerve'&&step.length>75?'fascicle':'axon'
    this.changeView(scope.kind||initial)
    if(scope.kind==='conduction'&&Number.isFinite(scope.age)){
      this.play(false)
      this.seek(this.relativeTime(profileTime(this.model.solution,scope.age)))
    }
  }
  changeView(view){
    this.$('routeDialog').close()
    const meter=['conduction','node'].includes(view)
    const keep=meter&&this.model?.solution&&view!==this.view
    const last=keep?{time:this.model.time,running:this.running}:null
    this.play(false)
    this.model?.dispose()
    this.stage.stop()
    this.view=view
    this.model=view==='fork'?new this.library.Fork(this.stage,this.data[0]):
      view==='receptor'?this.endingModel():
      view==='vessel'?new this.library.Vessel(this.stage,this.data[1][+this.venous],this.venous):
      view==='bed'?new this.library.Bed(this.stage,this.data[2],this.working):
      view==='conduction'?new this.library.Cable(this.stage,this.data,this.fiber,this.probe):
      view==='node'?new this.library.Membrane(this.stage,this.data,this.fiber,this.probe):
      this.library.model(view,this.stage,this.scope)
    if(this.model.liquid)this.model.style=this.display||0
    if(['axon','vessel','bed','vein','artery','fascicle','conduction','systemic','alveolar'].includes(view)){
      const pose=this.model.pose.bind(this.model)
      this.model.pose=close=>{
        const v=pose(close)
        this.vertical=this.stage.H-this.$('player').offsetHeight-56>this.stage.W*1.015
        this.model.root.rotation.y=this.vertical?-Math.PI/2:0
        if(!this.vertical)return v
        return {...v,w:v.h,h:v.w,az:-v.el,el:v.az,c:this.rotate(v.c)}
      }
    }else this.vertical=false
    const {title,chapters,seconds,context,plot}=this.model
    Object.assign(this,{title,chapters,seconds,context,plot})
    this.hue=this.blood?'oxy':'nerve'
    const controls=button('restore','back','К маршруту',true)+button('scope-tags','eye','Подписи',true,'aria-pressed="'+this.show+'"')+
      (this.model.liquid?button('scope-fluid','drop',['Объём','Струи','Клетки'][this.model.style],true):'')+
      (view==='vessel'?button('scope-vessel','route',this.venous?'Венула':'Артериола',true):'')+
      (view==='bed'?`<div class="scope-fiber" role="group" aria-label="Состояние мышцы">
        <button data-route="scope-work" data-value="rest" aria-pressed="${!this.working}">Покой</button>
        <button data-route="scope-work" data-value="active" aria-pressed="${!!this.working}">Работа</button></div>`:'')+
      (view==='receptor'?button('scope-endings','list',endings[this.ending][0],true):'')+
      (meter?`<div class="scope-fiber" role="group" aria-label="Модель волокна">
        <button data-route="scope-cable" data-value="myelin" aria-pressed="${!this.model.bare}">Миелин</button>
        <button data-route="scope-cable" data-value="bare" aria-pressed="${this.model.bare}">C-волокно</button></div>`+
        button('scope-meter','pulse','Датчики',true):'')+
      (this.model.toggle?button('scope-toggle','layers',this.model.toggle,true,'aria-pressed="true"'):'')
    const header=`<div class="motion-modes scope-modes">${this.types.map(([key,label])=>`<button data-route="scope-mode" data-value="${key}" aria-pressed="${key===view}">${label}</button>`).join('')}</div>
      <button class="scope-origin" data-route="restore"><small>Вернуться к этапу</small>${esc(this.scope.step.ru)}</button>`
    this.panel(header,controls)
    if(meter||view==='fork'||view==='vessel'||view==='bed')this.$('motionAmount').dataset.units='ms'
    if(view==='vessel'){
      const b=this.button('scope-vessel')
      b.title=this.venous?'Переключить на артериолу':'Переключить на венулу'
      b.setAttribute('aria-label',b.title)
    }
    if(last){
      this.play(false)
      this.seek(this.relativeTime(last.time))
      if(last.running)this.play(true)
    }
  }
  endingModel(){
    const [,,kind,example]=endings[this.ending]
    return kind?this.library.special(this.stage,kind,this.ending===this.special?this.scope.startId:example):
      this.library.receptor(this.stage,this.ending)
  }
  relativeTime(ms){
    let a=0,b=1
    for(let i=0;i<32;i++){
      const m=(a+b)/2
      if(this.model.clock(m)<ms)a=m
      else b=m
    }
    return (a+b)/2
  }
  formatTime(u){
    if(this.view==='bed')return number(u*this.model.period/1000,2)+' с'
    if(this.view==='fork')return Math.round(u*800)+' мс'
    if(this.view==='vessel')return number(u*this.model.data.period,1)+' мс'
    if(!this.model.solution)return super.formatTime(u)
    const t=this.model.clock(u)
    return number(t,t<1?3:t<100?2:0)+' мс'
  }
  chart(){
    if(!this.model.solution)return super.chart()
    const m=this.model,s=m.solution
    const threshold=this.y(s.threshold)
    return `<div class="meter-plot">
      <div class="meter-times">${m.delay} на 6,9 мм <b>${m.speed}</b></div>
      <div class="meter-buttons" role="group" aria-label="Датчики">${Array.from({length:7},(_,i)=>
        `<button data-route="scope-measure" data-value="${i}" aria-pressed="${i===m.probe}" aria-label="Датчик ${i+1}, ${number(i*1.15,2)} мм">${i+1}</button>`).join('')}</div>
      ${super.chart().replace('<path id="courseNeedle"',`<path d="M0 ${threshold}H200" fill="none" stroke="currentColor" opacity=".56" stroke-dasharray="3 2"/><path id="courseNeedle"`)}
      <div class="meter-info"><span>−40 мВ в ${number(s.arrival(m.mm),3)} мс</span><span>Переменный темп</span></div>
      <button data-route="scope-meter" class="meter-flux"><span>Na⁺ <b id="meterNa"></b></span><span>K⁺ <b id="meterK"></b></span>мкА/см²</button>
    </div>`
  }
  measure(i){
    this.$('routeDialog').close()
    const ms=this.model.time
    this.model.measure(i)
    this.probe=i
    this.plot=this.model.plot
    this.$('routeBody').querySelector('.meter-plot').outerHTML=this.chart()
    this.seek(this.relativeTime(ms))
    if(this.focused)this.fit(true)
    this.$('routeBody').querySelector('[data-route=scope-measure][aria-pressed=true]')?.focus({preventScroll:true})
  }
  meters(){
    const m=this.model,s=m.solution
    this.owner.dialog('Датчики на аксоне',`<div class="route-reading">
      <p>${esc(m.title)}. Время ${this.formatTime(this.time)}. Пересечение отметки −40 мВ от первого до седьмого датчика занимает ${m.delay}. Расчётная скорость ${m.speed}.</p>
      <p>Нажмите на строку, чтобы выбрать точку измерения. В разделе «Сигнал» можно нажать на само волокно. Время на шкале идёт с переменным ускорением.</p>
      ${Array.from({length:7},(_,i)=>{
        const x=i*1.15,q=s.sample(x,m.time)
        return `<button class="example" data-route="scope-measure" data-value="${i}" aria-pressed="${i===m.probe}">
          <span><b>№ ${i+1} · ${number(x,2)} мм · ${number(q.V,1)} мВ</b>
          <small>Na⁺ внутрь ${number(q.Na,1)}, K⁺ наружу ${number(q.K,1)} мкА/см²</small>
          <small>Отметка −40 мВ в ${number(s.arrival(x),3)} мс</small></span></button>`
      }).join('')}
      <p>${esc(m.context)}</p>
    </div>`)
  }
  rotate([x,y,z]){return [-z,y,x]}
  update(u){
    const last=this.model.valve
    this.model.update(u)
    this.caption=this.model.caption
    if(this.view==='fork')this.caption=number(this.model.rate(u,0),1)+' мл/с'
    if(this.model.solution){
      const {Na,K}=this.model.here
      this.$('meterNa').textContent=number(Na,Na<100?1:0)
      this.$('meterK').textContent=number(K,K<100?1:0)
    }
    if(this.focused&&this.model.follow&&!this.stage.flight&&!this.stage.dragging)this.stage.nav.c=this.model.pose(true).c
    if(this.focused&&this.view==='vein'&&last!==this.model.valve)this.fit(true)
  }
  frame(){
    if(!this.model)return
    const labels=this.show?this.model.labels.map(r=>({...r,point:this.vertical?this.rotate(r.point):r.point,title:r.title||this.terms[r.key].ru})):[]
    this.showLabels(labels,'term')
  }
  tap(x,y){
    const key=this.model?.pick(x,y)
    if(key?.startsWith('probe:'))return this.measure(Number(key.slice(6)))
    if(key&&this.terms[key])this.reading(key)
  }
  examples(){
    this.owner.dialog('Под микроскопом',`<div class="route-reading">${this.types.map(([id,text])=>`<button class="example" data-route="scope-mode" data-value="${id}">
        <span><b>${esc(text)}</b><small>${esc(this.library.overview[id])}</small></span></button>`).join('')}
      ${this.links()}</div>`)
  }
  links(){
    return button('restore','back','Вернуться к маршруту',true)+
      (this.view==='receptor'?button('scope-endings','list','Другие рецепторы',true):'')+
      (this.view==='alveolar'?button('breath','move','Дыхание и диафрагма',true):'')+
      (this.view==='junction'?button('fiber','move','К сокращению саркомера',true):'')+
      (this.scope.mode==='motor'&&this.scope.target.exercises?.length?button('contract','move','Движение мышцы',true):'')
  }
  action(action,b){
    if(action==='scope-mode')return this.changeView(b.dataset.value)
    if(action==='scope-endings'){
      return this.owner.dialog('Чувствительные окончания',`<div class="route-reading">
        <p>Примеры раздражителей и мест возникновения сигнала. Выбор препарата сохраняет текущий маршрут.</p>
        ${Object.entries(endings).map(([id,[label,note]])=>`<button class="example" data-route="scope-ending" data-value="${id}" aria-pressed="${this.ending===id}"><span><b>${esc(label)}</b><small>${esc(note)}</small></span></button>`).join('')}</div>`)
    }
    if(action==='scope-ending'&&Object.hasOwn(endings,b.dataset.value)){
      this.ending=b.dataset.value
      return this.changeView('receptor')
    }
    if(action==='scope-meter')return this.meters()
    if(action==='scope-measure')return this.measure(+b.dataset.value)
    if(action==='scope-cable'||action==='scope-vessel'||action==='scope-work'){
      if(b.getAttribute('aria-pressed')==='true')return
      const {time,running,focused}=this
      const hidden=this.model.alternate
      if(action==='scope-vessel')this.venous=!this.venous
      else if(action==='scope-work')this.working=b.dataset.value==='active'
      else this.fiber=b.dataset.value
      this.changeView(this.view)
      this.play(false)
      if(hidden&&this.model.toggle){
        this.model.alternate=true
        this.button('scope-toggle').setAttribute('aria-pressed','false')
      }
      this.seek(time)
      if(focused)this.fit(true,true)
      if(running)this.play(true)
      this.$('routeView').querySelector('[data-route="'+action+'"]:not([aria-pressed=false])')?.focus({preventScroll:true})
      return
    }
    if(action==='scope-fluid'){
      this.display=this.model.style=(this.model.style+1)%3
      const title=['Объём','Струи','Клетки'][this.display]
      b.querySelector('span').textContent=title
      b.title=title+' · сменить вид кровотока'
      b.setAttribute('aria-label',b.title)
      this.seek(this.time)
      return
    }
    if(action==='scope-tags'){
      this.show=!this.show
      b.setAttribute('aria-pressed',String(this.show))
      this.stage.request()
      return
    }
    if(action==='scope-toggle'){
      this.model.alternate=!this.model.alternate
      b.setAttribute('aria-pressed',String(!this.model.alternate))
      this.seek(this.time)
      return
    }
    if(action==='fiber'||action==='contract'){
      const muscle=this.owner.parts.get(this.scope.target.key)
      return this.owner.switchMode('motion',action==='fiber'?{lesson:'micro'}:muscle)
    }
    return super.action(action,b)
  }
}
