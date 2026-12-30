import {boxView,home} from './stage.mjs'
import {boneRegion} from './bone-parts.mjs'
import {moreSets,plates} from './specimens.mjs'
export const layers={
  bone:{ru:'Скелет',la:'Systema skeletale',sub:'Кости и зубы',tint:'#eddbb8',visible:['bone','cartilage']},
  cartilage:{ru:'Хрящи',la:'Cartilagines',sub:'Хрящи и диски',tint:'#9dd4e9',visible:['cartilage','bone']},
  ligament:{ru:'Связки',la:'Ligamenta',sub:'Связки и капсулы',tint:'#e9bb75',visible:['ligament','cartilage','bone']},
  tendon:{ru:'Сухожилия',la:'Tendines',sub:'Сухожилия и апоневрозы',tint:'#eee3cd',visible:['tendon','bone']},
  muscle:{ru:'Мышцы',la:'Musculi',sub:'Мышцы и их части',tint:'#ec7969',visible:['muscle','tendon','bone','cartilage','ligament']},
  skin:{ru:'Кожа',la:'Cutis',sub:'Области тела',tint:'#8acdcf',visible:['skin']},
  organ:{ru:'Органы',la:'Viscera',sub:'Внутренние органы и органы чувств',tint:'#e2977f',visible:['organ']},
  artery:{ru:'Артерии',la:'Arteriae',sub:'Артерии и их ветви',tint:'#f15f53',visible:['artery']},
  vein:{ru:'Вены',la:'Venae',sub:'Вены и венозные синусы',tint:'#679df5',visible:['vein']},
  central:{ru:'ЦНС',la:'Systema nervosum centrale',sub:'Головной и спинной мозг',tint:'#e5b29f',visible:['central']},
  nerve:{ru:'Нервы',la:'Systema nervosum periphericum',sub:'Нервы, сплетения и окончания',tint:'#f3d587',visible:['nerve','central']},
  lymph:{ru:'Лимфа',la:'Nodi lymphoidei',sub:'Лимфатические узлы',tint:'#74c69d',visible:['lymph','vein']}
}
// A specimen selects existing atlas meshes, so the isolated view, cards and section use the same IDs.
const specimens=[
  ['heart','Сердце','Cor','organ','thorax',['heart','cardiac'],['Ascending aorta','Pulmonary trunk','Bifurcation of pulmonary trunk','Superior vena cava','Inferior vena cava (thoracic part)','Left superior pulmonary vein','Right superior pulmonary vein','Left inferior pulmonary vein','Right inferior pulmonary vein','Aortic arch','Thoracic aorta','Brachiocephalic trunk','Left common carotid artery','Left subclavian artery','Left pulmonary artery','Right pulmonary artery']],
  ['lungs','Лёгкие','Pulmones','organ','thorax',['lung','bronchi','pulmonary']],
  ['air','Бронхиальное дерево','Arbor bronchialis','organ','thorax',['bronchi']],
  ['liver','Сегменты печени','Segmenta hepatis','organ','core',['segment','bile']],
  ['gut','Пищеварительная система','Systema digestorium','organ','core',['gastric','bowel','liver','pancreas','bile']],
  ['urine','Мочевая система','Systema urinarium','organ','core',['urinary']],
  ['kidneys','Почки и сосуды','Renes et vasa renalia','organ','core',[]],
  ['renal-l','Левая почка изнутри','Ren sinister','organ','core',[]],
  ['renal-r','Правая почка изнутри','Ren dexter','organ','core',[]],
  ['glands','Эндокринные железы','Glandulae endocrinae','organ','neck',['endocrine']],
  ['eye','Глаз и слёзный аппарат','Oculus et apparatus lacrimalis','organ','head',['eye'],['Optic nerve (II).l','Optic nerve (II).r','Central retinal artery.l','Central retinal artery.r']],
  ['ear','Структуры уха','Auris','organ','head',['ear'],['Cochlear nerve.l','Cochlear nerve.r','Vestibular nerve.l','Vestibular nerve.r','Malleus.l','Malleus.r','Incus.l','Incus.r','Stapes.l','Stapes.r','Chorda tympani.l','Chorda tympani.r']],
  ['blood','Сердце и сосуды','Systema cardiovasculare','artery','all',['heart','cardiac','pulmonary','vessel']],
  ['little','Сосуды малого круга','Vasa pulmonalia','vein','thorax',['pulmonary','heart']],
  ['brain','Головной мозг','Encephalon','central','head',['brain']],
  ['cord','Спинной мозг и корешки','Medulla spinalis','central','spine',['cord','roots']],
  ['endings','Нервные окончания','Terminationes nervosae','nerve','hand',['ending']],
  ['senses','Специальные чувства','Organa sensuum','nerve','head',['sensory','projection','receptor']],
  ['immune','Лимфоидные органы','Organa lymphoidea','lymph','all',['immune','spleen','nodes']]
]
// Alternate donors keep their own registration and never appear over the full body.
const renalViews=[
  ['Все слои',()=>true],
  ['Без капсулы',p=>!['kidney_capsule','hilum_of_kidney'].includes(p.label)],
  ['Пирамиды',p=>!['kidney_capsule','hilum_of_kidney','outer_cortex','renal_column'].includes(p.label)],
  ['Чашечки',p=>['minor_calyx','major_calyx','renal_pelvis','ureter'].includes(p.label)]
]
const kidneyView=p=>/^(?:Kidney|Renal pelvis)\.|^(?:Anterior|Posterior) branch of renal artery\.|^(?:Left|Right) renal (?:vein|artery)$|^Intrarenal /.test(p.key)
const kidneyGuide='Оставьте пирамиды или собирательную систему. Буквы различают структуры на этом препарате. Сосуды основной модели и почки на препаратах относятся к разным людям.'
const detailViews={
  ...plates,
  brain:{view:[55,19],planes:[['Обзор',()=>true],['Левое полушарие и срединные структуры',p=>p.side!=='r'],['Правое полушарие и срединные структуры',p=>p.side!=='l']]},
  ear:{view:[-49,16],planes:[['Правое ухо',p=>p.side==='r'],['Левое ухо',p=>p.side==='l'],['Оба уха',()=>true]]},
  senses:{view:[44,11],planes:[
    ['Обзор',()=>true],
    ['Зрение',p=>/retinal fibres|optic radiation/i.test(p.key)],
    ['Слух',p=>/Cochlear endings|Lateral lemniscus|Acoustic radiation/.test(p.key)],
    ['Равновесие',p=>p.key.startsWith('Vestibular endings')],
    ['Обоняние',p=>p.key.startsWith('Olfactory endings')],
    ['Вкус',p=>/taste endings|glossopharyngeal|laryngeal nerve/.test(p.key)]],
    guide:'Показаны примеры чувствительных окончаний и проводящих путей. Отдельные пучки реконструированы. Для непрерывного пути к центральным отделам откройте «Анимации» и выберите «Импульс».'},
  'renal-l':{view:[24,3],planes:renalViews,initial:2,guide:kidneyGuide},
  'renal-r':{view:[-24,3],planes:renalViews,initial:2,guide:kidneyGuide},
  kidneys:{view:[8,2],planes:[['Все слои',()=>true],['Ветви',p=>p.layer!=='organ'],['Артерии',p=>p.layer==='artery'],['Вены',p=>p.layer==='vein']]}
}
export const cover=p=>p.family==='pleura'||p.key==='Greater omentum'||p.key==='Spinal dura'||/^(Anterior (chamber|segment) of eyeball|Posterior segment of eyeball|Vitreous body|Cornea)\./.test(p.key)
export const regions={
  all:['Всё тело','Corpus humanum',[0,-4,858],748,1800,16,2],
  head:['Голова','Caput',[0,0,1599],238,255,28,5],
  neck:['Шея','Collum',[0,12,1475],235,238,32,1],
  spine:['Позвоночник','Columna vertebralis',[0,42,1213],302,766,158,1],
  thorax:['Грудная клетка','Thorax',[0,4,1264],503,456,21,5],
  shoulder:['Плечевой пояс','Cingulum pectorale',[112,12,1385],337,300,30,4],
  arm:['Плечо и предплечье','Brachium et antebrachium',[236,23,1126],292,655,15,0],
  hand:['Кисть','Manus',[293,25,767],190,267,11,0],
  core:['Живот и поясница','Abdomen et lumbi',[0,3,1063],390,357,16,2],
  pelvis:['Таз','Pelvis',[0,29,907],410,346,26,10],
  thigh:['Бедро','Femur',[99,13,669],328,570,19,0],
  leg:['Колено и голень','Genu et crus',[93,23,277],250,519,18,1],
  foot:['Стопа','Pes',[75,-14,67],287,213,67,16]
}
export const views=[['Обзор',20,5],['Спереди',0,0],['Слева',90,0],['Сзади',180,0],['Справа',-90,0],['Сверху',0,90],['Снизу',0,-90]]
export const modes={all:'Весь череп',base:'Без челюсти',inner:'Изнутри',jaw:'Челюсть'}
export const siteKinds={origin:'Начало',insertion:'Прикрепление',attachment:'Связь с костью'}
export const skullGroups=[
  ['Кости черепа',[0,1,2,3,4,5,6,7,8,9,10,11,12,13]],
  ['Швы',[18,19,20,21]],['Глазница и нос',[22,23,24,25,26,27,44]],
  ['Боковая поверхность',[28,29,30,31]],['Основание черепа',[32,33,34,35,36,37,38,45,46,47,48]],
  ['Костное нёбо',[39,40,41,42,43]],['Челюсти',[49,50,51,52,53,54,55,56,57]],['Зубы',[14,15,16,17]]
]
const common={
  'Gallbladder':'желчный пузырь','Caecum':'слепая кишка','Vermiform appendix':'аппендикс',
  'Ascending aorta':'аорта','Aortic arch':'дуга аорты','Hepatic portal vein':'портальная вена',
  'Median nerve':'срединный нерв','Postcentral gyrus':'соматосенсорная кора',
  'White matter of spinal cord':'спинной мозг',
  'Calcaneal tendon':'ахилл ахиллесово ахиллово achilles',
  'Clavicle':'ключица','Mandible':'нижняя челюсть','Scapula':'лопатка',
  'Anterior cruciate ligament':'пкс acl','Posterior cruciate ligament':'зкс pcl',
  'Hip bone':'тазовая подвздошная седалищная лобковая os ilium ischium pubis',
  'Patella':'коленная чашечка','Patellar ligament':'связка надколенника ligamentum patellae',
  'Atlas (C1)':'атлант первый шейный позвонок с1','Axis (C2)':'второй шейный позвонок эпистрофей с2',
  'Tendon of Sartorius muscle':'гусиная лапка pes anserinus',
  'Tendon of Gracilis muscle':'гусиная лапка pes anserinus',
  'Tendon of Semitendinosus muscle':'гусиная лапка pes anserinus',
  'Body of sternum':'грудина sternum','Manubrium of sternum':'грудина sternum',
  'Xiphoid process':'грудина sternum','Rectus abdominis muscle':'пресс',
  'Radius':'лучевая кость','Ulna':'локтевая кость',
  'Iliotibial tract':'пбт илиотибиальный тракт'
}
const gloss=[
  ['biceps brachii','бицепс'],['triceps brachii','трицепс'],['biceps femoris','бицепс бедра'],
  ['deltoid muscle','дельта'],['gastrocnemius','икра трицепс голени'],['soleus','трицепс голени'],
  ['vastus','квадрицепс четырехглавая мышца бедра'],['rectus femoris','квадрицепс четырехглавая мышца бедра'],
  ['trapezius','трапеция'],['sternocleidomastoid','гксм'],['gluteus','ягодица'],
  ['pectoralis major','большая грудная мышца'],['scaphoid','ладьевидная кисти'],
  ['premolar','премоляры'],['molar tooth','моляры']
]
export const norm=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/([тсл])(?=\d)/g,s=>({т:'t',с:'c',л:'l'})[s]).replace(/[^a-zа-я0-9]+/g,' ').trim()
export const sideTitle=s=>s==='l'?'Левая сторона':s==='r'?'Правая сторона':''
const wordStem=w=>w.length>=5?w.replace(/(ая|ый|ой|ое|ую|ие|ые|ого|его|ам|ом|ей|ия|иям|ы|а|и|у|е|ь)$/,''):w
export const containsWord=(text,w)=>text.includes(w)||wordStem(w).length>3&&text.includes(wordStem(w))
const names=k=>common[k]||''
export const baseKey=s=>s.replace(/\.[lr]$/,'')
export const skullView=(mode='all',spot=null)=>{
  const [az,el,z]=spot?.view||[31,6,1]
  const c=mode==='jaw'?[0,-29,1539]:mode==='inner'?[0,5,1588]:[0,1,mode==='base'?1613:1601]
  const f=mode==='jaw'?(z>1.2?.54:.17):Math.min(.94,Math.max(0,(z-1)*.86))
  if(spot)for(let i=0;i<3;i++)c[i]+=(spot.at[i]-c[i])*f
  return {az,el,zoom:z,c,w:mode==='jaw'?150:218,h:mode==='jaw'?138:mode==='all'?239:221}
}
export function regionView(group,right=false){
  if(group==='all')return home()
  const [,,c,w,h,az,el]=regions[group]
  const m=right?-1:1
  return {az:az*m,el,c:[m*c[0],c[1],c[2]],w,h,zoom:1}
}
export function framePart(part,alone=false,spot=null){
  const [x,y,z,X,Y,Z]=part.box
  const side=part.side==='r'?-1:1
  const rear=(y+Y)/2>49||/posterior|occipital|scapula|sacrum|gluteus|trapezius|calcaneal tendon|latissimus/i.test(part.key)
  let az=(rear?155:24)*side
  let el=5
  if(part.group==='foot'){az=side*(rear?124:63);el=18}
  if(awayFromAnkle(part)&&/plantar|flexor|quadratus plantae|lumbrical|abductor|adductor hallucis/i.test(part.key)){
    az=side*12;el=-73
  }
  if(awayFromAnkle(part)&&/extensor|dorsal interossei/i.test(part.key)){
    az=side*166;el=72
  }
  if(part.group==='head'&&Math.abs((x+X)/2)>32)az=side*(rear?123:65)
  if(/lumbar|vertebra|Coccyx/.test(part.key)){az=145;el=28}
  if(spot)[az,el]=spot.view
  const target=boxView(part.box,az,el,alone?1.32:1.75)
  if(spot?.site||spot?.region&&!spot.region.bilateral){
    const size=Math.max(target.w,target.h)
    const span=spot.site?Math.max(14,spot.span*3.3,size*.14):Math.max(35,spot.region.extent*5,size*.24)
    if(span<size*.82){
      target.c=spot.at.slice()
      target.w=target.h=span
    }
  }
  if(!alone){
    const lower=Math.min(118,Math.max(30,Math.hypot(X-x,Y-y,Z-z)*3.1))
    target.h=Math.max(target.h,lower);target.w=Math.max(target.w,lower)
  }
  return target
}
const awayFromAnkle=part=>part.group==='foot'&&part.box[5]<170
export function makeCatalog(data) {
  const {terms,skull,skinDetail}=data
  const keys=new Map(),parts=[],lookup=new Map()
  const categories=new Map()
  const landmarks=[]
  for(const [name,indices] of skullGroups)for(const i of indices)categories.set(i,name)
  const termIndex=new Map(skull.map((p,i)=>[p.id,i]))
  for(const [i,p] of data.parts.entries()){
    const id=i+1,name=baseKey(p.key),info=terms[name]
    const side=name!==p.key?p.key.slice(-1):p.specimen==='allen'?p.territory?.toLowerCase()||'':
      p.specimen==='ear-detail'?'r':/^(?:eye|renal)-[lr]$/.test(p.specimen)?p.specimen.at(-1):''
    if(!info)throw Error('Не найдена карточка '+name)
    const pair=keys.get(name)?.[0].id||id
    const tags=gloss.filter(([s])=>name.toLowerCase().includes(s)).map(r=>r[1]).join(' ')
    const search=norm([info.ru,info.la,name==='Lentiform nucleus'?'internal capsule':name,sideTitle(side),names(name),tags,layers[p.layer].ru,regions[p.group][0],p.family==='ending'?'рецептор нервное окончание':''].join(' '))
    const part={...info,...p,id,name,side,pair,search,skullIndex:termIndex.get(p.skull)}
    if(!keys.has(name))keys.set(name,[])
    keys.get(name).push(part)
    lookup.set(id,part)
    parts.push(part)
  }
  const landmarksByParent=new Map()
  const sitesByParent=new Map(),sitesBySource=new Map(),sites=[]
  const add=(map,key,value)=>{
    if(!map.has(key))map.set(key,[])
    map.get(key).push(value)
  }
  const sk=skull.map((p,i)=>{
    const matches=parts.filter(q=>q.skull===p.id)
    const item={...p,id:'s'+i,tag:p.id,skullItem:true,skullIndex:i,category:categories.get(i),members:matches.map(q=>q.id),group:'head',layer:'bone',search:norm(p.ru+' '+p.la+' '+categories.get(i))}
    lookup.set(item.id,item)
    return item
  })
  for(const [i,mark] of (data.landmarks||[]).entries()){
    const bone=lookup.get(mark.parent)
    const pair='a'+i+(keys.get(bone.name)[0].side||'')
    for(const parent of keys.get(bone.name)){
      const flip=parent.id!==bone.id?-1:1
      const spot={...mark,id:'a'+i+(parent.side||''),pair,parent:parent.id,layer:'bone',group:parent.group,side:parent.side,
        region:boneRegion(mark,flip),
        at:[mark.at[0]*flip,mark.at[1],mark.at[2]],view:[mark.view[0]*flip,mark.view[1]],landmark:true,
        search:norm([mark.ru,mark.la,parent.ru,parent.la,sideTitle(parent.side)].join(' '))}
      landmarks.push(spot)
      lookup.set(spot.id,spot)
      add(landmarksByParent,parent.id,spot)
    }
  }
  const clusters=new Map()
  for(const [i,mark] of (data.sites||[]).entries()){
    const parent=lookup.get(mark.parent),source=lookup.get(mark.source)
    const text=data.siteText[mark.text]
    const kindTitle=text.kind==='attachment'&&parent.layer==='cartilage'?'Связь с хрящом':siteKinds[text.kind]
    const spot={...mark,...text,mask:i,id:'z'+i,site:true,landmark:true,
      group:parent.group,side:source.side||parent.side,layer:parent.layer,
      ru:source.ru,la:source.la,kindTitle,
      search:norm([source.ru,source.la,parent.ru,parent.la,'место прикрепления',kindTitle,text.kind==='origin'?'origo':text.kind==='insertion'?'insertio':'',sideTitle(source.side||parent.side)].join(' '))}
    sites.push(spot)
    lookup.set(spot.id,spot)
    add(sitesByParent,parent.id,spot)
    add(sitesBySource,source.id,spot)
    add(clusters,source.id+'-'+parent.id,spot)
  }
  for(const group of clusters.values()){
    const sorted=group.sort((a,b)=>b.at[2]-a.at[2]||a.at[1]-b.at[1])
    for(const [i,spot] of sorted.entries()){
      spot.number=sorted.length>1?' · '+(i+1)+' из '+sorted.length:''
      spot.peers=sorted.map(p=>p.id)
    }
  }
  for(const map of [sitesBySource,sitesByParent])for(const rows of map.values()){
    const rank={origin:0,insertion:1,attachment:2}
    rows.sort((a,b)=>rank[a.kind]-rank[b.kind]||a.ru.localeCompare(b.ru,'ru')||b.at[2]-a.at[2])
  }
  const unique=[...keys.values()].map(q=>q[0]).filter(p=>!p.specimen)
  for(const p of parts)if(p.parent){
    const muscle=lookup.get(p.parent)
    muscle.tendon=p.id
    p.search+=' '+norm(muscle.ru+' '+muscle.la)
  }
  const skin={...terms.Skin,id:'skin',surface:true,layer:'skin',group:'all',search:norm('кожа покров кожа человека cutis строение кожи')}
  lookup.set(skin.id,skin)
  const section=skinDetail.map((p,i)=>({...p,id:'cut'+i,cut:i,layer:'skin',search:norm([p.ru,p.la,'разрез кожи'].join(' '))}))
  for(const item of section)lookup.set(item.id,item)
  const collections=[]
  for(const [code,ru,la,layer,group,families,also=[]] of [...specimens,...moreSets]){
    const members=parts.filter(p=>p.specimen?p.specimen===code:families.includes(p.family)||also.includes(p.key)||code==='kidneys'&&kidneyView(p)).map(p=>p.id)
    if(!members.length)continue
    const set={id:'set-'+code,collection:code,ru,la,layer,group,members,...detailViews[code],search:norm(ru+' '+la+(code==='blood'?' кровеносная система кровообращение':''))}
    if(set.planes)set.planes=set.planes.filter(([,test])=>members.some(id=>test(lookup.get(id))))
    for(const id of members)if(lookup.get(id).specimen)lookup.get(id).search+=' '+set.search
    collections.push(set)
    lookup.set(set.id,set)
  }
  return {parts,unique,lookup,keys,sk,skin,skinDetail,skinBlock:data.skinBlock,landmarks,landmarksByParent,sites,sitesByParent,sitesBySource,collections,searchable:[skin,...collections,...parts,...sk.slice(18),...landmarks,...section]}
}
