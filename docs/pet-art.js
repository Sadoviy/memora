const MemoArt = (() => {
  // The portrait and all fitted garments share the same 720 × 580 coordinates.
  const path = (d, fill, stroke = 'none', width = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
  const line = (d, color, width) => path(d,'none',color,width)
  const oval = (cx,cy,rx,ry,fill,stroke = 'none',w = 3) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const dot = (x,y,r,fill,stroke,w) => oval(x,y,r,r,fill,stroke,w)
  const rect = (x,y,width,height,r,fill,stroke = 'none',w = 3) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const at = (x,y,art,scale=1,angle=0) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`
  const mirror = art => art+`<g transform="translate(720 0) scale(-1 1)">${art}</g>`
  const repeat = (count,fn) => Array.from({length:count},(_,i)=>fn(i)).join('')

  const milk='#fff2ce', gold='#ffca4c', wood='#4d253b88', ink='#5d2b37'
  const twinkle = (x,y,r,color=milk) => at(x,y,path('M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12',color),r/12)
  const star = (x,y,r,fill=gold,stroke='#9a492d') => at(x,y,
    path('M-3-9Q0-15 3-9L5-5L10-4Q16-3 11 2L8 5L8.7 10Q9 15 4 12L0 10L-5 12Q-10 15-9 9L-8 5L-11 2Q-16-3-10-4L-5-5Z',fill,stroke,1.3)+
    line('M-8-1L-3-2L0-7','#fff6bd',2),r/13)
  const paint = name => `url(#memo-${name})`
  const group = (name,art) => `<g class="memo-${name}">${art}</g>`
  const soft = (art,r=3) => `<g filter="${paint('blur'+r)}">${art}</g>`
  const stops=colors=>colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')
  const grad=(name,colors,radial=false) => radial ?
    `<radialGradient id="memo-${name}">${stops(colors)}</radialGradient>` :
    `<linearGradient id="memo-${name}" x2="0" y2="1">${stops(colors)}</linearGradient>`
  const round=(id,colors,x=.4,y=.28,r=.76) =>
    `<radialGradient id="memo-${id}" cx="${x}" cy="${y}" r="${r}">${stops(colors.split(' '))}</radialGradient>`

  const gradients = [
    round('fur','#ffda91 #ffa951 #ff823f #e36038 #ad3c36',.41,.2,.79),
    round('rim','#fff1a000 #fff1a000 #ffb08311 #ffab4a44 #ffe7a7d9',.48,.57,.57),
    round('inner','#ffba98 #fc8577 #d34f52 #a63947',.55,.76,.76),
    round('tuft','#fffcec #ffe9ba #ffce8b'),
    round('face','#fffdf0 #fff4d8 #ffe1b3 #fab497 #ed8a60',.46,.39,.69),
    round('cheek','#ff7172bf #ff8880b0 #ff988400',.5,.5,.5),
    round('muzzle','#fffdf6 #fff6db #ffe8c8',.48,.27,.68),
    round('iris','#ffdf81 #f9a045 #894333 #3a202e #2a1a2a',.51,.92,.78),
    round('nose','#ce7061 #8e3f40 #582239'),
    round('belly','#ffe8a6 #ff9a4e #e96733 #bd3931'),
    round('paw','#fffdeb #fff3d4 #ffdbad #d78163',.43,.34,.68),
    round('tail','#ffdb71 #ffa54b #f77836 #d84735 #952f37',.52,.38,.7),
    round('glow','#fff6b8bf #ffcd6760 #ffc44a00',.5,.5,.5),
    round('brass','#fffcbd #ffde63 #ffad2e #e87423 #ac3d29'),
    round('gem','#ffd1b8 #ff716e #ce2553 #7b2046'),
    round('shade','#36243a00 #23122e05 #24112780',.5,.46,.66),
    grad('page',['#fffceb','#ffe5ae']),
    grad('light',['#ffd580be','#ffc96500']),
    ...[3,7].map(r=>`<filter id="memo-blur${r}" x="-75%" y="-75%" width="250%" height="250%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${r}"/></filter>`)
  ]
  const enamel=(x,y,r)=>star(x,y,r,paint('brass'),'#a4522b')
  const ball=(x,y,r,fill)=>dot(x,y,r,fill,'#65233599',1.8)+oval(x-r*.32,y-r*.4,r*.27,r*.15,'#ffffdfb3')

  function eyes(){
    const socket=path('M270 253C268 231 277 211 299 211C315 212 330 225 328 250Q325 282 297 282Q275 282 270 253Z','#c45c4644')
    const eye = x=>at(x,247,
      oval(0,0,26,32,'#fff6d8')+
      oval(0,-2,25,31,paint('iris'),'#512934',2.8)+
      oval(-1,-6,20,24,'#2c1928')+
      path('M-24-11C-14-36 13-38 23-11Q0-23-24-4Z','#72526573')+
      line('M-19 13Q-5 33 16 17','#ffc75f',3)+
      dot(-9,-14,8.4,'#fffef7')+dot(9,3,4,'#fff8e9')+dot(12,-18,2.4,'#fff8e9b3')+
      twinkle(1,21,3.8,'#fffddb'))
    return group('eyes',soft(mirror(socket))+eye(299)+eye(421))+
      group('smile',mirror(line('M276 253Q296 224 320 251','#592539',8)+
        line('M280 257Q300 237 315 254','#f4ac78',2.7)))
  }
  function ears(){
    const outline='M223 223C209 188 208 106 236 84C251 72 305 105 327 147L300 208Z'
    return path(outline,paint('fur'),'#8c3932',3.5)+path(outline,paint('rim'))+
      path('M237 211C226 183 219 120 242 105Q256 94 310 150L297 181Z',paint('inner'),'#df593b',4)+
      line('M231 147Q229 97 248 103Q269 109 292 134','#ffce80',4)+
      path('M234 194Q230 169 235 146Q244 149 250 156Q249 141 255 134Q266 138 271 151L277 141L294 166L278 193Z',paint('tuft'))+
      line('M221 135Q224 104 237 92','#fff2bc',4)
  }
  function face(hat){
    const silhouette='M213 230C219 162 277 124 360 124S501 162 507 230Q510 241 515 247Q519 253 511 253Q526 280 514 289L502 297Q512 296 506 303C478 334 429 346 360 346S242 334 214 303Q208 296 218 297L206 289Q194 280 209 253Q201 253 205 247Q210 241 213 230Z'
    const mask='M212 267C227 232 245 189 288 189C332 189 336 232 360 233C384 232 388 189 432 189C475 189 493 232 508 267L496 264Q504 276 514 280Q511 292 487 297L499 299Q472 338 360 340Q248 338 221 299L233 297Q209 292 206 280Q216 276 224 264Z'
    const tuft=path('M312 133Q329 118 352 115L346 128Q376 110 391 118L380 131L404 131Q388 151 355 152Q322 152 312 133Z',paint('light'))+
      line('M322 129Q332 120 347 119M361 125Q372 117 386 119','#ffedb9',3)
    const mark=path('M328 153C330 143 341 143 345 148L360 163L375 148C379 143 390 143 392 153L395 170Q395 182 385 175L378 168L366 182Q360 190 354 182L342 168L335 175Q325 182 325 170Z',paint('tuft'))
    const stripe=path('M221 203Q226 193 232 189Q249 195 257 207Q245 212 221 203ZM216 225L219 214Q236 214 242 222Q238 229 216 225Z','#c9552c')
    const faceLight=mirror(line('M222 205Q237 159 288 143','#ffd275',5)+
      line('M246 207Q259 193 273 193','#fff7cc',3))
    const cheek=oval(254,273,34,19,paint('cheek'))+
      line('M246 270l-2 4M254 270l-2 4M262 270l-2 4','#ffdcbd',2.7)+
      line('M230 262Q207 255 185 263M232 279Q206 280 191 294','#8c4239',3.7)
    const muzzle=soft(oval(360,285,32,14,'#dc814733'))+path('M360 260Q392 251 395 279C395 299 369 303 360 294C351 303 325 299 325 279Q328 251 360 260Z',paint('muzzle'))+
      group('mouth',path('M344 280Q347 307 360 307Q373 307 376 280L360 275Z','#783043','#672639',3)+
        path('M350 296Q360 287 370 296Q359 315 350 296Z','#ff8d8c'))+
      line('M337 276Q346 292 360 276Q374 292 383 276M360 276V268','#602538',4.6)+
      path('M351 265C347 258 373 258 369 265Q360 281 351 265Z',paint('nose'),'#70303d',1.8)+
      oval(357,263,3,1.3,'#ffb79b')
    return mirror(ears())+
      path(silhouette,paint('fur'),'#863435',3.5)+path(silhouette,paint('rim'))+
      (!hat?tuft+mark:hat==='sprout'?mark:'')+mirror(stripe)+
      path(mask,paint('face'))+faceLight+
      mirror(line('M275 193Q286 185 296 188','#a5482c',5.5)+cheek)+
      eyes()+muzzle+(['pilot','frog','witch'].includes(hat)?'':enamel(473,184,11))
  }
  function tail(){
    const shape='M412 447C443 353 517 428 527 349C532 309 556 272 591 250Q602 244 600 257L596 292L628 282Q639 277 634 293C620 326 622 376 604 407C572 474 482 486 412 447Z'
    return path(shape,paint('tail'),'#843237',3.7)+
      path('M531 347C537 308 561 273 596 253L591 294Q591 300 597 297L632 285Q618 316 614 356L592 333L590 345L571 328L565 341L551 328Z',paint('paw'))+
      path('M525 373C554 351 593 371 602 399Q595 372 578 365Q551 352 528 360Z M511 391Q538 373 569 411Q542 393 494 401Z','#ac382d9c')+
      line('M541 316Q553 289 578 271','#fffde1',5)+
      line('M492 403Q506 398 514 390','#ffbb62',4)+
      path('M440 460Q561 481 604 395Q567 449 457 427Z','#ae393037')+
      path(shape,paint('rim'))
  }



  // The sleeve replaces the upper arm. Only the two paw tips sit inside the cuffs.
  // Keep the head above the collar and both feet above the hem in every pose.
  const fabric = {
    honey: ['#ffda79','#ffb43d','#df7626','#98412b','#ffefb0'],
    bow:   ['#a7ede1','#58c5b3','#28968c','#1d5464','#e4ffe5'],
    sailor:['#91c5eb','#4b8ac6','#31599b','#2d315b','#f5f8ee'],
    magic: ['#ae92f2','#7359bc','#533890','#36234f','#ffdb71'],
    space: ['#fffefa','#f7e7d4','#b1bad3','#54557e','#ffffff'],
    kerchief:['#ff9171','#f64a46','#cf283f','#80233a','#ffd292']
  }
  for(const [id,[hi,base,shade,rim]] of Object.entries(fabric)) {
    gradients.push(round(id,[hi,base,base,shade,rim].join(' '),.4,.31,.79))
    gradients.push(grad(id+'-knit',[shade,base,hi,base,shade]))
  }
  function foot(){
    return path('M258 457Q255 438 276 427Q302 411 324 440C340 462 326 482 294 482Q258 482 258 457Z',paint('paw'),'#a3503e',3.3)+
      line('M263 448Q266 438 282 432','#fffee1',4)+
      line('M277 461Q273 469 278 474M290 463Q286 472 292 478','#cc8060',3.4)
  }
  function paw(){
    return path('M269 396Q265 379 285 374Q301 371 314 394C331 427 292 442 274 411Z',paint('paw'),'#9f4b39',3)+
      path('M269 397Q280 390 309 383L313 396Q291 392 274 411Z','#bc5d4133')+
      line('M281 407Q282 416 290 421M292 404Q295 415 303 418','#dc956f',3)
  }
  function scarf(){
    return path('M421 336C450 320 470 320 487 333L477 347L482 367Q449 366 425 351Z',paint('kerchief'),'#99233e',3)+
      line('M447 346L467 340','#ab233b',3)+
      path('M274 315Q360 354 446 315Q445 342 427 354C401 369 386 391 366 402Q360 405 354 402C331 389 312 363 286 354Q275 345 274 315Z',paint('kerchief'),'#a02a32',3)+
      path('M284 337Q361 370 436 337Q383 377 332 368Z','#9a233753')+
      line('M299 349Q361 375 417 348','#ff8a6c',4)+
      line('M312 362L357 395Q360 397 363 395L406 361','#ffb37c',2)+enamel(360,378,13)
  }
  function bare(id) {
    return path('M277 318Q236 446 315 461Q360 474 405 461Q484 446 443 318Z',paint('belly'),'#893635',3.6)+
      oval(360,405,66,56,paint('paw'))+
      mirror(soft(oval(292,411,33,22,'#89303751'))+
        path('M292 311Q241 344 262 396Q276 426 300 406Q318 392 303 370L298 354',paint('belly'),'#a84332',3)+
        path('M265 392Q266 381 275 383L277 376L287 380L296 374Q307 376 314 394C331 427 292 442 274 411Q268 404 265 392Z',paint('paw'))+
        line('M266 392Q264 410 286 424Q321 442 318 404M281 408Q282 416 290 421M293 405Q296 415 303 418','#c36952',2.8))+
      (id==='kerchief'?soft(path('M290 344H430L359 414Z','#932e3660'),7)+scarf():'')
  }
  const jumper='M285 311Q360 282 435 311C458 332 459 389 454 422Q452 441 425 453Q360 476 295 453Q268 441 266 422C261 389 262 332 285 311Z'
  function cuff(id){
    const [,,shade,rim,edge]=fabric[id]
    return path('M255 388Q271 372 302 370L310 386Q280 390 264 407Q255 403 255 388Z',paint(id+'-knit'),rim,2.4)+
      repeat(8,i=>line(`M${260+i*5.7} ${389-i*3+i*i*.133}l5 11`,shade+'a6',1.8))+
      line('M265 403Q277 391 305 385',edge,2)
  }
  function sleeve(id){
    const [hi,,shade,rim,edge]=fabric[id]
    const shoulder='M296 313Q265 314 254 344Q240 369 254 390Q275 391 303 374Q304 360 299 347'
    let detail=''
    if(id==='sailor')detail=line('M254 356Q272 343 299 345M250 374Q271 360 301 361',edge,6)
    if(id==='space')detail=path('M253 356L272 347L282 365L251 375Z',paint('sailor'),rim,1.8)+enamel(265,361,6)
    if(id==='magic')detail=twinkle(271,354,11,edge)+dot(282,360,3,edge)
    return path(shoulder,paint(id),rim,3.2)+
      path('M251 375Q275 365 301 366Q293 377 256 390Z',shade+'88')+
      line('M258 345Q251 357 253 366',hi,4)+
      line('M301 355Q294 364 282 367M256 378L270 370',shade,2.6)+detail+cuff(id)
  }
  function neckline(id){
    const [,,,rim,edge]=fabric[id]
    if(id==='sailor')return path('M287 316L360 356L433 316L424 348L360 379L296 348Z',paint('space'),rim,3)+
      line('M296 327L302 343L360 371L418 343L424 327','#34669b',4)+
      path('M354 362Q352 381 330 397L345 396L349 405Q361 389 361 379Q366 398 383 403L381 394L394 390Q373 384 366 363Z',paint('kerchief'),'#923441',2.6)+
      rect(349,357,22,18,8,paint('kerchief'),'#8f2939',2)
    if(id==='magic')return path('M278 319Q332 351 360 350Q388 351 442 319L433 347Q391 370 360 371Q329 370 287 347Z',paint(id+'-knit'),rim,3)+
      line('M287 343Q360 386 433 343',edge,3)+ball(360,366,18,paint('brass'))+ball(360,366,11,paint('gem'))
    if(id==='bow')return path('M277 317Q360 349 443 317L411 368L360 352L309 368Z',paint('space'),rim,2.5)+
      path('M360 356C316 317 302 387 341 371L360 362Q404 388 394 346Q391 331 360 356Z',paint('kerchief'),'#933447',3)+
      line('M336 351L351 357M384 351L369 357','#c63345',3)+ball(360,359,10,paint('brass'))
    return path('M284 312Q360 336 436 312L423 346Q359 376 297 346Z',paint(id+'-knit'),rim,2.5)+
      line('M300 344Q360 372 420 344',edge,3)
  }
  function shirtDetail(id){
    switch(id){
      case 'sailor':
        return repeat(4,i=>at(0,i*17,line('M286 365Q360 388 434 365','#fff4da',7)))
      case 'honey':
        return mirror(repeat(4,i=>at(0,16*i,line('M318 359l6 6 6-5M305 357l6 6 6-5','#bd54194a',3)+line('M319 357l5 5 5-4','#fff4a8a6',2))))+
          at(360,395,oval(0,4,30,30,'#ae511955')+dot(0,0,29,'#ffeaa6','#d47926',2)+
          oval(-6,-10,7,10,'#fffbe6','#9c5034',1.8)+oval(5,-9,7,10,'#fffbe6','#9c5034',1.8)+
          oval(-2,4,16,11,paint('brass'),'#823828',2)+line('M-9-5Q-13 6-9 12M-1-6Q-5 5-1 14','#713337',4)+
          dot(10,4,8,'#743538')+dot(13,2,1.8,'#fff4cd'),1,-15)
      case 'bow':
        return path('M366 347V455H351V347Z',paint('bow-knit'),'#347877',2)+
          [382,408,434].map(y=>ball(359,y,6,paint('brass'))).join('')+
          mirror(line('M309 427L331 409','#328175',6)+line('M308 425L330 407','#b7f5de',4))
      case 'magic':
        return path('M360 345Q345 402 310 444L360 455L410 444Q379 410 360 345Z','#38285f')+
          mirror(line('M359 362Q349 408 310 443','#ffdb76',3)+twinkle(329,383,10)+twinkle(315,410,6)+twinkle(346,430,8))+
          line('M354 410H366M360 404V416','#d8bcf8',2)
      case 'space':
        return rect(320,371,80,54,12,'#666185','#514d70',2)+rect(323,368,74,50,10,paint('space'),'#6a6384',2)+
          rect(330,376,60,19,6,'#403555')+line('M336 386H347L352 380L357 391L363 383L366 386H384','#6bffdf',2.2)+
          [paint('gem'),paint('brass'),paint('bow')].map((c,i)=>ball(336+15*i,406,5.2,c)).join('')+
          line('M377 405H385','#6f648a',3)
    }
  }
  function fitted(id,preview=false){
    const [hi,,shade,rim,edge]=fabric[id]
    const body=path(jumper,paint(id),rim,3.4)+
      path('M275 401Q294 436 360 433Q426 436 445 401Q455 451 360 454Q265 451 275 401Z',shade+'66')+
      mirror(line('M283 410Q296 427 322 428M286 405L304 412',shade,3))+
      shirtDetail(id)+
      path('M285 427Q360 450 435 427V446Q360 478 285 446Z',paint(id+'-knit'),rim,2.6)+
      line('M298 446Q360 469 422 446',id==='magic'?edge:hi,3)+
      repeat(19,i=>line(`M${297+i*7} ${433+11*Math.sin(i*Math.PI/18)}l${(9-i)*.3} 11`,rim+'70',1.9))
    return body+mirror(soft(oval(292,390,31,43,'#421e3e55'),7)+
      (preview?'':paw())+sleeve(id))+neckline(id)
  }
  function body(id){
    const jacket=id&&id!=='kerchief'
    return (jacket?fitted(id):bare(id))+
      mirror(soft(oval(301,440,34,11,'#4b20354d'))+foot())+
      soft(oval(360,330,92,28,'#54223866'),7)
  }



  gradients.push(
    round('leaf','#e4f494 #a9dc5a #5aa14d #357253'),
    round('emerald','#c6f890 #78c362 #2f9a69 #236c5d'),
    round('leather','#ffd594 #bf7040 #934637 #4b2434'),
    round('lens','#9dfbee #51c6da #277aa4 #283f71',.55,.91,.85),
    grad('green-wool',['#78a437','#cdf183','#8ac85d','#477848']),
    grad('crown',['#fff5a8','#ffce46','#ffa120','#ffcb4d','#cb4d23'])
  )
  const leaf = path('M0 0C-51 12-70-11-82-47C-37-52-4-41 0 0Z',paint('leaf'),'#357951',2.8)+
    path('M-3-3Q-50 9-79-44Q-27-23-3-3Z','#206f5b50')+
    line('M-3 0Q-28-25-63-36','#e9ffad',3)+
    line('M-57-43Q-35-42-24-34','#eeffc5',3)
  function hatArt(id,preview=false){
    if(!id)return ''
    const shadow=(x,y,w,h,angle=0)=>preview?'':at(x,y,soft(oval(0,0,w,h,'#78273373'),7),1,angle)
    switch(id){
      case 'sprout':
        return shadow(361,137,26,6)+line('M362 131Q360 98 352 79','#386548',11)+
          line('M361 131Q359 99 351 80','#83be46',6)+at(357,92,leaf,1,6)+
          `<g transform="translate(358 102) scale(-.84 .84) rotate(-8)">${leaf}</g>`+
          ball(301,61,6.6,paint('lens'))+ball(360,127,11,paint('brass'))
      case 'berry':
        return shadow(351,149,91,16,-7)+
          path('M264 142Q341 93 430 132L429 152Q378 135 276 173Z','#ab243c','#862038',2.6)+
          line('M278 168Q361 134 424 147','#f57059',3.3)+
          path('M331 74Q333 50 315 47Q311 33 324 35Q350 39 344 72Z',paint('kerchief'),'#8e2436',2.7)+
          path('M267 160C211 152 223 97 282 78C335 50 416 44 447 80C462 100 447 127 429 143Q373 111 267 160Z',paint('kerchief'),'#91203b',3.1)+
          path('M236 121Q245 152 289 133Q382 92 450 103Q446 129 429 143Q368 111 267 160Q236 153 236 121Z','#a3143433')+
          line('M246 108Q266 80 325 70','#ffac7b',6)+line('M336 68L350 65','#ffc297',4)+
          line('M338 64Q402 62 412 121M334 68Q297 90 300 139','#aa304744',3)+
          line('M265 148Q326 116 386 120','#ffb97670',2)+enamel(406,114,17)
      case 'frog':
        return shadow(360,163,110,27)+
          path('M254 158Q248 57 360 58Q472 57 466 158Z',paint('emerald'),'#27604a',3.6)+
          mirror(dot(304,69,32,paint('leaf'),'#377a51',3)+
            dot(304,69,23,paint('paw'),'#488449',2)+dot(305,70,13,'#442e35')+
            dot(301,65,4.7,'#fff')+oval(311,109,14,7,'#ffb197'))+
          line('M337 104Q360 122 383 104','#315439',5)+
          path('M248 157Q252 138 271 136Q360 115 449 136Q468 138 472 157Q479 189 458 185Q360 155 262 185Q241 189 248 157Z',paint('green-wool'),'#376345',3.4)+
          repeat(26,i=>line(`M${262+i*7.84} ${143-10*Math.sin(i*Math.PI/25)}l${(i-12.5)*.51} 33`,'#377b484f',3))+
          line('M263 146Q360 121 457 146','#efffba83',3.8)
      case 'crown':
        return shadow(359,143,69,10)+
          path('M294 55L332 91L360 34L388 91L426 55L415 145Q361 134 305 145Z',paint('crown'),'#b45227',3.8)+
          path('M301 71L332 101L358 49L357 132L311 137Z','#ffed825e')+
          path('M363 54L386 101L418 72L410 133L365 128Z','#ac3b2530')+
          line('M301 69L334 99L358 49','#fff6ae',3.6)+
          [294,360,426].map((x,i)=>ball(x,i===1?34:55,10,paint('brass'))).join('')+
          path('M298 133Q360 119 422 133L420 151Q360 140 300 151Z',paint('crown'),'#ab4b20',3)+
          path('M360 73L384 104L360 130L336 104Z',paint('brass'),'#c46221',2.5)+
          path('M360 80L376 104L360 123L344 104Z',paint('gem'),'#aa3441',2)+
          line('M352 103L360 89','#ffdbc0',3)+
          mirror(ball(320,116,6,paint('lens'))+ball(312,139,3,milk))
      case 'witch':
        return shadow(361,161,96,23)+
          path('M226 162Q236 103 360 108Q484 103 494 162Q477 193 421 164Q360 143 299 164Q243 193 226 162Z','#43275c','#442647',3)+
          path('M267 139C296 91 272 47 361 27Q403 13 448 43L406 59Q439 101 449 143Z',paint('magic'),'#3c294f',3.4)+
          path('M330 44Q379 17 434 42L391 53Q405 64 411 80L350 62L380 49Z','#39276a5e')+
          line('M300 88Q304 56 334 44','#dbc0ff',4)+
          path('M285 103Q353 83 430 104L447 138L272 135Z',paint('leather'),'#5f3053',2.6)+
          line('M286 105Q353 85 429 106','#ffcd73',3)+
          path('M224 160Q212 140 268 131Q360 122 452 131Q508 140 496 160Q424 140 360 146Q293 140 224 160Z',paint('magic'),'#462450',3.6)+
          line('M229 155Q358 123 491 155','#ffcb6e',3.6)+enamel(362,115,23)+
          line('M445 44Q451 61 448 75','#d89548',3)+enamel(448,81,12)+twinkle(328,74,10)+twinkle(351,53,6)
      case 'pilot':
        return shadow(358,153,100,27)+
          path('M259 162Q254 53 360 53Q466 53 461 162Q360 123 259 162Z',paint('leather'),'#6a3434',3.4)+
          mirror(line('M291 121Q305 63 342 60','#88422e',6)+line('M293 121Q305 68 341 62','#eca76b',3))+
          path('M249 139Q360 92 471 139L475 171Q360 131 245 171Z','#642e33','#572938',3.5)+
          mirror(line('M248 148L294 135M247 162L287 149','#d28156',2.5))+
          rect(335,121,50,21,7,paint('brass'),'#763739',3)+
          [309,411].map(x=>dot(x,132,46,paint('leather'),'#55283a',3.4)+
            dot(x,132,39,paint('brass'),'#774040',2)+dot(x,132,32,paint('lens'),'#543241',3)+
            at(x,132,path('M-30-4Q-24-33 2-30L-25 16Z M-21 21L15-26L20-22L-15 25Z','#d4fff679')+
              line('M-16-18Q-9-24-1-24','#f1fff8',4)+dot(19,15,3.8,'#dbfff9'))).join('')
    }
  }



  gradients.push(
    round('coffee','#e89055 #914126 #522339',.6,.7,.62),
    round('ceramic','#d2fff0 #70dece #3dafa8 #247384 #25345d'),
    round('clay','#ffd88e #f18a55 #bb543b #773044'),
    round('violet','#f5cdff #c092ee #9a6eca #544186'),
    round('puddle','#140d2999 #1a17295c #210f3100',.5,.5,.5),
    grad('glass',['#bae7f4','#6994d4','#2f3581'])
  )
  const shine=(x,y)=>dot(x,y,5.4,'#352136')+dot(x-1.6,y-2,1.9,'#ffffef')
  const things = {
    cup:oval(60,82,52,10,paint('ceramic'),'#324564',1.8)+
      oval(60,80,48,7,'#c7f5de')+oval(60,80,41,6,'#398b9c')+
      oval(90,57,17,14,'none','#1e6675',10)+oval(90,56,17,14,'none','#8fddd1',6)+
      path('M17 40H93Q95 86 55 85Q16 85 17 40Z',paint('ceramic'),'#315164',2)+
      line('M24 49Q24 61 31 68','#e6fff7b0',3)+
      oval(55,40,38,10,'#ecfff7','#6aafae',1.6)+oval(55,41,34,7,paint('coffee'))+
      [39,59,75].map((x,i)=>at(x,40,rect(-7,-5,13,9,3,paint('paw')),1,i*15-15)).join('')+
      group('steam',line('M45 29C29 20 53 18 43 7M65 29C49 20 73 18 63 7','#ffffffb0',3))+
      enamel(55,64,11),
    flower:path('M59 77Q28 79 21 51Q46 51 59 77M60 77Q65 54 99 53Q94 76 60 77Z',paint('leaf'),'#407246',1.6)+
      line('M60 32V74','#44755b',5)+
      repeat(10,i=>at(60,35,oval(0,-18,8,14,paint('brass'),'#c37837',1.4),1,i*36))+
      dot(60,35,18,paint('clay'),'#894235',2)+dot(54,34,2,ink)+dot(66,34,2,ink)+line('M56 40Q60 44 64 40',ink,2)+
      path('M34 69H86L80 93Q60 99 40 93Z',paint('clay'),'#89394b',1.7)+
      line('M39 79Q59 84 81 79','#ffe19d',2)+rect(29,66,62,11,5,paint('clay'),'#b0573d',1.8)+
      line('M34 69H47',milk,2),
    plush:oval(58,70,32,24,paint('emerald'),'#266855',2.4)+
      oval(58,80,18,12,paint('tuft'))+
      path('M20 50Q16 39 27 33C18 6 54 6 53 27H65C65 6 100 6 92 33Q108 46 96 59Q60 85 25 61Z',paint('leaf'),'#336451',2.5)+
      [39,80].map(x=>dot(x,29,10,paint('paw'))+shine(x,29)+
        oval(x,85,14,9,paint('leaf'),'#325f44',2)+line(`M${x-4} 85l-1 6m6-6 1 5`,'#78a94e',1.8)).join('')+
      line('M47 48Q59 61 71 48','#4d3d34',2.4)+oval(36,49,6,4,'#ffb48e')+oval(82,49,6,4,'#ffb48e'),
    lantern:rect(42,9,36,16,5,paint('leather'),'#76373a',2)+
      path('M41 24H79V39C115 69 84 94 60 94C36 94 5 69 41 39Z',paint('glass'),'#354576',2.6)+
      path('M29 62Q45 57 62 63Q78 69 90 60Q91 86 60 91Q31 86 29 62',paint('magic'))+
      rect(36,22,48,10,5,paint('ceramic'),'#5789b2',2)+
      line('M38 52Q29 62 36 73M42 25H63','#e1fff5',3)+
      dot(60,62,33,paint('glow'))+enamel(60,62,15)+twinkle(82,47,7)+twinkle(44,78,4),
    rocket:at(60,51,path('M-15 0Q-39 6-37 34L-12 26H12L37 34Q39 6 15 0Z',paint('kerchief'),'#862c3b',2)+
      path('M-19 25Q-29-18 0-44Q29-18 19 25Z',paint('space'),'#69465d',2)+
      path('M-15-23Q-10-35 0-44Q10-35 15-23Q1-19-15-23Z',paint('kerchief'),'#953039',2)+
      rect(-15,25,30,9,3,paint('sailor'),'#3a3960',2)+rect(-19,18,38,6,2,paint('kerchief'))+
      dot(0,-2,16,paint('brass'))+dot(0,-2,12,paint('lens'),'#46496e',2)+line('M-6-2L0-8','#e4faff',3)),
    dragon:path('M65 54Q88 78 100 49L111 36Q122 96 61 90Z',paint('violet'),'#523570',2)+
      path('M36 58Q3 26 10 74L24 71L31 85L49 77M75 58Q108 26 101 74L87 71L80 85L62 77',paint('magic'),'#63367a',2)+
      oval(56,70,28,24,paint('violet'),'#583577',2)+oval(56,75,18,17,paint('tuft'))+
      [38,73].map(x=>oval(x,85,12,9,paint('violet'),'#62397e',2)).join('')+
      path('M26 41L19 12L43 25L54 5L66 25L93 12L84 41Z',paint('brass'),'#9c5037',2)+
      oval(55,46,34,24,paint('violet'),'#643a74',2)+shine(39,43)+shine(71,43)+
      oval(55,57,17,10,paint('paw'),'#b06a8e',1.6)+dot(49,54,2,ink)+dot(61,54,2,ink)+twinkle(54,32,6)
  }


  // Sky, distant landscape, wood, curtains, carpet and edge light.
  const palettes = {
    attic: [['#303572','#a789cb','#ffb18e','#ffe291'],'#925583','#583e71','#884651','#8f3e5b','#318494','#ffdc99'],
    grove: [['#358a97','#8ed8ac','#fff89e','#edbd75'],'#458978','#204e54','#685042','#386b53','#c95842','#fff2ad'],
    bay: [['#4774cc','#7fcbff','#ffdbb0','#5ba8bc'],'#4187b0','#265577','#9a5245','#2a728f','#315e9e','#ffe7ac'],
    snow: [['#243776','#4693a6','#a2e3c9','#efeafe'],'#8397c3','#394564','#663743','#b83448','#ae384b','#bdeff8'],
    cloud: [['#8872cd','#fba5bd','#ffcd99','#fff2d6'],'#da89af','#975787','#995776','#c35386','#7d61ab','#ffdeea'],
    cosmos: [['#121436','#292569','#6a4ba6','#bd6bc0'],'#543b93','#3e2e75','#463960','#242854','#343268','#a2ddff']
  }
  function cabin(type) {
    const [,,front]=palettes[type]
    const roof=paint({bay:'sailor',cloud:'violet',snow:'kerchief'}[type]||'clay')
    const wall=paint('leather')
    const base=oval(60,86,52,9,front)+rect(29,40,62,46,5,paint('tuft'),'#994d38',2)+
      rect(49,60,21,26,8,wall,'#834336',2)+ball(64,74,2,gold)+[38,82].map(x=>rect(x-5,57,10,15,4,paint('brass'),'#98573a',2)).join('')
    const peak=path('M15 48L60 10L105 48L98 57L60 28L22 57Z',roof,'#803744',2.2)+line('M24 45L60 15L88 39','#ffe2978c',2.4)+ball(60,43,9,paint('brass'))+line('M55 43H65M60 38V48','#c16338',1.8)
    const tree = path('M17 81L6 81L13 69L8 69L19 48L31 69H26L33 81Z',paint('emerald'),'#266451',2)
    if(type==='cosmos')return oval(60,86,50,9,front)+rect(23,51,74,34,4,paint('space'),'#534572',2)+
      path('M21 51A39 39 0 0 1 99 51Z',paint('magic'),'#493462',2)+line('M31 35Q38 22 50 21','#ddd9fa',3)+rect(15,48,90,9,4,paint('magic-knit'),'#493462',2)+
      at(61,30,rect(0,-6,39,12,4,paint('brass'),ink,1.8)+rect(33,-10,10,20,3,paint('magic'),ink,1.8),1,-30)+
      [38,60,82].map(x=>ball(x,71,8,paint('lens'))).join('')+star(18,21,9)
    if(type==='bay')return oval(60,84,53,9,front)+path('M37 84L47 32H73L84 84Z',paint('space'),'#66324b',2.4)+
      path('M44 48H76L79 63H41Z',paint('kerchief'))+rect(45,18,30,18,4,paint('brass'),ink,1.8)+
      rect(37,34,46,6,2,roof,ink)+path('M36 19L60 4L84 19Z',paint('kerchief'),ink,1.8)+ball(60,71,6,paint('lens'))+
      line('M13 84q10-8 20 0t20 0t20 0t20 0t15 0','#9deaff',5)
    if(type==='grove')return oval(60,86,49,9,front)+
      path('M26 40L42 61L32 88H87L79 61L96 40Z',paint('leather'),'#834335',2.4)+rect(50,62,19,25,9,gold,ink)+
      path('M24 54Q-4 44 20 27Q16 12 41 17Q58-10 78 14Q100 14 99 31Q121 51 86 55Z',paint('leaf'),'#2c6947',2.4)+
      dot(61,39,13,paint('brass'),'#8a552d',2.4)+line('M61 27V51M49 39H73',ink,2)+ball(31,35,6,paint('gem'))+ball(85,30,6,paint('gem'))
    if(type==='cloud')return base+peak+path('M15 90Q1 73 24 68Q30 46 49 67Q66 64 69 75Q86 46 99 69Q120 70 107 90Z',paint('space'),'#9178a1',2.3)+twinkle(20,25,12,gold)
    return base+peak+tree+at(80,0,tree)+(type==='snow'?line('M15 44L60 8L105 44','#f2fdff',10)+line('M13 87H105','#d8f6ff',7):'')
  }
  const book = rect(172,475,376,25,12,'#8e3744',wood,5)+
    path('M180 445Q255 426 360 454Q465 426 540 445L550 499Q453 486 371 510H349Q267 486 170 499Z','#d15943',wood,5)+
    mirror(path('M360 500Q272 479 181 490L196 445Q265 419 360 455Z','#ffc279',wood,3)+
      line('M186 482Q259 471 330 486M190 473Q236 467 305 474','#ae5a44',2)+
      path('M360 497Q286 465 183 477L202 428Q279 403 360 445Z',paint('page'),wood,3)+
      line('M210 454L241 451M205 463L228 461','#e9af85',3))+
    path('M399 488L429 481L437 522L421 514L407 526Z','#f94d46','#932e41',3)+
    line('M407 493L411 511','#ff9b72',4)
  function trees(tone,snow) {
    return repeat(16,i=>at(i*51,358-(i*47)%55,
      path('M-42 45L-20 1H-34L-13-41H-24L0-95L24-41H13L34 1H20L42 45Z',tone)+
      (snow?path('M-24-41L0-95L24-41L10-44L0-38L-9-47Z M-34 1L-14-36L12-32L34 1L15-9L5-4L-12-10Z','#e7f6ff'):''),
      .68+(i*7%5)*.11))
  }
  function sky(type,colors,far,front) {
    const stars=repeat(40,i=>{
      const x=75+i*139%579,y=20+i*83%240
      return i%7===0?twinkle(x,y,4+i%6):dot(x,y,1+i%3*.55,'#fff6dcaa')
    })
    let view=grad('sky',colors)+rect(0,0,720,420,0,paint('sky'))+stars
    if(type==='cosmos'){
      return view+at(520,115,
        dot(0,0,100,paint('glow'))+oval(0,0,96,17,'none','#fac7a9',8)+
        dot(0,0,56,'#ffa178','#ffd3ac',4)+path('M-48-28Q-4-10 51-18L54-8Q3 3-53-16Z','#ffd8a9')+
        path('M-56 0Q-7 11 56 0Q49 50 0 55Q-45 54-56 0Z','#e16b87')+
        line('M-94 2Q-72 30 88 8','#ffefc9',9),1,-21)+
        line('M150 154L199 132L209 91L256 108L278 85','#bbb1ff',2)+
        [[150,154],[199,132],[209,91],[256,108],[278,85]].map(([x,y])=>twinkle(x,y,8)).join('')+
        dot(195,253,29,'#80cadd')+path('M88 304Q342 246 635 316V394H88Z',far)+
        path('M30 332Q371 287 682 334V408H30Z',front)
    }
    const moon=type==='attic'||type==='snow'
    view+=dot(537,111,94,paint('glow'))+(moon?
      path('M551 77A36 36 0 1 0 574 131A38 38 0 0 1 551 77','#fff2b0'):dot(537,111,43,'#fff5b4'))
    if(type==='cloud'){
      view+=['#ff8479','#ffba61','#ffe390','#addeb3','#98bbf5'].map((c,i)=>
        line(`M${85+i*10} 302A${260-i*10} ${260-i*10} 0 0 1 ${605-i*10} 302`,c,11)).join('')
    }
    view+=repeat(8,i=>at(48+i*149%630,115+i*59%184,path('M-95 8Q-92-6-75-6Q-68-25-40-18C-34-60 24-55 27-22Q49-36 62-7Q84-11 97 8Z','#fff1d47a'),.38+i%3*.28))
    if(type==='cloud')return view+repeat(2,j=>repeat(10,i=>dot(i*90-15,357+j*44-(i*23%35),66,j?'#ffe9df':'#fcc8c7')))
    view+=path('M0 271L170 202L295 265L447 252L590 195L720 274V406H0Z',far)
    if(type==='bay')return view+rect(0,270,720,135,0,'#2c92b6')+
      repeat(25,i=>rect(60+i*107%559,277+i*31%97,20+i%6*7,3,2,i%3?'#8ce2dc':'#ffdd9f'))+
      at(136,194,cabin('bay'),.8)+path('M0 251Q188 242 267 298H0Z',front)+
      line('M170 138q10-9 20 0q8-11 19-9M220 153q6-7 12 0q6-6 10-4','#fff4d8',4)
    if(type==='attic')return view+repeat(15,i=>at(34+i*48,303-(i*13)%53,
      rect(0,0,50,121,0,front)+path('M-4 0L25-27L54 0Z',front)+
      rect(29,-24,8,20,0,front)+repeat(4,j=>rect(9+j%2*21,10+Math.floor(j/2)*19,9,12,2,(i+j)%3?'#ffd88c':'#a66c84'))))
    const snow=type==='snow'
    return view+trees(front,snow)+(snow?
      path('M6 344Q137 287 319 362Q542 299 714 342V405H6Z','#d9e7fc')+repeat(55,i=>dot((i*137)%720,(i*67)%381,1+i%3,'#fff')):
      mirror(path('M85-6Q162 129 104 393L178 399Q132 130 285 2Z','#624139')+
        repeat(13,i=>dot(i*137%280,i*21%100-30,43+i%3*7,['#326452','#467d4b','#6c9c4a'][i%3]))))
  }


  function room(type) {
    const [colors,far,front,wall,curtain,rug,light]=palettes[type]
    const pane='M82 345V45Q360-46 638 45V345Z'
    const bookshelf=repeat(3,i=>at(19,234+i*27,
      rect(0,0,131,28,5,[rug,'#df7752',front][i],wood,4)+
      rect(12,5,111,17,3,'#ffd397')+line('M24 13H114','#c18065',2),1,-3+i*2))
    const plant=repeat(7,i=>at(82,195,
      path('M0 0Q-43-40 0-83Q36-37 0 0Z',paint(i%2?'emerald':'leaf'),'#233e35',2.6)+
      line('M0 0Q0-28-3-60','#ffdb8677',3),.68+i%3*.25,i*32-91))+
      path('M43 190H121L114 229Q81 242 52 229Z',paint('clay'),wood,4)+rect(39,180,86,19,6,'#f3a767',wood,4)+
      line('M59 213Q83 219 106 213','#ffc670',5)
    const lamp=at(651,201,
      dot(0,0,148,paint('glow'))+rect(-5,5,10,106,4,'#ed9661',wood,3)+
      oval(0,99,36,9,'#ffb25c',wood)+dot(0,-38,10,gold,wood)+
      path('M-34-34Q-3-45 34-34L54 32Q0 53-54 32Z',paint('brass'),wood,4)+
      path('M-13-36L12-36L22 38L-22 38Z','#ffdb83')+oval(0,34,52,10,'#fff8c7','#c16c51',3)+
      line('M28 34V64',wood,3)+star(28,66,8))
    const sill=rect(18,338,684,23,9,wall,wood,5)+line('M44 344H676',light,4)
    const curtains=mirror(path('M-5-5H190Q188 117 67 210Q107 289 84 359L-5 376Z',curtain,wood,5)+
      line('M159 0Q134 110 58 186M92 0Q86 85 34 162M48 224Q73 284 57 341','#28173947',14)+
      line('M180 11Q157 118 63 200M72 228Q98 296 77 351',light,4)+
      path('M-2 187L68 202L65 224L-2 209Z',paint('brass'),wood,3))
    const floor=grad('floor',[wall,'#ba6954',wall])+rect(0,377,720,203,0,paint('floor'))+
      repeat(12,i=>line(`M${30+i*63} 376L${-300+i*120} 580`,wood,3))+
      [414,470,542].map(y=>line(`M0 ${y}H720`,wood,4)+line(`M0 ${y+4}H720`,'#ffcd7833',3)).join('')+
      repeat(12,i=>line(`M${i*71%697} ${409+(i*43)%162}h${15+i%3*12}`,'#ffbf733d',3))
    const lights=line('M64 12Q360 19 656 12',wood,3)+repeat(13,i=>{
      if(i===6)return ''
      const x=64+i*592/12, y=12+14*(i/12)*(1-i/12), length=i%3===0?24:9
      return line(`M${x} ${y}v${length}`,'#784345',2)+
        at(x,y+length,dot(0,0,34,paint('glow'))+(i%3===0?star(0,3,11,'#ffe071','#ad5734'):oval(0,0,6,8,'#fff6b8')))
    })
    return rect(0,0,720,580,0,wall)+
      `<clipPath id="memo-window">${path(pane,'white')}</clipPath><g clip-path="url(#memo-window)">${sky(type,colors,far,front)}</g>`+
      path(pane,'none',wood,17)+path(pane,'none','#df8c6977',6)+
      mirror(line('M165 22V339',wood,13)+line('M169 22V339','#e89471',3))+
      rect(0,350,720,40,0,wall,wood,4)+floor+sill+curtains+
      rect(-22,309,178,78,8,wall,wood,5)+rect(-15,314,178,13,5,'#c67556',wood,3)+rect(-12,336,154,38,5,'#422b3d73',wood,3)+ball(62,354,7,paint('brass'))+rect(578,315,155,82,6,wall,wood,5)+
      rect(565,301,172,21,6,'#c77457',wood,5)+rect(594,333,116,43,6,'#754046',wood,4)+
      dot(652,353,7,gold,wood)+bookshelf+plant+lamp+lights+
      oval(360,482,345,82,'#4419354d')+oval(360,469,343,83,rug,wood,5)+
      oval(360,469,325,73,'none',light,4)+oval(360,469,310,66,'none',light,2)+
      repeat(14,i=>at(360+288*Math.cos(i*Math.PI/7),469+53*Math.sin(i*Math.PI/7),path('M-11 0L0-6L11 0L0 6Z',light)))+
      rect(0,0,720,580,0,'#2e163427')+rect(0,0,720,580,0,paint('shade'))+`<g opacity=".55">${dot(648,200,190,paint('glow'))+dot(68,62,165,paint('glow'))}</g>`
  }


  function portrait({hat,wear}) {
    return group('tail',tail())+
      group('torso',body(wear)+group('head',face(hat)+hatArt(hat)))
  }
  function prop(id){
    if(!id)return ''
    const y={rocket:369,cup:361,dragon:358,plush:358,flower:356,lantern:359}[id]
    return oval(137,466,65,13,paint('puddle'))+at(68,y,things[id],1.15)
  }
  const drawing = (viewBox,body) => `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="${viewBox}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
  function scene(outfit){
    return drawing('0 0 720 580',`<defs>${gradients.join('')}</defs>`+
      group('room',room(outfit.home))+book+
      oval(368,466,148,27,paint('puddle'))+mirror(oval(293,478,54,10,paint('puddle')))+
      group('cat',portrait(outfit))+group('prop',prop(outfit.thing))+
      group('dust',[[191,201],[165,328],[510,103],[566,236],[630,399],[235,402]].map(([x,y],i)=>twinkle(x,y,i%2?7:11,'#fffabc')).join('')))
  }
  function thumbnail(slot,id){
    if(slot==='look')return drawing('138 6 472 486',portrait(id))
    if(slot==='wear')return drawing(id==='kerchief'?'246 235 270 237':'225 269 270 216',id==='kerchief'?scarf():fitted(id,true))
    if(slot==='hat')return drawing('210 2 300 216',hatArt(id,true))
    return drawing('-3 -2 126 104',slot==='home'?cabin(id):things[id])
  }
  // Keep the same clothes and outlines in the room and in motion on the school floor.
  async function runner({hat,wear}){
    const head=face(hat)+hatArt(hat)
    const body=wear&&wear!=='kerchief'?fitted(wear):bare(wear)
    // One small atlas for the moving parts. Keep the original SVG coordinates for pivot points.
    const parts=[
      ['head',head,165,0,390,363,0,0],
      ['blink',head,165,0,390,363,400,0],
      ['body',body,220,259,286,221,0,380],
      ['tail',tail(),346,212,330,279,302,380],
      ['foot',foot(),246,411,99,81,660,380]
    ]
    const layers=parts.map(([key,art,x,y,w,h,u,v])=>
      `<svg x="${u}" y="${v}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" class="${key}">${art}</svg>`).join('')
    const svg=drawing('0 0 800 670','<style>.blink .memo-eyes,.head .memo-smile,.head .memo-mouth{display:none}</style><defs>'+gradients.join('')+'</defs>'+layers)
      .replace('<svg ','<svg width="480" height="402" ')
    const image=new Image()
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=480;canvas.height=402
    canvas.getContext('2d').drawImage(image,0,0)
    const frames={}
    for(const [key,,x,y,w,h,u,v] of parts){
      frames[key]=(ctx,cx,cy)=>ctx.drawImage(canvas,u*.6,v*.6,w*.6,h*.6,x-cx,y-cy,w,h)
    }
    return frames
  }
  return {scene,thumbnail,portrait,room,prop,runner}

})()
