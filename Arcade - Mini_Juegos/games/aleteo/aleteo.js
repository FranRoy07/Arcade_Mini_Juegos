/* Aleteo / Flappy Bird style */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var S = A.sound || {};

  function sfx(name) {
    if (typeof S[name] === "function") { try { S[name](); } catch (e) {} }
  }
  function vibrate(ms) {
    if (typeof A.vibrate === "function") { try { A.vibrate(ms); } catch (e) {} }
  }

  // Configuración por dificultad
  var DIFFS = {
    easy:   { gap: 160, speed: 2.2, spawnInterval: 1600, gravity: 0.27, jump: -6.7, maxFall: 8.5 },
    normal: { gap: 135, speed: 2.8, spawnInterval: 1400, gravity: 0.31, jump: -7.15, maxFall: 9 },
    hard:   { gap: 110, speed: 3.4, spawnInterval: 1200, gravity: 0.35, jump: -7.6, maxFall: 9.5 }
  };

  var MODES = {
    endless: { name: "Infinito", levels: false },
    levels:  { name: "Niveles", levels: true, totalLevels: 10 }
  };

  var els = {};
  var mode = "endless";
  var diff = "easy";
  var best = 0;
  var score = 0;
  var level = 1;
  var pipesPassedInLevel = 0;
  var pipesNeededForLevel = 5;
  var running = false;
  var over = false;
  var paused = false;
  var animId = null;
  var lastTime = 0;
  var pipes = [];
  var nextPipeTime = 0;
  var groundY = 0;
  var bgOffset = 0;

  // Pájaro
  var bird = {
    x: 0,
    y: 0,
    w: 34,
    h: 24,
    vy: 0,
    rotation: 0,
    wingPhase: 0
  };

  var cfg = DIFFS.easy;

  function getBestKey() {
    return "flappy_best_" + mode + "_" + diff;
  }

  function cache() {
    els.canvas = document.getElementById("fl-canvas");
    els.ctx = els.canvas.getContext("2d");
    els.scoreEl = document.getElementById("fl-score");
    els.bestEl = document.getElementById("fl-best");
    els.muteBtn = document.getElementById("fl-mute");
    els.btnPause = document.getElementById("fl-btn-pause");
    els.overlayStart = document.getElementById("fl-overlay-start");
    els.overlayOver = document.getElementById("fl-overlay-over");
    els.overlayPause = document.getElementById("fl-overlay-pause");
    els.btnPlay = document.getElementById("fl-btn-play");
    els.btnRetry = document.getElementById("fl-btn-retry");
    els.btnModes = document.getElementById("fl-btn-modes");
    els.btnResult = document.getElementById("fl-btn-result");
    els.btnResume = document.getElementById("fl-btn-resume");
    els.btnPauseNew = document.getElementById("fl-btn-pause-new");
    els.overKicker = document.getElementById("fl-over-kicker");
    els.overTitle = document.getElementById("fl-over-title");
    els.overScore = document.getElementById("fl-over-score");
    els.overBest = document.getElementById("fl-over-best");
    els.labelScore = document.getElementById("fl-label-score");
    els.labelBest = document.getElementById("fl-label-best");

    // Cargar récord para modo+dificultad actual
    loadBestForCurrentModeDiff();

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
  }

  function loadBestForCurrentModeDiff() {
    best = A.storage ? A.storage.getNum(getBestKey(), 0) : 0;
    els.bestEl.textContent = best;
  }

  function resizeCanvas() {
    var wrap = document.getElementById("fl-canvas-wrap");
    var rect = wrap.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    els.canvas.width = Math.floor(rect.width * dpr);
    els.canvas.height = Math.floor(rect.height * dpr);
    els.canvas.style.width = rect.width + "px";
    els.canvas.style.height = rect.height + "px";
    els.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    groundY = els.canvas.height / dpr - 40;
    resetBird();
  }

  function syncDiffBtns() {
    var btns = document.querySelectorAll(".fl-diff__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-diff") === diff);
    }
    cfg = DIFFS[diff];
  }

  function syncModeBtns() {
    var btns = document.querySelectorAll(".fl-mode__btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].getAttribute("data-mode") === mode);
    }
    document.getElementById("fl-help-endless").classList.toggle("fl-hidden", mode !== "endless");
    document.getElementById("fl-help-levels").classList.toggle("fl-hidden", mode !== "levels");
  }

  function setMode(m) {
    mode = m;
    syncModeBtns();
    loadBestForCurrentModeDiff();
    resetGameState();
  }

  function setDiff(d) {
    diff = d;
    syncDiffBtns();
    loadBestForCurrentModeDiff();
    resetGameState();
  }

  function resetGameState() {
    score = 0;
    level = 1;
    pipesPassedInLevel = 0;
    pipesNeededForLevel = 5;
    running = false;
    over = false;
    paused = false;
    pipes = [];
    nextPipeTime = 0;
    bgOffset = 0;
    resetBird();
    els.scoreEl.textContent = "0";
    loadBestForCurrentModeDiff();
    updateStartRecord();
    draw();
  }

  // ---------------------------- Pause ----------------------------
  function pause() {
    if (!running || over || paused) return;
    paused = true;
    els.btnPause.textContent = "▶ Seguir";
    els.overlayPause.classList.remove("fl-overlay--hidden");
  }

  function resume() {
    if (!running || over || !paused) return;
    paused = false;
    els.btnPause.textContent = "⏸ Pausa";
    els.overlayPause.classList.add("fl-overlay--hidden");
    lastTime = performance.now();
  }

  function resetBird() {
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    bird.x = cw * 0.25;
    bird.y = ch * 0.5;
    bird.vy = 0;
    bird.rotation = 0;
    bird.wingPhase = 0;
  }

  function updateStartRecord() {
    var label = mode === "levels" ? "Nivel " + level + " · Récord: " + best : "Récord: " + best;
    document.getElementById("fl-start-record").textContent = label;
  }

  function startGame() {
    running = true;
    over = false;
    paused = false;
    score = 0;
    level = 1;
    pipesPassedInLevel = 0;
    pipesNeededForLevel = 5;
    pipes = [];
    nextPipeTime = performance.now() + cfg.spawnInterval;
    bgOffset = 0;
    resetBird();
    els.scoreEl.textContent = "0";
    els.overlayStart.classList.add("fl-overlay--hidden");
    els.overlayOver.classList.add("fl-overlay--hidden");
    els.overlayPause.classList.add("fl-overlay--hidden");
    els.btnResult.classList.add("fl-result--hidden");
    if (els.btnPause) els.btnPause.textContent = "⏸ Pausa";
    if (animId) cancelAnimationFrame(animId);
    lastTime = performance.now();
    animId = requestAnimationFrame(gameLoop);
    sfx("blip");
  }

  function gameLoop(now) {
    if (!running || paused) return;
    var dt = Math.min(33, now - lastTime);
    lastTime = now;

    update(dt);
    draw();

    if (!over) {
      animId = requestAnimationFrame(gameLoop);
    }
  }

  function update(dt) {
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);

    // Fondo parallax
    bgOffset = (bgOffset + cfg.speed * 0.15 * (dt / 16.67)) % cw;

    // Pájaro física
    bird.vy = Math.min(bird.vy + cfg.gravity * (dt / 16.67), cfg.maxFall);
    bird.y += bird.vy * (dt / 16.67);
    bird.rotation = Math.max(-0.5, Math.min(1.2, bird.vy * 0.1));
    bird.wingPhase += 0.3 * (dt / 16.67);

    // Suelo y techo
    if (bird.y + bird.h / 2 >= groundY) {
      bird.y = groundY - bird.h / 2;
      bird.vy = 0;
      hit();
    }
    if (bird.y - bird.h / 2 <= 0) {
      bird.y = bird.h / 2;
      bird.vy = 0;
    }

    // Spawn tubos
    var now = performance.now();
    if (now >= nextPipeTime) {
      spawnPipe();
      nextPipeTime = now + cfg.spawnInterval;
    }

    // Actualizar tubos
    for (var i = pipes.length - 1; i >= 0; i--) {
      var p = pipes[i];
      p.x -= cfg.speed * (dt / 16.67);

      // Puntuación
      if (!p.scored && p.x + p.w < bird.x - bird.w / 2) {
        p.scored = true;
        addScore();
      }

      // Colisión
      if (checkCollision(p)) {
        hit();
      }

      // Eliminar tubos fuera de pantalla
      if (p.x + p.w < -50) {
        pipes.splice(i, 1);
      }
    }
  }

  function addScore() {
    score++;
    pipesPassedInLevel++;
    els.scoreEl.textContent = score;
    sfx("coin");
    vibrate(10);

    if (mode === "levels") {
      if (pipesPassedInLevel >= pipesNeededForLevel) {
        levelComplete();
      }
    }
  }

  function levelComplete() {
    level++;
    pipesPassedInLevel = 0;
    pipesNeededForLevel = Math.min(5 + level, 15);
    sfx("power");
    vibrate([0, 50, 50]);

    if (level > MODES.levels.totalLevels) {
      // Juego completado
      gameOver(true);
    } else {
      // Mostrar mensaje de nivel completado brevemente
      var msg = document.createElement("div");
      msg.style.cssText = "position:absolute;top:20%;left:50%;transform:translateX(-50%);color:var(--brand);font-weight:900;font-size:1.5rem;text-shadow:0 0 10px #000;z-index:20;pointer-events:none;";
      msg.textContent = "¡Nivel " + level + "!";
      els.canvas.parentNode.appendChild(msg);
      setTimeout(function () { msg.remove(); }, 1200);
    }
  }

  function spawnPipe() {
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);
    var minGapY = 60;
    var maxGapY = ch - 60 - cfg.gap;
    var gapY = minGapY + Math.random() * (maxGapY - minGapY);

    var pipeWidth = 52;
    pipes.push({
      x: cw + 20,
      y: gapY,
      w: pipeWidth,
      gap: cfg.gap,
      scored: false
    });
  }

  function checkCollision(pipe) {
    var bx = bird.x;
    var by = bird.y;
    var bw = bird.w;
    var bh = bird.h;

    var px = pipe.x;
    var py = pipe.y;
    var pw = pipe.w;
    var gap = pipe.gap;

    // Hitbox del pájaro (ligeramente reducida)
    var hx = bx - bw * 0.35;
    var hy = by - bh * 0.35;
    var hw = bw * 0.7;
    var hh = bh * 0.7;

    // Tubo superior
    if (hx < px + pw && hx + hw > px && hy < py) return true;
    // Tubo inferior
    if (hx < px + pw && hx + hw > px && hy + hh > py + gap) return true;

    return false;
  }

  function hit() {
    if (over) return;
    over = true;
    running = false;
    sfx("hit");
    vibrate([0, 60, 60, 60]);
    gameOver(false);
  }

  function gameOver(won) {
    cancelAnimationFrame(animId);

    var isWin = won || score > best;
    els.overKicker.textContent = isWin ? "¡Nuevo récord!" : "¡Chocaste!";
    els.overKicker.className = "fl-overlay__kicker " + (isWin ? "is-win" : "is-lose");
    els.overTitle.textContent = won ? "¡Completaste todos los niveles!" : "Tu puntuación";
    els.overScore.textContent = "Puntos: " + score;
    els.overBest.textContent = "";

    if (score > best) {
      best = score;
      if (A.storage) A.storage.set(getBestKey(), best);
      els.bestEl.textContent = best;
      els.overBest.textContent = "¡Nuevo récord: " + best + "!";
    } else {
      els.overBest.textContent = "Récord: " + best;
    }

    els.btnRetry.textContent = won ? "Jugar de nuevo" : "Reintentar";

    setTimeout(function () {
      els.overlayOver.classList.remove("fl-overlay--hidden");
    }, 1000);
  }

  function draw() {
    var ctx = els.ctx;
    var cw = els.canvas.width / (window.devicePixelRatio || 1);
    var ch = els.canvas.height / (window.devicePixelRatio || 1);

    // Limpiar
    ctx.clearRect(0, 0, cw, ch);

    // Cielo degradado
    var grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, "#1565c0");
    grad.addColorStop(1, "#0d47a1");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Nubes simples (parallax)
    drawClouds(ctx, cw, ch);

    // Tubos
    for (var i = 0; i < pipes.length; i++) {
      drawPipe(ctx, pipes[i], cw, ch);
    }

    // Suelo
    drawGround(ctx, cw, ch);

    // Pájaro
    drawBird(ctx);
  }

  function drawClouds(ctx, cw, ch) {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    var t = bgOffset * 0.5;
    for (var i = 0; i < 4; i++) {
      var x = (t + i * 180) % (cw + 100) - 50;
      var y = 40 + (i * 70) % (ch * 0.4);
      var s = 0.6 + (i % 3) * 0.2;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      drawCloudShape(ctx);
      ctx.restore();
    }
  }

  function drawCloudShape(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.arc(25, -10, 18, 0, Math.PI * 2);
    ctx.arc(50, 0, 20, 0, Math.PI * 2);
    ctx.arc(25, 10, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPipe(ctx, pipe, cw, ch) {
    var px = pipe.x;
    var py = pipe.y;
    var pw = pipe.w;
    var gap = pipe.gap;

    // Tubo superior
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(px, 0, pw, py);
    // Borde tubo superior
    ctx.fillStyle = "#1b5e20";
    ctx.fillRect(px - 4, py - 20, pw + 8, 20);

    // Tubo inferior
    var bottomY = py + gap;
    var bottomH = ch - bottomY - 40; // -40 suelo
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(px, bottomY, pw, bottomH);
    // Borde tubo inferior
    ctx.fillStyle = "#1b5e20";
    ctx.fillRect(px - 4, bottomY, pw + 8, 20);

    // Brillo
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(px + 4, 0, 8, py);
    ctx.fillRect(px + 4, bottomY, 8, bottomH);
  }

  function drawGround(ctx, cw, ch) {
    var gy = ch - 40;
    // Base
    ctx.fillStyle = "#3e2723";
    ctx.fillRect(0, gy, cw, 40);
    // Detalle hierba
    ctx.fillStyle = "#4d341d";
    ctx.fillRect(0, gy, cw, 4);
    // Líneas
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    ctx.lineWidth = 1;
    for (var x = -(bgOffset * 2) % 40; x < cw; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
  }

  function drawBird(ctx) {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rotation);

    // Cuerpo
    var wingOffset = Math.sin(bird.wingPhase) * 4;

    // Ala
    ctx.fillStyle = "#ffd600";
    ctx.beginPath();
    ctx.ellipse(-4, wingOffset, 14, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Plumas ala
    ctx.fillStyle = "#ffb300";
    ctx.beginPath();
    ctx.ellipse(-6, wingOffset - 1, 10, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo principal
    ctx.fillStyle = "#ffd600";
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Panza
    ctx.fillStyle = "#fff8d0";
    ctx.beginPath();
    ctx.ellipse(2, 3, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ojo
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(10, -3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(11, -4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Pico
    ctx.fillStyle = "#ff6d00";
    ctx.beginPath();
    ctx.moveTo(17, 1);
    ctx.lineTo(28, 4);
    ctx.lineTo(17, 7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Estado de input para salto variable
  var inputState = {
    holding: false,
    holdStart: 0,
    maxHoldMs: 300 // hold máximo para salto completo
  };

  function flap(holdMs) {
    if (!running || over) return;
    // Calcular fuerza del salto: 85% a 115% del salto base de la dificultad
    var t = Math.min(holdMs, inputState.maxHoldMs) / inputState.maxHoldMs; // 0-1
    var baseJump = cfg.jump; // ej. -7.5, -8, -8.5 según dificultad
    var jumpForce = baseJump * (0.85 + 0.3 * t); // 85% a 115%
    bird.vy = jumpForce;
    bird.rotation = -0.5;
    sfx("blip");
    vibrate(5);
  }

  function onPointerDown(e) {
    if (e.target === els.muteBtn) return;
    if (!running || over || paused) return;
    inputState.holding = true;
    inputState.holdStart = performance.now();
    e.preventDefault();
  }

  function onPointerUp(e) {
    if (!inputState.holding) return;
    inputState.holding = false;
    var holdMs = performance.now() - inputState.holdStart;
    flap(holdMs);
    e.preventDefault();
  }

  function onKeyDown(e) {
    if ((e.code === "Space" || e.code === "ArrowUp" || e.key === " ") && !inputState.holding && running && !over && !paused) {
      inputState.holding = true;
      inputState.holdStart = performance.now();
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    if ((e.code === "Space" || e.code === "ArrowUp" || e.key === " ") && inputState.holding) {
      inputState.holding = false;
      var holdMs = performance.now() - inputState.holdStart;
      flap(holdMs);
      e.preventDefault();
    }
  }

  function init() {
    cache();
    syncDiffBtns();
    syncModeBtns();
    updateStartRecord();

    // Botones modo
    document.querySelectorAll(".fl-mode__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.getAttribute("data-mode");
        if (m !== mode) { setMode(m); sfx("blip"); }
      });
    });

    // Botones dificultad
    document.querySelectorAll(".fl-diff__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = b.getAttribute("data-diff");
        if (d !== diff) { setDiff(d); sfx("blip"); }
      });
    });

    // JUGAR
    els.btnPlay.addEventListener("click", startGame);

    // Reintentar
    els.btnRetry.addEventListener("click", startGame);

    // Pausa
    els.btnPause.addEventListener("click", function () {
      if (paused) resume(); else pause();
    });
    els.btnResume.addEventListener("click", resume);
    els.btnPauseNew.addEventListener("click", function () {
      paused = false;
      startGame();
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });

    // Cambiar modo (desde game over)
    els.btnModes.addEventListener("click", function () {
      els.overlayOver.classList.add("fl-overlay--hidden");
      els.btnResult.classList.add("fl-result--hidden");
      els.overlayStart.classList.remove("fl-overlay--hidden");
      sfx("blip");
    });

    // Ver resultado
    els.btnResult.addEventListener("click", function () {
      els.overlayOver.classList.add("fl-overlay--hidden");
      els.btnResult.classList.add("fl-result--hidden");
    });

    // Controles: pointer (click/tap) + teclado - salto variable según duración
    var canvasWrap = document.getElementById("fl-canvas-wrap");
    canvasWrap.addEventListener("pointerdown", onPointerDown);
    canvasWrap.addEventListener("pointerup", onPointerUp);
    canvasWrap.addEventListener("pointercancel", function () { inputState.holding = false; });
    canvasWrap.addEventListener("pointerleave", function () { inputState.holding = false; });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Mute
    els.muteBtn.addEventListener("click", function () {
      if (typeof S.toggle === "function") S.toggle();
      var muted = typeof S.isMuted === "function" ? S.isMuted() : false;
      els.muteBtn.textContent = "Sonido: " + (muted ? "OFF" : "ON");
    });

    // Estado inicial
    els.overlayStart.classList.remove("fl-overlay--hidden");
    els.overlayOver.classList.add("fl-overlay--hidden");
    draw();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();