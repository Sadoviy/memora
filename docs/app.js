'use strict';
const remoteApiOrigin=window.MEMORA_ACCOUNT_API||'https://sivwqhfipbxzxupavanf.supabase.co/functions/v1/memora-api';
const structureApiOrigin=String(window.MEMORA_STRUCTURE_API||'').replace(/\/$/,'');
const remoteApiTokenKey='memora-remote-api-token-v1';
function apiFetch(path,options={}){const headers=new Headers(options.headers||{});try{const token=localStorage.getItem(remoteApiTokenKey);if(token)headers.set('Authorization',`Bearer ${token}`);}catch{}if(structureApiOrigin&&/^\/api\/public-(?:sets|structures)(?:\/|$)/.test(path)){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);return fetch(`${structureApiOrigin}${path}`,{...options,headers,credentials:'omit',signal:options.signal||controller.signal}).finally(()=>clearTimeout(timer));}const endpoint=path==="/api/courses"&&!window.MEMORA_ACCOUNT_API?new URL("memora-courses",remoteApiOrigin).href:remoteApiOrigin+path;return fetch(endpoint,{...options,headers,credentials:'omit'});}
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => 's'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const defaults = {accent:'#6f1726',cardBg:'#111111',cardGradient:'garnet',radius:22,fontSize:32,motion:true,font:'Manrope',testType:'choice',testCount:8,shuffle:true,direction:'front',repeats:2,learnType:'choice'};
const makeCards = rows => rows.map(([front,back])=>({id:uid(),front,back}));
const seeds = [
 {id:'biology-ecosystems',title:'Биология: экосистемы',subject:'Биология',description:'Связи между организмами и средой, в которой они живут',icon:'◉',tint:'#261416',cards:makeCards([['Экосистема','Сообщество организмов вместе с окружающей средой'],['Продуценты','Организмы, создающие органические вещества из неорганических, например растения'],['Консументы','Организмы, которые получают энергию, питаясь другими организмами'],['Редуценты','Организмы, разлагающие остатки до простых веществ'],['Пищевая цепь','Последовательность передачи энергии от одного организма к другому'],['Среда обитания','Место и условия, в которых живёт организм']]),settings:{...defaults,coverImage:'assets/cover-ecosystems.png'}},
 {id:'biology-genetics',title:'Биология: генетика',subject:'Биология',description:'Гены, наследование признаков и молекула ДНК',icon:'⌬',tint:'#241316',cards:makeCards([['ДНК','Молекула, хранящая наследственную информацию'],['Ген','Участок ДНК, связанный с определённым наследственным признаком'],['Хромосома','Структура из ДНК и белков, содержащая множество генов'],['Аллель','Один из вариантов одного и того же гена'],['Генотип','Совокупность генетических вариантов организма'],['Фенотип','Наблюдаемые признаки организма, возникающие под влиянием генов и среды']]),settings:{...defaults,coverImage:'assets/cover-genetics.png'}},
 {id:'biology-human-body',title:'Биология: тело человека',subject:'Биология',description:'Основные системы органов и их задачи',icon:'♡',tint:'#281416',cards:makeCards([['Кровеносная система','Переносит кровь, кислород и питательные вещества по организму'],['Дыхательная система','Обеспечивает поступление кислорода и удаление углекислого газа'],['Нервная система','Получает и обрабатывает сигналы, координируя работу организма'],['Пищеварительная система','Измельчает пищу и помогает усваивать питательные вещества'],['Скелетная система','Поддерживает тело и защищает некоторые внутренние органы'],['Иммунная система','Помогает организму распознавать и устранять возбудителей болезней']]),settings:{...defaults,coverImage:'assets/cover-human-body.png'}},
 {id:'math-basics',title:'Математика: основы',subject:'Математика',description:'Главные понятия арифметики и алгебры',icon:'∑',tint:'#261416',cards:makeCards([['Переменная','Буква или символ, обозначающий неизвестное или меняющееся число'],['Уравнение','Равенство с неизвестной величиной'],['Периметр','Сумма длин всех сторон фигуры'],['Площадь','Величина поверхности плоской фигуры'],['Дробь','Часть целого, записанная отношением числителя к знаменателю'],['Процент','Одна сотая часть числа']]),settings:{...defaults}},
 {id:'english-foundations',title:'Английский: первые слова',subject:'Английский',description:'Полезные слова и выражения на каждый день',icon:'Aa',tint:'#261416',cards:makeCards([['Hello','Привет'],['Thank you','Спасибо'],['Please','Пожалуйста'],['Good morning','Доброе утро'],['Friend','Друг'],['Learn','Учиться']]),settings:{...defaults}}
];
const retiredBetaSetIds=['biology-ecosystems','biology-genetics','biology-human-body','math-basics','english-foundations'];
let state,account=null,privacy={saveProgress:true},uiPreferences={font:'manrope',accent:'#ed2638',effect:'neon'},syncQueue=Promise.resolve(),syncTimer=null,serverAvailable=remoteApiOrigin?true:null,syncStatus='unknown',lastOfflineNotice=0;
const defaultAccent='#ed2638',validAccent=value=>/^#[0-9a-f]{6}$/i.test(String(value||''));
const activeAccountCacheKey='memora-active-account-v1';
const avatarGlyph={person:'◉',leaf:'❧',dna:'⌬',math:'∑',book:'▤',star:'✦'};const setIconChoices=[['✦','Звезда'],['◉','Круг'],['⌬','Молекула'],['▤','Книга'],['❧','Лист'],['⌕','Поиск'],['∑','Формула'],['◇','Кристалл'],['♡','Сердце'],['✧','Искра']];
const fontChoices={manrope:"'Manrope',sans-serif",system:'system-ui,sans-serif',georgia:'Georgia,serif',arial:'Arial,sans-serif',verdana:'Verdana,sans-serif'};
const choosePhrase=phrases=>phrases[Math.floor(Math.random()*phrases.length)];
try { state=JSON.parse(localStorage.getItem('memora-guest-v1')||localStorage.getItem('memora-v1')); if(!state || !Array.isArray(state.sets)) throw Error(); } catch { state={sets:structuredClone(seeds),progress:{},sessions:0,groups:[],deletedSetIds:[]}; }
state.progress ||= {}; state.sessions ||= 0; state.groups ||= []; state.structureSubscriptions=state.structureSubscriptions&&typeof state.structureSubscriptions==='object'?state.structureSubscriptions:{}; state.deletedStructureSubscriptionIds=Array.isArray(state.deletedStructureSubscriptionIds)?[...new Set(state.deletedStructureSubscriptionIds.filter(id=>typeof id==='string'&&id.length<=150))]:[]; state.recentActivity=Array.isArray(state.recentActivity)?state.recentActivity:[]; state.deletedSetIds=[...new Set([...(Array.isArray(state.deletedSetIds)?state.deletedSetIds.filter(id=>typeof id==='string'&&id.length<=150):[]),...retiredBetaSetIds])];
// Retire the beta starter collection while preserving all unrelated personal sets.
state.sets=state.sets.filter(s=>!['english','biology','design'].includes(s.id)&&!retiredBetaSetIds.includes(s.id)&&!state.deletedSetIds.includes(s.id));
for(const id of retiredBetaSetIds)delete state.progress[id];state.recentActivity=state.recentActivity.filter(entry=>!retiredBetaSetIds.includes(entry.setId));for(const group of state.groups)group.setIds=(group.setIds||[]).filter(id=>!retiredBetaSetIds.includes(id));state.groups=state.groups.filter(group=>group.setIds.length);
for(const oldMerge of state.sets.filter(s=>String(s.description||'').startsWith('Объединение тем: '))){delete state.progress[oldMerge.id];}
state.sets=state.sets.filter(s=>!String(s.description||'').startsWith('Объединение тем: '));
for(const starter of seeds){if(state.deletedSetIds.includes(starter.id))continue;if(!state.sets.some(s=>s.id===starter.id))state.sets.push(starter);else state.sets=state.sets.map(s=>s.id===starter.id?{...s,subject:s.subject||starter.subject,settings:{...defaults,...s.settings,coverImage:s.settings?.coverImage||starter.settings.coverImage}}:s);}
for(const set of state.sets)set.settings={...defaults,...set.settings,accent:validAccent(set.settings?.accent)?set.settings.accent:defaults.accent,cardBg:defaults.cardBg};
let pendingLibraryDelete='',pendingLibraryDeleteAt=0;
save();
let page=location.hash==='#pet'?'pet':'home',activeId=state.sets[0]?.id,mode='cards',index=0,draft=null,builderTab='content',filter='Все предметы',search='',session=null,toastTimer,selectedSetIds=[],combinedSet=null,publicSets=[],publicStructures=[],workshopSetsStatus='loading',workshopStructuresStatus='loading',structureSyncPromise=null,structurePublishTimer=null,publicReturnPage='home',publishAfterDraft=false,publishReturnPage='workshop',studentSurveyDraft={subjects:[],focus:'practice',formats:[]},studentSurveyStep=0;
const collectionDefaults={order:'original',direction:'asc',progress:'all',minCards:'',maxCards:'',view:'grid',expanded:false};
let collectionOwner=null,collectionPreferences={...collectionDefaults};
const collectionText=value=>String(value??'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
function collectionStorageKey(){return 'memora-collection-view-v1-'+(account?'account:'+encodeURIComponent(account.username.toLocaleLowerCase('ru')):'guest');}
function ensureCollectionPreferences(){
 const owner=collectionStorageKey();if(owner===collectionOwner)return;
 collectionOwner=owner;collectionPreferences={...collectionDefaults};search='';filter='Все предметы';selectedSetIds=[];
 try{const saved=JSON.parse(localStorage.getItem(owner)||'{}');
  if(['original','title','progress','cards','subject'].includes(saved.order))collectionPreferences.order=saved.order;
  if(['asc','desc'].includes(saved.direction))collectionPreferences.direction=saved.direction;
  if(['all','new','learning','mastered'].includes(saved.progress))collectionPreferences.progress=saved.progress;
  if(['grid','list'].includes(saved.view))collectionPreferences.view=saved.view;
  for(const key of ['minCards','maxCards'])if(saved[key]!==undefined&&saved[key]!==''&&Number.isInteger(Number(saved[key]))&&Number(saved[key])>=0)collectionPreferences[key]=Math.min(100000,Number(saved[key]));
  collectionPreferences.expanded=saved.expanded===true;
 }catch{}
}
function saveCollectionPreferences(){try{localStorage.setItem(collectionStorageKey(),JSON.stringify(collectionPreferences));}catch{}}
function collectionProgress(s){const learned=mastered(s);return{learned,ratio:s.cards.length?learned/s.cards.length:0,started:s.cards.some(c=>Number(state.progress[progressOwner(s,c)]?.[c.id]||0)>0)};}
function collectionVisibleSets(pathOverride=null){
 const cfg=collectionPreferences,group=filter.startsWith('group:')?state.groups.find(g=>g.id===filter.slice(6)):null,query=collectionText(search);
 const list=state.sets.map((set,position)=>({set,position,progress:collectionProgress(set)})).filter(({set,progress})=>{
  if(page==='library'&&libraryPathKey(libraryPathForSet(set))!==libraryPathKey(pathOverride||libraryActivePath))return false;
  if(page!=='library'&&filter!=='Все предметы'&&!(group?group.setIds.includes(set.id):set.subject===filter))return false;
  if(page!=='library'&&!collectionText([set.title,set.description,set.subject].join(' ')).includes(query))return false;
  if(page!=='library'&&(cfg.minCards!==''&&set.cards.length<cfg.minCards||cfg.maxCards!==''&&set.cards.length>cfg.maxCards))return false;
  if(page!=='library'&&cfg.progress==='new'&&progress.started)return false;
  if(page!=='library'&&cfg.progress==='learning'&&(!progress.started||progress.ratio===1))return false;
  if(page!=='library'&&cfg.progress==='mastered'&&progress.ratio!==1)return false;
  return true;
 });
 const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'}),direction=cfg.direction==='desc'?-1:1;
 list.sort((a,b)=>{let compared=0;
  if(cfg.order==='title')compared=collator.compare(a.set.title,b.set.title);
  else if(cfg.order==='subject')compared=collator.compare(a.set.subject||'',b.set.subject||'')||collator.compare(a.set.title,b.set.title);
  else if(cfg.order==='cards')compared=a.set.cards.length-b.set.cards.length;
  else if(cfg.order==='progress')compared=a.progress.ratio-b.progress.ratio;
  else compared=a.position-b.position;
  return compared*direction||a.position-b.position;
 });return list.map(item=>item.set);
}
function renderCollectionTools(){const cfg=collectionPreferences;return `<section class="collection-tools" aria-label="Сортировка и фильтры наборов"><div class="collection-toolbar"><label class="collection-control collection-order">Порядок наборов${renderCollectionDropdown('collectionOrder','Порядок наборов',[['original','Как в коллекции'],['title','По названию'],['progress','По прогрессу'],['cards','По числу карточек'],['subject','По предмету']],cfg.order)}</label><button type="button" class="collection-icon-button" id="collectionDirection" aria-label="Изменить направление сортировки" aria-pressed="${cfg.direction==='desc'}" title="${cfg.direction==='asc'?'По возрастанию':'По убыванию'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16m-4-4 4 4 4-4M15 5h5m-5 5h3m-3 5h1"/></svg><span>${cfg.direction==='asc'?'По возрастанию':'По убыванию'}</span></button><div class="collection-view" role="group" aria-label="Вид наборов"><button type="button" data-collection-view="grid" aria-label="Сетка" title="Сетка" aria-pressed="${cfg.view==='grid'}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg></button><button type="button" data-collection-view="list" aria-label="Список" title="Список" aria-pressed="${cfg.view==='list'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button></div></div><details class="collection-more" id="collectionMore" ${cfg.expanded?'open':''}><summary>Фильтры <span id="collectionFilterBadge"></span></summary><div class="collection-filters"><label class="collection-control">Прогресс${renderCollectionDropdown('collectionProgress','Прогресс',[['all','Любой прогресс'],['new','Ещё не начаты'],['learning','В процессе'],['mastered','Полностью освоены']],cfg.progress)}</label><div class="collection-control"><span id="collectionRangeLabel">Количество карточек</span><div class="collection-range" role="group" aria-labelledby="collectionRangeLabel"><div class="question-stepper"><input type="number" id="collectionMin" min="0" max="100000" step="1" inputmode="numeric" placeholder="От" aria-label="Минимум карточек" value="${cfg.minCards}"><span class="question-step-arrows"><button type="button" data-collection-step="1" data-collection-target="collectionMin" aria-label="Увеличить минимум карточек"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button><button type="button" data-collection-step="-1" data-collection-target="collectionMin" aria-label="Уменьшить минимум карточек"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7 7 7 7-7"/></svg></button></span></div><span aria-hidden="true">—</span><div class="question-stepper"><input type="number" id="collectionMax" min="0" max="100000" step="1" inputmode="numeric" placeholder="До" aria-label="Максимум карточек" value="${cfg.maxCards}"><span class="question-step-arrows"><button type="button" data-collection-step="1" data-collection-target="collectionMax" aria-label="Увеличить максимум карточек"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button><button type="button" data-collection-step="-1" data-collection-target="collectionMax" aria-label="Уменьшить максимум карточек"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7 7 7 7-7"/></svg></button></span></div></div><small id="collectionRangeHint" aria-live="polite"></small></div></div></details><div class="collection-summary"><span id="collectionResultCount" role="status" aria-live="polite"></span><button type="button" class="text-btn collection-reset" id="collectionReset">Сбросить всё</button></div></section>`;}
function renderCollectionDropdown(id,label,choices,value){const selected=choices.find(choice=>choice[0]===value)||choices[0];return `<div class="collection-dropdown"><button type="button" class="collection-dropdown-trigger" id="${id}" aria-label="${esc(label)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}Options"><span class="collection-dropdown-label">${esc(selected[1])}</span><svg class="collection-dropdown-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5"/></svg></button><div class="collection-dropdown-menu" role="listbox" aria-label="${esc(label)}" id="${id}Options" hidden>${choices.map(([key,text])=>`<button type="button" class="collection-dropdown-option" role="option" data-value="${key}" aria-selected="${key===value}" tabindex="${key===value?0:-1}"><span>${esc(text)}</span><svg class="collection-dropdown-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>`).join('')}</div></div>`;}
function closeCollectionDropdowns(except=null){$$('.collection-dropdown').forEach(wrapper=>{if(wrapper===except)return;wrapper.querySelector('[aria-haspopup]').setAttribute('aria-expanded','false');wrapper.querySelector('[role="listbox"]').hidden=true;});}
function bindCollectionDropdown(id,onChange){
 const trigger=$('#'+id),wrapper=trigger.closest('.collection-dropdown'),menu=$('#'+id+'Options'),options=$$('[role="option"]',menu);
 const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};
 const open=()=>{closeCollectionDropdowns(wrapper);menu.hidden=false;trigger.setAttribute('aria-expanded','true');(options.find(option=>option.getAttribute('aria-selected')==='true')||options[0]).focus();};
 trigger.onclick=()=>menu.hidden?open():close();
 trigger.onkeydown=event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();open();if(event.key==='Home')options[0].focus();if(event.key==='End')options.at(-1).focus();}if(event.key==='Escape'){event.preventDefault();close();}};
 options.forEach((option,index)=>{option.onclick=()=>{options.forEach(item=>{const selected=item===option;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;});trigger.querySelector('.collection-dropdown-label').textContent=option.querySelector('span').textContent;close();onChange(option.dataset.value);trigger.focus();};option.onkeydown=event=>{let next=index;if(event.key==='ArrowDown')next=(index+1)%options.length;else if(event.key==='ArrowUp')next=(index-1+options.length)%options.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=options.length-1;else if(event.key==='Escape'){event.preventDefault();close();trigger.focus();return;}else if(event.key==='Tab'){close();return;}else return;event.preventDefault();options[next].focus();};});
 wrapper.addEventListener('focusout',event=>{if(!wrapper.contains(event.relatedTarget))close();});
}
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.collection-dropdown'))closeCollectionDropdowns();});
function bindCollectionTools(compact=false){
 bindCollectionDropdown('collectionOrder',value=>{collectionPreferences.order=value;saveCollectionPreferences();renderSets();});
 $('#collectionDirection').onclick=()=>{collectionPreferences.direction=collectionPreferences.direction==='asc'?'desc':'asc';const b=$('#collectionDirection'),descending=collectionPreferences.direction==='desc';b.setAttribute('aria-pressed',String(descending));b.title=descending?'По убыванию':'По возрастанию';b.querySelector('span').textContent=b.title;saveCollectionPreferences();renderSets();};
 if(compact){$$('[data-collection-view]').forEach(button=>button.onclick=()=>{collectionPreferences.view=button.dataset.collectionView;$$('[data-collection-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));saveCollectionPreferences();renderSets();});return;}
 bindCollectionDropdown('collectionProgress',value=>{collectionPreferences.progress=value;saveCollectionPreferences();renderSets();});
 for(const [id,key] of [['collectionMin','minCards'],['collectionMax','maxCards']])$('#'+id).oninput=e=>{const input=e.target;let value=input.value===''?'':Math.max(0,Math.min(100000,Math.floor(Number(input.value)||0)));collectionPreferences[key]=value;saveCollectionPreferences();renderSets();};
 for(const [id,key] of [['collectionMin','minCards'],['collectionMax','maxCards']])$('#'+id).onchange=e=>{e.target.value=collectionPreferences[key];};
 $$('[data-collection-step]').forEach(button=>button.onclick=()=>{const input=$('#'+button.dataset.collectionTarget),key=input.id==='collectionMin'?'minCards':'maxCards',current=input.value===''?0:Number(input.value),value=Math.max(0,Math.min(100000,current+Number(button.dataset.collectionStep)));input.value=value;collectionPreferences[key]=value;saveCollectionPreferences();renderSets();});
 $('#collectionMore').ontoggle=e=>{collectionPreferences.expanded=e.target.open;saveCollectionPreferences();};
 $$('[data-collection-view]').forEach(button=>button.onclick=()=>{collectionPreferences.view=button.dataset.collectionView;$$('[data-collection-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));saveCollectionPreferences();renderSets();});
 $('#collectionReset').onclick=resetCollectionFilters;
}
function resetCollectionFilters(){const expanded=collectionPreferences.expanded;collectionPreferences={...collectionDefaults,expanded};search='';filter='Все предметы';saveCollectionPreferences();renderHome();$('#search')?.focus();}
function updateCollectionSummary(count){
 if(!$('#collectionResultCount'))return;
 const cfg=collectionPreferences,active=Number(cfg.progress!=='all')+Number(cfg.minCards!=='')+Number(cfg.maxCards!=='');
 const total=page==='library'?state.sets.filter(set=>libraryPathKey(libraryPathForSet(set))===libraryPathKey(libraryActivePath)).length:state.sets.length;
 $('#collectionResultCount').textContent=`Показано ${count} из ${total} наборов${selectedSetIds.length?' · выбрано '+selectedSetIds.length:''}`;
 $('#collectionFilterBadge').textContent=active?String(active):'';
 const invalid=cfg.minCards!==''&&cfg.maxCards!==''&&cfg.minCards>cfg.maxCards;
 $('#collectionRangeHint').textContent=invalid?'Минимум больше максимума. Измени границы диапазона.':'';
 $('#collectionMin').setAttribute('aria-invalid',String(invalid));$('#collectionMax').setAttribute('aria-invalid',String(invalid));
 $('#collectionReset').disabled=!(search||filter!=='Все предметы'||active||cfg.order!=='original'||cfg.direction!=='asc'||cfg.view!=='grid');
}
const biologyGrade6Path=['6 класс','Биология','Живая природа и методы её изучения','Организмы и способы их изучения'];
let libraryOwner='',libraryExpanded=[],libraryActivePath=[];
const libraryPathKey=path=>JSON.stringify(path);
function sanitizeLibraryPath(value){return Array.isArray(value)&&value.length>=1&&value.length<=4&&value.every(part=>typeof part==='string'&&part.trim()&&part.length<=150)?value.map(part=>part.trim()):null;}
function grade6ParagraphPath(set){if(set.subject!=='Биология'||!/6\s*класс|6\s*класса/.test(set.description||''))return null;const section=Number((set.title||'').match(/^§\s*(\d+)\s*\./)?.[1]);if(section===1||section===2)return [...biologyGrade6Path];if([3,4,5].includes(section))return ['6 класс','Биология','Клеточное строение живых организмов','Клетки и их жизнедеятельность'];if(section===6)return ['6 класс','Биология','Многообразие живых организмов','Царства живых организмов'];if(section===7)return ['6 класс','Биология','Многообразие живых организмов','Бактерии'];if(section===8)return ['6 класс','Биология','Многообразие живых организмов','Протисты'];if(section===9)return ['6 класс','Биология','Многообразие живых организмов','Грибы'];if(section===10)return ['6 класс','Биология','Многообразие живых организмов','Растения'];return null;}
function isGrade6Paragraph(set){return !!grade6ParagraphPath(set);}
function libraryPathForSet(set){return sanitizeLibraryPath(set.libraryPath)||grade6ParagraphPath(set)||['Моя коллекция',String(set.subject||'Другие предметы'),'Общие материалы','Без раздела'];}
function librarySubjectForPath(path){return state.sets.find(set=>{const candidate=libraryPathForSet(set);return path.every((part,index)=>candidate[index]===part);})?.subject||path[1]||'';}
function sanitizeLibraryFolderPath(value){return Array.isArray(value)&&value.length>=1&&value.length<=4&&value.every(part=>typeof part==='string'&&part.trim()&&part.length<=150)?value.map(part=>part.trim()):null;}
function sanitizeLibraryFolders(value){if(!Array.isArray(value))return[];const seen=new Set(),paths=[];for(const item of value){const path=sanitizeLibraryFolderPath(item);if(!path)continue;const key=libraryPathKey(path);if(!seen.has(key)){seen.add(key);paths.push(path);}}return paths;}
const libraryAvatarIds=['auto','shelf','leaf','dna','sigma','cell','star','classroom','scroll','crown','shield','castle','coin','book','scale'];
function sanitizeLibraryAvatars(value){if(!value||typeof value!=='object'||Array.isArray(value))return{};const avatars={};for(const [key,id] of Object.entries(value)){let path;try{path=sanitizeLibraryFolderPath(JSON.parse(key));}catch{continue;}if(path&&path.length<=4&&libraryAvatarIds.includes(id))avatars[libraryPathKey(path)]=id;}return avatars;}
function ensureLibraryState(){
 const owner=collectionStorageKey();if(owner!==libraryOwner){libraryOwner=owner;libraryExpanded=[];libraryActivePath=[];try{const saved=JSON.parse(localStorage.getItem(owner+'-folders')||'{}');libraryExpanded=Array.isArray(saved.expanded)?saved.expanded.filter(key=>{try{const path=JSON.parse(key);return Array.isArray(path)&&path.length>0&&path.length<=4&&path.every(part=>typeof part==='string'&&part.length<=150);}catch{return false;}}).slice(0,500):[];libraryActivePath=sanitizeLibraryPath(saved.active)||[];}catch{}}
 state.libraryFolders=sanitizeLibraryFolders(state.libraryFolders);state.deletedLibraryFolders=sanitizeLibraryFolders(state.deletedLibraryFolders);state.libraryAvatars=sanitizeLibraryAvatars(state.libraryAvatars);const deletedFolderKeys=new Set(state.deletedLibraryFolders.map(libraryPathKey));state.libraryFolders=state.libraryFolders.filter(path=>!deletedFolderKeys.has(libraryPathKey(path)));
 const oldCellLeaves=new Set(['Клетки растений и животных','Жизнедеятельность клеток','Размножение и рост клеток']),isOldCellPath=path=>Array.isArray(path)&&path.length===4&&path[0]==='6 класс'&&path[1]==='Биология'&&path[2]==='Клеточное строение живых организмов'&&oldCellLeaves.has(path[3]),moveOldCellPath=path=>isOldCellPath(path)?[...path.slice(0,3),'Клетки и их жизнедеятельность']:path;
 let migrated=false;for(const set of state.sets){const inferred=grade6ParagraphPath(set),savedPath=sanitizeLibraryPath(set.libraryPath);if(inferred&&(!savedPath||isOldCellPath(savedPath))){set.libraryPath=inferred;migrated=true;}}
 libraryExpanded=[...new Set(libraryExpanded.map(key=>{try{return JSON.stringify(moveOldCellPath(JSON.parse(key)));}catch{return key;}}))];libraryActivePath=moveOldCellPath(libraryActivePath);
 if(migrated)persistCurrentState();
 const subscriptionFolders=Object.values(state.structureSubscriptions||{}).flatMap(subscription=>Array.isArray(subscription.folderPaths)?subscription.folderPaths:[]);if(libraryActivePath.length&&!state.sets.some(set=>libraryPathKey(libraryPathForSet(set))===libraryPathKey(libraryActivePath))&&!state.libraryFolders.some(path=>libraryPathKey(path)===libraryPathKey(libraryActivePath))&&!subscriptionFolders.some(path=>libraryPathKey(path)===libraryPathKey(libraryActivePath)))libraryActivePath=[];
}
function saveLibraryState(){try{localStorage.setItem(collectionStorageKey()+'-folders',JSON.stringify({expanded:libraryExpanded,active:libraryActivePath}));}catch{}}
function openLibraryPath(path){libraryActivePath=[...path];for(let depth=1;depth<=path.length;depth++){const key=libraryPathKey(path.slice(0,depth));if(!libraryExpanded.includes(key))libraryExpanded.push(key);}saveLibraryState();}
function libraryAvatarMarkup(path){const label=String(path.at(-1)||'').toLocaleLowerCase('ru'),depth=path.length;let drawing='';if(depth===1)drawing='<path d="M4 7.5 12 4l8 3.5-8 3.5zM4 7.5V17l8 3 8-3V7.5M12 11v9M7 6.2l8 3.6M7 14l2 1m6-1 2-1"/>';else if(depth===2&&/биолог/.test(label))drawing='<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15Z"/><path d="M5 19c4-5 7-8 13-12M10 14l-.5-4m4 0 2-3"/>';else if(depth===2&&/математ/.test(label))drawing='<path d="M18.5 5H8l6 7-6 7h10.5M5 5v14"/><circle cx="5" cy="5" r="1"/><circle cx="5" cy="19" r="1"/>';else if(depth===2&&/англий|язык/.test(label))drawing='<path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22zM4 5.5v13A3.5 3.5 0 0 1 7.5 15H20M8 6h8m-8 3h6"/>';else if(depth===2)drawing='<path d="M5 5h14v14H5zM8 9h8M8 12h5M8 15h7"/>';else if(depth===3&&/клет/.test(label))drawing='<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M4 12h2m12 0h2M12 4v2m0 12v2M6.5 6.5l1.5 1.5m8 8 1.5 1.5"/>';else if(depth===3&&/многообраз|царств/.test(label))drawing='<circle cx="7" cy="8" r="2.5"/><circle cx="16.5" cy="7" r="2"/><circle cx="13" cy="16" r="3"/><path d="m9 9 5-1m-5 3 2 3m4-5-1 4"/>';else if(depth===3)drawing='<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M8 11c1-3 3-4 5-5M8 11l3 1"/>';else if(depth===4&&/организм|изучени|метод|способ/.test(label))drawing='<circle cx="10" cy="8" r="3.5"/><path d="m12.5 10.5 4 4m-7-3v4l-3 3m5-3 3 3M5 20h13M10 4V2"/>';else if(depth===4&&/растени.*живот|живот.*растени/.test(label))drawing='<path d="M3 8a5 5 0 0 1 10 0v9H3zM13 8a4 4 0 0 1 8 0v9h-8"/><circle cx="8" cy="9" r="1.5"/><circle cx="17" cy="9" r="1.5"/>';else if(depth===4&&/жизнедеятель/.test(label))drawing='<circle cx="12" cy="12" r="8"/><circle cx="10" cy="11" r="2"/><path d="M14 7h2m-1-1v2M7 15l2 1m7-1 1-2m-7 6v2"/>';else if(depth===4&&/размнож|делени|рост/.test(label))drawing='<circle cx="7.5" cy="12" r="4.5"/><circle cx="16.5" cy="12" r="4.5"/><path d="M12 6v12m-1.5-8 3 1.5m-3 3 3-1.5"/>';else if(/гриб/.test(label))drawing='<path d="M3.5 11a8.5 6.5 0 0 1 17 0zM10 11v6.5a2 2 0 0 0 4 0V11M8 20h8"/><path d="M9 7h.01M14 5h.01M17 8h.01"/>';else if(/бактери/.test(label))drawing='<path d="M8 5 6 3M16 5l2-2M7 12H3m18 0h-4M7 17l-2 2m12-2 2 2M8 8c0-2 2-3 4-3s4 1 4 3v8c0 2-2 3-4 3s-4-1-4-3z"/><circle cx="10" cy="10" r=".7"/><circle cx="13.5" cy="14" r=".7"/>';else if(/растени|лист|цвет|фотосинтез/.test(label))drawing='<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16Z"/><path d="M4 20 17 7m-8 8-.5-5m5 1 2-3"/>';else if(/протист|простейш/.test(label))drawing='<path d="M12 3c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9Z"/><circle cx="13" cy="11" r="2"/><path d="m5 7-2-2m1 12-2 2m15-14 3-2m-2 14 3 2"/>';else if(depth===4&&/клет/.test(label))drawing='<path d="M5 7h14v11H5z"/><circle cx="10" cy="12" r="2"/><circle cx="15" cy="10" r=".8"/><path d="M7 15h3m4 2h3"/>';else if(depth===4)drawing='<path d="M4 18 9 6l4 9 3-6 4 9z"/><circle cx="9" cy="6" r="1.5"/><circle cx="16" cy="9" r="1.5"/><path d="M5 20h14"/>';else drawing='<path d="M5 5h14v14H5zM8 9h8M8 12h5M8 15h7"/>';return `<svg viewBox="0 0 24 24" aria-hidden="true">${drawing}</svg>`;}function libraryAddActionMarkup(path,title,description,kind='branch'){const attribute=kind==='set'?'data-library-add-set':'data-library-add';return '<button type="button" class="library-add-row" '+attribute+'="'+esc(libraryPathKey(path))+'"><span class="library-add-mark" aria-hidden="true">＋</span><span class="library-add-copy"><strong>'+title+'</strong><small>'+description+'</small></span><span class="library-add-chevron" aria-hidden="true">›</span></button>';}function libraryTreeMarkup(){
 const roots=new Map(),addPath=(path,count=0)=>{let level=roots;for(let i=0;i<path.length;i++){if(!level.has(path[i]))level.set(path[i],{label:path[i],path:path.slice(0,i+1),children:new Map(),count:0});const node=level.get(path[i]);node.count+=count;level=node.children;}};for(const set of state.sets)addPath(libraryPathForSet(set),1);for(const path of state.libraryFolders||[])addPath(path);for(const subscription of Object.values(state.structureSubscriptions||{}))for(const path of subscription.folderPaths||[])addPath(path);
 const chevron='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',addMark=(path,title,description)=>`<button type="button" class="library-add-row" data-library-add="${esc(libraryPathKey(path))}"><span class="library-add-mark" aria-hidden="true">＋</span><span class="library-add-copy"><strong>${title}</strong><small>${description}</small></span><span class="library-add-chevron" aria-hidden="true">›</span></button>`,addSetMark=(path,title,description)=>`<button type="button" class="library-add-row" data-library-add-set="${esc(libraryPathKey(path))}"><span class="library-add-mark" aria-hidden="true">＋</span><span class="library-add-copy"><strong>${title}</strong><small>${description}</small></span><span class="library-add-chevron" aria-hidden="true">›</span></button>`;
 function nodes(level){return [...level.values()].map(node=>{const key=libraryPathKey(node.path),open=libraryExpanded.includes(key),active=key===libraryPathKey(libraryActivePath),noun=node.count===0?'наборов':node.count===1?'набор':node.count<5?'набора':'наборов',add=node.path.length===1?addMark(node.path,'Новый предмет','Добавить предмет в этот класс'):node.path.length===2?addMark(node.path,'Новая тема','Добавить тему в этот предмет'):'';return `<div class="library-node"><button type="button" class="library-folder-row ${active?'selected':''}" data-library-folder="${esc(key)}" aria-expanded="${open}" ${active?'aria-current="page"':''}><span class="library-folder-icon">${libraryNodeAvatar(node.path)}</span><span>${esc(node.label)}</span><small>${node.count} ${noun}</small><span class="library-folder-chevron" style="margin-left:auto">${chevron}</span></button>${open&&(node.children.size||add||node.path.length>=3)?`<div class="library-children is-open">${nodes(node.children)}${add}</div>`:''}</div>`;}).join('');}
 return roots.size?nodes(roots):MemoraStudio.emptyLibrary();
}function baseLibraryAvatarSvg(id){const icons={shelf:'<path d="M4 4h16v16H4zM4 9h16M4 14h16M8 4v5m4 0v5m-4 0v6m8-6v6"/>',leaf:'<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15Z"/><path d="M5 19c4-5 7-8 13-12M10 14l-.5-4m4 0 2-3"/>',dna:'<path d="M7 3c10 4 10 14 0 18M17 3C7 7 7 17 17 21M8 6h8m-9 4h10m-9 4h8m-9 4h10"/>',sigma:'<path d="M18.5 4H7l6 8-6 8h11.5M4.5 4v16"/>',cell:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M4 12h2m12 0h2M12 4v2m0 12v2"/>',star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',classroom:'<path d="M3 20h18M5 20V8l7-4 7 4v12M8 10h2m4 0h2m-8 4h2m4 0h2m-6 6v-4h4v4"/>'};return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]||''}</svg>`;}
function libraryAvatarSvg(id){const icons={scroll:'<path d="M7 4h12v15H7a3 3 0 0 1 0-6h12M7 4a3 3 0 0 0 0 6h12M10 8h5m-5 8h5"/>',crown:'<path d="m4 8 4 4 4-7 4 7 4-4-2 11H6L4 8Zm2 14h12"/>',shield:'<path d="M12 3 20 6v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Zm-3 9 2 2 4-5"/>',castle:'<path d="M4 21V8h4V4l4 3 4-3v4h4v13M2 21h20M8 12h2m4 0h2m-6 4h2m4 0h2m-7 5v-4h4v4"/>',market:'<path d="M4 10h16l-2-6H6l-2 6Zm1 0v10h14V10M8 20v-6h5v6M4 10c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0"/>',church:'<path d="M12 3v6m-3-3h6M5 21V10l7-4 7 4v11M9 21v-6h6v6M3 21h18"/>',book:'<path d="M4 5h7a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H4zM20 5h-3a3 3 0 0 0-3 3v12a3 3 0 0 1 3-3h3z"/>',scale:'<path d="M12 4v16m-7 0h14M5 7h14M7 7l-4 7h8L7 7Zm10 0-4 7h8l-4-7ZM9 4h6"/>',town:'<path d="M4 21V8h7v13m2 0V4h7v17M2 21h20M6 11h3m-3 4h3m6-7h4m-4 4h4m-4 4h4"/>',plow:'<path d="M5 5h9l5 5-7 2-3-4m3 4-5 7m5-7 8 5m-15 2h11m3-8 2-3"/>',coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M14 9c-1-1-4-1-4 1 0 3 5 1 5 4 0 2-3 3-5 1m2-8v10"/>'};return icons[id]?'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>':baseLibraryAvatarSvg(id);} function libraryNodeAvatar(path){const key=libraryPathKey(path),published=Object.values(state.structureSubscriptions||{}).map(subscription=>subscription.avatars?.[key]).find(Boolean),id=state.libraryAvatars?.[key]||published;return id&&libraryAvatarIds.includes(id)&&id!=='auto'?libraryAvatarSvg(id):libraryAvatarMarkup(path);}
function addLibraryBranch(parentPath){pendingLibraryDelete='';pendingLibraryDeleteAt=0;if(parentPath.length>=4)return;const base=parentPath.length===1?'Новый предмет':parentPath.length===2?'Новая тема':'Новая подтема',existing=new Set();for(const path of [...(state.libraryFolders||[]),...state.sets.map(libraryPathForSet)])if(parentPath.every((part,index)=>path[index]===part)&&path.length>parentPath.length)existing.add(path[parentPath.length].toLocaleLowerCase('ru'));let label=base,n=2;while(existing.has(label.toLocaleLowerCase('ru')))label=`${base} ${n++}`;const next=[...parentPath,label];state.deletedLibraryFolders=(state.deletedLibraryFolders||[]).filter(path=>libraryPathKey(path)!==libraryPathKey(next));state.libraryFolders=sanitizeLibraryFolders([...(state.libraryFolders||[]),next]);libraryActivePath=[];libraryExpanded=[];openLibraryPath(next);if(next.length===4){libraryActivePath=next;saveLibraryState();}save();renderLibrary();toast(`${base.slice(0,1).toLocaleUpperCase('ru')+base.slice(1)} добавлен${parentPath.length===3?'а':''}.`);}

function positionFolderEditAvatarMenu(picker){const menu=picker?.querySelector('.folder-edit-avatar-menu');if(!menu)return;if(!picker.open){if(menu.matches(':popover-open'))menu.hidePopover();return;}const rect=picker.getBoundingClientRect(),gutter=12,width=Math.min(440,window.innerWidth-gutter*2),left=Math.max(gutter,Math.min(rect.right-width,window.innerWidth-width-gutter));menu.style.width=`${width}px`;menu.style.gridTemplateColumns='repeat(8,minmax(0,1fr))';if(!menu.matches(':popover-open'))menu.showPopover();const height=menu.getBoundingClientRect().height,below=rect.bottom+6,top=below+height<=window.innerHeight-gutter?below:Math.max(gutter,rect.top-height-6);menu.style.left=`${left}px`;menu.style.top=`${top}px`;}
function editLibraryFolder(path) {
 const key=libraryPathKey(path);
 const label=path.at(-1);
 const current=state.libraryAvatars?.[key]||'auto';
 $('#modalContent').innerHTML=`<form id="editLibraryFolder"><h2>Редактировать раздел</h2>
 <div class="folder-edit-fields"><label class="field">Название<input name="label" required maxlength="150" value="${esc(label)}"></label><details class="taxonomy-avatar-picker folder-edit-avatar"><summary><span class="taxonomy-avatar-preview">${current==='auto'?libraryAvatarMarkup(path):libraryAvatarSvg(current)}</span><span>Значок</span></summary><div class="taxonomy-avatar-menu folder-edit-avatar-menu" popover="manual" role="group" aria-label="Значок">${taxonomyAvatarNames.map(([id,name])=>`<button type="button" class="taxonomy-avatar-option ${id===current?'selected':''}" data-folder-avatar="${id}" aria-pressed="${id===current}">${id==='auto'?libraryAvatarMarkup(path):libraryAvatarSvg(id)}<small>${name}</small></button>`).join('')}</div></details></div>
 <div class="toolbar"><button type="button" class="button" id="cancelFolderEdit">Отмена</button><button class="button primary">Сохранить</button></div></form>`;
 const form=$('#editLibraryFolder'),avatarPicker=form.querySelector('.folder-edit-avatar'),avatarMenu=form.querySelector('.folder-edit-avatar-menu');avatarPicker.addEventListener('toggle',()=>positionFolderEditAvatarMenu(avatarPicker));avatarMenu.addEventListener('toggle',()=>{if(!avatarMenu.matches(':popover-open'))avatarPicker.open=false;});window.addEventListener('resize',()=>positionFolderEditAvatarMenu(avatarPicker),{once:true});
 let avatar=current;
 form.querySelectorAll('[data-folder-avatar]').forEach(button=>button.onclick=()=>{
  avatar=button.dataset.folderAvatar;
  form.querySelectorAll('[data-folder-avatar]').forEach(option=>{
   const selected=option===button;
   option.classList.toggle('selected',selected);
   option.setAttribute('aria-pressed',selected);
  });
  avatarPicker.querySelector('.taxonomy-avatar-preview').innerHTML=avatar==='auto'?libraryAvatarMarkup(path):libraryAvatarSvg(avatar);avatarPicker.open=false;if(avatarMenu.matches(':popover-open'))avatarMenu.hidePopover();
 });
 $('#cancelFolderEdit').onclick=()=>$('#modal').close();
 form.onsubmit=event=>{
  event.preventDefault();
  const name=form.elements.label.value.trim();
  if(!name){form.elements.label.focus();return;}
  const next=[...path.slice(0,-1),name];
  const nextKey=libraryPathKey(next);
  const contains=(prefix,item)=>prefix.every((part,index)=>item[index]===part);
  const folders=[...state.libraryFolders,...state.sets.map(libraryPathForSet),...Object.values(state.structureSubscriptions||{}).flatMap(item=>item.folderPaths||[])];
  if(nextKey!==key&&folders.some(item=>contains(next,item))){toast('Раздел с таким названием уже есть');return;}
  const move=item=>contains(path,item)?[...next,...item.slice(path.length)]:item;
  if(nextKey!==key){
   for(const set of state.sets){
    const original=libraryPathForSet(set);
    if(contains(path,original))set.libraryPath=move(original);
   }
   const removed=folders.filter(item=>contains(path,item));
   state.libraryFolders=sanitizeLibraryFolders([...state.libraryFolders.map(move),...removed.map(move)]);
   state.deletedLibraryFolders=sanitizeLibraryFolders([...state.deletedLibraryFolders,...removed]).filter(item=>!contains(next,item));
   state.libraryAvatars=Object.fromEntries(Object.entries(state.libraryAvatars).map(([id,value])=>[libraryPathKey(move(JSON.parse(id))),value]));
   libraryExpanded=libraryExpanded.map(id=>libraryPathKey(move(JSON.parse(id))));
   libraryActivePath=move(libraryActivePath);
  }
  state.libraryAvatars[nextKey]=avatar;
  saveLibraryState();
  if(!save())return;
  $('#modal').close();
  renderLibrary();
 };
 $('#modal').showModal();
}
function renderLibrary(){
 ensureCollectionPreferences();ensureLibraryState();
 const openSections=libraryExpanded.map(key=>{try{return JSON.parse(key);}catch{return null;}}).filter(path=>path&&path.length>=3);
  main.innerHTML=`<div class="page-top"><div><h1>Мои наборы</h1><p>${state.sets.length?'Выбери папку или найди набор по названию.':'Создай свой набор или попробуй готовые карточки.'}</p></div><div class="toolbar library-header-actions"><button class="button primary small" id="sessionBuilder">Собрать занятие</button><button class="button small" id="taxonomyBuilder">Структура</button><button class="button small" id="importBtn">Импорт набора</button></div></div>${libraryTabs()}<section class="library-browser" aria-label="Папки учебных наборов"><div class="library-tree">${libraryTreeMarkup()}</div></section>`;
  MemoraStudio.library();
  main.querySelectorAll('[data-library-folder]').forEach(button=>{if(button.closest('.library-delete-button'))return;const key=button.dataset.libraryFolder,path=JSON.parse(key),label=path.at(-1),node=button.closest('.library-node'),line=document.createElement('div'),trash=document.createElement('button');line.className='library-row-actions';button.parentNode.insertBefore(line,button);line.append(button);trash.type='button';trash.className='library-delete-button';trash.dataset.libraryDelete=key;trash.setAttribute('aria-label',`Удалить раздел ${label}`);trash.title='Удалить раздел';trash.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';button.after(trash);const pencil=document.createElement('button');pencil.type='button';pencil.className='library-delete-button library-edit-button';pencil.setAttribute('aria-label',`Редактировать раздел ${label}`);pencil.title='Редактировать раздел';pencil.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/></svg>';pencil.onclick=()=>editLibraryFolder(path);trash.before(pencil);if(pendingLibraryDelete===key){trash.classList.add('is-pending');const panel=document.createElement('div');panel.className='library-delete-confirm';panel.setAttribute('role','group');panel.innerHTML=`<div><strong>Удалить «${esc(label)}»?</strong><small>${path.length===4?`Наборы переместятся прямо в тему «${esc(path[2])}», карточки и прогресс сохранятся.`:`Наборы и прогресс сохранятся в ближайшем разделе.`} Нажми красную корзину ещё раз, чтобы подтвердить.</small></div><div class="library-delete-actions"><button type="button" data-delete-cancel>Отмена</button></div>`;line.after(panel);}});openSections.forEach(path=>{const key=libraryPathKey(path),folder=[...main.querySelectorAll('[data-library-folder]')].find(button=>button.dataset.libraryFolder===key),leafNode=folder?.closest('.library-node');if(!leafNode)return;const content=document.createElement('section'),grid=document.createElement('div');content.className='library-leaf-content';content.innerHTML=`<div class="library-path" aria-label="Путь в структуре">${path.map((part,index)=>`<span ${index===path.length-1?'aria-current="page"':''}>${esc(part)}</span>${index<path.length-1?'<span aria-hidden="true">/</span>':''}`).join('')}</div><div class="library-leaf-heading"><div><h2>${esc(path.at(-1))}</h2><p>${path.length===3?'Наборы карточек в этой теме':'Наборы карточек в этой подтеме'}</p></div></div>${key===libraryPathKey(libraryActivePath)&&selectedSetIds.length>1?`<div class="toolbar library-selection-actions"><button class="button primary small" data-library-combine>Объединить ${selectedSetIds.length} темы</button>${selectedSetIds.length===3?`<button class="button small" data-library-outline>Создать оглавление</button>`:''}</div>`:''}`;grid.className='set-grid library-set-grid';content.append(grid);leafNode.append(content);renderSets(grid,path);const actions=document.createElement('div');actions.className='library-postsets-actions';actions.innerHTML=path.length===3?libraryAddActionMarkup(path,'Новая подтема','Добавить подтему в эту тему')+libraryAddActionMarkup(path,'Наборы прямо в тему','Создать набор без подтемы','set'):libraryAddActionMarkup(path,'Новый набор карточек','Добавить наборы в эту подтему','set');content.append(actions);});$('#importBtn').onclick=()=>$('#importFile').click();$('#taxonomyBuilder').onclick=openTaxonomyBuilder;$('#sessionBuilder').onclick=openSessionBuilder;
   $$('[data-library-folder]').forEach(button=>button.onclick=()=>{const path=JSON.parse(button.dataset.libraryFolder),key=libraryPathKey(path),open=libraryExpanded.includes(key),within=(candidate,parent)=>parent.every((part,index)=>candidate[index]===part);if(open){libraryExpanded=libraryExpanded.filter(item=>{const saved=JSON.parse(item);return !within(saved,path);});if(within(libraryActivePath,path)){libraryActivePath=libraryExpanded.map(item=>JSON.parse(item)).reverse().find(item=>state.sets.some(set=>libraryPathKey(libraryPathForSet(set))===libraryPathKey(item)))||[];}}else{libraryExpanded.push(key);if(path.length>=3){libraryActivePath=path;filter='Все предметы';search='';}}saveLibraryState();renderLibrary();$$('[data-library-folder]').find(item=>item.dataset.libraryFolder===key)?.focus({preventScroll:true});});
 main.querySelectorAll('[data-library-combine]').forEach(button=>button.onclick=chooseCombinedMode);main.querySelectorAll('[data-library-outline]').forEach(button=>button.onclick=createOutline);
}let taxonomyDraft=null;
$('#modal').addEventListener('close',()=>{
 if(!$('#modal').open&&taxonomyDraft){
   taxonomyDraft=null;$('#modal').classList.remove('taxonomy-dialog');$('#modal').removeAttribute('aria-labelledby');
 }
});
$('#modal').addEventListener('cancel',e=>{
 if(!taxonomyDraft||!$('#modal').classList.contains('taxonomy-dialog'))return;
 e.preventDefault();
 const picker=$('[data-avatar-picker][open]');
 if(picker)picker.open=false;else if($('#mapToggle[aria-expanded=true]'))$('#mapToggle').click();else closeTaxonomy();
});
$('#modal').addEventListener('click',e=>{
 if(taxonomyDraft&&!e.target.closest('[data-avatar-picker]'))$$('[data-avatar-picker][open]').forEach(p=>p.open=false);
});
const taxonomyAvatarNames=[['auto','Авто'],['shelf','Полка'],['leaf','Лист'],['dna','ДНК'],['sigma','Математика'],['cell','Клетка'],['star','Звезда'],['classroom','Школа'],['scroll','Свиток'],['crown','Корона'],['shield','Щит'],['castle','Замок'],['coin','Монета'],['book','Летопись'],['scale','Весы']];
function taxonomyBlankSubject(name=''){return{name,avatar:'auto',themes:[taxonomyBlankTheme()]};}
function taxonomyBlankTheme(name=''){return{name,avatar:'auto',subtopics:[{name:'',setIds:[]}]};}
function taxonomyAvatarPath(level,subjectIndex,themeIndex){if(level==='class')return[taxonomyDraft.className.trim()||'Класс'];const subject=taxonomyDraft.subjects[Number(subjectIndex)];if(!subject)return[];if(level==='subject')return[taxonomyDraft.className.trim()||'Класс',subject.name.trim()||'Предмет'];const theme=subject.themes[Number(themeIndex)];return theme?[taxonomyDraft.className.trim()||'Класс',subject.name.trim()||'Предмет',theme.name.trim()||'Тема']:[];}
function taxonomyAvatarPickerMarkup(level,path,current,subjectIndex='',themeIndex=''){return `<details class="taxonomy-avatar-picker" data-avatar-picker data-avatar-level="${level}" data-subject-index="${subjectIndex}" data-theme-index="${themeIndex}" data-avatar-value="${current||'auto'}"><summary><span class="taxonomy-avatar-preview">${current&&current!=='auto'?libraryAvatarSvg(current):libraryAvatarMarkup(path)}</span><span>Аватар</span><i class="library-folder-chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></i></summary><div class="taxonomy-avatar-menu" popover="manual">${taxonomyAvatarNames.map(([id,label])=>`<button type="button" class="taxonomy-avatar-option ${id===(current||'auto')?'selected':''}" data-avatar-choice="${id}" aria-pressed="${id===(current||'auto')}" aria-label="${label}" title="${label}">${id==='auto'?libraryAvatarMarkup(path):libraryAvatarSvg(id)}<small>${label}</small></button>`).join('')}</div></details>`;}
function positionTaxonomyAvatarMenu(picker){const menu=picker?.querySelector('.taxonomy-avatar-menu');if(!menu)return;const supportsPopover=typeof menu.showPopover==='function'&&typeof menu.hidePopover==='function';if(!picker.open){if(supportsPopover&&menu.matches(':popover-open'))menu.hidePopover();menu.classList.remove('is-floating');return;}const rect=picker.getBoundingClientRect(),gutter=8,viewportWidth=document.documentElement.clientWidth,availableRight=viewportWidth-rect.left-gutter;let width=Math.min(254,availableRight),left=rect.left;if(width<132){width=Math.min(254,viewportWidth-gutter*2);left=Math.max(gutter,viewportWidth-width-gutter);}width=Math.min(viewportWidth-gutter*2,Math.max(132,width));const columns=width>=205?4:width>=166?3:2;menu.style.left=`${left}px`;menu.style.top=`${Math.max(gutter,rect.bottom+6)}px`;menu.style.width=`${width}px`;menu.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;menu.classList.add('is-floating');if(supportsPopover&&!menu.matches(':popover-open'))menu.showPopover();const height=menu.getBoundingClientRect().height;menu.style.top=`${Math.max(gutter,Math.min(rect.bottom+6,window.innerHeight-height-gutter))}px`;}
function repositionOpenTaxonomyAvatarMenus(){document.querySelectorAll('[data-avatar-picker][open]').forEach(positionTaxonomyAvatarMenu);}
window.addEventListener('resize',repositionOpenTaxonomyAvatarMenus,{passive:true});document.addEventListener('scroll',repositionOpenTaxonomyAvatarMenus,true);
function taxonomyLeafRows(){const rows=[];taxonomyDraft.subjects.forEach((subject,si)=>subject.themes.forEach((theme,ti)=>theme.subtopics.forEach((subtopic,pi)=>rows.push({subject,theme,subtopic,si,ti,pi}))));return rows;}
function taxonomySelection(){
 const {subjects,si,ti,pi}=taxonomyDraft, subject=subjects[si],theme=subject.themes[ti];
 return {si,ti,pi,subject,theme,leaf:theme.subtopics[pi]};
}
function selectTaxonomyPath(si,ti,pi,focus){
 Object.assign(taxonomyDraft,{si,ti,pi});
 renderTaxonomyBuilder();
 const field=focus&&$(focus);
 if(field){field.focus();field.select()}
 else ($('#mapToggle').offsetWidth?$('#mapToggle'):$('.mapPath[aria-current="true"]'))?.focus({preventScroll:true});
}
function renderTaxonomyBuilder(){
 if(!taxonomyDraft)return;
 const d=taxonomyDraft,{si,ti,pi,subject,theme,leaf}=taxonomySelection(),icon=MemoraStudio.icon;
 const rows=taxonomyLeafRows(),assigned=new Map();
 for(const row of rows)for(const id of row.subtopic.setIds)assigned.set(id,row);
 const packs=state.sets.slice().sort((a,b)=>Number(assigned.get(b.id)?.subtopic===leaf)-Number(assigned.get(a.id)?.subtopic===leaf)||a.title.localeCompare(b.title,'ru'));
 const field=(title,num,entry,attrs,placeholder,avatar,action,count)=>{
   const [key,add,remove]=action||[];
   const id=['taxonomyClass','taxonomySubject'+si,'taxonomyTheme'+si+'-'+ti,'mapLeaf'][num];
   return `<div class="mapField">
     <div><label for="${id}">${title}</label>
      ${add?`<button type="button" class="mapAdd" ${key} aria-label="Добавить · ${add}">${icon('newSet')}Добавить</button>`:''}</div>
     <div class="mapInput">${avatar}
      <input id="${id}" ${attrs} data-map-field="${num}" value="${esc(entry)}" maxlength="150" placeholder="${placeholder}" ${num===3&&leaf.direct?'readonly':''}>
      ${count>1?`<button type="button" class="mapRemove" ${remove} aria-label="${['','Удалить предмет','Удалить тему','Удалить подтему'][num]}" title="${['','Удалить предмет','Удалить тему','Удалить подтему'][num]}">${icon('trash')}</button>`:''}
     </div></div>`;
 };
 const navButton=(depth,path,name,active,count='')=>`<button type="button" class="mapPath level${depth}" data-map-path="${path}" aria-current="${active}" title="${esc(name)}">
    ${depth===1?icon('library'):depth===2?icon('cards'):'<i></i>'}<span>${esc(name||['','Новый предмет','Новая тема','Новая подтема'][depth])}</span>${count!==''?`<small>${count}</small>`:''}</button>`;
 const outline=d.subjects.map((s,i)=>navButton(1,i,s.name,false,s.themes.length)+(i===si?s.themes.map((t,j)=>
    navButton(2,i+':'+j,t.name,false)+t.subtopics.map((l,k)=>navButton(3,i+':'+j+':'+k,l.name,j===ti&&k===pi,l.setIds.length)).join('')).join(''):'')).join('');
 const classes=[...new Set([...(state.libraryFolders||[]),...state.sets.map(libraryPathForSet)].map(path=>path[0]))].sort((a,b)=>a.localeCompare(b,'ru'));
 $('#modalContent').innerHTML=`<section class="mapEditor" aria-labelledby="mapTitle">
   <div class="mapTop"><div class="mapTitle">${icon('tree')}<h2 id="mapTitle">Структура наборов</h2></div>
     ${classes.length?`<label class="mapClass"><select aria-label="Открыть класс" id="mapClass"><option value="">＋ Новый класс</option>${classes.map(name=>`<option value="${esc(name)}" ${name===d.originalClass?'selected':''}>${esc(name)}</option>`).join('')}</select>${icon('down')}</label>`:''}
   </div>
   <div class="mapBody">
    <div class="mapSidebar"><button id="mapToggle" aria-expanded="false" aria-controls="mapNav">${icon('tree')} Выбрать раздел ${icon('down')}</button>
      <nav id="mapNav" aria-label="Разделы класса"><b>Разделы</b>${outline}</nav>
    </div>
    <div class="mapWork">
     <div class="mapFields">
      ${field('Класс',0,d.className,'','Например, 7 класс',taxonomyAvatarPickerMarkup('class',taxonomyAvatarPath('class'),d.classAvatar))}
      ${field('Предмет',1,subject.name,`data-subject-name="${si}"`,'Например, Биология',taxonomyAvatarPickerMarkup('subject',taxonomyAvatarPath('subject',si),subject.avatar,si),['id="taxonomyAddSubject"','Предмет',`data-remove-subject="${si}"`],d.subjects.length)}
      ${field('Тема',2,theme.name,`data-theme-name="${ti}" data-subject-index="${si}" data-theme-index="${ti}"`,'Например, Экология',taxonomyAvatarPickerMarkup('theme',taxonomyAvatarPath('theme',si,ti),theme.avatar,si,ti),[`data-add-theme="${si}"`,'Тема',`data-remove-theme="${si}:${ti}"`],subject.themes.length)}
      ${field('Подтема',3,leaf.name,`data-subtopic-name="${pi}" data-subject-index="${si}" data-theme-index="${ti}" data-subtopic-index="${pi}"`,'Например, Сообщества','',[`data-add-subtopic="${si}:${ti}"`,'Подтема',`data-remove-subtopic="${si}:${ti}:${pi}"`],theme.subtopics.length)}
     </div>
     <div class="mapPacksHead"><h3>${leaf.direct?'Наборы в теме':'Наборы в подтеме'} <span id="mapCount" aria-live="polite">${leaf.setIds.length}</span></h3>
     ${packs.length?`<label class="mapFind">${icon('search')}<input type="search" id="mapSearch" aria-label="Найти набор" placeholder="Поиск наборов"></label>`:''}</div>
     <div class="mapPacks">${packs.map(set=>{
       const owner=assigned.get(set.id),picked=owner?.subtopic===leaf;
       const place=owner&&!picked?[owner.subject.name,owner.theme.name,owner.subtopic.name].filter(Boolean).join(' / '):!owner&&libraryPathForSet(set)[0]!==d.originalClass?libraryPathForSet(set).join(' / '):'';
       return `<label class="mapPack">
        <input type="checkbox" data-taxonomy-set="${esc(set.id)}" ${picked?'checked':''}>
        <span class="mapPackArt">${libraryNodeAvatar(libraryPathForSet(set))}</span>
        <span><strong>${esc(set.title)}</strong><small>${esc(set.subject)} · ${set.cards.length} ${sessionCardNoun(set.cards.length)}${place?' · '+esc(place):''}</small></span>
        <i>${icon('check')}</i></label>`
     }).join('')}
     <p class="mapEmpty" ${packs.length?'hidden':''}>${packs.length?'Совпадений нет. Попробуй другое название.':'Добавь наборы в библиотеку, чтобы распределить их по разделам.'}</p></div>
    </div>
   </div>
   <div class="mapFoot"><div id="mapStatus" role="status">${packs.length?'Выбранный набор переместится сюда после сохранения.':'Сначала можно сохранить пустые разделы.'}</div>
    <button type="button" class="button" id="taxonomyCancel">Отмена</button>
    <button type="button" class="button primary" id="taxonomySave">Сохранить</button>
   </div>
 </section>`;
 const status=$('#mapStatus'),nav=$('#mapNav');
 const active=$('.mapPath[aria-current=true]');
 nav.scrollTop=active.offsetTop-nav.clientHeight/2;
 const note=(message,error=false)=>{status.textContent=message;status.classList.toggle('mapError',error)};
 const dirty=()=>{d.dirty=true;note('Изменения вступят в силу после сохранения.')};
 $('#mapToggle').onclick=e=>{
   e.currentTarget.setAttribute('aria-expanded',String(e.currentTarget.getAttribute('aria-expanded')!=='true'));
   nav.scrollTop=active.offsetTop-nav.clientHeight/2;
 };
 nav.onclick=e=>{
   const button=e.target.closest('[data-map-path]');
   if(!button)return;
   const [i,j=0,k=0]=button.dataset.mapPath.split(':').map(Number);
   selectTaxonomyPath(i,j,k);
 };
 if($('#mapClass'))$('#mapClass').onchange=e=>{
   if(d.dirty&&!confirm('Открыть другой класс? Несохранённые изменения пропадут.')){e.target.value=d.originalClass;return}
   openTaxonomyBuilder(e.target.value);
 };
 $$('[data-map-field]').forEach((input,n)=>{
   input.oninput=()=>{
     dirty();input.removeAttribute('aria-invalid');
     if(n===0)d.className=input.value;
     else{
       [subject,theme,leaf][n-1].name=input.value;
       const button=$(`[data-map-path="${[si,ti,pi].slice(0,n).join(':')}"]`);
       $('span',button).textContent=input.value.trim()||'Без названия';
       button.title=input.value;
     }
     const picker=$('[data-avatar-picker]',input.parentNode);
     if(picker?.dataset.avatarValue==='auto')$('.taxonomy-avatar-preview',picker).innerHTML=libraryAvatarMarkup(taxonomyAvatarPath(picker.dataset.avatarLevel,si,ti));
   }
 });
 $$('[data-avatar-picker]').forEach((picker,n)=>{
   $('summary',picker).setAttribute('aria-label','Выбрать значок · '+['Класс','Предмет','Тема'][n]);
   picker.ontoggle=()=>{
     if(picker.open)$$('[data-avatar-picker][open]').forEach(other=>{if(picker!==other)other.open=false});
     positionTaxonomyAvatarMenu(picker);
   };
   picker.onclick=e=>{
     const option=e.target.closest('[data-avatar-choice]');
     if(!option)return;
     const id=option.dataset.avatarChoice;
     if(!n)d.classAvatar=id;
     else (n===1?subject:theme).avatar=id;
     picker.dataset.avatarValue=id;
     $('.taxonomy-avatar-preview',picker).innerHTML=id==='auto'?libraryAvatarMarkup(taxonomyAvatarPath(picker.dataset.avatarLevel,si,ti)):libraryAvatarSvg(id);
     $$('[data-avatar-choice]',picker).forEach(item=>{item.classList.toggle('selected',item===option);item.setAttribute('aria-pressed',String(item===option))});
     picker.open=false;$('summary',picker).focus();dirty();
   };
 });
 if($('#mapSearch'))$('#mapSearch').oninput=e=>{
   const query=e.target.value.trim().toLocaleLowerCase('ru');
   const options=$$('.mapPack');
   options.forEach(item=>item.hidden=!item.textContent.toLocaleLowerCase('ru').includes(query));
   $('.mapEmpty').hidden=options.some(item=>!item.hidden);
 };
 $('.mapPacks').onchange=e=>{
   const box=e.target,id=box.dataset.taxonomySet;
   const source=rows.find(row=>row.subtopic.setIds.includes(id))?.subtopic;
   if(source)source.setIds=source.setIds.filter(x=>x!==id);
   const previous=rows.find(row=>row.subtopic===d.previousSections.get(id));
   if(box.checked){
     d.previousSections.set(id,source);
     leaf.setIds.push(id);
   }else{
     if(previous&&previous.subtopic!==leaf)previous.subtopic.setIds.push(id);
     d.previousSections.delete(id);
   }
   $('#mapCount').textContent=leaf.setIds.length;
   rows.filter(r=>r.si===si).forEach(r=>$(`[data-map-path="${si}:${r.ti}:${r.pi}"] small`).textContent=r.subtopic.setIds.length);
   const item=box.closest('.mapPack'),set=packs.find(s=>s.id===id);
   const restored=!box.checked&&previous&&previous.subtopic!==leaf;
   const path=restored?[previous.subject.name,previous.theme.name,previous.subtopic.name].filter(Boolean).join(' / '):'';
   $('small',item).textContent=set.subject+' · '+set.cards.length+' '+sessionCardNoun(set.cards.length)+(path?' · '+path:'');
   dirty();
   if(box.checked)note('Набор будет перемещён в выбранный раздел.');
   else if(restored)note('Перенос отменён. Набор вернулся в прежний раздел.');
   else note(libraryPathForSet(set)[0]===d.originalClass?'Без выбора набор попадёт в первый раздел класса.':'Набор останется в исходном классе.');
 };
 $('#taxonomyAddSubject').onclick=()=>{dirty();d.subjects.push(taxonomyBlankSubject());selectTaxonomyPath(d.subjects.length-1,0,0,'[data-subject-name]')};
 $('[data-add-theme]').onclick=()=>{dirty();subject.themes.push(taxonomyBlankTheme());selectTaxonomyPath(si,subject.themes.length-1,0,'[data-theme-name]')};
 $('[data-add-subtopic]').onclick=()=>{dirty();theme.subtopics.push({name:'',setIds:[]});selectTaxonomyPath(si,ti,theme.subtopics.length-1,'[data-subtopic-name]')};
 $$('.mapRemove').forEach(button=>button.onclick=()=>{
   const level=button.hasAttribute('data-remove-subject')?1:button.hasAttribute('data-remove-theme')?2:3;
   const list=[d.subjects,subject.themes,theme.subtopics][level-1],at=[si,ti,pi][level-1];
   if(list.length<2)return;
   const ids=rows.filter(r=>r.si===si&&(level===1||r.ti===ti)&&(level<3||r.pi===pi)).flatMap(r=>r.subtopic.setIds);
   if(!confirm(`Удалить раздел «${list[at].name||'Без названия'}»?${ids.length?' Наборы перейдут в соседний раздел.':''} Изменения можно отменить до сохранения.`))return;
   dirty();list.splice(at,1);
   const next=Math.min(at,list.length-1);
   d.si=level===1?next:si;d.ti=level===1?0:level===2?next:ti;d.pi=level===3?next:0;
   taxonomySelection().leaf.setIds.push(...ids);renderTaxonomyBuilder();
   $('#mapStatus').textContent=ids.length?'Наборы перенесены в этот раздел. Карточки и прогресс сохранены.':'Раздел убран из структуры.';
 });
 $('#taxonomyCancel').onclick=closeTaxonomy;
 $('#taxonomySave').onclick=saveTaxonomyStructure;
}
function closeTaxonomy(){
 if(!taxonomyDraft?.dirty||confirm('Закрыть редактор и отменить изменения структуры?'))$('#modal').close();
}
function openTaxonomyBuilder(chosen){
 pendingLibraryDelete='';pendingLibraryDeleteAt=0;ensureLibraryState();
 let path=libraryActivePath;
 if(!path.length&&libraryExpanded.length)try{path=JSON.parse(libraryExpanded.at(-1))}catch{}
 const className=typeof chosen==='string'?chosen:path[0]||state.libraryFolders[0]?.[0]||(state.sets.length?libraryPathForSet(state.sets[0])[0]:'');
 const avatar=path=>state.libraryAvatars?.[libraryPathKey(path)]||'auto';
 const byPath=new Map(),subjectMap=new Map();
 for(const set of state.sets){
   const key=libraryPathKey(libraryPathForSet(set));
   if(!byPath.has(key))byPath.set(key,[]);
   byPath.get(key).push(set.id);
 }
 for(const p of [...state.libraryFolders,...state.sets.map(libraryPathForSet)]){
   if(!className||p[0]!==className||p.length<2)continue;
   if(!subjectMap.has(p[1]))subjectMap.set(p[1],{name:p[1],avatar:avatar(p.slice(0,2)),themes:new Map()});
   if(p.length<3)continue;
   const subject=subjectMap.get(p[1]);
   if(!subject.themes.has(p[2]))subject.themes.set(p[2],{name:p[2],avatar:avatar(p.slice(0,3)),subtopics:new Map()});
   const theme=subject.themes.get(p[2]),setIds=byPath.get(libraryPathKey(p))||[];
   if(p.length===4||setIds.length)theme.subtopics.set(p[3],{name:p[3]||'В самой теме',direct:p.length===3,setIds});
 }
 const subjects=[...subjectMap.values()];
 if(!subjects.length)subjects.push(taxonomyBlankSubject());
 else for(const s of subjects){
   s.themes=[...s.themes.values()];
   if(!s.themes.length)s.themes.push(taxonomyBlankTheme());
   else for(const t of s.themes){
     t.subtopics=[...t.subtopics.values()];
     if(!t.subtopics.length)t.subtopics.push({name:'',setIds:[]});
   }
 }
 const si=Math.max(0,subjects.findIndex(s=>s.name===path[1]));
 const ti=Math.max(0,subjects[si].themes.findIndex(t=>t.name===path[2]));
 const pi=Math.max(0,subjects[si].themes[ti].subtopics.findIndex(l=>l.direct?!path[3]:l.name===path[3]));
 taxonomyDraft={className,classAvatar:avatar([className]),originalClass:className,subjects,si,ti,pi,previousSections:new Map()};
 const modal=$('#modal');
 modal.classList.add('taxonomy-dialog');modal.setAttribute('aria-labelledby','mapTitle');
 renderTaxonomyBuilder();
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 const nav=$('#mapNav');nav.scrollTop=$('.mapPath[aria-current=true]').offsetTop-nav.clientHeight/2;
}
function saveTaxonomyStructure(){
 pendingLibraryDelete='';pendingLibraryDeleteAt=0;
 const d=taxonomyDraft,subjects=d.subjects,className=d.className.trim(),oldClass=d.originalClass;
 const fail=(msg,level,si=d.si,ti=d.ti,pi=d.pi)=>{
   selectTaxonomyPath(si,ti,pi,`[data-map-field="${level}"]`);
   const input=$(`[data-map-field="${level}"]`);
   input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','mapStatus');
   $('#mapStatus').textContent=msg;$('#mapStatus').classList.add('mapError');
 };
 if(!className)return fail('Укажи название класса.',0);
 const allPaths=[...state.libraryFolders,...state.sets.map(libraryPathForSet)];
 if(className!==oldClass&&allPaths.some(path=>path[0].toLocaleLowerCase('ru')===className.toLocaleLowerCase('ru')&&path[0]!==oldClass))
   return fail('Такой класс уже есть. Выбери его вверху.',0);
 const check=(items,level,si,ti)=>{
   const names=new Set();
   for(const [index,item] of items.entries()){
     if(item.direct)continue;
     item.name=item.name.trim();
     const key=item.name.toLocaleLowerCase('ru');
     if(!key||names.has(key)){
       fail(!key?'Заполни название раздела.':'На этом уровне уже есть такое название.',level,si??index,ti??(level===2?index:0),level===3?index:0);
       return false;
     }
     names.add(key);
   }
   return true;
 };
 if(!check(subjects,1))return;
 for(const [si,subject] of subjects.entries()){
   if(!check(subject.themes,2,si))return;
   for(const [ti,theme] of subject.themes.entries())if(!check(theme.subtopics,3,si,ti))return;
 }
 const assigned=new Map(),newFolders=[[className]],avatars={...state.libraryAvatars};
 for(const key of Object.keys(avatars)){
   try{if([className,oldClass].includes(JSON.parse(key)[0]))delete avatars[key]}catch{delete avatars[key]}
 }
 if(d.classAvatar!=='auto')avatars[libraryPathKey([className])]=d.classAvatar;
 let firstPath,selectedPath;
 for(const row of taxonomyLeafRows()){
   const subPath=[className,row.subject.name],themePath=[...subPath,row.theme.name];
   const leafPath=row.subtopic.direct?themePath:[...themePath,row.subtopic.name];
   firstPath??=leafPath;
   if(row.si===d.si&&row.ti===d.ti&&row.pi===d.pi)selectedPath=leafPath;
   if(row.subject.avatar!=='auto')avatars[libraryPathKey(subPath)]=row.subject.avatar;
   if(row.theme.avatar!=='auto')avatars[libraryPathKey(themePath)]=row.theme.avatar;
   newFolders.push(subPath,themePath,leafPath);
   for(const id of row.subtopic.setIds)assigned.set(id,leafPath);
 }
 const nextPaths=sanitizeLibraryFolders(newFolders),nextKeys=new Set(nextPaths.map(libraryPathKey));
 const removed=state.libraryFolders.filter(path=>path[0]===oldClass&&!nextKeys.has(libraryPathKey(path)));
 const before=state;
 state={...state,sets:state.sets.map(set=>{
   const next=assigned.get(set.id)||(oldClass&&libraryPathForSet(set)[0]===oldClass?firstPath:null);
   return next?{...set,libraryPath:[...next]}:set;
 }),libraryFolders:sanitizeLibraryFolders([...state.libraryFolders.filter(path=>path[0]!==oldClass),...nextPaths]),
 deletedLibraryFolders:sanitizeLibraryFolders([...(state.deletedLibraryFolders||[]),...removed]).filter(path=>!nextKeys.has(libraryPathKey(path))),
 libraryAvatars:sanitizeLibraryAvatars(avatars)};
 if(!save()){
   state=before;$('#mapStatus').textContent='Не удалось сохранить структуру. Проверь свободное место в браузере.';$('#mapStatus').classList.add('mapError');return;
 }
 libraryExpanded=[];openLibraryPath(selectedPath||firstPath);
 $('#modal').close();selectedSetIds=[];filter='Все предметы';search='';
 renderLibrary();toast('Структура сохранена');
}
function deleteLibraryBranch(path){const contains=item=>path.every((part,index)=>item[index]===part),all=[...(state.libraryFolders||[]),...state.sets.map(libraryPathForSet)],removed=sanitizeLibraryFolders(all.filter(item=>contains(item))),siblings=[...new Map(all.filter(item=>item.length===4&&!contains(item)&&path.slice(0,-1).every((part,index)=>item[index]===part)).map(item=>[libraryPathKey(item),item])).values()],others=[...new Map(all.filter(item=>item.length===4&&!contains(item)).map(item=>[libraryPathKey(item),item])).values()],target=path.length===4?[...path.slice(0,3)]:siblings[0]||others[0]||['Моя коллекция',String(path[1]||'Другие предметы'),'Общие материалы','Без раздела'];for(const set of state.sets)if(contains(libraryPathForSet(set)))set.libraryPath=[...target];state.libraryFolders=sanitizeLibraryFolders((state.libraryFolders||[]).filter(item=>!contains(item)));state.deletedLibraryFolders=sanitizeLibraryFolders([...(state.deletedLibraryFolders||[]),...removed]);const avatars={...state.libraryAvatars};for(const key of Object.keys(avatars)){try{if(contains(JSON.parse(key)))delete avatars[key]}catch{delete avatars[key]}}state.libraryAvatars=sanitizeLibraryAvatars(avatars);libraryActivePath=[];libraryExpanded=libraryExpanded.filter(item=>{try{return !contains(JSON.parse(item))}catch{return false}});pendingLibraryDelete='';pendingLibraryDeleteAt=0;openLibraryPath(target);save();renderLibrary();toast(`Раздел удалён. Наборы и прогресс сохранены в «${target.at(-1)}».`)}
const main=$('#main');main.addEventListener('click',event=>{const cancel=event.target.closest('[data-delete-cancel]');if(cancel){event.preventDefault();event.stopPropagation();pendingLibraryDelete='';pendingLibraryDeleteAt=0;renderLibrary();return;}const commit=event.target.closest('[data-delete-confirm]');if(commit){event.preventDefault();event.stopPropagation();deleteLibraryBranch(JSON.parse(commit.dataset.deleteConfirm));return;}const remove=event.target.closest('[data-library-delete]');if(remove){event.preventDefault();event.stopPropagation();const key=remove.dataset.libraryDelete,now=Date.now(),prompt=remove.closest('.library-node')?.querySelector(':scope > .library-delete-confirm');if(pendingLibraryDelete===key&&prompt&&now-pendingLibraryDeleteAt>=600&&now-pendingLibraryDeleteAt<=10000){deleteLibraryBranch(JSON.parse(key));return;}if(pendingLibraryDelete!==key||!prompt||now-pendingLibraryDeleteAt>10000){pendingLibraryDelete=key;pendingLibraryDeleteAt=now;renderLibrary();}return;}const add=event.target.closest('[data-library-add]');if(add){event.preventDefault();event.stopPropagation();const path=JSON.parse(add.dataset.libraryAdd);if(path.length===4)openBuilder();else addLibraryBranch(path);return;}const addSet=event.target.closest('[data-library-add-set]');if(addSet){event.preventDefault();event.stopPropagation();libraryActivePath=JSON.parse(addSet.dataset.libraryAddSet);openLibraryPath(libraryActivePath);saveLibraryState();openBuilder();return;}});
const mobileNavToggle=$('#mobileNavToggle');
function setMobileNav(open){
 $('#moreNav').hidden=!open;
 mobileNavToggle.setAttribute('aria-expanded',String(open));
}
mobileNavToggle.onclick=()=>setMobileNav($('#moreNav').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mobileNavToggle,#moreNav'))setMobileNav(false);});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(!$('#moreNav').hidden){setMobileNav(false);mobileNavToggle.focus();}
 if(!$('#accountMenu').classList.contains('hidden')){$('#accountButton').click();$('#accountButton').focus();}
});
function accountStateKey(username){return 'memora-account-v1-'+encodeURIComponent(username.toLocaleLowerCase('ru'));}
function retireBetaCollection(source){const result=structuredClone(source||freshAccountState());result.structureSubscriptions=result.structureSubscriptions&&typeof result.structureSubscriptions==='object'?result.structureSubscriptions:{};result.deletedStructureSubscriptionIds=Array.isArray(result.deletedStructureSubscriptionIds)?result.deletedStructureSubscriptionIds:[];result.deletedSetIds=[...new Set([...(Array.isArray(result.deletedSetIds)?result.deletedSetIds:[]),...retiredBetaSetIds])];result.sets=(result.sets||[]).filter(set=>!retiredBetaSetIds.includes(set.id));result.progress||={};for(const id of retiredBetaSetIds)delete result.progress[id];result.recentActivity=(result.recentActivity||[]).filter(entry=>!retiredBetaSetIds.includes(entry.setId));result.groups=(result.groups||[]).map(group=>({...group,setIds:(group.setIds||[]).filter(id=>!retiredBetaSetIds.includes(id))})).filter(group=>group.setIds.length);return result;}
function mergeAccountStates(localState,remoteState){
 if(!localState)return retireBetaCollection(remoteState||freshAccountState());
 if(!remoteState)return retireBetaCollection(localState);
 const local=structuredClone(localState),remote=structuredClone(remoteState),remoteSets=new Map((remote.sets||[]).map(s=>[s.id,s]));
 const deletedSetIds=[...new Set([...(Array.isArray(remote.deletedSetIds)?remote.deletedSetIds:[]),...(Array.isArray(local.deletedSetIds)?local.deletedSetIds:[]),...retiredBetaSetIds].filter(id=>typeof id==='string'&&id.length<=150))],deletedSetIdSet=new Set(deletedSetIds);
 const mergedSets=(local.sets||[]).map(localSet=>{const remoteSet=remoteSets.get(localSet.id);if(!remoteSet)return localSet;remoteSets.delete(localSet.id);if(localSet.sourceStructureId&&localSet.sourceStructureId===remoteSet.sourceStructureId&&Number(localSet.sourceStructureRevision)!==Number(remoteSet.sourceStructureRevision))return Number(localSet.sourceStructureRevision)>Number(remoteSet.sourceStructureRevision)?localSet:remoteSet;const cards=new Map((remoteSet.cards||[]).map(c=>[c.id,c]));for(const card of localSet.cards||[])cards.set(card.id,{...cards.get(card.id),...card});return {...remoteSet,...localSet,settings:{...remoteSet.settings,...localSet.settings},cards:[...cards.values()]};});
 mergedSets.push(...remoteSets.values());
 const progress={};for(const source of [remote.progress||{},local.progress||{}])for(const [setId,items] of Object.entries(source)){progress[setId]||={};for(const [cardId,value] of Object.entries(items||{}))progress[setId][cardId]=Math.max(progress[setId][cardId]||0,Number(value)||0);}
 const groupKey=g=>g.id||`${g.title||''}:${(g.setIds||[]).slice().sort().join(',')}`,groups=new Map();for(const g of [...(remote.groups||[]),...(local.groups||[])])groups.set(groupKey(g),g);
 const recentByKey=new Map();for(const entry of [...(remote.recentActivity||[]),...(local.recentActivity||[])]){if(!entry||typeof entry.setId!=='string'||!Number.isFinite(Number(entry.at)))continue;recentByKey.set(`${entry.setId}:${entry.mode}:${entry.at}`,{setId:entry.setId,mode:['cards','learn','test'].includes(entry.mode)?entry.mode:'cards',at:Number(entry.at)});}
 const recentActivity=[...recentByKey.values()].filter(entry=>!deletedSetIdSet.has(entry.setId)).sort((a,b)=>a.at-b.at).slice(-200);
 const visibleSets=mergedSets.filter(set=>!deletedSetIdSet.has(set.id));for(const id of deletedSetIds)delete progress[id];
 for(const group of groups.values())group.setIds=(group.setIds||[]).filter(id=>!deletedSetIdSet.has(id));
 const studentOnboarding=local.studentOnboarding==='done'||remote.studentOnboarding==='done'?'done':local.studentOnboarding==='pending'||remote.studentOnboarding==='pending'?'pending':null;
 const deletedLibraryFolders=sanitizeLibraryFolders([...(Array.isArray(remote.deletedLibraryFolders)?remote.deletedLibraryFolders:[]),...(Array.isArray(local.deletedLibraryFolders)?local.deletedLibraryFolders:[])]),deletedFolderKeys=new Set(deletedLibraryFolders.map(libraryPathKey)),libraryFolders=sanitizeLibraryFolders([...(Array.isArray(remote.libraryFolders)?remote.libraryFolders:[]),...(Array.isArray(local.libraryFolders)?local.libraryFolders:[])]).filter(path=>!deletedFolderKeys.has(libraryPathKey(path))),libraryAvatars=sanitizeLibraryAvatars({...remote.libraryAvatars,...local.libraryAvatars});
 const deletedStructureSubscriptionIds=[...new Set([...(remote.deletedStructureSubscriptionIds||[]),...(local.deletedStructureSubscriptionIds||[])])],structureSubscriptions={...(remote.structureSubscriptions||{}),...(local.structureSubscriptions||{})};for(const id of deletedStructureSubscriptionIds)delete structureSubscriptions[id];
 return {...remote,...local,sets:visibleSets,libraryFolders,deletedLibraryFolders,libraryAvatars,structureSubscriptions,deletedStructureSubscriptionIds,recentActivity,studentSurvey:local.studentSurvey||remote.studentSurvey||null,studentOnboarding,courseTourSeen:Boolean(local.courseTourSeen||remote.courseTourSeen),progress,sessions:Math.max(Number(remote.sessions)||0,Number(local.sessions)||0),groups:[...groups.values()].filter(group=>group.setIds.length)};
}
function cacheAccountProfile(){if(!account)return;try{localStorage.setItem(activeAccountCacheKey,JSON.stringify({username:account.username,nickname:account.nickname,role:account.role,avatar:account.avatar,privacy,preferences:uiPreferences}));}catch{}}
function persistCurrentState(){if(account&&!privacy.saveProgress){daily.clear();state.progress={};state.sessions=0;state.recentActivity=[];}localStorage.setItem(account?accountStateKey(account.username):'memora-guest-v1',JSON.stringify(state));if(account)cacheAccountProfile();}
function save(){pendingLibraryDelete='';pendingLibraryDeleteAt=0;try{persistCurrentState();if(account&&serverAvailable===true&&navigator.onLine){syncAccount();if(account.role==='teacher')schedulePublishedStructuresUpdate();}return true;}catch{toast('Не удалось сохранить в браузере. Экспортируйте резервную копию.');return false;}}
function syncAccount(immediate=false){
 if(!account||serverAvailable!==true||!navigator.onLine)return Promise.resolve(false);
 const run=()=>{
  syncTimer=null;
  const job=syncQueue.catch(()=>false).then(async()=>{
   if(!account||!navigator.onLine||serverAvailable!==true)return false;
   const usernameKey=account.username.toLocaleLowerCase('ru'),get=await apiFetch('/api/account',{cache:'no-store'});
   if(get.status===401){syncStatus='needs-login';serverAvailable=true;updateAccountUI();return false;}
   if(!get.ok)throw Error('offline');
   const {user}=await get.json();
   if(user.username.toLocaleLowerCase('ru')!==usernameKey)return false;
   state=mergeAccountStates(state,user.data?.state);persistCurrentState();
   const payload={data:{state:structuredClone(state)},privacy,preferences:uiPreferences};
   const put=await apiFetch('/api/account',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   if(!put.ok)throw Error('offline');
   serverAvailable=true;syncStatus='synced';updateAccountUI();return true;
  }).catch(()=>{
   serverAvailable=false;syncStatus='offline';updateAccountUI();
   if(Date.now()-lastOfflineNotice>30000){lastOfflineNotice=Date.now();toast('Нет связи с сервером. Изменения сохранены здесь и отправятся при подключении.');}
   return false;
  });
  syncQueue=job;return job;
 };
 clearTimeout(syncTimer);syncTimer=null;
 if(immediate)return run();
 syncTimer=setTimeout(run,800);return Promise.resolve(null);
}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3200);}
function paintAvatar(node,id){node.replaceChildren();node.dataset.avatar=id||'person';if(typeof id==='string'&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(id)){const image=document.createElement('img');image.src=id;image.alt='Аватар';node.append(image);return;}node.textContent=avatarGlyph[id]||avatarGlyph.person;}
function updateAccountUI(){const name=account?.nickname||'Моё пространство',roleLabel=account?.role==='teacher'?'Преподаватель':'Ученик';$('#accountName').textContent=name;$('#accountStatus').textContent=account?`${roleLabel} · @${account.username}${syncStatus==='offline'?' · офлайн':''}`:serverAvailable===false?'Гостевой режим · данные в браузере':'Гостевой режим · только это устройство';paintAvatar($('#accountAvatar'),account?.avatar);$('#menuName').textContent=name;$('#menuSub').textContent=account?`${roleLabel} · @${account.username}${syncStatus==='offline'?' · локальная копия':' · аккаунт'}`:serverAvailable===false?'Публичный режим · сохранение в браузере':'Прогресс хранится на этом компьютере';paintAvatar($('#menuAvatar'),account?.avatar);$('#menuAuth').textContent=account?'Выйти из аккаунта':serverAvailable===false?'Аккаунты доступны только локально':'Войти или создать аккаунт';$('#menuAuth').disabled=!account&&serverAvailable===false;$('#menuAuth').hidden=!!window.MEMORA_OFFLINE;presenceUI(account);}
function freshAccountState(){return{sets:structuredClone(seeds.filter(set=>!retiredBetaSetIds.includes(set.id))),libraryFolders:[],deletedLibraryFolders:[],libraryAvatars:{},structureSubscriptions:{},deletedStructureSubscriptionIds:[],progress:{},sessions:0,groups:[],deletedSetIds:[...retiredBetaSetIds],recentActivity:[],studentSurvey:null,studentOnboarding:null};}
function cachedAccount(){try{const profile=JSON.parse(localStorage.getItem(activeAccountCacheKey)||'null');if(!profile?.username)return null;const localState=JSON.parse(localStorage.getItem(accountStateKey(profile.username))||'null');return {...profile,data:{state:localState}};}catch{return null;}}
function useAccount(user,{sync=true}={}){const localState=(()=>{try{return JSON.parse(localStorage.getItem(accountStateKey(user.username))||'null');}catch{return null;}})();account={username:user.username,nickname:user.nickname||user.username,role:user.role==='teacher'?'teacher':'student',avatar:user.avatar||'person'};privacy=user.privacy||{saveProgress:true};const prefKey='memora-ui-pref-v1-'+encodeURIComponent(user.username.toLocaleLowerCase('ru'));let localPrefs={};try{localPrefs=JSON.parse(localStorage.getItem(prefKey)||'{}')||{};}catch{}uiPreferences={font:fontChoices[user.preferences?.font]?user.preferences.font:'manrope',accent:validAccent(user.preferences?.accent)?user.preferences.accent:validAccent(localPrefs.accent)?localPrefs.accent:defaultAccent,effect:['matte','neon'].includes(user.preferences?.effect)?user.preferences.effect:['matte','neon'].includes(localPrefs.effect)?localPrefs.effect:'neon'};localStorage.setItem(prefKey,JSON.stringify(uiPreferences));state=mergeAccountStates(localState,user.data?.state);state.progress||={};state.groups||=[];state.recentActivity||=[];if(!privacy.saveProgress){daily.clear();state.progress={};state.sessions=0;state.recentActivity=[];}persistCurrentState();updateAccountUI();applyTheme(current());render();if(sync)syncAccount(true);}
async function restoreAccount(){const cached=cachedAccount();if(cached){account={username:cached.username,nickname:cached.nickname||cached.username,role:cached.role==='teacher'?'teacher':'student',avatar:cached.avatar||'person'};privacy=cached.privacy||{saveProgress:true};uiPreferences={font:fontChoices[cached.preferences?.font]?cached.preferences.font:'manrope',accent:validAccent(cached.preferences?.accent)?cached.preferences.accent:defaultAccent,effect:['matte','neon'].includes(cached.preferences?.effect)?cached.preferences.effect:'neon'};state=mergeAccountStates(cached.data?.state,null);syncStatus='offline';applyTheme(current());render();}try{const r=await apiFetch('/api/account',{cache:'no-store'}),contentType=r.headers.get('content-type')||'';if(!contentType.includes('application/json'))throw Error('offline');serverAvailable=true;if(r.ok){const {user}=await r.json();useAccount(user);syncStatus='synced';}else if(r.status===401){syncStatus=cached?'needs-login':'unknown';}}catch{serverAvailable=remoteApiOrigin?true:false;if(cached)syncStatus='offline';}updateAccountUI();}
async function probeServer(){try{const r=await apiFetch('/api/health',{cache:'no-store'});if(!r.ok)throw Error('offline');const wasOffline=serverAvailable!==true;serverAvailable=true;if(account&&(wasOffline||syncStatus==='offline'))syncAccount(true);else updateAccountUI();}catch{if(serverAvailable!==false){serverAvailable=remoteApiOrigin?true:false;if(account)syncStatus='offline';updateAccountUI();}}}
async function logoutAccount(){try{if(serverAvailable===true)await apiFetch('/api/logout',{method:'POST'});}catch{}localStorage.removeItem(activeAccountCacheKey);if(remoteApiOrigin)localStorage.removeItem(remoteApiTokenKey);account=null;privacy={saveProgress:true};uiPreferences={font:'manrope',accent:defaultAccent,effect:'neon'};try{state=JSON.parse(localStorage.getItem('memora-guest-v1'))||freshAccountState();}catch{state=freshAccountState();}selectedSetIds=[];activeId=state.sets[0]?.id;applyTheme(current());updateAccountUI();render();$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');toast('Вышел из аккаунта. Гостевые данные сохранены отдельно.');}
function openAuthDialog(tab='login'){if(window.MEMORA_OFFLINE){toast('Локальная версия · вход и синхронизация отключены');return;}
 if(serverAvailable===false){toast('На публичной версии доступен гостевой режим. Данные наборов хранятся в этом браузере.');return;}
 const isRegister=tab==='register';
 $('#modalContent').innerHTML=`<h2>${isRegister?'Создать аккаунт':'Войти в аккаунт'}</h2><div class="tabs"><button type="button" class="${isRegister?'':'active'}" id="authLoginTab">Вход</button><button type="button" class="${isRegister?'active':''}" id="authRegisterTab">Регистрация</button></div><form id="authForm"><label class="field">Юзернейм<input id="authUsername" required minlength="3" maxlength="24" autocomplete="username" placeholder="Уникальный, от 3 до 24 символов"></label>${isRegister?'<div class="field"><span>Тип аккаунта</span><input id="authRole" type="hidden" value="student"><div class="role-picker" role="radiogroup" aria-label="Тип аккаунта"><button type="button" class="role-choice selected" data-account-role="student" role="radio" aria-checked="true"><span class="role-choice-icon">✦</span><strong>Ученик</strong><small>Создавай наборы и делись ими в мастерской.</small><span class="role-choice-check">✓</span></button><button type="button" class="role-choice" data-account-role="teacher" role="radio" aria-checked="false"><span class="role-choice-icon">▤</span><strong>Преподаватель</strong><small>Нужен юзернейм, заранее выданный разработчиком.</small><span class="role-choice-check">✓</span></button></div><small class="muted" id="authRoleHint">Ученик может зарегистрироваться самостоятельно.</small></div><label class="field">Электронная почта<input id="authEmail" type="email" required maxlength="254" inputmode="email" autocomplete="email" placeholder="name@example.com"><small class="muted">На почту придёт код регистрации. При каждом входе понадобится новый код.</small></label><label class="field">Ник<input id="authNickname" required minlength="2" maxlength="24" placeholder="Отображаемое имя; может повторяться"></label>':''}<label class="field">Пароль<input id="authPassword" type="password" required minlength="8" maxlength="128" autocomplete="${isRegister?'new-password':'current-password'}" placeholder="Не менее 8 символов"></label>${isRegister?'<small class="muted">Для преподавателя нужен заранее разрешённый юзернейм. Пароль он придумывает сам.</small>':''}${isRegister?'':'<button type="button" class="button" id="forgotPassword">Забыли пароль?</button>'}<p role="alert" id="authError" class="danger"></p><div class="toolbar"><button type="button" class="button" id="authCancel">Отмена</button><button class="button primary" id="authSubmit">${isRegister?'Создать аккаунт':'Войти'}</button></div></form>`;
 $('#modal').showModal();$('#authLoginTab').onclick=()=>{if(isRegister){openAuthDialog('login');slidePanel($('#authForm'),-1);$('#authLoginTab').focus({preventScroll:true});}};$('#authRegisterTab').onclick=()=>{if(!isRegister){openAuthDialog('register');slidePanel($('#authForm'),1);$('#authRegisterTab').focus({preventScroll:true});}};$('#authCancel').onclick=()=>$('#modal').close();
 if(isRegister)$$('[data-account-role]').forEach(button=>{const frame=document.createElement('span'),image=document.createElement('img');frame.className='role-avatar-frame';image.className='role-choice-img';image.src=`assets/role-${button.dataset.accountRole}.png`;image.alt='';frame.append(image);button.querySelector('.role-choice-icon')?.replaceWith(frame);});
 if(isRegister)$$('[data-account-role]').forEach(button=>button.onclick=()=>{const role=button.dataset.accountRole;$('#authRole').value=role;$$('[data-account-role]').forEach(choice=>{const selected=choice===button;choice.classList.toggle('selected',selected);choice.setAttribute('aria-checked',String(selected));});$('#authRoleHint').textContent=role==='teacher'?'Для преподавателя введённый юзернейм должен быть заранее выдан разработчиком.':'Ученик может зарегистрироваться самостоятельно.';});
 if(!isRegister)$('#forgotPassword').onclick=()=>securityDialog('forgot');
 $('#authForm').onsubmit=async e=>{e.preventDefault();const button=$('#authSubmit');button.disabled=true;const endpoint=isRegister?'/api/register':'/api/login';try{const body={username:$('#authUsername').value.trim(),password:$('#authPassword').value};if($('#authCode'))body.code=$('#authCode').value;addMailCode(e.target,body);if(isRegister){if(!body.challenge&&!(await (await apiFetch('/api/health')).json()).mailReady)throw Error('Регистрация откроется после подключения почты Memora.');body.email=$('#authEmail').value.trim();body.nickname=$('#authNickname').value.trim();body.role=$('#authRole').value;}const response=await apiFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(result.mailRequired){$('#authError').textContent='';showMailCode(button.form,result,$('#authError'));button.textContent=isRegister?'Подтвердить и создать':'Подтвердить вход';return}if(result.mfaRequired&&!$('#authCode')){$('#authError').insertAdjacentHTML('beforebegin',otpField);$('#authCode').focus()}if(!response.ok)throw Error(result.error||'Не удалось выполнить вход');if(remoteApiOrigin&&result.token)localStorage.setItem(remoteApiTokenKey,result.token);const createdRole=result.user.role;useAccount(result.user);if(isRegister){state.courseTourSeen=true;persistCurrentState()}$('#modal').close();if(isRegister&&createdRole==='student'){state.studentOnboarding='pending';save();startStudentSurvey();}else toast(isRegister?'Аккаунт создан.':'Вход выполнен. Загружен прогресс этого аккаунта.');}catch(err){const message=String(err?.message||'');$('#authError').textContent=message.toLowerCase().includes('fetch')||message.toLowerCase().includes('network')?'Не удалось связаться с сервисом аккаунтов. Проверь подключение к интернету и попробуй ещё раз.':'Не удалось выполнить вход: '+message;}finally{button.disabled=false;}};
}
function openProfileDialog(){const sets=state.sets.length,groups=state.groups.length,roleLabel=account?.role==='teacher'?'Преподаватель':'Ученик';$('#modalContent').innerHTML=`<h2>Профиль</h2><div class="panel"><p><strong>${esc(account?.nickname||'Гость')}</strong>${account?` <span class="muted">@${esc(account.username)}</span>`:''}</p><p class="muted">${account?`${roleLabel} · локальный аккаунт на этом компьютере`:'Без аккаунта · гостевые данные хранятся отдельно'}</p><p class="muted">${sets} наборов · ${groups} оглавлений · ${state.sessions} занятий</p></div><p class="muted">Юзернейм уникален и задаётся при регистрации. Ник можно повторять и менять в разделе «Настройки → Кастомизация».</p><button class="button" id="closeProfile">Закрыть</button>`;$('#modal').showModal();$('#closeProfile').onclick=()=>$('#modal').close();}
function openPrivacyDialog(){const checked=privacy.saveProgress;$('#modalContent').innerHTML=`<h2>Конфиденциальность</h2><p class="muted">Выбери, сохранять ли учебный прогресс для этого аккаунта.</p><label class="check-field"><input type="checkbox" id="saveProgressToggle" ${checked?'checked':''}>Сохранять прогресс и историю занятий</label><p class="muted">Если выключить, счётчики прогресса и занятий будут очищены и не попадут в файл аккаунтов. Наборы и карточки останутся.</p><div class="toolbar"><button class="button" id="cancelPrivacy">Отмена</button><button class="button primary" id="savePrivacy">Сохранить</button></div>`;$('#modal').showModal();$('#cancelPrivacy').onclick=()=>$('#modal').close();$('#savePrivacy').onclick=()=>{privacy.saveProgress=$('#saveProgressToggle').checked;if(!privacy.saveProgress){state.progress={};state.sessions=0;}save();$('#modal').close();if(page==='home')renderHome();toast('Настройки конфиденциальности сохранены');};}
function profilePictures(){
 const presets=[
  ['Лиса','🦊'],['Кот','🐱'],['Панда','🐼'],['Сова','🦉'],['Лягушка','🐸'],['Кит','🐳'],
  ['Кролик','🐰'],['Енот','🦝'],['Тигр','🐯'],['Пингвин','🐧'],['Коала','🐨'],['Дракон','🐲'],
  ['Планета','🪐'],['Ракета','🚀'],['Луна','🌙'],['Солнце','☀️'],['Комета','☄️'],['Кристалл','💎'],
  ['Кактус','🌵'],['Вишня','🍒'],['Гриб','🍄'],['Цветок','🌸'],['Клён','🍁'],['Волна','🌊']
 ]
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=144
 const ctx=canvas.getContext('2d')
 if(!ctx)return []
 ctx.textAlign='center'
 ctx.textBaseline='middle'
 ctx.font='92px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
 return presets.map(([label,emoji],i)=>{
  ctx.fillStyle=['#ffe2c8','#fbe1ed','#d5eee3','#eee0ff','#e5f0cc','#d8edff'][i%6]
  ctx.fillRect(0,0,144,144)
  ctx.fillStyle='#322922'
  ctx.fillText(emoji,72,76,120)
  return [canvas.toDataURL(),label]
 })
}
function openSettingsDialog(){
 const fonts=[['manrope','Manrope'],['system','Системный'],['georgia','Georgia'],['arial','Arial'],['verdana','Verdana']],palettes=[['#ed2638','Красный'],['#ff4fa3','Розовый'],['#ff7a28','Оранжевый'],['#efa532','Золотой'],['#9b5cff','Фиолетовый'],['#3485ff','Синий'],['#20c7d9','Бирюзовый'],['#19ae90','Морская волна'],['#3dbb6b','Зелёный'],['#a8c83a','Лаймовый']];
 const currentAccent=validAccent(uiPreferences.accent)?uiPreferences.accent:defaultAccent;
 $('#modalContent').innerHTML=`<h2>Настройки</h2><button type="button" class="ios-install" data-ios-install>Установить на iOS и Android</button><div class="panel"><p><strong>Хранение данных</strong></p><p class="muted">${account?'Аккаунт Memora и локальная копия':'Гостевой режим · данные в этом браузере'}</p><p class="muted">Текущий аккаунт: ${esc(account?.username||'не выполнен вход')}</p></div><section class="customization"><h3>Кастомизация</h3>${account?`<p class="muted">Настройки сохраняются в этом аккаунте. Ник может повторяться, юзернейм должен быть уникальным.</p><form id="customForm"><div class="form-grid"><label class="field">Ник<input id="customNickname" minlength="2" maxlength="24" required value="${esc(account.nickname||account.username)}"></label><label class="field">Юзернейм<input id="customUsername" minlength="3" maxlength="24" required value="${esc(account.username)}"></label></div><div class="field"><span>Аватар</span><div class="avatar-upload-row"><span class="avatar avatar-preview" id="avatarPreview"></span><div class="avatar-upload-actions"><label class="button small avatar-upload-label" for="avatarUpload">Выбрать изображение</label><input class="hidden" id="avatarUpload" type="file" accept="image/png,image/jpeg,image/webp"><button type="button" class="button small" id="resetAvatar">Сбросить</button></div></div><div class="avatar-grid"></div><small class="muted">Своя картинка будет уменьшена до квадрата и сохранена в профиле.</small></div><div class="field"><span>Цвет интерфейса</span><small class="muted">Чёрная основа и выбранный акцентный цвет.</small><div class="palette-swatches">${palettes.map(([color,label])=>`<button type="button" class="palette-swatch" data-accent="${color}" style="--swatch:${color}" aria-label="${label}" title="${label}" aria-pressed="${currentAccent===color}"></button>`).join('')}</div><label class="field accent-picker">Свой цвет<input type="color" id="customAccent" value="${currentAccent}"></label></div><div class="field effect-field"><span>Стиль интерфейса</span><small class="muted">Одна палитра — матовая или неоновая подача.</small><div class="effect-picker"><button type="button" class="effect-choice" data-effect-choice="matte" aria-pressed="false"><span class="style-avatar-frame matte-avatar" aria-hidden="true"><span class="paint-icon-mask"></span></span><strong>Матовый</strong><small>Плотный мягкий слой</small></button><button type="button" class="effect-choice" data-effect-choice="neon" aria-pressed="false"><span class="style-avatar-frame neon-avatar" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="m24 5 5.2 12.2L42 22l-12.8 4.8L24 40l-5.2-13.2L6 22l12.8-4.8z" fill="var(--accent)" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/></svg></span><strong>Неон</strong><small>Яркое свечение</small></button></div><input type="hidden" id="customEffect"></div><label class="field">Шрифт сайта<select id="customFont">${fonts.map(([id,label])=>`<option value="${id}" ${uiPreferences.font===id?'selected':''}>${label}</option>`).join('')}</select></label><p class="muted">Предпросмотр: <span id="fontPreview" class="font-preview">Memora · Учиться в своём ритме</span></p><p id="customError" class="danger"></p><div class="toolbar"><button class="button primary" id="saveCustom">Сохранить кастомизацию</button></div></form>`:`<p class="muted">Создай аккаунт или войди, чтобы менять ник, юзернейм, аватар, шрифт и цвет интерфейса.</p><div class="toolbar"><button class="button primary" id="customLogin">Войти</button><button class="button" id="customRegister">Создать аккаунт</button></div>`}</section><div class="toolbar">${account?'<button type="button" class="button" id="securityOpen">Безопасность и 2FA</button>':''}<button class="button" id="settingsExport">Экспорт наборов</button><button class="button" id="closeSettings">Закрыть</button></div>`;
 $('#modal').showModal();
 if(!account&&serverAvailable===false&&!window.MEMORA_OFFLINE){$('#customLogin').remove();$('#customRegister').remove();$('.customization>p.muted').textContent='В публичной версии наборы сохраняются в этом браузере. Аккаунты и персональная кастомизация доступны только локально.';}
  $('#modalContent h2').outerHTML='<div class="settings-titlebar"><h2>Настройки</h2><button type="button" class="settings-close" id="closeSettingsTop" aria-label="Закрыть настройки" title="Закрыть настройки">×</button></div>';
  if(window.MemoraFiles?.checkUpdates)$('#modalContent .settings-titlebar').insertAdjacentHTML('afterend','<div class="memora-device"><button class="button small" data-pin-widget>Добавить виджет</button><button class="button small" data-check-update>Проверить обновления</button></div>');
  const closeSettings=()=>{const dialog=$('#modal');dialog.classList.add('closing');window.setTimeout(()=>{if(dialog.open)dialog.close();dialog.classList.remove('closing');},180);};
  if(account)$('#securityOpen').onclick=()=>securityDialog();
  $('#closeSettingsTop').onclick=closeSettings;$('#settingsExport').onclick=()=>download({version:1,sets:state.sets,groups:state.groups},'Memora — резервная копия');$('#closeSettings').onclick=closeSettings;
 if(account){
  const grid=$('#modal .avatar-grid')
  for(const [image,label] of profilePictures()){
   const button=document.createElement('button')
   button.type='button'
   button.className='avatar-choice'
   button.dataset.avatarChoice=image
   button.setAttribute('aria-label',label)
   button.innerHTML='<span class="avatar"></span><small></small>'
   button.lastChild.textContent=label
   paintAvatar(button.firstChild,image)
   grid.append(button)
  }
  let picked=account.avatar||'person',pickedAccent=currentAccent,pickedEffect=['matte','neon'].includes(uiPreferences.effect)?uiPreferences.effect:'neon';
  const setEffect=effect=>{if(!['matte','neon'].includes(effect))return;pickedEffect=effect;$('#customEffect').value=effect;$$('[data-effect-choice]').forEach(b=>{const selected=b.dataset.effectChoice===effect;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});};$$('[data-effect-choice]').forEach(button=>button.onclick=()=>setEffect(button.dataset.effectChoice));setEffect(pickedEffect);const avatarPreview=$('#avatarPreview'),setAvatar=value=>{picked=value;paintAvatar(avatarPreview,value);avatarPreview.classList.toggle('has-image',String(value).startsWith('data:image/'));grid.querySelectorAll('button').forEach(b=>{const selected=b.dataset.avatarChoice===value;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});};setAvatar(picked);
  grid.querySelectorAll('button').forEach(button=>button.onclick=()=>setAvatar(button.dataset.avatarChoice));
  $('#resetAvatar').onclick=()=>setAvatar('person');
  $('#avatarUpload').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;if(!await validImageFile(file,5*1024*1024)){$('#customError').textContent='Выбери PNG, JPG или WebP размером до 5 МБ.';e.target.value='';return;}try{const bitmap=await createImageBitmap(file),edge=Math.min(bitmap.width,bitmap.height),canvas=document.createElement('canvas');canvas.width=canvas.height=512;canvas.getContext('2d').drawImage(bitmap,(bitmap.width-edge)/2,(bitmap.height-edge)/2,edge,edge,0,0,512,512);bitmap.close?.();let imageData=canvas.toDataURL('image/webp',.82);if(imageData.length>800000)imageData=canvas.toDataURL('image/jpeg',.76);if(imageData.length>800000)throw Error('Картинка слишком большая после сжатия. Выбери изображение попроще.');$('#customError').textContent='';setAvatar(imageData);}catch(err){$('#customError').textContent=err.message||'Не удалось обработать изображение.';}finally{e.target.value='';}};
  const setAccent=color=>{if(!validAccent(color))return;pickedAccent=color;$('#customAccent').value=color;$('.effect-picker').style.setProperty('--accent',color);$$('[data-accent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accent.toLowerCase()===color.toLowerCase())));};$$('[data-accent]').forEach(button=>button.onclick=()=>setAccent(button.dataset.accent));$('#customAccent').oninput=e=>setAccent(e.target.value);
  const preview=()=>$('#fontPreview').style.fontFamily=fontChoices[$('#customFont').value];$('#customFont').onchange=preview;preview();
  $('#customForm').onsubmit=async e=>{e.preventDefault();const button=$('#saveCustom');button.disabled=true;try{const profileResponse=await apiFetch('/api/profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({nickname:$('#customNickname').value.trim(),username:$('#customUsername').value.trim(),avatar:picked})}),profileResult=await profileResponse.json();if(!profileResponse.ok)throw Error(profileResult.error||'Не удалось сохранить профиль');const nextPrefs={font:$('#customFont').value,accent:pickedAccent,effect:pickedEffect},prefResponse=await apiFetch('/api/account',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({preferences:nextPrefs,privacy})});if(!prefResponse.ok)throw Error('Не удалось сохранить настройки');account={username:profileResult.user.username,nickname:profileResult.user.nickname,role:profileResult.user.role==='teacher'?'teacher':'student',avatar:profileResult.user.avatar};uiPreferences=nextPrefs;cacheAccountProfile();localStorage.setItem('memora-ui-pref-v1-'+encodeURIComponent(account.username.toLocaleLowerCase('ru')),JSON.stringify(uiPreferences));applyTheme(current());updateAccountUI();$('#modal').close();toast('Кастомизация сохранена');}catch(err){$('#customError').textContent=err.message;}finally{button.disabled=false;}};
 }else if(window.MEMORA_OFFLINE){MemoraStudio.offlinePalette(palettes)}else if(serverAvailable!==false){$('#customLogin').onclick=()=>openAuthDialog('login');$('#customRegister').onclick=()=>openAuthDialog('register');}
}function current(){return activeId==='__combined__'?combinedSet:state.sets.find(s=>s.id===activeId)||publicSets.find(entry=>entry.set.id===activeId)?.set||MemoraStudio.samples.find(s=>s.id===activeId);}
function settings(s){return {...defaults,...s?.settings};}
function coverStyle(s){const image=settings(s).coverImage,safe=image&&(/^data:image\/(png|jpeg|webp);base64,/i.test(image)||/^assets\/cover-(ecosystems|genetics|human-body)\.png$/.test(image));return safe?`background-image:linear-gradient(180deg,color-mix(in srgb,var(--accent) 25%,rgba(0,0,0,.18)) 0%,color-mix(in srgb,var(--accent) 14%,rgba(0,0,0,.54)) 52%,#050505 100%),url('${image}');background-size:cover;background-position:center`:'background-image:linear-gradient(145deg,color-mix(in srgb,var(--accent) 36%,#090909) 0%,color-mix(in srgb,var(--accent) 14%,#080808) 58%,#080808 100%)';}
const setArtById={
 'biology-ecosystems':'ecosystems.png','biology-genetics':'genetics.png','biology-human-body':'human.png','math-basics':'math.png','english-foundations':'english.png',
 'biology-grade6-paragraph-01':'living.png','biology-grade6-paragraph-02':'methods.png','biology-grade6-paragraph-03':'cell.png','biology-grade6-paragraph-04':'cellwork.png','biology-grade6-paragraph-05':'division.png','biology-grade6-paragraph-06':'kingdoms.png','biology-grade6-paragraph-07':'bacteria.png','biology-grade6-paragraph-08':'protists.png','biology-grade6-paragraph-09':'fungi.png','biology-grade6-paragraph-10':'plants.png'
};
function setArt(s){const key=String(s.sourceId||s.id||''),exact=setArtById[key]||setArtById[s.id];if(exact)return`assets/set-art/${exact}`;const text=`${s.title||''} ${s.description||''} ${s.subject||''}`.toLocaleLowerCase('ru');const matches=[[/генет|днк|наследств|хромосом/,'genetics.png'],[/экосистем|эколог|сред[аеы]|пищев|природ/,'ecosystems.png'],[/человек|тело|анатом|систем[аы] органов/,'human.png'],[/клетк|органелл|мембран/,'cell.png'],[/растени|лист|фотосинтез|цветк/,'plants.png'],[/гриб/,'fungi.png'],[/бактери/,'bacteria.png'],[/протист|простейш/,'protists.png'],[/математ|числ|уравнен|геометр|дроб/,'math.png'],[/англий|словар|слова|лексик/,'english.png']];for(const [pattern,file] of matches)if(pattern.test(text))return`assets/set-art/${file}`;const paragraph=String(s.title||'').match(/^§\s*(\d+)/);if(paragraph){const byParagraph={1:'living.png',2:'methods.png',3:'cell.png',4:'cellwork.png',5:'division.png',6:'kingdoms.png',7:'bacteria.png',8:'protists.png',9:'fungi.png',10:'plants.png'};return`assets/set-art/${byParagraph[Number(paragraph[1])]||'living.png'}`;}if(s.subject==='Биология')return'assets/set-art/living.png';if(s.subject==='Математика')return'assets/set-art/math.png';if(s.subject==='Английский')return'assets/set-art/english.png';return'assets/set-art/english.png';}
function cardGradient(s){
 const c=settings(s),tone=validAccent(c.accent)&&c.accent!==defaults.accent?c.accent:'var(--accent)';
 const weight=c.cardGradient==='wine'?28:c.cardGradient==='charcoal'?8:17;
 return `linear-gradient(145deg,color-mix(in srgb,${tone} ${weight}%,var(--surface)),var(--surface) 84%)`;
}
function applyTheme(s){const c=settings(s);const r=document.documentElement.style;document.body.classList.toggle('effect-matte',uiPreferences.effect==='matte');document.body.classList.toggle('effect-neon',uiPreferences.effect!=='matte');const accent=validAccent(uiPreferences.accent)?uiPreferences.accent:c.accent;r.setProperty('--accent',accent);r.setProperty('--accent-soft',accent+'22');r.setProperty('--card-bg',c.cardBg);r.setProperty('--radius',c.radius+'px');r.setProperty('--card-font',c.fontSize+'px');r.setProperty('--face-font',c.font==='system'?'system-ui,sans-serif':c.font==='Georgia'?'Georgia,serif':'var(--heading)');r.setProperty('--font',fontChoices[uiPreferences.font]||fontChoices.manrope);document.body.classList.toggle('motion-off',!c.motion);}
function header(){ document.body.dataset.page=page; const notesNav=$('[data-nav="notes"]');notesNav.hidden=account?.role!=='teacher';if(page==='notes'&&notesNav.hidden)page='tutors';tutorReminder(); $$('[data-nav]').forEach(n=>{const active=n.dataset.nav===(page==='trainer'||page==='trainers'?'library':page);n.classList.toggle('active',active);if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')});$('#crumb').textContent={home:'Главная',pet:'Питомец',library:'Мои наборы',trainer:'Тренажёр',trainers:'Тренажёры',homework:'Домашние задания',tutors:'Репетиторы',notes:'Автопометки',builder:'Конструктор',study:current()?.title,workshop:'Мастерская учеников','teacher-workshop':'Мастерская преподавателей'}[page];$('#setCount').textContent=state.sets.length;let publish=$('#publishHome');if(account?.role==='teacher'&&page==='home'){if(!publish){publish=document.createElement('button');publish.type='button';publish.id='publishHome';publish.innerHTML=MemoraStudio.icon('open')+'Опубликовать набор';publish.onclick=()=>{setMobileNav(false);openPublishDialog()};$('#exportAll').before(publish);}}else publish?.remove(); }
const trainerCourses=[
 {id:'biology',title:'Медицинская биология и общая генетика',chapters:25,total:376,size:'12'},
 {id:'myology',title:'Миология и топография конечностей',chapters:4,total:55,size:'2,1'},
 {id:'bioorganic',title:'Биоорганическая химия',chapters:25,total:500,size:'16,9'},
 {id:'pediatrics',title:'Медицинская биология · Педиатрия',chapters:8,total:142,size:'10,3'},
 {id:'economics',title:'Современная политэкономия',chapters:8,total:68,size:'2,8'}
];
const trainerLink=location.hash.match(/^#trainer\/([a-z]+)(?:\/(edit|new))?$/);
let trainerRoute={id:trainerLink?.[1],edit:trainerLink?.[2]},trainerController,trainerSession;
if(trainerLink&&trainerCourses.some(c=>c.id===trainerRoute.id))page='trainer';
if(location.hash==='#trainers')page='trainers';
const trainerKey=id=>'memora:trainer:v1:'+id+':';
function libraryTabs(){
 return `<nav class="tabs library-tabs" aria-label="Виды наборов">${[['library','Наборы'],['trainers','Тренажёры']].map(([key,title])=>`<button type="button" class="${key===page?'active':''}" aria-pressed="${key===page}" data-collection="${key}">${title}</button>`).join('')}</nav>`;
}
main.addEventListener('click',event=>{
 const tab=event.target.closest('[data-collection]');
 if(tab&&tab.dataset.collection!==page)navigate(tab.dataset.collection);
});
const trainerData=id=>`trainers/${id}.json?v=1.5.41`;
const temporaryTrainers=new Map();
// Installation state is the stored course itself, separate from the site's automatic cache.
function trainerFiles(key,course){
 return new Promise((resolve,reject)=>{
  const db=indexedDB.open('memora-trainers:'+new URL('./',location.href).pathname,1);
  db.onupgradeneeded=()=>db.result.createObjectStore('courses');
  db.onerror=()=>reject(db.error);
  db.onsuccess=()=>{
   const connection=db.result;
   try{
    const tx=connection.transaction('courses',course?'readwrite':'readonly');
    const files=tx.objectStore('courses');
    const request=course?files.put(course,key):key?files.get(key):files.getAllKeys();
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
   }catch(error){reject(error);}
   finally{connection.close();}
  };
 });
}
function localTrainer(book){
 return !book.models&&!book.cards.some(c=>c.art||/^m\d+$/.test(c.id));
}
function openTrainer(id,edit,copy,install=false){
 trainerRoute={id,edit,copy,install,builder:page==='builder'};
 go('trainer');
}
function courseCard(c,i){
 return `<article class="trainer-course">
  <img src="trainers/${c.id}.webp?v=1.5.40" alt="">
  <span class="course-kind">${c.copy?'На этом устройстве':'Курс Memora'}</span>
  <strong>${esc(c.title)}</strong><span>${c.chapters} ${c.chapters===1?'раздел':[2,3,4].includes(c.chapters)?'раздела':'разделов'} · ${c.total} карт.</span>
  <button type="button" class="button small" data-course="${i}" disabled>Проверяем…</button></article>`;
}
function courseAction(button,c,installed){
 button.disabled=false;
 button.classList.toggle('primary',!installed);
 button.innerHTML=installed?`Открыть ${MemoraStudio.icon('right')}`:`${MemoraStudio.icon('exportAll')} Установить · ${c.size} МБ`;
 button.setAttribute('aria-label',(installed?'Открыть ':'Установить ')+c.title+(installed?'':', '+c.size+' МБ'));
}
async function renderTrainers(){
 const entries=trainerCourses.slice();
 for(const course of trainerCourses){
  try{
   const books=JSON.parse(localStorage.getItem(trainerKey(course.id)+'books')||'{}');
   for(const b of Object.values(books))entries.push({...course,copy:b.id,local:localTrainer(b),title:b.title,total:b.cards.length,chapters:new Set(b.cards.map(c=>c.group)).size});
  }catch{}
 }
 main.innerHTML=`<div class="page-top"><div><h1>Тренажёры</h1><p>Установи нужный курс на этом устройстве. 3D-модели загружаются при открытии.</p></div>
 <button type="button" class="button primary small" id="createTrainer">${MemoraStudio.icon('newSet')}Новый тренажёр</button></div>
 ${libraryTabs()}<div class="trainer-shelf">${entries.map(courseCard).join('')}</div>`;
 $('#createTrainer').onclick=()=>openTrainer('myology','new');
 const buttons=$$('[data-course]',main);
 const saved=await trainerFiles().catch(()=>[]);
 for(const button of buttons){
  const item=entries[button.dataset.course];
  const installed=item.local||temporaryTrainers.has(item.id)||saved.includes(trainerData(item.id));
  courseAction(button,item,installed);
  button.onclick=()=>openTrainer(item.id,null,item.copy,!installed);
 }
}
async function renderTrainer(){
 if($('#trainerHost')){trainerSession?.syncAppearance();return;}
 const {id,edit,copy,builder,install}=trainerRoute;
 const info=trainerCourses.find(c=>c.id===id);
 const controller=trainerController=new AbortController(),{signal}=controller;
 main.innerHTML='<div id="trainerHost"></div>';
 const host=$('#trainerHost');
 const back=()=>{if(builder&&draft){page='builder';applyTheme(draft);render();}else go('trainers');};
 const url=trainerData(id);
 try{
  let course=temporaryTrainers.get(id)||await trainerFiles(url).catch(()=>null);
  if(signal.aborted||!host.isConnected)return;
  if(!course&&!install){
   if(edit==='new'||copy){
    // A blank trainer and text-only copies need the editor, not a bundled course.
    course={book:{id:'local',cards:[],checks:[]},images:{}};
   }else{
    host.innerHTML=`<div class="trainer-gate"><button type="button" class="button small" id="exitTrainer">${MemoraStudio.icon('left')} ${builder?'К набору':'Тренажёры'}</button>
     ${courseCard(info,0)}<p class="muted">Курс сохранится на этом устройстве. 3D-модели загружаются при открытии.</p></div>`;
    $('#exitTrainer').onclick=back;
    const button=$('[data-course]',host);
    courseAction(button,info,false);
    button.onclick=()=>{trainerRoute.install=true;controller.abort();host.remove();renderTrainer();};
    return;
   }
  }
  host.innerHTML=`<div class="trainer-loading"><p role="status">${course?'Открываем тренажёр…':'Устанавливаем курс «'+esc(info.title)+'»…'}</p><button class="button small" id="exitTrainer">Отмена</button></div>`;
  $('#exitTrainer').onclick=back;
  const [{mountTrainer},style,data]=await Promise.all([
   import('./trainer.js?v=1.5.44'),
   fetch('trainer.css?v=1.5.44',{signal}),
   course?null:fetch(url,{signal})
  ]);
  if(!style.ok||data&&!data.ok)throw Error('Файлы тренажёра недоступны');
  const css=await style.text();
  if(!css.includes('#trainerRoot'))throw Error('Не удалось загрузить оформление');
  if(data){
   course=await data.json();
   if(course.book?.id!==id||!Array.isArray(course.book.cards)||!course.images)throw Error('Неверные данные тренажёра');
   if(signal.aborted||!host.isConnected)return;
   try{
    await trainerFiles(url,course);
   }catch{
    temporaryTrainers.set(id,course);
    if(!signal.aborted)toast('Не удалось сохранить курс на устройстве. Он доступен до закрытия страницы.');
   }
  }
  if(signal.aborted||!host.isConnected)return;
  host.replaceChildren();
  trainerSession=mountTrainer(host,course,{css,edit,copy,back,localTrainer,closeEditor(){if(trainerRoute.edit){trainerRoute.edit=null;updateTrainerRoute();}},baseKey:trainerKey(id),backTitle:builder?'К набору':'Тренажёры',remember:()=>privacy.saveProgress,signal});
 }catch(error){
  if(signal.aborted||!host.isConnected)return;
  controller.abort();
  console.error(error);
  main.innerHTML='<p role="alert">Тренажёр не загрузился. Проверь подключение к интернету.</p><button class="button" id="retryTrainer">Повторить</button> <button class="button" id="exitTrainer">Назад</button>';
  $('#retryTrainer').onclick=renderTrainer;$('#exitTrainer').onclick=back;
 }
}
function updateTrainerRoute(){
 if(page!=='trainer'&&trainerController){trainerController.abort();trainerController=null;trainerSession=null;}
 const hash=page==='trainer'?'#trainer/'+trainerRoute.id+(trainerRoute.edit?'/'+trainerRoute.edit:''):page==='trainers'?'#trainers':'';
 if((hash||/^#trainers?(\/|$)/.test(location.hash))&&location.hash!==hash)history.replaceState(history.state,'',location.pathname+location.search+hash);
}
function leaveTrainer(run){
 if(trainerSession?.dirty()||trainerRoute.builder&&draft)confirmAction('Выйти из конструктора?','Несохранённые изменения в конструкторе будут потеряны.',()=>{if(trainerRoute.builder)draft=null;run();});
 else run();
}

function navigate(next){if(page==='trainer'){leaveTrainer(()=>go(next));return;}if(page==='builder'&&draft){confirmAction('Выйти из конструктора?','Несохранённые изменения будут потеряны.',()=>{draft=null;go(next);});return;}go(next);}
function go(next){pendingLibraryDelete='';pendingLibraryDeleteAt=0;page=next;session=null;if(next==='builder'){openBuilder(activeId);return;}applyTheme();render();}
if (location.hash==='#anatomy') page='anatomy';
if (location.hash==='#animations') page='animations';
let renderedPage;
function showAtlasLaunch(atlas) {
  const launch=document.createElement('div');
  launch.id='atlasLaunch';
  launch.setAttribute('role','status');
  launch.append($('#iosLaunch img').cloneNode(), 'Загружаем атлас…');
  atlas.inert=true;
  atlas.addEventListener('atlas-loaded',()=>{
    atlas.inert=false;
    if(document.body.classList.contains('motion-off') || matchMedia('(prefers-reduced-motion: reduce)').matches)launch.remove();
    else launch.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}).finished.then(()=>launch.remove(),()=>launch.remove());
  },{once:true});
  main.replaceChildren(atlas,launch);
}
function renderAnatomy() {
  const directory=page==='animations',tag='memora-'+page;
  const title=directory?'Анимации анатомии':'Анатомический атлас';
  $('#crumb').textContent=title;
  if(location.hash!=='#'+page)history.replaceState(history.state,'','#'+page);
  if(main.querySelector(tag))return;
  const atlas=document.createElement(tag);
  atlas.setAttribute('aria-label',title);
  atlas.setAttribute('role','region');
  if(directory)atlas.textContent='Открываем каталог анимаций…';
  atlas.addEventListener('animation-menu',()=>navigate('animations'));
  if(directory)main.replaceChildren(atlas);
  else showAtlasLaunch(atlas);
  const loading=directory?import('./assets/anatomy/gallery.mjs'):import('./assets/anatomy/atlas.mjs');
  loading.catch(error=>{
    console.error('Атлас',error);
    atlas.dispatchEvent(new Event('atlas-loaded'));
    const retry=document.createElement('button');
    retry.className='button';
    retry.textContent='Обновить страницу';
    retry.onclick=()=>location.reload();
    atlas.replaceChildren('Не удалось открыть атлас. ',retry);
  });
}
const tabMotion = new WeakMap();
function slidePanel(panel,direction) {
  tabMotion.get(panel)?.stop();
  if (!window.TourMotion || document.body.classList.contains('motion-off') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('#siteTourLayer:not([hidden])')) {
    panel.style.removeProperty('opacity');
    panel.style.removeProperty('transform');
    return;
  }
  const distance = innerWidth<600 ? 10 : 16;
  const motion = TourMotion.animate(panel,{
    opacity:[.32,1],transform:['translateX('+(direction*distance)+'px)','none']
  },{duration:.24,ease:[.32,.72,0,1]});
  tabMotion.set(panel,motion);
}
function switchTab(button,selector,update) {
  const tabs=$$('button',button.parentElement);
  const old=tabs.findIndex(tab=>tab.classList.contains('active'));
  const next=tabs.indexOf(button);
  if(old===next)return;
  tabs.forEach(tab=>{
    tab.classList.toggle('active',tab===button);
    tab.setAttribute('aria-pressed',String(tab===button));
  });
  update();
  slidePanel($(selector),next>old?1:-1);
}
function render() {
  if(page!=='home')daily.profile();
  const previous = renderedPage;
  if(previous && page!==previous)window.scrollTo({top:0,behavior:'instant'});
  renderedPage = page;
  updateTrainerRoute();
  document.documentElement.classList.toggle('homework-view',page === 'homework');
  header();
  if ((page!=='pet' && location.hash==='#pet') || (page!=='anatomy' && location.hash==='#anatomy') || (page!=='animations' && location.hash==='#animations')){
    const url=new URL(location.href);
    if(url.hash==='#anatomy'&&url.searchParams.has('view')){
      for(const field of ['view','part','compare'])url.searchParams.delete(field);
    }
    history.replaceState(history.state,'',url.pathname+url.search);
  }
  if (page === 'home') renderHome();
  else if (page === 'anatomy' || page === 'animations') renderAnatomy();
  else if (page === 'pet') MemoPet.show(main,account?.username);
  else if (page === 'library') renderLibrary();
  else if (page === 'trainers') renderTrainers();
  else if (page === 'trainer') renderTrainer();
  else if (page === 'tutors' || page === 'homework' || page === 'notes') renderTutors();
  else if (page === 'study') renderStudy();
  else if (page === 'workshop') renderWorkshop('student');
  else if (page === 'teacher-workshop') renderWorkshop('teacher');
  else renderBuilder();

  if (previous===undefined || previous===page) return;
  const order=$$('[data-nav]').map(n=>n.dataset.nav);
  const from=order.indexOf(previous),to=order.indexOf(page);
  slidePanel(main,to>=0 && (from<0 || to<from)?-1:1);
}
function progressOwner(s,c){return c.sourceSetId||s.id;}
function mastered(s){return s.cards.filter(c=>(state.progress[progressOwner(s,c)]?.[c.id]||0)>=settings(s).repeats).length;}
function recordPackActivity(id,usedMode){if(!state.sets.some(set=>set.id===id))return;const now=Date.now(),items=Array.isArray(state.recentActivity)?state.recentActivity:[];items.push({setId:id,mode:['cards','learn','test'].includes(usedMode)?usedMode:'cards',at:now});state.recentActivity=items.filter(entry=>Number.isFinite(Number(entry.at))&&now-Number(entry.at)<30*86400000).slice(-200);save();}
function recentPackSummaries(){const cutoff=Date.now()-3*86400000,counts=new Map();for(const entry of state.recentActivity||[]){const at=Number(entry.at);if(!Number.isFinite(at)||at<cutoff)continue;const current=counts.get(entry.setId)||{count:0,last:0,mode:entry.mode};current.count++;if(at>=current.last){current.last=at;current.mode=entry.mode;}counts.set(entry.setId,current);}return [...counts].map(([id,activity])=>({set:state.sets.find(item=>item.id===id),...activity})).filter(item=>item.set).sort((a,b)=>b.count-a.count||b.last-a.last).slice(0,3);}
function homeModeFor(lastMode,fallback){const formats=state.studentSurvey?.formats||[];return formats.includes(lastMode)?lastMode:formats[0]||lastMode||fallback||'cards';}function startStudentSurvey(){studentSurveyStep=0;studentSurveyDraft={subjects:[...(state.studentSurvey?.subjects||[])],focus:state.studentSurvey?.focus||'practice',formats:[...(state.studentSurvey?.formats||[])]};renderStudentSurveyStep();$('#modal').showModal();}
function renderStudentSurveyStep(){const subjects=['Биология','Математика','Английский','История','География','Физика','Химия','Информатика'],focuses=[['practice','Больше практики и заданий'],['concepts','Понятные объяснения'],['progress','Отслеживание прогресса']],formats=[['cards','Карточки','Короткие вопросы и ответы'],['learn','Заучивание','Повторение того, что пока трудно'],['test','Тесты','Проверка знаний с вариантами']];const step=studentSurveyStep;const choices=step===0?subjects.map(value=>({id:value,label:value,detail:''})):step===1?focuses.map(([id,label])=>({id,label,detail:''})):formats.map(([id,label,detail])=>({id,label,detail}));const selected=step===0?studentSurveyDraft.subjects:step===1?[studentSurveyDraft.focus]:studentSurveyDraft.formats;$('#modalContent').innerHTML=`<section class="student-survey"><div class="survey-topline"><span>НАСТРОЙКА ОБУЧЕНИЯ</span><button type="button" class="survey-close" id="surveyClose" aria-label="Закрыть">×</button></div><div class="survey-progress" aria-label="Шаг ${step+1} из 3"><i style="width:${(step+1)*100/3}%"></i></div><small class="muted">Шаг ${step+1} из 3</small><h2>${['Какие предметы хочешь изучать?','Что для тебя сейчас важнее?','Как тебе удобнее учиться?'][step]}</h2><p class="muted">${['Можно выбрать несколько предметов. Потом их легко изменить.','Выбери то, что будет полезнее всего.','Отметь один, два или все три формата.'][step]}</p><div class="survey-choices ${step===1?'single':''}">${choices.map(item=>`<button type="button" class="survey-choice ${selected.includes(item.id)?'selected':''}" data-survey-choice="${esc(item.id)}" aria-pressed="${selected.includes(item.id)}"><span class="survey-check" aria-hidden="true">${selected.includes(item.id)?'✓':''}</span><strong>${esc(item.label)}</strong>${item.detail?`<small>${esc(item.detail)}</small>`:''}</button>`).join('')}</div><div class="survey-actions">${step?'<button type="button" class="button" id="surveyBack">Назад</button>':'<button type="button" class="text-btn" id="surveySkip">Пропустить</button>'}<span></span><button type="button" class="button primary" id="surveyNext">${step===2?'Сохранить':'Продолжить'}</button></div></section>`;$('#surveyClose').onclick=()=>$('#modal').close();$$('[data-survey-choice]').forEach(button=>button.onclick=()=>{const id=button.dataset.surveyChoice;if(step===0){studentSurveyDraft.subjects=studentSurveyDraft.subjects.includes(id)?studentSurveyDraft.subjects.filter(value=>value!==id):[...studentSurveyDraft.subjects,id];}else if(step===1)studentSurveyDraft.focus=id;else studentSurveyDraft.formats=studentSurveyDraft.formats.includes(id)?studentSurveyDraft.formats.filter(value=>value!==id):[...studentSurveyDraft.formats,id];renderStudentSurveyStep();});if($('#surveyBack'))$('#surveyBack').onclick=()=>{studentSurveyStep--;renderStudentSurveyStep();};if($('#surveySkip'))$('#surveySkip').onclick=()=>{state.studentSurvey={subjects:[],focus:'practice',formats:[],skipped:true};state.studentOnboarding='done';save();$('#modal').close();render();toast('Опрос можно пройти позже в настройках обучения.');};$('#surveyNext').onclick=()=>{const valid=step===0?studentSurveyDraft.subjects.length>0:step===2?studentSurveyDraft.formats.length>0:true;if(!valid){toast(step===0?'Выбери хотя бы один предмет.':'Выбери хотя бы один формат.');return;}if(step<2){studentSurveyStep++;renderStudentSurveyStep();return;}state.studentSurvey={...studentSurveyDraft,skipped:false};state.studentOnboarding='done';save();$('#modal').close();render();toast('Настройки обучения сохранены.');};}
function preferredSubjectRank(subject){const selected=state.studentSurvey?.subjects||[];const normalized=String(subject||'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');const index=selected.findIndex(value=>String(value).trim().toLocaleLowerCase('ru').replace(/ё/g,'е')===normalized);return index<0?selected.length+1:index;}
let tourAccountReady=false;function renderRecentHome(){if(tourAccountReady)requestAnimationFrame(()=>window.offerCourseTour?.());ensureCollectionPreferences();MemoraStudio.home();}
function renderHome(){if(page==='library'){renderLibrary();return;}renderRecentHome();}function renderSubjectFilters(includeGroups=true){const subjects=[...new Set(['Все предметы','Биология','Математика','Английский',...state.sets.map(s=>s.subject).filter(Boolean)])];const subjectButtons=subjects.map(subject=>`<button class="chip ${filter===subject?'active':''}" data-filter-subject="${esc(subject)}">${esc(subject)}</button>`);const groupButtons=includeGroups?state.groups.map(group=>`<button class="chip ${filter==='group:'+group.id?'active':''}" data-filter-subject="group:${esc(group.id)}">${esc(group.title)}</button>`):[];return [...subjectButtons,...groupButtons].join('');}function renderSets(target=$('#sets'),pathOverride=null){
 if(!target)return;
 const list=collectionVisibleSets(pathOverride);
 target.classList.toggle('set-list',collectionPreferences.view==='list');
 if(target.id==='sets')updateCollectionSummary(list.length);
 target.innerHTML=list.length?list.map(s=>{const art=setArt(s),artStyle=art?`--set-art:url('${art}');--set-avatar-art:url('${art}')`:'';return`<article class="set-choice ${selectedSetIds.includes(s.id)?'selected':''}"><button class="set-card" data-set="${esc(s.id)}" style="${coverStyle(s)};${artStyle}"><div class="set-head"><div class="subject-icon ${art?'generated-avatar':''}" style="--tint:${esc(s.tint)};${art?`--set-avatar-art:url('${art}')`:''}">${setSymbol(s.icon)}</div><span class="pill">${s.cards.length} карточек</span></div><h3>${esc(s.title)}</h3><p>${esc(s.subject)} · ${mastered(s)?'Освоено '+mastered(s)+' из '+s.cards.length:'Готов к новым открытиям'}</p><div class="set-bottom"><span><span class="tiny-avatar">Я</span> Твоя коллекция</span><span>${Math.round(mastered(s)/s.cards.length*100)||0}% изучено</span></div></button><button type="button" class="quickSetTool" data-drop-set="${esc(s.id)}" aria-label="Удалить набор «${esc(s.title)}»" title="Удалить набор">${MemoraStudio.icon('trash')}</button><button class="add-theme ${selectedSetIds.includes(s.id)?'selected':''}" data-toggle-set="${esc(s.id)}" aria-label="${selectedSetIds.includes(s.id)?'Убрать':'Добавить'} тему ${esc(s.title)}" aria-pressed="${selectedSetIds.includes(s.id)}">${selectedSetIds.includes(s.id)?'−':'＋'}</button></article>`;}).join(''):'<div class="empty"><strong>В этой подтеме пока нет наборов</strong><p>Добавь сюда набор карточек или выбери другую подтему.</p></div>';
 target.querySelectorAll('[data-set]').forEach(button=>button.onclick=()=>openStudy(button.dataset.set));
 target.querySelectorAll('[data-drop-set]').forEach(button=>button.onclick=()=>requestSetDeletion(button.dataset.dropSet));
 target.querySelectorAll('[data-toggle-set]').forEach(button=>button.onclick=()=>{const id=button.dataset.toggleSet;if(!selectedSetIds.includes(id)&&selectedSetIds.length>=3){toast('Для оглавления выбери не больше трёх тем');return;}selectedSetIds=selectedSetIds.includes(id)?selectedSetIds.filter(x=>x!==id):[...selectedSetIds,id];if(!localStorage.getItem('memora-merge-tip-seen')){localStorage.setItem('memora-merge-tip-seen','1');toast('Плюс добавляет тему к временному занятию или новому оглавлению.');}if(page==='library')renderLibrary();else renderHome();});
}async function refreshPublicSets(){try{const response=await apiFetch('/api/public-sets',{cache:'no-store'});if(!response.ok)throw Error('offline');const data=await response.json();publicSets=(Array.isArray(data.sets)?data.sets:[]).map(entry=>({...entry,set:{...entry.set,sharedModes:Array.isArray(entry.modes)?entry.modes:['cards','learn','test']}}));try{localStorage.setItem('memora-public-sets-v1',JSON.stringify(publicSets));}catch{}return true;}catch{try{const cached=JSON.parse(localStorage.getItem('memora-public-sets-v1')||'[]');if(Array.isArray(cached))publicSets=cached;}catch{}return false;}}
async function fetchPublicStructures(){const response=await apiFetch('/api/public-structures',{cache:'no-store'});if(!response.ok)throw Error('offline');const data=await response.json();publicStructures=Array.isArray(data.structures)?data.structures:[];try{localStorage.setItem('memora-public-structures-v1',JSON.stringify(publicStructures));}catch{}return publicStructures;}
function structurePackageFile(entry){const prefix='published-structure:'+entry.id+':',sets=(entry.sets||[]).map(row=>({...structuredClone(row.set),sourceId:prefix+row.sourceId}));return{version:2,subscriptionId:entry.id,structureVersion:entry.version,structure:{title:entry.title,path:entry.path,folders:entry.folders||[],avatars:entry.avatars||{}},libraryFolders:entry.folders||[],libraryAvatars:entry.avatars||{},sets,groups:[]};}
function normalizedSetText(value){return String(value||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru');}
function sameSetContent(left,right){if(normalizedSetText(left?.title)!==normalizedSetText(right?.title)||normalizedSetText(left?.subject)!==normalizedSetText(right?.subject))return false;const cards=set=>Array.isArray(set?.cards)?set.cards.map(card=>`${normalizedSetText(card.front)}\u241f${normalizedSetText(card.back)}`).sort():[];const a=cards(left),b=cards(right);return a.length>0&&a.length===b.length&&a.every((card,index)=>card===b[index]);}
function stableSetValue(value){if(Array.isArray(value))return value.map(stableSetValue);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableSetValue(value[key])]));return value;}function collectPublishablePaths(){const paths=new Map();for(const path of [...(state.libraryFolders||[]),...state.sets.map(libraryPathForSet)])for(const depth of [1,2])if(path.length>=depth){const prefix=path.slice(0,depth);paths.set(libraryPathKey(prefix),prefix);}return [...paths.values()].sort((a,b)=>a.length-b.length||a.join(' / ').localeCompare(b.join(' / '),'ru'));}
function makeStructurePackage(prefix){const folders=[...new Map([...state.libraryFolders||[],...Object.values(state.structureSubscriptions||{}).flatMap(subscription=>subscription.folderPaths||[]),...state.sets.map(libraryPathForSet)].filter(path=>prefix.every((part,index)=>path[index]===part)).map(path=>[libraryPathKey(path),path])).values()],sets=state.sets.filter(set=>prefix.every((part,index)=>libraryPathForSet(set)[index]===part)).map(set=>({sourceId:String(set.sourceId||set.id),set:structuredClone({...set,libraryPath:libraryPathForSet(set)})})),avatars={};for(const [key,id] of Object.entries(state.libraryAvatars||{})){try{const path=JSON.parse(key);if(prefix.every((part,index)=>path[index]===part))avatars[key]=id;}catch{}}return{title:prefix.at(-1),path:prefix,folders,avatars,sets};}
function structureSignature(value){const allowedSettings=['instruction','radius','fontSize','testCount','repeats','shuffle','motion','font','direction','testType','learnType','cardGradient','coverImage'];const folders=[...(value.folders||[])].map(path=>[...path]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));const sets=[...(value.sets||[])].map(row=>{const set=row.set||row;const settings={};for(const key of allowedSettings)if(set.settings&&key in set.settings)settings[key]=set.settings[key];return{sourceId:String(row.sourceId||set.sourceId||set.id||''),title:set.title||'',description:set.description||'',subject:set.subject||'',icon:set.icon||'',cards:(set.cards||[]).map(card=>({id:card.id,front:card.front,back:card.back,instruction:card.instruction})),libraryPath:set.libraryPath||[],settings};}).sort((a,b)=>a.sourceId.localeCompare(b.sourceId));return JSON.stringify({title:value.title||'',path:value.path||[],folders,avatars:value.avatars||{},sets});}
function schedulePublishedStructuresUpdate(){clearTimeout(structurePublishTimer);structurePublishTimer=setTimeout(()=>{structurePublishTimer=null;refreshOwnedPublishedStructures();},1100);}
async function refreshOwnedPublishedStructures(){if(account?.role!=='teacher'||serverAvailable!==true||!navigator.onLine)return;try{const entries=await fetchPublicStructures();for(const entry of entries.filter(item=>item.mine)){const structure=makeStructurePackage(entry.path||[]);if(structureSignature(structure)===structureSignature(entry))continue;const response=await apiFetch('/api/public-structures',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structure,targetRole:entry.role,publicationId:entry.id})});if(!response.ok)continue;const result=await response.json();if(result.structure){publicStructures=publicStructures.map(item=>item.id===entry.id?{...result.structure,mine:true}:item);}}try{localStorage.setItem('memora-public-structures-v1',JSON.stringify(publicStructures));}catch{}if((page==='teacher-workshop'||page==='workshop')&&$('#workshopStructures'))renderWorkshopLists('teacher');}catch{}}
function enhanceCollectionSelect(select){if(!select||select.dataset.enhanced==='true')return;select.dataset.enhanced='true';const wrapper=document.createElement('div');wrapper.className='memora-select';select.parentNode.insertBefore(wrapper,select);wrapper.append(select);select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.classList.add('memora-select-native');const trigger=document.createElement('button');trigger.type='button';trigger.className='memora-select-trigger';trigger.disabled=select.disabled;trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');const menu=document.createElement('div');menu.className='memora-select-menu';menu.setAttribute('role','listbox');menu.hidden=true;const label=select.getAttribute('aria-label')||select.closest('label')?.firstChild?.textContent?.trim();const sync=()=>{const option=select.options[select.selectedIndex];if(label){trigger.setAttribute('aria-label',label+' · '+(option?.textContent||''));menu.setAttribute('aria-label',label)}if(option?.dataset.caption)trigger.title=option.textContent;else trigger.removeAttribute('title');trigger.innerHTML=`<span>${esc(option?.dataset.caption||option?.textContent||'')}</span><i aria-hidden="true"></i>`;[...menu.children].forEach(item=>item.setAttribute('aria-selected',String(item.dataset.value===select.value)));};const rebuild=()=>{menu.replaceChildren();[...select.options].forEach(option=>{const item=document.createElement('button');item.type='button';item.className='memora-select-option';item.setAttribute('role','option');item.dataset.value=option.value;item.textContent=option.textContent;item.disabled=option.disabled;item.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync();menu.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus();};menu.append(item);});sync()};rebuild();select.addEventListener('optionschanged',rebuild);trigger.onclick=()=>{const open=menu.hidden;menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)(menu.querySelector('[aria-selected="true"]:not(:disabled)')||menu.querySelector('.memora-select-option:not(:disabled)'))?.focus();};trigger.onkeydown=event=>{if(event.key==='Escape'){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}else if(event.key==='ArrowDown'&&menu.hidden){event.preventDefault();menu.hidden=false;trigger.setAttribute('aria-expanded','true');(menu.querySelector('[aria-selected="true"]:not(:disabled)')||menu.querySelector('.memora-select-option:not(:disabled)'))?.focus();}};menu.addEventListener('keydown',event=>{const options=[...menu.querySelectorAll('.memora-select-option:not(:disabled)')],i=options.indexOf(document.activeElement);if(event.key==='Escape'){menu.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus();}else if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();options[(i+(event.key==='ArrowDown'?1:-1)+options.length)%options.length]?.focus();}else if(event.key==='Enter'||event.key===' '){event.preventDefault();document.activeElement?.click();}});wrapper.addEventListener('focusout',event=>{if(!wrapper.contains(event.relatedTarget)){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}});select.addEventListener('change',sync);wrapper.append(trigger,menu);sync();}
function openPublishStructureDialog(existingId=''){if(account?.role!=='teacher'){toast('Публиковать учебные структуры могут только преподаватели');return;}const choices=collectPublishablePaths();if(!choices.length){toast('Сначала собери класс или предмет в «Мои наборы»');return;}const existing=publicStructures.find(entry=>entry.id===existingId),defaultPath=existing?.path||choices[0],defaultRole=existing?.role||'student';$('#modalContent').innerHTML=`<h2>${existing?'Обновить учебную структуру':'Опубликовать класс или предмет'}</h2><p class="muted">В публикацию войдут все темы, подтемы, пустые папки и наборы карточек внутри выбранного уровня. Изменения в исходной структуре попадут ученикам при следующей синхронизации.</p><label class="field">Что опубликовать<select id="publishStructurePath">${choices.map(path=>`<option value="${esc(libraryPathKey(path))}" ${libraryPathKey(path)===libraryPathKey(defaultPath)?'selected':''}>${esc(path.join(' / '))}</option>`).join('')}</select></label><label class="field">Разместить в<select id="publishStructureAudience" class="collection-select"><option value="student" ${defaultRole==='student'?'selected':''}>Мастерская учеников</option><option value="teacher" ${defaultRole==='teacher'?'selected':''}>Мастерская преподавателей</option></select></label><p class="muted" id="publishStructureCount"></p><p id="publishStructureError" class="danger"></p><div class="toolbar"><button type="button" class="button" id="cancelPublishStructure">Отмена</button><button type="button" class="button primary" id="confirmPublishStructure">${existing?'Обновить публикацию':'Опубликовать структуру'}</button></div>`;$('#modal').showModal();enhanceCollectionSelect($('#publishStructureAudience'));const updateCount=()=>{const path=JSON.parse($('#publishStructurePath').value),pack=makeStructurePackage(path);$('#publishStructureCount').textContent=`Внутри: ${pack.sets.length} наборов · ${pack.folders.length} папок и подтем`;const match=publicStructures.find(entry=>entry.mine&&libraryPathKey(entry.path)===libraryPathKey(path)&&entry.role===$('#publishStructureAudience').value);$('#confirmPublishStructure').textContent=match?'Обновить публикацию':'Опубликовать структуру';};$('#publishStructurePath').onchange=updateCount;$('#publishStructureAudience').onchange=updateCount;updateCount();$('#cancelPublishStructure').onclick=()=>$('#modal').close();$('#confirmPublishStructure').onclick=async()=>{const path=JSON.parse($('#publishStructurePath').value),structure=makeStructurePackage(path),button=$('#confirmPublishStructure');if(!structure.sets.length){$('#publishStructureError').textContent='В выбранном разделе пока нет наборов с карточками.';return;}button.disabled=true;try{const response=await apiFetch('/api/public-structures',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structure,targetRole:$('#publishStructureAudience').value,publicationId:existingId})}),result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось опубликовать структуру');$('#modal').close();await fetchPublicStructures();render();toast('Структура опубликована. Ученики получат её целиком.');}catch(error){$('#publishStructureError').textContent=error.message;}finally{button.disabled=false;}};}
function publicStructureMarkup(role,includeMine=false){const list=publicStructures.filter(entry=>entry.role===role||(includeMine&&entry.mine));if(state.studentSurvey?.subjects?.length)list.sort((a,b)=>preferredSubjectRank(a.path?.[1]||a.subject)-preferredSubjectRank(b.path?.[1]||b.subject));if(!list.length)return'<div class="public-empty">Пока нет опубликованных структур.</div>';return `<div class="public-set-grid">${list.map(entry=>{const subscribed=!!state.structureSubscriptions?.[entry.id],count=(entry.sets||[]).length,packCount=(entry.sets||[]).reduce((total,row)=>total+(row.set?.cards?.length||0),0),manage=entry.mine&&account?.role==='teacher';return `<article class="public-set-card public-structure-card"><div class="public-set-meta"><span class="role-pill">${esc(entry.author||'Преподаватель')}</span><span class="pill">${count} наборов</span></div><h3>${esc(entry.title)}</h3><p>${esc((entry.path||[]).join(' / '))}</p><small>${packCount} карточек · обновлено ${new Date(entry.updatedAt).toLocaleDateString('ru-RU')}</small><div class="public-set-actions">${manage?`<button class="button primary small" data-update-structure="${esc(entry.id)}">Обновить</button><button class="button small" data-unpublish-structure="${esc(entry.id)}">Снять</button>`:`<button class="button small" data-download-structure="${esc(entry.id)}">Скачать файл</button>${account?`<button class="button primary small" data-install-structure="${esc(entry.id)}">${subscribed?'Открыть в «Моих наборах»':'Установить и открыть'}</button>`:''}`}</div>${!manage?'<small class="structure-download-note">Установи структуру, чтобы сразу открыть все её наборы в «Моих наборах».</small>':''}${!manage&&subscribed?'<small class="structure-sync-note">Автообновление включено</small>':''}</article>`;}).join('')}</div>`;}
async function applySubscribedStructure(entry,{silent=false}={}){
 state.structureSubscriptions||={};state.deletedStructureSubscriptionIds=(state.deletedStructureSubscriptionIds||[]).filter(id=>id!==entry.id);
 const oldSubscription=state.structureSubscriptions[entry.id]||{setIds:[],folderPaths:[]},prefix='published-structure:'+entry.id+':';
 const incoming=(entry.sets||[]).map(row=>({row,sourceId:prefix+row.sourceId})),desiredSources=new Set(incoming.map(item=>item.sourceId));
 const removed=state.sets.filter(set=>set.sourceStructureId===entry.id&&!desiredSources.has(set.sourceId));
 const removeSet=set=>{state.sets=state.sets.filter(item=>item.id!==set.id);state.deletedSetIds=[...new Set([...(state.deletedSetIds||[]),set.id])];delete state.progress[set.id];state.recentActivity=(state.recentActivity||[]).filter(item=>item.setId!==set.id);state.groups=(state.groups||[]).map(group=>({...group,setIds:(group.setIds||[]).filter(id=>id!==set.id)})).filter(group=>group.setIds.length);};
 for(const set of removed)removeSet(set);
 const touched=[];let added=0,updated=0,deduplicated=0;
 for(const {row,sourceId} of incoming){
  const remoteSet=structuredClone(row.set),remotePath=remoteSet.libraryPath||entry.path||[];
  const title=String(remoteSet.title||'').trim().toLocaleLowerCase('ru'),subject=String(remoteSet.subject||'').trim().toLocaleLowerCase('ru');
  const matches=state.sets.filter(set=>set.sourceId===sourceId||set.sourceStructureId===entry.id&&set.sourceStructureSetId===row.sourceId||String(set.title||'').trim().toLocaleLowerCase('ru')===title&&String(set.subject||'').trim().toLocaleLowerCase('ru')===subject&&libraryPathKey(libraryPathForSet(set))===libraryPathKey(remotePath)||sameSetContent(set,remoteSet));
  const existing=matches.find(set=>set.sourceId!==sourceId&&set.sourceStructureId!==entry.id)||matches.find(set=>set.sourceId===sourceId)||matches[0];
  if(existing&&matches.length>1){
   for(const duplicate of matches)if(duplicate!==existing){
    state.progress[existing.id]={...(state.progress[duplicate.id]||{}),...(state.progress[existing.id]||{})};
    state.recentActivity=(state.recentActivity||[]).map(item=>item.setId===duplicate.id?{...item,setId:existing.id}:item);
    state.groups=(state.groups||[]).map(group=>({...group,setIds:[...new Set((group.setIds||[]).map(id=>id===duplicate.id?existing.id:id))]}));
    removeSet(duplicate);deduplicated++;
   }
   state.groups=(state.groups||[]).map(group=>({...group,setIds:[...new Set(group.setIds||[])]})).filter(group=>group.setIds.length);
  }
  const id=existing?.id||uid(),next={...remoteSet,id,sourceId,sourceStructureId:entry.id,sourceStructureSetId:row.sourceId,sourceStructureRevision:Number(entry.version)||1,libraryPath:[...remotePath]};
  state.deletedSetIds=(state.deletedSetIds||[]).filter(deletedId=>deletedId!==id);
  if(!existing){state.sets.push(next);added++;}
  else{const newCards=new Set(next.cards.map(card=>card.id));for(const card of existing.cards)if(!newCards.has(card.id)||(()=>{const replacement=next.cards.find(item=>item.id===card.id);return replacement&&(replacement.front!==card.front||replacement.back!==card.back);})())delete state.progress[id]?.[card.id];if(JSON.stringify(stableSetValue(existing))!==JSON.stringify(stableSetValue(next)))updated++;state.sets[state.sets.indexOf(existing)]=next;}
  touched.push(id);
 }
 const folders=entry.folders||[],avatars=entry.avatars||{};state.structureSubscriptions[entry.id]={version:Number(entry.version)||1,setIds:touched,folderPaths:folders,avatars,sourcePath:entry.path||[],updatedAt:entry.updatedAt};
 const changed=added>0||updated>0||removed.length>0||deduplicated>0||Number(oldSubscription.version)!==Number(entry.version);
 if(changed){save();if(account&&serverAvailable!==false)await syncAccount(true);if(!silent)toast(`${added?`Добавлено ${added} наборов`:''}${updated?`${added||deduplicated?' · ':''}Обновлено ${updated}`:''}${removed.length?`${added||updated||deduplicated?' · ':''}Удалено ${removed.length}`:''}${deduplicated?`${added||updated||removed.length?' · ':''}Объединено повторов: ${deduplicated}`:''}${!added&&!updated&&!removed.length&&!deduplicated?'Структура уже актуальна':''}`);}
 return changed;
}
async function syncSubscribedStructures(){if(structureSyncPromise)return structureSyncPromise;structureSyncPromise=(async()=>{const subscriptions=Object.keys(state.structureSubscriptions||{});if(!subscriptions.length)return false;let entries;try{entries=await fetchPublicStructures();}catch{return false;}let changed=false;for(const id of subscriptions){const entry=entries.find(item=>item.id===id);if(entry)changed=(await applySubscribedStructure(entry,{silent:true}))||changed;else{for(const set of state.sets.filter(item=>item.sourceStructureId===id)){state.sets=state.sets.filter(item=>item.id!==set.id);state.deletedSetIds=[...new Set([...(state.deletedSetIds||[]),set.id])];delete state.progress[set.id];state.recentActivity=(state.recentActivity||[]).filter(item=>item.setId!==set.id);}delete state.structureSubscriptions[id];state.deletedStructureSubscriptionIds=[...new Set([...(state.deletedStructureSubscriptionIds||[]),id])];changed=true;}}if(changed){save();if(account&&serverAvailable!==false)await syncAccount(true);if(page==='library')renderLibrary();}return changed;})().finally(()=>{structureSyncPromise=null;});return structureSyncPromise;}
async function installPublicStructure(id){const entry=publicStructures.find(item=>item.id===id);if(!entry)return;if(!account){toast('Войди в аккаунт, чтобы установить структуру');return;}await applySubscribedStructure(entry);ensureLibraryState();openLibraryPath(entry.path||[]);go('library');}function downloadPublicStructure(id){const entry=publicStructures.find(item=>item.id===id);if(!entry)return;download(structurePackageFile(entry),entry.title||'Учебная структура');}
async function unpublishPublicStructure(id){try{const response=await apiFetch('/api/public-structures/'+encodeURIComponent(id),{method:'DELETE'}),result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось снять публикацию');await fetchPublicStructures();render();toast('Публикация структуры снята; подписанные копии удалятся при следующей синхронизации');}catch(error){toast(error.message);}}
const publicModeLabels={cards:'Карточки',learn:'Заучивание',test:'Тест'};
function publicBucketMarkup(role){const list=publicSets.filter(entry=>entry.role===role),heading=role==='teacher'?'От преподавателей':'Мастерская учеников';if(state.studentSurvey?.subjects?.length)list.sort((a,b)=>preferredSubjectRank(a.set?.subject)-preferredSubjectRank(b.set?.subject));if(!list.length)return `<div class="public-empty">${publicSets.length?'Пока нет опубликованных наборов в этом разделе.':'Общий каталог загрузится при подключении к локальному серверу.'}</div>`;return `<div class="public-set-grid">${list.map(entry=>`<article class="public-set-card"><div class="public-set-meta"><span class="role-pill">${entry.authorRole==='teacher'?'Преподаватель':'Ученик'}</span><span class="pill">${entry.set.cards.length} карточек</span></div><h3>${esc(entry.title)}</h3><p>${esc(entry.set.subject||'Учебный набор')} · ${esc(entry.author||'Автор')}</p><small>Доступны: ${entry.modes.map(id=>publicModeLabels[id]).filter(Boolean).join(' · ')}</small><div class="public-set-actions"><button class="button primary small" data-open-public="${esc(entry.set.id)}">Открыть</button><button class="button small" data-download-public="${esc(entry.id)}">Скачать</button>${entry.mine?'<button class="text-btn danger" data-unpublish="'+esc(entry.id)+'">Снять</button>':''}</div></article>`).join('')}</div>`;}
function bindPublicActions(root=document){$$('[data-open-public]',root).forEach(button=>button.onclick=()=>openStudy(button.dataset.openPublic));$$('[data-download-public]',root).forEach(button=>button.onclick=()=>downloadPublicSet(button.dataset.downloadPublic));$$('[data-unpublish]',root).forEach(button=>button.onclick=()=>unpublishPublicSet(button.dataset.unpublish));}

function canPublishToRole(role){return account?.role===role||(role==='student'&&account?.role==='teacher');}
function renderWorkshop(role='student'){
 const pageForRole=role==='teacher'?'teacher-workshop':'workshop',roleLabel=role==='teacher'?'преподавателей':'учеников',canManage=canPublishToRole(role);
 main.innerHTML='<div class="page-top"><div><div class="eyebrow">ОБЩИЙ ДОСТУП</div><h1>Мастерская '+roleLabel+'</h1><p>'+(role==='teacher'?'Материалы преподавателей для карточек, тестов и заучивания.':'Работы учеников, которыми можно поделиться с другими.')+'</p>'+(!account?'<p class="muted">Публиковать наборы можно после входа в аккаунт.</p>':'')+'</div>'+(canManage?'<button class="button primary" id="workshopCreate">＋ Создать набор</button>':'')+'</div>'+(canManage?'<div class="panel"><div class="section-title"><div><h2>Мои наборы</h2><p class="muted">Выбирай режимы и делись готовым набором с другими.</p></div></div><div id="workshopSets"></div></div>':'')+'<div class="panel"><div class="section-title"><div><h2>Учебные структуры</h2><p class="muted">Класс или предмет целиком: темы, подтемы и наборы карточек.</p></div></div><div id="workshopStructures"></div></div><div class="panel"><div class="section-title"><div><h2>Опубликовано '+roleLabel+'</h2><p class="muted">Открывай отдельные наборы или скачивай их для импорта.</p></div></div><div id="workshopPublicList"></div></div>';
 if(canManage){
  const create=$('#workshopCreate'),actions=document.createElement('div'),exportButton=document.createElement('button');actions.className='workshop-actions';create.replaceWith(actions);actions.append(create);create.onclick=()=>openBuilder();
  if(role==='teacher'&&account&&account.role==='teacher'){const structureButton=document.createElement('button');structureButton.type='button';structureButton.className='button primary small';structureButton.textContent='＋ Опубликовать класс или предмет';structureButton.onclick=()=>openPublishStructureDialog();actions.append(structureButton);}
  exportButton.type='button';exportButton.className='button primary small workshop-export';exportButton.innerHTML='<span aria-hidden="true">⇩</span> Экспорт';exportButton.title='Скачать мои наборы в JSON';exportButton.setAttribute('aria-label','Скачать мои наборы в JSON');exportButton.onclick=()=>{if(!state.sets.length){toast('Пока нечего экспортировать');return;}download({version:1,sets:state.sets},role==='teacher'?'Наборы преподавателя':'Наборы ученика');};actions.append(exportButton);
 }
 renderWorkshopLists(role);Promise.all([refreshPublicSets(),fetchPublicStructures().catch(()=>null)]).then(()=>{if(page===pageForRole){renderWorkshopLists(role);syncSubscribedStructures();}});
}function startPublishFlow(role){if(!canPublishToRole(role))return;publishAfterDraft=true;publishReturnPage=role==='teacher'?'teacher-workshop':'workshop';openBuilder();}function renderWorkshopLists(role='student'){
 const pageForRole=role==='teacher'?'teacher-workshop':'workshop';if(page!==pageForRole)return;
 if(canPublishToRole(role)&&$('#workshopSets')){
  const mine=[...state.sets].sort((a,b)=>preferredSubjectRank(a.subject)-preferredSubjectRank(b.subject)).map(set=>{const published=publicSets.find(entry=>entry.mine&&entry.sourceSetId===set.id&&entry.role===role);return '<div class="workshop-row"><div><strong>'+esc(set.title)+'</strong><small>'+set.cards.length+' карточек · '+esc(set.subject)+'</small></div><div class="toolbar"><button class="button small" data-open-local="'+esc(set.id)+'">Открыть</button><button class="button primary small" data-publish-local="'+esc(set.id)+'">'+(published?'Обновить публикацию':'Опубликовать')+'</button>'+(published?'<button class="button small" data-unpublish="'+esc(published.id)+'">Снять</button>':'')+'</div></div>';}).join('');
  $('#workshopSets').innerHTML=mine||'<p class="public-empty">Создай первый набор в конструкторе.</p>';
  $$('[data-open-local]').forEach(button=>button.onclick=()=>openStudy(button.dataset.openLocal));
  $$('[data-publish-local]').forEach(button=>button.onclick=()=>openPublishDialog(button.dataset.publishLocal));
  $$('[data-unpublish]',$('#workshopSets')).forEach(button=>button.onclick=()=>unpublishPublicSet(button.dataset.unpublish));
 }
 $('#workshopStructures').innerHTML=publicStructureMarkup(role,role==='teacher'&&account?.role==='teacher');
 $$('[data-update-structure]').forEach(button=>button.onclick=()=>openPublishStructureDialog(button.dataset.updateStructure));
 $$('[data-unpublish-structure]').forEach(button=>button.onclick=()=>unpublishPublicStructure(button.dataset.unpublishStructure));
 $$('[data-download-structure]').forEach(button=>button.onclick=()=>downloadPublicStructure(button.dataset.downloadStructure));
 $$('[data-install-structure]').forEach(button=>button.onclick=()=>installPublicStructure(button.dataset.installStructure));
 $('#workshopPublicList').innerHTML=publicBucketMarkup(role);bindPublicActions($('#workshopPublicList'));
 $$('[data-refresh-catalog]').forEach(button=>button.onclick=()=>loadWorkshopCatalog(role));
 if(canPublishToRole(role)&&!$('#workshopAddPublish')){
  const add=document.createElement('button');add.type='button';add.className='icon-btn add-publication-icon';add.id='workshopAddPublish';add.textContent='+';add.title='Добавить набор для публикации';add.setAttribute('aria-label','Добавить набор для публикации');$('#workshopPublicList').closest('.panel').querySelector('.section-title').append(add);add.onclick=()=>startPublishFlow(role);
 }
}function addPublishAudienceControl(defaultAudience){const label=document.createElement('label'),select=document.createElement('select');label.className='field';label.textContent='Разместить в';select.id='publishAudience';select.className='collection-select';const choices=account?.role==='teacher'?[['teacher','Мастерская преподавателей'],['student','Мастерская учеников']]:[['student','Мастерская учеников']];for(const [value,title] of choices){const option=document.createElement('option');option.value=value;option.textContent=title;select.append(option);}select.value=account?.role==='teacher'?defaultAudience:'student';if(account?.role!=='teacher')select.disabled=true;label.append(select);document.querySelector('.publish-modes').before(label);enhanceCollectionSelect(select);}
function openPublishDialog(initialSetId=''){if(!account){toast('Войди в аккаунт, чтобы публиковать наборы');return;}if(!state.sets.length){toast('Сначала создай набор карточек');return;}const selected=initialSetId||state.sets[0].id;$('#modalContent').innerHTML=`<h2>Опубликовать набор</h2><p class="muted">Выбери набор и режимы, которые будут доступны другим. В локальном предпросмотре публикация видна пользователям этого сервера.</p><label class="field">Набор<select id="publishSetChoice">${state.sets.map(set=>`<option value="${esc(set.id)}" ${set.id===selected?'selected':''}>${esc(set.title)}</option>`).join('')}</select></label><div class="publish-modes"><strong>Открыть другим</strong><label class="check-field"><input type="checkbox" value="cards" checked>Карточки</label><label class="check-field"><input type="checkbox" value="learn" checked>Заучивание</label><label class="check-field"><input type="checkbox" value="test" checked>Тест</label></div><p id="publishError" class="danger"></p><div class="toolbar"><button type="button" class="button" id="cancelPublish">Отмена</button><button type="button" class="button primary" id="confirmPublish">Опубликовать</button></div>`;addPublishAudienceControl(account?.role==='teacher'&&page==='workshop'?'student':'teacher');$('#modal').showModal();const updateModes=()=>{const setId=$('#publishSetChoice').value,audience=$('#publishAudience').value,existing=publicSets.find(entry=>entry.mine&&entry.sourceSetId===setId&&entry.role===audience);$$('.publish-modes input[type=checkbox]').forEach(box=>box.checked=existing?existing.modes.includes(box.value):true);$('#confirmPublish').textContent=existing?'Обновить публикацию':'Опубликовать';};$('#publishSetChoice').onchange=updateModes;$('#publishAudience').onchange=updateModes;updateModes();$('#cancelPublish').onclick=()=>$('#modal').close();$('#confirmPublish').onclick=async()=>{const set=state.sets.find(item=>item.id===$('#publishSetChoice').value),modes=$$('.publish-modes input:checked').map(box=>box.value),button=$('#confirmPublish');if(!set||!modes.length){$('#publishError').textContent='Выбери хотя бы один режим.';return;}button.disabled=true;try{const response=await apiFetch('/api/public-sets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({set,modes,targetRole:document.querySelector('#publishAudience').value})}),result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось опубликовать набор');$('#modal').close();await refreshPublicSets();render();toast('Набор опубликован для пользователей сервера.');}catch(error){$('#publishError').textContent=error?.name==='AbortError'?'Сервер мастерской не ответил за 45 секунд. Публикация могла сохраниться; обнови мастерскую перед повтором.':error.message;}finally{button.disabled=false;}};}
async function unpublishPublicSet(id){try{const response=await apiFetch('/api/public-sets/'+encodeURIComponent(id),{method:'DELETE'}),result=await response.json();if(!response.ok)throw Error(result.error||'Не удалось снять публикацию');await refreshPublicSets();render();toast('Публикация снята');}catch(error){toast(error.message);}}
function downloadPublicSet(id){const entry=publicSets.find(item=>item.id===id);if(!entry)return;const set=structuredClone(entry.set);delete set.sharedModes;download({version:1,sets:[set]},set.title);}
function createOutline(){if(selectedSetIds.length!==3){toast('Выбери ровно три темы для оглавления');return;}$('#modalContent').innerHTML=`<h2>Новое оглавление</h2><p>${state.sets.filter(s=>selectedSetIds.includes(s.id)).map(s=>esc(s.title)).join(' · ')}</p><label class="field">Название оглавления<input id="outlineTitle" maxlength="60" placeholder="Например, Моя подготовка"></label><div class="toolbar"><button class="button" id="cancelOutline">Отмена</button><button class="button primary" id="saveOutline">Сохранить оглавление</button></div>`;$('#modal').showModal();$('#cancelOutline').onclick=()=>$('#modal').close();$('#saveOutline').onclick=()=>{const title=$('#outlineTitle').value.trim();if(!title){toast('Введи название оглавления');return;}state.groups.push({id:uid(),title,setIds:[...selectedSetIds]});selectedSetIds=[];filter='group:'+state.groups.at(-1).id;save();$('#modal').close();renderHome();toast('Оглавление создано');};}
let sessionBuilderSelection=new Map(),sessionBuilderMode='cards',sessionOpenFolders=new Set(),sessionOpenPacks=new Set();
function sessionCardNoun(value){const n=Math.abs(Number(value))%100,last=n%10;return n>10&&n<20?'карточек':last===1?'карточка':last>1&&last<5?'карточки':'карточек';}
function sessionSetNoun(value){const n=Math.abs(Number(value))%100,last=n%10;return n>10&&n<20?'наборов':last===1?'набор':last>1&&last<5?'набора':'наборов';}
function sessionSelectionTree(){const root={children:new Map(),sets:[]};for(const set of state.sets){if(!Array.isArray(set.cards)||!set.cards.length)continue;let level=root.children,path=libraryPathForSet(set);for(let i=0;i<path.length;i++){const label=path[i];if(!level.has(label))level.set(label,{label,path:path.slice(0,i+1),children:new Map(),sets:[]});const node=level.get(label);if(i===path.length-1)node.sets.push(set);else level=node.children;}}return root.children;}
function sessionFolderStats(node){const packs=[...node.sets,...[...node.children.values()].flatMap(child=>sessionFolderPacks(child))],total=packs.reduce((sum,set)=>sum+set.cards.length,0),selected=packs.reduce((sum,set)=>sum+(sessionBuilderSelection.get(set.id)?.size||0),0);return{total,selected};}
function sessionFolderPacks(node){return [...node.sets,...[...node.children.values()].flatMap(child=>sessionFolderPacks(child))];}
function renderSessionBuilder(){
 const root=sessionSelectionTree(),selectedCount=[...sessionBuilderSelection.values()].reduce((sum,items)=>sum+items.size,0),selectedPacks=[...sessionBuilderSelection.values()].filter(items=>items.size).length,modeLabels={cards:'Карточки',learn:'Заучивание',test:'Тест'};
 const renderPacks=sets=>sets.slice().sort((a,b)=>a.title.localeCompare(b.title,'ru')).map(set=>{const picked=sessionBuilderSelection.get(set.id)||new Set(),all=picked.size===set.cards.length,partial=picked.size>0&&!all,open=sessionOpenPacks.has(set.id);return `<article class="session-pack"><div class="session-pack-head"><label class="session-check-row session-pack-select"><input type="checkbox" data-session-set="${esc(set.id)}" ${all?'checked':''} ${partial?'data-partial="true"':''}><span class="session-checkbox" aria-hidden="true"></span><span class="session-pack-avatar">${libraryAvatarMarkup(libraryPathForSet(set))}</span><span class="session-item-copy"><strong>${esc(set.title)}</strong><small>${set.cards.length} карточек · ${esc(set.subject||'Другой предмет')}</small></span></label><button type="button" class="session-pack-toggle" data-session-pack-toggle="${esc(set.id)}" aria-expanded="${open}" aria-label="${open?'Скрыть':'Показать'} карточки набора ${esc(set.title)}"><span class="session-chevron" aria-hidden="true"></span></button></div><div class="session-card-list" ${open?'':'hidden'}>${set.cards.map((card,index)=>{const checked=picked.has(index);return `<label class="session-check-row session-card-option"><input type="checkbox" data-session-card-set="${esc(set.id)}" data-session-card-index="${index}" ${checked?'checked':''}><span class="session-checkbox" aria-hidden="true"></span><span class="session-card-copy"><strong>${esc(card.front||`Карточка ${index+1}`)}</strong><small>${esc(card.back||'')}</small></span></label>`;}).join('')}</div></article>`;}).join('');
 const renderNodes=nodes=>[...nodes.values()].sort((a,b)=>a.label.localeCompare(b.label,'ru')).map(node=>{const key=libraryPathKey(node.path),stats=sessionFolderStats(node),open=sessionOpenFolders.has(key),children=renderNodes(node.children),packs=renderPacks(node.sets);return `<details class="session-folder" data-session-folder-row="${esc(key)}" ${open?'open':''}><summary><label class="session-check-row session-folder-select"><input type="checkbox" data-session-folder="${esc(key)}" ${stats.selected===stats.total?'checked':''} ${stats.selected>0&&stats.selected<stats.total?'data-partial="true"':''}><span class="session-checkbox" aria-hidden="true"></span><span class="session-folder-avatar">${libraryNodeAvatar(node.path)}</span><span class="session-item-copy"><strong>${esc(node.label)}</strong><small>${stats.selected&&stats.selected<stats.total?`${stats.selected} из ${stats.total} карточек`:`${stats.total} карточек`}</small></span></label><span class="session-chevron" aria-hidden="true"></span></summary>${children||packs?`<div class="session-folder-content">${children}${packs}</div>`:''}</details>`;}).join('');
 $('#modalContent').innerHTML=`<section class="session-builder"><div class="session-builder-heading"><span class="eyebrow">ВРЕМЕННОЕ ЗАНЯТИЕ</span><h2>Собери занятие из своих наборов</h2><p>Выбирай целые папки и наборы или раскрывай наборы, чтобы отметить отдельные карточки. Ничего не копируется и не сохраняется как новый набор.</p></div><div class="session-builder-tools"><button type="button" class="button small" id="sessionSelectAll">Выбрать всё</button><button type="button" class="button small" id="sessionClear">Снять выбор</button><span class="session-selection-count">${selectedCount} ${sessionCardNoun(selectedCount)} · ${selectedPacks} ${sessionSetNoun(selectedPacks)}</span></div><div class="session-tree">${renderNodes(root)||'<div class="session-empty">Пока нет наборов с карточками. Создай или импортируй набор в «Мои наборы».</div>'}</div><fieldset class="session-mode-picker"><legend>Формат занятия</legend><div class="session-mode-options">${[['cards','Карточки','Просматривай и переворачивай'],['learn','Заучивание','Повторяй, пока не запомнишь'],['test','Тест','Проверь себя по вопросам']].map(([id,title,copy])=>`<label class="session-mode-option ${sessionBuilderMode===id?'active':''}"><input type="radio" name="sessionMode" value="${id}" ${sessionBuilderMode===id?'checked':''}><span class="session-mode-icon" aria-hidden="true">${id==='cards'?'▤':id==='learn'?'✦':'✓'}</span><span><strong>${title}</strong><small>${copy}</small></span><i aria-hidden="true"></i></label>`).join('')}</div></fieldset><p class="session-builder-hint" id="sessionBuilderHint">${sessionBuilderMode==='test'&&selectedCount<2?'Для теста выбери минимум 2 карточки.':'Занятие будет доступно только до выхода из него.'}</p><div class="session-builder-actions"><button type="button" class="button" id="sessionBuilderCancel">Отмена</button><button type="button" class="button primary" id="sessionBuilderStart" ${selectedCount<(sessionBuilderMode==='test'?2:1)?'disabled':''}>Начать ${modeLabels[sessionBuilderMode].toLocaleLowerCase('ru')}</button></div></section>`;
 $$('[data-session-folder-row]').forEach(details=>details.addEventListener('toggle',()=>{const key=details.dataset.sessionFolderRow;if(details.open)sessionOpenFolders.add(key);else sessionOpenFolders.delete(key);}));
 $$('[data-session-folder]').forEach(input=>{input.indeterminate=input.dataset.partial==='true';input.onclick=event=>event.stopPropagation();input.onchange=()=>{const path=JSON.parse(input.dataset.sessionFolder),sets=state.sets.filter(set=>path.every((part,index)=>libraryPathForSet(set)[index]===part));for(const set of sets)sessionBuilderSelection.set(set.id,input.checked?new Set(set.cards.map((_,index)=>index)):new Set());for(const set of sets)if(!sessionBuilderSelection.get(set.id).size)sessionBuilderSelection.delete(set.id);renderSessionBuilder();};});
 $$('[data-session-set]').forEach(input=>{input.indeterminate=input.dataset.partial==='true';input.onchange=()=>{const set=state.sets.find(item=>item.id===input.dataset.sessionSet);if(!set)return;if(input.checked)sessionBuilderSelection.set(set.id,new Set(set.cards.map((_,index)=>index)));else sessionBuilderSelection.delete(set.id);renderSessionBuilder();};});
 $$('[data-session-card-set]').forEach(input=>input.onchange=()=>{const set=state.sets.find(item=>item.id===input.dataset.sessionCardSet),cardIndex=Number(input.dataset.sessionCardIndex);if(!set||!Number.isInteger(cardIndex))return;const picked=new Set(sessionBuilderSelection.get(set.id)||[]);if(input.checked)picked.add(cardIndex);else picked.delete(cardIndex);if(picked.size)sessionBuilderSelection.set(set.id,picked);else sessionBuilderSelection.delete(set.id);renderSessionBuilder();});
 $$('[data-session-pack-toggle]').forEach(button=>button.onclick=()=>{const id=button.dataset.sessionPackToggle;if(sessionOpenPacks.has(id))sessionOpenPacks.delete(id);else sessionOpenPacks.add(id);renderSessionBuilder();});
 $('#sessionSelectAll').onclick=()=>{for(const set of state.sets)if(Array.isArray(set.cards)&&set.cards.length)sessionBuilderSelection.set(set.id,new Set(set.cards.map((_,index)=>index)));renderSessionBuilder();};$('#sessionClear').onclick=()=>{sessionBuilderSelection.clear();renderSessionBuilder();};
 $$('[name="sessionMode"]').forEach(input=>input.onchange=()=>{sessionBuilderMode=input.value;renderSessionBuilder();});$('#sessionBuilderCancel').onclick=()=>$('#modal').close();$('#sessionBuilderStart').onclick=startSessionBuilder;
}
function openSessionBuilder(){pendingLibraryDelete='';pendingLibraryDeleteAt=0;sessionBuilderSelection=new Map();sessionBuilderMode='cards';sessionOpenFolders=new Set();sessionOpenPacks=new Set();const firstSet=state.sets.find(set=>Array.isArray(set.cards)&&set.cards.length),first=firstSet?libraryPathForSet(firstSet):null;if(first?.length)sessionOpenFolders.add(libraryPathKey(first.slice(0,1)));renderSessionBuilder();$('#modal').classList.add('session-builder-dialog');$('#modal').showModal();}
function startSessionBuilder(){const chosen=state.sets.filter(set=>(sessionBuilderSelection.get(set.id)?.size||0)>0),cards=chosen.flatMap(set=>[...sessionBuilderSelection.get(set.id)].sort((a,b)=>a-b).map(index=>({...set.cards[index],sourceSetId:set.id}))).filter(card=>card.front&&card.back);if(cards.length<(sessionBuilderMode==='test'?2:1)){toast(sessionBuilderMode==='test'?'Для теста выбери минимум 2 карточки':'Выбери хотя бы одну карточку');return;}const subjects=[...new Set(chosen.map(set=>set.subject).filter(Boolean))],names=chosen.map(set=>set.title);combinedSet={id:'__combined__',title:'Сборное занятие',subject:subjects.join(' · ')||'Мои наборы',description:names.join(' · '),icon:'✦',tint:'#261416',settings:{...defaults,...settings(chosen[0]),testCount:Math.min(settings(chosen[0]).testCount,cards.length)},cards};activeId='__combined__';selectedSetIds=[];page='study';mode=sessionBuilderMode;for(const set of chosen)recordPackActivity(set.id,mode);index=0;session=null;$('#modal').close();$('#modal').classList.remove('session-builder-dialog');applyTheme(combinedSet);render();}
$('#modal').addEventListener('close',()=>$('#modal').classList.remove('session-builder-dialog'));
function chooseCombinedMode(){const chosen=state.sets.filter(s=>selectedSetIds.includes(s.id));if(chosen.length<2){toast('Выбери минимум две темы');return;}const modes=[['cards','Карточки'],['learn','Заучивание'],['test','Тест']];$('#modalContent').innerHTML=`<h2>Объединённое занятие</h2><p>${chosen.map(s=>esc(s.title)).join(' + ')} · ${chosen.reduce((n,s)=>n+s.cards.length,0)} карточек</p><p class="muted">Объединение действует только на время занятия. Выбери режим:</p><div class="toolbar">${modes.map(([id,label])=>`<button class="button primary" data-combined-mode="${id}">${label}</button>`).join('')}</div><button class="text-btn" id="cancelCombined" style="margin-top:20px">Отмена</button>`;$('#modal').showModal();$('#cancelCombined').onclick=()=>$('#modal').close();$$('[data-combined-mode]').forEach(b=>b.onclick=()=>{combinedSet={id:'__combined__',title:chosen.map(s=>s.title.replace(/^Биология:\s*/i,'')).join(' + '),subject:'Биология',description:chosen.map(s=>s.title).join(' · '),icon:'✧',tint:'#261416',settings:{...defaults,...settings(chosen[0])},cards:chosen.flatMap(s=>s.cards.map(c=>({...c,sourceSetId:s.id})))};activeId='__combined__';selectedSetIds=[];page='study';mode=b.dataset.combinedMode;for(const set of chosen)recordPackActivity(set.id,mode);index=0;session=null;$('#modal').close();applyTheme(combinedSet);render();});}
function openStudy(id,nextMode='cards'){if(String(id).startsWith('public:'))publicReturnPage=page==='workshop'||page==='teacher-workshop'?page:'home';activeId=id;page='study';const target=current(),allowed=target?.sharedModes;mode=allowed&&!allowed.includes(nextMode)?allowed[0]:nextMode;recordPackActivity(id,mode);index=0;session=null;applyTheme(target);render();}

function renderStudy(){const s=current();if(!s){go('home');return;}const available=s.sharedModes||['cards','learn','test'],sample=MemoraStudio.samples.includes(s),isPublic=sample||String(s.id).startsWith('public:');main.innerHTML=`<button class="text-btn back" id="backLibrary">${sample?'На главную':isPublic?'К общим наборам':'Мои наборы'}</button><div class="page-top"><div><div class="eyebrow">${esc(s.subject)} · ${s.cards.length} КАРТОЧЕК</div><h1>${esc(s.title)}</h1><p>${esc(s.description)}</p></div><div class="toolbar">${isPublic?'':'<button class="button small" id="editSet">Настроить</button>'}<button class="button small" id="exportSet">${sample?'В мои наборы':isPublic?'Скачать набор':'Экспорт'}</button>${state.sets.includes(s)?'<button class="editAction" id="studyDelete" aria-label="Удалить набор" title="Удалить набор">'+MemoraStudio.icon('trash')+'<span>Удалить</span></button>':''}</div></div><div class="tabs">${[['cards','<svg class="mode-card-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="13" height="15" rx="2"/><path d="M8 8h7M8 11h7M8 14h4"/><path d="M18 7h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-1"/></svg> Карточки'],['learn','✦ Заучивание'],['test','✓ Тест']].filter(([id])=>available.includes(id)).map(([id,t])=>`<button data-mode="${id}" aria-pressed="${mode===id}" class="${mode===id?'active':''}">${t}</button>`).join('')}</div><div id="studyContent"></div>`;$('#backLibrary').onclick=()=>sample?go('home'):isPublic?go(publicReturnPage||'home'):go('library');if($('#editSet'))$('#editSet').onclick=()=>openBuilder(s.id);if($('#studyDelete'))$('#studyDelete').onclick=()=>requestSetDeletion(s.id);$('#exportSet').onclick=()=>sample?MemoraStudio.copy(s):download({version:1,sets:[s]},s.title);$$('[data-mode]').forEach(b=>b.onclick=()=>switchTab(b,'#studyContent',()=>{
  mode=b.dataset.mode;session=null;recordPackActivity(s.id,mode);renderStudyContent();
}));renderStudyContent();}
function renderStudyContent(){if(mode==='cards')renderCards();else if(mode==='learn')renderLearn();else renderTest();}
function flashMarkup(front,back,theme=current()){const background=`style="--card-wash:${cardGradient(theme)}"`;return `<button class="flashcard" aria-label="${esc(front)}. Показать ответ" aria-pressed="false"><span class="card-inner"><span class="card-face" ${background}><span class="card-label">ВОПРОС</span><span class="card-text">${esc(front)}</span><span class="card-hint">Нажми, чтобы увидеть ответ</span></span><span aria-hidden="true" class="card-face back-face" ${background}><span class="card-label">ОТВЕТ</span><span class="card-text">${esc(back)}</span><span class="card-hint">Нажми, чтобы вернуться</span></span></span></button>`;}
function bindFlip(f=$('.flashcard'),onReveal){if(f)f.onclick=()=>{
 const flipped=f.classList.toggle('flipped');
 if(flipped){
   if(onReveal)onReveal();
   else if(page==='study'&&mode==='cards')daily.count([daily.id(current(),current().cards[index])]);
 }
 f.setAttribute('aria-pressed',String(flipped));
 for(const side of f.querySelectorAll('.card-face')){
   const visible=side.classList.contains('back-face')===flipped;
   side.setAttribute('aria-hidden',String(!visible));
   if(visible)f.setAttribute('aria-label',side.querySelector('.card-text').textContent+(flipped?'. Показать вопрос':'. Показать ответ'));
 }
 };}
function cardTask(card,set){
  const source=card.sourceSetId?state.sets.find(item=>item.id===card.sourceSetId)||set:set;
  const [prompt,answer]=sides(card,set).map(v=>v.trim());
  const custom=card.instruction?.trim()||source.settings?.instruction?.trim();
  if(custom)return custom;
  if(!prompt)return 'Вспомни ответ';
  if(/английск|французск|немецк|испанск|итальянск/iu.test(source.subject||'')&&!prompt.includes('?'))
    return /[а-яё]/iu.test(prompt)&&/[a-z]/i.test(answer)?'Переведи на иностранный язык':/[a-z]/i.test(prompt)&&/[а-яё]/iu.test(answer)?'Переведи на русский язык':'Переведи слово или фразу';
  if(prompt.includes('?'))return 'Ответь на вопрос';
  const kind=promptAnswerKind(prompt,answer);
  if(kind==='date')return 'Назови дату или период';
  if(kind==='quantity')return 'Укажи число';
  if(prompt.length>45&&answer.length<32)return 'Назови понятие по описанию';
  if(prompt.split(/\s+/).length<=4&&answer.length>prompt.length)return 'Объясни термин';
  return 'Вспомни ответ';
}
function taskLabel(card,set){return '<div class="cardTask">'+esc(cardTask(card,set))+'</div>'}
function sides(c,s){return settings(s).direction==='back'?[c.back,c.front]:[c.front,c.back];}
function renderCards(step,velocity){const s=current(),c=s.cards[index];$('#studyContent').innerHTML=`<div class="study-layout"><div class="study-meta"><span>Повторение</span><span>${index+1} / ${s.cards.length}</span></div>${taskLabel(c,s)}${flashMarkup(...sides(c,s),s)}<div class="study-controls"><button class="button" id="prevCard" ${index===0?'disabled':''}>Назад</button><span class="muted">${index+1} / ${s.cards.length}</span><button class="button" id="nextCard" ${index===s.cards.length-1?'disabled':''}>Далее</button></div><p class="study-help"><span>Пробел переворачивает карточку · ← и → листают набор</span><span>Нажми для ответа или листай в сторону</span></p><div class="panel"><div class="section-title"><h3>В этом наборе</h3><span class="pill">${s.cards.length} карточек</span></div>${s.cards.map(c=>`<div class="term-row"><strong>${esc(c.front)}</strong><p>${esc(c.back)}</p></div>`).join('')}</div></div>`;bindFlip();$('#prevCard').onclick=()=>turnCard(-1);$('#nextCard').onclick=()=>turnCard(1);
 const settle=MemoraStudio.swipe($('.flashcard'),delta=>index+delta>=0&&index+delta<s.cards.length,turnCard);
 if(velocity!==undefined)settle(step,velocity);
}
function turnCard(step,velocity){
 const focused=document.activeElement.id;
 index+=step;renderCards(step,velocity);
 const next=$('#'+(step<0?'prevCard':'nextCard'));
 if(focused==='prevCard'||focused==='nextCard')(next.disabled?$('.flashcard'):next).focus({preventScroll:true});
 if(velocity===undefined)MemoraStudio.turn($('.flashcard'),step);
}
const shuffle = a => {const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
const norm=s=>s.trim().toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ');
function promptAnswerKind(prompt,answer){
 const question=norm(String(prompt||'')),value=String(answer||'').trim();
 if(/(?:в каком году|в какие годы|какого года|какая дата|когда|в каком веке|какого века|за какой период|в какой период)/u.test(question)||/^\s*(?:около\s*)?\d{3,4}\s*(?:[–—-]\s*\d{3,4})?(?:\s*(?:гг?\.?|год(?:а|у)?|век(?:а|е)?|до н\.\s*э\.?|н\.\s*э\.?))*\s*$/iu.test(value))return'date';
 if(/^(?:кто|кого|кому|кем)\s/u.test(question)||/(?:как звали|как зовут|чье имя|какого князя|какой князь|имя князя|кто такой|кто была|кто был|кто являлся|укажите имя|назови имя|назови князя|назови правител|какого правител|какой правител)/u.test(question))return'person';
 if(/(?:где|куда|откуда|в каком городе|в каком месте|какой город|какая страна|какой регион)/u.test(question))return'place';
 if(/(?:сколько|какое количество|число чего|на сколько)/u.test(question))return'quantity';
 if(/(?:как называется|что такое|что называют|каким термином|какое понятие|что обозначает|дай определение|определи термин)/u.test(question))return'term';
 if(/^\s*\d+(?:[.,]\d+)?\s*(?:%|[\p{L}²³]+)?\s*$/iu.test(value))return'quantity';
 return'other';
}
function dateDistractors(answer){
 const text=String(answer||'').trim(),range=text.match(/^(\s*)(\d{2,4})\s*([–—-])\s*(\d{2,4})(.*)$/u);
 if(range){const [,prefix,startText,separator,endText,suffix]=range,start=Number(startText),end=Number(endText);return[-20,20,-40,40].filter(offset=>start+offset>0&&end+offset>0).map(offset=>`${prefix}${start+offset}${separator}${end+offset}${suffix}`);}
 const year=text.match(/^(.*?)(\d{3,4})(.*)$/u);if(!year)return[];
 const [,prefix,yearText,suffix]=year,base=Number(yearText);return[-20,20,-10,10].filter(offset=>base+offset>0).map(offset=>`${prefix}${base+offset}${suffix}`);
}
function dateDistance(a,b){const left=String(a).match(/\d+/gu)?.map(Number)||[],right=String(b).match(/\d+/gu)?.map(Number)||[];if(!left.length||!right.length)return Number.POSITIVE_INFINITY;return left.reduce((total,value,index)=>total+Math.abs(value-(right[index]??right[0])),0);}
function choiceSourceSets(s){
 const available=Array.isArray(state.sets)?state.sets:[],root=s.libraryPath?.[0];
 const related=available.filter(set=>set.id!==s.id&&set.subject===s.subject&&(!root||!set.libraryPath?.[0]||set.libraryPath[0]===root));
 if(s.id==='__combined__'){const sourceIds=new Set((s.cards||[]).map(card=>card.sourceSetId).filter(Boolean));return available.filter(set=>sourceIds.has(set.id));}
 return[s,...related];
}
function choices(c,s){
 const answer=sides(c,s)[1],prompt=sides(c,s)[0],kind=promptAnswerKind(prompt,answer),correct=norm(answer),records=[];
 for(const source of choiceSourceSets(s))for(const card of source.cards||[]){const pair=sides(card,source),candidate=String(pair[1]||'').trim();if(!candidate||norm(candidate)===correct||candidate.length>120||/[.!?]\s+[А-ЯЁA-Z]/u.test(candidate))continue;if(promptAnswerKind(pair[0],candidate)!==kind)continue;if(!records.some(item=>norm(item)===norm(candidate)))records.push(candidate);}
 let distractors=shuffle(records);
 if(kind==='date')for(const candidate of dateDistractors(answer)){if(norm(candidate)!==correct&&!distractors.some(item=>norm(item)===norm(candidate)))distractors.push(candidate);}
 if(kind==='date')distractors.sort((a,b)=>dateDistance(answer,a)-dateDistance(answer,b));
 return shuffle([answer,...distractors.slice(0,3)]);
}
function renderLearn(){const s=current(),cfg=settings(s);if(!session){session={kind:'learn',queue:shuffle(s.cards.filter(c=>(state.progress[progressOwner(s,c)]?.[c.id]||0)<cfg.repeats)),answered:false,correct:0};}const q=session.queue;if(!q.length){$('#studyContent').innerHTML=`<div class="panel result"><div class="result-icon">✦</div><h2>Этот набор уже в памяти!</h2><p>Все ${s.cards.length} карточек освоены. Отличная работа.</p><button class="button primary" id="restartLearn">Повторить ещё раз</button><button class="button" id="toTest">Проверить себя тестом</button></div>`;$('#restartLearn').onclick=()=>{if(s.id==='__combined__'){for(const card of s.cards){const owner=progressOwner(s,card);if(state.progress[owner])delete state.progress[owner][card.id];}}else state.progress[s.id]={};save();session=null;renderLearn();};$('#toTest').onclick=()=>{mode='test';session=null;renderStudy();};return;}const c=q[0],count=mastered(s);$('#studyContent').innerHTML=`<div class="study-layout"><div class="study-meta"><span>Освоено ${count} из ${s.cards.length}</span><span>Повторения: ${state.progress[progressOwner(s,c)]?.[c.id]||0} / ${cfg.repeats}</span></div><div class="progress-track"><div style="width:${count/s.cards.length*100}%"></div></div><div class="panel"><div class="mode-label">${cfg.learnType==='write'?'ВПИШИ ОТВЕТ':'ВЫБЕРИ ПРАВИЛЬНЫЙ ОТВЕТ'}</div>${taskLabel(c,s)}<div class="question">${esc(sides(c,s)[0])}</div>${cfg.learnType==='write'?'<form id="learnForm"><input class="answer-input" id="learnAnswer" required autocomplete="off" placeholder="Твой ответ" aria-label="Твой ответ"><button class="button primary">Проверить</button></form>':`<div class="answers">${choices(c,s).map(t=>`<button class="answer" data-answer="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}<div id="feedback"></div></div><p class="study-help">${cfg.repeats} правильных ответа подряд — и карточка освоена.<br>После ошибки карточка вернётся в практику.</p></div>`;session.answered=false;$$('[data-answer]').forEach(b=>b.onclick=()=>answerLearn(b.dataset.answer));if($('#learnForm'))$('#learnForm').onsubmit=e=>{e.preventDefault();answerLearn($('#learnAnswer').value);};}
function answerLearn(value){if(session.answered||!value.trim())return;session.answered=true;const s=current(),c=session.queue[0],expected=sides(c,s)[1],ok=norm(value)===norm(expected),cfg=settings(s),owner=progressOwner(s,c);daily.count([daily.id(s,c)],[[daily.id(s,c),ok]]);state.progress[owner]||={};state.progress[owner][c.id]=ok?(state.progress[owner][c.id]||0)+1:0;save();$$('[data-answer]').forEach(b=>{b.disabled=true;b.classList.toggle('correct',b.dataset.answer===expected);b.classList.toggle('wrong',!ok&&b.dataset.answer===value);});if($('#learnForm'))$$('input,button',$('#learnForm')).forEach(e=>e.disabled=true);const message=ok?choosePhrase(['Верно! Ещё один шаг в копилку знаний.','Отлично — ты укрепил это знание.','Да! Практика помогает запомнить надолго.']):choosePhrase(['Пока не совпало — теперь ты знаешь, что повторить.','Ничего страшного: ошибка подсказывает следующий шаг.','Это повод потренироваться ещё, а не сдаваться.']);$('#feedback').innerHTML=`<div class="feedback ${ok?'':'wrong'}"><strong>${message}</strong>${ok?'':`<p>Можно запомнить так: ${esc(expected)}</p>`}</div><button class="button primary" id="continueLearn" style="margin-top:20px">Продолжить</button>`;$('#continueLearn').onclick=()=>{session.queue.shift();if(state.progress[progressOwner(s,c)][c.id]<cfg.repeats)session.queue.push(c);if(!session.queue.length){state.sessions++;save();}renderLearn();};}
function renderTestLegacy(){const s=current(),cfg=settings(s);if(!session){$('#studyContent').innerHTML=`<div class="study-layout panel"><div class="eyebrow">ПРОВЕРКА ЗНАНИЙ</div><h2>Настройки теста</h2><p class="muted" style="margin:12px 0 25px">Пройди тест без подсказок. В конце разберём каждый ответ.</p><div class="form-grid"><label class="field">Количество вопросов<input id="testCount" type="number" min="1" max="${s.cards.length}" value="${Math.min(cfg.testCount,s.cards.length)}"></label><label class="field">Тип заданий<select id="testType"><option value="choice" ${cfg.testType==='choice'?'selected':''}>Выбор ответа</option><option value="write" ${cfg.testType==='write'?'selected':''}>Письменный ответ</option><option value="mixed" ${cfg.testType==='mixed'?'selected':''}>Смешанный</option></select></label></div><button class="button primary" id="startTest">Начать тест</button></div>`;$('#startTest').onclick=()=>{const count=Math.min(s.cards.length,Math.max(1,Number($('#testCount').value)||1)),type=$('#testType').value;session={kind:'test',questions:(cfg.shuffle?shuffle(s.cards):[...s.cards]).slice(0,count).map((c,i)=>({c,type:type==='mixed'?(i%2?'write':'choice'):type,options:choices(c,s),value:''})),pos:0,done:false};renderTest();};return;}if(session.done){renderResults();return;}const q=session.questions[session.pos];$('#studyContent').innerHTML=`<div class="study-layout"><div class="study-meta"><span>Тест · ${q.type==='write'?'письменный ответ':'выбор ответа'}</span><span>Вопрос ${session.pos+1} из ${session.questions.length}</span></div><div class="progress-track"><div style="width:${session.pos/session.questions.length*100}%"></div></div><div class="panel">${taskLabel(q.c,s)}<div class="question">${esc(sides(q.c,s)[0])}</div>${q.type==='choice'?`<div class="answers">${q.options.map(t=>`<button class="answer ${q.value===t?'selected':''}" data-test-answer="${esc(t)}" aria-pressed="${q.value===t}">${esc(t)}</button>`).join('')}</div>`:`<input id="writtenAnswer" class="answer-input" placeholder="Твой ответ" aria-label="Твой ответ" value="${esc(q.value)}">`}<div class="study-controls"><button class="button" id="previousQuestion" ${session.pos===0?'disabled':''}>Назад</button><button class="button primary" id="nextQuestion">${session.pos===session.questions.length-1?'Завершить тест':'Далее'}</button></div></div></div>`;$$('[data-test-answer]').forEach(b=>b.onclick=()=>{q.value=b.dataset.testAnswer;$$('[data-test-answer]').forEach(x=>{const selected=x===b;x.classList.toggle('selected',selected);x.setAttribute('aria-pressed',String(selected));});});if($('#writtenAnswer'))$('#writtenAnswer').oninput=e=>q.value=e.target.value;$('#previousQuestion').onclick=()=>{session.pos--;renderTest();};$('#nextQuestion').onclick=()=>{if(!q.value.trim()){toast('Сначала дай ответ на вопрос');return;}if(session.pos===session.questions.length-1){session.done=true;daily.count(session.questions.map(item=>daily.id(s,item.c)),session.questions.map(item=>[daily.id(s,item.c),norm(item.value)===norm(sides(item.c,s)[1])]));state.sessions++;save();}else session.pos++;renderTest();};}
function renderTest(){
 const s=current(),cfg=settings(s);
 if(session){renderTestLegacy();return;}
 const initial=Math.min(cfg.testCount,s.cards.length),variants=[['choice','Выбор ответа','Найди верный вариант'],['write','Письменный ответ','Введи ответ самостоятельно'],['mixed','Смешанный','Чередуй выбор и ввод']];
 const options=variants.map(([value,title,description])=>'<label class="test-type-option'+(cfg.testType===value?' selected':'')+'"><input type="radio" name="testType" value="'+value+'"'+(cfg.testType===value?' checked':'')+'><span class="test-option-copy"><strong>'+title+'</strong><small>'+description+'</small></span><span class="test-option-check" aria-hidden="true">✓</span></label>').join('');
 $('#studyContent').innerHTML='<div class="study-layout panel test-setup"><div class="eyebrow">ПРОВЕРКА ЗНАНИЙ</div><h2>Настройки теста</h2><p class="muted test-setup-intro">Пройди тест без подсказок. В конце разберём каждый ответ.</p><div class="test-config-layout"><label class="field test-count-field">Количество вопросов<div class="question-stepper"><input id="testCount" type="number" min="1" max="'+s.cards.length+'" value="'+initial+'" aria-label="Количество вопросов"><span class="question-step-arrows"><button type="button" data-question-step="1" aria-label="Увеличить количество вопросов"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button><button type="button" data-question-step="-1" aria-label="Уменьшить количество вопросов"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7 7 7 7-7"/></svg></button></span></div><small>Доступно карточек: '+s.cards.length+'</small></label><fieldset class="test-type-field"><legend>Тип заданий</legend><div class="test-type-options">'+options+'</div></fieldset></div><button class="button primary" id="startTest">Начать тест</button></div>';
 const input=$('#testCount'),stepButtons=$$('[data-question-step]'),min=1,max=s.cards.length;
 const updateStepper=()=>{const value=Math.min(max,Math.max(min,Number(input.value)||min));input.value=value;stepButtons.forEach(button=>button.disabled=button.dataset.questionStep==='1'?value>=max:value<=min);};
 stepButtons.forEach(button=>button.onclick=()=>{input.value=(Number(input.value)||min)+Number(button.dataset.questionStep);updateStepper();});
 input.oninput=()=>{const value=Number(input.value);stepButtons.forEach(button=>button.disabled=button.dataset.questionStep==='1'?value>=max:value<=min);};
 input.onchange=updateStepper;
 $$('input[name="testType"]').forEach(radio=>radio.onchange=()=>$$('.test-type-option').forEach(option=>option.classList.toggle('selected',option.querySelector('input').checked)));
 updateStepper();
 $('#startTest').onclick=()=>{const count=Math.min(max,Math.max(min,Number(input.value)||min)),type=$('input[name="testType"]:checked')?.value||cfg.testType;session={kind:'test',questions:(cfg.shuffle?shuffle(s.cards):[...s.cards]).slice(0,count).map((c,i)=>({c,type:type==='mixed'?(i%2?'write':'choice'):type,options:choices(c,s),value:''})),pos:0,done:false};renderTest();};
}
function renderResults(){const s=current(),questions=session.questions,correct=questions.filter(q=>norm(q.value)===norm(sides(q.c,s)[1])).length,summary=correct===questions.length?choosePhrase(['Всё получилось!','Отличная работа!','Ты отлично справился!']):choosePhrase(['Хороший шаг вперёд.','Ошибки подсказали, что повторить.','Каждая попытка помогает разобраться.']);$('#studyContent').innerHTML=`<div class="study-layout"><div class="panel result"><div class="result-icon">${correct===questions.length?'✦':'◈'}</div><h2>${Math.round(correct/questions.length*100)}% — ${summary}</h2><p>Правильных ответов: ${correct} из ${questions.length}</p><button class="button primary" id="retryTest">Пройти ещё раз</button><button class="button" id="practiceTest">Перейти к заучиванию</button></div><div class="panel"><h3>Разбор ответов</h3>${questions.map(q=>{const expected=sides(q.c,s)[1],ok=norm(q.value)===norm(expected);return `<div class="review-row"><strong>${ok?'✓':'×'} ${esc(sides(q.c,s)[0])}</strong><p class="muted">Твой ответ: ${esc(q.value)}</p>${ok?'':`<p class="muted">Можно запомнить так: ${esc(expected)}</p>`}</div>`;}).join('')}</div></div>`;$('#retryTest').onclick=()=>{session=null;renderTest();};$('#practiceTest').onclick=()=>{session=null;mode='learn';renderStudy();};}
function detectSubjectFromTitle(title){const name=String(title||'').toLocaleLowerCase('ru');if(/биолог|клетк|организм|экосистем|генет|днк|анатом|физиолог/u.test(name))return'Биология';if(/математ|алгебр|геометр|уравнен|дроб|процент|числ|арифмет|тригоном|интеграл|функци/u.test(name))return'Математика';if(/англий|english|грамматик|словар|глагол|verbs?|vocabulary|grammar/u.test(name))return'Английский';return null;}
function openBuilder(id){pendingLibraryDelete='';pendingLibraryDeleteAt=0;const s=state.sets.find(s=>s.id===id);draft=s?structuredClone(s):{id:uid(),title:'',subject:page==='library'&&libraryActivePath.length>=3?librarySubjectForPath(libraryActivePath):'',libraryPath:page==='library'&&libraryActivePath.length>=3?[...libraryActivePath]:undefined,description:'',icon:'⌬',tint:'#261416',cards:makeCards([['',''],['','']]),settings:{...defaults}};draft.subjectLocked=false;draft.settings=settings(draft);page='builder';builderTab='content';builderIndex=0;removedDraftCard=null;applyTheme(draft);render();}
let builderIndex=0,removedDraftCard=null;
function requestSetDeletion(id){
 const set=state.sets.find(s=>s.id===id);
 if(!set)return;
 const owner=account?.username;
 const text=`«${set.title}» и прогресс по этому набору будут удалены ${owner?'из аккаунта и с этого устройства':'из этого браузера'}. Это действие нельзя отменить.`;
 confirmAction('Удалить набор?',text,async()=>{
   if(owner!==account?.username||!state.sets.some(s=>s.id===id))return;
   const before=state;
   state={...state,sets:state.sets.filter(s=>s.id!==id),progress:{...state.progress},
     deletedSetIds:[...new Set([...(state.deletedSetIds||[]),id])],
     recentActivity:(state.recentActivity||[]).filter(entry=>entry.setId!==id),
     groups:state.groups.map(group=>({...group,setIds:(group.setIds||[]).filter(value=>value!==id)})).filter(group=>group.setIds.length)};
   delete state.progress[id];
   if(!save()){state=before;return}
   selectedSetIds=selectedSetIds.filter(value=>value!==id);
   if(activeId===id)activeId=state.sets[0]?.id;
   if(draft?.id===id){draft=null;publishAfterDraft=false;removedDraftCard=null}
   go('library');
   const saved=account&&serverAvailable===true?await syncAccount(true):false;
   if(owner===account?.username)toast(saved?'Набор удалён с сервера и этого устройства':account?'Удаление сохранено здесь и отправится на сервер при подключении':'Набор удалён с этого устройства');
 });
 $('#confirmModal').textContent='Удалить набор';
 $('#confirmModal').classList.add('deleteConfirm');
 $('#cancelModal').focus();
}
function renderBuilder(){
 header();
 const edit=state.sets.some(s=>s.id===draft.id),icon=MemoraStudio.icon;
 main.innerHTML=`<div class="editBar">
   <h1>${edit?'Изменить набор':'Новый набор'}</h1>
   <div class="editActions">
    <button class="editAction" type="button" id="openTrainer">Тренажёр${icon('builder')}</button>
    <button class="editAction" id="exportDraft" aria-label="Экспорт набора в JSON" title="Экспорт JSON">${icon('exportAll')}<span>Экспорт</span></button>
    ${edit?`<button class="editAction" id="deleteSet" aria-label="Удалить набор" title="Удалить набор">${icon('trash')}<span>Удалить набор</span></button>`:''}
    <button class="button primary" id="saveSet" aria-label="Сохранить набор">${icon('check')}Сохранить</button>
   </div>
 </div>
 <div class="editGrid">
   <div class="editWork">
     <div class="tabs builder-tabs">${[['content','Карточки'],['appearance','Оформление'],['rules','Практика']].map(([id,t])=>`<button data-buildtab="${id}" aria-pressed="${builderTab===id}" class="${builderTab===id?'active':''}">${t}</button>`).join('')}</div>
     <div id="builderFields"></div>
   </div>
   <aside class="editPreview" aria-label="Предпросмотр">
    <div class="editPreviewTop"><span class="editIcon" id="builderIconPreview"></span><h2>Предпросмотр</h2>
      <button class="cardAction" id="previewPrev" aria-label="Предыдущая карточка">${icon('left')}</button>
      <span id="previewCount" aria-live="polite"></span>
      <button class="cardAction" id="previewNext" aria-label="Следующая карточка">${icon('right')}</button>
    </div>
    <div id="preview"></div>
    <button class="cardLink" id="jumpEdit">${icon('builder')} К карточке</button>
    <div id="coverBlock"><h3>Обложка набора</h3><div class="cover-preview" id="coverPreview"></div></div>
    <div id="rulesPreview"></div>
   </aside>
 </div>`;
 $('#openTrainer').onclick=()=>openTrainer('myology','edit');
 renderBuilderFields();
 updatePreview();
 $$('[data-buildtab]').forEach(b=>b.onclick=()=>switchTab(b,'#builderFields',()=>{
   builderTab=b.dataset.buildtab;renderBuilderFields();updatePreview();
 }));
 $('#saveSet').onclick=saveDraft;
 $('#exportDraft').onclick=()=>download({version:1,sets:[draft]},draft.title||'Новый набор');
 if(edit)$('#deleteSet').onclick=()=>requestSetDeletion(draft.id);
 $('#previewPrev').onclick=()=>selectEditorCard(builderIndex-1);
 $('#previewNext').onclick=()=>selectEditorCard(builderIndex+1);
 $('#jumpEdit').onclick=()=>{
   $('[data-buildtab=content]').click();
   $(`[data-front="${builderIndex}"]`)?.focus();
 };
}
function selectEditorCard(i,back=false){
 if(!draft.cards[i])return;
 const prev=builderIndex;
 builderIndex=i;
 updatePreview(back);
 if(prev!==i)MemoraStudio.turn($('#preview'),Math.sign(i-prev));
}
function setSymbol(icon){
 const paths=[
 'M12 2l3 6.4 7 1-5 5 1.2 7-6.2-3.3L5.8 21.4 7 14.4l-5-5 7-1Z',
 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 'M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 7l6 4m-6 6 6-4',
 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 'M5 18C-2 4 15 7 21 2c1 15-6 21-16 16Zm-2 4 12-12',
 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 'M19 7V4H5l8 8-8 8h14v-3',
 'M2 9l5-6h10l5 6-10 12Zm0 0h20M12 3 8 9l4 12 4-12Z',
 'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9-3v6m-3-3h6'
 ];
 const path=paths[setIconChoices.findIndex(([value])=>value===icon)];
 return path?'<svg class="setSymbol" aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>':esc(icon);
}
function editorCardMarkup(card,i){
 const icon=MemoraStudio.icon;
 return `<article class="editCard" data-editor="${i}" aria-label="Карточка ${i+1}">
  <div class="editCardHead">
   <b>Карточка ${i+1}</b>
   <button type="button" class="cardAction" data-see="${i}" title="Предпросмотр" aria-label="Посмотреть карточку ${i+1}">${icon('eye')}</button>
   <button type="button" class="cardAction" data-up="${i}" ${!i?'disabled':''} aria-label="Переместить карточку ${i+1} выше" title="Выше">${icon('up')}</button>
   <button type="button" class="cardAction" data-down="${i}" ${i===draft.cards.length-1?'disabled':''} aria-label="Переместить карточку ${i+1} ниже" title="Ниже">${icon('down')}</button>
   <button type="button" class="cardAction" data-remove="${i}" ${draft.cards.length<=2?'disabled':''} aria-label="Удалить карточку ${i+1}" title="${draft.cards.length<=2?'Нужно оставить две карточки':'Удалить карточку'}">${icon('trash')}</button>
  </div>
  <div class="editPair">
   <label class="field">Вопрос<textarea data-front="${i}" rows="2" maxlength="1000" placeholder="Термин или вопрос">${esc(card.front)}</textarea></label>
   <label class="field">Ответ<textarea data-back="${i}" rows="2" maxlength="2000" placeholder="Определение или ответ">${esc(card.back)}</textarea></label>
  </div>
  <label class="editPrompt">Задание<input data-instruction="${i}" maxlength="160" placeholder="${esc(cardTask({...card,instruction:''},draft))}" value="${esc(card.instruction||'')}"></label>
 </article>`;
}
function builderContent(){
 const c=draft.settings,icon=MemoraStudio.icon;
 const paths=sanitizeLibraryFolders([...(state.libraryFolders||[]),...state.sets.map(s=>s.libraryPath),draft.libraryPath])
   .filter(path=>path.length>=3).sort((a,b)=>a.join(' / ').localeCompare(b.join(' / '),'ru',{numeric:true}));
 const locationKey=libraryPathKey(draft.libraryPath);
 const subjects=new Set(['Биология','Математика','Английский','История','География','Физика','Химия','Информатика',...paths.map(p=>p[1]),...state.sets.map(s=>s.subject),draft.subject].filter(Boolean));
 return `<section class="editSettings">
    <div class="editMain">
      <label class="field">Название набора<input id="setTitle" maxlength="100" placeholder="Например, Солнечная система" value="${esc(draft.title)}" required></label>
      <label class="field">Предмет<select id="setSubject" required><option value="" disabled ${draft.subject?'':'selected'}>Выбери предмет</option>${[...subjects].map(x=>`<option value="${esc(x)}" ${draft.subject===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
      ${paths.length?`<label class="field editLocation">Раздел в библиотеке<select id="setLocation">
       <option value="">Автоматически по предмету</option>
       ${paths.map(path=>{const key=libraryPathKey(path);return `<option value="${esc(key)}" data-caption="${esc(path.at(-1)+" · "+path.slice(0,-1).join(" / "))}" ${key===locationKey?'selected':''}>${esc(path.join(' / '))}</option>`}).join('')}
      </select></label>`:''}
    </div>
    <details class="editOptions"><summary>${icon('settings')}Описание и общее задание ${icon('down')}</summary>
      <label class="field">Описание<textarea id="setDescription" maxlength="500" rows="2" placeholder="Что входит в набор?">${esc(draft.description)}</textarea></label>
      <label class="field">Задание для всего набора<input id="setInstruction" maxlength="160" placeholder="Подбирать автоматически" value="${esc(c.instruction||'')}"></label>
      <div class="editTasks">${['Объясни термин','Переведи слово','Ответь на вопрос','Назови дату'].map(t=>`<button type="button" class="cardLink" data-task="${t}">${t}</button>`).join('')}</div>
      <small>Задание отдельной карточки имеет приоритет.</small>
    </details>
  </section>
  <div class="editListHead">
   <div><h2>Карточки</h2><span id="editProgress"></span></div>
   <div><button class="cardLink" id="pasteCards">${icon('cards')}Вставить списком</button>
    <button class="cardLink" id="addCard">${icon('newSet')}Добавить</button></div>
  </div>
  <div id="editUndo" role="status" ${removedDraftCard?'':'hidden'}><span>Карточка удалена</span><button class="cardLink" id="restoreCard">Вернуть</button></div>
  <div id="cardEditors">${draft.cards.map(editorCardMarkup).join('')}</div>
  <button class="cardLink" id="appendCard">${icon('newSet')}Добавить карточку</button>`;
}
function bindBuilderContent(){
 const c=draft.settings,editors=$('#cardEditors');
 enhanceCollectionSelect($('#setSubject'));
 const location=$('#setLocation');
 if(location){
   enhanceCollectionSelect(location);
   location.onchange=()=>{
     if(location.value){
       draft.libraryPath=JSON.parse(location.value);
       if(!draft.subjectLocked&&!state.sets.some(s=>s.id===draft.id)){
         draft.subject=draft.libraryPath[1];
         $('#setSubject').value=draft.subject;
         $('#setSubject').dispatchEvent(new Event('optionschanged'));
       }
     }else delete draft.libraryPath;
   };
 }
 $('#setTitle').oninput=e=>{draft.title=e.target.value;updatePreview()};
 $('#setSubject').onchange=e=>{draft.subject=e.target.value;draft.subjectLocked=true;updatePreview()};
 $('#setDescription').oninput=e=>draft.description=e.target.value;
 const instruction=$('#setInstruction');
 instruction.oninput=()=>{
   c.instruction=instruction.value;
   $$('[data-instruction]').forEach((el,i)=>el.placeholder=cardTask({...draft.cards[i],instruction:''},draft));
   updatePreview();
 };
 $$('[data-task]').forEach(b=>b.onclick=()=>{instruction.value=b.dataset.task;instruction.oninput();instruction.focus()});
 const undo=$('#editUndo');
 const placeUndo=()=>{
   undo.hidden=!removedDraftCard;
   if(removedDraftCard)editors.insertBefore(undo,editors.children[removedDraftCard.i]||null);
   else editors.before(undo);
 };
 placeUndo();
 const refresh=(i,deleted=false)=>{
   builderIndex=i;
   editors.innerHTML=draft.cards.map(editorCardMarkup).join('');
   placeUndo();
   updatePreview();
   if(deleted){$('#restoreCard').focus();undo.scrollIntoView({block:'nearest'});return}
   $(`[data-front="${i}"]`).focus();
 };
 const add=at=>{draft.cards.splice(at,0,{id:uid(),front:'',back:''});refresh(at)};
 $('#addCard').onclick=$('#appendCard').onclick=()=>add(draft.cards.length);
 $('#pasteCards').onclick=pasteDialog;
 $('#restoreCard').onclick=()=>{
   if(!removedDraftCard)return;
   const {i,card}=removedDraftCard;removedDraftCard=null;
   draft.cards.splice(i,0,card);refresh(i);
 };
 editors.addEventListener('focusin',e=>{
   if(e.target.matches('input,textarea'))selectEditorCard(Number(e.target.closest('[data-editor]').dataset.editor),e.target.hasAttribute(c.direction==='back'?'data-front':'data-back'));
 });
 editors.oninput=e=>{
   const el=e.target,field=['front','back','instruction'].find(k=>el.dataset[k]!==undefined);
   if(!field)return;
   const i=Number(el.dataset[field]),card=draft.cards[i];
   card[field]=el.value;
   if(field!=='instruction')$(`[data-instruction="${i}"]`).placeholder=cardTask({...card,instruction:''},draft);
   builderIndex=i;updatePreview(field===(c.direction==='back'?'front':'back'));
 };
 editors.onkeydown=e=>{
   if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing&&e.target.matches('input,textarea')){
     e.preventDefault();add(Number(e.target.closest('[data-editor]').dataset.editor)+1);
   }
 };
 editors.onclick=e=>{
   const b=e.target.closest('.editCard button');
   if(!b||b.disabled)return;
   const i=Number(b.closest('[data-editor]').dataset.editor);
   if(b.hasAttribute('data-see')){
     selectEditorCard(i);
     $('.editPreview').scrollIntoView({block:'nearest'});
     $('#preview .flashcard').focus({preventScroll:true});
   }else if(b.hasAttribute('data-remove')){
     if(draft.cards.length<=2)return;
     removedDraftCard={i,card:draft.cards.splice(i,1)[0]};
     refresh(Math.min(i,draft.cards.length-1),true);
   }else{
     const j=i+(b.hasAttribute('data-up')?-1:1);
     if(!draft.cards[j])return;
     [draft.cards[i],draft.cards[j]]=[draft.cards[j],draft.cards[i]];refresh(j);
   }
 };
}
function renderBuilderFields(){const c=draft.settings;$('#builderFields').innerHTML=builderTab==='content'?builderContent():builderTab==='appearance'?`<h3>Вид карточек</h3><div class="form-grid"><label class="field">Цвет карточек<input type="color" data-setting="accent" value="${validAccent(c.accent)&&c.accent!==defaults.accent?c.accent:uiPreferences.accent}"></label><label class="field">Градиент карточек<select data-setting="cardGradient"><option value="garnet" ${c.cardGradient==="garnet"?"selected":""}>Мягкий свет</option><option value="wine" ${c.cardGradient==="wine"?"selected":""}>Насыщенный</option><option value="charcoal" ${c.cardGradient==="charcoal"?"selected":""}>Лёгкая дымка</option></select></label><label class="field">Размер текста: <span id="fontSizeValue">${c.fontSize} px</span><input type="range" min="20" max="48" data-setting="fontSize" value="${c.fontSize}"></label><label class="field">Скругление: <span id="radiusValue">${c.radius} px</span><input type="range" min="0" max="40" data-setting="radius" value="${c.radius}"></label></div><label class="field">Шрифт<select data-setting="font"><option value="Manrope" ${c.font==='Manrope'?'selected':''}>Manrope — современный</option><option value="system" ${c.font==='system'?'selected':''}>Системный — лаконичный</option><option value="Georgia" ${c.font==='Georgia'?'selected':''}>Georgia — книжный</option></select></label><button type="button" class="cardLink" id="resetCardColor">Цвет из настроек</button><fieldset class="set-icon-field"><legend>Значок набора</legend><div class="set-icon-picker" role="group" aria-label="Выбери значок">${setIconChoices.map(([glyph,label])=>`<button type="button" class="set-icon-choice ${draft.icon===glyph?'active':''}" data-set-icon="${esc(glyph)}" aria-label="${label}" title="${label}" aria-pressed="${draft.icon===glyph}"><span>${setSymbol(glyph)}</span><small>${label}</small></button>`).join('')}</div></fieldset><label class="check-field"><input type="checkbox" data-setting="motion" ${c.motion?'checked':''}>Анимации и плавные переходы</label><p class="muted" style="font-size:12px">Системная настройка уменьшения движения также учитывается.</p><label class="field">Обложка набора<input type="file" id="coverUpload" accept="image/png,image/jpeg,image/webp"><small>Изображение видно в списке тем перед открытием набора.</small></label><button type="button" class="button small" id="clearCover">Убрать картинку</button>`:`<h3>Тест</h3><p class="muted" style="font-size:13px;margin:10px 0 22px">Задания создаются из карточек. Для вариантов ответа Memora подбирает похожие термины и даты.</p><div class="form-grid"><label class="field">Тип заданий<select data-setting="testType"><option value="choice" ${c.testType==='choice'?'selected':''}>Выбор ответа</option><option value="write" ${c.testType==='write'?'selected':''}>Письменный ответ</option><option value="mixed" ${c.testType==='mixed'?'selected':''}>Смешанный</option></select></label><label class="field">Вопросов в тесте<input type="number" data-setting="testCount" min="1" max="100" value="${c.testCount}"></label></div><label class="check-field"><input type="checkbox" data-setting="shuffle" ${c.shuffle?'checked':''}>Перемешивать вопросы теста</label><hr style="border:0;border-top:1px solid var(--border);margin:27px 0"><h3 style="margin-bottom:20px">Заучивание</h3><div class="form-grid"><label class="field">Способ ответа<select data-setting="learnType"><option value="choice" ${c.learnType==='choice'?'selected':''}>Выбор ответа</option><option value="write" ${c.learnType==='write'?'selected':''}>Ввод с клавиатуры</option></select></label><label class="field">Верных ответов подряд<input type="number" data-setting="repeats" min="1" max="5" value="${c.repeats}"></label></div><label class="field">Направление для всех режимов<select data-setting="direction"><option value="front" ${c.direction==='front'?'selected':''}>Вопрос → ответ</option><option value="back" ${c.direction==='back'?'selected':''}>Ответ → вопрос</option></select></label><p class="muted" style="font-size:12px">После ошибки счётчик карточки сбрасывается, и она возвращается в очередь. Письменные ответы сравниваются без учёта регистра и лишних пробелов.</p>`;
 $$('[data-set-icon]').forEach(button=>button.onclick=()=>{draft.icon=button.dataset.setIcon;$$('[data-set-icon]').forEach(option=>{const selected=option===button;option.classList.toggle('active',selected);option.setAttribute('aria-pressed',String(selected));});if($('#builderIconPreview'))$('#builderIconPreview').innerHTML=setSymbol(draft.icon);});
 $('#builderFields').dataset.tab=builderTab;
 if(builderTab==='content')bindBuilderContent();
 if($('#resetCardColor'))$('#resetCardColor').onclick=()=>{
   c.accent=defaults.accent;
   $('[data-setting=accent]').value=uiPreferences.accent;updatePreview();
 };
 $$('[data-setting]').forEach(el=>el.oninput=()=>{let value=el.type==='checkbox'?el.checked:['range','number'].includes(el.type)?Number(el.value):el.value;if(el.type==='number')value=Math.min(Number(el.max),Math.max(Number(el.min),value||1));draft.settings[el.dataset.setting]=value;applyTheme(draft);if($('#'+el.dataset.setting+'Value'))$('#'+el.dataset.setting+'Value').textContent=value+' px';updatePreview();});
 $$('select[data-setting]').forEach(el=>{enhanceCollectionSelect(el);el.onchange=el.oninput});
 if($('#coverUpload'))$('#coverUpload').onchange=async e=>{const file=e.target.files?.[0],target=draft;if(!file)return;if(!await validImageFile(file,8*1024*1024)){toast('Выбери PNG, JPEG или WebP до 8 МБ');e.target.value='';return;}try{const bitmap=await createImageBitmap(file),scale=Math.min(1,1400/bitmap.width,900/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();if(draft!==target||page!=='builder')return;draft.settings.coverImage=canvas.toDataURL('image/webp',.8);renderBuilderFields();updatePreview();toast('Обложка набора обновлена');}catch{toast('Не удалось открыть это изображение');}};
 if($('#clearCover'))$('#clearCover').onclick=()=>{delete draft.settings.coverImage;renderBuilderFields();updatePreview();};
}
function updatePreview(backSide=false){
 const cards=draft.cards,c=draft.settings;
 builderIndex=Math.max(0,Math.min(builderIndex,cards.length-1));
 const card=cards[builderIndex]||{front:'',back:''},[front,back]=sides(card,draft);
 $('#builderIconPreview').innerHTML=setSymbol(draft.icon||'✦');
 $('#previewCount').textContent=`${builderIndex+1} / ${cards.length}`;
 $('#previewPrev').disabled=builderIndex===0;$('#previewNext').disabled=builderIndex===cards.length-1;
 $('#coverBlock').hidden=builderTab!=='appearance';
 $('#rulesPreview').hidden=builderTab!=='rules';
 $('#jumpEdit').textContent=`К карточке ${builderIndex+1}`;
 if($('#editProgress')){
   $('#editProgress').textContent=`Заполнено ${cards.filter(c=>c.front.trim()&&c.back.trim()).length} из ${cards.length}`;
   $('.editCard.current')?.classList.remove('current');
   $(`[data-editor="${builderIndex}"]`)?.classList.add('current');
 }
 const preview=$('#preview');
 if(!$('.flashcard',preview)){
   preview.innerHTML=taskLabel(card,draft)+flashMarkup('','',draft);
   bindFlip();
 }
 const f=$('.flashcard',preview);
 $('.cardTask',preview).textContent=cardTask(card,draft);
 const text=[front||'Твой вопрос',back||'Твой ответ'];
 f.classList.toggle('flipped',backSide);
 f.setAttribute('aria-pressed',String(backSide));
 f.setAttribute('aria-label',text[Number(backSide)]+(backSide?'. Показать вопрос':'. Показать ответ'));
 $$('.card-face',f).forEach((face,i)=>{
   face.setAttribute('aria-hidden',String(i!==Number(backSide)));
   face.style.setProperty('--card-wash',cardGradient(draft));
   $('.card-text',face).textContent=text[i];
 });
 if(builderTab==='appearance'){
   const cover=$('#coverPreview');
   cover.style.cssText=coverStyle(draft);
   cover.style.setProperty('background-image',cover.style.backgroundImage,'important');
   cover.innerHTML=`<span>${esc(draft.title||'Название набора')}</span>`;
 }
 if(builderTab==='rules'){
   const count=Math.min(c.testCount,cards.length);
   $('#rulesPreview').innerHTML=`<h3>Как пройдёт занятие</h3>
     <p>Вопросов в тесте · ${count}</p><p>Формат · ${{choice:'выбор ответа',write:'письменный',mixed:'смешанный'}[c.testType]}</p>
     <p>Верных ответов подряд · ${c.repeats}</p>
     <p>${c.direction==='front'?'Вопрос → ответ':'Ответ → вопрос'}</p>`;
 }
}
async function saveDraft(){
 const missing=draft.cards.findIndex(c=>!c.front.trim()||!c.back.trim());
 const incomplete=target=>{builderTab='content';renderBuilder();$(target)?.focus()};
 if(!draft.title.trim()){incomplete('#setTitle');toast('Добавь название набора');return}
 if(!String(draft.subject||'').trim()){incomplete('#builderFields .memora-select-trigger');toast('Выбери предмет для набора');return}
 if(missing!==-1){
   builderIndex=missing;
   incomplete(`[data-${draft.cards[missing].front.trim()?'back':'front'}="${missing}"]`);
   toast('Заполни вопрос и ответ в каждой карточке');return;
 }
 const next=structuredClone(draft);
 next.title=next.title.trim();
 next.cards.forEach(c=>{c.front=c.front.trim();c.back=c.back.trim()});
 const old=state.sets.find(s=>s.id===next.id),before=state;
 state={...state,sets:old?state.sets.map(s=>s===old?next:s):[next,...state.sets]};
 if(old){
   const progress={},byId=new Map(old.cards.map(c=>[c.id,c]));
   if(settings(old).direction===next.settings.direction)for(const card of next.cards){
     const prev=byId.get(card.id),value=before.progress[old.id]?.[card.id];
     if(prev&&prev.front===card.front&&prev.back===card.back&&value!==undefined)progress[card.id]=value;
   }
   state.progress={...state.progress,[old.id]:progress};
 }
 if(!save()){state=before;return}
 activeId=next.id;
 if(next.libraryPath&&libraryPathKey(next.libraryPath)!==libraryPathKey(old?.libraryPath))openLibraryPath(next.libraryPath);
 const shouldPublish=publishAfterDraft,owner=account?.username;
 publishAfterDraft=false;draft=null;removedDraftCard=null;
 if(shouldPublish){page=publishReturnPage;applyTheme();render();openPublishDialog(activeId)}
 else openStudy(activeId);
 const serverSaved=account&&serverAvailable===true?await syncAccount(true):false;
 if(owner===account?.username)toast(serverSaved?(shouldPublish?'Набор сохранён на сервере. Выбери режимы публикации.':'Набор сохранён в аккаунте'):(account?'Набор сохранён здесь и отправится на сервер при подключении':'Набор сохранён в этом браузере'));
}
function confirmAction(title,text,callback){$('#modalContent').innerHTML=`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="toolbar"><button class="button" id="cancelModal">Отмена</button><button class="button primary" id="confirmModal">Продолжить</button></div>`;$('#modal').showModal();$('#cancelModal').onclick=()=>$('#modal').close();$('#confirmModal').onclick=()=>{$('#modal').close();callback();};}
function pasteDialog(){$('#modalContent').innerHTML='<h2>Быстрое добавление</h2><p class="muted">Одна карточка на строку. Раздели вопрос и ответ табуляцией или символом «;».</p><label class="field">Карточки<textarea id="pasteText" rows="7" placeholder="Hello;Привет\nWorld;Мир"></textarea></label><div class="toolbar"><button class="button" id="cancelPaste">Отмена</button><button class="button primary" id="applyPaste">Добавить карточки</button></div>';$('#modal').showModal();$('#cancelPaste').onclick=()=>$('#modal').close();$('#applyPaste').onclick=()=>{const lines=$('#pasteText').value.trim().split('\n');const rows=lines.map(line=>{const sep=line.includes('\t')?'\t':';',i=line.indexOf(sep);return i<0?null:[line.slice(0,i).trim(),line.slice(i+1).trim()];});if(rows.some(r=>!r||!r[0]||!r[1])||rows.length>300){toast('Проверь разделители и оба поля. Максимум 300 строк.');return;}draft.cards=draft.cards.filter(c=>c.front.trim()||c.back.trim());builderIndex=draft.cards.length;draft.cards.push(...makeCards(rows));removedDraftCard=null;$('#modal').close();renderBuilderFields();updatePreview();$('[data-front="'+builderIndex+'"]').focus();toast('Карточки добавлены');};}
function download(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name.replace(/[<>:"/\\|?*]/g,'-')+'.json';if(window.MemoraFiles)window.MemoraFiles.exportJson(a.download,JSON.stringify(data,null,2));else a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function validateImport(data){if(!data||!Array.isArray(data.sets)||!data.sets.length||data.sets.length>3000)throw Error('Неверный формат файла');const idMap=new Map();const sets=data.sets.map(s=>{if(typeof s.title!=='string'||!s.title.trim()||!Array.isArray(s.cards)||s.cards.length<2||s.cards.length>1000)throw Error('В наборе нужны название и от 2 до 1000 карточек');const c={...defaults,accent:validAccent(s.settings?.accent)?s.settings.accent:defaults.accent,instruction:String(s.settings?.instruction||'').trim().slice(0,160)};for(const [key,min,max] of [['radius',0,40],['fontSize',20,48],['testCount',1,100],['repeats',1,5]])if(Number.isFinite(s.settings?.[key]))c[key]=Math.max(min,Math.min(max,s.settings[key]));for(const key of ['shuffle','motion'])if(typeof s.settings?.[key]==='boolean')c[key]=s.settings[key];for(const [key,allowed] of [['font',['Manrope','system','Georgia']],['direction',['front','back']],['testType',['choice','write','mixed']],['learnType',['choice','write']],['cardGradient',['garnet','wine','charcoal']]])if(allowed.includes(s.settings?.[key]))c[key]=s.settings[key];const cover=String(s.settings?.coverImage||'');if(/^assets\/cover-(ecosystems|genetics|human-body)\.png$/.test(cover)||(cover.length<=800000&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(cover)))c.coverImage=cover;const id=uid();if(s.id)idMap.set(String(s.id),id);return{id,sourceId:String(s.sourceId||s.id||'').slice(0,150),libraryPath:sanitizeLibraryPath(s.libraryPath)||(isGrade6Paragraph(s)?[...biologyGrade6Path]:undefined),title:s.title.slice(0,100),description:String(s.description||'').slice(0,500),subject:String(s.subject||'Другое').slice(0,50),icon:String(s.icon||'✧').slice(0,4),tint:'#261416',settings:c,cards:s.cards.map(card=>{if(typeof card.front!=='string'||typeof card.back!=='string'||!card.front.trim()||!card.back.trim())throw Error('Найдена пустая карточка');return{id:uid(),instruction:String(card.instruction||'').trim().slice(0,160),front:card.front.slice(0,1000),back:card.back.slice(0,2000)};})};});const groups=(Array.isArray(data.groups)?data.groups:[]).slice(0,100).map(group=>({id:uid(),title:String(group.title||'').trim().slice(0,60),setIds:[...new Set((Array.isArray(group.setIds)?group.setIds:[]).map(idMap.get.bind(idMap)).filter(Boolean))]})).filter(group=>group.title&&group.setIds.length);return{sets,groups,libraryFolders:sanitizeLibraryFolders([...(Array.isArray(data.libraryFolders)?data.libraryFolders:[]),...(Array.isArray(data.structure?.folders)?data.structure.folders:[])]),libraryAvatars:sanitizeLibraryAvatars(data.libraryAvatars||data.structure?.avatars||{}),subscriptionId:typeof data.subscriptionId==='string'?data.subscriptionId.slice(0,150):'',structureVersion:Number(data.structureVersion)||0};}
$('#importFile').onchange=async e=>{pendingLibraryDelete='';pendingLibraryDeleteAt=0;const file=e.target.files[0];if(!file)return;try{if(!/\.json$/i.test(file.name)||!['','application/json','text/json','text/plain'].includes(file.type))throw Error('Выбери JSON-файл');if(file.size>20e6)throw Error('Максимальный размер файла — 20 МБ');const imported=validateImport(JSON.parse(await file.text()));const remapped=new Map();let added=0,updated=0;for(const set of imported.sets){const existing=state.sets.find(item=>(set.sourceId&&item.sourceId===set.sourceId)||(isGrade6Paragraph(set)&&item.title===set.title&&item.subject===set.subject&&libraryPathKey(libraryPathForSet(item))===libraryPathKey(libraryPathForSet(set)))||sameSetContent(item,set));if(existing){remapped.set(set.id,existing.id);if(set.libraryPath)existing.libraryPath=[...set.libraryPath];if(set.sourceId)existing.sourceId=set.sourceId;const same=existing.cards.length===set.cards.length&&existing.cards.every((card,i)=>card.front===set.cards[i].front&&card.back===set.cards[i].back);if(set.settings.instruction||set.cards.some(card=>card.instruction)){
 existing.settings||={};existing.settings.instruction=set.settings.instruction;
 if(same){existing.cards.forEach((card,i)=>card.instruction=set.cards[i].instruction);updated++;}
 }if(!same){delete state.progress[existing.id];existing.cards=set.cards.map((card,i)=>({...card,id:existing.cards[i]?.id||card.id}));existing.title=set.title;existing.description=set.description;existing.subject=set.subject;existing.icon=set.icon;updated++;}}else{state.sets.push(set);added++;}}for(const group of imported.groups){group.setIds=group.setIds.map(id=>remapped.get(id)||id);const existing=state.groups.find(item=>item.title.toLocaleLowerCase('ru')===group.title.toLocaleLowerCase('ru'));if(existing){existing.setIds=[...new Set([...existing.setIds,...group.setIds])];group.id=existing.id;}else state.groups.push(group);}state.libraryFolders=sanitizeLibraryFolders([...(state.libraryFolders||[]),...(imported.libraryFolders||[])]);state.libraryAvatars={...(state.libraryAvatars||{}),...(imported.libraryAvatars||{})};if(imported.subscriptionId&&account?.role==='student'){const prefix='published-structure:'+imported.subscriptionId+':',managed=state.sets.filter(item=>item.sourceId?.startsWith(prefix));for(const set of managed){set.sourceStructureId=imported.subscriptionId;set.sourceStructureSetId=set.sourceId.slice(prefix.length);set.sourceStructureRevision=imported.structureVersion;}state.structureSubscriptions[imported.subscriptionId]={version:imported.structureVersion,setIds:managed.map(set=>set.id),folderPaths:imported.libraryFolders,avatars:imported.libraryAvatars,sourcePath:imported.structure?.path||[]};state.deletedStructureSubscriptionIds=(state.deletedStructureSubscriptionIds||[]).filter(id=>id!==imported.subscriptionId);}save();if(imported.subscriptionId&&account?.role==='student')await syncSubscribedStructures();ensureCollectionPreferences();ensureLibraryState();openLibraryPath(libraryPathForSet(imported.sets[0]));filter='Все предметы';search='';go('library');toast([added&&`Добавлено: ${added}`,updated&&`Обновлено: ${updated}`,!added&&!updated&&'Наборы уже актуальны'].filter(Boolean).join(' · '));}catch(err){toast(err.message==='Unexpected end of JSON input'?'Файл повреждён':err.message);}e.target.value='';};
$$('[data-nav]').forEach(b=>b.onclick=()=>{setMobileNav(false);navigate(b.dataset.nav);});$('#newSet').onclick=()=>{if(page==='trainer')leaveTrainer(()=>openBuilder());else if(page==='builder')confirmAction('Создать новый набор?','Несохранённые изменения будут потеряны.',()=>openBuilder());else openBuilder();};$('#exportAll').onclick=()=>download({version:1,sets:state.sets,groups:state.groups},'Memora — резервная копия');
document.addEventListener('keydown',e=>{if(page!=='study'||mode!=='cards'||$('#modal').open||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement.tagName))return;if(e.code==='Space'){e.preventDefault();$('.flashcard')?.click();}if(e.key==='ArrowRight'&&index<current().cards.length-1)turnCard(1);if(e.key==='ArrowLeft'&&index>0)turnCard(-1);});
window.addEventListener('beforeunload',e=>{if(page==='builder'&&draft||page==='trainer'&&(trainerSession?.dirty()||trainerRoute.builder&&draft)){e.preventDefault();e.returnValue='';}});
document.querySelector('.wordmark').onclick=e=>{e.preventDefault();navigate('home');};$('#accountButton').onclick=()=>{const menu=$('#accountMenu'),open=menu.classList.toggle('hidden')===false;$('#accountButton').setAttribute('aria-expanded',String(open));};document.addEventListener('click',e=>{if(!e.target.closest('#accountButton')&&!e.target.closest('#accountMenu')){$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');}});$('#menuProfile').onclick=()=>{$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');openProfileDialog();};$('#menuPrivacy').onclick=()=>{$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');openPrivacyDialog();};$('#menuSettings').onclick=()=>{$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');openSettingsDialog();};$('#mobileAccountSettings').onclick=()=>{$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');if(account)openSettingsDialog();else openAuthDialog('login');};$('#menuAuth').onclick=()=>{const wasLoggedIn=!!account;$('#accountMenu').classList.add('hidden');$('#accountButton').setAttribute('aria-expanded','false');if(wasLoggedIn)logoutAccount();else openAuthDialog('login');};MemoraStudio.init();updateAccountUI();applyTheme();render();if(!window.MEMORA_OFFLINE){restoreAccount().then(()=>{tourAccountReady=true;requestAnimationFrame(()=>window.offerCourseTour?.());return syncSubscribedStructures()});window.addEventListener('online',()=>{probeServer();syncSubscribedStructures();});setInterval(probeServer,15000);setInterval(()=>{if(account&&navigator.onLine&&serverAvailable===true)syncAccount(true);},30000);setInterval(()=>{if(navigator.onLine)syncSubscribedStructures();},30000);





}
