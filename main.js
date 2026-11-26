(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const io = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const nums = s => s.split(',').map(Number);
  const $ = id => document.getElementById(id);

  const track = $('track'), figure = $('figure');
  const photoDetail = $('photo-detail'), photoFinish = $('photo-finish');
  const shade = document.querySelector('.shade'), spot = document.querySelector('.spot'), corner = document.querySelector('.corner');
  const bar = $('bar'), count = $('count'), nav = $('nav');
  const copies = [...document.querySelectorAll('.copy')].map(el => {
    const [a, b] = nums(el.dataset.range); return { el, a, b };
  });
  const chapters = [.08, .24, .40, .60, .80];

  // ---------- the walk ----------
  // A short film of him walking in while the suit is woven onto him, cut into stills.
  // Scrolling down steps forward through them; scrolling up runs it backwards, so he
  // walks away again and the suit comes off.
  const FRAMES = 121, START = .03, END = .60;
  const cv = $('man'), ctx = cv.getContext('2d');
  const stills = new Array(FRAMES);
  const name = i => `assets/walk/f/${String(i + 1).padStart(3, '0')}.jpg`;
  let want = 0, drawn = -1;
  function nearest(i) {
    for (let d = 0; d < FRAMES; d++) {
      if (i - d >= 0 && stills[i - d]) return i - d;
      if (i + d < FRAMES && stills[i + d]) return i + d;
    }
    return -1;
  }
  function draw() {
    const i = nearest(want);
    if (i < 0 || i === drawn) return;
    drawn = i;
    ctx.drawImage(stills[i], 0, 0, cv.width, cv.height);
  }
  function fetchStill(i) {
    return new Promise(done => {
      const im = new Image();
      im.onload = () => { stills[i] = im; if (Math.abs(i - want) <= Math.abs(drawn - want) || drawn < 0) { drawn = -1; draw(); } done(); };
      im.onerror = done;
      im.src = name(i);
    });
  }
  // coarse to fine, so there is something to show at every point of the scroll straight away
  (async () => {
    await fetchStill(0);
    const seen = new Set([0]);
    for (const stepSize of [16, 8, 4, 2, 1]) {
      const batch = [];
      for (let i = 0; i < FRAMES; i += stepSize) if (!seen.has(i)) { seen.add(i); batch.push(i); }
      for (let k = 0; k < batch.length; k += 8) await Promise.all(batch.slice(k, k + 8).map(fetchStill));
    }
  })();

  function render() {
    const max = track.offsetHeight - innerHeight;
    const p = clamp(-track.getBoundingClientRect().top / max);

    want = Math.round(seg(p, START, END) * (FRAMES - 1));
    draw();

    // push in on the cuff, then hand over to the photographs
    const zoom = io(seg(p, .61, .70));
    const toDetail = seg(p, .665, .715), toFinish = seg(p, .775, .835);
    figure.style.transform = `scale(${1 + 1.6 * zoom})`;
    figure.style.opacity = (.55 + .45 * seg(p, 0, .05)) * (1 - toDetail);
    corner.style.opacity = 1 - toDetail;
    photoDetail.style.opacity = toDetail * (1 - toFinish);
    photoDetail.style.transform = `scale(${1.12 - .1 * seg(p, .66, .84)})`;
    photoFinish.style.opacity = toFinish;
    photoFinish.style.transform = `scale(${1.1 - .08 * seg(p, .77, 1)})`;
    shade.style.opacity = Math.max(toDetail, toFinish, zoom * .9);
    shade.classList.toggle('flip', p < .79);
    if (spot) spot.style.opacity = 0;

    for (const o of copies) {
      const span = o.b - o.a;
      const fin = seg(p, o.a, o.a + span * .22), fout = seg(p, o.b - span * .16, o.b);
      const op = o.a < 0 ? 1 - fout : Math.min(fin, 1 - (o.b > 1 ? 0 : fout));
      o.el.style.opacity = op;
      o.el.style.visibility = op > .01 ? 'visible' : 'hidden';
      o.el.style.transform = `translateY(calc(-50% + ${(1 - ease(fin)) * 36 - fout * 28}px))`;
    }

    bar.style.transform = `scaleX(${p})`;
    const ch = chapters.filter(c => p >= c).length;
    count.textContent = `0${ch} / 05`;
    nav.classList.toggle('solid', scrollY > track.offsetHeight - innerHeight * .5);
  }

  let ticking = false;
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; render(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  render();

  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); }
  }), { threshold: .15 });
  document.querySelectorAll('.reveal-up').forEach(el => obs.observe(el));
})();
