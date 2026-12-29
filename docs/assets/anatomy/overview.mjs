import {outlines} from './outlines.mjs'
import {tint,dot,stroke,position} from './trail.mjs'
import {clamp} from './stage.mjs'

// A stable, anatomical reference remains in place when the 3D camera turns.
// Only the marker moves during playback. These silhouettes are projections
// of the primary meshes, excluding the separate reference specimens.
const colors={skin:'#7197af30',bone:'#a7c7dc20',bowel:'#d9bdb130',gastric:'#c8afa349',liver:'#ccb19a52',
  kidney:'#d7bca98f',lung:'#a4d5dc59',heart:'#efad9d9c',cord:'#dbe3dd5e',brain:'#dcdac868',eye:'#e2effd6e',ear:'#c5d5ef52',mouth:'#e9bfb655'}
const project=([a,b,c],[x,y,z])=>a*x+b*y+c*z

export class RouteMap{
  constructor(el,steps,large=false){
    this.marker=el.querySelector('i')
    this.canvas=el.querySelector('canvas')
    this.steps=steps
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
    for(const s of steps)for(const p of s.points)for(let k=0;k<3;k++){
      box[k]=Math.min(p[k],box[k])
      box[k+3]=Math.max(p[k],box[k+3])
    }
    const [dx,dy,dz]=box.slice(3).map((a,i)=>a-box[i])
    this.side=dy>1.45*dx&&dy>dz*.78
    const {paths,matrix:[u,v]}=outlines[+this.side]
    const w=this.w=large?432:122
    const h=this.h=large?Math.round(clamp(432*(dz+80)/(Math.max(dx,dy)+75),296,454)):
      dz>Math.max(dx,dy)*1.7?158:118
    const dpr=large?2:2.5
    this.canvas.width=w*dpr
    this.canvas.height=h*dpr
    el.style.aspectRatio=w+'/'+h
    const c=this.canvas.getContext('2d')
    c.scale(dpr,dpr)
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
    this.lines=steps.map(s=>({...s,pixels:s.points.map(p=>{
      const x=project(u,p),y=project(v,p)
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x)
      ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
      return {x,y}
    })}))
    const pad=large?26:14
    const z=Math.min((w-pad*2)/Math.max(xmax-xmin,large?60:135),(h-pad*2)/Math.max(ymax-ymin,large?60:135))
    const ox=(w-z*(xmin+xmax))/2,oy=(h-z*(ymin+ymax))/2
    c.lineCap=c.lineJoin='round'
    c.save()
    c.translate(ox,oy);c.scale(z,z)
    for(const [key,fill] of Object.entries(colors)){
      if(!paths[key])continue
      const shape=new Path2D(paths[key])
      c.fillStyle=fill;c.fill(shape,'evenodd')
      if(key==='skin'||key==='heart'||key==='brain'||key==='lung'||key==='kidney')
        stroke(c,shape,'#b3d3e2',(.62+large*.51)/z,key==='skin'?.54:.27)
    }
    c.restore()
    if(large){
      c.fillStyle='#cee5f5'
      c.font='600 13px system-ui'
      c.textBaseline='top'
      c.fillText(this.side?'Вид слева':'П',13,11)
      if(!this.side)c.fillText('Л',w-23,11)
    }
    for(const s of this.lines){
      s.line=new Path2D()
      for(const p of s.pixels){
        p.x=ox+p.x*z;p.y=oy+p.y*z
        s.line.lineTo(p.x,p.y)
      }
      stroke(c,s.line,'#071625',large?6.6:3.85,.88)
    }
    for(const s of this.lines){
      let color=tint(s,.5)
      const a=s.pixels[0],b=s.pixels.at(-1)
      if(s.kind==='loss'||s.kind==='gain'){
        color=c.createLinearGradient(a.x,a.y,b.x,b.y)
        color.addColorStop(0,tint(s,0));color.addColorStop(1,tint(s,1))
      }
      stroke(c,s.line,color,large?3.2:1.9)
      if(large)dot(c,a.x,a.y,3.7,'#102233',tint(s,0),1.8)
    }
    const a=this.lines[0].pixels[0],b=this.lines.at(-1).pixels.at(-1)
    const endpoint=(p,str)=>{
      const r=large?str.length>1?18:12:3.1
      dot(c,p.x,p.y,r,'#172a39','#eef8ff')
      if(large){
        c.fillStyle='white';c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle'
        c.fillText(str,p.x,p.y)
      }
    }
    if(Math.hypot(a.x-b.x,a.y-b.y)<(large?25:5))endpoint(a,'А/Б')
    else{endpoint(a,'А');endpoint(b,'Б')}
  }
  show(t,index){
    const p=position(this.lines[index],t),m=this.marker
    m.style.left=p.x*100/this.w+'%'
    m.style.top=p.y*100/this.h+'%'
  }
  hit(trail,e){
    const {x,y,width,height}=this.canvas.getBoundingClientRect()
    return trail.nearest((e.clientX-x)*this.w/width,(e.clientY-y)*this.h/height,this.lines,23*this.w/width)
  }
}
