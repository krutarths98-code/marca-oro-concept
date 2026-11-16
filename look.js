(() => {
  const SUITS = [
    { id: 'charcoal', name: 'Charcoal', label: 'charcoal suit' },
    { id: 'navy', name: 'Midnight Navy', label: 'midnight navy suit' },
    { id: 'sand', name: 'Desert Sand', label: 'sand suit' },
    { id: 'black', name: 'Jet Black', label: 'black suit' },
  ];
  const SHIRTS = [
    { id: 'white', name: 'Classic White', label: 'white shirt' },
    { id: 'blue', name: 'Sky Blue', label: 'sky blue shirt' },
    { id: 'black', name: 'Black', label: 'black shirt' },
  ];
  const NECKS = { tie: 'silk tie', open: 'open collar' };
  const state = { suit: 'charcoal', shirt: 'white', neck: 'tie' };
  const src = (s = state) => `assets/look/${s.suit}-${s.shirt}-${s.neck}.jpg`;
  const $ = id => document.getElementById(id);
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // The model: two stacked photographs that dissolve into each other.
  const imgs = [$('look-a'), $('look-b')];
  let front = 0, token = 0, shown = src();
  function show() {
    const url = src();
    if (url === shown) return;
    shown = url;
    const my = ++token, next = imgs[1 - front];
    const swap = () => {
      if (my !== token) return;
      next.classList.add('on'); imgs[front].classList.remove('on'); front = 1 - front;
    };
    next.onload = swap;
    next.src = url;
    if (next.complete && next.naturalWidth) { next.onload = null; swap(); }
  }

  function sync() {
    document.querySelectorAll('.neck button').forEach(b => b.classList.toggle('on', b.dataset.neck === state.neck));
    const suit = SUITS.find(o => o.id === state.suit), shirt = SHIRTS.find(o => o.id === state.shirt);
    $('look-summary').innerHTML = `${suit.name} suit<i>·</i>${shirt.name} shirt<i>·</i>${state.neck === 'tie' ? 'Silk tie' : 'Open collar'}`;
    imgs.forEach(i => { i.alt = `Model wearing a ${suit.label}, ${shirt.label} and ${NECKS[state.neck]}`; });
    const msg = `Hello Marca Oro, I would like to arrange a private fitting. I like this look: ${suit.label}, ${shirt.label}, ${NECKS[state.neck]}.`;
    $('look-cta').href = `https://wa.me/971555809944?text=${encodeURIComponent(msg)}`;
    show();
  }

  // A rail of garments on hangers. It loops for ever; whatever hangs in the centre is worn.
  function rack(el, kind, options, file) {
    const view = el.querySelector('.rack-view'), nameEl = el.querySelector('.rack-name');
    const n = options.length, M = n * 4;
    const items = [];
    for (let j = 0; j < M; j++) {
      const b = document.createElement('div');
      b.className = 'hang'; b.dataset.j = j;
      b.style.backgroundImage = `url(assets/closet/${file}-${options[j % n].id}.jpg)`;
      view.appendChild(b); items.push(b);
    }
    let pos = 0, target = 0, swing = 0, raf = 0, picked = -1;
    const gap = () => items[0].offsetWidth * .8;
    const near = d => mod(d + M / 2, M) - M / 2;

    function draw() {
      for (let j = 0; j < M; j++) {
        const d = near(j - pos), a = Math.abs(d), el = items[j];
        if (a > 3.6) { el.style.visibility = 'hidden'; continue; }
        const s = 1 - .26 * Math.min(a, 1) - .05 * clamp(a - 1, 0, 2);
        el.style.visibility = 'visible';
        el.style.zIndex = 10 - Math.round(a);
        el.style.opacity = clamp(1.02 - .32 * Math.min(a, 1) - .2 * clamp(a - 1, 0, 3), 0, 1);
        el.style.transform = `translateX(${d * gap()}px) rotate(${swing * (1 - .12 * a)}deg) scale(${s})`;
      }
      const i = mod(Math.round(pos), n);
      if (i !== picked) {
        picked = i;
        nameEl.innerHTML = `${options[i].name}<small>Wearing</small>`;
        state[kind] = options[i].id; sync();
      }
    }
    function tick() {
      const before = pos;
      pos += (target - pos) * .13;
      swing += (clamp((before - pos) * 46, -9, 9) - swing) * .2;
      if (Math.abs(target - pos) < .002 && Math.abs(swing) < .05) {
        pos = target = mod(Math.round(target), M); swing = 0; raf = 0; draw(); return;
      }
      draw(); raf = requestAnimationFrame(tick);
    }
    const run = () => { if (calm) { pos = target; swing = 0; draw(); } else if (!raf) raf = requestAnimationFrame(tick); };
    const go = t => { target = t; run(); };

    // drag or swipe along the rail; a tap brings that garment to the centre
    let drag = null;
    view.addEventListener('pointerdown', e => {
      if (e.button) return;
      cancelAnimationFrame(raf); raf = 0;
      const hit = e.target.closest('.hang');
      drag = { x: e.clientX, pos, moved: false, j: hit ? +hit.dataset.j : null, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
      view.setPointerCapture(e.pointerId);
    });
    view.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) { drag.moved = true; view.classList.add('drag'); }
      if (!drag.moved) return;
      const dt = Math.max(1, e.timeStamp - drag.lastT);
      drag.v = (e.clientX - drag.lastX) / dt; drag.lastX = e.clientX; drag.lastT = e.timeStamp;
      const before = pos;
      pos = drag.pos - dx / gap(); target = pos;
      swing += (clamp((before - pos) * 46, -9, 9) - swing) * .3;
      draw();
    });
    const end = e => {
      if (!drag) return;
      const d = drag; drag = null; view.classList.remove('drag');
      if (d.moved) go(Math.round(pos - clamp(d.v * 160 / gap(), -1.6, 1.6)));
      else if (d.j !== null && e.type === 'pointerup') go(Math.round(pos + near(d.j - pos)));
      else go(Math.round(pos));
    };
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);

    // sideways trackpad scrolling slides the rail; vertical scrolling is left to the page
    let settle = 0;
    view.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      cancelAnimationFrame(raf); raf = 0;
      pos += e.deltaX / gap(); target = pos; draw();
      clearTimeout(settle); settle = setTimeout(() => go(Math.round(pos)), 90);
    }, { passive: false });

    view.addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) { e.preventDefault(); go(Math.round(target) + step); }
    });
    el.querySelectorAll('.rack-arrow').forEach(b => b.addEventListener('click', () => go(Math.round(target) + +b.dataset.step)));
    addEventListener('resize', draw);
    draw();
  }
  rack($('rack-suit'), 'suit', SUITS, 'jacket');
  rack($('rack-shirt'), 'shirt', SHIRTS, 'shirt');

  document.querySelector('.neck').addEventListener('click', e => {
    const b = e.target.closest('[data-neck]');
    if (b) { state.neck = b.dataset.neck; sync(); }
  });
  sync();

  // Warm the cache once the closet is near, so swaps are instant.
  const warm = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    warm.disconnect();
    for (const s of SUITS) for (const h of SHIRTS) for (const n of Object.keys(NECKS)) {
      new Image().src = src({ suit: s.id, shirt: h.id, neck: n });
    }
  }, { rootMargin: '150% 0px' });
  warm.observe($('look'));
})();
