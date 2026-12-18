'use strict'
const MemoSchool=(()=>{
  const waveCount=10
  const levels=[
    ['Алгебра','Меловая двойка','Пунктир показывает, куда полетит самолётик. Отойди в сторону.',[0,0,1,0,0,2]],
    ['Биология','Корень ошибок','Цветы выпускают споры, а Корень призывает их в бою. Оставляй место для манёвра.',[0,4,0,1,4,2]],
    ['Химия','Профессор Колба','Синие дневники бронированы. Пробивай их рывком и обходи чернила.',[3,0,2,1,3,2]],
    ['Астрономия','Чёрная дыра','Здесь собрались все противники. Берегись спиральных залпов босса.',[1,2,4,0,3,1,2]],
    ['География','Глобус-бродяга','Прячься за партами от встречных волн и меняй направление между залпами.',[1,0,3,4,0,1,2]],
    ['Музыка','Скрипичный ключ','Босс стреляет в такт. Проходи между лучами и следи за вторым аккордом.',[1,2,1,0,4,2]],
    ['ИЗО','Палитра','Краска разлетается веером. Держись сбоку и обходи чернильницы.',[2,4,0,3,2,4]],
    ['Физика','Катушка Теслы','Электрические дуги загибаются. Отойди от босса перед разрядом.',[3,1,1,2,0,3]],
    ['Информатика','Сбой системы','Босс вызывает самолётики. Используй стойки как укрытие.',[1,3,2,4,1,3,2]],
    ['Библиотека','Забытый том','Финальный босс чередует спирали и залпы чернил. Не застревай между стеллажами.',[3,1,2,4,3,4,1,2]]
  ]
  const training=[
    ['Урон',10,1.12,4,''],['Запас сил',100,1.14,5,''],['Темп огня',100,1.09,8,'%'],
    ['Бег',100,1.04,9,'%'],['Подбор',108,1.08,10,''],['Защита',0,4,11,'%'],
    ['Крит. удар',0,5,13,'%'],['Лечение за волну',0,3,12,''],['Разгон снарядов',100,1.08,6,'%']
  ]
  const skills=[
    ['Веер','Ещё один карандаш за выстрел. Дополнительный наносит 65% урона.',2],
    ['Циркуль','Вокруг Мемо вращается лезвие. Оно бьёт всех на своём пути.',3],
    ['Разряд','Каждый третий выстрел бьёт молнией по трём ближайшим целям.',2],
    ['Ледяные чернила','Попадания замедляют врагов на 38% на две секунды.',1],
    ['Красная строка','Урон всех атак +35%.',3],
    ['Переменка','Восстанови 45 сил. Максимум сил +15 до конца уровня.',3],
    ['Сквозная запись','Каждый карандаш пробивает ещё две цели.',2],
    ['По звонку','Пускай ударную волну каждые три секунды.',2],
    ['Быстрая лапа','Стреляй на 30% чаще.',3],
    ['Кеды','Бег на 18% быстрее. Рывок заряжается на секунду быстрее.',2],
    ['Магнит','Радиус притяжения опыта увеличивается на 46.',2],
    ['Обложка','Даёт щит на один удар сразу и в начале каждой волны.',2],
    ['Перекус','Каждый пятый побеждённый враг восстанавливает 7 сил.',2],
    ['Отличник','Шанс нанести двойной урон карандашом растёт на 18%.',2],
    ['Клякса','При попадании карандаш бьёт соседних врагов на 55% урона.',2],
    ['Снежинка','Раз в 5 секунд замораживает ближайших врагов на 1,3 секунды.',1],
    ['Спринт','В конце рывка Мемо выпускает 8 карандашей по кругу.',2],
    ['Помощник','Бумажный спутник каждые 1,2 секунды стреляет в ближайшую цель.',2]
  ]
  function stat(rank,i){
    const [,base,growth]=training[i],n=rank[i]||0
    const value=base?base*growth**n:growth*n
    return i===0?Math.round(value*10)/10:Math.round(value)
  }
  const cost=n=>Math.round(14*1.65**n)
  const maxRank=5
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
  const dist=(a,b)=>Math.sqrt(d2(a,b))
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
  const tau=Math.PI*2
  // Health, speed, contact damage, collision radius, coins.
  const foes=[
    [18,57,12,19,1],   // Grade
    [15,64,15,16,1],   // Plane
    [24,45,11,19,2],   // Ink
    [43,39,19,25,2],   // Diary
    [25,52,10,21,1],   // Flower
    [9,86,7,12,1],     // Spore
    [190,40,19,35,8]   // Boss
  ]
  // Keep the same world when rotating a phone. Only the camera viewport changes.
  function classroom(level){
    const w=1600,h=1140
    const layouts=[
      [0,2,4,6,8,9,10,12,14,16],[1,3,5,7,9,11,13,15,17,18],
      [0,3,4,5,8,10,12,14,16,18],[1,2,5,7,8,10,13,14,17,19],
      [0,1,3,6,7,10,11,13,15,18],[0,2,5,7,8,9,12,14,16,19],
      [1,3,4,6,8,9,11,14,15,18],[0,2,4,6,9,10,13,15,17,19],
      [1,2,5,7,9,11,12,13,16,18],[0,3,4,6,7,10,12,14,17,19]
    ]
    const blocks=layouts[level].map((id,i)=>{
      const x=[202,502,800,1098,1398][id%5]+(id%5===2?0:((level*17+i*11)%57-28))
      const y=215+Math.floor(id/5)*249+(level*23+i*13)%45
      const type=(i+level)%4
      const a=[76,40,64,50][type],b=[35,43,41,50][type]
      return {x,y,a,b,type}
    })
    function contain(o,r){
      o.x=clamp(o.x,r+13,w-r-13)
      o.y=clamp(o.y,99+r,h-r-17)
      for(const box of blocks){
        const dx=o.x-box.x,dy=o.y-box.y
        const mx=box.a+r-Math.abs(dx),my=box.b+r-Math.abs(dy)
        if(mx<=0||my<=0)continue
        if(mx<my)o.x+=dx<0?-mx:mx
        else o.y+=dy<0?-my:my
      }
    }
    // Segment vs expanded rectangles. The same test governs aiming and enemy routes.
    function obstruction(a,b,r){
      const dx=b.x-a.x,dy=b.y-a.y
      let nearest=1,hit=null
      for(const box of blocks){
        const x=box.x-a.x,y=box.y-a.y,rx=box.a+r,ry=box.b+r
        if(!dx&&Math.abs(x)>=rx||!dy&&Math.abs(y)>=ry)continue
        const tx=dx?x/dx:0,ty=dy?y/dy:0
        const sx=dx?rx/Math.abs(dx):Infinity,sy=dy?ry/Math.abs(dy):Infinity
        const t=Math.max(0,tx-sx,ty-sy)
        if(t<nearest&&t<Math.min(tx+sx,ty+sy)){hit=box;nearest=t}
      }
      return hit
    }
    function route(e,p){
      const box=obstruction(e,p,e.r-.5)
      if(!box)return null
      let best=Infinity,waypoint
      for(const side of [-1,1])for(const end of [-1,1]){
        const v={x:box.x+(box.a+e.r+6)*side,y:box.y+(box.b+e.r+6)*end}
        if(d2(e,v)<16||obstruction(e,v,e.r-.5))continue
        const score=dist(e,v)+dist(v,p)+(obstruction(v,p,e.r-.5)===box?100:0)
        if(score<best){best=score;waypoint=v}
      }
      return waypoint
    }
    return {w,h,blocks,contain,obstruction,route}
  }
  function battle(level,rank,reward,sound,reduced){
    const map=classroom(level)
    const {w,h,blocks,contain,route,obstruction}=map
    const hp=stat(rank,1),baseHit=stat(rank,0),rate=stat(rank,2)*.01
    const pace=stat(rank,3)*.01,armor=stat(rank,5)*.01,crit=stat(rank,6)*.01
    const healing=stat(rank,7),velocity=stat(rank,8)*4.9
    const difficulty=Math.min(3,level)+Math.max(0,level-3)*.45
    let frost=3,assist=0
    const p={x:w/2,y:372,shield:0,hp,max:hp,guard:0,dash:0,cool:0,dx:1,dy:0,vx:0,vy:0,fire:0,step:0,side:1,turn:1,recoil:0,flash:0}
    const s={level,p,w,h,blocks,camera:{x:0,y:0,w:0,h:0},t:0,wave:0,kills:0,coins:0,phase:'ready',
      xp:0,need:8,lv:1,pending:0,pickup:stat(rank,4),drops:[],options:[],rest:0,orbs:[],enemies:[],bullets:[],effects:[],buffs:skills.map(()=>0),reduced}
    const {enemies,bullets,effects,buffs,drops}=s
    const damage=()=>baseHit*(1+.35*buffs[4])
    let deck=[],spawnIn,shots=0,pulse=0,stampIn
    function follow(dt){
      const c=s.camera
      const blend=dt&&!reduced?1-Math.exp(-dt*12):1
      const dx=clamp(p.x-c.w*.5,0,w-c.w)-c.x,dy=clamp(p.y-c.h*.54-Math.max(0,1-p.y/540)*Math.min(265,c.h*.45),0,h-c.h)-c.y
      c.x+=Math.abs(dx)<.05?dx:dx*blend
      c.y+=Math.abs(dy)<.05?dy:dy*blend
    }
    function resize(width,height){
      s.camera.w=width;s.camera.h=height
      follow(0)
    }
    function fx(type,o,color,life,extra={}){
      effects.push({x:o.x,y:o.y,type,color,life,left:life,...extra})
    }
    function spawn(kind,source){
      const [health,speed,hit,r,value]=foes[kind]
      const veteran=s.wave===5&&!source&&s.elapsed<.1&&enemies.length===0
      const max=Math.round(health*1.21**difficulty*(1+s.wave*.023)*(veteran?2:1))
      const e={kind,r,veteran,value:veteran?value+3:value,max,hp:max,hit:Math.round(hit*1.15**difficulty),speed:speed*1.09**difficulty,
        wake:source?.kind===4 ? .36 : .74,skill:1+Math.random(),age:0,seed:Math.random()*tau,slow:0,hurt:0,
        nav:0,ice:0,charge:0,warn:0,orbit:0,side:1,ram:0,burst:0}
      if(source){
        e.x=source.x+(source.split?24:-24);e.y=source.y
      }else{
        let best=-1
        for(let i=0;i<16;i++){
          const a=Math.random()*tau
          const d=250+Math.random()*160
          const point={x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)}
          contain(point,r)
          const score=Math.min(dist(p,point),350,...enemies.map(other=>dist(other,point)*2.8))
          if(score>best){best=score;e.x=point.x;e.y=point.y}
          if(score>=330)break
        }
      }
      contain(e,r);enemies.push(e)
    }
    function wave(){
      s.wave++
      s.phase='play'
      s.rest=0
      s.elapsed=0
      const pool=levels[level][3]
      deck=Array.from({length:5+Math.ceil(s.wave*.6)+Math.round(difficulty*.8)},(_,i)=>pool[(i+s.wave-1)%pool.length])
      if(s.wave===waveCount)deck=[6,...deck.slice(0,3+Math.round(difficulty))]
      else if(s.wave!==1||level){
        for(let i=deck.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1))
          const card=deck[i];deck[i]=deck[j];deck[j]=card
        }
      }
      spawnIn=0
      p.guard=.8;p.shield=buffs[11]
      if(s.wave>1)p.hp=Math.min(p.max,p.hp+healing+(s.wave===6?18:0))
      pulse=1.2
      s.stamp=null;stampIn=2.25
      effects.length=bullets.length=0
    }
    function offer(){
      const pool=skills.map((_,i)=>i).filter(i=>buffs[i]<skills[i][2])
      const options=[]
      if(p.hp<p.max*.5&&pool.includes(5))options.push(pool.splice(pool.indexOf(5),1)[0])
      if(!buffs.some(Boolean))options.push([0,1,2,7][Math.floor(Math.random()*4)])
      while(pool.length&&options.length<3){
        const i=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
        if(!options.includes(i))options.push(i)
      }
      s.options=options
      if(!options.length)s.pending=0
    }
    function choose(i){
      if(s.phase!=='pick'||!s.pending||!s.options.includes(i))return
      buffs[i]++
      if(i===5){p.max+=15;p.hp=Math.min(p.max,p.hp+45)}
      if(i===10)s.pickup+=46
      if(i===11)p.shield++
      s.pending--
      s.options=[]
      if(s.pending)offer()
      s.phase='play'
    }
    function spill(e){
      const count=e.kind===6?5:e.kind===5?1:2
      for(let j=0;j<count;j++){
        const a=e.seed+tau*j/count
        const speed=reduced?0:100+40*j
        drops.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
          age:0,value:e.kind===6?3:j===0?2:e.value,pull:false})
      }
    }
    function experience(dt){
      for(let i=drops.length-1;i>=0;i--){
        const gem=drops[i]
        gem.age+=dt
        if(!gem.pull){
          if(gem.age<.33){
            const slide=dt*(1-gem.age/.33)
            gem.x+=slide*gem.vx;gem.y+=slide*gem.vy
            contain(gem,9)
          }
          if(gem.age<.16||d2(gem,p)>s.pickup*s.pickup)continue
          gem.pull=true
        }
        const d=dist(gem,p),travel=dt*(475+d*1.9)
        if(d>travel+12){
          gem.x+=(p.x-gem.x)*travel/d;gem.y+=(p.y-gem.y)*travel/d
          continue
        }
        drops[i]=drops[drops.length-1];drops.pop()
        s.xp+=gem.value
        if(!reduced)fx('glint',gem,'#a4fff3',.24)
        if(s.xp>=s.need){
          s.xp-=s.need;s.lv++;s.need+=5
          if(++s.pending===1)offer()
          sound(784)
        }
      }
    }
    function dash(x,y){
      if(s.phase!=='play'||p.cool>0)return
      const a=x||y?Math.atan2(y,x):Math.atan2(p.dy,p.dx)
      p.dx=Math.cos(a);p.dy=Math.sin(a)
      p.dash=.19;p.guard=Math.max(p.guard,.39);p.cool=4.5-buffs[9]
      sound(480)
    }
    function hurt(n){
      if(p.guard>0||p.hp<=0)return
      if(p.shield){p.shield--;p.guard=.96;fx('ring',p,'#aff6ff',.4,{r:68});return}
      n=Math.max(1,Math.round(n*(1-armor)))
      p.hp=Math.max(0,p.hp-n);p.guard=.96;p.flash=.24
      sound(110);fx('text',p,'#ffb3af',.65,{label:'−'+n})
      if(!p.hp)s.phase='lost'
    }
    function strike(e,n,freeze=false){
      if(e.hp<=0||e.wake>0)return
      e.hp-=n;e.hurt=.14
      if(freeze&&buffs[3])e.slow=2
      if(e.hp>0){
        if(!reduced)fx('pop',e,'#fff5b4',.16)
        return
      }
      if(e.kind===4){spawn(5,e);e.split=true;spawn(5,e)}
      const coins=e.value+(e.kind===6?level*3:0)
      s.kills++;s.coins+=coins
      if(buffs[12]&&s.kills%5===0)p.hp=Math.min(p.max,p.hp+7*buffs[12])
      spill(e)
      reward(coins)
      sound(e.kind===6?988:698)
      fx('coin',e,'#ffd56a',.8,{label:'+'+coins})
      if(!reduced)fx('paper',e,'#ffaba2',.46)
      if(e.kind===6){
        s.stamp=null
        bullets.forEach(b=>{if(b.ink)b.dead=true})
      }
    }
    function shoot(o,a,ink,n,speed){
      if(!ink&&Math.random()<crit+buffs[13]*.18)n*=2
      bullets.push({x:o.x,y:o.y,a,ink,n,speed,dead:false,through:ink?0:buffs[6]*2,seen:[]})
    }
    const near=[]
    function fire(){
      near.length=0
      for(const e of enemies)if(e.wake<=0&&e.hp>0&&d2(p,e)<540**2&&!obstruction(p,e,4))near.push(e)
      if(near.length>1)near.sort((a,b)=>d2(p,a)-d2(p,b))
      if(!near.length){p.fire=.06;return}
      p.fire=.46/(rate*(1+.3*buffs[8]))
      shots++;p.recoil=.15
      const a=angle(p,near[0])
      shoot(p,a,false,damage(),velocity)
      for(let j=1;j<=buffs[0];j++)shoot(p,near[j]?angle(p,near[j]):a+(j===1?.13:-.13),false,damage()*.65,velocity)
      if(shots%3===0&&buffs[2]){
        for(const e of near.slice(0,3)){
          fx('zap',p,'#93ecff',.23,{tx:e.x,ty:e.y})
          strike(e,damage()*buffs[2])
        }
      }
    }
    function moveEnemy(e,dt){
      const boss=e.kind===6
      const d=dist(e,p),a=angle(e,p)
      e.age+=dt;e.wake-=dt;e.hurt-=dt;e.slow-=dt;e.ram-=dt;e.orbit-=dt
      if(e.wake>0)return
      if((e.ice-=dt)>0)return
      e.skill-=dt
      if((e.nav-=dt)<=0||e.way&&d2(e,e.way)<36){
        e.nav=.14
        e.way=route(e,p)
      }
      let dir=a,v=e.speed*(e.slow>0 ? .62 : 1)
      if(e.way&&e.charge<=0&&e.warn<=0)dir=angle(e,e.way)
      else if(e.kind===2){
        if(d<195)dir+=Math.PI
        else if(d<245)dir+=Math.PI/2
        if(e.skill<=0){
          shoot(e,a,true,e.hit,142+difficulty*13)
          e.skill=2.8
        }
      }else if(boss&&e.skill<=0){
        const count=7+Math.round(difficulty*2)
        const base=a+(e.burst++%2)*Math.PI/count
        for(let i=0;i<count;i++)shoot(e,base+tau*i/count,true,Math.floor(e.hit*.72),110+difficulty*12)
        if(level===0&&e.burst%2===0&&enemies.length<6)spawn(0,e)
        if(level===1&&enemies.length<6)spawn(5,e)
        if(level===2)for(const offset of [-.28,0,.28])shoot(e,a+offset,true,e.hit,211)
        if(level===3)for(let i=0;i<7;i++){
          shoot(e,a+i*tau/7+.22,true,14,93)
          bullets[bullets.length-1].spin=.68*(e.burst%2?1:-1)
        }
        if(level===4)for(let j=0;j<6;j++)shoot(e,a+tau*j/6+.26,true,15,90)
        if(level===5)for(let j=0;j<5;j++)shoot(e,a+tau*j/5,true,16,236)
        if(level===6||level===9&&e.burst%2===0)
          for(let j=-3;j<=3;j++)shoot(e,a+j*.19,true,18,229-Math.abs(j)*12)
        if(level===7||level===9&&e.burst%2){
          for(let j=0;j<8;j++){
            shoot(e,a+j*tau/8,true,17,155)
            bullets.at(-1).spin=j%2 ? .91 : -.91
          }
        }
        if(level===8&&enemies.length<6)spawn(1,e)
        e.skill=e.hp<e.max*.45?1.95:2.8
        fx('ring',e,'#ff759e',.4,{r:68})
      }else if(e.kind===1){
        if(e.charge>0){e.charge-=dt;v=380;dir=e.aim}
        else if(e.warn>0){
          e.warn-=dt;v=0
          if(e.warn<=0)e.charge=.54
        }else if(e.skill<=0&&d<325){
          e.aim=a;e.warn=.69;e.skill=3.45
        }
      }else if(e.kind===5||e.kind===0)dir+=.29*Math.sin(e.age*4+e.seed)
      e.x+=Math.cos(dir)*dt*v;e.y+=Math.sin(dir)*dt*v
      if(v&&Math.abs(Math.cos(dir))>.12)e.side=Math.sign(Math.cos(dir))
      for(const other of enemies){
        if(other===e||other.hp<=0||other.wake>0)continue
        const gap=e.r+other.r-dist(e,other)
        if(gap>0){
          const away=angle(other,e)
          const push=Math.min(.48,dt*(boss?1:7))*gap
          e.x+=Math.cos(away)*push;e.y+=Math.sin(away)*push
        }
      }
      contain(e,e.r)
      if(dist(p,e)<e.r+16){
        if(p.dash>0&&e.ram<=0){strike(e,damage()*2.2);e.ram=.4}
        else hurt(e.hit)
      }
    }
    function tick(dt,x,y){
      if(s.phase!=='play')return
      s.t+=dt;s.elapsed+=dt
      if(buffs[16]&&p.dash>0&&p.dash<=dt){
        for(let i=0;i<8;i++)shoot(p,tau*i/8,false,damage()*buffs[16],velocity)
      }
      p.recoil-=dt;p.guard-=dt;p.flash-=dt;p.fire-=dt;p.cool-=dt;p.dash-=dt
      const len=Math.hypot(x,y)
      if(p.dash<=0&&len){p.dx=x/len;p.dy=y/len}
      const speed=p.dash>0?744:Math.min(1,len)*193*pace*(1+buffs[9]*.18)
      const ease=p.dash>0?1:1-Math.exp(-dt*24)
      p.vx+=(p.dx*speed-p.vx)*ease;p.vy+=(p.dy*speed-p.vy)*ease
      if(Math.abs(p.vx)>6)p.side=Math.sign(p.vx)
      p.turn+=(p.side-p.turn)*(1-Math.exp(-dt*13))
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.step+=dt*Math.hypot(p.vx,p.vy)*.092
      contain(p,21)
      follow(dt)
      const before=s.lv
      experience(dt)
      if(s.lv>before&&s.pending){s.phase='pick';return}
      if(s.rest>0){
        s.rest-=dt
        if(s.rest<=0)wave()
      }
      if(deck.length&&(spawnIn-=dt)<=0){
        const count=s.elapsed<.1&&s.wave!==waveCount?3:1
        for(let i=0;i<count&&deck.length;i++)spawn(deck.shift())
        spawnIn=(s.wave===waveCount?2.45:1.55)/(1+.082*difficulty+.036*s.wave)
      }
      // The red stamp locks its target before landing so every hit can be dodged.
      if(s.stamp){
        const mark=s.stamp
        if((mark.time-=dt)<=0){
          if(dist(p,mark)<mark.r)hurt(21+Math.round(difficulty*2))
          fx('ring',mark,'#ff7782',.34,{r:mark.r})
          s.stamp=null
          if(!p.hp)return
        }
      }else if((stampIn-=dt)<=0&&enemies.length){
        s.stamp={x:p.x,y:p.y,time:1.28,r:57+4*difficulty}
        stampIn=s.wave===waveCount?1.9:2.9
      }
      if(p.fire<=0&&enemies.length)fire()
      if(!s.rest&&buffs[7]&&(pulse-=dt)<=0){
        pulse=3
        fx('ring',p,'#ffe074',.43,{r:156})
        for(const e of enemies)if(dist(p,e)<156)strike(e,damage()*1.7*buffs[7])
      }
      if(buffs[15]&&!s.rest&&(frost-=dt)<=0){
        frost=5
        fx('ring',p,'#a8edff',.48,{r:205})
        for(const e of enemies)if(d2(e,p)<205**2)e.ice=1.3
      }
      if(buffs[17]){
        const bird=s.bird??={}
        bird.x=p.x+Math.cos(s.t*2)*56;bird.y=p.y-51+Math.sin(s.t*2)*15
        if((assist-=dt)<=0){
          let target,range=450**2
          for(const e of enemies){
            const d=d2(e,bird)
            if(e.wake<=0&&d<range&&!obstruction(bird,e,4)){range=d;target=e}
          }
          if(target)shoot(bird,angle(bird,target),false,damage()*buffs[17],velocity)
          assist=target?1.2:.17
        }
      }
      for(let i=0;i<buffs[1];i++){
        const a=s.t*3.4+tau*i/buffs[1]
        const orb=s.orbs[i]??={}
        orb.x=p.x+78*Math.cos(a);orb.y=p.y+78*Math.sin(a)
      }
      for(const e of enemies){
        if(e.hp<=0)continue
        if(s.orbs.length&&e.orbit<=0&&s.orbs.some(o=>d2(e,o)<(e.r+12)**2)){strike(e,damage()*1.35);e.orbit=.26}
        if(e.hp>0)moveEnemy(e,dt)
        if(!p.hp)return
      }
      for(const b of bullets){
        if(b.dead)continue
        if(b.spin)b.a+=b.spin*dt
        b.x+=Math.cos(b.a)*b.speed*dt;b.y+=Math.sin(b.a)*b.speed*dt
        b.dead=b.x<0||b.x>s.w||b.y<70||b.y>s.h
        if(b.dead||obstruction(b,b,4)){b.dead=true;continue}
        if(b.ink){
          if(d2(b,p)<484){b.dead=true;hurt(b.n);if(!p.hp)return}
        }else for(const e of enemies){
          if(e.hp<=0||e.wake>0||b.seen.includes(e)||d2(b,e)>(e.r+7)**2)continue
          strike(e,b.n,true)
          if(buffs[14]){
            fx('ring',e,'#fed683',.24,{r:87})
            for(const other of enemies)if(e!==other&&d2(e,other)<87**2)strike(other,b.n*.55*buffs[14])
          }
          if(!b.through--){b.dead=true;break}
          b.seen.push(e)
        }
      }
      for(const f of effects)f.left-=dt
      for(const list of [enemies,bullets,effects]){
        for(let i=list.length-1;i>=0;i--){
          const o=list[i]
          if(o.dead||o.hp<=0||o.left<=0)list.splice(i,1)
        }
      }
      if(!s.rest&&!enemies.length&&!deck.length){
        s.stamp=null
        bullets.length=0
        if(s.wave===waveCount){s.phase='won';return}
        s.rest=s.wave===5?3:2
      }
    }
    return Object.assign(s,{resize,start:wave,tick,dash,choose})
  }
  const fresh=()=>({rank:training.map(()=>0),cleared:0})
  const valid=data=>data&&Array.isArray(data.rank)&&[3,training.length].includes(data.rank.length)&&
    data.rank.every(n=>Number.isInteger(n)&&n>=0&&n<=maxRank)&&
    Number.isInteger(data.cleared)&&data.cleared>=0&&data.cleared<=levels.length
  const signs=[
    'M4 20 8 3h3L8 16M5 19 16 4l3 2-9 12M6 20l14-10 2 3-14 8H4Z',
    'M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM12 2v2M11 8 4 21M13 8l7 13M4 13q8 8 16 0M16 13l-2 5',
    'M14 2 4 14h7l-1 8 10-13h-7ZM4 5l2 1m11 12 2 1',
    'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m15 6-4-2 1-4',
    'M3 21l5-1L21 7l-4-4L4 16ZM14 6l4 4M4 16l4 4M14 20h7',
    'M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6ZM8 12h2l2-3 2 5 1-2h2',
    'M2 12h20l-5-5m5 5-5 5M8 5v4m0 6v4M13 5v4m0 6v4',
    'M12 4q7 0 7 10l2 3H3l2-3Q5 4 12 4M10 20q2 3 4 0M12 2v2M2 9l2-4m18 4-2-4',
    'M2 7h6M2 12h9M2 17h6M10 5l6 7-6 7M16 5l6 7-6 7',
    'M3 6l5-2q3 10 12 11l1 5H3ZM4 16h14M11 7l-3 3m7 1-3 3',
    'M4 4h5v9a3 3 0 1 0 6 0V4h5v9a8 8 0 0 1-16 0ZM4 9h5m6 0h5M12 2v3',
    'M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8 12l3 3 5-6',
    'M12 8C1 1-1 18 8 21l4-1 4 1c9-3 7-20-4-13ZM12 8Q11 3 8 2m4 5q1-6 7-5-1 5-7 5ZM8 11l-1 3',
    'M12 4a8 8 0 1 0 .1 0M12 9a3 3 0 1 0 .1 0M12 2v4m0 12v4M2 12h4m12 0h4',
    'M12 2Q3 12 5 17a8 8 0 0 0 14-1Q19 11 12 2ZM8 15q0 3 4 3M20 4l1 3m-6-4 1-2',
    'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M8 4l9 6v4',
    'M2 9h5m-6 4h6m-4 4h5M8 7l6 5-6 6M13 4l9 8-9 8',
    'M2 10 22 3l-6 18-5-7-5 4v-6ZM6 12 22 3 11 14'
  ]
  const badge=i=>`<i class="ms-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${signs[i]}"/></svg></i>`
  function open(dialog,pet,{save,coin,icon,tone,reduced,refresh}){
    const data=pet.school
    const keys=new Set()
    const find=q=>dialog.querySelector(q)
    const sound=note=>{if(pet.sound)tone(note)}
    let level=Math.min(data.cleared,levels.length-1)
    let game,view,raf,resize,stick,last,hud
    const events=new AbortController()
    const on=(obj,name,fn)=>obj.addEventListener(name,fn,{signal:events.signal})
    const clearInput=()=>{keys.clear();stick=null}
    function stop(){
      cancelAnimationFrame(raf)
      clearInput()
      resize?.disconnect()
      game=view=hud=null
    }
    const format=n=>Number(n.toFixed(1)).toLocaleString('ru')
    function menu(){
      stop()
      dialog.classList.remove('ms-running')
      dialog.innerHTML=`<div class="ms-home">
        <div class="ms-top"><h2>Школьный поход</h2><b>${coin} ${pet.balance}</b><button data-do="close" aria-label="Вернуться к питомцу">${icon('close')}</button></div>
        <p>Укрывайся за партами, собирай кристаллы опыта и победи босса в финальной волне.</p>
        <div class="ms-nav"><h3>Кабинеты</h3><span>${data.cleared} из ${levels.length} пройдено</span>
        <button data-scroll="-1" aria-label="Предыдущие кабинеты">${icon('left')}</button>
        <button data-scroll="1" aria-label="Следующие кабинеты">${icon('right')}</button></div>
        <div class="ms-levels">${levels.map(([title],i)=>`
          <button data-room="${i}" aria-pressed="${i===level}" ${i>data.cleared?'disabled':''}>
            <canvas width="420" height="206" aria-hidden="true"></canvas>
            <span><small>${i<data.cleared?icon('check'):i>data.cleared?icon('lock'):''} Уровень ${i+1}</small><b>${title}</b></span>
          </button>`).join('')}</div>
        <div class="ms-start"><span><strong>${levels[level][1]} · ${waveCount} волн</strong><small>${levels[level][2]}</small></span><button class="ms-primary" data-do="start">Начать поход ${icon('arrow')}</button></div>
        <div class="ms-sub"><h3>Навыки Мемо</h3><span>Остаются навсегда</span></div>
        <div class="ms-stats">${training.map(([desc,,,sign,unit],i)=>{
          const n=data.rank[i],price=cost(n)
          const next=[...data.rank];next[i]++
          return `<button data-train="${i}" ${n>=maxRank||price>pet.balance?'disabled':''}>
            ${badge(sign)}<span><b>${desc}</b><small>${format(stat(data.rank,i))}${unit}${n<maxRank?' → '+format(stat(next,i))+unit:''}</small></span>
            <em>${n>=maxRank?'Макс.':coin+price}</em>
            <div>${Array.from({length:maxRank},(_,k)=>`<i class="${k<n?'earned':''}"></i>`).join('')}</div></button>`
        }).join('')}</div>
        <p class="ms-help">Мемо стреляет сам. Веди по полю пальцем или мышью. Кристаллы притягиваются внутри круга. На пятой волне появится враг с короной. Перед шестой Мемо восстановит 18 сил. На клавиатуре используй стрелки или WASD. Рывок пробивает врагов и на миг защищает. Нажми «Рывок» или пробел. Монеты за побеждённых врагов сохраняются даже при поражении.</p>
      </div>`
      const strip=find('.ms-levels')
      strip.querySelectorAll('canvas').forEach((el,i)=>SchoolArt.cover(el,i))
      const sync=()=>{
        if(!strip.isConnected)return
        find('[data-scroll="-1"]').disabled=strip.scrollLeft<2
        find('[data-scroll="1"]').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2
      }
      strip.onscroll=sync
      requestAnimationFrame(()=>{
        if(!strip.isConnected)return
        const selected=strip.children[level]
        strip.scrollLeft=selected.offsetLeft-(strip.clientWidth-selected.offsetWidth)/2
        sync()
      })
    }
    function panel(title,body,actions){
      clearInput()
      cancelAnimationFrame(raf)
      const pane=find('.ms-pane')
      pane.innerHTML=`<section><small>${levels[level][0]} · Волна ${game.wave} из ${waveCount}</small><h2>${title}</h2>${body}<div class="ms-actions">${actions}</div></section>`
      pane.hidden=false
      pane.scrollTop=0
      find('.ms-field').inert=true
      pane.querySelector('button').focus({preventScroll:true})
    }
    function highlight(i){
      if(!game.options.includes(i))return
      for(const b of dialog.querySelectorAll('[data-preview]')){
        b.setAttribute('aria-pressed',String(+b.dataset.preview===i))
      }
      find('.ms-description').textContent=skills[i][1]
      const take=find('[data-pick]')
      take.dataset.pick=i
      take.textContent=(game.buffs[i]?'Улучшить':'Взять')+' «'+skills[i][0]+'»'
      find('[data-preview="'+i+'"]').focus({preventScroll:true})
    }
    function inspect(i){
      if(!['play','pick'].includes(game?.phase))return
      if(game.pending&&game.options.includes(i)){
        game.phase='pick'
        panel('Выбери навык',`<div class="ms-choices">${game.options.map(k=>
          `<button data-preview="${k}">${badge(k)}<b>${skills[k][0]}</b><small>Ур. ${game.buffs[k]+1}</small></button>`).join('')}</div>
          <p class="ms-description" aria-live="polite"></p>`,
          '<button class="ms-primary" data-pick></button><button data-do="resume">Выбрать позже</button>')
        highlight(i)
      }else if(!game.pending&&game.buffs[i]){
        game.phase='pause'
        panel(skills[i][0],badge(i)+`<p>Уровень ${game.buffs[i]} из ${skills[i][2]} · до конца похода</p><p>${skills[i][1]}</p>`,
          '<button class="ms-primary" data-do="resume">Продолжить</button>')
      }
    }
    function next(){
      const g=game
      if(g.phase==='pick'){inspect(g.options[0]);return}
      const won=g.phase==='won'
      if(won)data.cleared=Math.max(data.cleared,level+1)
      save()
      sound(won?1046:165)
      const onward=won&&level+1<levels.length
      panel(won?'Кабинет пройден!':'Пора передохнуть',
        `<p>Побеждено врагов — ${g.kills}. Монет получено — ${g.coins}.</p>
        <p>${onward?'Дальше — '+levels[level+1][0]+'.':won?'Все десять кабинетов пройдены!':'Монеты сохранены. Их можно потратить на навыки Мемо.'}</p>`,
        `<button class="ms-primary" data-do="${onward?'next':'again'}">${onward?'Следующий кабинет':'Ещё раз'}</button><button data-do="menu">К выбору уровня</button>`)
    }
    function pause(){
      if(game?.phase!=='play')return
      game.phase='pause'
      const names=skills.flatMap(([n],i)=>game.buffs[i]?[n+(game.buffs[i]>1?' ×'+game.buffs[i]:'')]:[])
      panel('Пауза',`<p>${names.length?'В этом походе — '+names.join(', ')+'.':'Собирай кристаллы в круге вокруг Мемо. С каждым уровнем опыта можно выбрать один из трёх навыков.'}</p>
        <p>При выходе монеты останутся, а поход завершится.</p>`,
        '<button class="ms-primary" data-do="resume">Продолжить</button><button data-do="menu">Завершить поход</button>')
    }
    function move(){
      const key=(a,b)=>Number(keys.has(a)||keys.has(b))
      return stick?[stick.dx,stick.dy]:[key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),key('KeyS','ArrowDown')-key('KeyW','ArrowUp')]
    }
    // Cache the HUD once per run. Avoid a mutation (and page observers) on unchanged frames.
    function makeHud(){
      const life=find('.ms-life b'),health=find('.ms-life i'),wave=find('.ms-wave')
      const earned=find('.ms-earned'),dash=find('[data-do="dash"]'),time=find('.ms-dash-label')
      const boss=find('.ms-boss'),bar=find('.ms-boss i'),slots=find('.ms-build'),tip=find('.ms-footer small')
      const xp=find('.ms-xp'),fill=find('.ms-xp i'),points=find('.ms-xp span'),level=find('.ms-xp b')
      const ready=find('.ms-ready')
      const prev={}
      return ()=>{
        const {p,coins,enemies,options,buffs,pending,lv}=game
        if(prev.hp!==p.hp||prev.max!==p.max){
          prev.hp=p.hp;prev.max=p.max
          life.textContent=p.hp+' / '+p.max
          health.style.transform='scaleX('+p.hp/p.max+')'
        }
        const round=game.rest>0?-Math.ceil(game.rest):game.wave
        if(prev.round!==round){
          prev.round=round
          wave.textContent=round<0?'Сбор · '+(-round):'Волна '+round+' / '+waveCount
        }
        if(prev.coins!==coins){prev.coins=coins;earned.textContent='+'+coins}
        const tenths=Math.max(0,Math.ceil(p.cool*10))
        if(prev.tenths!==tenths){
          if(!!prev.tenths!==!!tenths)dash.setAttribute('aria-disabled',String(!!tenths))
          prev.tenths=tenths
          time.textContent=tenths?(tenths/10).toFixed(1).replace('.',',')+' с':'Рывок'
        }
        const chief=game.wave===waveCount&&enemies.find(e=>e.kind===6)
        if(prev.chief!==chief){prev.chief=chief;boss.hidden=!chief}
        if(chief&&prev.bossHP!==chief.hp){
          prev.bossHP=chief.hp
          bar.style.transform='scaleX('+chief.hp/chief.max+')'
        }
        if(prev.xp!==game.xp||prev.lv!==lv){
          prev.xp=game.xp;prev.lv=lv
          level.textContent='Ур. '+lv
          points.textContent=game.xp+' / '+game.need
          xp.setAttribute('aria-valuenow',game.xp)
          xp.setAttribute('aria-valuemax',game.need)
          fill.style.transform='scaleX('+game.xp/game.need+')'
        }
        if(prev.options!==options||prev.pending!==pending){
          prev.options=options;prev.pending=pending
          const list=pending?options:buffs.flatMap((v,i)=>v?[i]:[])
          ready.hidden=!pending
          ready.textContent=pending?'Выбери навык'+(pending>1?' ×'+pending:'')+' ↗':''
          slots.classList.toggle('ms-offer',!!pending)
          slots.innerHTML=list.map((i,j)=>{
            const title=skills[i][0]+', ур. '+(buffs[i]+Number(!!pending))
            return `<button data-skill="${i}" title="${title}" aria-label="${title}">${badge(i)}${pending?'<span>'+skills[i][0]+'</span>':''}${pending||buffs[i]>1?'<b>'+(pending?j+1:'×'+buffs[i])+'</b>':''}</button>`
          }).join('')
          tip.hidden=!!list.length
          slots.hidden=!list.length
          slots.scrollLeft=0
        }
      }
    }
    function loop(now){
      if(!dialog.isConnected||!dialog.open){stop();events.abort();return}
      if(game?.phase!=='play')return
      const dt=Math.min(.085,Math.max(0,(now-last)/1000))
      last=now
      const n=Math.ceil(dt*90)
      const [x,y]=move()
      for(let i=0;i<n;i++)game.tick(dt/n,x,y)
      view.draw(stick);hud()
      if(game.phase==='play')raf=requestAnimationFrame(loop)
      else next()
    }
    function resume(){
      hud()
      find('.ms-pane').hidden=true
      find('.ms-field').inert=false
      find('.ms-court canvas[tabindex]').focus({preventScroll:true})
      game.phase='play';last=performance.now()
      raf=requestAnimationFrame(loop)
    }
    async function start(){
      stop()
      const current=battle(level,data.rank,n=>{pet.balance+=n;save()},sound,reduced())
      game=current
      dialog.classList.add('ms-running')
      dialog.scrollTop=0
      dialog.innerHTML='<p role="status">Мемо собирает рюкзак…</p>'
      const cat=await artwork
      if(!cat){
        if(current===game){menu();find('.ms-help').textContent='Не удалось загрузить Мемо. Открой поход заново.'}
        return
      }
      if(current!==game||!dialog.isConnected||!dialog.open)return
      dialog.innerHTML=`<div class="ms-field">
        <div class="ms-bar"><div class="ms-life"><b></b><i></i></div><b class="ms-wave"></b><span>${coin}<b class="ms-earned"></b></span>
        <button data-do="pause" aria-label="Пауза">${icon('pause')}</button></div>
        <div class="ms-progress"><div class="ms-xp" role="progressbar" aria-label="Опыт Мемо" aria-valuemin="0"><b></b><div><i></i></div><span></span></div><button class="ms-ready" data-do="skills" hidden></button></div>
        <div class="ms-court"><canvas tabindex="0" aria-label="Поле боя. Движение стрелками или WASD, пробел для рывка, Escape для паузы"></canvas>
        <div class="ms-boss" hidden>${levels[level][1]}<i></i></div></div>
        <div class="ms-footer"><div class="ms-build" hidden></div><small>${levels[level][0]} · <span>Собирай кристаллы в круге</span></small>
        <button data-do="dash" class="ms-primary" aria-label="Рывок">${badge(8)}<span class="ms-dash-label">Рывок</span></button></div>
        </div><div class="ms-pane" hidden></div>`
      const canvas=find('canvas')
      view=SchoolArt.renderer(canvas,game,cat)
      view.resize()
      game.start()
      resize=new ResizeObserver(()=>{
        if(current!==game)return
        stick=null
        view.resize();view.draw(null)
      })
      resize.observe(canvas)
      let rect
      const pos=e=>{
        return {x:(e.clientX-rect.left)*game.camera.w/rect.width,y:(e.clientY-rect.top)*game.camera.h/rect.height}
      }
      canvas.onpointerdown=e=>{
        if(stick||e.button!==0||game.phase!=='play')return
        rect=canvas.getBoundingClientRect()
        canvas.setPointerCapture(e.pointerId)
        stick={id:e.pointerId,...pos(e),dx:0,dy:0}
      }
      canvas.onpointermove=e=>{
        if(e.pointerId!==stick?.id)return
        const {x,y}=pos(e),dx=x-stick.x,dy=y-stick.y
        const k=Math.max(36,Math.hypot(dx,dy))
        stick.dx=dx/k;stick.dy=dy/k
        if(k>68){stick.x=x-stick.dx*68;stick.y=y-stick.dy*68}
      }
      canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(stick?.id===e.pointerId)stick=null}
      find('[data-do="dash"]').onpointerdown=e=>{if(e.button===0)game.dash(...move())}
      hud=makeHud()
      resume()
    }
    function back(){
      if(!game)dialog.close()
      else if(game.phase==='play')pause()
      else if(game.phase==='pause'||game.phase==='pick')resume()
      else menu()
    }
    on(dialog,'cancel',e=>{e.preventDefault();back()})
    on(dialog,'keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back();return}
      if(game?.pending&&['play','pick'].includes(game.phase)&&/^Digit[123]$/.test(e.code)){
        e.preventDefault()
        if(!e.repeat){
          const i=game.options[Number(e.code[5])-1]
          if(game.phase==='play')inspect(i)
          else highlight(i)
        }
        return
      }
      if(game?.phase!=='play')return
      if(['KeyW','KeyS','KeyA','KeyD','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)){
        e.preventDefault();keys.add(e.code)
      }
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)game.dash(...move())}
    })
    on(dialog,'keyup',e=>keys.delete(e.code))
    on(window,'blur',pause)
    on(document,'visibilitychange',()=>{if(document.hidden)pause()})
    on(dialog,'click',e=>{
      e.stopPropagation()
      const btn=e.target.closest('button')
      if(!btn||btn.disabled)return
      const {room,train,skill,preview,pick,do:action}=btn.dataset
      if(btn.dataset.scroll){
        const strip=find('.ms-levels')
        strip.scrollBy({left:Number(btn.dataset.scroll)*(strip.clientWidth-48),behavior:reduced()?'instant':'smooth'})
        return
      }
      if(action==='skills'&&game?.pending){inspect(game.options[0]);return}
      if(skill!==undefined){inspect(+skill);return}
      if(preview!==undefined&&game?.phase==='pick'){highlight(+preview);return}
      if(room!==undefined&&+room<=data.cleared){
        level=+room;menu()
        find('[data-room="'+level+'"]').focus({preventScroll:true})
      }else if(train!==undefined){
        const n=data.rank[train],price=cost(n)
        if(n>=maxRank||pet.balance<price)return
        pet.balance-=price;data.rank[train]++
        sound(880);save();menu()
        find('[data-train="'+train+'"]').focus({preventScroll:true})
      }else if(pick!==undefined&&game?.phase==='pick'){
        game.choose(+pick)
        sound(880)
        if(game.pending)inspect(game.options[0])
        else if(game.phase==='play')resume()
      }else if(action==='close')dialog.close()
      else if(action==='menu'){save();menu()}
      else if(action==='start'||action==='again'||action==='next'){
        if(action==='next')level++
        start()
      }else if(action==='pause')pause()
      else if(action==='resume')resume()
      else if(action==='dash'&&!e.detail)game.dash(...move())
    })
    const cleanup=()=>{stop();events.abort();observer.disconnect()}
    const observer=new MutationObserver(()=>{if(!dialog.isConnected)cleanup()})
    observer.observe(dialog.closest('main'),{childList:true})
    on(dialog,'close',()=>{cleanup();dialog.replaceChildren();refresh()})
    menu()
    dialog.showModal()
    const artwork=MemoArt.runner(pet.outfit).catch(()=>null)
  }
  return {open,valid,fresh,count:training.length}
})()
