import {asset,esc,icon} from './icons.mjs'
import {norm,containsWord} from './library.mjs'
import {movable,clamp} from './stage.mjs'
import {sourceMarkup} from './plates.mjs'
import {routeButton as button,papillary} from './routes.mjs'
import {accommodation} from './accommodation.mjs'
import {Exercise} from './exercise.mjs'
import {Sarcomere} from './sarcomere.mjs'
import {Contraction,contractionData,isolated,muscleName} from './contraction.mjs'
import {musclePanel,muscleDetail,musclePicker,muscleTools} from './muscle-panel.mjs'

const smooth=x=>x*x*(3-2*x)
const durations=[2,4.6,4.5,4,5,5,4.2]
const seconds=durations.reduce((n,t)=>n+t)
const valueFor=i=>durations.slice(0,i).reduce((n,t)=>n+t,0)
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const partRow=(p,action='record')=>`<button class="example" data-route="${action}" data-value="${p.id}">
    <span><b>${esc(p.ru)}</b><small lang="la">${esc(p.la)}</small></span>${icon('next',16)}</button>`

export class Motion{
  constructor(routes){
    this.owner=routes
    this.a=routes.a
    this.$=routes.$
    this.stage=this.a.stage
    this.button=act=>routes.button(act)
    this.repeat=true
    this.speed=1
    this.generation=0
    this.bones=true
    this.solo=false
    this.focused=false
    this.handle=new AbortController()
    this.$('player').addEventListener('input',e=>{
      if(e.target.id!=='motionAmount')return
      this.play(false)
      if(this.micro)this.seek(e.target.valueAsNumber)
      else{
        this.backward=false
        this.seek(e.target.valueAsNumber/100)
      }
    },{signal:this.handle.signal})
  }
  async open(part){
    const $=this.$
    const load=async file=>{
      const response=await fetch(asset(file),{signal:this.handle.signal})
      if(!response.ok)throw Error('Не удалось прочитать '+file)
      return response.json()
    }
    const [exercises,lesson,data]=await Promise.all([load('motion.json'),load('sarcomere.json'),
      this.owner.contractions||contractionData(this.handle.signal)])
    if(this.disposed)return
    this.exercises=exercises
    this.lesson=lesson
    this.dataSet=this.owner.contractions=data
    this.setupLabels()
    if(data.parts[part?.id]?.type||part?.label==='ciliary_muscle')return this.chooseMuscle(part.id)
    const target=part&&(exercises.find(e=>e.id===this.owner.lastAction&&e.agonists.includes(part.id))||
      exercises.find(e=>e.agonists.includes(part.id))||exercises.find(e=>e.antagonists.includes(part.id)))
    const action=target||exercises.find(p=>p.id===this.owner.lastAction)||exercises[0]
    this.exercise=action
    this.startPart=part&&!part.lesson&&!target?part:null
    await this.change(this.startPart||part?.lesson==='micro'?'micro':'joint',action,target?part.id:null)
    if(this.startPart&&!this.disposed&&this.a.compact){
      this.owner.dialog(this.startPart.ru,`<div class="route-reading">
        <p>Для этой мышцы пока нет отдельного движения. Вы можете изучить сокращение мышечного волокна или выбрать одно из движений сустава.</p>
        ${button('close','pulse','К саркомеру',true)}${button('examples','list','К движениям',true)}
      </div>`)
    }
  }
  chooseMuscle(id){
    const p=this.info.get(id)
    if(papillary(p))return this.owner.switchMode('cycle',p)
    const eye=p?.label==='ciliary_muscle'
    if(!eye&&!this.dataSet.parts[id]?.type)return musclePicker(this)
    this.owner.muscle=p
    this.startPart=null
    return this.switchTo('single',eye?accommodation(p,this.info):isolated(p,this.dataSet),id)
  }
  setupLabels(){
    this.tags=document.createElement('div')
    this.tags.id='motionTags'
    this.$('trace').after(this.tags)
    this.info=this.a.data.lookup
  }
  style(){
    this.$('failure').hidden=true
    return this.stage.setStyle({layers:[],show:()=>false,selected:new Set(),isolated:false,reveal:false,paint:false,opened:false,emphasis:[]})
  }
  async change(mode,exercise=this.exercise,id=null){
    const token=++this.generation,$=this.$
    this.play(false)
    this.model?.dispose()
    this.model=null
    this.tags.replaceChildren()
    this.micro=mode==='micro'
    this.single=mode==='single'
    $('atlas').toggleAttribute('data-single',this.single)
    $('routeView').hidden=true
    $('routeView').replaceChildren()
    this.selected=id
    this.time=0;this.index=-1
    this.backward=false;this.focused=false
    this.guide=!this.single;this.whole=false
    $('trace').hidden=true
    this.solo=false;this.bones=true
    this.exercise=exercise
    if(mode==='joint')this.owner.lastAction=exercise.id
    $('player').hidden=true
    $('routeBody').innerHTML='<p class="route-status" role="status">Готовим модель…</p>'
    this.stage.stop()
    await this.style()
    if(this.disposed||this.generation!==token)return
    if(this.micro){
      this.model=new Sarcomere(this.stage)
      this.repeat=false
    }else{
      const layers=exercise.packet?[exercise.packet]:[...new Set(exercise.parts.map(id=>this.info.get(id).layer))]
      const assets=this.stage.assets
      try{
        await assets.load(layers,false)
      }catch(error){
        if(this.disposed||this.generation!==token)return
        throw error
      }
      if(this.disposed||this.generation!==token)return
      this.model=this.single?new Contraction(this.a,exercise):new Exercise(this.a,exercise)
      if(!this.single)this.model.style(id,this.solo,this.bones)
      this.repeat=true
    }
    this.render()
    this.seek(0)
    this.stage.layout(true)
    this.fit(false,true)
    if(movable())this.play(true)
  }
  switchTo(...args){
    this.$('routeDialog').close()
    return this.change(...args).catch(error=>{
      if(this.disposed)return
      this.play(false)
      this.$('routeBody').innerHTML=`<div role="alert" class="route-status">Движение не загрузилось. ${button('reload','reset','Повторить',true)}</div>`
      console.warn('Сокращение мышцы',error)
    })
  }
  render(){
    const $=this.$,ex=this.exercise
    this.tags.className=this.micro?'sarcomere':'joint'
    const tab=(key,label)=>button(key,'',label,true,'aria-pressed="'+(key===(this.micro?'micro':this.single?'single':'joint'))+'"')
    $('routeBody').innerHTML=`<div class="motion-modes">${tab('single','Мышца')}${tab('joint','Суставы')}${tab('breath','Дыхание')}${tab('micro','Саркомер')}</div>
      ${this.micro?this.microPanel():this.single?musclePanel(this):this.motionPanel()}
      <div class="route-foot">${button('detail','book',this.micro?'Строение и источники':this.single?'О сокращении и источники':'Разбор движения',true)}</div>`
    const header=this.button('examples')
    header.title=this.single?'Выбрать мышцу':'Примеры'
    header.setAttribute('aria-label',header.title)
    header.querySelector('span').textContent=this.single?'Все мышцы':'Примеры'
    if(this.single){
      $('routeView').innerHTML=muscleTools(ex)
      $('routeView').hidden=false
    }
    $('player').innerHTML=`<div class="phase">
      <button data-route="detail" class="phase-caption" title="Открыть пояснение">
         <small><i></i><span id="phaseNumber"></span><span id="phaseKind"></span></small>
         <b id="phaseTitle"></b><span id="phaseNote"></span>
      </button>
      <div class="phase-tools">
        ${button('all-steps','list',this.micro?'Этапы':'Список мышц')}
        ${button('focus','aim','Приблизить',false,'aria-pressed="false"')}
        ${button('detail','details','Описание и источники')}
      </div>
    </div>
    <label class="route-progress"><span id="trailElapsed"></span>
      <input id="motionAmount" type="range" min="0" max="${this.micro?seconds:100}" step="any" aria-label="${this.micro?'Ход сокращения':'Ход движения, в процентах'}">
      <span>${this.micro?clock(seconds):'100%'}</span></label>
    <div class="transport">
      ${button('repeat','loop','Повторять',false,'aria-pressed="'+this.repeat+'"')}
      <div>${button('prev','prev',this.micro?'Предыдущий этап':'Начальная поза')}${button('play','play','Начать')}${button('next','skip',this.micro?'Следующий этап':'Конечная поза')}</div>
      ${button('speed','','Скорость воспроизведения',true)}
    </div>`
    $('player').hidden=false
    $('player').dataset.kind=this.micro?'nerve':'oxy'
    this.button('speed').textContent=this.speed+'×'
    if(!this.micro){
      $('phaseTitle').textContent=ex.ru
      $('phaseNote').textContent=ex.action
      if(!this.single)this.updateSelection()
    }
    this.play(false)
  }
  microPanel(){
    const intro=this.startPart?`Для «${esc(this.startPart.ru)}» пока нет отдельного движения. Изучите принцип работы её мышечных волокон.`:this.lesson.intro
    return `<div class="micro-title"><b>Мышечное волокно</b><p>${intro}</p></div>
      <div id="routeSteps">${this.microList()}</div>
      <button class="tiny-link" data-route="structures">${icon('layers',16)} Строение саркомера</button>`
  }
  microList(){
    return this.lesson.phases.map((p,i)=>`<button class="path-step" data-route="phase" data-kind="nerve" data-value="${i}" aria-current="${i===this.index?'step':'false'}">
      <i>${i+1}</i><span>${esc(p.title)}</span></button>`).join('')
  }
  motionPanel(){
    const e=this.exercise
    return `<button data-route="examples" class="joint-choose">
        <span><small>${esc(e.group)}</small><b>${esc(e.ru)}</b></span>${icon('down',16)}</button>
      <div class="motion-tools">
        ${button('bones','cube','Кости',true,'aria-pressed="true"')}
        ${button('solo','eye','Только активные',true,'aria-pressed="false"')}
        ${button('guide-line','rotate','Показать дугу движения',false,'aria-pressed="true"')}
        ${button('entire','expand','Показать все кости целиком',false,'aria-pressed="false"')}
      </div>
      <div id="routeSteps">${this.muscleList()}</div>`
  }
  muscleList(){
    const group=(title,ids,kind)=>ids.length?`<h3 class="muscle-kind" data-kind="${kind}">${title}</h3>
      ${ids.map(id=>`<button class="muscle-name" data-route="muscle" data-value="${id}" aria-pressed="${this.selected===id}">${esc(this.info.get(id).ru)}${icon('aim',15)}</button>`).join('')}`:''
    return group('Движущие мышцы',this.exercise.agonists,'oxy')+group('Антагонисты',this.exercise.antagonists,'deoxy')
  }
  examples(){
    this.owner.dialog('Выберите движение',`<div class="route-filter"><div>${icon('search',17)}
      <input id="exerciseSearch" type="search" autocomplete="off" placeholder="Движение, сустав или мышца" aria-label="Найти движение"></div></div>
      <div class="route-reading motion-examples" id="exerciseChoices"></div>`)
    const input=this.$('exerciseSearch'),list=this.$('exerciseChoices')
    const filter=()=>{
      const sections=new Map()
      const words=norm(input.value).split(' ').filter(Boolean)
      for(const e of this.exercises){
        const search=norm([e.group,e.ru,e.action,...e.agonists.map(id=>this.info.get(id).search)].join(' '))
        if(!words.every(w=>containsWord(search,w)))continue
        if(!sections.has(e.group))sections.set(e.group,[])
        sections.get(e.group).push(e)
      }
      list.innerHTML=sections.size?[...sections].map(([group,items])=>`<h3>${esc(group)}</h3>
          ${items.map(e=>`<button class="example" data-route="exercise" data-value="${esc(e.id)}" aria-pressed="${!this.micro&&e.id===this.exercise.id}">
          <span><b>${esc(e.ru)}</b><small>${esc(e.action)}</small></span>${icon(!this.micro&&e.id===this.exercise.id?'check':'next',15)}</button>`).join('')}`).join(''):
          '<p class="route-status">Нет совпадений. Попробуйте часть названия.</p>'
      if(!words.length||'диафрагма межреберные мышцы дыхание вдох выдох грудная клетка легкие'.split(' ').some(k=>words.some(w=>k.includes(w))))
        list.insertAdjacentHTML('beforeend',button('breath','move','Дыхание и диафрагма',true))
      list.insertAdjacentHTML('beforeend',button('micro','pulse','Как работает саркомер',true))
      list.scrollTop=0
    }
    filter()
    input.addEventListener('input',filter)
    input.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key==='ArrowDown'){
        e.preventDefault()
        const first=list.querySelector('[data-route=exercise]')
        if(e.key==='Enter')first?.click()
        else first?.focus()
      }
    })
    if(!this.a.compact)input.focus({preventScroll:true})
  }
  updateSelection(){
    const id=this.selected,p=this.info.get(id),$=this.$
    for(const b of $('routeSteps').querySelectorAll('[data-route=muscle]'))b.setAttribute('aria-pressed',String(+b.dataset.value===id))
    $('phaseTitle').textContent=p?muscleName(p):this.exercise.ru
    $('phaseNote').textContent=p?p.note:this.exercise.action
    this.button('bones').setAttribute('aria-pressed',String(this.bones))
    this.button('bones').disabled=this.solo
    this.button('guide-line').disabled=this.solo||!this.bones
    this.button('entire').disabled=this.solo||!this.bones
    this.button('solo').setAttribute('aria-pressed',String(this.solo))
    this.model.style(id,this.solo,this.bones)
    this.tags.replaceChildren()
  }
  select(id,zoom=false){
    this.$('routeDialog').close()
    this.play(false)
    const p=this.info.get(id)
    this.selected=id===this.selected?null:id
    if(this.selected&&p?.layer==='muscle')this.owner.muscle=p
    if(p&&this.solo&&!this.exercise.agonists.includes(id))this.solo=false
    this.updateSelection()
    if(this.focused||zoom)this.fit(!!this.selected)
  }
  detail(key){
    const $=this.$,p=this.info.get(this.selected)
    if(this.single)return muscleDetail(this)
    if(this.micro){
      const lesson=this.lesson
      if(key){
        const piece=lesson.structure[key]
        return this.owner.dialog(piece.title,`<div class="route-reading"><p>${esc(piece.text)}</p>${button('structures','layers','Все структуры',true)}</div>`)
      }
      const phase=lesson.phases[this.index]
      this.owner.dialog(phase.title,`<div class="route-reading">
        <p>${esc(phase.text)}</p>
        <p>${esc(lesson.mechanicalContext)}</p>
        <p>Размеры белков и длительность этапов условны. Возврат к исходной длине показан при действии внешней силы.</p>
        ${button('structures','layers','Строение саркомера',true)}
        <h3>Одиночное сокращение</h3>
        ${lesson.twitch.map(t=>`<p><b>${esc(t.title)}.</b> ${esc(t.text)}</p>`).join('')}
        <h3>Источники</h3>
        ${lesson.sources.map(s=>`<div class="source">${s.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.title)+'</a>':esc(s.title)} ${sourceMarkup(s.ref)}<br>${esc(s.supports)}</div>`).join('')}
      </div>`)
    }else{
      const e=this.exercise
      const muscle=p?.layer==='muscle'?p:this.info.get(e.agonists[0])
      this.owner.dialog(e.ru,`<div class="route-reading">
        <p>${esc(e.action)} ${esc(e.note)}</p><div class="source">${sourceMarkup(e.ref)}</div>
        ${muscle&&this.dataSet.parts[muscle.id]?.type?button('choose-muscle','play','Посмотреть сокращение',true,'data-value="'+muscle.id+'"'):''}
        ${muscle?.routes?.motor?`<button class="example" data-route="command" data-value="${muscle.id}">
          <span><b>Путь двигательного сигнала</b><small>${esc(muscle.ru)}</small></span>${icon('pulse',18)}</button>`:''}
        ${button('micro','move','Как сокращается волокно',true)}
        <p>Красным показаны мышцы, которые выполняют движение. Синим выделены антагонисты. При повторе исходная поза восстанавливается условно. Ползунок показывает долю движения, силу мышцы он не измеряет.</p>
        <p>Дуга помогает проследить движение кости. Угол показывает поворот относительно первой позы в этой демонстрации. Оси суставов и изменения формы мягких тканей приближённые.</p>
        ${p?`<h3>Выбранная структура</h3>${partRow(p)}<p>${esc(p.note)}</p><div class="source">${sourceMarkup(p.ref)}</div>`:''}
        <h3>В атласе</h3>
        ${e.agonists.concat(e.antagonists).filter(id=>id!==this.selected).map(id=>partRow(this.info.get(id))).join('')}
      </div>`)
    }
  }
  structures(){
    this.owner.dialog('Мышечное волокно',`<div class="route-reading">
      <p>${esc(this.lesson.intro)}</p>
      ${Object.entries(this.lesson.structure).map(([key,row])=>`<button class="example" data-route="protein" data-value="${key}">
        <span><b>${esc(row.title)}</b><small>${esc(row.text)}</small></span></button>`).join('')}</div>`)
  }
  fit(close=false,immediate=false){
    if(!this.model)return
    this.focused=close
    const b=this.button('focus')
    b.setAttribute('aria-pressed',String(close))
    b.title=close?'Общий вид':this.single?'Приблизить пучок':'Приблизить'
    b.setAttribute('aria-label',b.title)
    this.stage.go(this.model.pose(close||this.solo,this.whole),immediate)
  }
  manual(){
    if(!this.focused)return
    this.focused=false
    const b=this.button('focus')
    b.setAttribute('aria-pressed','false')
    b.title='Приблизить'
    b.setAttribute('aria-label',b.title)
  }
  tap(x,y){
    if(this.single)return
    if(!this.micro&&this.model)this.select(this.model.selectAt(x,y))
  }
  frame(){
    if(!this.model||this.index<0)return
    if(this.single)return this.model.drawGuide(this.$('trace'),this.guide)
    const {W,H,dpr}=this.stage
    const labels=[]
    if(this.micro){
      for(const row of this.model.labels)labels.push({...row,title:this.lesson.structure[row.key].title})
    }else{
      if(this.model.guide)this.model.drawGuide(this.$('trace'),this.guide)
      const action=this.exercise
      const ids=this.selected?[this.selected]:this.labelIds||[action.agonists[0],...this.solo?[]:action.antagonists.slice(0,1)]
      for(const [i,id] of ids.entries()){
        const point=this.model.anchor(id)
        if(point)labels.push({point,key:id,title:this.info.get(id).ru,side:this.labelIds?this.stage.projected(point).x>=W*.5?1:-1:i?1:-1})
      }
    }
    this.showLabels(labels,this.micro?'protein':'muscle')
  }
  showLabels(labels,action){
    const {W,H,dpr}=this.stage
    const occupied=[]
    const sign=labels.map(l=>l.key).join('_')
    if(sign!==this.tags.dataset.rows||!this.tags.childElementCount){
      this.tags.dataset.rows=sign
      this.tags.innerHTML=labels.map(l=>`<button class="motion-label" data-route="${action}" data-value="${esc(String(l.key))}">
        <i></i><span>${esc(l.title)}</span></button>`).join('')
    }
    const mobile=this.a.phone||this.a.short||W<490
    const bottom=H-this.$('player').offsetHeight-24
    for(const [i,l] of labels.entries()){
      const node=this.tags.children[i],{x,y}=this.stage.projected(l.point)
      let dir=x<W*.32?1:x>W*.68?-1:l.side
      const txt=node.querySelector('span')
      if(l.title&&txt.textContent!==l.title)txt.textContent=l.title
      const width=txt.offsetWidth,h=txt.offsetHeight
      let lead=mobile?17:31
      if(mobile){
        const left=x-6-width,right=W-57-x-width
        if((dir<0?left:right)<lead)dir=left>right?-1:1
        lead=clamp(Math.floor(dir<0?left:right),7,lead)
      }
      if(node.style.getPropertyValue('--lead')!==lead+'px')node.style.setProperty('--lead',lead+'px')
      node.classList.toggle('left',dir<0)
      const w=width+lead
      const x0=dir<0?x-w:x
      const valid=x0>5&&x0+w<W-56&&y>h/2+13&&y<bottom-h/2&&!occupied.some(r=>y+h/2>r.y&&y-h/2<r.y+r.h&&x0+w>r.x&&x0<r.x+r.w)
      node.style.visibility=valid?'visible':'hidden'
      if(!valid)continue
      occupied.push({x:x0,y:y-h/2-5,w,h:h+10})
      node.style.transform='translate3d('+Math.round(x*dpr)/dpr+'px,'+Math.round(y*dpr)/dpr+'px,0)'
    }
  }
  seek(time){
    if(!this.model)return
    const $=this.$,old=this.index
    if(this.micro){
      this.time=clamp(time,0,seconds)
      let i=0
      while(i<durations.length-1&&valueFor(i+1)<=this.time+.00001)i++
      const f=clamp((this.time-valueFor(i))/durations[i],0,1)
      this.index=i
      const phase=this.lesson.phases[i]
      this.model.update(i,f)
      $('motionAmount').value=this.time
      $('trailElapsed').textContent=clock(this.time)
      $('motionAmount').setAttribute('aria-valuetext',phase.title+' · '+clock(this.time))
      if(i!==old){
        if(this.focused)this.fit(true)
        const list=$('routeSteps'),row=list.children[i]
        list.children[old]?.setAttribute('aria-current','false')
        row.setAttribute('aria-current','step')
        if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop-Math.max(0,list.clientHeight-row.offsetHeight)*.4
        $('phaseNumber').textContent='Этап '+(i+1)+' из 7'
        $('phaseKind').textContent=i===1||i===2?'Нерв и мышца':'Саркомер'
        $('phaseTitle').textContent=phase.title
        $('phaseNote').textContent=phase.text
        $('speech').textContent=phase.title
      }
    }else{
      this.time=clamp(time,0,1)
      const n=Math.round(100*this.time)
      this.index=0
      this.model.update(this.time)
      $('motionAmount').value=this.time*100
      $('motionAmount').setAttribute('aria-valuetext',n+'% движения')
      $('trailElapsed').textContent=n+'%'
      if(this.single){
        $('phaseNumber').textContent=this.time===0?'В покое':this.time===1?'Сокращена':this.backward?'Расслабление':'Сокращение'
        const path=this.model.path
        if(this.exercise.eye){
          if(!this.time)$('phaseNumber').textContent='Взгляд вдаль'
          if(this.time===1)$('phaseNumber').textContent='Взгляд вблизи'
        }
        const change=this.exercise.eye?this.model.root.children[0].scale.x:path.length(this.time)/path.total
        $('phaseKind').textContent=this.guide&&!this.model.cut?'Линия '+(100*(change-1)).toFixed(1).replace('.',',').replace('-','−')+'%':
          this.exercise.eye?'Толщина +'+(this.time*this.exercise.thickening).toFixed(2).replace('.',',')+' мм':
          this.exercise.companions.length?'Обе стороны':'Мышца'
        return
      }
      $('phaseNumber').textContent=this.backward?'Возврат':this.exercise.group
      $('phaseKind').textContent=this.exercise.agonists.includes(this.selected)?this.backward?'Исходная поза':'Сокращение':
        this.exercise.antagonists.includes(this.selected)?'Антагонист':this.selected?'Выделено':this.solo?'Активные мышцы':'Движение'
    }
  }
  play(value){
    this.running=!!value
    cancelAnimationFrame(this.raf)
    if(!this.model||!this.button('play'))return
    const b=this.button('play')
    b.innerHTML=icon(value?'pause':'play',22)
    b.title=value?'Пауза':'Воспроизвести'
    b.setAttribute('aria-label',b.title)
    if(!value)return
    if(this.micro&&this.time>=seconds-.001)this.seek(0)
    if(!this.micro&&this.time>=1)this.backward=true
    if(this.time<=0)this.backward=false
    let last,hold=0
    // Exact distance for scrubbing. A time-based eased forward/backward
    // stroke reaches both end poses without a speed discontinuity.
    let lo=0,hi=1
    for(let i=0;i<18;i++){
      const m=(lo+hi)/2
      if(smooth(m)<this.time)lo=m
      else hi=m
    }
    let phase=(lo+hi)/2
    const tick=now=>{
      if(!this.running||this.disposed)return
      const dt=last?clamp((now-last)/1000,0,.2)*this.speed:0
      last=now
      if(!this.stage.dragging&&!this.stage.flight&&!document.hidden){
        if(hold>0)hold-=dt
        else if(this.micro){
          this.seek(this.time+dt)
          if(this.time>=seconds){
            if(!this.repeat)return this.play(false)
            this.seek(0)
          }
        }else{
          phase=clamp(phase+(this.backward?-1:1)*dt/3.15,0,1)
          this.seek(smooth(phase))
          if(this.backward?phase<=0:phase>=1){
            if(!this.repeat)return this.play(false)
            this.backward=!this.backward
            hold=.76
          }
        }
      }
      this.raf=requestAnimationFrame(tick)
    }
    this.raf=requestAnimationFrame(tick)
  }
  action(action,b){
    const v=b?.dataset.value
    if(action==='choose-muscle')return this.chooseMuscle(+v)
    if(action==='single'){
      const p=this.owner.muscleFor(this.info.get(this.selected))||this.owner.muscle
      if(!p||this.single)return musclePicker(this)
      return this.chooseMuscle(p.id)
    }
    if(action==='muscles'||this.single&&(action==='all-steps'||action==='examples'))return musclePicker(this)
    if(action==='examples')return this.examples()
    if(action==='micro')return this.switchTo('micro')
    if(action==='exercise'||action==='joint'){
      const id=this.owner.muscle?.id
      const related=e=>e.agonists.includes(id)
      const last=this.exercises.find(e=>e.id===this.owner.lastAction)
      const e=action==='exercise'?this.exercises.find(e=>e.id===v):
        last&&related(last)?last:this.exercises.find(related)||(!this.single?last||this.exercises[0]:null)
      if(!e)return this.examples()
      return this.switchTo('joint',e,related(e)||e.antagonists.includes(id)?id:null)
    }
    if(!this.model)return
    if(action==='compare-muscle'){
      const on=this.model.compared=!this.model.compared
      b.setAttribute('aria-pressed',String(on))
      this.button('focus').disabled=on
      this.button('rest-outline').disabled=on
      this.button('rest-outline').setAttribute('aria-pressed',String(!on&&this.model.contour))
      this.model.applyStyle()
      return this.fit(false,true)
    }
    if(action==='rest-outline'){
      this.model.contour=!this.model.contour
      b.setAttribute('aria-pressed',String(this.model.contour))
      return this.model.applyStyle()
    }
    if(action==='muscle-light'){
      this.model.studio=(this.model.studio+Math.PI*.5)%(Math.PI*2)
      return this.model.applyStyle()
    }
    if(action==='eye-section'){
      const cut=this.model.cut=!this.model.cut
      b.setAttribute('aria-pressed',String(cut))
      const guide=this.button('guide-line')
      guide.title=guide.querySelector('span').textContent=cut?'Толщина':'Пучок'
      guide.setAttribute('aria-label',guide.title)
      if(cut){
        this.ringGuide=this.guide
        this.guide=true
      }else this.guide=this.ringGuide
      guide.setAttribute('aria-pressed',String(this.guide))
      this.model.applyStyle()
      this.seek(this.time)
      return this.fit(false,true)
    }
    if(action==='play')return this.play(!this.running)
    if(action==='repeat'){
      this.repeat=!this.repeat
      b.setAttribute('aria-pressed',String(this.repeat));return
    }
    if(action==='speed'){
      this.speed=this.speed>=2?.25:this.speed*2
      b.textContent=this.speed+'×'
      b.setAttribute('aria-label','Скорость воспроизведения '+b.textContent)
      return
    }
    if(action==='prev'||action==='next'||action==='phase'){
      this.$('routeDialog').close()
      this.play(false);this.backward=false
      if(this.micro){
        const i=action==='phase'?+v:this.index+(action==='next'?1:-1)
        this.seek(valueFor(clamp(i,0,durations.length)))
      }else this.seek(action==='prev'?0:1)
      return
    }
    if(action==='bones'||action==='solo'){
      this[action]=!this[action]
      if(this.solo&&!this.exercise.agonists.includes(this.selected)||!this.bones&&this.info.get(this.selected)?.layer==='bone')this.selected=null
      this.updateSelection()
      if(action==='solo')this.fit()
      return
    }
    if(action==='entire'){
      this.whole=!this.whole
      b.setAttribute('aria-pressed',String(this.whole))
      this.fit(false)
      return
    }
    if(action==='guide-line'){
      this.guide=!this.guide
      b.setAttribute('aria-pressed',String(this.guide))
      if(this.single)this.seek(this.time)
      this.stage.request()
      return
    }
    if(action==='muscle')return this.select(+v,true)
    if(action==='record'){
      this.owner.exit()
      return this.a.choose(this.a.data.lookup.get(+v),true)
    }
    if(action==='focus')return this.fit(!this.focused)
    if(action==='all-steps')return this.owner.dialog(this.micro?'Этапы сокращения':'Мышцы',`<div class="route-reading">${this.micro?this.microList():this.muscleList()}</div>`)
    if(action==='detail')return this.detail()
    if(action==='structures')return this.structures()
    if(action==='protein')return this.detail(v)
  }
  dispose(){
    this.disposed=true
    this.$('atlas').removeAttribute('data-single')
    this.handle.abort()
    cancelAnimationFrame(this.raf)
    this.model?.dispose()
    this.tags?.remove()
  }
}
