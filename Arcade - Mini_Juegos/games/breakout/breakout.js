/* =====================================================================
   BREAKOUT — paleta + pelota + ladrillos. Récord = mayor puntaje.
   Mouse/táctil + teclado. 3 vidas, niveles con velocidad creciente.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {}, ensure: function () {}, unlock: function () {} };
  var vibrate = A.vibrate || function () {};

  var canvas = document.getElementById("game");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;

  var els = {
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    lives: document.getElementById("hud-lives"),
    pause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    startBest: document.getElementById("start-best"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overScore: document.getElementById("over-score"),
    overBest: document.getElementById("over-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume")
  };

  var BEST_KEY = "breakout_best";
  var PADDLE_W = 120, PADDLE_H = 16, PADDLE_Y = H - 40;
  var BALL_R = 8, BASE_SPEED = 340;
  var COLS = 10, SIDE_PAD = 40, TOP_PAD = 72, GAP = 6, BRICK_H = 22;
  var ROW_COLORS = ["#ff4d6d", "#fb923c", "#facc15", "#34d399", "#22d3ee", "#a78bfa", "#f472b6"];

  var state = "menu"; // menu | playing | paused | over
  var raf = null, last = 0;
  var keys = {};

  var paddle = { x: W / 2 - PADDLE_W / 2 };
  var ball = { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 };
  var bricks = [];
  var score = 0, lives = 3, level = 1;
  var launched = false, newRecord = false;
  var best = A.storage ? A.storage.getNum(BEST_KEY, 0) : 0;

  function speedForLevel(l) { return Math.min(640, BASE_SPEED + (l - 1) * 45); }

  function buildBricks() {
    bricks = [];
    var rows = Math.min(4 + Math.floor((level - 1) / 2), 7);
    var brickW = (W - SIDE_PAD * 2 - GAP * (COLS - 1)) / COLS;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < COLS; c++) {
        bricks.push({
          x: SIDE_PAD + c * (brickW + GAP),
          y: TOP_PAD + r * (BRICK_H + GAP),
          w: brickW,
          h: BRICK_H,
          row: r,
          dead: false
        });
      }
    }
  }

  function syncHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(best > 0 ? best : 0);
    els.lives.textContent = lives > 0 ? "♥".repeat(lives) : "—";
  }

  function resetBall() {
    launched = false;
    ball.vx = 0; ball.vy = 0;
    ball.x = paddle.x + PADDLE_W / 2;
    ball.y = PADDLE_Y - BALL_R - 1;
  }

  function launch() {
    if (launched || state !== "playing") return;
    launched = true;
    var ang = (Math.random() * 40 - 20) * Math.PI / 180; // ±20° de la vertical
    var sp = speedForLevel(level);
    ball.vx = Math.sin(ang) * sp;
    ball.vy = -Math.cos(ang) * sp;
    S.blip();
  }

  function start() {
    S.ensure && S.ensure();
    S.unlock && S.unlock();
    score = 0; lives = 3; level = 1; newRecord = false;
    if (A.storage) best = A.storage.getNum(BEST_KEY, 0);
    paddle.x = W / 2 - PADDLE_W / 2;
    buildBricks();
    resetBall();
    syncHud();
    els.overlayStart.classList.add("bo-hidden");
    els.overlayPause.classList.add("bo-hidden");
    els.overlayOver.classList.add("bo-hidden");
    state = "playing";
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === "playing") { state = "paused"; els.overlayPause.classList.remove("bo-hidden"); }
    else if (state === "paused") { state = "playing"; els.overlayPause.classList.add("bo-hidden"); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  }

  function loseLife() {
    lives--;
    syncHud();
    S.hit();
    vibrate(50);
    if (lives <= 0) { gameOver(); return; }
    resetBall();
  }

  function gameOver() {
    state = "over";
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    newRecord = score > best;
    if (newRecord) { best = score; if (A.storage) A.storage.set(BEST_KEY, best); }
    syncHud();
    els.overKicker.textContent = "Fin del juego";
    els.overTitle.textContent = "Sin vidas";
    els.overScore.textContent = String(score);
    els.overBest.textContent = newRecord ? "¡Nuevo récord!" : ("Récord: " + best);
    els.overlayOver.classList.remove("bo-hidden");
    S.over();
    vibrate(80);
  }

  function nextLevel() {
    score += 100 * level;
    level++;
    buildBricks();
    resetBall();
    syncHud();
    S.win();
  }

  // ----- Física -----
  function hitBrick(b) {
    var cx = clamp(ball.x, b.x, b.x + b.w);
    var cy = clamp(ball.y, b.y, b.y + b.h);
    var dx = ball.x - cx, dy = ball.y - cy;
    if (dx * dx + dy * dy > BALL_R * BALL_R) return false;
    if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
    else ball.vy = -ball.vy;
    // Despegar suavemente por si quedó solapado
    if (Math.abs(dx) > Math.abs(dy)) {
      ball.x = dx > 0 ? b.x + b.w + BALL_R : b.x - BALL_R;
    } else {
      ball.y = dy > 0 ? b.y + b.h + BALL_R : b.y - BALL_R;
    }
    return true;
  }

  function step(dt) {
    // Paleta con teclado
    if (keys.ArrowLeft || keys.KeyA) paddle.x -= 640 * dt;
    if (keys.ArrowRight || keys.KeyD) paddle.x += 640 * dt;
    paddle.x = clamp(paddle.x, 0, W - PADDLE_W);

    if (!launched) {
      ball.x = paddle.x + PADDLE_W / 2;
      ball.y = PADDLE_Y - BALL_R - 1;
      return;
    }

    var dist = Math.hypot(ball.vx, ball.vy) * dt;
    var steps = Math.max(1, Math.ceil(dist / 5));

    for (var s = 0; s < steps; s++) {
      ball.x += ball.vx * (dt / steps);
      ball.y += ball.vy * (dt / steps);

      // Paredes
      if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); S.blip(); }
      if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); S.blip(); }
      if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); S.blip(); }

      // Paleta
      if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
          ball.x >= paddle.x - BALL_R && ball.x <= paddle.x + PADDLE_W + BALL_R) {
        var rel = clamp((ball.x - (paddle.x + PADDLE_W / 2)) / (PADDLE_W / 2), -1, 1);
        var sp = Math.hypot(ball.vx, ball.vy) || speedForLevel(level);
        var ang = rel * 1.05; // hasta ~60°
        ball.vx = Math.sin(ang) * sp;
        ball.vy = -Math.abs(Math.cos(ang) * sp);
        ball.y = PADDLE_Y - BALL_R;
        S.coin();
        vibrate(10);
      }

      // Ladrillos
      for (var i = 0; i < bricks.length; i++) {
        var b = bricks[i];
        if (b.dead) continue;
        if (hitBrick(b)) {
          b.dead = true;
          score += 10;
          syncHud();
          S.blip();
          break;
        }
      }

      // Cayó
      if (ball.y - BALL_R > H) { loseLife(); return; }
    }

    if (bricks.every(function (b) { return b.dead; })) nextLevel();
  }

  function update(dt) { step(dt); }

  // ----- Render -----
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render() {
    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, 0, W, H);

    // Ladrillos
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (b.dead) continue;
      var col = ROW_COLORS[b.row % ROW_COLORS.length];
      ctx.fillStyle = col;
      ctx.shadowBlur = 14;
      ctx.shadowColor = col;
      roundRect(b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(b.x, b.y, b.w, b.h / 2.4, 6);
      ctx.fill();
    }

    // Paleta
    ctx.shadowBlur = 22; ctx.shadowColor = "#fb923c"; ctx.fillStyle = "#fb923c";
    roundRect(paddle.x, PADDLE_Y, PADDLE_W, PADDLE_H, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    roundRect(paddle.x + 6, PADDLE_Y + 3, PADDLE_W - 12, 4, 2);
    ctx.fill();

    // Pelota
    ctx.shadowBlur = 18; ctx.shadowColor = "#ffffff"; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // Pista para lanzar
    if (state === "playing" && !launched) {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Tocá o presioná ESPACIO para lanzar", W / 2, H - 70);
      ctx.textAlign = "start";
    }
  }

  function loop(t) {
    if (state === "playing") {
      var dt = Math.min((t - last) / 1000, 0.033);
      last = t;
      update(dt);
    }
    render();
    if (state === "playing" || state === "paused") raf = requestAnimationFrame(loop);
    else raf = null;
  }

  // ----- Entrada -----
  function pointerX(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) * (W / r.width);
  }

  canvas.addEventListener("pointermove", function (e) {
    if (state !== "playing") return;
    paddle.x = clamp(pointerX(e) - PADDLE_W / 2, 0, W - PADDLE_W);
  });
  canvas.addEventListener("pointerdown", function (e) {
    if (state !== "playing") return;
    e.preventDefault();
    paddle.x = clamp(pointerX(e) - PADDLE_W / 2, 0, W - PADDLE_W);
    launch();
  });

  document.addEventListener("keydown", function (e) {
    if (["ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.code === "KeyP" || e.code === "Escape") { togglePause(); return; }
    if (state === "menu" || state === "over") { if (e.code === "Space" || e.code === "Enter") start(); return; }
    if (state === "paused") { if (e.code === "Space" || e.code === "Enter") togglePause(); return; }
    if (state === "playing" && e.code === "Space") launch();
  });
  document.addEventListener("keyup", function (e) { keys[e.code] = false; });

  els.btnPlay.addEventListener("click", start);
  els.btnRetry.addEventListener("click", start);
  els.btnResume.addEventListener("click", togglePause);
  els.pause.addEventListener("click", togglePause);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") togglePause();
  });

  // ----- Init -----
  buildBricks();
  resetBall();
  syncHud();
  els.startBest.textContent = best > 0 ? ("Récord: " + best) : "";
  render();
})();
