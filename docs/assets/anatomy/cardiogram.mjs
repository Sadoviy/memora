import {clamp} from './stage.mjs'

// Shape-preserving Hermite interpolation through the reference markers.
// There is no overshoot at the R peak or the volume plateaus.
function smooth(points){
  const slope=i=>(points[i+1][1]-points[i][1])/(points[i+1][0]-points[i][0])
  const m=points.map((p,i)=>{
    if(!i||i===points.length-1)return 0
    const a=slope(i-1),b=slope(i)
    return a*b>0?2*a*b/(a+b):0
  })
  return x=>{
    let i=0
    while(i+2<points.length&&points[i+1][0]<x)i++
    const a=points[i],b=points[i+1],h=b[0]-a[0],t=clamp((x-a[0])/h,0,1)
    return a[1]+(b[1]-a[1])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*m[i]-t*m[i+1])
  }
}
export const beatChart=`<div id="beatChart">
    <div class="beat-head">
      <button data-route="chart-ecg" aria-pressed="true" title="Электрокардиограмма, схема">ЭКГ</button>
      <button data-route="chart-lv" aria-pressed="false" title="Расчётный объём левого желудочка">Объём ЛЖ</button>
      <button data-route="chart-info" title="Открыть пояснение"><span id="beatReading"></span></button>
    </div>
    <svg id="beatStrip" viewBox="0 0 300 67" preserveAspectRatio="none" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="800" aria-label="Момент сердечного цикла на графике">
      <defs>
        <pattern id="gridBeat" width="15" height="13" patternUnits="userSpaceOnUse"><path d="M0 13V0H15" fill="none" stroke="currentColor" stroke-opacity=".18"/></pattern>
        <clipPath id="pulsePass"><rect id="traceWidth" width="0" height="67"/></clipPath>
      </defs>
      <rect width="300" height="67" fill="url(#gridBeat)" rx="4"/>
      <path id="beatLine" stroke="currentColor" fill="none" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" opacity=".42"/>
      <use href="#beatLine" clip-path="url(#pulsePass)"/>
      <path id="beatPassed" stroke="currentColor" fill="none" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#pulsePass)"/>
      <g id="beatLetters" font-size="10" font-weight="680" fill="currentColor"></g>
      <path id="beatCursor" d="M0 0V67" stroke="currentColor" stroke-opacity=".7" stroke-width="1.1"/>
      <circle id="beatHalo" r="6.8" fill="currentColor" opacity=".24"/>
      <circle id="beatDot" r="2.85" fill="currentColor"/>
    </svg>
  </div>`

export function electricalStage(ms){
  return ms>=740||ms<30?'ecg_p':ms<70?'ecg_pr':ms<155?'ecg_qrs':ms<255?'ecg_st':ms<395?'ecg_t':'sa_node'
}
const segment={ecg_p:'Зубец P',ecg_pr:'Сегмент PR',ecg_qrs:'Комплекс QRS',ecg_st:'Сегмент ST',ecg_t:'Зубец T',sa_node:'Сегмент TP'}
export class BeatChart{
  constructor(lesson,table){
    this.owner=lesson
    this.$=lesson.$
    this.ecg=smooth(table.trace)
    this.volume=smooth(table.volume)
    this.el=this.$('beatStrip')
    const on=(type,fn)=>this.el.addEventListener(type,fn,{signal:lesson.handle.signal})
    const seek=e=>{
      const r=this.el.getBoundingClientRect()
      if(!r.width)return
      const t=clamp((e.clientX-r.left)/r.width,0,1)*800
      this.go(this.isLV?t:(t+710)%800)
    }
    on('pointerdown',e=>{this.el.setPointerCapture(e.pointerId);seek(e)})
    on('pointermove',e=>{if(this.el.hasPointerCapture(e.pointerId))seek(e)})
    on('keydown',e=>{
      const now=lesson.time*800
      const ms=({ArrowLeft:now-5,ArrowDown:now-5,ArrowRight:now+5,ArrowUp:now+5,Home:0,End:800})[e.key]
      if(ms==null)return
      e.stopPropagation()
      e.preventDefault()
      this.go(ms)
    })
    this.display(false)
  }
  go(ms){
    this.owner.play(false)
    this.owner.seek(clamp(ms/800,0,1))
  }
  display(lv){
    const $=this.$
    this.isLV=lv
    this.owner.button('chart-lv').setAttribute('aria-pressed',String(lv))
    this.owner.button('chart-ecg').setAttribute('aria-pressed',String(!lv))
    $('beatChart').classList.toggle('volume',lv)
    const points=[]
    for(let i=0;i<=400;i++)points.push([i*.75,this.y(lv?i*2:i*2-90).toFixed(2)])
    const path='M'+points.map(p=>p.join(' ')).join('L')
    for(const id of ['beatLine','beatPassed'])$(id).setAttribute('d',path)
    $('beatLetters').innerHTML=lv?'<text x="58" y="12">132</text><text x="127" y="49">62</text>':
      '<text x="26" y="32">P</text><text x="81" y="12">QRS</text><text x="151" y="25">T</text>'
    this.update(this.owner.time*800)
  }
  y(ms){return this.isLV?55-.58*(this.volume(ms)-60):48-39*this.ecg(ms)}
  update(ms){
    const $=this.$,lv=this.isLV
    // Put the P wave just left of mechanical t = 0 so it stays intact.
    const t=lv?ms:(ms+90)%800
    const x=t*.375,y=this.y(lv?ms:t-90)
    $('beatReading').textContent=lv?'≈ '+Math.round(this.volume(ms))+' мл':segment[electricalStage(ms)]
    $('traceWidth').setAttribute('width',x)
    $('beatCursor').setAttribute('transform','translate('+x+' 0)')
    for(const id of ['beatDot','beatHalo'])$(id).setAttribute('transform','translate('+x+' '+y+')')
    this.el.setAttribute('aria-valuenow',Math.round(ms))
    this.el.setAttribute('aria-valuetext',Math.round(ms)+' мс, '+$('beatReading').textContent)
  }
}
