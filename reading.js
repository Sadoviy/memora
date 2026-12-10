(() => {
  const root = document.documentElement;
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const themeSwitch = document.createElement('button');
  themeSwitch.type = 'button';
  themeSwitch.className = 'edition-theme';
  themeSwitch.setAttribute('role', 'switch');
  themeSwitch.setAttribute('aria-label', 'Тёмная тема');
  themeSwitch.title = 'Переключить светлую и тёмную темы';
  themeSwitch.innerHTML = '<span class="edition-theme-knob" aria-hidden="true"><span>☀</span><span>☾</span></span>';
  const narrowScreen = matchMedia('(max-width: 780px)');
  function placeThemeSwitch() {
    if (narrowScreen.matches) {
      document.querySelector('#mobileNavToggle').before(themeSwitch);
    } else {
      document.querySelector('#newSet').before(themeSwitch);
    }
  }
  narrowScreen.addEventListener('change', placeThemeSwitch);
  placeThemeSwitch();
  const sidebar = document.querySelector('.sidebar');
  new ResizeObserver(() => {
    document.body.style.setProperty('--edition-sidebar-height', sidebar.offsetHeight + 'px');
  }).observe(sidebar);
  let savedTheme;
  try { savedTheme = localStorage.getItem('memora-edition-theme'); } catch {}

  function applyAppearance() {
    const dark = savedTheme ? savedTheme === 'dark' : systemTheme.matches;
    root.dataset.appearance = dark ? 'dark' : 'light';
    themeSwitch.setAttribute('aria-checked', String(dark));
  }
  themeSwitch.onclick = () => {
    savedTheme = root.dataset.appearance === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('memora-edition-theme', savedTheme); } catch {}
    applyAppearance();
    themeSwitch.setAttribute('data-moving', '');
  };
  themeSwitch.addEventListener('animationend', () => themeSwitch.removeAttribute('data-moving'));
  systemTheme.addEventListener('change', applyAppearance);
  applyAppearance();

  function syncAccent() {
    const accent = root.style.getPropertyValue('--accent').trim();
    if (/^#[\da-f]{6}$/i.test(accent)) document.body.style.setProperty('--reading-account-accent', accent);
    else document.body.style.removeProperty('--reading-account-accent');
  }
  new MutationObserver(syncAccent).observe(root, { attributeFilter: ['style'] });
  syncAccent();

  // Number inputs use the same rolling spring on every screen, with account accent colors.
  const reduceNumberMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function enhanceNumberInputs(root = document) {
    root.querySelectorAll('input[type="number"]').forEach(input => {
      if (input.dataset.editionStepper) return;
      input.dataset.editionStepper = 'true';
      const oldArrows = input.closest('.question-stepper')?.querySelector('.question-step-arrows');
      oldArrows?.remove();
      let shell = input.closest('.question-stepper');
      if (!shell) {
        shell = document.createElement('div');
        input.parentNode.insertBefore(shell, input);
        shell.append(input);
      }
      shell.classList.add('edition-stepper');
      const makeButton = (direction, label) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'edition-stepper-button';
        button.dataset.direction = String(direction); button.setAttribute('aria-label', `${direction < 0 ? 'Уменьшить' : 'Увеличить'}: ${label}`);
        button.innerHTML = direction < 0
          ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>';
        return button;
      };
      const label = input.getAttribute('aria-label') || input.closest('label')?.childNodes[0]?.textContent?.trim() || 'значение';
      const minus = makeButton(-1, label), plus = makeButton(1, label);
      const frame = document.createElement('span'); frame.className = 'edition-stepper-readout'; frame.setAttribute('aria-hidden', 'true');
      const outgoing = document.createElement('span'), incoming = document.createElement('span');
      outgoing.className = 'edition-stepper-digit'; incoming.className = 'edition-stepper-digit';
      frame.append(outgoing, incoming);
      shell.insertBefore(minus, input); input.after(plus); shell.append(frame);
      input.classList.add('edition-stepper-input');

      let currentAnimation = null;
      const format = value => String(value ?? '').trim();
      const clearReadoutMotion = () => {
        if (currentAnimation) cancelAnimationFrame(currentAnimation);
        currentAnimation = null;
        outgoing.style.transform = incoming.style.transform = '';
        outgoing.style.opacity = incoming.style.opacity = '';
        frame.style.translate = '';
        outgoing.textContent = '';
      };
      const setReadout = value => {
        const text = format(value);
        frame.hidden = !text || document.activeElement === input;
        outgoing.textContent = ''; incoming.textContent = text;
      };
      setReadout(input.value);
      input.addEventListener('focus', () => {
        clearReadoutMotion();
        frame.hidden = true;
        shell.classList.add('is-editing');
      });
      input.addEventListener('input', () => { frame.hidden = true; });
      input.addEventListener('blur', () => {
        shell.classList.remove('is-editing');
        clearReadoutMotion();
        setReadout(input.value);
      });
      const updateLimitState = () => {
        const min = input.min === '' ? -Infinity : Number(input.min);
        const max = input.max === '' ? Infinity : Number(input.max);
        const value = input.value === '' ? NaN : Number(input.value);
        minus.classList.toggle('is-limit', value <= min);
        plus.classList.toggle('is-limit', value >= max);
      };
      function roll(from, to, direction) {
        clearReadoutMotion();
        const finish = format(to);
        if (reduceNumberMotion.matches || document.body.classList.contains('motion-off')) {
          outgoing.textContent = ''; incoming.textContent = finish; frame.hidden = false; return;
        }
        // Animate a single visible value; overlapping old and new counts doubled multi-digit values.
        outgoing.textContent = ''; incoming.textContent = finish; frame.hidden = false;
        incoming.style.transform = `translateY(${direction * 100}%)`; incoming.style.opacity = '0';
        shell.dataset.rollDirection = direction > 0 ? 'up' : 'down';
        const stiffness = 260, damping = 24;
        let x = 1, velocity = 0, last = 0;
        const tick = time => {
          const dt = last ? Math.min((time - last) / 1000, .032) : 0; last = time;
          velocity += (-stiffness * x - damping * velocity) * dt;
          x += velocity * dt;
          incoming.style.transform = `translateY(${(direction * x * 100).toFixed(2)}%)`;
          incoming.style.opacity = String(Math.max(0, Math.min(1, 1 - Math.abs(x))));
          if (Math.abs(x) < .003 && Math.abs(velocity) < .03) {
            incoming.style.transform = 'translateY(0)'; incoming.style.opacity = '1';
            currentAnimation = null; return;
          }
          currentAnimation = requestAnimationFrame(tick);
        };
        currentAnimation = requestAnimationFrame(tick);
      }

      function kick(direction) {
        const button = direction < 0 ? minus : plus;
        if (reduceNumberMotion.matches || document.body.classList.contains('motion-off')) return;
        let bx = 0, bv = 300 * (direction < 0 ? -1 : 1), nx = 0, nv = 160 * direction, last = 0;
        const tick = time => {
          const dt = last ? Math.min((time - last) / 1000, .032) : 0; last = time;
          bv += (-600 * bx - 14 * bv) * dt; bx += bv * dt;
          nv += (-500 * nx - 16 * nv) * dt; nx += nv * dt;
          button.style.translate = `${(bx * .06).toFixed(2)}px 0`;
          frame.style.translate = `${(nx * .04).toFixed(2)}px 0`;
          if (Math.abs(bx) < .02 && Math.abs(bv) < .2 && Math.abs(nx) < .02 && Math.abs(nv) < .2) {
            button.style.translate = ''; frame.style.translate = ''; return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      function step(direction) {
        if (document.activeElement === input) input.blur();
        shell.classList.remove('is-editing');
        const stepSize = Number(input.step) > 0 ? Number(input.step) : 1;
        const min = input.min === '' ? -Infinity : Number(input.min);
        const max = input.max === '' ? Infinity : Number(input.max);
        const from = input.value === '' ? (Number.isFinite(min) ? min : 0) : Number(input.value);
        const precision = Math.max(0, (String(stepSize).split('.')[1] || '').length);
        const next = Number((from + direction * stepSize).toFixed(precision));
        if (next < min || next > max) { kick(direction); return; }
        input.value = String(next);
        input.dispatchEvent(new Event('input', {bubbles:true}));
        input.dispatchEvent(new Event('change', {bubbles:true}));
        updateLimitState();
        roll(from, next, direction);
      }
      minus.onclick = () => step(-1); plus.onclick = () => step(1);
      input.addEventListener('change', () => { setReadout(input.value); updateLimitState(); });
      updateLimitState();
    });
  }
  enhanceNumberInputs();
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node.nodeType === 1) enhanceNumberInputs(node);
  }))).observe(document.body, {childList:true, subtree:true});

  const mobileStructureWidth = matchMedia('(max-width: 780px)');
  function addMobileStructureOpenActions() {
    if (!mobileStructureWidth.matches) return;
    document.querySelectorAll('.public-structure-card').forEach(card => {
      if (card.querySelector('.mobile-structure-open')) return;
      const install = card.querySelector('[data-install-structure]');
      const manage = card.querySelector('[data-update-structure]');
      if (!install && !manage) return;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'button primary small mobile-structure-open';
      button.textContent = 'Установить и открыть';
      if (install) button.onclick = () => install.click();
      else button.onclick = () => {
        const entry = publicStructures.find(item => item.id === manage.dataset.updateStructure);
        if (!entry) return;
        ensureLibraryState(); openLibraryPath(entry.path || []); go('library');
      };
      card.querySelector('.public-set-actions')?.prepend(button);
    });
  }
  mobileStructureWidth.addEventListener('change', addMobileStructureOpenActions);
  new MutationObserver(addMobileStructureOpenActions).observe(document.body, {childList:true, subtree:true});

  function styleHero() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.classList.contains('edition-hero')) return;
    hero.classList.add('edition-hero');
    hero.querySelector('.eyebrow').textContent = 'Учебное пространство';
    hero.querySelector('h2').textContent = 'Учись в своём темпе.';
    hero.querySelector('h2').setAttribute('aria-level', '1');
    hero.querySelector('p').textContent = 'Возвращайся к знакомому и повторяй то, что хочется запомнить.';
    hero.querySelector('.hero-art').replaceChildren();
  }
  new MutationObserver(styleHero).observe(document.querySelector('main'), { childList: true });
  styleHero();

  const main = document.querySelector('main');
  const modal = document.querySelector('#modalContent');
  new MutationObserver(() => {
    const paletteHint = modal.querySelector('.palette-swatches')?.previousElementSibling;
    if (paletteHint?.matches('small') && paletteHint.textContent.startsWith('Чёрная основа')) {
      paletteHint.textContent = 'Акцент используется в светлой и тёмной темах.';
    }
  }).observe(modal, { childList: true });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter = new Intl.Segmenter('ru');
  const glyphs = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789#%&+=';
  let visibleText;
  let cancelScramble = () => {};

  function showCardText() {
    const card = main.querySelector('#studyContent .flashcard');
    const face = card?.querySelector(card.classList.contains('flipped') ? '.back-face' : '.card-face:not(.back-face)');
    const text = face?.querySelector('.card-text');
    if (text === visibleText) return;
    cancelScramble();
    visibleText = text;
    if (!text || reducedMotion.matches || document.querySelector('.motion-off')) return;

    const original = text.textContent;
    const animated = document.createElement('span');
    animated.setAttribute('aria-hidden', 'true');
    const accessible = document.createElement('span');
    accessible.className = 'edition-sr-only';
    accessible.textContent = original;
    const cells = [];
    for (const { segment } of segmenter.segment(original)) {
      if (!/[\p{L}\p{N}]/u.test(segment)) {
        animated.append(segment);
        continue;
      }
      const cell = document.createElement('span');
      cell.textContent = segment;
      cell.className = 'edition-scramble';
      cells.push(cell);
      animated.append(cell);
    }
    if (!cells.length) return;

    text.replaceChildren(accessible, animated);
    // Keep the original rhythm for short text and cap the wait for long questions.
    const step = Math.min(35, 430 / cells.length);
    const deadlines = cells.map((_, i) => 180 + i * step + Math.random() * 280);
    const start = performance.now() + (card.classList.contains('is-flipping') ? 140 : 0);
    let timer;
    function tick() {
      const elapsed = performance.now() - start;
      let unsettled = false;
      cells.forEach((cell, i) => {
        if (elapsed >= deadlines[i]) {
          cell.removeAttribute('data-glyph');
        } else {
          unsettled = true;
          cell.dataset.glyph = glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      });
      if (unsettled) timer = setTimeout(tick, 55);
      else text.textContent = original;
    }
    cancelScramble = () => {
      clearTimeout(timer);
      text.textContent = original;
    };
    tick();
  }

  new MutationObserver(records => {
    if (records.some(record => record.type === 'childList' || record.target.matches('.flashcard'))) showCardText();
  }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) cancelScramble(); });
  showCardText();
})();

