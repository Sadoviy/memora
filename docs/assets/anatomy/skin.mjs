import {button,esc,icon} from './icons.mjs'
import {sourceMarkup} from './plates.mjs'
import {Stage,boxView,movable} from './stage.mjs'
const points=[[14,19],[15,47],[15,87],[44,56],[77,65],[52,37],[59,52],[64,78]]
export function surfaceLesson(data){
  const first=data.skinDetail[0]
  return `
  <header class="dialogBar"><h2 id="dialogTitle">Строение кожи</h2>${button('close-dialog','close','Закрыть разрез')}</header>
  <div class="cutLesson">
    <div class="cutStudy">
    <div id="cutModes" hidden>
      <div class="tabs">
        <button data-cut="solid" aria-pressed="false">${icon('cube',15)} 3D</button>
        <button data-cut="sheet" aria-pressed="true">Схема</button>
      </div>
      <div id="cutTools">
        <button data-cut="single" aria-pressed="false" title="Показать выбранную структуру отдельно">${icon('aim',16)} Отдельно</button>
        <button data-cut="pins" aria-pressed="true" aria-label="Метки на разрезе" title="Метки на разрезе">${icon('pins',17)}</button>
        <button data-cut="reset" aria-label="Исходный ракурс" title="Исходный ракурс">${icon('reset',16)}</button>
      </div>
    </div>
    <div id="cutScene" class="sectionArt" hidden>
      <canvas id="cutModel" tabindex="0" aria-label="Разрез кожи. Вращение стрелками, масштаб кнопками плюс и минус"></canvas>
      <canvas id="cutVeil" aria-hidden="true"></canvas>
      <div id="cutPins">${data.skinDetail.map((p,i)=>`<button data-marker="${i+1}" data-skin-info="${i}" aria-label="${esc(p.ru)}" aria-pressed="${i===0}" hidden>${i+1}</button>`).join('')}</div>
    </div>
    <div id="cutSheet" class="sectionArt">
      <svg viewBox="0 0 480 320" role="img" aria-label="Учебный разрез кожи с волосяным фолликулом, сосудами, нервными волокнами и железами">
       <defs>
        <linearGradient id="tissue" x2="0" y2="1"><stop stop-color="#f6b6a1"/><stop offset="1" stop-color="#c77269"/></linearGradient>
        <linearGradient id="topSkin" x2="0" y2="1"><stop stop-color="#ffdfb4"/><stop offset="1" stop-color="#c27b67"/></linearGradient>
        <radialGradient id="ball"><stop stop-color="#ffdd84"/><stop offset=".76" stop-color="#f6b765"/><stop offset="1" stop-color="#d98955"/></radialGradient>
        <pattern id="fat" width="70" height="46" patternUnits="userSpaceOnUse"><rect width="70" height="46" fill="#df9464"/><ellipse cx="22" cy="21" rx="22" ry="19" fill="url(#ball)"/><ellipse cx="55" cy="13" rx="12" ry="12" fill="url(#ball)"/><ellipse cx="53" cy="35" rx="16" ry="11" fill="url(#ball)"/></pattern>
        <pattern id="fibres" width="61" height="32" patternUnits="userSpaceOnUse"><path d="M-5 10Q12 1 32 10T68 10M-5 23Q12 16 32 23T68 23" stroke="#ffe0c4" stroke-width="2.6" fill="none" opacity=".36"/></pattern>
       </defs>
       <rect x="14" y="146" width="452" height="160" fill="url(#fat)" rx="16"/>
       <path fill="url(#tissue)" d="M14 50H466V221Q410 246 356 229T230 230T101 233T14 225Z"/>
       <path fill="url(#fibres)" d="M14 58H466V220H14Z"/>
       <path fill="url(#topSkin)" stroke="#ae665b" stroke-width="2" d="M14 47Q80 40 122 46T236 46T358 46T466 46V80q-14 16-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-28 0t-32 0Z"/>
       <path fill="none" stroke="#ffe2b7" stroke-width="8" d="M14 47Q80 40 122 46T236 46T358 46T466 46"/>
       <g stroke-linecap="round" fill="none">
       <path d="M20 253C117 275 148 228 253 247S416 237 461 251" stroke="#396b9c" stroke-width="8"/>
       <path d="M20 244C110 259 144 218 250 237S406 227 461 241" stroke="#bc3943" stroke-width="7"/>
       <path d="M100 246Q126 180 109 141T115 92M119 170q19-22 8-52M231 234q29-25 16-59t8-80M347 241Q337 192 329 176T327 96M420 234Q441 157 423 89" stroke="#b7404d" stroke-width="3"/>
       <path d="M104 258Q136 190 117 140t4-47M237 244q28-24 19-64t5-82M354 250Q347 208 337 180T334 96M426 244Q455 163 429 89" stroke="#58789c" stroke-width="3"/>
       <path d="M449 277Q341 285 310 227C287 188 264 161 289 128T294 80M292 198q-41 4-65-5M288 187q-22-25-10-57M301 140l15-36M288 128l-6-38" stroke="#92623e" stroke-width="6"/>
       <path d="M449 277Q341 285 310 227C287 188 264 161 289 128T294 80M292 198q-41 4-65-5M288 187q-22-25-10-57M301 140l15-36M288 128l-6-38" stroke="#ffe087" stroke-width="3.5"/>
       <path d="M164 54Q196 116 212 198Q215 221 202 220Q191 218 190 193Q183 153 148 58" fill="#f3c59a" stroke="#9e564d" stroke-width="4"/>
       <path d="M126 6Q171 68 199 194" stroke="#59403a" stroke-width="8"/>
       <path d="M126 6Q168 68 197 194" stroke="#a56a45" stroke-width="2"/>
       <path d="M115 99Q146 151 190 178" stroke="#b8574d" stroke-width="8"/>
       <path d="M176 101Q212 120 224 112" stroke="#f6c26d" stroke-width="11"/>
       <g stroke="#c68b50" stroke-width="2" fill="#ffda86"><ellipse cx="218" cy="105" rx="15" ry="14"/><ellipse cx="241" cy="112" rx="18" ry="15"/><ellipse cx="232" cy="128" rx="14" ry="13"/><ellipse cx="211" cy="124" rx="13" ry="10"/></g>
       <path d="M376 44q-16 5 0 12t0 12t0 12Q361 93 375 117t-4 36Q350 162 356 180C318 196 362 233 385 206C400 181 355 171 357 201C364 228 417 213 395 183C372 154 326 207 359 219" stroke="#9b5557" stroke-width="10"/>
       <path d="M376 44q-16 5 0 12t0 12t0 12Q361 93 375 117t-4 36Q350 162 356 180C318 196 362 233 385 206C400 181 355 171 357 201C364 228 417 213 395 183C372 154 326 207 359 219" stroke="#ffceb2" stroke-width="5"/>
       </g>
      </svg>
      ${data.skinDetail.map((p,i)=>`<button data-skin-info="${i}" style="left:${points[i][0]}%;top:${points[i][1]}%" aria-label="${esc(p.ru)}" aria-pressed="${i===0}">${i+1}</button>`).join('')}
    </div>
    <div id="cutDetail" aria-live="polite"><b>${esc(first.ru)}</b><i lang="la">${esc(first.la)}</i><p>${esc(first.note)}</p><div class="source">${sourceMarkup(first.ref)}</div></div>
    </div>
    <div class="cutItems">${data.skinDetail.map((p,i)=>`<button data-skin-info="${i}" aria-pressed="${i===0}"><b>${i+1}</b> ${esc(p.ru)}</button>`).join('')}</div>
    <p class="dim-copy">Тонкая кожа с волосом. Цвета и толщина слоёв условны.</p>
  </div>`
}

