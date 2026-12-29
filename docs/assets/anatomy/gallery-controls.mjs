export function controls(host,root){
  const $=id=>root.getElementById(id)
  const clean=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/([тсл])(?=\d)/g,s=>({т:'t',с:'c',л:'l'})[s]).replace(/[^a-zа-я0-9]+/g,' ').trim()
  const input=$('query'),group=$('group'),list=$('entries'),rows=Array.from(list.querySelectorAll('a'))
  const stem=w=>w.length>=5?w.replace(/(ая|ый|ой|ое|ую|ие|ые|ого|его|ам|ом|ей|ия|иям|ы|а|и|у|е|ь)$/,''):w
  function filter(reset=true){
    const words=clean(input.value).split(' ').filter(Boolean).map(w=>stem(w).length>3?stem(w):w)
    let n=0
    for(const node of rows){
      const show=(group.value==='all'||group.value===node.dataset.group)&&words.every(w=>node.dataset.words.includes(w))
      node.hidden=!show
      if(show)n++
    }
    $('amount').textContent=n===rows.length?n:n+' из '+rows.length
    $('empty').hidden=!!n
    $('reset').hidden=!input.value&&group.value==='all'
    if(reset)list.scrollTop=0
  }
  input.addEventListener('input',()=>filter())
  group.addEventListener('change',()=>filter())
  $('reset').onclick=()=>{group.value='all';input.value='';filter();input.focus()}
  input.onkeydown=e=>{
    if(e.isComposing)return
    const first=rows.find(p=>!p.hidden)
    if(e.key==='Enter'||e.key==='ArrowDown'){
      e.preventDefault()
      if(e.key==='Enter')first?.click()
      else first?.focus()
    }
  }
  list.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
    const visible=rows.filter(p=>!p.hidden),i=visible.indexOf(e.target)
    if(i<0)return
    e.preventDefault()
    if(e.key==='ArrowUp')(visible[i-1]||input).focus()
    else visible[i+1]?.focus()
  })
  const player=$('player'),video=player.querySelector('video')
  $('watch').onclick=()=>{if(!video.src)video.src=video.dataset.src;host.setAttribute("modal","");player.showModal();video.play().catch(()=>{})}
  player.addEventListener('close',()=>video.pause())
  $('browse').onclick=()=>{host.setAttribute('modal','');$('catalog').showModal();$('catalog').scrollTop=0}
  for(const dlg of [player,$('catalog')]){
    dlg.querySelector('.close').onclick=()=>dlg.close()
    dlg.addEventListener('close',()=>host.removeAttribute('modal'))
    dlg.addEventListener('click',e=>{
      if(e.target!==dlg)return
      const r=dlg.getBoundingClientRect()
      if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)dlg.close()
    })
  }
  filter(false)
}
