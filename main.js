/* =========================================================
   Codex Baba Ji — landing page interactions
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Preloader → page reveal ---------- */
  const t0 = performance.now();
  let revealed = false;
  function revealPage() {
    if (revealed) return;
    revealed = true;
    document.body.classList.remove('loading');
    document.body.classList.add('loaded');
  }
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2200))]).then(() => {
    const minShow = reduceMotion ? 0 : 1000;
    setTimeout(revealPage, Math.max(0, minShow - (performance.now() - t0)));
  });
  setTimeout(revealPage, 4000); // safety net

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Starfield background ---------- */
  function initStars() {
    const canvas = $('#stars');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    let stars = [];
    let shoot = null, nextShoot = rand(2, 5);

    function build() {
      const count = Math.round(clamp((w * h) / 7000, 60, 240));
      stars = Array.from({ length: count }, () => ({
        x: Math.random(), y: Math.random(), z: rand(0.15, 1), p: rand(0, Math.PI * 2),
      }));
    }

    function draw(now, dt) {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (dt) {
          s.x -= dt * 0.006 * s.z;
          if (s.x < 0) { s.x += 1; s.y = Math.random(); }
        }
        const tw = 0.55 + 0.45 * Math.sin(now * 0.0016 * (0.5 + s.z) + s.p);
        ctx.globalAlpha = (0.12 + 0.7 * s.z) * tw;
        ctx.fillStyle = s.z > 0.85 ? '#ffd3dc' : '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, 0.4 + s.z * 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!dt) return;
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) {
        shoot = { x: rand(0.35, 1.05) * w, y: rand(0, 0.35) * h, vx: -rand(520, 820), vy: rand(170, 290), life: 1 };
        nextShoot = rand(4, 9);
      }
      if (shoot) {
        shoot.x += shoot.vx * dt;
        shoot.y += shoot.vy * dt;
        shoot.life -= dt * 1.2;
        const tx = shoot.x - shoot.vx * 0.16, ty = shoot.y - shoot.vy * 0.16;
        const g = ctx.createLinearGradient(shoot.x, shoot.y, tx, ty);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * Math.max(shoot.life, 0)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoot.x, shoot.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        if (shoot.life <= 0) shoot = null;
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = window.innerWidth, nh = window.innerHeight;
      const rebuild = !stars.length || Math.abs(nw - w) > 40;
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rebuild) build();
      if (reduceMotion) draw(0, 0);
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    if (reduceMotion) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  }

  /* ---------- Hero flight-curve demo ---------- */
  function initFlight() {
    const card = $('#flightCard');
    const canvas = $('#flight');
    if (!card || !canvas) return;
    const screen = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const hud = $('#hud');
    const hudLabel = $('#hudLabel');
    const hudMult = $('#hudMult');
    const hudBar = $('#hudBar');
    const pill = $('#cashPill');
    const historyEl = $('#history');
    const targetVal = $('#targetVal');

    const RATE = 0.24;          // exponential growth of the multiplier per second
    const WAIT = 2.6;           // countdown between rounds (s)
    const END = 2.4;            // how long the "round over" state stays (s)
    const TARGETS = [1.8, 2, 2, 2.5, 3];

    let W = 0, H = 0, dpr = 1;
    let state = 'wait', stateT = 0, elapsed = 0, mult = 1, time = 0, gridShift = 0;
    let crashAt = 2, target = 2, hit = false, pendingBurst = false;
    let plane = { x: 0, y: 0, a: 0 };
    let fly = null;
    let trail = [];
    let sparks = [];
    let lastLabel = '', lastValue = '';

    // Demo round end-point: heavy-tailed, so roughly half the rounds end below 2x.
    const crashPoint = () => clamp(0.97 / (1 - Math.random()), 1.08, 16);
    const pickTarget = () => TARGETS[Math.floor(Math.random() * TARGETS.length)];
    const box = () => ({ L: 46, R: W - 20, T: 26, B: H - 30 });

    function setHud(label, value) {
      if (label !== lastLabel) { hudLabel.textContent = label; lastLabel = label; }
      if (value !== lastValue) { hudMult.textContent = value; lastValue = value; }
    }
    function showPill(text, miss) {
      pill.textContent = text;
      pill.classList.toggle('miss', !!miss);
      pill.classList.add('show');
    }
    const hidePill = () => pill.classList.remove('show');

    function addHistory(v, animate) {
      const chip = document.createElement('span');
      chip.className = 'fh-chip ' + (v < 2 ? 'lo' : v < 5 ? 'mid' : 'hi') + (animate ? ' new' : '');
      chip.textContent = v.toFixed(2) + 'x';
      historyEl.prepend(chip);
      while (historyEl.children.length > 10) historyEl.lastElementChild.remove();
    }

    function toWait() {
      state = 'wait'; stateT = 0; elapsed = 0; mult = 1; gridShift = 0;
      hit = false; fly = null;
      target = pickTarget();
      targetVal.textContent = target.toFixed(2) + 'x';
      hud.className = 'hud wait';
      hidePill();
    }

    function startFlight() {
      state = 'fly'; stateT = 0; elapsed = 0; mult = 1;
      crashAt = crashPoint();
      hud.className = 'hud fly';
      trail = [];
    }

    function endFlight() {
      state = 'end'; stateT = 0;
      fly = {
        x: plane.x, y: plane.y,
        vx: Math.cos(plane.a) * 170 + 90,
        vy: Math.sin(plane.a) * 170 - 50,
        a: plane.a,
      };
      hud.className = 'hud over';
      setHud('Round over', crashAt.toFixed(2) + 'x');
      if (!hit) showPill('Ended below target · stick to the plan', true);
      addHistory(crashAt, true);
    }

    function burst(x, y) {
      for (let i = 0; i < 30; i++) {
        const a = rand(0, Math.PI * 2), sp = rand(60, 230);
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.5 ? '46,229,157' : '255,197,61' });
      }
    }

    function update(dt) {
      time += dt;
      if (state === 'wait') {
        stateT += dt;
        const left = Math.max(0, WAIT - stateT);
        setHud('Next flight in', left.toFixed(1) + 's');
        hudBar.style.transform = `scaleX(${(left / WAIT).toFixed(3)})`;
        if (stateT >= WAIT) startFlight();
      } else if (state === 'fly') {
        elapsed += dt;
        gridShift += dt * 60;
        mult = Math.exp(RATE * elapsed);
        if (!hit && mult >= target && target < crashAt) {
          hit = true;
          pendingBurst = true;
          showPill(`✓ Auto cash-out at ${target.toFixed(2)}x`, false);
        }
        if (mult >= crashAt) {
          mult = crashAt;
          setHud('Flying', mult.toFixed(2) + 'x');
          endFlight();
        } else {
          setHud('Flying', mult.toFixed(2) + 'x');
        }
      } else {
        stateT += dt;
        fly.vx += 540 * dt;
        fly.vy -= 400 * dt;
        fly.x += fly.vx * dt;
        fly.y += fly.vy * dt;
        fly.a = clamp(Math.atan2(fly.vy, fly.vx), -1.1, 0);
        if (stateT >= END) toWait();
      }

      for (const p of trail) { p.life -= dt * 1.7; p.x += p.vx * dt; p.y += p.vy * dt; p.r *= 1 + dt * 0.9; }
      trail = trail.filter((p) => p.life > 0);
      for (const s of sparks) { s.life -= dt * 1.3; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
      sparks = sparks.filter((s) => s.life > 0);
    }

    function drawPlane(x, y, a, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.scale(s, s);

      // glow
      ctx.shadowColor = 'rgba(255, 45, 85, 0.9)';
      ctx.shadowBlur = 20;

      // tail fin
      ctx.fillStyle = '#b30f33';
      ctx.beginPath();
      ctx.moveTo(-21, -2); ctx.lineTo(-28, -16); ctx.lineTo(-19, -16); ctx.lineTo(-10, -4);
      ctx.closePath(); ctx.fill();

      // fuselage
      const body = ctx.createLinearGradient(0, -8, 0, 8);
      body.addColorStop(0, '#ff7690');
      body.addColorStop(1, '#d1123b');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-27, -1);
      ctx.bezierCurveTo(-21, -8, 6, -9, 17, -6);
      ctx.bezierCurveTo(24, -4, 27, -1, 27, 1);
      ctx.bezierCurveTo(25, 5, 16, 7, 4, 7);
      ctx.bezierCurveTo(-12, 7, -24, 4, -27, -1);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      // cockpit glass
      ctx.fillStyle = 'rgba(255, 232, 238, 0.92)';
      ctx.beginPath();
      ctx.moveTo(7, -7); ctx.quadraticCurveTo(15, -7, 20, -3); ctx.lineTo(8, -3);
      ctx.closePath(); ctx.fill();

      // stripe
      ctx.fillStyle = 'rgba(255, 197, 61, 0.9)';
      ctx.fillRect(-14, 0, 22, 2);

      // wing
      ctx.fillStyle = '#9e0c2c';
      ctx.beginPath();
      ctx.moveTo(-7, 2); ctx.lineTo(9, 2); ctx.lineTo(1, 16); ctx.lineTo(-8, 16);
      ctx.closePath(); ctx.fill();

      // propeller (spinning blur)
      const ph = Math.abs(Math.sin(time * 38)) * 12 + 3;
      ctx.fillStyle = 'rgba(255, 210, 120, 0.85)';
      ctx.beginPath();
      ctx.ellipse(28.5, 0.5, 1.8, ph, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffc53d';
      ctx.beginPath();
      ctx.arc(28, 0.5, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function render() {
      if (!W || !H) return;
      const { L, R, T, B } = box();
      const pw = R - L, ph = B - T;
      const s = clamp(W / 560, 0.62, 1);
      ctx.clearRect(0, 0, W, H);

      const e = state === 'wait' ? 0 : elapsed;
      const m = state === 'wait' ? 1 : mult;
      const xRange = Math.max(7, e * 1.15);
      const yMax = Math.max(2.3, 1 + (m - 1) * 1.3);
      const X = (t) => L + (t / xRange) * pw;
      const Y = (v) => B - ((v - 1) / (yMax - 1)) * ph;

      // moving vertical grid
      const gap = 46;
      const off = gridShift % gap;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.beginPath();
      for (let x = L + gap - off; x < R; x += gap) { ctx.moveTo(x, T); ctx.lineTo(x, B); }
      ctx.stroke();

      // horizontal ticks + labels
      const steps = [0.25, 0.5, 1, 2, 5, 10];
      const step = steps.find((st) => (yMax - 1) / st <= 5) || 10;
      const dec = step < 0.5 ? 2 : step < 1 ? 1 : 0;
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const v = 1 + i * step;
        if (v > yMax) break;
        const y = Y(v);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.fillText(v.toFixed(dec) + 'x', L - 8, y);
      }

      // axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke();

      // auto cash-out target line
      const ty = Y(target);
      if (ty >= T) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -gridShift;
        ctx.strokeStyle = hit ? 'rgba(46, 229, 157, 0.65)' : 'rgba(255, 197, 61, 0.6)';
        ctx.beginPath(); ctx.moveTo(L, ty); ctx.lineTo(R, ty); ctx.stroke();
        ctx.restore();
        ctx.font = '700 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = hit ? 'rgba(46, 229, 157, 0.95)' : 'rgba(255, 197, 61, 0.9)';
        ctx.fillText(`AUTO CASH-OUT ${target.toFixed(2)}x`, R - 2, ty - 5);
      }

      // the curve
      let tipX = L, tipY = B, ang = 0;
      if (e > 0) {
        const N = 72;
        const path = new Path2D();
        let px = L, py = B, qx = L, qy = B;
        for (let i = 0; i <= N; i++) {
          const t = (e * i) / N;
          const x = X(t);
          const y = Y(Math.min(Math.exp(RATE * t), m));
          if (i === 0) path.moveTo(x, y); else path.lineTo(x, y);
          qx = px; qy = py; px = x; py = y;
        }
        tipX = px; tipY = py;
        ang = clamp(Math.atan2(py - qy, px - qx), -1.05, 0);

        const over = state === 'end';
        const area = new Path2D(path);
        area.lineTo(tipX, B);
        area.lineTo(L, B);
        area.closePath();
        const fg = ctx.createLinearGradient(0, T, 0, B);
        fg.addColorStop(0, over ? 'rgba(255, 45, 85, 0.1)' : 'rgba(255, 45, 85, 0.4)');
        fg.addColorStop(1, 'rgba(255, 45, 85, 0.02)');
        ctx.fillStyle = fg;
        ctx.fill(area);

        const sg = ctx.createLinearGradient(L, 0, Math.max(tipX, L + 1), 0);
        sg.addColorStop(0, over ? 'rgba(255, 45, 85, 0.35)' : '#ff2d55');
        sg.addColorStop(1, over ? 'rgba(255, 130, 130, 0.45)' : '#ffc53d');
        ctx.save();
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = sg;
        if (!over) { ctx.shadowColor = 'rgba(255, 60, 90, 0.9)'; ctx.shadowBlur = 16; }
        ctx.stroke(path);
        ctx.restore();
      }

      // cash-out marker on the curve
      if (hit && e > 0) {
        const hx = X(Math.log(target) / RATE), hy = Y(target);
        if (pendingBurst) { burst(hx, hy); pendingBurst = false; }
        ctx.save();
        ctx.fillStyle = '#2ee59d';
        ctx.shadowColor = '#2ee59d';
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(46, 229, 157, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(hx, hy, 10 + Math.sin(time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
      }

      // plane position
      let px, py, pa;
      if (state === 'end' && fly) {
        px = fly.x; py = fly.y; pa = fly.a;
      } else {
        const minX = L + 30 * s, maxY = B - 13 * s;
        px = Math.max(tipX, minX);
        py = Math.min(tipY, maxY) + Math.sin(time * (state === 'wait' ? 3 : 5)) * 1.4;
        pa = state === 'wait' ? 0 : ang;
      }
      plane = { x: px, y: py, a: pa };

      // exhaust trail
      if (state !== 'wait' && !reduceMotion) {
        const rx = px - Math.cos(pa) * 26 * s, ry = py - Math.sin(pa) * 26 * s;
        trail.push({
          x: rx, y: ry,
          vx: -Math.cos(pa) * rand(30, 70) + rand(-10, 10),
          vy: -Math.sin(pa) * rand(30, 70) + rand(-12, 12),
          life: 1, r: rand(1.5, 3.4) * s,
        });
        if (trail.length > 90) trail.shift();
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of trail) {
        ctx.fillStyle = `rgba(255, ${Math.round(110 + 90 * p.life)}, 60, ${(0.45 * p.life).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      for (const sp of sparks) {
        ctx.fillStyle = `rgba(${sp.c}, ${Math.max(sp.life, 0).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (px < W + 80 && py > -80) drawPlane(px, py, pa, s);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = screen.clientWidth;
      H = screen.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) render();
    }

    let running = false, raf = 0, last = 0, inView = false;
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      render();
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running || reduceMotion) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }

    // seed a few demo rounds so the strip isn't empty
    for (let i = 0; i < 7; i++) addHistory(crashPoint(), false);
    toWait();

    if (reduceMotion) {
      // single static frame mid-flight
      state = 'fly'; target = 2; targetVal.textContent = '2.00x';
      elapsed = Math.log(2.64) / RATE; mult = 2.64; hit = true;
      hud.className = 'hud fly';
      setHud('Flying', '2.64x');
      showPill('✓ Auto cash-out at 2.00x', false);
    }

    new ResizeObserver(resize).observe(screen);
    resize();

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !document.hidden) start(); else stop();
    }, { threshold: 0.05 }).observe(card);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else if (inView) start();
    });
  }

  /* ---------- Marquee: fill + loop seamlessly ---------- */
  function initMarquee() {
    $$('.band').forEach((band) => {
      const track = $('.track', band);
      const base = Array.from(track.children);
      let guard = 0;
      while (track.scrollWidth < band.clientWidth + 200 && guard++ < 8) {
        base.forEach((n) => track.appendChild(n.cloneNode(true)));
      }
      Array.from(track.children).forEach((n) => track.appendChild(n.cloneNode(true)));
      track.style.animationDuration = `${Math.round(track.scrollWidth / 2 / 70)}s`;
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Nav state, progress bar, strategy timeline ---------- */
  function initScroll() {
    const nav = $('.nav');
    const progress = $('.progress');
    const timeline = $('.timeline');
    const rules = $$('.rule');
    let ticking = false;

    function onScroll() {
      ticking = false;
      const y = window.scrollY;
      nav.classList.toggle('scrolled', y > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;

      if (timeline) {
        const vh = window.innerHeight;
        const line = vh * 0.62;
        const r = timeline.getBoundingClientRect();
        const p = clamp((line - r.top) / r.height, 0, 1);
        timeline.style.setProperty('--p', p.toFixed(3));
        rules.forEach((rule) => {
          rule.classList.toggle('active', rule.getBoundingClientRect().top + 34 < line);
        });
      }
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------- Pointer effects (desktop only) ---------- */
  function initPointer() {
    // spotlight on cards works for any pointer; tilt only for mouse
    $$('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        if (finePointer && !reduceMotion) {
          const rx = (y / r.height - 0.5) * -8;
          const ry = (x / r.width - 0.5) * 8;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
        }
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });

    if (!finePointer || reduceMotion) return;

    // magnetic buttons
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${(x * 0.2).toFixed(1)}px, ${(y * 0.3).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    // hero parallax for floating chips
    const hero = $('.hero');
    if (hero) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      hero.addEventListener('pointerleave', () => {
        hero.style.setProperty('--px', '0');
        hero.style.setProperty('--py', '0');
      });
    }

    // soft cursor glow
    const glow = $('.cursor-glow');
    if (glow) {
      let tx = window.innerWidth / 2, ty = window.innerHeight / 2, cx = tx, cy = ty, moving = false;
      const follow = () => {
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        glow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) requestAnimationFrame(follow);
        else moving = false;
      };
      window.addEventListener('pointermove', (e) => {
        tx = e.clientX; ty = e.clientY;
        glow.classList.add('on');
        if (!moving) { moving = true; requestAnimationFrame(follow); }
      }, { passive: true });
      document.addEventListener('pointerleave', () => glow.classList.remove('on'));
    }
  }

  /* ---------- Telegram-style chat preview ---------- */
  function initChat() {
    const body = $('#chat');
    if (!body) return;
    const msgs = [
      { t: '10:02', h: '📈 Trend update', b: "Today's round-history breakdown is live. Read it before you play." },
      { t: '12:30', h: '🎯 Strategy of the day', b: 'Set your auto cash-out before the round starts — and stick to it.' },
      { t: '16:45', h: '⚡ Real-time update', b: "New post just dropped. Notifications on? You won't miss the next one." },
      { t: '21:10', h: '🧠 Smart play reminder', b: 'Fixed budget. No chasing losses. Take breaks.' },
    ];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function bubble(m) {
      const el = document.createElement('div');
      el.className = 'msg';
      const h = document.createElement('b');
      h.textContent = m.h;
      const time = document.createElement('time');
      time.textContent = m.t;
      el.append(h, document.createTextNode(m.b), time);
      return el;
    }

    if (reduceMotion) { msgs.forEach((m) => body.appendChild(bubble(m))); return; }

    async function play() {
      for (;;) {
        body.classList.remove('fade');
        body.replaceChildren();
        for (const m of msgs) {
          const typing = document.createElement('div');
          typing.className = 'typing';
          typing.innerHTML = '<i></i><i></i><i></i>';
          body.appendChild(typing);
          await sleep(900);
          typing.replaceWith(bubble(m));
          await sleep(1500);
        }
        await sleep(4500);
        body.classList.add('fade');
        await sleep(600);
      }
    }

    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { io.disconnect(); play(); }
    }, { threshold: 0.3 });
    io.observe(body);
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    $$('.faq-item').forEach((item) => {
      const btn = $('.faq-q', item);
      btn.addEventListener('click', () => {
        const open = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
    });
  }

  /* ---------- Copy Telegram link ---------- */
  function initCopy() {
    $$('[data-copy]').forEach((btn) => {
      const label = $('.copy-label', btn);
      btn.addEventListener('click', async () => {
        const text = btn.getAttribute('data-copy');
        let ok = false;
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { ok = document.execCommand('copy'); } catch (__) { ok = false; }
          ta.remove();
        }
        label.textContent = ok ? 'Copied ✓' : 'Copy failed';
        btn.classList.toggle('copied', ok);
        setTimeout(() => { label.textContent = 'Copy link'; btn.classList.remove('copied'); }, 1800);
      });
    });
  }

  /* ---------- Mobile sticky CTA ---------- */
  function initSticky() {
    const sticky = $('.sticky-cta');
    const heroCta = $('#heroCta');
    const finalCta = $('#join');
    if (!sticky || !heroCta || !finalCta) return;
    let heroVisible = true, finalVisible = false;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.target === heroCta) heroVisible = en.isIntersecting;
        else finalVisible = en.isIntersecting;
      });
      sticky.classList.toggle('show', !heroVisible && !finalVisible);
    });
    io.observe(heroCta);
    io.observe(finalCta);
  }

  initStars();
  initFlight();
  initMarquee();
  initReveal();
  initScroll();
  initPointer();
  initChat();
  initFaq();
  initCopy();
  initSticky();
})();
