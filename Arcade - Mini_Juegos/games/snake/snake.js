/* =====================================================================
   SNAKE — clásico en canvas
   Grid, comida, velocidad creciente, récord local, teclado + táctil.
   Dificultad (Fácil/Normal/Difícil) y enemigo cazador en Normal/Difícil.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var A_randInt = A.randInt || function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  var S = A.sound || { jump: function () {}, coin: function () {}, hit: function () {}, over: function () {}, ensure: function () {}, unlock: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var storage = A.storage || { getNum: function (k, d) { return Number(localStorage.getItem(k) || d); }, set: function (k, v) { localStorage.setItem(k, v); } };
  var vibrate = A.vibrate || function () {};

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var COLS = 20, ROWS = 20, CELL = canvas.width / COLS;

  var els = {
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    diff: document.getElementById("hud-diff"),
    mute: document.getElementById("btn-mute"),
    pause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    overKicker: document.getElementById("over-kicker"),
    finalScore: document.getElementById("final-score"),
    finalBest: document.getElementById("final-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new")
  };
  var stage = document.querySelector(".sk-stage");
  function setPlaying(on) { if (stage) stage.classList.toggle("is-playing", on); }

  // Presets de dificultad. every = cada cuántos pasos se mueve el enemigo (0 = sin enemigo)
  // aggro = distancia a la que el enemigo empieza a perseguir la cabeza del jugador
  var DIFF = {
    easy:   { base: 152, dec: 3, min: 82, every: 0, aggro: 0 },
    normal: { base: 132, dec: 4, min: 68, every: 2, aggro: 4 },
    hard:   { base: 116, dec: 5, min: 56, every: 1, aggro: 6 }
  };
  var DIFF_NAME = { easy: "Fácil", normal: "Normal", hard: "Difícil" };
  var difficulty = "normal";
  var walls = true; // true = choca contra los bordes; false = los atraviesa
  function cfg() { return DIFF[difficulty] || DIFF.normal; }

  function bestKey() { return "snake_best_" + difficulty; }

  var state = "menu"; // menu | playing | paused | over
  var snake, dir, nextDirs, food, score, stepMs, acc, last, raf = null;
  var enemy, enemyTick, enemyEvery, steps;
  var oldBest = storage.getNum("snake_best", 0);
  var best = storage.getNum(bestKey(), oldBest);
  if (oldBest && !storage.getNum(bestKey(), 0)) storage.set(bestKey(), oldBest);
  var atePop = 0;

  function reset() {
    var c = cfg();
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDirs = [];
    score = 0;
    stepMs = c.base;
    acc = 0;
    steps = 0;
    enemyEvery = c.every;
    enemy = null;
    enemyTick = 0;
    food = null;
    if (enemyEvery > 0) spawnEnemy();
    placeFood();
    updateHud();
  }

  function occupied(x, y) {
    if (snake.some(function (s) { return s.x === x && s.y === y; })) return true;
    if (food && food.x === x && food.y === y) return true;
    if (enemy && enemy.some(function (s) { return s.x === x && s.y === y; })) return true;
    return false;
  }

  function placeFood() {
    var tries = 0, ok = false, f = { x: 0, y: 0 };
    while (!ok && tries < 600) {
      f = { x: A_randInt(0, COLS - 1), y: A_randInt(0, ROWS - 1) };
      ok = !snake.some(function (s) { return s.x === f.x && s.y === f.y; }) &&
           !(enemy && enemy.some(function (s) { return s.x === f.x && s.y === f.y; }));
      tries++;
    }
    food = f;
  }

  function spawnEnemy() {
    var pos = null, tries = 0;
    while (tries < 200 && !pos) {
      var x = A_randInt(2, COLS - 3), y = A_randInt(2, ROWS - 3);
      if (Math.abs(x - snake[0].x) + Math.abs(y - snake[0].y) > 9 && !occupied(x, y)) pos = { x: x, y: y };
      tries++;
    }
    if (!pos) pos = { x: COLS - 3, y: COLS - 3 };
    enemy = [{ x: pos.x, y: pos.y }, { x: pos.x + 1, y: pos.y }, { x: pos.x + 2, y: pos.y }];
    enemyTick = 0;
  }

  function updateHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(best);
    if (els.diff) els.diff.textContent = DIFF_NAME[difficulty];
  }

  function start() {
    S.ensure(); S.unlock();
    reset();
    state = "playing";
    setPlaying(true);
    els.overlayStart.classList.add("sk-overlay--hidden");
    els.overlayPause.classList.add("sk-overlay--hidden");
    els.overlayOver.classList.add("sk-overlay--hidden");
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === "playing") { state = "paused"; setPlaying(false); els.overlayPause.classList.remove("sk-overlay--hidden"); }
    else if (state === "paused") { state = "playing"; setPlaying(true); els.overlayPause.classList.add("sk-overlay--hidden"); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  }

  function turn(d) {
    if (state === "menu" || state === "over") { return; }
    var lastDir = nextDirs.length ? nextDirs[nextDirs.length - 1] : dir;
    if (d.x === -lastDir.x && d.y === -lastDir.y) return;
    if (d.x === lastDir.x && d.y === lastDir.y) return;
    if (nextDirs.length < 2) nextDirs.push(d);
  }

  function step() {
    if (nextDirs.length) dir = nextDirs.shift();
    steps++;

    var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    if (walls) {
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) return die("pared");
    } else {
      head.x = (head.x + COLS) % COLS;
      head.y = (head.y + ROWS) % ROWS;
    }
    // cola: la última celda se libera salvo que comamos
    for (var i = 0; i < snake.length - 1; i++) {
      if (snake[i].x === head.x && snake[i].y === head.y) return die("cola");
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 1;
      stepMs = Math.max(cfg().min, stepMs - cfg().dec);
      atePop = 1;
      S.coin();
      placeFood();
      updateHud();
    } else {
      snake.pop();
    }

    // mover enemigo
    if (enemy && enemyEvery > 0) {
      enemyTick++;
      if (enemyTick % enemyEvery === 0) enemyStep();
    }

    // colisiones con el enemigo
    if (enemy) {
      for (var e = 0; e < enemy.length; e++) {
        if (enemy[e].x === snake[0].x && enemy[e].y === snake[0].y) return die("enemigo");
      }
      for (var p = 0; p < snake.length; p++) {
        if (enemy[0].x === snake[p].x && enemy[0].y === snake[p].y) return die("enemigo");
      }
    }
  }

  function enemyTarget() {
    var head = enemy[0];
    var ph = snake[0];
    var tail = snake[snake.length - 1];
    var dPlayer = Math.abs(head.x - ph.x) + Math.abs(head.y - ph.y);
    var aggro = cfg().aggro || 0;
    if (aggro > 0 && dPlayer <= aggro) return ph; // ataca la cabeza si la tiene cerca
    return tail;                                   // si no, persigue la cola del jugador
  }

  function blocksEnemy(x, y) {
    // evita el cuerpo del jugador (pero no la cabeza: puede ir por un choque frontal)
    for (var i = 1; i < snake.length; i++) {
      if (snake[i].x === x && snake[i].y === y) return true;
    }
    return false;
  }

  function enemyStep() {
    if (!enemy) return;
    var head = enemy[0];
    var target = enemyTarget();
    var options = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    for (var i = options.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = options[i]; options[i] = options[j]; options[j] = t;
    }
    var best = null, bestD = Infinity;
    for (var o = 0; o < options.length; o++) {
      var nx = head.x + options[o].x, ny = head.y + options[o].y;
      if (!walls) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
      else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
      if (enemy.some(function (s) { return s.x === nx && s.y === ny; })) continue;
      if (blocksEnemy(nx, ny)) continue;
      var d = Math.abs(nx - target.x) + Math.abs(ny - target.y);
      if (d < bestD) { bestD = d; best = { x: nx, y: ny }; }
    }
    if (!best) { spawnEnemy(); return; }
    enemy.unshift({ x: best.x, y: best.y });
    if (food && best.x === food.x && best.y === food.y && enemy.length < 6) {
      placeFood();
    } else {
      enemy.pop();
    }
  }

  function die(reason) {
    state = "over";
    setPlaying(false);
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    S.hit(); S.over();
    vibrate(60);
    var rec = score > best;
    if (rec) { best = score; storage.set(bestKey(), best); }
    if (els.overKicker) {
      els.overKicker.textContent = reason === "pared" ? "¡Chocaste con la pared!"
        : reason === "enemigo" ? "¡Te atrapó la serpiente enemiga!"
        : "¡Chocaste contra tu cola!";
    }
    if (els.finalScore) els.finalScore.textContent = String(score);
    if (els.finalBest) els.finalBest.textContent = rec ? "¡Nuevo récord!" : "Récord: " + best;
    updateHud();
    els.overlayOver.classList.remove("sk-overlay--hidden");
  }

  function loop(t) {
    if (state !== "playing") { raf = null; return; }
    var dt = t - last;
    last = t;
    acc += dt;
    while (acc >= stepMs) { acc -= stepMs; if (state === "playing") step(); }
    if (atePop > 0) atePop = Math.max(0, atePop - dt / 180);
    render();
    if (state === "playing") raf = requestAnimationFrame(loop); else raf = null;
  }

  function render() {
    ctx.fillStyle = "#101c30";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // grilla
    ctx.strokeStyle = "rgba(150, 205, 225, 0.13)";
    ctx.lineWidth = 1;
    for (var i = 1; i < COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
    }

    // comida
    if (food) {
      ctx.save();
      ctx.shadowColor = "#ff4d8d"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#ff4d8d";
      ctx.beginPath();
      ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.28 + atePop * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // serpiente enemiga
    if (enemy) {
      for (var e = enemy.length - 1; e >= 0; e--) {
        var es = enemy[e];
        var eHead = e === 0;
        ctx.fillStyle = eHead ? "#ff4d8d" : "rgba(255, 77, 141, 0.78)";
        ctx.shadowColor = "#ff4d8d";
        ctx.shadowBlur = eHead ? 12 : 5;
        var epad = eHead ? 1.5 : 2.5;
        roundRect(es.x * CELL + epad, es.y * CELL + epad, CELL - epad * 2, CELL - epad * 2, 6);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (enemy.length > 1 && (state === "playing" || state === "paused")) {
        var eh = enemy[0];
        var edx = eh.x - enemy[1].x, edy = eh.y - enemy[1].y;
        var ecx = eh.x * CELL + CELL / 2, ecy = eh.y * CELL + CELL / 2;
        ctx.fillStyle = "#2a0713";
        ctx.beginPath(); ctx.arc(ecx + edx * 5 - edy * 5, ecy + edy * 5 - edx * 5, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ecx + edx * 5 + edy * 5, ecy + edy * 5 + edx * 5, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // serpiente
    for (var s = snake.length - 1; s >= 0; s--) {
      var seg = snake[s];
      var head = s === 0;
      ctx.fillStyle = head ? "#06d6a0" : "rgba(6,214,160," + (0.9 - s * 0.02) + ")";
      ctx.shadowColor = "#06d6a0";
      ctx.shadowBlur = head ? 12 : 5;
      var pad = head ? 1.5 : 2.5;
      roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // ojos
    if (snake.length && (state === "playing" || state === "paused")) {
      var h = snake[0];
      ctx.fillStyle = "#04121a";
      var cx = h.x * CELL + CELL / 2, cy = h.y * CELL + CELL / 2;
      var ox = dir.x * 5, oy = dir.y * 5;
      ctx.beginPath(); ctx.arc(cx + ox - dir.y * 5, cy + oy - dir.x * 5, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + ox + dir.y * 5, cy + oy + dir.x * 5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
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

  // ----- Entrada -----
  var KEYS = {
    ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 }
  };

  document.addEventListener("keydown", function (e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === "KeyP" || e.code === "Escape") { togglePause(); return; }
    if (state === "menu" || state === "over") { if (e.code === "Space" || e.code === "Enter") start(); return; }
    if (state === "paused") { if (e.code === "Space" || e.code === "Enter") togglePause(); return; }
    if (KEYS[e.code]) turn(KEYS[e.code]);
  });

  // selector de dificultad (sincroniza ambos overlays: inicio y fin)
  var diffBtns = document.querySelectorAll(".sk-diff__btn");
  var syncDiff = function () {
    Array.prototype.forEach.call(diffBtns, function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-diff") === difficulty);
    });
  };
  Array.prototype.forEach.call(diffBtns, function (btn) {
    btn.addEventListener("click", function () {
      difficulty = btn.getAttribute("data-diff");
      syncDiff();
      best = storage.getNum(bestKey(), 0);
      if (state === "menu" || state === "over") { reset(); render(); }
      else { updateHud(); }
    });
  });

  // toggle de muros (ON = choca, OFF = atraviesa los bordes)
  var wallBtns = document.querySelectorAll(".sk-walls__btn");
  var syncWalls = function () {
    Array.prototype.forEach.call(wallBtns, function (b) {
      b.textContent = "Muros: " + (walls ? "ON" : "OFF");
    });
  };
  Array.prototype.forEach.call(wallBtns, function (btn) {
    btn.addEventListener("click", function () {
      walls = !walls;
      syncWalls();
      if (state === "menu" || state === "over") { reset(); render(); }
    });
  });
  if (wallBtns.length) syncWalls();

  // swipe
  var sx = 0, sy = 0;
  canvas.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
  canvas.addEventListener("pointerup", function (e) {
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) turn({ x: dx > 0 ? 1 : -1, y: 0 });
    else turn({ x: 0, y: dy > 0 ? 1 : -1 });
  });

  els.btnPlay.addEventListener("click", start);
  els.btnRetry.addEventListener("click", start);
  els.btnResume.addEventListener("click", togglePause);
  els.btnPauseNew.addEventListener("click", start);
  els.pause.addEventListener("click", togglePause);
  els.mute.textContent = "Sonido: " + (S.isMuted() ? "OFF" : "ON");
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.textContent = "Sonido: " + (m ? "OFF" : "ON");
    if (!m) { S.ensure(); S.unlock(); }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") togglePause();
  });

  reset();
  render();
})();
