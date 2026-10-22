/* =====================================================================
   BREAKOUT — paleta + pelota + ladrillos. Récord = mayor puntaje.
   Mouse/táctil + teclado. Vidas según dificultad, niveles con layout variado,
   ladrillos duros (hp>1), power-ups (paddle+, bola lenta, vida extra, multi-bola).
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var S = A.sound || { blip: function () {}, coin: function () {}, hit: function () {}, power: function () {}, over: function () {}, win: function () {}, ensure: function () {}, unlock: function () {}, isMuted: function () { return false; }, toggle: function () { return false; } };
  var vibrate = A.vibrate || function () {};

  var canvas = document.getElementById("game");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;

  var els = {
    score: document.getElementById("hud-score"),
    best: document.getElementById("hud-best"),
    lives: document.getElementById("hud-lives"),
    level: document.getElementById("hud-level"),
    pause: document.getElementById("btn-pause"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    startBest: document.getElementById("start-best"),
    overKicker: document.getElementById("over-kicker"),
    overTitle: document.getElementById("over-title"),
    overScore: document.getElementById("over-score"),
    overLevel: document.getElementById("over-level"),
    overBest: document.getElementById("over-best"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    mute: document.getElementById("btn-mute"),
    diffBtns: Array.prototype.slice.call(document.querySelectorAll(".bo-diff__btn"))
  };
  var stage = document.querySelector(".bo-stage");
  function setPlaying(on) { if (stage) stage.classList.toggle("is-playing", on); }

  var BEST_KEY = "breakout_best";
  function bestKey() { return "breakout_best_" + diff; }
  var PADDLE_W_BASE = 120, PADDLE_H = 16, PADDLE_Y = H - 40;
  var BALL_R = 8, BASE_SPEED = 430;
  var COLS = 10, SIDE_PAD = 40, TOP_PAD = 72, GAP = 6, BRICK_H = 22;
  var ROW_COLORS = ["#ff4d6d", "#fb923c", "#facc15", "#34d399", "#22d3ee", "#a78bfa", "#f472b6"];

  var state = "menu";
  var raf = null, last = 0;
  var keys = {};

  var paddle = { x: W / 2 - PADDLE_W_BASE / 2, w: PADDLE_W_BASE };
  var balls = [];
  var bricks = [];
  var powerups = [];
  var score = 0, lives = 3, level = 1;
  var newRecord = false, diff = "normal";
  var launched = false;
  var oldBest = A.storage ? A.storage.getNum(BEST_KEY, 0) : 0;
  var best = A.storage ? A.storage.getNum(bestKey(), oldBest) : 0;
  if (oldBest && !A.storage.getNum(bestKey(), 0)) A.storage.set(bestKey(), oldBest);

  function spawnBall(x, y, vx, vy) {
    balls.push({ x: x, y: y, vx: vx, vy: vy, spdMult: 1.0 });
  }

  function spawnPowerup(x, y) {
    var r = Math.random();
    var type = "paddle";
    if (r < 0.25) type = "slow";
    else if (r < 0.5) type = "life";
    else if (r < 0.75) type = "multi";
    else type = "paddle";
    powerups.push({ x: x, y: y, vy: 180, r: 6, type: type, dead: false });
  }

  function diffSettings(d) {
    if (d === "easy") return { lives: 5, speedMul: 0.9 };
    if (d === "hard") return { lives: 2, speedMul: 1.15 };
    return { lives: 3, speedMul: 1.0 };
  }

  function speedForLevel(l) {
    var s = diffSettings(diff).speedMul;
    return Math.min(820, BASE_SPEED * s + (l - 1) * 50);
  }

  function buildBricks() {
    bricks = [];
    var baseRows = Math.min(4 + Math.floor(level / 2), 6);
    var rows = baseRows;
    if (diff === "hard") rows = Math.min(5 + level, 8);
    if (diff === "easy") rows = Math.min(3 + Math.floor(level / 2), 5);
    var brickW = (W - SIDE_PAD * 2 - GAP * (COLS - 1)) / COLS;

    // Generate varied patterns: full, hollow center, alternating, zigzag
    var pattern = level % 4;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < COLS; c++) {
        var skip = false;
        if (pattern === 1) {
          if (c >= 2 && c <= 7 && r >= 1 && r <= rows - 2) skip = true;
        } else if (pattern === 2) {
          if ((r + c) % 2 === 0) skip = true;
        } else if (pattern === 3) {
          if (c < 1 || c > 8) skip = true;
        }
        if (skip) continue;

        var hp = 1;
        if (diff === "hard" && (r + c) % 3 === 0) hp = 2;
        if (level >= 3 && (r + c) % 4 === 0) hp = 2;
        if (level >= 5 && diff === "hard" && (r + c) % 5 === 0) hp = 3;

        bricks.push({
          x: SIDE_PAD + c * (brickW + GAP),
          y: TOP_PAD + r * (BRICK_H + GAP),
          w: brickW,
          h: BRICK_H,
          row: r,
          hp: hp,
          dead: false
        });
      }
    }

    if (bricks.length === 0) {
      bricks.push({
        x: W / 2 - 60, y: TOP_PAD + 40, w: 120, h: BRICK_H, row: 0, hp: 1, dead: false
      });
    }
  }

  function syncHud() {
    els.score.textContent = String(score);
    els.best.textContent = String(best > 0 ? best : 0);
    els.lives.textContent = lives > 0 ? "♥".repeat(Math.min(8, lives)) : "—";
    els.level.textContent = String(level);
  }

  function resetBalls() {
    balls = [];
    launched = false;
    spawnBall(paddle.x + paddle.w / 2, PADDLE_Y - BALL_R - 1, 0, 0);
  }

  function launch() {
    if (state !== "playing" || launched) return;
    launched = true;
    var b = balls[0];
    var ang = (Math.random() * 40 - 20) * Math.PI / 180;
    var sp = speedForLevel(level);
    b.vx = Math.sin(ang) * sp;
    b.vy = -Math.cos(ang) * sp;
    b.spdMult = 1.0;
    S.blip();
  }

  function start() {
    S.ensure && S.ensure();
    S.unlock && S.unlock();
    score = 0; level = 1; newRecord = false;
    lives = diffSettings(diff).lives;
    paddle.w = PADDLE_W_BASE;
    if (diff === "easy") paddle.w = PADDLE_W_BASE + 20;
    if (diff === "hard") paddle.w = PADDLE_W_BASE - 20;
    paddle.x = W / 2 - paddle.w / 2;
    powerups = [];
    if (A.storage) best = A.storage.getNum(bestKey(), 0);
    buildBricks();
    resetBalls();
    syncHud();
    els.overlayStart.classList.add("bo-hidden");
    els.overlayPause.classList.add("bo-hidden");
    els.overlayOver.classList.add("bo-hidden");
    state = "playing";
    setPlaying(true);
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === "playing") { state = "paused"; setPlaying(false); els.overlayPause.classList.remove("bo-hidden"); }
    else if (state === "paused") { state = "playing"; setPlaying(true); els.overlayPause.classList.add("bo-hidden"); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  }

  function loseLife() {
    lives--;
    syncHud();
    S.hit();
    vibrate(50);
    if (lives <= 0) { gameOver(); return; }
    powerups = [];
    resetBalls();
  }

  function gameOver() {
    state = "over";
    setPlaying(false);
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    newRecord = score > best;
    if (newRecord) { best = score; if (A.storage) A.storage.set(bestKey(), best); }
    syncHud();
    els.overKicker.textContent = "Fin del juego";
    els.overTitle.textContent = "Sin vidas";
    els.overScore.textContent = String(score);
    els.overLevel.textContent = String(level);
    els.overBest.textContent = newRecord ? "¡Nuevo récord!" : ("Récord: " + best);
    syncDiffBtns();
    els.overlayOver.classList.remove("bo-hidden");
    S.over();
    vibrate(80);
  }

  function nextLevel() {
    score += 100 * level;
    level++;
    powerups = [];
    paddle.w = PADDLE_W_BASE;
    if (diff === "easy") paddle.w = PADDLE_W_BASE + 20;
    if (diff === "hard") paddle.w = PADDLE_W_BASE - 20;
    paddle.x = clamp(paddle.x, 0, W - paddle.w);
    buildBricks();
    resetBalls();
    syncHud();
    S.win();
  }

  function hitBrick(b, ball) {
    var cx = clamp(ball.x, b.x, b.x + b.w);
    var cy = clamp(ball.y, b.y, b.y + b.h);
    var dx = ball.x - cx, dy = ball.y - cy;
    if (dx * dx + dy * dy > BALL_R * BALL_R) return false;
    if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
    else ball.vy = -ball.vy;
    if (Math.abs(dx) > Math.abs(dy)) {
      ball.x = dx > 0 ? b.x + b.w + BALL_R : b.x - BALL_R;
    } else {
      ball.y = dy > 0 ? b.y + b.h + BALL_R : b.y - BALL_R;
    }
    return true;
  }

  function step(dt) {
    if (keys.ArrowLeft || keys.KeyA) paddle.x -= 760 * dt;
    if (keys.ArrowRight || keys.KeyD) paddle.x += 760 * dt;
    paddle.x = clamp(paddle.x, 0, W - paddle.w);

    if (!launched) {
      var main = balls[0];
      if (main) { main.x = paddle.x + paddle.w / 2; main.y = PADDLE_Y - BALL_R - 1; }
      return;
    }

    powerups.forEach(function (p) {
      p.y += p.vy * dt;
    });

    for (var bi = powerups.length - 1; bi >= 0; bi--) {
      var p = powerups[bi];
      if (p.dead) { powerups.splice(bi, 1); continue; }
      if (p.y > H) { powerups.splice(bi, 1); continue; }
      if (p.y + p.r >= PADDLE_Y && p.y - p.r <= PADDLE_Y + PADDLE_H &&
          p.x >= paddle.x - p.r && p.x <= paddle.x + paddle.w + p.r) {
        collectPowerup(p);
        powerups.splice(bi, 1);
      }
    }

    for (var j = balls.length - 1; j >= 0; j--) {
      var ball = balls[j];
      ball.x += ball.vx * ball.spdMult * dt;
      ball.y += ball.vy * ball.spdMult * dt;

      if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); S.blip(); }
      if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); S.blip(); }
      if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); S.blip(); }

      if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
          ball.x >= paddle.x - BALL_R && ball.x <= paddle.x + paddle.w + BALL_R) {
        var rel = clamp((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), -1, 1);
        var sp = Math.hypot(ball.vx, ball.vy) || speedForLevel(level);
        var ang = rel * 1.15;
        ball.vx = Math.sin(ang) * sp;
        ball.vy = -Math.abs(Math.cos(ang) * sp);
        ball.y = PADDLE_Y - BALL_R;
        S.coin();
        vibrate(10);
      }

      for (var i = 0; i < bricks.length; i++) {
        var b = bricks[i];
        if (b.dead) continue;
        if (hitBrick(b, ball)) {
          b.hp--;
          score += 10;
          if (b.hp <= 0) {
            b.dead = true;
            score += 5;
            if (Math.random() < 0.15) spawnPowerup(b.x + b.w / 2, b.y + b.h / 2);
          }
          syncHud();
          S.blip();
          break;
        }
      }

      if (ball.y - BALL_R > H) {
        balls.splice(j, 1);
      }
    }

    if (balls.length === 0) {
      loseLife();
      return;
    }

    if (bricks.every(function (b) { return b.dead; })) nextLevel();
  }

  function update(dt) { step(dt); }

  function collectPowerup(p) {
    S.power && S.power();
    vibrate(25);
    if (p.type === "paddle") {
      paddle.w = Math.min(PADDLE_W_BASE + 40, paddle.w + 20);
      paddle.x = clamp(paddle.x, 0, W - paddle.w);
    } else if (p.type === "slow") {
      balls.forEach(function (b) {
        b.spdMult = Math.max(0.6, b.spdMult * 0.8);
      });
    } else if (p.type === "life") {
      lives++;
      syncHud();
    } else if (p.type === "multi") {
      var ref = balls[0];
      var sp = ref ? Math.hypot(ref.vx, ref.vy) : speedForLevel(level);
      if (sp < 100) sp = speedForLevel(level);
      var mult = ref ? ref.spdMult : 1.0;
      spawnBall(paddle.x + paddle.w / 2, PADDLE_Y - BALL_R - 1, -sp * 0.6, -sp * 0.8);
      spawnBall(paddle.x + paddle.w / 2, PADDLE_Y - BALL_R - 1, sp * 0.6, -sp * 0.8);
      balls[balls.length - 1].spdMult = mult;
      balls[balls.length - 2].spdMult = mult;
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

  function brickColor(b) {
    if (b.hp > 2) return "#a78bfa";
    if (b.hp > 1) return "#ff4d6d";
    return ROW_COLORS[b.row % ROW_COLORS.length];
  }

  function render() {
    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (b.dead) continue;
      var col = brickColor(b);
      ctx.fillStyle = col;
      ctx.shadowBlur = 14;
      ctx.shadowColor = col;
      roundRect(b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(b.x, b.y, b.w, b.h / 2.4, 6);
      ctx.fill();
      if (b.hp > 1) {
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.hp + "hp", b.x + b.w / 2, b.y + b.h / 2 + 3);
        ctx.textAlign = "start";
      }
    }

    powerups.forEach(function (p) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#22d3ee";
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#000";
      ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      if (p.type === "paddle") ctx.fillText("P+", p.x, p.y + 2);
      else if (p.type === "slow") ctx.fillText("S", p.x, p.y + 2);
      else if (p.type === "life") ctx.fillText("♥", p.x, p.y + 2);
      else if (p.type === "multi") ctx.fillText("M", p.x, p.y + 2);
      ctx.textAlign = "start";
    });

    ctx.shadowBlur = 22; ctx.shadowColor = "#fb923c"; ctx.fillStyle = "#fb923c";
    roundRect(paddle.x, PADDLE_Y, paddle.w, PADDLE_H, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    roundRect(paddle.x + 6, PADDLE_Y + 3, paddle.w - 12, 4, 2);
    ctx.fill();

    balls.forEach(function (ball) {
      ctx.shadowBlur = 18; ctx.shadowColor = "#ffffff"; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
    });
    ctx.shadowBlur = 0;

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

  function pointerX(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) * (W / r.width);
  }

  canvas.addEventListener("pointermove", function (e) {
    if (state !== "playing") return;
    paddle.x = clamp(pointerX(e) - paddle.w / 2, 0, W - paddle.w);
  });
  canvas.addEventListener("pointerdown", function (e) {
    if (state !== "playing") return;
    e.preventDefault();
    paddle.x = clamp(pointerX(e) - paddle.w / 2, 0, W - paddle.w);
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
  els.btnPauseNew.addEventListener("click", start);
  els.pause.addEventListener("click", togglePause);

  els.mute.setAttribute("aria-pressed", String(S.isMuted()));
  els.mute.classList.toggle("is-muted", S.isMuted());
  els.mute.addEventListener("click", function () {
    var m = S.toggle();
    els.mute.setAttribute("aria-pressed", String(m));
    els.mute.classList.toggle("is-muted", m);
    if (!m) { S.ensure(); S.unlock(); }
  });

  function syncDiffBtns() {
    els.diffBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-diff") === diff); });
  }
  els.diffBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      diff = btn.getAttribute("data-diff");
      syncDiffBtns();
      if (A.storage) best = A.storage.getNum(bestKey(), 0);
      els.startBest.textContent = best > 0 ? ("Récord: " + best) : "";
    });
  });
  syncDiffBtns();

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") togglePause();
  });

  buildBricks();
  resetBalls();
  syncHud();
  els.startBest.textContent = best > 0 ? ("Récord: " + best) : "";
  render();
})();