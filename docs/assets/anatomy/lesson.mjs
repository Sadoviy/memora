import {Motion} from './motion.mjs'
import {routeButton as button} from './routes.mjs'
import {asset,esc,icon} from './icons.mjs'
import {clamp,movable} from './stage.mjs'
import {sourceMarkup} from './plates.mjs'

const f=(v,d=1)=>v.toFixed(d).replace('.',',')
const progress=u=>Math.round(u*100)+'%'

export class Lesson extends Motion{
  async cards(...names){
    const data=await Promise.all(names.map(async name=>{
      const res=await fetch(asset(name+'.json'),{signal:this.handle.signal})
      if(!res.ok)throw Error('Не удалось прочитать пояснения')
      return res.json()
    }))
    this.terms=Object.assign({},...data)
  }
  phases(){
    return this.chapters.map(([u,title],i)=>`<button class="path-step" data-route="phase" data-kind="${this.hue}" data-value="${i}" aria-current="${i===this.index?'step':'false'}">
      <i>${i+1}</i><span>${esc(title)}</span></button>`).join('')
  }
  term(key){
    const term=this.terms[key]
    return `<h3>${esc(term.ru)}</h3><span lang="la">${esc(term.la)}</span>
      <p>${esc(term.note)}</p><div class="source">${sourceMarkup(term.ref)}</div>`
  }
  reading(key){
    const phase=this.chapters[this.index]
    this.owner.dialog(key?this.terms[key].ru:phase[1],`<div class="route-reading">
      ${key?'':`<p>${esc(phase[2])}</p><p>${esc(this.context)}</p>`}
      ${(key?[key]:phase[3]).map(k=>this.term(k)).join('')}
      ${this.links?.()||''}
      ${button('terms','book','Все структуры и источники',true)}
    </div>`)
  }
  termsList(){
    this.owner.dialog('Строение и источники',`<div class="route-reading">${Object.entries(this.terms).map(([k,row])=>`<button class="example" data-route="term" data-value="${esc(k)}">
      <span><b>${esc(row.ru)}</b><small lang="la">${esc(row.la)}</small></span>${icon('next',16)}</button>`).join('')}</div>`)
  }
  chart(){
    if(!this.plot)return ''
    const {name,path,lo,hi,unit}=this.plot
    const data=Array.from({length:201},(_,i)=>(i?'L':'M')+i+','+this.y(path(i/200)).toFixed(2)).join('')
    return `<div class="course-chart"><div>${esc(name)} <b id="courseValue"></b></div>
      <svg viewBox="0 -3 200 51" aria-hidden="true" preserveAspectRatio="none">
      <path d="M0 1H200M0 22H200M0 43H200" fill="none" stroke="currentColor" opacity=".23" stroke-dasharray="2 3"/>
      ${lo<0&&hi>0?`<path d="M0 ${this.y(0)}H200" fill="none" stroke="currentColor" stroke-width=".7" opacity=".66"/>`:''}
      <path d="${data}" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/>
      <path id="courseNeedle" d="M0 -2V46" stroke="currentColor" opacity=".55"/>
      <circle id="coursePin" cx="0" cy="0" r="3" fill="currentColor" stroke="var(--raised)" stroke-width="1.2"/></svg></div>`
  }
  y(v){
    const {lo,hi}=this.plot
    return 43-42*(v-lo)/(hi-lo)
  }
  panel(header,controls){
    const $=this.$
    this.time=0;this.index=-1
    this.focused=false
    this.tags.replaceChildren()
    this.tags.className=this.hue==='nerve'?'sarcomere':'joint'
    $('routeView').hidden=false
    $('routeView').innerHTML=controls
    $('routeBody').innerHTML=header+`<div class="stage-head"><b>${esc(this.title)}</b></div>
      ${this.chart()}
      <div id="routeSteps">${this.phases()}</div>
      <div class="route-foot">${button('terms','book','Строение и источники',true)}</div>`
    $('player').innerHTML=`<div class="phase">
      <button data-route="detail" class="phase-caption" title="Открыть пояснение">
        <small><i></i><span id="phaseNumber"></span><span id="phaseKind"></span></small>
        <b id="phaseTitle"></b><span id="phaseNote"></span>
      </button>
      <div class="phase-tools">
        ${button('all-steps','list','Этапы')}
        ${button('focus','aim','Приблизить',false,'aria-pressed="false"')}
        ${button('detail','details','Описание и источники')}
      </div>
    </div>
    <label class="route-progress"><span id="trailElapsed"></span>
      <input id="motionAmount" type="range" min="0" max="100" step="any" aria-label="Ход анимации">
      <span>${this.formatTime(1)}</span></label>
    <div class="transport">
      ${button('repeat','loop','Повторять',false,'aria-pressed="'+this.repeat+'"')}
      <div>${button('prev','prev','Предыдущий этап')}${button('play','play','Начать')}${button('next','skip','Следующий этап')}</div>
      ${button('speed','','Скорость воспроизведения',true)}
    </div>`
    $('player').dataset.kind=this.hue
    $('player').hidden=false
    this.button('speed').textContent=this.speed+'×'
    this.play(false)
    this.seek(0)
    this.stage.layout(true)
    this.fit(false,true)
    if(movable())this.play(true)
  }
  formatTime(u){return progress(u)}
  seek(value){
    const $=this.$,old=this.index
    if(!this.model)return
    const u=this.time=clamp(value,0,1)
    let i=0
    while(i+1<this.chapters.length&&u+1e-8>=this.chapters[i+1][0])i++
    this.index=i
    this.update(u)
    const phase=this.chapters[i]
    if(old!==i){
      const rows=$('routeSteps'),row=rows.children[i]
      rows.children[old]?.setAttribute('aria-current','false')
      row.setAttribute('aria-current','step')
      if(row.offsetTop<rows.scrollTop||row.offsetTop+row.offsetHeight>rows.scrollTop+rows.clientHeight)
        rows.scrollTop=row.offsetTop-Math.max(0,rows.clientHeight-row.offsetHeight)*.4
      $('phaseNumber').textContent='Этап '+(i+1)+' из '+this.chapters.length
      $('phaseTitle').textContent=phase[1]
      $('phaseNote').textContent=phase[2]
      $('speech').textContent=phase[1]
    }
    $('phaseKind').textContent=this.caption||this.title
    $('trailElapsed').textContent=this.formatTime(u)
    $('motionAmount').value=u*100
    $('motionAmount').setAttribute('aria-valuetext',phase[1]+' · '+this.formatTime(u))
    if(this.plot){
      const p=this.plot,y=p.path(u)
      $('courseValue').textContent=f(y,p.precision??0)+' '+p.unit
      $('courseNeedle').setAttribute('transform','translate('+(u*200)+' 0)')
      $('coursePin').setAttribute('cx',u*200)
      $('coursePin').setAttribute('cy',this.y(y))
    }
    this.stage.request()
  }
  play(value){
    cancelAnimationFrame(this.raf)
    this.running=!!value
    if(!this.model)return
    const b=this.button('play')
    if(!b)return
    b.innerHTML=icon(value?'pause':this.time>=1?'reset':'play',22)
    b.title=value?'Пауза':'Воспроизвести'
    b.setAttribute('aria-label',b.title)
    if(!value)return
    if(this.time>=1)this.seek(0)
    let last
    const tick=now=>{
      if(!this.running||this.disposed)return
      const dt=last?clamp((now-last)/1000,0,.2)*this.speed:0
      last=now
      if(!this.stage.dragging&&!this.stage.flight&&!document.hidden){
        const u=this.time+dt/this.seconds
        this.seek(this.repeat?u%1:u)
        if(u>=1&&!this.repeat)return this.play(false)
      }
      this.raf=requestAnimationFrame(tick)
    }
    this.raf=requestAnimationFrame(tick)
  }
  action(action,b){
    const v=b?.dataset.value
    if(action==='all-steps')return this.owner.dialog(this.title,`<div class="route-reading">${this.phases()}</div>`)
    if(action==='term')return this.reading(v)
    if(action==='terms')return this.termsList()
    if(action==='detail')return this.reading()
    if(['prev','next','phase'].includes(action)){
      this.$('routeDialog').close()
      this.play(false)
      const idx=action==='phase'?+v:this.index+(action==='next'?1:this.time-this.chapters[this.index][0]>.03?0:-1)
      this.seek(this.chapters[Math.max(0,idx)]?.[0]??1)
      return
    }
    return super.action(action,b)
  }
}
