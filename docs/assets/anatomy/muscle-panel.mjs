import {asset,esc,icon} from './icons.mjs'
import {norm,containsWord,regions} from './library.mjs'
import {routeButton as button,respiratory,papillary} from './routes.mjs'
import {sourceMarkup} from './plates.mjs'
import {muscleName} from './contraction.mjs'

const link=(action,id,title,note='',symbol='next',preview='')=>`<button class="example" data-route="${action}" data-value="${esc(id)}">
  ${preview}<span><b>${esc(title)}</b>${note?'<small>'+esc(note)+'</small>':''}</span>${icon(symbol,16)}</button>`

// Each frame was rendered from the same contraction at a shared point
// in the cycle. The atlas IDs are stable across the desktop and phone UIs.
const tile=id=>`<i aria-hidden="true" style="background-position:${-(id%21)*64}px ${-Math.floor(id/21)*48}px"></i>`

export function muscleTools(ex){
  return button('compare-muscle','compare','Сравнить',true,'aria-pressed="false"')+
    button('rest-outline','eye',ex.eye?'Контур':'Контур покоя',true,'aria-pressed="true"')+
    button('guide-line','route',ex.eye?'Пучок':'Ход волокон',true,'aria-pressed="false"')+
    (ex.eye?button('eye-section','section','Срез',true,'aria-pressed="false"'):'')+
    button('muscle-light','studio','Повернуть свет')
}

function related(m){
  const p=m.info.get(m.selected)
  if(m.exercise.eye)return `<h3>Аккомодация</h3>
    <p>Включи «Срез», чтобы измерить толщину хрусталика. Голубым показан хрусталик, светлыми нитями — ресничный поясок.</p>
    ${link('record',p.id,'Показать в атласе','','anatomy')}`
  const actions=m.exercises.filter(e=>e.agonists.includes(p.id))
  const movement=actions.map(e=>link('exercise',e.id,e.ru,'','move')).join('')+
    (respiratory(p)?link('breath',p.id,'Движение при дыхании','','move'):'')
  return (movement?`<h3>В движении</h3>${movement}`:'')+
    `<h3>Изучить подробнее</h3>${p.routes?.motor?link('command',p.id,'Путь импульса к мышце','','pulse'):''}
    ${link('micro',p.id,'Сокращение саркомера','','scope')}
    ${link('record',p.id,'Показать в атласе','','anatomy')}`
}

export function musclePanel(m){
  const p=m.info.get(m.selected),e=m.exercise
  return `<button data-route="muscles" class="joint-choose" aria-label="Сменить мышцу. ${esc(e.ru)}">
      <span><small>${esc(regions[p.group][0])}</small><b>${esc(e.ru)}</b></span>${icon('down',16)}</button>
    <div id="routeSteps" class="muscle-steps">
      <small lang="la">${esc(p.la)}</small>
      <p>${esc(e.action)}</p>
      ${related(m)}
    </div>`
}

export function muscleDetail(m){
  const p=m.info.get(m.selected),e=m.exercise
  m.owner.dialog(e.ru,`<div class="route-reading">
    <small lang="la">${esc(p.la)}</small><p>${esc(e.action)}</p>
    <div class="source">${sourceMarkup(e.ref)}</div>
    ${e.eye?`<h3>При взгляде вблизи</h3>
      <p>Ресничное кольцо сужается. Натяжение пояска уменьшается, и хрусталик становится толще. При расслаблении хрусталик снова уплощается. Показатель «Толщина» относится к изменению толщины хрусталика вдоль оптической оси.</p>
      <p>Красные сектора на модели HRA условно разделяют пучки одной кольцевой мышцы. Линия отмечает направление круговых волокон. На срезе линейка измеряет толщину хрусталика вдоль оси модели.</p>
      <p>Ориентиром служат средние изменения при МРТ у молодых взрослых. В модели диаметр по круговой линии уменьшается примерно на 0,43 мм, толщина хрусталика увеличивается на 0,34 мм. Время условное.</p>
      <div class="source">Изменения хрусталика и ресничного тела при аккомодации, 2018. ${sourceMarkup('https://pmc.ncbi.nlm.nih.gov/articles/PMC5846530/')}</div>`:''}
    ${e.companions.length?'<p>Обе половины показаны вместе, чтобы было видно их совместное движение.</p>':''}
    <p>Голубой контур показывает форму в покое. В режиме «Сравнить» обе модели показаны в одном масштабе. Золотая линия показывает примерный ход пучка. Рядом с фазой указано, как меняется длина этой линии относительно положения в покое.</p>
    <p>Направление тяги и изменение формы показаны схематично. Ползунок показывает долю движения в анимации. По нему нельзя определить силу или точное укорочение мышцы.</p>
    ${related(m)}
  </div>`)
}

export function musclePicker(m){
  const rows=m.a.data.parts.filter(p=>m.dataSet.parts[p.id]?.type||papillary(p)||p.label==='ciliary_muscle').map(p=>({
    p,name:muscleName(p),search:p.search+' '+norm(muscleName(p))}))
  rows.sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  m.owner.dialog('Выберите мышцу',`<div class="route-filter"><div>${icon('search',17)}
    <input id="muscleSearch" type="search" autocomplete="off" placeholder="Например, бицепс или masseter" aria-label="Найти мышцу по русскому или латинскому названию"></div></div>
    <div class="muscle-filter">
      <select id="muscleRegion" aria-label="Область тела">${Object.entries(regions).filter(([id])=>id==='all'||rows.some(({p})=>p.group===id))
        .map(([id,[label]])=>`<option value="${id}">${esc(label)}</option>`).join('')}</select>
      <span id="muscleCount" role="status"></span>
    </div>
    <div class="route-reading motion-examples" id="muscleChoices"></div>`)
  const $=m.$,input=$('muscleSearch'),region=$('muscleRegion'),list=$('muscleChoices')
  list.style.setProperty('--muscle-tiles','url("'+asset('muscle-grid.webp')+'")')
  const filter=()=>{
    const words=norm(input.value).split(' ').filter(Boolean)
    const matches=rows.filter(({p,search})=>(region.value==='all'||p.group===region.value)&&words.every(w=>containsWord(search,w)))
    $('muscleCount').textContent=matches.length+' из '+rows.length
    list.innerHTML=matches.length?matches.map(({p,name})=>link('choose-muscle',p.id,name,p.la,m.selected===p.id?'check':'next',
      p.layer==='muscle'?tile(p.id-1000):`<em>${icon(papillary(p)?'heartbeat':'eye',23)}</em>`)).join(''):
      '<p class="route-status">Нет совпадений. Попробуйте часть названия или другую область тела.</p>'
    list.scrollTop=0
  }
  filter()
  input.addEventListener('input',filter)
  region.addEventListener('change',filter)
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key==='ArrowDown'){
      e.preventDefault()
      const first=list.firstElementChild
      if(e.key==='Enter')first?.click()
      else first?.focus()
    }
  })
  list.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
    e.preventDefault()
    if(e.key==='ArrowDown')e.target.nextElementSibling?.focus()
    else (e.target.previousElementSibling||input).focus()
  })
  if(!m.a.compact)input.focus({preventScroll:true})
}
