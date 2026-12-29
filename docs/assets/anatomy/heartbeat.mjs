import {Motion} from './motion.mjs'
import {Exercise} from './exercise.mjs'
import {apertures} from './cycle.mjs'
import {assembleHeart,connectHeart,createHeartRig,heartData} from './cardiac.mjs'
import {Conduction} from './conduction.mjs'
import {BeatChart,beatChart,electricalStage} from './cardiogram.mjs'
import {CardiacFlow,fluidData} from './cardiac-flow.mjs'
import {heartKernel} from './heart-kernel.mjs'
import {routeButton as button,papillary} from './routes.mjs'
import {asset,esc,icon} from './icons.mjs'
import {movable,clamp} from './stage.mjs'
import {sourceMarkup} from './plates.mjs'

const modes=[['outside','Снаружи'],['section','Срез'],['fluid','Поток'],['valves','Клапаны']]
const lightNames=['Мягкий свет','Контровой','Рассеянный']
const valveViews=[[-133,28],[-130,16],[-146,62],[-9,70]]
// Ventricular views scored for visibility over the beat. The ordinary
// leaflet views look from the atrial side and can hide the chosen muscle.
const papillaryViews={
  3879:[-60,-36,48.17,-21.34,1273.52,96.76,66.33],
  1702:[120,12,48.05,-21.41,1272.21,96.76,70.05],
  1699:[-24,-24,17.4,-46.81,1268.79,96.39,72.88],
  1703:[-96,-60,18.33,-47.76,1276,71.17,96.25],
  1715:[132,-24,19.32,-46.35,1275.78,94.89,76.83]
}
const explainGroups=[
  ['Предсердия',0,14],['Желудочки',14,24],['Клапаны',24,34],['Наружный слой и сосуды',34,43],
  ['Проводящая система',43,54],['Электрокардиограмма',54,59]]
const speeds=[['¹⁄₁₆×',1/16],['⅛×',1/8],['¼×',1/4],['½×',1/2],['1×',1]]
const valveNames=['Митральный','Трёхстворчатый','Аортальный','Лёгочного ствола']
const valveKeys=['mitral','tricuspid','aortic','pulmonary']
const flowLooks=[['mix','Объём'],['lines','Линии'],['cells','Клетки']]
const halfNames=['Обе','Правая','Левая']
const flowEvents=[
  ['Приток из вен',268,'fluid',0],['Наполнение желудочков',530,'section',0],
  ['Трёхстворчатый клапан',515,'valves',1],['Митральный клапан',550,'valves',2],
  ['Дополнение кровью из предсердий',45,'section',0],['Клапаны закрыты',120,'valves',0],
  ['Выброс в лёгочный ствол',208,'fluid',1],['Выброс в аорту',225,'fluid',2],
  ['Кровоснабжение миокарда',430,'outside',0]]
const boxOf=parts=>[0,1,2].map(i=>Math.min(...parts.map(p=>p.box[i]))).concat([3,4,5].map(i=>Math.max(...parts.map(p=>p.box[i]))))
const isChamber=p=>/^(Left|Right) (ventricle|atrium)$/.test(p.key)

