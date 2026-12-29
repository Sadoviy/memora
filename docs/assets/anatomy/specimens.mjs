// All planes select original mesh IDs. Associations between two donors are
// anatomical links in the catalogue, never a registration of their surfaces.
const all=['Все слои',()=>true]
const types=(name,...labels)=>[name,p=>labels.includes(p.label)]
const omit=(name,...labels)=>[name,p=>!labels.includes(p.label)]
const tree=['Ветви',p=>p.label!=='parenchyma']
const vessels=[types('Артерии','artery'),types('Вены','vein')]
const bronchus=types('Бронхи','bronchus')
const eye={
  view:[83,5],cut:true,planes:[
    omit('Оболочки','vitreous_humor','aqueous_humor','pupil','palpebral_conjunctiva_of_upper_eyelid','palpebral_conjunctiva_of_lower_eyelid'),
    types('Сетчатка','retina','optic_disc','fovea','macula_lutea','ora_serrata_of_retina'),
    types('Хрусталик','lens','suspensory_ligament_of_lens','ciliary_body','ciliary_muscle','ciliary_processes'),
    types('Отток влаги','trabecular_meshwork','schlemms_canal','corneo_scleral_junction','iris','lens'),
    types('Среды глаза','cornea','aqueous_humor','lens','vitreous_humor'),all],
  guide:'Начальный срез проходит через глазное яблоко. Прозрачные среды скрыты. Меняйте глубину среза, чтобы увидеть оболочки и ресничные отростки. В режиме «Среды глаза» водянистая влага и стекловидное тело показаны цветом.'
}
const lungAddress=Array.from({length:20},(_,i)=>(i%10+1)+(i<10?'R':'L'))
const branchNames=['Верхушечный','Задний','Передний','Латеральный','Медиальный','Верхний','Медиальный базальный','Передний базальный','Латеральный базальный','Задний базальный']
const lungPlanes=lungAddress.map((area,i)=>{
  const n=i%10+1
  const label=i===13?'Верхний язычковый':i===14?'Нижний язычковый':branchNames[n-1]
  return [`S${n} · ${i<10?'справа':'слева'} · ${label}`,p=>p.territory===area,area]
})
const hepaticPlanes=['I','II','III','IV','V','VI','VII','VIII'].map(n=>['Ветви · '+n,p=>p.territory===n&&p.label!=='parenchyma',n])
const cordTypes=['cervical','thoracic','lumbar','sacral']
const cordLabels=['Шейные','Грудные','Поясничные','Крестцовые']
const brainRegions={
  frontal:'Лобная доля',parietal:'Теменная доля',temporal:'Височная доля',occipital:'Затылочная доля',
  insula:'Островок',limbic:'Лимбические и обонятельные области',basal:'Базальные ядра и ограда',
  diencephalon:'Промежуточный мозг',stem:'Ствол мозга',cerebellum:'Мозжечок',white:'Белое вещество',other:'Желудочки и каналы'
}
const hemispheres=['L','R'].map((side,i)=>[i?'Правая половина':'Левая половина',p=>p.territory===side,side])
export const plates={
  'ear-detail':{view:[-55,22],planes:[omit('Правое ухо','context'),types('Косточки','ossicle','tympanum'),
    types('Лабиринт','labyrinth','ossicle'),types('Нервы','nerves','labyrinth'),types('Барабанная струна','nerves','tympanum','ossicle'),all],
    guide:'Правое ухо на препарате OpenEar Delta. Проследите цепь от барабанной перепонки к стремени. Оттенки синего различают полости лабиринта. Включите все слои, чтобы увидеть внутреннюю сонную артерию и прилежащую твёрдую оболочку.'},
  allen:{view:[64,22],planes:[all,...hemispheres,types('Глубокие структуры','basal','limbic','diencephalon','other','stem'),
    ['Ядра таламуса',p=>p.label==='diencephalon'&&!/^Allen_(?:thalamus|hypothalamus)_/.test(p.key)&&/thalamus|ventral_posterior|geniculate|midline_nuclear/.test(p.key)],
    ['Гиппокамп',p=>/hippocampus|parahippocampal|fornix/.test(p.key)],
    ['Ядра миндалины',p=>/amygdaloid_area|amygdalohippocampal|central_nuclear_group|cortical_nucleus|basolateral|basomedial|Allen_(?:lateral|medial)_nucleus/.test(p.key)],
    ...Object.entries(brainRegions).map(([k,name])=>types(name,k))],
    guide:'Карта Allen и HuBMAP. Цвета различают группы структур. Выберите половину мозга, изолируйте отдел или проведите срез. Модель воспроизводит одно полушарие зеркально. Границы отражают разметку препарата и не описывают индивидуальную асимметрию или точные границы функций.'},
  'hepatic':{view:[-16,14],planes:[
    tree,types('Сегменты','parenchyma'),types('Воротная вена','portal'),types('Артерии','artery'),
    types('Венозный отток','vein'),types('Жёлчные пути','bile'),all,...hepaticPlanes],
    guide:'Фиолетовые ветви доставляют кровь от воротной вены, красные — от печёночной артерии. По синим ветвям кровь уходит из печени. Зелёным показаны жёлчные пути. Для каждого сегмента можно оставить связанные ветви. Печёночные вены могут собирать кровь из нескольких сегментов.'},
  'renal-trees':{view:[3,0],planes:[tree,...vessels,all],
    guide:'Для каждой почки показаны ствол артерии, передний и задний отделы с внутрипочечными ветвями, ветви к мочеточнику и венозное русло. Изображён отдельный препарат. Совместное положение ветвей сохранено по исходным сеткам.'},
  'lung-trees':{view:[13,2],planes:[all,bronchus,...vessels,...lungPlanes],
    guide:'Золотистый цвет обозначает бронхи. Лёгочные артерии показаны синим, так как несут кровь с меньшим содержанием кислорода. Вены показаны красным. Выберите сегмент, чтобы оставить связанные с ним ветви. Некоторые вены лежат между сегментами. Мелкие связи показаны частично.'},
  'lung-map':{view:[12,3],planes:[
    types('Сегменты','segment','hilum','bronchus'),omit('Дыхательные пути','segment','hilum'),bronchus,types('Хрящи','cartilage'),all,...lungPlanes],
    guide:'На поверхностях долей размечены по десять участков с каждой стороны. Номер S обозначает бронхолёгочный сегмент. Различают варианты объединения сегментов слева. Для одиночного сегмента показан участок поверхности и доступные ветви бронхов. Точные внутренние границы варьируют.'},
  'pancreas-detail':{view:[-26,15],guide:'Цвета выделяют поверхность головки, крючковидного отростка, шейки, тела и хвоста одной поджелудочной железы. Границы показаны на поверхности. Для осмотра протоков используйте основную модель.'},
  'eye-l':eye,'eye-r':{...eye,view:[-83,5]},
  'cord-detail':{view:[17,0],planes:[all,...cordTypes.map((key,i)=>types(cordLabels[i],key))],
    guide:'Окрашены 30 участков спинного мозга от C1 до S5. Копчиковый сегмент не выделен в исходном препарате. Номера сегментов относятся к спинному мозгу. Тела одноимённых позвонков могут лежать на другом уровне.'}
}

