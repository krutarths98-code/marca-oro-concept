(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const io = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const nums = s => s.split(',').map(Number);
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const wrap = $('suitwrap');
  const side = p => seg(p, .10, .15) - 2 * seg(p, .24, .29) + 2 * seg(p, .38, .43) - 2 * seg(p, .58, .62);
  const track = $('track'), figure = $('figure');
  const photoDetail = $('photo-detail'), photoFinish = $('photo-finish');
  const shade = document.querySelector('.shade'), spot = document.querySelector('.spot');
  const bar = $('bar'), count = $('count'), nav = $('nav');
  const copies = [...document.querySelectorAll('.copy')].map(el => {
    const [a, b] = nums(el.dataset.range); return { el, a, b };
  });
  const chapters = [.10, .24, .38, .58, .80];

  // ---------- the man ----------
  // One photograph of him in the finished suit, one of him before it (the suit only
  // traced in threads of gold light), and a mask for each garment. Scrolling weaves
  // each garment in; scrolling back unpicks it again.
  const cv = $('man'), ctx = cv.getContext('2d'), W = 800, H = 1200;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const s1 = mk(), c1 = s1.getContext('2d'), s2 = mk(), c2 = s2.getContext('2d');
  const pic = {}; let ready = false;
  const files = { base: 'assets/walk/base.jpg', full: 'assets/look/charcoal-white-tie.jpg', trousers: 'assets/walk/trousers.png', shirt: 'assets/walk/shirt.png', jacket: 'assets/walk/jacket.png' };
  Promise.all(Object.entries(files).map(([k, url]) => new Promise((ok, no) => {
    const im = new Image(); im.onload = () => { pic[k] = im; ok(); }; im.onerror = no; im.src = url;
  }))).then(() => { ready = true; last = ''; render(); }).catch(() => {});

  // order the suit goes on: [mask, start, end, first row, last row, direction]
  const GARMENTS = [
    ['trousers', .12, .24, 1200, 720, -1],
    ['shirt', .24, .36, 50, 975, 1],
    ['jacket', .38, .52, 80, 990, 1],
  ];
  const SOFT = 70;
  function weave(mask, t, from, to, dir) {
    if (t <= 0) return;
    c1.globalCompositeOperation = 'source-over';
    c1.clearRect(0, 0, W, H);
    c1.drawImage(pic.full, 0, 0, W, H);
    c1.globalCompositeOperation = 'destination-in';
    c1.drawImage(pic[mask], 0, 0, W, H);
    if (t < 1) {
      const edge = from + (to - from + dir * SOFT) * t;       // the row the thread has reached
      const g = c1.createLinearGradient(0, edge - dir * SOFT, 0, edge);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c1.fillStyle = g; c1.fillRect(0, 0, W, H);
      // a line of gold light where the cloth is being woven
      c2.globalCompositeOperation = 'source-over';
      c2.clearRect(0, 0, W, H);
      const b = c2.createLinearGradient(0, edge - 46, 0, edge + 46);
      b.addColorStop(0, 'rgba(226,172,110,0)'); b.addColorStop(.5, 'rgba(240,196,140,.95)'); b.addColorStop(1, 'rgba(226,172,110,0)');
      c2.fillStyle = b; c2.fillRect(0, edge - 46, W, 92);
      c2.globalCompositeOperation = 'destination-in';
      c2.drawImage(pic[mask], 0, 0, W, H);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(s1, 0, 0);
    if (t < 1) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7 * Math.sin(Math.PI * clamp(t * 1.15));
      ctx.drawImage(s2, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
  let last = '';
  function drawMan(p) {
    if (!ready) return;
    const ts = GARMENTS.map(g => io(seg(p, g[1], g[2])));
    const key = ts.map(t => t.toFixed(3)).join();
    if (key === last) return;
    last = key;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(pic.base, 0, 0, W, H);
    GARMENTS.forEach((g, i) => weave(g[0], ts[i], g[3], g[4], g[5]));
  }

  function render() {
    const max = track.offsetHeight - innerHeight;
    const p = clamp(-track.getBoundingClientRect().top / max);

    // he walks out of the dark toward you; scroll back and he walks away again
    const near = ease(seg(p, 0, .54));
    const settle = 1 - seg(p, .48, .55);
    const stride = calm ? 0 : p * 74;                           // radians of walk cycle
    const s = .44 + .56 * near;
    const bob = Math.abs(Math.sin(stride)) * -9 * settle * s;
    const sway = Math.sin(stride) * .7 * settle;
    wrap.style.transform = `translate(${sway * 6}px,${bob}px) rotate(${sway * .5}deg) scale(${s})`;
    wrap.style.opacity = .3 + .7 * seg(p, .0, .12);
    wrap.style.filter = near < .98 ? `blur(${((1 - near) * 2.6).toFixed(2)}px)` : 'none';
    drawMan(p);

    // push in on the cuff, then hand over to the photographs
    const zoom = io(seg(p, .60, .70));
    const toDetail = seg(p, .665, .715), toFinish = seg(p, .775, .835);
    const VW = innerWidth, VH = innerHeight;
    const shift = VW > 860 ? io(clamp(Math.abs(side(p)))) * Math.sign(side(p)) * Math.min(VW * .17, Math.max(0, (VW - wrap.offsetWidth) / 2)) : 0;
    const ox = wrap.offsetLeft + wrap.offsetWidth * .175, oy = wrap.offsetTop + wrap.offsetHeight * .785;
    const tx = shift * (1 - zoom) + zoom * (VW * (VW > 860 ? .32 : .5) - ox), ty = zoom * (VH * .5 - oy);
    figure.style.transformOrigin = `${ox}px ${oy}px`;
    figure.style.transform = `translate(${tx}px,${ty}px) scale(${1 + 1.5 * zoom})`;
    figure.style.opacity = 1 - toDetail;
    photoDetail.style.opacity = toDetail * (1 - toFinish);
    photoDetail.style.transform = `scale(${1.12 - .1 * seg(p, .66, .84)})`;
    photoFinish.style.opacity = toFinish;
    photoFinish.style.transform = `scale(${1.1 - .08 * seg(p, .77, 1)})`;
    shade.style.opacity = Math.max(toDetail, toFinish, zoom * .9);
    shade.classList.toggle('flip', p < .79);
    spot.style.opacity = 1 - toDetail;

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
