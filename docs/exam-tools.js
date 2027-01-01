function examSubject(id,name){
 const subject=examSubjects[id]
 if(subject)return subject
 const s=String(name).toLowerCase()
 if(/(?:^|[^а-яё])(?:физ(?:ик[аиуе])?|phys(?:ics)?)(?:$|[^а-яёa-z])/.test(s))return 'physics'
 if(/(?:^|[^а-яё])(?:хим(?:и[яию])?|chem(?:istry)?)(?:$|[^а-яёa-z])/.test(s))return 'chemistry'
 if(/(?:^|[^а-яё])(?:мат(?:ематик[аиуе])?|алгебр[аые]|геометри[ияю]|math)(?:$|[^а-яёa-z])/.test(s))return 'math'
}
function examToolHeading(title){
 return '<summary>'+title+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5"/></svg></summary>'
}
function examCalculator(parent){
 const box=document.createElement('details')
 box.className='exam-calc'
 box.innerHTML=examToolHeading('Калькулятор')+'<section><small dir="rtl"><bdi dir="ltr"></bdi></small><output aria-label="Результат">0</output><div></div></section>'
 const display=box.querySelector('output'),history=box.querySelector('bdi'),grid=box.querySelector('div')
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
 let input='0',fresh=true
 const stack=[]
 const ops={'+':[1,(a,b)=>a+b],'−':[1,(a,b)=>a-b],'×':[2,(a,b)=>a*b],'÷':[2,(a,b)=>a/b],'^':[3,(a,b)=>a**b]}
 const unary={'√':Math.sqrt,'x²':x=>x*x,'±':x=>-x,'π':()=>Math.PI,'%':x=>x/100}
 function reset(){stack.length=0;input='0';fresh=true}
 const format=value=>String(Number.isSafeInteger(+value)?+value:+Number(value).toPrecision(13)).replace('.',',')
 function press(k){
  const equation=k==='='&&stack.length?[...stack,input,'=']:null
  if(k==='C')reset()
  else if(k==='⌫'){
   if(!fresh)input=input.includes('e')?'0':input.slice(0,-1).replace(/^-?$/,'0')
   else if(stack.length){stack.pop();input=String(stack.pop());fresh=false}
   else reset()
  }else if(/^\d$/.test(k)){
   if(fresh||input==='0'||input.includes('e'))input=k
   else if(input==='-0')input='-'+k
   else if(input.replace(/\D/g,'').length<15)input+=k
   fresh=false
  }else if(k===','){
   if(fresh||input.includes('e'))input='0'
   if(!input.includes('.')&&!input.includes('e'))input+='.'
   fresh=false
  }else if(unary[k]){
   input=k==='±'&&input==='0'?'-0':String(unary[k](Number(input)))
   fresh=false
  }else if(fresh&&stack.length&&ops[k]){
   stack[stack.length-1]=k
  }else{
   let n=Number(input)
   while(stack.length&&ops[stack.at(-1)][0]>=(k==='^'?4:ops[k]?.[0]||0)){
    const op=stack.pop()
    n=ops[op][1](stack.pop(),n)
   }
   if(k!=='=')stack.push(n,k)
   input=String(n)
   fresh=true
  }
  if(!Number.isFinite(Number(input))){
   reset();display.textContent='Ошибка';history.textContent=''
  }else{
   history.textContent=(equation||stack).map((v,i)=>i%2?v:format(v)).join(' ')
   display.textContent=fresh||input.length>17?format(input):input.replace('.',',')
  }
  display.style.setProperty('--digits',display.textContent.length)
 }
 const labels={'⌫':'Стереть цифру','C':'Сбросить','^':'xʸ, возвести в степень','±':'Сменить знак','√':'Квадратный корень','x²':'x², квадрат числа','÷':'Разделить','×':'Умножить','−':'Вычесть','+':'Прибавить','=':'Равно','π':'Число пи','%':'Процент',',':'Запятая'}
 for(const k of ['C','⌫','%','√','÷','x²','7','8','9','×','^','4','5','6','−','π','1','2','3','+','±','0',',','=']){
  const b=document.createElement('button')
  b.type='button';b.textContent=k==='^'?'xʸ':k
  if(k==='=')b.className='calc-equals'
  else if(k==='0')b.className='calc-zero'
  else if('÷×−+'.includes(k))b.className='calc-op'
  else if(!/[1-9,]/.test(k))b.className='calc-fn'
  if(labels[k])b.setAttribute('aria-label',labels[k])
  b.onclick=()=>{
   press(k)
   if(!reduceMotion.matches&&!document.body.classList.contains('motion-off')&&b.animate)b.animate([{transform:'translateY(1px) scale(.95)'},{transform:'none'}],{duration:160,easing:'cubic-bezier(.2,.8,.25,1)'})
  }
  grid.append(b)
 }
 parent.append(box)
}
function examTools(before,task,subject,owner,save){
 if(!subject)return
 const tools=document.createElement('section')
 tools.className='exam-tools'
 if(subject!=='math')examCalculator(tools)
 const pad=document.createElement('details')
 pad.open=true
 pad.innerHTML=examToolHeading('Черновик')+'<div class="toolbar"><button type="button" class="button small" aria-pressed="true">Ручка</button><button type="button" class="button small" aria-pressed="false">Ластик</button><button type="button" class="button small" disabled>Отменить</button><button type="button" class="button small" disabled>Очистить</button></div><canvas width="1200" height="800" aria-label="Черновик для расчётов. Рисуй пальцем, мышью или стилусом."></canvas>'
 tools.append(pad);before.before(tools)
 const canvas=pad.querySelector('canvas'),ctx=canvas.getContext('2d')
 const [pen,rubber,undo,clear]=pad.querySelectorAll('button')
 let strokes=task.ink||[],eraser=false,active=null
 function draw(stroke,i){
  const [size]=stroke
  ctx.globalCompositeOperation=size<0?'destination-out':'source-over'
  ctx.strokeStyle='#000'
  ctx.lineWidth=Math.abs(size)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  ctx.moveTo(stroke[i],stroke[i+1])
  if(i===stroke.length-2)ctx.lineTo(stroke[i]+.01,stroke[i+1])
  for(let j=i+2;j<stroke.length;j+=2)ctx.lineTo(stroke[j],stroke[j+1])
  ctx.stroke()
 }
 function redraw(){
  ctx.clearRect(0,0,canvas.width,canvas.height)
  for(const s of strokes)if(s[0])draw(s,1);else ctx.clearRect(0,0,canvas.width,canvas.height)
  undo.disabled=!strokes.length
  clear.disabled=!strokes.at(-1)?.[0]
 }
 function persist(){
  undo.disabled=!strokes.length
  clear.disabled=!strokes.at(-1)?.[0]
  if(!owner){task.ink=strokes;return}
  if(!task.inkId){
   task.inkId=crypto.randomUUID()
   if(!save()){delete task.inkId;return}
  }
  const key=['ink',task.inkId],copy=strokes.slice()
  openBookDB(owner).then(async db=>{
   try{await bookWrite(db,pdf=>copy.length?pdf.put(copy,key):pdf.delete(key))}finally{db.close()}
  }).catch(()=>toast('Не удалось сохранить черновик на устройстве'))
 }
 if(owner&&task.inkId){
  pad.inert=true
  openBookDB(owner).then(async db=>{
   try{strokes=await bookRead(db,'pdf',['ink',task.inkId])||[];redraw()}finally{db.close()}
  }).then(()=>pad.inert=false).catch(()=>toast('Не удалось открыть черновик. Попробуй снова.'))
 }else redraw()
 pen.onclick=rubber.onclick=e=>{
  eraser=e.currentTarget===rubber
  pen.setAttribute('aria-pressed',String(!eraser))
  rubber.setAttribute('aria-pressed',String(eraser))
 }
 undo.onclick=()=>{if(!active){strokes.pop();redraw();persist()}}
 clear.onclick=()=>{if(!active){strokes.push([0]);redraw();persist()}}
 function point(e){
  const {left,top,width,height}=canvas.getBoundingClientRect()
  return [Math.round((e.clientX-left)*canvas.width/width),Math.round((e.clientY-top)*canvas.height/height)]
 }
 canvas.onpointerdown=e=>{
  if(active||e.button!==0||!e.isPrimary)return
  canvas.setPointerCapture(e.pointerId)
  const size=Math.round((eraser?-20:2.2)*canvas.width/canvas.clientWidth)
  active={id:e.pointerId,stroke:[size,...point(e)]}
  draw(active.stroke,1)
 }
 canvas.onpointermove=e=>{
  if(active?.id!==e.pointerId)return
  const s=active.stroke,i=s.length-2
  const events=e.getCoalescedEvents?.()
  for(const evt of events?.length?events:[e])s.push(...point(evt))
  draw(s,i)
 }
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(active?.id!==e.pointerId)return
  if(e.type==='pointerup'){
   const [x,y]=point(e),s=active.stroke
   if(x!==s.at(-2)||y!==s.at(-1)){s.push(x,y);draw(s,s.length-4)}
  }
  strokes.push(active.stroke);active=null;persist()
 }
}
