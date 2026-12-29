// All coordinates are in the same millimetre space as the anatomical meshes.
// A non-empty walk back to its own origin represents a full circulation.
export function network({nodes,edges,presets}){
  const next=new Map()
  for(const edge of edges){
    if(!next.has(edge.from))next.set(edge.from,[])
    next.get(edge.from).push(edge)
  }
  const sources=Object.keys(nodes).filter(id=>nodes[id].pick&&next.has(id))
  function paths(start){
    const costs=new Map(),enter=new Map(),open=new Set()
    function visit(from,cost){
      for(const edge of next.get(from)||[]){
        const value=cost+(edge.cost??1)
        if(value>=(costs.get(edge.to)??Infinity))continue
        costs.set(edge.to,value)
        enter.set(edge.to,edge)
        open.add(edge.to)
      }
    }
    visit(start,0)
    while(open.size){
      let best
      for(const id of open)if(best===undefined||costs.get(id)<costs.get(best))best=id
      open.delete(best)
      if(best!==start)visit(best,costs.get(best))
    }
    return {
      reaches:id=>id===start||enter.has(id),
      targets:[...enter.keys()].filter(id=>nodes[id].pick),
      route(end){
        const result=[]
        for(let id=end; ;){
          const edge=enter.get(id)
          if(!edge)return []
          result.push(edge)
          if(edge.from===start)return result.reverse()
          id=edge.from
        }
      }
    }
  }
  return {nodes,edges,presets,sources,paths}
}

// Cut a directed line at most twice. Offsets refer to samples on the original
// line, so swapping endpoints never reverses an edge or changes its shape.
export function withPoints(base,marks){
  if(!Object.keys(marks).length)return base
  const nodes={...base.nodes},edges=[]
  const cuts=new Map()
  for(const [id,{line,offset}] of Object.entries(marks)){
    const edge=base.edges[line]
    if(!edge||offset<=0||offset>=edge.points.length-1)throw Error('Точка за пределами пути')
    const i=Math.floor(offset),f=offset-i
    const at=edge.points[i].map((n,j)=>n+f*(edge.points[i+1][j]-n))
    nodes[id]={at,ru:edge.ru+' · участок',group:'На модели',key:edge.keys[0],pick:true,note:edge.note,
      modality:edge.modality||base.nodes[edge.to].modality}
    if(!cuts.has(line))cuts.set(line,[])
    cuts.get(line).push({id,offset})
  }
  for(const [line,e] of base.edges.entries()){
    if(!cuts.has(line)){edges.push(e);continue}
    const stops=[...cuts.get(line).sort((a,b)=>a.offset-b.offset),{id:e.to,offset:e.points.length-1}]
    let from=e.from,start=0
    for(const {id:to,offset} of stops){
      const points=[nodes[from].at,...e.points.slice(Math.floor(start)+1,Math.ceil(offset)),nodes[to].at]
      const r=f=>e.rad[Math.floor(f)]*(1-f%1)+e.rad[Math.ceil(f)]*(f%1)
      const rad=e.rad&&[r(start),...e.rad.slice(Math.floor(start)+1,Math.ceil(offset)),r(offset)]
      edges.push({...e,from,to,points,rad,cost:(e.cost??1)*(offset-start)/(e.points.length-1),
        originalLine:line,offsets:[start,offset]})
      from=to;start=offset
    }
  }
  return network({nodes,edges,presets:base.presets})
}

export function timeline(edges){
  const steps=[]
  for(const edge of edges){
    const prev=steps.at(-1)
    const rad=edge.rad||Array(edge.points.length).fill(edge.kind==='nerve'?76:/^(?:aorticValve|pulmonaryValve|rv|lv)$/.test(edge.to)?600:42)
    if(prev&&prev.ru===edge.ru&&prev.kind===edge.kind&&prev.note===edge.note&&prev.ref===edge.ref){
      prev.to=edge.to
      prev.points.push(...edge.points.slice(1))
      prev.rad.push(...rad.slice(1))
      prev.keys=[...new Set(prev.keys.concat(edge.keys))]
    }else steps.push({...edge,points:edge.points.slice(),rad:rad.slice()})
  }
  // Teaching time, deliberately slower for short structures, never a velocity
  // measurement. Interpolate successive samples by 3D arc length within a step.
  let duration=0
  for(const step of steps){
    if(step.kind==='nerve'){
      // Dorsal root and cranial sensory ganglia contain cell bodies. Do not
      // draw a synaptic relay there, or at an ordinary nerve bifurcation.
      if(/^(?:dcN|horn|principal_|touchRelay|painRelay|lgb_|cochlear_nucleus_|olive_|inferior_colliculus_|mgb_|vest_nuclei_|vest_thalamus_|bulb_|solitary_|taste_vpm_|motor_horn|motor_nucleus)/.test(step.to))step.transfer='relay'
      else if(/^(?:cross|touchStem|motor_decussation_)/.test(step.to)||step.to.startsWith('tract_')&&step.from.includes('nasal'))step.transfer='cross'
    }
    const lengths=[0]
    for(let i=1;i<step.points.length;i++){
      const [x,y,z]=step.points[i-1],[u,v,w]=step.points[i]
      lengths.push(lengths[i-1]+Math.hypot(u-x,v-y,w-z))
    }
    step.lengths=lengths
    step.length=lengths.at(-1)
    step.start=duration
    step.seconds=1.55+Math.min(3.9,Math.sqrt(step.length)*.145)
    duration+=step.seconds
    step.end=duration
  }
  return {steps,duration}
}

export function sample(step,time){
  const target=step.length*Math.min(1,Math.max(0,(time-step.start)/step.seconds))
  const distances=step.lengths
  let lo=0,hi=distances.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(distances[mid]>target)hi=mid
    else lo=mid
  }
  const ratio=(target-distances[lo])/(distances[hi]-distances[lo]||1)
  return [lo,ratio]
}
