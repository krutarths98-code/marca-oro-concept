(() => {
  // The cloths. Jacket and trousers share the same four cloths, so any pair can be mixed.
  const CLOTHS = [
    { id: 'charcoal', name: 'Charcoal', c: '#4b4844' },
    { id: 'navy', name: 'Midnight Navy', c: '#1f2b4d' },
    { id: 'sand', name: 'Desert Sand', c: '#c7a984' },
    { id: 'black', name: 'Jet Black', c: '#131313' },
  ];
  const SHIRTS = [
    { id: 'white', name: 'Classic White', c: '#f2eee8' },
    { id: 'blue', name: 'Sky Blue', c: '#a9bfe3' },
    { id: 'black', name: 'Black', c: '#171514' },
  ];
  const NECKS = [
    { id: 'tie', name: 'Silk tie' },
    { id: 'open', name: 'Open collar' },
  ];
  const PARTS = [
    { kind: 'jacket', label: 'Coat', options: CLOTHS },
    { kind: 'shirt', label: 'Shirt', options: SHIRTS },
    { kind: 'trousers', label: 'Trousers', options: CLOTHS },
    { kind: 'neck', label: 'Collar', options: NECKS, words: true },
  ];
  // The looks the page walks through as you scroll.
  const LOOKS = [
    { name: 'The Boardroom', jacket: 'charcoal', shirt: 'white', trousers: 'charcoal', neck: 'tie' },
    { name: 'The City', jacket: 'navy', shirt: 'blue', trousers: 'navy', neck: 'tie' },
    { name: 'The Riviera', jacket: 'navy', shirt: 'white', trousers: 'sand', neck: 'open' },
    { name: 'The Summer', jacket: 'sand', shirt: 'white', trousers: 'sand', neck: 'open' },
    { name: 'The Late Dinner', jacket: 'charcoal', shirt: 'black', trousers: 'black', neck: 'open' },
    { name: 'The Evening', jacket: 'black', shirt: 'white', trousers: 'black', neck: 'tie' },
  ];
  const state = { jacket: 'charcoal', shirt: 'white', trousers: 'charcoal', neck: 'tie' };
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = n => String(n).padStart(2, '0');
  const find = (list, id) => list.find(o => o.id === id);
  const photo = (cloth, s) => `assets/look/${cloth}-${s.shirt}-${s.neck}.jpg`;

  // ---------- the man: one photograph for the coat, the trousers laid in from another ----------
  const cache = new Map();
  const load = url => {
    if (!cache.has(url)) cache.set(url, new Promise((ok, no) => {
      const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url;
    }));
    return cache.get(url);
  };
  const mask = load('assets/look/trousers-mask.png');
  const layers = [...$('look-frame').querySelectorAll('canvas')];
  const scratch = document.createElement('canvas'); scratch.width = 800; scratch.height = 1200;
  const sctx = scratch.getContext('2d');
  let front = -1, token = 0, shown = '';

  async function paint() {
    const s = { ...state }, key = JSON.stringify(s);
    if (key === shown) return;
    const my = ++token;
    let base, legs, m;
    try {
      [base, legs, m] = await Promise.all([
        load(photo(s.jacket, s)),
        s.trousers !== s.jacket ? load(photo(s.trousers, s)) : null,
        s.trousers !== s.jacket ? mask : null,
      ]);
    } catch (e) { return; }
    if (my !== token) return;
    shown = key;
    const next = front < 0 ? 0 : 1 - front, cv = layers[next], old = layers[front];
    // take the back layer out of sight without a fade, then draw the new look on it
    cv.style.transition = 'none'; cv.classList.remove('on', 'under'); void cv.offsetWidth; cv.style.transition = '';
    const ctx = cv.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, 800, 1200);
    ctx.drawImage(base, 0, 0, 800, 1200);
    if (legs) {
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, 800, 1200);
      sctx.drawImage(legs, 0, 0, 800, 1200);
      sctx.globalCompositeOperation = 'destination-in';
      sctx.drawImage(m, 0, 0, 800, 1200);
      ctx.drawImage(scratch, 0, 0);
    }
    if (old) { old.classList.remove('on'); old.classList.add('under'); }
    cv.classList.add('on');
    front = next;
  }

  // ---------- the choices ----------
  const picks = $('picks'), rows = {};
  PARTS.forEach((part, n) => {
    const row = document.createElement('div');
    row.className = 'pick';
    row.innerHTML =
      `<p class="pick-label"><span>${pad(n + 1)}</span>${part.label}</p>` +
      `<div class="pick-wheel" aria-live="polite"><ul class="pick-strip">${part.options.map(o => `<li>${o.name}</li>`).join('')}</ul></div>` +
      `<div class="pick-chips${part.words ? ' words' : ''}" role="group" aria-label="${part.label}">` +
      part.options.map(o => part.words
        ? `<button type="button" class="chip word" data-id="${o.id}">${o.id === 'tie' ? 'Tie' : 'Open'}</button>`
        : `<button type="button" class="chip" data-id="${o.id}" style="--c:${o.c}" aria-label="${o.name}" title="${o.name}"></button>`).join('') +
      `</div>`;
    row.addEventListener('click', e => {
      const b = e.target.closest('.chip');
      if (!b || state[part.kind] === b.dataset.id) return;
      state[part.kind] = b.dataset.id;
      sync('Your look');
    });
    picks.appendChild(row);
    rows[part.kind] = { part, strip: row.querySelector('.pick-strip'), chips: [...row.querySelectorAll('.chip')] };
  });

  function sync(title) {
    for (const kind in rows) {
      const { part, strip, chips } = rows[kind];
      strip.style.setProperty('--i', part.options.findIndex(o => o.id === state[kind]));
      chips.forEach(b => b.setAttribute('aria-pressed', b.dataset.id === state[kind]));
    }
    const j = find(CLOTHS, state.jacket), t = find(CLOTHS, state.trousers), sh = find(SHIRTS, state.shirt), nk = find(NECKS, state.neck);
    const words = `${j.name.toLowerCase()} coat, ${t.name.toLowerCase()} trousers, ${sh.name.toLowerCase()} shirt, ${nk.name.toLowerCase()}`;
    $('look-frame').setAttribute('aria-label', `Model wearing a ${words}`);
    $('look-cta').href = 'https://wa.me/971555809944?text=' + encodeURIComponent(`Hello Marca Oro, I would like to arrange a private fitting. I like this look: ${words}.`);
    if (title) $('look-name').textContent = title;
    paint();
  }

  // ---------- scrolling walks through the looks ----------
  const sec = $('look'), bar = $('look-bar'), count = $('look-count');
  let step = -1;
  function onScroll() {
    const max = sec.offsetHeight - innerHeight;
    const p = max > 0 ? clamp(-sec.getBoundingClientRect().top / max, 0, 1) : 0;
    bar.style.transform = `scaleX(${p})`;
    const i = Math.min(LOOKS.length - 1, Math.floor(p * LOOKS.length));
    if (i === step) return;
    step = i;
    const { name, ...look } = LOOKS[i];
    Object.assign(state, look);
    count.textContent = `Look ${pad(i + 1)} / ${pad(LOOKS.length)}`;
    sync(name);
  }
  let ticking = false;
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  // Warm the cache once the closet is near, so every swap is instant.
  const warm = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    warm.disconnect();
    for (const c of CLOTHS) for (const h of SHIRTS) for (const n of NECKS) load(photo(c.id, { shirt: h.id, neck: n.id })).catch(() => {});
  }, { rootMargin: '150% 0px' });
  warm.observe(sec);
})();
