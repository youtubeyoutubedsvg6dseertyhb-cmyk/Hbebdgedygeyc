(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');
  const muteBtn = document.getElementById('muteBtn');
  const scoreVal = document.getElementById('scoreVal');
  const highScoreVal = document.getElementById('highScoreVal');

  let audioCtx = null;
  let muted = false;

  function beep(f1, f2, dur, type = 'sine', vol = 0.12) {
    if (muted) return;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let groundY = Math.round(height * 0.78);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    groundY = Math.round(height * 0.78);
    const dpr = Math.min(window.devicePixelRatio || 1, 4);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  window.addEventListener('resize', resize);
  resize();

  let highScore = Number(localStorage.getItem('neonRunnerHigh') || 0);
  highScoreVal.textContent = String(Math.floor(highScore)).padStart(5, '0');

  const state = { running: false, score: 0, speed: 460, time: 0, spawn: 1.1, obstacles: [], particles: [] };
  const player = { x: 100, y: groundY - 54, w: 34, h: 54, normH: 54, slideH: 28, vy: 0, grav: 2350, jump: -780, jumps: 0, grounded: true, sliding: false, slideTimer: 0 };

  function reset() {
    state.running = true;
    state.score = 0;
    state.speed = 460;
    state.spawn = 1.0;
    state.obstacles = [];
    state.particles = [];
    player.x = Math.max(60, Math.min(120, width * 0.14));
    player.h = player.normH;
    player.y = groundY - player.h;
    player.vy = 0;
    player.jumps = 0;
    player.grounded = true;
    player.sliding = false;
    overlay.classList.remove('active');
  }

  function jump() {
    if (!state.running) return;
    if (player.jumps < 2) {
      if (player.sliding) endSlide();
      player.vy = player.jump * (player.jumps === 1 ? 0.9 : 1);
      player.grounded = false;
      player.jumps++;
      beep(player.jumps === 2 ? 360 : 220, player.jumps === 2 ? 780 : 540, 0.16, 'triangle', 0.14);
    }
  }

  function startSlide() {
    if (!state.running) return;
    if (!player.grounded) player.vy = Math.max(player.vy, 950);
    if (!player.sliding) {
      player.sliding = true;
      player.h = player.slideH;
      if (player.grounded) player.y = groundY - player.h;
      beep(260, 110, 0.18, 'sawtooth', 0.08);
    }
    player.slideTimer = 0.65;
  }

  function endSlide() {
    if (player.sliding) {
      player.sliding = false;
      const bot = player.y + player.h;
      player.h = player.normH;
      player.y = bot - player.h;
    }
  }

  function spawnObstacle() {
    const r = Math.random();
    if (r < 0.45) state.obstacles.push({ type: 'spike', x: width + 30, y: groundY - 40, w: 34, h: 40 });
    else if (r < 0.78) state.obstacles.push({ type: 'block', x: width + 30, y: groundY - 62, w: 28, h: 62 });
    else state.obstacles.push({ type: 'drone', x: width + 30, y: groundY - 76, w: 46, h: 26 });
  }

  function hit(a, b) {
    return a.x + 5 < b.x + b.w - 5 && a.x + a.w - 5 > b.x + 5 && a.y + 5 < b.y + b.h - 5 && a.y + a.h - 5 > b.y + 5;
  }

  function gameOver() {
    state.running = false;
    beep(180, 40, 0.42, 'sawtooth', 0.2);
    if (state.score > highScore) {
      highScore = Math.floor(state.score);
      localStorage.setItem('neonRunnerHigh', String(highScore));
      highScoreVal.textContent = String(highScore).padStart(5, '0');
    }
    overlay.querySelector('h1').textContent = 'GAME OVER';
    overlay.querySelector('p').textContent = `Score: ${Math.floor(state.score)} • Best: ${highScore}`;
    startBtn.textContent = 'PLAY AGAIN';
    overlay.classList.add('active');
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      if (!state.running) reset(); else jump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      startSlide();
    } else if (e.code === 'Enter' && !state.running) {
      reset();
    }
  });

  let ty = null;
  canvas.addEventListener('touchstart', (e) => { if (e.touches[0]) ty = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!state.running || ty === null || !e.changedTouches[0]) return;
    if (e.changedTouches[0].clientY - ty > 30) startSlide(); else jump();
    ty = null;
  });
  canvas.addEventListener('mousedown', (e) => { if (e.button === 0 && state.running) jump(); });
  startBtn.addEventListener('click', reset);
  muteBtn.addEventListener('click', () => { muted = !muted; muteBtn.textContent = muted ? '🔇' : '🔊'; });

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;

    if (state.running) {
      state.speed += 14 * dt;
      state.score += state.speed * 0.045 * dt;
      scoreVal.textContent = String(Math.floor(state.score)).padStart(5, '0');

      player.vy += player.grav * dt;
      player.y += player.vy * dt;
      if (player.y + player.h >= groundY) {
        player.y = groundY - player.h;
        player.vy = 0;
        player.grounded = true;
        player.jumps = 0;
      }
      if (player.sliding) {
        player.slideTimer -= dt;
        if (player.slideTimer <= 0) endSlide();
      }

      state.spawn -= dt;
      if (state.spawn <= 0) {
        spawnObstacle();
        state.spawn = Math.max(0.65, 1.3 - (state.speed - 460) * 0.0012) + Math.random() * 0.6;
      }

      for (let i = state.obstacles.length - 1; i >= 0; i--) {
        const o = state.obstacles[i];
        o.x -= state.speed * dt;
        if (hit(player, o)) { gameOver(); break; }
        if (o.x + o.w < -50) state.obstacles.splice(i, 1);
      }
    }

    ctx.clearRect(0, 0, width, height);
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#050214');
    bg.addColorStop(0.78, '#260847');
    bg.addColorStop(1, '#080318');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();

    for (const o of state.obstacles) {
      ctx.fillStyle = o.type === 'drone' ? '#00f5ff' : '#ff2a85';
      if (o.type === 'spike') {
        ctx.beginPath();
        ctx.moveTo(o.x + o.w * 0.5, o.y);
        ctx.lineTo(o.x + o.w, o.y + o.h);
        ctx.lineTo(o.x, o.y + o.h);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(o.x, o.y, o.w, o.h);
      }
    }

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(player.x, player.y, player.w, player.h, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(player.x + player.w * 0.45, player.y + 8, player.w * 0.45, 6);

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
