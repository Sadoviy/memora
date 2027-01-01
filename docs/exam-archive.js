// Read only the ZIP directory until the user picks a PDF. No paths are written to disk.
async function examArchive(zip){
 const error=()=>Error('Не удалось открыть ZIP. Распакуй архив и выбери PDF отдельно.')
 async function read(start,size){
  if(start<0||start+size>zip.size)throw error()
  return new DataView(await zip.slice(start,start+size).arrayBuffer())
 }
 const length=Math.min(zip.size,65557),tail=await read(zip.size-length,length)
 let end=length-22
 while(end>=0&&(tail.getUint32(end,true)!==0x06054b50||end+22+tail.getUint16(end+20,true)!==length))end--
 if(end<0||tail.getUint32(end+4,true))throw error()
 const count=tail.getUint16(end+10,true),bytes=tail.getUint32(end+12,true),offset=tail.getUint32(end+16,true)
 if(bytes>8*1024*1024||count>10000||bytes+offset>zip.size-length+end)throw error()
 const dir=await read(offset,bytes),decoder=new TextDecoder(),entries=[]
 let i=0
 for(let n=0;n<count;n++){
  if(i+46>bytes||dir.getUint32(i,true)!==0x02014b50)throw error()
  const u16=k=>dir.getUint16(i+k,true),u32=k=>dir.getUint32(i+k,true)
  const flags=u16(8),method=u16(10),crc=u32(16),packed=u32(20),size=u32(24),start=u32(42)
  const width=u16(28),next=i+46+width+u16(30)+u16(32)
  if(next>bytes)throw error()
  const path=decoder.decode(new Uint8Array(dir.buffer,i+46,width)).replaceAll('\\','/')
  i=next
  const name=path.split('/').pop()
  if(!/\.pdf$/i.test(name)||name.startsWith('._')||path.startsWith('__MACOSX/'))continue
  entries.push({name,path,size,crc,async unpack(){
   if(flags&1||![0,8].includes(method)||!size||size>256*1024*1024)throw error()
   const header=await read(start,30)
   const pos=start+30+header.getUint16(26,true)+header.getUint16(28,true)
   if(header.getUint32(0,true)!==0x04034b50||pos+packed>offset)throw error()
   try{
    let stream=zip.slice(pos,pos+packed).stream()
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
    const reader=stream.getReader(),blocks=[]
    let total=0,sum=-1
    while(true){
     const {value,done}=await reader.read()
     if(done)break
     total+=value.length
     if(total>size){await reader.cancel();throw error()}
     for(let j=0;j<value.length;j++)sum=(sum>>>8)^examCRC[(sum^value[j])&255]
     blocks.push(value)
    }
    if(size!==total||(~sum>>>0)!==crc)throw error()
    return new File(blocks,name,{type:'application/pdf'})
   }catch{throw error()}
  }})
 }
 if(!entries.length)throw Error('В архиве нет PDF. Если внутри есть другой архив, открой его отдельно.')
 return entries
}
const examCRC=Uint32Array.from({length:256},(_,n)=>{
 for(let bit=0;bit<8;bit++)n=n&1?0xedb88320^(n>>>1):n>>>1
 return n
})
function examArchivePicker(entries,add){
 const modal=$('#modal'),content=$('#modalContent')
 content.innerHTML='<h2>PDF из архива</h2><input type="search" aria-label="Найти сборник" placeholder="Поиск по названию"><div class="toolbar"><button class="button small">Выбрать видимые</button><button class="button small">Сбросить</button></div><div class="exam-files"></div><small role="status"></small><div class="toolbar"><button class="button">Отмена</button><button class="button primary">Добавить</button></div>'
 const list=content.querySelector('.exam-files'),search=content.querySelector('input'),status=content.querySelector('small')
 const [all,none,cancel,submit]=content.querySelectorAll('button')
 const choices=new Map()
 for(const entry of entries){
  const row=document.createElement('label'),check=document.createElement('input')
  check.type='checkbox'
  row.append(check,document.createTextNode(entry.path))
  list.append(row)
  choices.set(check,entry)
 }
 function update(){
  const selected=Array.from(choices).filter(([c])=>c.checked).map(([,entry])=>entry)
  const size=selected.reduce((sum,e)=>sum+e.size,0)
  status.textContent='Выбрано '+selected.length+' из '+entries.length+' · '+Math.ceil(size/1048576)+' МБ'
  submit.disabled=!selected.length
  return selected
 }
 search.oninput=()=>{
  const text=search.value.toLowerCase().trim()
  for(const [check,entry] of choices)check.parentElement.hidden=!entry.path.toLowerCase().includes(text)
 }
 list.onchange=update
 all.onclick=none.onclick=e=>{
  for(const [check] of choices)if(!check.parentElement.hidden||e.currentTarget===none)check.checked=e.currentTarget===all
  update()
 }
 cancel.onclick=()=>modal.close()
 submit.onclick=()=>{const selected=update();modal.close();add(selected)}
 modal.addEventListener('close',()=>{if(list.isConnected)content.replaceChildren()},{once:true})
 update()
 modal.showModal()
}
