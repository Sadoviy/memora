(() => {
  const root = document.createElement('div');
  root.id = 'siteTourLayer';
  root.className = 'site-tour-layer';
  root.hidden = true;
  root.innerHTML = `
    <div class="site-tour-ring" aria-hidden="true"><div class="site-tour-outline"></div></div>
    <section class="site-tour-card" role="dialog" aria-modal="true" aria-labelledby="siteTourTitle" aria-describedby="siteTourText"></section>`;
  document.body.append(root);
  const card = root.querySelector('.site-tour-card');
  const ring = root.querySelector('.site-tour-ring');
  const fullSteps = [
    { page: 'home', target: '.recent-section', title: 'Продолжай с того места, где остановился', text: 'На главной собраны три набора, с которыми ты занимался чаще всего за последние дни. Открой нужный и продолжи в выбранном режиме.' },
    { page: 'library', target: '.library-browser', title: '«Мои наборы» — это библиотека', text: 'Материалы разложены по папкам: класс → предмет → тема → подтема. Стрелки раскрывают уровень, а сами наборы карточек лежат внутри подтем.' },
    { page: 'library', target: '#sessionBuilder', title: 'Собери одно занятие из разных тем', text: 'Отметь нужные наборы или отдельные карточки, а затем запусти общее занятие в режиме карточек, заучивания или теста.' },
    { page: 'study', target: '.tabs', title: 'Выбирай удобный способ повторения', text: 'В наборе можно листать карточки, тренировать ответы в режиме заучивания или проверить себя тестом. Переключение между режимами не меняет сами карточки.' },
    { page: 'builder', target: '.builder-tabs', title: 'Создавай и настраивай свои наборы', text: 'В конструкторе добавляются вопросы и ответы, выбирается предмет, меняется оформление и задаются правила теста и заучивания.' },
    { page: 'workshop', target: '.page-top', title: 'Мастерские помогают делиться материалами', text: 'В общих мастерских можно открыть или скачать опубликованные наборы и структуры. Установленная структура появится в «Моих наборах» вместе со вложенными материалами.' },
    { page: 'home', target: '#accountButton', title: 'Настрой интерфейс и аватар', text: 'Нажми на аватар и имя внизу боковой панели. На телефоне открой нижний остров аккаунта, затем выбери «Настройки».', points: ['Аватар: блок «Кастомизация» → «Аватар».', 'Цвет: раздел «Цвет интерфейса» — выбери готовую палитру или задай свой цвет.'] }
  ];
  function updateSteps() {
    const teacher = account?.role === 'teacher';
    const steps = [
      { page:'homework', target:'#book', title:'Загрузи сборники один раз', text:'Выбери один или несколько PDF. На телефоне их можно добавлять по одному. Пока Memora ищет задания и ответы, следи за полосой загрузки.' },
      { page:'homework', target:'#books h2', title:'Собери тест из разных сборников', text:'После загрузки нажми «Собрать домашнюю работу». Для каждой строки выбери сборник, номер задания и варианты. Например, А2 из вариантов 3–7 и В12 из вариантов 2, 5 и 8–10.' },
      { page:'homework', target:'#tutor #newLesson', title:'Создай свои вопросы или повтори ошибки', text:'В «Создать задание» можно ввести вопросы и ответы вручную. После теста выбери «Повторить ошибки». Кнопка «Закончить ДЗ» удалит тест и результаты, а сборники останутся.' },
      { page:'tutors', target:'#courses .toolbar', title:teacher?'Пригласи учеников на курс':'Подключись к курсу', text:teacher?'Нажми «Создать курс» и передай ученикам токен. В курсе можно публиковать новости, назначать встречи всей группе или отдельным ученикам и менять ссылку.':'Нажми «Добавить курс» и введи токен от преподавателя. Здесь появятся новости курса, расписание и ссылки на общие и личные встречи.' },
      { page:'homework', target:'#courses h2', title:teacher?'Назначай и проверяй работы':'Следи за сроками сдачи', text:teacher?'В курсе выбери готовую работу, получателей и срок сдачи. После дедлайна открой отчёт с попытками и ошибками ученика. Нажми «Работа проверена», когда закончишь.':'Задания от репетиторов собраны отдельно. Успей отправить ответы до дедлайна. Затем работа исчезнет из списка, а преподаватель увидит попытки, результат и ошибки.' }
    ];
    if (teacher) steps.push({ page:'notes', target:'#courses h2', title:'Подбери задания для повторения', text:'В автопометках собраны ошибки каждого ученика. Выбери задания для повторения и добавь их к основной работе. Использованные пометки исчезнут автоматически.' });
    return steps;
  }
  let tourSteps = [], updateOnly = false;
  let stepIndex = -1, previousDraft, previousSet;
  let originPage = 'home';
  let currentTarget = null;
  let positioningToken = 0;
  let isTransitioning = false;
  let repositionFrame = 0;
  let trackingFrame = 0;
  let direction = 1, closing = false;
  const curtain = document.createElement('div');
  curtain.className = 'site-tour-curtain';
  root.insertBefore(curtain,card);
  const running = new Map();
  function tween(el,frames,duration,delay=0) {
    running.get(el)?.stop();
    if (reduceMotion() || !window.TourMotion) {
      for (const [key,values] of Object.entries(frames)) el.style[key]=values.at(-1);
      return Promise.resolve();
    }
    const handle = TourMotion.animate(el,frames,{duration,delay,ease:[.32,.72,0,1]});
    running.set(el,handle);
    return handle.finished.then(()=>{if(running.get(el)===handle) running.delete(el)},()=>{});
  }
  function stopMotion() {
    for(const animation of running.values()) animation.stop();
    running.clear();
  }
  function pose(enter) {
    return `translateX(${direction*(enter?24:-14)}px)`;
  }
  function reveal(intro=false) {
    const duration=.42;
    if(intro) tween(root,{opacity:[0,1]},.32);
    else tween(curtain,{opacity:[1,0]},duration);
    tween(card,{opacity:[0,1],transform:[pose(true),'none']},duration);
    if(!ring.hidden) tween(ring.firstElementChild,{opacity:[0,1],transform:['translateX('+direction*8+'px)','none']},duration);
    const bar=card.querySelector('.current i');
    if(bar)tween(bar,{transform:['scaleX(0)','scaleX(1)']},duration,.06);
    card.querySelectorAll('h2,p,li').forEach((el,i)=>{
      tween(el,{opacity:[0,1],transform:['translateX('+direction*6+'px)','none']},.3,Math.min(i+1,4)*.045);
    });
  }
  async function conceal() {
    const opacity=getComputedStyle(card).opacity,transform=getComputedStyle(card).transform;
    const shade=getComputedStyle(curtain).opacity;
    stopMotion();
    root.style.opacity=1;
    await Promise.all([
      tween(card,{opacity:[Number(opacity),0],transform:[transform,pose(false)]},.2),
      tween(curtain,{opacity:[Number(shade),1]},.24)
    ]);
  }

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const reduceMotion = () => document.body.classList.contains('motion-off') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const waitFrames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const q = selector => [...document.querySelectorAll(selector)].find(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const spotlightRect = target => {
    if (!target.matches('.builder-tabs')) return target.getBoundingClientRect();
    const buttons = [...target.querySelectorAll('button')].filter(button => button.getClientRects().length);
    if (!buttons.length) return target.getBoundingClientRect();
    const rects = buttons.map(button => button.getBoundingClientRect());
    return {
      left: Math.min(...rects.map(rect => rect.left)),
      top: Math.min(...rects.map(rect => rect.top)),
      right: Math.max(...rects.map(rect => rect.right)),
      bottom: Math.max(...rects.map(rect => rect.bottom)),
      width: Math.max(...rects.map(rect => rect.right)) - Math.min(...rects.map(rect => rect.left)),
      height: Math.max(...rects.map(rect => rect.bottom)) - Math.min(...rects.map(rect => rect.top))
    };
  };

  function positionSpotlight(rect = null) {
    const width = innerWidth, height = innerHeight;
    const pad = 4;
    ring.hidden = !rect || rect.right + pad <= 0 || rect.bottom + pad <= 0 ||
      rect.left - pad >= width || rect.top - pad >= height;
    root.classList.toggle('is-dimmed', ring.hidden);
    if (ring.hidden) return;
    const left = rect.left - pad, top = rect.top - pad;
    const right = rect.right + pad, bottom = rect.bottom + pad;
    const nextStyle = `left:${left.toFixed(2)}px;top:${top.toFixed(2)}px;width:${(right-left).toFixed(2)}px;height:${(bottom-top).toFixed(2)}px`;
    if (ring.style.cssText !== nextStyle) ring.style.cssText = nextStyle;
  }

  function placeCard(rect = null) {
    const width = Math.min(376, innerWidth - 24);
    card.style.width = `${width}px`;
    card.style.maxHeight = `${Math.max(180, innerHeight - 24)}px`;
    card.style.overflowY = 'auto';
    const measured = {height:card.offsetHeight};
    if (!rect) {
      card.style.left = `${Math.max(12,(innerWidth-width)/2)}px`;
      card.style.top = `${Math.max(12,(innerHeight-measured.height)/2)}px`;
      return;
    }
    const gap = 16;
    const below = innerHeight - rect.bottom - gap;
    const above = rect.top - gap;
    let top = below >= Math.min(measured.height, 230) ? rect.bottom + gap : above >= Math.min(measured.height, 230) ? rect.top - measured.height - gap : Math.max(12, Math.min(innerHeight - measured.height - 12, rect.bottom + gap));
    top = Math.max(12, Math.min(innerHeight - measured.height - 12, top));
    const x = Math.max(12, Math.min(innerWidth - width - 12, rect.left + rect.width/2 - width/2));
    card.style.left = `${x}px`;
    card.style.top = `${top}px`;
  }

  function renderIntro() {
    root.hidden = false;
    currentTarget?.classList.remove('site-tour-target');
    currentTarget = null;
    positionSpotlight();
    card.className = 'site-tour-card is-intro';
    card.innerHTML = `<span class="site-tour-kicker">КОРОТКАЯ ЭКСКУРСИЯ</span><h2 id="siteTourTitle">Покажу, что помогает учиться удобнее</h2><p id="siteTourText">Пройдём по главным функциям по шагам. На каждом можно остановиться и спокойно прочитать подсказку. Нажимай «Дальше», когда будешь готов; экскурсию можно закрыть в любой момент.</p><div class="site-tour-intro-actions"><button type="button" class="button" data-tour-close>Позже</button><button type="button" class="button primary" data-tour-next>Начать экскурсию <span aria-hidden="true">→</span></button></div>`;
    if (updateOnly) {
      card.querySelector('.site-tour-kicker').textContent = 'ЧТО НОВОГО В MEMORA';
      card.querySelector('h2').textContent = 'Домашние задания и курсы';
      card.querySelector('p').textContent = account?.role === 'teacher'
        ? 'Покажем, как собрать тест, пригласить учеников и назначить повторение по их ошибкам.'
        : 'Покажем, как собрать тест из PDF, подключиться к курсу и найти задания от репетитора.';
      card.querySelector('[data-tour-close]').textContent = 'Пропустить';
    }
    card.scrollTop=0;
    placeCard();
    reveal(true);
    card.querySelector('[data-tour-next]').focus({ preventScroll: true });
  }

  async function enterStep(stepNo) {
    if (closing || isTransitioning || stepNo===stepIndex) return;
    if (stepNo >= tourSteps.length) { finish(); return; }
    isTransitioning = true;
    const token = ++positioningToken;
    direction = stepNo > stepIndex ? 1 : -1;
    await conceal();
    if(token!==positioningToken)return;
    stepIndex = stepNo;
    const step = tourSteps[stepNo];
    if (step.page === 'study') {
      const sample = state.sets.find(set => Array.isArray(set.cards) && set.cards.length) || state.sets[0];
      if (sample) { activeId = sample.id; page = 'study'; mode = 'cards'; index = 0; session = null; applyTheme(sample); render(); }
    } else if (step.page === 'builder') {
      const sample = state.sets.find(set => Array.isArray(set.cards) && set.cards.length) || state.sets[0];
      openBuilder(sample?.id);
    } else if (typeof go === 'function' && page !== step.page) {
      go(step.page);
    }
    await waitFrames();
    if(token!==positioningToken)return;
    let stepText = step.text;
    let target;
    if (step.target === '#accountButton') {
      target = q('#mobileAccountSettings');
      if (target) {
        stepText = 'На телефоне нажми шестерёнку справа на нижнем острове аккаунта, чтобы открыть настройки.';
      } else {
        const accountButton = q('#accountButton');
        if (accountButton?.getAttribute('aria-expanded') !== 'true') accountButton?.click();
        await waitFrames();
        target = q('#menuSettings') || accountButton;
        stepText = 'На компьютере открой меню по аватару и имени внизу панели, затем нажми «Настройки».';
      }
    } else {
      target = q(step.target);
    }
    if (!target && step.page === 'library') target = q('#main');
    if (!target) target = q('main') || document.body;
    if(token!==positioningToken)return;
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    await waitFrames();
    if(token!==positioningToken)return;
    const stickyHeader = q('.shell > header');
    const headerBottom = stickyHeader && getComputedStyle(stickyHeader).position === 'sticky'
      ? stickyHeader.getBoundingClientRect().bottom : 0;
    const targetTop = target.getBoundingClientRect().top;
    const clearTop = Math.max(12, headerBottom + 12);
    if (targetTop < clearTop) {
      window.scrollBy(0, targetTop - clearTop);
      await waitFrames();
    }
    await waitFrames();
    if (token !== positioningToken || root.hidden) return;
    currentTarget?.classList.remove('site-tour-target');
    currentTarget = target;
    currentTarget.classList.add('site-tour-target');
    root.hidden = false;
    const progress = `<div class="site-tour-progress" aria-label="Шаг ${stepNo+1} из ${tourSteps.length}">${tourSteps.map((item,i)=>`<button type="button" data-jump="${i}" aria-label="Шаг ${i+1}. ${esc(item.title)}" aria-current="${i===stepNo?'step':'false'}" class="${i<stepNo?'done':''} ${i===stepNo?'current':''}"><i></i></button>`).join('')}</div>`;
    card.className = 'site-tour-card';
    const points = step.points?.length ? `<ul class="site-tour-points">${step.points.map(point=>`<li>${esc(point)}</li>`).join('')}</ul>` : '';
    card.innerHTML = `<div class="site-tour-card-top"><span class="site-tour-kicker">ЭКСКУРСИЯ ПО MEMORA · ШАГ ${stepNo+1} ИЗ ${tourSteps.length}</span><button type="button" class="site-tour-close" data-tour-close aria-label="Завершить экскурсию">×</button></div>${progress}<h2 id="siteTourTitle">${esc(step.title)}</h2><p id="siteTourText">${esc(stepText)}</p>${points}<div class="site-tour-actions">${stepNo>0?'<button type="button" class="button" data-tour-back>Назад</button>':''}<button type="button" class="button primary" data-tour-next>${stepNo===tourSteps.length-1?'Завершить':'Дальше'} <span aria-hidden="true">${stepNo===tourSteps.length-1?'✓':'→'}</span></button></div><button type="button" class="site-tour-skip" data-tour-close>Закончить экскурсию</button>`;
    if (updateOnly) card.querySelector('.site-tour-kicker').textContent = `ЧТО НОВОГО · ШАГ ${stepNo+1} ИЗ ${tourSteps.length}`;
    card.scrollTop=0;
    const rect = spotlightRect(target);
    positionSpotlight(rect);
    placeCard(rect);
    reveal();
    isTransitioning = false;
    card.querySelector('[data-tour-next]')?.focus({ preventScroll: true });
    if (!trackingFrame) trackingFrame = requestAnimationFrame(trackSpotlight);
  }

  function trackSpotlight() {
    trackingFrame = 0;
    if (root.hidden || !currentTarget || isTransitioning || closing) return;
    if (!currentTarget.isConnected && !isTransitioning) {
      currentTarget = q(tourSteps[stepIndex].target) || q('main');
      currentTarget?.classList.add('site-tour-target');
      if (!currentTarget) return;
    }
    const rect = spotlightRect(currentTarget);
    const ringRect = ring.getBoundingClientRect();
    const pad = 4;
    const expected = { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
    if (Math.max(
      Math.abs(ringRect.left - expected.left),
      Math.abs(ringRect.top - expected.top),
      Math.abs(ringRect.width - expected.width),
      Math.abs(ringRect.height - expected.height)
    ) > .5) {
      positionSpotlight(rect);
      placeCard(rect);
    }
    trackingFrame = requestAnimationFrame(trackSpotlight);
  }

  function start(short = false) {
    if (document.querySelector('#modal[open]')) return;
    if(!root.hidden)return;
    root.style.opacity=1;
    curtain.style.opacity=0;
    updateOnly = short;
    const additions = updateSteps();
    tourSteps = short ? additions : [...fullSteps.slice(0,-1), ...additions, fullSteps.at(-1)];
    previousDraft = draft;
    previousSet = activeId;
    originPage = typeof page === 'string' ? page : 'home';
    if (originPage !== 'home' && typeof go === 'function') go('home');
    stepIndex = -1;
    renderIntro();
    if (short && account && !state.courseTourSeen) {
      state.courseTourSeen = true;
      try { persistCurrentState(); syncAccount(); }
      catch { toast('Не удалось сохранить просмотр экскурсии.'); }
    }
  }
  async function finish() {
    if(closing || root.hidden)return;
    closing=true;
    positioningToken++;
    isTransitioning = false;
    if (repositionFrame) cancelAnimationFrame(repositionFrame);
    repositionFrame = 0;
    if (trackingFrame) cancelAnimationFrame(trackingFrame);
    trackingFrame = 0;
    stopMotion();
    await tween(root,{opacity:[Number(getComputedStyle(root).opacity),0]},.24);
    currentTarget?.classList.remove('site-tour-target');
    currentTarget = null;
    root.hidden = true;
    closing=false;
    draft=previousDraft;
    activeId=previousSet;
    if(q('#accountButton')?.getAttribute('aria-expanded')==='true')q('#accountButton').click();
    if (typeof go === 'function' && page !== originPage) go(originPage || 'home');
    q(updateOnly?'#startUpdateTour':'#startSiteTour')?.focus({preventScroll:true});
  }

  root.addEventListener('click', event => {
    if(closing)return;
    const jump=event.target.closest('[data-jump]');
    if(jump){enterStep(Number(jump.dataset.jump));return;}
    const close = event.target.closest('[data-tour-close]');
    if (close) { event.preventDefault(); finish(); return; }
    if (event.target.closest('[data-tour-back]')) { event.preventDefault(); if (!isTransitioning) enterStep(Math.max(0, stepIndex - 1)); return; }
    if (event.target.closest('[data-tour-next]')) { event.preventDefault(); if (!isTransitioning) enterStep(stepIndex + 1); return; }
    event.preventDefault();
    event.stopPropagation();
  });
  document.addEventListener('click', event => {
    if (!root.hidden && !card.contains(event.target)) { event.preventDefault(); event.stopPropagation(); return; }
    const launch = event.target.closest('#startSiteTour,#startUpdateTour');
    if (!launch) return;
    event.preventDefault();
    start(launch.id === 'startUpdateTour');
  });
  document.addEventListener('keydown', event => {
    if (root.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
    if (event.key === 'Tab') { const controls=[...card.querySelectorAll('button:not([disabled])')]; if(!controls.length)return; const first=controls[0],last=controls.at(-1); if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();} else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();} }
    if (!isTransitioning && event.key === 'ArrowRight') {event.preventDefault();enterStep(stepIndex + 1);}
    if (!isTransitioning && event.key === 'ArrowLeft' && stepIndex > 0) {event.preventDefault();enterStep(stepIndex - 1);}
  });
  const reposition = () => {
    if (!root.hidden && stepIndex === -1) { placeCard(); return; }
    if (root.hidden || !currentTarget || isTransitioning || repositionFrame) return;
    repositionFrame = requestAnimationFrame(() => {
      repositionFrame = 0;
      if (root.hidden || !currentTarget || isTransitioning) return;
      const rect = spotlightRect(currentTarget);
      positionSpotlight(rect);
      placeCard(rect);
    });
  };
  window.addEventListener('resize', reposition);
  window.addEventListener('scroll', reposition, {passive:true});
  window.offerCourseTour = () => {
    if (!account || state.courseTourSeen || page !== 'home' || !root.hidden || document.querySelector('dialog[open]')) return;
    start(true);
  };
})();
