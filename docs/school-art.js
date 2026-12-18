'use strict'
const SchoolArt=(()=>{
  const tau=Math.PI*2
  const palettes=[
    ['#513047','#915049','#cc885c','#edbe7c','#295b53','#629379','#ffeaba','#f69860'],
    ['#20384b','#49625c','#8e9961','#f0cd84','#134b4b','#358172','#d4ffba','#9dd460'],
    ['#34275a','#64517f','#9777a2','#f6ae92','#383566','#615490','#adfafa','#55c7e9'],
    ['#191e48','#433675','#7457a2','#bd79be','#191c49','#47337b','#e2c6ff','#f4bd63'],
    ['#214256','#547879','#86aca0','#e0c58f','#1a5062','#327b82','#ffedb9','#e3764d'],
    ['#4c2146','#955474','#bb797d','#ffd895','#512448','#985483','#ffdec1','#efb061'],
    ['#71354a','#ad6561','#d5926b','#ffdd8a','#713855','#b45260','#ffe9b7','#6bbeb5'],
    ['#212e52','#40557a','#567797','#d7d4be','#203956','#327084','#80e4ff','#f2a953'],
    ['#172e42','#285365','#3b747a','#8fd6c1','#13273e','#215869','#94ffd7','#ce99fa'],
    ['#3b2135','#744052','#a5584f','#ffc278','#3f2338','#754545','#ffd9a8','#d08b37']
  ]
  function kit(c,paths){
    c.lineJoin=c.lineCap='round'
    function fill(color,edge,w=2){
      if(color){c.fillStyle=color;c.fill()}
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
    }
    function box(x,y,a,b,r,color,edge,w){
      c.beginPath();c.roundRect(x,y,a,b,r);fill(color,edge,w)
    }
    function oval(x,y,a,b,color,edge,w){
      c.beginPath();c.ellipse(x,y,a,b,0,0,tau);fill(color,edge,w)
    }
    function path(d,color,edge,w=2){
      let shape=paths?.get(d)
      if(!shape){
        shape=new Path2D(d)
        if(paths&&paths.size<48)paths.set(d,shape)
      }
      if(color){c.fillStyle=color;c.fill(shape)}
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape)}
    }
    function at(x,y,angle,sx,sy,draw){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);draw();c.restore()
    }
    function linear(x,y,X,Y,...colors){
      const g=c.createLinearGradient(x,y,X,Y)
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
      return g
    }
    function label(str,x,y,size,color,edge,face='Georgia'){
      c.font='bold '+size+'px '+face;c.textAlign='center';c.textBaseline='middle'
      if(edge){c.lineWidth=3.5;c.strokeStyle=edge;c.strokeText(str,x,y)}
      c.fillStyle=color;c.fillText(str,x,y)
    }
    function star(x,y,r,color,angle=0){
      at(x,y,angle,r/12,r/12,()=>path('M0 -12L4 -5L12 -4L6 2L8 10L0 6L-8 10L-6 2L-12 -4L-4 -5Z',color,'#9b462c',1.4))
    }
    return {box,oval,path,at,linear,label,star}
  }
  function sheet(w,h,ratio){
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    const c=canvas.getContext('2d')
    c.scale(ratio,ratio)
    return c
  }
  function room(c,w,h,l){
    const {box,oval,path,at,linear,label,star}=kit(c)
    const [rim,wall,floor,light,board,mid,chalk,accent]=palettes[l]
    box(0,0,w,h,0,linear(0,0,0,h,rim,wall,rim))
    box(0,94,w,h-94,0,linear(0,92,w,h,wall,floor,wall))
    const tiled=[2,7,8].includes(l)
    for(let i=0,y=94;y<h;y+=tiled?62:44,i++){
      const len=tiled?62:142
      for(let j=0,x=tiled?0:-i*57%len;x<w;x+=len,j++){
        const n=Math.sin(42*i+721*j)
        box(x,y,len,tiled?62:44,2,n>0?'#ffe9b50a':'#34154409',rim+'48',1.5)
        box(x+3,y+1,len-6,1,0,'#fff2e52b')
        if(!tiled)box(x+49+30*n,y+21+14*n,26+12*n,1.3,1,rim+'22')
      }
    }
    box(12,107,w-24,h-120,14,null,light+'54',2)
    box(17,112,w-34,h-130,10,null,rim+'54',2)
    // Inlaid emblem and rings on the floor.
    const R=Math.min(w,h-95)*.32
    at(w/2,h*.5+45,0,R/100,R/100,()=>{
      oval(0,0,100,100,rim+'12',light+'43',1.6)
      oval(0,0,94,94,null,light+'35',.9)
      oval(0,0,69,69,null,light+'26',1)
      for(let i=0;i<16;i++)at(0,0,i*tau/16,1,1,()=>path('M0-87L3-81L0-75L-3-81Z',light+'66'))
      label('m',0,0,92,light+'36')
    })
    for(let i=0;i<3;i++){
      const x=w*(.15+i*.39)
      path('M'+x+' 90l-228 '+h+'h117l148 -'+h+'Z',linear(0,90,0,h,chalk+'29',chalk+'00'))
    }
    box(0,0,w,92,0,linear(0,0,0,92,wall,rim))
    for(let x=0;x<w;x+=33)box(x,0,1.2,90,0,rim+'88')
    box(0,86,w,14,0,linear(0,86,0,100,light,wall,rim))
    const bw=Math.min(300,w*.4)
    at(w/2,42,0,bw/280,1,()=>{
      box(-144,-42,288,91,5,wall,rim,3)
      box(-137,-38,274,80,2,linear(0,-38,0,42,mid,board),light,2)
      const pigment=chalk+'cd'
      label(['x² + y² = r²','CO₂ + H₂O','2H₂ + O₂','F = G m₁m₂ / r²','N  55°  ·  E  37°','До   Ре   Ми','R + G + B','E = mc²','01 10 11','Аа   Бб   Вв'][l],l===3?-26:-14,7,l===3?19:21,pigment)
      if(l>=4)label(['⊕','♫','◉','ϟ','</>','¶'][l-4],94,3,27,pigment)
      if(l===0)path('M72 21L72 -16L121 21ZM72 13h8v8M-95 15h-29l14-30Z',null,pigment)
      if(l===1)path('M-122-24C-120 6-84-5-86 26M-86-24C-88 5-121-3-122 26M-119-16h30M-120 18h32M-113 9h15M-113-9h16M78 20Q77-25 120-21Q117 19 78 20L105-9',null,pigment)
      if(l===2)for(let i=0;i<3;i++)at(91,1,i*Math.PI/3,1,1,()=>oval(0,0,30,10,null,pigment,1.6))
      if(l===3)at(99,0,-.4,1,1,()=>{oval(0,0,16,16,null,pigment);oval(0,0,32,8,null,pigment)})
      box(-152,42,304,6,2,light,rim,1)
      box(75,38,19,4,1,'#fff1c8')
      box(-113,34,32,8,2,'#b7836c',rim,1)
    })
    for(const side of [-1,1]){
      const space=(w-bw)/2
      at(w/2+side*(w/2-space*.45),43,0,Math.min(1,space/183),1,()=>{
        box(-60,-48,120,87,7,linear(0,-35,0,38,l===3?'#1e154f':'#699bae',l===3?'#a16abb':chalk),rim,5)
        if(l!==3){
          path('M-58 24Q-33 10 -16 22Q43 -6 58 16V38H-58Z',mid+'a6')
          oval(-25,-14,12,12,'#fff7c0')
        }else for(let i=0;i<10;i++)oval(50*Math.cos(23*i),28*Math.sin(i),1.5,1.5,chalk)
        box(-3,-48,6,83,1,rim)
        box(-59,-8,118,5,1,rim)
        box(-66,35,132,9,3,light,rim)
        path('M-73-48H-39Q-44-13-61 10L-48 38H-73ZM73-48H39Q44-13 61 10L48 38H73Z',mid,rim,3)
        if(l===1||side<0){
          for(let j=-2;j<=2;j++)at(-30,19,j*.48,1,1,()=>oval(0,-13,6,17,j%2?'#66a85c':'#a7c452','#315553'))
          path('M-46 17H-14L-19 35H-42Z','#e18056',rim)
        }
        if(l===2)for(let i=0;i<2;i++)at(32-i*22,34,0,.7,.84,()=>{
          path('M-6-39H6V-25L17-5Q18 0 12 0H-12Q-18 0-17-5L-6-25Z','#d4fffcba',rim,3)
          path('M-8-16H8L15-4H-15Z',i?'#fb759d':'#49ccbe')
        })
      })
      // Side bookcases, pot plants and small pencils frame the playing area.
      at(side===1?w:0,0,0,-side,1,()=>{
        box(-6,96,18,h,2,rim)
        for(let y=116;y<h-95;y+=151){
          box(-7,y,22,101,3,wall,rim,3)
          for(let i=0;i<7;i++)box(-6,y+5+13*i,14+i%3*3,11,2,[accent,mid,light,wall][i%4],rim,1.7)
        }
        box(0,h-12,w/2+1,14,1,rim)
        for(let i=0;i<5;i++)at(4,h-4,-.17+i*.39,1,1,()=>oval(0,-18,8,25,i%2?mid:board,rim))
      })
    }
    // Each subject has its own wall decorations, outside the collision area.
    if(l===1){
      for(const side of [-1,1])at(side===1?0:w,0,0,side,1,()=>{
        for(let i=0;i<5;i++){
          const x=18+i*(w*.18/5)
          const end=20+27*Math.sin(i+1)
          path('M'+x+' 0q-10 14 3 '+end,null,'#193b43',2)
          for(let j=0;j<end/9;j++)at(x,8+j*9,j%2?-.8:.8,1,1,()=>oval(0,0,8,4,j%2?'#92bc62':'#6aa255','#244337',1.5))
        }
      })
    }else if(l===2){
      for(const side of [-1,1])at(side===1?0:w,0,0,side,1,()=>{
        path('M10 0V55Q10 73 28 73H43',null,rim,11)
        path('M10 0V55Q10 73 28 73H43',null,'#b38993',6)
        oval(12,21,11,11,light,rim,3)
        path('M12 22L17 16',null,rim,2.5)
      })
    }else if(l===3){
      for(let j=0;j<42;j++){
        const x=23+(w-46)*(.5+.5*Math.sin(13*j)),y=124+(h-150)*(.5+.5*Math.cos(j*16))
        if(j%4===0)path('M'+(x-4)+' '+y+'h8m-4-4v8',null,'#ffecbe88',1.8)
        else oval(x,y,1.8,1.8,'#fffada66')
      }
    }
    for(const side of [-1,1])at(side===1?0:w,h,0,side,1,()=>{
      at(64,0,-.17,1,1,()=>{
        box(-39,-17,78,30,4,'#da8567',rim)
        box(-31,-13,62,20,2,'#ffe6b2')
        path('M-16-9H21',null,'#ba7458',1.5)
      })
      at(116,-9,.19,1,1,()=>{
        path('M-29 5V-5H18L28 0L18 5Z','#e7b355',rim)
        box(-29,-4,9,8,1,'#e56a78')
      })
    })
    const shade=c.createRadialGradient(w/2,h/2,40,w/2,h/2,Math.hypot(w,h)*.52)
    shade.addColorStop(0,'#25163700');shade.addColorStop(.7,'#2516370a');shade.addColorStop(1,'#24113177')
    box(0,0,w,h,0,shade)
  }

  const inks=[
    ['#fff0c8','#f9b898','#c34750','2'],['#ffef9d','#eea433','#b64a2c','1'],
    ['#b694fe','#7451b6','#49275d','2−'],['#9bddfb','#5792c6','#293363','3−'],
    ['#cff697','#65ba78','#29594c','2'],['#ecffa4','#82cd7c','#37514a','1'],
    ['#ffb19a','#ca475a','#712342','2']
  ]
  function enemy(c,k,l){
    const {box,oval,path,at,linear,label,star}=kit(c)
    let [a,b,d,grade]=inks[k]
    if(k===6&&l<4)[a,b,d]=[inks[6],inks[4],inks[2],['#e295ff','#8550bb','#351c66']][l]
    if(k===6&&l>=4)[a,b,d]=[palettes[l][6],palettes[l][7],palettes[l][0]]
    const edge='#392039',white='#fffae5'
    const fill=linear(-16,-28,11,21,a,b,d)
    if(k===0){
      path('M-24-26Q-11-23 13-27L25-15L22 20L10 17L4 23L-6 19L-16 24L-24 19Z',fill,edge,2.4)
      path('M13-26L11-13L24-15Z',white,d,1.5)
      for(let y=-7;y<18;y+=7)path('M-21 '+y+'h41',null,'#b25f674f',1)
      path('M-15-23V17',null,'#c7565b77',1.4)
    }else if(k===1){
      path('M0-29L30 12L9 10L0 22L-9 10L-30 12Z',fill,edge,2.5)
      path('M0-29L9 10L0 22L-9 10Z','#fff2c2',d,1.4)
      path('M0-23V15L-7 9Z','#ffc953')
    }else if(k===2){
      box(-10,-32,20,13,2,'#d68a5e',edge,2)
      path('M-13-24H13V-14Q31-7 21 18Q0 24-21 18Q-31-7-13-14Z',fill,edge,2.5)
      box(-16,-25,32,8,3,'#c1a8ee',edge)
      path('M-17-7Q-8-13 0-7T18-8L19 15H-18Z','#572f86')
      oval(5,-13,2,2,white)
      oval(14,-34,3,4,b,edge,1)
    }else if(k===4){
      for(let i=0;i<8;i++)at(0,0,i*tau/8,1,1,()=>path('M-11-17Q-14-25 0-33Q16-22 11-17Z',i%2?'#9dd755':'#73b561',edge,2))
      oval(0,0,23,22,linear(0,-22,0,20,'#ffb355','#df415c'),edge,2)
      path('M-16 9Q0 14 16 9Q0 30-16 9Z',edge)
      path('M-11 11L-6 17L-3 12M4 12L7 17L12 11',white)
      for(let i=-1;i<2;i++)oval(i*10,-13+3*Math.abs(i),3,3,'#fff2b0')
    }else if(k===5){
      for(let i=0;i<7;i++)at(0,0,i*tau/7,1,1,()=>{box(-2,-29,4,11,2,d);oval(0,-29,4,4,a,edge)})
      oval(0,0,21,21,fill,edge,2.3)
      oval(6,-13,4,3,'#fcffaa')
    }else if(k===3){
      box(-25,-24,50,45,6,white,edge,2.6)
      box(-26,-28,52,44,5,fill,edge,2.6)
      box(-21,-24,43,36,3,null,a,1.2)
      for(let j=0;j<4;j++)box(-31,-22+j*10,10,5,2,'#ddc6a9',edge,1.5)
      path('M13 18v12l5-4 5 4V17','#ef6058',edge,1.5)
      box(-10,-21,23,12,2,white,edge,1.4)
      path('M-5-17H9M-5-13H6',null,d,1.3)
    }else if(l===1){
      for(let j=0;j<7;j++)at(0,0,j*tau/7,1,1,()=>path('M-12-13Q-25-37 0-42Q25-37 12-13Z',j%2?'#ff8b67':'#ffc969',edge))
      oval(0,-3,27,27,fill,edge,2.8)
      path('M-8-22Q-27-48 0-38Q27-48 8-22Z','#aada63',edge)
      star(0,-15,7,'#ffea78')
    }else if(l===2){
      path('M-12-33H12V-17L30 16Q35 26 22 26H-22Q-35 26-30 16L-12-17Z',fill,edge,2.7)
      path('M-18-6Q-10-12 0-6T17-6L28 18Q30 23 22 23H-22Q-30 23-28 18Z','#539eb7')
      box(-16,-37,32,9,3,'#c3ddef',edge)
      for(let j=0;j<3;j++)oval(-9+8*j,-47+7*j,3,4,'#a4ffbc',edge,1)
      oval(0,-19,4,4,'#beffab')
    }else if(l===3){
      oval(0,-3,32,31,fill,edge,2.8)
      at(0,-6,-.41,1,1,()=>{oval(0,0,50,12,null,edge,8);oval(0,0,50,12,null,'#f8b451',5)})
      oval(0,0,22,21,'#391e59')
      star(10,-26,9,'#ffcf55')
    }else if(l===4){
      oval(0,-5,31,32,'#55b6da',edge,3)
      path('M-29-14L-13-33L8-33L14-26L-5-11L-13-3L-20-11ZM12-12L23-19L30-8L26 1L12-1Z','#8bc862','#357463')
      oval(0,-5,17,31,null,'#fff5cd66',1.3)
      path('M-32-33Q-53 21-4 30M-3 27V34M-19 34H18',null,edge,5)
    }else if(l===5){
      path('M-27 4L-25-38L21-50L22 4H12V-33L-15-25V9Z',fill,edge,3)
      oval(0,3,28,22,fill,edge,2.7)
      path('M-31 6Q-34-35 0-32Q34-35 31 6',null,edge,4)
      for(const x of [-28,28])box(x-5,-8,11,23,4,'#ffbf57',edge,2)
    }else if(l===6){
      path('M-32 15Q-45-21-11-34Q24-45 33-18Q37-8 26-7Q20-5 30 8Q27 29 0 24Q-24 26-32 15',fill,edge,3)
      for(let j=0;j<4;j++)oval(-24+j*14,-24+Math.abs(j-2)*5,6,6,['#4bcfc7','#f02556','#a64fc7','#ffe557'][j],edge,1.5)
      path('M14-10L37-41',null,edge,6);path('M14-10L37-41',null,'#fcaf4d',3)
    }else if(l===7){
      for(const x of [-19,19]){
        box(x-5,-32,10,30,3,'#bed1e1',edge)
        oval(x,-34,9,9,'#8bf4ff',edge)
      }
      path('M-15-36L0-51L-3-31L14-37',null,'#feef68',4)
      box(-28,-18,56,43,9,fill,edge,3)
      box(-21,-10,42,19,4,'#183b5d',edge)
    }else if(l===8){
      for(let j=0;j<5;j++){
        box(-37,-24+10*j,74,5,1,'#91dfdf',edge)
        box(-22+10*j,-39,5,70,1,'#91dfdf',edge)
      }
      box(-29,-32,58,56,7,fill,edge,3)
      box(-24,-27,48,45,5,'#162a47',edge)
      label('101',0,-16,14,'#72ffcb')
    }else if(l===9){
      path('M-36-30Q-20-37 0-29Q20-37 36-30V23Q19 19 0 28Q-18 19-36 23Z',fill,edge,3)
      path('M-34-25Q-20-32 0-24Q20-32 34-25M0-24V-8',null,'#ffe9b5',3)
      path('M12-28V-10L17-14L22-10V-29','#bb2544',edge)
      path('M-17-31L-26-49L-9-42L0-52L9-42L25-49L17-31Z','#ffcf59',edge,2)
    }else{
      path('M-29 17Q-30-14-19-24L-22-35L-8-28Q0-32 8-28L22-35L19-24Q30-14 29 17Q24 29 0 19Q-24 29-29 17Z',fill,edge,2.5)
      path('M-18-26L-25-47L-9-39L0-53L9-39L25-47L18-26Q0-30-18-26Z',linear(0,-49,0,-26,'#fff581','#e38937'),edge,2.2)
      star(0,-38,6,'#ed4666')
    }
    // Ink strokes and paper grain avoid a polished, metallic surface.
    for(let i=0;i<36;i++)oval(Math.sin(i*31)*17,Math.cos(i*13)*15,1+(i%3)*.65,.53,i%2?'#ffffff35':'#340f3522')
    if(k===0||k===6&&!l)label(grade,0,k===6?-14:-12,grade.length===1?23:18,k<2?'#ab263d':white,k<2?null:d,'Georgia')
    for(const f of [-1,1])at(10*f,6,0,f,1,()=>{
      path('M-7-3L7-8Q8 10-5 4Z',white,edge,1.7)
      oval(-1,0,2.5,3.8,edge)
      path('M-7-3L8-9',null,edge,3.1)
    })
    if(k!==4)path('M-5 14Q-2 10 5 13',edge,edge,1.8)
  }
  function monster(c,e,t,l,sprite,tools){
    const {at,oval,path,linear}=tools
    const k=e.kind
    const fly=k===1||k===2||k===6
    const beat=t*(k===3?6:fly?5:10)+e.seed
    const wave=Math.sin(beat)
    const squash=e.warn>0 ? .77 : e.hurt>0 ? 1+.13*e.hurt/.14 : 1+.045*wave
    const sc=e.r/(k===6?19:21)
    const y=fly?wave*3-5:-Math.abs(wave)*4
    at(e.x,e.y+y,e.warn>0?-.2*e.side:.065*wave,sc,sc,()=>{
      for(const side of [-1,1]){
        if(k===2){
          at(side*11,15,side*wave*.4,side,1,()=>path('M-7 0Q-4 22 9 11Q16 3 19 9Q15-3 6 3L5-3Z','#9664ce','#392039',2))
        }else if((k===6&&l)||k===4){
          if(l===1||k===4)at(side*8,18,side*wave*.22,side,1,()=>path('M0-2Q11-13 26-6Q20 11 0 7Z','#63a765','#392039',2))
        }else if(fly){
          at(side*18,-4,side*(e.warn>0?1.15:Math.sin(beat*2)*.42),side,1,()=>{
            path(k===1?'M-3 6L22-15L18 2L6 11Z':'M-3 8Q0-15 25-14L18-4L26 3Q13 1 11 12Q6 6-3 8Z',
              k===1?'#fff8c7':linear(0,-16,0,10,'#98568a','#482453'),'#392039',2.2)
            path('M3 4L15 -6',null,'#53254f99',1.4)
          })
        }else oval(side*13,21+4*wave*side,7,5,'#61324b','#392039',2)
      }
      at(0,0,0,2-squash,squash,()=>c.drawImage(sprite,-54,-56,108,96))
      if(e.ice>0||e.slow>0)oval(0,0,28,29,'#80eaff44','#91f6ff',1.5)
      if(e.hurt>0)oval(0,-4,23,22,'#fff8d859')
    })
  }
  function furniture(c,s){
    const l=s.level
    const {at,box,oval,line,path,linear,label}=kit(c)
    const [rim,wall,,light,board,mid,chalk,accent]=palettes[l]
    const edge='#39253b'
    function instrument(){
      if(l===0){
        path('M-29 17L-29-23L31 17ZM-18 7L-18-6L2 7Z','#fbd66b',edge)
        for(let i=0;i<8;i++)box(-22+i*6,12,1,4,0,edge)
      }else if(l===1){
        box(-13,10,26,10,4,'#c5814b',edge)
        path('M0 10V-27M0-12L14-22M0-3L-15-9',null,'#315a38',3)
        for(const [x,y,t] of [[-13,-15,.4],[10,-20,-.6],[14,-3,-.25]])at(x,y,t,1,1,()=>oval(0,0,14,7,'#a5cd66','#315a38'))
      }else if(l===2){
        for(let j=0;j<2;j++)at(-14+27*j,18,0,1,j?.8:1,()=>{
          path('M-5-45H5V-29L16-5Q17 0 11 0H-11Q-17 0-16-5L-5-29Z','#cefbff',edge,2)
          path('M-8-16H8L14-3H-14Z',j?'#fa6d89':'#29bbbf')
          box(-7,-47,14,5,1,'#c5814b',edge)
        })
      }else if(l===3||l===4){
        box(-16,14,32,5,2,'#ffd56d',edge)
        path('M0-7V16M-21-26Q-39 16 17 11',null,edge,4)
        oval(0,-10,22,22,l===4?'#4cb7df':'#8c6ad4',edge,2.4)
        if(l===4)path('M-20-15L-8-29L1-27L3-18L-6-12L-7-4L-15-6ZM4-8L13-17L20-10L10 6Z','#a0d26c','#316853',1.4)
        else at(0,-8,-.4,1,1,()=>oval(0,0,34,8,null,'#ffe294',4))
      }else if(l===5){
        box(-30,-18,60,37,5,'#453047',edge)
        for(let i=0;i<8;i++){
          box(-27+7*i,-6,6,20,1,'#fff6dc')
          if(i%3)box(-29+7*i,-6,4,12,1,edge)
        }
        label('♫',4,-22,27,'#ffe190',edge)
      }else if(l===6){
        oval(0,0,28,21,'#ffe0ab',edge)
        for(let i=0;i<5;i++)oval(18*Math.cos(i*1.14),12*Math.sin(i*1.14),5,5,['#d43c60','#5bb5f7','#ffc62d','#67c455','#8e59b8'][i])
        path('M-19 18L25-21',null,edge,5);path('M-19 18L25-21',null,'#eaa063',3)
        oval(23,-21,5,6,'#4264bb',edge)
      }else if(l===7){
        box(-24,10,48,9,3,'#e78449',edge)
        for(const x of [-15,15]){
          box(x-4,-20,8,31,2,'#bdcfdf',edge)
          oval(x,-20,8,8,'#9bfbff',edge)
        }
        path('M-15-22L0-33L-3-15L15-20',null,'#fff793',3)
      }else if(l===8){
        box(-8,-7,16,24,2,'#aec7ce',edge)
        box(-30,-26,60,36,5,'#a0b7bc',edge)
        box(-25,-22,50,27,3,board)
        label('>_',0,-10,18,'#8cffc6')
        box(-22,13,44,9,2,'#e4dcdc',edge)
      }else{
        path('M-32-14Q-20-20 0-14Q20-20 32-14V18Q15 13 0 20Q-15 13-32 18Z','#fff2c7',edge)
        path('M0-13V19M-25-6H-7M7-6H25M-25 1H-7M7 1H25M-25 8H-7M7 8H25',null,'#b58776',1.7)
        path('M15-15V21L19 17L23 21V-15','#d94354')
      }
    }
    // A row of framed subject emblems on the far wall, visible as the camera travels.
    for(const x of [133,532,1068,1467])at(x,46,0,.92,.92,()=>{
      box(-49,-39,98,76,6,mid,rim,4)
      box(-43,-33,86,64,5,board,light)
      instrument()
    })
    for(const block of s.blocks){
      const {x,y,a,b,type}=block
      at(x,y,0,1,1,()=>{
        box(-a-3,-b+6,a*2+9,b*2+6,14,'#29132d50')
        box(-a,-b,a*2,b*2,9,linear(0,-b,0,b,wall,rim),edge,3)
        if(type===1){
          box(-a,-b,a*2,b*2-14,10,linear(0,-b,0,b,'#ce9270','#823d45'),edge)
          oval(0,-6,32,28,'#542c3c',edge)
          for(let j=0;j<9;j++)at(0,-10,j*2.39,1,1,()=>{
            const len=13+12*Math.sin(j+2)
            oval(0,-len,10,18,j%2?'#74ab67':'#a7c660','#304942',2.4)
            path('M0 0V-'+(len+12),null,'#41664e',1.5)
          })
        }else if(type===2){
          box(-a,-b,a*2,b*2-13,7,'#94505a',edge)
          box(-a+6,-b+6,a*2-12,b*2-26,3,rim)
          for(let j=0;j<11;j++){
            const size=29+7*Math.cos(j*2.5)
            const color=[accent,light,mid,'#e57c67','#e5bbe8'][j%5]
            box(-a+9+10*j,17-size,10,size,2,color,edge,1.4)
            box(-a+11+10*j,10,6,2,1,'#ffecab')
          }
          box(-a+3,18,a*2-6,7,2,light,edge)
        }else{
          box(-a,-b,a*2,b*2-13,8,linear(0,-b,0,b,type?mid:'#f5ba7b',type?board:'#bf7256'),edge,3)
          box(-a+4,-b+4,a*2-8,3,1,'#ffecb488')
          box(-11,b-9,22,4,2,light,edge,1)
          if(!type){
            at(-41,-5,-.15,1,1,()=>{
              box(-18,-21,36,39,2,'#fff7dd','#794546')
              for(let j=0;j<5;j++)box(-12,-14+j*6,22,1,0,'#ba9b89')
              path('M10 19L19-18',null,rim,5);path('M10 19L19-18',null,'#ffcd57',3)
            })
          }
          at(type?0:26,-5,0,type?1.12:.9,type?1.12:.9,instrument)
        }
      })
    }
  }

  function cover(canvas,l){
    const c=canvas.getContext('2d')
    const {at,oval,star,box,linear}=kit(c)
    c.save();c.scale(canvas.width/420,canvas.height/206)
    room(c,420,206,l)
    box(0,0,420,206,0,linear(0,0,0,206,'#2c173300','#20102f7a'))
    for(const [x,y,k,r,a] of [[82,136,[0,4,3,2,1,2,4,3,1,3][l],.94,-.21],[331,127,[1,5,2,1,0,1,2,1,3,4][l],1,.18],[210,120,6,1.66,0]]){
      oval(x,y+24*r,30*r,7*r,'#190e324d')
      at(x,y,a,r,r,()=>{
        if(k===6&&l===0)for(const d of [-1,1])at(20*d,0,0,d,1,()=>kit(c).path('M0 5Q8-26 37-22L26-11L34-2Q23-6 15 11L7 5Z','#713765','#401e44'))
        enemy(c,k,l)
      })
    }
    for(const [x,y] of [[132,101],[283,64],[297,168],[35,54],[369,110],[156,159]])star(x,y,7,'#ffdb64',.3)
    c.restore()
  }

  function renderer(canvas,s,cat){
    const c=canvas.getContext('2d')
    const tools=kit(c,new Map())
    const {box,oval,at,star,path,label}=tools
    // Paint the facets and glow once. Only the positions change while playing.
    const crystal=sheet(38,40,2)
    const jewel=kit(crystal)
    const glow=crystal.createRadialGradient(19,20,2,19,20,18)
    glow.addColorStop(0,'#83fffed9');glow.addColorStop(1,'#52dcec00')
    jewel.oval(19,20,18,18,glow)
    jewel.path('M19 8L28 18L19 32L10 18Z','#107694','#15344d',2.2)
    jewel.path('M19 9L27 18L19 30L11 18Z','#36e4d6','#bffff8',1.3)
    jewel.path('M11 18L19 10V18Z','#ffffff')
    jewel.path('M19 18L27 18L19 30Z','#149ad6')
    jewel.path('M11 18H19V29Z','#4dc6f5')
    const gem=crystal.canvas
    const sprites=inks.map((_,k)=>{
      const ctx=sheet(108,96,3)
      ctx.translate(54,56);enemy(ctx,k,s.level)
      return ctx.canvas
    })
    let bg,oldWidth,oldHeight,oldDpr,scale,scrollX,scrollY
    function resize(){
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(!width||!height||(width===oldWidth&&height===oldHeight&&devicePixelRatio===oldDpr))return
      oldWidth=width;oldHeight=height;oldDpr=devicePixelRatio
      scale=Math.max(width/1460,height/1070,Math.min(Math.sqrt(width*height/505000),width/500,height/490))
      const w=width/scale,h=height/scale
      // Keep the static classroom on its own layer. Bound the moving surface on Retina screens.
      const ratio=Math.min(2.4,scale*devicePixelRatio,Math.sqrt(1500000/(w*h)))
      s.resize(w,h)
      const floor=sheet(s.w,s.h,Math.min(1.35,scale*devicePixelRatio))
      room(floor,s.w,s.h,s.level)
      furniture(floor,s)
      bg?.remove()
      bg=floor.canvas
      bg.setAttribute('aria-hidden','true')
      bg.className='ms-room'
      bg.style.width=s.w*scale+'px'
      bg.style.height=s.h*scale+'px'
      scrollX=scrollY=null
      canvas.after(bg)
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      c.scale(canvas.width/w,canvas.height/h)
      c.lineJoin=c.lineCap='round'
    }
    function memo(p,t){
      const run=s.reduced?0:Math.min(1,Math.hypot(p.vx,p.vy)/150)
      const gait=Math.sin(p.step)*run
      const bob=Math.abs(gait)*4+Math.sin(t*3)*1.1
      if(p.shield){
        oval(p.x,p.y-4,42,45,'#6ef5ff1f','#b4faff',2.2)
        for(let i=0;i<p.shield;i++)oval(p.x+40*Math.cos(t*2+i*3.14),p.y-4+43*Math.sin(t*2+i*3.14),4,4,'#ceffff','#147488',1)
      }
      if(p.guard>0)oval(p.x,p.y-4,38,41,p.flash>0?'#ff648452':'#ffeba427',p.flash>0?'#ff8594':'#fff6b8',2)
      if(!s.reduced&&p.dash>0)for(let i=1;i<4;i++)oval(p.x-p.dx*i*20,p.y-p.dy*i*20,24-i*4,24-i*4,'#fffbab66')
      const facing=s.reduced?-p.side:-p.turn
      const recoil=s.reduced?0:Math.max(0,p.recoil)*28
      at(p.x,p.y+27-bob,0,.18+recoil*.001,.18-recoil*.001,()=>{
        at(65*facing,-46,-facing*(.15*Math.sin(t*5)+.2*run),facing,1,()=>cat.tail(c,425,436))
        at(0,-38,-.08*gait+.105*Math.max(-1,Math.min(1,p.vx/200)),1,1,()=>{
          cat.body(c,360,444)
          at(13*p.turn,-120,.046*Math.sin(t*4)+.05*gait,1,1,()=>(t%4>3.86||p.flash>0?cat.blink:cat.head)(c,360,324))
        })
        for(const f of [-1,1])at(-63*f+gait*12,-30+f*gait*24,.33*f*gait,f,1,()=>cat.foot(c,293,452))
      })
    }
    function fx(f){
      const k=1-f.left/f.life
      c.save()
      c.globalAlpha=Math.min(1,(1-k)*3)
      c.translate(f.x,f.y)
      if(f.type==='glint'){
        oval(0,0,4+10*k,4+10*k,null,f.color,2)
        path('M-6 0H6M0-6V6',null,'#ffffff',1.7)
      }
      if(f.type==='zap'){
        const x=f.tx-f.x,y=f.ty-f.y
        c.beginPath();c.moveTo(0,0);c.lineTo(x*.5+14,y*.44-16);c.lineTo(x*.5-6,y*.44+7);c.lineTo(x,y)
        c.strokeStyle='#4d6bcd';c.lineWidth=6;c.stroke();c.strokeStyle=f.color;c.lineWidth=3;c.stroke()
      }
      if(f.type==='ring')oval(0,0,5+k*f.r,5+k*f.r,null,f.color,5-4*k)
      if(f.type==='pop')star(0,0,12-7*k,f.color,k)
      if(f.type==='paper')for(let j=0;j<8;j++)at(0,0,j*tau/8,1,1,()=>box(-3,14+38*k,6,9,1,j%2?'#ffdf82':'#fff0d5'))
      if(f.type==='coin'||f.type==='text'){
        c.translate(0,-24-(s.reduced?0:37*k))
        if(f.type==='coin'){
          oval(-12,0,11,11,'#f8ad39','#773622',2)
          oval(-12,-1,8,8,'#ffde72','#fff3b1',1.5)
          label('m',-12,-1,12,'#8e4625')
        }
        label(f.label,10,0,18,f.color,'#39243e','Arial')
      }
      c.restore()
    }
    function draw(stick){
      if(!bg)return
      const {p,w,h}=s
      const t=s.reduced?0:s.t
      const cam=s.camera
      c.clearRect(0,0,cam.w,cam.h)
      if(scrollX!==cam.x||scrollY!==cam.y){
        scrollX=cam.x;scrollY=cam.y
        bg.style.transform='translate3d('+(-scrollX*scale)+'px,'+(-scrollY*scale)+'px,0)'
      }
      c.save()
      c.translate(-scrollX,-scrollY)
      const radius=s.pickup
      oval(p.x,p.y,radius,radius,'#57efda10','#18395155',2.5)
      c.setLineDash([9,7])
      oval(p.x,p.y,radius,radius,null,'#abfff2cc',1.65)
      c.setLineDash([])
      for(const drop of s.drops){
        const lift=s.reduced?0:drop.age<.33?9*Math.sin(drop.age*9.52):1.6*Math.sin(drop.age*4)
        const size=drop.value===1?29:drop.value===2?36:43
        c.drawImage(gem,drop.x-size*.5,drop.y-size*.5-lift,size,size)
      }
      if(s.stamp){
        const {x,y,time,r}=s.stamp
        const k=1-time/1.28
        oval(x,y,r,r,'#c91f4570','#ffe2b7',2)
        oval(x,y,r*k,r*k,'#ec234848','#ff5366',3)
        label('!',x,y-32,26,'#fff6d8','#a51943')
      }
      for(const e of s.enemies){
        if(e.wake>0){
          oval(e.x,e.y,e.r+5,e.r+5,'#72233175','#ffdfb4',2)
          oval(e.x,e.y,e.r+6+e.wake*21,e.r+6+e.wake*21,null,'#fff2c2',2)
          label('!',e.x,e.y+1,24,'#fff4c2')
        }else{
          oval(e.x,e.y+e.r,e.r*1.04,e.r*.35,'#20123050')
          if(e.warn>0)at(e.x,e.y,e.aim,1,1,()=>{
            box(0,-12,211,24,6,'#eb385458')
            c.setLineDash([9,7]);path('M0 0H212',null,'#fff5ce',3);c.setLineDash([])
          })
          if((e.kind===6||e.kind===2)&&e.skill<.55)oval(e.x,e.y,e.r+7,e.r+7,'#ff60933d','#ffacb7',2)
        }
      }
      oval(p.x,p.y+24,33,10,'#3114315e','#ffe495aa',1.8)
      for(const e of s.enemies)if(e.wake<=0){
        monster(c,e,t,s.level,sprites[e.kind],tools)
        if(e.veteran)at(e.x,e.y-e.r-22,0,1,1,()=>path('M-13 4L-15-7L-5-2L0-10L5-2L15-7L13 4Z','#ffd362','#673049',2))
        if(e.hp<e.max&&e.kind!==6){
          box(e.x-16,e.y+e.r+5,32,5,2,'#381f32')
          box(e.x-15,e.y+e.r+6,30*e.hp/e.max,3,2,'#ff9092')
        }
      }
      if(s.bird)at(s.bird.x,s.bird.y,.16*Math.sin(t*6),1,1,()=>{
        path('M-18-8L21-14L1 14L-4 5L-11 12L-9 0Z','#fff2c6','#4c3356',1.7)
        path('M-9 0L21-14L-4 5L-11 12Z','#f1b356','#875352',1.4)
      })
      memo(p,t)
      if(!s.reduced){
        for(let j=0;j<19;j++){
          const x=(Math.cos(j*41)*.46+.5)*w+5*Math.sin(t+j)
          const y=114+(h-130)*(.5+.47*Math.sin(j*13)) + 8*Math.sin(.63*t+j)
          oval(x,y,1.6,1.6,'rgba(255,244,181,'+(.34+.23*Math.sin(t+j))+')')
        }
      }
      for(const o of s.orbs)at(o.x,o.y,s.t*6,1,1,()=>{
        oval(0,0,12,12,'#baeffd','#30416d')
        path('M-16 0L0-4L16 0L0 4Z','#fff2c0','#456895',1.6)
      })
      for(const b of s.bullets)at(b.x,b.y,b.a,1,1,()=>{
        if(b.ink){
          if(b.spin)star(-10,0,9,'#ffd978',t*4)
          oval(-5,0,14,9,'#fe4675a6')
          oval(0,0,8,8,'#ce184b','#ffe9d0',2.3)
          oval(2,-2,3,2,'#ffd9a1')
        }else{
          box(-34,-3,25,6,2,'#ffea8b70')
          path('M-15-4H6L14 0L6 4H-15Z','#ffba43','#6a3541',1.6)
          box(-14,-3,5,6,1,'#fb6178')
          path('M6-4L12 0L6 4Z','#fff5ca')
          box(-8,-3,13,2,1,'#fffcad')
        }
      })
      s.effects.forEach(fx)
      c.restore()
      // Keep distant enemies visible without moving the on-screen joystick.
      for(const e of s.enemies){
        const x=e.x-scrollX,y=e.y-scrollY
        if(x>0&&x<cam.w&&y>0&&y<cam.h)continue
        const dx=x-cam.w/2,dy=y-cam.h/2
        const f=Math.min((cam.w/2-17)/Math.abs(dx),(cam.h/2-17)/Math.abs(dy))
        at(cam.w/2+dx*f,cam.h/2+dy*f,Math.atan2(dy,dx),1,1,()=>{
          path('M11 0L-8-9L-4 0L-8 9Z',e.kind===6?'#ffcd55':'#ff8294','#542039',2)
        })
      }
      if(stick){
        oval(stick.x,stick.y,49,49,'#31223855','#fff1dca3',2.3)
        oval(stick.x+stick.dx*36,stick.y+stick.dy*36,19,19,'#fff3d4c9')
      }
    }
    return {resize,draw}
  }
  return {renderer,cover}
})()
