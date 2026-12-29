import {asset,esc,icon} from './icons.mjs'
import {norm,cover,containsWord} from './library.mjs'
import {boxView,clamp,movable} from './stage.mjs'
import {sourceMarkup} from './plates.mjs'
import {network,timeline,withPoints} from './route-data.mjs'
import {Trail} from './trail.mjs'
import {RouteMap} from './overview.mjs'
import {forks} from './conduit.mjs'
import {cableData,profiles,currents} from './nerve-profile.mjs'

const modes=[['blood','Кровь','drop'],['cycle','Сердце','heartbeat'],['impulse','Импульс','pulse'],['motion','Мышцы','move']]
export const papillary=p=>p?.family==='heart'&&p.key.includes('papillary muscle')
export const respiratory=p=>p&&([783,1062,1095,1096,1165,1166,1169,1170].includes(p.id)||['lung','bronchi'].includes(p.family)||/^(Intercostal nerves|Phrenic nerve)\./.test(p.key))
const sense={touch:'Осязание',pain:'Боль',hearing:'Слух',vision:'Зрение',taste:'Вкус',smell:'Обоняние',balance:'Равновесие',motor:'Движение'}
const tags={oxy:'Богатая кислородом кровь',deoxy:'Бедная кислородом кровь',gain:'Насыщение кислородом',loss:'Отдача кислорода',nerve:'Чувствительный путь'}
const field={start:'Откуда',end:'Куда'}
const initialSense={vision:'retina_nasal_inferior_l',hearing:'corti_r',balance:'utricle_l',smell:'olfactory_l',taste:'taste_front_l'}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export const routeButton=(action,pic,label,show=false,extra='')=>`<button type="button" data-route="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${extra}>${pic?icon(pic,18):''}${show?'<span>'+esc(label)+'</span>':''}</button>`
const endpoint=(name,letter)=>`<button class="endpoint" data-route="${name}"><i>${letter}</i><span><small>${field[name]}</small><b></b></span>${icon('down',14)}</button>`
const sceneBox=points=>{
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
  for(const p of points)for(let i=0;i<3;i++){
    box[i]=Math.min(box[i],p[i])
    box[i+3]=Math.max(box[i+3],p[i])
  }
  return box
}
function pickerText(node,parts){
  const part=parts.get(node.key)
  return norm([node.ru,node.group,node.key,part?.search,sense[node.modality]].join(' '))
    .replace(/\b(left|right)\b/g,word=>word==='left'?'лев':'прав')
}
export class Routes{
  constructor(a){
    this.a=a
    this.$=a.$
    this.active=false
    this.stored={}
    this.marks={blood:{},impulse:{},motor:{}}
    this.graphs={}
    this.turn=0
    this.speed=1
    this.repeat=false
    this.onlyPath=false
    this.visibility={}
    this.cells=true
    this.network=false
    this.showMap=true
    this.channels={blood:{cut:0,layer:0,light:0},impulse:{cut:0,fiber:0,light:0,ions:true}}
    const {signal}=a
    a.root.addEventListener('pointerdown',e=>{
      if(this.$('conduitChoice')&&!e.target.closest('#routeView'))this.adjust(false)
    },{signal})
    a.$('routeView').addEventListener('input',e=>{
      if(e.target.id!=='conduitLight')return
      this.channel.light=this.trail.light=+e.target.value*Math.PI/180
      this.trail.draw(this.time,this.index)
    },{signal})
    const dialog=this.$('routeDialog')
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return
      const r=dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
    },{signal})
    dialog.addEventListener('input',e=>{
      if(e.target.id==='routeSearch')this.filter(e.target.value)
    },{signal})
    dialog.addEventListener('keydown',e=>{
      if(e.target.id!=='routeSearch'||!['Enter','ArrowDown'].includes(e.key))return
      e.preventDefault()
      const first=dialog.querySelector('[data-route=point]')
      if(e.key==='Enter')first?.click()
      else first?.focus()
    },{signal})
    this.$('player').addEventListener('input',e=>{
      if(e.target.id!=='trailProgress')return
      this.play(false)
      this.seek(e.target.valueAsNumber)
    },{signal})
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&this.active)this.play(false)
    },{signal})
  }
  button(action){return this.a.root.querySelector('[data-route="'+action+'"]')}
  muscleFor(item){
    if(papillary(item)||item?.label==='ciliary_muscle')return item
    if(!item||item.specimen)return
    const source=item.site?this.a.data.lookup.get(item.source):item
    const part=source?.parent?this.a.data.lookup.get(source.parent):source
    if(part?.layer==='muscle'&&part.key)return part
  }
  cardLink(item){
    if(!item.key||item.specimen||!this.a.stage)return ''
    const target=item.parent?this.a.data.lookup.get(item.parent):item
    const routes=target?.routes
    const link=(key,text)=>`<button type="button" class="linked" data-do="routes" data-mode-link="${key}" data-part="${item.parent||item.id}">${icon('play',16)}<span>${text}</span>${icon('next',14)}</button>`
    return (['heart','cardiac'].includes(item.family)?link('cycle','Сердечный цикл'):'')+
      (respiratory(target)?link('breath','Дыхание и диафрагма'):'')+
      (routes?.impulse?link('impulse','Чувствительный путь'):'')+
      (routes?.motor?link('motor','Двигательный путь'):'')+
      (routes?.blood?link('blood','Путь крови'):'')
  }
  open(button,mode,kind){
    if(this.active)return
    const a=this.a,$=this.$,stage=a.stage
    a.popup();a.togglePanel(false);a.pins.clear()
    this.trigger=button
    this.saved={pose:structuredClone(stage.flight?.goal||stage.nav),section:stage.section,pan:stage.panMode}
    stage.stop()
    stage.section=null
    if(stage.panMode)a.btn('pan').click()
    this.active=true
    $('atlas').classList.add('route-active')
    $('routePanel').hidden=false
    $('routePanel').innerHTML=`<header id="routeHeader">
        ${routeButton('exit','back','В атлас',true)}
        <button type="button" class="gallery-link" data-do="animation-menu" title="Каталог анимаций" aria-label="Каталог анимаций">${icon('library',18)}</button>
        ${routeButton('examples','list','Примеры',true)}
      </header>
      <div id="routeTabs" role="group" aria-label="Что показать">
        ${modes.map(([mode,label,pic])=>routeButton(mode,pic,label,true)).join('')}
      </div>
      <div id="routeBody"></div>`
    this.trail||=new Trail($('trace'))
    this.parts||=new Map(a.data.parts.map(p=>[p.key,p]))
    const linked=a.data.lookup.get(+button.dataset.part)
    this.muscle=this.muscleFor(linked||a.selected||a.isolated)
    const heart=papillary(this.muscle)?this.muscle:null
    if(heart)this.muscle=null
    const initial=mode||(heart?'cycle':button.dataset.modeLink)||(this.muscle?'motion':a.isolated?.collection==='heart'?'cycle':this.mode)||(['nerve','central'].includes(a.layer)?'impulse':a.layer==='muscle'?'motion':'blood')
    this.switchMode(initial,linked||heart||(initial==='motion'?this.muscle:null),{kind})
    this.button(initial==='motor'?'impulse':initial==='breath'?'motion':initial).focus({preventScroll:true})
  }
  closeMode(){
    this.pendingFocus=false
    this.previousBranch=this.branchChoices=null
    this.$('ionGuide').hidden=true
    this.$('nearBranches').hidden=this.$('backBranch').hidden=true
    this.overview=null
    this.$('routeMap').hidden=true
    this.play(false)
    this.motion?.dispose()
    this.motion=null
    this.magnified=null
    this.trail?.clear()
    if(this.trail)this.trail.following=false
    delete this.$('atlas').dataset.follow
    this.steps=this.picking=this.curves=this.focused=null
    const $=this.$
    $('trace').hidden=$('player').hidden=$('routeHint').hidden=$('routeView').hidden=true
    $('routeView').replaceChildren()
    $('routePanel').classList.remove('in-picker')
    $('routeDialog').close()
    $('player').replaceChildren()
  }
  exit(){
    const a=this.a,$=this.$,stage=a.stage
    this.turn++
    this.active=false
    this.closeMode()
    $('atlas').classList.remove('route-active')
    delete $('atlas').dataset.motion
    $('routePanel').hidden=true
    $('routePanel').replaceChildren()
    const {section,pan,pose}=this.saved
    stage.section=section
    if(stage.panMode!==pan)a.btn('pan').click()
    a.update()
    stage.layout(true)
    a.styleScene()
    stage.go(pose,true)
    this.trigger?.focus({preventScroll:true})
  }
  dispose(){
    this.active=false
    this.turn++
    cancelAnimationFrame(this.raf)
    this.motion?.dispose()
    this.trail?.clear()
  }
  async switchMode(mode,part,options={}){
    const breath=mode==='breath'||mode==='motion'&&part?.layer!=='muscle'&&respiratory(part)
    if(breath)mode='motion'
    const turn=++this.turn,$=this.$
    this.closeMode()
    this.mode=mode
    this.motor=mode==='motor'
    $('atlas').dataset.motion=mode
    $('failure').hidden=true
    const examples=this.button('examples')
    examples.disabled=true
    examples.title=examples.querySelector('span').textContent='Примеры'
    examples.setAttribute('aria-label',examples.title)
    for(const [id] of modes)this.button(id).setAttribute('aria-pressed',String(id===(this.motor?'impulse':mode)))
    $('routeBody').innerHTML='<p class="route-status" role="status">Загружаем…</p>'
    const current=()=>turn===this.turn&&!this.a.signal.aborted
    try{
      if(mode==='motion'||mode==='cycle'||options.scope){
        this.magnified=options.scope
        const Controller=options.scope?(await import('./microscope.mjs')).Microscope:
          mode==='cycle'?(await import('./heartbeat.mjs')).Heartbeat:
          breath?(await import('./breathing.mjs')).Breathing:(await import('./motion.mjs')).Motion
        if(!current())return
        this.motion=new Controller(this)
        await this.motion.open(options.kind==='sarcomere'?{lesson:'micro'}:options.scope||part)
        if(!current())return
        this.a.finishLaunch()
        this.button('examples').disabled=false
        if(options.kind==='muscles')this.motion.action('muscles')
        if(options.kind==='compare'&&this.motion.single&&this.motion.model){
          this.button(this.motion.exercise.eye?'eye-section':'guide-line').click()
          this.button('compare-muscle').click()
        }
        return
      }
      if(!this.graphs[mode]){
        const response=await fetch(asset(mode+'.json'),{signal:this.a.signal})
        if(!response.ok)throw Error('Не удалось получить маршрут')
        const raw=await response.json()
        if(!current())return
        this.graphs[mode]=network(raw)
      }
      if(mode!=='blood'&&!this.trail.wave){
        try{this.trail.wave=profiles(await cableData(this.a.signal))}
        catch(error){if(current())console.warn('Расчёт волокна',error)}
        if(!current())return
      }
      this.graph=withPoints(this.graphs[mode],this.marks[mode])
      this.blood=mode==='blood'
      this.onlyPath=this.visibility[mode]??this.motor
      this.button('examples').disabled=false
      if(options.kind==='follow'){
        this.channels[this.blood?'blood':'impulse'].cut=1
        this.visibility[mode]=false
      }
      this.renderPanel()
      const startSense=mode==='impulse'&&initialSense[options.kind]
      const [from,to]=startSense?this.graph.presets.find(row=>row[0]===startSense):
        options.kind==='vein'?['toe1l','ra']:options.kind==='bed'?['femoralAl','commonIliacVl']:this.stored[mode]||this.graph.presets[0]
      if(part)return this.fromPart(part)
      const resume=options.resume
      this.build(from,to,resume||options.kind?false:movable())
      if(options.kind){
        const type=options.kind
        if(type==='follow'){
          const name=this.blood?'Дуга аорты':this.motor?'Мышечно-кожный нерв':'Срединный нерв'
          const s=this.steps.find(r=>r.ru===name)||this.steps[0]
          this.seek(s.start+s.seconds*.44)
          this.track(true,true)
          this.pendingFocus=true
          return
        }
        if(startSense){
          this.seek(this.steps[0].seconds*.24)
          return this.enlarge('receptor')
        }
        const start=this.steps.find(step=>type==='alveolar'?step.kind==='gain':type==='systemic'||type==='bed'?step.kind==='loss':
          type==='fork'?/брюшная аорта/iu.test(step.ru):
          type==='vein'?step.wall==='vein'&&/голен|подколен/iu.test(step.ru):
          type==='artery'?step.wall==='artery'&&step.length>20:step.wall==='nerve'&&step.length>75)
        if(start)this.seek(start.start+start.seconds*.4)
        return this.enlarge(type)
      }
      if(resume){
        this.previousBranch=resume.previousBranch
        this.seek(resume.time)
        if(resume.focused)this.fit(true)
        this.a.stage.go(resume.pose,true)
        if(resume.following)this.track(true,true)
        if(resume.playing)this.play(true)
      }
    }catch(error){
      if(!current())return
      this.a.finishLaunch()
      console.warn('Анимации',error)
      this.closeMode()
      $('routeBody').innerHTML=`<div role="alert" class="route-status">Не удалось загрузить анимацию. ${routeButton('reload','reset','Повторить',true)}</div>`
    }
  }
  enlarge(kind,age){
    const {nav}=this.a.stage
    const step=this.steps[this.index]
    const scope={mode:this.mode,step,time:this.time,pose:{...nav,c:nav.c.slice()},focused:this.focused,
      playing:this.running,kind,target:this.graph.nodes[this.end],source:this.graph.nodes[this.start],startId:this.start,
      following:this.trail.following,first:this.index===0,slow:this.trail.slow&&step.wall==='nerve',
      previousBranch:this.previousBranch,age}
    this.switchMode(this.mode,null,{scope})
  }
  fromPart(part){
    const route=part.routes?.[this.mode]
    if(route){
      const [from,to,line]=route
      if(line!==undefined)this.marks[this.mode]['@a']={line,offset:.12*(this.graphs[this.mode].edges[line].points.length-1)}
      return this.build(from,to)
    }
    // Never imply that a generic path passes through an unrepresented part.
    this.build(...this.graph.presets[0].slice(0,2),false)
    this.dialog(part.ru,`<div class="route-reading"><p>Для этой структуры пока нет отдельной траектории. Выберите другой пример или начальную точку на модели.</p>${routeButton('start','locator','Выбрать начало',true)}</div>`)
  }
  toMuscle(id){
    const {sources,nodes,paths}=this.graph
    const start=sources.find(k=>nodes[k].group==='Кора мозга'&&paths(k).reaches(id))||
      sources.find(k=>nodes[k].peripheralStart&&paths(k).reaches(id))
    if(!start)return false
    this.$('routeDialog').close()
    this.build(start,id)
    return true
  }
  renderPanel(){
    const $=this.$
    this.channel=this.channels[this.blood?'blood':'impulse']
    const opts=this.channel
    const choice=(key,values)=>values.map((name,i)=>routeButton('conduit-'+key,'',name,true,
      `data-value="${i}" aria-pressed="${opts[key]===i}"`)).join('')
    $('routeView').hidden=false
    $('routeView').innerHTML=routeButton('only-path','eye','Только путь',true,'aria-pressed="'+this.onlyPath+'"')+
      routeButton('enlarge','scope','Под микроскопом',true)+
      (this.blood?routeButton('cells','drop','Поток',true,'aria-pressed="'+this.cells+'"'):
        this.motor?routeButton('contract','move','Сокращение',true,'hidden'):'')+
      routeButton('follow','locator','Следить',true,'aria-pressed="false"')+
      routeButton('conduit-menu','adjust','Оболочка и свет',false,'aria-expanded="false" aria-controls="conduitChoice"')+
      `<div id="conduitChoice" role="group" aria-label="Вид маршрута" hidden>
        <b>${this.blood?'Стенка сосуда':'Оболочка нерва'}</b>
        <div>${choice('cut',['Прозрачно','Разрез','Снаружи'])}</div>
        ${this.blood?`<b>Кровоток</b><div>${choice('layer',['Объём','Струи','Клетки'])}</div>
          ${routeButton('network','route','Течение в соседних сосудах',true,'hidden aria-pressed="'+this.network+'"')}`:
          `<section id="fiberKind" hidden><b>Болевое волокно на периферии</b><div>${choice('fiber',['Aδ · с миелином','C · без миелина'])}</div></section>
          ${routeButton('conduit-ions','pulse','Токи Na⁺ и K⁺',true,'aria-pressed="'+opts.ions+'"')}`}
        ${routeButton('conduit-map','locator','Карта при слежении',true,'aria-pressed="'+this.showMap+'"')}
        <label for="conduitLight">Поворот света</label>
        <input id="conduitLight" type="range" min="-180" max="180" value="${Math.round(opts.light*180/Math.PI)}">
        <p>${this.blood?'Цвет канала передаёт содержание кислорода. Клетки увеличены.':'На разрезе голубые точки показывают вход Na⁺, фиолетовые — выход K⁺. Бирюзовый след обозначает восстановление.'}</p>
        ${routeButton('guide','question','Как читать маршрут',true)}
      </div>`
    Object.assign(this.trail,opts)
    this.trail.cells=this.cells&&this.blood
    $('routeBody').innerHTML=`${this.blood?'':`<div class="motion-modes" role="group" aria-label="Направление сигнала">
      ${routeButton('afferent','','К мозгу',true,'aria-pressed="'+!this.motor+'"')}
      ${routeButton('efferent','','К мышце',true,'aria-pressed="'+this.motor+'"')}
    </div>`}<div class="route-fields">
      ${endpoint('start','А')}
      ${this.blood?routeButton('reverse','flip','Поменять точки местами'):''}
      ${endpoint('end','Б')}
    </div>
    <div id="senses" role="group" aria-label="Вид чувствительности" hidden></div>
    <div class="stage-head"><b>Этапы пути</b><span id="routeCount"></span></div>
    <div id="routeSteps"></div>
    <div class="route-foot">${routeButton('guide','question','Как читать маршрут',true)}</div>`
    $('player').innerHTML=`<div class="phase">
       <button data-route="detail" class="phase-caption" title="Открыть описание этапа">
         <small><i></i><span id="phaseNumber"></span><span id="phaseKind"></span></small>
         <b id="phaseTitle"></b><span id="phaseNote"></span>
       </button>
       <div class="phase-tools">
         ${routeButton('all-steps','list','Все этапы')}
         ${routeButton('focus','aim','Приблизить текущий этап',false,'aria-pressed="false"')}
         ${routeButton('detail','details','Описание и страницы атласа')}
       </div>
    </div>
    <label class="route-progress"><span id="trailElapsed"></span>
      <input id="trailProgress" type="range" min="0" step="any" aria-label="Положение на маршруте">
      <span id="trailTotal"></span></label>
    <div class="transport">
      ${routeButton('repeat','loop','Повторять маршрут',false,'aria-pressed="'+this.repeat+'"')}
      <div>${routeButton('prev','prev','Предыдущий этап')}${routeButton('play','play','Старт')}${routeButton('next','skip','Следующий этап')}</div>
      ${routeButton('speed','','Скорость воспроизведения',true)}
    </div>`
    this.button('speed').textContent=this.speed+'×'
    $('trace').hidden=$('player').hidden=false
  }
  preferred(targets,modality){
    if(this.blood)return ['ra','lv','la'].find(id=>targets.includes(id))||targets[0]
    if(this.motor)return targets.find(id=>this.graph.nodes[id].exercises?.length)||targets.at(-1)
    const cortex=targets.filter(id=>this.graph.nodes[id].group==='Кора мозга')
    return cortex.find(id=>this.graph.nodes[id].modality===(modality||'touch'))||cortex[0]||targets.at(-1)
  }
  build(from,to,autoplay=movable()){
    this.play(false)
    this.branchChoices=this.previousBranch=null
    this.stopPicking()
    const saved=this.marks[this.mode]
    for(const id of Object.keys(saved))if(id!==from&&id!==to)delete saved[id]
    this.graph=withPoints(this.graphs[this.mode],saved)
    const {graph,$}=this,{nodes}=graph
    this.start=from
    this.paths=graph.paths(from)
    const targets=this.paths.targets
    this.end=targets.includes(to)?to:this.preferred(targets,nodes[to]?.modality)
    this.stored[this.mode]=[this.start,this.end]
    const path=this.paths.route(this.end)
    this.trail.forks=forks(graph,path)
    this.intermediate=path.map(e=>nodes[e.to]?.key).filter(Boolean)
    const run=timeline(path)
    if(!run.steps.length)throw Error('Не найдено допустимых переходов')
    this.steps=run.steps;this.duration=run.duration
    this.index=-1;this.focused=false
    this.track(false,true)
    this.button('focus').setAttribute('aria-pressed','false')
    for(const f of Object.keys(field)){
      const b=this.button(f),name=nodes[this[f]].ru
      b.querySelector('b').textContent=name
      b.title=field[f]+' · '+name
    }
    const choices=this.blood||this.motor?[]:targets.filter(id=>nodes[id].group==='Кора мозга'||nodes[id].branch)
    const special=['vision','balance','smell','taste','hearing'].includes(nodes[this.end].modality||nodes[this.start].modality)
    this.onlyPath=this.visibility[this.mode]??(this.motor||special)
    this.trail.branches=!this.onlyPath&&!(this.network&&this.blood)
    const pain=!this.blood&&!this.motor&&nodes[this.end].modality==='pain'&&this.steps.some(s=>s.wall==='nerve')
    if(!this.blood)$('fiberKind').hidden=!pain
    this.trail.slow=pain&&this.channel.fiber===1
    this.button('only-path').setAttribute('aria-pressed',String(this.onlyPath))
    if(this.motor)this.button('contract').hidden=!nodes[this.end].exercises?.length
    $('senses').hidden=choices.length<2
    $('senses').innerHTML=choices.map(id=>`<button data-route="sense" data-value="${esc(id)}" aria-pressed="${this.end===id}">${esc(nodes[id].branch||sense[nodes[id].modality]||nodes[id].ru)}</button>`).join('')
    $('routeCount').textContent=this.steps.length
    $('routeSteps').innerHTML=this.stepsMarkup()
    $('routeSteps').scrollTop=0
    $('trailProgress').max=this.duration
    $('trailTotal').textContent=clock(this.duration)
    this.trail.clear()
    this.seek(0)
    this.a.stage.layout(true)
    this.style()
    this.fit()
    if(autoplay)this.play(true)
  }
  stepsMarkup(){
    return this.steps.map((s,i)=>`<button class="path-step" data-route="step" data-value="${i}" data-kind="${s.kind}" aria-current="${i===this.index?'step':'false'}">
      <i>${i+1}</i><span>${esc(s.ru)}${s.transfer?`<small class="step-relay">${s.transfer==='relay'?'Переключение сигнала':'Перекрёст'}</small>`:''}</span>
    </button>`).join('')
  }
  style(){
    const a=this.a
    a.$('failure').hidden=true
    if(this.motion)return this.motion.style()
    if(!this.steps)return
    if(this.trail.following)return a.stage.setStyle({layers:[],show:()=>false,selected:new Set(),isolated:true,emphasis:[]})
    const relevant=new Set([...this.intermediate,...this.steps.flatMap(s=>s.keys)])
    for(const id of [this.start,this.end])relevant.add(this.graph.nodes[id].key)
    const layers=this.blood?['artery','vein','organ']:['central','nerve']
    for(const key of relevant){
      const layer=this.parts.get(key)?.layer
      if(layer&&!layers.includes(layer))layers.push(layer)
    }
    const show=p=>!p.specimen&&!cover(p)&&(relevant.has(p.key)||(this.picking||!this.onlyPath)&&
      (this.blood?['artery','vein'].includes(p.layer)||p.family==='heart':['nerve','central'].includes(p.layer)))
    const selected=new Set(a.data.parts.filter(p=>relevant.has(p.key)).map(p=>p.id))
    a.stage.setStyle({layers,show,selected,isolated:true,reveal:false,paint:false,opened:false,emphasis:layers,
      flowTime:this.network&&this.blood&&!this.picking&&!this.onlyPath?this.time:-1})
  }
  bounds(w,h){
    const small=this.a.phone||this.a.short
    const edge=small?10:21
    const b=this.$('player').offsetHeight
    const t=this.a.short?26:this.a.phone?39:45
    return [edge,t,small?41:64,Math.min(h*.6,b+edge+(this.a.phone?3:12))]
  }
  fit(close=false){
    if(this.motion)return this.motion.fit()
    const stage=this.a.stage
    if(!this.steps)return
    if(this.trail.following)this.track(false)
    if(this.picking){
      const points=this.curves?this.curves.flatMap(c=>c.edge.points):this.picking.map(([,n])=>n.at)
      const goal=boxView(sceneBox(points),6,2,1.19)
      goal.w=Math.max(goal.w,74);goal.h=Math.max(goal.h,74)
      stage.go(goal)
      return
    }
    this.focused=close
    const b=this.button('focus')
    b.setAttribute('aria-pressed',String(close))
    b.title=close?'Показать весь путь':'Приблизить текущий этап'
    b.setAttribute('aria-label',b.title)
    const box=sceneBox(close?this.steps[this.index].points:this.steps.flatMap(s=>s.points))
    const large=box[5]-box[2]>500
    const az=close?stage.nav.az:large?6:this.blood?18:37,el=close?stage.nav.el:large?0:8
    const goal=boxView(box,az,el,close?1.48:1.26)
    const min=close?44:large?164:95
    goal.w=Math.max(goal.w,min)
    goal.h=Math.max(goal.h,min)
    stage.go(goal)
  }
  manual(kind){
    if(this.motion)return this.motion.manual()
    if(this.trail.following&&(kind==='orbit'||kind==='zoom'))return
    if(this.trail.following)this.track(false)
    if(this.focused){
      this.focused=false
      const b=this.button('focus')
      b.setAttribute('aria-pressed','false')
      b.title='Приблизить текущий этап'
      b.setAttribute('aria-label',b.title)
    }
  }
  adjust(open){
    const panel=this.$('conduitChoice')
    if(!panel)return
    panel.hidden=!open
    this.button('conduit-menu').setAttribute('aria-expanded',String(open))
  }
  track(on,quiet=false){
    if(!on)this.pendingFocus=false
    const trail=this.trail
    trail.following=on
    this.updateMap()
    trail.branches=!this.onlyPath&&(on||!(this.blood&&this.network))
    this.branchControls()
    this.button('follow').setAttribute('aria-pressed',String(on))
    if(on){
      this.focused=false
      this.button('focus').setAttribute('aria-pressed','false')
      this.button('focus').title='Приблизить текущий этап'
      this.button('focus').setAttribute('aria-label',this.button('focus').title)
      this.$('atlas').dataset.follow=this.mode
    }else delete this.$('atlas').dataset.follow
    if(!quiet||on){
      this.style()
      if(on)this.followPoint(!quiet)
    }
  }
  updateMap(){
    const el=this.$('routeMap')
    el.hidden=!this.showMap||!this.trail.following
    if(el.hidden)return
    if(this.overview?.steps!==this.steps)this.overview=new RouteMap(el,this.steps)
    if(this.index>=0)this.overview.show(this.time,this.index)
  }
  branchControls(){
    const button=this.$('nearBranches'),back=this.$('backBranch')
    const count=this.trail.sideBranches().length
    if(button.hidden!==!count)button.hidden=!count
    if(count&&button.lastElementChild.textContent!==String(count))button.lastElementChild.textContent=count
    const showBack=this.previousBranch&&!this.picking
    if(back.hidden!==!showBack)back.hidden=!showBack
    this.ionMeter()
  }
  ionMeter(){
    const meter=this.$('ionGuide'),t=this.trail
    const show=!this.blood&&t.following&&t.ions&&t.wave&&t.volume?.ready&&t.cut!==2
    if(meter.hidden!==!show)meter.hidden=!show
    if(!show)return
    const [na,k,age]=currents(t.wave,t.volume.uniforms.leader.value,t.slow&&this.steps[this.index].wall==='nerve')
    this.ionAge=age
    meter.style.setProperty('--sodium',na.toFixed(3))
    meter.style.setProperty('--potassium',k.toFixed(3))
  }
  branchDialog(hits){
    if(!hits.length)return
    this.branchChoices=hits
    const {nodes}=this.graph
    this.dialog(hits.length===1?'Боковая ветвь':'Ветви рядом',`<div class="route-reading">
      ${hits.map(({edge,out},i)=>{
        const other=nodes[out?edge.to:edge.from],muscle=this.motor&&out&&other.exercises?.length
        return `<button class="example" data-route="divert" data-value="${i}">
          <span><b>${esc(muscle?other.ru:edge.ru)}</b><small>${out?'От точки А до участка':'От участка до точки Б'} · ${esc(other.ru)}</small></span>${icon('next',16)}
        </button>${muscle?`<button class="example" data-route="divert-muscle" data-value="${i}">
          <span>Вся ветвь до мышцы</span>${icon('move',16)}</button>`:''}`
      }).join('')}
      <p>Путь пройдёт по направлению ${this.blood?'кровотока':'сигнала'}. Кнопка «Назад» вернёт вас к этой развилке.</p>
    </div>`)
  }
  divert(hit,muscle){
    const {edge,out,offset,distance}=hit,{mode}=this
    const line=edge.originalLine??this.graphs[mode].edges.indexOf(edge)
    const nav=this.a.stage.nav
    const previous={start:this.start,end:this.end,time:this.time,marks:{...this.marks[mode]},
      pose:{...nav,c:nav.c.slice()},earlier:this.previousBranch}
    this.which=out?'end':'start'
    if(muscle)this.choose(edge.to,false)
    else this.chooseLine({line,offset},false)
    this.previousBranch=previous
    if(out){
      // Start just before the turn even when multiple segments share a name.
      let remaining=(muscle?this.steps.at(-1).length:distance)*1.15
      for(let j=this.steps.length-1;j>=0;j--){
        const step=this.steps[j]
        if(remaining<=step.length){
          this.seek(step.end-step.seconds*remaining/step.length)
          break
        }
        remaining-=step.length
      }
    }
    this.track(true,true)
    this.pendingFocus=true
  }
  returnToBranch(){
    const prev=this.previousBranch
    if(!prev)return
    this.marks[this.mode]=prev.marks
    this.build(prev.start,prev.end,false)
    this.previousBranch=prev.earlier
    this.seek(prev.time)
    this.a.stage.go(prev.pose,true)
    this.track(true,true)
  }
  mapDialog(){
    const {steps,$}=this,at=this.graph.nodes
    const path=this.start===this.end?steps.filter(s=>s.kind==='loss'||s.kind==='gain').map(s=>s.ru.split(' · ').at(-1)):[]
    this.dialog('Карта маршрута',`<div class="route-reading map-reading">
      <small>${[at[this.start].ru,...path,at[this.end].ru].map(esc).join(' → ')}</small>
      <div id="mapFocus"><canvas aria-hidden="true"></canvas><i aria-hidden="true"></i></div>
      <label for="mapTime" id="mapLabel"></label>
      <input id="mapTime" type="range" min="0" max="${this.duration}" step="any" value="${this.time}">
      <small>Выберите точку на линии или передвиньте ползунок.</small>
      <div class="map-buttons">${routeButton('all-steps','list','Этапы',true)}
        ${routeButton('map-jump','locator','Перейти к точке',true)}</div>
    </div>`)
    const map=new RouteMap($('mapFocus'),steps,true)
    const range=$('mapTime')
    const update=t=>{
      let i=steps.findIndex(s=>t<s.end)
      if(i<0)i=steps.length-1
      map.show(t,i)
      range.value=t
      const current=`${i+1} / ${steps.length}  ·  ${steps[i].ru}`
      $('mapLabel').textContent=current
      range.setAttribute('aria-valuetext',current+' · '+clock(t))
    }
    update(this.time)
    range.addEventListener('input',()=>update(range.valueAsNumber))
    const pick=e=>{
      const hit=map.hit(this.trail,e)
      if(hit)update(hit.t)
    }
    map.canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      map.canvas.setPointerCapture(e.pointerId)
      pick(e)
    })
    map.canvas.addEventListener('pointermove',e=>{
      if(map.canvas.hasPointerCapture(e.pointerId))pick(e)
    })
  }
  followPoint(fly=false,profile=fly){
    if(this.showMap&&this.overview?.steps===this.steps)this.overview.show(this.time,this.index)
    const goal=this.trail.volume?.camera(this.time,this.steps[this.index],profile)
    if(goal)this.a.stage.go(goal,!fly)
  }
  frame(){
    if(this.motion)return this.motion.frame()
    if(!this.steps)return
    if(this.blood)this.button('network').hidden=!this.a.stage.assets.objects.get('artery').detail?.hasAttribute('strand')
    this.trail.project(this.a.stage,this.steps,this.picking,this.curves)
    this.trail.draw(this.time,this.index)
    this.branchControls()
    if(this.pendingFocus&&this.trail.volume?.ready){
      this.pendingFocus=false
      this.followPoint(false,true)
      if(movable())this.play(true)
    }
  }
  tap(x,y){
    if(!this.active)return false
    if(this.motion){this.motion.tap(x,y);return true}
    if(!this.steps||!this.trail.steps)return true
    if(this.picking&&this.trail.lines){
      const hits=this.trail.lineHits(x,y)
      if(hits.length===1)this.chooseLine(hits[0])
      else if(hits.length>1){
        this.hits=hits
        this.dialog('Выберите участок',`<div class="route-reading">${hits.map(({edge},i)=>`<button class="example" data-route="on-line" data-value="${i}">
          <span><b>${esc(edge.ru)}</b><small>${esc(this.map.nodes[edge.from].ru)} → ${esc(this.map.nodes[edge.to].ru)}</small></span>${icon('next',16)}
        </button>`).join('')}</div>`)
      }else this.$('routeHint').querySelector('span').textContent='Коснитесь цветной линии'
    }else if(this.picking&&this.trail.dots){
      const ids=this.trail.nearby(x,y)
      if(ids.length===1)this.choose(ids[0])
      else if(ids.length>1)this.picker(this.which,ids)
      else this.$('routeHint').querySelector('span').textContent='Коснитесь голубой точки или приблизьте модель'
    }else if(!this.picking&&!this.trail.dots){
      const branches=this.trail.branchHits(x,y)
      if(branches.length){this.branchDialog(branches);return true}
      const hit=this.trail.nearest(x,y)
      if(hit){this.play(false);this.seek(hit.t)}
    }
    return true
  }
  seek(next){
    const $=this.$,t=this.time=next>=this.duration-.0001?this.duration:clamp(next,0,this.duration)
    let i=this.steps.findIndex(s=>t<s.end)
    if(i<0)i=this.steps.length-1
    const done=t>=this.duration,s=this.steps[i],newStep=i!==this.index||this.done!==done
    this.done=done
    if(newStep){
      const rows=$('routeSteps').children
      rows[this.index]?.setAttribute('aria-current','false')
      this.index=i
      const row=rows[i],list=$('routeSteps')
      row.setAttribute('aria-current','step')
      if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight){
        list.scrollTop=row.offsetTop-Math.max(0,list.clientHeight-row.offsetHeight)*.4
      }
      this.button('prev').disabled=i===0&&t===0
      this.button('next').disabled=done
      const node=this.graph.nodes[this.end]
      $('phaseTitle').textContent=done?node.ru:s.ru
      $('phaseNumber').textContent=done?'Путь завершён':'Этап '+(i+1)+' из '+this.steps.length
      $('phaseKind').textContent=s.kind==='nerve'?sense[node.modality||s.modality]||tags.nerve:tags[s.kind]
      $('phaseNote').textContent=done?(node.note||'Конечная точка маршрута.'):s.note
      $('player').dataset.kind=s.kind
      $('speech').textContent=$('phaseNumber').textContent+'. '+$('phaseTitle').textContent
      if(this.focused)this.fit(true)
      if(!this.running)this.play(false)
    }
    if(i===0&&t>0)this.button('prev').disabled=false
    $('trailProgress').value=t
    if(newStep||this.lastSecond!==Math.floor(t)){
      this.lastSecond=Math.floor(t)
      $('trailElapsed').textContent=clock(t)
      $('trailProgress').setAttribute('aria-valuetext',clock(t)+' · '+$('phaseTitle').textContent)
    }
    if(this.trail.following)this.followPoint()
    else {
      if(this.blood&&this.network&&!this.onlyPath&&this.trail.volume?.ready){
        const stage=this.a.stage
        if(!this.running||performance.now()-(this.flowRefresh||0)>33){
          this.flowRefresh=performance.now()
          for(const name of ['artery','vein'])stage.assets.objects.get(name).material.uniforms.flowTime.value=t
          stage.draw(this.running&&stage.scale<7)
          this.trail.volume.capture(false)
        }
      }
      this.trail.draw(t,i)
    }
  }
  play(value){
    if(this.motion)return this.motion.play(value)
    cancelAnimationFrame(this.raf)
    this.running=!!value
    if(!this.steps)return
    if(value&&this.done)this.seek(0)
    const b=this.button('play')
    b.innerHTML=icon(value?'pause':this.done?'reset':'play',22)
    b.title=value?'Пауза':this.done?'Сначала':'Продолжить'
    b.setAttribute('aria-label',b.title)
    if(!value)return
    let last
    const advance=now=>{
      if(!this.active||!this.running)return
      const dt=last?clamp((now-last)/1000,0,.25):0
      last=now
      if(!this.a.stage.flight&&!this.a.stage.dragging&&this.$('loading').hidden&&!document.hidden){
          const s=this.steps[this.index]
          // A fast long nerve would otherwise cross the magnified viewport
          // many times per second. Rate is relative to the teaching clock.
          const nav=this.a.stage.nav
          const travel=this.trail.following?clamp(.81*nav.h*s.seconds/(nav.zoom*Math.max(.001,s.length)),.027,1):1
          const delay=this.trail.slow&&s.wall==='nerve'?.46:1
          const t=this.time+dt*this.speed*travel*delay
        this.seek(this.repeat?t%this.duration:t)
        if(this.done)return this.play(false)
      }
      this.raf=requestAnimationFrame(advance)
    }
    this.raf=requestAnimationFrame(advance)
  }
  key(e){
    if(this.$('routeDialog').open)return
    if(e.key==='Escape'){
      e.preventDefault()
      if(this.$('conduitChoice')&&!this.$('conduitChoice').hidden)this.adjust(false)
      else if(this.picking)this.cancelPicking()
      else if(this.magnified)this.switchMode(this.mode,null,{resume:this.magnified})
      else this.exit()
    }else if(e.key===' '&&!e.repeat&&!this.a.root.activeElement?.closest('button,input,select,textarea')&&!this.picking){
      e.preventDefault()
      if(this.motion)this.motion.action('play')
      else this.play(!this.running)
    }
  }
  action(action,b){
    const $=this.$
    if(action==='exit')return this.exit()
    if(action==='restore'||this.magnified&&(this.mode===action||this.motor&&action==='impulse')){
      return this.switchMode(this.mode,null,{resume:this.magnified})
    }
    if(modes.some(([id])=>id===action)){
      if(action==='motion'&&this.mode==='cycle'&&papillary(this.a.data.lookup.get(this.motion?.selected))){
        return this.switchMode('motion',this.muscle,{kind:'muscles'})
      }
      if(this.mode!==action&&!(this.motor&&action==='impulse'))this.switchMode(action,action==='motion'?this.muscle:null)
      return
    }
    if(action==='reload')return this.switchMode(this.mode,this.mode==='motion'?this.muscle:null)
    if(action==='close')return $('routeDialog').close()
    if(action==='afferent'||action==='efferent'){
      const mode=action==='afferent'?'impulse':'motor'
      if(this.mode!==mode)this.switchMode(mode)
      return
    }
    if(action==='command')return this.switchMode('motor',this.a.data.lookup.get(+b.dataset.value))
    if(action==='breath'&&!this.motion?.breathing)return this.switchMode('breath',respiratory(this.muscle)?this.muscle:null)
    if(action==='alveoli')return this.switchMode('blood',null,{kind:'alveolar'})
    if(this.motion)return this.motion.action(action,b)
    if(!this.steps)return
    if(action==='conduit-menu')return this.adjust($('conduitChoice').hidden)
    if(!action.startsWith('conduit-'))this.adjust(false)
    if(action==='route-map')return this.mapDialog()
    if(action==='ion-guide')return this.enlarge('conduction',this.ionAge)
    if(action==='branches')return this.branchDialog(this.trail.branchHits())
    if(action==='divert'||action==='divert-muscle')return this.divert(this.branchChoices[+b.dataset.value],action==='divert-muscle')
    if(action==='back-branch')return this.returnToBranch()
    if(action==='map-jump'){
      const t=$('mapTime').valueAsNumber
      $('routeDialog').close()
      this.seek(t)
      if(this.trail.following)this.followPoint(false,true)
      return
    }
    if(action==='conduit-map'){
      this.showMap=!this.showMap
      b.setAttribute('aria-pressed',String(this.showMap))
      return this.updateMap()
    }
    if(action==='follow'){
      if(this.trail.following){this.track(false);return this.fit()}
      return this.track(true)
    }
    if(action==='conduit-ions'){
      this.trail.ions=this.channel.ions=!this.channel.ions
      b.setAttribute('aria-pressed',String(this.channel.ions))
      this.ionMeter()
      return this.trail.draw(this.time,this.index)
    }
    if(action==='conduit-cut'||action==='conduit-layer'||action==='conduit-fiber'){
      const key=action.slice(8)
      this.channel[key]=this.trail[key]=+b.dataset.value
      if(key==='fiber')this.trail.slow=this.channel.fiber===1
      this.ionMeter()
      for(const btn of b.parentNode.children)btn.setAttribute('aria-pressed',String(btn===b))
      if(key==='layer'){
        this.trail.cells=this.cells=true
        this.button('cells').setAttribute('aria-pressed','true')
      }
      return this.trail.draw(this.time,this.index)
    }
    if(action==='enlarge')return this.enlarge(b.dataset.value)
    const v=b.dataset.value
    if(action==='contract'){
      const target=this.graph.nodes[this.end]
      if(target.exercises?.length)return this.switchMode('motion',this.parts.get(target.key))
      return
    }
    if(action==='all-muscles')return this.picker('muscles')
    if(action==='start'||action==='end')return this.picker(action)
    if(action==='reverse')return this.build(this.end,this.start)
    if(action==='sense')return this.build(this.start,v)
    if(action==='pick-map')return this.onModel()
    if(action==='pick-line')return this.onModel(true)
    if(action==='network'){
      this.network=!this.network
      b.setAttribute('aria-pressed',String(this.network))
      if(this.network){
        this.trail.cells=this.cells=true
        this.button('cells').setAttribute('aria-pressed','true')
        this.onlyPath=this.visibility.blood=false
        this.button('only-path').setAttribute('aria-pressed','false')
        if(this.trail.following){this.track(false);return this.fit()}
      }
      this.trail.branches=!this.onlyPath&&!this.network
      return this.style()
    }
    if(action==='only-path'){
      this.onlyPath=!this.onlyPath
      if(this.blood&&this.network&&this.onlyPath){
        this.network=false
        this.button('network').setAttribute('aria-pressed','false')
      }
      this.trail.branches=!this.onlyPath&&!this.network
      this.visibility[this.mode]=this.onlyPath
      b.setAttribute('aria-pressed',String(this.onlyPath))
      return this.style()
    }
    if(action==='cells'){
      this.cells=!this.cells
      this.trail.cells=this.cells
      b.setAttribute('aria-pressed',String(this.cells))
      if(this.network&&!this.cells){
        this.network=false
        this.trail.branches=!this.onlyPath
        this.button('network').setAttribute('aria-pressed','false')
        return this.style()
      }
      return this.trail.draw(this.time,this.index)
    }
    if(action==='on-line')return this.chooseLine(this.hits[+v])
    if(action==='cancel')return this.cancelPicking()
    if(action==='all-points')return this.picker(this.which)
    if(action==='point')return this.choose(v)
    if(action==='examples')return this.examples()
    if(action==='example'){
      $('routeDialog').close()
      const [from,to]=this.graph.presets[+v]
      return this.build(from,to)
    }
    if(action==='step'||action==='prev'||action==='next'){
      $('routeDialog').close()
      this.play(false)
      const index=action==='step'?+v:this.index+(action==='next'?1:-1)
      this.seek(this.steps[Math.max(0,index)]?.start??this.duration)
      return
    }
    if(action==='all-steps')return this.dialog('Этапы пути',`<div class="route-reading">${this.stepsMarkup()}</div>`)
    if(action==='focus')return this.fit(!this.focused)
    if(action==='play')return this.play(!this.running)
    if(action==='detail')return this.detail()
    if(action==='guide')return this.guide()
    if(action==='show-part'){
      $('routeDialog').close()
      this.exit()
      return this.a.choose(this.a.data.lookup.get(+v),true)
    }
    if(action==='repeat'){
      this.repeat=!this.repeat
      b.setAttribute('aria-pressed',String(this.repeat))
    }
    if(action==='speed'){
      this.speed=this.speed>=4?.25:this.speed*2
      b.textContent=this.speed+'×'
      b.setAttribute('aria-label','Скорость воспроизведения '+b.textContent)
    }
  }
  dialog(title,content){
    this.play(false)
    const dialog=this.$('routeDialog')
    dialog.innerHTML=`<div class="dialogBar"><h2 id="routeTitle">${esc(title)}</h2>${routeButton('close','close','Закрыть')}</div>${content}`
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  examples(){
    this.dialog(this.blood?'Путь крови':this.motor?'Команды к мышцам':'Сигналы в мозг',`<div class="route-reading">
      ${this.graph.presets.map(([from,to,label],i)=>`<button class="example" data-route="example" data-value="${i}">
        <span><b>${esc(label)}</b><small>${esc(this.graph.nodes[from].ru)} → ${esc(this.graph.nodes[to].ru)}</small></span>${icon('next',16)}
      </button>`).join('')}
      ${this.motor?routeButton('all-muscles','move','К любой мышце из списка',true):''}
      ${routeButton('guide','question','Как читать маршрут',true)}
    </div>`)
  }
  detail(){
    const step=this.steps[this.index],{nodes}=this.graph
    const parts=step.keys.map(key=>this.parts.get(key)).filter(Boolean)
    const label=this.done?nodes[this.end].ru:step.ru
    this.dialog(label,`<div class="route-reading">
      <small>${esc(nodes[step.from].ru)} → ${esc(nodes[step.to].ru)}</small>
      <p>${esc(step.note)}</p>
      ${routeButton('enlarge','scope',this.blood?'Движение эритроцитов и газообмен':'Нервное волокно и синапс',true)}
      ${this.done&&nodes[this.end].note?'<p>'+esc(nodes[this.end].note)+'</p>':''}
      ${this.motor&&nodes[this.end].exercises?.length?routeButton('contract','move','Посмотреть сокращение',true):''}
      <div class="source">${sourceMarkup(step.ref)}</div>
      ${parts.length?'<h3>Рассмотреть в атласе</h3>':''}
      ${parts.map(p=>`<button class="example" data-route="show-part" data-value="${p.id}">
        <span><b>${esc(p.ru)}${p.side==='l'?' слева':p.side==='r'?' справа':''}</b><small lang="la">${esc(p.la)}</small></span>${icon('next',16)}</button>`).join('')}
      ${routeButton('guide','question','Как читать маршрут',true)}
    </div>`)
  }
  guide(){
    this.dialog('Как читать маршрут',`<div class="route-reading">
      <p>Выберите начальную точку А и цель Б. Используйте поиск, голубые метки или коснитесь любого места на цветной линии. На пересечении программа предложит выбрать ветвь. Стороны соответствуют телу человека на экране.</p>
      ${this.blood?`<h3>Кровь</h3><p>Красный путь показывает кровь с высоким содержанием кислорода, синий — с более низким. Это условные цвета. В лёгких кровь получает кислород, в тканях отдаёт его.</p>
      <p>Показан один из возможных путей по направлению кровотока. Совпадающие точки означают возвращение к началу. Перестановка точек заново строит путь через нужные сосуды и камеры сердца.</p>
      <p>«Поток» показывает движение эритроцитов. В венах большого круга они темнее, в артериях ярче. Золотое кольцо отмечает одну клетку по пути от А до Б. Пульсовая волна вдоль стенки опережает перемещение клеток. Ширина канала зависит от просвета модели там, где его можно оценить. Размеры клеток и амплитуда пульсации увеличены.</p>
      <p>Нажмите «Под микроскопом» и выберите «Сеть», чтобы сравнить движение эритроцита через капилляры мышцы в покое и при работе.</p>${routeButton('cycle','heartbeat','Сердечный цикл',true)}`:
      this.motor?`<h3>Команда к мышце</h3><p>Золотая метка проходит от двигательной коры к мотонейрону, затем по периферическому нерву к мышце. Вы можете начать с любого участка этого пути. Выберите «Куда», затем «Все мышцы», чтобы найти мышцу и автоматически подобрать начальную точку в коре.</p>
      <p>На последнем участке волокно ветвится в мышце. Кнопка «Сокращение» открывает движение этой мышцы. Вкладка «Саркомер» показывает, что происходит после прихода сигнала к мышечному волокну.</p>
      <p>Представлен один из путей двигательной команды. В движении участвует множество нейронов. Отдельные конечные ветви и проекции коры показаны схематично.</p>`:
      `<h3>Чувствительный импульс</h3><p>Золотая вспышка показывает передачу сигнала от рецептора через несколько нейронов. Выбрать можно только те участки, до которых сигнал идёт по показанному пути. При смене начала программа подбирает доступную цель.</p>
      <p>Для разных видов чувствительности различаются места переключения и перехода на противоположную сторону. Там, где описаны оба пути, переключайте «Осязание» и «Боль». Для боли в меню «Оболочка и свет» можно выбрать Aδ с тонким миелином или безмиелиновое C-волокно. Для наглядности на C-волокне анимация замедляется. Пройденное время маршрута условно.</p>
      <p>Чтобы сравнить численные модели, откройте «Под микроскопом» → «Сигнал». Здесь можно выбрать один из семи датчиков и измерить задержку на 6,9 мм. Миелиновый пример моделирует крупное двигательное волокно.</p>`}
      ${this.blood?'':'<p>В режиме слежения индикаторы Na⁺ и K⁺ показывают вход натрия и выход калия у последней контрольной точки. Длина каждой полоски дана относительно своего максимума. Форма сигнала взята из расчёта модельного аксона, а расстояния и длительность фаз изменены для наглядности. Нажмите на индикаторы, чтобы открыть расчёт.</p>'}
      ${this.blood?'':'<p>Кружок обозначает переключение на другой нейрон, ромб отмечает переход на противоположную сторону. Светлая волна показывает возбуждение. Цвет и длительность следа условны.</p>'}
      <h3>Управление</h3>
      <p>Коснитесь пути или выберите этап, чтобы остановиться в нужном месте. Прицел возле названия приближает весь этап. «Следить» ведёт камеру вдоль траектории и замедляет длинные этапы. Можно вращать модель и менять масштаб, сохраняя метку в центре. Чтобы выйти, нажмите «Следить» ещё раз. «Только путь» скрывает соседние ветви.</p>
      <p>Карта в углу показывает положение метки на всём пути. Нажмите на карту и выберите точку на линии. Если линии накладываются, передвиньте ползунок до нужного этапа. Видимость карты меняется в меню «Оболочка и свет».</p>
      <p>При слежении коснитесь боковой ветви или нажмите «Ветви» рядом с картой. Выберите участок, чтобы начать или закончить путь на нём. Нажмите «Назад», чтобы вернуться к развилке. Если ветвей нет, проверьте, выключен ли режим «Только путь».</p>
      <p>В меню «Оболочка и свет» можно открыть продольный разрез и повернуть освещение. На крупном плане внутреннее строение показано условно. В «Под микроскопом» есть отдельные виды с пояснениями. Для страниц атласа нажмите название этапа.</p>
      <p>Маршрут виден сквозь ткани. Время и размер метки условны. Мельчайшие ветви, капиллярные сети и проводящие волокна показаны схематически. Расчёты для отдельных участков доступны в микросценах. По общему маршруту нельзя определить параметры кровотока или проведения импульса конкретного человека.</p>
    </div>`)
  }
  picker(which,near){
    this.which=which
    const {nodes}=this.graph
    const muscles=which==='muscles'
    const ids=near||(muscles?Object.keys(nodes).filter(id=>nodes[id].exercises?.length):which==='start'?this.graph.sources:this.paths.targets)
    this.list=ids.map(id=>({id,node:nodes[id],text:pickerText(nodes[id],this.parts)}))
    const restricted=!this.blood&&which==='end'
    this.dialog(near?'Точки рядом':muscles?'К какой мышце':field[which],`<div class="route-filter">
      <div>${icon('search',17)}<input id="routeSearch" type="search" autocomplete="off" placeholder="Поиск по названию" aria-label="Поиск по названию"></div>
      ${near?routeButton('all-points','list','Все точки',true):this.motor&&which==='end'?routeButton('all-muscles','move','Все мышцы',true):''}
    </div>
    ${muscles?'<p class="route-limit">Начало подбирается по мышце. Если описано только периферическое звено, путь начинается у мотонейрона.</p>':near?'':`<div class="choice-types">${routeButton('pick-map','locator','Метки на модели',true)}${routeButton('pick-line','route','Точка на линии',true)}</div>`}
    ${restricted?'<p class="route-limit">Доступные участки пути от точки А. Смените начало для других направлений.</p>':''}
    <div id="routeChoices"></div>`)
    this.filter('')
    if(!this.a.compact)this.$('routeSearch').focus({preventScroll:true})
  }
  filter(value){
    const words=norm(value).split(' ').filter(Boolean).map(w=>w.replace(/^(лев|прав)(ый|ое|ая|ого|ой|ые|ую|ых|ая|ом|ому|ыми)$/,'$1'))
    const groups=new Map()
    for(const entry of this.list){
      if(!words.every(w=>containsWord(entry.text,w)))continue
      const group=entry.node.group
      if(!groups.has(group))groups.set(group,[])
      groups.get(group).push(entry)
    }
    const root=this.$('routeChoices')
    root.innerHTML=groups.size?[...groups].map(([group,members])=>`<h3>${esc(group)} <span>${members.length}</span></h3>
      ${members.map(({id,node})=>`<button data-route="point" data-value="${esc(id)}" aria-pressed="${this[this.which]===id}">
        <span>${esc(node.ru)}</span>${icon(this[this.which]===id?'check':'next',16)}</button>`).join('')}`).join(''):'<p class="route-status">Нет совпадений. Попробуйте часть названия.</p>'
    root.scrollTop=0
  }
  choose(id,autoplay){
    this.$('routeDialog').close()
    const which=this.which
    if(which==='muscles')return this.toMuscle(id)
    this.build(which==='start'?id:this.start,which==='end'?id:this.end,autoplay)
  }
  chooseLine(hit,autoplay){
    const {line,offset}=hit
    const marks=this.marks[this.mode],other=this.which==='start'?this.end:this.start
    const id=other==='@a'?'@b':'@a'
    const p=marks[other]
    if(p?.line===line&&Math.abs(p.offset-offset)<.000001&&this.blood)return this.choose(other,autoplay)
    marks[id]={line,offset}
    this.choose(id,autoplay)
  }
  onModel(lines=false){
    const $=this.$
    $('routeDialog').close()
    this.play(false)
    this.manual()
    const ids=this.which==='start'?this.graph.sources:this.paths.targets
    this.picking=ids.map(id=>[id,this.graph.nodes[id]])
    this.curves=null
    if(lines){
      const base=this.graphs[this.mode],marks=this.marks[this.mode]
      this.map=this.which==='end'&&marks[this.start]?withPoints(base,{[this.start]:marks[this.start]}):base
      const paths=this.which==='end'?this.map.paths(this.start):null
      this.curves=this.map.edges.filter(e=>!['gain','loss'].includes(e.kind)&&(!paths||paths.reaches(e.from)))
        .map(edge=>({edge,line:edge.originalLine??base.edges.indexOf(edge)}))
      if(!this.curves.length)this.curves=null
    }
    $('routeHint').innerHTML=`<span>${this.which==='start'?'А · Начало':'Б · Цель'}${this.curves?' на линии':' на метке'}</span>
      ${this.curves?routeButton('pick-map','locator','Метки'):routeButton('pick-line','route','Линии')}
      ${routeButton('all-points','list','К списку')}
      ${routeButton('cancel','close','Отменить выбор')}`
    $('routeHint').hidden=false
    $('routeView').hidden=true
    $('player').hidden=true
    $('routePanel').classList.add('in-picker')
    this.style()
    this.a.stage.layout()
    this.fit()
    $('model').focus({preventScroll:true})
  }
  stopPicking(){
    if(!this.picking)return
    this.picking=this.curves=this.map=this.hits=null
    this.$('routeHint').hidden=true
    this.$('routeView').hidden=false
    this.$('player').hidden=false
    this.$('routePanel').classList.remove('in-picker')
  }
  cancelPicking(){
    this.stopPicking()
    this.style()
    this.a.stage.layout()
    this.fit()
  }
}