// Keep the illustrated sheet usable while the specimen loads or when WebGL is unavailable.
export class SkinSection {
  constructor(atlas){
    const $=this.$=atlas.$
    this.info=atlas.data.skinBlock
    this.life=new AbortController()
    this.number=1
    this.marked=true
    const choose=id=>atlas.showCut(+id-1,true)
    try{
      this.stage=new Stage($('cutModel'),$('cutVeil'),this.info.parts,this.life.signal,{
        bounds:()=>[3,3,3,3],
        markers:$('cutPins'),marker:choose,
        frame:moving=>{$('cutPins').classList.toggle('away',moving)},
        needsPins:()=>this.solid&&this.marked&&!this.single,
        pins:points=>this.labels(points),
        select:(hit,double)=>{
          if(!hit)return
          choose(hit.id)
          if(double)this.action('single')
        },
        reset:()=>this.action('reset'),manual:()=>{},
        loading:()=>{},
        error:()=>this.fallback(),
        detail:()=>{
          if(this.ready)return
          this.ready=true
          $('cutModes').hidden=false
          this.mode(true)
        }
      })
      this.style()
    }catch{this.fallback()}
  }
  mode(solid){
    const $=this.$
    this.solid=solid
    $('cutSheet').hidden=solid
    $('cutScene').hidden=!solid
    $('cutTools').hidden=!solid
    this.status('solid',solid)
    this.status('sheet',!solid)
    if(solid){
      this.stage.resize()
      this.style()
      this.fit(true)
    }
    if(movable())$(solid?'cutScene':'cutSheet').animate([{opacity:.32},{opacity:1}],{duration:225,easing:'ease-out'})
  }
  fallback(){
    this.$('cutModes').hidden=true
    this.mode(false)
    this.dispose()
  }
  status(key,value){
    this.$('cutModes').querySelector('[data-cut="'+key+'"]').setAttribute('aria-pressed',String(value))
  }
  action(key){
    if(key==='solid'||key==='sheet'){
      if(this.solid!==(key==='solid'))this.mode(key==='solid')
    }else if(key==='pins'){
      this.marked=!this.marked
      this.status('pins',this.marked)
      this.$('cutPins').hidden=!this.marked
      this.stage.request()
    }else if(key==='single'){
      this.single=!this.single
      this.status('single',this.single)
      this.$('cutModes').querySelector('[data-cut="pins"]').disabled=this.single
      this.$('cutPins').hidden=!this.marked||this.single
      this.style(true)
      this.fit()
    }else if(key==='reset')this.fit()
  }
  fit(immediate=false){
    const part=this.info.parts[this.number-1]
    this.stage.go(this.single?boxView(part.box,...part.view,1.08):this.info.view,immediate)
  }
  choose(id,fromScene){
    this.number=id
    if(!this.solid)return
    this.style(this.single)
    if(!fromScene)this.fit()
  }
  style(transition=false){
    this.stage.setStyle({
      layers:['skin-block'],selected:new Set([this.number]),isolated:this.single,
      show:p=>!this.single||p.id===this.number,reveal:false,emphasis:[]
    },transition)
  }
  labels(points){
    const s=this.stage,used=[]
    const nodes=[...this.$('cutPins').children]
    nodes.sort((a,b)=>Number(+b.dataset.marker===this.number)-Number(+a.dataset.marker===this.number))
    for(const node of nodes){
      const id=+node.dataset.marker
      node.hidden=true
      const center=points.get(id)
      if(!center||center.area<7)continue
      const pt=s.projected(this.info.parts[id-1].at)
      const hit=s.hit(pt.x,pt.y)
      const anchor=hit?.id===id&&Math.abs(pt.depth-hit.depth)*3299<9?pt:center
      const {x,y}=anchor
      if(x<13||y<13||x>s.W-13||y>s.H-13||used.some(p=>Math.hypot(p.x-x,p.y-y)<(s.W<380?28:34)))continue
      used.push(anchor)
      node.style.left=x+'px'
      node.style.top=y+'px'
      node.hidden=false
    }
  }
  dispose(){
    this.life.abort()
    this.stage?.dispose()
    this.stage=null
  }
}
