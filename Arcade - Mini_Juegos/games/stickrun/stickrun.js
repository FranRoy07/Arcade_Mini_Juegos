/* =====================================================================
   STICKRUN — Runner endless estilo "Power Pamplona"
   Un stickman huye de un toro: saltá, agachate y superá obstáculos.
   Juntá monedas y limpiá obstáculos para mantener distancia; cada choque
   acerca al toro. Biomas, turbo, estampidas, partículas y récords.
   Canvas 2D puro, sin dependencias (usa window.Arcade si está disponible).
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var RM = A.prefersReducedMotion ? A.prefersReducedMotion() : false;
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var rand = A.rand || function (a, b) { return a + Math.random() * (b - a); };
  var vibrate = A.vibrate || function () {};
  var S = A.sound || {
    ensure: function () {}, unlock: function () {}, jump: function () {}, coin: function () {},
    hit: function () {}, power: function () {}, over: function () {}, tick: function () {}, blip: function () {},
    isMuted: function () { return false; }, toggle: function () { return false; }, setMuted: function () {}
  };

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var W = canvas.width;      // 960
  var H = canvas.height;     // 540
  var GROUND = H - 92;       // línea de piso

  var STAND_H = 84;
  var DUCK_H = 50;
  var GRAVITY = 2600;
  var JUMP_V = -900;
  var JUMP_CUT = 0.45;
  var COYOTE = 0.09;
  var JUMP_BUFFER = 0.12;

  // Control de velocidad del jugador (correr/frenar)
  var RUN_FACTOR = 1;       // mantener → : a fondo
  var CRUISE_FACTOR = 0.74; // sin input
  var BRAKE_FACTOR = 0.4;   // mantener ← : frenar

  // ----- DOM -----
  var els = {
    distance: document.getElementById("hud-distance"),
    coins: document.getElementById("hud-coins"),
    biome: document.getElementById("hud-biome"),
    gapFill: document.getElementById("gap-fill"),
    speedFill: document.getElementById("speed-fill"),
    mute: document.getElementById("btn-mute"),
    pause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    overKicker: document.getElementById("over-kicker"),
    finalDistance: document.getElementById("final-distance"),
    finalCoins: document.getElementById("final-coins"),
    finalBest: document.getElementById("final-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    btnJump: document.getElementById("btn-jump"),
    btnDuck: document.getElementById("btn-duck"),
    btnRun: document.getElementById("btn-run"),
    btnBrake: document.getElementById("btn-brake")
  };
  var stage = document.querySelector(".sr-stage");
  function setPlaying(on) { if (stage) stage.classList.toggle("is-playing", on); }

  // ----- Biomas -----
  function col(r, g, b) { return [r, g, b]; }
  var BIOMES = [
    { name: "Sabana",   skyTop: col(10, 16, 36), skyBot: col(5, 7, 15),   ground: col(6, 214, 160), far: col(124, 77, 255) },
    { name: "Bosque",   skyTop: col(6, 26, 30),  skyBot: col(3, 10, 14),  ground: col(80, 220, 120), far: col(20, 160, 120) },
    { name: "Ciudad",   skyTop: col(20, 12, 40), skyBot: col(6, 5, 18),   ground: col(0, 200, 255),  far: col(120, 90, 255) },
    { name: "Desierto", skyTop: col(40, 24, 12), skyBot: col(16, 8, 4),   ground: col(255, 200, 90), far: col(220, 130, 60) },
    { name: "Glaciar",  skyTop: col(12, 28, 46), skyBot: col(4, 10, 20),  ground: col(150, 230, 255), far: col(90, 160, 240) },
    { name: "Volcán",   skyTop: col(38, 10, 12), skyBot: col(14, 4, 6),   ground: col(255, 90, 70),  far: col(255, 140, 60) }
  ];
  function biomeAt(dist) { return BIOMES[Math.floor(dist / 400) % BIOMES.length]; }

  var pal = {
    skyTop: BIOMES[0].skyTop.slice(),
    skyBot: BIOMES[0].skyBot.slice(),
    ground: BIOMES[0].ground.slice(),
    far: BIOMES[0].far.slice()
  };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpPal(target, t) {
    ["skyTop", "skyBot", "ground", "far"].forEach(function (k) {
      for (var i = 0; i < 3; i++) pal[k][i] = lerp(pal[k][i], target[k][i], t);
    });
  }
  function rgb(c, a) {
    return a === undefined
      ? "rgb(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ")"
      : "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")";
  }

  // ----- Estado -----
  var state = "menu";           // menu | countdown | playing | paused | over
  var raf = null;
  var last = 0;
  var scroll = 0;
  var shake = 0;
  var hitStop = 0;
  var invuln = 0;
  var speedMul = 1;
  var throttle = 1;
  var runHeld = false;
  var brakeHeld = false;
  var speedNow = 0;
  var distance = 0;
  var gap = 1;
  var coins = 0;
  var combo = 0;
  var comboTimer = 0;
  var spawnTimer = 0.9;
  var coinTimer = 3;
  var turboTimer = 14;
  var turbo = 0;
  var stampede = 0;
  var stampedeTimer = rand(20, 28);
  var countT = 0;
  var dustTimer = 0;
  var bannerText = "";
  var bannerT = 0;
  var firstRun = true;
  var hintT = 7;

  var obstacles = [];
  var pits = [];
  var coinList = [];
  var powerups = [];
  var particles = [];
  var stars = [];
  var trail = [];

  var player = { x: 250, y: GROUND, vy: 0, onGround: true, ducking: false, phase: 0, coyote: 0, buffer: 0, held: false, gait: "run" };

  var best = A.storage ? A.storage.getNum("stickrun_best", 0) : Number(localStorage.getItem("stickrun_best") || 0);
  var bestCoins = A.storage ? A.storage.getNum("stickrun_best_coins", 0) : Number(localStorage.getItem("stickrun_best_coins") || 0);

  // ----- Utilidades -----
  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function makeStars() {
    stars = [];
    for (var i = 0; i < 70; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * (GROUND - 120), r: rand(0.6, 1.8), f: rand(0.02, 0.12) });
    }
  }
  function burst(x, y, n, color, spread) {
    n = RM ? Math.ceil(n / 2) : n;
    for (var i = 0; i < n; i++) {
      particles.push({
        x: x, y: y,
        vx: rand(-(spread || 220), (spread || 220) * 0.4),
        vy: rand(-260, 60),
        life: rand(0.3, 0.75), t: 0, color: color, r: rand(2, 3.6)
      });
    }
  }

  // ----- Ciclo -----
  function reset() {
    scroll = 0; shake = 0; hitStop = 0; invuln = 0; speedMul = 1;
    throttle = 1; runHeld = false; brakeHeld = false; speedNow = 0;
    distance = 0; gap = 1; coins = 0; combo = 0; comboTimer = 0;
    spawnTimer = 0.9; coinTimer = 3; turboTimer = 14; turbo = 0;
    stampede = 0; stampedeTimer = rand(20, 28); dustTimer = 0;
    bannerText = ""; bannerT = 0; hintT = 7;
    obstacles = []; pits = []; coinList = []; powerups = []; particles = []; trail = [];
    player = { x: 250, y: GROUND, vy: 0, onGround: true, ducking: false, phase: 0, coyote: 0, buffer: 0, held: false, gait: "run" };
    var b = BIOMES[0];
    pal.skyTop = b.skyTop.slice(); pal.skyBot = b.skyBot.slice(); pal.ground = b.ground.slice(); pal.far = b.far.slice();
    els.overlayStart.classList.add("sr-overlay--hidden");
    els.overlayPause.classList.add("sr-overlay--hidden");
    els.overlayOver.classList.add("sr-overlay--hidden");
    updateHud();
  }

  function start() {
    S.ensure(); S.unlock();
    makeStars();
    reset();
    state = "countdown";
    countT = 3.0;
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(loop);
    setPlaying(true);
  }

  function maxSpeed() {
    return 330 + Math.min(distance * 0.55, 340);
  }

  function currentSpeed() {
    return maxSpeed() * speedMul * throttle * (turbo > 0 ? 1.18 : 1) * (stampede > 0 ? 1.04 : 1);
  }

  // ----- Acciones del jugador -----
  function tryJump() {
    if (state !== "playing") return;
    player.buffer = JUMP_BUFFER;
    player.held = true;
  }
  function releaseJump() {
    player.held = false;
    if (!player.onGround && player.vy < 0) player.vy *= JUMP_CUT;
  }
  function duckStart() {
    if (state !== "playing") return;
    if (player.onGround) player.ducking = true;
  }
  function duckEnd() { player.ducking = false; }

  function runStart() { if (state === "playing") runHeld = true; }
  function runEnd() { runHeld = false; }
  function brakeStart() { if (state === "playing") brakeHeld = true; }
  function brakeEnd() { brakeHeld = false; }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      setPlaying(false);
      els.overlayPause.classList.remove("sr-overlay--hidden");
    } else if (state === "paused") {
      state = "playing";
      setPlaying(true);
      els.overlayPause.classList.add("sr-overlay--hidden");
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(loop);
    }
  }

  // ----- Spawns -----
  function spawnObstacle() {
    var speed = Math.max(speedNow, 160);
    var r = Math.random();
    var o = { hit: false, counted: false };

    if (r < 0.30) { o.type = "crate"; o.w = 48; o.h = 50; }
    else if (r < 0.52) { o.type = "barrier"; o.w = 72; o.h = 32; }
    else if (r < 0.68) { o.type = "stack"; o.w = 48; o.h = 96; }
    else if (r < 0.84) { o.type = "beam"; o.w = 78; o.h = 92; o.gapUnder = 56; }
    else { o.type = "hang"; o.w = 80; o.h = 90; o.base = 40; o.amp = 26; o.spd = rand(1.6, 2.4); o.ph = Math.random() * 6.28; }

    if (o.type === "beam" || o.type === "hang") {
      o.gapUnder = o.type === "beam" ? 56 : 62;
      o.y = GROUND - o.gapUnder - o.h;
    } else {
      o.y = GROUND - o.h;
    }
    o.x = W + 60;
    obstacles.push(o);

    spawnTimer = rand(0.85, 1.5) * (340 / Math.max(300, speed));
    if (o.type === "beam" || o.type === "hang") spawnTimer *= 1.3;
    if (o.type === "stack") spawnTimer *= 1.12;

    // a veces un pozo después de un rato
    if (distance > 260 && Math.random() < 0.16) {
      pits.push({ x: W + 60 + rand(240, 340), w: rand(80, 140) });
    }
  }

  function spawnCoins() {
    var n = Math.random() < 0.4 ? 3 : 2;
    var baseY = GROUND - rand(66, 168);
    var arc = Math.random() < 0.5;
    for (var i = 0; i < n; i++) {
      coinList.push({
        x: W + 40 + i * 46,
        y: arc ? baseY - Math.sin((i / (n - 1 || 1)) * Math.PI) * 34 : baseY,
        r: 11, got: false, ph: Math.random() * 6.28
      });
    }
    coinTimer = rand(2.2, 4.2);
  }

  function spawnTurbo() {
    powerups.push({ x: W + 40, y: GROUND - rand(80, 150), r: 15, got: false, ph: 0 });
    turboTimer = rand(16, 24);
  }

  function clearObstacle() {
    combo += 1;
    comboTimer = 2.6;
    gap = clamp(gap + 0.028 + Math.min(combo, 6) * 0.004, 0, 1);
  }

  function crash(o) {
    if (o) o.hit = true;
    invuln = 1.0;
    gap = Math.max(0, gap - 0.34);
    speedMul = 0.55;
    combo = 0; comboTimer = 0;
    hitStop = RM ? 0 : 0.07;
    shake = RM ? 0 : 16;
    S.hit();
    vibrate(50);
    burst(player.x, player.y - STAND_H * 0.5, 16, Math.random() < 0.5 ? "#ffd166" : "#ff3b30", 240);
    if (gap <= 0) endGame("bull");
  }

  function fall() {
    state = "over";
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    S.over();
    finishRun("fall");
  }

  function endGame(reason) {
    state = "over";
    setPlaying(false);
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    S.over();
    finishRun(reason || "bull");
  }

  function finishRun(reason) {
    var d = Math.floor(distance);
    var newRecord = false;
    if (d > best) { best = d; newRecord = true; }
    if (coins > bestCoins) { bestCoins = coins; newRecord = true; }
    if (A.storage) { A.storage.set("stickrun_best", best); A.storage.set("stickrun_best_coins", bestCoins); }
    else { localStorage.setItem("stickrun_best", String(best)); localStorage.setItem("stickrun_best_coins", String(bestCoins)); }

    els.overKicker.textContent = reason === "fall" ? "¡Caíste al vacío!" : "¡Te atrapó el toro!";
    els.finalDistance.textContent = d + " m";
    els.finalCoins.textContent = String(coins);
    els.finalBest.textContent = newRecord
      ? "¡Nuevo récord! " + best + " m · " + bestCoins + " monedas"
      : "Récord: " + best + " m · " + bestCoins + " monedas";
    els.overlayOver.classList.remove("sr-overlay--hidden");
    updateHud();
  }

  // ----- Update -----
  function overPit(x) {
    for (var i = 0; i < pits.length; i++) {
      if (x > pits[i].x + 6 && x < pits[i].x + pits[i].w - 6) return true;
    }
    return false;
  }

  function update(dt) {
    // control de velocidad: correr (→) / frenar (←) / crucero
    var target = runHeld ? RUN_FACTOR : (brakeHeld ? BRAKE_FACTOR : CRUISE_FACTOR);
    throttle += (target - throttle) * Math.min(1, 3.2 * dt);

    // marcha: adelante = correr; sin input o frenar = caminar
    player.gait = runHeld ? "run" : "walk";

    var speed = currentSpeed();
    speedNow = speed;

    if (hitStop > 0) { hitStop -= dt; return; }

    distance += (speed * dt) / 14;
    scroll += speed * dt;

    // ventaja: drena lentamente, el turbo la mantiene al máximo
    if (turbo > 0) {
      gap = clamp(gap + 0.25 * dt, 0, 1);
    } else {
      gap = clamp(gap + 0.02 * dt, 0, 1);
      gap -= (0.035 + (stampede > 0 ? 0.05 : 0)) * dt;
      gap = clamp(gap, 0, 1);
    }

    speedMul += (1 - speedMul) * Math.min(1, 2.5 * dt);
    if (invuln > 0) invuln -= dt;
    if (shake > 0) shake = RM ? 0 : Math.max(0, shake - 60 * dt);
    if (turbo > 0) turbo -= dt;
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
    if (bannerT > 0) bannerT -= dt;
    if (hintT > 0) hintT -= dt;

    // estampidas
    stampedeTimer -= dt;
    if (stampedeTimer <= 0) {
      stampede = 6; stampedeTimer = rand(22, 30);
      bannerText = "¡ESTAMPIDA!"; bannerT = 2;
      S.blip();
    }
    if (stampede > 0) stampede -= dt;

    // paleta hacia el bioma actual
    var b = biomeAt(distance);
    lerpPal(b, Math.min(1, dt * 0.9));
    if (els.biome.textContent !== b.name) els.biome.textContent = b.name;

    // física jugador
    if (!player.onGround) {
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y >= GROUND && !overPit(player.x)) {
        player.y = GROUND; player.vy = 0; player.onGround = true; player.coyote = 0;
        if (player.held) { /* mantener salto no re-dispara */ }
      } else if (player.y > GROUND + 190) {
        fall(); return;
      }
    } else {
      if (overPit(player.x)) { player.onGround = false; player.vy = 40; }
    }
    player.coyote = player.onGround ? COYOTE : Math.max(0, player.coyote - dt);
    if (player.buffer > 0) player.buffer -= dt;
    if (player.buffer > 0 && (player.onGround || player.coyote > 0)) {
      player.vy = JUMP_V; player.onGround = false; player.ducking = false;
      player.buffer = 0; player.coyote = 0; S.jump();
      if (!RM) burst(player.x, player.y, 6, rgb(pal.ground), 120);
    }
    player.phase += (speed / 140) * (player.gait === "walk" ? 0.82 : 1) * dt * Math.PI * 2;

    // polvo
    if (player.onGround && !player.ducking) {
      dustTimer -= dt;
      if (dustTimer <= 0) {
        dustTimer = RM ? 0.2 : 0.07;
        particles.push({ x: player.x - 10, y: GROUND - 2, vx: rand(-120, -40), vy: rand(-70, -20), life: 0.5, t: 0, color: rgb(pal.far, 0.9), r: 2.4 });
      }
    }

    // trail (afterimage) con turbo
    if (turbo > 0 && !RM) {
      trail.push({ x: player.x, y: player.y, t: 0 });
    }
    for (var ti = trail.length - 1; ti >= 0; ti--) {
      trail[ti].t += dt; trail[ti].x -= speed * dt * 0.15;
      if (trail[ti].t > 0.3) trail.splice(ti, 1);
    }

    // fondo
    for (var i = 0; i < stars.length; i++) {
      stars[i].x -= speed * stars[i].f * dt;
      if (stars[i].x < 0) { stars[i].x += W; stars[i].y = Math.random() * (GROUND - 120); }
    }

    // spawns
    spawnTimer -= dt;
    if (spawnTimer <= 0) spawnObstacle();
    coinTimer -= dt;
    if (coinTimer <= 0) spawnCoins();
    turboTimer -= dt;
    if (turboTimer <= 0) spawnTurbo();

    var pbH = (player.ducking && player.onGround) ? DUCK_H : STAND_H;
    var pb = { x: player.x - 18, y: player.y - pbH, w: 36, h: pbH };

    // obstáculos
    for (var j = obstacles.length - 1; j >= 0; j--) {
      var o = obstacles[j];
      o.x -= speed * dt;
      if (o.type === "hang") {
        o.ph += o.spd * dt;
        o.gapUnder = o.base + 28 + Math.sin(o.ph) * o.amp;
        o.y = GROUND - o.gapUnder - o.h;
      }
      if (o.x + o.w < -40) { obstacles.splice(j, 1); continue; }
      var box = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (!o.hit && invuln <= 0 && aabb(pb, box)) crash(o);
      if (!o.hit && !o.counted && o.x + o.w < player.x - 18) {
        o.counted = true; clearObstacle();
      }
    }

    // pozos
    for (var pi = pits.length - 1; pi >= 0; pi--) {
      pits[pi].x -= speed * dt;
      if (pits[pi].x + pits[pi].w < -40) pits.splice(pi, 1);
    }

    // monedas
    for (var ci = coinList.length - 1; ci >= 0; ci--) {
      var c = coinList[ci];
      c.x -= speed * dt; c.ph += dt * 6;
      if (c.x < -30) { coinList.splice(ci, 1); continue; }
      if (!c.got && aabb(pb, { x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 })) {
        c.got = true; coins += 1; gap = clamp(gap + 0.05, 0, 1);
        S.coin(); burst(c.x, c.y, 8, "#ffd166", 150);
        coinList.splice(ci, 1);
      }
    }

    // power-ups
    for (var qi = powerups.length - 1; qi >= 0; qi--) {
      var p = powerups[qi];
      p.x -= speed * dt; p.ph += dt * 4;
      if (p.x < -30) { powerups.splice(qi, 1); continue; }
      if (!p.got && aabb(pb, { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })) {
        p.got = true; turbo = 3.2; gap = 1;
        S.power(); burst(p.x, p.y, 18, "#00e5ff", 260);
        bannerText = "¡TURBO!"; bannerT = 1.4;
        powerups.splice(qi, 1);
      }
    }

    // partículas
    for (var k = particles.length - 1; k >= 0; k--) {
      var pt = particles[k];
      pt.t += dt; pt.vy += 1400 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.t >= pt.life) particles.splice(k, 1);
    }

    updateHud();
  }

  function updateHud() {
    els.distance.textContent = Math.floor(distance) + " m";
    els.coins.textContent = String(coins);
    els.gapFill.style.width = (gap * 100).toFixed(0) + "%";
    if (els.speedFill) {
      els.speedFill.style.width = (throttle * 100).toFixed(0) + "%";
      els.speedFill.classList.toggle("is-turbo", turbo > 0);
    }
  }

  // =====================================================================
  //  DIBUJO
  // =====================================================================
  function neonLine(x1, y1, x2, y2, color, width, blur) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.shadowColor = color; ctx.shadowBlur = blur || 0;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(pal.skyTop));
    g.addColorStop(0.65, rgb(pal.skyBot));
    g.addColorStop(1, rgb([Math.max(0, pal.skyBot[0] - 4), Math.max(0, pal.skyBot[1] - 4), Math.max(0, pal.skyBot[2] - 4)]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(200, 220, 255, 0.75)";
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = 0.3 + s.f * 4;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // colinas lejanas (parallax)
    var fh = 150;
    var off1 = -(scroll * 0.12) % 340;
    ctx.fillStyle = rgb(pal.far, 0.18);
    ctx.beginPath();
    ctx.moveTo(-100, GROUND);
    for (var x1 = off1 - 340; x1 < W + 340; x1 += 340) {
      ctx.lineTo(x1, GROUND);
      ctx.lineTo(x1 + 170, GROUND - fh - Math.sin(x1 * 0.01) * 20);
      ctx.lineTo(x1 + 340, GROUND);
    }
    ctx.lineTo(W + 100, GROUND);
    ctx.lineTo(W + 100, GROUND + 10);
    ctx.lineTo(-100, GROUND + 10);
    ctx.closePath(); ctx.fill();

    // postes (parallax medio)
    var spacing = 220;
    var off = -(scroll * 0.28) % spacing;
    ctx.globalAlpha = 0.5;
    for (var x = off - spacing; x < W + spacing; x += spacing) {
      neonLine(x, GROUND - 250, x, GROUND, rgb(pal.far), 5, 14);
      neonLine(x, GROUND - 250, x + 8, GROUND - 250, rgb(pal.ground), 5, 14);
    }
    ctx.globalAlpha = 1;

    // suelo
    neonLine(0, GROUND, W, GROUND, rgb(pal.ground), 4, 16);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = rgb(pal.ground, 0.35);
    ctx.lineWidth = 3;
    var dashOff = -(scroll) % 80;
    for (var dx = dashOff - 80; dx < W + 80; dx += 80) {
      ctx.beginPath(); ctx.moveTo(dx, GROUND + 18); ctx.lineTo(dx + 42, GROUND + 18); ctx.stroke();
    }

    // pozos (rompen el suelo)
    for (var p = 0; p < pits.length; p++) {
      var pit = pits[p];
      ctx.fillStyle = rgb(pal.skyBot);
      ctx.fillRect(pit.x, GROUND - 3, pit.w, 46);
      neonLine(pit.x, GROUND, pit.x, GROUND + 40, "#ff3b30", 3, 12);
      neonLine(pit.x + pit.w, GROUND, pit.x + pit.w, GROUND + 40, "#ff3b30", 3, 12);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,59,48,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pit.x + 6, GROUND + 30); ctx.lineTo(pit.x + pit.w - 6, GROUND + 30);
      ctx.stroke();
    }
  }

  function drawObstacles() {
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      var color = (o.type === "beam" || o.type === "hang") ? "#ff4d8d"
        : (o.type === "barrier" ? "#ffd166" : (o.type === "stack" ? "#ff8c42" : "#00e5ff"));

      if (o.type === "beam" || o.type === "hang") {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = rgb([255, 77, 141], 0.4);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(o.x + 10, 0); ctx.lineTo(o.x + 10, o.y);
        ctx.moveTo(o.x + o.w - 10, 0); ctx.lineTo(o.x + o.w - 10, o.y);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(10, 16, 32, 0.85)";
      ctx.shadowColor = color; ctx.shadowBlur = 18;
      roundRect(o.x, o.y, o.w, o.h, 8); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.lineWidth = 2;
      if (o.type === "crate" || o.type === "stack") {
        ctx.beginPath();
        ctx.moveTo(o.x + 6, o.y + 6); ctx.lineTo(o.x + o.w - 6, o.y + o.h - 6);
        ctx.moveTo(o.x + o.w - 6, o.y + 6); ctx.lineTo(o.x + 6, o.y + o.h - 6);
        ctx.stroke();
      } else if (o.type === "barrier") {
        for (var s = o.x + 8; s < o.x + o.w - 6; s += 14) {
          ctx.beginPath(); ctx.moveTo(s, o.y + o.h - 6); ctx.lineTo(s + 8, o.y + 6); ctx.stroke();
        }
      } else if (o.type === "hang") {
        ctx.shadowColor = color; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2, o.y + o.h);
        ctx.lineTo(o.x + o.w / 2 - 12, o.y + o.h - 18);
        ctx.lineTo(o.x + o.w / 2 + 12, o.y + o.h - 18);
        ctx.closePath(); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }

  function drawCoins() {
    for (var i = 0; i < coinList.length; i++) {
      var c = coinList[i];
      var sq = Math.abs(Math.cos(c.ph));
      ctx.save();
      ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 16;
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, Math.max(2, c.r * sq), c.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (var j = 0; j < powerups.length; j++) {
      var p = powerups[j];
      var pulse = 1 + Math.sin(p.ph) * 0.12;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.scale(pulse, pulse);
      ctx.shadowColor = "#00e5ff"; ctx.shadowBlur = 22;
      ctx.fillStyle = "rgba(0,229,255,0.25)";
      ctx.beginPath(); ctx.arc(0, 0, p.r + 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.moveTo(0, -p.r); ctx.lineTo(p.r, -3); ctx.lineTo(3, -3);
      ctx.lineTo(3, p.r); ctx.lineTo(-3, p.r); ctx.lineTo(-3, -3);
      ctx.lineTo(-p.r, -3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function leg(x, hip, fy, ph, color, glow, scale) {
    var k = scale === undefined ? 1 : scale;
    var sw = Math.sin(ph);
    var stride = 16 * k;
    var kneeX = x + sw * stride;
    var kneeY = hip + 20;
    var lift = Math.max(0, Math.cos(ph)) * 14 * k;
    var footX = x + sw * (stride + 5 * k);
    var footY = fy - lift;
    neonLine(x, hip, kneeX, kneeY, color, 8, glow ? 24 : 15);
    neonLine(kneeX, kneeY, footX, footY, color, 8, glow ? 24 : 15);
  }

  function arm(x, shoulder, ph, color, glow, scale) {
    var k = scale === undefined ? 1 : scale;
    var sw = Math.sin(ph);
    var elbowX = x + sw * 12 * k;
    var elbowY = shoulder + 15;
    var handX = x + sw * 20 * k;
    var handY = shoulder + 28 * (0.6 + 0.4 * k);
    neonLine(x, shoulder, elbowX, elbowY, color, 7, glow ? 22 : 13);
    neonLine(elbowX, elbowY, handX, handY, color, 7, glow ? 22 : 13);
  }

  function drawRunner(x, fy, mode, phase, alpha, glow) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var color = glow ? "#00e5ff" : "#06d6a0";
    var s = Math.sin(phase), c = Math.cos(phase);

    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = color; ctx.shadowBlur = glow ? 26 : 16;

    var hip, shoulder, headY, headR = 12;
    var walking = mode === "walk";
    var lean = mode === "run" ? 3 : 0;
    var bodyX = x + lean;
    if (mode === "duck") { hip = fy - 24; shoulder = fy - 44; headY = fy - 54; }
    else {
      var bob = mode === "run" ? Math.abs(Math.sin(phase)) * 3 : 0;
      hip = fy - 42 + bob; shoulder = fy - 72 + bob; headY = fy - 84 + bob;
    }

    ctx.beginPath();
    ctx.arc(bodyX + (mode === "duck" ? 8 : 0), headY, headR, 0, Math.PI * 2);
    ctx.fill();

    neonLine(bodyX, hip, bodyX, shoulder, color, 9, glow ? 26 : 16);

    if (mode === "jump") {
      neonLine(x, hip, x + 20, fy - 24, color, 9, 16);
      neonLine(x + 20, fy - 24, x + 14, fy - 4, color, 9, 16);
      neonLine(x, hip, x - 14, fy - 20, color, 9, 16);
      neonLine(x - 14, fy - 20, x - 6, fy - 2, color, 9, 16);
      neonLine(bodyX, shoulder, bodyX + 16, shoulder - 22, color, 9, 16);
      neonLine(bodyX, shoulder, bodyX - 16, shoulder - 22, color, 9, 16);
    } else if (mode === "duck") {
      neonLine(x, hip, x + 30, fy - 8, color, 9, 16);
      neonLine(x, hip, x - 18, fy - 6, color, 9, 16);
      neonLine(bodyX, shoulder, x + 22, shoulder + 12, color, 9, 16);
      neonLine(bodyX, shoulder, x - 20, shoulder + 14, color, 9, 16);
    } else {
      // piernas de dos segmentos (cadera -> rodilla -> pie), alternadas.
      // Caminar usa una zancada más corta; correr, la zancada completa.
      var strideScale = walking ? 0.6 : 1;
      leg(bodyX, hip, fy, phase, color, glow, strideScale);
      leg(bodyX, hip, fy, phase + Math.PI, color, glow, strideScale);
      // brazos en contrafase
      arm(bodyX, shoulder, phase + Math.PI, color, glow, strideScale);
      arm(bodyX, shoulder, phase, color, glow, strideScale);
    }
    ctx.restore();
  }

  function drawBull(x, phase, closeness) {
    var fy = GROUND;
    var color = stampede > 0 ? "#ffd166" : "#ff3b30";

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = rgb(stampede > 0 ? [255, 209, 102] : [255, 59, 48], 0.16);
    ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.shadowColor = color; ctx.shadowBlur = 18 + closeness * 22;

    ctx.beginPath(); ctx.ellipse(x, fy - 46, 64, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 70, fy - 52, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    neonLine(x + 56, fy - 72, x + 46, fy - 96, color, 5, 18);
    neonLine(x + 86, fy - 72, x + 98, fy - 96, color, 5, 18);

    var s = Math.sin(phase);
    neonLine(x - 34, fy - 22, x - 34 + s * 12, fy, color, 6, 16);
    neonLine(x - 12, fy - 22, x - 12 - s * 12, fy, color, 6, 16);
    neonLine(x + 18, fy - 22, x + 18 + s * 12, fy, color, 6, 16);
    neonLine(x + 40, fy - 22, x + 40 - s * 12, fy, color, 6, 16);
    neonLine(x - 62, fy - 58, x - 84, fy - 44, color, 5, 16);

    ctx.shadowBlur = 0;
    ctx.fillStyle = closeness > 0.55 ? "#fff" : "#ffd166";
    ctx.beginPath(); ctx.arc(x + 78, fy - 58, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.4, rand(-shake, shake) * 0.4);

    drawBackground();

    // bull detrás del runner
    if (state !== "menu") {
      var bullX = player.x - (70 + gap * 300);
      drawBull(bullX, player.phase * 1.4, 1 - gap);
    }

    drawObstacles();
    drawCoins();

    // trail turbo
    for (var i = 0; i < trail.length; i++) {
      ctx.globalAlpha = (1 - trail[i].t / 0.3) * 0.25;
      drawRunner(trail[i].x, trail[i].y, "run", player.phase, 0.5, true);
    }
    ctx.globalAlpha = 1;

    if (state !== "menu") {
      var mode = !player.onGround ? "jump" : (player.ducking ? "duck" : player.gait);
      var blink = invuln > 0 && Math.floor(invuln * 12) % 2 === 0 ? 0.35 : 1;
      drawRunner(player.x, player.y, mode, player.phase, blink, turbo > 0);
    }

    drawParticles();
    ctx.restore();

    // viñeta roja si el toro está cerca
    if (gap < 0.55 && (state === "playing" || state === "countdown")) {
      var a = (0.55 - gap) * 0.8;
      var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
      vg.addColorStop(0, "rgba(255,0,0,0)");
      vg.addColorStop(1, "rgba(255,0,0," + a.toFixed(3) + ")");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }

    // cupón de turbo
    if (turbo > 0) {
      ctx.fillStyle = "rgba(0,229,255,0.14)";
      ctx.fillRect(0, 0, W, H);
    }

    // banner (estampida / turbo / récord)
    if (bannerT > 0) {
      ctx.globalAlpha = Math.min(1, bannerT);
      ctx.textAlign = "center";
      ctx.font = "900 44px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#ffd166";
      ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 20;
      ctx.fillText(bannerText, W / 2, 130);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.textAlign = "start";
    }

    // cuenta regresiva
    if (state === "countdown") {
      var n = Math.ceil(countT);
      ctx.textAlign = "center";
      ctx.globalAlpha = 0.9;
      ctx.font = "900 120px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = rgb(pal.ground); ctx.shadowBlur = 30;
      ctx.fillText(n > 0 ? String(n) : "¡YA!", W / 2, H / 2 + 30);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.textAlign = "start";
    }

    // onboarding
    if (firstRun && state === "playing" && hintT > 0 && !RM) {
      ctx.globalAlpha = Math.min(1, hintT / 2);
      ctx.textAlign = "center";
      ctx.font = "700 20px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText("→ correr · ← frenar · ↑/Espacio saltar · ↓ agachar", W / 2, H - 30);
      ctx.globalAlpha = 1; ctx.textAlign = "start";
    }
  }

  // ----- Loop -----
  function loop(t) {
    if (state === "menu" || state === "over") { raf = null; return; }
    var dt = Math.min((t - last) / 1000, 0.05);
    last = t;

    if (state === "countdown") {
      var before = Math.ceil(countT);
      countT -= dt;
      if (Math.ceil(countT) !== before && countT > 0) S.tick();
      if (countT <= 0) state = "playing";
      render();
      raf = requestAnimationFrame(loop);
      return;
    }
    if (state === "paused") { render(); raf = requestAnimationFrame(loop); return; }

    update(dt);
    render();
    if (state === "playing") raf = requestAnimationFrame(loop);
    else raf = null;
  }

  // ----- Entrada -----
  function onKeyDown(e) {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) >= 0) e.preventDefault();

    if (e.code === "KeyP" || e.code === "Escape") { togglePause(); return; }

    if (state === "menu" || state === "over") {
      if (e.code === "Space" || e.code === "Enter") start();
      return;
    }
    if (state === "paused") {
      if (e.code === "Space" || e.code === "Enter") togglePause();
      return;
    }
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") { e.preventDefault(); tryJump(); }
    if (e.code === "ArrowDown" || e.code === "KeyS") duckStart();
    if (e.code === "ArrowRight" || e.code === "KeyD") runStart();
    if (e.code === "ArrowLeft" || e.code === "KeyA") brakeStart();
  }

  function onKeyUp(e) {
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") releaseJump();
    if (e.code === "ArrowDown" || e.code === "KeyS") duckEnd();
    if (e.code === "ArrowRight" || e.code === "KeyD") runEnd();
    if (e.code === "ArrowLeft" || e.code === "KeyA") brakeEnd();
  }

  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);

  canvas.addEventListener("pointerdown", function (e) {
    if (state === "playing") { e.preventDefault(); tryJump(); }
  });
  canvas.addEventListener("pointerup", function () { releaseJump(); });

  if (els.btnPlay) els.btnPlay.addEventListener("click", start);
  if (els.btnRetry) els.btnRetry.addEventListener("click", start);
  if (els.btnResume) els.btnResume.addEventListener("click", togglePause);
  if (els.btnPauseNew) els.btnPauseNew.addEventListener("click", start);
  if (els.pause) els.pause.addEventListener("click", togglePause);

  if (els.btnJump) {
    els.btnJump.addEventListener("pointerdown", function (e) { e.preventDefault(); tryJump(); });
    els.btnJump.addEventListener("pointerup", releaseJump);
    els.btnJump.addEventListener("pointerleave", releaseJump);
  }
  if (els.btnDuck) {
    els.btnDuck.addEventListener("pointerdown", function (e) { e.preventDefault(); duckStart(); });
    els.btnDuck.addEventListener("pointerup", duckEnd);
    els.btnDuck.addEventListener("pointerleave", duckEnd);
    els.btnDuck.addEventListener("pointercancel", duckEnd);
  }
  if (els.btnRun) {
    els.btnRun.addEventListener("pointerdown", function (e) { e.preventDefault(); runStart(); });
    els.btnRun.addEventListener("pointerup", runEnd);
    els.btnRun.addEventListener("pointerleave", runEnd);
    els.btnRun.addEventListener("pointercancel", runEnd);
  }
  if (els.btnBrake) {
    els.btnBrake.addEventListener("pointerdown", function (e) { e.preventDefault(); brakeStart(); });
    els.btnBrake.addEventListener("pointerup", brakeEnd);
    els.btnBrake.addEventListener("pointerleave", brakeEnd);
    els.btnBrake.addEventListener("pointercancel", brakeEnd);
  }

  if (els.mute) {
    els.mute.textContent = "Sonido: " + (S.isMuted() ? "OFF" : "ON");
    els.mute.addEventListener("click", function () {
      var m = S.toggle();
      els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
      if (!m) { S.ensure(); S.unlock(); }
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (state === "playing") togglePause();
    }
  });

  // ----- Arranque -----
  makeStars();
  updateHud();
  render();
})();
