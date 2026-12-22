(() => {
  const TEXT = {
    es: {
      ready: 'Subí sin parar', help: 'Tocá o apretá espacio para saltar de pared.\nEsquivá púas y estrellas. A los pájaros dorados, cortalos en el aire.',
      play: 'Jugar', paused: 'Pausa', resume: 'Seguir', again: 'Otra vez',
      record: '¡Nuevo récord!', best: 'Récord'
    },
    en: {
      ready: 'Keep climbing', help: 'Tap or press space to jump to the other wall.\nDodge spikes and stars. Slash golden birds in mid-air.',
      play: 'Play', paused: 'Paused', resume: 'Resume', again: 'Play again',
      record: 'New record!', best: 'Best'
    }
  }[document.documentElement.lang];

  const W = 400, H = 700, WALL = 56, NINJA_Y = 500;
  const REACH = W / 2 - WALL - 17; // del centro a la posición del ninja en la pared
  const LEAP = 0.26, UNITS = 40, BIRD_BONUS = 10;
  const INK = '#f7f4ee', CORAL = '#ff6044', GOLD = '#ffc24b', STEEL = '#d8d4cc';

  const $ = id => document.getElementById(id);
  const stage = $('stage'), panel = $('panel');
  const canvas = stage.querySelector('canvas');
  const c = canvas.getContext('2d');

  let state = 'ready', best = 0, last = 0, frame = 0;
  let climbed, side, leap, queued, bonus, rows, nextRow, sparks, trail, fall, clock;
  try { best = Number(localStorage.getItem('jsred.trepa-ninja.best')) || 0; } catch {}

  const speed = () => Math.min(230 + climbed * 0.012, 480);
  const score = () => Math.floor(climbed / UNITS) + bonus;
  const screenY = y => NINJA_Y - (y - climbed);
  const ease = t => t * t * (3 - 2 * t);
  const ninjaX = () => W / 2 + REACH * (leap === null ? side : side * (2 * ease(leap) - 1));
  // Se mueven entre paredes y llegan a la suya justo al cruzarse con el ninja,
  // así la pared opuesta siempre queda libre.
  const flyerX = row => W / 2 + row.side * REACH * Math.cos((row.y - climbed) / 90);

  function reset() {
    climbed = 0; side = -1; leap = null; queued = false; bonus = 0;
    rows = []; nextRow = 620; sparks = []; trail = []; fall = null; clock = 0;
  }

  function spawn() {
    while (nextRow < climbed + H) {
      const roll = Math.random();
      const kind = nextRow > 1800 && roll < 0.25 ? 'star' : nextRow > 1100 && roll < 0.5 ? 'bird' : 'spikes';
      const size = kind === 'spikes' ? 40 + 20 * Math.floor(Math.random() * 3) : 0;
      rows.push({ kind, size, y: nextRow, side: Math.random() < 0.5 ? -1 : 1 });
      nextRow += size + speed() * Math.max(0.58, 0.95 - nextRow / 50000);
    }
    rows = rows.filter(row => row.y + row.size > climbed - 260);
  }

  function burst(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2, force = 60 + Math.random() * 180;
      sparks.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, life: 0.5, color });
    }
  }

  function jump(direction) {
    if (leap !== null) {
      if (leap > 0.5 && direction !== side) queued = true;
    } else if (direction !== side) {
      side = -side;
      leap = 0;
    }
  }

  function hits(row, x) {
    if (row.kind === 'spikes') {
      const near = Math.max(row.y, Math.min(climbed, row.y + row.size));
      const tip = row.side < 0 ? WALL + 24 : W - WALL - 24;
      const dx = row.side < 0 ? Math.max(0, x - tip) : Math.max(0, tip - x);
      return Math.hypot(dx, near - climbed) < 13;
    }
    const slashing = row.kind === 'bird' && leap !== null;
    return Math.hypot(flyerX(row) - x, row.y - climbed) < (slashing ? 48 : 27);
  }

  function step(dt) {
    clock += dt;
    for (const spark of sparks) {
      spark.x += spark.vx * dt; spark.y += spark.vy * dt; spark.life -= dt;
    }
    sparks = sparks.filter(spark => spark.life > 0);

    if (state === 'falling') {
      fall.v += 1500 * dt;
      fall.y += fall.v * dt;
      fall.x += (W / 2 - fall.x) * dt * 3;
      if (fall.y > H + 60) finish();
      return;
    }

    climbed += speed() * dt;
    if (leap !== null) {
      leap += dt / LEAP;
      if (leap >= 1) {
        leap = null;
        if (queued) { queued = false; jump(); }
      }
    }
    spawn();
    const x = ninjaX();
    trail.unshift({ x, y: climbed });
    trail.length = Math.min(trail.length, 12);

    for (const row of rows) {
      if (row.gone || !hits(row, x)) continue;
      if (row.kind === 'bird' && leap !== null) {
        row.gone = true;
        bonus += BIRD_BONUS;
        burst(flyerX(row), screenY(row.y), GOLD);
      } else {
        burst(x, NINJA_Y, CORAL);
        fall = { x, y: NINJA_Y, v: -420 };
        state = 'falling';
        return;
      }
    }
  }

  function show(title, detail, button) {
    $('title').textContent = title;
    $('detail').textContent = detail;
    $('play').textContent = button;
    panel.hidden = false;
  }

  function finish() {
    const total = score(), record = total > best;
    if (record) {
      best = total;
      try { localStorage.setItem('jsred.trepa-ninja.best', best); } catch {}
    }
    state = 'over';
    show(`${total} m`, record ? TEXT.record : `${TEXT.best}: ${best} m`, TEXT.again);
  }

  function start() {
    if (state !== 'paused') reset();
    state = 'playing';
    panel.hidden = true;
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    show(TEXT.paused, `${score()} m`, TEXT.resume);
  }

  function loop(now) {
    if (state !== 'playing' && state !== 'falling') return;
    step(Math.max(0, Math.min((now - last) / 1000, 1 / 30)));
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  }

  function shape(points, color) {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.fill();
  }

  function strokePath(points, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
  }

  function drawBackground() {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b1016');
    sky.addColorStop(1, '#4a1b1a');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#a93b2d';
    c.beginPath();
    c.arc(225, 235, 88, 0, 7);
    c.fill();
    for (let i = 0; i < 5; i++) {
      const y = (i * 190 + climbed * 0.18) % 950 - 120;
      const x = 80 + i * 97 % 170;
      c.fillStyle = 'rgb(44 20 26 / 75%)';
      c.beginPath();
      c.roundRect(x, y, 150, 16, 8);
      c.roundRect(x - 45, y + 12, 150, 16, 8);
      c.fill();
    }
  }

  function drawWalls() {
    for (const flip of [1, -1]) {
      c.save();
      if (flip < 0) { c.translate(W, 0); c.scale(-1, 1); }
      c.fillStyle = '#141116';
      c.fillRect(0, 0, WALL, H);
      c.fillStyle = '#2a242b';
      const first = Math.floor((climbed - 250) / 70);
      for (let i = first; i < first + 13; i++) {
        const y = screenY(i * 70);
        c.fillRect(0, y, WALL, 3);
        c.fillRect(i % 2 ? 18 : 37, y - 70, 3, 70);
      }
      c.fillStyle = '#5a4a4c';
      c.fillRect(WALL - 3, 0, 3, H);
      c.restore();
    }
  }

  function drawRow(row) {
    if (row.gone) return;
    const y = screenY(row.y);
    c.save();
    if (row.kind === 'spikes') {
      if (row.side > 0) { c.translate(W, 0); c.scale(-1, 1); }
      for (let i = 0; i < row.size; i += 20) {
        shape([[WALL, y - i], [WALL + 28, y - i - 10], [WALL, y - i - 20]], STEEL);
        shape([[WALL, y - i], [WALL + 28, y - i - 10], [WALL, y - i - 9]], '#958f8c');
      }
    } else if (row.kind === 'star') {
      c.translate(flyerX(row), y);
      c.rotate(clock * 12);
      shape(Array.from({ length: 8 }, (_, i) => {
        const r = i % 2 ? 7 : 21, a = i * Math.PI / 4;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }), STEEL);
      c.fillStyle = '#351519';
      c.beginPath(); c.arc(0, 0, 3.5, 0, 7); c.fill();
    } else {
      c.translate(flyerX(row), y);
      // Mira hacia donde vuela.
      if (row.side * Math.sin((row.y - climbed) / 90) < 0) c.scale(-1, 1);
      const flap = Math.sin(clock * 16) * 15;
      shape([[-6, 0], [-14, -flap - 4], [8, -1]], '#d9932b');
      c.fillStyle = GOLD;
      c.beginPath(); c.ellipse(0, 2, 14, 8, 0, 0, 7); c.arc(12, -3, 7, 0, 7); c.fill();
      shape([[-10, 0], [-24, -5], [-22, 7]], GOLD);
      shape([[18, -5], [26, -1], [17, 1]], CORAL);
      shape([[-5, 1], [-10, flap], [9, 1]], '#ffe09a');
      c.fillStyle = '#180b06';
      c.beginPath(); c.arc(14, -5, 1.6, 0, 7); c.fill();
    }
    c.restore();
  }

  function drawNinja() {
    const falling = fall !== null;
    const x = falling ? fall.x : ninjaX(), y = falling ? fall.y : NINJA_Y;
    if (!falling && trail.length > 1) {
      const wave = i => Math.sin(clock * 18 - i * 0.7) * i * 0.35;
      strokePath(trail.map((p, i) => [p.x + wave(i), screenY(p.y)]), CORAL, 5);
    }
    c.save();
    c.translate(x, y);
    // Dibujado corriendo hacia la derecha; se gira para correr pared arriba.
    if (side < 0) c.scale(-1, 1);
    c.rotate(-Math.PI / 2);
    c.translate(0, -5);
    c.scale(1.3, 1.3);
    const leaping = leap !== null && !falling;
    if (falling) c.rotate(clock * 11);
    else if (leaping) c.rotate(-Math.PI * 2 * (1 - ease(leap)));
    const swing = leaping || falling ? 0.5 : Math.sin(clock * 22);
    strokePath([[-1, 3], [swing * 7, 9], [swing * 12, 15]], INK, 6);
    strokePath([[-1, 3], [-swing * 7, 9], [-swing * 12 - 2, 15]], '#bdb8b0', 6);
    strokePath([[-2, 4], [2, -6]], INK, 11);
    strokePath([[1, -3], [11, 1 + swing * 3]], '#bdb8b0', 5);
    c.fillStyle = INK;
    c.beginPath(); c.arc(4, -12, 10, 0, 7); c.fill();
    c.fillStyle = '#180b06';
    c.beginPath(); c.roundRect(-1, -16, 15, 7, 3); c.fill();
    c.fillStyle = INK;
    c.fillRect(4, -14, 2.5, 3);
    c.fillRect(9, -14, 2.5, 3);
    if (leaping) {
      strokePath([[10, 0], [32, -10]], STEEL, 3);
      c.strokeStyle = 'rgb(247 244 238 / 45%)';
      c.lineWidth = 4;
      c.beginPath(); c.arc(0, 0, 34, -0.3, 1.5); c.stroke();
    }
    c.restore();
  }

  function draw() {
    const scale = canvas.width / W;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.lineCap = c.lineJoin = 'round';
    drawBackground();
    drawWalls();
    rows.forEach(drawRow);
    drawNinja();
    for (const spark of sparks) {
      c.globalAlpha = spark.life * 2;
      c.fillStyle = spark.color;
      c.fillRect(spark.x - 3, spark.y - 3, 6, 6);
    }
    c.globalAlpha = 1;
    if (state === 'playing' || state === 'falling') {
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.font = '550 34px Geist, system-ui, sans-serif';
      c.fillText(`${score()} m`, W / 2, 56);
    }
  }

  function press(direction) {
    if (state === 'playing') jump(direction);
    else if (state !== 'falling') start();
  }

  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    press();
  });
  $('play').addEventListener('click', () => {
    if (state !== 'playing' && state !== 'falling') start();
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const direction = { ' ': undefined, ArrowUp: undefined, ArrowLeft: -1, ArrowRight: 1 };
    if (event.key === 'Escape') pause();
    else if (event.key in direction) {
      event.preventDefault();
      if (!event.repeat) press(direction[event.key]);
    }
  });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }).observe(canvas);

  reset();
  show(TEXT.ready, best ? `${TEXT.help}\n\n${TEXT.best}: ${best} m` : TEXT.help, TEXT.play);
})();
