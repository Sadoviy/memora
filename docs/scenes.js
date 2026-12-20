'use strict'
// A common coordinate system keeps each plate independent of viewport density.
const MemoraArt = (() => {
  const repeat = (count, draw) => Array.from({length:count}, (_,i)=>draw(i)).join('')
  const svg = (box, content, cls='') => `<svg aria-hidden="true" focusable="false" class="${cls}" preserveAspectRatio="xMidYMid ${cls==='landscape'?'slice':'meet'}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`
  function landscape(){
    let seed=119
    const random=()=> (seed=seed*16807%2147483647)/2147483647
    const pine=`<path id="pine" d="M0 0 -3 13 -1 12 -6 22 -3 21 -9 34 -5 32 -11 43 -6 42 -14 54 -8 52 -17 65 -9 63 -18 74 -11 72 -22 88 -4 82 -1 83 -1 100 2 100 3 82 20 86 13 74 18 76 9 62 16 66 8 52 13 55 6 41 11 44 5 31 9 34 3 20 6 22 2 12 3 13Z"/>`
    const forest=(x,y,n,step,slope,maxHeight,fill)=>`<g fill="${fill}">${repeat(n,i=>{
      const h=(.13+random()**3)*maxHeight*(1-i/n*.88)
      return `<use href="#pine" transform="translate(${(x+step*i).toFixed(1)} ${(y+slope*i-h).toFixed(1)}) scale(${(h/145).toFixed(2)} ${(h/100).toFixed(2)})"/>`
    })}</g>`
    const ridge=(points,fill)=>{
      const line=(x,y,a,b)=>a-x<5?`L${a|0} ${b|0}`:((cx,cy)=>line(x,y,cx,cy)+line(cx,cy,a,b))((x+a)/2,(y+b)/2+(random()-.5)*Math.pow(a-x,.67))
      return `<path fill="${fill}" d="M${points[0]}${points.slice(1).map((p,i)=>line(...points[i],...p)).join('')}V297H0Z"/>`
    }
    const shapes=[
      ridge([[0,140],[505,142],[576,111],[658,153],[717,149],[776,124],[849,176],[900,183],[1007,144],[1063,165],[1200,81]],'#b14e48'),
      ridge([[0,172],[425,100],[565,172],[680,160],[741,197],[783,182],[862,208],[960,179],[1003,193],[1100,123],[1200,91]],'#843843'),
      ridge([[0,117],[441,110],[550,148],[674,198],[733,202],[849,233],[982,206],[1068,177],[1145,161],[1200,126]],'#522537'),
      ridge([[0,95],[321,86],[561,190],[653,211],[815,258],[953,254],[1142,189],[1200,182]],'#351b2b')
    ].join('')
    return svg('0 0 1200 360',`
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#802033"/><stop offset=".46" stop-color="#ec5647"/><stop offset=".76" stop-color="#ffb675"/><stop offset="1" stop-color="#c33936"/></linearGradient>
        <radialGradient id="aura"><stop stop-color="#ffd587"/><stop offset="1" stop-color="#fa3a25" stop-opacity="0"/></radialGradient>
        <linearGradient id="sol" x2="0" y2="1"><stop stop-color="#fff3cd"/><stop offset="1" stop-color="#ff9a61"/></linearGradient>
        <linearGradient id="lake" x2="0" y2="1"><stop stop-color="#e96953"/><stop offset="1" stop-color="#441529"/></linearGradient>
        <linearGradient id="shade"><stop stop-color="#170f19"/><stop offset=".57" stop-color="#230f1b" stop-opacity=".85"/><stop offset="1" stop-color="#3b0d1d" stop-opacity="0"/></linearGradient>
        ${pine}
      </defs>
      <path fill="url(#sky)" d="M0 0h1200v360H0z"/>
      <ellipse cx="872" cy="152" rx="415" ry="265" fill="url(#aura)"/>
      <g class="solar"><circle cx="871" cy="156" r="103" fill="url(#sol)"/>
        <g fill="none" stroke="#ffd398" opacity=".34"><circle cx="871" cy="156" r="125"/><circle cx="871" cy="156" r="132" stroke-dasharray="1 9"/></g>
      </g>
      <g class="clouds" fill="#ffb67c" opacity=".32">
        <path d="M520 82q50-5 98-3 72-12 91-1l62 4zm167 7 110 2-55 2zm240 39q49-5 80-3 68-15 115 0l38 3zm65-57 150-3-69 6zM373 50l111-5 43 1 36 4z"/>
      </g>
      ${shapes}
      <path fill="url(#lake)" d="M0 256H1200V360H0z"/>
      <g fill="#ffc48b" class="ripples">${repeat(64,i=>{
        const w=2+random()*55
        return `<rect x="${(870+(random()-.5)*(28+i*2)-w/2)|0}" y="${256+(i*1.6|0)}" height="${random()>.7?2:1}" width="${w|0}" opacity="${(.2+random()*.6).toFixed(2)}"/>`
      })}</g>
      <g fill="#361927">
        <path d="M0 130 446 160 624 222 717 259 844 266 629 268 0 330zM1200 140 1066 225 966 253 895 258 1200 266z"/>
        ${forest(524,199,92,2.4,.74,55,'#361927')}
        ${forest(1200,184,96,-2.5,.84,56,'#361927')}
      </g>
      <g fill="#201322">
        <path d="M0 96 436 182 716 282 808 296 693 298 544 360 0 360zM1200 187 1076 241 948 285 918 286 1200 294z"/>
        ${forest(1200,193,101,-2.42,.97,125,'#201322')}
        ${forest(530,222,70,3,.97,76,'#201322')}
      </g>
      <g fill="#130f19"><path d="M0 225 666 312 720 341 857 360H0ZM1200 225 1121 283 1021 319 894 360H1200Z"/>
        ${forest(1210,295,58,-3.6,.8,191,'#130f19')}
        ${forest(632,347,22,4,.1,142,'#130f19')}
        <use href="#pine" transform="translate(1165 82) scale(1.7 2.4)"/>
        <use href="#pine" transform="translate(1113 169) scale(1.05 1.65)"/>
        <use href="#pine" transform="translate(699 222) scale(.8 1.3)"/>
      </g>
      <path fill="url(#shade)" d="M0 0h739v360H0Z"/>
      <g fill="#401a24" class="flock">${[[718,98,1.1],[753,113,.65],[774,86,.88],[736,73,.53],[804,109,.45],[791,64,.38]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-19-7Q-8-7 0 0Q5-11 19-9Q6-7 1 4L-2 3Q-7-4-19-7"/>`).join('')}</g>
      <g class="boat"><path fill="#2a1420" d="M857 305h34l-7 4h-21zm16-30v29h-1z"/><path fill="#ffdfae" d="M871 278q-4 18-14 25h14zm4 6q6 11 12 17l-12 2z"/></g>`,'landscape')
  }
  function orrery(){
    return svg('0 0 480 410',`<defs>
      <pattern id="engrave" width="3" height="3" patternTransform="rotate(32)" patternUnits="userSpaceOnUse"><path stroke="currentColor" d="M0 0v3"/></pattern>
      <radialGradient id="orb" cx=".28" cy=".24" r=".75"><stop stop-color="#ffab70"/><stop offset=".6" stop-color="#ee5037"/><stop offset="1" stop-color="#9c2026"/></radialGradient>
    </defs>
    <g transform="translate(240 206)" stroke="currentColor" fill="none">
      <circle r="177"/><circle r="171" stroke-width=".65"/><circle r="137" stroke-dasharray="2 4"/>
      <path d="M-196 0h392M0-196v392" opacity=".6"/>
      <g class="zodiac">${repeat(120,i=>`<path transform="rotate(${3*i})" d="M0 -171v${i%10===0?16:i%5===0?10:4}"/>`)}
      ${repeat(12,i=>`<path fill="currentColor" transform="rotate(${30*i}) translate(0 -147)" d="M0-4 2 0 0 4-2 0Z"/>`)}</g>
      <g transform="rotate(-32)"><ellipse rx="222" ry="69"/><ellipse rx="210" ry="56" stroke-width=".7"/>
       <circle cx="190" cy="-36" r="16" fill="var(--paper)"/><circle cx="190" cy="-36" r="16" fill="url(#engrave)"/>
       <circle cx="-173" cy="42" r="10" fill="currentColor"/>
      </g>
      <g class="clockwork"><circle r="114" stroke-width=".7"/><circle cx="114" r="8" fill="currentColor"/>
        <circle cy="-114" r="25" fill="var(--paper)"/><circle cy="-114" r="25" fill="url(#engrave)"/>
        <path d="M0 -139a25 25 0 1 0 0 50q-22-25 0-50" fill="currentColor"/>
      </g>
      <g class="rays">${repeat(60,i=>`<path transform="rotate(${6*i})" d="M0 -64v-${i%2===0?29:13}" stroke-width="${i%2===0?1.2:.6}"/>`)}</g>
      <circle r="56" stroke="none" fill="url(#orb)"/><circle r="56" fill="url(#engrave)" opacity=".42"/>
      <path d="M-185 136C-96 132 149-26 188-102" stroke="var(--paper)" stroke-width="7"/><path d="M-185 136C-96 132 149-26 188-102"/>
      ${[[165,106,1],[-151,-116,.8],[-165,72,.5],[111,-58,.65],[-125,-61,.46],[-203,-49,.5],[205,11,.73]].map(([x,y,k])=>`<path transform="translate(${x} ${y}) scale(${k})" fill="currentColor" d="M0-20Q2-2 15 0 2 2 0 20-2 2-15 0-2-2 0-20"/>`).join('')}
    </g>`,'orrery')
  }
  function wire(){
    return svg('-190 -190 380 380',`<g fill="none" stroke="currentColor" stroke-width="1.15">${repeat(68,i=>`<ellipse rx="155" ry="64" cx="9" transform="rotate(${i*180/68}) skewX(${23*Math.sin(i*Math.PI/34)})"/>`)}</g>`,'wire')
  }
  function plate(subject){
    const type=/матем|алгеб|геом|физик/.test(subject)?'geo':/англ|язык|литер/.test(subject)?'type':/биол|природ/.test(subject)?'leaf':'book'
    const content={
      geo:`<g fill="none" stroke="currentColor" stroke-width="1.45" transform="translate(90 90) rotate(-35)">${repeat(24,i=>`<ellipse rx="69" ry="31" transform="rotate(${i*7.5})"/>`)}</g>`,
      type:`<text x="90" y="126" font-family="Literata,Georgia,serif" font-size="99" text-anchor="middle" fill="currentColor" letter-spacing="-8">Aa</text><path d="M24 49H163M24 78H163M24 127H163M69 26V154M114 26V154" stroke="currentColor" stroke-dasharray="2 3"/>`,
      leaf:`<g fill="none" stroke="currentColor" stroke-width="1.45" transform="rotate(25 90 90)">
        <path d="M90 13C28 49 15 109 90 149 160 120 150 61 90 13ZM90 17Q85 105 93 169" stroke-width="3"/>
        ${repeat(15,i=>{let y=27+i*8,w=43*Math.sin(Math.PI*(i+1)/17)**.8;return `<path d="M89 ${y+7} Q${89-w*.38} ${y} ${89-w} ${y-6} M89 ${y+7} Q${89+w*.5} ${y+2} ${89+w} ${y-6}"/>`})}</g>`,
      book:`<g fill="none" stroke="currentColor" stroke-width="2" transform="translate(89 95) rotate(12)">${repeat(12,i=>`<rect width="79" height="99" y="-53" x="-35" rx="7" transform="rotate(${-i*4} 10 46)"/>`)}</g>`
    }
    return svg('0 0 180 180',content[type],'plate')
  }
  return {landscape,orrery,wire,plate}
})()
