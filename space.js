(() => {
  const css = document.createElement('style');
  css.textContent = `
    html{background:#000!important}
    body{background:transparent!important}
    body *:not(canvas):not(img){background-color:transparent!important;background-image:none!important;color:#eee6d2!important;-webkit-text-fill-color:currentColor}
    h1,h2,h3,nav a{color:#f4cd72!important;text-shadow:0 0 14px #000,0 0 18px rgba(244,205,114,.35)}
    p{text-shadow:0 1px 8px #000,0 0 3px #000}
    a[href^="mailto"]{border:1px solid #f4cd72!important;border-radius:40px}
    img[src*="profile"]{width:170px!important;height:170px!important;object-fit:cover;border-radius:50%!important;border:2px solid #f4cd72;box-shadow:0 0 30px rgba(244,205,114,.5);animation:float 6s ease-in-out infinite}
    @keyframes float{50%{transform:translateY(-10px)}}
    .rise{opacity:0;transform:translateY(30px)}
    h1,h2,p{transition:opacity 1s,transform 1s}
    @media(prefers-reduced-motion:reduce){img{animation:none!important}}
  `;
  document.head.append(css);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = z => {
    const c = document.createElement('canvas');
    c.style.cssText = `position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:${z}`;
    document.body.append(c);
    return c;
  };
  const back = layer(-1), front = layer(9999);
  const b = back.getContext('2d'), f = front.getContext('2d');
  const rand = (a, z) => a + Math.random() * (z - a);
  let W, H, R, stars, disk, sparks = [], meteor = null;

  // Optional real photograph: upload blackhole.jpg next to index.html
  const photo = new Image();
  photo.src = 'blackhole.jpg';

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 3);
    W = innerWidth; H = innerHeight;
    for (const c of [back, front]) {
      c.width = W * d; c.height = H * d;
      c.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
    }
    R = Math.min(W, H) * 0.11;
    stars = Array.from({length: Math.min(450, W * H / 2500)}, () =>
      ({x: rand(0, W), y: rand(0, H), r: rand(.2, 1.4), p: rand(0, 6.3), s: rand(.5, 2)}));
    disk = Array.from({length: 1100}, () => {
      const k = Math.pow(Math.random(), 1.8);
      return {d: 1.35 + k * 2.4, a: rand(0, 6.3), k, len: rand(.08, .3)};
    });
  }

  // Half of the tilted accretion disk (far side or near side)
  function ring(t, front_) {
    for (const p of disk) {
      const a = (p.a + t * 1.6 / Math.pow(p.d, 1.5)) % (Math.PI * 2);
      if ((a < Math.PI) !== front_) continue;
      const boost = 1 - .55 * Math.cos(a); // approaching side looks brighter
      b.strokeStyle = `hsla(${44 - p.k * 28},100%,${85 - p.k * 45}%,${(1 - p.k) * .5 * boost})`;
      b.lineWidth = 1.4;
      b.beginPath();
      b.ellipse(0, 0, p.d * R, p.d * R * .22, 0, a, a + p.len);
      b.stroke();
    }
  }

  function hole(t) {
    b.save();
    b.translate(W * .72, H * .24);
    if (photo.complete && photo.naturalWidth) {
      const s = R * 6, h = s * photo.naturalHeight / photo.naturalWidth;
      b.globalCompositeOperation = 'lighter';
      b.drawImage(photo, -s / 2, -h / 2, s, h);
      b.restore();
      return;
    }
    b.rotate(-.18);
    const glow = b.createRadialGradient(0, 0, R, 0, 0, R * 3);
    glow.addColorStop(0, 'rgba(255,150,50,.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = glow;
    b.fillRect(-R * 3, -R * 3, R * 6, R * 6);
    b.globalCompositeOperation = 'lighter';
    ring(t, false);
    // light bent over and under the shadow
    b.shadowColor = '#ff9a2e'; b.shadowBlur = 25;
    for (let i = 0; i < 7; i++) {
      b.strokeStyle = `rgba(255,${200 - i * 18},${120 - i * 14},${.55 - i * .07})`;
      b.lineWidth = 3;
      b.beginPath(); b.arc(0, 0, R * (1.08 + i * .06), Math.PI, Math.PI * 2); b.stroke();
    }
    b.globalCompositeOperation = 'source-over';
    b.fillStyle = '#000';
    b.beginPath(); b.arc(0, 0, R, 0, 7); b.fill();
    b.strokeStyle = '#ffe2ae'; b.lineWidth = 1.5; b.stroke();
    b.shadowBlur = 0;
    b.globalCompositeOperation = 'lighter';
    ring(t, true);
    b.restore();
  }

  function star(x, y, r, angle, alpha) {
    f.save(); f.translate(x, y); f.rotate(angle);
    f.globalAlpha = alpha; f.fillStyle = '#ffd56b';
    f.beginPath();
    for (let i = 0; i < 10; i++) {
      const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5;
      f.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    f.fill(); f.restore();
  }

  function burst(x, y, n) {
    for (let i = 0; i < n && sparks.length < 250; i++)
      sparks.push({x, y, vx: rand(-2.5, 2.5), vy: rand(-3, 1.5), r: rand(3, 8), a: rand(0, 6), life: 1});
  }
  addEventListener('pointerdown', e => burst(e.clientX, e.clientY, 18));
  addEventListener('pointermove', e => burst(e.clientX, e.clientY, 2));
  addEventListener('touchmove', e => burst(e.touches[0].clientX, e.touches[0].clientY, 2), {passive: true});

  function frame(ms) {
    const t = ms / 1000;
    b.clearRect(0, 0, W, H);
    for (const s of stars) {
      b.fillStyle = `rgba(255,248,230,${.55 + .45 * Math.sin(t * s.s + s.p)})`;
      b.beginPath(); b.arc(s.x, s.y, s.r, 0, 7); b.fill();
    }
    hole(calm ? 0 : t);
    if (!calm && !meteor && Math.random() < .006) meteor = {x: rand(0, W), y: rand(0, H * .5), life: 1};
    if (meteor) {
      const m = meteor;
      b.strokeStyle = `rgba(255,225,160,${m.life})`; b.lineWidth = 2;
      b.beginPath(); b.moveTo(m.x, m.y); b.lineTo(m.x - 90, m.y - 35); b.stroke();
      m.x += 11; m.y += 4.3; m.life -= .02;
      if (m.life <= 0) meteor = null;
    }
    f.clearRect(0, 0, W, H);
    for (const p of sparks) {
      p.x += p.vx; p.y += p.vy; p.vy += .06; p.a += .08; p.life -= .018;
      if (p.life > 0) star(p.x, p.y, p.r * p.life, p.a, p.life);
    }
    sparks = sparks.filter(p => p.life > 0);
    requestAnimationFrame(frame);
  }

  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) e.target.classList.remove('rise');
  }));
  if (!calm) document.querySelectorAll('h1,h2,p').forEach(el => { el.classList.add('rise'); seen.observe(el); });

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