// All four chambers and their valves share the same deformation field in
// millimetres. Rotate a live clipping plane through the wall, or study just
// the valve apparatus, with exactly the same clock in every view.
export class Heartbeat extends Motion{
  async open(part){
    const read=async file=>{
      const request=await fetch(asset(file),{signal:this.handle.signal})
      if(!request.ok)throw Error('Не удалось прочитать '+file)
      return request.json()
    }
    const [e,data,lesson,fluid]=await Promise.all([read('cycle.json'),heartData(this.stage),read('heart-detail.json'),fluidData(this.stage)])
    this.exercise=e
    this.lesson=lesson
    this.aperture=new Float32Array(4)
    this.electric=false
    this.labelled=true
    this.bloodOn=true
    this.flowStyle='mix'
    this.flowSide=0
    if(this.disposed)return
    connectHeart(e,data)
    this.setupLabels()
    this.index=-1
    this.time=0
    this.rate=1
    this.depth=e.section?.ratio??.46
    this.selected=e.parts.includes(part?.id)?part.id:null
    const parts=e.parts.map(id=>this.info.get(id))
    const chambers=parts.filter(isChamber)
    this.sectionBox=boxOf(chambers)
    this.chambers=chambers.filter(p=>p.key.endsWith('ventricle')).map(p=>p.id)
    this.walls=new Set(parts.filter(p=>p.family==='heart').map(p=>p.id))
    this.valves=new Set(parts.filter(p=>p.family==='heart'&&!isChamber(p)).map(p=>p.id))
    this.leaflets=valveNames.map((name,i)=>e.rig.leaves.filter(l=>l.valve===i).map(l=>e.parts[l.index]))
    e.focus=parts.map(p=>p.id)
    e.detail=[...this.valves]
    e.agonists=[];e.antagonists=[]
    e.colors={}
    for(const p of parts){
      if(/pulmonary vein/i.test(p.key))e.colors[p.id]='dc6152'
      if(/pulmonary trunk/i.test(p.key))e.colors[p.id]='557fc6'
    }
    const [kernel]=await Promise.all([heartKernel(data,this.handle.signal),this.style()])
    if(this.disposed)return
    this.model=new Exercise(this.a,e,(ex,src)=>createHeartRig(ex,src,kernel),(_,src,out,c)=>assembleHeart(data,src,out,c,kernel))
    this.lighting=this.model.root.children[0].material.uniforms
    this.lighting.studio.value=this.a.heartLight||0
    this.lighting.turn.value=this.a.lightAngle||0
    this.flow=new CardiacFlow(this.stage,fluid,this.lighting,e)
    this.render()
    this.seek(0)
    this.setView(this.selected?this.valves.has(this.selected)?'valves':'outside':'section',true)
    if(movable()&&(!part||papillary(part)))this.play(true)
  }
  phases(){
    return this.exercise.phases.map((p,i)=>`<button class="path-step" data-route="phase" data-kind="oxy" data-value="${i}" aria-current="${i===this.index?'step':'false'}">
      <i>${i+1}</i><span>${esc(p.ru)}<small>${p.startMs}–${p.endMs} мс</small></span></button>`).join('')
  }
  render(){
    const $=this.$,e=this.exercise
    $('routeView').hidden=false
    $('routeView').innerHTML=button('heart-blood','drop','Кровоток',true,'aria-pressed="true"')+
      button('flow-menu','adjust','Настроить кровоток',false,'aria-controls="flowChoice" aria-expanded="false"')+
      button('electric','pulse','Проводимость',true,'aria-pressed="false"')+
      button('studio','studio','Свет',true,'aria-expanded="false" aria-controls="studioChoice"')+
      button('heart-labels','eye','Подписи',false,'aria-pressed="true"')+
      `<div id="flowChoice" hidden>
        <b>Половина сердца</b>
        <div>${halfNames.map((name,i)=>button('flow-side','',name,true,`data-value="${i}"`)).join('')}</div>
        <b>Как показать поток</b>
        <div>${flowLooks.map(([id,name])=>button('flow-style','',name,true,`data-value="${id}"`)).join('')}</div>
        ${button('read-flow','book','Как движется кровь',true)}
      </div>
      <div id="studioChoice" hidden>
        <div>${lightNames.map((name,i)=>button('set-light','',name,true,`data-value="${i}"`)).join('')}</div>
        <label>Направление<input type="range" min="-180" max="180" value="${Math.round(this.lighting.turn.value*180/Math.PI)}" aria-label="Направление света в градусах"></label>
      </div>`
    $('studioChoice').querySelector('input').addEventListener('input',ev=>{
      this.lighting.turn.value=this.a.lightAngle=ev.target.valueAsNumber*Math.PI/180
      this.stage.request()
    },{signal:this.handle.signal})
    this.setLight(this.lighting.studio.value)
    this.flowControls()
    $('routeBody').innerHTML=`<div class="motion-modes">${modes.map(([id,label])=>button(id,'',label,true)).join('')}</div>
      <label id="cardiacPlane">Глубина среза<input type="range" min="5" max="95" step="1" value="${Math.round(this.depth*100)}" aria-label="Глубина среза сердца"></label>
      <div id="valveState">${valveNames.map((name,i)=>`<button data-route="valve" data-value="${i}">${name}<span></span><i></i></button>`).join('')}</div>
      ${beatChart}
      <div class="stage-head"><b>Один удар</b><span>${e.rateBpm} уд/мин</span></div>
      <div id="routeSteps">${this.phases()}</div>
      <div class="route-foot">${button('detail','book','Фаза',true)}${button('heart-atlas','layers','Строение',true)}</div>`
    $('cardiacPlane').querySelector('input').addEventListener('input',ev=>{
      this.depth=ev.target.valueAsNumber/100
      if(this.stage.section){
        this.stage.section.ratio=this.depth
        this.stage.request()
      }
    },{signal:this.handle.signal})
    $('player').innerHTML=`<div class="phase">
      <button data-route="detail" class="phase-caption" title="Открыть пояснение">
        <small><i></i><span id="phaseNumber"></span><span id="phaseKind"></span></small>
        <b id="phaseTitle"></b><span id="phaseNote"></span>
      </button>
      <div class="phase-tools">
        ${button('all-steps','list','Фазы сердечного цикла')}
        ${button('focus','aim','Приблизить',false,'aria-pressed="false"')}
        ${button('detail','details','Описание и источники')}
      </div>
    </div>
    <label class="route-progress"><span id="trailElapsed"></span>
      <input id="motionAmount" type="range" min="0" max="100" step="any" aria-label="Время от начала сердечного цикла">
      <span>${e.cycleMs} мс</span></label>
    <div class="transport">
      ${button('repeat','loop','Повторять',false,'aria-pressed="true"')}
      <div>${button('prev','prev','Предыдущая фаза')}${button('play','play','Начать')}${button('next','skip','Следующая фаза')}</div>
      ${button('speed','','Скорость относительно обычного ритма',true)}
    </div>`
    $('player').dataset.kind='oxy'
    $('player').hidden=false
    this.chart=new BeatChart(this,this.lesson.timeline)
    this.rateLabel()
    this.play(false)
  }
  rateLabel(){
    const b=this.button('speed'),[label,scale]=speeds[this.rate]
    b.textContent=label
    b.title=scale===1?'Обычная скорость':'Замедлено в '+Math.round(1/scale)+' раз'
    b.setAttribute('aria-label','Скорость. '+b.title)
  }
  setView(mode,immediate=false){
    this.view=mode
    this.menu(false)
    this.studio(false)
    if((mode==='valves'||mode==='fluid')&&this.electric)this.setSignal(false)
    if(mode==='fluid')this.bloodOn=true
    this.$('atlas').dataset.heartView=mode
    for(const [id] of modes)this.button(id).setAttribute('aria-pressed',String(mode===id))
    this.$('cardiacPlane').hidden=mode!=='section'
    this.stage.section=mode==='section'?{box:this.sectionBox,ratio:this.depth}:null
    if(!immediate)this.selected=null
    this.updateSelection()
    this.stage.layout(true)
    this.fit(false,immediate)
  }
  updateSelection(){
    this.labelIds=this.view==='outside'?this.chambers:[]
    const selected=this.info.get(this.selected)
    const v=papillary(selected)?(selected.key.endsWith('left ventricle')?0:1):this.leaflets.findIndex(group=>group.includes(this.selected))
    let visible=this.view==='valves'?this.valves:this.view==='section'?this.walls:null
    if(this.view==='valves'&&v>=0){
      visible=new Set(this.leaflets[v])
      for(const id of this.valves){
        const k=this.info.get(id).key
        if(k.includes('papillary')&&k.endsWith(v===0?'left ventricle':v===1?'right ventricle':'---'))visible.add(id)
      }
    }
    this.model.style(this.selected,false,true,visible)
    this.lighting.valves.value=+(this.view==='valves')
    this.lighting.transmit.value=+(this.view==='fluid')
    this.lighting.highlightValve.value=v
    for(const [i,b] of [...this.$('valveState').children].entries())b.setAttribute('aria-pressed',String(i===v))
    this.updateFlow()
    this.$('phaseNote').textContent=this.info.get(this.selected)?.ru||this.exercise.phases[this.index]?.note||''
    this.tags.replaceChildren()
  }
  fit(close=false,immediate=false){
    if(!this.model)return
    this.focused=close
    const b=this.button('focus')
    b.setAttribute('aria-pressed',String(close))
    b.title=close?'Общий вид':'Приблизить'
    b.setAttribute('aria-label',b.title)
    const v=this.lighting.highlightValve.value
    const specimen=this.view==='valves'&&papillaryViews[this.selected]
    const view=this.view==='valves'?(specimen||valveViews[v]||[-131,39]):this.view==='outside'?[21,12]:this.view==='fluid'?[31,24]:[40.3,62.4]
    const pose=this.model.pose(close||this.view==='valves',false,view)
    if(this.view==='section'&&!close)Object.assign(pose,{c:[23,-23,1285],w:161,h:153,zoom:1})
    if(specimen){
      if(!close)Object.assign(pose,{c:specimen.slice(2,5),w:specimen[5],h:specimen[6]})
    }else if(this.view==='valves'&&v>=0){
      const bounds=boxOf(this.leaflets[v].map(id=>({box:this.model.partBoxes.get(id)})))
      pose.c=bounds.slice(0,3).map((lo,i)=>(lo+bounds[i+3])*.5)
      pose.w=pose.h=(v<2?60:43)*(close?1:1.31)
    }else if(close&&!this.selected&&this.view==='valves')pose.zoom=1.30
    this.stage.go(pose,immediate)
  }
  seek(time){
    if(!this.model)return
    const $=this.$,e=this.exercise,old=this.index
    this.time=clamp(time,0,1)
    const ms=Math.round(e.cycleMs*this.time)
    this.lighting.ms.value=ms
    this.index=e.phases.findLastIndex(p=>p.start<=this.time)
    this.model.update(this.time)
    this.flow.update(this.time)
    this.chart.update(ms)
    this.network?.update(ms)
    apertures(ms,this.aperture)
    for(let i=0;i<4;i++){
      const b=$('valveState').children[i],open=this.aperture[i]>.022
      const span=b.querySelector('span')
      if(b.dataset.open!==String(open)){
        b.dataset.open=open
        span.textContent=open?'открыт':'закрыт'
      }
      b.style.setProperty('--opening',this.aperture[i].toFixed(3))
    }
    $('motionAmount').value=this.time*100
    $('trailElapsed').textContent=ms+' мс'
    const p=e.phases[this.index]
    $('motionAmount').setAttribute('aria-valuetext',p.ru+' · '+ms+' мс')
    if(this.index===old)return
    const list=$('routeSteps'),row=list.children[this.index]
    list.children[old]?.setAttribute('aria-current','false')
    row.setAttribute('aria-current','step')
    if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop-Math.max(0,list.clientHeight-row.offsetHeight)*.4
    $('phaseNumber').textContent='Фаза '+(this.index+1)+' из '+e.phases.length
    $('phaseKind').textContent=p.startMs+'–'+p.endMs+' мс'
    $('phaseTitle').textContent=p.ru
    $('phaseNote').textContent=this.info.get(this.selected)?.ru||p.note
    if(!this.running||this.rate<3)$('speech').textContent=p.ru
  }
  play(value){
    this.running=!!value
    cancelAnimationFrame(this.raf)
    const b=this.button('play')
    if(!this.model||!b)return
    b.innerHTML=icon(value?'pause':'play',22)
    b.title=value?'Пауза':'Воспроизвести'
    b.setAttribute('aria-label',b.title)
    if(!value)return
    if(this.time>=1)this.seek(0)
    let last
    const tick=now=>{
      if(!this.running||this.disposed)return
      const dt=last?Math.min(now-last,160):0
      last=now
      if(!this.stage.dragging&&!this.stage.flight&&!document.hidden){
        const t=this.time+dt*speeds[this.rate][1]/this.exercise.cycleMs
        if(!this.repeat&&t>=1){this.seek(1);return this.play(false)}
        this.seek(t%1)
      }
      this.raf=requestAnimationFrame(tick)
    }
    this.raf=requestAnimationFrame(tick)
  }
  setLight(i){
    this.lighting.studio.value=this.a.heartLight=i
    this.$('atlas').dataset.light=i
    for(const b of this.$('studioChoice').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.value===i))
    this.stage.request()
  }
  studio(visible){
    if(visible)this.menu(false)
    this.$('studioChoice').hidden=!visible
    this.button('studio').setAttribute('aria-expanded',String(visible))
  }
  menu(visible){
    if(visible)this.studio(false)
    this.$('flowChoice').hidden=!visible
    this.button('flow-menu').setAttribute('aria-expanded',String(visible))
  }
  flowControls(){
    for(const b of this.$('flowChoice').querySelectorAll('[data-value]')){
      const current=b.dataset.route==='flow-side'?this.flowSide:this.flowStyle
      b.setAttribute('aria-pressed',String(b.dataset.value===String(current)))
    }
    this.button('flow-menu').dataset.side=this.flowSide
  }
  updateFlow(){
    this.flow.obj.visible=this.bloodOn&&!this.electric
    this.flow.select(this.view,this.lighting.highlightValve.value,this.flowSide,this.flowStyle)
    this.button('heart-blood').setAttribute('aria-pressed',String(this.flow.obj.visible))
    this.flow.update(this.time)
    this.stage.request()
  }
  async setSignal(enable){
    const b=this.button('electric')
    if(enable&&!this.network){
      b.disabled=true
      try{
        const res=await fetch(asset('activation.json'),{signal:this.handle.signal})
        if(!res.ok)throw Error('Проводящая система недоступна')
        const data=await res.json()
        if(this.disposed)return
        this.network=new Conduction(this.stage,this.exercise,data)
      }catch(err){
        if(!this.disposed)this.owner.dialog('Проводящая система','<div class="route-reading">Не удалось загрузить сеть. Повтори попытку.</div>')
        return
      }finally{b.disabled=false}
    }
    if(enable&&['valves','fluid'].includes(this.view))this.setView('section')
    this.electric=enable
    this.lighting.electric.value=+enable
    this.$('atlas').toggleAttribute('data-excitation',enable)
    this.network.group.visible=enable
    b.setAttribute('aria-pressed',String(enable))
    if(enable){
      this.chart.display(false)
      this.selected=null
      this.updateSelection()
      if(!this.running)this.seek(.925)
      this.network.update(this.time*800)
    }
    this.tags.replaceChildren()
    this.stage.layout(true)
    this.updateFlow()
  }
  frame(){
    if(!this.model||!this.labelled)return
    if(!this.electric)return super.frame()
    this.showLabels(this.network.labels(this.a.phone||this.a.short),'heart-term')
  }
  tap(x,y){
    if(!this.$('studioChoice')?.hidden)return this.studio(false)
    if(!this.$('flowChoice')?.hidden)return this.menu(false)
    const key=this.electric&&this.network.hit(x,y)
    if(key)return this.term(key)
    if(this.view==='valves'&&this.selected){
      const id=this.model.selectAt(x,y)
      if(!id){this.setView('valves');return}
      const p=this.info.get(id)
      if(p.key.includes('papillary'))return this.term(p.key.endsWith('left ventricle')?'lv_papillary':'rv_papillary')
    }
    super.tap(x,y)
  }
  term(key){
    const p=this.lesson.cards[key]
    if(!p)return
    const e=this.network?.net.paths.find(q=>q.group===key)
    this.owner.dialog(p.ru,`<div class="route-reading"><i lang="la">${esc(p.la)}</i><p>${esc(p.note)}</p><div class="source">${sourceMarkup(p.ref)}</div>
      ${e?button('beat-moment','pulse','Показать момент возбуждения',true,`data-value="${e.times[0]}"`):''}
      ${button('heart-atlas','layers','Все структуры',true)}</div>`)
  }
  reference(){
    const keys=Object.keys(this.lesson.cards)
    this.owner.dialog('Строение и работа сердца',`<div class="route-reading">${explainGroups.map(([title,a,b])=>
      `<details class="heart-chapter"><summary>${title}</summary>${keys.slice(a,b).map(key=>{
        const card=this.lesson.cards[key]
        return `<button class="example" data-route="heart-term" data-value="${key}"><span><b>${esc(card.ru)}</b><small lang="la">${esc(card.la)}</small></span>${icon('next',16)}</button>`
      }).join('')}</details>`).join('')}</div>`)
  }
  readFlow(){
    this.owner.dialog('Как движется кровь',`<div class="route-reading">
      <div class="oxygen-key"><span>Меньше кислорода</span><span>Больше кислорода</span></div>
      <p>Правая половина сердца направляет кровь в лёгкие. Левая получает её из лёгких и выталкивает в аорту. Синий и красный цвета условны. Эритроциты увеличены для наглядности.</p>
      <p>В режиме «Поток» видны все камеры и сосуды сквозь стенки. Поверните сердце или включите одну половину, чтобы различить перекрывающиеся струи.</p>
      <h3>Посмотреть момент</h3>
      ${flowEvents.map(([title,t,view,side],i)=>`<button class="example" data-route="flow-event" data-value="${i}"><span><b>${title}</b><small>${t} мс · ${modes.find(q=>q[0]===view)[1]}${side?' · '+halfNames[side].toLowerCase()+' половина':''}</small></span>${icon('next',16)}</button>`).join('')}
      <h3>Движение в эту фазу</h3>
      ${Object.values(this.lesson.flow||{}).filter(c=>c.phaseIds.includes(this.exercise.phases[this.index].id)).map(c=>
        `<details class="heart-chapter"><summary>${esc(c.ru)}</summary><p>${esc(c.note)}</p><div class="source">${sourceMarkup(c.ref)}</div></details>`).join('')}
      <h3>Как построена анимация</h3>
      <p>Внутри камер рассчитано движение жидкости по сетке, которая деформируется вместе со стенками. Для клапанов заданы фазы открытия и профили потока. В сосудах использованы траектории вдоль их просвета. На поверхности сердца подсветка показывает направление венечного кровотока.</p>
      <p>След постепенно исчезает у границы тканей. Его длина зависит от скорости, а число меток не показывает объём крови. Длительности фаз и размеры струй относятся к этой учебной модели.</p>
      <div class="source">${sourceMarkup('Т. 3 · с. 17–24, 27–33')}</div>
      ${button('blood','drop','Построить путь крови по телу',true)}
    </div>`)
  }
  diagram(){
    if(this.chart.isLV)return this.owner.dialog('Объём левого желудочка',`<div class="route-reading">
      <p>В этом цикле полость увеличивается примерно до 132 мл к концу наполнения и уменьшается до 62 мл после выброса. Разность составляет около 70 мл за удар.</p>
      <p>Объём оценён по исходным поверхностям модели и движению стенок. Мелкий рельеф, хорды и струи в расчёт объёма не входят. Значения учебные и не предназначены для оценки здоровья.</p>
      ${button('chart-ecg','pulse','Перейти к ЭКГ',true)}${button('heart-atlas','book','Строение',true)}</div>`)
    const key=electricalStage(this.time*800),current=this.lesson.cards[key]
    this.owner.dialog('ЭКГ и работа сердца',`<div class="route-reading">
      <p>Показана схема отведения II. Шкала начинается за 90 мс до систолы предсердий, чтобы зубец P был виден целиком. На графике можно выбрать момент одного удара.</p>
      <p>Золотая волна показывает возбуждение, голубая — восстановление. Линии видны сквозь стенки. Положение узлов и ход волокон приблизительны. Время и амплитуда выбраны для демонстрации.</p>
      <h3>${esc(current.ru)}</h3><p>${esc(current.note)}</p><div class="source">${sourceMarkup(current.ref)}</div>
      <h3>Перейти к событию</h3>${this.lesson.timeline.markers.map(m=>`<button class="example" data-route="beat-moment" data-value="${m.ms}"><span><b>${esc(m.ru)}</b><small>${(m.ms+800)%800} мс от начала цикла</small></span>${icon('next',15)}</button>`).join('')}
      ${button('heart-atlas','book','Строение и происхождение зубцов ЭКГ',true)}</div>`)
  }
  detail(){
    const e=this.exercise,p=e.phases[this.index],part=this.info.get(this.selected)
    this.owner.dialog(p.ru,`<div class="route-reading">
      <p>${esc(p.note)}</p><div class="source">${sourceMarkup(p.ref)}</div>
      ${button('heart-atlas','layers','Строение сердца',true)}${button('chart-info','pulse','ЭКГ и объём желудочка',true)}
      ${part?`<h3>${esc(part.ru)}</h3><p>${esc(part.note)}</p><div class="source">${sourceMarkup(part.ref)}</div>
        <button data-route="record" data-value="${part.id}">${icon('book',16)}Открыть в атласе</button>`:''}
      <h3>Клапаны в эту фазу</h3>
      ${valveNames.map((name,i)=>`<button class="example" data-route="valve" data-value="${i}">
        <span><b>${name}</b><small>${p.valves[valveKeys[i]]==='open'?'Открыт':'Закрыт'}</small></span>${icon('next',16)}</button>`).join('')}
      <p>${esc(e.valvesNote)}</p><h3>Ритм и длительность</h3><p>${esc(e.timingNote)}</p><p>${esc(e.synchronyNote)}</p>
      <h3>Поток крови</h3>
      <p>Красным показана кровь с высоким содержанием кислорода, синим — с более низким. В «Срезе» стенки и клапаны перекрывают вид на кровь. В режиме «Поток» можно проследить её движение сквозь всё сердце.</p>
      ${button('read-flow','book','Как движется кровь',true)}
      ${button('blood','drop','Построить путь крови',true)}
      <h3>О модели</h3><p>${esc(e.note)} Рельеф внутренних стенок, полость левого ушка, фиброзные кольца и тонкие сосудистые ветви восстановлены по ориентирам. Подвижные клапаны и время их открытия показаны приближённо. От сосудов сохранены участки возле сердца. Полные пути доступны в разделе «Кровь».</p>
      <div class="source">${sourceMarkup('Т. 3 · с. 17–24, 27–33')}</div>
      <p>Длительность одного удара в модели ${e.cycleMs} мс. При скорости ⅛× показ длится ${(e.cycleMs*.008).toLocaleString('ru')} с.</p>
    </div>`)
  }
  action(action,b){
    if(!this.model)return
    const v=b?.dataset.value,e=this.exercise
    if(action==='studio')return this.studio(this.$('studioChoice').hidden)
    if(action==='set-light')return this.setLight(+v)
    if(action==='flow-menu')return this.menu(this.$('flowChoice').hidden)
    if(action==='flow-side'||action==='flow-style'){
      if(action==='flow-side')this.flowSide=+v
      else this.flowStyle=v
      this.bloodOn=true
      this.flowControls()
      if(this.electric)return this.setSignal(false)
      const valve=this.lighting.highlightValve.value
      if(this.view==='valves'&&valve>=0&&this.flowSide&&this.flowSide!==2-valve%2)this.setView('valves')
      return this.updateFlow()
    }
    this.menu(false)
    this.studio(false)
    if(action==='read-flow')return this.readFlow()
    if(action==='flow-event'){
      this.$('routeDialog').close()
      const [,t,view,side]=flowEvents[+v]
      if(this.electric)this.setSignal(false)
      this.bloodOn=true
      this.flowSide=side
      this.flowControls()
      this.setView(view)
      this.seek(t/e.cycleMs)
      return
    }
    if(action==='heart-atlas')return this.reference()
    if(action==='heart-term')return this.term(v)
    if(action==='chart-info')return this.diagram()
    if(action==='chart-ecg'||action==='chart-lv'){
      this.$('routeDialog').close()
      return this.chart.display(action==='chart-lv')
    }
    if(action==='beat-moment'){
      this.$('routeDialog').close()
      this.play(false)
      return this.setSignal(true).then(()=>{if(!this.disposed)this.seek(((Number(v)+800)%800)/800)})
    }
    if(action==='electric')return this.setSignal(!this.electric)
    if(action==='heart-labels'){
      this.labelled=!this.labelled
      b.setAttribute('aria-pressed',String(this.labelled))
      this.tags.replaceChildren()
      this.stage.request()
      return
    }
    if(action==='examples'||action==='all-steps')return this.owner.dialog('Фазы сердечного цикла',`<div class="route-reading">${this.phases()}</div>`)
    if(action==='speed'){
      this.rate=(this.rate+1)%speeds.length
      return this.rateLabel()
    }
    if(action==='heart-blood'){
      if(this.electric){this.bloodOn=true;return this.setSignal(false)}
      this.bloodOn=!this.bloodOn
      if(!this.bloodOn&&this.view==='fluid')return this.setView('outside')
      return this.updateFlow()
    }
    if(modes.some(([id])=>id===action))return this.setView(action)
    if(action==='valve'){
      this.$('routeDialog').close()
      this.play(false)
      if(this.flowSide&&this.flowSide!==2-(+v%2)){this.flowSide=0;this.flowControls()}
      this.setView('valves')
      this.selected=this.leaflets[+v][0]
      this.updateSelection()
      return this.fit(true)
    }
    if(action==='prev'||action==='next'||action==='phase'){
      this.$('routeDialog').close()
      this.play(false)
      const i=action==='phase'?+v:this.index+(action==='next'?1:-1)
      return this.seek(e.phases[clamp(i,0,e.phases.length-1)].start)
    }
    return super.action(action,b)
  }
  dispose(){
    this.stage.section=null
    this.$('atlas').removeAttribute('data-excitation')
    delete this.$('atlas').dataset.heartView
    this.network?.dispose()
    this.flow?.dispose()
    super.dispose()
  }
}
