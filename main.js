(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const io = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const nums = s => s.split(',').map(Number);
  const $ = id => document.getElementById(id);

  const wrap = $('suitwrap');
  const side = p => seg(p, .10, .15) - 2 * seg(p, .26, .31) + 2 * seg(p, .42, .47) - 2 * seg(p, .58, .62);
  const track = $('track'), figure = $('figure'), measure = $('measure');
  const photoDetail = $('photo-detail'), photoFinish = $('photo-finish');
  const shade = document.querySelector('.shade'), spot = document.querySelector('.spot');
  const bar = $('bar'), count = $('count'), nav = $('nav');

  const frames = [...document.querySelectorAll('.frame')].map(el => {
    const [a, b] = nums(el.dataset.in); return { el, a, b };
  });
  const copies = [...document.querySelectorAll('.copy')].map(el => {
    const [a, b] = nums(el.dataset.range); return { el, a, b };
  });
  const mPaths = [...measure.querySelectorAll('path')];
  const mTexts = [...measure.querySelectorAll('text')];
  const chapters = [.10, .26, .42, .58, .80];

  function render() {
    const max = track.offsetHeight - innerHeight;
    const p = clamp(-track.getBoundingClientRect().top / max);

    // each photograph dissolves in over the last and settles
    for (const o of frames) {
      const t = io(seg(p, o.a, o.b));
      o.el.style.opacity = t;
      o.el.style.transform = `scale(${1.05 - .05 * t})`;
    }

    // tape-measure lines
    measure.style.opacity = seg(p, .26, .28) * (1 - seg(p, .41, .45));
    mPaths.forEach((el, i) => { el.style.strokeDashoffset = 1 - io(seg(p, .27 + i * .02, .33 + i * .02)); });
    mTexts.forEach((el, i) => { el.style.opacity = seg(p, .31 + i * .02, .34 + i * .02); });

    // push in on the cuff, then hand over to the photographs
    const zoom = io(seg(p, .60, .70));
    const toDetail = seg(p, .665, .715), toFinish = seg(p, .775, .835);
    const W = innerWidth, H = innerHeight;
    const shift = W > 860 ? io(clamp(Math.abs(side(p)))) * Math.sign(side(p)) * Math.min(W * .17, Math.max(0, (W - wrap.offsetWidth) / 2)) : 0;
    const ox = wrap.offsetLeft + wrap.offsetWidth * .235, oy = wrap.offsetTop + wrap.offsetHeight * .73;
    const tx = shift * (1 - zoom) + zoom * (W * (W > 860 ? .32 : .5) - ox), ty = zoom * (H * .5 - oy);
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
