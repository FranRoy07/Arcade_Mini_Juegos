/* =====================================================================
   PONG — 1 jugador vs CPU (3 dificultades) o 2 jugadores local.
   Mouse/táctil + teclado. Primero en llegar a 7.
   ===================================================================== */
(function () {
  "use strict";

  var A = window.Arcade || {};
  var clamp = A.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var rand = A.rand || function (a, b) { return a + Math.random() * (b - a); };
  var S = A.sound || { tone: function () {}, blip: function () {}, hit: function () {}, coin: function () {}, win: function () {}, over: function () {}, ensure: function () {}, unlock: function () {} };
  var vibrate = A.vibrate || function () {};

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;

var els = {
    sLeft: document.getElementById("hud-left"),
    sRight: document.getElementById("hud-right"),
    pause: document.getElementById("btn-pause"),
    mute: document.getElementById("btn-mute"),
    overlayStart: document.getElementById("overlay-start"),
    overlayPause: document.getElementById("overlay-pause"),
    overlayOver: document.getElementById("overlay-over"),
    overWho: document.getElementById("over-who"),
    overScore: document.getElementById("over-score"),
    btnPlay: document.getElementById("btn-play"),
    btnRetry: document.getElementById("btn-retry"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseNew: document.getElementById("btn-pause-new"),
    diffRow: document.getElementById("diff-row"),
    cpuWins: document.getElementById("cpu-wins")
  };
  var stage = document.querySelector(".pg-stage");
  function setPlaying(on) { if (stage) stage.classList.toggle("is-playing", on); }

  var PADDLE_W = 14, PADDLE_H = 90, BALL_R = 9, WIN_SCORE = 7;
  var speeds = { easy: 250, normal: 390, hard: 570 };
  var WINS_KEY = "pong_wins";
  function winsKey() { return "pong_wins_" + diff; }
  var COUNT_UNIT = 0.75; // segundos por número del conteo 3-2-1

  var state = "menu"; // menu | playing | paused | over
  var mode = "cpu";   // cpu | two
  var diff = "normal";
  var raf = null, last = 0, serveTimer = 0;

  var left, right, ball, scoreL, scoreR;
  var keys = {};

  function readWins() {
    var key = winsKey();
    var oldKey = "pong_wins";
    var oldVal = parseFloat(A.storage ? A.storage.get(oldKey, "0") : "0");
    var val = parseFloat(A.storage ? A.storage.get(key, oldVal.toString()) : oldVal.toString());
    if (oldVal && !parseFloat(A.storage ? A.storage.get(key, "0") : "0")) A.storage.set(key, oldVal);
    return isNaN(val) ? 0 : val;
  }
  function addWin() {
    var n = readWins() + 1;
    if (A.storage) A.storage.set(winsKey(), n);
    syncWins();
  }
  function syncWins() {
    if (!els.cpuWins) return;
    var n = readWins();
    els.cpuWins.textContent = n > 0 ? "Victorias vs CPU: " + n : "";
  }

  function makePaddle(side) {
    return { x: side === "left" ? 24 : W - 24 - PADDLE_W, y: H / 2 - PADDLE_H / 2, target: H / 2, ptr: false, side: side };
  }

  function resetMatch() {
    scoreL = 0; scoreR = 0;
    left = makePaddle("left");
    right = makePaddle("right");
    serve(Math.random() < 0.5 ? 1 : -1, true);
    syncHud();
    syncWins();
  }

  function serve(dir, countdown) {
    ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, trail: [], countdown: !!countdown };
    serveTimer = countdown ? COUNT_UNIT * 3 : 0.8;
    ball.pendingDir = dir || -1;
  }

  function launch() {
    var angle = rand(-0.5, 0.5);
    var speed = 380;
    ball.vx = ball.pendingDir * speed * Math.cos(angle);
    ball.vy = speed * Math.sin(angle);
  }

  function syncHud() {
    els.sLeft.textContent = String(scoreL);
    els.sRight.textContent = String(scoreR);
  }

  function start() {
    S.ensure(); S.unlock();
    state = "playing";
    resetMatch();
    els.overlayStart.classList.add("pg-hidden");
    els.overlayPause.classList.add("pg-hidden");
    els.overlayOver.classList.add("pg-hidden");
    last = performance.now();
    setPlaying(true);
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === "playing") { state = "paused"; setPlaying(false); els.overlayPause.classList.remove("pg-hidden"); }
    else if (state === "paused") { state = "playing"; setPlaying(true); els.overlayPause.classList.add("pg-hidden"); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
  }

  function update(dt) {
    var pSpeed = 620;

    // paleta izquierda
    if (left.ptr) {
      left.y += (left.target - left.y) * Math.min(1, dt * 22);
    } else {
      if (keys.KeyW || (mode === "cpu" && keys.ArrowUp)) left.y -= pSpeed * dt;
      if (keys.KeyS || (mode === "cpu" && keys.ArrowDown)) left.y += pSpeed * dt;
    }
    left.y = clamp(left.y, 0, H - PADDLE_H);

    // paleta derecha
    if (mode === "two") {
      if (right.ptr) right.y += (right.target - right.y) * Math.min(1, dt * 22);
      else {
        if (keys.ArrowUp) right.y -= pSpeed * dt;
        if (keys.ArrowDown) right.y += pSpeed * dt;
      }
    } else {
      // CPU
      var cx = right.y + PADDLE_H / 2;
      var aim = H / 2;
      if (ball.vx > 0) aim = ball.y; // sigue la pelota cuando viene
      var spd = speeds[diff];
      var center = right.y + PADDLE_H / 2;
      var d = aim - center;
      center += clamp(d, -spd * dt, spd * dt);
      right.y = center - PADDLE_H / 2;
    }
    right.y = clamp(right.y, 0, H - PADDLE_H);

    // pelota
    if (serveTimer > 0) {
      serveTimer -= dt;
      if (serveTimer <= 0) launch();
      return;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 10) ball.trail.shift();

    if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); S.blip(); }
    if (ball.y + BALL_R > H) { ball.y = H - BALL_R; ball.vy = -Math.abs(ball.vy); S.blip(); }

    // colisión paletas
    if (ball.vx < 0 && ball.x - BALL_R < left.x + PADDLE_W && ball.x - BALL_R > left.x - 12 &&
        ball.y > left.y && ball.y < left.y + PADDLE_H) {
      bounce(left, 1);
    }
    if (ball.vx > 0 && ball.x + BALL_R > right.x && ball.x + BALL_R < right.x + PADDLE_W + 12 &&
        ball.y > right.y && ball.y < right.y + PADDLE_H) {
      bounce(right, -1);
    }

    // puntos
    if (ball.x < -BALL_R * 2) { scoreR++; syncHud(); S.hit(); vibrate(40); serve(1); checkWin(); }
    if (ball.x > W + BALL_R * 2) { scoreL++; syncHud(); S.hit(); vibrate(40); serve(-1); checkWin(); }
  }

  function bounce(paddle, dir) {
    var rel = (ball.y - (paddle.y + PADDLE_H / 2)) / (PADDLE_H / 2); // -1..1
    var angle = clamp(rel, -1, 1) * 0.9;
    var speed = Math.min(820, Math.hypot(ball.vx, ball.vy) * 1.06);
    ball.vx = dir * Math.abs(speed * Math.cos(angle));
    ball.vy = speed * Math.sin(angle);
    ball.x = dir > 0 ? paddle.x + PADDLE_W + BALL_R : paddle.x - BALL_R;
    ball.trail = [];
    S.coin();
    vibrate(12);
  }

  function checkWin() {
    if (scoreL >= WIN_SCORE || scoreR >= WIN_SCORE) {
      state = "over";
      setPlaying(false);
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      els.overScore.textContent = scoreL + " - " + scoreR;
      if (mode === "cpu") {
        var won = scoreL > scoreR;
        els.overWho.textContent = won ? "¡Ganaste!" : "Gana la CPU";
        if (won) addWin();
      } else {
        els.overWho.textContent = scoreL > scoreR ? "¡Gana el Jugador 1!" : "¡Gana el Jugador 2!";
      }
      S.win();
      syncMode();
      syncDiff();
      els.overlayOver.classList.remove("pg-hidden");
    }
  }

  function render() {
    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, 0, W, H);

    // red central
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 18]);
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
    ctx.setLineDash([]);

    // paletas
    ctx.shadowBlur = 22; ctx.shadowColor = "#00e5ff"; ctx.fillStyle = "#00e5ff";
    roundRect(left.x, left.y, PADDLE_W, PADDLE_H, 7); ctx.fill();
    ctx.shadowColor = "#ff4d8d"; ctx.fillStyle = "#ff4d8d";
    roundRect(right.x, right.y, PADDLE_W, PADDLE_H, 7); ctx.fill();

    // estela de la pelota
    if (ball && ball.trail) {
      for (var i = 0; i < ball.trail.length; i++) {
        var p = ball.trail[i];
        var frac = (i + 1) / ball.trail.length;
        ctx.fillStyle = "rgba(255,255,255," + (frac * 0.26).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, BALL_R * (0.35 + 0.65 * frac), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // pelota
    if (ball) {
      ctx.shadowColor = "#ffffff"; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;

    // conteo 3-2-1 antes del saque
    if (ball && ball.countdown && serveTimer > 0) {
      var num = Math.ceil(serveTimer / COUNT_UNIT);
      if (num >= 1) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = "900 90px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(num), W / 2, H / 2 + 32);
        ctx.textAlign = "start";
      }
    }

    // marcador grande tenue
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.font = "900 120px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(scoreL || 0), W / 2 - 120, H / 2 + 44);
    ctx.fillText(String(scoreR || 0), W / 2 + 120, H / 2 + 44);
    ctx.textAlign = "start";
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
  function pointerY(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientY - r.top) * (H / r.height);
  }
  function pointerX(e) {
    var r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) * (W / r.width);
  }

  canvas.addEventListener("pointermove", function (e) {
    if (state !== "playing") return;
    var y = pointerY(e);
    if (mode === "two" && pointerX(e) > W / 2) { right.ptr = true; right.target = y - PADDLE_H / 2; }
    else { left.ptr = true; left.target = y - PADDLE_H / 2; }
  });
  canvas.addEventListener("pointerdown", function (e) {
    if (state !== "playing") return;
    e.preventDefault();
    var y = pointerY(e);
    if (mode === "two" && pointerX(e) > W / 2) { right.ptr = true; right.target = y - PADDLE_H / 2; }
    else { left.ptr = true; left.target = y - PADDLE_H / 2; }
  });

  document.addEventListener("keydown", function (e) {
    if (["ArrowUp", "ArrowDown", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    keys[e.code] = true;
    if (e.code === "KeyP" || e.code === "Escape") { togglePause(); return; }
    if (state === "menu" || state === "over") { if (e.code === "Space" || e.code === "Enter") start(); return; }
    if (state === "paused") { if (e.code === "Space" || e.code === "Enter") togglePause(); }
  });
  document.addEventListener("keyup", function (e) { keys[e.code] = false; });

  function syncMode() {
    Array.prototype.forEach.call(document.querySelectorAll(".pg-mode"), function (o) {
      o.classList.toggle("is-active", o.getAttribute("data-mode") === mode);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".pg-diff"), function (row) {
      row.style.display = (mode === "cpu") ? "" : "none";
    });
  }
  function syncDiff() {
    Array.prototype.forEach.call(document.querySelectorAll(".pg-diff__btn"), function (o) {
      o.classList.toggle("is-active", o.getAttribute("data-diff") === diff);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".pg-mode"), function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      syncMode();
      if (mode === "cpu") syncWins();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".pg-diff__btn"), function (b) {
    b.addEventListener("click", function () {
      diff = b.getAttribute("data-diff");
      syncDiff();
      if (mode === "cpu") syncWins();
    });
  });

  els.btnPlay.addEventListener("click", start);
  els.btnRetry.addEventListener("click", start);
  els.btnResume.addEventListener("click", togglePause);
  els.btnPauseNew.addEventListener("click", start);
  els.pause.addEventListener("click", togglePause);
  if (els.mute) els.mute.addEventListener("click", function () {
    if (typeof S.toggle === "function") S.toggle();
    var muted = typeof S.isMuted === "function" ? S.isMuted() : false;
    els.mute.classList.toggle("is-muted", muted);
    els.mute.setAttribute("aria-pressed", muted ? "true" : "false");
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") togglePause();
  });

  resetMatch();
  syncMode();
  syncDiff();
  render();
})();