export const moreSets=[
  ['lung-map','Сегменты и бронхи','Segmenta bronchopulmonalia','organ','thorax',[]],
  ['lung-trees','Сосуды и бронхи лёгких','Vasa et bronchi pulmonum','organ','thorax',[]],
  ['hepatic','Сосуды и протоки печени','Vasa et ductus hepatis','organ','core',[]],
  ['pancreas-detail','Отделы поджелудочной железы','Partes pancreatis','organ','core',[]],
  ['renal-trees','Ветви сосудов почек','Rami vasorum renalium','organ','core',[]],
  ['eye-l','Левый глаз изнутри','Bulbus oculi sinister','organ','head',[]],
  ['eye-r','Правый глаз изнутри','Bulbus oculi dexter','organ','head',[]],
  ['ear-detail','Правое ухо изнутри','Auris dextra · OpenEar','organ','head',[]],
  ['allen','Карта мозга Allen','Encephalon · Allen','central','head',[]],
  ['cord-detail','Сегменты спинного мозга','Segmenta medullae spinalis','central','spine',[]]
]
export const plateGroups={
  ...brainRegions,ossicle:'Слуховые косточки',tympanum:'Барабанная перепонка',labyrinth:'Полости лабиринта',
  nerves:'Нервы уха',context:'Соседние структуры',
  parenchyma:'Паренхима',segment:'Бронхолёгочные сегменты',hilum:'Ворота лёгкого',bronchus:'Трахея и бронхи',
  cartilage:'Хрящи',portal:'Воротная вена и ветви',artery:'Артерии',vein:'Вены',bile:'Жёлчные пути',
  surface:'Отделы железы',cervical:'Шейные сегменты',thoracic:'Грудные сегменты',lumbar:'Поясничные сегменты',sacral:'Крестцовые сегменты',
  kidney_capsule:'Капсула',outer_cortex:'Кора',renal_column:'Столбы',renal_pyramid:'Пирамиды',renal_papilla:'Сосочки',
  minor_calyx:'Малые чашки',major_calyx:'Большие чашки',renal_pelvis:'Лоханка',ureter:'Мочеточник',hilum_of_kidney:'Ворота'
}
export function otherSets(item){
  if(item.specimen){
    if(item.specimen==='allen')return ['brain']
    if(item.specimen==='ear-detail')return ['ear']
    if(item.specimen==='lung-map')return ['lung-trees','lungs']
    if(item.specimen==='lung-trees')return ['lung-map','lungs']
    if(item.specimen==='hepatic')return ['liver']
    if(item.specimen==='cord-detail')return ['cord']
    if(item.specimen.startsWith('eye-'))return ['eye']
    if(item.specimen==='pancreas-detail')return ['gut']
    if(item.specimen.startsWith('renal-'))return ['kidneys','renal-l','renal-r','renal-trees'].filter(k=>k!==item.specimen)
    return []
  }
  if(['Kidney','Renal pelvis','Ureter'].includes(item.name))return ['renal-'+item.side,'renal-trees']
  if(item.family==='eye'&&item.side)return ['eye-'+item.side]
  if(item.family==='brain')return ['allen']
  if(item.family==='ear'||/^(Stapes|Malleus|Incus|Cochlear nerve|Vestibular nerve|Chorda tympani)$/.test(item.name))return ['ear-detail']
  if(['liver','segment','bile'].includes(item.family))return ['hepatic']
  if(item.family==='pancreas')return ['pancreas-detail']
  if(['lung','bronchi','pulmonary'].includes(item.family))return ['lung-map','lung-trees']
  if(['cord','roots'].includes(item.family))return ['cord-detail']
  return []
}
